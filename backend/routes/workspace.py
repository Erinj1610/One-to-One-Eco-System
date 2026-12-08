from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Body, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from database.cloud_sql import get_db
from models.orm_models import (
    Client, DesignFee, Invoice, Lead, Order, OrderItem,
    PalladiumGRNLine, PalladiumPOLine, Payment, ProcurementAllocation, Project
)

router = APIRouter()


def _parse_date(val: Optional[str]) -> Optional[datetime]:
    if not val:
        return None
    s = str(val).strip()
    if not s or s in ("—", "-", "TBD", "TBC"):
        return None
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%Y/%m/%d", "%d-%m-%Y"):
        try:
            return datetime.strptime(s[:10], fmt)
        except ValueError:
            continue
    try:
        return datetime.fromisoformat(s.replace("Z", ""))
    except ValueError:
        return None


def _period_bounds(period: str):
    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    p = (period or "month").lower()
    if p == "week":
        start = today - timedelta(days=today.weekday())
        end = start + timedelta(days=6)
    elif p == "next_4_weeks":
        start = today
        end = today + timedelta(days=28)
    elif p == "all":
        return None, None, today
    else:  # month
        start = today.replace(day=1)
        if start.month == 12:
            end = start.replace(year=start.year + 1, month=1, day=1) - timedelta(days=1)
        else:
            end = start.replace(month=start.month + 1, day=1) - timedelta(days=1)
    return start, end, today


def _in_bounds(dt: Optional[datetime], start: Optional[datetime], end: Optional[datetime]) -> bool:
    if start is None or end is None:
        return True
    if dt is None:
        return False
    return start <= dt.replace(hour=0, minute=0, second=0, microsecond=0) <= end


@router.post("/orders/{po_number}/stock-checked")
def mark_order_stock_checked(
    po_number: str,
    payload: Dict[str, Any] = Body(default={}),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.po_number == po_number).first()
    if not order:
        raise HTTPException(status_code=404, detail=f"Order {po_number} not found")

    checked = payload.get("stock_checked", True)
    now_iso = datetime.utcnow().isoformat() + "Z"
    order.stock_checked = bool(checked)
    order.stock_checked_by = payload.get("checked_by") or "Team" if checked else None
    order.stock_checked_at = now_iso if checked else None
    db.commit()
    db.refresh(order)
    return {
        "po_number": order.po_number,
        "stock_checked": bool(order.stock_checked),
        "stock_checked_by": order.stock_checked_by,
        "stock_checked_at": order.stock_checked_at,
    }


@router.get("/process-hub")
def get_process_hub(
    period: str = Query("month", description="week | month | next_4_weeks | all"),
    db: Session = Depends(get_db),
):
    p_start, p_end, today = _period_bounds(period)
    today_str = today.strftime("%Y-%m-%d")

    projects_by_id = {p.id: p for p in db.query(Project).all()}
    projects_by_key = {p.project_key: p for p in projects_by_id.values() if p.project_key}
    clients_by_id = {c.id: c for c in db.query(Client).all()}

    leads = db.query(Lead).all()
    design_fees = db.query(DesignFee).all()
    orders = db.query(Order).all()
    order_items = db.query(OrderItem).all()
    invoices = db.query(Invoice).all()
    payments = db.query(Payment).all()
    po_lines = db.query(PalladiumPOLine).all()
    grn_lines = db.query(PalladiumGRNLine).all()
    allocations = db.query(ProcurementAllocation).all()

    items_by_order: Dict[str, List[Dict[str, Any]]] = {}
    for it in order_items:
        qty = float(it.qty or 0.0)
        unit_retail = float(it.unit_retail or it.unit_trade or 0.0)
        stock_avail = float(getattr(it, "stock_available", 0.0) or 0.0)
        po_ord = float(it.po_qty_ordered or 0.0)
        rec_qty = float(it.received_qty or 0.0)
        eta_str = it.po_eta or it.eta or ""
        eta_dt = _parse_date(eta_str)
        needed = max(0.0, qty - stock_avail)

        if needed <= 0 or rec_qty >= needed:
            eta_state = "RECEIVED"
        elif eta_dt and eta_dt < today:
            eta_state = "PAST_ETA"
        elif eta_dt:
            eta_state = "EXPECTED"
        else:
            eta_state = "NO_ETA"

        items_by_order.setdefault(it.order_id or "", []).append({
            "id": it.id,
            "code": it.code or "",
            "one_one_code": it.one_one_code or "",
            "description": it.description or "",
            "qty": qty,
            "unit_retail": round(unit_retail, 2),
            "line_total": round(qty * unit_retail, 2),
            "stock_status": it.stock_status or "—",
            "stock_available": stock_avail,
            "po_ref": it.po_ref or "",
            "supplier": it.po_supplier or it.supplier or "",
            "po_qty_ordered": po_ord,
            "received_qty": rec_qty,
            "eta": eta_str,
            "eta_state": eta_state,
        })

    def _proj_name(o: Order) -> str:
        if o.project_id and o.project_id in projects_by_id:
            return projects_by_id[o.project_id].name
        if o.project_key and o.project_key in projects_by_key:
            return projects_by_key[o.project_key].name
        return o.project_full_name or o.project_key or "—"

    # ── STAGE 1: PIPELINE (Leads, Pending/Draft Design Fees, Pending/Draft Orders, PF Sent) ──
    open_leads = []
    converted_in_period_val = 0.0
    expected_leads_val = 0.0
    for ld in leads:
        st = (ld.pipeline_status or "Enquiry")
        est_val = float(ld.value or 0.0) + float(ld.design_fee_value or 0.0)
        if st in ("Converted", "Won"):
            conv_dt = _parse_date(ld.converted_at)
            if _in_bounds(conv_dt, p_start, p_end):
                converted_in_period_val += est_val
            continue
        if st == "Lost":
            continue
        exp_dt = _parse_date(ld.expected_close_date)
        if _in_bounds(exp_dt, p_start, p_end):
            expected_leads_val += est_val
        c_name = clients_by_id[ld.client_id].name if (ld.client_id and ld.client_id in clients_by_id) else (ld.prospect_company or ld.prospect_name or "Prospect")
        open_leads.append({
            "id": ld.id,
            "title": ld.title,
            "client": c_name,
            "pm": ld.owner_name or "—",
            "stage": st,
            "expected_close_date": ld.expected_close_date or "—",
            "value": round(est_val, 2),
        })

    pending_design_fees = []
    for df in design_fees:
        if getattr(df, "is_lead", False):
            continue
        st_low = (df.status or "Draft").lower()
        if st_low in ("approved", "cancelled", "complete"):
            continue
        p_name = projects_by_id[df.project_id].name if (df.project_id and df.project_id in projects_by_id) else (df.project_key or "—")
        pending_design_fees.append({
            "id": df.id,
            "fee_ref": df.fee_ref,
            "name": df.name,
            "project_name": p_name,
            "project_key": df.project_key or "",
            "status": df.status or "Draft",
            "creation_date": df.creation_date or "—",
            "fee_value": round(float(df.fee_value or 0.0), 2),
            "outstanding": round(float(df.outstanding or 0.0), 2),
        })

    pending_orders = []
    pf_sent_orders = []
    for o in orders:
        if getattr(o, "is_lead", False) or getattr(o, "is_sub_order", False):
            continue
        st_low = (o.status or "Pending").lower()
        if st_low not in ("pending", "draft"):
            continue
        o_items = items_by_order.get(o.po_number or "", [])
        row = {
            "id": o.id,
            "po_number": o.po_number or f"ORD-{o.id}",
            "quote_name": o.quote_name or "General Spec",
            "project_name": _proj_name(o),
            "project_key": o.project_key or "",
            "client": o.client_name or o.client or "—",
            "pm": o.pm_name or "—",
            "status": o.status or "Pending",
            "pf_number": o.pf_number or "",
            "expected_deposit_month": o.expected_deposit_month or "TBC",
            "quotation_sent_date": o.quotation_sent_date or o.order_date or "—",
            "value": round(float(o.value or 0.0), 2),
            "items": o_items,
            "items_count": len(o_items),
        }
        pending_orders.append(row)
        if o.pf_number:
            pf_sent_orders.append(row)

    stage1 = {
        "summary": {
            "leads_count": len(open_leads),
            "leads_value": round(sum(x["value"] for x in open_leads), 2),
            "design_fees_count": len(pending_design_fees),
            "design_fees_value": round(sum(x["fee_value"] for x in pending_design_fees), 2),
            "pending_orders_count": len(pending_orders),
            "pending_orders_value": round(sum(x["value"] for x in pending_orders), 2),
            "pf_sent_count": len(pf_sent_orders),
            "pf_sent_value": round(sum(x["value"] for x in pf_sent_orders), 2),
            "period_actual_converted": round(converted_in_period_val, 2),
            "period_expected_leads": round(expected_leads_val, 2),
        },
        "leads": open_leads,
        "design_fees": pending_design_fees,
        "pending_orders": pending_orders,
        "pf_sent": pf_sent_orders,
    }

    # ── STAGE 2: PAYMENTS (Expected Deposits, Unallocated, Received, Balance Due + Line ETAs) ──
    expected_deposits = [
        {
            "type": "Order",
            "ref": x["po_number"],
            "name": x["quote_name"],
            "project_name": x["project_name"],
            "client": x["client"],
            "pm": x["pm"],
            "expected": x["expected_deposit_month"],
            "amount_due": x["value"],
            "items": x["items"],
        }
        for x in pending_orders if x["value"] > 0
    ] + [
        {
            "type": "Design Fee",
            "ref": x["fee_ref"],
            "name": x["name"],
            "project_name": x["project_name"],
            "client": "—",
            "pm": "—",
            "expected": x["creation_date"],
            "amount_due": x["outstanding"],
            "items": [],
        }
        for x in pending_design_fees if x["outstanding"] > 0
    ]

    unallocated_payments = []
    payments_received_list = []
    for pay in payments:
        p_dt = _parse_date(pay.payment_date)
        amt = float(pay.amount or 0.0)
        if not pay.invoice_id and amt > 0:
            unallocated_payments.append({
                "id": pay.id,
                "amount": round(amt, 2),
                "payment_date": pay.payment_date or "—",
                "note": "Unlinked Payment (no invoice attached)",
            })
        if _in_bounds(p_dt, p_start, p_end) and amt > 0:
            payments_received_list.append({
                "id": pay.id,
                "invoice_id": pay.invoice_id,
                "amount": round(amt, 2),
                "payment_date": pay.payment_date or "—",
            })

    # Also count invoice/order payments if Payment table is sparse
    inv_paid_in_period = 0.0
    for inv in invoices:
        i_dt = _parse_date(inv.created_at)
        if _in_bounds(i_dt, p_start, p_end):
            inv_paid_in_period += float(inv.paid_amount or 0.0)

    balance_due_orders = []
    past_eta_lines_total = 0
    for o in orders:
        if getattr(o, "is_lead", False) or getattr(o, "is_sub_order", False):
            continue
        if (o.status or "").lower() != "ongoing":
            continue
        out_val = float(o.outstanding or 0.0)
        if out_val <= 0.01:
            continue
        o_items = items_by_order.get(o.po_number or "", [])
        past_cnt = sum(1 for i in o_items if i["eta_state"] == "PAST_ETA")
        exp_cnt = sum(1 for i in o_items if i["eta_state"] == "EXPECTED")
        rec_cnt = sum(1 for i in o_items if i["eta_state"] == "RECEIVED")
        past_eta_lines_total += past_cnt

        if len(o_items) > 0 and rec_cnt == len(o_items):
            eta_summary = "All Stock Received"
        elif past_cnt > 0:
            eta_summary = f"Past ETA ({past_cnt} overdue)"
        elif exp_cnt > 0:
            eta_summary = f"ETA Expected ({exp_cnt} lines)"
        else:
            eta_summary = "Awaiting PO / ETA"

        balance_due_orders.append({
            "po_number": o.po_number or f"ORD-{o.id}",
            "quote_name": o.quote_name or "General Spec",
            "project_name": _proj_name(o),
            "project_key": o.project_key or "",
            "client": o.client_name or o.client or "—",
            "pm": o.pm_name or "—",
            "value": round(float(o.value or 0.0), 2),
            "paid": round(float(o.paid or 0.0), 2),
            "outstanding": round(out_val, 2),
            "eta_summary": eta_summary,
            "past_eta_count": past_cnt,
            "items": o_items,
        })

    stage2 = {
        "summary": {
            "expected_deposits_count": len(expected_deposits),
            "expected_deposits_value": round(sum(x["amount_due"] for x in expected_deposits), 2),
            "unallocated_count": len(unallocated_payments),
            "unallocated_value": round(sum(x["amount"] for x in unallocated_payments), 2),
            "payments_received_value": round(
                sum(x["amount"] for x in payments_received_list) or inv_paid_in_period, 2
            ),
            "balance_due_count": len(balance_due_orders),
            "balance_due_value": round(sum(x["outstanding"] for x in balance_due_orders), 2),
            "past_eta_lines_count": past_eta_lines_total,
        },
        "expected_deposits": expected_deposits,
        "unallocated_payments": unallocated_payments,
        "balance_due_orders": balance_due_orders,
    }

    # ── STAGE 3: NEWLY ONGOING -> INITIAL STOCK CHECK ──
    stock_check_orders = []
    for o in orders:
        if getattr(o, "is_lead", False) or getattr(o, "is_sub_order", False):
            continue
        if (o.status or "").lower() != "ongoing":
            continue
        if getattr(o, "stock_checked", False):
            continue
        o_items = items_by_order.get(o.po_number or "", [])
        in_stock_lines = sum(1 for i in o_items if i["stock_available"] > 0)
        stock_check_orders.append({
            "po_number": o.po_number or f"ORD-{o.id}",
            "quote_name": o.quote_name or "General Spec",
            "project_name": _proj_name(o),
            "project_key": o.project_key or "",
            "client": o.client_name or o.client or "—",
            "pm": o.pm_name or "—",
            "order_date": o.order_date or "—",
            "value": round(float(o.value or 0.0), 2),
            "items_count": len(o_items),
            "in_stock_lines": in_stock_lines,
            "items": o_items,
        })

    stage3 = {
        "summary": {
            "awaiting_check_count": len(stock_check_orders),
            "awaiting_check_value": round(sum(x["value"] for x in stock_check_orders), 2),
        },
        "orders": stock_check_orders,
    }

    # ── STAGE 4: PURCHASING & RECEIVING ──
    allocated_po_docs = {a.source_doc_no for a in allocations if (a.allocation_type or "PO") == "PO"}
    ongoing_without_po = []
    project_progress = []

    for o in orders:
        if getattr(o, "is_lead", False) or getattr(o, "is_sub_order", False):
            continue
        if (o.status or "").lower() != "ongoing":
            continue
        o_items = items_by_order.get(o.po_number or "", [])
        if not o_items:
            continue

        needed_items = [i for i in o_items if max(0.0, i["qty"] - i["stock_available"]) > 0]
        unpurchased_items = [i for i in needed_items if i["po_qty_ordered"] <= 0 and not i["po_ref"]]
        total_needed_qty = sum(max(0.0, i["qty"] - i["stock_available"]) for i in o_items)
        total_ordered_qty = sum(min(i["po_qty_ordered"], max(0.0, i["qty"] - i["stock_available"])) for i in o_items)
        total_received_qty = sum(min(i["received_qty"], max(0.0, i["qty"] - i["stock_available"])) for i in o_items)

        pct_ordered = round((total_ordered_qty / total_needed_qty) * 100, 1) if total_needed_qty > 0 else 100.0
        pct_received = round((total_received_qty / total_needed_qty) * 100, 1) if total_needed_qty > 0 else 100.0

        if unpurchased_items:
            ongoing_without_po.append({
                "po_number": o.po_number or f"ORD-{o.id}",
                "quote_name": o.quote_name or "General Spec",
                "project_name": _proj_name(o),
                "client": o.client_name or o.client or "—",
                "stock_checked": bool(getattr(o, "stock_checked", False)),
                "unpurchased_count": len(unpurchased_items),
                "total_items": len(o_items),
                "value": round(float(o.value or 0.0), 2),
                "items": unpurchased_items,
            })

        project_progress.append({
            "po_number": o.po_number or f"ORD-{o.id}",
            "quote_name": o.quote_name or "General Spec",
            "project_name": _proj_name(o),
            "stock_checked": bool(getattr(o, "stock_checked", False)),
            "pct_ordered": pct_ordered,
            "pct_received": pct_received,
            "value": round(float(o.value or 0.0), 2),
            "items": o_items,
        })

    open_po_lines = []
    unallocated_po_lines = []
    overdue_po_lines = []
    eta_expected_val = 0.0
    still_to_receive_val = 0.0

    for pl in po_lines:
        open_q = float(pl.open_qty or 0.0)
        if open_q <= 0:
            continue
        unit_c = float(pl.unit_cost or 0.0)
        open_val = round(open_q * unit_c, 2)
        eta_str = pl.line_eta or (pl.order_required_date.strftime("%Y-%m-%d") if pl.order_required_date else "")
        eta_dt = _parse_date(eta_str)
        is_overdue = bool(eta_dt and eta_dt < today)
        is_alloc = pl.document_no in allocated_po_docs

        if _in_bounds(eta_dt, p_start, p_end):
            eta_expected_val += open_val
        still_to_receive_val += open_val

        row = {
            "id": pl.id,
            "document_no": pl.document_no,
            "vendor_name": pl.vendor_name or "—",
            "item_code": pl.item_code,
            "item_description": pl.item_description or "",
            "order_qty": float(pl.order_qty or 0.0),
            "open_qty": open_q,
            "open_value": open_val,
            "eta": eta_str or "—",
            "is_overdue": is_overdue,
            "is_allocated": is_alloc,
        }
        open_po_lines.append(row)
        if not is_alloc:
            unallocated_po_lines.append(row)
        if is_overdue:
            overdue_po_lines.append(row)

    grn_received_in_period = []
    grn_received_val = 0.0
    for gl in grn_lines:
        g_dt = gl.transaction_date
        val = float(gl.line_total_excl or 0.0)
        if _in_bounds(g_dt, p_start, p_end):
            grn_received_val += val
            grn_received_in_period.append({
                "document_no": gl.document_no,
                "vendor_name": gl.vendor_name or "—",
                "item_code": gl.item_code,
                "item_description": gl.item_description or "",
                "received_qty": float(gl.received_qty or 0.0),
                "total_excl": round(val, 2),
                "date": g_dt.strftime("%Y-%m-%d") if g_dt else "—",
            })

    stage4 = {
        "summary": {
            "without_po_count": len(ongoing_without_po),
            "open_po_count": len(open_po_lines),
            "unallocated_po_count": len(unallocated_po_lines),
            "overdue_po_count": len(overdue_po_lines),
            "overdue_po_value": round(sum(x["open_value"] for x in overdue_po_lines), 2),
            "eta_expected_value": round(eta_expected_val, 2),
            "grn_received_value": round(grn_received_val, 2),
            "still_to_receive_value": round(still_to_receive_val, 2),
        },
        "ongoing_without_po": ongoing_without_po,
        "unallocated_pos": unallocated_po_lines[:100],
        "overdue_pos": overdue_po_lines[:100],
        "upcoming_etas": [x for x in open_po_lines if not x["is_overdue"]][:100],
        "grn_received": grn_received_in_period[:100],
        "project_progress": project_progress,
    }

    # ── STAGE 5: WAREHOUSE PICKING (Received Stock Ready for Ongoing Orders) ──
    picking_orders = []
    for o in orders:
        if getattr(o, "is_lead", False) or getattr(o, "is_sub_order", False):
            continue
        if (o.status or "").lower() != "ongoing":
            continue
        o_items = items_by_order.get(o.po_number or "", [])
        pickable = [
            {**i, "ready_to_pick": min(i["qty"], i["received_qty"] + i["stock_available"])}
            for i in o_items
            if (i["received_qty"] > 0 or i["stock_available"] > 0)
        ]
        if not pickable:
            continue
        picking_orders.append({
            "po_number": o.po_number or f"ORD-{o.id}",
            "quote_name": o.quote_name or "General Spec",
            "project_name": _proj_name(o),
            "client": o.client_name or o.client or "—",
            "pickable_lines": len(pickable),
            "total_lines": len(o_items),
            "items": pickable,
        })

    stage5 = {
        "summary": {
            "orders_ready_count": len(picking_orders),
            "total_pickable_lines": sum(x["pickable_lines"] for x in picking_orders),
        },
        "orders": picking_orders,
    }

    return {
        "period": period,
        "period_start": p_start.strftime("%Y-%m-%d") if p_start else "All Time",
        "period_end": p_end.strftime("%Y-%m-%d") if p_end else "All Time",
        "today": today_str,
        "stage1_pipeline": stage1,
        "stage2_payments": stage2,
        "stage3_stock_check": stage3,
        "stage4_purchasing": stage4,
        "stage5_picking": stage5,
    }
