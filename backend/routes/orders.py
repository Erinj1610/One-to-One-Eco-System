from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from database.cloud_sql import get_db
from models.orm_models import Order, OrderItem, Project, ProcurementAllocation, OrderAuditLog, LogisticsDeliveryNote, LogisticsDeliveryNoteItem
from pydantic import BaseModel
from typing import Optional, List, Any, Dict
from datetime import datetime, timezone
import json
import re
import logging
import uuid

logger = logging.getLogger(__name__)

router = APIRouter()

class BulkDeleteOrdersSchema(BaseModel):
    po_numbers: List[str]

class BulkRelinkOrdersSchema(BaseModel):
    po_numbers: List[str]
    project_key: str

class BulkRenameOrdersSchema(BaseModel):
    po_numbers: List[str]
    new_quote_name: str

def generate_next_quote_id(db: Session, year: int = 2026) -> str:
    """
    Atomically computes the next available sequential quote number for the given year.
    Matches formats like Q-2026-0664, Q-2026-665, Q-2026-0042, etc.
    """
    from sqlalchemy import text
    query = text("SELECT po_number FROM orders WHERE po_number ~ :pattern")
    pattern = f"^Q-{year}-[0-9]+"
    rows = db.execute(query, {"pattern": pattern}).fetchall()
    
    max_num = 0
    for r in rows:
        val = str(r[0]).strip()
        m = re.search(rf"^Q-{year}-0*(\d+)", val)
        if m:
            try:
                num = int(m.group(1))
                if num > max_num:
                    max_num = num
            except ValueError:
                pass
                
    # If no quotes exist yet for this year, start at 1, else max_num + 1
    next_num = max_num + 1 if max_num > 0 else 1
    # Format with 4 digits e.g. Q-2026-0665
    return f"Q-{year}-{next_num:04d}"

@router.get("/next-quote-number")
def get_next_quote_number(db: Session = Depends(get_db)):
    from datetime import datetime
    year = datetime.now().year
    next_id = generate_next_quote_id(db, year)
    return {"next_po_id": next_id, "year": year}

@router.post("/bulk-delete")
def bulk_delete_orders(payload: BulkDeleteOrdersSchema, db: Session = Depends(get_db)):
    pos = payload.po_numbers
    if not pos:
        raise HTTPException(status_code=400, detail="No PO numbers provided")
    
    orders = db.query(Order).filter(Order.po_number.in_(pos)).all()
    if not orders:
        return {"message": "No matching orders found to delete"}
        
    try:
        db.query(OrderItem).filter(OrderItem.order_id.in_(pos)).delete(synchronize_session=False)
        for order in orders:
            db.delete(order)
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Database constraint violation: {str(e)}")
        
    return {"message": f"Successfully deleted {len(orders)} orders and their items"}

@router.post("/bulk-relink")
def bulk_relink_orders(payload: BulkRelinkOrdersSchema, db: Session = Depends(get_db)):
    pos = payload.po_numbers
    if not pos:
        raise HTTPException(status_code=400, detail="No PO numbers provided")
        
    project = db.query(Project).filter(Project.project_key == payload.project_key).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    orders_to_move = db.query(Order).filter(Order.po_number.in_(pos)).all()
    
    # Move Google Drive folders atomically for each order whose project changed
    try:
        from services.google_drive_service import move_order_drive_folder
        all_projects = {p.id: p for p in db.query(Project).all()}
        all_projects_by_key = {p.project_key: p for p in all_projects.values()}
        
        for ord_item in orders_to_move:
            old_proj = all_projects.get(ord_item.project_id) or all_projects_by_key.get(ord_item.project_key)
            old_name = old_proj.name if old_proj else ""
            if old_proj and old_proj.id == project.id:
                continue
            try:
                move_order_drive_folder(
                    order_identifier=ord_item.po_number,
                    old_project_name=old_name,
                    new_project_name=project.name,
                    client_name=project.client_name or ""
                )
            except Exception as drive_err:
                print(f"Warning: Failed to move drive folder for order {ord_item.po_number}: {drive_err}")
    except Exception as general_drive_err:
        print(f"Drive move hook error: {general_drive_err}")

    try:
        db.query(Order).filter(Order.po_number.in_(pos)).update(
            {"project_key": project.project_key, "project_id": project.id},
            synchronize_session=False
        )
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Database update failed: {str(e)}")
        
    return {"message": f"Successfully linked {len(pos)} orders to project '{project.name}'"}

@router.post("/bulk-rename")
def bulk_rename_orders(payload: BulkRenameOrdersSchema, db: Session = Depends(get_db)):
    pos = payload.po_numbers
    if not pos:
        raise HTTPException(status_code=400, detail="No PO numbers provided")
        
    try:
        db.query(Order).filter(Order.po_number.in_(pos)).update(
            {"quote_name": payload.new_quote_name},
            synchronize_session=False
        )
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Database update failed: {str(e)}")
        
    return {"message": f"Successfully renamed {len(pos)} orders"}

@router.post("/{po_number}/sync-invoicing")
def sync_order_invoicing(po_number: str, db: Session = Depends(get_db)):
    """
    Synchronizes static OrderItem columns (invoice_qty, invoice_history, invoice_ref, invoice_date, invoice_value)
    strictly from active, deduplicated ProcurementAllocation records in Cloud SQL.
    If no active invoice allocations exist, static columns are reset to 0/empty.
    """
    items = db.query(OrderItem).filter(OrderItem.order_id == po_number).all()
    if not items:
        return {"status": "ok", "message": "No items found for order", "synced_count": 0}

    order_obj = db.query(Order).filter(Order.po_number == po_number).first()
    if not order_obj and po_number.isdigit():
        order_obj = db.query(Order).filter(Order.id == int(po_number)).first()

    valid_order_keys = {str(po_number).strip()}
    if order_obj:
        if order_obj.id is not None:
            valid_order_keys.add(str(order_obj.id))
        if order_obj.po_number:
            valid_order_keys.add(str(order_obj.po_number).strip())

    item_ids = [str(item.id) for item in items]
    raw_allocs = db.query(ProcurementAllocation).filter(
        ProcurementAllocation.allocation_type == "INVOICE",
        ProcurementAllocation.status == "Active"
    ).all()

    inv_allocs_by_item_id = {}
    inv_allocs_by_sku = {}
    for a in raw_allocs:
        if str(a.source_doc_no or "").upper().startswith(("CN-", "CR-")):
            continue
        if a.order_item_id and str(a.order_item_id) in item_ids:
            inv_allocs_by_item_id.setdefault(str(a.order_item_id), []).append(a)
        if a.sku:
            norm = re.sub(r'[^A-Za-z0-9]', '', str(a.sku)).upper()
            if norm:
                inv_allocs_by_sku.setdefault(norm, []).append(a)

    synced_count = 0
    for item in items:
        item_norm_skus = {re.sub(r'[^A-Za-z0-9]', '', str(s)).upper() for s in [item.code, item.one_one_code] if s}
        matched_allocs = list(inv_allocs_by_item_id.get(str(item.id), []))
        if not matched_allocs and item_norm_skus:
            for s in item_norm_skus:
                for a in inv_allocs_by_sku.get(s, []):
                    if (a.order_id and str(a.order_id) in valid_order_keys) or (a.order_item_id and str(a.order_item_id) == str(item.id)):
                        if a not in matched_allocs:
                            matched_allocs.append(a)

        unique_allocs = []
        seen_keys = set()
        for a in matched_allocs:
            k = (a.source_doc_no, a.source_line_id) if a.source_line_id is not None else (a.source_doc_no, a.sku, round(float(a.allocated_qty or 0.0), 4))
            if k not in seen_keys:
                seen_keys.add(k)
                unique_allocs.append(a)

        if unique_allocs:
            dyn_inv_hist = []
            dyn_inv_qty = 0
            dyn_inv_val = 0.0
            dyn_inv_refs = set()
            dyn_inv_date = None
            for a in unique_allocs:
                q_val = float(a.allocated_qty or 0.0)
                c_val = float(a.unit_cost or item.unit_retail or 0.0)
                dyn_inv_qty += int(round(q_val))
                dyn_inv_val += q_val * c_val
                if a.source_doc_no:
                    dyn_inv_refs.add(str(a.source_doc_no))
                if a.doc_date:
                    dyn_inv_date = str(a.doc_date).split("T")[0]
                dyn_inv_hist.append({
                    "id": a.source_doc_no,
                    "ref": a.source_doc_no,
                    "allocation_id": a.id,
                    "qty": q_val,
                    "unitPrice": c_val,
                    "total": round(q_val * c_val, 2),
                    "date": str(a.doc_date).split("T")[0] if a.doc_date else None,
                    "by": a.allocated_by_name or "Staff",
                    "type": "Invoice"
                })
            item.invoice_history = json.dumps(dyn_inv_hist)
            item.invoice_qty = dyn_inv_qty
            item.invoice_value = round(dyn_inv_val, 2)
            item.invoice_ref = "; ".join(sorted(dyn_inv_refs)) if dyn_inv_refs else None
            item.invoice_date = dyn_inv_date
        else:
            item.invoice_history = "[]"
            item.invoice_qty = 0
            item.invoice_value = 0.0
            item.invoice_ref = None
            item.invoice_date = None

        db.add(item)
        synced_count += 1

    db.commit()
    return {"status": "ok", "message": f"Successfully synced invoicing for {synced_count} items", "synced_count": synced_count}

class OrderItemSchema(BaseModel):
    id: str
    qty: float = 0.0
    type: Optional[str] = None
    one_one_code: Optional[str] = None
    code: Optional[str] = None
    description: Optional[str] = None
    floor: Optional[str] = None
    area: Optional[str] = None
    dimming: Optional[str] = None
    brand: Optional[str] = None
    supplier: Optional[str] = None
    unit_cost: float = 0.0
    unit_trade: float = 0.0
    unit_retail: float = 0.0
    selection: Optional[str] = None
    stock_status: Optional[str] = None
    eta: Optional[str] = None
    po_ref: Optional[str] = None
    po_qty_ordered: int = 0
    po_eta: Optional[str] = None
    invoice_qty: int = 0
    po_supplier: Optional[str] = None
    po_date: Optional[str] = None
    received_qty: int = 0
    received_date: Optional[str] = None
    invoice_ref: Optional[str] = None
    invoice_date: Optional[str] = None
    invoice_value: float = 0.0
    delivery_qty: int = 0
    delivery_date: Optional[str] = None
    delivery_status: Optional[str] = None
    delivery_history: Optional[List[Any]] = []
    purchase_history: Optional[List[Any]] = []
    receiving_history: Optional[List[Any]] = []
    invoice_history: Optional[List[Any]] = []
    stock_on_hand: int = 0
    stock_available: Optional[float] = 0.0
    is_credit: Optional[bool] = False
    item_type: Optional[str] = "Hardware"
    sort_order: Optional[int] = 0
    notes: Optional[str] = None
    first_fix: Optional[str] = "No"
    firstFix: Optional[str] = None
    sub_order_ref: Optional[str] = None
    subOrderRef: Optional[str] = None
    parent_item_id: Optional[str] = None
    parentItemId: Optional[str] = None
    supply_status: Optional[str] = "1TO1"
    supplyStatus: Optional[str] = None
    supply_note: Optional[str] = None
    supplyNote: Optional[str] = None
    revision_status: Optional[str] = "Active"
    revisionStatus: Optional[str] = None
    swap_parent_id: Optional[str] = None
    swapParentId: Optional[str] = None
    swap_reason: Optional[str] = None
    swapReason: Optional[str] = None


class OrderSchema(BaseModel):
    project_key: str
    po_number: str
    supplier_name: Optional[str] = None
    items_count: int = 0
    value: float = 0.0
    paid: float = 0.0
    outstanding: float = 0.0
    status: Optional[str] = "Pending"
    eta: Optional[str] = "—"
    parent_order_id: Optional[int] = None
    parentOrderId: Optional[int] = None
    parent_po_number: Optional[str] = None
    parentPoNumber: Optional[str] = None
    is_sub_order: Optional[bool] = False
    isSubOrder: Optional[bool] = None
    sub_order_index: Optional[int] = 0
    subOrderIndex: Optional[int] = None
    phase_name: Optional[str] = None
    phaseName: Optional[str] = None

@router.get("/")
def list_orders(db: Session = Depends(get_db)):
    orders = db.query(Order).all()
    return orders

def find_order_by_identifier(identifier: str, db: Session):
    clean_id = str(identifier).strip()
    # Try exact po_number
    order = db.query(Order).filter(Order.po_number == clean_id).first()
    if order:
        return order
    # Try numeric ID if digits
    if clean_id.isdigit():
        order = db.query(Order).filter(Order.id == int(clean_id)).first()
        if order:
            return order
    # Try quote_name
    order = db.query(Order).filter(Order.quote_name == clean_id).first()
    return order

@router.get("/{po_number}")
def get_order(po_number: str, db: Session = Depends(get_db)):
    order = find_order_by_identifier(po_number, db)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

def apply_order_fields(order, order_data: dict, project_id=None, project_key=None):
    if project_id:
        order.project_id = project_id
    if project_key:
        order.project_key = project_key
    elif order_data.get("project_key"):
        order.project_key = order_data.get("project_key")

    order.supplier_name = order_data.get("supplier_name", order_data.get("supplier", order.supplier_name))
    order.items_count = int(order_data.get("items_count", order_data.get("items", order.items_count or 0)))
    order.value = float(order_data.get("value", order.value or 0.0))
    order.paid = float(order_data.get("paid", order.paid or 0.0))
    order.outstanding = float(order_data.get("outstanding", order.outstanding or 0.0))
    order.status = order_data.get("status") or order.status or "Pending"
    order.eta = order_data.get("eta") or order.eta or "—"
    
    if "quote_name" in order_data or "quoteName" in order_data:
        order.quote_name = order_data.get("quote_name") or order_data.get("quoteName")
    if "packingLists" in order_data: order.packing_lists = order_data.get("packingLists")
    if "deliveryNotes" in order_data: order.delivery_notes = order_data.get("deliveryNotes")
    if "purchaseOrders" in order_data: order.purchase_orders = order_data.get("purchaseOrders")
    if "goodsReceivedNotes" in order_data: order.goods_received_notes = order_data.get("goodsReceivedNotes")
    if "clientInvoices" in order_data: order.client_invoices = order_data.get("clientInvoices")
    if "takeoffData" in order_data or "takeoff_data" in order_data:
        order.takeoff_data = order_data.get("takeoffData") if "takeoffData" in order_data else order_data.get("takeoff_data")
    if "orderDate" in order_data: order.order_date = order_data.get("orderDate")
    if "quotationSentDate" in order_data: order.quotation_sent_date = order_data.get("quotationSentDate")
    if "pfDate" in order_data: order.pf_date = order_data.get("pfDate")
    if "vatPercentage" in order_data and order_data.get("vatPercentage") is not None:
        order.vat_percentage = float(order_data.get("vatPercentage"))
    elif "vat_percentage" in order_data and order_data.get("vat_percentage") is not None:
        order.vat_percentage = float(order_data.get("vat_percentage"))
    if "depositPercentage" in order_data and order_data.get("depositPercentage") is not None:
        order.deposit_percentage = float(order_data.get("depositPercentage"))
    elif "deposit_percentage" in order_data and order_data.get("deposit_percentage") is not None:
        order.deposit_percentage = float(order_data.get("deposit_percentage"))
    if "depositValue" in order_data and order_data.get("depositValue") is not None:
        order.deposit_value = float(order_data.get("depositValue"))
    elif "deposit_value" in order_data and order_data.get("deposit_value") is not None:
        order.deposit_value = float(order_data.get("deposit_value"))
    if "depositInvoiceSent" in order_data: order.deposit_invoice_sent = order_data.get("depositInvoiceSent")
    if "depositPaymentDate" in order_data: order.deposit_payment_date = order_data.get("depositPaymentDate")
    if "balanceValue" in order_data and order_data.get("balanceValue") is not None:
        order.balance_value = float(order_data.get("balanceValue"))
    elif "balance_value" in order_data and order_data.get("balance_value") is not None:
        order.balance_value = float(order_data.get("balance_value"))
    if "balancePaymentDate" in order_data: order.balance_payment_date = order_data.get("balancePaymentDate")

    # Order-specific client details & metadata overrides
    client_comp = order_data.get("clientCompany") if "clientCompany" in order_data else order_data.get("client_company")
    client_cont = order_data.get("clientContact") if "clientContact" in order_data else order_data.get("client_contact")
    client_ph = order_data.get("clientPhone") if "clientPhone" in order_data else order_data.get("client_phone")
    client_em = order_data.get("clientEmail") if "clientEmail" in order_data else order_data.get("client_email")
    client_gen = order_data.get("client") if "client" in order_data else (order_data.get("client_name") or client_comp or client_cont)

    if client_comp is not None: order.client_company = client_comp
    if client_cont is not None: order.client_contact = client_cont
    if client_ph is not None: order.client_phone = client_ph
    if client_em is not None: order.client_email = client_em
    if client_gen is not None:
        order.client = client_gen
        order.client_name = client_gen

    if "projectFullName" in order_data or "project_full_name" in order_data:
        order.project_full_name = order_data.get("projectFullName") or order_data.get("project_full_name")
    if "projectTier" in order_data or "project_tier" in order_data:
        order.project_tier = order_data.get("projectTier") or order_data.get("project_tier")
    if "projectSize" in order_data or "project_size" in order_data:
        order.project_size = order_data.get("projectSize") or order_data.get("project_size")
    if "electrician" in order_data: order.electrician = order_data.get("electrician")
    if "electricianPhone" in order_data or "electrician_phone" in order_data:
        order.electrician_phone = order_data.get("electricianPhone") or order_data.get("electrician_phone")
    if "contractor" in order_data: order.contractor = order_data.get("contractor")
    if "contractorPhone" in order_data or "contractor_phone" in order_data:
        order.contractor_phone = order_data.get("contractorPhone") or order_data.get("contractor_phone")
    if "interiorDesigner" in order_data or "interior_designer" in order_data:
        order.interior_designer = order_data.get("interiorDesigner") or order_data.get("interior_designer")
    if "interiorDesignerPhone" in order_data or "interior_designer_phone" in order_data:
        order.interior_designer_phone = order_data.get("interiorDesignerPhone") or order_data.get("interior_designer_phone")
    if "oneOneRep" in order_data or "one_one_rep" in order_data:
        order.one_one_rep = order_data.get("oneOneRep") or order_data.get("one_one_rep")
    if "pmName" in order_data or "pm_name" in order_data:
        order.pm_name = order_data.get("pmName") or order_data.get("pm_name")
    if "pmPhone" in order_data or "pm_phone" in order_data:
        order.pm_phone = order_data.get("pmPhone") or order_data.get("pm_phone")
    if "pmEmail" in order_data or "pm_email" in order_data:
        order.pm_email = order_data.get("pmEmail") or order_data.get("pm_email")
    if "deliveryAddress" in order_data or "delivery_address" in order_data:
        order.delivery_address = order_data.get("deliveryAddress") or order_data.get("delivery_address")
    if "billingDetails" in order_data or "billing_details" in order_data:
        order.billing_details = order_data.get("billingDetails") or order_data.get("billing_details")
    if "fileSource" in order_data or "file_source" in order_data:
        order.file_source = order_data.get("fileSource") or order_data.get("file_source")
    if "projectClass" in order_data or "project_class" in order_data:
        order.project_class = order_data.get("projectClass") or order_data.get("project_class")
    if "division" in order_data: order.division = order_data.get("division")
    if "pfNumber" in order_data or "pf_number" in order_data:
        order.pf_number = order_data.get("pfNumber") or order_data.get("pf_number")
    if "discount" in order_data and order_data.get("discount") is not None:
        order.discount = float(order_data.get("discount", 0.0))
    if "expected_deposit_month" in order_data or "expectedDepositMonth" in order_data:
        order.expected_deposit_month = order_data.get("expected_deposit_month") or order_data.get("expectedDepositMonth")
    if "notes" in order_data:
        order.notes = order_data.get("notes")
    if "parentOrderId" in order_data or "parent_order_id" in order_data:
        order.parent_order_id = order_data.get("parentOrderId") if "parentOrderId" in order_data else order_data.get("parent_order_id")
    if "parentPoNumber" in order_data or "parent_po_number" in order_data:
        order.parent_po_number = order_data.get("parentPoNumber") or order_data.get("parent_po_number")
    if "isSubOrder" in order_data or "is_sub_order" in order_data:
        v = order_data.get("isSubOrder") if "isSubOrder" in order_data else order_data.get("is_sub_order")
        order.is_sub_order = bool(v) if v is not None else False
    if "subOrderIndex" in order_data or "sub_order_index" in order_data:
        v = order_data.get("subOrderIndex") if "subOrderIndex" in order_data else order_data.get("sub_order_index")
        order.sub_order_index = int(v) if v is not None else 0
    if "phaseName" in order_data or "phase_name" in order_data:
        order.phase_name = order_data.get("phaseName") or order_data.get("phase_name")

@router.post("/")
def create_order(order_data: dict, db: Session = Depends(get_db)):
    project_key = order_data.get("project_key")
    po_number = order_data.get("po_number")
    
    if not project_key or not po_number:
        raise HTTPException(status_code=400, detail="project_key and po_number are required")

    # Verify project exists
    project = db.query(Project).filter(Project.project_key == project_key).first()
    project_id = project.id if project else None

    # Check if existing po_number - if so, update gracefully (idempotent create)
    existing = db.query(Order).filter(Order.po_number == po_number).first()
    if existing:
        apply_order_fields(existing, order_data, project_id=project_id, project_key=project_key)
        db.commit()
        db.refresh(existing)
        return existing

    # Extract standard fields
    new_order = Order(
        po_number=po_number,
        project_id=project_id,
        project_key=project_key
    )
    apply_order_fields(new_order, order_data, project_id=project_id, project_key=project_key)
    db.add(new_order)
    db.commit()
    db.refresh(new_order)
    return new_order

@router.put("/{po_number}")
def update_order(po_number: str, order_data: dict, db: Session = Depends(get_db)):
    order = find_order_by_identifier(po_number, db)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    old_project_key = order.project_key
    old_project_id = order.project_id
    old_status = order.status

    project_key = order_data.get("project_key")
    project_id = None
    project = None
    if project_key:
        order.project_key = project_key
        project = db.query(Project).filter(Project.project_key == project_key).first()
        project_id = project.id if project else None

    # Check if project shifted and move Drive folder atomically
    if project and (project_key != old_project_key or (old_project_id and project_id != old_project_id)):
        try:
            from services.google_drive_service import move_order_drive_folder
            old_proj = db.query(Project).filter(
                (Project.id == old_project_id) | (Project.project_key == old_project_key)
            ).first() if (old_project_id or old_project_key) else None
            old_name = old_proj.name if old_proj else ""
            move_order_drive_folder(
                order_identifier=po_number,
                old_project_name=old_name,
                new_project_name=project.name,
                client_name=project.client_name or ""
            )
        except Exception as drive_err:
            print(f"Warning: Failed to move drive folder during update_order for {po_number}: {drive_err}")

    apply_order_fields(order, order_data, project_id=project_id, project_key=project_key)
    if order.status and order.status != old_status:
        try:
            audit_entry = OrderAuditLog(
                order_id=order.id,
                order_po=order.po_number,
                action="STATUS_CHANGE",
                reason=f"Order status changed from '{old_status or 'Draft'}' to '{order.status}'",
                performed_by=order_data.get("updated_by") or "User",
                metadata_json={"old_status": old_status, "new_status": order.status}
            )
            db.add(audit_entry)
        except Exception as a_err:
            print(f"Warning: Failed to log status change audit: {a_err}")
    db.commit()
    db.refresh(order)
    return order


@router.delete("/{po_number}")
def delete_order(po_number: str, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.po_number == po_number).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    # Release any Master Order items tagged with this sub-order reference
    db.query(OrderItem).filter(OrderItem.sub_order_ref == po_number).update(
        {OrderItem.sub_order_ref: None},
        synchronize_session=False
    )

    # Cascade delete items belonging to this order
    db.query(OrderItem).filter(OrderItem.order_id == po_number).delete()
    db.delete(order)
    db.commit()
    return {"message": "Order and its items deleted successfully"}

# --- Order Items Endpoints ---

@router.get("/{po_number}/items")
def get_order_items(po_number: str, db: Session = Depends(get_db)):
    from models.orm_models import Product
    items = db.query(OrderItem).filter(OrderItem.order_id == po_number).order_by(OrderItem.sort_order.asc(), OrderItem.id.asc()).all()
    
    # Pre-fetch matching products in memory for O(1) specification enrichment
    prods_by_sku = {}
    prods_by_1to1 = {}
    prods = db.query(Product).all()
    for p in prods:
        if p.sku:
            prods_by_sku[p.sku.strip().upper()] = p
        if p.one_to_one_code:
            prods_by_1to1[p.one_to_one_code.strip().upper()] = p

    # Pre-fetch order details and active invoice allocations for this order to derive live authentic invoice status
    order_obj = db.query(Order).filter(Order.po_number == po_number).first()
    if not order_obj and po_number.isdigit():
        order_obj = db.query(Order).filter(Order.id == int(po_number)).first()

    valid_order_keys = {str(po_number).strip()}
    if order_obj:
        if order_obj.id is not None:
            valid_order_keys.add(str(order_obj.id))
        if order_obj.po_number:
            valid_order_keys.add(str(order_obj.po_number).strip())

    item_ids = [str(item.id) for item in items]
    raw_allocs = db.query(ProcurementAllocation).filter(
        ProcurementAllocation.status == "Active"
    ).all()

    inv_allocs_by_item_id = {}
    inv_allocs_by_sku = {}
    po_allocs_by_item_id = {}
    po_allocs_by_sku = {}
    grn_allocs_by_item_id = {}
    grn_allocs_by_sku = {}

    for a in raw_allocs:
        a_type = (a.allocation_type or "").upper().strip()
        norm = re.sub(r'[^A-Za-z0-9]', '', str(a.sku or "")).upper()

        if a_type == "INVOICE":
            if a.order_item_id and str(a.order_item_id) in item_ids:
                inv_allocs_by_item_id.setdefault(str(a.order_item_id), []).append(a)
            if norm:
                inv_allocs_by_sku.setdefault(norm, []).append(a)
        elif a_type == "PO":
            if a.order_item_id and str(a.order_item_id) in item_ids:
                po_allocs_by_item_id.setdefault(str(a.order_item_id), []).append(a)
            if norm:
                po_allocs_by_sku.setdefault(norm, []).append(a)
        elif a_type == "GRN":
            if a.order_item_id and str(a.order_item_id) in item_ids:
                grn_allocs_by_item_id.setdefault(str(a.order_item_id), []).append(a)
            if norm:
                grn_allocs_by_sku.setdefault(norm, []).append(a)

    res = []
    for item in items:
        def parse_history(h_val):
            if h_val is None:
                return []
            raw = h_val
            if isinstance(h_val, str):
                try:
                    import json
                    raw = json.loads(h_val)
                except Exception:
                    return []
            if isinstance(raw, list):
                return [elem for elem in raw if isinstance(elem, dict)]
            elif isinstance(raw, dict):
                return [raw]
            return []

        del_hist = parse_history(item.delivery_history)
        pur_hist = parse_history(item.purchase_history)
        rec_hist = parse_history(item.receiving_history)

        item_norm_skus = {re.sub(r'[^A-Za-z0-9]', '', str(s)).upper() for s in [item.code, item.one_one_code] if s}

        # 1. Dynamically compute authentic PO allocations from ProcurementAllocation
        matched_po_allocs = list(po_allocs_by_item_id.get(str(item.id), []))
        if not matched_po_allocs and item_norm_skus:
            for s in item_norm_skus:
                for a in po_allocs_by_sku.get(s, []):
                    if (a.order_id and str(a.order_id) in valid_order_keys) or (a.order_item_id and str(a.order_item_id) == str(item.id)):
                        if a not in matched_po_allocs:
                            matched_po_allocs.append(a)

        unique_po_allocs = []
        seen_po_keys = set()
        for a in matched_po_allocs:
            k = (a.source_doc_no, a.source_line_id) if a.source_line_id is not None else (a.source_doc_no, a.sku, round(float(a.allocated_qty or 0.0), 4))
            if k not in seen_po_keys:
                seen_po_keys.add(k)
                unique_po_allocs.append(a)

        if unique_po_allocs:
            dyn_pur_hist = []
            dyn_po_qty = 0
            dyn_po_refs = set()
            dyn_po_date = None
            dyn_po_supplier = None
            dyn_po_eta = None
            for a in unique_po_allocs:
                q_val = float(a.allocated_qty or 0.0)
                c_val = float(a.unit_cost or item.unit_cost or 0.0)
                dyn_po_qty += int(round(q_val))
                if a.source_doc_no:
                    dyn_po_refs.add(str(a.source_doc_no))
                if a.doc_date:
                    dyn_po_date = str(a.doc_date).split("T")[0]
                if a.vendor_name:
                    dyn_po_supplier = a.vendor_name
                if a.eta:
                    dyn_po_eta = str(a.eta)
                dyn_pur_hist.append({
                    "id": a.source_doc_no,
                    "ref": a.source_doc_no,
                    "allocation_id": a.id,
                    "qty": q_val,
                    "unitCost": c_val,
                    "total": round(q_val * c_val, 2),
                    "date": str(a.doc_date).split("T")[0] if a.doc_date else None,
                    "supplier": a.vendor_name,
                    "by": a.allocated_by_name or "Staff",
                    "type": "PO"
                })
            calc_pur_hist = dyn_pur_hist
            calc_po_qty = dyn_po_qty
            calc_po_ref = "; ".join(sorted(dyn_po_refs)) if dyn_po_refs else None
            calc_po_date = dyn_po_date or item.po_date
            calc_po_supplier = dyn_po_supplier or item.po_supplier
            calc_po_eta = dyn_po_eta or item.po_eta
        else:
            calc_pur_hist = []
            calc_po_qty = 0
            calc_po_ref = None
            calc_po_date = None
            calc_po_supplier = None
            calc_po_eta = None

        # Check legacy PO placeholder in static purchase_history
        legacy_po_entry = next((h for h in pur_hist if str(h.get("ref") or h.get("id") or "").strip() == "[LEGACY]"), None)
        if legacy_po_entry:
            req_q = float(item.qty or 0)
            needed_legacy_po = max(0, req_q - calc_po_qty)
            if needed_legacy_po > 0:
                legacy_floated_po = dict(legacy_po_entry)
                legacy_floated_po["qty"] = needed_legacy_po
                calc_pur_hist.append(legacy_floated_po)
                calc_po_qty += needed_legacy_po
                all_po_refs = [calc_po_ref] if calc_po_ref else []
                if "[LEGACY]" not in all_po_refs:
                    all_po_refs.append("[LEGACY]")
                calc_po_ref = "; ".join(all_po_refs)

        # 2. Dynamically compute authentic GRN allocations from ProcurementAllocation
        matched_grn_allocs = list(grn_allocs_by_item_id.get(str(item.id), []))
        if not matched_grn_allocs and item_norm_skus:
            for s in item_norm_skus:
                for a in grn_allocs_by_sku.get(s, []):
                    if (a.order_id and str(a.order_id) in valid_order_keys) or (a.order_item_id and str(a.order_item_id) == str(item.id)):
                        if a not in matched_grn_allocs:
                            matched_grn_allocs.append(a)

        unique_grn_allocs = []
        seen_grn_keys = set()
        for a in matched_grn_allocs:
            k = (a.source_doc_no, a.source_line_id) if a.source_line_id is not None else (a.source_doc_no, a.sku, round(float(a.allocated_qty or 0.0), 4))
            if k not in seen_grn_keys:
                seen_grn_keys.add(k)
                unique_grn_allocs.append(a)

        if unique_grn_allocs:
            dyn_rec_hist = []
            dyn_rec_qty = 0
            dyn_rec_refs = set()
            dyn_rec_date = None
            for a in unique_grn_allocs:
                q_val = float(a.allocated_qty or 0.0)
                dyn_rec_qty += int(round(q_val))
                if a.source_doc_no:
                    dyn_rec_refs.add(str(a.source_doc_no))
                if a.doc_date:
                    dyn_rec_date = str(a.doc_date).split("T")[0]
                dyn_rec_hist.append({
                    "id": a.source_doc_no,
                    "ref": a.source_doc_no,
                    "allocation_id": a.id,
                    "qty": q_val,
                    "date": str(a.doc_date).split("T")[0] if a.doc_date else None,
                    "by": a.allocated_by_name or "Staff",
                    "type": "GRN"
                })
            calc_rec_hist = dyn_rec_hist
            calc_rec_qty = dyn_rec_qty
            calc_rec_ref = "; ".join(sorted(dyn_rec_refs)) if dyn_rec_refs else None
            calc_rec_date = dyn_rec_date or item.received_date
        else:
            calc_rec_hist = []
            calc_rec_qty = 0
            calc_rec_ref = None
            calc_rec_date = None

        # Check legacy GRN placeholder in static receiving_history
        legacy_rec_entry = next((h for h in rec_hist if str(h.get("ref") or h.get("id") or "").strip() == "[LEGACY]"), None)
        if legacy_rec_entry:
            req_q = float(item.qty or 0)
            needed_legacy_rec = max(0, req_q - calc_rec_qty)
            if needed_legacy_rec > 0:
                legacy_floated_rec = dict(legacy_rec_entry)
                legacy_floated_rec["qty"] = needed_legacy_rec
                calc_rec_hist.append(legacy_floated_rec)
                calc_rec_qty += needed_legacy_rec
                all_rec_refs = [calc_rec_ref] if calc_rec_ref else []
                if "[LEGACY]" not in all_rec_refs:
                    all_rec_refs.append("[LEGACY]")
                calc_rec_ref = "; ".join(all_rec_refs)

        # 3. Dynamically compute authentic invoice allocations from ProcurementAllocation
        matched_allocs = list(inv_allocs_by_item_id.get(str(item.id), []))
        if not matched_allocs and item_norm_skus:
            for s in item_norm_skus:
                for a in inv_allocs_by_sku.get(s, []):
                    if (a.order_id and str(a.order_id) in valid_order_keys) or (a.order_item_id and str(a.order_item_id) == str(item.id)):
                        if a not in matched_allocs:
                            matched_allocs.append(a)

        # Deduplicate allocations by document and line ID (or doc, sku, qty)
        unique_allocs = []
        seen_keys = set()
        for a in matched_allocs:
            k = (a.source_doc_no, a.source_line_id) if a.source_line_id is not None else (a.source_doc_no, a.sku, round(float(a.allocated_qty or 0.0), 4))
            if k not in seen_keys:
                seen_keys.add(k)
                unique_allocs.append(a)

        if unique_allocs:
            dyn_inv_hist = []
            dyn_inv_qty = 0
            dyn_inv_val = 0.0
            dyn_inv_refs = set()
            dyn_inv_date = None
            for a in unique_allocs:
                raw_q = float(a.allocated_qty or 0.0)
                is_cn = str(a.source_doc_no or '').upper().startswith(('CN-', 'CR-'))
                # Credit notes represent negative quantity/value adjustments
                effective_q = -abs(raw_q) if is_cn else abs(raw_q)
                c_val = float(a.unit_cost or item.unit_retail or 0.0)
                dyn_inv_qty += effective_q
                dyn_inv_val += effective_q * c_val
                if a.source_doc_no:
                    dyn_inv_refs.add(str(a.source_doc_no))
                if a.doc_date:
                    dyn_inv_date = str(a.doc_date).split("T")[0]
                dyn_inv_hist.append({
                    "id": a.source_doc_no,
                    "ref": a.source_doc_no,
                    "allocation_id": a.id,
                    "qty": effective_q,
                    "unitPrice": c_val,
                    "total": round(effective_q * c_val, 2),
                    "date": str(a.doc_date).split("T")[0] if a.doc_date else None,
                    "by": a.allocated_by_name or "Staff",
                    "type": "Credit Note" if is_cn else "Invoice"
                })
            calc_inv_hist = dyn_inv_hist
            calc_inv_qty = max(0, int(round(dyn_inv_qty)))
            calc_inv_val = max(0.0, round(dyn_inv_val, 2))
            calc_inv_ref = "; ".join(sorted(dyn_inv_refs)) if dyn_inv_refs else None
            calc_inv_date = dyn_inv_date
        else:
            calc_inv_hist = []
            calc_inv_qty = 0
            calc_inv_val = 0.0
            calc_inv_ref = None
            calc_inv_date = None

        # Check if item has a [LEGACY] baseline invoice placeholder
        raw_inv_h = parse_history(item.invoice_history)
        legacy_inv_entry = next((h for h in raw_inv_h if str(h.get("ref") or h.get("id") or "").strip() == "[LEGACY]"), None)

        if legacy_inv_entry:
            # Dynamically balance legacy placeholder so live allocations + legacy = needed balance
            req_q = float(item.qty or 0)
            needed_legacy_qty = max(0, req_q - calc_inv_qty)
            if needed_legacy_qty > 0:
                unit_ret = float(item.unit_retail or 0.0)
                legacy_floated = dict(legacy_inv_entry)
                legacy_floated["qty"] = needed_legacy_qty
                legacy_floated["total"] = round(needed_legacy_qty * unit_ret, 2)
                calc_inv_hist.append(legacy_floated)
                calc_inv_qty += needed_legacy_qty
                calc_inv_val = round(calc_inv_val + (needed_legacy_qty * unit_ret), 2)
                
                # Dual reference: live Palladium refs + [LEGACY]
                all_refs = [calc_inv_ref] if calc_inv_ref else []
                if "[LEGACY]" not in all_refs:
                    all_refs.append("[LEGACY]")
                calc_inv_ref = "; ".join(all_refs)

        # Auto-heal static OrderItem row if Cloud SQL contains stale values
        needs_heal = False
        if (item.invoice_qty or 0) != calc_inv_qty or (item.invoice_ref or None) != calc_inv_ref or round(float(item.invoice_value or 0.0), 2) != calc_inv_val:
            item.invoice_qty = calc_inv_qty
            item.invoice_value = calc_inv_val
            item.invoice_ref = calc_inv_ref
            item.invoice_date = calc_inv_date or item.invoice_date
            item.invoice_history = json.dumps(calc_inv_hist)
            needs_heal = True

        if (item.po_qty_ordered or 0) != calc_po_qty or (item.po_ref or None) != calc_po_ref:
            item.po_qty_ordered = calc_po_qty
            item.po_ref = calc_po_ref
            item.po_date = calc_po_date
            item.po_supplier = calc_po_supplier
            item.po_eta = calc_po_eta
            item.purchase_history = json.dumps(calc_pur_hist)
            needs_heal = True

        if (item.received_qty or 0) != calc_rec_qty or (item.received_date or None) != calc_rec_date:
            item.received_qty = calc_rec_qty
            item.received_date = calc_rec_date
            item.receiving_history = json.dumps(calc_rec_hist)
            needs_heal = True

        if needs_heal:
            db.add(item)

        item_dict = item.__dict__.copy()
        item_dict['delivery_history'] = del_hist
        item_dict['purchase_history'] = calc_pur_hist
        item_dict['po_qty_ordered'] = calc_po_qty
        item_dict['po_ref'] = calc_po_ref
        item_dict['po_date'] = calc_po_date
        item_dict['po_supplier'] = calc_po_supplier
        item_dict['po_eta'] = calc_po_eta

        item_dict['receiving_history'] = calc_rec_hist
        item_dict['received_qty'] = calc_rec_qty
        item_dict['received_ref'] = calc_rec_ref
        item_dict['received_date'] = calc_rec_date

        item_dict['invoice_history'] = calc_inv_hist
        item_dict['invoice_qty'] = calc_inv_qty
        item_dict['invoice_value'] = calc_inv_val
        item_dict['invoice_ref'] = calc_inv_ref
        item_dict['invoice_date'] = calc_inv_date
        if '_sa_instance_state' in item_dict:
            del item_dict['_sa_instance_state']

        # Match product specifications from Google Sheet / Palladium sync
        prod = None
        if item.code and item.code.strip().upper() in prods_by_sku:
            prod = prods_by_sku[item.code.strip().upper()]
        elif item.one_one_code and item.one_one_code.strip().upper() in prods_by_1to1:
            prod = prods_by_1to1[item.one_one_code.strip().upper()]

        if prod:
            item_dict['image_url'] = prod.image_url or item_dict.get('image_url')
            item_dict['technical_image_url'] = prod.technical_image_url
            item_dict['spec_sheet_url'] = prod.qr_link
            item_dict['foh_code_description'] = prod.foh_code_description
            item_dict['wetworks'] = getattr(prod, 'wetworks', None)
            item_dict['system_power'] = prod.system_power
            item_dict['kelvin'] = prod.kelvin
            item_dict['cri'] = prod.cri
            item_dict['ip_rating'] = prod.ip_rating
            item_dict['beam_angle'] = prod.beam_angle
            item_dict['dimming_protocol'] = prod.dimming_protocol
            item_dict['cutout'] = prod.cutout
            item_dict['product_family'] = prod.family
            item_dict['product_category'] = prod.category
            item_dict['consignment'] = prod.consignment
            item_dict['red_list'] = prod.red_list
            item_dict['first_fix'] = getattr(item, 'first_fix', None) or prod.first_fix or 'No'
            item_dict['firstFix'] = item_dict['first_fix']
            item_dict['local_or_import'] = prod.local_or_import
            if item.stock_available is None:
                item_dict['stock_available'] = getattr(prod, 'stock_available', None) if getattr(prod, 'stock_available', None) is not None else (getattr(prod, 'stock_on_hand', None) if getattr(prod, 'stock_on_hand', None) is not None else prod.stock_level or 0)
            item_dict['stockAvailable'] = item_dict['stock_available']

            if item.stock_on_hand is None:
                item_dict['stock_on_hand'] = getattr(prod, 'stock_on_hand', None) if getattr(prod, 'stock_on_hand', None) is not None else (prod.stock_level or 0)
            item_dict['stockOnHand'] = item_dict['stock_on_hand']
            if not item_dict.get('one_one_code') and prod.one_to_one_code:
                item_dict['one_one_code'] = prod.one_to_one_code

        item_dict['sub_order_ref'] = getattr(item, 'sub_order_ref', None)
        item_dict['subOrderRef'] = getattr(item, 'sub_order_ref', None)
        item_dict['parent_item_id'] = getattr(item, 'parent_item_id', None)
        item_dict['parentItemId'] = getattr(item, 'parent_item_id', None)
        item_dict['supply_status'] = getattr(item, 'supply_status', '1TO1') or '1TO1'
        item_dict['supplyStatus'] = item_dict['supply_status']
        item_dict['supply_note'] = getattr(item, 'supply_note', None)
        item_dict['supplyNote'] = getattr(item, 'supply_note', None)
        item_dict['revision_status'] = getattr(item, 'revision_status', 'Active') or 'Active'
        item_dict['revisionStatus'] = item_dict['revision_status']
        item_dict['swap_parent_id'] = getattr(item, 'swap_parent_id', None)
        item_dict['swapParentId'] = getattr(item, 'swap_parent_id', None)
        item_dict['swap_reason'] = getattr(item, 'swap_reason', None)
        item_dict['swapReason'] = getattr(item, 'swap_reason', None)

        res.append(item_dict)
    
    try:
        db.commit()
    except Exception:
        db.rollback()
    return res


@router.post("/{po_number}/items/batch")
def create_order_items_batch(po_number: str, items_data: List[OrderItemSchema], db: Session = Depends(get_db)):
    """
    High-performance batch upsert for order line items in a single database transaction.
    Replaces 300+ individual HTTP calls with 1 fast call.
    """
    if not items_data:
        return {"status": "ok", "saved_count": 0}

    incoming_ids = [str(it.id) for it in items_data if it.id]
    
    # Prune any items belonging to this order that were deleted from the UI
    if incoming_ids:
        db.query(OrderItem).filter(
            (OrderItem.order_id == po_number) | (OrderItem.order_id == po_number.strip()),
            ~OrderItem.id.in_(incoming_ids)
        ).delete(synchronize_session=False)

    existing_records = {it.id: it for it in db.query(OrderItem).filter(OrderItem.id.in_(incoming_ids)).all()}

    # Query active allocations for these items to avoid stale frontend snapshots overwriting dynamic values
    raw_active_inv = db.query(ProcurementAllocation).filter(
        ProcurementAllocation.allocation_type == "INVOICE",
        ProcurementAllocation.status == "Active"
    ).all()
    active_inv_by_item = {}
    for a in raw_active_inv:
        if str(a.source_doc_no or "").upper().startswith(("CN-", "CR-")):
            continue
        if a.order_item_id:
            active_inv_by_item.setdefault(str(a.order_item_id), []).append(a)

    for item_data in items_data:
        str_id = str(item_data.id)
        has_active_allocs = str_id in active_inv_by_item and len(active_inv_by_item[str_id]) > 0

        # Check if incoming item has a [LEGACY] baseline invoice placeholder
        incoming_inv_h = item_data.invoice_history if isinstance(item_data.invoice_history, list) else []
        has_legacy_inv = any(str(h.get("ref") or h.get("id") or "").strip() == "[LEGACY]" for h in incoming_inv_h if isinstance(h, dict))

        if str_id in existing_records:
            existing = existing_records[str_id]
            existing.order_id = po_number
            existing.qty = item_data.qty
            existing.type = item_data.type
            existing.one_one_code = item_data.one_one_code
            existing.code = item_data.code
            existing.description = item_data.description
            existing.floor = item_data.floor
            existing.area = item_data.area
            existing.dimming = item_data.dimming
            existing.brand = item_data.brand
            existing.supplier = item_data.supplier
            existing.unit_cost = item_data.unit_cost
            existing.unit_trade = item_data.unit_trade
            existing.unit_retail = item_data.unit_retail
            existing.selection = item_data.selection
            existing.stock_status = item_data.stock_status
            existing.eta = item_data.eta
            existing.po_ref = item_data.po_ref
            existing.po_qty_ordered = item_data.po_qty_ordered
            existing.po_eta = item_data.po_eta
            existing.po_supplier = item_data.po_supplier
            existing.po_date = item_data.po_date
            existing.received_qty = item_data.received_qty
            existing.received_date = item_data.received_date
            existing.delivery_qty = item_data.delivery_qty
            existing.delivery_date = item_data.delivery_date
            existing.delivery_status = item_data.delivery_status
            existing.delivery_history = json.dumps(item_data.delivery_history) if item_data.delivery_history else "[]"
            existing.purchase_history = json.dumps(item_data.purchase_history) if item_data.purchase_history else "[]"
            existing.receiving_history = json.dumps(item_data.receiving_history) if item_data.receiving_history else "[]"
            
            # If item has active invoice allocations or has a [LEGACY] baseline, save it. Otherwise reset unallocated values.
            if not has_active_allocs and not has_legacy_inv:
                existing.invoice_qty = 0
                existing.invoice_ref = None
                existing.invoice_date = None
                existing.invoice_value = 0.0
                existing.invoice_history = "[]"
            else:
                existing.invoice_qty = item_data.invoice_qty
                existing.invoice_ref = item_data.invoice_ref
                existing.invoice_date = item_data.invoice_date
                existing.invoice_value = item_data.invoice_value
                existing.invoice_history = json.dumps(item_data.invoice_history) if item_data.invoice_history else "[]"

            existing.stock_on_hand = item_data.stock_on_hand
            existing.stock_available = item_data.stock_available
            existing.is_credit = item_data.is_credit
            existing.item_type = item_data.item_type
            existing.sort_order = item_data.sort_order
            existing.notes = item_data.notes
            existing.first_fix = item_data.first_fix or item_data.firstFix or "No"
            existing.sub_order_ref = item_data.sub_order_ref or item_data.subOrderRef or existing.sub_order_ref
            existing.parent_item_id = item_data.parent_item_id if item_data.parent_item_id is not None else (item_data.parentItemId if item_data.parentItemId is not None else existing.parent_item_id)
            existing.supply_status = item_data.supply_status or item_data.supplyStatus or existing.supply_status or "1TO1"
            existing.supply_note = item_data.supply_note if item_data.supply_note is not None else (item_data.supplyNote if item_data.supplyNote is not None else existing.supply_note)
            existing.revision_status = item_data.revision_status or item_data.revisionStatus or existing.revision_status or 'Active'
            existing.swap_parent_id = item_data.swap_parent_id or item_data.swapParentId or existing.swap_parent_id
            existing.swap_reason = item_data.swap_reason or item_data.swapReason or existing.swap_reason
        else:
            allow_inv = has_active_allocs or has_legacy_inv
            inv_qty_to_set = item_data.invoice_qty if allow_inv else 0
            inv_ref_to_set = item_data.invoice_ref if allow_inv else None
            inv_date_to_set = item_data.invoice_date if allow_inv else None
            inv_val_to_set = item_data.invoice_value if allow_inv else 0.0
            inv_hist_to_set = json.dumps(item_data.invoice_history) if (allow_inv and item_data.invoice_history) else "[]"

            new_item = OrderItem(
                id=str_id,
                order_id=po_number,
                qty=item_data.qty,
                type=item_data.type,
                one_one_code=item_data.one_one_code,
                code=item_data.code,
                description=item_data.description,
                floor=item_data.floor,
                area=item_data.area,
                dimming=item_data.dimming,
                brand=item_data.brand,
                supplier=item_data.supplier,
                unit_cost=item_data.unit_cost,
                unit_trade=item_data.unit_trade,
                unit_retail=item_data.unit_retail,
                selection=item_data.selection,
                stock_status=item_data.stock_status,
                eta=item_data.eta,
                po_ref=item_data.po_ref,
                po_qty_ordered=item_data.po_qty_ordered,
                po_eta=item_data.po_eta,
                invoice_qty=inv_qty_to_set,
                po_supplier=item_data.po_supplier,
                po_date=item_data.po_date,
                received_qty=item_data.received_qty,
                received_date=item_data.received_date,
                invoice_ref=inv_ref_to_set,
                invoice_date=inv_date_to_set,
                invoice_value=inv_val_to_set,
                delivery_qty=item_data.delivery_qty,
                delivery_date=item_data.delivery_date,
                delivery_status=item_data.delivery_status,
                delivery_history=json.dumps(item_data.delivery_history) if item_data.delivery_history else "[]",
                purchase_history=json.dumps(item_data.purchase_history) if item_data.purchase_history else "[]",
                receiving_history=json.dumps(item_data.receiving_history) if item_data.receiving_history else "[]",
                invoice_history=inv_hist_to_set,
                stock_on_hand=item_data.stock_on_hand,
                stock_available=item_data.stock_available,
                is_credit=item_data.is_credit,
                item_type=item_data.item_type,
                sort_order=item_data.sort_order,
                notes=item_data.notes,
                first_fix=item_data.first_fix or item_data.firstFix or "No",
                sub_order_ref=item_data.sub_order_ref or item_data.subOrderRef,
                parent_item_id=item_data.parent_item_id or item_data.parentItemId,
                supply_status=item_data.supply_status or item_data.supplyStatus or "1TO1",
                supply_note=item_data.supply_note or item_data.supplyNote,
                revision_status=item_data.revision_status or item_data.revisionStatus or "Active",
                swap_parent_id=item_data.swap_parent_id or item_data.swapParentId,
                swap_reason=item_data.swap_reason or item_data.swapReason
            )
            db.add(new_item)

    # Automatic Sync: Push specification & pricing updates from Master Order down to child Sub-Orders
    # Never run when saving a Sub-Order itself
    order_obj = db.query(Order).filter(Order.po_number == po_number).first()
    if order_obj and not getattr(order_obj, 'is_sub_order', False):
        sub_refs = {it.sub_order_ref for it in items_data if it.sub_order_ref and it.sub_order_ref != po_number}
        if sub_refs:
            master_by_1to1 = {it.one_one_code: it for it in items_data if it.one_one_code and str(it.one_one_code).strip()}
            master_by_key = {
                (str(it.code or '').strip(), str(it.floor or '').strip(), str(it.area or '').strip()): it
                for it in items_data if it.code and str(it.code).strip()
            }
            for ref in sub_refs:
                sub_items = db.query(OrderItem).filter(OrderItem.order_id == ref).all()
                for s_it in sub_items:
                    m_match = None
                    if s_it.one_one_code and str(s_it.one_one_code).strip() in master_by_1to1:
                        m_match = master_by_1to1[str(s_it.one_one_code).strip()]
                    elif s_it.code:
                        k = (str(s_it.code or '').strip(), str(s_it.floor or '').strip(), str(s_it.area or '').strip())
                        m_match = master_by_key.get(k)
                    if m_match:
                        s_it.code = m_match.code
                        s_it.description = m_match.description
                        s_it.brand = m_match.brand
                        s_it.supplier = m_match.supplier
                        s_it.unit_cost = m_match.unit_cost
                        s_it.unit_retail = m_match.unit_retail
                        s_it.unit_trade = m_match.unit_trade
                        s_it.dimming = m_match.dimming
                        s_it.first_fix = m_match.first_fix or m_match.firstFix or 'No'
                        s_it.supply_status = m_match.supply_status or m_match.supplyStatus or '1TO1'
                        s_it.supply_note = m_match.supply_note or m_match.supplyNote
                        db.add(s_it)

    db.commit()
    return {"status": "ok", "saved_count": len(items_data)}


@router.post("/{po_number}/items")
def create_order_item(po_number: str, item_data: OrderItemSchema, db: Session = Depends(get_db)):
    # Check if duplicate ID - if so, update gracefully (idempotent create)
    existing = db.query(OrderItem).filter(OrderItem.id == item_data.id).first()
    # Check if this item has active invoice allocations
    has_active_allocs = db.query(ProcurementAllocation).filter(
        ProcurementAllocation.allocation_type == "INVOICE",
        ProcurementAllocation.order_item_id == str(item_data.id),
        ProcurementAllocation.status == "Active"
    ).first() is not None

    # Check if incoming item has a [LEGACY] baseline invoice placeholder
    incoming_inv_h = item_data.invoice_history if isinstance(item_data.invoice_history, list) else []
    has_legacy_inv = any(str(h.get("ref") or h.get("id") or "").strip() == "[LEGACY]" for h in incoming_inv_h if isinstance(h, dict))
    allow_inv = has_active_allocs or has_legacy_inv

    if existing:
        existing.order_id = po_number
        existing.qty = item_data.qty
        existing.type = item_data.type
        existing.one_one_code = item_data.one_one_code
        existing.code = item_data.code
        existing.description = item_data.description
        existing.floor = item_data.floor
        existing.area = item_data.area
        existing.dimming = item_data.dimming
        existing.brand = item_data.brand
        existing.supplier = item_data.supplier
        existing.unit_cost = item_data.unit_cost
        existing.unit_trade = item_data.unit_trade
        existing.unit_retail = item_data.unit_retail
        existing.selection = item_data.selection
        existing.stock_status = item_data.stock_status
        existing.eta = item_data.eta
        existing.po_ref = item_data.po_ref
        existing.po_qty_ordered = item_data.po_qty_ordered
        existing.po_eta = item_data.po_eta
        if not allow_inv:
            existing.invoice_qty = 0
            existing.invoice_ref = None
            existing.invoice_date = None
            existing.invoice_value = 0.0
            existing.invoice_history = "[]"
        else:
            existing.invoice_qty = item_data.invoice_qty
            existing.invoice_ref = item_data.invoice_ref
            existing.invoice_date = item_data.invoice_date
            existing.invoice_value = item_data.invoice_value
            existing.invoice_history = json.dumps(item_data.invoice_history) if item_data.invoice_history else "[]"
        existing.po_supplier = item_data.po_supplier
        existing.po_date = item_data.po_date
        existing.received_qty = item_data.received_qty
        existing.received_date = item_data.received_date
        existing.delivery_qty = item_data.delivery_qty
        existing.delivery_date = item_data.delivery_date
        existing.delivery_status = item_data.delivery_status
        existing.delivery_history = json.dumps(item_data.delivery_history)
        existing.purchase_history = json.dumps(item_data.purchase_history)
        existing.receiving_history = json.dumps(item_data.receiving_history)
        existing.stock_on_hand = item_data.stock_on_hand
        existing.stock_available = item_data.stock_available
        existing.is_credit = item_data.is_credit
        existing.item_type = item_data.item_type
        existing.sort_order = item_data.sort_order
        existing.notes = item_data.notes
        existing.first_fix = item_data.first_fix or item_data.firstFix or "No"
        db.commit()
        db.refresh(existing)
        return existing

    new_item = OrderItem(
        id=item_data.id,
        order_id=po_number,
        qty=item_data.qty,
        type=item_data.type,
        one_one_code=item_data.one_one_code,
        code=item_data.code,
        description=item_data.description,
        floor=item_data.floor,
        area=item_data.area,
        dimming=item_data.dimming,
        brand=item_data.brand,
        supplier=item_data.supplier,
        unit_cost=item_data.unit_cost,
        unit_trade=item_data.unit_trade,
        unit_retail=item_data.unit_retail,
        selection=item_data.selection,
        stock_status=item_data.stock_status,
        eta=item_data.eta,
        po_ref=item_data.po_ref,
        po_qty_ordered=item_data.po_qty_ordered,
        po_eta=item_data.po_eta,
        invoice_qty=item_data.invoice_qty if allow_inv else 0,
        po_supplier=item_data.po_supplier,
        po_date=item_data.po_date,
        received_qty=item_data.received_qty,
        received_date=item_data.received_date,
        invoice_ref=item_data.invoice_ref if allow_inv else None,
        invoice_date=item_data.invoice_date if allow_inv else None,
        invoice_value=item_data.invoice_value if allow_inv else 0.0,
        delivery_qty=item_data.delivery_qty,
        delivery_date=item_data.delivery_date,
        delivery_status=item_data.delivery_status,
        delivery_history=json.dumps(item_data.delivery_history),
        purchase_history=json.dumps(item_data.purchase_history),
        receiving_history=json.dumps(item_data.receiving_history),
        invoice_history=json.dumps(item_data.invoice_history) if (allow_inv and item_data.invoice_history) else "[]",
        stock_on_hand=item_data.stock_on_hand,
        stock_available=item_data.stock_available,
        is_credit=item_data.is_credit,
        item_type=item_data.item_type,
        sort_order=item_data.sort_order,
        notes=item_data.notes,
        first_fix=item_data.first_fix or item_data.firstFix or "No"
    )
    db.add(new_item)
    db.commit()
    db.refresh(new_item)
    return new_item

@router.put("/items/{item_id}")
def update_order_item(item_id: str, item_data: OrderItemSchema, db: Session = Depends(get_db)):
    item = db.query(OrderItem).filter(OrderItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    item.qty = item_data.qty
    item.type = item_data.type
    item.one_one_code = item_data.one_one_code
    item.code = item_data.code
    item.description = item_data.description
    item.floor = item_data.floor
    item.area = item_data.area
    item.dimming = item_data.dimming
    item.brand = item_data.brand
    item.supplier = item_data.supplier
    item.unit_cost = item_data.unit_cost
    item.unit_trade = item_data.unit_trade
    item.unit_retail = item_data.unit_retail
    item.selection = item_data.selection
    item.stock_status = item_data.stock_status
    item.eta = item_data.eta
    item.po_ref = item_data.po_ref
    item.po_qty_ordered = item_data.po_qty_ordered
    item.po_eta = item_data.po_eta
    # Protect invoice metrics against stale frontend snapshots
    has_active_allocs = db.query(ProcurementAllocation).filter(
        ProcurementAllocation.allocation_type == "INVOICE",
        ProcurementAllocation.order_item_id == str(item.id),
        ProcurementAllocation.status == "Active"
    ).first() is not None

    incoming_inv_h = item_data.invoice_history if isinstance(item_data.invoice_history, list) else []
    has_legacy_inv = any(str(h.get("ref") or h.get("id") or "").strip() == "[LEGACY]" for h in incoming_inv_h if isinstance(h, dict))
    allow_inv = has_active_allocs or has_legacy_inv

    if not allow_inv:
        item.invoice_qty = 0
        item.invoice_ref = None
        item.invoice_date = None
        item.invoice_value = 0.0
        item.invoice_history = "[]"
    else:
        item.invoice_qty = item_data.invoice_qty
        item.invoice_ref = item_data.invoice_ref
        item.invoice_date = item_data.invoice_date
        item.invoice_value = item_data.invoice_value
        item.invoice_history = json.dumps(item_data.invoice_history) if item_data.invoice_history else "[]"

    item.po_supplier = item_data.po_supplier
    item.po_date = item_data.po_date
    item.received_qty = item_data.received_qty
    item.received_date = item_data.received_date
    item.delivery_qty = item_data.delivery_qty
    item.delivery_date = item_data.delivery_date
    item.delivery_status = item_data.delivery_status
    item.delivery_history = json.dumps(item_data.delivery_history)
    item.purchase_history = json.dumps(item_data.purchase_history)
    item.receiving_history = json.dumps(item_data.receiving_history)
    item.stock_on_hand = item_data.stock_on_hand
    item.is_credit = item_data.is_credit
    item.item_type = item_data.item_type
    item.sort_order = item_data.sort_order
    item.notes = item_data.notes

    
    db.commit()
    db.refresh(item)
    return item

@router.delete("/items/{item_id}")
def delete_order_item(item_id: str, db: Session = Depends(get_db)):
    item = db.query(OrderItem).filter(OrderItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    db.delete(item)
    db.commit()
    return {"message": "Item deleted successfully"}

@router.put("/{po_number}/rename")
def rename_order(po_number: str, new_po_number: str, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.po_number == po_number).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    # Check if duplicate new_po_number
    existing = db.query(Order).filter(Order.po_number == new_po_number).first()
    if existing:
        raise HTTPException(status_code=400, detail="Order with this new PO number already exists")
        
    order.po_number = new_po_number
    
    # Update order_id for all linked items in the database
    db.query(OrderItem).filter(OrderItem.order_id == po_number).update({"order_id": new_po_number}, synchronize_session=False)
    
    db.commit()
    db.refresh(order)
    return order


@router.post("/{po_number}/legacy-baseline")
def apply_order_legacy_baseline(
    po_number: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db)
):
    """
    1-Click dynamic baseline for historical/legacy order items.
    Balances whatever is unfulfilled for PO, GRN, and/or Invoicing.
    Preserves existing live Palladium ERP records and clearly tags reference as [LEGACY].
    """
    try:
        item_ids = payload.get("item_ids") or []
        scope = str(payload.get("scope") or "ALL").strip().upper() # "ALL", "PO", "GRN", "INVOICE", "PROC" (PO+GRN)
        created_by = str(payload.get("created_by") or "Staff").strip()

        if not item_ids:
            raise HTTPException(status_code=400, detail="No item_ids provided.")

        order_obj = db.query(Order).filter(Order.po_number == po_number).first()
        if not order_obj and po_number.isdigit():
            order_obj = db.query(Order).filter(Order.id == int(po_number)).first()

        items = db.query(OrderItem).filter(OrderItem.id.in_([str(i) for i in item_ids])).all()
        if not items:
            raise HTTPException(status_code=404, detail="No matching order items found.")

        now_dt = datetime.now(timezone.utc)
        today_str = now_dt.strftime("%Y-%m-%d")
        updated_count = 0

        for it in items:
            req_qty = float(it.qty or 0)
            if req_qty <= 0:
                continue

            st_status = str(it.stock_status or "").strip()
            st_on_hand = int(it.stock_on_hand or 0)

            # Helper for JSON history arrays
            def get_hist(h_val):
                if not h_val:
                    return []
                raw = h_val
                if isinstance(h_val, str):
                    try:
                        raw = json.loads(h_val)
                    except Exception:
                        return []
                if isinstance(raw, list):
                    return [elem for elem in raw if isinstance(elem, dict)]
                elif isinstance(raw, dict):
                    return [raw]
                return []

            # 1. PO Scope
            if scope in ("ALL", "PO", "PROC"):
                # Real un-ordered balance: if All Stock on Hand, need = 0. If Partial Stock on Hand, subtract on hand.
                if st_status == "All Stock on Hand":
                    needed_po = 0
                elif st_status == "Partial Stock on Hand":
                    needed_po = max(0, req_qty - st_on_hand - int(it.po_qty_ordered or 0))
                else:
                    needed_po = max(0, req_qty - int(it.po_qty_ordered or 0))

                p_hist = get_hist(it.purchase_history)
                # Remove prior legacy entry if present so we re-float cleanly
                p_hist = [h for h in p_hist if str(h.get("ref") or h.get("id") or "").strip() != "[LEGACY]"]

                if needed_po > 0:
                    p_hist.append({
                        "id": "[LEGACY]",
                        "ref": "[LEGACY]",
                        "qty": needed_po,
                        "cost": float(it.unit_cost or 0.0),
                        "supplier": it.po_supplier or "Legacy",
                        "date": it.po_date or today_str,
                        "by": created_by,
                        "type": "PO"
                    })

                it.purchase_history = json.dumps(p_hist)
                it.po_qty_ordered = int(sum(float(h.get("qty") or 0) for h in p_hist))
                po_refs = sorted(set(str(h.get("ref")).strip() for h in p_hist if h.get("ref")))
                it.po_ref = "; ".join(po_refs) if po_refs else None

            # 2. GRN Scope
            if scope in ("ALL", "GRN", "PROC"):
                needed_grn = max(0, req_qty - int(it.received_qty or 0))
                r_hist = get_hist(it.receiving_history)
                r_hist = [h for h in r_hist if str(h.get("ref") or h.get("id") or "").strip() != "[LEGACY]"]

                if needed_grn > 0:
                    r_hist.append({
                        "id": "[LEGACY]",
                        "ref": "[LEGACY]",
                        "qty": needed_grn,
                        "date": it.received_date or today_str,
                        "by": created_by,
                        "type": "GRN"
                    })

                it.receiving_history = json.dumps(r_hist)
                it.received_qty = int(sum(float(h.get("qty") or 0) for h in r_hist))

            # 3. Invoice Scope
            if scope in ("ALL", "INVOICE"):
                needed_inv = max(0, req_qty - int(it.invoice_qty or 0))
                inv_hist = get_hist(it.invoice_history)
                inv_hist = [h for h in inv_hist if str(h.get("ref") or h.get("id") or "").strip() != "[LEGACY]"]

                if needed_inv > 0:
                    unit_ret = float(it.unit_retail or 0.0)
                    inv_hist.append({
                        "id": "[LEGACY]",
                        "ref": "[LEGACY]",
                        "qty": needed_inv,
                        "unitPrice": unit_ret,
                        "total": round(needed_inv * unit_ret, 2),
                        "date": it.invoice_date or today_str,
                        "by": created_by,
                        "type": "Invoice"
                    })

                it.invoice_history = json.dumps(inv_hist)
                it.invoice_qty = int(sum(float(h.get("qty") or 0) for h in inv_hist))
                it.invoice_value = round(sum(float(h.get("total") or (float(h.get("qty") or 0) * float(h.get("unitPrice") or 0))) for h in inv_hist), 2)
                inv_refs = sorted(set(str(h.get("ref")).strip() for h in inv_hist if h.get("ref")))
                it.invoice_ref = "; ".join(inv_refs) if inv_refs else None

            updated_count += 1

        db.commit()
        logger.info(f"Applied Legacy Baseline ({scope}) to {updated_count} items on order {po_number} by {created_by}.")
        return {
            "status": "success",
            "message": f"Successfully applied Legacy Baseline to {updated_count} item(s).",
            "updated_count": updated_count,
            "scope": scope
        }
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error applying legacy baseline on order {po_number}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{po_number}/legacy-baseline")
def clear_order_legacy_baseline(
    po_number: str,
    payload: Dict[str, Any] = Body(...),
    db: Session = Depends(get_db)
):
    """
    Clears any [LEGACY] baseline placeholder tags from selected items,
    safely rolling them back strictly to live Palladium-only metrics.
    """
    try:
        item_ids = payload.get("item_ids") or []
        if not item_ids:
            raise HTTPException(status_code=400, detail="No item_ids provided.")

        items = db.query(OrderItem).filter(OrderItem.id.in_([str(i) for i in item_ids])).all()
        if not items:
            raise HTTPException(status_code=404, detail="No matching order items found.")

        cleared_count = 0
        for it in items:
            def clean_hist(h_val):
                if not h_val:
                    return []
                raw = h_val
                if isinstance(h_val, str):
                    try:
                        raw = json.loads(h_val)
                    except Exception:
                        return []
                if isinstance(raw, list):
                    return [h for h in raw if isinstance(h, dict) and str(h.get("ref") or h.get("id") or "").strip() != "[LEGACY]"]
                elif isinstance(raw, dict):
                    return [raw] if str(raw.get("ref") or raw.get("id") or "").strip() != "[LEGACY]" else []
                return []

            # PO
            p_hist = clean_hist(it.purchase_history)
            it.purchase_history = json.dumps(p_hist)
            it.po_qty_ordered = int(sum(float(h.get("qty") or 0) for h in p_hist))
            po_refs = sorted(set(str(h.get("ref")).strip() for h in p_hist if h.get("ref")))
            it.po_ref = "; ".join(po_refs) if po_refs else None

            # GRN
            r_hist = clean_hist(it.receiving_history)
            it.receiving_history = json.dumps(r_hist)
            it.received_qty = int(sum(float(h.get("qty") or 0) for h in r_hist))

            # Invoice
            inv_hist = clean_hist(it.invoice_history)
            it.invoice_history = json.dumps(inv_hist)
            it.invoice_qty = int(sum(float(h.get("qty") or 0) for h in inv_hist))
            it.invoice_value = round(sum(float(h.get("total") or (float(h.get("qty") or 0) * float(h.get("unitPrice") or 0))) for h in inv_hist), 2)
            inv_refs = sorted(set(str(h.get("ref")).strip() for h in inv_hist if h.get("ref")))
            it.invoice_ref = "; ".join(inv_refs) if inv_refs else None

            cleared_count += 1

        db.commit()
        logger.info(f"Cleared Legacy Baseline from {cleared_count} items on order {po_number}.")
        return {
            "status": "success",
            "message": f"Successfully cleared Legacy Baseline from {cleared_count} item(s).",
            "cleared_count": cleared_count
        }
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error clearing legacy baseline on order {po_number}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

# trigger redeploy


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
