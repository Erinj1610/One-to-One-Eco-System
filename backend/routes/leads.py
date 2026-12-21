import re
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Body, Depends, HTTPException
from sqlalchemy.orm import Session

from database.cloud_sql import get_db
from models.orm_models import Client, DesignFee, Lead, Order, Project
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
        "fittings",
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
    fees_by_lead: Optional[Dict[int, List[DesignFee]]] = None,
    orders_by_lead: Optional[Dict[int, List[Order]]] = None,
    fee_by_id: Optional[Dict[int, DesignFee]] = None,
    order_by_id: Optional[Dict[int, Order]] = None,
) -> Dict[str, Any]:
    linked_client = client_map.get(ld.client_id) if (client_map and ld.client_id) else None

    # Gather all DesignFees linked to this lead (by lead_id or legacy design_fee_id)
    lead_fees: List[DesignFee] = list(fees_by_lead.get(ld.id, [])) if fees_by_lead else []
    if ld.design_fee_id and fee_by_id and ld.design_fee_id in fee_by_id:
        if not any(f.id == ld.design_fee_id for f in lead_fees):
            lead_fees.insert(0, fee_by_id[ld.design_fee_id])

    # Gather all Orders (including Sub-Orders) linked to this lead
    lead_orders: List[Order] = list(orders_by_lead.get(ld.id, [])) if orders_by_lead else []
    if ld.order_id and order_by_id and ld.order_id in order_by_id:
        if not any(o.id == ld.order_id for o in lead_orders):
            lead_orders.insert(0, order_by_id[ld.order_id])

    primary_fee = lead_fees[0] if lead_fees else None
    master_orders = [o for o in lead_orders if not getattr(o, "is_sub_order", False)]
    primary_order = master_orders[0] if master_orders else (lead_orders[0] if lead_orders else None)

    prob = ld.probability if ld.probability is not None else STAGE_PROBABILITIES.get(ld.pipeline_status or "Enquiry", 10)
    est_fee_val = sum(float(f.fee_value or 0.0) for f in lead_fees) if lead_fees else float(ld.design_fee_value or 0.0)
    est_fee_product_val = sum(_extract_design_fee_product_value(f) for f in lead_fees) if lead_fees else 0.0

    if lead_orders:
        # Sum master orders (or all if no master) so sub-orders aren't double-counted
        est_order_val = sum(float(o.value or 0.0) for o in master_orders) if master_orders else sum(float(o.value or 0.0) for o in lead_orders)
    elif (ld.order_mode or "") == "none" and lead_fees and est_fee_product_val > 0:
        est_order_val = est_fee_product_val
    else:
        est_order_val = float(ld.value or 0.0)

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
        # Section 3: Quotes & Estimates (Multi-DesignFee & Multi-Order/Sub-Order)
        "estimate_mode": ld.estimate_mode or "manual",
        "has_draft_design_fee": bool(ld.has_draft_design_fee or lead_fees),
        "draft_design_fee": ld.draft_design_fee if isinstance(ld.draft_design_fee, dict) else None,
        "order_mode": "full_order" if lead_orders else (ld.order_mode or "estimate"),
        "draft_order": ld.draft_order if isinstance(ld.draft_order, dict) else None,
        "design_fee_id": primary_fee.id if primary_fee else ld.design_fee_id,
        "design_fee_ref": primary_fee.fee_ref if primary_fee else None,
        "design_fee_name": primary_fee.name if primary_fee else None,
        "design_fee_status": primary_fee.status if primary_fee else None,
        "design_fee_product_est": est_fee_product_val,
        "design_fee_value": round(est_fee_val, 2),
        "design_fees": [
            {
                "id": f.id,
                "fee_ref": f.fee_ref,
                "name": f.name,
                "fee_value": float(f.fee_value or 0.0),
                "product_est": _extract_design_fee_product_value(f),
                "status": f.status,
            }
            for f in lead_fees
        ],
        "order_id": primary_order.id if primary_order else ld.order_id,
        "order_po_number": primary_order.po_number if primary_order else ld.order_po_number,
        "order_quote_name": primary_order.quote_name if primary_order else None,
        "order_status": primary_order.status if primary_order else None,
        "order_items_count": float(primary_order.items_count or 0) if primary_order else 0,
        "orders": [
            {
                "id": o.id,
                "po_number": o.po_number,
                "quote_name": o.quote_name,
                "value": float(o.value or 0.0),
                "status": o.status,
                "items_count": float(o.items_count or 0),
                "is_sub_order": bool(getattr(o, "is_sub_order", False)),
                "parent_po_number": getattr(o, "parent_po_number", None),
                "phase_name": getattr(o, "phase_name", None),
            }
            for o in lead_orders
        ],
        "value": round(est_order_val, 2),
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


def _load_maps(db: Session, ld: Optional[Lead] = None):
    client_map = {c.id: c for c in db.query(Client).all()}
    all_fees = db.query(DesignFee).all()
    all_orders = db.query(Order).all()

    fee_by_id = {f.id: f for f in all_fees}
    order_by_id = {o.id: o for o in all_orders}

    fees_by_lead: Dict[int, List[DesignFee]] = {}
    for f in all_fees:
        lid = getattr(f, "lead_id", None)
        if not lid and f.project_key and str(f.project_key).startswith("lead-"):
            try:
                lid = int(str(f.project_key).replace("lead-", ""))
            except ValueError:
                lid = None
        if lid:
            fees_by_lead.setdefault(lid, []).append(f)

    orders_by_lead: Dict[int, List[Order]] = {}
    for o in all_orders:
        lid = getattr(o, "lead_id", None)
        if not lid and o.project_key and str(o.project_key).startswith("lead-"):
            try:
                lid = int(str(o.project_key).replace("lead-", ""))
            except ValueError:
                lid = None
        if lid:
            orders_by_lead.setdefault(lid, []).append(o)

    return client_map, fees_by_lead, orders_by_lead, fee_by_id, order_by_id


@router.get("", response_model=List[Dict[str, Any]])
@router.get("/", response_model=List[Dict[str, Any]])
def list_leads(db: Session = Depends(get_db)):
    leads = db.query(Lead).order_by(Lead.id.desc()).all()
    c_map, f_by_l, o_by_l, f_by_id, o_by_id = _load_maps(db)
    return [serialize_lead(ld, c_map, f_by_l, o_by_l, f_by_id, o_by_id) for ld in leads]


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
            "is_lead": bool(getattr(f, "is_lead", False)),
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
    c_map, f_by_l, o_by_l, f_by_id, o_by_id = _load_maps(db, ld)
    return serialize_lead(ld, c_map, f_by_l, o_by_l, f_by_id, o_by_id)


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
    c_map, f_by_l, o_by_l, f_by_id, o_by_id = _load_maps(db, ld)
    return serialize_lead(ld, c_map, f_by_l, o_by_l, f_by_id, o_by_id)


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
    c_map, f_by_l, o_by_l, f_by_id, o_by_id = _load_maps(db, ld)
    return serialize_lead(ld, c_map, f_by_l, o_by_l, f_by_id, o_by_id)


def _next_fee_ref(db: Session) -> str:
    existing_refs = {r[0] for r in db.query(DesignFee.fee_ref).all() if r[0]}
    n = 101
    while f"DF-{n}" in existing_refs:
        n += 1
    return f"DF-{n}"


def _next_lead_po_number(db: Session, lead_id: int) -> str:
    n = 1
    while True:
        candidate = f"LEAD-{lead_id}-ORD" if n == 1 else f"LEAD-{lead_id}-ORD-{n}"
        if not db.query(Order).filter(Order.po_number == candidate).first():
            return candidate
        n += 1


@router.post("/{lead_id}/create-design-fee", response_model=Dict[str, Any])
def create_lead_design_fee(lead_id: int, payload: Dict[str, Any] = Body(default={}), db: Session = Depends(get_db)):
    """Create a new DesignFee tagged is_lead=True so multiple Design Fees can be built in the full Design module."""
    ld = db.query(Lead).filter(Lead.id == lead_id).first()
    if not ld:
        raise HTTPException(status_code=404, detail="Lead not found")

    existing_count = db.query(DesignFee).filter(DesignFee.lead_id == ld.id).count()
    default_name = f"{ld.title} Design Fee" if existing_count == 0 else f"{ld.title} Design Fee #{existing_count + 1}"
    fee_name = (payload.get("name") or default_name).strip()

    fee_ref = _next_fee_ref(db)
    p_key = f"lead-{ld.id}"
    now_date = _now_iso()[:10]
    df = DesignFee(
        fee_ref=fee_ref,
        project_id=None,
        project_key=p_key,
        name=fee_name,
        sqm=float(ld.sqm or 1000.0),
        landscape_sqm=float(ld.landscape_sqm or 500.0),
        fee_type="Signature",
        flat_base_fee=50000.0,
        fee_value=0.0,
        paid=0.0,
        outstanding=0.0,
        margin=18.0,
        status="Draft",
        creation_date=now_date,
        is_lead=True,
        lead_id=ld.id,
        fee_json={
            "id": fee_ref,
            "name": fee_name,
            "sqm": float(ld.sqm or 1000.0),
            "landscapeSqm": float(ld.landscape_sqm or 500.0),
            "feeType": "Signature",
            "status": "Draft",
            "date": now_date,
            "feeValue": 0.0,
            "paid": 0,
            "outstanding": 0.0,
            "is_lead": True,
            "lead_id": ld.id,
        },
    )
    db.add(df)
    db.flush()
    if not ld.design_fee_id:
        ld.design_fee_id = df.id
    ld.has_draft_design_fee = True
    ld.updated_at = _now_iso()
    db.commit()
    return {"fee_ref": df.fee_ref, "id": df.id, "project_key": p_key, "name": df.name}


@router.post("/{lead_id}/create-order", response_model=Dict[str, Any])
def create_lead_order(lead_id: int, payload: Dict[str, Any] = Body(default={}), db: Session = Depends(get_db)):
    """Create a new Order tagged is_lead=True so multiple Orders & Sub-Orders can be built in the full Orders module."""
    ld = db.query(Lead).filter(Lead.id == lead_id).first()
    if not ld:
        raise HTTPException(status_code=404, detail="Lead not found")

    existing_count = db.query(Order).filter(Order.lead_id == ld.id, Order.is_sub_order.isnot(True)).count()
    default_qname = ld.title if existing_count == 0 else f"{ld.title} — Order #{existing_count + 1}"
    q_name = (payload.get("quote_name") or default_qname).strip()

    po_num = _next_lead_po_number(db, ld.id)
    p_key = f"lead-{ld.id}"
    now_date = _now_iso()[:10]
    client_label = ld.prospect_company or ld.prospect_name or "Lead Prospect"
    if ld.client_id:
        c = db.query(Client).filter(Client.id == ld.client_id).first()
        if c:
            client_label = c.company or c.name

    order = Order(
        project_id=None,
        project_key=p_key,
        po_number=po_num,
        quote_name=q_name,
        status="Pending",
        value=0.0,
        paid=0.0,
        outstanding=0.0,
        items_count=0.0,
        order_date=ld.start_order_date or now_date,
        pm_name=ld.owner_name or "",
        client_name=client_label,
        is_lead=True,
        lead_id=ld.id,
        notes=f"Lead Draft Order for Lead #{ld.id}",
    )
    db.add(order)
    db.flush()
    if not ld.order_id:
        ld.order_id = order.id
        ld.order_po_number = order.po_number
    ld.order_mode = "full_order"
    ld.updated_at = _now_iso()
    db.commit()
    return {"id": order.id, "po_number": order.po_number, "project_key": p_key, "quote_name": order.quote_name}


@router.post("/{lead_id}/convert", response_model=Dict[str, Any])
def convert_lead(lead_id: int, payload: Dict[str, Any] = Body(default={}), db: Session = Depends(get_db)):
    """
    Atomically convert a Lead into:
      1. Client in CRM (links existing or creates new)
      2. Project in Projects
      3. Promotes ALL Lead DesignFees (is_lead=True -> False, status=Draft) to the Project
      4. Promotes ALL Lead Orders & Sub-Orders (is_lead=True -> False, status=Pending) to the Project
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

    # 3. Promote ALL linked DesignFees
    lead_key = f"lead-{ld.id}"
    fees_to_promote = db.query(DesignFee).filter(
        (DesignFee.lead_id == ld.id) | (DesignFee.project_key == lead_key) | (DesignFee.id == ld.design_fee_id)
    ).all()
    promoted_dfs = []
    total_df_val = 0.0
    for df in fees_to_promote:
        df.is_lead = False
        df.project_id = project_obj.id
        df.project_key = project_obj.project_key
        if isinstance(df.fee_json, dict):
            fj = dict(df.fee_json)
            fj["is_lead"] = False
            df.fee_json = fj
        total_df_val += float(df.fee_value or 0.0)
        promoted_dfs.append(df)
    if promoted_dfs:
        project_obj.design_fee = total_df_val

    # 4. Promote ALL linked Orders AND Sub-Orders
    orders_to_promote = db.query(Order).filter(
        (Order.lead_id == ld.id) | (Order.project_key == lead_key) | (Order.id == ld.order_id)
    ).all()
    promoted_orders = []
    for ord_obj in orders_to_promote:
        ord_obj.is_lead = False
        ord_obj.project_id = project_obj.id
        ord_obj.project_key = project_obj.project_key
        ord_obj.client_name = client_obj.name
        ord_obj.pm_name = project_obj.pm_name
        if (ord_obj.status or "").lower() in ("draft", ""):
            ord_obj.status = "Pending"
        promoted_orders.append(ord_obj)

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
    if promoted_dfs:
        summary_parts.append(f"{len(promoted_dfs)} Design Fee(s) (Draft/Pending)")
    if promoted_orders:
        summary_parts.append(f"{len(promoted_orders)} Order(s)/Sub-Order(s) (Pending)")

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
    try:
        from services.google_drive_service import move_lead_folder_to_project
        move_lead_folder_to_project(ld, project_obj, db)
        db.commit()
    except Exception as drive_move_err:
        print(f"Notice: Lead Drive folder move skipped: {drive_move_err}")
    c_map, f_by_l, o_by_l, f_by_id, o_by_id = _load_maps(db, ld)

    return {
        "status": "converted",
        "created_new_client": created_new_client,
        "client": {"id": client_obj.id, "name": client_obj.name},
        "project": {"id": project_obj.id, "project_key": project_obj.project_key, "name": project_obj.name},
        "design_fees": [{"id": d.id, "fee_ref": d.fee_ref} for d in promoted_dfs],
        "orders": [{"id": o.id, "po_number": o.po_number, "is_sub_order": bool(o.is_sub_order)} for o in promoted_orders],
        "lead": serialize_lead(ld, c_map, f_by_l, o_by_l, f_by_id, o_by_id),
    }


@router.delete("/{lead_id}")
def delete_lead(lead_id: int, db: Session = Depends(get_db)):
    ld = db.query(Lead).filter(Lead.id == lead_id).first()
    if not ld:
        raise HTTPException(status_code=404, detail="Lead not found")
    lead_key = f"lead-{ld.id}"
    for df in db.query(DesignFee).filter(((DesignFee.lead_id == ld.id) | (DesignFee.project_key == lead_key)) & DesignFee.is_lead.is_(True)).all():
        db.delete(df)
    for ord_obj in db.query(Order).filter(((Order.lead_id == ld.id) | (Order.project_key == lead_key)) & Order.is_lead.is_(True)).all():
        db.delete(ord_obj)
    db.delete(ld)
    db.commit()
    return {"status": "deleted", "id": lead_id}
