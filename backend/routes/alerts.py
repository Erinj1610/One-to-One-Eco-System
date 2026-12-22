from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database.cloud_sql import get_db
from models.orm_models import (
    AlertState,
    DesignFee,
    Order,
    OrderWorkflowEvent,
    PortalSetting,
    Project,
    ProjectTicket,
)

router = APIRouter()


class SnoozeAlertBody(BaseModel):
    alert_key: str
    hours: int = 24
    user_name: Optional[str] = "User"


class ResolveAlertBody(BaseModel):
    alert_key: str
    user_name: Optional[str] = "User"
    resolution_note: Optional[str] = ""
    workflow_event_id: Optional[int] = None


def _load_alert_settings(db: Session) -> dict:
    try:
        row = db.query(PortalSetting).filter(PortalSetting.key == "alertSettings").first()
        if row and isinstance(row.value, dict):
            return row.value
    except Exception:
        pass
    return {}


def _matches_scope(item: dict, scope: str, user_name: str, department: str) -> bool:
    if scope == "all":
        return True
    uname = (user_name or "").strip().lower()
    dept = (department or "").strip().lower()
    pm = (item.get("pm_name") or "").strip().lower()
    owner_dept = (item.get("department") or "").strip().lower()
    assigned = (item.get("assigned_to") or "").strip().lower()

    if uname and (uname in pm or uname in assigned):
        return True
    if dept and owner_dept and (dept in owner_dept or owner_dept in dept):
        return True
    # If user has no department/name filter, show general alerts
    if not uname and not dept:
        return True
    return False


@router.get("")
@router.get("/")
def get_unified_alerts(
    scope: str = Query("mine"),
    user_name: Optional[str] = Query(""),
    department: Optional[str] = Query(""),
    db: Session = Depends(get_db),
):
    """
    Returns unified 2-tier alerts:
      - action_required: Workflow send-backs, spec-change alerts, critical/high faults
      - passive_warnings: Low margin orders, outstanding design fees, overdue project deadlines
    Applies Cloud SQL AlertState (SNOOZED / RESOLVED) and role/PM scoping.
    """
    now = datetime.utcnow()
    settings = _load_alert_settings(db)
    target_margin_floor = float(settings.get("defaultTargetMargin") or 35.0)
    proj_rules = settings.get("projects") or {}
    order_rules = settings.get("orders") or {}
    design_rules = settings.get("design") or {}
    action_rules = settings.get("actionRules") or {}

    enable_workflow_alerts = action_rules.get("workflowAlerts", True)
    enable_fault_alerts = action_rules.get("criticalFaults", True)
    enable_low_margin = order_rules.get("lowMarginOrders", True)
    enable_outstanding_fees = design_rules.get("outstandingFees", True)
    enable_overdue_proj = proj_rules.get("overdueSchedule", True)

    # Load persisted alert states
    state_map = {}
    try:
        for st in db.query(AlertState).all():
            state_map[st.alert_key] = st
    except Exception:
        state_map = {}

    def _is_hidden(key: str) -> bool:
        st = state_map.get(key)
        if not st:
            return False
        if st.status == "RESOLVED":
            return True
        if st.status == "SNOOZED" and st.snoozed_until and st.snoozed_until > now:
            return True
        return False

    action_required = []
    passive_warnings = []

    # ── TIER 1: ACTION REQUIRED (BLOCKERS) ────────────────────────────────────
    if enable_workflow_alerts:
        try:
            wf_events = (
                db.query(OrderWorkflowEvent)
                .filter(OrderWorkflowEvent.status == "OPEN")
                .order_by(OrderWorkflowEvent.created_at.desc())
                .limit(120)
                .all()
            )
            for ev in wf_events:
                key = f"wf-{ev.id}"
                if _is_hidden(key):
                    continue
                action_required.append({
                    "alert_key": key,
                    "tier": "action",
                    "category": ev.event_type or "WORKFLOW",
                    "severity": "critical" if ev.event_type == "SPEC_CHANGE_ALERT" else "high",
                    "title": f"{ev.reason or ev.event_type} — {ev.order_po}",
                    "description": ev.note or f"Moved from {ev.from_stage or '-'} to {ev.to_stage or '-'}",
                    "department": ev.target_department or "PM",
                    "pm_name": ev.created_by or "",
                    "context_label": ev.order_po,
                    "nav_path": "/orders",
                    "nav_state": {"openOrderPo": ev.order_po},
                    "workflow_event_id": ev.id,
                    "created_at": ev.created_at.isoformat() if ev.created_at else "",
                })
        except Exception:
            pass

    if enable_fault_alerts:
        try:
            faults = (
                db.query(ProjectTicket)
                .filter(ProjectTicket.status.notin_(["Resolved", "Closed"]))
                .filter(ProjectTicket.priority.in_(["Critical", "High"]))
                .order_by(ProjectTicket.id.desc())
                .limit(80)
                .all()
            )
            for ft in faults:
                key = f"fault-{ft.id}"
                if _is_hidden(key):
                    continue
                action_required.append({
                    "alert_key": key,
                    "tier": "action",
                    "category": "SITE_FAULT",
                    "severity": "critical" if ft.priority == "Critical" else "high",
                    "title": f"{ft.priority} Fault: {ft.title}",
                    "description": f"{ft.project_name or 'Project'}{f' ({ft.order_id})' if getattr(ft, 'order_id', None) else ''} · {ft.root_cause or ft.ticket_type or 'Site Snag'}",
                    "department": "PM",
                    "pm_name": ft.pm_name or "",
                    "assigned_to": ft.assigned_to or "",
                    "context_label": ft.ticket_number or f"TKT-{ft.id}",
                    "nav_path": "/faults",
                    "nav_state": {"openTicketId": ft.id},
                    "created_at": ft.created_at or "",
                })
        except Exception:
            pass

    # ── TIER 2: PASSIVE WARNINGS (WATCHLIST) ──────────────────────────────────
    if enable_low_margin:
        try:
            low_orders = (
                db.query(Order)
                .filter(Order.is_lead == False)  # noqa: E712
                .filter(Order.status.in_(["Pending", "Ongoing", "Ordered"]))
                .filter(Order.value > 0)
                .filter(Order.margin < target_margin_floor)
                .order_by(Order.id.desc())
                .limit(60)
                .all()
            )
            for o in low_orders:
                key = f"margin-{o.po_number or o.id}"
                if _is_hidden(key):
                    continue
                passive_warnings.append({
                    "alert_key": key,
                    "tier": "passive",
                    "category": "LOW_MARGIN",
                    "severity": "warning",
                    "title": f"Low Margin ({round(float(o.margin or 0), 1)}%): {o.po_number or o.id}",
                    "description": f"Order value R {float(o.value or 0):,.2f} is below {target_margin_floor:.0f}% target margin.",
                    "department": "PM",
                    "pm_name": getattr(o, "pm_name", "") or "",
                    "context_label": o.po_number or str(o.id),
                    "nav_path": "/orders",
                    "nav_state": {"openOrderPo": o.po_number},
                    "created_at": "",
                })
        except Exception:
            pass

    if enable_outstanding_fees:
        try:
            fees = (
                db.query(DesignFee)
                .filter(DesignFee.is_lead == False)  # noqa: E712
                .filter(DesignFee.outstanding > 0)
                .filter(DesignFee.status.notin_(["Cancelled", "Draft"]))
                .order_by(DesignFee.id.desc())
                .limit(60)
                .all()
            )
            for df in fees:
                key = f"df-out-{df.fee_ref or df.id}"
                if _is_hidden(key):
                    continue
                passive_warnings.append({
                    "alert_key": key,
                    "tier": "passive",
                    "category": "DESIGN_FEE",
                    "severity": "info",
                    "title": f"Outstanding Design Fee: {df.fee_ref or df.id}",
                    "description": f"{df.name} — R {float(df.outstanding or 0):,.2f} unpaid.",
                    "department": "Design",
                    "pm_name": "",
                    "context_label": df.fee_ref or str(df.id),
                    "nav_path": "/design",
                    "nav_state": {"openFeeId": df.fee_ref or df.id},
                    "created_at": df.creation_date or "",
                })
        except Exception:
            pass

    if enable_overdue_proj:
        try:
            today_str = now.strftime("%Y-%m-%d")
            projs = (
                db.query(Project)
                .filter(Project.name != None)  # noqa: E711
                .filter(Project.name != "")
                .filter(Project.deadline != None)  # noqa: E711
                .filter(Project.deadline != "")
                .filter(Project.deadline.notin_(["—", "-", "TBD", "N/A", "tbd", "n/a"]))
                .filter(Project.status.notin_(["Complete", "Draft", "Cancelled"]))
                .limit(100)
                .all()
            )
            for p in projs:
                dl_str = (p.deadline or "").strip()
                # Only treat ISO YYYY-MM-DD dates as comparable deadlines
                if len(dl_str) == 10 and dl_str[4] == "-" and dl_str[7] == "-" and dl_str < today_str:
                    key = f"proj-dl-{p.id}"
                    if _is_hidden(key):
                        continue
                    passive_warnings.append({
                        "alert_key": key,
                        "tier": "passive",
                        "category": "DEADLINE",
                        "severity": "warning",
                        "title": f"Project Past Target Date: {p.name}",
                        "description": f"Target deadline was {dl_str} (Status: {p.status}).",
                        "department": "PM",
                        "pm_name": "",
                        "context_label": p.name,
                        "nav_path": f"/projects/{p.id}",
                        "nav_state": {},
                        "created_at": "",
                    })
        except Exception:
            pass

    scoped_action = [a for a in action_required if _matches_scope(a, scope, user_name or "", department or "")]
    scoped_passive = [a for a in passive_warnings if _matches_scope(a, scope, user_name or "", department or "")]

    return {
        "action_required": scoped_action,
        "passive_warnings": scoped_passive,
        "counts": {
            "action_required": len(scoped_action),
            "passive_warnings": len(scoped_passive),
            "total_action_all": len(action_required),
            "total_passive_all": len(passive_warnings),
        },
    }


@router.post("/snooze")
def snooze_alert(data: SnoozeAlertBody, db: Session = Depends(get_db)):
    if not data.alert_key:
        raise HTTPException(status_code=400, detail="alert_key is required")
    until = datetime.utcnow() + timedelta(hours=max(1, int(data.hours or 24)))
    row = db.query(AlertState).filter(AlertState.alert_key == data.alert_key).first()
    if not row:
        row = AlertState(alert_key=data.alert_key)
        db.add(row)
    row.status = "SNOOZED"
    row.snoozed_until = until
    row.updated_at = datetime.utcnow()
    db.commit()
    return {"status": "ok", "alert_key": data.alert_key, "snoozed_until": until.isoformat()}


@router.post("/resolve")
def resolve_alert(data: ResolveAlertBody, db: Session = Depends(get_db)):
    if not data.alert_key:
        raise HTTPException(status_code=400, detail="alert_key is required")
    now = datetime.utcnow()
    row = db.query(AlertState).filter(AlertState.alert_key == data.alert_key).first()
    if not row:
        row = AlertState(alert_key=data.alert_key)
        db.add(row)
    row.status = "RESOLVED"
    row.resolved_by = data.user_name or "User"
    row.resolved_at = now
    row.resolution_note = data.resolution_note or ""
    row.updated_at = now

    if data.workflow_event_id:
        ev = db.query(OrderWorkflowEvent).filter(OrderWorkflowEvent.id == data.workflow_event_id).first()
        if ev:
            ev.status = "RESOLVED"
            ev.resolved_by = data.user_name or "User"
            ev.resolved_at = now
            ev.resolution_note = data.resolution_note or "Resolved via Alert Center"

    db.commit()
    return {"status": "ok", "alert_key": data.alert_key}
