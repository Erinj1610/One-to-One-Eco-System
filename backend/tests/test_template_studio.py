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
        # 1. Default studio state uses weasyprint across the portal
        res = client.get("/admin/studio/QUOTATION")
        assert res.status_code == 200
        body = res.json()
        assert body["doc_type"] == "QUOTATION"
        assert body["engine"] == "weasyprint"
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

        # 6. Compile custom 2-column layout_spec + custom table columns + preview HTML
        custom_layout = body["layout_spec"]
        custom_layout["rows"][0]["colWidths"] = [35, 65]
        custom_layout["rows"].append({
            "id": "row-sig",
            "cols": 1,
            "colWidths": [100],
            "marginBottomPt": 8,
            "breakInsideAvoid": True,
            "blocks": [
                {"id": "blk-sig", "col": 0, "type": "custom_text", "title": "Acceptance", "body": "Sign here", "bordered": True}
            ],
        })
        comp = client.post("/admin/studio/QUOTATION/compile-layout", json={"layout_spec": custom_layout})
        assert comp.status_code == 200
        assert "Acceptance" in comp.json()["html"]

        prev2 = client.post(
            "/admin/studio/QUOTATION/preview",
            json={"engine": "html_preview", "layout_spec": custom_layout},
        )
        assert prev2.status_code == 200
        assert "Sign here" in prev2.json()["html"]

        # 7. Non-quotation template (BOQ with boq_grouped + 11 columns + auto-hiding Credits table)
        boq_res = client.get("/admin/studio/BOQ")
        assert boq_res.status_code == 200
        boq_layout = boq_res.json()["layout_spec"]
        assert boq_layout["page"]["orientation"] == "landscape"
        boq_prev = client.post(
            "/admin/studio/BOQ/preview",
            json={"engine": "html_preview", "layout_spec": boq_layout},
        )
        assert boq_prev.status_code == 200
        boq_html = boq_prev.json()["html"]
        assert "Deep Recessed Architectural Downlight" in boq_html
        # Sample order has 0 credit items, so auto-hiding Credits table must not render
        assert "Credits / Deductions" not in boq_html

        # 8. Reusable Snippet Library & Create New Template
        snip_save = client.post(
            "/admin/studio/snippets/save",
            json={"name": "Standard Terms", "kind": "section", "item": body["layout_spec"]["rows"][0]},
        )
        assert snip_save.status_code == 200
        assert len(snip_save.json()["snippets"]) >= 1
        snip_id = snip_save.json()["snippets"][0]["id"]

        snip_list = client.get("/admin/studio/snippets/list")
        assert snip_list.status_code == 200
        assert any(s["id"] == snip_id for s in snip_list.json()["snippets"])

        tpl_create = client.post(
            "/admin/studio/templates/create",
            json={"name": "Site Handover", "clone_from": "BOQ"},
        )
        assert tpl_create.status_code == 200
        new_id = tpl_create.json()["template"]["id"]
        assert new_id.startswith("CUSTOM_SITE_HANDOVER")

        tpl_get = client.get(f"/admin/studio/{new_id}")
        assert tpl_get.status_code == 200
        assert tpl_get.json()["layout_spec"]["page"]["orientation"] == "landscape"

        # 9. Design Fee Proposal renders with Design Fee variables
        df_res = client.get("/admin/studio/DESIGN_FEE_PROPOSAL")
        assert df_res.status_code == 200
        df_prev = client.post(
            "/admin/studio/DESIGN_FEE_PROPOSAL/preview",
            json={"engine": "html_preview", "layout_spec": df_res.json()["layout_spec"]},
        )
        assert df_prev.status_code == 200
        assert "Concept Design Fee" in df_prev.json()["html"]

        # 10. Clean XLSX export via /admin/generate/BOQ?format=xlsx
        xlsx_res = client.post(
            "/admin/generate/BOQ?format=xlsx",
            json={"ORDER_NAME": "Test Order", "items": [{"qty": 2, "description": "Downlight", "retail": 100, "totalRetail": 200}]},
        )
        assert xlsx_res.status_code == 200
        assert xlsx_res.headers.get("X-Engine") == "Studio-XLSX"

        # 11. Instant HTML preview via /admin/generate/BOQ?format=html
        html_res = client.post(
            "/admin/generate/BOQ?format=html",
            json={"ORDER_NAME": "Fast BOQ", "items": [{"qty": 2, "description": "Downlight", "retail": 100, "totalRetail": 200}]},
        )
        assert html_res.status_code == 200
        assert html_res.headers.get("X-Engine") == "Studio-HTML"
        assert "Downlight" in html_res.json()["html"]
        assert "file://" not in html_res.json()["html"]
