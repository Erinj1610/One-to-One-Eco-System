import copy
import datetime
import json
import os
import re
import tempfile
import urllib.request
import uuid
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Body, Depends, HTTPException
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy import desc, or_
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified

from database.cloud_sql import get_db
from models.orm_models import Order, OrderItem, Project, TemplateConfig
from services.weasy_engine import (
    DEFAULT_STUDIO_SETTINGS,
    get_starter_template,
    render_weasy_html,
    render_weasy_pdf,
)
from services.weasy_layout_compiler import (
    compile_layout_to_jinja,
    get_default_layout_for_doc,
)

router = APIRouter()


def _get_or_init_config(db: Session, doc_type: str) -> TemplateConfig:
    key = doc_type.upper().strip()
    cfg = db.query(TemplateConfig).filter(TemplateConfig.template_key == key).first()
    if not cfg:
        cfg = TemplateConfig(template_key=key, config_json={}, html_content=None)
        db.add(cfg)
        db.commit()
        db.refresh(cfg)
    return cfg


def _build_order_payload(db: Session, order_id: Optional[int] = None) -> Dict[str, Any]:
    """Builds a real document payload from Cloud SQL Order + OrderItems, or a realistic sample."""
    if order_id:
        order = db.query(Order).filter(Order.id == order_id).first()
        if not order:
            raise HTTPException(status_code=404, detail=f"Order {order_id} not found")

        proj = db.query(Project).filter(Project.id == order.project_id).first() if order.project_id else None
        raw_items = (
            db.query(OrderItem)
            .filter(or_(OrderItem.order_id == str(order.id), OrderItem.order_id == (order.po_number or "")))
            .order_by(OrderItem.sort_order.asc(), OrderItem.id.asc())
            .all()
        )

        subtotal = 0.0
        items_payload: List[Dict[str, Any]] = []
        for it in raw_items:
            qty = float(it.qty or 0)
            retail = float(it.unit_retail or 0)
            line_tot = qty * retail
            is_spacer = bool(
                (it.type or "").upper().strip() == "SPACER"
                or (not (it.description or "").strip() and not (it.one_one_code or it.code or "").strip() and qty == 0)
            )
            is_cred = bool(not is_spacer and (getattr(it, "is_credit", False) or qty < 0 or retail < 0 or line_tot < 0))
            if not is_spacer:
                subtotal += line_tot
            items_payload.append({
                "qty": qty,
                "planCode": it.type or "",
                "oneOneCode": it.one_one_code or it.code or "",
                "code": it.code or it.one_one_code or "",
                "description": it.description or "",
                "floor": it.floor or "",
                "area": it.area or "",
                "dimming": it.dimming or "-",
                "brand": it.brand or "",
                "material": getattr(it, "material_colour", None) or "",
                "itemClass": getattr(it, "item_class", None) or "Standard",
                "retail": retail,
                "totalRetail": line_tot,
                "isCredit": is_cred,
                "isSpacer": is_spacer,
                "stockStatus": it.stock_status or "",
                "eta": it.eta or getattr(it, "lead_time", None) or "",
            })

        discount_pct = float(order.discount or 0.0)
        discount_amt = round(subtotal * (discount_pct / 100.0), 2) if discount_pct > 0 else 0.0
        net_excl = max(0.0, subtotal - discount_amt)
        vat_pct = float(order.vat_percentage if order.vat_percentage is not None else 15.0)
        vat_amt = round(net_excl * (vat_pct / 100.0), 2)
        total_incl = round(net_excl + vat_amt, 2)
        dep_pct = float(order.deposit_percentage if order.deposit_percentage is not None else 50.0)
        dep_amt = float(order.deposit_value) if order.deposit_value else round(total_incl * (dep_pct / 100.0), 2)

        return {
            "ORDER_ID": order.id,
            "ORDER_NUMBER": order.po_number or f"ORD-{order.id}",
            "DOCUMENT_NUMBER": order.pf_number or order.po_number or f"Q-{order.id}",
            "ORDER_NAME": order.quote_name or order.project_full_name or (proj.name if proj else f"Order #{order.id}"),
            "PROJECT_NAME": order.project_full_name or (proj.name if proj else order.project_key or "Project"),
            "DATE": order.order_date or datetime.date.today().strftime("%d %b %Y"),
            "ONEONE_REP": order.one_one_rep or order.pm_name or "Martin Doller",
            "PM_NAME": order.pm_name or order.one_one_rep or "Martin Doller",
            "PM_PHONE": order.pm_phone or "087 711 0660",
            "PM_EMAIL": order.pm_email or "info@onetoone.co.za",
            "CLIENT_NAME": order.client_name or order.client or "",
            "CLIENT_COMPANY": order.client_company or order.client_name or order.client or "",
            "CLIENT_CONTACT_PERSON": order.client_contact or order.client_name or "",
            "CLIENT_PHONE": order.client_phone or "",
            "CLIENT_EMAIL": order.client_email or "",
            "DELIVERY_ADDRESS": order.delivery_address or "",
            "BILLING_DETAILS": order.billing_details or "",
            "SUBTOTAL": f"R {subtotal:,.2f}",
            "DISCOUNT_PERCENT": f"{discount_pct:g}%",
            "DISCOUNT_AMOUNT": f"-R {discount_amt:,.2f}" if discount_amt > 0 else "R 0.00",
            "VAT_PERCENT": f"{vat_pct:g}%",
            "VAT_AMOUNT": f"R {vat_amt:,.2f}",
            "TOTAL_RETAIL": f"R {total_incl:,.2f}",
            "DEPOSIT_PERCENT": f"{dep_pct:g}%",
            "DEPOSIT": f"R {dep_amt:,.2f}",
            "TOTAL_PAID": f"R {float(order.paid or 0.0):,.2f}",
            "BALANCE_OUTSTANDING": f"R {float(order.outstanding or max(0.0, total_incl - float(order.paid or 0.0))):,.2f}",
            "items": items_payload,
            "payments": order.payments if isinstance(order.payments, list) else [],
        }

    # Realistic multi-floor sample payload when no order_id is selected
    return {
        "ORDER_NUMBER": "PO-SAMPLE-001",
        "DOCUMENT_NUMBER": "Q-2026-042",
        "ORDER_NAME": "Clifton Residence — Architectural Lighting",
        "PROJECT_NAME": "Clifton Residence",
        "DATE": datetime.date.today().strftime("%d %b %Y"),
        "ONEONE_REP": "Martin Doller",
        "PM_PHONE": "087 711 0660",
        "PM_EMAIL": "martin@onetoone.co.za",
        "CLIENT_COMPANY": "Clifton Estates (Pty) Ltd",
        "CLIENT_CONTACT_PERSON": "Sarah Jenkins",
        "CLIENT_EMAIL": "sarah@cliftonestates.co.za",
        "CLIENT_PHONE": "082 555 0199",
        "DELIVERY_ADDRESS": "14 Kloof Road, Clifton, Cape Town",
        "SUBTOTAL": "R 148,500.00",
        "DISCOUNT_PERCENT": "5%",
        "DISCOUNT_AMOUNT": "-R 7,425.00",
        "VAT_PERCENT": "15%",
        "VAT_AMOUNT": "R 21,161.25",
        "TOTAL_RETAIL": "R 162,236.25",
        "DEPOSIT_PERCENT": "50%",
        "DEPOSIT": "R 81,118.13",
        "TOTAL_PAID": "R 81,118.13",
        "BALANCE_OUTSTANDING": "R 81,118.12",
        "items": [
            {"floor": "Ground Floor", "area": "Kitchen & Scullery", "planCode": "DL1", "oneOneCode": "121-DL-902", "description": "Deep Recessed Architectural Downlight 12W 2700K DALI", "qty": 14, "retail": 1450, "totalRetail": 20300},
            {"floor": "Ground Floor", "area": "Open Plan Lounge", "planCode": "TR1", "oneOneCode": "121-TR-300B", "description": "48V Magnetic Recessed Track System 3m + Spots", "qty": 6, "retail": 6200, "totalRetail": 37200},
            {"floor": "Ground Floor", "area": "Dining Feature", "planCode": "PD1", "oneOneCode": "121-PD-440", "description": "Linear Brass Pendant 2400mm (Supplied by Interior Designer)", "qty": 1, "retail": 0, "totalRetail": 0, "supplyStatus": "BY_OTHERS"},
            {"floor": "First Floor", "area": "Main Bedroom Suite", "planCode": "WL1", "oneOneCode": "121-WL-118", "description": "Minimalist Plaster-In Wall Washer 2700K", "qty": 8, "retail": 2625, "totalRetail": 21000},
            {"floor": "First Floor", "area": "Main Bathroom", "planCode": "DL2", "oneOneCode": "121-DL-IP65", "description": "IP65 Wet-Area Gimbal Downlight (TBC Final Trim Finish)", "qty": 10, "retail": 1800, "totalRetail": 18000, "supplyStatus": "TBC"},
            {"floor": "External", "area": "Pool Deck & Garden", "planCode": "EXT1", "oneOneCode": "121-EX-505", "description": "316 Stainless Marine Grade Spike Spot 3000K", "qty": 20, "retail": 2600, "totalRetail": 52000},
        ],
        "payments": [
            {"date": "2026-12-01", "reference": "DEP-8821", "amount": 81118.13},
        ],
    }


@router.get("/studio/orders/sample-list")
def list_sample_orders_for_studio(limit: int = 30, db: Session = Depends(get_db)):
    orders = (
        db.query(Order)
        .filter(or_(Order.is_sub_order == False, Order.is_sub_order.is_(None)))
        .order_by(desc(Order.id))
        .limit(max(1, min(limit, 100)))
        .all()
    )
    return [
        {
            "id": o.id,
            "po_number": o.po_number or f"ORD-{o.id}",
            "quote_name": o.quote_name or o.project_full_name or o.project_key or f"Order #{o.id}",
            "client_name": o.client_company or o.client_name or o.client or "",
            "pm_name": o.pm_name or o.one_one_rep or "",
            "value": float(o.value or 0.0),
        }
        for o in orders
    ]


@router.get("/studio/snippets/list")
def list_studio_snippets(db: Session = Depends(get_db)):
    cfg = _get_or_init_config(db, "STUDIO_SNIPPETS")
    cjson = dict(cfg.config_json or {})
    return {"snippets": cjson.get("snippets") or []}


@router.post("/studio/snippets/save")
def save_studio_snippet(payload: Dict[str, Any] = Body(...), db: Session = Depends(get_db)):
    name = str(payload.get("name") or "").strip()
    kind = (payload.get("kind") or "section").lower().strip()
    item = payload.get("item")
    if not name or not isinstance(item, dict):
        raise HTTPException(status_code=400, detail="name and item are required")

    cfg = _get_or_init_config(db, "STUDIO_SNIPPETS")
    cjson = dict(cfg.config_json or {})
    snippets = list(cjson.get("snippets") or [])
    snippets.insert(0, {
        "id": uuid.uuid4().hex[:8],
        "name": name,
        "kind": kind,
        "item": copy.deepcopy(item),
        "created_at": datetime.datetime.utcnow().isoformat() + "Z",
    })
    cjson["snippets"] = snippets[:50]
    cfg.config_json = cjson
    flag_modified(cfg, "config_json")
    db.commit()
    return {"status": "ok", "snippets": cjson["snippets"]}


@router.delete("/studio/snippets/{snippet_id}")
def delete_studio_snippet(snippet_id: str, db: Session = Depends(get_db)):
    cfg = _get_or_init_config(db, "STUDIO_SNIPPETS")
    cjson = dict(cfg.config_json or {})
    snippets = [s for s in (cjson.get("snippets") or []) if s.get("id") != snippet_id]
    cjson["snippets"] = snippets
    cfg.config_json = cjson
    flag_modified(cfg, "config_json")
    db.commit()
    return {"status": "ok", "snippets": snippets}


@router.get("/studio/templates/list")
def list_studio_templates(db: Session = Depends(get_db)):
    cfg = _get_or_init_config(db, "STUDIO_CUSTOM_TEMPLATES")
    cjson = dict(cfg.config_json or {})
    return {"templates": cjson.get("templates") or []}


@router.post("/studio/templates/create")
def create_studio_template(payload: Dict[str, Any] = Body(...), db: Session = Depends(get_db)):
    name = str(payload.get("name") or "").strip()
    clone_from = str(payload.get("clone_from") or "").upper().strip()
    if not name:
        raise HTTPException(status_code=400, detail="Template name is required")

    slug = re.sub(r"[^A-Z0-9]+", "_", name.upper()).strip("_")
    if not slug:
        slug = uuid.uuid4().hex[:6].upper()
    doc_id = f"CUSTOM_{slug}"

    cfg_list = _get_or_init_config(db, "STUDIO_CUSTOM_TEMPLATES")
    cjson_list = dict(cfg_list.config_json or {})
    templates = list(cjson_list.get("templates") or [])
    if any(t.get("id") == doc_id for t in templates):
        doc_id = f"{doc_id}_{uuid.uuid4().hex[:4].upper()}"

    templates.append({"id": doc_id, "label": name})
    cjson_list["templates"] = templates
    cfg_list.config_json = cjson_list
    flag_modified(cfg_list, "config_json")

    # Initialize the new template's layout_spec (cloned if requested)
    new_cfg = _get_or_init_config(db, doc_id)
    new_json = dict(new_cfg.config_json or {})
    if clone_from:
        src_cfg = db.query(TemplateConfig).filter(TemplateConfig.template_key == clone_from).first()
        src_json = (src_cfg.config_json or {}) if src_cfg else {}
        src_layout = src_json.get("layout_spec") or get_default_layout_for_doc(clone_from)
        new_json["layout_spec"] = copy.deepcopy(src_layout)
        if isinstance(src_json.get("studio_settings"), dict):
            new_json["studio_settings"] = copy.deepcopy(src_json["studio_settings"])
    else:
        new_json["layout_spec"] = get_default_layout_for_doc(doc_id)

    compiled = compile_layout_to_jinja(new_json["layout_spec"], doc_id)
    new_json["draft_html"] = compiled
    new_cfg.html_content = compiled
    new_cfg.config_json = new_json
    flag_modified(new_cfg, "config_json")
    db.commit()

    return {"status": "ok", "template": {"id": doc_id, "label": name}, "templates": templates}


@router.get("/studio/{doc_type}")
def get_studio_template(doc_type: str, db: Session = Depends(get_db)):
    norm = doc_type.upper().strip()
    cfg = _get_or_init_config(db, norm)
    cjson = dict(cfg.config_json or {})
    default_layout = get_default_layout_for_doc(norm)
    layout_spec = cjson.get("layout_spec") or default_layout
    starter = get_starter_template(norm)
    published_html = cfg.html_content or starter
    draft_html = cjson.get("draft_html") or published_html
    merged_settings = dict(DEFAULT_STUDIO_SETTINGS)
    merged_settings.update(cjson.get("studio_settings") or {})

    return {
        "doc_type": norm,
        "engine": cjson.get("engine", "jasper"),
        "published_html": published_html,
        "draft_html": draft_html,
        "starter_html": starter,
        "layout_spec": layout_spec,
        "default_layout_spec": default_layout,
        "is_starter": not bool(cfg.html_content),
        "studio_settings": merged_settings,
        "versions": cjson.get("versions") or [],
    }


@router.post("/studio/{doc_type}/save")
def save_studio_template(doc_type: str, payload: Dict[str, Any] = Body(...), db: Session = Depends(get_db)):
    norm = doc_type.upper().strip()
    cfg = _get_or_init_config(db, norm)
    cjson = dict(cfg.config_json or {})

    html_val = payload.get("html")
    layout_spec = payload.get("layout_spec")
    studio_settings = payload.get("studio_settings")
    action = (payload.get("action") or "draft").lower().strip()
    note = str(payload.get("note") or "").strip()

    if isinstance(studio_settings, dict):
        cjson["studio_settings"] = studio_settings
    if isinstance(layout_spec, dict):
        cjson["layout_spec"] = layout_spec
        if html_val is None:
            html_val = compile_layout_to_jinja(layout_spec, norm)
    if html_val is not None:
        cjson["draft_html"] = html_val

    if action == "publish":
        target_html = html_val if html_val is not None else (cjson.get("draft_html") or cfg.html_content or get_starter_template(norm))
        cfg.html_content = target_html
        cjson["draft_html"] = target_html

        versions = list(cjson.get("versions") or [])
        versions.insert(0, {
            "id": uuid.uuid4().hex[:8],
            "timestamp": datetime.datetime.utcnow().isoformat() + "Z",
            "note": note or "Published from Template Studio",
            "html": target_html,
            "layout_spec": copy.deepcopy(cjson.get("layout_spec")) if isinstance(cjson.get("layout_spec"), dict) else None,
            "studio_settings": dict(cjson.get("studio_settings") or {}),
        })
        cjson["versions"] = versions[:15]

    cfg.config_json = cjson
    flag_modified(cfg, "config_json")
    db.commit()
    return {
        "status": "ok",
        "action": action,
        "versions": cjson.get("versions") or [],
    }


@router.post("/studio/{doc_type}/engine")
def set_studio_engine(doc_type: str, payload: Dict[str, Any] = Body(...), db: Session = Depends(get_db)):
    norm = doc_type.upper().strip()
    engine = (payload.get("engine") or "jasper").lower().strip()
    if engine not in ("jasper", "weasyprint"):
        raise HTTPException(status_code=400, detail="Engine must be 'jasper' or 'weasyprint'")

    cfg = _get_or_init_config(db, norm)
    cjson = dict(cfg.config_json or {})
    cjson["engine"] = engine
    if engine == "weasyprint" and not cfg.html_content:
        cfg.html_content = cjson.get("draft_html") or get_starter_template(norm)

    cfg.config_json = cjson
    flag_modified(cfg, "config_json")
    db.commit()
    return {"status": "ok", "doc_type": norm, "engine": engine}


@router.post("/studio/{doc_type}/rollback")
def rollback_studio_version(doc_type: str, payload: Dict[str, Any] = Body(...), db: Session = Depends(get_db)):
    norm = doc_type.upper().strip()
    version_id = payload.get("version_id")
    cfg = _get_or_init_config(db, norm)
    cjson = dict(cfg.config_json or {})
    versions = cjson.get("versions") or []
    match = next((v for v in versions if v.get("id") == version_id), None)
    if not match:
        raise HTTPException(status_code=404, detail="Snapshot version not found")

    cjson["draft_html"] = match["html"]
    if isinstance(match.get("layout_spec"), dict):
        cjson["layout_spec"] = match["layout_spec"]
    if isinstance(match.get("studio_settings"), dict):
        cjson["studio_settings"] = match["studio_settings"]

    if payload.get("publish", True):
        cfg.html_content = match["html"]

    cfg.config_json = cjson
    flag_modified(cfg, "config_json")
    db.commit()
    return {
        "status": "ok",
        "html": match["html"],
        "layout_spec": cjson.get("layout_spec"),
        "studio_settings": cjson.get("studio_settings") or {},
    }


@router.post("/studio/{doc_type}/preview")
def preview_studio_document(doc_type: str, payload: Dict[str, Any] = Body(...), db: Session = Depends(get_db)):
    norm = doc_type.upper().strip()
    order_id = payload.get("order_id")
    engine = (payload.get("engine") or "weasyprint").lower().strip()
    html_tpl = payload.get("html")
    layout_spec = payload.get("layout_spec")
    studio_settings = payload.get("studio_settings")

    data = _build_order_payload(db, int(order_id) if order_id else None)

    if engine == "jasper":
        from routes.admin import render_jasper_document_for_order
        pdf_path = render_jasper_document_for_order(norm, data)
        if not pdf_path or not os.path.exists(pdf_path):
            raise HTTPException(status_code=404, detail=f"No Jasper template available for {norm}")
        return FileResponse(
            pdf_path,
            media_type="application/pdf",
            filename=f"Jasper_{norm.lower()}.pdf",
            headers={"X-Engine": "JasperReports-7"},
        )

    if isinstance(layout_spec, dict) and not html_tpl:
        html_tpl = compile_layout_to_jinja(layout_spec, norm)

    if not html_tpl:
        cfg = db.query(TemplateConfig).filter(TemplateConfig.template_key == norm).first()
        html_tpl = (cfg.config_json or {}).get("draft_html") if cfg else None
        if not html_tpl and cfg:
            html_tpl = cfg.html_content
        if not html_tpl:
            html_tpl = get_starter_template(norm)

    if engine == "html_preview":
        rendered = render_weasy_html(html_tpl, norm, data, studio_settings)
        return JSONResponse({"html": rendered})

    try:
        fd, temp_pdf = tempfile.mkstemp(suffix=".pdf")
        os.close(fd)
        render_weasy_pdf(html_tpl, norm, data, studio_settings, output_pdf_path=temp_pdf)
        return FileResponse(
            temp_pdf,
            media_type="application/pdf",
            filename=f"Studio_{norm.lower()}.pdf",
            headers={"X-Engine": "WeasyPrint-Studio"},
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"WeasyPrint render error: {exc}")


@router.post("/studio/{doc_type}/compile-layout")
def compile_studio_layout(doc_type: str, payload: Dict[str, Any] = Body(...)):
    norm = doc_type.upper().strip()
    layout_spec = payload.get("layout_spec")
    if not isinstance(layout_spec, dict):
        raise HTTPException(status_code=400, detail="layout_spec object is required")
    compiled_html = compile_layout_to_jinja(layout_spec, norm)
    return {"html": compiled_html}


@router.post("/studio/{doc_type}/ai-assist")
def ai_assist_template_layout(doc_type: str, payload: Dict[str, Any] = Body(...)):
    """
    AI Layout Copilot: edits the structured layout_spec (or raw Jinja2 HTML) from natural language
    and/or a reference layout screenshot using Gemini on Vertex AI.
    """
    norm = doc_type.upper().strip()
    instruction = str(payload.get("instruction") or "").strip()
    if not instruction:
        raise HTTPException(status_code=400, detail="Instruction is required")

    mode = (payload.get("mode") or "layout").lower().strip()
    layout_spec = payload.get("layout_spec") or get_default_layout_for_doc(norm)
    current_html = payload.get("html") or ""
    image_b64 = payload.get("image_base64")
    image_mime = payload.get("image_mime") or "image/png"

    try:
        from routes.management_ai import _resolve_model_and_url, get_gcp_access_token
        token = get_gcp_access_token()
        _, url = _resolve_model_and_url("gemini-2.5-flash", stream=False)
    except Exception as auth_exc:
        raise HTTPException(
            status_code=503,
            detail=f"AI Layout Assistant requires Vertex AI credentials on Cloud Run: {auth_exc}",
        )

    if mode == "html":
        prompt_text = (
            f"You are an expert print-PDF HTML/CSS & Jinja2 template designer for {norm}.\n"
            f"USER INSTRUCTION: {instruction}\n\n"
            "Rules:\n"
            "- Preserve Jinja2 variables ({{ OrderName }}, {{ ReportDate }}, {{ Subtotal }}, {{ TotalRetail }}, {{ DepositAmount }}, {{ logo_data_uri }}, {{ font_face_css | safe }}, {{ s.* }}) and {% for floor in floors %} / {% for area in floor.areas %} loops.\n"
            "- Use print-safe CSS (@page, Flexbox, break-inside: avoid, thead { display: table-header-group; }).\n"
            "- Return STRICT JSON only (no markdown fences): {\"explanation\": \"short summary\", \"html\": \"<!DOCTYPE html>...\"}\n\n"
            f"CURRENT HTML:\n{current_html}"
        )
    else:
        prompt_text = (
            f"You are an expert document layout architect for {norm}.\n"
            f"USER INSTRUCTION: {instruction}\n\n"
            "You are editing a structured Grid Layout JSON (`layout_spec`) with:\n"
            "- page: { size: 'A4', orientation: 'portrait'|'landscape', margin_mm, show_page_numbers }\n"
            "- rows: array of { id, cols: 1|2|3, colWidths: [pct...], marginBottomPt, breakInsideAvoid, blocks: [...] }\n"
            "- Each block has { id, col (0..cols-1), type, ... } where type is one of:\n"
            "  * header_title: { align: 'left'|'center'|'right', titleSizePt, showDocRef }\n"
            "  * logo: { align: 'left'|'center'|'right', maxHeightPt }\n"
            "  * rep_bar: { layout: 'horizontal'|'stacked', borderStyle: 'top-bottom'|'box'|'none', bgColor }\n"
            "  * client_box: { align: 'left'|'center'|'right', bordered: true|false }\n"
            "  * items_table: { grouping: 'floor_area'|'floor_items'|'flat', headerBg, headerText, borderStyle: 'grid'|'horizontal'|'minimal', zebra: bool, cellPaddingPt, columns: [{ key, label, widthPct, align }] }\n"
            "    Valid column keys: area, total, planCode, oneOneCode, code, description, qty, retail, totalRetail, dimming, material, eta, cutOut, wattage, brand\n"
            "  * totals_box: { widthPct: 40..100, align: 'left'|'right' }\n"
            "  * terms_box, notes_block, banking_footer, page_break\n"
            "  * custom_text: { title, body, align, bordered }\n\n"
            "Return STRICT JSON only (no markdown fences): {\"explanation\": \"short summary\", \"layout_spec\": { ... }}\n\n"
            f"CURRENT LAYOUT_SPEC:\n{json.dumps(layout_spec, indent=2)}"
        )

    parts: List[Dict[str, Any]] = [{"text": prompt_text}]
    if image_b64:
        clean_b64 = image_b64.split(",")[-1] if "," in image_b64 else image_b64
        parts.append({"inlineData": {"mimeType": image_mime, "data": clean_b64}})

    req_body = json.dumps({
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {
            "temperature": 0.2,
            "responseMimeType": "application/json",
        },
    }).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=req_body,
        method="POST",
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
    )

    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
        text_out = (
            raw.get("candidates", [{}])[0]
            .get("content", {})
            .get("parts", [{}])[0]
            .get("text", "")
            .strip()
        )
        text_out = re.sub(r"^```json\s*|\s*```$", "", text_out, flags=re.IGNORECASE | re.MULTILINE).strip()
        parsed = json.loads(text_out)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"AI Layout Assistant failed: {exc}")

    if mode == "html":
        new_html = parsed.get("html") or current_html
        return {
            "mode": "html",
            "explanation": parsed.get("explanation") or "Updated HTML/CSS template.",
            "html": new_html,
        }

    new_layout = parsed.get("layout_spec") or layout_spec
    compiled_html = compile_layout_to_jinja(new_layout, norm)
    return {
        "mode": "layout",
        "explanation": parsed.get("explanation") or "Updated layout blocks.",
        "layout_spec": new_layout,
        "html": compiled_html,
    }
