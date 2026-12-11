import logging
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
    Project
)
import re

PREFIX_REGEX = re.compile(r'^(?:LED:|1A-|PC-|ATZ-)\s*', re.IGNORECASE)

def strip_sku_prefix(s: Optional[str]) -> str:
    if not s:
        return ""
    clean = str(s).strip()
    return PREFIX_REGEX.sub('', clean).strip()

def normalize_sku(s: Optional[str]) -> str:
    if not s:
        return ""
    stripped = strip_sku_prefix(s)
    return re.sub(r'[^A-Za-z0-9]', '', stripped).upper()

def _extract_currency_meta(row) -> Dict[str, Any]:
    """Extract normalized currency_code, exchange_rate, and is_foreign_currency from a Palladium row."""
    curr = (getattr(row, "currency_code", None) or "ZAR").strip().upper() or "ZAR"
    rate = float(getattr(row, "exchange_rate", 1.0) or 1.0)
    return {
        "currency_code": curr,
        "exchange_rate": rate,
        "is_foreign_currency": curr != "ZAR",
    }

def find_best_item_match(cand_items: List[OrderItem], target_sku: str) -> Optional[OrderItem]:
    if not target_sku or not cand_items:
        return None
    clean_sku = str(target_sku).strip().upper()
    stripped_target = strip_sku_prefix(target_sku).upper()
    norm_sku = normalize_sku(target_sku)
    
    # Tier 1: Exact code or one_one_code match
    for it in cand_items:
        if (it.code and it.code.strip().upper() == clean_sku) or \
           (it.one_one_code and it.one_one_code.strip().upper() == clean_sku):
            return it

    # Tier 1b: Exact match after stripping supplier prefix (e.g. LED:ATOZCLINEMED1 -> ATOZCLINEMED1)
    if stripped_target:
        for it in cand_items:
            it_code = strip_sku_prefix(it.code).upper() if it.code else ""
            it_ooc = strip_sku_prefix(it.one_one_code).upper() if it.one_one_code else ""
            if (it_code and it_code == stripped_target) or (it_ooc and it_ooc == stripped_target):
                return it

    # Tier 2: Normalized alphanumeric match (ignores dots, dashes, slashes, spaces)
    if norm_sku:
        for it in cand_items:
            if (it.code and normalize_sku(it.code) == norm_sku) or \
               (it.one_one_code and normalize_sku(it.one_one_code) == norm_sku):
                return it

    # Tier 3: Substring / description match
    for it in cand_items:
        if it.description and (clean_sku in it.description.upper() or (stripped_target and stripped_target in it.description.upper())):
            return it
        if it.description and norm_sku and norm_sku in normalize_sku(it.description):
            return it

    return None

logger = logging.getLogger("procurement_routes")
logger.setLevel(logging.INFO)

router = APIRouter(prefix="/procurement", tags=["procurement"])
public_router = APIRouter(prefix="/procurement", tags=["procurement"])


@public_router.get("/summary")
@router.get("/summary")
def get_procurement_summary(db: Session = Depends(get_db)):
    """
    Returns aggregated KPI counts for the Purchasing & Receiving module.
    Counts document-level & line-level metrics.
    """
    try:
        # 1. Fetch all active allocations mapped by source_doc_no + sku
        allocations = db.query(
            ProcurementAllocation.source_doc_no,
            ProcurementAllocation.sku,
            ProcurementAllocation.allocation_type,
            func.sum(ProcurementAllocation.allocated_qty).label("total_allocated")
        ).filter(ProcurementAllocation.status == "Active")\
         .group_by(
             ProcurementAllocation.source_doc_no,
             ProcurementAllocation.sku,
             ProcurementAllocation.allocation_type
         ).all()

        alloc_map = {
            f"{a.allocation_type}_{a.source_doc_no}_{a.sku}": float(a.total_allocated or 0)
            for a in allocations
        }

        # 2. Scan PO lines
        po_lines = db.query(
            PalladiumPOLine.document_no,
            PalladiumPOLine.item_code,
            PalladiumPOLine.order_qty
        ).all()

        # 3. Scan GRN lines
        grn_lines = db.query(
            PalladiumGRNLine.document_no,
            PalladiumGRNLine.item_code,
            PalladiumGRNLine.received_qty
        ).all()

        # Group lines per document to count document-level status
        doc_stats = {}

        for po in po_lines:
            dkey = f"PO_{po.document_no}"
            if dkey not in doc_stats:
                doc_stats[dkey] = {"total_lines": 0, "alloc_lines": 0, "unalloc_lines": 0, "unalloc_units": 0.0}
            doc_stats[dkey]["total_lines"] += 1

            key = f"PO_{po.document_no}_{po.item_code}"
            allocated = alloc_map.get(key, 0.0)
            target_qty = float(po.order_qty or 0.0)
            rem = max(0.0, target_qty - allocated)
            doc_stats[dkey]["unalloc_units"] += rem

            if allocated <= 0:
                doc_stats[dkey]["unalloc_lines"] += 1
            elif allocated >= target_qty:
                doc_stats[dkey]["alloc_lines"] += 1

        for grn in grn_lines:
            dkey = f"GRN_{grn.document_no}"
            if dkey not in doc_stats:
                doc_stats[dkey] = {"total_lines": 0, "alloc_lines": 0, "unalloc_lines": 0, "unalloc_units": 0.0}
            doc_stats[dkey]["total_lines"] += 1

            key = f"GRN_{grn.document_no}_{grn.item_code}"
            allocated = alloc_map.get(key, 0.0)
            target_qty = float(grn.received_qty or 0.0)
            rem = max(0.0, target_qty - allocated)
            doc_stats[dkey]["unalloc_units"] += rem

            if allocated <= 0:
                doc_stats[dkey]["unalloc_lines"] += 1
            elif allocated >= target_qty:
                doc_stats[dkey]["alloc_lines"] += 1

        # Fetch all open issues and archived/internal issues
        all_relevant_issues = db.query(AllocationIssue).filter(
            AllocationIssue.module.in_(["PO", "GRN"]),
            or_(
                AllocationIssue.status == "Open",
                AllocationIssue.reason.in_(["Internal Purchase", "Archived (Legacy Order)"])
            )
        ).all()

        issue_doc_keys = set()
        open_issues_count = 0
        po_issues_cnt = 0
        grn_issues_cnt = 0
        internal_doc_keys = set()
        archived_doc_keys = set()

        for iss in all_relevant_issues:
            dkey = f"{iss.module}_{iss.document_no}"
            if iss.status == "Open":
                issue_doc_keys.add(dkey)
                open_issues_count += 1
                if iss.module == "PO":
                    po_issues_cnt += 1
                elif iss.module == "GRN":
                    grn_issues_cnt += 1
            elif iss.reason == "Internal Purchase":
                internal_doc_keys.add(dkey)
            elif iss.reason == "Archived (Legacy Order)":
                archived_doc_keys.add(dkey)

        unallocated_docs = 0
        partially_allocated_docs = 0
        fully_allocated_docs = 0
        total_unallocated_units = 0.0

        for dkey, s in doc_stats.items():
            # If document is flagged with an open issue, internal, or archived, exclude from active unallocated queue
            is_special = (dkey in issue_doc_keys or dkey in internal_doc_keys or dkey in archived_doc_keys)
            
            if not is_special:
                total_unallocated_units += s["unalloc_units"]

            if s["alloc_lines"] == s["total_lines"] and s["total_lines"] > 0:
                fully_allocated_docs += 1
            elif s["unalloc_lines"] == s["total_lines"]:
                if not is_special:
                    unallocated_docs += 1
            else:
                if not is_special:
                    partially_allocated_docs += 1

        po_suppliers = db.query(PalladiumPOLine.vendor_name).filter(PalladiumPOLine.vendor_name.isnot(None)).distinct().all()
        grn_suppliers = db.query(PalladiumGRNLine.vendor_name).filter(PalladiumGRNLine.vendor_name.isnot(None)).distinct().all()
        all_suppliers = sorted({
            str(s[0]).strip()
            for s in (po_suppliers + grn_suppliers)
            if s and s[0] and str(s[0]).strip()
        })

        return {
            "unallocated_count": unallocated_docs,
            "partially_allocated_count": partially_allocated_docs,
            "fully_allocated_count": fully_allocated_docs,
            "issues_count": len(issue_doc_keys),
            "po_issues_count": po_issues_cnt,
            "grn_issues_count": grn_issues_cnt,
            "internal_count": len(internal_doc_keys),
            "archived_count": len(archived_doc_keys),
            "total_documents": len(doc_stats),
            "total_lines": len(po_lines) + len(grn_lines),
            "total_unallocated_units": round(total_unallocated_units, 2),
            "all_suppliers": all_suppliers
        }
    except Exception as e:
        logger.error(f"Error computing procurement summary: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.get("/documents")
@router.get("/documents")
def get_procurement_documents(
    doc_type: str = "ALL",
    status: str = "ALL",
    supplier: Optional[str] = None,
    q: Optional[str] = None,
    view_level: str = "document",  # "document" or "line"
    page: int = 1,
    limit: int = 50,
    sort_by: str = "date",
    sort_dir: str = "desc",
    db: Session = Depends(get_db)
):
    """
    Returns list of PO and GRN Documents (or raw lines) merged with real-time allocation state.
    In 'document' mode, each record is an entire Purchase Order or GRN containing all its line items.
    """
    try:
        # Load active allocations
        alloc_records = db.query(ProcurementAllocation).filter(ProcurementAllocation.status == "Active").all()
        
        alloc_map = {}
        for ar in alloc_records:
            key = f"{ar.allocation_type}_{ar.source_doc_no}_{ar.sku}"
            if key not in alloc_map:
                alloc_map[key] = []
            alloc_map[key].append({
                "id": ar.id,
                "project_id": ar.project_id,
                "project_name": ar.project_name,
                "order_id": ar.order_id,
                "order_item_id": ar.order_item_id,
                "fitting_code": ar.fitting_code,
                "allocated_qty": ar.allocated_qty,
                "unit_cost": ar.unit_cost,
                "allocated_by_name": ar.allocated_by_name,
                "allocated_at": ar.allocated_at.isoformat() if ar.allocated_at else None,
                "notes": ar.notes
            })

        # Load open issues and archived/internal classifications
        all_relevant_issues = db.query(AllocationIssue).filter(
            AllocationIssue.module.in_(["PO", "GRN"]),
            or_(
                AllocationIssue.status == "Open",
                AllocationIssue.reason.in_(["Internal Purchase", "Archived (Legacy Order)"])
            )
        ).all()
        issue_by_doc = {}
        issue_by_line = {}
        for iss in all_relevant_issues:
            issue_by_doc[f"{iss.module}_{iss.document_no}"] = iss
            if iss.line_id:
                issue_by_line[f"{iss.module}_{iss.document_no}_{iss.line_id}"] = iss
            if iss.sku:
                issue_by_line[f"{iss.module}_{iss.document_no}_{iss.sku}"] = iss

        # 1. Fetch PO lines
        po_rows = []
        if doc_type.upper() in ["ALL", "PO"]:
            po_query = db.query(PalladiumPOLine)
            if supplier and supplier != "All Suppliers":
                po_query = po_query.filter(PalladiumPOLine.vendor_name.ilike(f"%{supplier}%"))
            if q:
                search_term = f"%{q}%"
                po_query = po_query.filter(
                    or_(
                        PalladiumPOLine.document_no.ilike(search_term),
                        PalladiumPOLine.item_code.ilike(search_term),
                        PalladiumPOLine.item_description.ilike(search_term),
                        PalladiumPOLine.vendor_name.ilike(search_term),
                        PalladiumPOLine.customer_name.ilike(search_term),
                        PalladiumPOLine.reference.ilike(search_term)
                    )
                )
            po_rows = po_query.order_by(desc(PalladiumPOLine.transaction_date)).all()

        # 2. Fetch GRN lines
        grn_rows = []
        if doc_type.upper() in ["ALL", "GRN"]:
            grn_query = db.query(PalladiumGRNLine)
            if supplier and supplier != "All Suppliers":
                grn_query = grn_query.filter(PalladiumGRNLine.vendor_name.ilike(f"%{supplier}%"))
            if q:
                search_term = f"%{q}%"
                grn_query = grn_query.filter(
                    or_(
                        PalladiumGRNLine.document_no.ilike(search_term),
                        PalladiumGRNLine.item_code.ilike(search_term),
                        PalladiumGRNLine.item_description.ilike(search_term),
                        PalladiumGRNLine.vendor_name.ilike(search_term),
                        PalladiumGRNLine.location.ilike(search_term),
                        PalladiumGRNLine.reference.ilike(search_term)
                    )
                )
            grn_rows = grn_query.order_by(desc(PalladiumGRNLine.transaction_date)).all()

        # If line view requested:
        if view_level == "line":
            raw_lines = []
            for r in po_rows:
                key = f"PO_{r.document_no}_{r.item_code}"
                active_allocs = alloc_map.get(key, [])
                total_allocated = sum(a["allocated_qty"] for a in active_allocs)
                target_qty = float(r.order_qty or 0.0)
                rem_qty = max(0.0, target_qty - total_allocated)
                l_status = "NEEDS_ALLOCATION" if total_allocated <= 0 else ("PARTIAL" if total_allocated < target_qty else "FULLY_ALLOCATED")
                
                iss_l = issue_by_line.get(f"PO_{r.document_no}_{r.id}") or issue_by_line.get(f"PO_{r.document_no}_{r.item_code}") or issue_by_doc.get(f"PO_{r.document_no}")
                is_l_issue = bool(iss_l)

                if status.upper() in ["ISSUES", "NOT_FOUND"] and not is_l_issue:
                    continue
                elif status.upper() == "NEEDS_ALLOCATION" and (l_status != "NEEDS_ALLOCATION" or is_l_issue):
                    continue
                elif status != "ALL" and status.upper() not in ["ISSUES", "NOT_FOUND", "NEEDS_ALLOCATION"] and l_status != status.upper():
                    continue

                raw_lines.append({
                    "id": f"PO_{r.id}",
                    "line_id": r.id,
                    "doc_type": "PO",
                    "document_no": r.document_no,
                    "vendor_name": r.vendor_name or "Unknown Supplier",
                    "item_code": r.item_code,
                    "item_description": r.item_description or "",
                    "item_unit": r.item_unit or "EA",
                    "total_qty": target_qty,
                    "unit_cost": float(r.unit_cost or 0.0) if float(r.unit_cost or 0.0) > 0 else (round(float(r.total_value_excl or 0.0) / target_qty, 2) if target_qty > 0 else 0.0),
                    "total_value": float(r.total_value_excl or 0.0),
                    **_extract_currency_meta(r),
                    "transaction_date": r.transaction_date.isoformat() if r.transaction_date else None,
                    "allocated_qty": round(total_allocated, 2),
                    "unallocated_qty": round(rem_qty, 2),
                    "allocation_status": l_status,
                    "is_flagged_issue": is_l_issue,
                    "issue_reason": iss_l.reason if iss_l else None,
                    "issue_notes": iss_l.notes if iss_l else None,
                    "issue_flagged_by": iss_l.flagged_by if iss_l else None,
                    "issue_flagged_at": iss_l.flagged_at.isoformat() if iss_l and iss_l.flagged_at else None,
                    "allocations": active_allocs
                })

            for r in grn_rows:
                key = f"GRN_{r.document_no}_{r.item_code}"
                active_allocs = alloc_map.get(key, [])
                total_allocated = sum(a["allocated_qty"] for a in active_allocs)
                target_qty = float(r.received_qty or 0.0)
                rem_qty = max(0.0, target_qty - total_allocated)
                l_status = "NEEDS_ALLOCATION" if total_allocated <= 0 else ("PARTIAL" if total_allocated < target_qty else "FULLY_ALLOCATED")
                
                iss_l = issue_by_line.get(f"GRN_{r.document_no}_{r.id}") or issue_by_line.get(f"GRN_{r.document_no}_{r.item_code}") or issue_by_doc.get(f"GRN_{r.document_no}")
                is_l_issue = bool(iss_l)

                if status.upper() in ["ISSUES", "NOT_FOUND"] and not is_l_issue:
                    continue
                elif status.upper() == "NEEDS_ALLOCATION" and (l_status != "NEEDS_ALLOCATION" or is_l_issue):
                    continue
                elif status != "ALL" and status.upper() not in ["ISSUES", "NOT_FOUND", "NEEDS_ALLOCATION"] and l_status != status.upper():
                    continue

                raw_lines.append({
                    "id": f"GRN_{r.id}",
                    "line_id": r.id,
                    "doc_type": "GRN",
                    "document_no": r.document_no,
                    "vendor_name": r.vendor_name or "Unknown Supplier",
                    "item_code": r.item_code,
                    "item_description": r.item_description or "",
                    "item_unit": r.item_unit or "EA",
                    "total_qty": target_qty,
                    "unit_cost": float(r.unit_cost or 0.0) if float(r.unit_cost or 0.0) > 0 else (round(float(r.line_total_excl or 0.0) / target_qty, 2) if target_qty > 0 else 0.0),
                    "total_value": float(r.line_total_excl or 0.0),
                    **_extract_currency_meta(r),
                    "transaction_date": r.transaction_date.isoformat() if r.transaction_date else None,
                    "reference": r.reference or None,
                    "allocated_qty": round(total_allocated, 2),
                    "unallocated_qty": round(rem_qty, 2),
                    "allocation_status": l_status,
                    "is_flagged_issue": is_l_issue,
                    "issue_reason": iss_l.reason if iss_l else None,
                    "issue_notes": iss_l.notes if iss_l else None,
                    "issue_flagged_by": iss_l.flagged_by if iss_l else None,
                    "issue_flagged_at": iss_l.flagged_at.isoformat() if iss_l and iss_l.flagged_at else None,
                    "allocations": active_allocs
                })

            # Sort raw lines globally across all database records
            is_asc = sort_dir.lower() == "asc"
            if sort_by == "document_no":
                raw_lines.sort(key=lambda x: (x.get("document_no") or "").lower(), reverse=not is_asc)
            elif sort_by == "supplier":
                raw_lines.sort(key=lambda x: (x.get("vendor_name") or "").lower(), reverse=not is_asc)
            elif sort_by == "total_value":
                raw_lines.sort(key=lambda x: float(x.get("total_value") or 0.0), reverse=not is_asc)
            elif sort_by == "items_qty":
                raw_lines.sort(key=lambda x: float(x.get("total_qty") or 0.0), reverse=not is_asc)
            elif sort_by == "status":
                status_rank = {"NEEDS_ALLOCATION": 0, "PARTIAL": 1, "FULLY_ALLOCATED": 2}
                raw_lines.sort(key=lambda x: status_rank.get(x.get("allocation_status"), 3), reverse=not is_asc)
            else:  # default 'date'
                raw_lines.sort(key=lambda x: x.get("transaction_date") or "", reverse=not is_asc)

            total_count = len(raw_lines)
            start_idx = (page - 1) * limit
            return {
                "items": raw_lines[start_idx:start_idx + limit],
                "total_count": total_count,
                "page": page,
                "limit": limit,
                "total_pages": (total_count + limit - 1) // limit if limit > 0 else 1
            }

        # Otherwise DOCUMENT-LEVEL GROUPING (Standard Primary View):
        doc_dict = {}

        # Process PO Lines into Documents
        for r in po_rows:
            dkey = f"PO_{r.document_no}"
            if dkey not in doc_dict:
                doc_dict[dkey] = {
                    "id": dkey,
                    "doc_type": "PO",
                    "document_no": r.document_no,
                    "vendor_name": r.vendor_name or "Unknown Supplier",
                    "transaction_date": r.transaction_date.isoformat() if r.transaction_date else None,
                    "order_required_date": r.order_required_date.isoformat() if r.order_required_date else None,
                    "reference": r.reference or None,
                    "erp_status": r.status or "Open",
                    "customer_name": r.customer_name,
                    "total_lines": 0,
                    "total_qty": 0.0,
                    "allocated_qty": 0.0,
                    "unallocated_qty": 0.0,
                    "total_value": 0.0,
                    **_extract_currency_meta(r),
                    "allocated_lines_count": 0,
                    "unallocated_lines_count": 0,
                    "partial_lines_count": 0,
                    "lines": []
                }

            lkey = f"PO_{r.document_no}_{r.item_code}"
            active_allocs = alloc_map.get(lkey, [])
            line_allocated = sum(a["allocated_qty"] for a in active_allocs)
            target_qty = float(r.order_qty or 0.0)
            rem_qty = max(0.0, target_qty - line_allocated)

            if line_allocated <= 0:
                l_status = "NEEDS_ALLOCATION"
                doc_dict[dkey]["unallocated_lines_count"] += 1
            elif line_allocated < target_qty:
                l_status = "PARTIAL"
                doc_dict[dkey]["partial_lines_count"] += 1
            else:
                l_status = "FULLY_ALLOCATED"
                doc_dict[dkey]["allocated_lines_count"] += 1

            iss_l = issue_by_line.get(f"PO_{r.document_no}_{r.id}") or issue_by_line.get(f"PO_{r.document_no}_{r.item_code}") or issue_by_doc.get(f"PO_{r.document_no}")

            line_item = {
                "id": f"PO_{r.id}",
                "line_id": r.id,
                "doc_type": "PO",
                "document_no": r.document_no,
                "vendor_name": r.vendor_name or "Unknown Supplier",
                "item_code": r.item_code,
                "item_description": r.item_description or "",
                "item_unit": r.item_unit or "EA",
                "total_qty": target_qty,
                "open_qty": float(r.open_qty or 0.0),
                "shipped_qty": float(r.shipped_qty or 0.0),
                "unit_cost": float(r.unit_cost or 0.0),
                "total_value": float(r.total_value_excl or 0.0),
                **_extract_currency_meta(r),
                "transaction_date": r.transaction_date.isoformat() if r.transaction_date else None,
                "order_required_date": r.order_required_date.isoformat() if r.order_required_date else None,
                "line_eta": (r.line_eta or "").strip() if getattr(r, 'line_eta', None) else None,
                "eta": (r.line_eta or "").strip() if getattr(r, 'line_eta', None) else (r.order_required_date.isoformat().split("T")[0] if r.order_required_date else None),
                "reference": r.reference or None,
                "erp_status": r.status or "Open",
                "customer_name": r.customer_name,
                "allocated_qty": round(line_allocated, 2),
                "unallocated_qty": round(rem_qty, 2),
                "allocation_status": l_status,
                "is_flagged_issue": bool(iss_l),
                "issue_reason": iss_l.reason if iss_l else None,
                "issue_notes": iss_l.notes if iss_l else None,
                "issue_flagged_by": iss_l.flagged_by if iss_l else None,
                "issue_flagged_at": iss_l.flagged_at.isoformat() if iss_l and iss_l.flagged_at else None,
                "allocations": active_allocs
            }

            doc_dict[dkey]["total_lines"] += 1
            doc_dict[dkey]["total_qty"] += target_qty
            doc_dict[dkey]["allocated_qty"] += line_allocated
            doc_dict[dkey]["unallocated_qty"] += rem_qty
            doc_dict[dkey]["total_value"] += float(r.total_value_excl or 0.0)
            doc_dict[dkey]["lines"].append(line_item)

        # Process GRN Lines into Documents
        for r in grn_rows:
            dkey = f"GRN_{r.document_no}"
            if dkey not in doc_dict:
                doc_dict[dkey] = {
                    "id": dkey,
                    "doc_type": "GRN",
                    "document_no": r.document_no,
                    "vendor_name": r.vendor_name or "Unknown Supplier",
                    "transaction_date": r.transaction_date.isoformat() if r.transaction_date else None,
                    "order_required_date": None,
                    "reference": r.reference or None,
                    "erp_status": "Received",
                    "customer_name": None,
                    "total_lines": 0,
                    "total_qty": 0.0,
                    "allocated_qty": 0.0,
                    "unallocated_qty": 0.0,
                    "total_value": 0.0,
                    **_extract_currency_meta(r),
                    "allocated_lines_count": 0,
                    "unallocated_lines_count": 0,
                    "partial_lines_count": 0,
                    "lines": []
                }
            elif not doc_dict[dkey].get("reference") and r.reference:
                doc_dict[dkey]["reference"] = r.reference

            lkey = f"GRN_{r.document_no}_{r.item_code}"
            active_allocs = alloc_map.get(lkey, [])
            line_allocated = sum(a["allocated_qty"] for a in active_allocs)
            target_qty = float(r.received_qty or 0.0)
            rem_qty = max(0.0, target_qty - line_allocated)

            if line_allocated <= 0:
                l_status = "NEEDS_ALLOCATION"
                doc_dict[dkey]["unallocated_lines_count"] += 1
            elif line_allocated < target_qty:
                l_status = "PARTIAL"
                doc_dict[dkey]["partial_lines_count"] += 1
            else:
                l_status = "FULLY_ALLOCATED"
                doc_dict[dkey]["allocated_lines_count"] += 1

            iss_l = issue_by_line.get(f"GRN_{r.document_no}_{r.id}") or issue_by_line.get(f"GRN_{r.document_no}_{r.item_code}") or issue_by_doc.get(f"GRN_{r.document_no}")

            line_item = {
                "id": f"GRN_{r.id}",
                "line_id": r.id,
                "doc_type": "GRN",
                "document_no": r.document_no,
                "vendor_name": r.vendor_name or "Unknown Supplier",
                "item_code": r.item_code,
                "item_description": r.item_description or "",
                "item_unit": r.item_unit or "EA",
                "total_qty": target_qty,
                "open_qty": 0.0,
                "shipped_qty": target_qty,
                "unit_cost": float(r.unit_cost or 0.0),
                "total_value": float(r.line_total_excl or 0.0),
                **_extract_currency_meta(r),
                "transaction_date": r.transaction_date.isoformat() if r.transaction_date else None,
                "order_required_date": None,
                "reference": r.reference or None,
                "erp_status": "Received",
                "customer_name": None,
                "allocated_qty": round(line_allocated, 2),
                "unallocated_qty": round(rem_qty, 2),
                "allocation_status": l_status,
                "is_flagged_issue": bool(iss_l),
                "issue_reason": iss_l.reason if iss_l else None,
                "issue_notes": iss_l.notes if iss_l else None,
                "issue_flagged_by": iss_l.flagged_by if iss_l else None,
                "issue_flagged_at": iss_l.flagged_at.isoformat() if iss_l and iss_l.flagged_at else None,
                "allocations": active_allocs
            }

            doc_dict[dkey]["total_lines"] += 1
            doc_dict[dkey]["total_qty"] += target_qty
            doc_dict[dkey]["allocated_qty"] += line_allocated
            doc_dict[dkey]["unallocated_qty"] += rem_qty
            doc_dict[dkey]["total_value"] += float(r.line_total_excl or 0.0)
            doc_dict[dkey]["lines"].append(line_item)

        # Compute document overall status & filter
        doc_list = []
        for d in doc_dict.values():
            d["total_qty"] = round(d["total_qty"], 2)
            d["allocated_qty"] = round(d["allocated_qty"], 2)
            d["unallocated_qty"] = round(d["unallocated_qty"], 2)
            d["total_value"] = round(d["total_value"], 2)

            if d["allocated_lines_count"] == d["total_lines"] and d["total_lines"] > 0:
                doc_status = "FULLY_ALLOCATED"
            elif d["unallocated_lines_count"] == d["total_lines"]:
                doc_status = "NEEDS_ALLOCATION"
            else:
                doc_status = "PARTIAL"

            d["allocation_status"] = doc_status

            iss_d = issue_by_doc.get(d["id"])
            is_d_issue = bool(iss_d) or any(l.get("is_flagged_issue") for l in d["lines"])
            d["is_flagged_issue"] = is_d_issue
            d["issue_reason"] = iss_d.reason if iss_d else (next((l["issue_reason"] for l in d["lines"] if l.get("issue_reason")), None))
            d["issue_notes"] = iss_d.notes if iss_d else (next((l["issue_notes"] for l in d["lines"] if l.get("issue_notes")), None))
            d["issue_flagged_by"] = iss_d.flagged_by if iss_d else (next((l["issue_flagged_by"] for l in d["lines"] if l.get("issue_flagged_by")), None))
            d["issue_flagged_at"] = iss_d.flagged_at.isoformat() if iss_d and iss_d.flagged_at else (next((l["issue_flagged_at"] for l in d["lines"] if l.get("issue_flagged_at")), None))

            # Check if document has internal or archived classification
            doc_issue_reason = d["issue_reason"]
            is_internal = is_d_issue and doc_issue_reason == "Internal Purchase"
            is_archived = is_d_issue and doc_issue_reason == "Archived (Legacy Order)"
            is_open_issue = is_d_issue and not is_internal and not is_archived

            d["is_internal"] = is_internal
            d["is_archived"] = is_archived
            d["is_open_issue"] = is_open_issue

            if status.upper() == "INTERNAL":
                if not is_internal:
                    continue
            elif status.upper() in ["ARCHIVED", "LEGACY"]:
                if not is_archived:
                    continue
            elif status.upper() in ["ISSUES", "NOT_FOUND"]:
                if not is_open_issue:
                    continue
            elif status.upper() == "NEEDS_ALLOCATION":
                if doc_status != "NEEDS_ALLOCATION" or is_d_issue:
                    continue
            elif status.upper() == "PARTIAL":
                if doc_status != "PARTIAL" or is_internal or is_archived:
                    continue
            elif status.upper() == "FULLY_ALLOCATED":
                if doc_status != "FULLY_ALLOCATED":
                    continue
            elif status != "ALL" and doc_status != status.upper():
                continue

            doc_list.append(d)

        # Global server-side document sorting across all database records
        is_asc = sort_dir.lower() == "asc"
        if sort_by == "document_no":
            doc_list.sort(key=lambda x: (x.get("document_no") or "").lower(), reverse=not is_asc)
        elif sort_by == "doc_type":
            doc_list.sort(key=lambda x: (x.get("doc_type") or "").lower(), reverse=not is_asc)
        elif sort_by == "supplier":
            doc_list.sort(key=lambda x: (x.get("vendor_name") or "").lower(), reverse=not is_asc)
        elif sort_by == "reference":
            doc_list.sort(key=lambda x: (x.get("reference") or x.get("customer_name") or "").lower(), reverse=not is_asc)
        elif sort_by == "total_value":
            doc_list.sort(key=lambda x: float(x.get("total_value") or 0.0), reverse=not is_asc)
        elif sort_by == "items_qty":
            doc_list.sort(key=lambda x: float(x.get("total_qty") or 0.0), reverse=not is_asc)
        elif sort_by == "status":
            status_rank = {"NEEDS_ALLOCATION": 0, "PARTIAL": 1, "FULLY_ALLOCATED": 2}
            doc_list.sort(key=lambda x: (
                3 if x.get("is_internal") else (4 if x.get("is_archived") else (5 if x.get("is_flagged_issue") else status_rank.get(x.get("allocation_status"), 2))),
                x.get("transaction_date") or ""
            ), reverse=not is_asc)
        else:  # default 'date'
            doc_list.sort(key=lambda x: x.get("transaction_date") or "", reverse=not is_asc)

        total_count = len(doc_list)
        start_idx = (page - 1) * limit
        end_idx = start_idx + limit
        paginated_docs = doc_list[start_idx:end_idx]

        return {
            "items": paginated_docs,
            "total_count": total_count,
            "page": page,
            "limit": limit,
            "total_pages": (total_count + limit - 1) // limit if limit > 0 else 1
        }
    except Exception as e:
        logger.error(f"Error fetching procurement documents: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.get("/document-details")
@router.get("/document-details")
def get_document_details(
    doc_type: str = Query(..., description="PO or GRN"),
    document_no: str = Query(..., description="Document number e.g. PO-000000002"),
    db: Session = Depends(get_db)
):
    """
    Fetches an individual PO or GRN document with all its line items and real-time active allocations.
    """
    try:
        clean_doc_type = doc_type.strip().upper()
        clean_doc_no = document_no.strip()

        allocations = db.query(ProcurementAllocation)\
            .filter(
                ProcurementAllocation.status == "Active",
                ProcurementAllocation.allocation_type == clean_doc_type,
                ProcurementAllocation.source_doc_no == clean_doc_no
            ).all()

        alloc_map = {}
        for a in allocations:
            if a.sku not in alloc_map:
                alloc_map[a.sku] = []
            alloc_map[a.sku].append({
                "id": a.id,
                "project_id": a.project_id,
                "project_name": a.project_name,
                "order_id": a.order_id,
                "order_item_id": a.order_item_id,
                "fitting_code": a.fitting_code,
                "allocated_qty": a.allocated_qty,
                "unit_cost": a.unit_cost,
                "allocated_by_name": a.allocated_by_name,
                "allocated_at": a.allocated_at.isoformat() if a.allocated_at else None,
                "notes": a.notes
            })

        lines = []
        vendor_name = "Unknown Supplier"
        transaction_date = None
        order_required_date = None
        reference = None
        customer_name = None
        erp_status = "Open"
        total_value = 0.0
        currency_meta = {"currency_code": "ZAR", "exchange_rate": 1.0, "is_foreign_currency": False}

        if clean_doc_type == "PO":
            rows = db.query(PalladiumPOLine).filter(PalladiumPOLine.document_no == clean_doc_no).all()
            if rows:
                currency_meta = _extract_currency_meta(rows[0])
            for r in rows:
                vendor_name = r.vendor_name or vendor_name
                transaction_date = r.transaction_date.isoformat() if r.transaction_date else transaction_date
                order_required_date = r.order_required_date.isoformat() if r.order_required_date else order_required_date
                reference = r.reference or reference
                customer_name = r.customer_name or customer_name
                erp_status = r.status or erp_status
                total_value += float(r.total_value_excl or 0.0)

                active_allocs = alloc_map.get(r.item_code, [])
                line_allocated = sum(a["allocated_qty"] for a in active_allocs)
                target_qty = float(r.order_qty or 0.0)
                rem_qty = max(0.0, target_qty - line_allocated)

                if line_allocated <= 0:
                    l_status = "NEEDS_ALLOCATION"
                elif line_allocated < target_qty:
                    l_status = "PARTIAL"
                else:
                    l_status = "FULLY_ALLOCATED"

                resolved_line_eta = (r.line_eta or "").strip() if getattr(r, 'line_eta', None) else None
                if not resolved_line_eta and r.order_required_date:
                    resolved_line_eta = r.order_required_date.isoformat().split("T")[0]

                lines.append({
                    "id": f"PO_{r.id}",
                    "line_id": r.id,
                    "doc_type": "PO",
                    "document_no": r.document_no,
                    "vendor_name": r.vendor_name,
                    "item_code": r.item_code,
                    "item_description": r.item_description or "",
                    "item_unit": r.item_unit or "EA",
                    "total_qty": target_qty,
                    "unit_cost": float(r.unit_cost or 0.0) if float(r.unit_cost or 0.0) > 0 else (round(float(r.total_value_excl or 0.0) / target_qty, 2) if target_qty > 0 else 0.0),
                    "total_value": float(r.total_value_excl or 0.0),
                    **_extract_currency_meta(r),
                    "allocated_qty": round(line_allocated, 2),
                    "unallocated_qty": round(rem_qty, 2),
                    "allocation_status": l_status,
                    "order_required_date": r.order_required_date.isoformat().split("T")[0] if r.order_required_date else None,
                    "eta": resolved_line_eta,
                    "reference": r.reference or None,
                    "allocations": active_allocs
                })
        else:
            rows = db.query(PalladiumGRNLine).filter(PalladiumGRNLine.document_no == clean_doc_no).all()
            if rows:
                currency_meta = _extract_currency_meta(rows[0])
            for r in rows:
                vendor_name = r.vendor_name or vendor_name
                transaction_date = r.transaction_date.isoformat() if r.transaction_date else transaction_date
                reference = r.reference or reference
                erp_status = "Received"
                total_value += float(r.line_total_excl or 0.0)

                active_allocs = alloc_map.get(r.item_code, [])
                line_allocated = sum(a["allocated_qty"] for a in active_allocs)
                target_qty = float(r.received_qty or 0.0)
                rem_qty = max(0.0, target_qty - line_allocated)

                if line_allocated <= 0:
                    l_status = "NEEDS_ALLOCATION"
                elif line_allocated < target_qty:
                    l_status = "PARTIAL"
                else:
                    l_status = "FULLY_ALLOCATED"

                lines.append({
                    "id": f"GRN_{r.id}",
                    "line_id": r.id,
                    "doc_type": "GRN",
                    "document_no": r.document_no,
                    "vendor_name": r.vendor_name,
                    "item_code": r.item_code,
                    "item_description": r.item_description or "",
                    "item_unit": r.item_unit or "EA",
                    "total_qty": target_qty,
                    "unit_cost": float(r.unit_cost or 0.0) if float(r.unit_cost or 0.0) > 0 else (round(float(r.line_total_excl or 0.0) / target_qty, 2) if target_qty > 0 else 0.0),
                    "total_value": float(r.line_total_excl or 0.0),
                    **_extract_currency_meta(r),
                    "allocated_qty": round(line_allocated, 2),
                    "unallocated_qty": round(rem_qty, 2),
                    "allocation_status": l_status,
                    "order_required_date": r.order_required_date.isoformat().split("T")[0] if r.order_required_date else None,
                    "eta": r.order_required_date.isoformat().split("T")[0] if r.order_required_date else None,
                    "reference": r.reference or None,
                    "allocations": active_allocs
                })

        allocated_lines = sum(1 for l in lines if l["allocation_status"] == "FULLY_ALLOCATED")
        unallocated_lines = sum(1 for l in lines if l["allocation_status"] == "NEEDS_ALLOCATION")
        total_qty = round(sum(float(l.get("total_qty") or 0.0) for l in lines), 2)
        allocated_qty = round(sum(float(l.get("allocated_qty") or 0.0) for l in lines), 2)
        unallocated_qty = round(sum(float(l.get("unallocated_qty") or 0.0) for l in lines), 2)

        if allocated_lines == len(lines) and len(lines) > 0:
            doc_status = "FULLY_ALLOCATED"
        elif unallocated_lines == len(lines):
            doc_status = "NEEDS_ALLOCATION"
        else:
            doc_status = "PARTIAL"

        # Check document-level issue/archive/internal status
        doc_issue = db.query(AllocationIssue).filter(
            AllocationIssue.module == clean_doc_type,
            AllocationIssue.document_no == clean_doc_no,
            or_(
                AllocationIssue.status == "Open",
                AllocationIssue.reason.in_(["Internal Purchase", "Archived (Legacy Order)"])
            )
        ).first()

        is_internal = bool(doc_issue and doc_issue.reason == "Internal Purchase")
        is_archived = bool(doc_issue and doc_issue.reason == "Archived (Legacy Order)")
        is_flagged_issue = bool(doc_issue and not is_internal and not is_archived)

        return {
            "id": f"{clean_doc_type}_{clean_doc_no}",
            "doc_type": clean_doc_type,
            "document_no": clean_doc_no,
            "vendor_name": vendor_name,
            "transaction_date": transaction_date,
            "order_required_date": order_required_date,
            "reference": reference,
            "customer_name": customer_name,
            "erp_status": erp_status,
            "total_lines": len(lines),
            "total_qty": total_qty,
            "allocated_qty": allocated_qty,
            "unallocated_qty": unallocated_qty,
            "allocated_lines_count": allocated_lines,
            "unallocated_lines_count": unallocated_lines,
            "total_value": round(total_value, 2),
            **currency_meta,
            "allocation_status": doc_status,
            "is_internal": is_internal,
            "is_archived": is_archived,
            "is_flagged_issue": is_flagged_issue,
            "issue_reason": doc_issue.reason if doc_issue else None,
            "issue_notes": doc_issue.notes if doc_issue else None,
            "lines": lines
        }
    except Exception as e:
        logger.error(f"Error fetching document details for {doc_type} {document_no}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.get("/candidate-orders")
@router.get("/candidate-orders")
def get_candidate_orders(
    sku: str = Query(..., description="Item Code / SKU to find candidate orders for"),
    doc_type: Optional[str] = Query("PO", description="Document type: PO or GRN"),
    include_fulfilled: bool = Query(False, description="Whether to include fulfilled orders"),
    project_id: Optional[str] = Query(None, description="Optional target project ID or key to filter candidates"),
    order_id: Optional[str] = Query(None, description="Optional target order ID or po_number to filter candidates"),
    db: Session = Depends(get_db)
):
    """
    Finds active client project orders and fittings in the portal matching the given SKU.
    Resolves project and order even with composite slug order IDs.
    Calculates remaining needed based on doc_type (PO vs GRN).
    Supports optional project_id and order_id filters for direct order targeting.
    """
    try:
        clean_sku = sku.strip()
        if not clean_sku and not order_id and not project_id:
            return {"sku": "", "candidate_count": 0, "candidates": []}

        # 1. Preload projects and orders for quick resolution
        all_projects = {p.id: p for p in db.query(Project).all()}
        proj_by_key = {p.project_key: p for p in all_projects.values() if p.project_key}
        all_orders = db.query(Order).all()
        order_by_id = {o.id: o for o in all_orders}
        order_by_po_number = {str(o.po_number).strip(): o for o in all_orders if o.po_number}
        order_by_quote_slug = {}
        for o in all_orders:
            if o.quote_name:
                slug_key = re.sub(r'[^a-zA-Z0-9]', '', o.quote_name).lower()
                if slug_key:
                    order_by_quote_slug[slug_key] = o

        # 2. Find matching order items by code or one_one_code or description (including stripped supplier prefix)
        query = db.query(OrderItem)

        # Apply order_id filter if explicitly supplied
        if order_id:
            raw_target_oid = str(order_id).strip()
            # Match by numeric ID, PO number, or slug
            matched_target_order = order_by_id.get(int(raw_target_oid)) if raw_target_oid.isdigit() else order_by_po_number.get(raw_target_oid)
            if matched_target_order:
                query = query.filter(OrderItem.order_id.in_([str(matched_target_order.id), matched_target_order.po_number]))
            else:
                query = query.filter(OrderItem.order_id == raw_target_oid)

        # Apply project_id filter if explicitly supplied
        if project_id and not order_id:
            raw_target_pid = str(project_id).strip()
            matched_proj = all_projects.get(int(raw_target_pid)) if raw_target_pid.isdigit() else proj_by_key.get(raw_target_pid)
            if matched_proj:
                p_orders = [o for o in all_orders if o.project_id == matched_proj.id]
                p_oids = [str(o.id) for o in p_orders] + [o.po_number for o in p_orders if o.po_number]
                p_filters = []
                if p_oids:
                    p_filters.append(OrderItem.order_id.in_(p_oids))
                if matched_proj.project_key:
                    p_filters.append(OrderItem.order_id.ilike(f"{matched_proj.project_key}%"))
                if p_filters:
                    query = query.filter(or_(*p_filters))

        if clean_sku:
            stripped_sku = strip_sku_prefix(clean_sku)
            sku_filters = [
                OrderItem.code.ilike(f"%{clean_sku}%"),
                OrderItem.one_one_code.ilike(f"%{clean_sku}%"),
                OrderItem.description.ilike(f"%{clean_sku}%")
            ]
            if stripped_sku and stripped_sku.upper() != clean_sku.upper():
                sku_filters.extend([
                    OrderItem.code.ilike(f"%{stripped_sku}%"),
                    OrderItem.one_one_code.ilike(f"%{stripped_sku}%"),
                    OrderItem.description.ilike(f"%{stripped_sku}%")
                ])
            query = query.filter(or_(*sku_filters))

        order_items = query.all()

        norm_doc_type = (doc_type or "PO").upper().strip()

        candidates = []
        for it in order_items:
            # Skip obsolete manual credit entries
            if it.is_credit or (it.id and str(it.id).startswith("C-")) or (it.qty is not None and it.qty < 0):
                continue

            matched_order = None
            matched_proj = None

            raw_oid = str(it.order_id or "").strip()

            # Check direct integer order ID
            if raw_oid.isdigit() and int(raw_oid) in order_by_id:
                matched_order = order_by_id[int(raw_oid)]
                matched_proj = all_projects.get(matched_order.project_id)

            # Check exact match on po_number
            if not matched_order and raw_oid in order_by_po_number:
                matched_order = order_by_po_number[raw_oid]
                matched_proj = all_projects.get(matched_order.project_id)

            # Check normalized quote_name match
            if not matched_order and raw_oid:
                norm_oid = re.sub(r'[^a-zA-Z0-9]', '', raw_oid).lower()
                if norm_oid in order_by_quote_slug:
                    matched_order = order_by_quote_slug[norm_oid]
                    matched_proj = all_projects.get(matched_order.project_id)

            # Check by project_key / slug
            if not matched_order and raw_oid:
                parts = raw_oid.split('--')
                proj_prefix = parts[0] if parts else ''
                clean_proj_prefix = re.sub(r'[^a-zA-Z0-9]', '', proj_prefix).lower()
                
                if proj_prefix in proj_by_key:
                    matched_proj = proj_by_key[proj_prefix]
                else:
                    for p in all_projects.values():
                        if p.project_key:
                            clean_pk = re.sub(r'[^a-zA-Z0-9]', '', p.project_key).lower()
                            if clean_pk and (clean_pk == clean_proj_prefix or clean_pk in norm_oid or clean_proj_prefix in clean_pk):
                                matched_proj = p
                                break

                if matched_proj:
                    proj_orders = [o for o in all_orders if o.project_id == matched_proj.id]
                    if len(parts) > 1:
                        target_slug = re.sub(r'[^a-zA-Z0-9]', '', parts[1]).lower()
                        for o in proj_orders:
                            o_slug = re.sub(r'[^a-zA-Z0-9]', '', o.quote_name or o.po_number or '').lower()
                            if target_slug and (target_slug in o_slug or o_slug in target_slug):
                                matched_order = o
                                break
                    if not matched_order and proj_orders:
                        matched_order = proj_orders[0]

            req_qty = int(it.qty or 0)
            po_ordered = int(it.po_qty_ordered or 0)
            received = int(it.received_qty or 0)

            # Calculate remaining needed depending on doc_type (PO vs GRN)
            if norm_doc_type == "GRN":
                rem = max(0, req_qty - received)
            else:
                rem = max(0, req_qty - po_ordered)

            # If not including fulfilled orders, skip items with 0 remaining needed
            if not include_fulfilled and rem <= 0:
                continue

            candidates.append({
                "order_item_id": it.id,
                "order_id": matched_order.id if matched_order else None,
                "order_title": matched_order.quote_name if matched_order else (it.order_id or "General Order"),
                "project_id": matched_proj.id if matched_proj else (matched_order.project_id if matched_order else 1),
                "project_name": matched_proj.name if matched_proj else (matched_order.client_name if matched_order else "Active Project"),
                "fitting_code": it.code or it.one_one_code or clean_sku,
                "one_one_code": it.one_one_code,
                "description": it.description,
                "area": it.area or it.floor or "General",
                "requested_qty": req_qty,
                "po_qty_ordered": po_ordered,
                "received_qty": received,
                "remaining_needed": rem,
                "current_po_ref": it.po_ref,
                "doc_type": norm_doc_type,
                "unit_cost": float(it.unit_cost or 0.0),
                "unit_retail": float(it.unit_retail or 0.0)
            })

        # Sort candidates: items still needing stock first, then by project name
        candidates.sort(key=lambda x: (0 if x["remaining_needed"] > 0 else 1, x["project_name"]))

        return {
            "sku": clean_sku,
            "doc_type": norm_doc_type,
            "include_fulfilled": include_fulfilled,
            "candidate_count": len(candidates),
            "candidates": candidates
        }
    except Exception as e:
        logger.error(f"Error fetching candidate orders for SKU {sku}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/allocate")
@router.post("/allocate")
def allocate_procurement_item(
    payload: Dict[str, Any],
    db: Session = Depends(get_db)
):
    """
    Allocates a quantity from a Palladium PO or GRN line to a Project Order Item.
    Auto-matches Project and OrderItem even if only project key/name is provided.
    Preserves Palladium ERP transaction date as po_date, vendor_name, and staff-specified ETA.
    """
    try:
        allocation_type = str(payload.get("allocation_type") or "PO").upper()
        source_doc_no = str(payload.get("source_doc_no") or "").strip()
        sku = str(payload.get("sku") or "").strip()
        project_id_input = payload.get("project_id")
        project_name = payload.get("project_name")
        order_id = payload.get("order_id")
        order_item_id = payload.get("order_item_id")
        fitting_code = payload.get("fitting_code")
        allocated_qty = float(payload.get("allocated_qty") or 0.0)
        unit_cost = float(payload.get("unit_cost") or 0.0)
        vendor_name = payload.get("vendor_name")
        doc_date = payload.get("doc_date") or payload.get("transaction_date")
        eta = payload.get("eta") or payload.get("po_eta")
        allocated_by = payload.get("allocated_by_name") or "Staff"
        notes = payload.get("notes")

        if not source_doc_no or not sku or not project_id_input or allocated_qty <= 0:
            raise HTTPException(status_code=400, detail="Missing required allocation parameters (source_doc_no, sku, project_id, allocated_qty > 0).")

        # Resolve vendor name from Palladium if missing
        if not vendor_name:
            if allocation_type == "PO":
                pal_po = db.query(PalladiumPOLine).filter(PalladiumPOLine.document_no == source_doc_no).first()
                if pal_po and pal_po.vendor_name:
                    vendor_name = pal_po.vendor_name
            elif allocation_type == "GRN":
                pal_grn = db.query(PalladiumGRNLine).filter(PalladiumGRNLine.document_no == source_doc_no).first()
                if pal_grn and pal_grn.vendor_name:
                    vendor_name = pal_grn.vendor_name

        # 1. Resolve Project Entity
        proj = None
        if str(project_id_input).isdigit():
            proj = db.query(Project).filter(Project.id == int(project_id_input)).first()
        if not proj:
            proj = db.query(Project).filter(Project.project_key == str(project_id_input)).first()
        if not proj and project_name:
            proj = db.query(Project).filter(Project.name.ilike(f"%{project_name}%")).first()

        real_proj_id = proj.id if proj else (int(project_id_input) if str(project_id_input).isdigit() else 1)
        real_proj_name = proj.name if proj else (project_name or f"Project #{real_proj_id}")

        # 2. Auto-match OrderItem
        matched_item = None
        target_ord = None
        if order_id:
            raw_ord_str = str(order_id).strip()
            if raw_ord_str.isdigit():
                target_ord = db.query(Order).filter(Order.id == int(raw_ord_str)).first()
            if not target_ord:
                target_ord = db.query(Order).filter(Order.po_number == raw_ord_str).first()
            if not target_ord and raw_ord_str:
                norm_ord_slug = re.sub(r'[^a-zA-Z0-9]', '', raw_ord_str).lower()
                all_ords_for_proj = db.query(Order).filter(Order.project_id == real_proj_id).all() if real_proj_id else db.query(Order).all()
                for o in all_ords_for_proj:
                    o_slug = re.sub(r'[^a-zA-Z0-9]', '', o.quote_name or o.po_number or '').lower()
                    if norm_ord_slug and (norm_ord_slug in o_slug or o_slug in norm_ord_slug):
                        target_ord = o
                        break

        if order_item_id:
            matched_item = db.query(OrderItem).filter(OrderItem.id == str(order_item_id)).first()
        elif target_ord:
            proj_items = db.query(OrderItem).filter(OrderItem.order_id.in_([target_ord.po_number, str(target_ord.id)])).all()
            matched_item = find_best_item_match(proj_items, sku)
        elif proj:
            proj_items = db.query(OrderItem).filter(
                or_(
                    OrderItem.order_id.ilike(f"{proj.project_key}%"),
                    OrderItem.order_id.in_([str(o.id) for o in db.query(Order).filter(Order.project_id == real_proj_id).all()])
                )
            ).all()
            matched_item = find_best_item_match(proj_items, sku)

        # Fallback cross-project SKU match removed: items must never cross projects or auto-create lines

        # Resolve order DB ID safely without crashing on string PO numbers
        resolved_order_db_id = None
        if order_id:
            if str(order_id).isdigit():
                resolved_order_db_id = int(order_id)
            else:
                ord_match = db.query(Order).filter(Order.po_number == str(order_id)).first()
                if ord_match:
                    resolved_order_db_id = ord_match.id

        if matched_item and not resolved_order_db_id:
            if matched_item.order_id:
                if str(matched_item.order_id).isdigit():
                    resolved_order_db_id = int(matched_item.order_id)
                else:
                    ord_match = db.query(Order).filter(Order.po_number == str(matched_item.order_id)).first()
                    if ord_match:
                        resolved_order_db_id = ord_match.id

        # 3. Create allocation record
        alloc = ProcurementAllocation(
            allocation_type=allocation_type,
            source_doc_no=source_doc_no,
            sku=sku,
            project_id=real_proj_id,
            project_name=real_proj_name,
            order_id=resolved_order_db_id,
            order_item_id=str(matched_item.id) if matched_item else (str(order_item_id) if order_item_id else None),
            fitting_code=fitting_code or (matched_item.code if matched_item else sku),
            allocated_qty=allocated_qty,
            unit_cost=unit_cost,
            vendor_name=vendor_name,
            doc_date=str(doc_date) if doc_date else None,
            eta=str(eta) if eta else None,
            allocated_by_name=allocated_by,
            allocated_at=datetime.now(timezone.utc),
            status="Active",
            notes=notes
        )
        db.add(alloc)
        db.flush()

        # 4. Update OrderItem if matched
        if matched_item:
            if vendor_name and not matched_item.po_supplier:
                matched_item.po_supplier = vendor_name
            recalc_order_item_procurement(db, matched_item)

        db.commit()
        logger.info(f"Allocated {allocated_qty} of {sku} from {source_doc_no} to {real_proj_name} (Order #{order_id}).")

        return {
            "status": "success",
            "message": f"Successfully allocated {allocated_qty} units from {source_doc_no} to {real_proj_name}.",
            "allocation_id": alloc.id
        }
    except Exception as e:
        db.rollback()
        logger.error(f"Error creating procurement allocation: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/batch-allocate")
@router.post("/batch-allocate")
def batch_allocate_procurement_items(
    payload: Dict[str, Any],
    db: Session = Depends(get_db)
):
    """
    Allocates multiple items from a PO or GRN to a single Project & Order in one transaction.
    Auto-matches SKUs to Project OrderItems and updates quantities, vendor_name, doc_date, and ETA in real time.
    """
    try:
        allocation_type = str(payload.get("allocation_type") or "PO").upper()
        source_doc_no = str(payload.get("source_doc_no") or "").strip()
        project_id_input = payload.get("project_id")
        project_name = payload.get("project_name")
        order_id = payload.get("order_id")
        vendor_name = payload.get("vendor_name")
        doc_date = payload.get("doc_date") or payload.get("transaction_date")
        eta = payload.get("eta") or payload.get("po_eta")
        allocated_by = payload.get("allocated_by_name") or "Staff"
        notes = payload.get("notes") or "Batch allocation"
        items = payload.get("items") or []

        if not source_doc_no or not project_id_input or not items:
            raise HTTPException(status_code=400, detail="Missing source_doc_no, project_id, or items list.")

        # Resolve vendor name from Palladium if missing
        if not vendor_name:
            if allocation_type == "PO":
                pal_po = db.query(PalladiumPOLine).filter(PalladiumPOLine.document_no == source_doc_no).first()
                if pal_po and pal_po.vendor_name:
                    vendor_name = pal_po.vendor_name
            elif allocation_type == "GRN":
                pal_grn = db.query(PalladiumGRNLine).filter(PalladiumGRNLine.document_no == source_doc_no).first()
                if pal_grn and pal_grn.vendor_name:
                    vendor_name = pal_grn.vendor_name

        # 1. Resolve Project Entity
        proj = None
        if str(project_id_input).isdigit():
            proj = db.query(Project).filter(Project.id == int(project_id_input)).first()
        if not proj:
            proj = db.query(Project).filter(Project.project_key == str(project_id_input)).first()
        if not proj and project_name:
            proj = db.query(Project).filter(Project.name.ilike(f"%{project_name}%")).first()

        real_proj_id = proj.id if proj else (int(project_id_input) if str(project_id_input).isdigit() else 1)
        real_proj_name = proj.name if proj else (project_name or f"Project #{real_proj_id}")

        # Preload project or order items for fast SKU auto-matching
        proj_items = []
        target_ord_obj = None
        if order_id:
            raw_b_ord = str(order_id).strip()
            if raw_b_ord.isdigit():
                target_ord_obj = db.query(Order).filter(Order.id == int(raw_b_ord)).first()
            if not target_ord_obj:
                target_ord_obj = db.query(Order).filter(Order.po_number == raw_b_ord).first()
            if not target_ord_obj and raw_b_ord:
                norm_b_slug = re.sub(r'[^a-zA-Z0-9]', '', raw_b_ord).lower()
                all_ords_for_proj = db.query(Order).filter(Order.project_id == real_proj_id).all() if real_proj_id else db.query(Order).all()
                for o in all_ords_for_proj:
                    o_slug = re.sub(r'[^a-zA-Z0-9]', '', o.quote_name or o.po_number or '').lower()
                    if norm_b_slug and (norm_b_slug in o_slug or o_slug in norm_b_slug):
                        target_ord_obj = o
                        break

        if target_ord_obj:
            proj_items = db.query(OrderItem).filter(OrderItem.order_id.in_([target_ord_obj.po_number, str(target_ord_obj.id)])).all()
        elif proj:
            proj_items = db.query(OrderItem).filter(
                or_(
                    OrderItem.order_id.ilike(f"{proj.project_key}%"),
                    OrderItem.order_id.in_([str(o.id) for o in db.query(Order).filter(Order.project_id == real_proj_id).all()])
                )
            ).all()

        count_allocated = 0
        for it in items:
            sku = str(it.get("sku") or "").strip()
            allocated_qty = float(it.get("allocated_qty") or 0.0)
            unit_cost = float(it.get("unit_cost") or 0.0)
            order_item_id = it.get("order_item_id")
            fitting_code = it.get("fitting_code") or sku
            is_service = bool(it.get("is_service"))
            ignore = bool(it.get("ignore"))

            if ignore or not sku or allocated_qty <= 0:
                continue

            # Auto-match OrderItem in project / order
            matched_item = None
            if not is_service:
                if order_item_id:
                    matched_item = db.query(OrderItem).filter(OrderItem.id == str(order_item_id)).first()
                elif proj_items:
                    matched_item = find_best_item_match(proj_items, sku)

            # Strict scope: never cross-match to other projects or create orphan lines
            item_proj_id = real_proj_id
            item_proj_name = real_proj_name

            # Resolve order DB ID safely without crashing or bleeding into other orders
            resolved_order_db_id = target_ord_obj.id if target_ord_obj else None
            if matched_item and not resolved_order_db_id:
                if matched_item.order_id:
                    if str(matched_item.order_id).isdigit():
                        resolved_order_db_id = int(matched_item.order_id)
                    else:
                        ord_match = db.query(Order).filter(Order.po_number == str(matched_item.order_id)).first()
                        if ord_match:
                            resolved_order_db_id = ord_match.id

            alloc = ProcurementAllocation(
                allocation_type=allocation_type,
                source_doc_no=source_doc_no,
                sku=sku,
                project_id=item_proj_id,
                project_name=item_proj_name,
                order_id=resolved_order_db_id,
                order_item_id=str(matched_item.id) if matched_item else None,
                fitting_code=fitting_code or (matched_item.code if matched_item else ("Service / Fee" if is_service else sku)),
                allocated_qty=allocated_qty,
                unit_cost=unit_cost,
                vendor_name=vendor_name,
                doc_date=str(doc_date) if doc_date else None,
                eta=str(eta) if eta else None,
                allocated_by_name=allocated_by,
                allocated_at=datetime.now(timezone.utc),
                status="Active",
                notes=notes
            )
            db.add(alloc)
            db.flush()

            if matched_item:
                if vendor_name and not matched_item.po_supplier:
                    matched_item.po_supplier = vendor_name
                recalc_order_item_procurement(db, matched_item)

            count_allocated += 1

        db.commit()
        logger.info(f"Batch allocated {count_allocated} items from {source_doc_no} to {real_proj_name}.")

        return {
            "status": "success",
            "message": f"Successfully allocated {count_allocated} items from {source_doc_no} to {real_proj_name}.",
            "count": count_allocated
        }
    except Exception as e:
        db.rollback()
        logger.error(f"Error in batch procurement allocation: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


def recalc_order_item_procurement(db: Session, item: OrderItem):
    """
    Authoritative recalculation of OrderItem procurement fields (po_qty_ordered, received_qty,
    po_ref, po_date, po_supplier, po_eta, eta, received_date, purchase_history, receiving_history)
    strictly from active ProcurementAllocation rows in Cloud SQL.
    """
    if not item:
        return

    # 1. Fetch active allocations matching this order item directly by id
    active_allocs = db.query(ProcurementAllocation).filter(
        ProcurementAllocation.order_item_id == str(item.id),
        ProcurementAllocation.status == "Active",
        ProcurementAllocation.allocation_type.in_(["PO", "GRN"])
    ).all()

    # 2. If no direct allocation by order_item_id, fallback to matching unlinked allocations by order_id and SKU
    if not active_allocs and item.order_id and (item.code or item.one_one_code):
        sku_filter = or_(
            ProcurementAllocation.sku == item.code,
            ProcurementAllocation.sku == item.one_one_code
        )
        if str(item.order_id).isdigit():
            active_allocs = db.query(ProcurementAllocation).filter(
                ProcurementAllocation.allocation_type.in_(["PO", "GRN"]),
                ProcurementAllocation.order_item_id.is_(None),
                ProcurementAllocation.order_id == int(item.order_id),
                sku_filter,
                ProcurementAllocation.status == "Active"
            ).all()
        else:
            order_prefix = str(item.order_id).split('--')[0] if '--' in str(item.order_id) else str(item.order_id)
            matched_proj = db.query(Project).filter(
                (Project.project_key == order_prefix) | (Project.name == order_prefix)
            ).first()
            if matched_proj:
                active_allocs = db.query(ProcurementAllocation).filter(
                    ProcurementAllocation.allocation_type.in_(["PO", "GRN"]),
                    ProcurementAllocation.order_item_id.is_(None),
                    ProcurementAllocation.project_id == matched_proj.id,
                    sku_filter,
                    ProcurementAllocation.status == "Active"
                ).all()

    # Deduplicate allocations
    unique_po_allocs = []
    unique_grn_allocs = []
    seen_po = set()
    seen_grn = set()

    for a in active_allocs:
        dedup_key = (a.source_doc_no, a.source_line_id) if a.source_line_id is not None else (a.source_doc_no, a.sku, round(float(a.allocated_qty or 0.0), 4))
        if a.allocation_type == "PO":
            if dedup_key in seen_po:
                a.status = "Cancelled"
                continue
            seen_po.add(dedup_key)
            unique_po_allocs.append(a)
        elif a.allocation_type == "GRN":
            if dedup_key in seen_grn:
                a.status = "Cancelled"
                continue
            seen_grn.add(dedup_key)
            unique_grn_allocs.append(a)

    # Recalculate PO fields
    new_p_hist = []
    total_po_qty = 0.0
    po_refs = set()
    po_dates = []
    po_etas = []
    po_suppliers = []

    for a in unique_po_allocs:
        qty_val = float(a.allocated_qty or 0.0)
        cost_val = float(a.unit_cost or 0.0)
        total_po_qty += qty_val
        if a.source_doc_no:
            po_refs.add(str(a.source_doc_no))
        if a.doc_date:
            po_dates.append(str(a.doc_date).split("T")[0])
        eta_val = None
        if a.eta:
            eta_val = str(a.eta).strip().split("T")[0]
        elif a.notes and "ETA:" in a.notes:
            try:
                eta_val = a.notes.split("ETA:")[1].strip().split()[0]
            except Exception:
                pass
        if eta_val:
            po_etas.append(eta_val)

        new_p_hist.append({
            "allocation_id": a.id,
            "id": a.source_doc_no,
            "ref": a.source_doc_no,
            "qty": qty_val,
            "cost": cost_val,
            "supplier": getattr(a, 'supplier_name', None) or (item.po_supplier or "Supplier"),
            "date": str(a.doc_date).split("T")[0] if a.doc_date else (str(a.allocated_at).split("T")[0] if a.allocated_at else None),
            "eta": eta_val or item.po_eta,
            "by": a.allocated_by_name or "Staff",
            "type": "PO"
        })

    item.purchase_history = new_p_hist
    item.po_qty_ordered = int(round(total_po_qty))
    item.po_ref = "; ".join(sorted(po_refs)) if po_refs else None
    item.po_date = max(po_dates) if po_dates else None
    item.po_eta = max(po_etas) if po_etas else item.po_eta
    item.eta = item.po_eta

    # Recalculate GRN fields
    new_r_hist = []
    total_grn_qty = 0.0
    grn_refs = set()
    grn_dates = []

    for a in unique_grn_allocs:
        qty_val = float(a.allocated_qty or 0.0)
        total_grn_qty += qty_val
        if a.source_doc_no:
            grn_refs.add(str(a.source_doc_no))
        if a.doc_date:
            grn_dates.append(str(a.doc_date).split("T")[0])

        new_r_hist.append({
            "allocation_id": a.id,
            "id": a.source_doc_no,
            "ref": a.source_doc_no,
            "qty": qty_val,
            "supplier": getattr(a, 'supplier_name', None) or (item.po_supplier or "Supplier"),
            "date": str(a.doc_date).split("T")[0] if a.doc_date else (str(a.allocated_at).split("T")[0] if a.allocated_at else None),
            "by": a.allocated_by_name or "Staff",
            "type": "GRN"
        })

    item.receiving_history = new_r_hist
    item.received_qty = int(round(total_grn_qty))
    if grn_refs and hasattr(item, 'grn_ref'):
        item.grn_ref = "; ".join(sorted(grn_refs))
    item.received_date = max(grn_dates) if grn_dates else None
    if getattr(item, "revision_status", "Active") == "SwappedCredit":
        settled_dn = sum(abs(float(a.allocated_qty or 0.0)) for a in unique_grn_allocs)
        if settled_dn >= abs(float(item.qty or 0.0)) > 0:
            item.stock_status = "Credited (Settled)"


def revert_order_item_for_cancelled_allocations(db: Session, item: OrderItem, cancelled_alloc_ids: set, cancelled_docs: set):
    """
    Safely removes cancelled allocations from OrderItem purchase_history / receiving_history
    and recalculates po_qty_ordered, po_ref, dates, and ETAs using authoritative active allocations.
    """
    if not item:
        return
    recalc_order_item_procurement(db, item)


def clean_string_tokens(s: Optional[str]) -> List[str]:
    if not s:
        return []
    cleaned = re.sub(r'[^a-zA-Z0-9\s]', ' ', str(s)).lower()
    stop_words = {"house", "project", "phase", "lighting", "interior", "exterior", "quote", "the", "and", "section", "lights", "general"}
    return [w for w in cleaned.split() if len(w) >= 2 and w not in stop_words]


def match_po_reference_to_project(reference: Optional[str], projects: List[Project]) -> Optional[Dict[str, Any]]:
    if not reference or not projects:
        return None
    ref_clean = reference.strip().lower()
    ref_norm = re.sub(r'[^a-z0-9]', '', ref_clean)
    ref_tokens = set(clean_string_tokens(reference))

    best_match = None
    best_score = 0
    match_reason = ""

    for proj in projects:
        p_name = (proj.name or "").strip().lower()
        p_key = (proj.project_key or "").strip().lower()
        p_name_norm = re.sub(r'[^a-z0-9]', '', p_name)
        p_key_norm = re.sub(r'[^a-z0-9]', '', p_key)

        score = 0
        reason = ""

        # Exact match
        if p_name_norm and p_name_norm == ref_norm:
            score = 100
            reason = f"Exact project name match '{proj.name}'"
        elif p_name_norm and len(p_name_norm) >= 4 and p_name_norm in ref_norm:
            score = 95
            reason = f"Project name '{proj.name}' in reference"
        elif p_key_norm and len(p_key_norm) >= 4 and p_key_norm in ref_norm:
            score = 90
            reason = f"Project key '{proj.project_key}' in reference"
        else:
            p_tokens = set(clean_string_tokens(proj.name))
            if p_tokens and p_tokens.issubset(ref_tokens):
                score = 85
                reason = f"Project tokens {p_tokens} match PO reference"
            elif p_tokens and (p_tokens & ref_tokens):
                common = p_tokens & ref_tokens
                meaningful = [t for t in common if len(t) >= 4]
                if len(meaningful) >= 1 or len(common) >= 2:
                    score = 65 + len(meaningful) * 10
                    reason = f"Keywords {common} match PO reference"

        if score > best_score:
            best_score = score
            best_match = proj
            match_reason = reason

    if best_match and best_score >= 65:
        return {
            "project": best_match,
            "confidence": "HIGH" if best_score >= 85 else "MEDIUM",
            "score": best_score,
            "reason": match_reason
        }
    return None


@public_router.post("/batch-unallocate")
@router.post("/batch-unallocate")
def batch_unallocate_procurement_items(
    payload: Dict[str, Any],
    db: Session = Depends(get_db)
):
    """
    Cancels multiple active procurement allocations in bulk by:
    - allocation_ids: list of int allocation IDs
    - document_no: string document number (cancels all active allocations for the document)
    - skus: optional list of string SKUs to filter within the document_no
    Recalculates and restores all affected OrderItem records accurately.
    """
    try:
        allocation_ids = payload.get("allocation_ids") or []
        document_no = payload.get("document_no")
        skus = payload.get("skus") or []
        allocation_type = payload.get("allocation_type")

        query = db.query(ProcurementAllocation).filter(
            ProcurementAllocation.status == "Active"
        )
        if allocation_type:
            query = query.filter(ProcurementAllocation.allocation_type == str(allocation_type).strip().upper())

        if allocation_ids:
            clean_ids = [int(i) for i in allocation_ids if str(i).isdigit()]
            if clean_ids:
                query = query.filter(ProcurementAllocation.id.in_(clean_ids))
            else:
                raise HTTPException(status_code=400, detail="Invalid allocation_ids list.")
        elif document_no:
            query = query.filter(ProcurementAllocation.source_doc_no == str(document_no).strip())
            if skus:
                clean_skus = [str(s).strip().upper() for s in skus if s]
                query = query.filter(func.upper(ProcurementAllocation.sku).in_(clean_skus))
        else:
            raise HTTPException(status_code=400, detail="Missing allocation_ids or document_no.")

        allocs_to_cancel = query.all()
        if not allocs_to_cancel:
            return {"status": "success", "message": "No active allocations found to unallocate.", "count": 0}

        cancelled_ids = set()
        cancelled_docs = set()
        affected_item_ids = set()
        affected_skus = set()

        for alloc in allocs_to_cancel:
            alloc.status = "Cancelled"
            cancelled_ids.add(alloc.id)
            if alloc.source_doc_no:
                cancelled_docs.add(str(alloc.source_doc_no).strip())
            if alloc.order_item_id:
                affected_item_ids.add(str(alloc.order_item_id))
            if alloc.sku:
                affected_skus.add(alloc.sku.strip().upper())

        # Collect affected OrderItem records
        affected_items = []
        if affected_item_ids:
            affected_items = db.query(OrderItem).filter(OrderItem.id.in_(list(affected_item_ids))).all()

        if affected_skus:
            cand_items = db.query(OrderItem).filter(
                or_(
                    OrderItem.code.in_(list(affected_skus)),
                    OrderItem.one_one_code.in_(list(affected_skus))
                )
            ).all()
            for ci in cand_items:
                if ci not in affected_items:
                    affected_items.append(ci)

        for it in affected_items:
            revert_order_item_for_cancelled_allocations(db, it, cancelled_ids, cancelled_docs)

        db.commit()
        count = len(allocs_to_cancel)
        logger.info(f"Bulk unallocated {count} procurement allocations.")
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
        logger.error(f"Error in batch procurement unallocation: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/unallocate")
@router.post("/unallocate")
def unallocate_procurement_item(
    payload: Dict[str, Any],
    db: Session = Depends(get_db)
):
    """
    Cancels a single or batch allocation, releasing quantity back to unallocated pool.
    """
    allocation_ids = payload.get("allocation_ids")
    document_no = payload.get("document_no")
    allocation_id = payload.get("allocation_id")

    if allocation_ids or (document_no and not allocation_id):
        return batch_unallocate_procurement_items(payload, db)

    if not allocation_id:
        raise HTTPException(status_code=400, detail="Missing allocation_id.")

    return batch_unallocate_procurement_items({"allocation_ids": [allocation_id]}, db)

# Include split procurement workflow routes
from routes.procurement_workflows import router as workflows_router, public_router as workflows_public_router
router.include_router(workflows_router)
public_router.include_router(workflows_public_router)
