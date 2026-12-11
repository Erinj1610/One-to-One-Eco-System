import logging
import re
from typing import Optional, Dict, Any, List
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Body
from sqlalchemy.orm import Session
from sqlalchemy import func, or_, and_, desc

from database.cloud_sql import get_db
from models.orm_models import (
    PalladiumPOLine,
    PalladiumGRNLine,
    ProcurementAllocation,
    AllocationIssue,
    Order,
    OrderItem,
    Project,
)
from routes.procurement import (
    _extract_currency_meta,
    find_best_item_match,
    match_po_reference_to_project,
    recalc_order_item_procurement,
    revert_order_item_for_cancelled_allocations,
)

logger = logging.getLogger("procurement_routes")
router = APIRouter()
public_router = APIRouter()

@public_router.get("/auto-match-preview")
@router.get("/auto-match-preview")
def get_auto_match_preview(db: Session = Depends(get_db)):
    """
    Pre-scans all unallocated and partially allocated Purchase Orders.
    Matches PO references and line item SKUs against existing Projects and Orders.
    Returns preview data with default ETAs from Palladium and confidence scores for user review.
    """
    try:
        # 1. Active PO allocations
        active_allocs = db.query(ProcurementAllocation).filter(
            ProcurementAllocation.status == "Active",
            ProcurementAllocation.allocation_type == "PO"
        ).all()
        alloc_map = {}
        for a in active_allocs:
            key = (a.source_doc_no, a.sku)
            alloc_map[key] = alloc_map.get(key, 0.0) + float(a.allocated_qty or 0.0)

        # 2. All PO lines
        po_rows = db.query(PalladiumPOLine).order_by(desc(PalladiumPOLine.transaction_date)).all()
        doc_dict = {}
        for r in po_rows:
            doc_no = r.document_no
            if not doc_no:
                continue
            if doc_no not in doc_dict:
                doc_dict[doc_no] = {
                    "document_no": doc_no,
                    "vendor_name": r.vendor_name or "Unknown Supplier",
                    "transaction_date": r.transaction_date.isoformat().split("T")[0] if r.transaction_date else None,
                    "order_required_date": r.order_required_date.isoformat().split("T")[0] if r.order_required_date else None,
                    "reference": r.reference or "",
                    "total_lines": 0,
                    "unallocated_lines_count": 0,
                    "total_value": 0.0,
                    **_extract_currency_meta(r),
                    "lines": []
                }

            allocated = alloc_map.get((doc_no, r.item_code), 0.0)
            target_qty = float(r.order_qty or 0.0)
            rem_qty = max(0.0, target_qty - allocated)

            doc_dict[doc_no]["total_lines"] += 1
            doc_dict[doc_no]["total_value"] += float(r.total_value_excl or 0.0)

            if rem_qty > 0:
                doc_dict[doc_no]["unallocated_lines_count"] += 1
                doc_dict[doc_no]["lines"].append({
                    "line_id": r.id,
                    "item_code": r.item_code,
                    "item_description": r.item_description or "",
                    "order_qty": target_qty,
                    "unallocated_qty": round(rem_qty, 2),
                    "unit_cost": float(r.unit_cost or 0.0),
                    "total_value": round(rem_qty * float(r.unit_cost or 0.0), 2)
                })

        # Only retain POs that have at least 1 unallocated line
        unallocated_docs = [d for d in doc_dict.values() if d["unallocated_lines_count"] > 0]

        # 3. Load all Projects & Orders
        projects = db.query(Project).order_by(Project.name).all()
        orders = db.query(Order).all()
        orders_by_proj = {}
        for o in orders:
            if o.project_id not in orders_by_proj:
                orders_by_proj[o.project_id] = []
            orders_by_proj[o.project_id].append({
                "id": o.id,
                "title": o.quote_name or o.po_number or f"Order #{o.id}",
                "po_number": o.po_number
            })

        available_projects = []
        for p in projects:
            available_projects.append({
                "id": p.id,
                "name": p.name,
                "project_key": p.project_key,
                "orders": orders_by_proj.get(p.id, [])
            })

        # 4. Perform auto-matching
        preview_list = []
        for d in unallocated_docs:
            ref = d["reference"]
            match = match_po_reference_to_project(ref, projects)

            detected_proj_id = None
            detected_proj_name = None
            suggested_order_id = None
            suggested_order_title = None
            confidence = "UNMATCHED"
            reason = "No matching project found in PO reference"

            if match:
                proj = match["project"]
                detected_proj_id = proj.id
                detected_proj_name = proj.name
                confidence = match["confidence"]
                reason = match["reason"]

                proj_orders = orders_by_proj.get(proj.id, [])
                if len(proj_orders) == 1:
                    suggested_order_id = proj_orders[0]["id"]
                    suggested_order_title = proj_orders[0]["title"]
                elif len(proj_orders) > 1:
                    ref_lower = ref.lower()
                    for o in proj_orders:
                        if o["po_number"] and o["po_number"].lower() in ref_lower:
                            suggested_order_id = o["id"]
                            suggested_order_title = o["title"]
                            break
                    if not suggested_order_id:
                        suggested_order_id = proj_orders[0]["id"]
                        suggested_order_title = proj_orders[0]["title"]

            default_eta = d["order_required_date"] or d["transaction_date"] or datetime.now(timezone.utc).strftime("%Y-%m-%d")

            preview_list.append({
                "document_no": d["document_no"],
                "vendor_name": d["vendor_name"],
                "transaction_date": d["transaction_date"],
                "order_required_date": d["order_required_date"],
                "po_reference": d["reference"],
                "total_lines": d["total_lines"],
                "unallocated_lines_count": d["unallocated_lines_count"],
                "total_value": round(d["total_value"], 2),
                "currency_code": d.get("currency_code", "ZAR"),
                "exchange_rate": d.get("exchange_rate", 1.0),
                "is_foreign_currency": d.get("is_foreign_currency", False),
                "detected_project_id": detected_proj_id,
                "detected_project_name": detected_proj_name,
                "suggested_order_id": suggested_order_id,
                "suggested_order_title": suggested_order_title,
                "default_eta": default_eta,
                "match_confidence": confidence,
                "match_reason": reason,
                "lines": d["lines"]
            })

        confidence_order = {"HIGH": 0, "MEDIUM": 1, "UNMATCHED": 2}
        preview_list.sort(key=lambda x: (confidence_order.get(x["match_confidence"], 3), x["document_no"]))

        return {
            "status": "success",
            "total_unallocated_pos": len(preview_list),
            "high_confidence_count": sum(1 for p in preview_list if p["match_confidence"] == "HIGH"),
            "medium_confidence_count": sum(1 for p in preview_list if p["match_confidence"] == "MEDIUM"),
            "unmatched_count": sum(1 for p in preview_list if p["match_confidence"] == "UNMATCHED"),
            "available_projects": available_projects,
            "documents": preview_list
        }
    except Exception as e:
        logger.error(f"Error generating auto-match preview: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/bulk-allocate-approved")
@router.post("/bulk-allocate-approved")
def bulk_allocate_approved(
    payload: Dict[str, Any],
    db: Session = Depends(get_db)
):
    """
    Executes the user-approved bulk allocations from the Smart Wizard.
    Takes user project selections, order selections, and ETA overrides.
    Allocates each unallocated PO and updates affected OrderItems in Cloud SQL.
    """
    try:
        approved_allocations = payload.get("approved_allocations") or []
        allocated_by = payload.get("allocated_by_name") or "Staff"

        if not approved_allocations:
            raise HTTPException(status_code=400, detail="No allocations were approved for execution.")

        total_pos = 0
        total_lines = 0
        total_units = 0.0

        for item in approved_allocations:
            doc_no = str(item.get("document_no") or "").strip()
            project_id = item.get("project_id")
            order_id = item.get("order_id")
            eta = item.get("eta")
            notes = item.get("notes") or "Smart Wizard Bulk PO Allocation"

            if not doc_no or not project_id:
                continue

            proj = db.query(Project).filter(Project.id == int(project_id)).first()
            if not proj:
                continue

            resolved_order_id = None
            if order_id and str(order_id).isdigit():
                resolved_order_id = int(order_id)
            else:
                p_orders = db.query(Order).filter(Order.project_id == proj.id).all()
                if p_orders:
                    resolved_order_id = p_orders[0].id

            proj_items = db.query(OrderItem).filter(
                or_(
                    OrderItem.order_id.ilike(f"{proj.project_key}%"),
                    OrderItem.order_id.in_([str(o.id) for o in db.query(Order).filter(Order.project_id == proj.id).all()])
                )
            ).all()

            active_allocs = db.query(ProcurementAllocation).filter(
                ProcurementAllocation.status == "Active",
                ProcurementAllocation.source_doc_no == doc_no,
                ProcurementAllocation.allocation_type == "PO"
            ).all()
            alloc_map = {}
            for a in active_allocs:
                alloc_map[a.sku] = alloc_map.get(a.sku, 0.0) + float(a.allocated_qty or 0.0)

            po_lines = db.query(PalladiumPOLine).filter(PalladiumPOLine.document_no == doc_no).all()
            po_allocated_count = 0

            for r in po_lines:
                allocated = alloc_map.get(r.item_code, 0.0)
                target_qty = float(r.order_qty or 0.0)
                rem_qty = max(0.0, target_qty - allocated)

                if rem_qty <= 0:
                    continue

                matched_item = find_best_item_match(proj_items, r.item_code)

                resolved_po_line_eta = str(eta).split("T")[0] if eta else ((r.line_eta or "").strip() if getattr(r, 'line_eta', None) else (str(r.order_required_date).split("T")[0] if r.order_required_date else None))
                alloc = ProcurementAllocation(
                    allocation_type="PO",
                    source_doc_no=doc_no,
                    sku=r.item_code,
                    project_id=proj.id,
                    project_name=proj.name,
                    order_id=resolved_order_id,
                    order_item_id=str(matched_item.id) if matched_item else None,
                    fitting_code=matched_item.code if matched_item else r.item_code,
                    allocated_qty=rem_qty,
                    unit_cost=float(r.unit_cost or 0.0),
                    vendor_name=r.vendor_name,
                    doc_date=str(r.transaction_date).split("T")[0] if r.transaction_date else None,
                    eta=resolved_po_line_eta,
                    allocated_by_name=allocated_by,
                    allocated_at=datetime.now(timezone.utc),
                    status="Active",
                    notes=notes
                )
                db.add(alloc)
                db.flush()

                if matched_item:
                    if r.vendor_name and not matched_item.po_supplier:
                        matched_item.po_supplier = r.vendor_name
                    recalc_order_item_procurement(db, matched_item)

                total_lines += 1
                total_units += rem_qty
                po_allocated_count += 1

            if po_allocated_count > 0:
                total_pos += 1

        db.commit()
        logger.info(f"Bulk allocated {total_pos} POs ({total_lines} lines, {total_units} units).")
        return {
            "status": "success",
            "message": f"Successfully allocated {total_pos} purchase orders ({total_lines} lines, {total_units:.0f} units).",
            "total_pos": total_pos,
            "total_lines": total_lines,
            "total_units": total_units
        }
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error in bulk_allocate_approved: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/flag-issue")
@router.post("/flag-issue")
def flag_procurement_issue(payload: dict = Body(...), db: Session = Depends(get_db)):
    """
    Flags a PO or GRN document or line item with an Issue / Not Found status.
    """
    try:
        module = str(payload.get("module") or "PO").strip().upper()
        document_no = str(payload.get("document_no") or "").strip()
        raw_line_id = payload.get("line_id")
        sku = payload.get("sku")
        reason = str(payload.get("reason") or "Order Not Found").strip()
        notes = str(payload.get("notes") or "").strip()
        flagged_by = str(payload.get("flagged_by") or "Staff").strip()

        if not document_no:
            raise HTTPException(status_code=400, detail="Missing document_no")

        # Safely parse line_id to integer if provided as line id or prefixed string
        parsed_line_id = None
        if raw_line_id is not None:
            clean_lid_str = str(raw_line_id).replace("PO_", "").replace("GRN_", "").replace("INV_", "").strip()
            if clean_lid_str.isdigit():
                parsed_line_id = int(clean_lid_str)

        query = db.query(AllocationIssue).filter(
            AllocationIssue.module == module,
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
            if module == "PO":
                pal_doc = db.query(PalladiumPOLine).filter(PalladiumPOLine.document_no == document_no).first()
                cust_vend = pal_doc.vendor_name if pal_doc else None
                doc_amt = float(pal_doc.total_value_excl or 0.0) if pal_doc else 0.0
            else:
                pal_doc = db.query(PalladiumGRNLine).filter(PalladiumGRNLine.document_no == document_no).first()
                cust_vend = pal_doc.vendor_name if pal_doc else None
                doc_amt = float(pal_doc.line_total_excl or 0.0) if pal_doc else 0.0

            issue = AllocationIssue(
                module=module,
                document_no=document_no,
                line_id=parsed_line_id,
                sku=str(sku) if sku else None,
                amount=doc_amt,
                customer_vendor=cust_vend,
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
        return {"status": "success", "message": f"{module} {document_no} flagged as '{reason}'"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error flagging procurement issue: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/resolve-issue")
@router.post("/resolve-issue")
def resolve_procurement_issue(payload: dict = Body(...), db: Session = Depends(get_db)):
    """
    Resolves an Issue / Not Found flag on a PO or GRN document or line item.
    """
    try:
        module = str(payload.get("module") or "PO").strip().upper()
        document_no = str(payload.get("document_no") or "").strip()
        resolved_by = str(payload.get("resolved_by") or "Staff").strip()

        if not document_no:
            raise HTTPException(status_code=400, detail="Missing document_no")

        issues = db.query(AllocationIssue).filter(
            func.upper(AllocationIssue.document_no) == document_no.upper(),
            AllocationIssue.status == "Open"
        )
        if module:
            issues = issues.filter(func.upper(AllocationIssue.module) == module.upper())
        issues = issues.all()

        for iss in issues:
            iss.status = "Resolved"
            iss.resolved_at = datetime.now(timezone.utc)
            iss.resolved_by = resolved_by

        db.commit()
        return {"status": "success", "message": f"Issues on {module} {document_no} resolved"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error resolving procurement issue: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/mark-internal")
@router.post("/mark-internal")
def mark_procurement_internal(payload: dict = Body(...), db: Session = Depends(get_db)):
    """
    Marks a PO or GRN document (or list of documents) as Internal Purchase / Company Expense.
    Removes them from the unallocated and issues queues and displays under Internal / Office.
    """
    try:
        module = str(payload.get("module") or "PO").strip().upper()
        document_nos = payload.get("document_nos") or ([payload.get("document_no")] if payload.get("document_no") else [])
        notes = str(payload.get("notes") or "Internal Company Purchase / Expense").strip()
        marked_by = str(payload.get("marked_by") or "Staff").strip()

        if not document_nos:
            raise HTTPException(status_code=400, detail="Missing document_no or document_nos.")

        count = 0
        now_utc = datetime.now(timezone.utc)

        for d_no in document_nos:
            clean_dno = str(d_no).strip()
            if not clean_dno:
                continue

            # Check if there is an existing AllocationIssue record
            existing = db.query(AllocationIssue).filter(
                AllocationIssue.module == module,
                AllocationIssue.document_no == clean_dno
            ).all()

            if existing:
                for iss in existing:
                    iss.reason = "Internal Purchase"
                    iss.notes = notes
                    iss.status = "Resolved"
                    iss.resolved_at = now_utc
                    iss.resolved_by = marked_by
            else:
                if module == "PO":
                    pal_doc = db.query(PalladiumPOLine).filter(PalladiumPOLine.document_no == clean_dno).first()
                    cust_vend = pal_doc.vendor_name if pal_doc else None
                    doc_amt = float(pal_doc.total_value_excl or 0.0) if pal_doc else 0.0
                else:
                    pal_doc = db.query(PalladiumGRNLine).filter(PalladiumGRNLine.document_no == clean_dno).first()
                    cust_vend = pal_doc.vendor_name if pal_doc else None
                    doc_amt = float(pal_doc.line_total_excl or 0.0) if pal_doc else 0.0

                new_iss = AllocationIssue(
                    module=module,
                    document_no=clean_dno,
                    amount=doc_amt,
                    customer_vendor=cust_vend,
                    reason="Internal Purchase",
                    notes=notes,
                    flagged_by=marked_by,
                    flagged_at=now_utc,
                    status="Resolved",
                    resolved_at=now_utc,
                    resolved_by=marked_by
                )
                db.add(new_iss)
            count += 1

        db.commit()
        return {"status": "success", "message": f"{count} document(s) marked as Internal / Office.", "count": count}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error marking procurement internal: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/archive-document")
@router.post("/archive-document")
def archive_procurement_document(payload: dict = Body(...), db: Session = Depends(get_db)):
    """
    Archives a PO or GRN document belonging to an old/archived order no longer on the portal.
    Removes it from the unallocated and issues queues and displays under Archived / Old Orders.
    """
    try:
        module = str(payload.get("module") or "PO").strip().upper()
        document_nos = payload.get("document_nos") or ([payload.get("document_no")] if payload.get("document_no") else [])
        notes = str(payload.get("notes") or "Archived - Order no longer on portal").strip()
        marked_by = str(payload.get("marked_by") or "Staff").strip()

        if not document_nos:
            raise HTTPException(status_code=400, detail="Missing document_no or document_nos.")

        count = 0
        now_utc = datetime.now(timezone.utc)

        for d_no in document_nos:
            clean_dno = str(d_no).strip()
            if not clean_dno:
                continue

            existing = db.query(AllocationIssue).filter(
                AllocationIssue.module == module,
                AllocationIssue.document_no == clean_dno
            ).all()

            if existing:
                for iss in existing:
                    iss.reason = "Archived (Legacy Order)"
                    iss.notes = notes
                    iss.status = "Resolved"
                    iss.resolved_at = now_utc
                    iss.resolved_by = marked_by
            else:
                if module == "PO":
                    pal_doc = db.query(PalladiumPOLine).filter(PalladiumPOLine.document_no == clean_dno).first()
                    cust_vend = pal_doc.vendor_name if pal_doc else None
                    doc_amt = float(pal_doc.total_value_excl or 0.0) if pal_doc else 0.0
                else:
                    pal_doc = db.query(PalladiumGRNLine).filter(PalladiumGRNLine.document_no == clean_dno).first()
                    cust_vend = pal_doc.vendor_name if pal_doc else None
                    doc_amt = float(pal_doc.line_total_excl or 0.0) if pal_doc else 0.0

                new_iss = AllocationIssue(
                    module=module,
                    document_no=clean_dno,
                    amount=doc_amt,
                    customer_vendor=cust_vend,
                    reason="Archived (Legacy Order)",
                    notes=notes,
                    flagged_by=marked_by,
                    flagged_at=now_utc,
                    status="Resolved",
                    resolved_at=now_utc,
                    resolved_by=marked_by
                )
                db.add(new_iss)
            count += 1

        db.commit()
        return {"status": "success", "message": f"{count} document(s) archived.", "count": count}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error archiving procurement document: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/unmark-special")
@router.post("/unmark-special")
def unmark_procurement_special(payload: dict = Body(...), db: Session = Depends(get_db)):
    """
    Restores an Internal or Archived document back to normal unallocated status.
    """
    try:
        module = str(payload.get("module") or "PO").strip().upper()
        document_no = str(payload.get("document_no") or "").strip()

        if not document_no:
            raise HTTPException(status_code=400, detail="Missing document_no.")

        issues = db.query(AllocationIssue).filter(
            AllocationIssue.module == module,
            AllocationIssue.document_no == document_no,
            AllocationIssue.reason.in_(["Internal Purchase", "Archived (Legacy Order)"])
        ).all()

        for iss in issues:
            db.delete(iss)

        db.commit()
        return {"status": "success", "message": f"{module} {document_no} restored to active queue."}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error unmarking special document: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/manual-batch-record")
@router.post("/manual-batch-record")
def manual_batch_record_procurement(payload: Dict[str, Any] = Body(...), db: Session = Depends(get_db)):
    """
    Fast batch creation of legacy/manual paper POs or GRNs for pre-March orders.
    Groups items by doc_no, creates PalladiumPOLine or PalladiumGRNLine records tagged with [LEGACY],
    creates ProcurementAllocation records, and updates OrderItem procurement/receiving progress.
    """
    try:
        doc_type = str(payload.get("doc_type") or "PO").strip().upper() # "PO" or "GRN"
        project_id = payload.get("project_id")
        order_id = payload.get("order_id")
        created_by = payload.get("created_by") or "Staff"
        items = payload.get("items") or []

        if not items:
            raise HTTPException(status_code=400, detail="No items provided in batch.")

        if doc_type not in ("PO", "GRN"):
            raise HTTPException(status_code=400, detail="doc_type must be 'PO' or 'GRN'.")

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

        now_dt = datetime.now(timezone.utc)
        created_docs = set()
        affected_order_items = []

        # Group valid items by document number
        items_by_doc: Dict[str, List[Dict[str, Any]]] = {}
        for it in items:
            d_no = str(it.get("doc_no") or "").strip()
            qty_val = float(it.get("qty") or 0.0)
            if not d_no or qty_val <= 0:
                continue
            items_by_doc.setdefault(d_no, []).append(it)

        if not items_by_doc:
            raise HTTPException(status_code=400, detail=f"No valid items with {doc_type} numbers and quantities > 0.")

        for d_no, doc_items in items_by_doc.items():
            created_docs.add(d_no)
            subtotal = sum(float(x.get("qty") or 0.0) * float(x.get("unit_cost") or 0.0) for x in doc_items)
            raw_date = doc_items[0].get("doc_date")
            trans_date = None
            if raw_date:
                try:
                    trans_date = datetime.fromisoformat(str(raw_date).split("T")[0])
                except Exception:
                    trans_date = now_dt
            else:
                trans_date = now_dt

            for line_data in doc_items:
                sku = str(line_data.get("sku") or line_data.get("code") or "CUSTOM").strip()
                desc = str(line_data.get("description") or sku).strip()
                qty_val = float(line_data.get("qty") or 0.0)
                unit_cst = float(line_data.get("unit_cost") or 0.0)
                supplier = str(line_data.get("supplier_name") or line_data.get("supplier") or "Legacy Supplier").strip()
                order_item_id = line_data.get("order_item_id")

                # 1. Create PalladiumPOLine or PalladiumGRNLine
                source_line_id = None
                if doc_type == "PO":
                    po_line = PalladiumPOLine(
                        document_no=d_no,
                        vendor_name=supplier,
                        item_code=sku,
                        item_description=desc,
                        item_unit="EA",
                        order_qty=qty_val,
                        open_qty=0.0,
                        shipped_qty=qty_val,
                        unit_cost=unit_cst,
                        total_value_excl=round(qty_val * unit_cst, 2),
                        transaction_date=trans_date,
                        reference=f"[LEGACY] {resolved_proj_name} ({resolved_order_po})",
                        status="Closed",
                        customer_name=resolved_proj_name,
                        last_synced_at=now_dt
                    )
                    db.add(po_line)
                    db.flush()
                    source_line_id = po_line.id
                else: # GRN
                    grn_line = PalladiumGRNLine(
                        document_no=d_no,
                        vendor_name=supplier,
                        item_code=sku,
                        item_description=desc,
                        item_unit="EA",
                        received_qty=qty_val,
                        unit_cost=unit_cst,
                        line_total_excl=round(qty_val * unit_cst, 2),
                        line_total_incl=round(qty_val * unit_cst * 1.15, 2),
                        transaction_date=trans_date,
                        reference=f"[LEGACY] {resolved_proj_name} ({resolved_order_po})",
                        last_synced_at=now_dt
                    )
                    db.add(grn_line)
                    db.flush()
                    source_line_id = grn_line.id

                # 2. Match target OrderItem
                target_item = None
                if order_item_id:
                    target_item = db.query(OrderItem).filter(OrderItem.id == str(order_item_id)).first()
                if not target_item and ord_obj:
                    o_items = db.query(OrderItem).filter(OrderItem.order_id.in_([ord_obj.po_number, str(ord_obj.id)])).all()
                    target_item = find_best_item_match(o_items, sku)

                # 3. Create ProcurementAllocation
                alloc = ProcurementAllocation(
                    allocation_type=doc_type,
                    source_doc_no=d_no,
                    source_line_id=source_line_id,
                    sku=sku,
                    project_id=resolved_proj_id,
                    project_name=resolved_proj_name,
                    order_id=resolved_order_db_id,
                    order_item_id=str(target_item.id) if target_item else (str(order_item_id) if order_item_id else None),
                    fitting_code=target_item.code if target_item else sku,
                    allocated_qty=qty_val,
                    unit_cost=unit_cst,
                    vendor_name=supplier,
                    doc_date=str(raw_date or now_dt.strftime("%Y-%m-%d")),
                    allocated_by_name=created_by,
                    allocated_at=now_dt,
                    status="Active",
                    notes=f"Recorded via Manual/Paper Batch Entry ({doc_type}) on {now_dt.strftime('%Y-%m-%d')}"
                )
                db.add(alloc)
                db.flush()

                # 4. Update OrderItem fields directly
                if target_item:
                    if supplier and not target_item.po_supplier:
                        target_item.po_supplier = supplier
                    recalc_order_item_procurement(db, target_item)

                    if target_item not in affected_order_items:
                        affected_order_items.append(target_item)

        db.commit()

        logger.info(f"Manual batch recorded {len(created_docs)} {doc_type} documents across {len(items)} lines for order {resolved_order_po}.")
        return {
            "status": "success",
            "message": f"Successfully created and allocated {len(created_docs)} paper {doc_type}(s) ({', '.join(sorted(created_docs))}).",
            "docs_created": list(sorted(created_docs)),
            "lines_recorded": len(items),
            "affected_items_count": len(affected_order_items)
        }
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error in manual_batch_record_procurement: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.delete("/manual-document")
@router.delete("/manual-document")
def delete_manual_procurement_document(
    doc_type: str = Query(..., description="PO or GRN"),
    document_no: str = Query(..., description="Document number to delete"),
    deleted_by: str = Query("Admin", description="User performing deletion"),
    db: Session = Depends(get_db)
):
    """
    Safely deletes a manually/legacy recorded PO or GRN document.
    CRITICAL SAFEGUARD: Strictly verifies that the document contains '[LEGACY]' in its reference.
    Real Palladium ERP synced documents CAN NEVER BE DELETED through this endpoint (returns 403 Forbidden).
    """
    clean_doc_type = str(doc_type).strip().upper()
    clean_doc_no = str(document_no).strip()

    if clean_doc_type not in ("PO", "GRN"):
        raise HTTPException(status_code=400, detail="doc_type must be 'PO' or 'GRN'.")

    try:
        # 1. Verify existence and legacy status in lines table
        if clean_doc_type == "PO":
            lines = db.query(PalladiumPOLine).filter(PalladiumPOLine.document_no == clean_doc_no).all()
        else:
            lines = db.query(PalladiumGRNLine).filter(PalladiumGRNLine.document_no == clean_doc_no).all()

        if not lines:
            raise HTTPException(status_code=404, detail=f"No {clean_doc_type} document found with number '{clean_doc_no}'.")

        # STRICT GUARANTEE: Must be tagged as [LEGACY]
        for l in lines:
            ref = str(l.reference or "")
            if "[LEGACY]" not in ref:
                logger.warning(f"BLOCKED attempt to delete Palladium ERP synced {clean_doc_type} {clean_doc_no}!")
                raise HTTPException(
                    status_code=403,
                    detail=f"FORBIDDEN: Document '{clean_doc_no}' is synced directly from Palladium ERP and cannot be deleted."
                )

        # 2. Find and cancel all active allocations for this document
        allocs = db.query(ProcurementAllocation).filter(
            ProcurementAllocation.allocation_type == clean_doc_type,
            ProcurementAllocation.source_doc_no == clean_doc_no,
            ProcurementAllocation.status == "Active"
        ).all()

        cancelled_ids = set(a.id for a in allocs)
        cancelled_docs = {clean_doc_no}
        affected_item_ids = set(str(a.order_item_id) for a in allocs if a.order_item_id)

        for a in allocs:
            a.status = "Cancelled"
            a.notes = f"{a.notes or ''} [Deleted manual document by {deleted_by} on {datetime.now(timezone.utc).strftime('%Y-%m-%d')}]"

        # 3. Revert OrderItem records
        if affected_item_ids:
            order_items = db.query(OrderItem).filter(OrderItem.id.in_(list(affected_item_ids))).all()
            for it in order_items:
                revert_order_item_for_cancelled_allocations(db, it, cancelled_ids, cancelled_docs)

        # 4. Delete the manual lines
        deleted_count = len(lines)
        for l in lines:
            db.delete(l)

        db.commit()
        logger.info(f"Successfully deleted manual {clean_doc_type} {clean_doc_no} ({deleted_count} lines) by {deleted_by}.")

        return {
            "status": "success",
            "message": f"Manual {clean_doc_type} '{clean_doc_no}' deleted successfully and progress rolled back.",
            "document_no": clean_doc_no,
            "lines_deleted": deleted_count,
            "allocations_cancelled": len(cancelled_ids)
        }
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error deleting manual {clean_doc_type} {clean_doc_no}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


