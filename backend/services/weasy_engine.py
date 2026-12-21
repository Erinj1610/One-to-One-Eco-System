import base64
import hashlib
import logging
import os
import shutil
import tempfile
from collections import OrderedDict
from typing import Any, Dict, List, Optional

from jinja2 import BaseLoader, Environment, select_autoescape

logger = logging.getLogger(__name__)

DEFAULT_STUDIO_SETTINGS: Dict[str, Any] = {
    "accent_color": "#0f172a",
    "highlight_color": "#dc2626",
    "font_family": "TT Norms",
    "font_size_pt": 9.5,
    "page_margin_mm": 12,
    "show_logo": True,
    "show_rep_bar": True,
    "show_client_block": True,
    "show_discount_row": True,
    "show_deposit_row": True,
    "show_banking_details": True,
    "show_tbc_badges": True,
    "show_vat_breakdown": True,
    "terms_notice": "Please see Terms and Conditions which are applicable to all purchases. (Attached)",
    "delivery_note_red": "* Delivery Fee has not been included in this quote. Should you require 1TO1 Design Studio to deliver, an additional fee will apply.",
    "led_note_red": "** This quote does not include LED assembly. If required, please inform the Project Manager and we will revise the quote accordingly.",
    "banking_line": "BANKING DETAILS: 1TO1 Design Studio - FNB Cape Town City - BC 201409 - Acc 630 430 807 36 - Swift Code - FIRNZAJJ",
    "banking_verify_note": "Should this be your first payment made to ONE:ONE, kindly contact your Rep or office to confirm banking details.",
    "eta_note": "* Stock on hand is ONLY available while stock lasts. ETA will be confirmed on deposit. Standard ETA turnaround time is 4-8 Weeks for Imported Stock.",
    "address_line": "1TO1 Design Studio - 7 Ravenscraig Road, Woodstock, Unit 116 Masons Press Building",
    "vat_reg_line": "VAT No: 4590312965 - Reg No: 2022/863083/07 - Tel No: 087 711 0660",
    "footer_prefix": "ONE:ONE",
}


def _to_float(val: Any, default: float = 0.0) -> float:
    if val is None or val == "":
        return default
    if isinstance(val, (int, float)):
        return float(val)
    try:
        cleaned = str(val).replace("R", "").replace(",", "").replace(" ", "").strip()
        return float(cleaned) if cleaned else default
    except Exception:
        return default


def _fmt_zar(val: Any) -> str:
    num = _to_float(val, 0.0)
    if num < 0:
        return f"-R {abs(num):,.2f}"
    return f"R {num:,.2f}"


_CACHED_LOGO_URI: Optional[str] = None
_CACHED_FONT_FACE_CSS: Optional[str] = None


def _resolve_logo_data_uri() -> str:
    global _CACHED_LOGO_URI
    if _CACHED_LOGO_URI is not None:
        return _CACHED_LOGO_URI
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    candidates = [
        os.path.join(base_dir, "assets", "onetoone_logo.jpg"),
        os.path.join(base_dir, "assets", "onetoone_logo.png"),
        "backend/assets/onetoone_logo.jpg",
        "assets/onetoone_logo.jpg",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                ext = os.path.splitext(path)[1].lower().lstrip(".") or "jpeg"
                mime = "image/png" if ext == "png" else "image/jpeg"
                with open(path, "rb") as f:
                    b64 = base64.b64encode(f.read()).decode("ascii")
                _CACHED_LOGO_URI = f"data:{mime};base64,{b64}"
                return _CACHED_LOGO_URI
            except Exception as e:
                logger.warning(f"Failed to encode logo {path}: {e}")
    _CACHED_LOGO_URI = ""
    return ""


def _build_font_face_css() -> str:
    """Builds @font-face declarations pointing to installed TT Norms TTF files (cached)."""
    global _CACHED_FONT_FACE_CSS
    if _CACHED_FONT_FACE_CSS is not None:
        return _CACHED_FONT_FACE_CSS
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    font_dirs = [
        "/usr/share/fonts/truetype/ttnorms",
        os.path.join(base_dir, "fonts"),
        "backend/fonts",
    ]
    chosen_dir = None
    for d in font_dirs:
        if os.path.isdir(d) and any(f.lower().endswith(".ttf") for f in os.listdir(d)):
            chosen_dir = d
            break

    if not chosen_dir:
        _CACHED_FONT_FACE_CSS = ""
        return ""

    rules: List[str] = []
    for fname in sorted(os.listdir(chosen_dir)):
        if not fname.lower().endswith(".ttf"):
            continue
        low = fname.lower()
        weight = "400"
        style = "normal"
        if "bold" in low:
            weight = "700"
        elif "medium" in low:
            weight = "500"
        elif "light" in low:
            weight = "300"
        if "italic" in low or "oblique" in low:
            style = "italic"

        fpath = os.path.abspath(os.path.join(chosen_dir, fname)).replace("\\", "/")
        if not fpath.startswith("/"):
            fpath = "/" + fpath
        rules.append(
            f"@font-face {{ font-family: 'TT Norms'; src: url('file://{fpath}') format('truetype'); "
            f"font-weight: {weight}; font-style: {style}; }}"
        )
    _CACHED_FONT_FACE_CSS = "\n".join(rules)
    return _CACHED_FONT_FACE_CSS


def build_template_context(
    doc_type: str,
    data: Dict[str, Any],
    studio_settings: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Normalizes order/quote payload into a rich Jinja2 context shared across all templates."""
    settings = dict(DEFAULT_STUDIO_SETTINGS)
    if isinstance(studio_settings, dict):
        for k, v in studio_settings.items():
            if v is not None:
                settings[k] = v

    norm_doc = (doc_type or "QUOTATION").upper().strip()
    inv_title = "Tax Invoice"
    if "DEPOSIT" in norm_doc:
        inv_title = "Deposit Invoice"
    elif "BALANCE" in norm_doc:
        inv_title = "Balance Invoice"
    elif "PROFORMA" in norm_doc:
        inv_title = "Pro-Forma Invoice"
    elif norm_doc == "QUOTATION":
        inv_title = "Quotation"
    elif norm_doc == "BOQ":
        inv_title = "Bill of Quantity (BOQ)"
    elif norm_doc == "SCHEDULE":
        inv_title = "Lighting Schedule"
    elif norm_doc == "PACKING_LIST":
        inv_title = "Packing List"
    elif norm_doc == "DELIVERY_NOTE":
        inv_title = "Delivery Note"
    elif norm_doc == "PROGRESS_STATEMENT":
        inv_title = "Progress Statement"
    elif norm_doc == "DESIGN_FEE_PROPOSAL":
        inv_title = "Design Fee Proposal"
    elif norm_doc == "FAULT_REPORT":
        inv_title = "Site Fault & Snag Report"

    raw_items = data.get("items") or []
    items: List[Dict[str, Any]] = []
    regular_items: List[Dict[str, Any]] = []
    credit_items: List[Dict[str, Any]] = []
    floors_map: "OrderedDict[str, Dict[str, Any]]" = OrderedDict()
    reg_floors_map: "OrderedDict[str, Dict[str, Any]]" = OrderedDict()
    boq_map: "OrderedDict[str, List[Dict[str, Any]]]" = OrderedDict()

    for idx, it in enumerate(raw_items, start=1):
        is_spacer = bool(it.get("isSpacer") or str(it.get("type") or "").upper().strip() == "SPACER")
        raw_fl = str(it.get("floor") or "").strip()
        raw_ar = str(it.get("area") or "").strip()
        fl = raw_fl or "General"
        ar = raw_ar or "All Areas"
        qty_raw = it.get("quantity") if it.get("quantity") is not None else (it.get("qty") if it.get("qty") is not None else 1)
        qty_num = _to_float(qty_raw, 1.0)
        retail_num = _to_float(it.get("retail") or it.get("unit_price"), 0.0)
        total_num = _to_float(it.get("totalRetail") or it.get("total_price") or it.get("total"), 0.0)
        is_credit = bool(not is_spacer and (it.get("isCredit") or retail_num < 0 or total_num < 0))

        supply_status = str(it.get("supplyStatus") or it.get("supply_status") or "SUPPLIED").upper().strip()
        is_tbc = supply_status == "TBC"
        is_by_others = supply_status in ("BY_OTHERS", "CLIENT_SUPPLIED", "INTERIOR_DESIGNER")

        normalized_item = {
            "index": idx,
            "code": str(it.get("code") or it.get("oneOneCode") or it.get("make_code") or ""),
            "oneOneCode": str(it.get("oneOneCode") or it.get("make_code") or it.get("code") or ""),
            "planCode": str(it.get("planCode") or it.get("type") or it.get("plan_code") or ""),
            "description": str(it.get("description") or ""),
            "clientDescription": str(it.get("clientDescription") or it.get("description") or ""),
            "brand": str(it.get("brand") or ""),
            "floor": raw_fl,
            "area": raw_ar,
            "qty": (str(it.get("qty") or "") if norm_doc == "FAULT_REPORT" else ("" if is_spacer else (int(qty_num) if qty_num == int(qty_num) else round(qty_num, 2)))),
            "retail_num": retail_num,
            "total_num": total_num,
            "retail": (str(it.get("retail") or "") if norm_doc == "FAULT_REPORT" else ("" if is_spacer else (_fmt_zar(abs(retail_num)) if is_credit else _fmt_zar(retail_num)))),
            "totalRetail": "" if is_spacer else _fmt_zar(total_num),
            "isCredit": is_credit,
            "isSpacer": is_spacer,
            "supplyStatus": supply_status,
            "isTbc": is_tbc,
            "isByOthers": is_by_others,
            "material": str(it.get("material") or it.get("colour") or ""),
            "eta": str(it.get("eta") or it.get("lead_time") or ""),
            "itemClass": str(it.get("class") or it.get("itemClass") or it.get("item_class") or ("" if is_spacer else "Standard")),
            "cutOut": str(it.get("cut_out") or it.get("cutOut") or "-"),
            "dimming": str(it.get("dimming") or "-"),
            "lightSource": str(it.get("light_source") or it.get("lightSource") or "-"),
            "wattage": str(it.get("wattage") or "-"),
            "driverInfo": str(it.get("driver_information") or it.get("driverInfo") or "-"),
            "wireInfo": str(it.get("wire_information") or it.get("wireInfo") or "-"),
        }
        items.append(normalized_item)
        if is_spacer:
            regular_items.append(normalized_item)
            continue

        if is_credit:
            credit_items.append(normalized_item)
        else:
            regular_items.append(normalized_item)
            pcode = normalized_item["planCode"] or "OTHER"
            if pcode not in boq_map:
                boq_map[pcode] = []
            boq_map[pcode].append(normalized_item)

        if fl not in floors_map:
            floors_map[fl] = {"name": fl, "areas_map": OrderedDict(), "subtotal_num": 0.0}
        if ar not in floors_map[fl]["areas_map"]:
            floors_map[fl]["areas_map"][ar] = {"name": ar, "items": [], "total_num": 0.0}

        floors_map[fl]["areas_map"][ar]["items"].append(normalized_item)
        floors_map[fl]["areas_map"][ar]["total_num"] += total_num
        floors_map[fl]["subtotal_num"] += total_num

        if not is_credit:
            if fl not in reg_floors_map:
                reg_floors_map[fl] = {"name": fl, "areas_map": OrderedDict(), "subtotal_num": 0.0}
            if ar not in reg_floors_map[fl]["areas_map"]:
                reg_floors_map[fl]["areas_map"][ar] = {"name": ar, "items": [], "total_num": 0.0}
            reg_floors_map[fl]["areas_map"][ar]["items"].append(normalized_item)
            reg_floors_map[fl]["areas_map"][ar]["total_num"] += total_num
            reg_floors_map[fl]["subtotal_num"] += total_num

    def _finalize_floors(fmap):
        out: List[Dict[str, Any]] = []
        for fl_obj in fmap.values():
            areas = []
            for ar_obj in fl_obj["areas_map"].values():
                areas.append({
                    "name": ar_obj["name"],
                    "line_items": ar_obj["items"],
                    "items": ar_obj["items"],
                    "total_num": ar_obj["total_num"],
                    "total": _fmt_zar(ar_obj["total_num"]),
                })
            out.append({
                "name": fl_obj["name"],
                "areas": areas,
                "subtotal_num": fl_obj["subtotal_num"],
                "subtotal": _fmt_zar(fl_obj["subtotal_num"]),
            })
        return out

    floors = _finalize_floors(floors_map)
    regular_floors = _finalize_floors(reg_floors_map)
    boq_groups = [{"planCode": pc, "line_items": grp_items} for pc, grp_items in boq_map.items()]

    raw_payments = data.get("payments") or []
    payments: List[Dict[str, Any]] = []
    for idx, p in enumerate(raw_payments, start=1):
        amt = _to_float(p.get("amount"), 0.0)
        payments.append({
            "index": idx,
            "date": str(p.get("date") or p.get("payment_date") or ""),
            "reference": str(p.get("reference") or p.get("note") or ""),
            "amount_num": amt,
            "amount": _fmt_zar(amt),
        })

    return {
        "doc_type": norm_doc,
        "InvoiceTitle": inv_title,
        "OrderName": str(data.get("ORDER_NAME") or data.get("PROJECT_NAME") or "Order"),
        "ProjectName": str(data.get("PROJECT_NAME") or data.get("ORDER_NAME") or "Project"),
        "DocumentNumber": str(data.get("DOCUMENT_NUMBER") or data.get("ORDER_NUMBER") or data.get("ORDER_ID") or ""),
        "ReportDate": str(data.get("DATE") or ""),
        "OneOneRep": str(data.get("ONEONE_REP") or data.get("PM_NAME") or "Martin Doller"),
        "PmPhone": str(data.get("PM_PHONE") or "087 711 0660"),
        "PmEmail": str(data.get("PM_EMAIL") or "info@onetoone.co.za"),
        "ClientName": str(data.get("CLIENT_NAME") or data.get("CLIENT_COMPANY") or ""),
        "ClientCompany": str(data.get("CLIENT_COMPANY") or data.get("CLIENT_NAME") or ""),
        "ClientContact": str(data.get("CLIENT_CONTACT_PERSON") or data.get("CLIENT_NAME") or ""),
        "ClientPhone": str(data.get("CLIENT_PHONE") or ""),
        "ClientEmail": str(data.get("CLIENT_EMAIL") or ""),
        "ClientVat": str(data.get("CLIENT_VAT") or ""),
        "DeliveryAddress": str(data.get("DELIVERY_ADDRESS") or ""),
        "Subtotal": str(data.get("SUBTOTAL") or "R 0.00"),
        "DiscountPercent": str(data.get("DISCOUNT_PERCENT") or "0%"),
        "DiscountAmount": str(data.get("DISCOUNT_AMOUNT") or "R 0.00"),
        "DiscountNum": _to_float(data.get("DISCOUNT_AMOUNT"), 0.0),
        "VatPercent": str(data.get("VAT_PERCENT") or "15%"),
        "VatAmount": str(data.get("VAT_AMOUNT") or "R 0.00"),
        "TotalRetail": str(data.get("TOTAL_RETAIL") or "R 0.00"),
        "DepositAmount": str(data.get("DEPOSIT") or data.get("DEPOSIT_REQUIRED") or "R 0.00"),
        "DepositPercent": str(data.get("DEPOSIT_PERCENT") or "50%"),
        "TotalPaid": str(data.get("TOTAL_PAID") or "R 0.00"),
        "BalanceOutstanding": str(data.get("BALANCE_OUTSTANDING") or "R 0.00"),
        "TotalWattage": str(data.get("TOTAL_WATTAGE") or "0W"),
        # Design Fee Proposal variables
        "ProposalNumber": str(data.get("PROPOSAL_NUMBER") or data.get("DOCUMENT_NUMBER") or ""),
        "LivingArea": str(data.get("LIVING_AREA") or "0"),
        "LandscapeArea": str(data.get("LANDSCAPE_AREA") or "0"),
        "ConceptCost": str(data.get("CONCEPT_COST") or "R 0.00"),
        "SchematicCost": str(data.get("SCHEMATIC_COST") or "R 0.00"),
        "FinalCost": str(data.get("FINAL_COST") or "R 0.00"),
        "DepositRequired": str(data.get("DEPOSIT_REQUIRED") or data.get("DEPOSIT") or "R 0.00"),
        "ArchCost": str(data.get("ARCH_COST") or "R 0.00"),
        "SiteSupportCost": str(data.get("SITE_SUPPORT_COST") or "R 0.00"),
        "CommissioningCost": str(data.get("COMMISSIONING_COST") or "R 0.00"),
        "DesignNet": str(data.get("DESIGN_NET") or data.get("SUBTOTAL") or "R 0.00"),
        "GrandTotal": str(data.get("GRAND_TOTAL") or data.get("TOTAL_RETAIL") or "R 0.00"),
        "GrandTotalUsd": str(data.get("GRAND_TOTAL_USD") or "$0.00"),
        "UsdRate": str(data.get("USD_RATE") or ""),
        "items": items,
        "regular_items": regular_items,
        "credit_items": credit_items,
        "floors": floors,
        "regular_floors": regular_floors,
        "boq_groups": boq_groups,
        "payments": payments,
        "s": settings,
        "logo_data_uri": _resolve_logo_data_uri(),
        "font_face_css": _build_font_face_css(),
    }


def render_weasy_html(
    html_template: str,
    doc_type: str,
    data: Dict[str, Any],
    studio_settings: Optional[Dict[str, Any]] = None,
) -> str:
    env = Environment(
        loader=BaseLoader(),
        autoescape=select_autoescape(["html", "xml"]),
    )
    env.filters["zar"] = _fmt_zar
    tpl_source = html_template or get_starter_template(doc_type)
    template = env.from_string(tpl_source)
    ctx = build_template_context(doc_type, data, studio_settings)
    return template.render(**ctx)


def render_weasy_pdf(
    html_template: str,
    doc_type: str,
    data: Dict[str, Any],
    studio_settings: Optional[Dict[str, Any]] = None,
    output_pdf_path: Optional[str] = None,
) -> str:
    try:
        from weasyprint import HTML
    except ImportError as exc:
        raise RuntimeError(
            "WeasyPrint is not installed in this Python environment. "
            "On Cloud Run / Docker it is installed via requirements.txt."
        ) from exc

    rendered_html = render_weasy_html(html_template, doc_type, data, studio_settings)

    # Content-addressed PDF cache so identical BOQs/quotes return instantaneously
    cache_dir = os.path.join(tempfile.gettempdir(), "studio_pdf_cache")
    os.makedirs(cache_dir, exist_ok=True)
    digest = hashlib.sha256(f"{doc_type}:{rendered_html}".encode("utf-8")).hexdigest()[:24]
    cached_pdf = os.path.join(cache_dir, f"{digest}.pdf")

    if os.path.exists(cached_pdf) and os.path.getsize(cached_pdf) > 0:
        if not output_pdf_path:
            return cached_pdf
        shutil.copyfile(cached_pdf, output_pdf_path)
        return output_pdf_path

    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    HTML(string=rendered_html, base_url=base_dir).write_pdf(cached_pdf)

    if not output_pdf_path:
        return cached_pdf
    shutil.copyfile(cached_pdf, output_pdf_path)
    return output_pdf_path


def render_studio_xlsx(
    doc_type: str,
    data: Dict[str, Any],
    studio_settings: Optional[Dict[str, Any]] = None,
    output_xlsx_path: Optional[str] = None,
) -> str:
    """Exports any document payload cleanly to an openpyxl .xlsx workbook."""
    import openpyxl
    from openpyxl.styles import Alignment, Font, PatternFill

    ctx = build_template_context(doc_type, data, studio_settings)
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = (ctx["InvoiceTitle"] or doc_type)[:31]

    header_fill = PatternFill(start_color="0F172A", end_color="0F172A", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True, size=10)
    bold_font = Font(bold=True, size=10)

    ws.append([ctx["InvoiceTitle"], "", f"Project: {ctx['OrderName']}", "", f"Date: {ctx['ReportDate']}"])
    ws.append([f"Rep: {ctx['OneOneRep']}", f"Mobile: {ctx['PmPhone']}", f"Email: {ctx['PmEmail']}", f"Client: {ctx['ClientCompany'] or ctx['ClientContact']}"])
    ws.append([])

    norm = (doc_type or "").upper().strip()
    if norm == "QUOTATION":
        headers = ["Floor", "Area", "Area Total"]
        ws.append(headers)
        for cell in ws[ws.max_row]:
            cell.fill = header_fill
            cell.font = header_font
        for fl in ctx["floors"]:
            for ar in fl["areas"]:
                ws.append([fl["name"], ar["name"], ar["total"]])
            ws.append([f"{fl['name']} Subtotal", "", fl["subtotal"]])
            for cell in ws[ws.max_row]:
                cell.font = bold_font
    else:
        headers = ["Qty", "Made Code", "Plan Code", "Description", "Floor", "Area", "Material/Colour", "Lead Time", "Class", "Unit Price", "Total"]
        ws.append(headers)
        for cell in ws[ws.max_row]:
            cell.fill = header_fill
            cell.font = header_font
        for it in ctx["regular_items"]:
            if it.get("isSpacer"):
                continue
            ws.append([
                it["qty"], it["oneOneCode"], it["planCode"], it["description"],
                it["floor"], it["area"], it["material"], it["eta"],
                it["itemClass"], it["retail"], it["totalRetail"],
            ])
        if ctx["credit_items"]:
            ws.append([])
            ws.append(["Credits / Deductions"])
            for cell in ws[ws.max_row]:
                cell.font = bold_font
            for it in ctx["credit_items"]:
                ws.append([
                    it["qty"], it["oneOneCode"], it["planCode"], it["description"],
                    it["floor"], it["area"], it["material"], it["eta"],
                    it["itemClass"], it["retail"], it["totalRetail"],
                ])

    ws.append([])
    ws.append(["Subtotal (Excl. VAT)", ctx["Subtotal"]])
    if ctx["DiscountNum"] != 0:
        ws.append([f"Discount ({ctx['DiscountPercent']})", ctx["DiscountAmount"]])
    ws.append([f"VAT ({ctx['VatPercent']})", ctx["VatAmount"]])
    ws.append(["TOTAL (Incl. VAT)", ctx["TotalRetail"]])
    for cell in ws[ws.max_row]:
        cell.font = bold_font
    ws.append([f"Deposit ({ctx['DepositPercent']})", ctx["DepositAmount"]])

    for col in ws.columns:
        max_len = max((len(str(c.value or "")) for c in col), default=10)
        ws.column_dimensions[col[0].column_letter].width = min(max(max_len + 3, 10), 48)
        for c in col:
            c.alignment = Alignment(vertical="top", wrap_text=True)

    if not output_xlsx_path:
        fd, output_xlsx_path = tempfile.mkstemp(suffix=".xlsx")
        os.close(fd)
    wb.save(output_xlsx_path)
    return output_xlsx_path


# ==============================================================================
# LUXURY PRINT-GRADE STARTER TEMPLATES (Jinja2 + Modern CSS @page)
# ==============================================================================

_BASE_PRINT_CSS = """
{{ font_face_css | safe }}

@page {
  size: A4 portrait;
  margin: {{ s.page_margin_mm }}mm {{ s.page_margin_mm }}mm {{ (s.page_margin_mm | float) + 8 }}mm {{ s.page_margin_mm }}mm;
  @bottom-left {
    content: "{{ s.footer_prefix }} {{ InvoiceTitle }} — {{ OrderName | replace('"', '\\"') }}";
    font-family: '{{ s.font_family }}', 'Liberation Sans', sans-serif;
    font-size: 7.5pt;
    color: #64748b;
    border-top: 0.5pt solid #cbd5e1;
    padding-top: 4pt;
    vertical-align: top;
  }
  @bottom-right {
    content: "Page " counter(page) " of " counter(pages);
    font-family: '{{ s.font_family }}', 'Liberation Sans', sans-serif;
    font-size: 7.5pt;
    color: #64748b;
    border-top: 0.5pt solid #cbd5e1;
    padding-top: 4pt;
    vertical-align: top;
  }
}

* {
  box-sizing: border-box;
}

body {
  font-family: '{{ s.font_family }}', 'Liberation Sans', sans-serif;
  font-size: {{ s.font_size_pt }}pt;
  color: #0f172a;
  margin: 0;
  padding: 0;
  line-height: 1.38;
}

.doc-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 10pt;
}

.doc-title {
  font-size: 20pt;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: {{ s.accent_color }};
  margin: 0 0 3pt 0;
}

.doc-subtitle {
  font-size: 10.5pt;
  font-weight: 500;
  color: #334155;
  margin: 0 0 4pt 0;
}

.doc-meta {
  font-size: 8.5pt;
  color: #475569;
}

.logo-box img {
  max-height: 54pt;
  max-width: 140pt;
  object-fit: contain;
}

.rep-bar {
  display: flex;
  justify-content: space-between;
  gap: 10pt;
  border-top: 1pt solid {{ s.accent_color }};
  border-bottom: 1pt solid {{ s.accent_color }};
  padding: 5pt 6pt;
  margin-bottom: 10pt;
  font-size: 8.5pt;
  background: #f8fafc;
}

.client-strip {
  display: flex;
  justify-content: space-between;
  gap: 12pt;
  padding: 6pt 8pt;
  border: 0.6pt solid #cbd5e1;
  border-radius: 3pt;
  margin-bottom: 12pt;
  font-size: 8.5pt;
  background: #ffffff;
}

.floor-block {
  margin-bottom: 10pt;
}

.floor-heading {
  font-size: 10pt;
  font-weight: 700;
  color: {{ s.accent_color }};
  padding: 4pt 0 3pt 0;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

table.grid {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 6pt;
}

table.grid thead {
  display: table-header-group;
}

table.grid tr, table.totals tr {
  break-inside: avoid;
  page-break-inside: avoid;
}

table.grid th {
  background: {{ s.accent_color }};
  color: #ffffff;
  font-weight: 700;
  font-size: 8.5pt;
  padding: 5pt 7pt;
  text-align: left;
  border: 0.6pt solid {{ s.accent_color }};
}

table.grid th.num, table.grid td.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

table.grid td {
  padding: 4.5pt 7pt;
  border-bottom: 0.5pt solid #e2e8f0;
  border-left: 0.5pt solid #e2e8f0;
  border-right: 0.5pt solid #e2e8f0;
  vertical-align: top;
}

table.grid tr.subtotal-row td {
  font-weight: 700;
  background: #f8fafc;
  border-top: 0.8pt solid #94a3b8;
  border-bottom: 0.8pt solid {{ s.accent_color }};
}

.badge-tbc {
  display: inline-block;
  font-size: 7pt;
  font-weight: 700;
  padding: 1pt 4pt;
  border-radius: 2pt;
  background: #fef3c7;
  color: #92400e;
  border: 0.5pt solid #f59e0b;
  margin-left: 4pt;
}

.badge-others {
  display: inline-block;
  font-size: 7pt;
  font-weight: 700;
  padding: 1pt 4pt;
  border-radius: 2pt;
  background: #e0f2fe;
  color: #075985;
  border: 0.5pt solid #38bdf8;
  margin-left: 4pt;
}

.summary-wrap {
  break-inside: avoid;
  margin-top: 14pt;
}

table.totals {
  width: 100%;
  border-collapse: collapse;
  border: 0.8pt solid {{ s.accent_color }};
}

table.totals td {
  padding: 5pt 8pt;
  border-bottom: 0.5pt solid #e2e8f0;
  font-size: 9pt;
}

table.totals td.val {
  text-align: right;
  font-weight: 700;
  width: 130pt;
  font-variant-numeric: tabular-nums;
}

table.totals tr.hl td {
  color: {{ s.highlight_color }};
  font-weight: 700;
}

table.totals tr.grand td {
  background: {{ s.accent_color }};
  color: #ffffff;
  font-weight: 700;
  font-size: 10pt;
  padding: 6pt 8pt;
}

.terms-box {
  margin-top: 10pt;
  border: 0.8pt solid {{ s.accent_color }};
  padding: 6pt 8pt;
  text-align: center;
  font-weight: 700;
  font-size: 8.5pt;
}

.notes-red {
  margin-top: 8pt;
  color: {{ s.highlight_color }};
  font-size: 7.8pt;
  line-height: 1.4;
}

.banking-box {
  margin-top: 10pt;
  padding-top: 7pt;
  border-top: 0.6pt solid #cbd5e1;
  font-size: 7.8pt;
  color: #334155;
  line-height: 1.45;
}
"""

QUOTATION_STARTER_HTML = """<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
""" + _BASE_PRINT_CSS + """
</style>
</head>
<body>
  <div class="doc-header">
    <div>
      <h1 class="doc-title">{{ InvoiceTitle }}</h1>
      <div class="doc-subtitle">Project - {{ OrderName }}</div>
      <div class="doc-meta">
        <strong>Date:</strong> {{ ReportDate }}
        {% if DocumentNumber %} &nbsp;|&nbsp; <strong>Ref:</strong> {{ DocumentNumber }}{% endif %}
      </div>
    </div>
    {% if s.show_logo and logo_data_uri %}
    <div class="logo-box"><img src="{{ logo_data_uri }}" alt="ONE:ONE" /></div>
    {% endif %}
  </div>

  {% if s.show_rep_bar %}
  <div class="rep-bar">
    <span><strong>One to One Rep:</strong> {{ OneOneRep }}</span>
    <span><strong>Mobile:</strong> {{ PmPhone }}</span>
    <span><strong>Email:</strong> {{ PmEmail }}</span>
  </div>
  {% endif %}

  {% if s.show_client_block and (ClientCompany or ClientContact) %}
  <div class="client-strip">
    <div>
      <strong>Client:</strong> {{ ClientCompany or ClientContact }}
      {% if ClientContact and ClientCompany and ClientContact != ClientCompany %} ({{ ClientContact }}){% endif %}
    </div>
    <div>
      {% if ClientEmail %}<strong>Email:</strong> {{ ClientEmail }}{% endif %}
      {% if ClientPhone %} &nbsp;|&nbsp; <strong>Tel:</strong> {{ ClientPhone }}{% endif %}
    </div>
  </div>
  {% endif %}

  {% for floor in floors %}
  <div class="floor-block">
    <div class="floor-heading">{{ floor.name }}</div>
    <table class="grid">
      <thead>
        <tr>
          <th>Area</th>
          <th class="num" style="width: 130pt;">Total</th>
        </tr>
      </thead>
      <tbody>
        {% for area in floor.areas %}
        <tr>
          <td>{{ area.name }}</td>
          <td class="num">{{ area.total }}</td>
        </tr>
        {% endfor %}
        <tr class="subtotal-row">
          <td>{{ floor.name }} Subtotal:</td>
          <td class="num">{{ floor.subtotal }}</td>
        </tr>
      </tbody>
    </table>
  </div>
  {% else %}
  <table class="grid">
    <thead>
      <tr><th>Area</th><th class="num" style="width: 130pt;">Total</th></tr>
    </thead>
    <tbody>
      <tr><td>Whole Order</td><td class="num">{{ TotalRetail }}</td></tr>
    </tbody>
  </table>
  {% endfor %}

  <div class="summary-wrap">
    <table class="totals">
      <tr>
        <td>ORDER VALUE (Excl. VAT) :</td>
        <td class="val">{{ Subtotal }}</td>
      </tr>
      {% if s.show_discount_row and DiscountNum != 0 %}
      <tr class="hl">
        <td>DISCOUNT ({{ DiscountPercent }}) :</td>
        <td class="val">{{ DiscountAmount }}</td>
      </tr>
      {% endif %}
      {% if s.show_vat_breakdown %}
      <tr>
        <td>VAT ({{ VatPercent }}) :</td>
        <td class="val">{{ VatAmount }}</td>
      </tr>
      {% endif %}
      <tr class="grand">
        <td>TOTAL VALUE (Incl. VAT) :</td>
        <td class="val">{{ TotalRetail }}</td>
      </tr>
      {% if s.show_deposit_row %}
      <tr class="hl">
        <td>DEPOSIT INCL VAT ({{ DepositPercent }}) :</td>
        <td class="val">{{ DepositAmount }}</td>
      </tr>
      {% endif %}
    </table>

    {% if s.terms_notice %}
    <div class="terms-box">{{ s.terms_notice }}</div>
    {% endif %}

    {% if s.delivery_note_red or s.led_note_red %}
    <div class="notes-red">
      {% if s.delivery_note_red %}<div>{{ s.delivery_note_red }}</div>{% endif %}
      {% if s.led_note_red %}<div>{{ s.led_note_red }}</div>{% endif %}
    </div>
    {% endif %}

    {% if s.show_banking_details %}
    <div class="banking-box">
      <div><strong>{{ s.banking_line }}</strong></div>
      <div>{{ s.banking_verify_note }}</div>
      <div>{{ s.eta_note }}</div>
      <div style="margin-top: 4pt;">{{ s.address_line }}</div>
      <div>{{ s.vat_reg_line }}</div>
    </div>
    {% endif %}
  </div>
</body>
</html>
"""

DETAILED_LINE_ITEMS_STARTER_HTML = """<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
""" + _BASE_PRINT_CSS + """
</style>
</head>
<body>
  <div class="doc-header">
    <div>
      <h1 class="doc-title">{{ InvoiceTitle }}</h1>
      <div class="doc-subtitle">Project - {{ OrderName }}</div>
      <div class="doc-meta">
        <strong>Date:</strong> {{ ReportDate }}
        {% if DocumentNumber %} &nbsp;|&nbsp; <strong>Doc #:</strong> {{ DocumentNumber }}{% endif %}
      </div>
    </div>
    {% if s.show_logo and logo_data_uri %}
    <div class="logo-box"><img src="{{ logo_data_uri }}" alt="ONE:ONE" /></div>
    {% endif %}
  </div>

  {% if s.show_rep_bar %}
  <div class="rep-bar">
    <span><strong>One to One Rep:</strong> {{ OneOneRep }}</span>
    <span><strong>Mobile:</strong> {{ PmPhone }}</span>
    <span><strong>Email:</strong> {{ PmEmail }}</span>
  </div>
  {% endif %}

  {% if s.show_client_block and (ClientCompany or ClientContact) %}
  <div class="client-strip">
    <div>
      <strong>Client:</strong> {{ ClientCompany or ClientContact }}
      {% if ClientVat %} &nbsp;|&nbsp; <strong>VAT:</strong> {{ ClientVat }}{% endif %}
    </div>
    <div>
      {% if DeliveryAddress %}<strong>Delivery:</strong> {{ DeliveryAddress }}{% endif %}
    </div>
  </div>
  {% endif %}

  {% for floor in floors %}
  <div class="floor-block">
    <div class="floor-heading">{{ floor.name }}</div>
    <table class="grid">
      <thead>
        <tr>
          <th style="width: 58pt;">Type</th>
          <th style="width: 78pt;">Code</th>
          <th>Area &amp; Description</th>
          <th class="num" style="width: 36pt;">Qty</th>
          <th class="num" style="width: 72pt;">Unit</th>
          <th class="num" style="width: 78pt;">Total</th>
        </tr>
      </thead>
      <tbody>
        {% for area in floor.areas %}
          {% for it in area.line_items %}
          <tr>
            <td><strong>{{ it.planCode or '-' }}</strong></td>
            <td style="font-family: monospace; font-size: 8pt;">{{ it.oneOneCode or '-' }}</td>
            <td>
              <span style="color: #64748b; font-size: 8pt;">[{{ area.name }}]</span>
              {{ it.description }}
              {% if s.show_tbc_badges and it.isTbc %}<span class="badge-tbc">TBC</span>{% endif %}
              {% if s.show_tbc_badges and it.isByOthers %}<span class="badge-others">BY OTHERS</span>{% endif %}
            </td>
            <td class="num">{{ it.qty }}</td>
            <td class="num">{{ it.retail }}</td>
            <td class="num">{{ it.totalRetail }}</td>
          </tr>
          {% endfor %}
        {% endfor %}
        <tr class="subtotal-row">
          <td colspan="5">{{ floor.name }} Subtotal:</td>
          <td class="num">{{ floor.subtotal }}</td>
        </tr>
      </tbody>
    </table>
  </div>
  {% endfor %}

  <div class="summary-wrap">
    <table class="totals">
      <tr><td>SUBTOTAL (Excl. VAT) :</td><td class="val">{{ Subtotal }}</td></tr>
      {% if s.show_discount_row and DiscountNum != 0 %}
      <tr class="hl"><td>DISCOUNT ({{ DiscountPercent }}) :</td><td class="val">{{ DiscountAmount }}</td></tr>
      {% endif %}
      {% if s.show_vat_breakdown %}
      <tr><td>VAT ({{ VatPercent }}) :</td><td class="val">{{ VatAmount }}</td></tr>
      {% endif %}
      <tr class="grand"><td>TOTAL (Incl. VAT) :</td><td class="val">{{ TotalRetail }}</td></tr>
      {% if s.show_deposit_row and ('INVOICE' in doc_type or 'PROFORMA' in doc_type or 'PROGRESS' in doc_type) %}
      <tr><td>TOTAL PAID :</td><td class="val">{{ TotalPaid }}</td></tr>
      <tr class="hl"><td>BALANCE OUTSTANDING :</td><td class="val">{{ BalanceOutstanding }}</td></tr>
      {% endif %}
    </table>

    {% if s.show_banking_details %}
    <div class="banking-box">
      <div><strong>{{ s.banking_line }}</strong></div>
      <div>{{ s.banking_verify_note }}</div>
      <div style="margin-top: 4pt;">{{ s.address_line }}</div>
      <div>{{ s.vat_reg_line }}</div>
    </div>
    {% endif %}
  </div>
</body>
</html>
"""


def get_starter_template(doc_type: str) -> str:
    norm = (doc_type or "QUOTATION").upper().strip()
    if norm == "QUOTATION":
        return QUOTATION_STARTER_HTML
    return DETAILED_LINE_ITEMS_STARTER_HTML
