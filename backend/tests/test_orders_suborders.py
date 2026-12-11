import os
import sys
from pathlib import Path

import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Ensure backend directory is importable
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# Force isolated temp SQLite DB before importing database/routes (never touch Staging/Prod DB)
os.environ["DATABASE_URL"] = "sqlite:///./test_isolated_ci.db"

from database.cloud_sql import Base, get_db  # noqa: E402
from routes.orders import router as orders_router  # noqa: E402
from routes.antigravity_feedback import router as antigravity_feedback_router  # noqa: E402
from services.firebase_auth import verify_firebase_token  # noqa: E402

app = FastAPI()
app.include_router(orders_router, prefix="/api/orders", dependencies=[Depends(verify_firebase_token)])
app.include_router(antigravity_feedback_router, prefix="/api/antigravity-feedback")


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "isolated_test.db"
    engine = create_engine(f"sqlite:///{db_file}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    def override_auth():
        return {"uid": "ci-test-uid", "email": "ci@1-to-1.world", "name": "CI Runner"}

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[verify_firebase_token] = override_auth

    yield TestClient(app)

    app.dependency_overrides.clear()
    engine.dispose()


def _create_master(client: TestClient, po: str):
    res = client.post(
        "/api/orders/",
        json={
            "project_key": "CI Test Project",
            "po_number": po,
            "quote_name": "CI Test Quote",
            "status": "Quotation",
        },
    )
    assert res.status_code in (200, 201), res.text


def test_supply_status_and_parent_link_persistence(client: TestClient):
    po = "Q-CI-0001"
    _create_master(client, po)

    items = [
        {
            "id": f"{po}-p1",
            "po_number": po,
            "code": "TR-RAIL",
            "description": "Track Rail 2m",
            "qty": 2,
            "floor": "Ground",
            "area": "Lounge",
            "type": "TR1",
            "unit_cost": 100.0,
            "unit_retail": 250.0,
            "supply_status": "1TO1",
            "sort_order": 0,
        },
        {
            "id": f"{po}-c1",
            "po_number": po,
            "code": "SP-HEAD",
            "description": "Track Spot",
            "qty": 4,
            "floor": "Ground",
            "area": "Lounge",
            "type": "TR1",
            "unit_cost": 50.0,
            "unit_retail": 120.0,
            "parent_item_id": f"{po}-p1",
            "supply_status": "1TO1",
            "sort_order": 1,
        },
        {
            "id": f"{po}-tbc",
            "po_number": po,
            "code": "TBC-1",
            "description": "Feature Pendant",
            "qty": 1,
            "floor": "Ground",
            "area": "Dining",
            "type": "P1",
            "unit_cost": 0.0,
            "unit_retail": 0.0,
            "supply_status": "TBC",
            "sort_order": 2,
        },
        {
            "id": f"{po}-byid",
            "po_number": po,
            "code": "ID-1",
            "description": "Wall Sconce",
            "qty": 2,
            "floor": "Ground",
            "area": "Passage",
            "type": "W1",
            "unit_cost": 0.0,
            "unit_retail": 0.0,
            "supply_status": "BY_INTERIOR_DESIGNER",
            "supply_note": "Interior Designer",
            "sort_order": 3,
        },
    ]
    res = client.post(f"/api/orders/{po}/items/batch", json=items)
    assert res.status_code == 200, res.text

    fetched = client.get(f"/api/orders/{po}/items")
    assert fetched.status_code == 200
    data = {it["id"]: it for it in fetched.json()}
    assert data[f"{po}-c1"]["parent_item_id"] == f"{po}-p1"
    assert data[f"{po}-tbc"]["supply_status"] == "TBC"
    assert float(data[f"{po}-tbc"]["unit_retail"]) == 0.0
    assert data[f"{po}-byid"]["supply_status"] == "BY_INTERIOR_DESIGNER"
    assert data[f"{po}-byid"]["supply_note"] == "Interior Designer"


def test_suborder_creation_disabled_prelaunch(client: TestClient):
    po = "Q-CI-0002"
    _create_master(client, po)

    res = client.post(
        f"/api/orders/{po}/sub-orders",
        json={"phase_name": "Phase 1", "items": [{"item_id": "any", "qty_to_allocate": 1}]},
    )
    assert res.status_code == 403
    assert "disabled" in res.json().get("detail", "").lower()


def test_delete_order_cleans_up_items(client: TestClient):
    po = "Q-CI-0004"
    _create_master(client, po)
    item_id = f"{po}-i1"
    client.post(
        f"/api/orders/{po}/items/batch",
        json=[
            {
                "id": item_id,
                "po_number": po,
                "code": "DL-1",
                "description": "Downlight",
                "qty": 2,
                "floor": "Ground",
                "area": "Kitchen",
                "type": "DL1",
                "unit_cost": 50.0,
                "unit_retail": 150.0,
                "sort_order": 0,
            }
        ],
    )
    del_res = client.delete(f"/api/orders/{po}")
    assert del_res.status_code == 200

    m_items = client.get(f"/api/orders/{po}/items").json()
    assert m_items == []


def test_antigravity_feedback_seed_and_reply(client: TestClient):
    res = client.get("/api/antigravity-feedback")
    assert res.status_code == 200, res.text
    body = res.json()
    assert len(body["entries"]) >= 2
    first_id = body["entries"][0]["id"]

    rep = client.put(
        f"/api/antigravity-feedback/{first_id}/reply",
        json={"user_reply": "CI test reply", "user_rating": 5, "standing_rules": "Rule 1"},
    )
    assert rep.status_code == 200
    assert rep.json()["user_reply"] == "CI test reply"
    assert rep.json()["user_rating"] == 5
