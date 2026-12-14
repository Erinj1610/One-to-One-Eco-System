import copy
import html as html_lib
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
            "id": "row-header",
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
                    "showDocRef": True,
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
            "id": "row-rep",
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
                }
            ],
        },
        {
            "id": "row-client",
            "cols": 1,
            "colWidths": [100],
            "marginBottomPt": 10,
            "breakInsideAvoid": True,
            "blocks": [
                {
                    "id": "blk-client",
                    "col": 0,
                    "type": "client_box",
                    "align": "left",
                    "bordered": True,
                }
            ],
        },
        {
            "id": "row-table",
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
                    "headerBg": "#0f172a",
                    "headerText": "#ffffff",
                    "borderStyle": "grid",
                    "zebra": False,
                    "cellPaddingPt": 5,
                    "columns": [
                        {"key": "area", "label": "Area", "widthPct": 76, "align": "left"},
                        {"key": "total", "label": "Total", "widthPct": 24, "align": "right"},
                    ],
                }
            ],
        },
        {
            "id": "row-totals",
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
                }
            ],
        },
        {
            "id": "row-terms",
            "cols": 1,
            "colWidths": [100],
            "marginBottomPt": 8,
            "breakInsideAvoid": True,
            "blocks": [
                {"id": "blk-terms", "col": 0, "type": "terms_box"},
            ],
        },
        {
            "id": "row-notes",
            "cols": 1,
            "colWidths": [100],
            "marginBottomPt": 8,
            "breakInsideAvoid": True,
            "blocks": [
                {"id": "blk-notes", "col": 0, "type": "notes_block"},
            ],
        },
        {
            "id": "row-banking",
            "cols": 1,
            "colWidths": [100],
            "marginBottomPt": 0,
            "breakInsideAvoid": True,
            "blocks": [
                {"id": "blk-banking", "col": 0, "type": "banking_footer"},
            ],
        },
    ],
}


def get_default_layout_for_doc(doc_type: str) -> Dict[str, Any]:
    spec = copy.deepcopy(DEFAULT_LAYOUT_SPEC)
    norm = (doc_type or "QUOTATION").upper().strip()
    if norm != "QUOTATION":
        for row in spec["rows"]:
            for blk in row["blocks"]:
                if blk.get("type") == "items_table":
                    blk["grouping"] = "floor_items"
                    blk["columns"] = [
                        {"key": "planCode", "label": "Type", "widthPct": 10, "align": "left"},
                        {"key": "oneOneCode", "label": "Code", "widthPct": 15, "align": "left"},
                        {"key": "description", "label": "Area & Description", "widthPct": 43, "align": "left"},
                        {"key": "qty", "label": "Qty", "widthPct": 7, "align": "right"},
                        {"key": "retail", "label": "Unit", "widthPct": 12, "align": "right"},
                        {"key": "totalRetail", "label": "Total", "widthPct": 13, "align": "right"},
                    ]
    return spec


def _cell_expr_for_col(key: str, grouping: str) -> str:
    if grouping == "floor_area":
        if key == "area":
            return "{{ area.name }}"
        if key == "total":
            return "{{ area.total }}"
        if key == "qty":
            return "{{ area.items | length }}"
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
        "cutOut": "{{ it.cutOut }}",
        "wattage": "{{ it.wattage }}",
        "brand": "{{ it.brand or '-' }}",
    }
    return mapping.get(key, "{{ it." + key + " or '-' }}")


def _safe_tpl(val: Any, default: str) -> str:
    """Preserves Jinja2 {{ }} / {% %} expressions and line breaks while stripping <script>."""
    raw = default if val is None else str(val)
    raw = raw.replace("<script", "&lt;script").replace("</script", "&lt;/script")
    return raw.replace("\n", "<br/>")


def _render_block_html(blk: Dict[str, Any]) -> str:
    btype = blk.get("type")
    align = blk.get("align", "left")

    if btype == "header_title":
        sz = float(blk.get("titleSizePt") or 20)
        title_color = blk.get("titleColor") or "{{ s.accent_color }}"
        title_tpl = _safe_tpl(blk.get("titleTemplate"), "{{ InvoiceTitle }}")
        subtitle_tpl = _safe_tpl(blk.get("subtitleTemplate"), "Project - {{ OrderName }}")
        default_meta = "Date: {{ ReportDate }}{% if DocumentNumber %} | Ref: {{ DocumentNumber }}{% endif %}"
        meta_tpl = _safe_tpl(blk.get("metaTemplate"), default_meta)
        show_ref = blk.get("showDocRef", True)
        if blk.get("metaTemplate") is None and not show_ref:
            meta_tpl = "Date: {{ ReportDate }}"
        return f"""
        <div style="text-align: {align};">
          <h1 class="doc-title" style="font-size: {sz}pt; color: {title_color};">{title_tpl}</h1>
          {f'<div class="doc-subtitle">{subtitle_tpl}</div>' if subtitle_tpl else ''}
          {f'<div class="doc-meta">{meta_tpl}</div>' if meta_tpl else ''}
        </div>
        """

    if btype == "logo":
        mh = float(blk.get("maxHeightPt") or 54)
        return f"""
        {{% if s.show_logo and logo_data_uri %}}
        <div style="text-align: {align};">
          <img src="{{{{ logo_data_uri }}}}" alt="ONE:ONE" style="max-height: {mh}pt; max-width: 100%; object-fit: contain;" />
        </div>
        {{% endif %}}
        """

    if btype == "rep_bar":
        bg = blk.get("bgColor") or "#f8fafc"
        fsize = float(blk.get("fontSizePt") or 8.5)
        bstyle = blk.get("borderStyle") or "top-bottom"
        border_css = (
            "border-top: 1pt solid {{ s.accent_color }}; border-bottom: 1pt solid {{ s.accent_color }};"
            if bstyle == "top-bottom"
            else "border: 0.8pt solid {{ s.accent_color }}; border-radius: 3pt;"
            if bstyle == "box"
            else ""
        )
        left_tpl = _safe_tpl(blk.get("leftTemplate"), "<strong>One to One Rep:</strong> {{ OneOneRep }}")
        center_tpl = _safe_tpl(blk.get("centerTemplate"), "<strong>Mobile:</strong> {{ PmPhone }}")
        right_tpl = _safe_tpl(blk.get("rightTemplate"), "<strong>Email:</strong> {{ PmEmail }}")
        layout = blk.get("layout", "horizontal")
        if layout == "stacked":
            return f"""
            {{% if s.show_rep_bar %}}
            <div style="{border_css} background: {bg}; padding: 5pt 8pt; font-size: {fsize}pt; line-height: 1.45;">
              <div>{left_tpl}</div>
              <div>{center_tpl} &nbsp;|&nbsp; {right_tpl}</div>
            </div>
            {{% endif %}}
            """
        return f"""
        {{% if s.show_rep_bar %}}
        <div style="display: flex; justify-content: space-between; gap: 10pt; {border_css} background: {bg}; padding: 5pt 7pt; font-size: {fsize}pt;">
          <span>{left_tpl}</span>
          <span>{center_tpl}</span>
          <span>{right_tpl}</span>
        </div>
        {{% endif %}}
        """

    if btype == "client_box":
        bordered = blk.get("bordered", True)
        fsize = float(blk.get("fontSizePt") or 8.5)
        border_css = "border: 0.6pt solid #cbd5e1; border-radius: 3pt; padding: 6pt 8pt; background: #ffffff;" if bordered else "padding: 2pt 0;"
        custom_body = blk.get("bodyTemplate")
        if custom_body is not None:
            rendered_body = _safe_tpl(custom_body, "")
            return f"""
            {{% if s.show_client_block %}}
            <div style="{border_css} font-size: {fsize}pt; text-align: {align}; line-height: 1.45;">{rendered_body}</div>
            {{% endif %}}
            """
        return f"""
        {{% if s.show_client_block and (ClientCompany or ClientContact or DeliveryAddress) %}}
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
        {{% endif %}}
        """

    if btype == "items_table":
        grouping = blk.get("grouping") or "floor_area"
        cols = blk.get("columns") or [{"key": "area", "label": "Area", "widthPct": 76, "align": "left"}, {"key": "total", "label": "Total", "widthPct": 24, "align": "right"}]
        h_bg = blk.get("headerBg") or "{{ s.accent_color }}"
        h_tx = blk.get("headerText") or "#ffffff"
        pad = float(blk.get("cellPaddingPt") or 5)
        bstyle = blk.get("borderStyle") or "grid"
        zebra = bool(blk.get("zebra", False))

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
        for c in cols:
            w = c.get("widthPct")
            w_css = f"width: {w}%;" if w else ""
            calign = c.get("align", "left")
            label_esc = html_lib.escape(str(c.get("label") or c.get("key") or ""))
            ths.append(
                f'<th style="background: {h_bg}; color: {h_tx}; text-align: {calign}; padding: {pad}pt 7pt; {w_css} border: 0.6pt solid {h_bg}; font-size: 8.5pt;">{label_esc}</th>'
            )
            expr = _cell_expr_for_col(str(c.get("key") or "description"), grouping)
            tds.append(
                f'<td style="text-align: {calign}; padding: {pad}pt 7pt; {td_border} vertical-align: top;">{expr}</td>'
            )
        th_row = "".join(ths)
        td_row = "".join(tds)
        colspan = max(1, len(cols) - 1)
        last_align = cols[-1].get("align", "right") if cols else "right"

        if grouping == "floor_area":
            return f"""
            {{% for floor in floors %}}
            <div class="floor-block">
              <div class="floor-heading">{{{{ floor.name }}}}</div>
              <table class="dyn-grid" style="width: 100%; border-collapse: collapse; margin-bottom: 6pt;">
                <thead><tr>{th_row}</tr></thead>
                <tbody>
                  {{% for area in floor.areas %}}
                  <tr style="{{% if loop.index is even %}}{zebra_css}{{% endif %}}">{td_row}</tr>
                  {{% endfor %}}
                  <tr class="subtotal-row">
                    <td colspan="{colspan}" style="padding: {pad}pt 7pt;">{{{{ floor.name }}}} Subtotal:</td>
                    <td style="text-align: {last_align}; padding: {pad}pt 7pt;">{{{{ floor.subtotal }}}}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            {{% endfor %}}
            """
        if grouping == "floor_items":
            return f"""
            {{% for floor in floors %}}
            <div class="floor-block">
              <div class="floor-heading">{{{{ floor.name }}}}</div>
              <table class="dyn-grid" style="width: 100%; border-collapse: collapse; margin-bottom: 6pt;">
                <thead><tr>{th_row}</tr></thead>
                <tbody>
                  {{% for area in floor.areas %}}
                    {{% for it in area.items %}}
                    <tr style="{{% if loop.index is even %}}{zebra_css}{{% endif %}}">{td_row}</tr>
                    {{% endfor %}}
                  {{% endfor %}}
                  <tr class="subtotal-row">
                    <td colspan="{colspan}" style="padding: {pad}pt 7pt;">{{{{ floor.name }}}} Subtotal:</td>
                    <td style="text-align: {last_align}; padding: {pad}pt 7pt;">{{{{ floor.subtotal }}}}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            {{% endfor %}}
            """
        return f"""
        <table class="dyn-grid" style="width: 100%; border-collapse: collapse; margin-bottom: 6pt;">
          <thead><tr>{th_row}</tr></thead>
          <tbody>
            {{% for it in items %}}
            <tr style="{{% if loop.index is even %}}{zebra_css}{{% endif %}}">{td_row}</tr>
            {{% endfor %}}
          </tbody>
        </table>
        """

    if btype == "totals_box":
        wpct = float(blk.get("widthPct") or 100)
        fsize = float(blk.get("fontSizePt") or 9)
        margin_auto = "margin-left: auto;" if align == "right" and wpct < 100 else ""
        sub_lbl = _safe_tpl(blk.get("subtotalLabel"), "ORDER VALUE (Excl. VAT) :")
        disc_lbl = _safe_tpl(blk.get("discountLabel"), "DISCOUNT ({{ DiscountPercent }}) :")
        vat_lbl = _safe_tpl(blk.get("vatLabel"), "VAT ({{ VatPercent }}) :")
        tot_lbl = _safe_tpl(blk.get("totalLabel"), "TOTAL VALUE (Incl. VAT) :")
        dep_lbl = _safe_tpl(blk.get("depositLabel"), "DEPOSIT INCL VAT ({{ DepositPercent }}) :")
        return f"""
        <div style="width: {wpct}%; {margin_auto}">
          <table class="totals" style="font-size: {fsize}pt;">
            <tr><td>{sub_lbl}</td><td class="val">{{{{ Subtotal }}}}</td></tr>
            {{% if s.show_discount_row and DiscountNum != 0 %}}
            <tr class="hl"><td>{disc_lbl}</td><td class="val">{{{{ DiscountAmount }}}}</td></tr>
            {{% endif %}}
            {{% if s.show_vat_breakdown %}}
            <tr><td>{vat_lbl}</td><td class="val">{{{{ VatAmount }}}}</td></tr>
            {{% endif %}}
            <tr class="grand"><td>{tot_lbl}</td><td class="val">{{{{ TotalRetail }}}}</td></tr>
            {{% if s.show_deposit_row %}}
            <tr class="hl"><td>{dep_lbl}</td><td class="val">{{{{ DepositAmount }}}}</td></tr>
            {{% endif %}}
          </table>
        </div>
        """

    if btype == "terms_box":
        return """
        {% if s.terms_notice %}
        <div class="terms-box">{{ s.terms_notice }}</div>
        {% endif %}
        """

    if btype == "notes_block":
        return """
        {% if s.delivery_note_red or s.led_note_red %}
        <div class="notes-red">
          {% if s.delivery_note_red %}<div>{{ s.delivery_note_red }}</div>{% endif %}
          {% if s.led_note_red %}<div>{{ s.led_note_red }}</div>{% endif %}
        </div>
        {% endif %}
        """

    if btype == "banking_footer":
        return """
        {% if s.show_banking_details %}
        <div class="banking-box">
          <div><strong>{{ s.banking_line }}</strong></div>
          <div>{{ s.banking_verify_note }}</div>
          <div>{{ s.eta_note }}</div>
          <div style="margin-top: 4pt;">{{ s.address_line }}</div>
          <div>{{ s.vat_reg_line }}</div>
        </div>
        {% endif %}
        """

    if btype == "custom_text":
        title = _safe_tpl(blk.get("title"), "")
        body = _safe_tpl(blk.get("body"), "")
        fsize = float(blk.get("fontSizePt") or 8.5)
        tx_color = blk.get("textColor") or "#0f172a"
        bg_color = blk.get("bgColor") or "#f8fafc"
        bordered = blk.get("bordered", True)
        border_css = f"border: 0.6pt solid #cbd5e1; border-radius: 3pt; padding: 7pt 9pt; background: {bg_color};" if bordered else "padding: 3pt 0;"
        title_html = f'<div style="font-weight: 700; margin-bottom: 3pt; color: {{{{ s.accent_color }}}};">{title}</div>' if title else ""
        return f"""
        <div style="{border_css} text-align: {align}; font-size: {fsize}pt; color: {tx_color}; line-height: 1.45;">
          {title_html}
          <div>{body}</div>
        </div>
        """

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
        blocks = row.get("blocks") or []

        col_divs: List[str] = []
        for ci in range(cols_count):
            w = widths[ci] if ci < len(widths) else (100 // cols_count)
            col_blocks = [b for b in blocks if int(b.get("col") or 0) == ci]
            inner = "\n".join(_render_block_html(b) for b in col_blocks)
            col_divs.append(f'<div style="width: {w}%; box-sizing: border-box;">{inner}</div>')

        row_inner = "\n".join(col_divs)
        if cols_count == 1:
            rows_html.append(f'<div style="margin-bottom: {mb}pt; {avoid_css}">{row_inner}</div>')
        else:
            rows_html.append(
                f'<div style="display: flex; gap: 12pt; align-items: flex-start; margin-bottom: {mb}pt; {avoid_css}">{row_inner}</div>'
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
.floor-heading {{ font-size: 10pt; font-weight: 700; color: {{{{ s.accent_color }}}}; padding: 4pt 0 3pt 0; text-transform: uppercase; letter-spacing: 0.03em; }}
table.dyn-grid thead {{ display: table-header-group; }}
table.dyn-grid tr.subtotal-row td {{ font-weight: 700; background: #f8fafc; border-top: 0.8pt solid #94a3b8; border-bottom: 0.8pt solid {{{{ s.accent_color }}}}; }}
.badge-tbc {{ display: inline-block; font-size: 7pt; font-weight: 700; padding: 1pt 4pt; border-radius: 2pt; background: #fef3c7; color: #92400e; border: 0.5pt solid #f59e0b; margin-left: 4pt; }}
.badge-others {{ display: inline-block; font-size: 7pt; font-weight: 700; padding: 1pt 4pt; border-radius: 2pt; background: #e0f2fe; color: #075985; border: 0.5pt solid #38bdf8; margin-left: 4pt; }}
table.totals {{ width: 100%; border-collapse: collapse; border: 0.8pt solid {{{{ s.accent_color }}}}; }}
table.totals td {{ padding: 5pt 8pt; border-bottom: 0.5pt solid #e2e8f0; font-size: 9pt; }}
table.totals td.val {{ text-align: right; font-weight: 700; width: 130pt; font-variant-numeric: tabular-nums; }}
table.totals tr.hl td {{ color: {{{{ s.highlight_color }}}}; font-weight: 700; }}
table.totals tr.grand td {{ background: {{{{ s.accent_color }}}}; color: #ffffff; font-weight: 700; font-size: 10pt; padding: 6pt 8pt; }}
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
