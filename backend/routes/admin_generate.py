from fastapi import APIRouter, Request, HTTPException, UploadFile, File, Depends, Response, Body
from fastapi.responses import FileResponse, JSONResponse
import os
import shutil
from database.cloud_sql import get_db
from sqlalchemy import or_, and_, desc, func
from sqlalchemy.orm import Session
from models.orm_models import TemplateConfig
from routes.admin import (
    TEMPLATES_BASE_DIR,
    get_template_path,
    render_jasper_document_for_order,
)

router = APIRouter()

def _render_studio_pdf_for_doc(doc_type: str, data: dict, db: Session) -> str:
    """Renders a document PDF via Template Studio (WeasyPrint + Jinja2)."""
    from services.weasy_engine import render_weasy_pdf
    from services.weasy_layout_compiler import compile_layout_to_jinja, get_default_layout_for_doc

    norm = (doc_type or "QUOTATION").upper().strip()
    studio_cfg = db.query(TemplateConfig).filter(TemplateConfig.template_key == norm).first()
    studio_json = (studio_cfg.config_json or {}) if studio_cfg else {}

    html_tpl = studio_cfg.html_content if studio_cfg and studio_cfg.html_content else None
    if not html_tpl:
        layout_spec = studio_json.get("layout_spec") or get_default_layout_for_doc(norm)
        html_tpl = compile_layout_to_jinja(layout_spec, norm)

    return render_weasy_pdf(
        html_tpl,
        norm,
        data,
        studio_settings=studio_json.get("studio_settings"),
    )


def _upload_generated_pdf_to_drive(pdf_path: str, doc_type: str, data: dict, db: Session) -> None:
    """Uploads a generated Studio PDF to the order's or design's designated Google Drive subfolder."""
    try:
        import re as _re
        from services.google_drive_service import (
            ensure_order_drive_tree,
            ensure_design_drive_tree,
            get_effective_drive_folder_config,
            vault_upload_with_history,
        )

        dt_upper = (doc_type or "QUOTATION").upper().strip()
        p_name = str(data.get("PROJECT_NAME") or data.get("PROJECT_NAME_LOCATION") or "General Project").strip()
        c_name = str(data.get("CLIENT_NAME") or data.get("COMPANY_NAME") or data.get("CONTACT_PERSON") or "General Clients").strip()

        if "FAULT" in dt_upper:
            from services.google_drive_service import ensure_project_drive_tree
            folders = ensure_project_drive_tree(client_name=c_name, project_name=p_name, db=db)
            if not folders:
                return
            target_folder = next((f for f in folders if "site" in (f.get("name") or "").lower() or "admin" in (f.get("name") or "").lower() or "report" in (f.get("name") or "").lower()), None)
            if not target_folder:
                subs = [f for f in folders if f.get("type") != "project_root"]
                target_folder = subs[-1] if subs else folders[0]
            folder_id = target_folder.get("gdrive_folder_id") or target_folder.get("id")
            if not folder_id or not os.path.exists(pdf_path):
                return
            ref_tag = _re.sub(r'[\\/*?:"<>|]+', "_", str(data.get("DOCUMENT_NUMBER") or p_name or "Fault_Report"))
            filename = f"{ref_tag}_FAULT_REPORT.pdf"
            with open(pdf_path, "rb") as f:
                pdf_bytes = f.read()
            vault_upload_with_history(folder_id, pdf_bytes, filename, "application/pdf")
            print(f"DEBUG: Vaulted {filename} into Project Latest/ (with History) under {target_folder.get('name')} ({folder_id})")
            return

        if "DESIGN" in dt_upper:
            df_ref = str(data.get("FEE_REF") or data.get("DESIGN_REF") or data.get("DOCUMENT_NUMBER") or data.get("ORDER_NUMBER") or "").strip()
            df_name = str(data.get("DESIGN_NAME") or data.get("ORDER_NAME") or "Design Fee").strip()
            if not df_ref:
                return
            folders = ensure_design_drive_tree(
                client_name=c_name,
                project_name=p_name,
                design_ref=df_ref,
                design_name=df_name,
                db=db,
            )
            if not folders:
                return
            target_folder = next((f for f in folders if "proposal" in (f.get("name") or "").lower() or "contract" in (f.get("name") or "").lower()), None)
            if not target_folder:
                subs = [f for f in folders if f.get("type") != "design_root"]
                target_folder = subs[-1] if subs else folders[0]
            folder_id = target_folder.get("gdrive_folder_id") or target_folder.get("id")
            if not folder_id or not os.path.exists(pdf_path):
                return
            safe_df = _re.sub(r'[\\/*?:"<>|]+', "_", df_ref)
            filename = f"{safe_df}_DESIGN_FEE_PROPOSAL.pdf"
            with open(pdf_path, "rb") as f:
                pdf_bytes = f.read()
            vault_upload_with_history(folder_id, pdf_bytes, filename, "application/pdf")
            print(f"DEBUG: Vaulted {filename} into Design Latest/ (with History) under {target_folder.get('name')} ({folder_id})")
            return

        o_num = str(data.get("ORDER_NUMBER") or data.get("PO_NUMBER") or data.get("DOCUMENT_NUMBER") or "").strip()
        if not o_num:
            return
        o_name = str(data.get("ORDER_NAME") or data.get("QUOTE_NAME") or data.get("ORDER_TITLE") or "").strip()
        s_name = str(data.get("SUPPLIER_NAME") or data.get("SUPPLIER") or "").strip()

        folders = ensure_order_drive_tree(
            client_name=c_name,
            project_name=p_name,
            order_identifier=o_num,
            supplier_name=s_name,
            order_name=o_name,
            db=db,
        )
        if not folders:
            return

        cfg = get_effective_drive_folder_config(db)
        routing_matrix = cfg.get("routing_matrix", {})

        target_hint = routing_matrix.get(dt_upper) or routing_matrix.get(dt_upper.replace(" ", "_"))
        if not target_hint:
            if any(k in dt_upper for k in ("INVOICE", "CREDIT", "STATEMENT", "PROFORMA", "DEPOSIT", "BALANCE")):
                target_hint = "04 - Invoices"
            elif any(k in dt_upper for k in ("LOGISTICS", "DELIVERY", "PACKING", "GRN")):
                target_hint = "03 - Logistics"
            elif dt_upper == "PO" or "PURCHASE" in dt_upper:
                target_hint = "02 - Supplier POs"
            else:
                target_hint = "01 - Quotations"

        norm_hint = _re.sub(r"[^a-z0-9]+", "", target_hint.lower())
        target_folder = None
        for f in folders:
            f_norm = _re.sub(r"[^a-z0-9]+", "", (f.get("name") or "").lower())
            if norm_hint and (norm_hint in f_norm or f_norm in norm_hint):
                target_folder = f
                break
        if not target_folder:
            subfolders = [f for f in folders if f.get("type") != "order_root"]
            target_folder = subfolders[0] if subfolders else folders[0]

        folder_id = target_folder.get("gdrive_folder_id") or target_folder.get("id")
        if not folder_id or not os.path.exists(pdf_path):
            return

        safe_o = _re.sub(r'[\\/*?:"<>|]+', "_", o_num)
        filename = f"{safe_o}_{dt_upper}.pdf"
        with open(pdf_path, "rb") as f:
            pdf_bytes = f.read()
        vault_upload_with_history(folder_id, pdf_bytes, filename, "application/pdf")
        print(f"DEBUG: Vaulted {filename} into Latest/ (with History) under {target_folder.get('name')} ({folder_id})")
    except Exception as drive_err:
        print(f"Warning: Failed to upload generated {doc_type} PDF to Google Drive: {drive_err}")


@router.post("/generate/{doc_type}")
def generate_document(doc_type: str, page: int = None, format: str = 'pdf', is_save_action: bool = False, data: dict = Body(...), db: Session = Depends(get_db)):
    """
    Unified Template Studio Document Generator (WeasyPrint PDF + openpyxl XLSX).
    """
    norm = (doc_type or "QUOTATION").upper().strip()
    print(f"DEBUG: Generating {norm} (format={format}, is_save={is_save_action})")

    if format == 'html':
        try:
            from services.weasy_engine import render_weasy_html
            from services.weasy_layout_compiler import compile_layout_to_jinja, get_default_layout_for_doc

            studio_cfg = db.query(TemplateConfig).filter(TemplateConfig.template_key == norm).first()
            studio_json = (studio_cfg.config_json or {}) if studio_cfg else {}
            html_tpl = studio_cfg.html_content if studio_cfg and studio_cfg.html_content else None
            if not html_tpl:
                layout_spec = studio_json.get("layout_spec") or get_default_layout_for_doc(norm)
                html_tpl = compile_layout_to_jinja(layout_spec, norm)
            rendered = render_weasy_html(html_tpl, norm, data, studio_settings=studio_json.get("studio_settings"))
            import re as _re
            rendered_browser = _re.sub(
                r"@font-face\s*\{[^}]*url\(['\"]?file://[^}]*\}\s*",
                "",
                rendered,
            )
            return JSONResponse({"html": rendered_browser}, headers={"X-Engine": "Studio-HTML"})
        except Exception as html_err:
            raise HTTPException(status_code=500, detail=f"Template Studio HTML Preview Error: {html_err}")

    if format == 'xlsx':
        try:
            from services.weasy_engine import render_studio_xlsx
            studio_cfg = db.query(TemplateConfig).filter(TemplateConfig.template_key == norm).first()
            studio_json = (studio_cfg.config_json or {}) if studio_cfg else {}
            xlsx_path = render_studio_xlsx(norm, data, studio_settings=studio_json.get("studio_settings"))
            return FileResponse(
                xlsx_path,
                media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                filename=f"{norm.lower()}.xlsx",
                headers={"X-Engine": "Studio-XLSX"}
            )
        except Exception as xlsx_err:
            raise HTTPException(status_code=500, detail=f"Excel export error: {xlsx_err}")

    try:
        weasy_pdf = _render_studio_pdf_for_doc(norm, data, db)
        if is_save_action:
            _upload_generated_pdf_to_drive(weasy_pdf, norm, data, db)
        return FileResponse(
            weasy_pdf,
            media_type='application/pdf',
            filename=f"Proposal_{norm.lower()}.pdf",
            headers={"X-Engine": "WeasyPrint-Studio"}
        )
    except Exception as weasy_err:
        print(f"ERROR: WeasyPrint Studio failed for {norm}: {weasy_err}")
        raise HTTPException(status_code=500, detail=f"Template Studio PDF Error: {weasy_err}")


@router.post("/generate-batch")
def generate_batch_documents(request_body: dict = Body(...), db: Session = Depends(get_db)):
    """
    Generates multiple document types sequentially and merges them into a single PDF download stream.
    """
    doc_types = request_body.get('doc_types', [])
    data = request_body.get('data', {})
    is_save_action = request_body.get('is_save_action', False)

    if not doc_types:
        raise HTTPException(status_code=400, detail="No document types specified for batch PDF generation.")

    service_account_config = db.query(TemplateConfig).filter(TemplateConfig.template_key == "GOOGLE_SERVICE_ACCOUNT_JSON").first()
    credentials_json = (service_account_config.config_json or {}) if service_account_config else None

    from services.google_doc_engine import merge_google_sheet, get_or_create_folder
    from services.google_drive_service import get_drive_service, get_or_create_root_containers, create_drive_shortcut, get_effective_drive_folder_config
    generated_pdf_paths = []

    # Batch request-level folder cache and canonical order folder resolution
    batch_folder_cache = {}
    pre_resolved_order_folder_id = None

    if is_save_action:
        try:
            drive_svc = get_drive_service()
            projects_root, clients_root = get_or_create_root_containers(drive_svc)
            
            p_name = str(data.get('PROJECT_NAME') or data.get('PROJECT_NAME_LOCATION') or 'Project').strip()
            c_name = str(data.get('CLIENT_NAME') or data.get('COMPANY_NAME') or data.get('CONTACT_PERSON') or 'Clients').strip()
            o_num = str(data.get('ORDER_NUMBER') or data.get('DOCUMENT_NUMBER') or data.get('PO_NUMBER') or 'Order').strip()
            o_name = str(data.get('ORDER_NAME') or data.get('QUOTE_NAME') or data.get('ORDER_TITLE') or '').strip()
            s_name = str(data.get('SUPPLIER_NAME') or data.get('SUPPLIER') or '').strip()

            p_fid = get_or_create_folder(drive_svc, p_name, projects_root['id'], folder_cache=batch_folder_cache)
            if c_name and c_name.lower() != "general clients":
                try:
                    c_fid = get_or_create_folder(drive_svc, c_name, clients_root['id'], folder_cache=batch_folder_cache)
                    create_drive_shortcut(drive_svc, p_name, p_fid, c_fid)
                except Exception:
                    pass

            orders_parent_id = get_or_create_folder(drive_svc, "Orders", p_fid, folder_cache=batch_folder_cache)
            
            cfg = get_effective_drive_folder_config(db)
            pat = cfg.get("order_folder_pattern") or "[ORDER_NUMBER] - [ORDER_NAME]"
            
            res_fold_name = pat
            res_fold_name = res_fold_name.replace("[ORDER_NUMBER]", o_num)
            res_fold_name = res_fold_name.replace("[ORDER_NAME]", o_name or s_name or o_num)
            res_fold_name = res_fold_name.replace("[SUPPLIER]", s_name or o_name)
            res_fold_name = res_fold_name.replace("[PROJECT]", p_name)
            import re
            res_fold_name = re.sub(r'\[[A-Z_]+\]', '', res_fold_name)
            res_fold_name = re.sub(r'\s+-\s*$', '', res_fold_name.strip())
            res_fold_name = re.sub(r'^\s*-\s+', '', res_fold_name.strip())
            final_order_folder_name = res_fold_name if res_fold_name else (f"{o_num} - {s_name}" if s_name else o_num)

            pre_resolved_order_folder_id = get_or_create_folder(drive_svc, final_order_folder_name, orders_parent_id, folder_cache=batch_folder_cache)
        except Exception as pre_err:
            print(f"Notice during batch folder pre-resolution: {pre_err}")

    for dt in doc_types:
        try:
            pdf_p = _render_studio_pdf_for_doc(dt, data, db)
            if pdf_p and os.path.exists(pdf_p):
                if is_save_action:
                    _upload_generated_pdf_to_drive(pdf_p, dt, data, db)
                generated_pdf_paths.append(pdf_p)
        except Exception as err:
            print(f"Error generating {dt} for batch PDF via Template Studio: {err}")

    if not generated_pdf_paths:
        raise HTTPException(status_code=500, detail="Failed to generate any of the selected document PDFs.")

    if len(generated_pdf_paths) == 1:
        return FileResponse(
            generated_pdf_paths[0],
            media_type='application/pdf',
            filename="Combined_Documents.pdf"
        )

    # Merge multiple PDFs into a single file
    try:
        import pypdf
        merger = pypdf.PdfWriter()
    except ImportError:
        try:
            import PyPDF2 as pypdf
            merger = pypdf.PdfMerger()
        except ImportError:
            raise HTTPException(status_code=500, detail="PDF merger library (pypdf) is missing on server.")

    merged_temp = tempfile.NamedTemporaryFile(delete=False, suffix=".pdf")
    merged_path = merged_temp.name
    merged_temp.close()

    try:
        for p in generated_pdf_paths:
            merger.append(p)
        merger.write(merged_path)
        merger.close()

        return FileResponse(
            merged_path,
            media_type='application/pdf',
            filename="Combined_Documents.pdf"
        )
    except Exception as merge_err:
        print(f"Error merging PDFs: {merge_err}")
        # Fallback to returning first PDF
        return FileResponse(
            generated_pdf_paths[0],
            media_type='application/pdf',
            filename="Combined_Documents.pdf"
        )

    # 2. Check if a direct docx template exists (either in DB or on disk)
    from services.docx_engine import merge_docx_template
    
    custom_template_temp_path = None
    temp_dir = None
    docx_template_path = None
    
    if config and config.docx_binary:
        print(f"DEBUG: Using custom template from database for {doc_type}")
        temp_dir = tempfile.mkdtemp()
        custom_template_temp_path = os.path.join(temp_dir, "db_template.docx")
        
        # PostgreSQL might return the docx file encoded as a base64 string bytes or base64 string
        binary_data = bytes(config.docx_binary)
        if binary_data.startswith(b"UEsDBB") or binary_data.startswith(b"UEsDBQ"):
            import base64
            try:
                binary_data = base64.b64decode(binary_data)
                print("DEBUG: Successfully base64 decoded custom template from DB")
            except Exception as b64_err:
                print(f"DEBUG: Failed to base64 decode custom template: {b64_err}")
                
        with open(custom_template_temp_path, "wb") as f:
            f.write(binary_data)
        docx_template_path = custom_template_temp_path
    else:
        disk_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'templates', doc_type, 'template.docx'))
        if os.path.exists(disk_path):
            docx_template_path = disk_path
    
    if docx_template_path:
        print(f"DEBUG: Found direct docx template at {docx_template_path}. Using docx_engine...")
        custom_creds = None
        if config:
            custom_creds = config.config_json.get("google_credentials_json")
            
        if not custom_creds:
            all_configs = db.query(TemplateConfig).all()
            for ac in all_configs:
                if ac.config_json and ac.config_json.get("google_credentials_json"):
                    custom_creds = ac.config_json.get("google_credentials_json")
                    print(f"DEBUG: Falling back to credentials from config '{ac.template_key}' for docx merge")
                    break

        if custom_creds and isinstance(custom_creds, str):
            import json
            try:
                custom_creds = json.loads(custom_creds)
            except Exception as j_err:
                print(f"DEBUG: JSON credentials load error: {j_err}")
                custom_creds = None
                    
        doc_id_to_use = config.config_json.get("google_doc_id") if config else None
        if not doc_id_to_use:
            all_configs = db.query(TemplateConfig).all()
            for ac in all_configs:
                if ac.config_json and ac.config_json.get("google_doc_id"):
                    doc_id_to_use = ac.config_json.get("google_doc_id")
                    print(f"DEBUG: Falling back to google_doc_id '{doc_id_to_use}' from config {ac.template_key}")
                    break

        try:
            pdf_path = merge_docx_template(
                docx_template_path,
                data,
                f"{doc_type.lower()}.pdf",
                credentials_json=custom_creds,
                google_doc_id=doc_id_to_use
            )
            print(f"DEBUG: Generation successful from docx! PDF path: {pdf_path}")
            
            if page is not None:
                import pypdf
                try:
                    reader = pypdf.PdfReader(pdf_path)
                    total_pages = len(reader.pages)
                    idx = max(0, min(page - 1, total_pages - 1))
                    
                    writer = pypdf.PdfWriter()
                    writer.add_page(reader.pages[idx])
                    
                    single_page_pdf = tempfile.NamedTemporaryFile(delete=False, suffix=".pdf")
                    single_page_pdf_path = single_page_pdf.name
                    single_page_pdf.close()
                    
                    with open(single_page_pdf_path, "wb") as f:
                        writer.write(f)
                    
                    # Remove original full PDF
                    try:
                        os.remove(pdf_path)
                    except Exception:
                        pass
                    pdf_path = single_page_pdf_path
                    print(f"DEBUG: Successfully extracted page {page} to {pdf_path}")
                except Exception as pypdf_err:
                    print(f"Error extracting page {page} with pypdf: {pypdf_err}")

            
            filename = f"Document_{doc_type.lower()}.pdf"
            if config:
                naming_conv = config.config_json.get("naming_convention")
                if naming_conv:
                    temp_name = naming_conv
                    for k, v in data.items():
                        temp_name = temp_name.replace("{{" + k + "}}", str(v))
                    import re
                    filename = re.sub(r'[\\/*?:"<>|]', "", temp_name)
                    if not filename.lower().endswith(".pdf"):
                        filename += ".pdf"
                        
            return FileResponse(
                pdf_path,
                media_type='application/pdf',
                filename=filename
            )
        except Exception as docx_err:
            print(f"Error generating {doc_type} via docx: {docx_err}")
            raise HTTPException(status_code=500, detail=f"Word Template Conversion Error: {docx_err}")
        finally:
            # Clean up the custom template temp files if they were written
            if custom_template_temp_path and os.path.exists(custom_template_temp_path):
                try:
                    os.remove(custom_template_temp_path)
                except Exception:
                    pass
            if temp_dir and os.path.exists(temp_dir):
                try:
                    os.rmdir(temp_dir)
                except Exception:
                    pass

    # Fetch template settings to get the linked Google Doc ID and Credentials
    config = db.query(TemplateConfig).filter(TemplateConfig.template_key == doc_type).first()
    google_doc_id = None
    if config and config.config_json and "google_doc_id" in config.config_json:
        google_doc_id = config.config_json["google_doc_id"]
    else:
        print(f"DEBUG: No google_doc_id in template config found for {doc_type}, using default fallback")
        google_doc_id = "1E6tnSk6jxXUM100lVJDUb_7ezYDQwo8TBpL975tr6Og"

    print(f"DEBUG: Using Google Doc ID: {google_doc_id}")
    
    # Extract credentials if provided manually in the Hub
    custom_creds = config.config_json.get("google_credentials_json") if (config and config.config_json) else None
    if not custom_creds:
        all_configs = db.query(TemplateConfig).all()
        for ac in all_configs:
            if ac.config_json and ac.config_json.get("google_credentials_json"):
                custom_creds = ac.config_json.get("google_credentials_json")
                print(f"DEBUG: Falling back to credentials from config '{ac.template_key}' for Google Doc merge")
                break

    if custom_creds:
        print("DEBUG: Private Service Account JSON detected. Attempting to parse...")
        if isinstance(custom_creds, str):
            import json
            try:
                custom_creds = json.loads(custom_creds)
                print("DEBUG: JSON credentials parsed successfully.")
            except Exception as j_err:
                print(f"DEBUG: JSON parse error: {j_err}")
                custom_creds = None
    else:
        print("DEBUG: No manual JSON credentials found. Falling back to Application Default.")

    try:
        # Perform the merge using our professional service (Sync)
        pdf_path = merge_google_doc(
            google_doc_id, 
            data, 
            f"{doc_type.lower()}.pdf", 
            credentials_json=custom_creds
        )
        print(f"DEBUG: Generation successful! PDF path: {pdf_path}")

        # Handle naming convention
        filename = f"Proposal_{doc_type.lower()}.pdf"
        naming_conv = config.config_json.get("naming_convention") if (config and config.config_json) else None
        if naming_conv:
            # Simple replacement for the filename
            temp_name = naming_conv
            for k, v in data.items():
                temp_name = temp_name.replace("{{" + k + "}}", str(v))
            
            # Clean filename (remove problematic chars)
            import re
            filename = re.sub(r'[\\/*?:"<>|]', "", temp_name)
            if not filename.lower().endswith(".pdf"):
                filename += ".pdf"

        return FileResponse(
            pdf_path, 
            media_type='application/pdf', 
            filename=filename
        )
            
    except Exception as e:
        error_str = str(e)
        print(f"Error generating {doc_type}: {error_str}")
        
        # User-Friendly Error Mapping
        if "403" in error_str or "forbidden" in error_str.lower():
            friendly_detail = "Permission Denied: Please ensure the Google Doc is SHARED with your service account email as a 'Viewer'."
        elif "404" in error_str or "not found" in error_str.lower():
            friendly_detail = "Document Not Found: Please verify the Google Doc ID/URL in the Branding Hub."
        elif "API has not been used" in error_str:
            friendly_detail = "API Not Enabled: Please ensure Google Docs and Google Drive APIs are ENABLED in your GCP Console."
        else:
            friendly_detail = f"Google Docs Error: {error_str}"

        raise HTTPException(status_code=500, detail=friendly_detail)


# --- DRIVE FOLDER HIERARCHY & DOCUMENT ROUTING CONFIGURATION ---

@router.get("/drive-folder-config")
def get_drive_folder_config_endpoint(db: Session = Depends(get_db)):
    """
    Returns the current Google Drive folder hierarchy, order naming pattern, document routing rules,
    and dynamically discovered templates and custom categories from the database.
    """
    from services.google_drive_service import get_effective_drive_folder_config
    config = dict(get_effective_drive_folder_config(db))

    # Dynamically query all document templates stored in TemplateConfig
    system_ignore_keys = {
        'undefined', '_A_', 'DESIGN_FEE_RATES', 'MASTER_EXCEL', 'MASTER_GOOGLE_SHEET',
        'MASTER_ORDERS_SHEET', 'MASTER_DESIGN_FEE_SHEET', 'DRIVE_FOLDER_CONFIG',
        'CUSTOM_DOC_TYPES', 'SUMMARY', 'MASTER_TEMPLATE_ORDER'
    }
    
    db_templates = db.query(TemplateConfig.template_key).all()
    discovered_templates = []
    for (t_key,) in db_templates:
        if t_key and t_key not in system_ignore_keys:
            discovered_templates.append({
                "key": t_key,
                "label": t_key.replace('_', ' ').title(),
                "scope": "design" if "DESIGN" in t_key or "PROPOSAL" in t_key else "order",
                "is_template": True
            })

    config["db_templates"] = discovered_templates
    return config


@router.post("/drive-folder-config")
def save_drive_folder_config_endpoint(payload: dict = Body(...), db: Session = Depends(get_db)):
    """
    Persists updated Google Drive folder hierarchy, subfolders, document routing configuration,
    and user-created custom document categories.
    """
    order_folder_pattern = payload.get("order_folder_pattern", "[ORDER_NUMBER] - [ORDER_NAME]")
    design_folder_pattern = payload.get("design_folder_pattern", "[FEE_REF] - [DESIGN_NAME]")
    design_subfolders = payload.get("design_subfolders", [])
    order_subfolders = payload.get("order_subfolders", [])
    routing_matrix = payload.get("routing_matrix", {})
    custom_doc_categories = payload.get("custom_doc_categories", [])

    cfg_record = db.query(TemplateConfig).filter(TemplateConfig.template_key == "DRIVE_FOLDER_CONFIG").first()
    if not cfg_record:
        cfg_record = TemplateConfig(
            template_key="DRIVE_FOLDER_CONFIG",
            config_json={
                "order_folder_pattern": order_folder_pattern,
                "design_folder_pattern": design_folder_pattern,
                "design_subfolders": design_subfolders,
                "order_subfolders": order_subfolders,
                "routing_matrix": routing_matrix,
                "custom_doc_categories": custom_doc_categories
            }
        )
        db.add(cfg_record)
    else:
        existing = dict(cfg_record.config_json or {})
        existing["order_folder_pattern"] = order_folder_pattern
        existing["design_folder_pattern"] = design_folder_pattern
        existing["design_subfolders"] = design_subfolders
        existing["order_subfolders"] = order_subfolders
        existing["routing_matrix"] = routing_matrix
        existing["custom_doc_categories"] = custom_doc_categories
        cfg_record.config_json = existing

    db.commit()
    return {"message": "Drive folder configuration saved successfully", "config": cfg_record.config_json}


@router.post("/drive-consolidate-duplicates")
def consolidate_drive_duplicates_endpoint(payload: dict = Body(default={}), db: Session = Depends(get_db)):
    """
    Scans Google Drive for duplicate Project, Client, and Order folders,
    merges files/subfolders into the primary folder, and trashes duplicates.
    """
    from services.google_drive_service import (
        get_drive_service, get_or_create_root_containers,
        get_subfolders, normalize_name, ROOT_DRIVE_FOLDER_ID
    )

    project_id_or_name = str((payload or {}).get("project_id_or_name") or "").strip()
    order_identifier = str((payload or {}).get("order_identifier") or "").strip()

    drive_service = get_drive_service()
    projects_root, clients_root = get_or_create_root_containers(drive_service)

    merged_count = 0
    cleaned_folders = []

    def _dedupe_folder_list(folders_in_parent):
        nonlocal merged_count
        grouped = {}
        for f in folders_in_parent:
            nk = normalize_name(f.get("name", ""))
            if nk:
                grouped.setdefault(nk, []).append(f)

        for _, group in grouped.items():
            if len(group) <= 1:
                continue
            primary_id = group[0]["id"]
            for dup in group[1:]:
                dup_id = dup["id"]
                q_children = f"'{dup_id}' in parents and trashed=false"
                res_children = drive_service.files().list(
                    q=q_children, corpora='drive', driveId=ROOT_DRIVE_FOLDER_ID,
                    fields="files(id, name, mimeType)", supportsAllDrives=True,
                    includeItemsFromAllDrives=True
                ).execute()
                for child in res_children.get("files", []):
                    try:
                        drive_service.files().update(
                            fileId=child["id"],
                            addParents=primary_id,
                            removeParents=dup_id,
                            supportsAllDrives=True
                        ).execute()
                        merged_count += 1
                    except Exception as move_err:
                        print(f"Notice moving item {child.get('name')}: {move_err}")
                try:
                    drive_service.files().update(
                        fileId=dup_id,
                        body={'trashed': True},
                        supportsAllDrives=True
                    ).execute()
                    cleaned_folders.append(dup.get("name"))
                except Exception as trash_err:
                    print(f"Could not trash duplicate folder {dup_id}: {trash_err}")

    try:
        # 1. Deduplicate Client folders under 02 - CLIENTS
        if not project_id_or_name and not order_identifier:
            client_folders = get_subfolders(drive_service, clients_root["id"], include_shortcuts=False)
            _dedupe_folder_list(client_folders)

        # 2. Deduplicate Project folders under 01 - PROJECTS
        projects = get_subfolders(drive_service, projects_root["id"], include_shortcuts=False)
        if not order_identifier:
            target_for_proj_dedupe = projects
            if project_id_or_name:
                norm_p = normalize_name(project_id_or_name)
                target_for_proj_dedupe = [p for p in projects if norm_p in normalize_name(p["name"])]
            _dedupe_folder_list(target_for_proj_dedupe)
            # Re-fetch projects after deduplication
            projects = get_subfolders(drive_service, projects_root["id"], include_shortcuts=False)

        # 3. Deduplicate Order folders inside each Project
        target_projects = projects
        if project_id_or_name:
            norm_p = normalize_name(project_id_or_name)
            target_projects = [p for p in projects if norm_p in normalize_name(p["name"])]

        for proj in target_projects:
            proj_subs = get_subfolders(drive_service, proj["id"], include_shortcuts=False)
            orders_root = next((f for f in proj_subs if normalize_name(f["name"]) == "orders"), None)
            if not orders_root:
                continue
            order_folders = get_subfolders(drive_service, orders_root["id"], include_shortcuts=False)
            if order_identifier:
                norm_o = normalize_name(order_identifier)
                order_folders = [o for o in order_folders if norm_o in normalize_name(o["name"])]
            _dedupe_folder_list(order_folders)

        return {
            "status": "success",
            "message": f"Consolidation complete! Merged {merged_count} item(s) and removed {len(cleaned_folders)} duplicate folder(s).",
            "merged_orders_count": len(cleaned_folders),
            "files_moved": merged_count,
            "merged_count": merged_count,
            "cleaned_folders": cleaned_folders
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Consolidation failed: {str(e)}")


@router.post("/database/clone-prod-to-staging")
def trigger_clone_prod_to_staging():
    """
    Clones live Production database into Staging Cloud SQL database.
    Can be triggered on-demand from Portal Admin Settings or via daily Cloud Scheduler.
    """
    try:
        from services.prod_to_staging_sync import clone_prod_db_to_staging
        result = clone_prod_db_to_staging()
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database replication failed: {str(e)}")

