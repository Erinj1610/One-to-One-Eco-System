from datetime import datetime
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database.cloud_sql import get_db
from models.orm_models import AntigravityFeedbackEntry

router = APIRouter()

REPO_ROOT = Path(__file__).resolve().parents[2]


class FeedbackCreateSchema(BaseModel):
    session_date: str
    title: str
    commit_sha: Optional[str] = None
    overall_score: int = 50
    wasted_pct: int = 50
    prompt_clarity_score: int = 50
    architecture_score: int = 50
    verification_score: int = 50
    design_first_score: int = 50
    what_worked: Optional[str] = ""
    where_user_limited_ai: Optional[str] = ""
    where_ai_failed: Optional[str] = ""
    next_recommendation: Optional[str] = ""
    author_name: Optional[str] = "Antigravity AI"


class FeedbackReplySchema(BaseModel):
    user_reply: Optional[str] = ""
    user_rating: Optional[int] = None
    standing_rules: Optional[str] = ""


def _count_lines(rel_path: str) -> Optional[int]:
    try:
        p = REPO_ROOT / rel_path
        if p.exists():
            with p.open("r", encoding="utf-8", errors="ignore") as f:
                return sum(1 for _ in f)
    except Exception:
        pass
    return None


def _get_codebase_health():
    files = [
        {"name": "OrdersPage.jsx", "path": "frontend/src/pages/OrdersPage.jsx", "target": 600},
        {"name": "TakeoffSpecEngine.jsx", "path": "frontend/src/components/TakeoffSpecEngine.jsx", "target": 600},
        {"name": "SalesTracker.jsx", "path": "frontend/src/pages/SalesTracker.jsx", "target": 600},
        {"name": "PurchasingPage.jsx", "path": "frontend/src/pages/PurchasingPage.jsx", "target": 600},
        {"name": "InvoicesPage.jsx", "path": "frontend/src/pages/InvoicesPage.jsx", "target": 600},
        {"name": "PaymentsPage.jsx", "path": "frontend/src/pages/PaymentsPage.jsx", "target": 600},
        {"name": "LogisticsPage.jsx", "path": "frontend/src/pages/LogisticsPage.jsx", "target": 600},
        {"name": "PackingListWorkbenchModal.jsx", "path": "frontend/src/components/logistics/PackingListWorkbenchModal.jsx", "target": 600},
        {"name": "ProductsPage.jsx", "path": "frontend/src/pages/ProductsPage.jsx", "target": 600},
        {"name": "ProjectManagement.jsx", "path": "frontend/src/pages/projects/ProjectManagement.jsx", "target": 600},
        {"name": "CrmPage.jsx", "path": "frontend/src/pages/CrmPage.jsx", "target": 600},
        {"name": "PipelinePage.jsx", "path": "frontend/src/pages/PipelinePage.jsx", "target": 600},
        {"name": "SettingsPage.jsx", "path": "frontend/src/pages/SettingsPage.jsx", "target": 600},
        {"name": "ReportsPage.jsx", "path": "frontend/src/pages/ReportsPage.jsx", "target": 600},
        {"name": "TicketLoggerPage.jsx", "path": "frontend/src/pages/TicketLoggerPage.jsx", "target": 600},
        {"name": "orders.py", "path": "backend/routes/orders.py", "target": 500},
        {"name": "orders_workflows.py", "path": "backend/routes/orders_workflows.py", "target": 600},
        {"name": "procurement.py", "path": "backend/routes/procurement.py", "target": 500},
        {"name": "procurement_workflows.py", "path": "backend/routes/procurement_workflows.py", "target": 600},
        {"name": "invoicing.py", "path": "backend/routes/invoicing.py", "target": 500},
        {"name": "invoicing_workflows.py", "path": "backend/routes/invoicing_workflows.py", "target": 600},
        {"name": "logistics.py", "path": "backend/routes/logistics.py", "target": 500},
        {"name": "logistics_delivery.py", "path": "backend/routes/logistics_delivery.py", "target": 600},
        {"name": "products.py", "path": "backend/routes/products.py", "target": 500},
        {"name": "products_bulk.py", "path": "backend/routes/products_bulk.py", "target": 600},
        {"name": "projects.py", "path": "backend/routes/projects.py", "target": 500},
        {"name": "projects_relational.py", "path": "backend/routes/projects_relational.py", "target": 600},
        {"name": "admin.py", "path": "backend/routes/admin.py", "target": 500},
        {"name": "admin_generate.py", "path": "backend/routes/admin_generate.py", "target": 600},
    ]
    results = []
    for f in files:
        lines = _count_lines(f["path"])
        if lines is not None:
            status = "healthy" if lines <= f["target"] else ("warning" if lines <= f["target"] * 3 else "critical")
            results.append({**f, "lines": lines, "status": status})
    return results


REGRESSION_REGISTRY = [
    {
        "id": "REG-001",
        "bug": "Sub-Orders appearing blank when opened after filtering Master BOQ",
        "test": "OrdersPage resets scopeFilter='ALL' + fetches live items; pytest verifies sub-order items",
        "guard": "backend/tests/test_orders_suborders.py::test_suborder_bundling_and_no_double_allocation",
        "status": "Guarded",
    },
    {
        "id": "REG-002",
        "bug": "Double-allocating Master items across multiple sub-orders",
        "test": "Duplicate sub-order allocation returns 0 / 400 and never overwrites existing sub_order_ref",
        "guard": "backend/tests/test_orders_suborders.py::test_suborder_bundling_and_no_double_allocation",
        "status": "Guarded",
    },
    {
        "id": "REG-003",
        "bug": "Empty 0-item sub-orders created when Master items weren't saved yet",
        "test": "create_sub_order rejects 0-item allocation with 400 Bad Request",
        "guard": "backend/tests/test_orders_suborders.py::test_empty_suborder_blocked",
        "status": "Guarded",
    },
    {
        "id": "REG-004",
        "bug": "Deleting a sub-order left ghost sub_order_ref on Master items",
        "test": "DELETE /api/orders/{sub_po} clears sub_order_ref back to None on Master items",
        "guard": "backend/tests/test_orders_suborders.py::test_delete_suborder_releases_master_items",
        "status": "Guarded",
    },
    {
        "id": "REG-005",
        "bug": "TBC & By Others items retaining prices or missing supply_status persistence",
        "test": "Batch save & fetch preserve supply_status, supply_note, and parent_item_id",
        "guard": "backend/tests/test_orders_suborders.py::test_supply_status_and_parent_link_persistence",
        "status": "Guarded",
    },
    {
        "id": "REG-006",
        "bug": "Frontend runtime ReferenceError crashes (e.g. activeOrder is not defined)",
        "test": "Playwright headless browser smoke check asserts zero uncaught pageerror exceptions",
        "guard": "frontend/tests/e2e/smoke.spec.mjs",
        "status": "Guarded",
    },
]


def _seed_initial_entries(db: Session):
    # Ensure Phase 1 entry reflects honest recalibrated score (36%, not 62%)
    existing_p1 = db.query(AntigravityFeedbackEntry).filter(
        AntigravityFeedbackEntry.commit_sha == "phase-1-hub"
    ).first()
    if existing_p1 and existing_p1.overall_score == 62:
        existing_p1.overall_score = 36
        existing_p1.wasted_pct = 64
        existing_p1.prompt_clarity_score = 45
        existing_p1.architecture_score = 20
        existing_p1.verification_score = 28
        existing_p1.design_first_score = 65
        existing_p1.where_ai_failed = (
            "• Initially inflated this score to 62% just for building a dashboard, instead of scoring actual engineering & test coverage honestly.\n"
            "• Should have proposed an isolated ephemeral CI test DB upfront instead of mentioning live Staging cleanup."
        )
        db.commit()
    if db.query(AntigravityFeedbackEntry).count() > 0:
        existing_p2 = db.query(AntigravityFeedbackEntry).filter(
            AntigravityFeedbackEntry.commit_sha == "phase-2-slice-1"
        ).first()
        if not existing_p2:
            p2 = AntigravityFeedbackEntry(
                session_date="2026-12-11",
                title="Phase 2 (Slices 1–2): Honest Recalibration + Extracted OrderPrTab & OrdersLedgerTable",
                commit_sha="phase-2-slice-1",
                overall_score=41,
                wasted_pct=59,
                prompt_clarity_score=50,
                architecture_score=30,
                verification_score=30,
                design_first_score=68,
                what_worked=(
                    "• You called out my inflated 62% score immediately — forcing honest engineering telemetry.\n"
                    "• Cleanly extracted OrderPrTab.jsx & OrdersLedgerTable.jsx out of OrdersPage.jsx (~725 lines removed) with zero build errors."
                ),
                where_user_limited_ai=(
                    "• OrdersPage.jsx is still ~9,221 lines (BOQ Spreadsheet, Docs, and Operations tabs still embedded).\n"
                    "• TakeoffSpecEngine.jsx (~9,652 lines) and orders.py (~2,963 lines) still need modular extraction."
                ),
                where_ai_failed=(
                    "• Earlier inflated Phase 1 score to 62%; recalibrated down to an honest 36% -> 41%."
                ),
                next_recommendation=(
                    "Next Phase 2 slices: extract OrderDocsTab & OrderOperationsTab from OrdersPage.jsx, and add Playwright E2E coverage for the Orders workspace."
                ),
                user_reply="",
                user_rating=None,
                standing_rules="",
                author_name="Antigravity AI",
            )
            db.add(p2)
            db.commit()
        existing_p2b = db.query(AntigravityFeedbackEntry).filter(
            AntigravityFeedbackEntry.commit_sha == "phase-2-slice-3-4"
        ).first()
        if not existing_p2b:
            p2b = AntigravityFeedbackEntry(
                session_date="2026-12-11",
                title="Phase 2 (Slices 3–4): Extracted OrderDocsTab & OrderOperationsTab + Multi-Route Playwright",
                commit_sha="phase-2-slice-3-4",
                overall_score=46,
                wasted_pct=54,
                prompt_clarity_score=55,
                architecture_score=38,
                verification_score=35,
                design_first_score=70,
                what_worked=(
                    "• Cut OrdersPage.jsx down from 9,946 lines to ~7,245 lines (-2,700 lines) across 4 clean modules.\n"
                    "• Expanded Playwright smoke checks across /, /orders, and /antigravity-feedback."
                ),
                where_user_limited_ai=(
                    "• OrderBoqSpreadsheet (~1,350 lines) and TakeoffSpecEngine.jsx (~9,650 lines) still remain monolithic.\n"
                    "• Playwright still checks unauthenticated route boots — authenticated E2E flow tests are still needed."
                ),
                where_ai_failed=(
                    "• Keep watching prop counts on extracted tabs (OrderDocsTab takes 40+ props; a shared OrderWorkspaceContext would be cleaner next)."
                ),
                next_recommendation=(
                    "Next Phase 2 step: extract OrderBoqSpreadsheet from OrdersPage.jsx and introduce an OrderWorkspaceContext so tabs don't need 40+ props."
                ),
                user_reply="",
                user_rating=None,
                standing_rules="",
                author_name="Antigravity AI",
            )
            db.add(p2b)
            db.commit()
        existing_p2c = db.query(AntigravityFeedbackEntry).filter(
            AntigravityFeedbackEntry.commit_sha == "phase-2-boq-takeoff-orders-split"
        ).first()
        if not existing_p2c:
            p2c = AntigravityFeedbackEntry(
                session_date="2026-12-11",
                title="Modularization Sprint: BOQ Spreadsheet, Takeoff Builders & Orders Workflows Split",
                commit_sha="phase-2-boq-takeoff-orders-split",
                overall_score=52,
                wasted_pct=48,
                prompt_clarity_score=58,
                architecture_score=48,
                verification_score=38,
                design_first_score=72,
                what_worked=(
                    "• Extracted OrderBoqSpreadsheet.jsx — OrdersPage.jsx is now ~5,927 lines (down ~4,019 lines from 9,946).\n"
                    "• Split LinearLedBuilder.jsx, TrackSystemBuilder.jsx & TakeoffPasteModal.jsx out of TakeoffSpecEngine.jsx (9,662 -> ~7,729 lines).\n"
                    "• Split sub-orders, split orders, swaps, audit logs & variation docs into backend/routes/orders_workflows.py (orders.py 2,963 -> ~1,648 lines)."
                ),
                where_user_limited_ai=(
                    "• OrdersPage.jsx (~5,927 lines) and TakeoffSpecEngine.jsx (~7,729 lines, Count-Up & Point Fixtures) still hold large state/handler blocks.\n"
                    "• Automated verification covers pytest API tests + unauthenticated Playwright boot checks — authenticated E2E click-through flows are still manual."
                ),
                where_ai_failed=(
                    "• Extracted Takeoff builders still pass 19–45 props instead of a shared context/hook; next pass should consolidate workspace state cleanly."
                ),
                next_recommendation=(
                    "Next: test the BOQ Spreadsheet, Linear LED Builder, Track System Builder, CSV Paste, and Sub-Order/Swap flows on Live Staging, and consider authenticated Playwright E2E coverage."
                ),
                user_reply="",
                user_rating=None,
                standing_rules="",
                author_name="Antigravity AI",
            )
            db.add(p2c)
            db.commit()
        existing_p2d = db.query(AntigravityFeedbackEntry).filter(
            AntigravityFeedbackEntry.commit_sha == "phase-2-full-portal-refactor"
        ).first()
        if not existing_p2d:
            p2d = AntigravityFeedbackEntry(
                session_date="2026-12-14",
                title="Full-Portal Refactor (Modules 1–8) + Cross-Module CI Guard",
                commit_sha="phase-2-full-portal-refactor",
                overall_score=64,
                wasted_pct=36,
                prompt_clarity_score=66,
                architecture_score=62,
                verification_score=58,
                design_first_score=74,
                what_worked=(
                    "• Refactored all 8 portal modules cleanly using AST scope extraction (Orders/Takeoff, SalesTracker, Purchasing, Invoicing/Payments, Logistics/Packing, Products, Projects/CRM/Pipeline, Settings/Reports/Tickets/Admin).\n"
                    "• Added full-portal JS + JSX AST undefined-reference CI gate (200 files, 0 undefs) + fixed legacy ReferenceErrors (setDivision, refreshProjects, setSearch, MapPin, Tag).\n"
                    "• Expanded pytest with Order -> Purchasing -> Invoicing cross-module integration tests and Playwright across all 15 refactored routes."
                ),
                where_user_limited_ai=(
                    "• Remaining 36% gap: main page files (e.g. SalesTracker 5,006 lines, OrdersPage 4,731 lines) still hold large state/handler blocks, and Playwright still tests unauthenticated route boots rather than logged-in CRUD clicks."
                ),
                where_ai_failed=(
                    "• Earlier regex prop extraction caused ReferenceErrors in Orders/Takeoff before switching to full AST scope analysis and adding the CI AST gate."
                ),
                next_recommendation=(
                    "Do a quick Staging walkthrough (create/edit order, allocate PO & Invoice, check SalesTracker) and add authenticated Playwright E2E tests when ready."
                ),
                user_reply="",
                user_rating=None,
                standing_rules="",
                author_name="Antigravity AI",
            )
            db.add(p2d)
            db.commit()
        return
    baseline = AntigravityFeedbackEntry(
        session_date="2026-12-11",
        title="Baseline Audit: Where We Stand & Launching the 10X System",
        commit_sha="staging-baseline",
        overall_score=30,
        wasted_pct=70,
        prompt_clarity_score=40,
        architecture_score=20,
        verification_score=15,
        design_first_score=55,
        what_worked=(
            "• You treat me as a full-stack engineer (DB + FastAPI + React + Cloud Run), not a snippet toy.\n"
            "• You started enforcing 'analyze and discuss before implementing' on Sub-Orders & Undo Phases.\n"
            "• Strong Staging-only discipline keeps Production safe."
        ),
        where_user_limited_ai=(
            "• Bundling 5–6 complex issues into one unformatted paragraph forces me to guess edge cases.\n"
            "• Pushing for quick symptom patches on 10,000-line monoliths (OrdersPage.jsx, TakeoffSpecEngine.jsx) without refactoring.\n"
            "• Zero automated tests until today — using your team as manual QA for bugs CI can catch in 10 seconds."
        ),
        where_ai_failed=(
            "• Missed projects.py missing fields (sub_order_ref, parent_item_id, supply_status) during the first Sub-Order pass.\n"
            "• Initially put Supply Status inside the Description cell instead of its own dedicated column.\n"
            "• Didn't reset scopeFilter on handleOpenWorkspace until you hit blank Sub-Orders."
        ),
        next_recommendation=(
            "1. Use the 10X Prompt Builder tab here for every non-trivial request.\n"
            "2. Keep 'Never Break Twice': every team bug gets an automated pytest/Playwright guard.\n"
            "3. Next big leverage milestone: incrementally split OrdersPage.jsx & TakeoffSpecEngine.jsx into clean modules."
        ),
        user_reply="",
        user_rating=None,
        standing_rules="1. Staging-only always (never touch main).\n2. Discuss & align before coding complex workflows.\n3. Never break twice: add automated test for every real bug.",
        author_name="Antigravity AI",
    )
    phase1 = AntigravityFeedbackEntry(
        session_date="2026-12-11",
        title="Phase 1 Upgrade: ANTIGRAVITY FEEDBACK Hub + Isolated pytest & Playwright CI",
        commit_sha="phase-1-hub",
        overall_score=36,
        wasted_pct=64,
        prompt_clarity_score=45,
        architecture_score=20,
        verification_score=28,
        design_first_score=65,
        what_worked=(
            "• You asked for complete honesty instead of sugarcoating — unlocked real structural improvements.\n"
            "• You caught the CI database isolation risk ('be careful with auto-cleanup') before implementation — leading to a 100% isolated ephemeral CI DB."
        ),
        where_user_limited_ai=(
            "• Monolith refactoring (OrdersPage.jsx 10k lines, TakeoffSpecEngine.jsx 9.6k lines) is still pending Phase 2.\n"
            "• Only 4 pytest tests and 1 Playwright smoke check exist so far — core Takeoff/BOQ/Invoice flows still need full E2E coverage.\n"
            "• 10X Prompt Builder hasn't been used on real feature cycles yet."
        ),
        where_ai_failed=(
            "• Initially inflated this score to 62% just for building a dashboard, instead of scoring actual engineering & test coverage honestly.\n"
            "• Should have proposed an isolated ephemeral CI test DB upfront instead of mentioning live Staging cleanup."
        ),
        next_recommendation=(
            "Start Phase 2: incrementally extract OrdersPage.jsx into OrderPrTab, OrdersLedgerTable, OrderBoqSpreadsheet, OrderDocsTab, and OrderOperationsTab."
        ),
        user_reply="",
        user_rating=None,
        standing_rules="",
        author_name="Antigravity AI",
    )
    db.add(baseline)
    db.add(phase1)
    db.commit()


def _serialize(e: AntigravityFeedbackEntry):
    return {
        "id": e.id,
        "session_date": e.session_date,
        "title": e.title,
        "commit_sha": e.commit_sha,
        "overall_score": e.overall_score,
        "wasted_pct": e.wasted_pct,
        "prompt_clarity_score": e.prompt_clarity_score,
        "architecture_score": e.architecture_score,
        "verification_score": e.verification_score,
        "design_first_score": e.design_first_score,
        "what_worked": e.what_worked or "",
        "where_user_limited_ai": e.where_user_limited_ai or "",
        "where_ai_failed": e.where_ai_failed or "",
        "next_recommendation": e.next_recommendation or "",
        "user_reply": e.user_reply or "",
        "user_rating": e.user_rating,
        "standing_rules": e.standing_rules or "",
        "author_name": e.author_name or "Antigravity AI",
        "created_at": e.created_at.isoformat() if e.created_at else None,
        "updated_at": e.updated_at.isoformat() if e.updated_at else None,
    }


@router.get("/")
@router.get("")
def get_antigravity_feedback(db: Session = Depends(get_db)):
    _seed_initial_entries(db)
    entries = db.query(AntigravityFeedbackEntry).order_by(AntigravityFeedbackEntry.id.desc()).all()
    latest = entries[0] if entries else None
    return {
        "entries": [_serialize(e) for e in entries],
        "latest_score": latest.overall_score if latest else 0,
        "latest_wasted": latest.wasted_pct if latest else 100,
        "codebase_health": _get_codebase_health(),
        "regression_registry": REGRESSION_REGISTRY,
    }


@router.post("/")
@router.post("")
def create_antigravity_feedback(payload: FeedbackCreateSchema, db: Session = Depends(get_db)):
    entry = AntigravityFeedbackEntry(
        session_date=payload.session_date,
        title=payload.title,
        commit_sha=payload.commit_sha,
        overall_score=max(0, min(100, payload.overall_score)),
        wasted_pct=max(0, min(100, payload.wasted_pct)),
        prompt_clarity_score=max(0, min(100, payload.prompt_clarity_score)),
        architecture_score=max(0, min(100, payload.architecture_score)),
        verification_score=max(0, min(100, payload.verification_score)),
        design_first_score=max(0, min(100, payload.design_first_score)),
        what_worked=payload.what_worked,
        where_user_limited_ai=payload.where_user_limited_ai,
        where_ai_failed=payload.where_ai_failed,
        next_recommendation=payload.next_recommendation,
        author_name=payload.author_name or "Antigravity AI",
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return _serialize(entry)


@router.put("/{entry_id}/reply")
def reply_antigravity_feedback(entry_id: int, payload: FeedbackReplySchema, db: Session = Depends(get_db)):
    entry = db.query(AntigravityFeedbackEntry).filter(AntigravityFeedbackEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Feedback entry not found")
    entry.user_reply = payload.user_reply
    if payload.user_rating is not None:
        entry.user_rating = max(1, min(5, payload.user_rating))
    if payload.standing_rules is not None:
        entry.standing_rules = payload.standing_rules
    entry.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(entry)
    return _serialize(entry)
