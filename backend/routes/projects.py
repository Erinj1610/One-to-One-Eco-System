# Force rebuild of backend container - July 10 2026
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database.cloud_sql import get_db
from models.orm_models import Project, Quote, FeeStatus, KanbanState
from pydantic import BaseModel

class QuoteCreate(BaseModel):
    phase_name: str

router = APIRouter()
public_router = APIRouter()

from typing import Optional, Any

class ProjectSchema(BaseModel):
    name: Optional[str] = "New Project"
    project_key: Optional[str] = None
    client_name: Optional[str] = None
    pm_name: Optional[str] = None
    offering: Optional[str] = None
    sqm: Optional[str] = None
    status: Optional[str] = "On track"
    deadline: Optional[str] = "TBD"
    start_date: Optional[str] = None
    delay_reason: Optional[str] = None
    complete_status: Optional[str] = "Ongoing"
    target_margin: float = 0.0
    actual_margin: float = 0.0
    s1: Optional[str] = ""
    s2: Optional[str] = ""
    s3: Optional[str] = ""
    s4: Optional[str] = ""
    s5: Optional[str] = ""
    project_metadata: Optional[dict] = None

class BulkDeleteProjectsSchema(BaseModel):
    project_keys: list[str]

@router.post("/bulk-delete")
def bulk_delete_projects(payload: BulkDeleteProjectsSchema, db: Session = Depends(get_db)):
    keys = payload.project_keys
    if not keys:
        raise HTTPException(status_code=400, detail="No project keys provided")
        
    projects = db.query(Project).filter(Project.project_key.in_(keys)).all()
    if not projects:
        return {"message": "No matching projects found to delete"}
        
    from models.orm_models import Order
    for project in projects:
        has_orders = db.query(Order).filter(Order.project_key == project.project_key).first() is not None
        has_design_fee = (project.design_fee and project.design_fee > 0) or any(getattr(project, s) for s in ["s1", "s2", "s3", "s4", "s5"])
        if has_orders or has_design_fee:
            raise HTTPException(
                status_code=400, 
                detail=f"Deletion blocked: Project '{project.name}' has active design fees or orders"
            )
        
    try:
        from models.orm_models import (
            OrderItem, ProjectFieldValue, ProjectPhase, 
            Proposal, BOQ, Invoice, Document, Quote, ProjectFolder
        )
        
        found_keys = [p.project_key for p in projects]
        found_ids = [p.id for p in projects]
        
        # 1. Cascade delete orders and items linked to these project keys (should be 0 since we blocked above, but keep for safety/completeness)
        db.query(OrderItem).filter(OrderItem.order_id.in_(
            db.query(Order.po_number).filter(Order.project_key.in_(found_keys))
        )).delete(synchronize_session=False)
        db.query(Order).filter(Order.project_key.in_(found_keys)).delete(synchronize_session=False)
            
        # 2. Deletes by project.id
        db.query(ProjectFieldValue).filter(ProjectFieldValue.project_id.in_(found_ids)).delete(synchronize_session=False)
        db.query(ProjectPhase).filter(ProjectPhase.project_id.in_(found_ids)).delete(synchronize_session=False)
        db.query(Proposal).filter(Proposal.project_id.in_(found_ids)).delete(synchronize_session=False)
        db.query(BOQ).filter(BOQ.project_id.in_(found_ids)).delete(synchronize_session=False)
        db.query(Document).filter(Document.project_id.in_(found_ids)).delete(synchronize_session=False)
        db.query(Quote).filter(Quote.project_id.in_(found_ids)).delete(synchronize_session=False)
        db.query(ProjectFolder).filter(ProjectFolder.project_id.in_(found_ids)).delete(synchronize_session=False)
        
        # Nullify project references on invoices
        db.query(Invoice).filter(Invoice.project_id.in_(found_ids)).update({"project_id": None}, synchronize_session=False)

        # 3. Delete project rows
        for project in projects:
            db.delete(project)
        db.commit()
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Database constraint violation: {str(e)}")
        
    return {"message": f"Successfully deleted {len(projects)} projects and their dependencies"}

DEFAULT_DESIGN_FEE_RATES = {
    "currency_rates": {
        "usdConv": 20.00
    },
    "phase_multipliers": {
        "schematicPercent": 0.80,
        "finalPercent": 0.65,
        "siteSupportPercent": 0.2272,
        "commissioningPercent": 0.1070
    },
    "area_rates": {
        "experiential_living": { "archFitting": 1050.00, "conceptLighting": 180.00 },
        "secondary_living": { "archFitting": 750.00, "conceptLighting": 105.00 },
        "non_experiential_living": { "archFitting": 300.00, "conceptLighting": 30.00 },
        "experiential_landscape": { "archFitting": 825.00, "conceptLighting": 140.00 },
        "secondary_landscape": { "archFitting": 525.00, "conceptLighting": 55.00 }
    },
    "default_discounts": {
        "designDiscountRate": 0.20,
        "archDiscountRate": 0.04
    },
    "signature_consultant_flat": {
        "siteSupport": 4000.00,
        "commissioning": 4000.00
    }
}

def get_active_global_design_rates(db: Session) -> dict:
    from models.orm_models import TemplateConfig
    config = db.query(TemplateConfig).filter(TemplateConfig.template_key == "DESIGN_FEE_RATES").first()
    if config and config.config_json:
        return config.config_json
    return DEFAULT_DESIGN_FEE_RATES

@router.post("/")
def create_project(project: ProjectSchema, db: Session = Depends(get_db)):
    # Generate project key if not provided
    p_key = project.project_key
    if not p_key:
        p_key = (project.name or 'new-project').lower().strip().replace(' ', '-')
    
    # Ensure uniqueness or update existing record
    existing = db.query(Project).filter(Project.project_key == p_key).first()
    if existing:
        existing.name = project.name or existing.name
        if project.client_name is not None: existing.client_name = project.client_name
        if project.pm_name is not None: existing.pm_name = project.pm_name
        if project.offering is not None: existing.offering = project.offering
        if project.sqm is not None: existing.sqm = project.sqm
        if project.status is not None: existing.status = project.status
        if project.deadline is not None: existing.deadline = project.deadline
        if project.start_date is not None: existing.start_date = project.start_date
        if project.delay_reason is not None: existing.delay_reason = project.delay_reason
        if project.complete_status is not None: existing.complete_status = project.complete_status
        if project.target_margin: existing.target_margin = project.target_margin
        if project.actual_margin: existing.actual_margin = project.actual_margin
        if project.s1: existing.s1 = project.s1
        if project.s2: existing.s2 = project.s2
        if project.s3: existing.s3 = project.s3
        if project.s4: existing.s4 = project.s4
        if project.s5: existing.s5 = project.s5
        if project.project_metadata is not None:
            cur_meta = dict(existing.project_metadata) if isinstance(existing.project_metadata, dict) else {}
            cur_meta.update(project.project_metadata)
            existing.project_metadata = cur_meta
        db.commit()
        db.refresh(existing)
        return existing

    active_rates = get_active_global_design_rates(db)

    new_project = Project(
        name=project.name or "New Project",
        project_key=p_key,
        client_name=project.client_name,
        pm_name=project.pm_name,
        offering=project.offering,
        sqm=project.sqm,
        status=project.status or "On track",
        deadline=project.deadline or "TBD",
        start_date=project.start_date or "",
        delay_reason=project.delay_reason or "None",
        complete_status=project.complete_status or "Ongoing",
        target_margin=project.target_margin or 39.0,
        actual_margin=project.actual_margin or 39.0,
        s1=project.s1 or "",
        s2=project.s2 or "",
        s3=project.s3 or "",
        s4=project.s4 or "",
        s5=project.s5 or "",
        design_fee_rates_snapshot=active_rates,
        design_fee_rates_original=active_rates,
        project_metadata=project.project_metadata or {}
    )
    db.add(new_project)
    db.commit()
    db.refresh(new_project)
    return new_project

@router.post("/{project_id}/resync-design-rates")
def resync_project_design_rates(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    active_rates = get_active_global_design_rates(db)
    project.design_fee_rates_snapshot = active_rates
    db.commit()
    db.refresh(project)
    return {"message": "Project design fee rates resynced to latest global settings", "rates": project.design_fee_rates_snapshot}

@router.post("/{project_id}/revert-design-rates")
def revert_project_design_rates(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if project.design_fee_rates_original:
        project.design_fee_rates_snapshot = project.design_fee_rates_original
    else:
        project.design_fee_rates_snapshot = get_active_global_design_rates(db)
        
    db.commit()
    db.refresh(project)
    return {"message": "Project design fee rates reverted to original creation snapshot", "rates": project.design_fee_rates_snapshot}

class ReconcileProjectSchema(BaseModel):
    project_key: str
    proj_name: str
    client_company: str
    orders: dict

@router.post("/reconcile-project-bulk")
def reconcile_single_project_bulk(payload: ReconcileProjectSchema, db: Session = Depends(get_db)):
    from models.orm_models import Order, OrderItem, Project
    
    proj_key = payload.project_key
    proj_name = payload.proj_name
    client_company = payload.client_company
    orders_dict = payload.orders
        
    try:
        def safe_int(v):
            try:
                if v is None or v == "":
                    return 0
                val = int(float(v))
                if val > 2147483647:
                    return 2147483647
                if val < -2147483648:
                    return -2147483648
                return val
            except (ValueError, TypeError):
                return 0

        # 1. Resolve or Auto-create Project
        project = db.query(Project).filter(Project.project_key == proj_key).first()
        if not project:
            project = Project(
                name=proj_name,
                project_key=proj_key,
                client_name=client_company,
                status="On track",
                complete_status="Ongoing"
            )
            db.add(project)
            db.flush() # Populate project.id
        elif client_company and client_company != "—" and not project.client_name:
            project.client_name = client_company

        # 1a. Extract PM / Sales Rep from order batch and attach directly to project.pm_name
        first_order = next(iter(orders_dict.values()), {}) if orders_dict else {}
        extracted_pm = first_order.get("pmName") or first_order.get("salesRep") or first_order.get("pm")
        if extracted_pm and extracted_pm != "—" and extracted_pm != "Select Project Manager...":
            project.pm_name = extracted_pm

        # 1b. Auto-create or link Client entity in clients table
        if client_company and client_company != "—":
            from models.orm_models import Client
            existing_client = db.query(Client).filter(Client.company == client_company).first()
            if not existing_client:
                existing_client = db.query(Client).filter(Client.name == client_company).first()
            if not existing_client:
                new_client = Client(
                    name=client_company,
                    company=client_company,
                    status="Active",
                    lifetime_revenue=0.0
                )
                db.add(new_client)
                db.flush()

        for order_id, order in orders_dict.items():
            pm_candidate = order.get("pmName") or order.get("pm") or order.get("salesRep")
            if pm_candidate and pm_candidate != "—" and pm_candidate != "Select Project Manager...":
                try:
                    from sqlalchemy import text
                    res = db.execute(text("SELECT id FROM employees WHERE name = :name"), {"name": pm_candidate}).first()
                    if not res:
                        db.execute(text("""
                            INSERT INTO employees (name, role, department)
                            VALUES (:name, 'Project Manager', 'Design')
                        """), {"name": pm_candidate})
                        db.flush()
                except Exception:
                    pass

            # 2. Reset/Wipe existing Order items and document relationships in PostgreSQL
            db.query(OrderItem).filter(OrderItem.order_id == order_id).delete(synchronize_session=False)
            db.query(Order).filter(Order.po_number == order_id).delete(synchronize_session=False)
            db.flush()
            
            # 3. Create clean Order row
            db_order = Order(
                project_id=project.id,
                project_key=proj_key,
                po_number=order_id,
                supplier_name=order.get("supplier", "Multiple Suppliers"),
                items_count=len(order.get("itemsList", [])),
                value=float(order.get("value", 0.0)),
                paid=float(order.get("paid", 0.0)),
                outstanding=float(order.get("outstanding", 0.0)),
                status=order.get("status", "Processing"),
                eta=order.get("eta", "—"),
                quote_name=order.get("quote_name", "General Spec"),
                packing_lists=order.get("packingLists", []),
                delivery_notes=order.get("deliveryNotes", []),
                purchase_orders=order.get("purchaseOrders", []),
                goods_received_notes=order.get("goodsReceivedNotes", []),
                client_invoices=order.get("clientInvoices", []),
                order_date=order.get("orderDate"),
                quotation_sent_date=order.get("quotationSentDate"),
                pf_date=order.get("pfDate"),
                payments=order.get("payments", []),
                deposit_percentage=float(order.get("depositPercentage")) if order.get("depositPercentage") is not None else (float(order.get("deposit_percentage")) if order.get("deposit_percentage") is not None else None),
                deposit_value=float(order.get("depositValue")) if order.get("depositValue") is not None else (float(order.get("deposit_value")) if order.get("deposit_value") is not None else None),
                deposit_invoice_sent=order.get("depositInvoiceSent"),
                deposit_payment_date=order.get("depositPaymentDate"),
                balance_value=float(order.get("balanceValue")) if order.get("balanceValue") is not None else None,
                balance_payment_date=order.get("balancePaymentDate"),
                notes=order.get("notes")
            )
            db.add(db_order)
            
            # 4. Create clean OrderItem rows in batch (excluding obsolete manual credits, as all credits come from Palladium ERP)
            for item in order.get("itemsList", []):
                raw_item_qty = safe_int(item.get("qty", 0))
                is_credit_val = bool(item.get("isCredit") or item.get("is_credit") or raw_item_qty < 0 or item.get("type") in ("Credit", "Credit Note", "Custom Credit") or str(item.get("id", "")).startswith("C-"))
                if is_credit_val:
                    continue

                db_item = OrderItem(
                    id=item.get("id"),
                    order_id=order_id,
                    qty=raw_item_qty,
                    type=item.get("type"),
                    one_one_code=item.get("oneOneCode"),
                    code=item.get("code"),
                    description=item.get("description"),
                    floor=item.get("floor"),
                    area=item.get("area"),
                    dimming=item.get("dimming"),
                    brand=item.get("brand"),
                    supplier=item.get("supplier"),
                    unit_cost=float(item.get("unitCost", 0.0)),
                    unit_trade=float(item.get("unitTrade", 0.0)),
                    unit_retail=float(item.get("unitRetail", 0.0)),
                    selection=item.get("selection"),
                    stock_status=item.get("stockStatus"),
                    eta=item.get("eta"),
                    po_ref=item.get("poRef"),
                    po_qty_ordered=safe_int(item.get("poQtyOrdered", 0)),
                    po_eta=item.get("poEta"),
                    invoice_qty=safe_int(item.get("invoiceQty", 0)),
                    po_supplier=item.get("poSupplier"),
                    po_date=item.get("poDate"),
                    received_qty=safe_int(item.get("receivedQty", 0)),
                    received_date=item.get("receivedDate"),
                    invoice_ref=item.get("invoiceRef"),
                    invoice_date=item.get("invoiceDate"),
                    invoice_value=float(item.get("invoiceValue", 0.0)),
                    delivery_qty=safe_int(item.get("deliveryQty", 0)),
                    delivery_date=item.get("deliveryDate"),
                    delivery_status=item.get("deliveryStatus", "Pending"),
                    delivery_history=item.get("deliveryHistory", []),
                    purchase_history=item.get("purchaseHistory", []),
                    receiving_history=item.get("receivingHistory", []),
                    invoice_history=item.get("invoiceHistory", []),
                    stock_on_hand=safe_int(item.get("stockOnHand", 0)),
                    is_credit=False,
                    item_type=item.get("itemType", "Hardware"),
                    notes=item.get("notes")
                )
                db.add(db_item)
                
        db.commit()
        return {"success": True, "message": f"Project '{proj_name}' bulk sync completed successfully."}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Database transaction error for project {proj_name}: {str(e)}")


@router.put("/{project_key}")
def update_project_relational(project_key: str, project_data: ProjectSchema, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.project_key == project_key).first()
    if not project and project_data.project_key:
        project = db.query(Project).filter(Project.project_key == project_data.project_key).first()
    if not project:
        project = db.query(Project).filter(Project.name == project_key).first()
    if not project and project_data.name:
        project = db.query(Project).filter(Project.name == project_data.name).first()
    if not project:
        normalized_name = project_key.replace('-', ' ')
        project = db.query(Project).filter(Project.name.ilike(normalized_name)).first()

    if not project:
        active_rates = get_active_global_design_rates(db)
        project = Project(
            name=project_data.name or "New Project",
            project_key=project_data.project_key or project_key,
            client_name=project_data.client_name,
            pm_name=project_data.pm_name,
            offering=project_data.offering,
            sqm=project_data.sqm,
            status=project_data.status or "On track",
            deadline=project_data.deadline or "TBD",
            start_date=project_data.start_date or "",
            delay_reason=project_data.delay_reason or "None",
            complete_status=project_data.complete_status or "Ongoing",
            target_margin=project_data.target_margin or 39.0,
            actual_margin=project_data.actual_margin or 39.0,
            s1=project_data.s1,
            s2=project_data.s2,
            s3=project_data.s3,
            s4=project_data.s4,
            s5=project_data.s5,
            design_fee_rates_snapshot=active_rates,
            design_fee_rates_original=active_rates,
            project_metadata=project_data.project_metadata or {}
        )
        db.add(project)
        db.commit()
        db.refresh(project)
        return project

    # If project key changed (e.g. from draft key to final project name key)
    if project_data.project_key and project_data.project_key != project.project_key:
        target_key = project_data.project_key
        candidate_key = target_key
        counter = 1
        while db.query(Project).filter(Project.project_key == candidate_key, Project.id != project.id).first():
            candidate_key = f"{target_key}-{counter}"
            counter += 1

        old_pk = project.project_key
        project.project_key = candidate_key
        from models.orm_models import Order, DesignFee
        db.query(Order).filter(Order.project_key == old_pk).update({"project_key": candidate_key, "project_full_name": project_data.name}, synchronize_session=False)
        db.query(DesignFee).filter(DesignFee.project_key == old_pk).update({"project_key": candidate_key}, synchronize_session=False)

    project.name = project_data.name
    project.client_name = project_data.client_name
    project.pm_name = project_data.pm_name
    project.offering = project_data.offering
    project.sqm = project_data.sqm
    project.status = project_data.status
    project.deadline = project_data.deadline
    if project_data.start_date is not None:
        project.start_date = project_data.start_date
    if project_data.delay_reason is not None:
        project.delay_reason = project_data.delay_reason
    project.complete_status = project_data.complete_status
    project.target_margin = project_data.target_margin
    project.actual_margin = project_data.actual_margin
    project.s1 = project_data.s1
    project.s2 = project_data.s2
    project.s3 = project_data.s3
    project.s4 = project_data.s4
    project.s5 = project_data.s5
    if project_data.project_metadata is not None:
        cur_meta = dict(project.project_metadata) if isinstance(project.project_metadata, dict) else {}
        cur_meta.update(project_data.project_metadata)
        project.project_metadata = cur_meta

    # Also update or insert matching records in the design_fees table
    import json
    from models.orm_models import DesignFee

    for s_val in [project_data.s1, project_data.s2, project_data.s3, project_data.s4, project_data.s5]:
        if s_val and isinstance(s_val, str) and s_val.strip() and s_val != "null":
            try:
                f_data = json.loads(s_val)
                fee_ref = f_data.get("id")
                if fee_ref:
                    existing_fee = db.query(DesignFee).filter(DesignFee.fee_ref == fee_ref).first()
                    if existing_fee:
                        existing_fee.name = f_data.get("name", existing_fee.name)
                        existing_fee.sqm = float(f_data.get("sqm", existing_fee.sqm or 1000))
                        existing_fee.landscape_sqm = float(f_data.get("landscapeSqm", existing_fee.landscape_sqm or 500))
                        existing_fee.fee_type = f_data.get("proposalType", existing_fee.fee_type or "Signature")
                        existing_fee.flat_base_fee = float(f_data.get("flatBaseFee", existing_fee.flat_base_fee or 50000))
                        existing_fee.fee_value = float(f_data.get("feeValue", existing_fee.fee_value or 0))
                        existing_fee.paid = float(f_data.get("paid", existing_fee.paid or 0))
                        existing_fee.outstanding = float(f_data.get("outstanding", existing_fee.outstanding or 0))
                        existing_fee.margin = float(f_data.get("margin", existing_fee.margin or 18))
                        existing_fee.status = f_data.get("status", existing_fee.status or "Draft")
                        existing_fee.fee_json = f_data
                    else:
                        new_fee = DesignFee(
                            fee_ref=fee_ref,
                            project_id=project.id,
                            project_key=project_key,
                            name=f_data.get("name", "Design Fee"),
                            sqm=float(f_data.get("sqm", 1000)),
                            landscape_sqm=float(f_data.get("landscapeSqm", 500)),
                            fee_type=f_data.get("proposalType", "Signature"),
                            flat_base_fee=float(f_data.get("flatBaseFee", 50000)),
                            fee_value=float(f_data.get("feeValue", 0)),
                            paid=float(f_data.get("paid", 0)),
                            outstanding=float(f_data.get("outstanding", 0)),
                            margin=float(f_data.get("margin", 18)),
                            status=f_data.get("status", "Draft"),
                            creation_date=f_data.get("dateCreated"),
                            fee_json=f_data
                        )
                        db.add(new_fee)
            except Exception as e:
                print(f"Error syncing DesignFee row: {e}")

    db.commit()
    db.refresh(project)
    return {"status": "ok", "message": f"Project '{project_key}' updated successfully", "project_key": project.project_key}

@router.post("/{project_key}/design-fee")
def create_project_design_fee(project_key: str, fee_data: dict, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.project_key == project_key).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    import json
    from models.orm_models import DesignFee

    fee_ref = fee_data.get("id", "DF-101")
    new_fee = DesignFee(
        fee_ref=fee_ref,
        project_id=project.id,
        project_key=project_key,
        name=fee_data.get("name", "Design Fee"),
        sqm=float(fee_data.get("sqm", 1000)),
        fee_value=float(fee_data.get("feeValue", 0)),
        paid=float(fee_data.get("paid", 0)),
        outstanding=float(fee_data.get("outstanding", 0)),
        margin=float(fee_data.get("margin", 18)),
        status=fee_data.get("status", "Draft"),
        creation_date=fee_data.get("date"),
        fee_json=fee_data
    )
    db.add(new_fee)
    
    # Also update s1..s5 columns on project for backwards compatibility
    cols = [project.s1, project.s2, project.s3, project.s4, project.s5]
    for idx in range(5):
        if not cols[idx] or cols[idx] == "null" or cols[idx] == "":
            col_name = f"s{idx+1}"
            setattr(project, col_name, json.dumps(fee_data))
            break

    db.commit()
    db.refresh(new_fee)
    return {"status": "ok", "message": f"Design fee '{fee_ref}' created in database", "id": new_fee.id}

class RelinkDesignSchema(BaseModel):
    fee_ref: str
    target_project_key: str

@router.post("/relink-design")
def relink_design_fee(payload: RelinkDesignSchema, db: Session = Depends(get_db)):
    clean_ref = payload.fee_ref.strip()
    target_project = db.query(Project).filter(Project.project_key == payload.target_project_key).first()
    if not target_project:
        raise HTTPException(status_code=404, detail="Target project not found")
        
    design = db.query(DesignFee).filter(
        (DesignFee.fee_ref == clean_ref) | (DesignFee.id == (int(clean_ref) if clean_ref.isdigit() else -1))
    ).first()
    if not design:
        raise HTTPException(status_code=404, detail="Design fee not found")
        
    old_proj = db.query(Project).filter(
        (Project.id == design.project_id) | (Project.project_key == design.project_key)
    ).first() if (design.project_id or design.project_key) else None
    old_name = old_proj.name if old_proj else ""
    
    # Move Google Drive folder atomically
    try:
        from services.google_drive_service import move_design_drive_folder
        move_design_drive_folder(
            fee_ref=design.fee_ref or clean_ref,
            old_project_name=old_name,
            new_project_name=target_project.name,
            client_name=target_project.client_name or ""
        )
    except Exception as drive_err:
        print(f"Warning: Failed to move design drive folder: {drive_err}")
        
    design.project_id = target_project.id
    design.project_key = target_project.project_key
    db.commit()
    db.refresh(design)
    return {"status": "ok", "message": f"Successfully moved design '{clean_ref}' to '{target_project.name}'"}

@router.delete("/{project_key}")
def delete_project_relational(project_key: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.project_key == project_key).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    from models.orm_models import Order
    has_orders = db.query(Order).filter(Order.project_key == project.project_key).first() is not None
    has_design_fee = (project.design_fee and project.design_fee > 0) or any(getattr(project, s) for s in ["s1", "s2", "s3", "s4", "s5"])
    if has_orders or has_design_fee:
        raise HTTPException(
            status_code=400, 
            detail=f"Deletion blocked: Project '{project.name}' has active design fees or orders"
        )

    try:
        from models.orm_models import (
            OrderItem, ProjectFieldValue, ProjectPhase, 
            Proposal, BOQ, Invoice, Document, Quote, ProjectFolder
        )
        
        # 1. Cascade delete orders (safety fallback)
        db.query(OrderItem).filter(OrderItem.order_id.in_(
            db.query(Order.po_number).filter(Order.project_key == project_key)
        )).delete(synchronize_session=False)
        db.query(Order).filter(Order.project_key == project_key).delete(synchronize_session=False)
            
        # 2. Deletes by project.id
        db.query(ProjectFieldValue).filter(ProjectFieldValue.project_id == project.id).delete(synchronize_session=False)
        db.query(ProjectPhase).filter(ProjectPhase.project_id == project.id).delete(synchronize_session=False)
        db.query(Proposal).filter(Proposal.project_id == project.id).delete(synchronize_session=False)
        db.query(BOQ).filter(BOQ.project_id == project.id).delete(synchronize_session=False)
        db.query(Document).filter(Document.project_id == project.id).delete(synchronize_session=False)
        db.query(Quote).filter(Quote.project_id == project.id).delete(synchronize_session=False)
        db.query(ProjectFolder).filter(ProjectFolder.project_id == project.id).delete(synchronize_session=False)
        
        # Nullify project references on invoices
        db.query(Invoice).filter(Invoice.project_id == project.id).update({"project_id": None}, synchronize_session=False)

        # 3. Delete project row itself
        db.delete(project)
        db.commit()
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Database constraint violation: {str(e)}")

    return {"message": "Project and its dependent records deleted successfully"}

@router.get("/")
def list_projects(db: Session = Depends(get_db)):
    try:
        projects = db.query(Project).all()
        return [{"id": p.id, "name": p.name, "fee_status": p.design_fee_status, "kanban_state": p.kanban_state} for p in projects]
    except Exception as e:
        return {"error": "Database error", "details": str(e)}

@router.put("/{project_id}/fee")
def update_master_fee(project_id: int, status: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if status == "paid":
        project.design_fee_status = FeeStatus.paid
        project.kanban_state = KanbanState.unlocked
    elif status == "unpaid":
        project.design_fee_status = FeeStatus.unpaid
        project.kanban_state = KanbanState.locked
        
    db.commit()
    db.refresh(project)
    return {"message": "Design fee and Kanban status updated", "fee_status": project.design_fee_status, "kanban_state": project.kanban_state}

@router.post("/{project_id}/quotes")
def create_quote(project_id: int, quote: QuoteCreate, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    new_quote = Quote(project_id=project_id, phase_name=quote.phase_name)
    db.add(new_quote)
    db.commit()
    db.refresh(new_quote)
    return {"message": "Quote created successfully", "id": new_quote.id}

@router.get("/{project_id}/quotes")
def list_quotes(project_id: int, db: Session = Depends(get_db)):
    quotes = db.query(Quote).filter(Quote.project_id == project_id).all()
    return [{"id": q.id, "phase_name": q.phase_name, "fulfillment": q.fulfillment_percentage, "status": q.status} for q in quotes]

# Include split relational projects listing route
from routes.projects_relational import router as relational_router, public_router as relational_public_router
router.include_router(relational_router)
public_router.include_router(relational_public_router)
