import os
import sys
from pathlib import Path

import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

os.environ["DATABASE_URL"] = "sqlite:///./test_isolated_ci.db"

from database.cloud_sql import Base, get_db  # noqa: E402
from models.orm_models import PalladiumInvoiceLine, PalladiumPOLine, Project  # noqa: E402
from routes.admin import router as admin_router  # noqa: E402
from routes.invoicing import router as invoicing_router  # noqa: E402
from routes.logistics import router as logistics_router  # noqa: E402
from routes.orders import router as orders_router  # noqa: E402
from routes.procurement import router as procurement_router  # noqa: E402
from routes.products import public_router as products_public_router, router as products_router  # noqa: E402
from routes.projects import router as projects_router  # noqa: E402
from routes.workspace import router as workspace_router  # noqa: E402
from services.firebase_auth import verify_firebase_token  # noqa: E402

app = FastAPI()
app.include_router(orders_router, prefix="/api/orders", dependencies=[Depends(verify_firebase_token)])
app.include_router(procurement_router, prefix="/api", dependencies=[Depends(verify_firebase_token)])
app.include_router(invoicing_router, prefix="/api", dependencies=[Depends(verify_firebase_token)])
app.include_router(logistics_router, prefix="/api", dependencies=[Depends(verify_firebase_token)])
app.include_router(products_router, prefix="/api/products", dependencies=[Depends(verify_firebase_token)])
app.include_router(products_public_router, prefix="/api/products")
app.include_router(projects_router, prefix="/api/projects", dependencies=[Depends(verify_firebase_token)])
app.include_router(admin_router, prefix="/api/admin", dependencies=[Depends(verify_firebase_token)])
app.include_router(workspace_router, prefix="/api/workspace", dependencies=[Depends(verify_firebase_token)])


@pytest.fixture()
def db_and_client(tmp_path):
    db_file = tmp_path / "cross_module_ci.db"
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

    yield TestingSessionLocal, TestClient(app)

    app.dependency_overrides.clear()
    engine.dispose()


def test_order_to_purchasing_and_invoicing_allocation_roundtrip(db_and_client):
    SessionLocal, client = db_and_client
    db = SessionLocal()
    proj = Project(
        name="Integration Villa",
        project_key="integration-villa",
        client_name="Test Client",
        pm_name="CI PM",
    )
    db.add(proj)
    db.commit()
    db.refresh(proj)
    proj_id = proj.id

    db.add(
        PalladiumPOLine(
            document_no="PO-INT-999",
            vendor_name="Delta Light",
            item_code="SKU-INT-001",
            item_description="Entero Downlight",
            order_qty=10.0,
            open_qty=10.0,
            unit_cost=500.0,
            total_value_excl=5000.0,
        )
    )
    db.add(
        PalladiumInvoiceLine(
            document_no="INV-INT-888",
            customer_name="Test Client",
            item_code="SKU-INT-001",
            item_description="Entero Downlight",
            qty=6.0,
            unit_price_excl=900.0,
            line_total_excl=5400.0,
        )
    )
    db.commit()
    db.close()

    po_num = "Q-INT-1001"
    r_ord = client.post(
        "/api/orders/",
        json={
            "project_key": "integration-villa",
            "project_id": proj_id,
            "po_number": po_num,
            "quote_name": "Integration Quote",
            "status": "Active",
        },
    )
    assert r_ord.status_code in (200, 201), r_ord.text

    item_id = f"{po_num}-item1"
    r_items = client.post(
        f"/api/orders/{po_num}/items/batch",
        json=[
            {
                "id": item_id,
                "po_number": po_num,
                "code": "A1",
                "one_one_code": "SKU-INT-001",
                "description": "Entero Downlight",
                "qty": 10,
                "unit_cost": 500,
                "unit_retail": 900,
            }
        ],
    )
    assert r_items.status_code == 200, r_items.text

    # 1. Allocate PO line in Purchasing -> updates OrderItem procurement qty/ref
    r_proc = client.post(
        "/api/procurement/allocate",
        json={
            "allocation_type": "PO",
            "source_doc_no": "PO-INT-999",
            "sku": "SKU-INT-001",
            "project_id": proj_id,
            "order_id": po_num,
            "order_item_id": item_id,
            "allocated_qty": 10,
            "unit_cost": 500,
        },
    )
    assert r_proc.status_code == 200, r_proc.text

    # 2. Allocate Invoice line in Invoicing -> updates OrderItem invoice qty/ref
    r_inv = client.post(
        "/api/invoicing/allocate",
        json={
            "source_doc_no": "INV-INT-888",
            "sku": "SKU-INT-001",
            "project_id": proj_id,
            "order_id": po_num,
            "order_item_id": item_id,
            "allocated_qty": 6,
            "unit_cost": 900,
        },
    )
    assert r_inv.status_code == 200, r_inv.text

    # 3. Verify Order items endpoint reflects both Purchasing & Invoicing allocations
    r_get = client.get(f"/api/orders/{po_num}/items")
    assert r_get.status_code == 200, r_get.text
    data = r_get.json()
    items = data if isinstance(data, list) else data.get("items", [])
    assert len(items) == 1
    assert float(items[0].get("po_qty_ordered") or 0) == 10.0
    assert "PO-INT-999" in str(items[0].get("po_ref") or "")
    assert float(items[0].get("invoice_qty") or 0) == 6.0
    assert "INV-INT-888" in str(items[0].get("invoice_ref") or "")


def test_all_refactored_module_summary_endpoints_respond(db_and_client):
    _, client = db_and_client
    for url in [
        "/api/procurement/summary",
        "/api/invoicing/summary",
        "/api/logistics/documents",
        "/api/logistics/delivery-notes",
        "/api/products/summary",
        "/api/projects/all",
        "/api/workspace/process-hub?period=month",
    ]:
        res = client.get(url)
        assert res.status_code == 200, f"{url} returned {res.status_code}: {res.text}"
        if "/api/workspace/process-hub" in url:
            body = res.json()
            assert "pm_summary" in body
            assert "stage1_pipeline" in body
            assert "stage8_delivery" in body
