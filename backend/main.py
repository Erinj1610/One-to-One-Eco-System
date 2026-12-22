from fastapi import FastAPI, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
import uvicorn
import sys
import asyncio

# Fix for "NotImplementedError" on Windows when using subprocesses (common with Google Auth)
if sys.platform == 'win32':
    asyncio.set_event_loop_policy(asyncio.WindowsProactorEventLoopPolicy())

# Import routers
from routes.projects import router as projects_router, public_router as projects_public_router
from routes.admin import router as admin_router
from routes.documents import router as documents_router
from routes.hr import router as hr_router
from routes.settings import router as settings_router
from routes.users import router as users_router
from routes.products import router as products_router, public_router as products_public_router
from routes.lookups import router as lookups_router
from routes.orders import router as orders_router
from routes.deployments import router as deployments_router
from routes.audit_comparison import router as audit_comparison_router
from routes.project_tickets import router as project_tickets_router
from routes.clients import router as clients_router
from routes.palladium import router as palladium_router, public_router as palladium_public_router
from routes.procurement import router as procurement_router, public_router as procurement_public_router
from routes.invoicing import router as invoicing_router, public_router as invoicing_public_router
from routes.payments import router as payments_router, public_router as payments_public_router
from routes.cad import router as cad_router
from routes.workflow import router as workflow_router
from routes.order_workflow import router as order_workflow_router
from routes.design_workflow import router as design_workflow_router
from routes.technical_pack import router as technical_pack_router
from routes.management_ai import router as management_ai_router, public_router as management_ai_public_router
from routes.logistics import router as logistics_router, public_router as logistics_public_router
from routes.reports import router as reports_router, public_router as reports_public_router
from routes.leads import router as leads_router
from routes.workspace import router as workspace_router
from routes.antigravity_feedback import router as antigravity_feedback_router
from routes.alerts import router as alerts_router
import services.firebase_auth

app = FastAPI(title="One to One Eco System API")

app.add_middleware(GZipMiddleware, minimum_size=1000)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://ejportal.vercel.app",
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_origin_regex="https://.*\\.vercel\\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def add_no_cache_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate, max-age=0"
    response.headers["Pragma"] = "no-cache"
    response.headers["Expires"] = "0"
    return response

@app.get("/")
def health_check():
    return {"status": "ok", "message": "Backend is running"}

import traceback
from fastapi.responses import JSONResponse

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    error_tb = traceback.format_exc()
    print(f"CRITICAL BACKEND ERROR: {error_tb}")
    response = JSONResponse(
        status_code=500,
        content={"detail": f"Backend Error: {str(exc)}", "trace": error_tb}
    )
    # Ensure CORS headers are attached to the error response
    origin = request.headers.get("origin")
    if origin:
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Credentials"] = "true"
    return response

from services.firebase_auth import verify_firebase_token

app.include_router(projects_public_router, prefix="/api/projects", tags=["projects"])
app.include_router(projects_router, prefix="/api/projects", tags=["projects"], dependencies=[Depends(verify_firebase_token)])
app.include_router(orders_router, prefix="/api/orders", tags=["orders"], dependencies=[Depends(verify_firebase_token)])
app.include_router(admin_router, prefix="/admin", tags=["admin"], dependencies=[Depends(verify_firebase_token)])
app.include_router(documents_router, prefix="/api/documents", tags=["documents"], dependencies=[Depends(verify_firebase_token)])
app.include_router(hr_router, prefix="/api/hr", tags=["hr"], dependencies=[Depends(verify_firebase_token)])
app.include_router(settings_router, prefix="/api", tags=["settings"], dependencies=[Depends(verify_firebase_token)])
app.include_router(users_router, prefix="/admin/users", tags=["users"])
app.include_router(users_router, prefix="/api/admin/users", tags=["users"])
app.include_router(products_public_router, prefix="/api/products", tags=["products"])
app.include_router(products_router, prefix="/api/products", tags=["products"])
app.include_router(lookups_router, prefix="/api/lookups", tags=["lookups"])
app.include_router(deployments_router, prefix="/api/admin", tags=["deployments"])
app.include_router(audit_comparison_router, prefix="/api/admin", tags=["audit-comparison"])
app.include_router(project_tickets_router, prefix="/api/project-tickets", tags=["project-tickets"])
app.include_router(clients_router, prefix="/api/clients", tags=["clients"])
app.include_router(palladium_router, prefix="/api", tags=["palladium"])
app.include_router(palladium_public_router, prefix="/api", tags=["palladium"])
app.include_router(procurement_router, prefix="/api", tags=["procurement"])
app.include_router(procurement_public_router, prefix="/api", tags=["procurement"])
app.include_router(invoicing_router, prefix="/api", tags=["invoicing"])
app.include_router(invoicing_public_router, prefix="/api", tags=["invoicing"])
app.include_router(payments_router, prefix="/api", tags=["payments"])
app.include_router(payments_public_router, prefix="/api", tags=["payments"])
app.include_router(workflow_router, prefix="/api/workflow", tags=["workflow"])
app.include_router(order_workflow_router, prefix="/api/order-workflow", tags=["order-workflow"])
app.include_router(design_workflow_router, prefix="/api/design-workflow", tags=["design-workflow"])
app.include_router(cad_router)
app.include_router(technical_pack_router)
app.include_router(management_ai_public_router, prefix="/api", tags=["management-ai"])
app.include_router(management_ai_router, prefix="/api", tags=["management-ai"])
app.include_router(logistics_public_router, prefix="/api", tags=["logistics"])
app.include_router(logistics_router, prefix="/api", tags=["logistics"], dependencies=[Depends(verify_firebase_token)])
app.include_router(reports_public_router, prefix="/api/reports", tags=["reports"])
app.include_router(reports_router, prefix="/api/reports", tags=["reports"], dependencies=[Depends(verify_firebase_token)])
app.include_router(leads_router, prefix="/api/leads", tags=["leads"])
app.include_router(workspace_router, prefix="/api/workspace", tags=["workspace"])
app.include_router(antigravity_feedback_router, prefix="/api/antigravity-feedback", tags=["antigravity-feedback"])
app.include_router(alerts_router, prefix="/api/alerts", tags=["alerts"])

# Mount uploads static directory
from fastapi.staticfiles import StaticFiles
import os
os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

def init_db():
    from database.cloud_sql import engine, Base, SessionLocal
    from models.orm_models import Project, ProjectFolder, Product, ProductFile, Supplier, LookupValue, PalladiumPOLine, PalladiumGRNLine, ProcurementAllocation, UserActivityLog, PortalSetting
    from sqlalchemy import text, inspect
    try:
        # 1. Fast synchronous check for critical columns so requests never crash with UndefinedColumn
        try:
            with engine.connect() as quick_conn:
                insp = inspect(engine)
                if 'orders' in insp.get_table_names():
                    o_cols = [c['name'] for c in insp.get_columns('orders')]
                    if 'vat_percentage' not in o_cols:
                        quick_conn.execute(text("ALTER TABLE orders ADD COLUMN vat_percentage FLOAT DEFAULT 15.0;"))
                        quick_conn.commit()
                    if 'is_lead' not in o_cols:
                        quick_conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS is_lead BOOLEAN DEFAULT FALSE;"))
                        quick_conn.commit()
                    if 'lead_id' not in o_cols:
                        quick_conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS lead_id INTEGER;"))
                        quick_conn.commit()
                    if 'stock_checked' not in o_cols:
                        quick_conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS stock_checked BOOLEAN DEFAULT FALSE;"))
                        quick_conn.commit()
                    if 'stock_checked_by' not in o_cols:
                        quick_conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS stock_checked_by VARCHAR;"))
                        quick_conn.commit()
                    if 'stock_checked_at' not in o_cols:
                        quick_conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS stock_checked_at VARCHAR;"))
                        quick_conn.commit()
                if 'design_fees' in insp.get_table_names():
                    df_cols = [c['name'] for c in insp.get_columns('design_fees')]
                    if 'is_lead' not in df_cols:
                        quick_conn.execute(text("ALTER TABLE design_fees ADD COLUMN IF NOT EXISTS is_lead BOOLEAN DEFAULT FALSE;"))
                        quick_conn.commit()
                    if 'lead_id' not in df_cols:
                        quick_conn.execute(text("ALTER TABLE design_fees ADD COLUMN IF NOT EXISTS lead_id INTEGER;"))
                        quick_conn.commit()
                    if 'drive_folder_id' not in df_cols:
                        quick_conn.execute(text("ALTER TABLE design_fees ADD COLUMN IF NOT EXISTS drive_folder_id VARCHAR;"))
                        quick_conn.commit()
                for tbl in ('orders', 'projects', 'leads'):
                    if tbl in insp.get_table_names():
                        t_cols = [c['name'] for c in insp.get_columns(tbl)]
                        if 'drive_folder_id' not in t_cols:
                            quick_conn.execute(text(f"ALTER TABLE {tbl} ADD COLUMN IF NOT EXISTS drive_folder_id VARCHAR;"))
                            quick_conn.commit()
                if 'project_tickets' in insp.get_table_names():
                    pt_cols = [c['name'] for c in insp.get_columns('project_tickets')]
                    for col_name, col_type in (
                        ('order_id', 'VARCHAR'),
                        ('root_cause', 'VARCHAR'),
                        ('liability', 'VARCHAR'),
                        ('after_attachments_json', 'JSON'),
                    ):
                        if col_name not in pt_cols:
                            quick_conn.execute(text(f"ALTER TABLE project_tickets ADD COLUMN IF NOT EXISTS {col_name} {col_type};"))
                            quick_conn.commit()
                if 'order_items' in insp.get_table_names():
                    oi_cols_dict = {c['name']: c for c in insp.get_columns('order_items')}
                    if 'stock_available' not in oi_cols_dict:
                        quick_conn.execute(text("ALTER TABLE order_items ADD COLUMN stock_available FLOAT DEFAULT 0.0;"))
                        quick_conn.commit()
                    if 'qty' in oi_cols_dict:
                        col_type = str(oi_cols_dict['qty']['type']).lower()
                        if 'int' in col_type:
                            try:
                                quick_conn.execute(text("ALTER TABLE order_items ALTER COLUMN qty TYPE FLOAT;"))
                                quick_conn.commit()
                                print("Database migration: altered order_items.qty from INTEGER to FLOAT.")
                            except Exception as alter_err:
                                print(f"Notice altering order_items.qty: {alter_err}")
                if 'products' in insp.get_table_names():
                    p_cols = [c['name'] for c in insp.get_columns('products')]
                    if 'palladium_status' not in p_cols:
                        quick_conn.execute(text("ALTER TABLE products ADD COLUMN palladium_status VARCHAR DEFAULT 'VERIFIED';"))
                        quick_conn.commit()
                    if 'created_by_name' not in p_cols:
                        quick_conn.execute(text("ALTER TABLE products ADD COLUMN created_by_name VARCHAR;"))
                        quick_conn.commit()
                    if 'source_reference' not in p_cols:
                        quick_conn.execute(text("ALTER TABLE products ADD COLUMN source_reference VARCHAR;"))
                        quick_conn.commit()
                    if 'pending_notes' not in p_cols:
                        quick_conn.execute(text("ALTER TABLE products ADD COLUMN pending_notes TEXT;"))
                        quick_conn.commit()
                    if 'supplier_cost' not in p_cols:
                        quick_conn.execute(text("ALTER TABLE products ADD COLUMN supplier_cost FLOAT DEFAULT 0.0;"))
                        quick_conn.commit()
                if 'procurement_allocations' in insp.get_table_names():
                    pa_cols = [c['name'] for c in insp.get_columns('procurement_allocations')]
                    if 're_invoice_intent' not in pa_cols:
                        quick_conn.execute(text("ALTER TABLE procurement_allocations ADD COLUMN re_invoice_intent VARCHAR DEFAULT 'WILL_NOT_REINVOICE';"))
                        quick_conn.commit()
                if 'palladium_po_lines' in insp.get_table_names():
                    po_cols = [c['name'] for c in insp.get_columns('palladium_po_lines')]
                    if 'line_eta' not in po_cols:
                        quick_conn.execute(text("ALTER TABLE palladium_po_lines ADD COLUMN line_eta VARCHAR;"))
                        quick_conn.commit()
                        print("Database migration: ensured 'line_eta' column exists on 'palladium_po_lines' table.")
                if 'leads' in insp.get_table_names():
                    lead_cols = [c['name'] for c in insp.get_columns('leads')]
                    for col_name, col_def in [
                        ("prospect_name", "VARCHAR"), ("prospect_company", "VARCHAR"),
                        ("prospect_email", "VARCHAR"), ("prospect_phone", "VARCHAR"),
                        ("prospect_type", "VARCHAR DEFAULT 'Private'"), ("prospect_city", "VARCHAR"),
                        ("offering", "VARCHAR"), ("sqm", "FLOAT DEFAULT 0.0"),
                        ("landscape_sqm", "FLOAT DEFAULT 0.0"), ("site_location", "VARCHAR"),
                        ("target_start_date", "VARCHAR"), ("start_design_date", "VARCHAR"),
                        ("start_order_date", "VARCHAR"), ("expected_close_date", "VARCHAR"),
                        ("source", "VARCHAR"), ("owner_name", "VARCHAR"), ("owner_email", "VARCHAR"),
                        ("estimate_mode", "VARCHAR DEFAULT 'manual'"), ("has_draft_design_fee", "BOOLEAN DEFAULT FALSE"),
                        ("draft_design_fee", "JSON"), ("order_mode", "VARCHAR DEFAULT 'estimate'"),
                        ("draft_order", "JSON"), ("design_fee_id", "INTEGER"),
                        ("order_id", "INTEGER"), ("order_po_number", "VARCHAR"),
                        ("design_fee_value", "FLOAT DEFAULT 0.0"), ("probability", "INTEGER DEFAULT 10"),
                        ("quote_reference", "VARCHAR"), ("next_action", "VARCHAR"),
                        ("next_follow_up_date", "VARCHAR"), ("activities", "JSON DEFAULT '[]'"),
                        ("converted_client_id", "INTEGER"), ("converted_project_id", "INTEGER"),
                        ("converted_project_key", "VARCHAR"), ("converted_at", "VARCHAR"),
                        ("created_at", "VARCHAR"), ("updated_at", "VARCHAR"),
                    ]:
                        if col_name not in lead_cols:
                            quick_conn.execute(text(f"ALTER TABLE leads ADD COLUMN IF NOT EXISTS {col_name} {col_def};"))
                    quick_conn.commit()
        except Exception as quick_err:
            print(f"Quick migration notice: {quick_err}")

        Base.metadata.create_all(bind=engine)

        # Backfill UserActivityLog from legacy PortalSetting('activity_logs') idempotently
        try:
            db_act = SessionLocal()
            legacy_setting = db_act.query(PortalSetting).filter(PortalSetting.key == "activity_logs").first()
            if legacy_setting and isinstance(legacy_setting.value, list) and len(legacy_setting.value) > 0:
                existing_ids = {r[0] for r in db_act.query(UserActivityLog.log_id).all()}
                seen_ids = set(existing_ids)
                batch = []
                for item in legacy_setting.value:
                    if not isinstance(item, dict):
                        continue
                    lid = str(item.get("id") or "").strip()
                    ts = str(item.get("timestamp") or "").strip()
                    email = str(item.get("userEmail") or item.get("user_email") or "").strip()
                    ev_type = str(item.get("type") or "page_view").strip()
                    details = str(item.get("details") or "")
                    if not lid or not ts or not email or email == "anonymous@1-to-1.world" or lid in seen_ids:
                        continue
                    seen_ids.add(lid)
                    batch.append(UserActivityLog(
                        log_id=lid,
                        timestamp=ts,
                        user_email=email,
                        type=ev_type,
                        details=details
                    ))
                if batch:
                    db_act.bulk_save_objects(batch)
                    db_act.commit()
                    print(f"Database migration: backfilled {len(batch)} legacy activity logs into user_activity_logs.")
            db_act.close()
        except Exception as act_err:
            print(f"Activity log backfill notice: {act_err}")
        
        # Run migration to add disabled column if it doesn't exist
        try:
            with engine.connect() as conn:
                inspector = inspect(engine)
                user_cols = [c['name'] for c in inspector.get_columns('users')]
                if 'disabled' not in user_cols:
                    conn.execute(text("ALTER TABLE users ADD COLUMN disabled BOOLEAN DEFAULT FALSE;"))
                    conn.commit()
                print("Database migration: ensured 'disabled' column exists on 'users' table.")

                if 'custom_permissions' not in user_cols:
                    conn.execute(text("ALTER TABLE users ADD COLUMN custom_permissions JSON DEFAULT '{}';"))
                    conn.commit()
                print("Database migration: ensured 'custom_permissions' column exists on 'users' table.")
                
                # Migrate orders table to ensure quote_name exists, migrate metadata, then drop order_metadata
                try:
                    order_cols = [c['name'] for c in inspector.get_columns('orders')]
                    if 'quote_name' not in order_cols:
                        conn.execute(text("ALTER TABLE orders ADD COLUMN quote_name VARCHAR DEFAULT 'General Spec';"))
                        conn.commit()
                        
                        # Migrate values from order_metadata JSON column if it exists in the table
                        if 'order_metadata' in order_cols:
                            db_type = engine.name
                            if db_type == 'sqlite':
                                conn.execute(text("""
                                    UPDATE orders 
                                    SET quote_name = COALESCE(
                                        json_extract(order_metadata, '$.quoteName'),
                                        json_extract(order_metadata, '$.quote_name'),
                                        'General Spec'
                                    );
                                """))
                            else:
                                conn.execute(text("""
                                    UPDATE orders 
                                    SET quote_name = COALESCE(
                                        order_metadata->>'quoteName',
                                        order_metadata->>'quote_name',
                                        'General Spec'
                                    );
                                """))
                            conn.commit()
                        print("Database migration: created 'quote_name' column and migrated metadata.")
                    
                    # Ensure design_fees table exists
                    try:
                        tables = inspector.get_table_names()
                        if 'design_fees' not in tables:
                            from models.orm_models import DesignFee
                            DesignFee.__table__.create(bind=engine, checkfirst=True)
                            print("Database migration: created 'design_fees' table.")
                    except Exception as df_err:
                        print(f"Design fee table migration notice: {df_err}")

                    # Ensure clients table has activities column
                    try:
                        if 'clients' in inspector.get_table_names():
                            client_cols = [c['name'] for c in inspector.get_columns('clients')]
                            if 'activities' not in client_cols:
                                conn.execute(text("ALTER TABLE clients ADD COLUMN activities JSON DEFAULT '[]';"))
                                conn.commit()
                                print("Database migration: created 'activities' column on 'clients' table.")
                        if 'projects' in inspector.get_table_names():
                            proj_cols = [c['name'] for c in inspector.get_columns('projects')]
                            if 'project_metadata' not in proj_cols:
                                conn.execute(text("ALTER TABLE projects ADD COLUMN project_metadata JSON DEFAULT '{}';"))
                                conn.commit()
                                print("Database migration: created 'project_metadata' column on 'projects' table.")
                    except Exception as cl_err:
                        print(f"Clients/Projects table migration notice: {cl_err}")
                    
                    # Drop order_metadata column if it exists
                    order_cols_refresh = [c['name'] for c in inspector.get_columns('orders')]
                    if 'order_metadata' in order_cols_refresh:
                        db_type = engine.name
                        if db_type != 'sqlite':
                            conn.execute(text("ALTER TABLE orders DROP COLUMN order_metadata;"))
                            conn.commit()
                            print("Database migration: dropped redundant 'order_metadata' column.")
                except Exception as alter_err:
                    print(f"Database migration quote_name (info/critical): {alter_err}")
                
                # Migrate orders table to ensure takeoff_data exists
                try:
                    order_cols = [c['name'] for c in inspector.get_columns('orders')]
                    if 'takeoff_data' not in order_cols:
                        conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS takeoff_data JSON;"))
                        conn.commit()
                        print("Database migration: ensured 'takeoff_data' column exists on 'orders' table.")
                    if 'expected_deposit_month' not in order_cols:
                        conn.execute(text("ALTER TABLE orders ADD COLUMN IF NOT EXISTS expected_deposit_month VARCHAR;"))
                        conn.commit()
                        print("Database migration: ensured 'expected_deposit_month' column exists on 'orders' table.")
                except Exception as td_err:
                    print(f"orders columns migration notice: {td_err}")

                # Migrate palladium_po_lines table to ensure reference and line_eta exist
                try:
                    po_cols = [c['name'] for c in inspector.get_columns('palladium_po_lines')]
                    if 'reference' not in po_cols:
                        conn.execute(text("ALTER TABLE palladium_po_lines ADD COLUMN IF NOT EXISTS reference VARCHAR;"))
                        conn.commit()
                        print("Database migration: ensured 'reference' column exists on 'palladium_po_lines' table.")
                    if 'line_eta' not in po_cols:
                        conn.execute(text("ALTER TABLE palladium_po_lines ADD COLUMN IF NOT EXISTS line_eta VARCHAR;"))
                        conn.commit()
                        print("Database migration: ensured 'line_eta' column exists on 'palladium_po_lines' table.")
                except Exception as po_err:
                    print(f"reference/line_eta migration notice: {po_err}")

                # Migrate leads table to ensure all new Lead module columns exist
                try:
                    if inspector.has_table('leads'):
                        lead_cols = [c['name'] for c in inspector.get_columns('leads')]
                        lead_migrations = [
                            ("prospect_name", "VARCHAR"),
                            ("prospect_company", "VARCHAR"),
                            ("prospect_email", "VARCHAR"),
                            ("prospect_phone", "VARCHAR"),
                            ("prospect_type", "VARCHAR DEFAULT 'Private'"),
                            ("prospect_city", "VARCHAR"),
                            ("offering", "VARCHAR"),
                            ("sqm", "FLOAT DEFAULT 0.0"),
                            ("landscape_sqm", "FLOAT DEFAULT 0.0"),
                            ("site_location", "VARCHAR"),
                            ("target_start_date", "VARCHAR"),
                            ("expected_close_date", "VARCHAR"),
                            ("source", "VARCHAR"),
                            ("owner_name", "VARCHAR"),
                            ("owner_email", "VARCHAR"),
                            ("estimate_mode", "VARCHAR DEFAULT 'manual'"),
                            ("design_fee_id", "INTEGER"),
                            ("design_fee_value", "FLOAT DEFAULT 0.0"),
                            ("probability", "INTEGER DEFAULT 10"),
                            ("quote_reference", "VARCHAR"),
                            ("next_action", "VARCHAR"),
                            ("next_follow_up_date", "VARCHAR"),
                            ("activities", "JSON DEFAULT '[]'"),
                            ("converted_client_id", "INTEGER"),
                            ("converted_project_id", "INTEGER"),
                            ("converted_project_key", "VARCHAR"),
                            ("converted_at", "VARCHAR"),
                            ("created_at", "VARCHAR"),
                            ("updated_at", "VARCHAR"),
                        ]
                        for col_name, col_def in lead_migrations:
                            if col_name not in lead_cols:
                                conn.execute(text(f"ALTER TABLE leads ADD COLUMN {col_name} {col_def};"))
                        conn.commit()
                        print("Database migration: verified 'leads' columns.")
                except Exception as lead_err:
                    print(f"leads columns migration notice: {lead_err}")
                
                # Migrate template_configs table to ensure docx_binary exists
                try:
                    db_type = engine.name
                    if db_type == 'sqlite':
                        conn.execute(text("ALTER TABLE template_configs ADD COLUMN docx_binary BLOB;"))
                    else:
                        conn.execute(text("ALTER TABLE template_configs ADD COLUMN IF NOT EXISTS docx_binary BYTEA;"))
                    conn.commit()
                    print("Database migration: ensured 'docx_binary' column exists on 'template_configs' table.")
                except Exception as alter_err:
                    print(f"Database migration (non-critical info): {alter_err}")
                
                # Migrate template_configs table to ensure html_content exists
                try:
                    db_type = engine.name
                    if db_type == 'sqlite':
                        conn.execute(text("ALTER TABLE template_configs ADD COLUMN html_content TEXT;"))
                    else:
                        conn.execute(text("ALTER TABLE template_configs ADD COLUMN IF NOT EXISTS html_content TEXT;"))
                    conn.commit()
                    print("Database migration: ensured 'html_content' column exists on 'template_configs' table.")
                except Exception as alter_err:
                    print(f"Database migration (non-critical info): {alter_err}")
                
                # Migrate template_configs table to ensure xlsx_binary exists
                try:
                    db_type = engine.name
                    if db_type == 'sqlite':
                        conn.execute(text("ALTER TABLE template_configs ADD COLUMN xlsx_binary BLOB;"))
                    else:
                        conn.execute(text("ALTER TABLE template_configs ADD COLUMN IF NOT EXISTS xlsx_binary BYTEA;"))
                    conn.commit()
                    print("Database migration: ensured 'xlsx_binary' column exists on 'template_configs' table.")
                except Exception as alter_err:
                    print(f"Database migration xlsx_binary (non-critical info): {alter_err}")
                
                # Migrate order_items table to ensure is_credit and sort_order exist
                try:
                    order_item_cols = [c['name'] for c in inspector.get_columns('order_items')]
                    if 'is_credit' not in order_item_cols:
                        try:
                            conn.execute(text("ALTER TABLE order_items ADD COLUMN is_credit BOOLEAN DEFAULT FALSE;"))
                            conn.commit()
                        except Exception: pass
                    if 'sort_order' not in order_item_cols:
                        try:
                            conn.execute(text("ALTER TABLE order_items ADD COLUMN sort_order INTEGER DEFAULT 0;"))
                            conn.commit()
                        except Exception: pass
                except Exception as alter_err:
                    print(f"Database migration order_items columns (info/critical): {alter_err}")
                
                # Migrate projects table to ensure design_fee_rates_snapshot and design_fee_rates_original exist safely
                try:
                    project_cols = [c['name'] for c in inspector.get_columns('projects')]
                    if 'design_fee_rates_snapshot' not in project_cols:
                        conn.execute(text("ALTER TABLE projects ADD COLUMN design_fee_rates_snapshot JSON;"))
                        conn.commit()
                        print("Database migration: ensured 'design_fee_rates_snapshot' column exists on 'projects' table.")
                    if 'design_fee_rates_original' not in project_cols:
                        conn.execute(text("ALTER TABLE projects ADD COLUMN design_fee_rates_original JSON;"))
                        conn.commit()
                        print("Database migration: ensured 'design_fee_rates_original' column exists on 'projects' table.")
                except Exception as proj_alter_err:
                    print(f"Database migration projects columns (info): {proj_alter_err}")
                
                # Migrate orders table to ensure pm_name, deposit_percentage, and vat_percentage exist
                try:
                    order_cols = [c['name'] for c in inspector.get_columns('orders')]
                    if 'pm_name' not in order_cols:
                        conn.execute(text("ALTER TABLE orders ADD COLUMN pm_name VARCHAR;"))
                        conn.commit()
                        print("Database migration: ensured 'pm_name' column exists on 'orders' table.")
                    if 'deposit_percentage' not in order_cols:
                        conn.execute(text("ALTER TABLE orders ADD COLUMN deposit_percentage FLOAT;"))
                        conn.commit()
                        print("Database migration: ensured 'deposit_percentage' column exists on 'orders' table.")
                    if 'vat_percentage' not in order_cols:
                        conn.execute(text("ALTER TABLE orders ADD COLUMN vat_percentage FLOAT DEFAULT 15.0;"))
                        conn.commit()
                        print("Database migration: ensured 'vat_percentage' column exists on 'orders' table.")
                except Exception as alter_err:
                    print(f"Database migration orders columns (info/critical): {alter_err}")

                # Migrate products table to ensure is_active exists
                try:
                    product_cols = [c['name'] for c in inspector.get_columns('products')]
                    if 'is_active' not in product_cols:
                        conn.execute(text("ALTER TABLE products ADD COLUMN is_active BOOLEAN DEFAULT TRUE;"))
                        conn.commit()
                        print("Database migration: ensured 'is_active' column exists on 'products' table.")
                except Exception as alter_err:
                    print(f"Database migration is_active (info): {alter_err}")
                
                # Ensure product_audit_logs table exists with ON DELETE RESTRICT constraint
                try:
                    if 'product_audit_logs' not in inspector.get_table_names():
                        db_type = engine.name
                        if db_type == 'sqlite':
                            conn.execute(text("""
                                CREATE TABLE product_audit_logs (
                                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                                    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
                                    sku VARCHAR NOT NULL,
                                    field_changed VARCHAR NOT NULL,
                                    old_value TEXT,
                                    new_value TEXT,
                                    updated_by_user_id INTEGER,
                                    updated_by_name VARCHAR,
                                    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
                                );
                            """))
                        else:
                            conn.execute(text("""
                                CREATE TABLE IF NOT EXISTS product_audit_logs (
                                    id SERIAL PRIMARY KEY,
                                    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
                                    sku VARCHAR(255) NOT NULL,
                                    field_changed VARCHAR(100) NOT NULL,
                                    old_value TEXT,
                                    new_value TEXT,
                                    updated_by_user_id INTEGER,
                                    updated_by_name VARCHAR(255),
                                    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
                                );
                            """))
                        conn.commit()
                        print("Database migration: created 'product_audit_logs' table with ON DELETE RESTRICT.")
                except Exception as audit_err:
                    print(f"Database migration product_audit_logs (info): {audit_err}")

                # Ensure product_accessories table exists
                try:
                    if 'product_accessories' not in inspector.get_table_names():
                        db_type = engine.name
                        if db_type == 'sqlite':
                            conn.execute(text("""
                                CREATE TABLE product_accessories (
                                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                                    parent_product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
                                    accessory_product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
                                    relationship_type VARCHAR DEFAULT 'Required Driver',
                                    notes TEXT
                                );
                            """))
                        else:
                            conn.execute(text("""
                                CREATE TABLE IF NOT EXISTS product_accessories (
                                    id SERIAL PRIMARY KEY,
                                    parent_product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
                                    accessory_product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
                                    relationship_type VARCHAR(100) DEFAULT 'Required Driver',
                                    notes TEXT
                                );
                            """))
                        conn.commit()
                        print("Database migration: created 'product_accessories' table.")
                except Exception as acc_err:
                    print(f"Database migration product_accessories (info): {acc_err}")
                
                # Migrate products table
                inspector = inspect(engine)
                existing_cols = [c["name"] for c in inspector.get_columns("products")]
                new_cols = [
                    ("family", "VARCHAR"),
                    ("category", "VARCHAR"),
                    ("reorder_level", "INTEGER DEFAULT 100"),
                    ("lead_time", "VARCHAR"),
                    ("origin", "VARCHAR"),
                    ("color", "VARCHAR"),
                    ("dimmable", "VARCHAR"),
                    ("dimming_protocol", "VARCHAR"),
                    ("driver_incl", "VARCHAR"),
                    ("light_source_incl", "VARCHAR"),
                    ("light_source_type", "VARCHAR"),
                    ("kelvin", "VARCHAR"),
                    ("beam_angle", "VARCHAR"),
                    ("cri", "VARCHAR"),
                    ("ip_rating", "VARCHAR"),
                    ("system_power", "FLOAT DEFAULT 0.0"),
                    ("lighting_type", "VARCHAR"),
                    ("cutout", "VARCHAR"),
                    ("driver_spec", "VARCHAR"),
                    ("one_to_one_code", "VARCHAR"),
                    ("foh_code_description", "VARCHAR"),
                    ("client_description", "VARCHAR"),
                    ("fitting_type", "VARCHAR"),
                    ("consignment", "VARCHAR"),
                    ("selection", "VARCHAR"),
                    ("first_fix", "VARCHAR"),
                    ("red_list", "VARCHAR"),
                    ("markup", "VARCHAR"),
                    ("recommended_retail_price", "FLOAT DEFAULT 0.0"),
                    ("internal_cost", "FLOAT DEFAULT 0.0"),
                    ("supplier_name", "VARCHAR"),
                    ("local_or_import", "VARCHAR"),
                    ("driver_location", "VARCHAR"),
                    ("fittings_per_driver", "VARCHAR"),
                    ("driver_connection_type", "VARCHAR"),
                    ("driver_max_cable", "VARCHAR"),
                    ("qr", "VARCHAR"),
                    ("qr_link", "VARCHAR"),
                    ("client_code", "VARCHAR"),
                    ("image_url", "VARCHAR"),
                    ("technical_image_url", "VARCHAR"),
                    ("spec_sheet_url", "VARCHAR"),
                    ("wetworks", "TEXT")
                ]
                for col_name, col_type in new_cols:
                    if col_name not in existing_cols:
                        conn.execute(text(f"ALTER TABLE products ADD COLUMN IF NOT EXISTS {col_name} {col_type};"))
                        conn.commit()
                        print(f"Database migration: added column {col_name} to 'products' table.")

                # Migrate order_items table
                try:
                    if 'order_items' in inspector.get_table_names():
                        order_item_cols = [c["name"] for c in inspector.get_columns("order_items")]
                        order_item_new_cols = [
                            ("wetworks", "TEXT"),
                            ("foh_code_description", "TEXT"),
                            ("client_description", "TEXT"),
                            ("one_to_one_code", "VARCHAR"),
                            ("selection", "VARCHAR"),
                            ("technical_image_url", "TEXT"),
                            ("spec_sheet_url", "TEXT"),
                            ("notes", "TEXT"),
                            ("first_fix", "VARCHAR DEFAULT 'No'"),
                            ("sub_order_ref", "VARCHAR"),
                            ("parent_item_id", "VARCHAR"),
                            ("supply_status", "VARCHAR DEFAULT '1TO1'"),
                            ("supply_note", "VARCHAR"),
                            ("revision_status", "VARCHAR DEFAULT 'Active'"),
                            ("swap_parent_id", "VARCHAR"),
                            ("swap_reason", "TEXT")
                        ]
                        for oi_col_name, oi_col_type in order_item_new_cols:
                            if oi_col_name not in order_item_cols:
                                conn.execute(text(f"ALTER TABLE order_items ADD COLUMN IF NOT EXISTS {oi_col_name} {oi_col_type};"))
                                conn.commit()
                                print(f"Database migration: added column {oi_col_name} to 'order_items' table.")
                except Exception as oi_err:
                    print(f"Database migration order_items (info): {oi_err}")

                # Migrate orders table for sub-orders and phases
                try:
                    if 'orders' in inspector.get_table_names():
                        order_cols = [c["name"] for c in inspector.get_columns("orders")]
                        order_new_cols = [
                            ("parent_order_id", "INTEGER"),
                            ("parent_po_number", "VARCHAR"),
                            ("is_sub_order", "BOOLEAN DEFAULT FALSE"),
                            ("sub_order_index", "INTEGER DEFAULT 0"),
                            ("phase_name", "VARCHAR"),
                            ("first_pf_sent_date", "VARCHAR"),
                            ("last_pf_sent_date", "VARCHAR"),
                            ("pf_revision_count", "INTEGER DEFAULT 0")
                        ]
                        for o_col_name, o_col_type in order_new_cols:
                            if o_col_name not in order_cols:
                                conn.execute(text(f"ALTER TABLE orders ADD COLUMN IF NOT EXISTS {o_col_name} {o_col_type};"))
                                conn.commit()
                                print(f"Database migration: added column {o_col_name} to 'orders' table.")
                except Exception as ord_err:
                    print(f"Database migration orders (info): {ord_err}")

                # Migrate support_tickets table to ensure extended fields exist
                try:
                    if 'support_tickets' in inspector.get_table_names():
                        ticket_cols = [c["name"] for c in inspector.get_columns("support_tickets")]
                        ticket_new_cols = [
                            ("category", "VARCHAR DEFAULT 'Bug'"),
                            ("raised_by", "VARCHAR"),
                            ("eta", "VARCHAR"),
                            ("project_name", "VARCHAR"),
                            ("attachments_json", "JSON"),
                            ("comments_json", "JSON"),
                            ("updated_at", "VARCHAR")
                        ]
                        for t_col_name, t_col_type in ticket_new_cols:
                            if t_col_name not in ticket_cols:
                                conn.execute(text(f"ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS {t_col_name} {t_col_type};"))
                                conn.commit()
                                print(f"Database migration: added column {t_col_name} to 'support_tickets' table.")
                except Exception as t_err:
                    print(f"Database migration support_tickets (info): {t_err}")
        except Exception as migration_err:
            print(f"Warning: Migration failed: {migration_err}")

        
        # Seed default project folders if none exist for each project
        db = SessionLocal()
        try:
            defaults = [
                {"id": 1, "name": "Upper Primrose"},
                {"id": 2, "name": "Villa Z"},
                {"id": 3, "name": "Tambor 9"},
                {"id": 4, "name": "Singita Elela"}
            ]
            for p_def in defaults:
                proj = db.query(Project).filter(Project.id == p_def["id"]).first()
                if not proj:
                    new_p = Project(id=p_def["id"], name=p_def["name"])
                    db.add(new_p)
                    db.commit()
            
            from sqlalchemy import func
            folder_counts = {row[0]: row[1] for row in db.query(ProjectFolder.project_id, func.count(ProjectFolder.id)).group_by(ProjectFolder.project_id).all()}
            
            projects = db.query(Project).all()
            for project in projects:
                folder_count = folder_counts.get(project.id, 0)
                if folder_count == 0:
                    fld_design = ProjectFolder(
                        project_id=project.id,
                        gdrive_folder_id=f"gdrive-fld-design-{project.id}",
                        parent_id=None,
                        sort_order=1,
                        name="Stage 2: Design Files"
                    )
                    fld_supply = ProjectFolder(
                        project_id=project.id,
                        gdrive_folder_id=f"gdrive-fld-supply-{project.id}",
                        parent_id=None,
                        sort_order=2,
                        name="Stage 3: Product Supply"
                    )
                    db.add(fld_design)
                    db.add(fld_supply)
                    db.commit()
                    
                    # Add sub-folder under Design Files
                    fld_cad = ProjectFolder(
                        project_id=project.id,
                        gdrive_folder_id=f"gdrive-fld-cad-{project.id}",
                        parent_id=fld_design.id,
                        sort_order=1,
                        name="CAD Layouts"
                    )
                    db.add(fld_cad)
                    
            # Seed default suppliers if none exist
            supplier_count = db.query(Supplier).count()
            if supplier_count == 0:
                seed_suppliers = [
                    {"id": 1, "name": "ELDC Lighting Distribution", "contact_details": "Alex Venter (Technical Procurement Lead)"},
                    {"id": 2, "name": "Delta Light", "contact_details": "Corporate Sales"},
                    {"id": 3, "name": "Supplier Corporate Business Park, JHB", "contact_details": "Account Team"}
                ]
                for s_data in seed_suppliers:
                    db_s = Supplier(**s_data)
                    db.add(db_s)
                db.commit()
                print("Database seeded with default suppliers.")

            # Seed default products if none exist
            product_count = db.query(Product).count()
            if product_count == 0:
                seed_products = [
                    {
                        "sku": "28402 9240 FW",
                        "name": "Downlight - Entero RD-S 14W 2700K 30° IP20 White",
                        "family": "Entero RD-S",
                        "category": "Downlight",
                        "brand": "Delta Light",
                        "cost_price": 2416.37,
                        "retail_price": 3835.50,
                        "trade_price": 3451.95,
                        "stock_level": 100,
                        "reorder_level": 100,
                        "lead_time": "6-8 Weeks",
                        "origin": "Import",
                        "color": "White",
                        "dimmable": "Yes",
                        "dimming_protocol": "Driver Dependent",
                        "driver_incl": "No",
                        "light_source_incl": "Yes",
                        "light_source_type": "LED",
                        "kelvin": "2700K",
                        "beam_angle": "30°",
                        "cri": "90",
                        "ip_rating": "IP20",
                        "system_power": 14.0,
                        "lighting_type": "Architectural",
                        "cutout": "Ø76mm",
                        "driver_spec": "- External or Remote Driver (Check Driver Wetworks)\n- 1 Fitting per Driver\n- Direct Connection\n- Max Distance(Driver>Fitting): 1m away using 0.5mm cable"
                    },
                    {
                        "sku": "28402 9240 B",
                        "name": "Downlight - Entero RD-S 14W 2700K 30° IP20 Black",
                        "family": "Entero RD-S",
                        "category": "Downlight",
                        "brand": "Delta Light",
                        "cost_price": 2416.37,
                        "retail_price": 3835.50,
                        "trade_price": 3451.95,
                        "stock_level": 85,
                        "reorder_level": 100,
                        "lead_time": "6-8 Weeks",
                        "origin": "Import",
                        "color": "Black",
                        "dimmable": "Yes",
                        "dimming_protocol": "Driver Dependent",
                        "driver_incl": "No",
                        "light_source_incl": "Yes",
                        "light_source_type": "LED",
                        "kelvin": "2700K",
                        "beam_angle": "30°",
                        "cri": "90",
                        "ip_rating": "IP20",
                        "system_power": 14.0,
                        "lighting_type": "Architectural",
                        "cutout": "Ø76mm",
                        "driver_spec": "- External or Remote Driver (Check Driver Wetworks)\n- 1 Fitting per Driver\n- Direct Connection\n- Max Distance(Driver>Fitting): 1m away using 0.5mm cable"
                    }
                ]
                for p_data in seed_products:
                    db_p = Product(**p_data)
                    db.add(db_p)
                print("Database seeded with default lighting products.")

            # Seed default lookup values if none exist
            lookup_count = db.query(LookupValue).count()
            if lookup_count == 0:
                default_lookups = [
                    # client_type
                    {"category": "client_type", "label": "Architect", "value": "Architect", "sort_order": 1, "metadata_json": {"color": "info"}},
                    {"category": "client_type", "label": "Developer", "value": "Developer", "sort_order": 2, "metadata_json": {"color": "success"}},
                    {"category": "client_type", "label": "Interior", "value": "Interior", "sort_order": 3, "metadata_json": {"color": "warning"}},
                    {"category": "client_type", "label": "Private", "value": "Private", "sort_order": 4, "metadata_json": {"color": "default"}},
                    # loss_reason
                    {"category": "loss_reason", "label": "Price too high", "value": "Price too high", "sort_order": 1, "metadata_json": None},
                    {"category": "loss_reason", "label": "Competitor selected", "value": "Competitor selected", "sort_order": 2, "metadata_json": None},
                    {"category": "loss_reason", "label": "Project cancelled", "value": "Project cancelled", "sort_order": 3, "metadata_json": None},
                    {"category": "loss_reason", "label": "No response", "value": "No response", "sort_order": 4, "metadata_json": None},
                    {"category": "loss_reason", "label": "Other", "value": "Other", "sort_order": 5, "metadata_json": None},
                    # project_status
                    {"category": "project_status", "label": "On track", "value": "On track", "sort_order": 1, "metadata_json": {"color": "success"}},
                    {"category": "project_status", "label": "Delayed", "value": "Delayed", "sort_order": 2, "metadata_json": {"color": "warning"}},
                    {"category": "project_status", "label": "At risk", "value": "At risk", "sort_order": 3, "metadata_json": {"color": "danger"}},
                    {"category": "project_status", "label": "Completed", "value": "Completed", "sort_order": 4, "metadata_json": {"color": "info"}},
                    # delay_reason
                    {"category": "delay_reason", "label": "Client approval delay", "value": "Client approval delay", "sort_order": 1, "metadata_json": None},
                    {"category": "delay_reason", "label": "Supply chain delay", "value": "Supply chain delay", "sort_order": 2, "metadata_json": None},
                    {"category": "delay_reason", "label": "Site condition", "value": "Site condition", "sort_order": 3, "metadata_json": None},
                    {"category": "delay_reason", "label": "Budget constraint", "value": "Budget constraint", "sort_order": 4, "metadata_json": None},
                    {"category": "delay_reason", "label": "Other", "value": "Other", "sort_order": 5, "metadata_json": None},
                ]
                for l_data in default_lookups:
                    db_l = LookupValue(**l_data)
                    db.add(db_l)
                db.commit()
                print("Database seeded with default lookup values.")

            # Seed default project tickets if none exist
            from models.orm_models import ProjectTicket
            ticket_count = db.query(ProjectTicket).count()
            if ticket_count == 0:
                sample_project_tickets = [
                    {
                        "ticket_number": "PM-TKT-001",
                        "project_id": 2,
                        "project_name": "Villa Z",
                        "client_name": "Marco Esteves",
                        "pm_name": "Dani",
                        "stage": "Stage 5: Installation & Snagging",
                        "title": "Master suite en-suite ceiling cutout misalignment",
                        "description": "The ceiling drywall cutout for the Entero RD-S downlight in the master bathroom was drilled 50mm too close to the shower glass partition. Requires ceiling patch and re-cut before final skim coat.",
                        "ticket_type": "Site Snag / Defect",
                        "priority": "High",
                        "status": "In progress",
                        "location_area": "Master Bathroom - Zone 2",
                        "fitting_code": "DL-01 Downlight",
                        "cost_impact": 1200.0,
                        "schedule_impact_days": 2,
                        "raised_by": "Dani",
                        "assigned_to": "Drywall Contractor",
                        "due_date": "2026-06-05",
                        "attachments_json": [],
                        "comments_json": [
                            {"sender": "Dani", "text": "Contractor notified on site. Awaiting re-skim confirmation.", "date": "24 May 2026"}
                        ],
                        "created_at": "24 May 2026",
                        "updated_at": "24 May 2026"
                    },
                    {
                        "ticket_number": "PM-TKT-002",
                        "project_id": 1,
                        "project_name": "Upper Primrose",
                        "client_name": "Sarah Venter",
                        "pm_name": "Martin",
                        "stage": "Stage 3: Detail Design",
                        "title": "Kitchen island joinery profile dimming driver RFI",
                        "description": "Joinery sub-contractor requesting clarification on remote driver location and maximum secondary cable run distance for the recessed LED profile underneath the marble countertop.",
                        "ticket_type": "RFI / Site Query",
                        "priority": "Medium",
                        "status": "Open",
                        "location_area": "Kitchen Island Joinery",
                        "fitting_code": "STR-02 LED Strip",
                        "cost_impact": 0.0,
                        "schedule_impact_days": 0,
                        "raised_by": "Martin",
                        "assigned_to": "Electrical Lead",
                        "due_date": "2026-06-10",
                        "attachments_json": [],
                        "comments_json": [],
                        "created_at": "22 May 2026",
                        "updated_at": "22 May 2026"
                    },
                    {
                        "ticket_number": "PM-TKT-003",
                        "project_id": 3,
                        "project_name": "Tambor 9",
                        "client_name": "Liezel du Toit",
                        "pm_name": "Alex",
                        "stage": "Stage 2: Schematic Design",
                        "title": "Living room chandelier drop height client variation",
                        "description": "Client requested increasing the overall feature pendant drop from 1800mm to 2400mm due to double-volume ceiling height revision on the latest architectural drawings.",
                        "ticket_type": "Design Revision",
                        "priority": "Critical",
                        "status": "Awaiting Sign-off",
                        "location_area": "Double Volume Living Room",
                        "fitting_code": "CH-01 Feature Pendant",
                        "cost_impact": 4500.0,
                        "schedule_impact_days": 3,
                        "raised_by": "Alex",
                        "assigned_to": "Dani",
                        "due_date": "2026-05-30",
                        "attachments_json": [],
                        "comments_json": [
                            {"sender": "Alex", "text": "Revised suspension cable quote requested from supplier.", "date": "20 May 2026"}
                        ],
                        "created_at": "20 May 2026",
                        "updated_at": "20 May 2026"
                    },
                    {
                        "ticket_number": "PM-TKT-004",
                        "project_id": 4,
                        "project_name": "Singita Elela",
                        "client_name": "Thabo Khumalo",
                        "pm_name": "Merlyn",
                        "stage": "Stage 4: Procurement",
                        "title": "Outdoor pathway IP67 bollard supplier lead time hold",
                        "description": "Supplier confirmed an 8-week manufacturing lead time on custom dark bronze bollards. Need PM approval to expedite air freight or specify local alternative to avoid delaying Phase 1 landscaping handover.",
                        "ticket_type": "Procurement Delay",
                        "priority": "High",
                        "status": "Open",
                        "location_area": "External Boardwalk Pathway",
                        "fitting_code": "BL-04 IP67 Bollard",
                        "cost_impact": 0.0,
                        "schedule_impact_days": 14,
                        "raised_by": "Merlyn",
                        "assigned_to": "Procurement Team",
                        "due_date": "2026-06-01",
                        "attachments_json": [],
                        "comments_json": [],
                        "created_at": "18 May 2026",
                        "updated_at": "18 May 2026"
                    }
                ]
                for t_data in sample_project_tickets:
                    db_t = ProjectTicket(**t_data)
                    db.add(db_t)
                db.commit()
                print("Database seeded with default project tickets.")

            # Ensure legacy manual payments in orders table are cleaned and recalculated strictly from OrderPaymentAllocation
            try:
                from models.orm_models import Order
                from routes.payments import recalc_order_payments
                all_orders = db.query(Order).all()
                for ord_obj in all_orders:
                    recalc_order_payments(db, ord_obj.po_number or str(ord_obj.id))
                print(f"Database migration: recalculated {len(all_orders)} order payments strictly from authentic Palladium allocations.")
            except Exception as pay_clean_err:
                print(f"Database migration order payments cleanup notice: {pay_clean_err}")

            print("Database initialized & seeded with default folders.")
        except Exception as seed_err:
            print(f"Seeding error: {seed_err}")
        finally:
            db.close()
    except Exception as e:
        print(f"DB Init Error: {e}")

def run_quick_schema_check():
    from database.cloud_sql import engine, Base
    from sqlalchemy import text, inspect
    try:
        # Ensure all new ORM tables (including logistics_*) exist immediately on boot
        Base.metadata.create_all(bind=engine)
        with engine.connect() as conn:
            insp = inspect(engine)
            tables = insp.get_table_names()
            if 'orders' in tables:
                o_cols = [c['name'] for c in insp.get_columns('orders')]
                if 'vat_percentage' not in o_cols:
                    conn.execute(text("ALTER TABLE orders ADD COLUMN vat_percentage FLOAT DEFAULT 15.0;"))
                    conn.commit()
            if 'order_items' in tables:
                oi_cols = [c['name'] for c in insp.get_columns('order_items')]
                if 'stock_available' not in oi_cols:
                    conn.execute(text("ALTER TABLE order_items ADD COLUMN stock_available FLOAT DEFAULT 0.0;"))
                    conn.commit()

        # Synchronous Auto-Healing for orphaned allocations (e.g. LED: prefix mismatches like IN-000000164)
        heal_orphaned_allocations()
    except Exception as e:
        print(f"Schema check / healing error: {e}")

def heal_orphaned_allocations():
    """
    Scans for active ProcurementAllocations where order_item_id IS NULL and order_id IS NOT NULL.
    Uses supplier prefix-stripping matching to link to the proper OrderItem and recalculates
    invoicing / purchase histories so no manual unallocating or reallocating is ever required.
    Runs synchronously on container boot for both Staging and Main.
    """
    from database.cloud_sql import SessionLocal
    from models.orm_models import ProcurementAllocation, OrderItem, Order
    from routes.invoicing import find_best_item_match as inv_match, recalc_order_item_invoicing
    from datetime import datetime, timezone

    db = SessionLocal()
    try:
        orphans = db.query(ProcurementAllocation).filter(
            ProcurementAllocation.status == "Active",
            ProcurementAllocation.order_item_id.is_(None),
            ProcurementAllocation.order_id.isnot(None)
        ).all()

        if not orphans:
            return

        print(f"Startup Auto-Healing: Found {len(orphans)} orphaned active allocations. Attempting repair...")
        repaired_items = set()
        for alloc in orphans:
            ord_id = alloc.order_id
            ord_obj = None
            if str(ord_id).isdigit():
                ord_obj = db.query(Order).filter(Order.id == int(ord_id)).first()
            if not ord_obj:
                ord_obj = db.query(Order).filter(Order.po_number == str(ord_id)).first()

            cand_items = []
            if ord_obj:
                cand_items = db.query(OrderItem).filter(OrderItem.order_id.in_([ord_obj.po_number, str(ord_obj.id)])).all()
            elif alloc.project_id:
                cand_items = db.query(OrderItem).filter(
                    OrderItem.order_id.in_([str(o.id) for o in db.query(Order).filter(Order.project_id == alloc.project_id).all()] + 
                                           [o.po_number for o in db.query(Order).filter(Order.project_id == alloc.project_id).all() if o.po_number])
                ).all()

            if cand_items and alloc.sku:
                matched_item = inv_match(cand_items, alloc.sku)
                if matched_item:
                    alloc.order_item_id = str(matched_item.id)
                    alloc.fitting_code = matched_item.code or alloc.fitting_code
                    db.flush()

                    if alloc.allocation_type == "INVOICE":
                        repaired_items.add(matched_item)
                    elif alloc.allocation_type == "PO":
                        # Repair PO purchase history
                        matched_item.po_ref = alloc.source_doc_no
                        matched_item.po_qty_ordered = (matched_item.po_qty_ordered or 0) + int(alloc.allocated_qty or 0)
                        p_hist = list(matched_item.purchase_history or [])
                        p_hist.append({
                            "id": alloc.source_doc_no,
                            "ref": alloc.source_doc_no,
                            "qty": alloc.allocated_qty,
                            "cost": alloc.unit_cost,
                            "supplier": alloc.vendor_name,
                            "date": str(alloc.doc_date).split("T")[0] if alloc.doc_date else datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                            "eta": alloc.eta,
                            "by": alloc.allocated_by_name or "Startup Healing"
                        })
                        matched_item.purchase_history = p_hist
                    elif alloc.allocation_type == "GRN":
                        # Repair GRN receiving history
                        matched_item.received_qty = (matched_item.received_qty or 0) + int(alloc.allocated_qty or 0)
                        r_hist = list(matched_item.receiving_history or [])
                        r_hist.append({
                            "id": alloc.source_doc_no,
                            "ref": alloc.source_doc_no,
                            "qty": alloc.allocated_qty,
                            "supplier": alloc.vendor_name,
                            "date": str(alloc.doc_date).split("T")[0] if alloc.doc_date else datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                            "by": alloc.allocated_by_name or "Startup Healing"
                        })
                        matched_item.receiving_history = r_hist

        for it in repaired_items:
            recalc_order_item_invoicing(db, it)

        db.commit()
        print(f"Startup Auto-Healing: Successfully healed orphaned allocations ({len(orphans)} processed).")
    except Exception as heal_err:
        db.rollback()
        print(f"Startup Auto-Healing notice: {heal_err}")
    finally:
        db.close()


@app.on_event("startup")
async def startup_event():
    run_quick_schema_check()
    import threading
    threading.Thread(target=init_db, daemon=True).start()
    try:
        from services.master_sync_service import start_15min_sync_scheduler
        start_15min_sync_scheduler()
    except Exception as sched_err:
        print(f"Failed to start 15-min sync scheduler: {sched_err}")

if __name__ == "__main__":
    # optimized for Windows auto-reload
    uvicorn.run(
        "main:app", 
        host="127.0.0.1", 
        port=8000, 
        reload=True,
        reload_dirs=["."], 
        reload_excludes=[".venv", "venv", "node_modules", "__pycache__"]
    )
