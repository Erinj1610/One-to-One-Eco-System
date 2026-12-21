from fastapi import APIRouter, Request, HTTPException, UploadFile, File, Depends, Response, Body
from fastapi.responses import FileResponse, JSONResponse
import os
import shutil
from database.cloud_sql import get_db
from sqlalchemy import or_, and_, desc, func
from sqlalchemy.orm import Session
from models.orm_models import TemplateConfig

router = APIRouter()

# Base path for all system templates (Deployment Trigger Comment)
TEMPLATES_BASE_DIR = os.path.join(os.path.dirname(__file__), '..', 'templates')

def get_template_path(doc_type: str):
    return os.path.abspath(os.path.join(TEMPLATES_BASE_DIR, doc_type, 'template.docx'))

@router.get("/templates/{doc_type}/download")
async def download_template(doc_type: str, db: Session = Depends(get_db)):
    """
    Downloads the current .docx template for the specified document type.
    First checks the database. If not found, falls back to the filesystem.
    If filesystem doesn't exist, it auto-initializes it with a starter template from DESIGN_FEE_PROPOSAL.
    """
    # 1. Check database first
    config = db.query(TemplateConfig).filter(TemplateConfig.template_key == doc_type).first()
    if config and config.docx_binary:
        binary_data = bytes(config.docx_binary)
        if binary_data.startswith(b"UEsDBB") or binary_data.startswith(b"UEsDBQ"):
            import base64
            try:
                binary_data = base64.b64decode(binary_data)
            except Exception:
                pass
        return Response(
            content=binary_data,
            media_type='application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            headers={"Content-Disposition": f"attachment; filename={doc_type.lower()}_template.docx"}
        )

    # 2. Fall back to local file
    path = get_template_path(doc_type)
    if not os.path.exists(path):
        starter_path = get_template_path("DESIGN_FEE_PROPOSAL")
        if os.path.exists(starter_path):
            os.makedirs(os.path.dirname(path), exist_ok=True)
            shutil.copyfile(starter_path, path)
            print(f"DEBUG: Auto-initialized template for {doc_type} from DESIGN_FEE_PROPOSAL")
        else:
            raise HTTPException(status_code=404, detail=f"Template for {doc_type} not found and starter template is missing")
    
    return FileResponse(
        path, 
        media_type='application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        filename=f"{doc_type.lower()}_template.docx"
    )

@router.get("/templates/{doc_type}/xlsx/download")
async def download_xlsx_template(doc_type: str, db: Session = Depends(get_db)):
    """
    Downloads the current .xlsx template for the specified document type.
    First checks the database. If not found, falls back to the filesystem.
    """
    # 1. Check database first
    config = db.query(TemplateConfig).filter(TemplateConfig.template_key == doc_type).first()
    if config and config.xlsx_binary:
        binary_data = bytes(config.xlsx_binary)
        if binary_data.startswith(b"UEsDBB") or binary_data.startswith(b"UEsDBQ"):
            import base64
            try:
                binary_data = base64.b64decode(binary_data)
            except Exception:
                pass
        return Response(
            content=binary_data,
            media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            headers={"Content-Disposition": f"attachment; filename={doc_type.lower()}_template.xlsx"}
        )

    # 2. Fall back to local file
    path = os.path.abspath(os.path.join(TEMPLATES_BASE_DIR, doc_type, 'template.xlsx'))
    if not os.path.exists(path):
        # Auto-create a default Excel layout structure if it doesn't exist on disk
        import openpyxl
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Template Definition"
        
        ws['A1'] = "CLIENT / CUSTOMER: {{CLIENT_COMPANY}}"
        ws['A2'] = "PROJECT NAME: {{PROJECT_NAME}}"
        ws['A3'] = "DOCUMENT REFERENCE: {{DOCUMENT_NUMBER}}"
        ws['A4'] = "DATE: {{DATE}}"
        
        ws['A6'] = "{{#each items}}"
        ws['A7'] = "{{index}}"
        ws['B7'] = "{{type}}"
        ws['C7'] = "{{description}}"
        ws['D7'] = "{{qty}}"
        ws['E7'] = "{{unitCost}}"
        ws['F7'] = "{{retail}}"
        ws['G7'] = "{{totalRetail}}"
        ws['H7'] = "{{stockStatus}}"
        ws['A8'] = "{{/each}}"
        
        ws['F10'] = "Subtotal:"
        ws['G10'] = "{{SUBTOTAL}}"
        ws['F11'] = "Discount Amount:"
        ws['G11'] = "{{DISCOUNT_AMOUNT}}"
        ws['F12'] = "VAT (15%):"
        ws['G12'] = "{{VAT_AMOUNT}}"
        ws['F13'] = "Grand Total:"
        ws['G13'] = "{{TOTAL_RETAIL}}"
        
        os.makedirs(os.path.dirname(path), exist_ok=True)
        wb.save(path)
        print(f"DEBUG: Auto-initialized Excel template on disk for {doc_type}")
    
    return FileResponse(
        path, 
        media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        filename=f"{doc_type.lower()}_template.xlsx"
    )

@router.post("/templates/master_excel/upload")
async def upload_master_excel_template(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """
    Uploads the single Master Excel Workbook (.xlsx) containing all document tabs.
    Stores directly in PostgreSQL DB so live deployment always uses the uploaded master template.
    """
    if not file.filename.lower().endswith('.xlsx'):
        raise HTTPException(status_code=400, detail="Only .xlsx files are allowed for Master Workbook")
    
    contents = await file.read()
    
    config = db.query(TemplateConfig).filter(TemplateConfig.template_key == "MASTER_EXCEL").first()
    if config:
        config.xlsx_binary = contents
    else:
        config = TemplateConfig(template_key="MASTER_EXCEL", xlsx_binary=contents, config_json={})
        db.add(config)
    
    db.commit()
    return {"message": "Master Excel Workbook uploaded successfully to database"}

@router.post("/templates/master_google_sheet/url")
async def save_master_google_sheet_url(request: Request, db: Session = Depends(get_db)):
    """
    Saves live Master Google Sheet URLs (supports template_key: MASTER_DESIGN_FEE_SHEET, MASTER_ORDERS_SHEET, MASTER_GOOGLE_SHEET).
    """
    data = await request.json()
    url = data.get("url", "").strip()
    key = data.get("key", "MASTER_GOOGLE_SHEET").strip()
    
    config = db.query(TemplateConfig).filter(TemplateConfig.template_key == key).first()
    if config:
        cfg = config.config_json or {}
        cfg["url"] = url
        config.config_json = cfg
    else:
        config = TemplateConfig(template_key=key, config_json={"url": url})
        db.add(config)
    db.commit()
    return {"message": f"Master Google Sheet URL saved for {key}", "key": key, "url": url}

@router.get("/templates/master_google_sheet/url")
async def get_master_google_sheet_url(key: str = "MASTER_GOOGLE_SHEET", db: Session = Depends(get_db)):
    """
    Gets saved Master Google Sheet Spreadsheet URLs by key.
    """
    config = db.query(TemplateConfig).filter(TemplateConfig.template_key == key).first()
    url = (config.config_json or {}).get("url", "") if config else ""
    return {"key": key, "url": url}

@router.post("/templates/{doc_type}/xlsx/upload")
async def upload_xlsx_template(doc_type: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    """
    Uploads a new .xlsx template for a specific document type and stores it in the database across all alias keys.
    """
    if not file.filename.lower().endswith('.xlsx'):
        raise HTTPException(status_code=400, detail="Only .xlsx files are allowed")
    
    contents = await file.read()
    
    alias_keys = [doc_type, doc_type.upper(), doc_type.lower()]
    if doc_type.lower() in ['boq_doc', 'boq']:
        alias_keys.extend(['boq_doc', 'BOQ', 'boq'])
    elif doc_type.lower() in ['schedule', 'lighting_schedule', 'lighting schedule']:
        alias_keys.extend(['schedule', 'SCHEDULE', 'LIGHTING_SCHEDULE'])
    elif doc_type.lower() in ['quote', 'quotation']:
        alias_keys.extend(['quote', 'QUOTATION', 'QUOTE'])
    alias_keys = list(dict.fromkeys(alias_keys))

    for k in alias_keys:
        config = db.query(TemplateConfig).filter(TemplateConfig.template_key == k).first()
        if config:
            config.xlsx_binary = contents
        else:
            config = TemplateConfig(template_key=k, xlsx_binary=contents, config_json={})
            db.add(config)
    
    db.commit()
    return {"message": f"Excel Template for {doc_type} uploaded successfully to database"}

@router.post("/templates/{doc_type}/upload")
async def upload_template(doc_type: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    """
    Uploads a new .docx template for a specific document type and stores it in the database.
    """
    if not file.filename.lower().endswith('.docx'):
        raise HTTPException(status_code=400, detail="Only .docx files are allowed")
    
    contents = await file.read()
    
    config = db.query(TemplateConfig).filter(TemplateConfig.template_key == doc_type).first()
    if config:
        config.docx_binary = contents
    else:
        config = TemplateConfig(template_key=doc_type, docx_binary=contents, config_json={})
        db.add(config)
    
    db.commit()
    return {"message": f"Template for {doc_type} uploaded successfully to database"}

# --- TEMPLATE CONFIGURATION ENDPOINTS (NO-CODE) ---

@router.get("/configs/{template_key}")
async def get_template_config(template_key: str, db: Session = Depends(get_db)):
    """
    Returns the visual/text configuration for a specific template.
    """
    config = db.query(TemplateConfig).filter(TemplateConfig.template_key == template_key).first()
    if not config:
        # Provide clean, professional defaults if nothing exists
        return {
            "template_key": template_key,
            "config_json": {
                "company_name": "ONE TO ONE LIGHTING",
                "tagline": "Premium Lighting Design & Solutions",
                "address": "123 Solar Street, Cape Town, 8001",
                "contact": "+27 21 000 0000 | hello@onetoone.co.za",
                "terms": "1. This proposal is valid for 30 days from date of issue.\n2. 50% deposit is required before concept design begins.\n3. All designs remain the property of One to One Lighting until full payment.",
                "footer": "One to One Lighting Design | Confidential Proposal",
                "color_theme": "#10b981"
            }
        }
    return {
        "id": config.id,
        "template_key": config.template_key,
        "config_json": config.config_json,
        "html_content": config.html_content
    }

@router.post("/configs/{template_key}")
async def save_template_config(template_key: str, request: Request, db: Session = Depends(get_db)):
    """
    Saves visual/text configuration for a specific template.
    """
    data = await request.json()
    config = db.query(TemplateConfig).filter(TemplateConfig.template_key == template_key).first()
    
    if config:
        config.config_json = data
    else:
        config = TemplateConfig(template_key=template_key, config_json=data)
        db.add(config)
    
    db.commit()
    return {"message": "Design settings saved successfully"}

@router.get("/templates/{doc_type}/html")
async def get_template_html(doc_type: str, db: Session = Depends(get_db)):
    """
    Returns the visually designed HTML template content for a document type.
    """
    config = db.query(TemplateConfig).filter(TemplateConfig.template_key == doc_type).first()
    if not config or not config.html_content:
        return {"html": ""}
    return {"html": config.html_content}

@router.post("/templates/{doc_type}/html")
async def save_template_html(doc_type: str, request: Request, db: Session = Depends(get_db)):
    """
    Saves the visually designed HTML template content for a document type.
    """
    data = await request.json()
    html_val = data.get("html")
    config = db.query(TemplateConfig).filter(TemplateConfig.template_key == doc_type).first()
    
    if config:
        config.html_content = html_val
    else:
        config = TemplateConfig(template_key=doc_type, html_content=html_val, config_json={})
        db.add(config)
        
    db.commit()
    return {"message": "Visual HTML template saved successfully"}


@router.get("/templates/{doc_type}/metadata")
async def get_template_metadata(doc_type: str, db: Session = Depends(get_db)):
    """
    Returns metadata about specified template.
    """
    # 1. Check database first
    config = db.query(TemplateConfig).filter(TemplateConfig.template_key == doc_type).first()
    if config and config.docx_binary:
        binary_data = bytes(config.docx_binary)
        if binary_data.startswith(b"UEsDBB") or binary_data.startswith(b"UEsDBQ"):
            import base64
            try:
                binary_data = base64.b64decode(binary_data)
            except Exception:
                pass
        return {
            "exists": True,
            "size": len(binary_data),
            "last_modified": None
        }
        
    # 2. Fall back to local file
    path = get_template_path(doc_type)
    if not os.path.exists(path):
        return {"exists": False}
    
    stats = os.stat(path)
    return {
        "exists": True,
        "size": stats.st_size,
        "last_modified": stats.st_mtime
    }


import tempfile
from fastapi import Body

JASPER_DOC_MAP = {
    "quote": "one_to_one_quotation",
    "quotation": "one_to_one_quotation",
    "boq": "one_to_one_boq",
    "boq_doc": "one_to_one_boq",
    "summary": "one_to_one_summary",
    "summary_doc": "one_to_one_summary",
    "schedule": "one_to_one_lighting_schedule",
    "lighting_schedule": "one_to_one_lighting_schedule",
    "lighting_schedule_doc": "one_to_one_lighting_schedule",
    "invoice": "one_to_one_tax_invoice",
    "tax_invoice": "one_to_one_tax_invoice",
    "tax_invoice_doc": "one_to_one_tax_invoice",
    "tax_invoice_(full)": "one_to_one_tax_invoice",
    "deposit_invoice": "one_to_one_tax_invoice",
    "balance_invoice": "one_to_one_tax_invoice",
    "pro_forma_invoice": "one_to_one_tax_invoice",
    "pro-forma_invoice": "one_to_one_tax_invoice",
    "statement": "one_to_one_progress_report",
    "progress_statement": "one_to_one_progress_report",
    "progress_report": "one_to_one_progress_report"
}

def render_jasper_document_for_order(doc_type: str, data: dict):
    norm_key = doc_type.lower().strip()
    template_name = JASPER_DOC_MAP.get(norm_key)
    if not template_name:
        return None

    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    possible_paths = [
        os.path.join(base_dir, "jasper_templates", f"{template_name}.jrxml"),
        os.path.join(os.path.dirname(base_dir), "jasper_templates", f"{template_name}.jrxml"),
        os.path.join("backend", "jasper_templates", f"{template_name}.jrxml"),
        os.path.join("jasper_templates", f"{template_name}.jrxml"),
        f"{template_name}.jrxml"
    ]
    template_path = None
    for p in possible_paths:
        if os.path.exists(p):
            template_path = p
            break

    if not template_path:
        return None

    try:
        with open(template_path, "r", encoding="utf-8") as f:
            template_xml = f.read()

        inv_title = "Tax Invoice"
        if "deposit" in norm_key:
            inv_title = "Deposit Invoice"
        elif "balance" in norm_key:
            inv_title = "Balance Invoice"
        elif "pro" in norm_key:
            inv_title = "Pro-Forma Invoice"

        # Resolve logo path reliably across environments
        logo_candidates = [
            os.path.join(base_dir, "assets", "onetoone_logo.jpg"),
            os.path.join(base_dir, "backend", "assets", "onetoone_logo.jpg"),
            os.path.join(os.path.dirname(base_dir), "backend", "assets", "onetoone_logo.jpg"),
            "backend/assets/onetoone_logo.jpg",
            "assets/onetoone_logo.jpg"
        ]
        resolved_logo_path = "backend/assets/onetoone_logo.jpg"
        for lc in logo_candidates:
            if os.path.exists(lc):
                resolved_logo_path = lc
                break

        params = {
            "OrderName": str(data.get("ORDER_NAME") or data.get("PROJECT_NAME") or "Order"),
            "ProjectName": str(data.get("PROJECT_NAME") or data.get("ORDER_NAME") or "Project"),
            "ReportDate": str(data.get("DATE") or "Today"),
            "OneOneRep": str(data.get("ONEONE_REP") or "Martin Doller"),
            "PmPhone": str(data.get("PM_PHONE") or "087 711 0660"),
            "PmEmail": str(data.get("PM_EMAIL") or "info@onetoone.co.za"),
            "ClientCompany": str(data.get("CLIENT_COMPANY") or ""),
            "ClientContact": str(data.get("CLIENT_CONTACT_PERSON") or data.get("CLIENT_NAME") or ""),
            "ClientPhone": str(data.get("CLIENT_PHONE") or ""),
            "ClientEmail": str(data.get("CLIENT_EMAIL") or ""),
            "DeliveryAddress": str(data.get("DELIVERY_ADDRESS") or "Site Address"),
            "BillingDetails": str(data.get("BILLING_DETAILS") or "VAT: 4590312965\nReg: 2022/863083/07"),
            "Subtotal": str(data.get("SUBTOTAL") or "R 0.00"),
            "DiscountPercent": str(data.get("DISCOUNT_PERCENT") or "0%"),
            "DiscountAmount": str(data.get("DISCOUNT_AMOUNT") or "R 0.00"),
            "VatPercent": str(data.get("VAT_PERCENT") or "15%"),
            "VatAmount": str(data.get("VAT_AMOUNT") or "R 0.00"),
            "TotalRetail": str(data.get("TOTAL_RETAIL") or "R 0.00"),
            "DepositAmount": str(data.get("DEPOSIT") or "R 0.00"),
            "TotalPaid": str(data.get("TOTAL_PAID") or "R 0.00"),
            "BalanceOutstanding": str(data.get("BALANCE_OUTSTANDING") or "R 0.00"),
            "InvoiceTitle": inv_title,
            "InvoiceNumber": str(data.get("DOCUMENT_NUMBER") or data.get("ORDER_NUMBER") or data.get("ORDER_ID") or ""),
            "TotalEstimatedWattage": str(data.get("TOTAL_WATTAGE") or "0W"),
            "LogoPath": resolved_logo_path
        }

        raw_items = data.get("items") or []
        items_data = []

        if template_name == "one_to_one_quotation":
            floors = {}
            for it in raw_items:
                fl = str(it.get("floor") or "General").strip()
                ar = str(it.get("area") or "All Areas").strip()
                try:
                    tot = float(it.get("totalRetail") or it.get("total_price") or it.get("total") or 0)
                except Exception:
                    tot = 0.0
                if fl not in floors:
                    floors[fl] = {}
                floors[fl][ar] = floors[fl].get(ar, 0.0) + tot

            for fl, areas in floors.items():
                fl_tot = sum(areas.values())
                for ar, ar_tot in areas.items():
                    items_data.append({
                        "floor": fl,
                        "area": ar,
                        "totalRetail": f"R {ar_tot:,.2f}",
                        "floorSubtotal": f"R {fl_tot:,.2f}"
                    })
            if not items_data:
                items_data.append({
                    "floor": "General",
                    "area": "Whole Order",
                    "totalRetail": str(data.get("TOTAL_RETAIL") or "R 0.00"),
                    "floorSubtotal": str(data.get("TOTAL_RETAIL") or "R 0.00")
                })
        else:
            for it in raw_items:
                r_val = it.get("retail") or it.get("unit_price") or 0
                tot_val = it.get("totalRetail") or it.get("total_price") or 0
                try:
                    r_num = float(r_val)
                except Exception:
                    r_num = 0.0
                try:
                    tot_num = float(tot_val)
                except Exception:
                    tot_num = 0.0

                is_cred = bool(it.get("isCredit") or r_num < 0 or tot_num < 0)

                items_data.append({
                    "qty": str(it.get("quantity") or it.get("qty") or "1"),
                    "oneOneCode": str(it.get("oneOneCode") or it.get("make_code") or it.get("code") or ""),
                    "planCode": str(it.get("planCode") or it.get("type") or it.get("plan_code") or ""),
                    "description": str(it.get("description") or ""),
                    "floor": str(it.get("floor") or "General"),
                    "area": str(it.get("area") or "All"),
                    "material": str(it.get("material") or it.get("colour") or ""),
                    "eta": str(it.get("eta") or it.get("lead_time") or ""),
                    "itemClass": str(it.get("class") or it.get("itemClass") or "Standard"),
                    "retail": f"R {abs(r_num):,.2f}" if is_cred else f"R {r_num:,.2f}",
                    "totalRetail": f"-R {abs(tot_num):,.2f}" if is_cred else f"R {tot_num:,.2f}",
                    "isCredit": is_cred,
                    "cutOut": str(it.get("cut_out") or it.get("cutOut") or "-"),
                    "dimming": str(it.get("dimming") or "-"),
                    "lightSource": str(it.get("light_source") or it.get("lightSource") or "-"),
                    "wattage": str(it.get("wattage") or "-"),
                    "driverInfo": str(it.get("driver_information") or it.get("driverInfo") or "-"),
                    "wireInfo": str(it.get("wire_information") or it.get("wireInfo") or "-"),
                    "redList": str(it.get("red_list") or it.get("redList") or ""),
                    "qrCodeLink": str(it.get("qr_code") or it.get("qrCodeLink") or "")
                })

        from services.jasper_engine import compile_and_render_jasper_report
        fd, temp_pdf = tempfile.mkstemp(suffix=".pdf")
        os.close(fd)
        
        pdf_path = compile_and_render_jasper_report(
            jrxml_path=template_path,
            data=items_data,
            parameters=params,
            output_pdf_path=temp_pdf
        )
        if pdf_path and os.path.exists(pdf_path):
            return pdf_path
        return None
    except Exception as e:
        print(f"Jasper exception for {doc_type}: {e}", flush=True)
        return None

@router.get("/debug-jasper/{doc_type}")
def debug_jasper(doc_type: str):
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    template_name = JASPER_DOC_MAP.get(doc_type.lower().strip())
    possible_paths = [
        os.path.join(base_dir, "jasper_templates", f"{template_name}.jrxml") if template_name else "",
        os.path.join(os.path.dirname(base_dir), "jasper_templates", f"{template_name}.jrxml") if template_name else "",
        os.path.join("backend", "jasper_templates", f"{template_name}.jrxml") if template_name else "",
        os.path.join("jasper_templates", f"{template_name}.jrxml") if template_name else "",
        f"{template_name}.jrxml" if template_name else ""
    ]
    resolved_path = None
    for p in possible_paths:
        if p and os.path.exists(p):
            resolved_path = p
            break

    pyreportjasper_installed = False
    pyreportjasper_error = None
    try:
        import pyreportjasper
        pyreportjasper_installed = True
    except Exception as e:
        pyreportjasper_error = str(e)

    sample_render_error = None
    rendered_output_pdf = None
    if resolved_path and pyreportjasper_installed:
        try:
            from services.jasper_engine import compile_and_render_jasper_report
            fd, temp_pdf = tempfile.mkstemp(suffix=".pdf")
            os.close(fd)
            out_pdf = compile_and_render_jasper_report(
                jrxml_path=resolved_path,
                data=[{"qty": 1, "description": "Test Item", "isCredit": False}],
                parameters={"ProjectName": "Test", "OrderName": "Test Order", "LogoPath": (os.path.join(base_dir, "assets", "onetoone_logo.jpg") if os.path.exists(os.path.join(base_dir, "assets", "onetoone_logo.jpg")) else "backend/assets/onetoone_logo.jpg")},
                output_pdf_path=temp_pdf
            )
            rendered_output_pdf = out_pdf
        except Exception as e:
            sample_render_error = str(e)

    return {
        "doc_type": doc_type,
        "template_name": template_name,
        "base_dir": base_dir,
        "resolved_path": resolved_path,
        "possible_paths": possible_paths,
        "pyreportjasper_installed": pyreportjasper_installed,
        "pyreportjasper_error": pyreportjasper_error,
        "sample_render_error": sample_render_error,
        "rendered_output_pdf": rendered_output_pdf
    }

# Include split document generation, Drive config & DB clone routes
from routes.admin_generate import router as generate_router
from routes.admin_studio import router as studio_router
router.include_router(generate_router)
router.include_router(studio_router)
