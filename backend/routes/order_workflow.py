from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from datetime import datetime, timezone

from database.cloud_sql import get_db
from models.orm_models import Order, OrderItem, OrderWorkflowEvent

router = APIRouter()

DEPARTMENTS = [
    "Design / Takeoff",
    "PM",
    "Stock Check",
    "Purchasing",
    "Warehouse / Receiving",
    "Invoicing",
    "Packing / Logistics",
    "Finance",
]

STAGES = [
    {"id": "lead_design", "label": "Lead / Design", "dept": "Design / Takeoff"},
    {"id": "takeoff_spec", "label": "Takeoff & Spec", "dept": "Design / Takeoff"},
    {"id": "boq_pricing", "label": "BOQ & Margin", "dept": "PM"},
    {"id": "quote_pf_sent", "label": "Quote / PF Sent", "dept": "PM"},
    {"id": "stock_check", "label": "Stock Check", "dept": "Stock Check"},
    {"id": "purchasing_receiving", "label": "Purchasing & Receiving", "dept": "Purchasing"},
    {"id": "picking_invoicing", "label": "Picking & Invoicing", "dept": "Invoicing"},
    {"id": "packing_delivery", "label": "Packing & Delivery", "dept": "Packing / Logistics"},
]


class SendBackRequest(BaseModel):
    target_department: str
    reason: str
    note: Optional[str] = None
    from_stage: Optional[str] = None
    created_by: Optional[str] = "User"


class ResolveWorkflowEventRequest(BaseModel):
    resolved_by: Optional[str] = "User"
    resolution_note: Optional[str] = None


def _find_order(po_number: str, db: Session) -> Optional[Order]:
    ord_obj = db.query(Order).filter(Order.po_number == po_number).first()
    if not ord_obj and po_number.isdigit():
        ord_obj = db.query(Order).filter(Order.id == int(po_number)).first()
    return ord_obj


def compute_order_workflow_snapshot(order: Order, items: List[OrderItem]) -> Dict[str, Any]:
    active_items = [
        it for it in items
        if not getattr(it, "is_credit", False)
        and (getattr(it, "revision_status", "Active") or "Active") not in ("Swapped", "SwappedCredit")
        and float(it.qty or 0) > 0
    ]
    total_qty = sum(float(it.qty or 0) for it in active_items)

    def _pct(val: float) -> int:
        if total_qty <= 0:
            return 0
        return min(100, max(0, round((val / total_qty) * 100)))

    po_qty_sum = sum(
        min(float(it.qty or 0), float(it.po_qty_ordered or 0) if (it.po_qty_ordered or 0) > 0 else (float(it.qty or 0) if (it.po_ref or "").strip() else 0.0))
        for it in active_items
    )
    rec_qty_sum = sum(min(float(it.qty or 0), float(it.received_qty or 0)) for it in active_items)
    picked_qty_sum = sum(
        min(float(it.qty or 0), float(it.received_qty or 0) + float(it.stock_on_hand or 0))
        for it in active_items
    )
    inv_qty_sum = sum(min(float(it.qty or 0), float(it.invoice_qty or 0)) for it in active_items)
    del_qty_sum = sum(min(float(it.qty or 0), float(it.delivery_qty or 0)) for it in active_items)

    po_ordered_pct = _pct(po_qty_sum)
    received_pct = _pct(rec_qty_sum)
    picked_pct = _pct(picked_qty_sum)
    invoiced_pct = _pct(inv_qty_sum)
    delivered_pct = _pct(del_qty_sum)

    paid = float(order.paid or 0.0)
    raw_status = (order.status or "Draft").strip().lower()
    td = order.takeoff_data if isinstance(order.takeoff_data, dict) else {}
    has_takeoff = len(td.get("countUpRows") or []) > 0
    has_boq = len(active_items) > 0
    has_quote_sent = bool((order.pf_number or "").strip() or (order.quotation_sent_date or "").strip() or raw_status == "pending")

    # An order cannot enter fulfillment (Stages 5-8) while Draft, or while Pending / unpaid with no PO/GRN/Invoice
    is_truly_pending_or_draft = (
        raw_status == "draft"
        or (paid <= 0 and (raw_status == "pending" or (po_ordered_pct == 0 and received_pct == 0 and invoiced_pct == 0)))
    )
    if is_truly_pending_or_draft:
        is_ongoing = False
        is_complete = False
        po_ordered_pct = 0
        received_pct = 0
        picked_pct = 0
        invoiced_pct = 0
        delivered_pct = 0
        if raw_status == "draft":
            if has_boq:
                current_stage = "boq_pricing"
            elif has_takeoff:
                current_stage = "takeoff_spec"
            else:
                current_stage = "lead_design"
        else:
            current_stage = "quote_pf_sent"
    else:
        is_ongoing = paid > 0 or raw_status == "ongoing" or po_ordered_pct > 0 or received_pct > 0 or invoiced_pct > 0 or delivered_pct > 0
        is_complete = raw_status in ("complete", "completed") or (
            total_qty > 0 and delivered_pct == 100 and invoiced_pct == 100
        )

        if is_complete:
            current_stage = "packing_delivery"
        elif is_ongoing:
            if invoiced_pct >= 100 or delivered_pct > 0:
                current_stage = "packing_delivery"
            elif picked_pct > 0 or received_pct > 0 or invoiced_pct > 0:
                current_stage = "picking_invoicing"
            elif bool(getattr(order, "stock_checked", False)) or po_ordered_pct > 0:
                current_stage = "purchasing_receiving"
            else:
                current_stage = "stock_check"
        elif has_quote_sent:
            current_stage = "quote_pf_sent"
        elif has_boq:
            current_stage = "boq_pricing"
        elif has_takeoff:
            current_stage = "takeoff_spec"
        else:
            current_stage = "lead_design"

    return {
        "current_stage": current_stage,
        "is_ongoing": is_ongoing,
        "is_complete": is_complete,
        "stock_checked": bool(getattr(order, "stock_checked", False)),
        "ongoing_metrics": {
            "po_ordered_pct": po_ordered_pct,
            "received_pct": received_pct,
            "picked_pct": picked_pct,
            "invoiced_pct": invoiced_pct,
            "delivered_pct": delivered_pct,
        },
    }


def emit_spec_change_alerts_on_swap(
    db: Session,
    order: Order,
    orig_item: OrderItem,
    rep_code: str,
    swap_qty: float,
    rep_qty: float,
    reason_clean: str,
    performed_by: str,
    ctx: Dict[str, Any],
) -> None:
    """
    When an Item Swap happens on an order, automatically notify downstream departments
    whose work is affected (PO to cancel/amend, received stock NOT to pack, invoice to credit).
    """
    orig_code = orig_item.code or orig_item.one_one_code or orig_item.description or "Item"
    po_ref = (orig_item.po_ref or "").strip()
    po_alloc = float(ctx.get("po_allocated_qty") or orig_item.po_qty_ordered or 0)
    rec_qty = float(orig_item.received_qty or 0)
    inv_qty = float(orig_item.invoice_qty or 0)
    inv_ref = (orig_item.invoice_ref or "").strip()
    del_qty = float(ctx.get("delivered_qty") or orig_item.delivery_qty or 0)
    stock_checked = bool(getattr(order, "stock_checked", False))

    alerts: List[tuple] = []
    if po_ref or po_alloc > 0:
        alerts.append((
            "Purchasing",
            f"Spec Changed — Cancel/Amend PO {po_ref or ''}".strip(),
            f"{swap_qty:g}× {orig_code} swapped to {rep_qty:g}× {rep_code}. Cancel/amend existing PO and order replacement. Reason: {reason_clean}",
        ))
    if rec_qty > 0 or del_qty > 0 or stock_checked:
        alerts.append((
            "Packing / Logistics",
            f"DO NOT PACK {orig_code} — Spec Changed",
            f"{swap_qty:g}× {orig_code} was swapped to {rep_qty:g}× {rep_code}. Hold from packing / return picked stock. Reason: {reason_clean}",
        ))
    if inv_qty > 0 or inv_ref or bool(ctx.get("phase_has_invoice")):
        alerts.append((
            "Invoicing",
            f"Credit Note Needed — {orig_code} Swapped",
            f"{swap_qty:g}× {orig_code} ({inv_ref or 'Invoiced'}) swapped to {rep_qty:g}× {rep_code}. Issue credit/adjustment. Reason: {reason_clean}",
        ))

    # If ongoing with none of the specific flags above yet, notify PM/Purchasing awareness
    if not alerts and (float(order.paid or 0) > 0 or (order.status or "").lower() == "ongoing"):
        alerts.append((
            "Purchasing",
            f"Spec Changed on Ongoing Order — {orig_code}",
            f"{swap_qty:g}× {orig_code} swapped to {rep_qty:g}× {rep_code}. Review stock/purchasing impact. Reason: {reason_clean}",
        ))

    for dept, reason_txt, note_txt in alerts:
        db.add(OrderWorkflowEvent(
            order_po=order.po_number,
            project_key=order.project_key,
            event_type="SPEC_CHANGE_ALERT",
            from_stage="boq_pricing",
            to_stage="boq_pricing",
            target_department=dept,
            reason=reason_txt,
            note=note_txt,
            status="OPEN",
            created_by=performed_by or "User",
            metadata_json={
                "original_code": orig_code,
                "replacement_code": rep_code,
                "swap_qty": swap_qty,
                "rep_qty": rep_qty,
                "po_ref": po_ref or None,
                "invoice_ref": inv_ref or None,
            },
        ))


def _serialize_event(ev: OrderWorkflowEvent, order_obj: Optional[Order] = None) -> Dict[str, Any]:
    return {
        "id": ev.id,
        "order_po": ev.order_po,
        "project_key": ev.project_key or (order_obj.project_key if order_obj else None),
        "quote_name": order_obj.quote_name if order_obj else None,
        "pm_name": order_obj.pm_name if order_obj else None,
        "client_name": (order_obj.client_company or order_obj.client_name or order_obj.client) if order_obj else None,
        "event_type": ev.event_type,
        "from_stage": ev.from_stage,
        "to_stage": ev.to_stage,
        "target_department": ev.target_department,
        "reason": ev.reason,
        "note": ev.note,
        "status": ev.status,
        "created_by": ev.created_by,
        "resolved_by": ev.resolved_by,
        "resolved_at": ev.resolved_at.isoformat() if ev.resolved_at else None,
        "resolution_note": ev.resolution_note,
        "metadata": ev.metadata_json or {},
        "created_at": ev.created_at.isoformat() if ev.created_at else None,
    }


@router.get("/order/{po_number}")
def get_order_workflow(po_number: str, db: Session = Depends(get_db)):
    order = _find_order(po_number, db)
    if not order:
        raise HTTPException(status_code=404, detail=f"Order {po_number} not found")

    items = db.query(OrderItem).filter(OrderItem.order_id == order.po_number).all()
    snapshot = compute_order_workflow_snapshot(order, items)

    events = (
        db.query(OrderWorkflowEvent)
        .filter(OrderWorkflowEvent.order_po == order.po_number)
        .order_by(OrderWorkflowEvent.created_at.desc(), OrderWorkflowEvent.id.desc())
        .all()
    )
    open_alerts = [_serialize_event(ev, order) for ev in events if ev.status == "OPEN"]
    timeline = [_serialize_event(ev, order) for ev in events]

    return {
        "po_number": order.po_number,
        "status": order.status,
        "stages": STAGES,
        "departments": DEPARTMENTS,
        **snapshot,
        "open_alerts": open_alerts,
        "timeline": timeline,
    }


@router.post("/order/{po_number}/send-back")
def send_back_order(po_number: str, payload: SendBackRequest, db: Session = Depends(get_db)):
    order = _find_order(po_number, db)
    if not order:
        raise HTTPException(status_code=404, detail=f"Order {po_number} not found")

    dept = (payload.target_department or "").strip()
    reason = (payload.reason or "").strip()
    if not dept or not reason:
        raise HTTPException(status_code=400, detail="Target department and reason are required.")

    ev = OrderWorkflowEvent(
        order_po=order.po_number,
        project_key=order.project_key,
        event_type="SEND_BACK",
        from_stage=payload.from_stage,
        target_department=dept,
        reason=reason,
        note=(payload.note or "").strip() or None,
        status="OPEN",
        created_by=payload.created_by or "User",
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)
    return {"status": "ok", "event": _serialize_event(ev, order)}


@router.post("/events/{event_id}/resolve")
def resolve_workflow_event(event_id: int, payload: ResolveWorkflowEventRequest, db: Session = Depends(get_db)):
    ev = db.query(OrderWorkflowEvent).filter(OrderWorkflowEvent.id == event_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Workflow event not found")

    ev.status = "RESOLVED"
    ev.resolved_by = payload.resolved_by or "User"
    ev.resolved_at = datetime.now(timezone.utc)
    ev.resolution_note = (payload.resolution_note or "").strip() or "Resolved and returned to flow."
    db.add(ev)

    # Log resolution in timeline
    log_ev = OrderWorkflowEvent(
        order_po=ev.order_po,
        project_key=ev.project_key,
        event_type="RESOLVED",
        from_stage=ev.target_department,
        to_stage=ev.from_stage,
        target_department=ev.target_department,
        reason=f"Resolved: {ev.reason}",
        note=ev.resolution_note,
        status="INFO",
        created_by=payload.resolved_by or "User",
        metadata_json={"resolved_event_id": ev.id},
    )
    db.add(log_ev)
    db.commit()
    return {"status": "ok", "resolved_id": ev.id}


@router.get("/inbox")
def get_workflow_inbox(
    department: Optional[str] = Query(None),
    status: str = Query("OPEN"),
    db: Session = Depends(get_db),
):
    q = db.query(OrderWorkflowEvent).filter(OrderWorkflowEvent.status == status)
    if department and department.strip().upper() != "ALL":
        q = q.filter(OrderWorkflowEvent.target_department == department.strip())

    events = q.order_by(OrderWorkflowEvent.created_at.desc(), OrderWorkflowEvent.id.desc()).limit(200).all()
    po_nums = list({ev.order_po for ev in events if ev.order_po})
    orders_map = {}
    if po_nums:
        for o in db.query(Order).filter(Order.po_number.in_(po_nums)).all():
            orders_map[o.po_number] = o

    # Department counts for OPEN items
    all_open = db.query(OrderWorkflowEvent.target_department).filter(OrderWorkflowEvent.status == "OPEN").all()
    dept_counts: Dict[str, int] = {}
    for (d_name,) in all_open:
        if d_name:
            dept_counts[d_name] = dept_counts.get(d_name, 0) + 1

    return {
        "departments": DEPARTMENTS,
        "dept_counts": dept_counts,
        "total_open": sum(dept_counts.values()),
        "items": [_serialize_event(ev, orders_map.get(ev.order_po)) for ev in events],
    }


@router.get("/summary")
def get_workflow_summary_map(db: Session = Depends(get_db)):
    """
    Lightweight bulk map of open workflow alerts/send-backs by order_po
    for Orders Ledger, Project Management, and Sales Tracker tables.
    """
    open_events = (
        db.query(OrderWorkflowEvent)
        .filter(OrderWorkflowEvent.status == "OPEN")
        .order_by(OrderWorkflowEvent.created_at.desc())
        .all()
    )
    by_po: Dict[str, Dict[str, Any]] = {}
    for ev in open_events:
        po = ev.order_po
        if not po:
            continue
        entry = by_po.setdefault(po, {"open_count": 0, "departments": [], "latest_reason": None, "latest_type": None})
        entry["open_count"] += 1
        if ev.target_department and ev.target_department not in entry["departments"]:
            entry["departments"].append(ev.target_department)
        if entry["latest_reason"] is None:
            entry["latest_reason"] = ev.reason
            entry["latest_type"] = ev.event_type
    return {"by_po": by_po}

