from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Body, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from database.cloud_sql import get_db
from models.orm_models import (
    Client, DesignFee, Invoice, Lead, LogisticsDeliveryNote, LogisticsPackingList,
    Order, OrderItem, PalladiumGRNLine, PalladiumInvoiceLine,
    PalladiumPOLine, PalladiumPickTicketLine, Payment, ProcurementAllocation, Project,
    TemplateConfig
)
from services.palladium_sync import sync_palladium_pick_tickets

router = APIRouter()

MONTH_NAMES = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]
MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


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


def _parse_expected_month(val: Optional[str], fy_start_year: int) -> Optional[datetime]:
    """Parse expected_deposit_month like 'DEC', 'Dec 2026', '2026-12' into a date inside the FY."""
    if not val:
        return None
    s = str(val).strip().upper()
    if not s or s in ("TBC", "TBD", "NONE", "—", "-"):
        return None
    dt = _parse_date(s)
    if dt:
        return dt.replace(day=1)
    for idx, m_abbr in enumerate(MONTH_NAMES, start=1):
        if m_abbr in s:
            yr = fy_start_year if idx >= 3 else fy_start_year + 1
            for y_tok in s.split():
                if y_tok.isdigit() and len(y_tok) == 4:
                    yr = int(y_tok)
                    break
            return datetime(yr, idx, 1)
    return None


def _fy_bounds(today: datetime):
    """South African / 1-to-1 Financial Year: March 1 to Feb 28/29."""
    fy_start_year = today.year if today.month >= 3 else today.year - 1
    fy_start = datetime(fy_start_year, 3, 1)
    fy_end = datetime(fy_start_year + 1, 3, 1) - timedelta(days=1)
    return fy_start_year, fy_start, fy_end


def _period_bounds(period: str):
    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    p = (period or "month").lower()
    if p == "week":
        start = today - timedelta(days=today.weekday())
        end = start + timedelta(days=6)
    elif p == "next_4_weeks":
        start = today
        end = today + timedelta(days=28)
    elif p == "fy":
        _, start, end = _fy_bounds(today)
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


@router.post("/sync-pick-tickets")
def trigger_pick_tickets_sync(db: Session = Depends(get_db)):
    return sync_palladium_pick_tickets(db)


@router.get("/process-hub")
def get_process_hub(
    period: str = Query("month", description="week | month | next_4_weeks | fy | all"),
    db: Session = Depends(get_db),
):
    p_start, p_end, today = _period_bounds(period)
    fy_start_year, fy_start, fy_end = _fy_bounds(today)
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
            "invoice_qty": float(it.invoice_qty or 0.0),
            "remaining_to_invoice": max(0.0, qty - float(it.invoice_qty or 0.0)),
            "eta": eta_str,
            "eta_state": eta_state,
        })

    def _proj_name(o: Order) -> str:
        if o.project_id and o.project_id in projects_by_id:
            return projects_by_id[o.project_id].name
        if o.project_key and o.project_key in projects_by_key:
            return projects_by_key[o.project_key].name
        return o.project_full_name or o.project_key or "—"

    # ── BUILD FULL FINANCIAL YEAR FORECAST (12 MONTHS & ALL WEEKS) ──
    fy_months: List[Dict[str, Any]] = []
    for i in range(12):
        m_num = ((2 + i) % 12) + 1  # Mar=3 .. Feb=2
        yr = fy_start_year if m_num >= 3 else fy_start_year + 1
        m_start = datetime(yr, m_num, 1)
        m_end = (datetime(yr + 1, 1, 1) if m_num == 12 else datetime(yr, m_num + 1, 1)) - timedelta(days=1)
        fy_months.append({
            "key": f"{yr}-{m_num:02d}",
            "label": f"{MONTH_LABELS[m_num - 1]} {yr}",
            "start": m_start,
            "end": m_end,
            "is_current": m_start <= today <= m_end,
            "leads_expected": 0.0,
            "design_fees_expected": 0.0,
            "orders_expected": 0.0,
            "total_expected": 0.0,
            "actual_converted": 0.0,
        })

    fy_weeks: List[Dict[str, Any]] = []
    w_cursor = fy_start
    w_idx = 1
    while w_cursor <= fy_end:
        w_end = min(w_cursor + timedelta(days=6), fy_end)
        fy_weeks.append({
            "key": f"W{w_idx:02d}",
            "label": f"W{w_idx:02d} ({w_cursor.strftime('%d %b')} – {w_end.strftime('%d %b')})",
            "start": w_cursor,
            "end": w_end,
            "is_current": w_cursor <= today <= w_end,
            "leads_expected": 0.0,
            "design_fees_expected": 0.0,
            "orders_expected": 0.0,
            "total_expected": 0.0,
            "actual_converted": 0.0,
        })
        w_cursor = w_end + timedelta(days=1)
        w_idx += 1

    def _add_to_fy(dt: Optional[datetime], field: str, amount: float):
        if not dt or amount <= 0:
            return
        d_norm = dt.replace(hour=0, minute=0, second=0, microsecond=0)
        for m in fy_months:
            if m["start"] <= d_norm <= m["end"]:
                m[field] += amount
                break
        for w in fy_weeks:
            if w["start"] <= d_norm <= w["end"]:
                w[field] += amount
                break

    # ── STAGE 1: PIPELINE (Filtered by Selected Period for Actual Activity Tables) ──
    open_leads = []
    converted_in_period_val = 0.0
    expected_leads_val = 0.0
    for ld in leads:
        st = ld.pipeline_status or "Enquiry"
        est_val = float(ld.value or 0.0) + float(ld.design_fee_value or 0.0)
        if st in ("Converted", "Won"):
            conv_dt = _parse_date(ld.converted_at)
            _add_to_fy(conv_dt, "actual_converted", est_val)
            if _in_bounds(conv_dt, p_start, p_end):
                converted_in_period_val += est_val
            continue
        if st == "Lost":
            continue

        exp_dt = _parse_date(ld.expected_close_date) or _parse_date(ld.start_order_date) or _parse_date(ld.start_design_date)
        _add_to_fy(exp_dt, "leads_expected", est_val)
        if _in_bounds(exp_dt, p_start, p_end):
            expected_leads_val += est_val

        created_dt = _parse_date(ld.created_at)
        if not _in_bounds(created_dt, p_start, p_end):
            continue

        c_name = clients_by_id[ld.client_id].name if (ld.client_id and ld.client_id in clients_by_id) else (ld.prospect_company or ld.prospect_name or "Prospect")
        open_leads.append({
            "id": ld.id,
            "title": ld.title,
            "client": c_name,
            "pm": ld.owner_name or "—",
            "stage": st,
            "created_at": ld.created_at[:10] if ld.created_at else "—",
            "expected_close_date": ld.expected_close_date or "—",
            "value": round(est_val, 2),
        })

    pending_design_fees = []
    for df in design_fees:
        if getattr(df, "is_lead", False):
            continue
        st_low = (df.status or "Draft").lower()
        df_val = float(df.fee_value or 0.0)
        df_dt = _parse_date(df.creation_date)
        if st_low == "approved":
            _add_to_fy(df_dt, "actual_converted", df_val)
            continue
        if st_low == "cancelled" or st_low == "complete":
            continue

        _add_to_fy(df_dt, "design_fees_expected", float(df.outstanding or df_val))
        if not _in_bounds(df_dt, p_start, p_end):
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
            "fee_value": round(df_val, 2),
            "outstanding": round(float(df.outstanding or 0.0), 2),
        })

    pending_orders = []
    pf_sent_orders = []
    all_pending_orders_for_deposits = []
    for o in orders:
        if getattr(o, "is_lead", False) or getattr(o, "is_sub_order", False):
            continue
        st_low = (o.status or "Pending").lower()
        o_val = float(o.value or 0.0)

        if st_low in ("ongoing", "complete"):
            act_dt = _parse_date(o.deposit_payment_date) or _parse_date(o.order_date)
            _add_to_fy(act_dt, "actual_converted", o_val)
            continue
        if st_low not in ("pending", "draft"):
            continue

        exp_dep_dt = _parse_expected_month(o.expected_deposit_month, fy_start_year) or _parse_date(o.quotation_sent_date) or _parse_date(o.order_date)
        _add_to_fy(exp_dep_dt, "orders_expected", o_val)

        o_items = items_by_order.get(o.po_number or "", [])
        created_dt = _parse_date(o.order_date) or _parse_date(o.quotation_sent_date)
        pf_sent_dt = _parse_date(getattr(o, "last_pf_sent_date", None)) or _parse_date(getattr(o, "first_pf_sent_date", None)) or _parse_date(o.pf_date)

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
            "pf_sent_date": (getattr(o, "last_pf_sent_date", None) or getattr(o, "first_pf_sent_date", None) or o.pf_date or "—")[:10] if pf_sent_dt else "—",
            "expected_deposit_month": o.expected_deposit_month or "TBC",
            "order_date": (o.order_date or o.quotation_sent_date or "—")[:10] if created_dt else "—",
            "value": round(o_val, 2),
            "items": o_items,
            "items_count": len(o_items),
        }
        all_pending_orders_for_deposits.append(row)

        if _in_bounds(created_dt, p_start, p_end):
            pending_orders.append(row)

        # Strictly require an actual PF sent date in the selected period
        if pf_sent_dt and _in_bounds(pf_sent_dt, p_start, p_end):
            pf_sent_orders.append(row)

    for bucket in (fy_months, fy_weeks):
        for row in bucket:
            row["leads_expected"] = round(row["leads_expected"], 2)
            row["design_fees_expected"] = round(row["design_fees_expected"], 2)
            row["orders_expected"] = round(row["orders_expected"], 2)
            row["total_expected"] = round(row["leads_expected"] + row["design_fees_expected"] + row["orders_expected"], 2)
            row["actual_converted"] = round(row["actual_converted"], 2)
            row.pop("start", None)
            row.pop("end", None)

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
        "fy_label": f"FY {fy_start_year}-{fy_start_year + 1}",
        "forecast_monthly": fy_months,
        "forecast_weekly": fy_weeks,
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
        for x in all_pending_orders_for_deposits if x["value"] > 0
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
    upcoming_eta_lines = []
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
        elif _in_bounds(eta_dt, p_start, p_end):
            upcoming_eta_lines.append(row)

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
        "upcoming_etas": upcoming_eta_lines[:100],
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

    # ── STAGE 6: INVOICING (Open Pick Tickets, Still to Invoice, Invoiced, Unallocated, Overdue ETAs, Targets vs Actual & Credits) ──
    pick_ticket_lines = db.query(PalladiumPickTicketLine).all()
    pal_inv_lines = db.query(PalladiumInvoiceLine).all()
    packing_lists = db.query(LogisticsPackingList).all()
    delivery_notes = db.query(LogisticsDeliveryNote).all()

    open_pick_tickets_map: Dict[str, Dict[str, Any]] = {}
    for pt in pick_ticket_lines:
        if pt.bit_cleared or pt.bit_da:
            continue
        doc = pt.document_no
        if doc not in open_pick_tickets_map:
            open_pick_tickets_map[doc] = {
                "document_no": doc,
                "sales_order_no": pt.sales_order_no or "—",
                "customer_name": pt.customer_name or pt.customer_code or "—",
                "reference": pt.reference or "—",
                "sales_person": pt.sales_person or "—",
                "doc_date": pt.doc_date.strftime("%Y-%m-%d") if pt.doc_date else "—",
                "required_date": pt.required_date.strftime("%Y-%m-%d") if pt.required_date else "—",
                "picked_date": pt.picked_date.strftime("%Y-%m-%d") if pt.picked_date else "—",
                "bit_printed": bool(pt.bit_printed),
                "bit_picked": bool(pt.bit_picked),
                "bit_da": bool(pt.bit_da),
                "items": [],
            }
        open_pick_tickets_map[doc]["items"].append({
            "item_code": pt.item_code or "",
            "item_description": pt.item_description or "",
            "qty": float(pt.qty or 0.0),
            "qty_picked": float(pt.qty_picked or 0.0),
            "location": pt.location or "STOCK",
            "line_eta": pt.line_eta or "—",
        })
    open_pick_tickets = sorted(open_pick_tickets_map.values(), key=lambda x: x["document_no"], reverse=True)

    still_to_invoice_orders = []
    overdue_to_invoice_orders = []
    for o in orders:
        if getattr(o, "is_lead", False) or getattr(o, "is_sub_order", False):
            continue
        if (o.status or "").lower() != "ongoing":
            continue
        o_items = items_by_order.get(o.po_number or "", [])
        if not o_items:
            continue
        total_qty = sum(i["qty"] for i in o_items)
        inv_qty = sum(min(i["qty"], i["invoice_qty"]) for i in o_items)
        rem_items = [i for i in o_items if i["remaining_to_invoice"] > 0]
        if not rem_items:
            continue
        rem_val = round(sum(i["remaining_to_invoice"] * i["unit_retail"] for i in rem_items), 2)
        invoiced_val = round(sum(min(i["qty"], i["invoice_qty"]) * i["unit_retail"] for i in o_items), 2)
        pct_inv = round((inv_qty / total_qty) * 100, 1) if total_qty > 0 else 0.0
        overdue_items = [i for i in rem_items if i["eta_state"] == "PAST_ETA"]

        row = {
            "po_number": o.po_number or f"ORD-{o.id}",
            "quote_name": o.quote_name or "General Spec",
            "project_name": _proj_name(o),
            "client": o.client_name or o.client or "—",
            "invoiced_pct": pct_inv,
            "invoiced_val": invoiced_val,
            "to_invoice_val": rem_val,
            "overdue_lines_count": len(overdue_items),
            "items": rem_items,
        }
        still_to_invoice_orders.append(row)
        if overdue_items:
            overdue_to_invoice_orders.append({**row, "items": overdue_items})

    # Match Invoicing module's exact Active INVOICE allocation logic
    active_inv_allocs = [
        a for a in allocations
        if (a.allocation_type or "").upper() == "INVOICE" and (getattr(a, "status", "Active") or "Active") == "Active"
    ]
    inv_line_ids = {il.id for il in pal_inv_lines}
    alloc_by_inv_line: Dict[int, float] = {}
    alloc_by_inv_doc_sku: Dict[Any, float] = {}
    for a in active_inv_allocs:
        if a.source_line_id and a.source_line_id in inv_line_ids:
            alloc_by_inv_line[a.source_line_id] = alloc_by_inv_line.get(a.source_line_id, 0.0) + float(a.allocated_qty or 0.0)
        else:
            k = (a.source_doc_no, a.sku)
            alloc_by_inv_doc_sku[k] = alloc_by_inv_doc_sku.get(k, 0.0) + float(a.allocated_qty or 0.0)
    rem_inv_legacy = dict(alloc_by_inv_doc_sku)

    invoiced_docs_map: Dict[str, Dict[str, Any]] = {}
    all_inv_docs_alloc_map: Dict[str, Dict[str, Any]] = {}
    actual_invoiced_period = 0.0
    actual_credits_period = 0.0

    for il in pal_inv_lines:
        doc = il.document_no
        is_credit = doc.upper().startswith("CN") or float(il.line_total_excl or 0.0) < 0
        amt = float(il.line_total_excl or 0.0)
        t_dt = il.transaction_date

        line_qty = abs(float(il.qty or 0.0))
        allocated = min(line_qty, alloc_by_inv_line.get(il.id, 0.0))
        rem_needed = max(0.0, line_qty - allocated)
        if rem_needed > 0:
            k = (doc, il.item_code)
            avail_legacy = rem_inv_legacy.get(k, 0.0)
            if avail_legacy > 0:
                take = min(rem_needed, avail_legacy)
                allocated += take
                rem_inv_legacy[k] = avail_legacy - take

        if doc not in all_inv_docs_alloc_map:
            all_inv_docs_alloc_map[doc] = {
                "document_no": doc,
                "type": "Credit Note" if is_credit else "Invoice",
                "customer_name": il.customer_name or il.customer_code or "—",
                "reference": il.reference or "—",
                "date": t_dt.strftime("%Y-%m-%d") if t_dt else "—",
                "total_excl": 0.0,
                "total_qty": 0.0,
                "allocated_qty": 0.0,
            }
        all_inv_docs_alloc_map[doc]["total_excl"] = round(all_inv_docs_alloc_map[doc]["total_excl"] + amt, 2)
        all_inv_docs_alloc_map[doc]["total_qty"] += line_qty
        all_inv_docs_alloc_map[doc]["allocated_qty"] += allocated

        if _in_bounds(t_dt, p_start, p_end):
            if is_credit:
                actual_credits_period += abs(amt)
            else:
                actual_invoiced_period += amt
            if doc not in invoiced_docs_map:
                invoiced_docs_map[doc] = {
                    "document_no": doc,
                    "type": "Credit Note" if is_credit else "Invoice",
                    "customer_name": il.customer_name or il.customer_code or "—",
                    "reference": il.reference or "—",
                    "sales_rep": il.sales_rep or "—",
                    "date": t_dt.strftime("%Y-%m-%d") if t_dt else "—",
                    "total_excl": 0.0,
                }
            invoiced_docs_map[doc]["total_excl"] = round(invoiced_docs_map[doc]["total_excl"] + amt, 2)

    unallocated_inv_list = [
        d for d in all_inv_docs_alloc_map.values()
        if d["total_qty"] > 0 and d["allocated_qty"] == 0
    ]

    # Team Revenue Target for selected period (from REPORTS_BUDGETS_CONFIG if saved)
    fy_key = f"{fy_start_year}-{fy_start_year + 1}"
    period_target = 0.0
    try:
        cfg_row = db.query(TemplateConfig).filter(TemplateConfig.template_key == "REPORTS_BUDGETS_CONFIG").first()
        if cfg_row and isinstance(cfg_row.config_json, dict):
            fy_cfg = cfg_row.config_json.get(fy_key) or {}
            b_kpi1 = fy_cfg.get("budgetsKPI1") or {}
            monthly_sum = 0.0
            for div_vals in b_kpi1.values():
                if isinstance(div_vals, list):
                    monthly_sum += sum(float(v or 0.0) for v in div_vals)
                elif isinstance(div_vals, dict):
                    monthly_sum += sum(float(v or 0.0) for v in div_vals.values())
            if monthly_sum > 0:
                if period == "fy" or period == "all":
                    period_target = monthly_sum
                elif period == "week":
                    period_target = round(monthly_sum / 52.0, 2)
                else:
                    period_target = round(monthly_sum / 12.0, 2)
    except Exception:
        period_target = 0.0

    stage6 = {
        "summary": {
            "open_pick_tickets_count": len(open_pick_tickets),
            "still_to_invoice_count": len(still_to_invoice_orders),
            "still_to_invoice_value": round(sum(x["to_invoice_val"] for x in still_to_invoice_orders), 2),
            "overdue_to_invoice_count": len(overdue_to_invoice_orders),
            "overdue_to_invoice_value": round(sum(x["to_invoice_val"] for x in overdue_to_invoice_orders), 2),
            "unallocated_invoices_count": len(unallocated_inv_list),
            "unallocated_invoices_value": round(sum(x["total_excl"] for x in unallocated_inv_list), 2),
            "actual_invoiced_period": round(actual_invoiced_period, 2),
            "actual_credits_period": round(actual_credits_period, 2),
            "net_invoiced_period": round(actual_invoiced_period - actual_credits_period, 2),
            "period_target": round(period_target, 2),
        },
        "open_pick_tickets": open_pick_tickets,
        "still_to_invoice": still_to_invoice_orders,
        "overdue_to_invoice": overdue_to_invoice_orders,
        "invoiced_in_period": sorted(invoiced_docs_map.values(), key=lambda x: x["date"], reverse=True),
        "unallocated_invoices": sorted(unallocated_inv_list, key=lambda x: x["date"], reverse=True),
    }

    # ── STAGE 7: PACKING (Ready to Pack, Packed Orders, Prepare for Packing by ETA) ──
    packed_qty_by_order_item: Dict[str, float] = {}
    packed_orders_list = []
    packed_awaiting_delivery = []
    dn_by_id = {dn.id: dn for dn in delivery_notes}

    for pl in packing_lists:
        pl_items = [
            {
                "one_one_code": it.one_one_code or "",
                "code": it.supplier_code or it.plan_code or "",
                "description": it.description or "",
                "qty_ordered": float(it.qty_ordered or 0),
                "qty_packed": float(it.qty_packed or 0),
                "box_number": it.box_number or "Box 1",
            }
            for it in (pl.items or [])
        ]
        for it in (pl.items or []):
            if it.order_item_id:
                packed_qty_by_order_item[it.order_item_id] = packed_qty_by_order_item.get(it.order_item_id, 0.0) + float(it.qty_packed or 0)

        p_obj = projects_by_id.get(pl.project_id) if pl.project_id else projects_by_key.get(pl.project_key)
        pl_row = {
            "id": pl.id,
            "document_number": pl.document_number,
            "order_po_number": pl.order_po_number or "—",
            "project_name": p_obj.name if p_obj else (pl.project_key or "—"),
            "status": pl.status or "Pending Dispatch",
            "total_boxes": pl.total_boxes or 1,
            "total_items": pl.total_items or len(pl_items),
            "delivery_note_number": pl.delivery_note_number or "—",
            "created_at": pl.created_at.strftime("%Y-%m-%d") if pl.created_at else "—",
            "items": pl_items,
        }
        packed_orders_list.append(pl_row)
        linked_dn = dn_by_id.get(pl.delivery_note_id) if pl.delivery_note_id else None
        if (pl.status or "") not in ("Delivered", "Cancelled") and (not linked_dn or linked_dn.status != "Delivered"):
            packed_awaiting_delivery.append(pl_row)

    ready_to_pack_orders = []
    prepare_for_packing_orders = []
    for o in orders:
        if getattr(o, "is_lead", False) or getattr(o, "is_sub_order", False):
            continue
        if (o.status or "").lower() != "ongoing":
            continue
        o_items = items_by_order.get(o.po_number or "", [])
        if not o_items:
            continue

        packable = []
        soon_eta = []
        for i in o_items:
            avail_to_pack = max(0.0, min(i["qty"], i["received_qty"] + i["stock_available"]) - packed_qty_by_order_item.get(i["id"], 0.0))
            if avail_to_pack > 0:
                packable.append({**i, "ready_to_pick": avail_to_pack})
            elif i["eta_state"] == "EXPECTED":
                eta_dt = _parse_date(i["eta"])
                if _in_bounds(eta_dt, p_start, p_end):
                    soon_eta.append(i)

        if packable:
            ready_to_pack_orders.append({
                "po_number": o.po_number or f"ORD-{o.id}",
                "quote_name": o.quote_name or "General Spec",
                "project_name": _proj_name(o),
                "client": o.client_name or o.client or "—",
                "ready_lines": len(packable),
                "items": packable,
            })
        if soon_eta:
            prepare_for_packing_orders.append({
                "po_number": o.po_number or f"ORD-{o.id}",
                "quote_name": o.quote_name or "General Spec",
                "project_name": _proj_name(o),
                "client": o.client_name or o.client or "—",
                "arriving_lines": len(soon_eta),
                "next_eta": min((i["eta"] for i in soon_eta if i["eta"]), default="—"),
                "items": soon_eta,
            })

    stage7 = {
        "summary": {
            "ready_to_pack_count": len(ready_to_pack_orders),
            "packed_count": len(packed_orders_list),
            "prepare_eta_count": len(prepare_for_packing_orders),
        },
        "ready_to_pack": ready_to_pack_orders,
        "packed_orders": packed_orders_list,
        "prepare_for_packing": prepare_for_packing_orders,
    }

    # ── STAGE 8: DELIVERY (Packed Awaiting Delivery, Delivery Schedule, Delivered in Period, Picked Awaiting DA) ──
    picked_awaiting_da = [pt for pt in open_pick_tickets if pt["bit_picked"] and not pt["bit_da"]]
    delivery_schedule = []
    delivered_in_period = []

    for dn in delivery_notes:
        p_obj = projects_by_id.get(dn.project_id) if dn.project_id else projects_by_key.get(dn.project_key)
        dn_row = {
            "id": dn.id,
            "document_number": dn.document_number,
            "order_po_number": dn.order_po_number or "—",
            "project_name": p_obj.name if p_obj else (dn.project_key or "—"),
            "status": dn.status or "Dispatched",
            "dispatch_method": dn.dispatch_method or "Internal Driver",
            "carrier_driver": dn.carrier_driver or "—",
            "delivery_address": dn.delivery_address or "—",
            "dispatched_at": dn.dispatched_at.strftime("%Y-%m-%d") if dn.dispatched_at else "—",
            "received_at": dn.received_at.strftime("%Y-%m-%d") if dn.received_at else "—",
            "received_by": dn.received_by or "—",
            "pod_received": bool(dn.pod_received),
        }
        if (dn.status or "").lower() == "delivered":
            if _in_bounds(dn.received_at or dn.dispatched_at, p_start, p_end):
                delivered_in_period.append(dn_row)
        elif (dn.status or "").lower() != "cancelled":
            delivery_schedule.append(dn_row)

    stage8 = {
        "summary": {
            "awaiting_delivery_count": len(packed_awaiting_delivery),
            "picked_awaiting_da_count": len(picked_awaiting_da),
            "scheduled_count": len(delivery_schedule),
            "delivered_count": len(delivered_in_period),
        },
        "packed_awaiting_delivery": packed_awaiting_delivery,
        "picked_awaiting_da": picked_awaiting_da,
        "delivery_schedule": delivery_schedule,
        "delivered_in_period": delivered_in_period,
    }

    orders_by_po = {o.po_number: o for o in orders if o.po_number}

    def _resolve_row_pm(row: Dict[str, Any]) -> str:
        existing = str(row.get("pm_name") or row.get("pm") or "").strip()
        if existing and existing not in ("—", "-", "Unassigned"):
            return existing
        po_ref = row.get("po_number") or row.get("order_po_number")
        if po_ref and po_ref in orders_by_po:
            o_obj = orders_by_po[po_ref]
            if getattr(o_obj, "pm_name", None):
                return str(o_obj.pm_name).strip()
            if o_obj.project_id and o_obj.project_id in projects_by_id and projects_by_id[o_obj.project_id].pm_name:
                return str(projects_by_id[o_obj.project_id].pm_name).strip()
            if o_obj.project_key and o_obj.project_key in projects_by_key and projects_by_key[o_obj.project_key].pm_name:
                return str(projects_by_key[o_obj.project_key].pm_name).strip()
        pid = row.get("project_id")
        if pid and pid in projects_by_id and projects_by_id[pid].pm_name:
            return str(projects_by_id[pid].pm_name).strip()
        pk = row.get("project_key")
        if pk and pk in projects_by_key and projects_by_key[pk].pm_name:
            return str(projects_by_key[pk].pm_name).strip()
        return "Unassigned"

    all_stage_lists = [
        stage1["leads"], stage1["design_fees"], stage1["pending_orders"], stage1["pf_sent"],
        stage2["expected_deposits"], stage2["balance_due_orders"],
        stage3["orders"],
        stage4["ongoing_without_po"], stage4["overdue_pos"], stage4["upcoming_etas"], stage4["project_progress"],
        stage5["orders"],
        stage6["open_pick_tickets"], stage6["still_to_invoice"], stage6["overdue_to_invoice"], stage6["invoiced_in_period"],
        stage7["ready_to_pack"], stage7["packed_orders"], stage7["prepare_for_packing"],
        stage8["packed_awaiting_delivery"], stage8["picked_awaiting_da"], stage8["delivery_schedule"], stage8["delivered_in_period"],
    ]
    for lst in all_stage_lists:
        for row in lst:
            if isinstance(row, dict):
                row["pm_name"] = _resolve_row_pm(row)

    pm_rollup: Dict[str, Dict[str, Any]] = {}

    def _pm_bucket(pm: str) -> Dict[str, Any]:
        key = pm or "Unassigned"
        if key not in pm_rollup:
            pm_rollup[key] = {
                "pm_name": key,
                "pipeline_count": 0,
                "pipeline_value": 0.0,
                "deposits_due_count": 0,
                "deposits_due_value": 0.0,
                "stock_check_count": 0,
                "without_po_count": 0,
                "overdue_po_count": 0,
                "picking_count": 0,
                "overdue_invoice_count": 0,
                "packing_count": 0,
                "delivery_count": 0,
                "total_action_items": 0,
            }
        return pm_rollup[key]

    for r in stage1["leads"] + stage1["pending_orders"]:
        b = _pm_bucket(r.get("pm_name"))
        b["pipeline_count"] += 1
        b["pipeline_value"] = round(b["pipeline_value"] + float(r.get("value") or 0.0), 2)
    for r in stage2["expected_deposits"] + stage2["balance_due_orders"]:
        b = _pm_bucket(r.get("pm_name"))
        b["deposits_due_count"] += 1
        b["deposits_due_value"] = round(b["deposits_due_value"] + float(r.get("outstanding") or r.get("amount_due") or 0.0), 2)
    for r in stage3["orders"]:
        _pm_bucket(r.get("pm_name"))["stock_check_count"] += 1
    for r in stage4["ongoing_without_po"]:
        _pm_bucket(r.get("pm_name"))["without_po_count"] += 1
    for r in stage4["overdue_pos"]:
        _pm_bucket(r.get("pm_name"))["overdue_po_count"] += 1
    for r in stage5["orders"]:
        _pm_bucket(r.get("pm_name"))["picking_count"] += 1
    for r in stage6["overdue_to_invoice"]:
        _pm_bucket(r.get("pm_name"))["overdue_invoice_count"] += 1
    for r in stage7["ready_to_pack"]:
        _pm_bucket(r.get("pm_name"))["packing_count"] += 1
    for r in stage8["packed_awaiting_delivery"] + stage8["delivery_schedule"]:
        _pm_bucket(r.get("pm_name"))["delivery_count"] += 1

    for b in pm_rollup.values():
        b["total_action_items"] = (
            b["pipeline_count"] + b["deposits_due_count"] + b["stock_check_count"]
            + b["without_po_count"] + b["overdue_po_count"] + b["picking_count"]
            + b["overdue_invoice_count"] + b["packing_count"] + b["delivery_count"]
        )

    pm_summary = sorted(pm_rollup.values(), key=lambda x: (-x["total_action_items"], x["pm_name"]))

    return {
        "period": period,
        "period_start": p_start.strftime("%Y-%m-%d") if p_start else "All Time",
        "period_end": p_end.strftime("%Y-%m-%d") if p_end else "All Time",
        "today": today_str,
        "pm_summary": pm_summary,
        "stage1_pipeline": stage1,
        "stage2_payments": stage2,
        "stage3_stock_check": stage3,
        "stage4_purchasing": stage4,
        "stage5_picking": stage5,
        "stage6_invoicing": stage6,
        "stage7_packing": stage7,
        "stage8_delivery": stage8,
    }
