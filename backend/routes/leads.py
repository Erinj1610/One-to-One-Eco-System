import re
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Body, Depends, HTTPException
from sqlalchemy.orm import Session

from database.cloud_sql import get_db
from models.orm_models import Client, DesignFee, Lead, Order, OrderItem, Project
from routes.projects import get_active_global_design_rates

router = APIRouter()

STAGE_PROBABILITIES = {
    "Enquiry": 10,
    "Brief": 25,
    "Proposal": 50,
    "Approved": 80,
    "Converted": 100,
    "Won": 100,
    "Lost": 0,
}


def _now_iso() -> str:
    return datetime.utcnow().isoformat() + "Z"


def _extract_design_fee_product_value(df: DesignFee) -> float:
    """Extract estimated product/order value from DesignFee.fee_json if present."""
    fj = df.fee_json if isinstance(df.fee_json, dict) else {}
    for key in (
        "estimated_product_value",
        "estimatedProductValue",
        "est_product_value",
        "estProductValue",
        "estimated_order_value",
        "estimatedOrderValue",
        "product_budget",
        "productBudget",
    ):
        val = fj.get(key)
        if val is not None:
            try:
                return float(val)
            except (TypeError, ValueError):
                pass
    return 0.0


def serialize_lead(
    ld: Lead,
    client_map: Optional[Dict[int, Client]] = None,
    fee_map: Optional[Dict[int, DesignFee]] = None,
) -> Dict[str, Any]:
    linked_client = client_map.get(ld.client_id) if (client_map and ld.client_id) else None
    linked_fee = fee_map.get(ld.design_fee_id) if (fee_map and ld.design_fee_id) else None

    prob = ld.probability if ld.probability is not None else STAGE_PROBABILITIES.get(ld.pipeline_status or "Enquiry", 10)
    est_order_val = float(ld.value or 0.0)
    est_fee_val = float(ld.design_fee_value or 0.0)
    total_val = est_order_val + est_fee_val
    weighted_val = round(total_val * (prob / 100.0), 2)

    return {
        "id": ld.id,
        # Section 1: Client Info
        "client_id": ld.client_id,
        "client_name": linked_client.name if linked_client else None,
        "client_company": linked_client.company if linked_client else None,
        "prospect_name": ld.prospect_name or "",
        "prospect_company": ld.prospect_company or "",
        "prospect_email": ld.prospect_email or (linked_client.email if linked_client else ""),
        "prospect_phone": ld.prospect_phone or (linked_client.phone if linked_client else ""),
        "prospect_type": ld.prospect_type or (linked_client.type if linked_client else "Private"),
        "prospect_city": ld.prospect_city or "",
        "display_client": (
            (linked_client.company or linked_client.name)
            if linked_client
            else (ld.prospect_company or ld.prospect_name or "Unnamed Prospect")
        ),
        # Section 2: Project Info
        "title": ld.title,
        "offering": ld.offering or "",
        "sqm": float(ld.sqm or 0.0),
        "landscape_sqm": float(ld.landscape_sqm or 0.0),
        "site_location": ld.site_location or "",
        "target_start_date": ld.target_start_date or "",
        "start_design_date": ld.start_design_date or "",
        "start_order_date": ld.start_order_date or "",
        "expected_close_date": ld.expected_close_date or "",
        "source": ld.source or "",
        "owner_name": ld.owner_name or "",
        "owner_email": ld.owner_email or "",
        # Section 3: Quotes & Estimates
        "estimate_mode": ld.estimate_mode or "manual",
        "has_draft_design_fee": bool(ld.has_draft_design_fee),
        "draft_design_fee": ld.draft_design_fee if isinstance(ld.draft_design_fee, dict) else None,
        "order_mode": ld.order_mode or "estimate",
        "draft_order": ld.draft_order if isinstance(ld.draft_order, dict) else None,
        "design_fee_id": ld.design_fee_id,
        "design_fee_ref": linked_fee.fee_ref if linked_fee else None,
        "design_fee_name": linked_fee.name if linked_fee else None,
        "design_fee_value": est_fee_val,
        "value": est_order_val,
        "total_estimate": round(total_val, 2),
        "probability": prob,
        "weighted_value": weighted_val,
        "quote_reference": ld.quote_reference or "",
        # Section 4: Stages, Tracking & Notes
        "pipeline_status": ld.pipeline_status or "Enquiry",
        "next_action": ld.next_action or "",
        "next_follow_up_date": ld.next_follow_up_date or "",
        "loss_reason": ld.loss_reason or "",
        "activities": ld.activities if isinstance(ld.activities, list) else [],
        # Conversion
        "converted_client_id": ld.converted_client_id,
        "converted_project_id": ld.converted_project_id,
        "converted_project_key": ld.converted_project_key,
        "converted_at": ld.converted_at,
        "created_at": ld.created_at,
        "updated_at": ld.updated_at,
    }


@router.get("", response_model=List[Dict[str, Any]])
@router.get("/", response_model=List[Dict[str, Any]])
def list_leads(db: Session = Depends(get_db)):
    leads = db.query(Lead).order_by(Lead.id.desc()).all()
    client_map = {c.id: c for c in db.query(Client).all()}
    fee_map = {f.id: f for f in db.query(DesignFee).all()}
    return [serialize_lead(ld, client_map, fee_map) for ld in leads]


@router.get("/design-fees/available", response_model=List[Dict[str, Any]])
def list_available_design_fees(db: Session = Depends(get_db)):
    fees = db.query(DesignFee).order_by(DesignFee.id.desc()).all()
    return [
        {
            "id": f.id,
            "fee_ref": f.fee_ref,
            "name": f.name,
            "fee_type": f.fee_type,
            "fee_value": float(f.fee_value or 0.0),
            "estimated_product_value": _extract_design_fee_product_value(f),
            "sqm": float(f.sqm or 0.0),
            "landscape_sqm": float(f.landscape_sqm or 0.0),
            "status": f.status,
            "project_id": f.project_id,
        }
        for f in fees
    ]


def _apply_lead_payload(ld: Lead, payload: Dict[str, Any], db: Session):
    if "client_id" in payload:
        cid = payload.get("client_id")
        ld.client_id = int(cid) if cid not in (None, "", 0, "0") else None
    if "prospect_name" in payload:
        ld.prospect_name = payload.get("prospect_name")
    if "prospect_company" in payload:
        ld.prospect_company = payload.get("prospect_company")
    if "prospect_email" in payload:
        ld.prospect_email = payload.get("prospect_email")
    if "prospect_phone" in payload:
        ld.prospect_phone = payload.get("prospect_phone")
    if "prospect_type" in payload:
        ld.prospect_type = payload.get("prospect_type") or "Private"
    if "prospect_city" in payload:
        ld.prospect_city = payload.get("prospect_city")

    if "title" in payload and (payload.get("title") or "").strip():
        ld.title = payload["title"].strip()
    if "offering" in payload:
        ld.offering = payload.get("offering")
    if "sqm" in payload:
        ld.sqm = float(payload.get("sqm") or 0.0)
    if "landscape_sqm" in payload:
        ld.landscape_sqm = float(payload.get("landscape_sqm") or 0.0)
    if "site_location" in payload:
        ld.site_location = payload.get("site_location")
    if "target_start_date" in payload:
        ld.target_start_date = payload.get("target_start_date")
    if "start_design_date" in payload:
        ld.start_design_date = payload.get("start_design_date")
    if "start_order_date" in payload:
        ld.start_order_date = payload.get("start_order_date")
    if "expected_close_date" in payload:
        ld.expected_close_date = payload.get("expected_close_date")
    if "source" in payload:
        ld.source = payload.get("source")
    if "owner_name" in payload:
        ld.owner_name = payload.get("owner_name")
    if "owner_email" in payload:
        ld.owner_email = payload.get("owner_email")

    if "estimate_mode" in payload:
        ld.estimate_mode = payload.get("estimate_mode") or "manual"
    if "has_draft_design_fee" in payload:
        ld.has_draft_design_fee = bool(payload.get("has_draft_design_fee"))
    if "draft_design_fee" in payload:
        ld.draft_design_fee = payload.get("draft_design_fee") if isinstance(payload.get("draft_design_fee"), dict) else None
    if "order_mode" in payload:
        ld.order_mode = payload.get("order_mode") or "estimate"
    if "draft_order" in payload:
        ld.draft_order = payload.get("draft_order") if isinstance(payload.get("draft_order"), dict) else None

    if "design_fee_id" in payload:
        dfid = payload.get("design_fee_id")
        ld.design_fee_id = int(dfid) if dfid not in (None, "", 0, "0") else None
    if "design_fee_value" in payload:
        ld.design_fee_value = float(payload.get("design_fee_value") or 0.0)
    if "value" in payload:
        ld.value = float(payload.get("value") or 0.0)
    if "quote_reference" in payload:
        ld.quote_reference = payload.get("quote_reference")

    if "pipeline_status" in payload:
        new_status = payload.get("pipeline_status") or "Enquiry"
        ld.pipeline_status = new_status
        if "probability" not in payload:
            ld.probability = STAGE_PROBABILITIES.get(new_status, 10)
    if "probability" in payload and payload.get("probability") is not None:
        ld.probability = int(payload.get("probability"))

    if "next_action" in payload:
        ld.next_action = payload.get("next_action")
    if "next_follow_up_date" in payload:
        ld.next_follow_up_date = payload.get("next_follow_up_date")
    if "loss_reason" in payload:
        ld.loss_reason = payload.get("loss_reason")
    if "activities" in payload and isinstance(payload.get("activities"), list):
        ld.activities = payload["activities"]


@router.post("", response_model=Dict[str, Any])
@router.post("/", response_model=Dict[str, Any])
def create_lead(payload: Dict[str, Any] = Body(...), db: Session = Depends(get_db)):
    title = (payload.get("title") or "").strip()
    if not title:
        raise HTTPException(status_code=400, detail="Lead / Project title is required")

    now = _now_iso()
    ld = Lead(
        title=title,
        pipeline_status=payload.get("pipeline_status") or "Enquiry",
        probability=STAGE_PROBABILITIES.get(payload.get("pipeline_status") or "Enquiry", 10),
        activities=[{
            "id": str(uuid.uuid4())[:8],
            "type": "Created",
            "note": f"Lead created at stage {payload.get('pipeline_status') or 'Enquiry'}",
            "user": payload.get("owner_name") or "System",
            "timestamp": now,
        }],
        created_at=now,
        updated_at=now,
    )
    _apply_lead_payload(ld, payload, db)
    db.add(ld)
    db.commit()
    db.refresh(ld)

    client_map = {ld.client_id: db.query(Client).filter(Client.id == ld.client_id).first()} if ld.client_id else {}
    fee_map = {ld.design_fee_id: db.query(DesignFee).filter(DesignFee.id == ld.design_fee_id).first()} if ld.design_fee_id else {}
    return serialize_lead(ld, client_map, fee_map)


@router.put("/{lead_id}", response_model=Dict[str, Any])
def update_lead(lead_id: int, payload: Dict[str, Any] = Body(...), db: Session = Depends(get_db)):
    ld = db.query(Lead).filter(Lead.id == lead_id).first()
    if not ld:
        raise HTTPException(status_code=404, detail="Lead not found")

    old_status = ld.pipeline_status
    _apply_lead_payload(ld, payload, db)
    ld.updated_at = _now_iso()

    if ld.pipeline_status != old_status:
        acts = list(ld.activities) if isinstance(ld.activities, list) else []
        acts.insert(0, {
            "id": str(uuid.uuid4())[:8],
            "type": "Stage Change",
            "note": f"Stage moved from {old_status} to {ld.pipeline_status}",
            "user": payload.get("updated_by") or ld.owner_name or "Team",
            "timestamp": ld.updated_at,
        })
        ld.activities = acts

    db.commit()
    db.refresh(ld)
    client_map = {ld.client_id: db.query(Client).filter(Client.id == ld.client_id).first()} if ld.client_id else {}
    fee_map = {ld.design_fee_id: db.query(DesignFee).filter(DesignFee.id == ld.design_fee_id).first()} if ld.design_fee_id else {}
    return serialize_lead(ld, client_map, fee_map)


@router.post("/{lead_id}/activities", response_model=Dict[str, Any])
def add_lead_activity(lead_id: int, payload: Dict[str, Any] = Body(...), db: Session = Depends(get_db)):
    ld = db.query(Lead).filter(Lead.id == lead_id).first()
    if not ld:
        raise HTTPException(status_code=404, detail="Lead not found")

    note = (payload.get("note") or "").strip()
    if not note:
        raise HTTPException(status_code=400, detail="Activity note is required")

    now = _now_iso()
    acts = list(ld.activities) if isinstance(ld.activities, list) else []
    acts.insert(0, {
        "id": str(uuid.uuid4())[:8],
        "type": payload.get("type") or "Note",
        "note": note,
        "user": payload.get("user") or "Team",
        "timestamp": now,
    })
    ld.activities = acts
    ld.updated_at = now
    db.commit()
    db.refresh(ld)
    client_map = {ld.client_id: db.query(Client).filter(Client.id == ld.client_id).first()} if ld.client_id else {}
    fee_map = {ld.design_fee_id: db.query(DesignFee).filter(DesignFee.id == ld.design_fee_id).first()} if ld.design_fee_id else {}
    return serialize_lead(ld, client_map, fee_map)


def _next_fee_ref(db: Session) -> str:
    existing_refs = {r[0] for r in db.query(DesignFee.fee_ref).all() if r[0]}
    n = 101
    while f"DF-{n}" in existing_refs:
        n += 1
    return f"DF-{n}"


def _next_po_number(db: Session, preferred: Optional[str] = None) -> str:
    if preferred:
        clean = preferred.strip()
        if clean and not db.query(Order).filter(Order.po_number == clean).first():
            return clean
    n = 1001
    while db.query(Order).filter(Order.po_number == f"ORD-{n}").first():
        n += 1
    return f"ORD-{n}"


@router.post("/{lead_id}/convert", response_model=Dict[str, Any])
def convert_lead(lead_id: int, payload: Dict[str, Any] = Body(default={}), db: Session = Depends(get_db)):
    """
    Atomically convert a Lead into:
      1. Client in CRM (links existing or creates new if not present)
      2. Project in Projects (creates new if not present)
      3. Draft Design Fee (if drafted on Lead) -> DesignFee table as Pending/Draft
      4. Full Order / BOQ (if drafted on Lead) -> Order + OrderItems as Pending
      5. Marks Lead as Converted
    """
    ld = db.query(Lead).filter(Lead.id == lead_id).first()
    if not ld:
        raise HTTPException(status_code=404, detail="Lead not found")
    if (ld.pipeline_status or "").lower() == "converted" and ld.converted_project_id:
        raise HTTPException(status_code=400, detail="Lead has already been converted")

    now = _now_iso()

    # 1. Resolve or create Client
    client_obj = None
    if ld.client_id:
        client_obj = db.query(Client).filter(Client.id == ld.client_id).first()

    client_name_candidate = (
        payload.get("client_name")
        or ld.prospect_company
        or ld.prospect_name
        or f"{ld.title} Client"
    ).strip()

    if not client_obj:
        client_obj = db.query(Client).filter(Client.name.ilike(client_name_candidate)).first()

    created_new_client = False
    if not client_obj:
        client_obj = Client(
            name=client_name_candidate,
            company=ld.prospect_company or client_name_candidate,
            type=ld.prospect_type or "Private",
            email=ld.prospect_email,
            phone=ld.prospect_phone,
            status="Active",
            date_started=now[:10],
            activities=[{
                "id": str(uuid.uuid4())[:8],
                "type": "Lead Converted",
                "summary": f"Client created automatically from Lead: {ld.title}",
                "date": now[:10],
            }],
        )
        db.add(client_obj)
        db.flush()
        created_new_client = True

    # 2. Resolve or create Project
    base_key = (
        (payload.get("project_name") or ld.title or "new-project")
        .lower()
        .strip()
        .replace(" ", "-")
    )
    base_key = re.sub(r"[^a-z0-9\-]", "", base_key).strip("-") or f"lead-{ld.id}"
    p_key = base_key
    suffix = 1
    while db.query(Project).filter(Project.project_key == p_key).first():
        suffix += 1
        p_key = f"{base_key}-{suffix}"

    active_rates = get_active_global_design_rates(db)
    project_obj = Project(
        name=(payload.get("project_name") or ld.title).strip(),
        project_key=p_key,
        client_name=client_obj.name,
        pm_name=payload.get("pm_name") or ld.owner_name or "",
        offering=ld.offering or "Design & Supply",
        sqm=str(int(ld.sqm)) if ld.sqm else "",
        status="On track",
        start_date=ld.start_design_date or ld.start_order_date or ld.target_start_date or now[:10],
        deadline=ld.expected_close_date or "TBD",
        complete_status="Ongoing",
        target_margin=39.0,
        actual_margin=39.0,
        design_fee=float(ld.design_fee_value or 0.0),
        design_fee_rates_snapshot=active_rates,
        design_fee_rates_original=active_rates,
        project_metadata={
            "converted_from_lead_id": ld.id,
            "site_location": ld.site_location or "",
            "start_design_date": ld.start_design_date or "",
            "start_order_date": ld.start_order_date or "",
            "estimated_order_value": float(ld.value or 0.0),
            "quote_reference": ld.quote_reference or "",
        },
    )
    db.add(project_obj)
    db.flush()

    # 3. Create DesignFee in Design module (Draft/Pending) if drafted on Lead
    created_design_fee = None
    if ld.has_draft_design_fee and isinstance(ld.draft_design_fee, dict):
        ddf = ld.draft_design_fee
        fee_ref = _next_fee_ref(db)
        fee_val = float(ddf.get("feeValue") or ld.design_fee_value or 0.0)
        created_design_fee = DesignFee(
            fee_ref=fee_ref,
            project_id=project_obj.id,
            project_key=project_obj.project_key,
            name=ddf.get("name") or f"{ld.title} Design Fee",
            sqm=float(ddf.get("livingArea") or ld.sqm or 0.0),
            landscape_sqm=float(ddf.get("landscapeArea") or ld.landscape_sqm or 0.0),
            fee_type=ddf.get("feeType") or "Signature",
            flat_base_fee=float(ddf.get("flatBaseFee") or 50000.0),
            fee_value=fee_val,
            paid=0.0,
            outstanding=fee_val,
            margin=float(ddf.get("margin") or 18.0),
            status="Draft",
            creation_date=now[:10],
            fee_json=ddf,
        )
        db.add(created_design_fee)
        db.flush()
        ld.design_fee_id = created_design_fee.id
    elif ld.design_fee_id:
        df = db.query(DesignFee).filter(DesignFee.id == ld.design_fee_id).first()
        if df and not df.project_id:
            df.project_id = project_obj.id
            df.project_key = project_obj.project_key

    # 4. Create Order in Orders module (Pending) ONLY if Full Order / BOQ was drafted
    created_order = None
    if (ld.order_mode or "") == "full_order" and isinstance(ld.draft_order, dict):
        dord = ld.draft_order
        items = dord.get("items") if isinstance(dord.get("items"), list) else []
        po_num = _next_po_number(db, dord.get("quote_reference") or ld.quote_reference)
        order_val = float(dord.get("total_value") or ld.value or 0.0)
        created_order = Order(
            project_id=project_obj.id,
            project_key=project_obj.project_key,
            po_number=po_num,
            quote_name=dord.get("order_name") or ld.title,
            status="Pending",
            value=order_val,
            paid=0.0,
            outstanding=order_val,
            items_count=float(len(items)),
            order_date=ld.start_order_date or now[:10],
            pm_name=ld.owner_name or "",
            client_name=client_obj.name,
            notes=dord.get("notes") or f"Converted from Lead #{ld.id}",
        )
        db.add(created_order)
        db.flush()

        for idx, it in enumerate(items):
            qty = float(it.get("qty") or 0.0)
            unit_retail = float(it.get("unit_price") or 0.0)
            unit_cost = float(it.get("cost_price") or 0.0)
            db.add(OrderItem(
                id=f"{po_num}-IT-{idx+1}-{str(uuid.uuid4())[:4]}",
                order_id=po_num,
                qty=qty,
                code=it.get("code") or "",
                one_one_code=it.get("code") or "",
                description=it.get("description") or "Item",
                unit_cost=unit_cost,
                unit_trade=unit_retail,
                unit_retail=unit_retail,
            ))

    # 5. Mark Lead as Converted
    ld.client_id = client_obj.id
    ld.pipeline_status = "Converted"
    ld.probability = 100
    ld.converted_client_id = client_obj.id
    ld.converted_project_id = project_obj.id
    ld.converted_project_key = project_obj.project_key
    ld.converted_at = now
    ld.updated_at = now

    summary_parts = [f"Client '{client_obj.name}'", f"Project '{project_obj.name}'"]
    if created_design_fee:
        summary_parts.append(f"Design Fee '{created_design_fee.fee_ref}' (Draft/Pending)")
    if created_order:
        summary_parts.append(f"Order '{created_order.po_number}' (Pending)")

    acts = list(ld.activities) if isinstance(ld.activities, list) else []
    acts.insert(0, {
        "id": str(uuid.uuid4())[:8],
        "type": "Converted",
        "note": "Converted to " + ", ".join(summary_parts),
        "user": payload.get("converted_by") or ld.owner_name or "Team",
        "timestamp": now,
    })
    ld.activities = acts

    db.commit()
    db.refresh(ld)

    return {
        "status": "converted",
        "created_new_client": created_new_client,
        "client": {"id": client_obj.id, "name": client_obj.name},
        "project": {"id": project_obj.id, "project_key": project_obj.project_key, "name": project_obj.name},
        "design_fee": {"id": created_design_fee.id, "fee_ref": created_design_fee.fee_ref} if created_design_fee else None,
        "order": {"id": created_order.id, "po_number": created_order.po_number} if created_order else None,
        "lead": serialize_lead(ld, {client_obj.id: client_obj}, {}),
    }


@router.delete("/{lead_id}")
def delete_lead(lead_id: int, db: Session = Depends(get_db)):
    ld = db.query(Lead).filter(Lead.id == lead_id).first()
    if not ld:
        raise HTTPException(status_code=404, detail="Lead not found")
    db.delete(ld)
    db.commit()
    return {"status": "deleted", "id": lead_id}
