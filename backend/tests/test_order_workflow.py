from types import SimpleNamespace
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from routes.order_workflow import compute_order_workflow_snapshot, emit_spec_change_alerts_on_swap


class DummyDB:
    def __init__(self):
        self.added = []

    def add(self, obj):
        self.added.append(obj)


def test_ongoing_metrics_separate_po_and_received():
    order = SimpleNamespace(
        status="Ongoing",
        paid=500.0,
        takeoff_data={"countUpRows": [{"tag": "A1", "qty": 10}]},
        pf_number="PF-1",
        quotation_sent_date=None,
        stock_checked=True,
    )
    items = [
        SimpleNamespace(
            qty=10,
            po_qty_ordered=8,
            po_ref="PO-100",
            received_qty=4,
            stock_on_hand=2,
            invoice_qty=2,
            delivery_qty=1,
            is_credit=False,
            revision_status="Active",
        )
    ]
    snap = compute_order_workflow_snapshot(order, items)
    om = snap["ongoing_metrics"]
    assert snap["is_ongoing"] is True
    assert om["po_ordered_pct"] == 80
    assert om["received_pct"] == 40
    assert om["picked_pct"] == 60
    assert om["invoiced_pct"] == 20
    assert om["delivered_pct"] == 10


def test_emit_spec_change_alerts_on_swap_targets_all_affected_depts():
    db = DummyDB()
    order = SimpleNamespace(po_number="Q-2026-9999", project_key="test", paid=100.0, status="Ongoing", stock_checked=True)
    item = SimpleNamespace(
        code="DL-100",
        one_one_code="A1",
        description="Downlight",
        po_ref="PO-555",
        po_qty_ordered=5,
        received_qty=5,
        invoice_qty=5,
        invoice_ref="INV-77",
        delivery_qty=0,
    )
    ctx = {"po_allocated_qty": 5, "delivered_qty": 0, "phase_has_invoice": True}
    emit_spec_change_alerts_on_swap(db, order, item, "DL-200", 5, 5, "Client changed spec", "Erin", ctx)

    depts = [ev.target_department for ev in db.added]
    assert "Purchasing" in depts
    assert "Packing / Logistics" in depts
    assert "Invoicing" in depts
    assert all(ev.status == "OPEN" and ev.event_type == "SPEC_CHANGE_ALERT" for ev in db.added)


def test_unpaid_pending_order_never_jumps_to_fulfillment():
    order = SimpleNamespace(
        status="Pending",
        paid=0.0,
        takeoff_data={"countUpRows": [{"tag": "A1", "qty": 10}]},
        pf_number="",
        quotation_sent_date=None,
        stock_checked=False,
    )
    items = [
        SimpleNamespace(
            qty=100,
            po_qty_ordered=0,
            po_ref=None,
            received_qty=0,
            stock_on_hand=5,
            invoice_qty=0,
            delivery_qty=1,
            is_credit=False,
            revision_status="Active",
        )
    ]
    snap = compute_order_workflow_snapshot(order, items)
    assert snap["is_ongoing"] is False
    assert snap["current_stage"] == "quote_pf_sent"
    assert snap["ongoing_metrics"]["picked_pct"] == 0
    assert snap["ongoing_metrics"]["delivered_pct"] == 0

