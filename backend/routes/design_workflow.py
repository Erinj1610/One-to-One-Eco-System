from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from datetime import datetime, timezone

from database.cloud_sql import get_db
from models.orm_models import DesignFee, Project, TemplateConfig

router = APIRouter()

DEFAULT_DESIGN_STAGES: List[Dict[str, Any]] = [
    {
        "id": "brief_concept",
        "label": "1. Brief & Concept",
        "owner": "Design",
        "deliverables": ["Site brief reviewed", "Moodboard / Concept layout", "Concept presentation sent"],
    },
    {
        "id": "design_dev",
        "label": "2. Design Development",
        "owner": "Design",
        "deliverables": ["Luminaire layout markup", "DIALux / lighting calcs", "Preliminary fitting schedule"],
    },
    {
        "id": "tech_first_fix",
        "label": "3. Technical & First-Fix",
        "owner": "Design",
        "deliverables": ["Switching & dimming schedule", "Ceiling cut-out / driver details", "Electrician pack issued"],
    },
    {
        "id": "signoff_handoff",
        "label": "4. Client Sign-Off & Order Handoff",
        "owner": "PM",
        "deliverables": ["Client sign-off received", "Order / Takeoff created"],
    },
    {
        "id": "site_as_built",
        "label": "5. Site Visits & As-Built",
        "owner": "Design",
        "deliverables": ["First-fix site visit", "Final aiming / commissioning", "As-built pack archived"],
    },
]


def _get_stages_config(db: Session) -> List[Dict[str, Any]]:
    cfg = db.query(TemplateConfig).filter(TemplateConfig.template_key == "DESIGN_STAGES_CONFIG").first()
    if cfg and isinstance(cfg.config_json, dict) and isinstance(cfg.config_json.get("stages"), list) and cfg.config_json["stages"]:
        return cfg.config_json["stages"]
    return DEFAULT_DESIGN_STAGES


def _find_fee(fee_ref: str, db: Session) -> Optional[DesignFee]:
    clean = (fee_ref or "").strip()
    df = db.query(DesignFee).filter(DesignFee.fee_ref == clean).first()
    if not df and clean.isdigit():
        df = db.query(DesignFee).filter(DesignFee.id == int(clean)).first()
    return df


@router.get("/stages")
def get_design_stages(db: Session = Depends(get_db)):
    return {"stages": _get_stages_config(db)}


@router.post("/stages")
def save_design_stages(payload: Dict[str, Any] = Body(...), db: Session = Depends(get_db)):
    stages = payload.get("stages")
    if not isinstance(stages, list) or len(stages) == 0:
        raise HTTPException(status_code=400, detail="At least one design stage is required.")
    normalized = []
    for idx, st in enumerate(stages):
        label = str(st.get("label") or f"Stage {idx + 1}").strip()
        sid = str(st.get("id") or f"stage_{idx + 1}").strip().lower().replace(" ", "_")
        normalized.append({
            "id": sid,
            "label": label,
            "owner": str(st.get("owner") or "Design").strip(),
            "deliverables": [str(d).strip() for d in (st.get("deliverables") or []) if str(d).strip()],
        })

    cfg = db.query(TemplateConfig).filter(TemplateConfig.template_key == "DESIGN_STAGES_CONFIG").first()
    if not cfg:
        cfg = TemplateConfig(template_key="DESIGN_STAGES_CONFIG", config_json={"stages": normalized})
    else:
        cfg.config_json = {"stages": normalized}
        flag_modified(cfg, "config_json")
    db.add(cfg)
    db.commit()
    return {"status": "ok", "stages": normalized}


@router.get("/fee/{fee_ref}")
def get_design_fee_workflow(fee_ref: str, db: Session = Depends(get_db)):
    df = _find_fee(fee_ref, db)
    if not df:
        raise HTTPException(status_code=404, detail=f"Design fee {fee_ref} not found")

    stages = _get_stages_config(db)
    fee_json = dict(df.fee_json) if isinstance(df.fee_json, dict) else {}
    progress = dict(fee_json.get("design_progress") or {})

    paid = float(df.paid or 0.0)
    raw_status = (df.status or "Draft").strip()
    # Auto-activate to Ongoing / Stage 1 when deposit payment is allocated
    if paid > 0 and raw_status.lower() in ("draft", "pending", ""):
        df.status = "Ongoing"
        if not progress.get("current_stage") and stages:
            progress["current_stage"] = stages[0]["id"]
            progress["activated_at"] = datetime.now(timezone.utc).isoformat()
            fee_json["design_progress"] = progress
            df.fee_json = fee_json
            flag_modified(df, "fee_json")
        db.add(df)
        db.commit()
        db.refresh(df)

    if not progress.get("current_stage") and stages:
        progress["current_stage"] = stages[0]["id"]

    return {
        "fee_ref": df.fee_ref,
        "id": df.id,
        "name": df.name,
        "status": df.status,
        "paid": float(df.paid or 0.0),
        "fee_value": float(df.fee_value or 0.0),
        "project_key": df.project_key,
        "stages": stages,
        "progress": progress,
    }


@router.put("/fee/{fee_ref}/progress")
def update_design_fee_progress(fee_ref: str, payload: Dict[str, Any] = Body(...), db: Session = Depends(get_db)):
    df = _find_fee(fee_ref, db)
    if not df:
        raise HTTPException(status_code=404, detail=f"Design fee {fee_ref} not found")

    fee_json = dict(df.fee_json) if isinstance(df.fee_json, dict) else {}
    progress = dict(fee_json.get("design_progress") or {})

    for key in ("current_stage", "designer_name", "target_date", "client_signed_off", "completed_deliverables", "notes"):
        if key in payload:
            progress[key] = payload[key]
    progress["updated_at"] = datetime.now(timezone.utc).isoformat()

    fee_json["design_progress"] = progress
    df.fee_json = fee_json
    flag_modified(df, "fee_json")

    if payload.get("status"):
        df.status = str(payload["status"]).strip()

    db.add(df)
    db.commit()
    return {"status": "ok", "fee_ref": df.fee_ref, "design_status": df.status, "progress": progress}
