from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from database.cloud_sql import get_db
from models.orm_models import (
    Order,
    OrderItem,
    Project,
    ProcurementAllocation,
    OrderAuditLog,
    LogisticsDeliveryNote,
    LogisticsDeliveryNoteItem,
)
from pydantic import BaseModel
from typing import Optional, List, Any, Dict
from datetime import datetime, timezone
import json
import re
import logging
import uuid

from routes.orders import find_order_by_identifier

logger = logging.getLogger(__name__)
router = APIRouter()

# ==============================================================================
# SUB-ORDERS, REVISION AUDITS & VARIATION WORKFLOWS
# ==============================================================================

class CreateSubOrderSchema(BaseModel):
    phase_name: str
    items: List[Dict[str, Any]] # [ { "item_id": "...", "qty": 5, "room": "..." } ]
    notes: Optional[str] = None
    created_by: Optional[str] = "User"

@router.post("/{po_number}/sub-orders")
def create_sub_order(po_number: str, payload: CreateSubOrderSchema, db: Session = Depends(get_db)):
    """
    Disabled pre-launch: Sub-order creation is blocked while keeping DB schema intact.
    """
    raise HTTPException(status_code=403, detail="Sub-order creation is currently disabled.")
    master_order = find_order_by_identifier(po_number, db)
    if not master_order:
        raise HTTPException(status_code=404, detail=f"Master order {po_number} not found")

    if master_order.is_sub_order:
        raise HTTPException(status_code=400, detail="Cannot create a sub-order from an existing sub-order. Sub-orders must be created from the master order.")

    # Determine next sub-order sequential index (-01, -02, etc.)
    existing_subs = db.query(Order).filter(
        (Order.parent_order_id == master_order.id) | (Order.parent_po_number == master_order.po_number)
    ).all()
    
    max_idx = 0
    for s in existing_subs:
        if s.sub_order_index and s.sub_order_index > max_idx:
            max_idx = s.sub_order_index
        if s.po_number:
            m = re.search(r'-(\d+)$', s.po_number)
            if m:
                try:
                    num = int(m.group(1))
                    if num > max_idx:
                        max_idx = num
                except ValueError:
                    pass

    next_idx = max_idx + 1
    sub_po_number = f"{master_order.po_number}-{next_idx:02d}"
    phase_clean = payload.phase_name.strip() if payload.phase_name else f"Phase {next_idx}"

    base_name = master_order.quote_name or master_order.po_number
    sub_quote_name = f"{base_name} ({phase_clean})"

    sub_order = Order(
        project_id=master_order.project_id,
        project_key=master_order.project_key,
        po_number=sub_po_number,
        quote_name=sub_quote_name,
        supplier_name=master_order.supplier_name,
        status="Draft",
        expected_delivery_date=master_order.expected_delivery_date,
        parent_order_id=master_order.id,
        parent_po_number=master_order.po_number,
        is_sub_order=True,
        sub_order_index=next_idx,
        phase_name=phase_clean,
        is_lead=bool(getattr(master_order, 'is_lead', False)),
        lead_id=getattr(master_order, 'lead_id', None),
        client_name=master_order.client_name,
        client_company=master_order.client_company,
        client_contact=master_order.client_contact,
        client_phone=master_order.client_phone,
        client_email=master_order.client_email,
        client=master_order.client,
        project_full_name=master_order.project_full_name,
        project_tier=master_order.project_tier,
        project_size=master_order.project_size,
        electrician=master_order.electrician,
        electrician_phone=master_order.electrician_phone,
        contractor=master_order.contractor,
        contractor_phone=master_order.contractor_phone,
        interior_designer=master_order.interior_designer,
        interior_designer_phone=master_order.interior_designer_phone,
        one_one_rep=master_order.one_one_rep,
        pm_name=master_order.pm_name,
        pm_phone=master_order.pm_phone,
        pm_email=master_order.pm_email,
        delivery_address=master_order.delivery_address,
        billing_details=master_order.billing_details,
        file_source=master_order.file_source,
        project_class=master_order.project_class,
        division=master_order.division,
        pf_number=master_order.pf_number,
        discount=master_order.discount or 0.0,
        vat_percentage=master_order.vat_percentage or 15.0,
        order_date=datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        notes=payload.notes or f"Sub-order created from {master_order.po_number}"
    )
    db.add(sub_order)
    db.flush()

    sub_total_value = 0.0
    sub_items_count = 0.0
    allocated_master_items = []
    sub_id_map = {}       # master_item.id -> new sub_item.id
    split_id_map = {}     # master_item.id -> new split_m_item.id
    created_sub_items = []
    created_split_items = []

    # Build requested list and auto-bundle any un-listed linked child components proportionally
    requested_map = {}
    for it_req in payload.items:
        m_id = str(it_req.get("item_id") or it_req.get("id"))
        qty_val = float(it_req.get("qty") or it_req.get("qty_to_allocate") or 0)
        if qty_val > 0:
            requested_map[m_id] = qty_val

    for m_id, alloc_qty in list(requested_map.items()):
        m_obj = db.query(OrderItem).filter(OrderItem.id == m_id).first()
        if not m_obj or not m_obj.qty:
            continue
        children = db.query(OrderItem).filter(
            OrderItem.order_id == master_order.po_number,
            OrderItem.parent_item_id == m_id
        ).all()
        ratio = min(1.0, float(alloc_qty) / float(m_obj.qty))
        for ch in children:
            if ch.id not in requested_map and (ch.qty or 0) > 0:
                scaled_qty = round(float(ch.qty) * ratio, 2)
                if scaled_qty > 0:
                    requested_map[ch.id] = scaled_qty

    for m_item_id, alloc_qty in requested_map.items():
        if alloc_qty <= 0:
            continue

        master_item = db.query(OrderItem).filter(OrderItem.id == m_item_id).first()
        if not master_item or master_item.sub_order_ref:
            continue

        if alloc_qty >= (master_item.qty or 0) - 0.0001:
            master_item.sub_order_ref = sub_po_number
            db.add(master_item)

            sub_item_id = f"sub_{uuid.uuid4().hex[:10]}"
            sub_item = OrderItem(
                id=sub_item_id,
                order_id=sub_po_number,
                qty=alloc_qty,
                type=master_item.type,
                one_one_code=master_item.one_one_code,
                code=master_item.code,
                description=master_item.description,
                floor=master_item.floor,
                area=master_item.area,
                dimming=master_item.dimming,
                brand=master_item.brand,
                supplier=master_item.supplier,
                unit_cost=master_item.unit_cost,
                unit_trade=master_item.unit_trade,
                unit_retail=master_item.unit_retail,
                selection=master_item.selection,
                stock_status=master_item.stock_status,
                eta=master_item.eta,
                first_fix=master_item.first_fix,
                notes=master_item.notes,
                sort_order=master_item.sort_order,
                sub_order_ref=sub_po_number,
                parent_item_id=master_item.parent_item_id,
                supply_status=getattr(master_item, 'supply_status', '1TO1') or '1TO1',
                supply_note=getattr(master_item, 'supply_note', None),
                revision_status="Active"
            )
            db.add(sub_item)
            sub_id_map[master_item.id] = sub_item_id
            created_sub_items.append(sub_item)
            sub_total_value += alloc_qty * float(master_item.unit_retail or 0.0)
            sub_items_count += alloc_qty
            allocated_master_items.append(master_item.id)
        else:
            remaining_qty = round(float(master_item.qty) - alloc_qty, 2)
            master_item.qty = remaining_qty
            db.add(master_item)

            split_m_id = f"spl_{uuid.uuid4().hex[:10]}"
            split_m_item = OrderItem(
                id=split_m_id,
                order_id=master_order.po_number,
                qty=alloc_qty,
                type=master_item.type,
                one_one_code=master_item.one_one_code,
                code=master_item.code,
                description=master_item.description,
                floor=master_item.floor,
                area=master_item.area,
                dimming=master_item.dimming,
                brand=master_item.brand,
                supplier=master_item.supplier,
                unit_cost=master_item.unit_cost,
                unit_trade=master_item.unit_trade,
                unit_retail=master_item.unit_retail,
                selection=master_item.selection,
                stock_status=master_item.stock_status,
                eta=master_item.eta,
                first_fix=master_item.first_fix,
                notes=master_item.notes,
                sort_order=(master_item.sort_order or 0) + 1,
                sub_order_ref=sub_po_number,
                parent_item_id=master_item.parent_item_id,
                supply_status=getattr(master_item, 'supply_status', '1TO1') or '1TO1',
                supply_note=getattr(master_item, 'supply_note', None),
                revision_status="Active"
            )
            db.add(split_m_item)
            split_id_map[master_item.id] = split_m_id
            created_split_items.append(split_m_item)

            sub_item_id = f"sub_{uuid.uuid4().hex[:10]}"
            sub_item = OrderItem(
                id=sub_item_id,
                order_id=sub_po_number,
                qty=alloc_qty,
                type=master_item.type,
                one_one_code=master_item.one_one_code,
                code=master_item.code,
                description=master_item.description,
                floor=master_item.floor,
                area=master_item.area,
                dimming=master_item.dimming,
                brand=master_item.brand,
                supplier=master_item.supplier,
                unit_cost=master_item.unit_cost,
                unit_trade=master_item.unit_trade,
                unit_retail=master_item.unit_retail,
                selection=master_item.selection,
                stock_status=master_item.stock_status,
                eta=master_item.eta,
                first_fix=master_item.first_fix,
                notes=master_item.notes,
                sort_order=master_item.sort_order,
                sub_order_ref=sub_po_number,
                parent_item_id=master_item.parent_item_id,
                supply_status=getattr(master_item, 'supply_status', '1TO1') or '1TO1',
                supply_note=getattr(master_item, 'supply_note', None),
                revision_status="Active"
            )
            db.add(sub_item)
            sub_id_map[master_item.id] = sub_item_id
            created_sub_items.append(sub_item)
            sub_total_value += alloc_qty * float(master_item.unit_retail or 0.0)
            sub_items_count += alloc_qty
            allocated_master_items.append(split_m_id)

    if len(created_sub_items) == 0:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="No eligible unallocated items were found to allocate. Please save the Master Order first or select unallocated items."
        )

    # Remap parent_item_id on newly created sub-order and split items
    for s_it in created_sub_items:
        if s_it.parent_item_id and s_it.parent_item_id in sub_id_map:
            s_it.parent_item_id = sub_id_map[s_it.parent_item_id]
    for sp_it in created_split_items:
        if sp_it.parent_item_id and sp_it.parent_item_id in split_id_map:
            sp_it.parent_item_id = split_id_map[sp_it.parent_item_id]

    sub_order.value = round(sub_total_value, 2)
    sub_order.items_count = sub_items_count
    sub_order.outstanding = round(sub_total_value, 2)
    db.add(sub_order)

    audit_entry = OrderAuditLog(
        order_id=master_order.id,
        order_po=master_order.po_number,
        action="SUB_ORDER_CREATED",
        previous_qty=0,
        new_qty=sub_items_count,
        delta_value=sub_total_value,
        reason=f"Created sub-order {sub_po_number} ({phase_clean}) with {len(payload.items)} item lines",
        performed_by=payload.created_by or "User",
        metadata_json={
            "sub_po_number": sub_po_number,
            "phase_name": phase_clean,
            "sub_order_value": sub_total_value,
            "items_count": sub_items_count
        }
    )
    db.add(audit_entry)
    db.commit()

    return {
        "status": "ok",
        "sub_po_number": sub_po_number,
        "phase_name": phase_clean,
        "items_allocated": len(allocated_master_items),
        "sub_order_value": sub_total_value,
        "sub_order_id": sub_order.id
    }


class SplitOrderSchema(BaseModel):
    quote_name: str
    items: List[Dict[str, Any]]  # [{"item_id": "...", "qty": 5}, ...]
    notes: Optional[str] = None
    created_by: Optional[str] = "User"


@router.post("/{po_number}/split")
def split_order(po_number: str, payload: SplitOrderSchema, db: Session = Depends(get_db)):
    """
    Splits selected items/quantities out of a Draft/Pending order into a completely
    independent, standalone Draft order with the next sequential Q-YYYY-XXXX number.
    - Ongoing/Complete orders (and items with PO/GRN/Invoice/Delivery activity) are blocked.
    - Existing payments stay on the original order.
    - pf_number is left blank on the new order; quote_name must be provided by the user.
    """
    source_order = find_order_by_identifier(po_number, db)
    if not source_order:
        raise HTTPException(status_code=404, detail=f"Order {po_number} not found")

    src_status = (source_order.status or "Draft").strip().lower()
    if src_status in ("complete", "completed"):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot split a {source_order.status} order. Only Draft or Pending orders can be split."
        )
    if src_status == "ongoing":
        all_src_items = db.query(OrderItem).filter(OrderItem.order_id == source_order.po_number).all()
        has_any_fulfillment = float(source_order.paid or 0.0) > 0 or any(
            bool((it.po_ref or "").strip())
            or (it.po_qty_ordered or 0) > 0
            or (it.received_qty or 0) > 0
            or (it.invoice_qty or 0) > 0
            or bool((it.invoice_ref or "").strip())
            or (it.delivery_qty or 0) > 0
            for it in all_src_items
        )
        if has_any_fulfillment:
            raise HTTPException(
                status_code=400,
                detail="Cannot split an Ongoing order that already has payments, POs, GRNs, Invoices, or Deliveries."
            )

    quote_clean = (payload.quote_name or "").strip()
    if not quote_clean:
        raise HTTPException(status_code=400, detail="A new Quote Name is required for the split order.")

    requested_map = {}
    for it_req in (payload.items or []):
        m_id = str(it_req.get("item_id") or it_req.get("id") or "").strip()
        qty_val = float(it_req.get("qty") or it_req.get("qty_to_split") or 0)
        if m_id and qty_val > 0:
            requested_map[m_id] = qty_val

    if not requested_map:
        raise HTTPException(status_code=400, detail="Please select at least one item with quantity > 0 to split.")

    # Auto-bundle any un-listed linked child components proportionally
    for m_id, alloc_qty in list(requested_map.items()):
        m_obj = db.query(OrderItem).filter(
            OrderItem.id == m_id,
            OrderItem.order_id == source_order.po_number
        ).first()
        if not m_obj or not m_obj.qty:
            continue
        children = db.query(OrderItem).filter(
            OrderItem.order_id == source_order.po_number,
            OrderItem.parent_item_id == m_id
        ).all()
        ratio = min(1.0, float(alloc_qty) / float(m_obj.qty))
        for ch in children:
            if ch.id not in requested_map and (ch.qty or 0) > 0:
                scaled_qty = round(float(ch.qty) * ratio, 2)
                if scaled_qty > 0:
                    requested_map[ch.id] = scaled_qty

    # Validate items exist and have no purchasing/receiving/invoicing/delivery activity
    target_items = []
    for item_id, split_qty in requested_map.items():
        src_item = db.query(OrderItem).filter(
            OrderItem.id == item_id,
            OrderItem.order_id == source_order.po_number
        ).first()
        if not src_item:
            continue
        has_activity = (
            bool((src_item.po_ref or "").strip())
            or (src_item.po_qty_ordered or 0) > 0
            or (src_item.received_qty or 0) > 0
            or (src_item.invoice_qty or 0) > 0
            or bool((src_item.invoice_ref or "").strip())
            or (src_item.delivery_qty or 0) > 0
        )
        if has_activity:
            label = src_item.one_one_code or src_item.code or src_item.description or src_item.id
            raise HTTPException(
                status_code=400,
                detail=f"Item '{label}' already has PO, GRN, Invoice, or Delivery activity and cannot be split."
            )
        target_items.append((src_item, min(split_qty, float(src_item.qty or 0))))

    target_items = [(it, q) for it, q in target_items if q > 0]
    if not target_items:
        raise HTTPException(status_code=400, detail="No eligible items found to split. Please save your BOQ first.")

    year_now = datetime.now(timezone.utc).year
    new_po_number = generate_next_quote_id(db, year=year_now)

    new_order = Order(
        project_id=source_order.project_id,
        project_key=source_order.project_key,
        po_number=new_po_number,
        quote_name=quote_clean,
        supplier_name=source_order.supplier_name,
        status="Draft",
        expected_delivery_date=source_order.expected_delivery_date,
        is_sub_order=False,
        parent_order_id=None,
        parent_po_number=None,
        is_lead=bool(getattr(source_order, 'is_lead', False)),
        lead_id=getattr(source_order, 'lead_id', None),
        client_name=source_order.client_name,
        client_company=source_order.client_company,
        client_contact=source_order.client_contact,
        client_phone=source_order.client_phone,
        client_email=source_order.client_email,
        client=source_order.client,
        project_full_name=source_order.project_full_name,
        project_tier=source_order.project_tier,
        project_size=source_order.project_size,
        electrician=source_order.electrician,
        electrician_phone=source_order.electrician_phone,
        contractor=source_order.contractor,
        contractor_phone=source_order.contractor_phone,
        interior_designer=source_order.interior_designer,
        interior_designer_phone=source_order.interior_designer_phone,
        one_one_rep=source_order.one_one_rep,
        pm_name=source_order.pm_name,
        pm_phone=source_order.pm_phone,
        pm_email=source_order.pm_email,
        delivery_address=source_order.delivery_address,
        billing_details=source_order.billing_details,
        file_source=source_order.file_source,
        project_class=source_order.project_class,
        division=source_order.division,
        pf_number=None,
        pf_date=None,
        discount=source_order.discount or 0.0,
        vat_percentage=source_order.vat_percentage or 15.0,
        order_date=datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        notes=payload.notes or f"Split from {source_order.po_number}"
    )
    db.add(new_order)
    db.flush()

    id_remap = {}
    moved_or_created = []
    for src_item, split_qty in target_items:
        orig_qty = float(src_item.qty or 0)
        if split_qty >= orig_qty - 0.0001:
            # Move full line item to the new order
            src_item.order_id = new_po_number
            src_item.sub_order_ref = None
            db.add(src_item)
            id_remap[src_item.id] = src_item.id
            moved_or_created.append(src_item)
        else:
            # Partial split: reduce original qty and create new item on new order
            src_item.qty = round(orig_qty - split_qty, 2)
            db.add(src_item)

            new_item_id = f"spl_{uuid.uuid4().hex[:10]}"
            new_item = OrderItem(
                id=new_item_id,
                order_id=new_po_number,
                qty=split_qty,
                type=src_item.type,
                one_one_code=src_item.one_one_code,
                code=src_item.code,
                description=src_item.description,
                floor=src_item.floor,
                area=src_item.area,
                dimming=src_item.dimming,
                brand=src_item.brand,
                supplier=src_item.supplier,
                unit_cost=src_item.unit_cost,
                unit_trade=src_item.unit_trade,
                unit_retail=src_item.unit_retail,
                selection=src_item.selection,
                stock_status=src_item.stock_status,
                eta=src_item.eta,
                first_fix=src_item.first_fix,
                notes=src_item.notes,
                sort_order=src_item.sort_order,
                sub_order_ref=None,
                parent_item_id=src_item.parent_item_id,
                supply_status=getattr(src_item, 'supply_status', '1TO1') or '1TO1',
                supply_note=getattr(src_item, 'supply_note', None),
                item_type=getattr(src_item, 'item_type', 'Hardware') or 'Hardware',
                is_credit=bool(getattr(src_item, 'is_credit', False)),
                revision_status="Active"
            )
            db.add(new_item)
            id_remap[src_item.id] = new_item_id
            moved_or_created.append(new_item)

    # Remap parent_item_id on moved/created items so linked drivers stay linked on the new order
    for it in moved_or_created:
        if it.parent_item_id and it.parent_item_id in id_remap:
            it.parent_item_id = id_remap[it.parent_item_id]

    # Split takeoff_data (countUpRows & specifications) to match moved BOQ items
    if isinstance(source_order.takeoff_data, dict):
        import copy
        from sqlalchemy.orm.attributes import flag_modified

        src_td = copy.deepcopy(source_order.takeoff_data)
        src_rows = src_td.get("countUpRows") or []
        src_specs = src_td.get("specifications") or {}

        # Track moved qty per (tag, area, floor) and (tag, area) without double-counting child accessories
        moved_by_taf = {}
        moved_by_ta = {}
        moved_tags = set()
        for src_it, s_qty in target_items:
            tag_u = (src_it.type or "").strip().upper()
            area_l = (src_it.area or "").strip().lower()
            floor_l = (src_it.floor or "").strip().lower()
            if tag_u:
                moved_tags.add(tag_u)
            if not tag_u or src_it.parent_item_id:
                continue
            k_taf = (tag_u, area_l, floor_l)
            k_ta = (tag_u, area_l)
            # Use max if multiple lines share the exact tag+area (e.g. fitting + unlinked lamp)
            moved_by_taf[k_taf] = max(moved_by_taf.get(k_taf, 0.0), float(s_qty))
            moved_by_ta[k_ta] = max(moved_by_ta.get(k_ta, 0.0), float(s_qty))

        rem_rows = []
        new_rows = []
        for row in src_rows:
            if not isinstance(row, dict):
                continue
            r_tag = str(row.get("tag") or "").strip().upper()
            r_area = str(row.get("area") or "").strip().lower()
            r_floor = str(row.get("floor") or "").strip().lower()
            r_qty = float(row.get("qty") or 0)

            move_q = 0.0
            if (r_tag, r_area, r_floor) in moved_by_taf and moved_by_taf[(r_tag, r_area, r_floor)] > 0:
                move_q = min(r_qty, moved_by_taf[(r_tag, r_area, r_floor)])
                moved_by_taf[(r_tag, r_area, r_floor)] -= move_q
            elif (r_tag, r_area) in moved_by_ta and moved_by_ta[(r_tag, r_area)] > 0:
                move_q = min(r_qty, moved_by_ta[(r_tag, r_area)])
                moved_by_ta[(r_tag, r_area)] -= move_q

            if move_q > 0:
                new_r = copy.deepcopy(row)
                new_r["id"] = f"tu-{uuid.uuid4().hex[:8]}"
                new_r["qty"] = round(move_q, 2)
                new_rows.append(new_r)
                left_q = round(r_qty - move_q, 2)
                if left_q > 0:
                    rem_r = copy.deepcopy(row)
                    rem_r["qty"] = left_q
                    rem_rows.append(rem_r)
            else:
                rem_rows.append(row)

        # Copy matching specifications for moved tags; keep specs for remaining tags on source
        new_specs = {}
        rem_tags = {str(r.get("tag") or "").strip().upper() for r in rem_rows if isinstance(r, dict)}
        rem_specs = {}
        if isinstance(src_specs, dict):
            for spec_tag, spec_val in src_specs.items():
                st_u = str(spec_tag).strip().upper()
                if st_u in moved_tags or any(str(r.get("tag") or "").strip().upper() == st_u for r in new_rows):
                    new_specs[spec_tag] = copy.deepcopy(spec_val)
                if not rem_rows or st_u in rem_tags:
                    rem_specs[spec_tag] = copy.deepcopy(spec_val)

        if new_rows or new_specs:
            new_td = copy.deepcopy(src_td)
            new_td["countUpRows"] = new_rows
            new_td["specifications"] = new_specs
            new_order.takeoff_data = new_td
            flag_modified(new_order, "takeoff_data")

        src_td["countUpRows"] = rem_rows
        if rem_specs:
            src_td["specifications"] = rem_specs
        source_order.takeoff_data = src_td
        flag_modified(source_order, "takeoff_data")

    db.flush()

    # Recalculate value, items_count, and outstanding on both orders
    for ord_obj in (source_order, new_order):
        ord_items = db.query(OrderItem).filter(OrderItem.order_id == ord_obj.po_number).all()
        tot_val = sum(
            float(it.qty or 0) * float(it.unit_retail or 0) * (-1.0 if getattr(it, 'is_credit', False) else 1.0)
            for it in ord_items
            if (it.revision_status or 'Active') not in ('Swapped',)
        )
        tot_qty = sum(
            float(it.qty or 0)
            for it in ord_items
            if not getattr(it, 'is_credit', False) and (it.revision_status or 'Active') not in ('Swapped',)
        )
        ord_obj.value = round(tot_val, 2)
        ord_obj.items_count = round(tot_qty, 2)
        disc_mult = max(0.0, 1.0 - (float(ord_obj.discount or 0.0) / 100.0))
        vat_mult = 1.0 + (float(ord_obj.vat_percentage if ord_obj.vat_percentage is not None else 15.0) / 100.0)
        gross_incl_vat = round(ord_obj.value * disc_mult * vat_mult, 2)
        paid_val = float(ord_obj.paid or 0.0)
        ord_obj.outstanding = round(max(0.0, gross_incl_vat - paid_val), 2)
        db.add(ord_obj)

    db.commit()

    return {
        "status": "ok",
        "source_po_number": source_order.po_number,
        "new_po_number": new_po_number,
        "quote_name": quote_clean,
        "items_split": len(moved_or_created),
        "new_order_value": new_order.value,
        "source_order_value": source_order.value,
        "new_order_id": new_order.id,
        "source_takeoff_data": source_order.takeoff_data,
        "new_takeoff_data": new_order.takeoff_data
    }


class ItemSwapSchema(BaseModel):
    replacement: Dict[str, Any]
    swap_qty: Optional[float] = None
    replacement_qty: Optional[float] = None
    reason: str
    performed_by: Optional[str] = "User"
    sync_to_takeoff: Optional[bool] = False
    is_manual_price: Optional[bool] = False
    catalog_retail_price: Optional[float] = None


def _compute_swap_context(order: Order, item: OrderItem, db: Session) -> Dict[str, Any]:
    """Compute remaining swappable qty, PO/GRN/Invoice/DN exposure, rooms, and suggested plan code."""
    orig_qty = max(0.0, float(item.qty or 0.0))

    # Prior Minus (SwappedCredit) rows linked to this item
    prior_credits = db.query(OrderItem).filter(
        OrderItem.order_id == order.po_number,
        OrderItem.swap_parent_id == str(item.id),
        OrderItem.revision_status == "SwappedCredit"
    ).all()
    already_swapped_qty = sum(abs(float(c.qty or 0.0)) for c in prior_credits)
    remaining_qty = max(0.0, orig_qty - already_swapped_qty)

    # Procurement & Invoicing allocations on this item
    allocs = db.query(ProcurementAllocation).filter(
        ProcurementAllocation.order_item_id == str(item.id),
        ProcurementAllocation.status == "Active"
    ).all()
    po_qty = sum(float(a.allocated_qty or 0.0) for a in allocs if a.allocation_type == "PO")
    grn_qty = sum(float(a.allocated_qty or 0.0) for a in allocs if a.allocation_type == "GRN")
    inv_qty = sum(float(a.allocated_qty or 0.0) for a in allocs if a.allocation_type == "INVOICE" and not str(a.source_doc_no or "").upper().startswith(("CN-", "CR-")))
    po_refs = sorted({a.source_doc_no for a in allocs if a.allocation_type == "PO" and a.source_doc_no})
    grn_refs = sorted({a.source_doc_no for a in allocs if a.allocation_type == "GRN" and a.source_doc_no})
    inv_refs = sorted({a.source_doc_no for a in allocs if a.allocation_type == "INVOICE" and a.source_doc_no and not str(a.source_doc_no).upper().startswith(("CN-", "CR-"))})

    # Also check if Phase / Sub-order has any invoices on the order
    phase_has_invoice = bool(inv_refs)
    if not phase_has_invoice and item.sub_order_ref:
        phase_items = db.query(OrderItem).filter(
            OrderItem.order_id == order.po_number,
            OrderItem.sub_order_ref == item.sub_order_ref
        ).all()
        if any(float(pi.invoice_qty or 0.0) > 0 for pi in phase_items):
            phase_has_invoice = True

    # Delivery Note items (excluding Voided / Cancelled DNs)
    dn_rows = db.query(LogisticsDeliveryNoteItem, LogisticsDeliveryNote).join(
        LogisticsDeliveryNote, LogisticsDeliveryNoteItem.delivery_note_id == LogisticsDeliveryNote.id
    ).filter(
        LogisticsDeliveryNoteItem.order_item_id == str(item.id),
        LogisticsDeliveryNote.status.notin_(["Voided", "Cancelled"])
    ).all()
    delivered_qty = sum(float(dni.qty_delivered or 0.0) for dni, _ in dn_rows)
    dn_refs = sorted({dn.document_number for _, dn in dn_rows if dn.document_number})

    # Collect existing rooms and plan codes on this order
    all_order_items = db.query(OrderItem).filter(OrderItem.order_id == order.po_number).all()
    existing_rooms = sorted({(it.area or "").strip() for it in all_order_items if (it.area or "").strip()})
    existing_types = {(it.type or "").strip().upper() for it in all_order_items if (it.type or "").strip()}

    base_type = (item.type or "F1").strip()
    suggested_type = f"{base_type}.1"
    idx = 1
    while suggested_type.upper() in existing_types and idx < 99:
        idx += 1
        suggested_type = f"{base_type}.{idx}"

    return {
        "item_id": str(item.id),
        "original_qty": orig_qty,
        "already_swapped_qty": already_swapped_qty,
        "remaining_swappable_qty": remaining_qty,
        "po_allocated_qty": po_qty,
        "grn_received_qty": grn_qty,
        "invoiced_qty": inv_qty,
        "delivered_qty": delivered_qty,
        "po_refs": po_refs,
        "grn_refs": grn_refs,
        "invoice_refs": inv_refs,
        "dn_refs": dn_refs,
        "phase_has_invoice": phase_has_invoice,
        "existing_rooms": existing_rooms,
        "suggested_plan_code": suggested_type,
        "can_swap": (getattr(item, "revision_status", "Active") != "SwappedCredit") and remaining_qty > 0,
    }


@router.get("/{po_number}/items/{item_id}/swap-context")
def get_item_swap_context(po_number: str, item_id: str, db: Session = Depends(get_db)):
    order = find_order_by_identifier(po_number, db)
    if not order:
        raise HTTPException(status_code=404, detail=f"Order {po_number} not found")
    item = db.query(OrderItem).filter(OrderItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Order item not found")
    return _compute_swap_context(order, item, db)


def _sync_takeoff_after_swap(order: Order, orig_item: OrderItem, new_item: OrderItem, swap_qty: float, rep_qty: float):
    """Optionally update order.takeoff_data countUpRows & specifications when requested."""
    raw = order.takeoff_data
    if not raw:
        return False
    try:
        data = json.loads(raw) if isinstance(raw, str) else dict(raw)
    except Exception:
        return False
    if not isinstance(data, dict):
        return False

    count_rows = list(data.get("countUpRows") or [])
    specs = dict(data.get("specifications") or {})
    orig_tag = (orig_item.type or "").strip()
    new_tag = (new_item.type or orig_tag).strip()
    orig_area = (orig_item.area or "").strip().lower()

    # Reduce matching count-up row in the original area (or add negative/split adjustment)
    remaining_to_deduct = swap_qty
    updated_rows = []
    for r in count_rows:
        r_copy = dict(r)
        r_tag = str(r_copy.get("tag") or "").strip()
        r_area = str(r_copy.get("area") or "").strip().lower()
        r_qty = float(r_copy.get("qty") or 0)
        if remaining_to_deduct > 0 and orig_tag and r_tag.upper() == orig_tag.upper() and (not orig_area or r_area == orig_area) and r_qty > 0:
            take = min(r_qty, remaining_to_deduct)
            r_copy["qty"] = r_qty - take
            remaining_to_deduct -= take
            if r_copy["qty"] > 0:
                updated_rows.append(r_copy)
        else:
            updated_rows.append(r_copy)

    # Add the new Plus row into Takeoff count-up rows in the target area
    if rep_qty > 0 and new_tag:
        updated_rows.append({
            "id": f"tk_swp_{uuid.uuid4().hex[:8]}",
            "tag": new_tag,
            "area": new_item.area or orig_item.area or "General",
            "floor": new_item.floor or orig_item.floor or "Ground Floor",
            "qty": rep_qty,
            "itemType": "fixture",
            "notes": f"Variation swap from {orig_tag or orig_item.code}"
        })
        if new_tag not in specs:
            specs[new_tag] = {
                "tag": new_tag,
                "sku": new_item.code,
                "one_to_one_code": new_item.one_one_code,
                "name": new_item.description,
                "brand": new_item.brand,
                "supplier": new_item.supplier,
                "retail_price": float(new_item.unit_retail or 0.0),
                "cost_price": float(new_item.unit_cost or 0.0),
                "itemType": "fixture"
            }

    data["countUpRows"] = updated_rows
    data["specifications"] = specs
    order.takeoff_data = data
    return True


@router.post("/{po_number}/items/{item_id}/swap")
def swap_order_item(po_number: str, item_id: str, payload: ItemSwapSchema, db: Session = Depends(get_db)):
    """
    On-Site Fitting Variation / Swap (Explicit 3-Row Ledger):
    1. Leaves the Original item row untouched as baseline (preserving PO/GRN/DN/Invoice links).
    2. Inserts a Minus row (-swap_qty, revision_status='SwappedCredit') for credit & uplift tracking.
    3. Inserts a Plus row (+rep_qty, revision_status='Added') with optional new Plan Code & Area.
    """
    if not payload.reason or not payload.reason.strip():
        raise HTTPException(status_code=400, detail="A reason is mandatory for item swaps and variation audits.")

    item = db.query(OrderItem).filter(OrderItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Original item not found")

    if getattr(item, "revision_status", "Active") == "SwappedCredit":
        raise HTTPException(status_code=400, detail="Cannot swap a Minus/Credit variation row.")

    order = find_order_by_identifier(po_number, db)
    if not order:
        raise HTTPException(status_code=404, detail=f"Order {po_number} not found")

    ctx = _compute_swap_context(order, item, db)
    swap_qty = float(payload.swap_qty if payload.swap_qty is not None else ctx["remaining_swappable_qty"])
    if swap_qty <= 0 or swap_qty > ctx["remaining_swappable_qty"]:
        raise HTTPException(
            status_code=400,
            detail=f"Swap quantity ({swap_qty}) must be between 1 and remaining swappable quantity ({ctx['remaining_swappable_qty']})."
        )

    repl = payload.replacement
    rep_qty = float(payload.replacement_qty if payload.replacement_qty is not None else swap_qty)
    if rep_qty <= 0:
        raise HTTPException(status_code=400, detail="Replacement quantity must be greater than 0.")

    rep_retail = float(repl.get("unit_retail") or repl.get("unitRetail") or 0.0)
    rep_cost = float(repl.get("unit_cost") or repl.get("unitCost") or 0.0)
    rep_code = repl.get("code") or repl.get("sku") or "SWAP-ITEM"
    rep_1to1 = repl.get("one_one_code") or repl.get("oneToOneCode") or repl.get("one_to_one_code")
    rep_desc = repl.get("description") or f"Replacement for {item.code or item.description}"
    rep_brand = repl.get("brand") or item.brand
    rep_supplier = repl.get("supplier") or item.supplier
    rep_area = (repl.get("area") or item.area or "").strip() or item.area
    rep_floor = (repl.get("floor") or item.floor or "").strip() or item.floor
    rep_type = (repl.get("type") or item.type or "").strip()
    rep_first_fix = repl.get("first_fix") or repl.get("firstFix") or item.first_fix or "No"

    # Determine status flags on the Minus row
    has_delivery = ctx["delivered_qty"] > 0
    has_purchasing_or_inv = (ctx["po_allocated_qty"] > 0 or ctx["grn_received_qty"] > 0 or ctx["invoiced_qty"] > 0 or ctx["phase_has_invoice"])
    if has_delivery:
        minus_stock_status = "Site Return / Uplift Required"
        minus_delivery_status = "Uplift Required"
    elif has_purchasing_or_inv:
        minus_stock_status = "Awaiting Credit / Return"
        minus_delivery_status = "Credited"
    else:
        minus_stock_status = "Credited"
        minus_delivery_status = "Credited"

    reason_clean = payload.reason.strip()
    base_sort = int(item.sort_order or 0)

    # 1. Insert Minus row (-swap_qty)
    minus_item_id = f"swp_crd_{uuid.uuid4().hex[:8]}"
    minus_item = OrderItem(
        id=minus_item_id,
        order_id=item.order_id,
        qty=-swap_qty,
        type=item.type,
        one_one_code=item.one_one_code,
        code=item.code,
        description=f"[CREDIT / SWAPPED OUT] {item.description or item.code}",
        floor=item.floor,
        area=item.area,
        dimming=item.dimming,
        brand=item.brand,
        supplier=item.supplier,
        unit_cost=float(item.unit_cost or 0.0),
        unit_trade=float(item.unit_trade or 0.0),
        unit_retail=float(item.unit_retail or 0.0),
        selection=item.selection,
        stock_status=minus_stock_status,
        delivery_status=minus_delivery_status,
        first_fix=item.first_fix or "No",
        notes=f"Variation credit (-{swap_qty:g} of {ctx['original_qty']:g}) replaced by {rep_code} ({rep_type}) in {rep_area or 'same room'}. Reason: {reason_clean}",
        sort_order=base_sort + 1,
        sub_order_ref=item.sub_order_ref,
        revision_status="SwappedCredit",
        is_credit=False,
        swap_parent_id=str(item.id),
        swap_reason=reason_clean
    )
    db.add(minus_item)

    # 2. Insert Plus row (+rep_qty)
    plus_item_id = f"swp_add_{uuid.uuid4().hex[:8]}"
    plus_item = OrderItem(
        id=plus_item_id,
        order_id=item.order_id,
        qty=rep_qty,
        type=rep_type,
        one_one_code=rep_1to1,
        code=rep_code,
        description=rep_desc,
        floor=rep_floor,
        area=rep_area,
        dimming=repl.get("dimming") or item.dimming,
        brand=rep_brand,
        supplier=rep_supplier,
        unit_cost=rep_cost,
        unit_trade=float(repl.get("unit_trade") or repl.get("unitTrade") or 0.0),
        unit_retail=rep_retail,
        selection=repl.get("selection") or item.selection,
        stock_status=repl.get("stock_status") or "Pending",
        delivery_status="Pending",
        eta=repl.get("eta") or item.eta,
        first_fix=rep_first_fix,
        notes=f"Replacement for {item.code or item.id} ({item.type or ''} in {item.area or 'General'}). Reason: {reason_clean}",
        sort_order=base_sort + 2,
        sub_order_ref=item.sub_order_ref,
        revision_status="Added",
        is_credit=False,
        swap_parent_id=str(item.id),
        swap_reason=reason_clean
    )
    db.add(plus_item)

    # 3. Optional Takeoff Sync
    takeoff_synced = False
    if payload.sync_to_takeoff:
        takeoff_synced = _sync_takeoff_after_swap(order, item, plus_item, swap_qty, rep_qty)

    # 4. Recalculate order totals (Net = Minus + Plus)
    orig_credit_val = swap_qty * float(item.unit_retail or 0.0)
    new_val = rep_qty * rep_retail
    delta_val = round(new_val - orig_credit_val, 2)
    order.value = round((order.value or 0.0) + delta_val, 2)
    order.outstanding = round((order.outstanding or 0.0) + delta_val, 2)
    db.add(order)

    # 5. Record in OrderAuditLog
    audit_entry = OrderAuditLog(
        order_id=order.id,
        order_po=order.po_number,
        action="ITEM_SWAPPED",
        item_id=str(item.id),
        item_code=f"{item.code} ➔ {rep_code}",
        item_description=f"Swapped {swap_qty:g}× '{item.description}' ({item.type or '—'} @ {item.area or 'General'}) with {rep_qty:g}× '{rep_desc}' ({rep_type or '—'} @ {rep_area or 'General'})",
        room=f"{item.area or 'General'} ➔ {rep_area or 'General'}" if (rep_area and rep_area != item.area) else (rep_area or item.area),
        previous_qty=swap_qty,
        new_qty=rep_qty,
        previous_value=orig_credit_val,
        new_value=new_val,
        delta_value=delta_val,
        reason=reason_clean,
        performed_by=payload.performed_by or "User",
        metadata_json={
            "original_item_id": str(item.id),
            "minus_item_id": minus_item_id,
            "plus_item_id": plus_item_id,
            "original_code": item.code,
            "original_type": item.type,
            "original_area": item.area,
            "original_qty": swap_qty,
            "original_unit_retail": float(item.unit_retail or 0.0),
            "replacement_item_id": plus_item_id,
            "replacement_code": rep_code,
            "replacement_type": rep_type,
            "replacement_area": rep_area,
            "replacement_qty": rep_qty,
            "replacement_unit_retail": rep_retail,
            "delta_value": delta_val,
            "is_manual_price": bool(payload.is_manual_price),
            "catalog_retail_price": payload.catalog_retail_price,
            "delivered_qty_at_swap": ctx["delivered_qty"],
            "po_allocated_at_swap": ctx["po_allocated_qty"],
            "phase_has_invoice": ctx["phase_has_invoice"],
            "sync_to_takeoff": takeoff_synced
        }
    )
    db.add(audit_entry)

    # 6. Auto-emit department Spec-Change Alerts (Purchasing PO cancel, Packing hold, Invoicing credit)
    try:
        from routes.order_workflow import emit_spec_change_alerts_on_swap
        emit_spec_change_alerts_on_swap(
            db=db,
            order=order,
            orig_item=item,
            rep_code=rep_code,
            swap_qty=swap_qty,
            rep_qty=rep_qty,
            reason_clean=reason_clean,
            performed_by=payload.performed_by or "User",
            ctx=ctx,
        )
    except Exception as wf_err:
        print(f"Warning: workflow spec-change alert failed: {wf_err}")

    db.commit()

    return {
        "status": "ok",
        "original_item_id": str(item.id),
        "minus_item_id": minus_item_id,
        "plus_item_id": plus_item_id,
        "replacement_item_id": plus_item_id,
        "delta_value": delta_val,
        "new_order_value": order.value,
        "takeoff_synced": takeoff_synced
    }


@router.post("/{po_number}/swaps/{minus_item_id}/revert")
def revert_order_swap(po_number: str, minus_item_id: str, payload: Dict[str, Any] = Body(default={}), db: Session = Depends(get_db)):
    """
    Reverts/Undoes a swap only if the paired Plus replacement item has no PO, GRN, DN, or Invoice allocations.
    """
    order = find_order_by_identifier(po_number, db)
    if not order:
        raise HTTPException(status_code=404, detail=f"Order {po_number} not found")

    minus_item = db.query(OrderItem).filter(
        OrderItem.id == minus_item_id,
        OrderItem.order_id == order.po_number,
        OrderItem.revision_status == "SwappedCredit"
    ).first()
    if not minus_item:
        raise HTTPException(status_code=404, detail="Swapped credit row not found")

    # Find paired Plus row via OrderAuditLog metadata or swap_parent_id + reason
    plus_item = None
    audit_logs = db.query(OrderAuditLog).filter(
        OrderAuditLog.order_po == order.po_number,
        OrderAuditLog.action == "ITEM_SWAPPED"
    ).order_by(OrderAuditLog.created_at.desc()).all()
    for al in audit_logs:
        meta = al.metadata_json or {}
        if meta.get("minus_item_id") == minus_item_id and meta.get("plus_item_id"):
            plus_item = db.query(OrderItem).filter(OrderItem.id == meta["plus_item_id"]).first()
            break

    if not plus_item and minus_item.swap_parent_id:
        plus_item = db.query(OrderItem).filter(
            OrderItem.order_id == order.po_number,
            OrderItem.swap_parent_id == minus_item.swap_parent_id,
            OrderItem.revision_status == "Added",
            OrderItem.swap_reason == minus_item.swap_reason
        ).first()

    # Guard: block revert if Plus row or Minus row has allocations or deliveries
    check_ids = [minus_item.id] + ([plus_item.id] if plus_item else [])
    active_alloc = db.query(ProcurementAllocation).filter(
        ProcurementAllocation.order_item_id.in_(check_ids),
        ProcurementAllocation.status == "Active"
    ).first()
    if active_alloc:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot revert swap: {active_alloc.allocation_type} {active_alloc.source_doc_no} is already allocated to this variation."
        )

    active_dn = db.query(LogisticsDeliveryNoteItem, LogisticsDeliveryNote).join(
        LogisticsDeliveryNote, LogisticsDeliveryNoteItem.delivery_note_id == LogisticsDeliveryNote.id
    ).filter(
        LogisticsDeliveryNoteItem.order_item_id.in_(check_ids),
        LogisticsDeliveryNote.status.notin_(["Voided", "Cancelled"])
    ).first()
    if active_dn:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot revert swap: Delivery Note {active_dn[1].document_number} is already linked to this variation."
        )

    minus_val = float(minus_item.qty or 0.0) * float(minus_item.unit_retail or 0.0) # negative
    plus_val = (float(plus_item.qty or 0.0) * float(plus_item.unit_retail or 0.0)) if plus_item else 0.0
    net_delta = round(minus_val + plus_val, 2)

    order.value = round((order.value or 0.0) - net_delta, 2)
    order.outstanding = round((order.outstanding or 0.0) - net_delta, 2)
    db.add(order)

    revert_desc = f"Reverted swap: removed Minus ({minus_item.code}) and Plus ({plus_item.code if plus_item else 'N/A'})"
    db.delete(minus_item)
    if plus_item:
        db.delete(plus_item)

    db.add(OrderAuditLog(
        order_id=order.id,
        order_po=order.po_number,
        action="SWAP_REVERTED",
        item_id=str(minus_item.swap_parent_id or minus_item_id),
        item_code=minus_item.code,
        item_description=revert_desc,
        room=minus_item.area,
        delta_value=-net_delta,
        reason=(payload.get("reason") or "Swap reverted by user").strip(),
        performed_by=payload.get("performed_by") or "User",
        metadata_json={"reverted_minus_id": minus_item_id, "reverted_plus_id": plus_item.id if plus_item else None}
    ))
    db.commit()
    return {"status": "ok", "reverted_delta": -net_delta, "new_order_value": order.value}


@router.get("/{po_number}/audit-logs")
def get_order_audit_logs(po_number: str, db: Session = Depends(get_db)):
    """
    Returns full chronological audit timeline of changes, swaps, sub-orders, and notes.
    """
    order = find_order_by_identifier(po_number, db)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    relevant_pos = {order.po_number}
    if order.parent_po_number:
        relevant_pos.add(order.parent_po_number)
    else:
        subs = db.query(Order.po_number).filter(Order.parent_order_id == order.id).all()
        for s in subs:
            relevant_pos.add(s[0])

    logs = db.query(OrderAuditLog).filter(
        OrderAuditLog.order_po.in_(list(relevant_pos))
    ).order_by(OrderAuditLog.created_at.desc()).all()

    res = []
    for l in logs:
        res.append({
            "id": l.id,
            "order_id": l.order_id,
            "order_po": l.order_po,
            "action": l.action,
            "item_id": l.item_id,
            "item_code": l.item_code,
            "item_description": l.item_description,
            "room": l.room,
            "previous_qty": l.previous_qty,
            "new_qty": l.new_qty,
            "previous_value": l.previous_value,
            "new_value": l.new_value,
            "delta_value": l.delta_value,
            "reason": l.reason,
            "performed_by": l.performed_by,
            "metadata": l.metadata_json,
            "created_at": l.created_at.isoformat() if l.created_at else None
        })
    return res


class CreateAuditNoteSchema(BaseModel):
    action: Optional[str] = "NOTE_ADDED"
    reason: str
    performed_by: Optional[str] = "User"
    item_code: Optional[str] = None
    room: Optional[str] = None

@router.post("/{po_number}/audit-logs")
def add_order_audit_note(po_number: str, payload: CreateAuditNoteSchema, db: Session = Depends(get_db)):
    """
    Records an authentic manual audit entry or client-instruction note on the order.
    """
    order = find_order_by_identifier(po_number, db)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    entry = OrderAuditLog(
        order_id=order.id,
        order_po=order.po_number,
        action=payload.action or "NOTE_ADDED",
        item_code=payload.item_code,
        room=payload.room,
        reason=payload.reason.strip(),
        performed_by=payload.performed_by or "User"
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return {"status": "ok", "id": entry.id}


@router.get("/{po_number}/variation-document-data")
def get_variation_document_data(po_number: str, db: Session = Depends(get_db)):
    """
    Assembles clean official document structure for:
    [Order Name] — Revision & Variation Audit Document
    Includes: Executive Financial Summary, Itemized Changes Ledger, and Client Sign-off block.
    """
    order = find_order_by_identifier(po_number, db)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    all_items = db.query(OrderItem).filter(OrderItem.order_id == order.po_number).order_by(OrderItem.sort_order.asc()).all()

    active_items = [it for it in all_items if getattr(it, 'revision_status', 'Active') not in ('Swapped', 'Credited', 'SwappedCredit')]
    legacy_swapped_items = [it for it in all_items if getattr(it, 'revision_status', 'Active') in ('Swapped', 'Credited')]
    credit_minus_items = [it for it in all_items if getattr(it, 'revision_status', 'Active') == 'SwappedCredit']
    swapped_items = legacy_swapped_items + credit_minus_items
    added_items = [it for it in all_items if getattr(it, 'revision_status', 'Active') == 'Added']

    baseline_active = [it for it in active_items if getattr(it, 'revision_status', 'Active') != 'Added']
    original_total = sum(float(it.qty or 0) * float(it.unit_retail or 0.0) for it in baseline_active + legacy_swapped_items)
    credits_total = sum(abs(float(it.qty or 0)) * float(it.unit_retail or 0.0) for it in swapped_items)
    additions_total = sum(float(it.qty or 0) * float(it.unit_retail or 0.0) for it in added_items)
    net_variation = additions_total - credits_total
    revised_total = original_total - credits_total + additions_total

    ledger = []
    for it in swapped_items:
        abs_qty = abs(float(it.qty or 0))
        line_val = abs_qty * float(it.unit_retail or 0.0)
        ledger.append({
            "id": it.id,
            "change_type": "Credit / Swapped Out",
            "badge_color": "error",
            "room": it.area or "—",
            "code": it.code or it.one_one_code or "—",
            "description": it.description or "—",
            "qty_delta": -abs_qty,
            "unit_retail": float(it.unit_retail or 0.0),
            "line_delta": -round(line_val, 2),
            "reason": it.swap_reason or "Site change / client request",
            "revision_status": it.revision_status
        })

    for it in added_items:
        line_val = float(it.qty or 0) * float(it.unit_retail or 0.0)
        ledger.append({
            "id": it.id,
            "change_type": "Addition / Replacement",
            "badge_color": "success",
            "room": it.area or "—",
            "code": it.code or it.one_one_code or "—",
            "description": it.description or "—",
            "qty_delta": float(it.qty or 0),
            "unit_retail": float(it.unit_retail or 0.0),
            "line_delta": round(line_val, 2),
            "reason": it.swap_reason or "Approved replacement",
            "revision_status": it.revision_status
        })

    audit_logs = db.query(OrderAuditLog).filter(
        OrderAuditLog.order_po == order.po_number
    ).order_by(OrderAuditLog.created_at.desc()).limit(20).all()

    paired_variations = []
    used_added_ids = set()

    for sw in swapped_items:
        matching_add = next((ad for ad in added_items if getattr(ad, 'swap_parent_id', None) in (sw.id, getattr(sw, 'swap_parent_id', None)) and ad.swap_reason == sw.swap_reason and ad.id not in used_added_ids), None)
        if not matching_add:
            matching_add = next((ad for ad in added_items if getattr(ad, 'swap_parent_id', None) == sw.id and ad.id not in used_added_ids), None)
        if not matching_add:
            matching_add = next((ad for ad in added_items if ad.area == sw.area and ad.id not in used_added_ids), None)
        
        abs_sw_qty = abs(float(sw.qty or 0))
        orig_val = abs_sw_qty * float(sw.unit_retail or 0.0)
        rep_val = float(matching_add.qty or 0) * float(matching_add.unit_retail or 0.0) if matching_add else 0.0
        diff = rep_val - orig_val

        if matching_add:
            used_added_ids.add(matching_add.id)

        paired_variations.append({
            "room": sw.area or "General Scope",
            "original_code": sw.code or sw.one_one_code or "—",
            "original_desc": sw.description or "—",
            "original_qty": abs_sw_qty,
            "original_unit_retail": float(sw.unit_retail or 0.0),
            "original_total": round(orig_val, 2),
            "replacement_code": (matching_add.code or matching_add.one_one_code) if matching_add else "—",
            "replacement_desc": matching_add.description if matching_add else "Credit Only (No Replacement)",
            "replacement_qty": float(matching_add.qty or 0) if matching_add else 0,
            "replacement_unit_retail": float(matching_add.unit_retail or 0.0) if matching_add else 0.0,
            "replacement_total": round(rep_val, 2),
            "line_net_diff": round(diff, 2),
            "reason": sw.swap_reason or (matching_add.swap_reason if matching_add else "Site change / client request")
        })

    for ad in added_items:
        if ad.id not in used_added_ids:
            rep_val = float(ad.qty or 0) * float(ad.unit_retail or 0.0)
            paired_variations.append({
                "room": ad.area or "General Scope",
                "original_code": "—",
                "original_desc": "None (New Addition to Scope)",
                "original_qty": 0,
                "original_unit_retail": 0.0,
                "original_total": 0.0,
                "replacement_code": ad.code or ad.one_one_code or "—",
                "replacement_desc": ad.description or "—",
                "replacement_qty": int(ad.qty or 0),
                "replacement_unit_retail": float(ad.unit_retail or 0.0),
                "replacement_total": round(rep_val, 2),
                "line_net_diff": round(rep_val, 2),
                "reason": ad.swap_reason or "New scope addition"
            })

    audit_history = [{
        "date": l.created_at.strftime("%d %b %Y %H:%M") if l.created_at else "—",
        "action": l.action,
        "description": l.item_description or l.reason,
        "delta_value": l.delta_value,
        "performed_by": l.performed_by
    } for l in audit_logs]

    return {
        "paired_variations": paired_variations,
        "order_po": order.po_number,
        "order_name": order.quote_name or order.po_number,
        "parent_po": order.parent_po_number,
        "is_sub_order": bool(order.is_sub_order),
        "phase_name": order.phase_name,
        "document_ref": f"VAR-{order.po_number}",
        "document_date": datetime.now(timezone.utc).strftime("%d %b %Y"),
        "client": {
            "name": order.client or order.client_name,
            "company": order.client_company,
            "contact": order.client_contact,
            "email": order.client_email,
            "phone": order.client_phone,
            "address": order.delivery_address
        },
        "project": {
            "name": order.project_full_name or order.project_key,
            "pm": order.pm_name,
            "pm_phone": order.pm_phone,
            "pm_email": order.pm_email
        },
        "financial_summary": {
            "original_order_value": round(original_total, 2),
            "total_credits": round(credits_total, 2),
            "total_additions": round(additions_total, 2),
            "net_variation": round(net_variation, 2),
            "revised_order_value": round(revised_total, 2),
            "vat_percentage": order.vat_percentage or 15.0,
            "revised_order_value_incl_vat": round(revised_total * (1 + ((order.vat_percentage or 15.0) / 100)), 2)
        },
        "itemized_ledger": ledger,
        "audit_history": audit_history
    }
