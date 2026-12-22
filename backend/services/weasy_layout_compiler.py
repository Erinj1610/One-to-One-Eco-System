import copy
from typing import Any, Dict, List

DEFAULT_LAYOUT_SPEC: Dict[str, Any] = {
    "page": {
        "size": "A4",
        "orientation": "portrait",
        "margin_mm": 12,
        "footer_left": "{{ s.footer_prefix }} {{ InvoiceTitle }} — {{ OrderName }}",
        "show_page_numbers": True,
    },
    "rows": [
        {
            "id": "sec-header",
            "cols": 2,
            "colWidths": [68, 32],
            "marginBottomPt": 10,
            "breakInsideAvoid": True,
            "blocks": [
                {
                    "id": "blk-title",
                    "col": 0,
                    "type": "header_title",
                    "align": "left",
                    "titleSizePt": 20,
                    "titleTemplate": "{{ InvoiceTitle }}",
                    "subtitleTemplate": "Project - {{ OrderName }}",
                    "metaTemplate": "Date: {{ ReportDate }}{% if DocumentNumber %} | Ref: {{ DocumentNumber }}{% endif %}",
                },
                {
                    "id": "blk-logo",
                    "col": 1,
                    "type": "logo",
                    "align": "right",
                    "maxHeightPt": 54,
                },
            ],
        },
        {
            "id": "sec-rep",
            "cols": 1,
            "colWidths": [100],
            "marginBottomPt": 8,
            "breakInsideAvoid": True,
            "blocks": [
                {
                    "id": "blk-rep",
                    "col": 0,
                    "type": "rep_bar",
                    "layout": "horizontal",
                    "borderStyle": "top-bottom",
                    "bgColor": "#f8fafc",
                    "fontSizePt": 8.5,
                    "leftTemplate": "<strong>One to One Rep:</strong> {{ OneOneRep }}",
                    "centerTemplate": "<strong>Mobile:</strong> {{ PmPhone }}",
                    "rightTemplate": "<strong>Email:</strong> {{ PmEmail }}",
                }
            ],
        },
        {
            "id": "sec-client",
            "cols": 1,
            "colWidths": [100],
            "marginBottomPt": 10,
            "breakInsideAvoid": True,
            "blocks": [
                {
                    "id": "blk-client",
                    "col": 0,
                    "type": "text_block",
                    "title": "",
                    "body": "<strong>Client:</strong> {{ ClientCompany or ClientContact }}\n<strong>Email:</strong> {{ ClientEmail }} | <strong>Tel:</strong> {{ ClientPhone }}\n<strong>Delivery:</strong> {{ DeliveryAddress }}",
                    "align": "left",
                    "fontSizePt": 8.5,
                    "textColor": "#0f172a",
                    "bgColor": "#ffffff",
                    "bordered": True,
                }
            ],
        },
        {
            "id": "sec-table",
            "cols": 1,
            "colWidths": [100],
            "marginBottomPt": 12,
            "breakInsideAvoid": False,
            "blocks": [
                {
                    "id": "blk-table",
                    "col": 0,
                    "type": "items_table",
                    "grouping": "floor_area",
                    "floorHeadingTemplate": "{{ floor.name }}",
                    "showSubtotalRow": True,
                    "subtotalLabelTemplate": "{{ floor.name }} Subtotal:",
                    "subtotalValueTemplate": "{{ floor.subtotal }}",
                    "headerBg": "#0f172a",
                    "headerText": "#ffffff",
                    "borderStyle": "grid",
                    "zebra": False,
                    "cellPaddingPt": 5,
                    "columns": [
                        {"key": "area", "label": "Area", "cellTemplate": "{{ area.name }}", "widthPct": 76, "align": "left"},
                        {"key": "total", "label": "Total", "cellTemplate": "{{ area.total }}", "widthPct": 24, "align": "right"},
                    ],
                }
            ],
        },
        {
            "id": "sec-totals",
            "cols": 1,
            "colWidths": [100],
            "marginBottomPt": 10,
            "breakInsideAvoid": True,
            "blocks": [
                {
                    "id": "blk-totals",
                    "col": 0,
                    "type": "totals_box",
                    "widthPct": 100,
                    "align": "right",
                    "fontSizePt": 9,
                    "rows": [
                        {"label": "ORDER VALUE (Excl. VAT) :", "value": "{{ Subtotal }}", "style": "normal"},
                        {"label": "DISCOUNT ({{ DiscountPercent }}) :", "value": "{{ DiscountAmount }}", "style": "highlight"},
                        {"label": "VAT ({{ VatPercent }}) :", "value": "{{ VatAmount }}", "style": "normal"},
                        {"label": "TOTAL VALUE (Incl. VAT) :", "value": "{{ TotalRetail }}", "style": "grand"},
                        {"label": "DEPOSIT INCL VAT ({{ DepositPercent }}) :", "value": "{{ DepositAmount }}", "style": "highlight"},
                    ],
                }
            ],
        },
        {
            "id": "sec-terms",
            "cols": 1,
            "colWidths": [100],
            "marginBottomPt": 8,
            "breakInsideAvoid": True,
            "blocks": [
                {
                    "id": "blk-terms",
                    "col": 0,
                    "type": "text_block",
                    "title": "",
                    "body": "<strong>Please see Terms and Conditions which are applicable to all purchases. (Attached)</strong>",
                    "align": "center",
                    "fontSizePt": 8.5,
                    "textColor": "#0f172a",
                    "bgColor": "#ffffff",
                    "bordered": True,
                }
            ],
        },
        {
            "id": "sec-notes",
            "cols": 1,
            "colWidths": [100],
            "marginBottomPt": 8,
            "breakInsideAvoid": True,
            "blocks": [
                {
                    "id": "blk-notes",
                    "col": 0,
                    "type": "text_block",
                    "title": "",
                    "body": "* Delivery Fee has not been included in this quote. Should you require 1TO1 Design Studio to deliver, an additional fee will apply.\n** This quote does not include LED assembly. If required, please inform the Project Manager and we will revise the quote accordingly.",
                    "align": "left",
                    "fontSizePt": 7.8,
                    "textColor": "#dc2626",
                    "bgColor": "#ffffff",
                    "bordered": False,
                }
            ],
        },
        {
            "id": "sec-banking",
            "cols": 1,
            "colWidths": [100],
            "marginBottomPt": 0,
            "breakInsideAvoid": True,
            "blocks": [
                {
                    "id": "blk-banking",
                    "col": 0,
                    "type": "text_block",
                    "title": "",
                    "body": "<strong>BANKING DETAILS: 1TO1 Design Studio - FNB Cape Town City - BC 201409 - Acc 630 430 807 36 - Swift Code - FIRNZAJJ</strong>\nShould this be your first payment made to ONE:ONE, kindly contact your Rep or office to confirm banking details.\n* Stock on hand is ONLY available while stock lasts. ETA will be confirmed on deposit. Standard ETA turnaround time is 4-8 Weeks for Imported Stock.\n1TO1 Design Studio - 7 Ravenscraig Road, Woodstock, Unit 116 Masons Press Building\nVAT No: 4590312965 - Reg No: 2022/863083/07 - Tel No: 087 711 0660",
                    "align": "left",
                    "fontSizePt": 7.8,
                    "textColor": "#334155",
                    "bgColor": "#ffffff",
                    "bordered": False,
                }
            ],
        },
    ],
}


def get_default_layout_for_doc(doc_type: str) -> Dict[str, Any]:
    spec = copy.deepcopy(DEFAULT_LAYOUT_SPEC)
    norm = (doc_type or "QUOTATION").upper().strip()
    if norm == "BOQ":
        spec["page"]["orientation"] = "landscape"
        for row in spec["rows"]:
            for blk in row["blocks"]:
                if blk.get("type") == "items_table":
                    blk["dataSource"] = "regular"
                    blk["grouping"] = "boq_grouped"
                    blk["fontSizePt"] = 7.5
                    blk["cellPaddingPt"] = 3.5
                    blk["columns"] = [
                        {"key": "qty", "label": "Qty", "cellTemplate": "{{ it.qty }}", "widthPct": 4, "align": "center"},
                        {"key": "oneOneCode", "label": "Made Code", "cellTemplate": "{{ it.oneOneCode or '-' }}", "widthPct": 10, "align": "left"},
                        {"key": "planCode", "label": "Plan Code", "cellTemplate": "{{ it.planCode or '-' }}", "widthPct": 6, "align": "center"},
                        {"key": "description", "label": "Description", "cellTemplate": "{{ it.description }}", "widthPct": 25, "align": "left"},
                        {"key": "floor", "label": "Floor", "cellTemplate": "{{ it.floor }}", "widthPct": 8, "align": "center"},
                        {"key": "area", "label": "Area", "cellTemplate": "{{ it.area }}", "widthPct": 10, "align": "center"},
                        {"key": "material", "label": "Material/Colour", "cellTemplate": "{{ it.material or '' }}", "widthPct": 8, "align": "center"},
                        {"key": "eta", "label": "Lead Times", "cellTemplate": "{{ it.eta or '' }}", "widthPct": 7, "align": "center"},
                        {"key": "itemClass", "label": "Class", "cellTemplate": "{{ it.itemClass or '' }}", "widthPct": 6, "align": "center"},
                        {"key": "retail", "label": "Unit Price", "cellTemplate": "{{ it.retail }}", "widthPct": 8, "align": "right"},
                        {"key": "totalRetail", "label": "Total", "cellTemplate": "{{ it.totalRetail }}", "widthPct": 8, "align": "right"},
                    ]
        # Add auto-hiding Credits table right after main BOQ table
        table_idx = next((i for i, r in enumerate(spec["rows"]) if r["id"] == "sec-table"), 3)
        spec["rows"].insert(
            table_idx + 1,
            {
                "id": "sec-credits",
                "cols": 1,
                "colWidths": [100],
                "marginBottomPt": 10,
                "breakInsideAvoid": False,
                "blocks": [
                    {
                        "id": "blk-credits",
                        "col": 0,
                        "type": "items_table",
                        "dataSource": "credits",
                        "hideIfEmpty": True,
                        "tableTitle": "Credits / Deductions",
                        "grouping": "flat",
                        "fontSizePt": 8.0,
                        "cellPaddingPt": 4,
                        "headerBg": "#991b1b",
                        "headerText": "#ffffff",
                        "borderStyle": "grid",
                        "zebra": False,
                        "columns": [
                            {"key": "qty", "label": "Qty", "cellTemplate": "{{ it.qty }}", "widthPct": 8, "align": "center"},
                            {"key": "planCode", "label": "Plan Code", "cellTemplate": "{{ it.planCode or '-' }}", "widthPct": 10, "align": "center"},
                            {"key": "description", "label": "Credit Description", "cellTemplate": "{{ it.description }}", "widthPct": 54, "align": "left"},
                            {"key": "retail", "label": "Unit", "cellTemplate": "{{ it.retail }}", "widthPct": 14, "align": "right"},
                            {"key": "totalRetail", "label": "Credit Total", "cellTemplate": "{{ it.totalRetail }}", "widthPct": 14, "align": "right"},
                        ],
                    }
                ],
            },
        )
    elif norm == "DESIGN_FEE_PROPOSAL":
        # Replace items_table with Areas summary + Design Fee Breakdown totals
        new_rows = []
        for row in spec["rows"]:
            if row["id"] == "sec-table":
                new_rows.append({
                    "id": "sec-df-areas",
                    "cols": 1,
                    "colWidths": [100],
                    "marginBottomPt": 10,
                    "breakInsideAvoid": True,
                    "blocks": [
                        {
                            "id": "blk-df-areas",
                            "col": 0,
                            "type": "text_block",
                            "title": "Project Areas & Scope",
                            "body": "<strong>Living Area:</strong> {{ LivingArea }} m² &nbsp;&nbsp;|&nbsp;&nbsp; <strong>Landscape Area:</strong> {{ LandscapeArea }} m²\n<strong>Proposal #:</strong> {{ ProposalNumber or DocumentNumber }}",
                            "align": "left",
                            "fontSizePt": 9,
                            "textColor": "#0f172a",
                            "bgColor": "#f8fafc",
                            "bordered": True,
                        }
                    ],
                })
            elif row["id"] == "sec-totals":
                new_rows.append({
                    "id": "sec-df-totals",
                    "cols": 1,
                    "colWidths": [100],
                    "marginBottomPt": 10,
                    "breakInsideAvoid": True,
                    "blocks": [
                        {
                            "id": "blk-df-totals",
                            "col": 0,
                            "type": "totals_box",
                            "widthPct": 100,
                            "align": "right",
                            "fontSizePt": 9,
                            "rows": [
                                {"label": "Concept Design Fee :", "value": "{{ ConceptCost }}", "style": "normal"},
                                {"label": "Schematic Design Fee :", "value": "{{ SchematicCost }}", "style": "normal"},
                                {"label": "Final Documentation Fee :", "value": "{{ FinalCost }}", "style": "normal"},
                                {"label": "Architectural Coordination :", "value": "{{ ArchCost }}", "style": "normal"},
                                {"label": "Site Support :", "value": "{{ SiteSupportCost }}", "style": "normal"},
                                {"label": "Commissioning :", "value": "{{ CommissioningCost }}", "style": "normal"},
                                {"label": "Net Design Fee :", "value": "{{ DesignNet }}", "style": "normal"},
                                {"label": "GRAND TOTAL (Incl. VAT) :", "value": "{{ GrandTotal }}", "style": "grand"},
                                {"label": "DEPOSIT REQUIRED :", "value": "{{ DepositRequired }}", "style": "highlight"},
                            ],
                        }
                    ],
                })
            else:
                new_rows.append(row)
        spec["rows"] = new_rows
    elif norm == "FAULT_REPORT":
        for row in spec["rows"]:
            for blk in row["blocks"]:
                if blk.get("type") == "items_table":
                    blk["dataSource"] = "regular"
                    blk["grouping"] = "flat"
                    blk["columns"] = [
                        {"key": "planCode", "label": "Ref #", "cellTemplate": "<strong>{{ it.planCode or '-' }}</strong>", "widthPct": 12, "align": "left"},
                        {"key": "oneOneCode", "label": "Area & Fitting", "cellTemplate": "{{ it.oneOneCode or '-' }}", "widthPct": 20, "align": "left"},
                        {"key": "description", "label": "Fault & Root Cause", "cellTemplate": "{{ it.description }}", "widthPct": 38, "align": "left"},
                        {"key": "qty", "label": "Priority", "cellTemplate": "{{ it.qty }}", "widthPct": 10, "align": "center"},
                        {"key": "retail", "label": "Status", "cellTemplate": "{{ it.retail }}", "widthPct": 10, "align": "center"},
                        {"key": "totalRetail", "label": "Cost Impact", "cellTemplate": "{{ it.totalRetail }}", "widthPct": 10, "align": "right"},
                    ]
    elif norm != "QUOTATION":
        for row in spec["rows"]:
            for blk in row["blocks"]:
                if blk.get("type") == "items_table":
                    blk["dataSource"] = "regular"
                    blk["grouping"] = "floor_items"
                    blk["columns"] = [
                        {"key": "planCode", "label": "Type", "cellTemplate": "<strong>{{ it.planCode or '-' }}</strong>", "widthPct": 10, "align": "left"},
                        {"key": "oneOneCode", "label": "Code", "cellTemplate": "{{ it.oneOneCode or '-' }}", "widthPct": 15, "align": "left"},
                        {"key": "description", "label": "Area & Description", "cellTemplate": "[{{ it.area }}] {{ it.description }}", "widthPct": 43, "align": "left"},
                        {"key": "qty", "label": "Qty", "cellTemplate": "{{ it.qty }}", "widthPct": 7, "align": "right"},
                        {"key": "retail", "label": "Unit", "cellTemplate": "{{ it.retail }}", "widthPct": 12, "align": "right"},
                        {"key": "totalRetail", "label": "Total", "cellTemplate": "{{ it.totalRetail }}", "widthPct": 13, "align": "right"},
                    ]
    return spec


def _safe_tpl(val: Any, default: str = "") -> str:
    """Preserves Jinja2 {{ }} / {% %} expressions and line breaks while stripping <script>."""
    raw = default if val is None else str(val)
    raw = raw.replace("<script", "&lt;script").replace("</script", "&lt;/script")
    return raw.replace("\n", "<br/>")


def _cell_expr_for_col(col: Dict[str, Any], grouping: str) -> str:
    if col.get("cellTemplate") is not None and str(col.get("cellTemplate")).strip() != "":
        return _safe_tpl(col.get("cellTemplate"), "")

    key = str(col.get("key") or "description")
    if grouping == "floor_area":
        if key == "area":
            return "{{ area.name }}"
        if key == "total":
            return "{{ area.total }}"
        if key == "qty":
            return "{{ area.line_items | length }}"
        return "{{ area.name }}"

    mapping = {
        "planCode": "<strong>{{ it.planCode or '-' }}</strong>",
        "oneOneCode": "<span style=\"font-family: monospace; font-size: 8pt;\">{{ it.oneOneCode or '-' }}</span>",
        "code": "<span style=\"font-family: monospace; font-size: 8pt;\">{{ it.code or '-' }}</span>",
        "area": "{{ it.area }}",
        "description": (
            "<span style=\"color: #64748b; font-size: 8pt;\">[{{ it.area }}]</span> {{ it.description }}"
            "{% if s.show_tbc_badges and it.isTbc %}<span class=\"badge-tbc\">TBC</span>{% endif %}"
            "{% if s.show_tbc_badges and it.isByOthers %}<span class=\"badge-others\">BY OTHERS</span>{% endif %}"
        ),
        "qty": "{{ it.qty }}",
        "retail": "{{ it.retail }}",
        "totalRetail": "{{ it.totalRetail }}",
        "total": "{{ it.totalRetail }}",
        "dimming": "{{ it.dimming }}",
        "material": "{{ it.material or '-' }}",
        "eta": "{{ it.eta or '-' }}",
        "itemClass": "{{ it.itemClass or 'Standard' }}",
        "cutOut": "{{ it.cutOut }}",
        "wattage": "{{ it.wattage }}",
        "brand": "{{ it.brand or '-' }}",
    }
    return mapping.get(key, "{{ it." + key + " or '-' }}")


def _render_block_html(blk: Dict[str, Any]) -> str:
    btype = blk.get("type")
    align = blk.get("align", "left")

    if btype == "header_title":
        sz = float(blk.get("titleSizePt") or 20)
        title_color = blk.get("titleColor") or blk.get("textColor") or "{{ s.accent_color }}"
        tx_color = blk.get("textColor") or ""
        bg_color = blk.get("bgColor") or ""
        pad_pt = blk.get("paddingPt")
        bordered = blk.get("bordered", False)
        b_color = blk.get("borderColor") or "#cbd5e1"
        sub_sz = float(blk.get("fontSizePt") or 10.5)
        box_styles = [f"text-align: {align}"]
        if bg_color:
            box_styles.append(f"background: {bg_color}")
        if pad_pt is not None and str(pad_pt) != "":
            box_styles.append(f"padding: {float(pad_pt)}pt")
        if bordered:
            box_styles.append(f"border: 0.6pt solid {b_color}; border-radius: 3pt")
        sub_color_css = f" color: {tx_color};" if tx_color else ""
        title_tpl = _safe_tpl(blk.get("titleTemplate"), "{{ InvoiceTitle }}")
        subtitle_tpl = _safe_tpl(blk.get("subtitleTemplate"), "Project - {{ OrderName }}")
        default_meta = "Date: {{ ReportDate }}{% if DocumentNumber %} | Ref: {{ DocumentNumber }}{% endif %}"
        meta_tpl = _safe_tpl(blk.get("metaTemplate"), default_meta)
        return f"""
        <div style="{'; '.join(box_styles)};">
          <h1 class="doc-title" style="font-size: {sz}pt; color: {title_color};">{title_tpl}</h1>
          {f'<div class="doc-subtitle" style="font-size: {sub_sz}pt;{sub_color_css}">{subtitle_tpl}</div>' if subtitle_tpl else ''}
          {f'<div class="doc-meta" style="{sub_color_css}">{meta_tpl}</div>' if meta_tpl else ''}
        </div>
        """

    if btype == "logo":
        mh = float(blk.get("maxHeightPt") or 54)
        return f"""
        {{% if logo_data_uri %}}
        <div style="text-align: {align};">
          <img src="{{{{ logo_data_uri }}}}" alt="ONE:ONE" style="max-height: {mh}pt; max-width: 100%; object-fit: contain;" />
        </div>
        {{% endif %}}
        """

    if btype == "rep_bar":
        bg = blk.get("bgColor") or "#f8fafc"
        tx_color = blk.get("textColor") or "#0f172a"
        fsize = float(blk.get("fontSizePt") or 8.5)
        bstyle = blk.get("borderStyle") or "top-bottom"
        b_color = blk.get("borderColor") or "{{ s.accent_color }}"
        pad_pt = float(blk.get("paddingPt") if blk.get("paddingPt") is not None else 5)
        border_css = (
            f"border-top: 1pt solid {b_color}; border-bottom: 1pt solid {b_color};"
            if bstyle == "top-bottom"
            else f"border: 0.8pt solid {b_color}; border-radius: 3pt;"
            if bstyle == "box"
            else ""
        )
        left_tpl = _safe_tpl(blk.get("leftTemplate"), "<strong>One to One Rep:</strong> {{ OneOneRep }}")
        center_tpl = _safe_tpl(blk.get("centerTemplate"), "<strong>Mobile:</strong> {{ PmPhone }}")
        right_tpl = _safe_tpl(blk.get("rightTemplate"), "<strong>Email:</strong> {{ PmEmail }}")
        layout = blk.get("layout", "horizontal")
        if layout == "stacked":
            return f"""
            <div style="{border_css} background: {bg}; color: {tx_color}; padding: {pad_pt}pt 8pt; font-size: {fsize}pt; line-height: 1.45;">
              <div>{left_tpl}</div>
              <div>{center_tpl} &nbsp;|&nbsp; {right_tpl}</div>
            </div>
            """
        return f"""
        <div style="display: flex; justify-content: space-between; gap: 10pt; {border_css} background: {bg}; color: {tx_color}; padding: {pad_pt}pt 7pt; font-size: {fsize}pt;">
          <span>{left_tpl}</span>
          <span>{center_tpl}</span>
          <span>{right_tpl}</span>
        </div>
        """

    if btype == "client_box":
        bordered = blk.get("bordered", True)
        fsize = float(blk.get("fontSizePt") or 8.5)
        tx_color = blk.get("textColor") or "#0f172a"
        bg_color = blk.get("bgColor") or "#ffffff"
        b_color = blk.get("borderColor") or "#cbd5e1"
        pad_pt = float(blk.get("paddingPt") if blk.get("paddingPt") is not None else (6 if bordered else 2))
        border_css = f"border: 0.6pt solid {b_color}; border-radius: 3pt; padding: {pad_pt}pt 8pt; background: {bg_color}; color: {tx_color};" if bordered else f"padding: {pad_pt}pt 0; background: {bg_color}; color: {tx_color};"
        custom_body = blk.get("bodyTemplate")
        if custom_body is not None:
            rendered_body = _safe_tpl(custom_body, "")
            return f'<div style="{border_css} font-size: {fsize}pt; text-align: {align}; line-height: 1.45;">{rendered_body}</div>'
        return f"""
        <div style="{border_css} font-size: {fsize}pt; text-align: {align};">
          {{% if ClientCompany or ClientContact %}}
          <div><strong>Client:</strong> {{{{ ClientCompany or ClientContact }}}}{{% if ClientContact and ClientCompany and ClientContact != ClientCompany %}} ({{{{ ClientContact }}}}){{% endif %}}</div>
          {{% endif %}}
          {{% if ClientEmail or ClientPhone %}}
          <div>{{% if ClientEmail %}}<strong>Email:</strong> {{{{ ClientEmail }}}}{{% endif %}}{{% if ClientPhone %}} &nbsp;|&nbsp; <strong>Tel:</strong> {{{{ ClientPhone }}}}{{% endif %}}</div>
          {{% endif %}}
          {{% if DeliveryAddress %}}
          <div><strong>Delivery:</strong> {{{{ DeliveryAddress }}}}</div>
          {{% endif %}}
        </div>
        """

    if btype == "items_table":
        data_source = blk.get("dataSource") or "all"
        hide_if_empty = blk.get("hideIfEmpty", data_source in ("credits", "payments"))
        table_title = _safe_tpl(blk.get("tableTitle"), "")
        grouping = blk.get("grouping") or "floor_area"
        cols = blk.get("columns") or [
            {"key": "area", "label": "Area", "cellTemplate": "{{ area.name }}", "widthPct": 76, "align": "left"},
            {"key": "total", "label": "Total", "cellTemplate": "{{ area.total }}", "widthPct": 24, "align": "right"},
        ]
        h_bg = blk.get("headerBg") or "{{ s.accent_color }}"
        h_tx = blk.get("headerText") or "#ffffff"
        body_tx = blk.get("textColor") or "#0f172a"
        body_bg = blk.get("bgColor") or ""
        fl_sz = float(blk.get("floorSizePt") or 10)
        fl_color = blk.get("floorColor") or "#0f172a"
        pad = float(blk.get("cellPaddingPt") or 5)
        fsize = float(blk.get("fontSizePt") or 8.5)
        bstyle = blk.get("borderStyle") or "grid"
        zebra = bool(blk.get("zebra", False))
        show_sub = blk.get("showSubtotalRow", True)
        floor_heading_tpl = _safe_tpl(blk.get("floorHeadingTemplate"), "{{ floor.name }}")
        sub_lbl_tpl = _safe_tpl(blk.get("subtotalLabelTemplate"), "{{ floor.name }} Subtotal:")
        sub_val_tpl = _safe_tpl(blk.get("subtotalValueTemplate"), "{{ floor.subtotal }}")

        td_border = (
            "border: 0.5pt solid #e2e8f0;"
            if bstyle == "grid"
            else "border-bottom: 0.5pt solid #e2e8f0;"
            if bstyle == "horizontal"
            else "border-bottom: 0.3pt solid #f1f5f9;"
        )
        zebra_css = "background: #f8fafc;" if zebra else ""

        ths = []
        tds = []
        raw_widths = [float(c.get("widthPct") or 10) for c in cols]
        total_w = sum(raw_widths) or 100.0
        h_pad = 3 if len(cols) >= 7 else 5

        for idx_c, c in enumerate(cols):
            w_norm = round((raw_widths[idx_c] / total_w) * 100.0, 2)
            w_css = f"width: {w_norm}%;"
            calign = c.get("align", "left")
            label_tpl = _safe_tpl(c.get("label") or c.get("key") or "", "")
            ths.append(
                f'<th style="background: {h_bg}; color: {h_tx}; text-align: {calign}; padding: {pad}pt {h_pad}pt; {w_css} border: 0.6pt solid {h_bg}; font-size: {fsize}pt; overflow-wrap: break-word; word-wrap: break-word;">{label_tpl}</th>'
            )
            expr = _cell_expr_for_col(c, grouping)
            tds.append(
                f'<td style="text-align: {calign}; padding: {pad}pt {h_pad}pt; {td_border} font-size: {fsize}pt; color: {body_tx}; vertical-align: top; overflow-wrap: break-word; word-wrap: break-word;">{expr}</td>'
            )
        th_row = "".join(ths)
        td_row = "".join(tds)
        colspan = max(1, len(cols) - 1)
        last_align = cols[-1].get("align", "right") if cols else "right"
        subtotal_row_html = (
            f"""
            <tr class="subtotal-row">
              <td colspan="{colspan}" style="padding: {pad}pt 5pt; font-size: {fsize}pt;">{sub_lbl_tpl}</td>
              <td style="text-align: {last_align}; padding: {pad}pt 5pt; font-size: {fsize}pt;">{sub_val_tpl}</td>
            </tr>
            """
            if show_sub
            else ""
        )

        title_html = f'<div class="floor-heading" style="margin-bottom: 3pt;">{table_title}</div>' if table_title else ""

        if data_source == "payments":
            inner_html = f"""
            {title_html}
            <table class="dyn-grid" style="width: 100%; border-collapse: collapse; margin-bottom: 6pt;">
              <thead><tr>{th_row}</tr></thead>
              <tbody>
                {{% for p in payments %}}
                <tr style="{{% if loop.index is even %}}{zebra_css}{{% endif %}}">{td_row}</tr>
                {{% endfor %}}
              </tbody>
            </table>
            """
            return f"{{% if payments %}}{inner_html}{{% endif %}}" if hide_if_empty else inner_html

        if data_source == "credits":
            inner_html = f"""
            {title_html}
            <table class="dyn-grid" style="width: 100%; border-collapse: collapse; margin-bottom: 6pt;">
              <thead><tr>{th_row}</tr></thead>
              <tbody>
                {{% for it in credit_items %}}
                <tr style="{{% if loop.index is even %}}{zebra_css}{{% endif %}}">{td_row}</tr>
                {{% endfor %}}
              </tbody>
            </table>
            """
            return f"{{% if credit_items %}}{inner_html}{{% endif %}}" if hide_if_empty else inner_html

        floors_var = "regular_floors" if data_source == "regular" else "floors"
        items_var = "regular_items" if data_source == "regular" else "items"

        if grouping == "boq_grouped":
            inner_html = f"""
            {title_html}
            <table class="dyn-grid" style="width: 100%; table-layout: fixed; border-collapse: collapse; margin-bottom: 6pt;">
              <thead><tr>{th_row}</tr></thead>
              <tbody>
                {{% for it in {items_var} | rejectattr('isSpacer') %}}
                  <tr style="{{% if loop.nextitem is defined and loop.nextitem.planCode != it.planCode %}}border-bottom: 1.2pt solid #64748b;{{% endif %}} {{% if loop.index is even %}}{zebra_css}{{% endif %}}">{td_row}</tr>
                {{% endfor %}}
              </tbody>
            </table>
            """
            return f"{{% if {items_var} %}}{inner_html}{{% endif %}}" if hide_if_empty else inner_html

        if grouping == "floor_area":
            inner_html = f"""
            {title_html}
            {{% for floor in {floors_var} %}}
            <div class="floor-block">
              <div class="floor-heading" style="font-size: {fl_sz}pt; color: {fl_color};">{floor_heading_tpl}</div>
              <table class="dyn-grid" style="width: 100%; border-collapse: collapse; margin-bottom: 6pt;{f' background: {body_bg};' if body_bg else ''}">
                <thead><tr>{th_row}</tr></thead>
                <tbody>
                  {{% for area in floor.areas %}}
                  <tr style="{{% if loop.index is even %}}{zebra_css}{{% endif %}}">{td_row}</tr>
                  {{% endfor %}}
                  {subtotal_row_html}
                </tbody>
              </table>
            </div>
            {{% endfor %}}
            """
            return f"{{% if {floors_var} %}}{inner_html}{{% endif %}}" if hide_if_empty else inner_html

        if grouping == "floor_items":
            inner_html = f"""
            {title_html}
            {{% for floor in {floors_var} %}}
            <div class="floor-block">
              <div class="floor-heading" style="font-size: {fl_sz}pt; color: {fl_color};">{floor_heading_tpl}</div>
              <table class="dyn-grid" style="width: 100%; border-collapse: collapse; margin-bottom: 6pt;{f' background: {body_bg};' if body_bg else ''}">
                <thead><tr>{th_row}</tr></thead>
                <tbody>
                  {{% for area in floor.areas %}}
                    {{% for it in area.line_items %}}
                    <tr style="{{% if loop.index is even %}}{zebra_css}{{% endif %}}">{td_row}</tr>
                    {{% endfor %}}
                  {{% endfor %}}
                  {subtotal_row_html}
                </tbody>
              </table>
            </div>
            {{% endfor %}}
            """
            return f"{{% if {floors_var} %}}{inner_html}{{% endif %}}" if hide_if_empty else inner_html

        inner_html = f"""
        {title_html}
        <table class="dyn-grid" style="width: 100%; border-collapse: collapse; margin-bottom: 6pt;">
          <thead><tr>{th_row}</tr></thead>
          <tbody>
            {{% for it in {items_var} %}}
            <tr style="{{% if loop.index is even %}}{zebra_css}{{% endif %}}">{td_row}</tr>
            {{% endfor %}}
          </tbody>
        </table>
        """
        return f"{{% if {items_var} %}}{inner_html}{{% endif %}}" if hide_if_empty else inner_html

    if btype == "totals_box":
        wpct = float(blk.get("widthPct") or 100)
        fsize = float(blk.get("fontSizePt") or 9)
        bg_color = blk.get("bgColor") or "#ffffff"
        tx_color = blk.get("textColor") or "#0f172a"
        grand_bg = blk.get("grandBg") or "#0f172a"
        grand_tx = blk.get("grandText") or "#ffffff"
        hl_color = blk.get("hlColor") or "#dc2626"
        margin_auto = "margin-left: auto;" if align == "right" and wpct < 100 else ""
        t_rows = blk.get("rows")
        if not isinstance(t_rows, list) or len(t_rows) == 0:
            t_rows = [
                {"label": _safe_tpl(blk.get("subtotalLabel"), "ORDER VALUE (Excl. VAT) :"), "value": "{{ Subtotal }}", "style": "normal"},
                {"label": _safe_tpl(blk.get("discountLabel"), "DISCOUNT ({{ DiscountPercent }}) :"), "value": "{{ DiscountAmount }}", "style": "highlight"},
                {"label": _safe_tpl(blk.get("vatLabel"), "VAT ({{ VatPercent }}) :"), "value": "{{ VatAmount }}", "style": "normal"},
                {"label": _safe_tpl(blk.get("totalLabel"), "TOTAL VALUE (Incl. VAT) :"), "value": "{{ TotalRetail }}", "style": "grand"},
                {"label": _safe_tpl(blk.get("depositLabel"), "DEPOSIT INCL VAT ({{ DepositPercent }}) :"), "value": "{{ DepositAmount }}", "style": "highlight"},
            ]

        tr_htmls: List[str] = []
        for tr in t_rows:
            lbl = _safe_tpl(tr.get("label"), "")
            val = _safe_tpl(tr.get("value"), "")
            st = tr.get("style") or "normal"
            cls = "grand" if st == "grand" else "hl" if st == "highlight" else ""
            row_style = f' style="background: {grand_bg}; color: {grand_tx};"' if st == "grand" else (f' style="color: {hl_color};"' if st == "highlight" else "")
            td_style = f' style="background: {grand_bg}; color: {grand_tx};"' if st == "grand" else (f' style="color: {hl_color};"' if st == "highlight" else "")
            tr_htmls.append(f'<tr class="{cls}"{row_style}><td{td_style}>{lbl}</td><td class="val"{td_style}>{val}</td></tr>')

        return f"""
        <div style="width: {wpct}%; {margin_auto}">
          <table class="totals" style="font-size: {fsize}pt; background: {bg_color}; color: {tx_color};">
            {"".join(tr_htmls)}
          </table>
        </div>
        """

    if btype in ("custom_text", "text_block"):
        title = _safe_tpl(blk.get("title"), "")
        body = _safe_tpl(blk.get("body"), "")
        fsize = float(blk.get("fontSizePt") or 8.5)
        tx_color = blk.get("textColor") or "#0f172a"
        bg_color = blk.get("bgColor") or "#ffffff"
        title_color = blk.get("titleColor") or "{{ s.accent_color }}"
        title_sz = float(blk.get("titleSizePt") or max(fsize + 0.5, 9))
        bordered = blk.get("bordered", False)
        b_color = blk.get("borderColor") or "#cbd5e1"
        pad_pt = float(blk.get("paddingPt") if blk.get("paddingPt") is not None else (7 if bordered else 2))
        border_css = f"border: 0.6pt solid {b_color}; border-radius: 3pt; padding: {pad_pt}pt 9pt; background: {bg_color};" if bordered else f"background: {bg_color}; padding: {pad_pt}pt 0;"
        title_html = f'<div style="font-weight: 700; font-size: {title_sz}pt; margin-bottom: 3pt; color: {title_color};">{title}</div>' if title else ""
        return f"""
        <div style="{border_css} text-align: {align}; font-size: {fsize}pt; color: {tx_color}; line-height: 1.45;">
          {title_html}
          <div>{body}</div>
        </div>
        """

    if btype == "divider":
        thick = float(blk.get("thicknessPt") or 1)
        color = blk.get("color") or "#cbd5e1"
        return f'<hr style="border: none; border-top: {thick}pt solid {color}; margin: 4pt 0;" />'

    if btype == "spacer":
        h = float(blk.get("heightPt") or 14)
        return f'<div style="height: {h}pt;"></div>'

    if btype == "terms_box":
        extra = []
        if blk.get("fontSizePt"):
            extra.append(f"font-size: {float(blk['fontSizePt'])}pt")
        if blk.get("textColor"):
            extra.append(f"color: {blk['textColor']}")
        if blk.get("bgColor"):
            extra.append(f"background: {blk['bgColor']}")
        if blk.get("paddingPt") is not None and str(blk.get("paddingPt")) != "":
            extra.append(f"padding: {float(blk['paddingPt'])}pt")
        st_attr = f' style="{"; ".join(extra)};"' if extra else ""
        return f'{{% if s.terms_notice %}}<div class="terms-box"{st_attr}>{{{{ s.terms_notice }}}}</div>{{% endif %}}'

    if btype == "notes_block":
        extra = []
        if blk.get("fontSizePt"):
            extra.append(f"font-size: {float(blk['fontSizePt'])}pt")
        if blk.get("textColor"):
            extra.append(f"color: {blk['textColor']}")
        if blk.get("bgColor"):
            extra.append(f"background: {blk['bgColor']}")
        if blk.get("paddingPt") is not None and str(blk.get("paddingPt")) != "":
            extra.append(f"padding: {float(blk['paddingPt'])}pt")
        st_attr = f' style="{"; ".join(extra)};"' if extra else ""
        return f'{{% if s.delivery_note_red or s.led_note_red %}}<div class="notes-red"{st_attr}>{{% if s.delivery_note_red %}}<div>{{{{ s.delivery_note_red }}}}</div>{{% endif %}}{{% if s.led_note_red %}}<div>{{{{ s.led_note_red }}}}</div>{{% endif %}}</div>{{% endif %}}'

    if btype == "banking_footer":
        extra = []
        if blk.get("fontSizePt"):
            extra.append(f"font-size: {float(blk['fontSizePt'])}pt")
        if blk.get("textColor"):
            extra.append(f"color: {blk['textColor']}")
        if blk.get("bgColor"):
            extra.append(f"background: {blk['bgColor']}")
        if blk.get("paddingPt") is not None and str(blk.get("paddingPt")) != "":
            extra.append(f"padding: {float(blk['paddingPt'])}pt")
        st_attr = f' style="{"; ".join(extra)};"' if extra else ""
        return f'{{% if s.show_banking_details %}}<div class="banking-box"{st_attr}><div><strong>{{{{ s.banking_line }}}}</strong></div><div>{{{{ s.banking_verify_note }}}}</div><div>{{{{ s.eta_note }}}}</div><div style="margin-top: 4pt;">{{{{ s.address_line }}}}</div><div>{{{{ s.vat_reg_line }}}}</div></div>{{% endif %}}'

    if btype == "page_break":
        return '<div style="page-break-before: always;"></div>'

    return ""


def compile_layout_to_jinja(layout_spec: Dict[str, Any], doc_type: str = "QUOTATION") -> str:
    page = layout_spec.get("page") or {}
    size = page.get("size") or "A4"
    orientation = page.get("orientation") or "portrait"
    show_pages = page.get("show_page_numbers", True)
    page_counter_css = 'content: "Page " counter(page) " of " counter(pages);' if show_pages else 'content: "";'
    footer_left = str(page.get("footer_left") or "{{ s.footer_prefix }} {{ InvoiceTitle }} — {{ OrderName }}").replace('"', '\\"')

    rows_html: List[str] = []
    for row in layout_spec.get("rows") or []:
        cols_count = max(1, min(3, int(row.get("cols") or 1)))
        widths = row.get("colWidths") or [100 // cols_count] * cols_count
        mb = float(row.get("marginBottomPt") if row.get("marginBottomPt") is not None else 8)
        avoid_css = "break-inside: avoid;" if row.get("breakInsideAvoid", True) else ""
        row_bg = f"background: {row['bgColor']};" if row.get("bgColor") else ""
        row_pad = f"padding: {float(row['paddingPt'])}pt;" if row.get("paddingPt") is not None and str(row.get("paddingPt")) != "" else ""
        row_border = f"border: 0.6pt solid {row['borderColor']}; border-radius: 3pt;" if row.get("borderColor") else ""
        band_css = f"{row_bg} {row_pad} {row_border}"
        blocks = row.get("blocks") or []

        col_divs: List[str] = []
        for ci in range(cols_count):
            w = widths[ci] if ci < len(widths) else (100 // cols_count)
            col_blocks = [b for b in blocks if int(b.get("col") or 0) == ci]
            inner = "\n".join(_render_block_html(b) for b in col_blocks)
            col_divs.append(f'<div style="width: {w}%; box-sizing: border-box;">{inner}</div>')

        row_inner = "\n".join(col_divs)
        if cols_count == 1:
            rows_html.append(f'<div style="margin-bottom: {mb}pt; {avoid_css} {band_css}">{row_inner}</div>')
        else:
            rows_html.append(
                f'<div style="display: flex; gap: 12pt; align-items: flex-start; margin-bottom: {mb}pt; {avoid_css} {band_css}">{row_inner}</div>'
            )

    body_content = "\n".join(rows_html)

    return f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
{{{{ font_face_css | safe }}}}

@page {{
  size: {size} {orientation};
  margin: {{{{ s.page_margin_mm }}}}mm {{{{ s.page_margin_mm }}}}mm {{{{ (s.page_margin_mm | float) + 8 }}}}mm {{{{ s.page_margin_mm }}}}mm;
  @bottom-left {{
    content: "{footer_left}";
    font-family: '{{{{ s.font_family }}}}', 'Liberation Sans', sans-serif;
    font-size: 7.5pt;
    color: #64748b;
    border-top: 0.5pt solid #cbd5e1;
    padding-top: 4pt;
    vertical-align: top;
  }}
  @bottom-right {{
    {page_counter_css}
    font-family: '{{{{ s.font_family }}}}', 'Liberation Sans', sans-serif;
    font-size: 7.5pt;
    color: #64748b;
    border-top: 0.5pt solid #cbd5e1;
    padding-top: 4pt;
    vertical-align: top;
  }}
}}

* {{ box-sizing: border-box; }}
body {{
  font-family: '{{{{ s.font_family }}}}', 'Liberation Sans', sans-serif;
  font-size: {{{{ s.font_size_pt }}}}pt;
  color: #0f172a;
  margin: 0;
  padding: 0;
  line-height: 1.38;
}}
.doc-title {{ font-weight: 700; letter-spacing: -0.02em; color: {{{{ s.accent_color }}}}; margin: 0 0 3pt 0; }}
.doc-subtitle {{ font-size: 10.5pt; font-weight: 500; color: #334155; margin: 0 0 4pt 0; }}
.doc-meta {{ font-size: 8.5pt; color: #475569; }}
.floor-block {{ margin-bottom: 10pt; }}
.floor-heading {{ font-size: 10pt; font-weight: 700; color: {{{{ s.accent_color }}}}; padding: 4pt 0 3pt 0; text-transform: uppercase; letter-spacing: 0.03em; break-after: avoid; page-break-after: avoid; }}
table.dyn-grid {{ width: 100%; table-layout: fixed; }}
table.dyn-grid thead {{ display: table-header-group; }}
table.dyn-grid tr, table.totals tr {{ break-inside: avoid; page-break-inside: avoid; }}
table.dyn-grid tr.subtotal-row td {{ font-weight: 700; background: #f8fafc; border-top: 0.8pt solid #94a3b8; border-bottom: 0.8pt solid {{{{ s.accent_color }}}}; }}
.badge-tbc {{ display: inline-block; font-size: 7pt; font-weight: 700; padding: 1pt 4pt; border-radius: 2pt; background: #fef3c7; color: #92400e; border: 0.5pt solid #f59e0b; margin-left: 4pt; }}
.badge-others {{ display: inline-block; font-size: 7pt; font-weight: 700; padding: 1pt 4pt; border-radius: 2pt; background: #e0f2fe; color: #075985; border: 0.5pt solid #38bdf8; margin-left: 4pt; }}
table.totals {{ width: 100%; border-collapse: collapse; border: 0.8pt solid {{{{ s.accent_color }}}}; }}
table.totals td {{ padding: 5pt 8pt; border-bottom: 0.5pt solid #e2e8f0; }}
table.totals td.val {{ text-align: right; font-weight: 700; width: 130pt; font-variant-numeric: tabular-nums; }}
table.totals tr.hl td {{ color: {{{{ s.highlight_color }}}}; font-weight: 700; }}
table.totals tr.grand td {{ background: {{{{ s.accent_color }}}}; color: #ffffff; font-weight: 700; padding: 6pt 8pt; }}
.terms-box {{ border: 0.8pt solid {{{{ s.accent_color }}}}; padding: 6pt 8pt; text-align: center; font-weight: 700; font-size: 8.5pt; }}
.notes-red {{ color: {{{{ s.highlight_color }}}}; font-size: 7.8pt; line-height: 1.4; }}
.banking-box {{ padding-top: 7pt; border-top: 0.6pt solid #cbd5e1; font-size: 7.8pt; color: #334155; line-height: 1.45; }}
</style>
</head>
<body>
{body_content}
</body>
</html>
"""
