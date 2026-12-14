import os
import sys

os.environ["DISABLE_FIREBASE_AUTH"] = "true"

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from fastapi import FastAPI
from fastapi.testclient import TestClient

from database.cloud_sql import Base, engine
from routes.admin import router as admin_router

Base.metadata.create_all(bind=engine)

app = FastAPI()
app.include_router(admin_router, prefix="/admin")


def test_template_studio_lifecycle_and_html_preview():
    with TestClient(app) as client:
        # 1. Default studio state keeps Jasper active until opted in
        res = client.get("/admin/studio/QUOTATION")
        assert res.status_code == 200
        body = res.json()
        assert body["doc_type"] == "QUOTATION"
        assert body["engine"] == "jasper"
        assert "floors" in body["starter_html"]

        # 2. Preview HTML with multi-floor sample data + custom studio settings
        prev = client.post(
            "/admin/studio/QUOTATION/preview",
            json={
                "engine": "html_preview",
                "studio_settings": {"accent_color": "#1e293b", "footer_prefix": "ONE:ONE TEST"},
            },
        )
        assert prev.status_code == 200
        html_out = prev.json()["html"]
        assert "Ground Floor" in html_out
        assert "Kitchen &amp; Scullery" in html_out or "Kitchen & Scullery" in html_out
        assert "Ground Floor Subtotal:" in html_out
        assert "#1e293b" in html_out

        # 3. Publish snapshot & verify version history
        pub = client.post(
            "/admin/studio/QUOTATION/save",
            json={
                "action": "publish",
                "note": "Initial studio publish",
                "html": body["starter_html"],
                "studio_settings": {"accent_color": "#1e293b"},
            },
        )
        assert pub.status_code == 200
        versions = pub.json()["versions"]
        assert len(versions) >= 1
        snap_id = versions[0]["id"]

        # 4. Rollback snapshot
        rb = client.post(
            "/admin/studio/QUOTATION/rollback",
            json={"version_id": snap_id, "publish": True},
        )
        assert rb.status_code == 200

        # 5. Toggle engine to weasyprint and back to jasper
        eng1 = client.post("/admin/studio/QUOTATION/engine", json={"engine": "weasyprint"})
        assert eng1.status_code == 200
        assert eng1.json()["engine"] == "weasyprint"

        eng2 = client.post("/admin/studio/QUOTATION/engine", json={"engine": "jasper"})
        assert eng2.status_code == 200
        assert eng2.json()["engine"] == "jasper"
