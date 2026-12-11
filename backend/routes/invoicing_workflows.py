import logging
import re
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Body
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, or_, and_

from database.cloud_sql import get_db
from models.orm_models import (
    PalladiumInvoiceLine,
    ProcurementAllocation,
    AllocationIssue,
    Project,
    Order,
    OrderItem,
)
from routes.invoicing import (
    find_best_item_match,
    recalc_order_item_invoicing,
)

logger = logging.getLogger("invoicing_routes")
router = APIRouter()
public_router = APIRouter()

@public_router.post("/unallocate")
@router.post("/unallocate")
def unallocate_invoicing_item(payload: Dict[str, Any], db: Session = Depends(get_db)):
    """
    Cancels an active invoice allocation (or list of allocation IDs) and updates OrderItem invoice fields.
    """
    try:
        allocation_id = payload.get("allocation_id")
        allocation_ids = payload.get("allocation_ids")
        document_no = payload.get("document_no")

        if allocation_ids or (document_no and not allocation_id):
            return batch_unallocate_invoicing_items(payload, db)

        if not allocation_id:
            raise HTTPException(status_code=400, detail="Missing allocation_id.")

        alloc = db.query(ProcurementAllocation).filter(ProcurementAllocation.id == int(allocation_id)).first()
        if not alloc:
            raise HTTPException(status_code=404, detail="Allocation record not found.")

        alloc.status = "Cancelled"

        # Update OrderItem if linked
        matched_item = None
        if alloc.order_item_id:
            matched_item = db.query(OrderItem).filter(OrderItem.id == str(alloc.order_item_id)).first()
        
        if not matched_item and alloc.sku:
            clean_sku = alloc.sku.strip().upper()
            cand_q = db.query(OrderItem).filter(
                or_(
                    OrderItem.code.ilike(clean_sku),
                    OrderItem.one_one_code.ilike(clean_sku)
                )
            )
            # Scope search to this allocation's project to prevent cross-project contamination
            if alloc.project_id:
                proj = db.query(Project).filter(Project.id == alloc.project_id).first()
                proj_orders = db.query(Order).filter(Order.project_id == alloc.project_id).all()
                order_keys = [str(o.id) for o in proj_orders] + [o.po_number for o in proj_orders if o.po_number]
                if proj and proj.project_key:
                    cand_q = cand_q.filter(
                        or_(
                            OrderItem.order_id.in_(order_keys),
                            OrderItem.order_id.ilike(f"{proj.project_key}%")
                        )
                    )
                elif order_keys:
                    cand_q = cand_q.filter(OrderItem.order_id.in_(order_keys))

            cand_items = cand_q.all()
            if cand_items:
                matched_item = cand_items[0]

        if matched_item:
            recalc_order_item_invoicing(db, matched_item)

        db.commit()

        if alloc.order_id:
            try:
                from routes.payments import recalc_order_payments
                recalc_order_payments(db, str(alloc.order_id))
            except Exception as pe:
                logger.warning(f"Could not recalculate order payments for {alloc.order_id}: {pe}")
        logger.info(f"Unallocated invoice #{allocation_id} for {alloc.sku} ({alloc.source_doc_no}).")
        return {
            "status": "success",
            "message": f"Successfully unallocated {alloc.sku} from {alloc.source_doc_no}."
        }
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error unallocating invoice item: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/batch-unallocate")
@router.post("/batch-unallocate")
def batch_unallocate_invoicing_items(payload: Dict[str, Any], db: Session = Depends(get_db)):
    """
    Cancels multiple active invoice allocations in bulk by allocation IDs, document_no, or line SKUs.
    """
    try:
        allocation_ids = payload.get("allocation_ids") or []
        document_no = payload.get("document_no")
        source_line_id = payload.get("source_line_id")
        skus = payload.get("skus") or []

        query = db.query(ProcurementAllocation).filter(
            ProcurementAllocation.allocation_type == "INVOICE",
            ProcurementAllocation.status == "Active"
        )

        filter_conditions = []
        if allocation_ids:
            clean_ids = [int(i) for i in allocation_ids if str(i).isdigit()]
            if clean_ids:
                filter_conditions.append(ProcurementAllocation.id.in_(clean_ids))

        if document_no:
            doc_str = str(document_no).strip()
            if source_line_id is not None:
                try:
                    s_lid = int(source_line_id)
                    filter_conditions.append(
                        and_(
                            ProcurementAllocation.source_doc_no == doc_str,
                            ProcurementAllocation.source_line_id == s_lid
                        )
                    )
                except (ValueError, TypeError):
                    pass
            if skus:
                clean_skus = [str(s).strip().upper() for s in skus if s]
                filter_conditions.append(
                    and_(
                        ProcurementAllocation.source_doc_no == doc_str,
                        func.upper(ProcurementAllocation.sku).in_(clean_skus)
                    )
                )
            elif not allocation_ids and source_line_id is None:
                filter_conditions.append(ProcurementAllocation.source_doc_no == doc_str)

        if not filter_conditions:
            raise HTTPException(status_code=400, detail="Missing allocation_ids or document_no.")

        query = query.filter(or_(*filter_conditions))

        allocs_to_cancel = query.all()
        if not allocs_to_cancel:
            return {"status": "success", "message": "No active allocations found to unallocate.", "count": 0}

        affected_item_ids = set()
        affected_skus = set()

        for alloc in allocs_to_cancel:
            alloc.status = "Cancelled"
            if alloc.order_item_id:
                affected_item_ids.add(str(alloc.order_item_id))
            if alloc.sku:
                affected_skus.add(alloc.sku.strip().upper())

        # Recalculate OrderItems
        affected_items = []
        if affected_item_ids:
            affected_items = db.query(OrderItem).filter(OrderItem.id.in_(list(affected_item_ids))).all()
        
        if affected_skus:
            # Scope search to projects of the affected allocations
            proj_ids = list(set([a.project_id for a in allocs_to_cancel if a.project_id]))
            cand_q = db.query(OrderItem).filter(
                or_(
                    OrderItem.code.in_(list(affected_skus)),
                    OrderItem.one_one_code.in_(list(affected_skus))
                )
            )
            if proj_ids:
                proj_orders = db.query(Order).filter(Order.project_id.in_(proj_ids)).all()
                order_keys = [str(o.id) for o in proj_orders] + [o.po_number for o in proj_orders if o.po_number]
                projs = db.query(Project).filter(Project.id.in_(proj_ids)).all()
                p_keys = [p.project_key for p in projs if p.project_key]
                proj_filters = []
                if order_keys:
                    proj_filters.append(OrderItem.order_id.in_(order_keys))
                for pk in p_keys:
                    proj_filters.append(OrderItem.order_id.ilike(f"{pk}%"))
                if proj_filters:
                    cand_q = cand_q.filter(or_(*proj_filters))

            cand_items = cand_q.all()
            for ci in cand_items:
                if ci not in affected_items:
                    affected_items.append(ci)

        for it in affected_items:
            recalc_order_item_invoicing(db, it)

        db.commit()

        # Recalculate payments/balances for all affected orders
        affected_order_ids = set([str(a.order_id) for a in allocs_to_cancel if a.order_id])
        for a_oid in affected_order_ids:
            try:
                from routes.payments import recalc_order_payments
                recalc_order_payments(db, a_oid)
            except Exception as pe:
                logger.warning(f"Could not recalculate order payments for {a_oid}: {pe}")
        count = len(allocs_to_cancel)
        logger.info(f"Bulk unallocated {count} allocations.")
        return {
            "status": "success",
            "message": f"Successfully unallocated {count} allocation(s).",
            "count": count
        }
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error in batch unallocate: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/update-credit-intent")
@router.post("/update-credit-intent")
def update_credit_note_intent(payload: Dict[str, Any], db: Session = Depends(get_db)):
    """
    Updates the re_invoice_intent for a Credit Note allocation or all allocations of a Credit Note.
    Values: 'WILL_NOT_REINVOICE' | 'WILL_REINVOICE'
    """
    try:
        allocation_id = payload.get("allocation_id")
        source_doc_no = str(payload.get("source_doc_no") or payload.get("document_no") or "").strip()
        intent = str(payload.get("re_invoice_intent") or "").strip().upper()

        if intent not in ("WILL_NOT_REINVOICE", "WILL_REINVOICE"):
            raise HTTPException(status_code=400, detail="Invalid re_invoice_intent. Must be 'WILL_NOT_REINVOICE' or 'WILL_REINVOICE'.")

        query = db.query(ProcurementAllocation).filter(
            ProcurementAllocation.allocation_type == "INVOICE",
            ProcurementAllocation.status == "Active"
        )

        if allocation_id:
            query = query.filter(ProcurementAllocation.id == int(allocation_id))
        elif source_doc_no:
            query = query.filter(ProcurementAllocation.source_doc_no == source_doc_no)
        else:
            raise HTTPException(status_code=400, detail="Missing allocation_id or source_doc_no.")

        allocs = query.all()
        if not allocs:
            raise HTTPException(status_code=404, detail="No active credit note allocations found.")

        for a in allocs:
            a.re_invoice_intent = intent

        db.commit()
        return {
            "status": "success",
            "message": f"Updated credit note intent to {intent} for {len(allocs)} allocation(s).",
            "count": len(allocs),
            "re_invoice_intent": intent
        }
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error updating credit note intent: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/flag-issue")
@router.post("/flag-issue")
def flag_invoicing_issue(payload: dict = Body(...), db: Session = Depends(get_db)):
    """
    Flags an invoice document or line item with an Issue / Not Found status.
    """
    try:
        document_no = str(payload.get("document_no") or "").strip()
        raw_line_id = payload.get("line_id")
        sku = payload.get("sku")
        reason = str(payload.get("reason") or "Order Not Found").strip()
        notes = str(payload.get("notes") or "").strip()
        flagged_by = str(payload.get("flagged_by") or "Staff").strip()

        if not document_no:
            raise HTTPException(status_code=400, detail="Missing document_no")

        # Safely parse line_id to integer if provided
        parsed_line_id = None
        if raw_line_id is not None:
            clean_lid_str = str(raw_line_id).replace("INV_", "").replace("PO_", "").replace("GRN_", "").strip()
            if clean_lid_str.isdigit():
                parsed_line_id = int(clean_lid_str)

        query = db.query(AllocationIssue).filter(
            AllocationIssue.module == "INVOICE",
            AllocationIssue.document_no == document_no,
            AllocationIssue.status == "Open"
        )
        if parsed_line_id is not None:
            query = query.filter(AllocationIssue.line_id == parsed_line_id)
        elif sku:
            query = query.filter(AllocationIssue.sku == str(sku))
        else:
            query = query.filter(AllocationIssue.line_id.is_(None))

        issue = query.first()
        if not issue:
            inv = db.query(PalladiumInvoiceLine).filter(PalladiumInvoiceLine.document_no == document_no).first()
            issue = AllocationIssue(
                module="INVOICE",
                document_no=document_no,
                line_id=parsed_line_id,
                sku=str(sku) if sku else (inv.item_code if inv else None),
                amount=inv.document_total if inv else 0.0,
                customer_vendor=inv.customer_name if inv else None,
                reason=reason,
                notes=notes,
                flagged_by=flagged_by,
                flagged_at=datetime.now(timezone.utc),
                status="Open"
            )
            db.add(issue)
        else:
            issue.reason = reason
            issue.notes = notes
            issue.flagged_by = flagged_by
            issue.flagged_at = datetime.now(timezone.utc)

        db.commit()
        return {"status": "success", "message": f"Invoice {document_no} flagged as '{reason}'"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error flagging invoice issue: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/resolve-issue")
@router.post("/resolve-issue")
def resolve_invoicing_issue(payload: dict = Body(...), db: Session = Depends(get_db)):
    """
    Resolves an Issue / Not Found flag on an invoice document.
    """
    try:
        document_no = str(payload.get("document_no") or "").strip()
        resolved_by = str(payload.get("resolved_by") or "Staff").strip()

        if not document_no:
            raise HTTPException(status_code=400, detail="Missing document_no")

        issues = db.query(AllocationIssue).filter(
            AllocationIssue.module == "INVOICE",
            AllocationIssue.document_no == document_no,
            AllocationIssue.status == "Open"
        ).all()

        for iss in issues:
            iss.status = "Resolved"
            iss.resolved_at = datetime.now(timezone.utc)
            iss.resolved_by = resolved_by

        db.commit()
        return {"status": "success", "message": f"Issues on invoice {document_no} resolved"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error resolving invoice issue: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/manual-batch-record")
@router.post("/manual-batch-record")
def manual_batch_record_invoices(payload: Dict[str, Any] = Body(...), db: Session = Depends(get_db)):
    """
    Fast batch creation of legacy/manual paper Invoices for pre-March orders.
    Groups items by invoice_no, creates PalladiumInvoiceLine records tagged with [LEGACY],
    creates ProcurementAllocation records (allocation_type='INVOICE'), and updates OrderItem invoice progress.
    """
    try:
        project_id = payload.get("project_id")
        order_id = payload.get("order_id")
        created_by = payload.get("created_by") or "Staff"
        items = payload.get("items") or []

        if not items:
            raise HTTPException(status_code=400, detail="No items provided in batch.")

        # Resolve project and order
        proj = None
        if project_id and str(project_id).isdigit():
            proj = db.query(Project).filter(Project.id == int(project_id)).first()
        if not proj and project_id:
            proj = db.query(Project).filter(Project.project_key == str(project_id)).first()

        ord_obj = None
        if order_id:
            if str(order_id).isdigit():
                ord_obj = db.query(Order).filter(Order.id == int(order_id)).first()
            if not ord_obj:
                ord_obj = db.query(Order).filter(Order.po_number == str(order_id)).first()

        if ord_obj and not proj and ord_obj.project_id:
            proj = db.query(Project).filter(Project.id == ord_obj.project_id).first()

        resolved_proj_id = proj.id if proj else (int(project_id) if str(project_id).isdigit() else 1)
        resolved_proj_name = proj.name if proj else "Project"
        resolved_order_db_id = ord_obj.id if ord_obj else None
        resolved_order_po = ord_obj.po_number if ord_obj else str(order_id or "ORD-LEGACY")
        customer_name = (proj.client_name if proj else None) or "Legacy Client"

        now_dt = datetime.now(timezone.utc)
        created_invoices = set()
        affected_order_items = []

        # Group valid items by invoice number
        items_by_inv: Dict[str, List[Dict[str, Any]]] = {}
        for it in items:
            inv_no = str(it.get("invoice_no") or "").strip()
            qty_inv = float(it.get("qty_invoiced") or 0.0)
            if not inv_no or qty_inv <= 0:
                continue
            items_by_inv.setdefault(inv_no, []).append(it)

        if not items_by_inv:
            raise HTTPException(status_code=400, detail="No valid items with invoice numbers and quantities > 0.")

        for inv_no, inv_items in items_by_inv.items():
            created_invoices.add(inv_no)
            subtotal = sum(float(x.get("qty_invoiced") or 0.0) * float(x.get("unit_price") or 0.0) for x in inv_items)

            # Determine transaction date from first item or today
            raw_date = inv_items[0].get("invoice_date")
            trans_date = None
            if raw_date:
                try:
                    trans_date = datetime.fromisoformat(str(raw_date).split("T")[0])
                except Exception:
                    trans_date = now_dt
            else:
                trans_date = now_dt

            for line_idx, line_data in enumerate(inv_items):
                sku = str(line_data.get("sku") or line_data.get("code") or "CUSTOM").strip()
                desc = str(line_data.get("description") or sku).strip()
                qty_val = float(line_data.get("qty_invoiced") or 0.0)
                unit_prc = float(line_data.get("unit_price") or 0.0)
                line_tot_excl = round(qty_val * unit_prc, 2)
                order_item_id = line_data.get("order_item_id")

                # 1. Create or update PalladiumInvoiceLine
                inv_line = PalladiumInvoiceLine(
                    document_no=inv_no,
                    customer_name=customer_name,
                    reference=f"[LEGACY] {resolved_proj_name} ({resolved_order_po})",
                    item_code=sku,
                    item_description=desc,
                    item_unit="EA",
                    qty=qty_val,
                    unit_price_excl=unit_prc,
                    unit_price_incl=round(unit_prc * 1.15, 2),
                    line_total_excl=line_tot_excl,
                    line_total_incl=round(line_tot_excl * 1.15, 2),
                    document_subtotal=round(subtotal, 2),
                    document_total=round(subtotal * 1.15, 2),
                    transaction_date=trans_date,
                    last_synced_at=now_dt
                )
                db.add(inv_line)
                db.flush()

                # 2. Resolve matching OrderItem
                target_item = None
                if order_item_id:
                    target_item = db.query(OrderItem).filter(OrderItem.id == str(order_item_id)).first()
                if not target_item and ord_obj:
                    o_items = db.query(OrderItem).filter(OrderItem.order_id.in_([ord_obj.po_number, str(ord_obj.id)])).all()
                    target_item = find_best_item_match(o_items, sku)

                # 3. Create ProcurementAllocation
                alloc = ProcurementAllocation(
                    allocation_type="INVOICE",
                    source_doc_no=inv_no,
                    source_line_id=inv_line.id,
                    sku=sku,
                    project_id=resolved_proj_id,
                    project_name=resolved_proj_name,
                    order_id=resolved_order_db_id,
                    order_item_id=str(target_item.id) if target_item else (str(order_item_id) if order_item_id else None),
                    fitting_code=target_item.code if target_item else sku,
                    allocated_qty=qty_val,
                    unit_cost=unit_prc,
                    doc_date=str(raw_date or now_dt.strftime("%Y-%m-%d")),
                    allocated_by_name=created_by,
                    allocated_at=now_dt,
                    status="Active",
                    notes=f"Recorded via Manual/Paper Batch Entry on {now_dt.strftime('%Y-%m-%d')}"
                )
                db.add(alloc)

                if target_item and target_item not in affected_order_items:
                    affected_order_items.append(target_item)

        db.flush()

        # Recalculate invoicing metrics for all affected order items
        for oi in affected_order_items:
            recalc_order_item_invoicing(db, oi)

        db.commit()

        logger.info(f"Manual batch recorded {len(created_invoices)} invoices across {len(items)} lines for order {resolved_order_po}.")
        return {
            "status": "success",
            "message": f"Successfully created and allocated {len(created_invoices)} paper invoice(s) ({', '.join(sorted(created_invoices))}).",
            "invoices_created": list(sorted(created_invoices)),
            "lines_recorded": len(items),
            "affected_items_count": len(affected_order_items)
        }
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error in manual_batch_record_invoices: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.delete("/manual-document")
@router.delete("/manual-document")
def delete_manual_invoice_document(
    document_no: str = Query(..., description="Invoice document number to delete"),
    deleted_by: str = Query("Admin", description="User performing deletion"),
    db: Session = Depends(get_db)
):
    """
    Safely deletes a manually/legacy recorded Tax Invoice.
    CRITICAL SAFEGUARD: Strictly verifies that the invoice contains '[LEGACY]' in its reference.
    Real Palladium ERP synced invoices CAN NEVER BE DELETED through this endpoint (returns 403 Forbidden).
    """
    clean_doc_no = str(document_no).strip()

    try:
        lines = db.query(PalladiumInvoiceLine).filter(PalladiumInvoiceLine.document_no == clean_doc_no).all()
        if not lines:
            raise HTTPException(status_code=404, detail=f"No invoice found with document number '{clean_doc_no}'.")

        # STRICT GUARANTEE: Must be tagged as [LEGACY]
        for l in lines:
            ref = str(l.reference or "")
            if "[LEGACY]" not in ref:
                logger.warning(f"BLOCKED attempt to delete Palladium ERP synced Invoice {clean_doc_no}!")
                raise HTTPException(
                    status_code=403,
                    detail=f"FORBIDDEN: Invoice '{clean_doc_no}' is synced directly from Palladium ERP and cannot be deleted."
                )

        # Cancel all active allocations for this invoice
        allocs = db.query(ProcurementAllocation).filter(
            ProcurementAllocation.allocation_type == "INVOICE",
            ProcurementAllocation.source_doc_no == clean_doc_no,
            ProcurementAllocation.status == "Active"
        ).all()

        affected_item_ids = set(str(a.order_item_id) for a in allocs if a.order_item_id)

        for a in allocs:
            a.status = "Cancelled"
            a.notes = f"{a.notes or ''} [Deleted manual invoice by {deleted_by} on {datetime.now(timezone.utc).strftime('%Y-%m-%d')}]"

        # Delete manual invoice lines
        deleted_count = len(lines)
        for l in lines:
            db.delete(l)

        # Recalculate invoicing metrics on all affected OrderItems
        if affected_item_ids:
            order_items = db.query(OrderItem).filter(OrderItem.id.in_(list(affected_item_ids))).all()
            for it in order_items:
                recalc_order_item_invoicing(db, it)

        db.commit()
        logger.info(f"Successfully deleted manual invoice {clean_doc_no} ({deleted_count} lines) by {deleted_by}.")

        return {
            "status": "success",
            "message": f"Manual invoice '{clean_doc_no}' deleted successfully and invoicing progress rolled back.",
            "document_no": clean_doc_no,
            "lines_deleted": deleted_count,
            "allocations_cancelled": len(allocs)
        }
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error deleting manual invoice {clean_doc_no}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


