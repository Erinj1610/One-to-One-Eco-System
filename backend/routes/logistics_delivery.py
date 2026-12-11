from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
import json
import re
import logging

from database.cloud_sql import get_db
from models.orm_models import (
    Project,
    Order,
    OrderItem,
    Product,
    PortalSetting,
    LogisticsPackingList,
    LogisticsPackingListItem,
    LogisticsDeliveryNote,
    LogisticsDeliveryNoteItem,
    LogisticsLabelTemplate,
)
from routes.logistics import (
    DeliveryNoteCreateInput,
    DeliveryNotePodInput,
    DeliveryNoteStatusInput,
    DeliveryNoteVoidInput,
    LabelTemplatesSaveInput,
    _next_document_number,
    _resolve_order,
    _serialize_dn_for_order_json,
    ensure_legacy_logistics_migrated,
    recalc_order_item_logistics,
)

logger = logging.getLogger(__name__)
router = APIRouter()
public_router = APIRouter()

@router.post("/logistics/delivery-note")
def create_delivery_note(payload: DeliveryNoteCreateInput, db: Session = Depends(get_db)):
    """
    Creates a Delivery Note from selected Packing Lists (95% standard flow) or direct items (5% quick flow),
    captures full transport & site contact metadata, snapshots outstanding backordered items with ETAs,
    updates linked Packing Lists to 'Dispatched', and recalculates OrderItem delivery quantities.
    """
    ensure_legacy_logistics_migrated(db)
    order_obj = _resolve_order(db, payload.order_id, payload.project_key)
    if not order_obj:
        raise HTTPException(status_code=404, detail=f"Order '{payload.order_id}' not found")

    doc_no = _next_document_number(db, "DN")
    proj = db.query(Project).filter(Project.project_key == (payload.project_key or order_obj.project_key)).first()

    # Resolve source Packing Lists if provided
    linked_pls: List[LogisticsPackingList] = []
    if payload.source_packing_lists:
        linked_pls = db.query(LogisticsPackingList).filter(
            LogisticsPackingList.order_id == order_obj.id,
            LogisticsPackingList.document_number.in_(payload.source_packing_lists)
        ).all()

    dn_items_to_create: List[Dict[str, Any]] = []
    if linked_pls and not payload.items:
        for pl in linked_pls:
            for pl_it in pl.items:
                if int(pl_it.qty_packed or 0) <= 0:
                    continue
                eta_override = (payload.backorder_etas or {}).get(str(pl_it.order_item_id)) or (payload.backorder_etas or {}).get(pl_it.one_one_code or "")
                dn_items_to_create.append({
                    "packing_list_id": pl.id,
                    "packing_list_number": pl.document_number,
                    "order_item_id": pl_it.order_item_id,
                    "parent_item_id": pl_it.parent_item_id,
                    "parent_fitting_code": pl_it.parent_fitting_code,
                    "one_one_code": pl_it.one_one_code,
                    "plan_code": pl_it.plan_code,
                    "supplier_code": pl_it.supplier_code,
                    "description": pl_it.description,
                    "floor": pl_it.floor,
                    "area": pl_it.area,
                    "material_colour": pl_it.material_colour,
                    "first_fix": pl_it.first_fix,
                    "red_list": pl_it.red_list,
                    "box_number": pl_it.box_number,
                    "qty_ordered": int(pl_it.qty_ordered or 0),
                    "qty_delivered": int(pl_it.qty_packed or 0),
                    "qty_remaining": int(pl_it.qty_backorder or 0),
                    "backorder_eta": eta_override or "",
                    "is_accessory": bool(pl_it.is_accessory),
                })
    elif payload.items:
        for it in payload.items:
            if int(it.qty_delivered or 0) <= 0:
                continue
            eta_override = it.backorder_eta or (payload.backorder_etas or {}).get(str(it.order_item_id)) or ""
            dn_items_to_create.append({
                "packing_list_id": it.packing_list_id,
                "packing_list_number": it.packing_list_number,
                "order_item_id": it.order_item_id,
                "parent_item_id": it.parent_item_id,
                "parent_fitting_code": it.parent_fitting_code,
                "one_one_code": it.one_one_code or it.supplier_code or "",
                "plan_code": it.plan_code or "",
                "supplier_code": it.supplier_code or it.one_one_code or "",
                "description": it.description or "",
                "floor": it.floor or "",
                "area": it.area or "",
                "material_colour": it.material_colour or "",
                "first_fix": it.first_fix or "No",
                "red_list": it.red_list or "No",
                "box_number": it.box_number or "Box 1",
                "qty_ordered": int(it.qty_ordered or 0),
                "qty_delivered": int(it.qty_delivered or 0),
                "qty_remaining": int(it.qty_remaining or 0),
                "backorder_eta": eta_override,
                "is_accessory": bool(it.is_accessory),
            })

    if not dn_items_to_create:
        raise HTTPException(status_code=400, detail="Delivery Note must contain at least one item to dispatch")

    # Calculate delivery_type & outstanding backorder snapshot across the entire Order
    order_keys = [k for k in [order_obj.po_number, str(order_obj.id)] if k]
    all_order_items = db.query(OrderItem).filter(OrderItem.order_id.in_(order_keys)).order_by(OrderItem.sort_order.asc(), OrderItem.id.asc()).all()

    dispatched_in_this_dn_by_item: Dict[str, int] = {}
    for dit in dn_items_to_create:
        oid = dit.get("order_item_id")
        if oid is not None:
            k = str(oid)
            dispatched_in_this_dn_by_item[k] = dispatched_in_this_dn_by_item.get(k, 0) + int(dit.get("qty_delivered") or 0)

    outstanding_snapshot = []
    has_undelivered = False

    if payload.outstanding_snapshot is not None:
        outstanding_snapshot = payload.outstanding_snapshot
    elif payload.include_backorders is False:
        outstanding_snapshot = []
    else:
        excluded_deliv_by_item: Dict[str, int] = {}
        if payload.excluded_backorder_pls:
            ex_pls = db.query(LogisticsPackingList).filter(
                LogisticsPackingList.order_id == order_obj.id,
                LogisticsPackingList.document_number.in_(payload.excluded_backorder_pls)
            ).all()
            for pl in ex_pls:
                for pit in pl.items:
                    if pit.order_item_id:
                        k = str(pit.order_item_id)
                        excluded_deliv_by_item[k] = excluded_deliv_by_item.get(k, 0) + int(pit.qty_packed or 0)

        for oi in all_order_items:
            if oi.is_credit:
                continue
            ordered = int(oi.qty or 0)
            prev_deliv = int(oi.delivery_qty or 0)
            this_deliv = dispatched_in_this_dn_by_item.get(str(oi.id), 0)
            excluded_deliv = excluded_deliv_by_item.get(str(oi.id), 0)
            remaining_after = max(0, ordered - (prev_deliv + this_deliv + excluded_deliv))

            eta_val = (
                (payload.backorder_etas or {}).get(str(oi.id))
                or (payload.backorder_etas or {}).get(oi.one_one_code or "")
                or oi.po_eta
                or oi.eta
                or "TBA"
            )
            if eta_val and eta_val != "TBA":
                oi.eta = eta_val

            if remaining_after > 0:
                has_undelivered = True
                outstanding_snapshot.append({
                    "order_item_id": oi.id,
                    "code": oi.one_one_code or oi.code or "",
                    "one_one_code": oi.one_one_code or oi.code or "",
                    "plan_code": oi.type or "",
                    "supplier_code": oi.code or "",
                    "description": oi.description or "",
                    "floor": oi.floor or "",
                    "area": oi.area or "",
                    "qty_ordered": ordered,
                    "qty_delivered_to_date": prev_deliv + this_deliv + excluded_deliv,
                    "qty_remaining": remaining_after,
                    "backorder_eta": eta_val,
                })

    computed_delivery_type = payload.delivery_type or "Full"
    initial_status = "Delivered" if payload.received_by else "Dispatched"

    dn_rec = LogisticsDeliveryNote(
        document_number=doc_no,
        project_id=proj.id if proj else order_obj.project_id,
        project_key=order_obj.project_key,
        order_id=order_obj.id,
        order_po_number=order_obj.po_number,
        status=initial_status,
        delivery_type=computed_delivery_type,
        source_packing_lists=[pl.document_number for pl in linked_pls] if linked_pls else (payload.source_packing_lists or []),
        dispatch_method=payload.dispatch_method or "Internal Driver",
        carrier_driver=payload.carrier_driver or payload.dispatch_method or "Internal Driver",
        vehicle_reg=payload.vehicle_reg or "",
        tracking_number=payload.tracking_number or "",
        delivery_address=payload.delivery_address or "",
        site_contact_name=payload.site_contact_name or "",
        site_contact_phone=payload.site_contact_phone or "",
        site_instructions=payload.site_instructions or "",
        received_by=payload.received_by or "",
        received_at=datetime.now(timezone.utc) if payload.received_by else None,
        pod_received=False,
        outstanding_snapshot=outstanding_snapshot,
        notes=payload.notes or "",
        dispatched_by=payload.dispatched_by or "Logistics Team",
    )
    db.add(dn_rec)
    db.flush()

    for dit in dn_items_to_create:
        oid = dit.get("order_item_id")
        oi_match = next((x for x in all_order_items if oid is not None and str(x.id) == str(oid)), None)
        rem_qty = dit.get("qty_remaining") or 0
        if oi_match:
            rem_qty = max(0, int(oi_match.qty or 0) - (int(oi_match.delivery_qty or 0) + dispatched_in_this_dn_by_item.get(str(oi_match.id), 0)))

        dn_item = LogisticsDeliveryNoteItem(
            delivery_note_id=dn_rec.id,
            packing_list_id=dit.get("packing_list_id"),
            packing_list_number=dit.get("packing_list_number"),
            order_item_id=str(oid) if oid is not None else None,
            parent_item_id=str(dit.get("parent_item_id")) if dit.get("parent_item_id") is not None else None,
            parent_fitting_code=dit.get("parent_fitting_code"),
            one_one_code=dit.get("one_one_code") or "",
            plan_code=dit.get("plan_code") or "",
            supplier_code=dit.get("supplier_code") or "",
            description=dit.get("description") or "",
            floor=dit.get("floor") or "",
            area=dit.get("area") or "",
            material_colour=dit.get("material_colour") or "",
            first_fix=dit.get("first_fix") or "No",
            red_list=dit.get("red_list") or "No",
            box_number=dit.get("box_number") or "Box 1",
            qty_ordered=int(dit.get("qty_ordered") or 0),
            qty_delivered=int(dit.get("qty_delivered") or 0),
            qty_remaining=rem_qty,
            backorder_eta=dit.get("backorder_eta") or "",
            is_accessory=bool(dit.get("is_accessory")),
        )
        db.add(dn_item)

    # Mark linked Packing Lists as Dispatched and link to this DN
    for pl in linked_pls:
        pl.status = "Dispatched"
        pl.delivery_note_id = dn_rec.id
        pl.delivery_note_number = dn_rec.document_number

    db.flush()
    recalc_order_item_logistics(db, order_obj)

    try:
        from models.orm_models import OrderAuditLog
        audit_entry = OrderAuditLog(
            order_id=order_obj.id,
            order_po=order_obj.po_number,
            action="DELIVERY_NOTE_CREATED",
            reason=f"Generated Delivery Note {doc_no} with {len(dn_items_to_create)} items ({payload.delivery_method or 'Delivery'})",
            performed_by=payload.dispatched_by or "Logistics",
            metadata_json={
                "dn_ref": doc_no,
                "items_count": len(dn_items_to_create),
                "delivery_method": payload.delivery_method,
                "driver_name": payload.driver_name,
                "notes": payload.notes
            }
        )
        db.add(audit_entry)
    except Exception as a_err:
        logger.warning(f"Failed to record audit log for DN {doc_no}: {a_err}")

    db.commit()
    db.refresh(dn_rec)

    return {
        "status": "ok",
        "message": f"Delivery Note {doc_no} generated and Order delivery quantities updated",
        "delivery_note": _serialize_dn_for_order_json(dn_rec),
    }


@router.put("/logistics/delivery-note/{dn_ref}")
@router.put("/logistics/delivery-note/{dn_ref}/status")
def update_delivery_note_status(dn_ref: str, payload: DeliveryNoteStatusInput, db: Session = Depends(get_db)):
    dn_rec = None
    if str(dn_ref).isdigit():
        dn_rec = db.query(LogisticsDeliveryNote).filter(LogisticsDeliveryNote.id == int(dn_ref)).first()
    if not dn_rec:
        dn_rec = db.query(LogisticsDeliveryNote).filter(LogisticsDeliveryNote.document_number == str(dn_ref)).first()
    if not dn_rec:
        raise HTTPException(status_code=404, detail=f"Delivery Note '{dn_ref}' not found")

    if payload.status:
        dn_rec.status = payload.status
        if payload.status == "Delivered" and not dn_rec.received_at:
            dn_rec.received_at = datetime.now(timezone.utc)
        # Also sync status on linked Packing Lists if delivered
        if payload.status == "Delivered":
            linked_pls = db.query(LogisticsPackingList).filter(LogisticsPackingList.delivery_note_id == dn_rec.id).all()
            for pl in linked_pls:
                pl.status = "Delivered"

    for field in (
        "delivery_type",
        "dispatch_method",
        "carrier_driver",
        "vehicle_reg",
        "tracking_number",
        "delivery_address",
        "site_contact_name",
        "site_contact_phone",
        "site_instructions",
        "received_by",
        "notes",
    ):
        val = getattr(payload, field, None)
        if val is not None:
            setattr(dn_rec, field, val)

    if payload.include_backorders is False:
        dn_rec.outstanding_snapshot = []
    elif payload.outstanding_snapshot is not None:
        dn_rec.outstanding_snapshot = payload.outstanding_snapshot
    elif payload.excluded_backorder_pls is not None:
        order_obj = db.query(Order).filter(Order.id == dn_rec.order_id).first()
        if order_obj:
            order_keys = [k for k in [order_obj.po_number, str(order_obj.id)] if k]
            all_order_items = db.query(OrderItem).filter(OrderItem.order_id.in_(order_keys)).order_by(OrderItem.sort_order.asc(), OrderItem.id.asc()).all()

            dispatched_in_this_dn_by_item = {}
            for dit in dn_rec.items:
                if dit.order_item_id:
                    k = str(dit.order_item_id)
                    dispatched_in_this_dn_by_item[k] = dispatched_in_this_dn_by_item.get(k, 0) + int(dit.qty_delivered or 0)

            excluded_deliv_by_item = {}
            if payload.excluded_backorder_pls:
                ex_pls = db.query(LogisticsPackingList).filter(
                    LogisticsPackingList.order_id == order_obj.id,
                    LogisticsPackingList.document_number.in_(payload.excluded_backorder_pls)
                ).all()
                for pl in ex_pls:
                    for pit in pl.items:
                        if pit.order_item_id:
                            k = str(pit.order_item_id)
                            excluded_deliv_by_item[k] = excluded_deliv_by_item.get(k, 0) + int(pit.qty_packed or 0)

            new_snapshot = []
            for oi in all_order_items:
                if oi.is_credit:
                    continue
                ordered = int(oi.qty or 0)
                prev_deliv = int(oi.delivery_qty or 0)
                this_deliv = dispatched_in_this_dn_by_item.get(str(oi.id), 0)
                excluded_deliv = excluded_deliv_by_item.get(str(oi.id), 0)
                remaining_after = max(0, ordered - (prev_deliv + this_deliv + excluded_deliv))
                if remaining_after > 0:
                    new_snapshot.append({
                        "order_item_id": oi.id,
                        "code": oi.one_one_code or oi.code or "",
                        "one_one_code": oi.one_one_code or oi.code or "",
                        "plan_code": oi.type or "",
                        "supplier_code": oi.code or "",
                        "description": oi.description or "",
                        "floor": oi.floor or "",
                        "area": oi.area or "",
                        "qty_ordered": ordered,
                        "qty_delivered_to_date": prev_deliv + this_deliv + excluded_deliv,
                        "qty_remaining": remaining_after,
                        "backorder_eta": oi.eta or "TBA",
                    })
            dn_rec.outstanding_snapshot = new_snapshot

    db.flush()
    order_obj = db.query(Order).filter(Order.id == dn_rec.order_id).first()
    if order_obj:
        recalc_order_item_logistics(db, order_obj)
        try:
            from models.orm_models import OrderAuditLog
            audit_entry = OrderAuditLog(
                order_id=order_obj.id,
                order_po=order_obj.po_number,
                action="DELIVERY_NOTE_VOIDED",
                reason=f"Voided Delivery Note {dn_rec.document_number}. Reason: {payload.reason or 'User requested cancellation'}",
                performed_by=payload.voided_by or "Logistics",
                metadata_json={
                    "dn_ref": dn_rec.document_number,
                    "void_reason": payload.reason
                }
            )
            db.add(audit_entry)
        except Exception as a_err:
            logger.warning(f"Failed to record audit log for voided DN: {a_err}")
    db.commit()
    db.refresh(dn_rec)

    return {
        "status": "ok",
        "message": f"Delivery Note {dn_rec.document_number} updated",
        "delivery_note": _serialize_dn_for_order_json(dn_rec),
    }


@router.post("/logistics/delivery-note/{dn_ref}/pod")
def upload_delivery_note_pod(dn_ref: str, payload: DeliveryNotePodInput, db: Session = Depends(get_db)):
    dn_rec = None
    if str(dn_ref).isdigit():
        dn_rec = db.query(LogisticsDeliveryNote).filter(LogisticsDeliveryNote.id == int(dn_ref)).first()
    if not dn_rec:
        dn_rec = db.query(LogisticsDeliveryNote).filter(LogisticsDeliveryNote.document_number == str(dn_ref)).first()
    if not dn_rec:
        raise HTTPException(status_code=404, detail=f"Delivery Note '{dn_ref}' not found")

    dn_rec.pod_received = True
    dn_rec.pod_file_url = payload.pod_file_url
    dn_rec.pod_file_name = payload.pod_file_name or "Signed_POD"
    if payload.received_by:
        dn_rec.received_by = payload.received_by
    if not dn_rec.received_at:
        dn_rec.received_at = datetime.now(timezone.utc)
    if payload.mark_delivered:
        dn_rec.status = "Delivered"
        linked_pls = db.query(LogisticsPackingList).filter(LogisticsPackingList.delivery_note_id == dn_rec.id).all()
        for pl in linked_pls:
            pl.status = "Delivered"

    db.flush()
    order_obj = db.query(Order).filter(Order.id == dn_rec.order_id).first()
    if order_obj:
        recalc_order_item_logistics(db, order_obj)
    db.commit()
    db.refresh(dn_rec)

    return {
        "status": "ok",
        "message": f"Proof of Delivery (POD) attached to {dn_rec.document_number}",
        "delivery_note": _serialize_dn_for_order_json(dn_rec),
    }


@router.post("/logistics/delivery-note/{dn_ref}/void")
def void_delivery_note(dn_ref: str, payload: DeliveryNoteVoidInput, db: Session = Depends(get_db)):
    """
    Voids / Cancels a Delivery Note and reverses all downstream effects:
    1. Marks DN status as 'Cancelled'
    2. Releases all linked Packing Lists back to 'Pending Dispatch' (clears delivery_note_id)
    3. Recalculates OrderItem.delivery_qty, delivery_status, and delivery_history from remaining active DNs
    4. Updates Order.delivery_notes, Order.packing_lists, and SalesTracker metrics immediately.
    """
    dn_rec = None
    if str(dn_ref).isdigit():
        dn_rec = db.query(LogisticsDeliveryNote).filter(LogisticsDeliveryNote.id == int(dn_ref)).first()
    if not dn_rec:
        dn_rec = db.query(LogisticsDeliveryNote).filter(LogisticsDeliveryNote.document_number == str(dn_ref)).first()
    if not dn_rec:
        raise HTTPException(status_code=404, detail=f"Delivery Note '{dn_ref}' not found")

    dn_rec.status = "Cancelled"
    dn_rec.voided_at = datetime.now(timezone.utc)
    dn_rec.voided_by = payload.voided_by or "Logistics Admin"
    dn_rec.void_reason = payload.void_reason or "Voided via Logistics Portal"

    # Release linked Packing Lists back to Pending Dispatch
    linked_pls = db.query(LogisticsPackingList).filter(
        (LogisticsPackingList.delivery_note_id == dn_rec.id) |
        (LogisticsPackingList.delivery_note_number == dn_rec.document_number)
    ).all()
    if not linked_pls and dn_rec.source_packing_lists:
        linked_pls = db.query(LogisticsPackingList).filter(
            LogisticsPackingList.order_id == dn_rec.order_id,
            LogisticsPackingList.document_number.in_(dn_rec.source_packing_lists)
        ).all()

    released_pl_numbers = []
    for pl in linked_pls:
        pl.status = "Pending Dispatch"
        pl.delivery_note_id = None
        pl.delivery_note_number = None
        released_pl_numbers.append(pl.document_number)

    db.flush()
    order_obj = db.query(Order).filter(Order.id == dn_rec.order_id).first()
    if order_obj:
        recalc_order_item_logistics(db, order_obj)
    db.commit()
    db.refresh(dn_rec)

    return {
        "status": "ok",
        "message": f"Delivery Note {dn_rec.document_number} voided. Released Packing Lists: {', '.join(released_pl_numbers) or 'None'}. Order & Sales Tracker metrics recalculated.",
        "released_packing_lists": released_pl_numbers,
        "delivery_note": _serialize_dn_for_order_json(dn_rec),
    }


@public_router.get("/logistics/label-templates")
@router.get("/logistics/label-templates")
def get_label_templates(db: Session = Depends(get_db)):
    # Check full-fidelity PortalSetting first (preserves fields, marginMm, rotation, orientation, carrierWebMm)
    setting = db.query(PortalSetting).filter(PortalSetting.key == "label_templates").first()
    if setting and isinstance(setting.value, list) and len(setting.value) > 0:
        valid = [t for t in setting.value if isinstance(t, dict) and (t.get("fields") or t.get("elements"))]
        if valid:
            return {"templates": valid}

    rows = db.query(LogisticsLabelTemplate).order_by(LogisticsLabelTemplate.id.asc()).all()
    if rows:
        result = []
        for r in rows:
            elems = r.elements_json or []
            if elems:
                result.append({
                    "id": r.template_id,
                    "name": r.name,
                    "type": r.type,
                    "widthMm": r.width_mm,
                    "heightMm": r.height_mm,
                    "gapMm": r.gap_mm,
                    "dpi": r.dpi,
                    "isDefault": r.is_default,
                    "fields": elems,
                    "elements": elems,
                })
        if result:
            return {"templates": result}

    return {"templates": None}


@router.post("/logistics/label-templates")
def save_label_templates(payload: LabelTemplatesSaveInput, db: Session = Depends(get_db)):
    db.query(LogisticsLabelTemplate).delete()
    db.flush()

    for tpl in payload.templates:
        fields_arr = tpl.get("fields") or tpl.get("elements") or []
        rec = LogisticsLabelTemplate(
            template_id=str(tpl.get("id") or f"tpl_{int(datetime.now().timestamp())}"),
            name=str(tpl.get("name") or "Custom Label"),
            type=str(tpl.get("type") or "item"),
            width_mm=float(tpl.get("widthMm") or 50.0),
            height_mm=float(tpl.get("heightMm") or 30.0),
            gap_mm=float(tpl.get("gapMm") or 2.0),
            dpi=int(tpl.get("dpi") or 203),
            is_default=bool(tpl.get("isDefault", False)),
            elements_json=fields_arr,
            updated_by=payload.updated_by or "Admin",
        )
        db.add(rec)

    # Keep PortalSetting('label_templates') in sync with full template properties
    setting = db.query(PortalSetting).filter(PortalSetting.key == "label_templates").first()
    if setting:
        setting.value = payload.templates
        flag_modified(setting, "value")
    else:
        db.add(PortalSetting(key="label_templates", value=payload.templates))

    db.commit()
    return {"status": "ok", "count": len(payload.templates)}


@router.post("/logistics/recalc/{order_ref}")
def recalculate_order_logistics_endpoint(order_ref: str, db: Session = Depends(get_db)):
    order_obj = None
    if str(order_ref).isdigit():
        order_obj = db.query(Order).filter(Order.id == int(order_ref)).first()
    if not order_obj:
        order_obj = db.query(Order).filter(Order.po_number == str(order_ref)).first()
    if not order_obj:
        raise HTTPException(status_code=404, detail=f"Order '{order_ref}' not found")

    recalc_order_item_logistics(db, order_obj)
    db.commit()
    db.refresh(order_obj)

    return {
        "status": "ok",
        "message": f"Logistics reconciled for Order {order_obj.po_number or order_obj.id}",
        "packing_lists_count": len(order_obj.packing_lists or []),
        "delivery_notes_count": len(order_obj.delivery_notes or []),
    }
