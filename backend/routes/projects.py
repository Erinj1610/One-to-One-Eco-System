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

@public_router.get("/all")
@router.get("/all")
def list_all_projects_relational(db: Session = Depends(get_db)):
    import json
    import copy
    from models.orm_models import Order, OrderItem, ProcurementAllocation, OrderPaymentAllocation, PalladiumInvoiceLine, Product
    try:
        projects = db.query(Project).all()
        orders = db.query(Order).all()
        order_items = db.query(OrderItem).all()

        # Build bidirectional mapping between Order.id (int) and Order.po_number (slug)
        order_id_to_slug = {}
        order_slug_to_id = {}
        for o in orders:
            if o.id and o.po_number:
                order_id_to_slug[str(o.id)] = str(o.po_number)
                order_slug_to_id[str(o.po_number)] = str(o.id)

        # Pre-load active procurement allocations for live PO & GRN document mapping
        import re
        active_allocations = db.query(ProcurementAllocation).filter(ProcurementAllocation.status == "Active").all()
        alloc_by_order_id = {}
        alloc_by_item_id = {}
        alloc_by_proj_id = {}
        alloc_by_sku_po = {}
        alloc_by_sku_grn = {}
        alloc_by_sku_inv = {}

        for a in active_allocations:
            if a.order_id:
                raw_oid = str(a.order_id)
                alloc_by_order_id.setdefault(raw_oid, []).append(a)
                if raw_oid in order_id_to_slug:
                    alloc_by_order_id.setdefault(order_id_to_slug[raw_oid], []).append(a)
                elif raw_oid in order_slug_to_id:
                    alloc_by_order_id.setdefault(order_slug_to_id[raw_oid], []).append(a)
            if a.order_item_id:
                alloc_by_item_id.setdefault(str(a.order_item_id), []).append(a)
            if a.project_id:
                alloc_by_proj_id.setdefault(str(a.project_id), []).append(a)
            if a.sku:
                norm_sku = re.sub(r'[^A-Za-z0-9]', '', str(a.sku)).upper()
                if norm_sku:
                    if a.allocation_type == "PO":
                        alloc_by_sku_po.setdefault(norm_sku, []).append(a)
                    elif a.allocation_type == "GRN":
                        alloc_by_sku_grn.setdefault(norm_sku, []).append(a)
                    elif a.allocation_type == "INVOICE":
                        alloc_by_sku_inv.setdefault(norm_sku, []).append(a)

        # Pre-load active payment allocations for live payment breakdown
        active_payment_allocations = db.query(OrderPaymentAllocation).filter(OrderPaymentAllocation.status == "Active").all()
        pay_alloc_by_order_id = {}
        for pa in active_payment_allocations:
            if pa.order_id:
                pay_alloc_by_order_id.setdefault(str(pa.order_id), []).append(pa)

        # Pre-load Palladium invoice lines discount metadata
        pal_inv_lines = db.query(
            PalladiumInvoiceLine.document_no,
            PalladiumInvoiceLine.item_code,
            PalladiumInvoiceLine.document_subtotal,
            PalladiumInvoiceLine.document_discount,
            PalladiumInvoiceLine.line_disc_perc,
            PalladiumInvoiceLine.line_disc_amount,
            PalladiumInvoiceLine.unit_price_excl,
            PalladiumInvoiceLine.line_total_excl
        ).all()

        pal_doc_meta = {}
        pal_item_meta = {}
        for pil in pal_inv_lines:
            d_no = str(pil.document_no).strip()
            if d_no not in pal_doc_meta:
                pal_doc_meta[d_no] = {
                    "document_subtotal": float(pil.document_subtotal or 0.0),
                    "document_discount": float(pil.document_discount or 0.0),
                    "raw_lines_sum": 0.0
                }
            pal_doc_meta[d_no]["raw_lines_sum"] += float(pil.line_total_excl or 0.0)
            
            sku_k = (d_no, str(pil.item_code).strip())
            pal_item_meta[sku_k] = {
                "line_disc_perc": float(pil.line_disc_perc or 0.0),
                "line_disc_amount": float(pil.line_disc_amount or 0.0),
                "unit_price_excl": float(pil.unit_price_excl or 0.0),
                "line_total_excl": float(pil.line_total_excl or 0.0)
            }

        # Pre-load products dictionary for live available stock and stock-on-hand lookup
        products_raw = db.query(
            Product.id,
            Product.sku,
            Product.one_to_one_code,
            Product.stock_available,
            Product.stock_on_hand,
            Product.stock_allocated,
            Product.stock_level
        ).all()

        products_by_id = {}
        products_by_sku = {}

        for p in products_raw:
            p_dict = {
                "id": p.id,
                "sku": p.sku,
                "one_to_one_code": p.one_to_one_code,
                "stock_available": float(p.stock_available) if p.stock_available is not None else float(p.stock_level or 0),
                "stock_on_hand": float(p.stock_on_hand) if p.stock_on_hand is not None else float(p.stock_level or 0),
                "stock_allocated": float(p.stock_allocated or 0.0),
                "stock_level": int(p.stock_level or 0)
            }
            products_by_id[p.id] = p_dict
            if p.sku:
                norm = re.sub(r'[^A-Za-z0-9]', '', str(p.sku)).upper()
                if norm:
                    products_by_sku[norm] = p_dict
            if p.one_to_one_code:
                norm_oto = re.sub(r'[^A-Za-z0-9]', '', str(p.one_to_one_code)).upper()
                if norm_oto:
                    products_by_sku[norm_oto] = p_dict

        # Helper to dynamically synchronize takeoffData specifications with live product stock
        def enrich_takeoff_stock(td):
            if not td:
                return td
            is_str = False
            parsed_td = td
            if isinstance(td, str):
                try:
                    parsed_td = json.loads(td)
                    is_str = True
                except Exception:
                    return td
            if not isinstance(parsed_td, dict):
                return td

            td_copy = copy.deepcopy(parsed_td)

            def sync_prod_stock(prod_obj):
                if not isinstance(prod_obj, dict):
                    return
                matched = None
                pid = prod_obj.get("id")
                if pid and pid in products_by_id:
                    matched = products_by_id[pid]
                if not matched:
                    sku = prod_obj.get("sku") or prod_obj.get("code")
                    if sku:
                        norm = re.sub(r'[^A-Za-z0-9]', '', str(sku)).upper()
                        matched = products_by_sku.get(norm)
                if not matched:
                    oto = prod_obj.get("one_to_one_code") or prod_obj.get("oneOneCode")
                    if oto:
                        norm = re.sub(r'[^A-Za-z0-9]', '', str(oto)).upper()
                        matched = products_by_sku.get(norm)
                if matched:
                    prod_obj["stock_available"] = matched["stock_available"]
                    prod_obj["stockAvailable"] = matched["stock_available"]
                    prod_obj["stock_on_hand"] = matched["stock_on_hand"]
                    prod_obj["stockOnHand"] = matched["stock_on_hand"]
                    prod_obj["stock_allocated"] = matched["stock_allocated"]
                    prod_obj["stock_level"] = matched["stock_level"]

            specs = td_copy.get("specifications")
            if isinstance(specs, dict):
                for tag, spec_data in specs.items():
                    if not isinstance(spec_data, dict):
                        continue
                    sync_prod_stock(spec_data.get("product"))
                    for acc in spec_data.get("accessories", []) or []:
                        sync_prod_stock(acc)
                        if isinstance(acc, dict) and isinstance(acc.get("product"), dict):
                            sync_prod_stock(acc["product"])
                    led_cfg = spec_data.get("ledConfig")
                    if isinstance(led_cfg, dict):
                        sync_prod_stock(led_cfg.get("profileProduct"))
                        sync_prod_stock(led_cfg.get("stripProduct"))
                        sync_prod_stock(led_cfg.get("driverProduct"))
                    track_cfg = spec_data.get("trackConfig")
                    if isinstance(track_cfg, dict):
                        sync_prod_stock(track_cfg.get("railProduct"))
                        sync_prod_stock(track_cfg.get("driverProduct"))
                        for spot in track_cfg.get("spots", []) or []:
                            sync_prod_stock(spot)
                            if isinstance(spot, dict) and isinstance(spot.get("product"), dict):
                                sync_prod_stock(spot["product"])

            return td_copy

        # Group items by order ID (excluding obsolete manual credits)
        items_by_order = {}
        for item in order_items:
            if not item.order_id:
                continue
            if item.is_credit or (item.id and str(item.id).startswith("C-")) or (item.qty is not None and item.qty < 0):
                continue
            if item.order_id not in items_by_order:
                items_by_order[item.order_id] = []
            
            def parse_history(h_val):
                if h_val is None:
                    return []
                raw = h_val
                if isinstance(h_val, str):
                    try:
                        import json
                        raw = json.loads(h_val)
                    except Exception:
                        return []
                if isinstance(raw, list):
                    return [elem for elem in raw if isinstance(elem, dict)]
                elif isinstance(raw, dict):
                    return [raw]
                return []

            del_hist = parse_history(item.delivery_history)
            pur_hist = parse_history(item.purchase_history)
            rec_hist = parse_history(item.receiving_history)
            inv_hist_raw = parse_history(item.invoice_history)

            item_norm_skus = {re.sub(r'[^A-Za-z0-9]', '', str(s)).upper() for s in [item.code, item.one_one_code] if s}

            # 1. Derive authentic PO allocations dynamically from ProcurementAllocation
            item_po_allocs = [
                a for a in alloc_by_item_id.get(str(item.id), [])
                if a.allocation_type == "PO"
            ]
            if not item_po_allocs and item_norm_skus:
                for s in item_norm_skus:
                    for a in alloc_by_sku_po.get(s, []):
                        if not a.order_item_id or a.order_item_id == str(item.id):
                            if a not in item_po_allocs:
                                item_po_allocs.append(a)

            if item_po_allocs:
                dynamic_pur_hist = []
                dyn_po_qty = 0
                dyn_po_refs = set()
                dyn_po_date = None
                dyn_po_supplier = None
                dyn_po_eta = None
                for a in item_po_allocs:
                    q_val = float(a.allocated_qty or 0.0)
                    c_val = float(a.unit_cost or item.unit_cost or 0.0)
                    dyn_po_qty += int(round(q_val))
                    if a.source_doc_no:
                        dyn_po_refs.add(str(a.source_doc_no))
                    if a.doc_date:
                        dyn_po_date = str(a.doc_date).split("T")[0]
                    if a.vendor_name:
                        dyn_po_supplier = a.vendor_name
                    if a.eta:
                        dyn_po_eta = str(a.eta)
                    dynamic_pur_hist.append({
                        "id": a.source_doc_no,
                        "ref": a.source_doc_no,
                        "allocation_id": a.id,
                        "qty": q_val,
                        "unitCost": c_val,
                        "total": round(q_val * c_val, 2),
                        "date": str(a.doc_date).split("T")[0] if a.doc_date else None,
                        "supplier": a.vendor_name,
                        "by": a.allocated_by_name or "Staff",
                        "type": "PO"
                    })
                po_hist = dynamic_pur_hist
                po_qty = dyn_po_qty
                po_ref = "; ".join(sorted(dyn_po_refs)) if dyn_po_refs else (item.po_ref or "")
                po_date = dyn_po_date or item.po_date
                po_supplier = dyn_po_supplier or item.po_supplier
                po_eta = dyn_po_eta or item.po_eta
            else:
                po_hist = pur_hist
                po_qty = item.po_qty_ordered or 0
                po_ref = item.po_ref or ""
                po_date = item.po_date
                po_supplier = item.po_supplier
                po_eta = item.po_eta

            # 2. Derive authentic GRN allocations dynamically from ProcurementAllocation
            item_grn_allocs = [
                a for a in alloc_by_item_id.get(str(item.id), [])
                if a.allocation_type == "GRN"
            ]
            if not item_grn_allocs and item_norm_skus:
                for s in item_norm_skus:
                    for a in alloc_by_sku_grn.get(s, []):
                        if not a.order_item_id or a.order_item_id == str(item.id):
                            if a not in item_grn_allocs:
                                item_grn_allocs.append(a)

            if item_grn_allocs:
                dynamic_rec_hist = []
                dyn_rec_qty = 0
                dyn_rec_date = None
                for a in item_grn_allocs:
                    q_val = float(a.allocated_qty or 0.0)
                    dyn_rec_qty += int(round(q_val))
                    if a.doc_date:
                        dyn_rec_date = str(a.doc_date).split("T")[0]
                    dynamic_rec_hist.append({
                        "id": a.source_doc_no,
                        "ref": a.source_doc_no,
                        "allocation_id": a.id,
                        "qty": q_val,
                        "date": str(a.doc_date).split("T")[0] if a.doc_date else None,
                        "by": a.allocated_by_name or "Staff",
                        "type": "GRN"
                    })
                rec_hist = dynamic_rec_hist
                rec_qty = dyn_rec_qty
                rec_date = dyn_rec_date or item.received_date
            else:
                rec_qty = item.received_qty or 0
                rec_date = item.received_date

            # 3. Derive authentic invoice allocations dynamically from ProcurementAllocation
            item_order_keys = {str(item.order_id)} if item.order_id else set()
            if item.order_id and str(item.order_id) in order_slug_to_id:
                item_order_keys.add(order_slug_to_id[str(item.order_id)])
            elif item.order_id and str(item.order_id) in order_id_to_slug:
                item_order_keys.add(order_id_to_slug[str(item.order_id)])

            item_inv_allocs = [
                a for a in alloc_by_item_id.get(str(item.id), [])
                if a.allocation_type == "INVOICE"
            ]
            if not item_inv_allocs and item_norm_skus:
                for s in item_norm_skus:
                    for a in alloc_by_sku_inv.get(s, []):
                        if (a.order_id and str(a.order_id) in item_order_keys) or (a.order_item_id and str(a.order_item_id) == str(item.id)):
                            if a not in item_inv_allocs:
                                item_inv_allocs.append(a)

            # Deduplicate allocations by document and line ID to avoid counting duplicates
            unique_inv_allocs = []
            seen_inv_keys = set()
            for a in item_inv_allocs:
                k = (a.source_doc_no, a.source_line_id) if a.source_line_id is not None else (a.source_doc_no, a.sku, round(float(a.allocated_qty or 0.0), 4))
                if k not in seen_inv_keys:
                    seen_inv_keys.add(k)
                    unique_inv_allocs.append(a)

            if unique_inv_allocs:
                dynamic_inv_hist = []
                dyn_inv_qty = 0
                dyn_inv_val = 0.0
                dyn_inv_refs = set()
                dyn_inv_date = None
                for a in unique_inv_allocs:
                    raw_q = float(a.allocated_qty or 0.0)
                    is_cn = str(a.source_doc_no or '').upper().startswith(('CN-', 'CR-'))
                    # Credit notes represent negative quantity/value adjustments
                    effective_q = -abs(raw_q) if is_cn else abs(raw_q)
                    c_val = float(a.unit_cost or item.unit_retail or 0.0)
                    dyn_inv_qty += effective_q
                    dyn_inv_val += effective_q * c_val
                    if a.source_doc_no:
                        dyn_inv_refs.add(str(a.source_doc_no))
                    if a.doc_date:
                        dyn_inv_date = str(a.doc_date).split("T")[0]
                    dynamic_inv_hist.append({
                        "id": a.source_doc_no,
                        "ref": a.source_doc_no,
                        "allocation_id": a.id,
                        "qty": effective_q,
                        "unitPrice": c_val,
                        "total": round(effective_q * c_val, 2),
                        "date": str(a.doc_date).split("T")[0] if a.doc_date else None,
                        "by": a.allocated_by_name or "Staff",
                        "type": "Credit Note" if is_cn else "Invoice"
                    })
                inv_hist = dynamic_inv_hist
                inv_qty = max(0, int(round(dyn_inv_qty)))
                inv_ref = "; ".join(sorted(dyn_inv_refs)) if dyn_inv_refs else ""
                inv_date = dyn_inv_date
                inv_val = max(0.0, round(dyn_inv_val, 2))
            else:
                inv_hist = []
                inv_qty = 0
                inv_ref = ""
                inv_date = ""
                inv_val = 0.0

            # Check if item has a [LEGACY] baseline invoice placeholder
            legacy_inv_entry = next((h for h in inv_hist_raw if str(h.get("ref") or h.get("id") or "").strip() == "[LEGACY]"), None)
            if legacy_inv_entry:
                req_q = int(item.qty or 0)
                needed_legacy_qty = max(0, req_q - inv_qty)
                if needed_legacy_qty > 0:
                    unit_ret = float(item.unit_retail or 0.0)
                    legacy_floated = dict(legacy_inv_entry)
                    legacy_floated["qty"] = needed_legacy_qty
                    legacy_floated["unitPrice"] = unit_ret
                    legacy_floated["total"] = round(needed_legacy_qty * unit_ret, 2)
                    inv_hist.append(legacy_floated)
                    inv_qty += needed_legacy_qty
                    inv_val = round(inv_val + (needed_legacy_qty * unit_ret), 2)
                    
                    all_refs = [inv_ref] if inv_ref else []
                    if "[LEGACY]" not in all_refs:
                        all_refs.append("[LEGACY]")
                    inv_ref = "; ".join(all_refs)

            # Derive authentic live stock available & on hand
            # Priority: OrderItem explicit saved value -> Product catalog fallback -> 0
            item_soh = float(item.stock_on_hand) if item.stock_on_hand is not None else None
            item_avail = float(item.stock_available) if item.stock_available is not None else None

            matched_prod = None
            if item.code:
                norm_c = re.sub(r'[^A-Za-z0-9]', '', str(item.code)).upper()
                matched_prod = products_by_sku.get(norm_c)
            if not matched_prod and item.one_one_code:
                norm_o = re.sub(r'[^A-Za-z0-9]', '', str(item.one_one_code)).upper()
                matched_prod = products_by_sku.get(norm_o)

            if item_soh is not None:
                live_on_hand = item_soh
            elif matched_prod and matched_prod.get("stock_on_hand") is not None:
                live_on_hand = float(matched_prod["stock_on_hand"])
            else:
                live_on_hand = 0.0

            if item_avail is not None:
                live_avail = item_avail
            elif matched_prod and matched_prod.get("stock_available") is not None:
                live_avail = float(matched_prod["stock_available"])
            else:
                live_avail = live_on_hand

            items_by_order[item.order_id].append({
                "id": item.id,
                "qty": item.qty,
                "type": item.type,
                "oneOneCode": item.one_one_code,
                "code": item.code,
                "description": item.description,
                "floor": item.floor,
                "area": item.area,
                "dimming": item.dimming,
                "brand": item.brand,
                "supplier": item.supplier,
                "unitCost": item.unit_cost,
                "unitTrade": item.unit_trade,
                "unitRetail": item.unit_retail,
                "selection": item.selection,
                "is_credit": bool(item.is_credit),
                "itemType": item.item_type or "Hardware",
                "sortOrder": getattr(item, 'sort_order', 0) if getattr(item, 'sort_order', None) is not None else 0,
                "stockStatus": item.stock_status,
                "eta": item.eta,
                "poRef": po_ref,
                "poQtyOrdered": po_qty,
                "poEta": po_eta,
                "invoiceQty": inv_qty,
                "poSupplier": po_supplier,
                "poDate": po_date,
                "receivedQty": rec_qty,
                "receivedDate": rec_date,
                "invoiceRef": inv_ref,
                "invoiceDate": inv_date,
                "invoiceValue": inv_val,
                "deliveryQty": item.delivery_qty,
                "deliveryDate": item.delivery_date,
                "deliveryStatus": item.delivery_status,
                "deliveryHistory": del_hist,
                "purchaseHistory": po_hist,
                "receivingHistory": rec_hist,
                "invoiceHistory": inv_hist,
                "stock_available": live_avail,
                "stockAvailable": live_avail,
                "stock_on_hand": live_on_hand,
                "stockOnHand": live_on_hand,
                "notes": getattr(item, 'notes', None) or "",
                "first_fix": getattr(item, 'first_fix', None) or "No",
                "firstFix": getattr(item, 'first_fix', None) or "No",
                "sub_order_ref": getattr(item, 'sub_order_ref', None),
                "subOrderRef": getattr(item, 'sub_order_ref', None),
                "revision_status": getattr(item, 'revision_status', None) or "Active",
                "revisionStatus": getattr(item, 'revision_status', None) or "Active",
                "parent_item_id": getattr(item, 'parent_item_id', None),
                "parentItemId": getattr(item, 'parent_item_id', None),
                "supply_status": getattr(item, 'supply_status', None) or "1TO1",
                "supplyStatus": getattr(item, 'supply_status', None) or "1TO1",
                "supply_note": getattr(item, 'supply_note', None),
                "supplyNote": getattr(item, 'supply_note', None)
            })


        # Group orders by project key
        orders_by_project = {}
        for order in orders:
            if not order.project_key:
                continue
            if order.project_key not in orders_by_project:
                orders_by_project[order.project_key] = []
            
            order_items_list = items_by_order.get(order.po_number, [])
            order_items_list.sort(key=lambda x: x.get("sortOrder") if isinstance(x.get("sortOrder"), (int, float)) else 0)
            
            def safe_num(v, default=0.0):
                try:
                    if v is None:
                        return default
                    if isinstance(v, str):
                        v = v.replace("R", "").replace(",", "").strip()
                        if not v or v == "—":
                            return default
                    return float(v)
                except (ValueError, TypeError):
                    return default

            total_cost_value = sum((int(safe_num(item.get("qty"), 0)) * safe_num(item.get("unitCost"), 0.0)) for item in order_items_list)

            # Pre-compute progress percentages on the server to prevent client-side main-thread freeze
            total_qty_proc = 0.0
            total_ordered_qty = 0.0
            total_qty_inv = 0.0
            total_invoiced_qty = 0.0
            total_qty_del = 0.0
            total_delivered_qty = 0.0

            for it in order_items_list:
                if it.get("is_credit"):
                    continue
                q = float(safe_num(it.get("qty"), 0.0))
                if q <= 0:
                    continue
                is_svc = (it.get("itemType") == "Service")
                inv_q = float(safe_num(it.get("invoiceQty"), 0.0))

                if is_svc:
                    total_qty_inv += q
                    total_invoiced_qty += min(q, inv_q)
                    continue

                total_qty_proc += q
                total_qty_inv += q
                total_qty_del += q

                ord_q = max(float(safe_num(it.get("poQtyOrdered"), 0.0)), float(safe_num(it.get("receivedQty"), 0.0)))
                del_q = float(safe_num(it.get("deliveryQty"), 0.0))

                total_ordered_qty += min(q, ord_q)
                total_invoiced_qty += min(q, inv_q)
                total_delivered_qty += min(q, del_q)

            order_proc_pct = min(100, round((total_ordered_qty / total_qty_proc) * 100)) if total_qty_proc > 0 else 0
            order_inv_pct = min(100, round((total_invoiced_qty / total_qty_inv) * 100)) if total_qty_inv > 0 else 0
            order_del_pct = min(100, round((total_delivered_qty / total_qty_del) * 100)) if total_qty_del > 0 else 0

            try:
                packing_lists_parsed = json.loads(order.packing_lists) if isinstance(order.packing_lists, str) else (order.packing_lists or [])
            except Exception:
                packing_lists_parsed = []

            try:
                delivery_notes_parsed = json.loads(order.delivery_notes) if isinstance(order.delivery_notes, str) else (order.delivery_notes or [])
            except Exception:
                delivery_notes_parsed = []

            # Dynamically assemble live allocated POs, GRNs, and Invoices from ProcurementAllocation
            order_item_ids = {str(item.get("id")) for item in order_items_list if item.get("id")}
            order_keys = {str(k) for k in [order.id, order.po_number] if k}
            proj_keys = {str(k) for k in [order.project_id, order.project_key] if k}
            seen_alloc_ids = set()
            order_allocs = []

            # 1. Match allocations by item IDs present in this order
            for it_id in order_item_ids:
                for a in alloc_by_item_id.get(it_id, []):
                    if a.order_id and str(a.order_id) not in order_keys:
                        continue
                    if a.id not in seen_alloc_ids:
                        seen_alloc_ids.add(a.id)
                        order_allocs.append(a)

            # 2. Match allocations directly assigned to this order ID / po_number
            for ok in order_keys:
                for a in alloc_by_order_id.get(ok, []):
                    if a.id not in seen_alloc_ids:
                        seen_alloc_ids.add(a.id)
                        order_allocs.append(a)

            # 3. Match allocations by item SKU or fitting code within this order
            for item in order_items_list:
                item_norm_skus = {re.sub(r'[^A-Za-z0-9]', '', str(s)).upper() for s in [item.get("code"), item.get("oneOneCode")] if s}
                for s in item_norm_skus:
                    for a in (alloc_by_sku_po.get(s, []) + alloc_by_sku_grn.get(s, []) + alloc_by_sku_inv.get(s, [])):
                        if a.order_id:
                            if str(a.order_id) in order_keys:
                                if a.id not in seen_alloc_ids:
                                    seen_alloc_ids.add(a.id)
                                    order_allocs.append(a)
                        elif a.order_item_id:
                            if str(a.order_item_id) in order_item_ids:
                                if a.id not in seen_alloc_ids:
                                    seen_alloc_ids.add(a.id)
                                    order_allocs.append(a)

            po_groups = {}
            grn_groups = {}
            inv_groups = {}
            for a in order_allocs:
                if a.allocation_type == 'PO':
                    po_groups.setdefault(a.source_doc_no, []).append(a)
                elif a.allocation_type == 'GRN':
                    grn_groups.setdefault(a.source_doc_no, []).append(a)
                elif a.allocation_type == 'INVOICE':
                    inv_groups.setdefault(a.source_doc_no, []).append(a)

            purchase_orders_parsed = []
            for doc_no, doc_items in po_groups.items():
                first_a = doc_items[0]
                doc_date_str = first_a.doc_date or (first_a.allocated_at.strftime("%Y-%m-%d") if first_a.allocated_at else None)
                purchase_orders_parsed.append({
                    "id": doc_no,
                    "date": doc_date_str,
                    "supplier": first_a.vendor_name or order.supplier_name or "Palladium ERP",
                    "notes": first_a.notes or "Allocated from Palladium ERP",
                    "allocated_by": first_a.allocated_by_name,
                    "items": [
                        {
                            "code": a.fitting_code or a.sku,
                            "description": a.sku,
                            "qtyAction": a.allocated_qty,
                            "unitCost": a.unit_cost
                        }
                        for a in doc_items
                    ]
                })

            goods_received_notes_parsed = []
            for doc_no, doc_items in grn_groups.items():
                first_a = doc_items[0]
                doc_date_str = first_a.doc_date or (first_a.allocated_at.strftime("%Y-%m-%d") if first_a.allocated_at else None)
                goods_received_notes_parsed.append({
                    "id": doc_no,
                    "date": doc_date_str,
                    "supplier": first_a.vendor_name or order.supplier_name or "Palladium ERP",
                    "notes": first_a.notes or "Allocated from Palladium ERP",
                    "allocated_by": first_a.allocated_by_name,
                    "items": [
                        {
                            "code": a.fitting_code or a.sku,
                            "description": a.sku,
                            "qtyAction": a.allocated_qty,
                            "unitCost": a.unit_cost
                        }
                        for a in doc_items
                    ]
                })

            dynamic_client_invoices = []
            for doc_no, doc_items in inv_groups.items():
                first_a = doc_items[0]
                doc_date_str = first_a.doc_date or (first_a.allocated_at.strftime("%Y-%m-%d") if first_a.allocated_at else None)
                is_credit_doc = str(doc_no).upper().startswith(("CN-", "CR-"))

                d_meta = pal_doc_meta.get(str(doc_no).strip(), {})
                doc_subtotal = d_meta.get("document_subtotal", 0.0)
                raw_lines_sum = d_meta.get("raw_lines_sum", 0.0)
                global_doc_disc_ratio = (abs(doc_subtotal) / abs(raw_lines_sum)) if (doc_subtotal != 0 and raw_lines_sum != 0) else 1.0

                parsed_items = []
                inv_total_val = 0.0

                for a in doc_items:
                    is_fee_line = (
                        str(a.sku).strip() in ('4500-0000', '4300-0000', '4050-0000') or
                        'handling' in str(a.sku).lower() or
                        'handling' in str(a.fitting_code or '').lower() or
                        'courier' in str(a.sku).lower() or
                        'restock' in str(a.sku).lower() or
                        'fee' in str(a.fitting_code or '').lower()
                    )

                    it_meta = pal_item_meta.get((str(doc_no).strip(), str(a.sku).strip()), {})
                    line_disc_p = it_meta.get("line_disc_perc", 0.0)
                    base_unit_cost = float(a.unit_cost or it_meta.get("unit_price_excl", 0.0))
                    effective_unit_cost = base_unit_cost * global_doc_disc_ratio

                    # On Credit Notes:
                    # If the ERP line total is already negative (or zero with a credit doc), it is a credit (-1.0).
                    # Only if the ERP line total is explicitly positive (> 0) on a Credit Note does it act as a debit/charge offset (+1.0).
                    raw_erp_total = it_meta.get("line_total_excl")
                    if is_credit_doc:
                        if is_fee_line:
                            if raw_erp_total is not None and raw_erp_total < 0:
                                line_multiplier = -1.0
                                item_qty_action = -abs(a.allocated_qty)
                            else:
                                line_multiplier = 1.0
                                item_qty_action = abs(a.allocated_qty)
                        else:
                            line_multiplier = -1.0
                            item_qty_action = -abs(a.allocated_qty)
                    else:
                        line_multiplier = 1.0
                        item_qty_action = a.allocated_qty

                    line_val = float((a.allocated_qty or 0) * effective_unit_cost) * line_multiplier
                    inv_total_val += line_val

                    parsed_items.append({
                        "code": a.fitting_code or a.sku,
                        "description": a.sku,
                        "qtyAction": item_qty_action,
                        "unitPrice": round(effective_unit_cost, 2),
                        "total": round(line_val, 2),
                        "is_fee": is_fee_line,
                        "line_disc_perc": line_disc_p,
                        "allocation_id": a.id,
                        "re_invoice_intent": getattr(a, 're_invoice_intent', None) or "WILL_NOT_REINVOICE"
                    })

                inv_total_val = round(inv_total_val, 2)

                dynamic_client_invoices.append({
                    "id": doc_no,
                    "doc_type": "Credit Note" if is_credit_doc else "Invoice",
                    "is_credit": is_credit_doc,
                    "date": doc_date_str,
                    "totalValue": inv_total_val,
                    "value": inv_total_val,
                    "amount": inv_total_val,
                    "notes": first_a.notes or ("Credit Note allocated from Palladium ERP" if is_credit_doc else "Allocated from Palladium ERP"),
                    "allocated_by": first_a.allocated_by_name,
                    "re_invoice_intent": getattr(first_a, 're_invoice_intent', None) or "WILL_NOT_REINVOICE",
                    "items": parsed_items
                })

            credit_notes_parsed = [inv for inv in dynamic_client_invoices if inv.get("is_credit")]
            client_invoices_parsed = [inv for inv in dynamic_client_invoices if not inv.get("is_credit")]

            # Client Invoices and Credit Notes are strictly dynamic from authentic Palladium ERP allocations

            # Payments are strictly dynamic from authentic Palladium ERP allocations (manual entries deprecated)
            order_pay_allocs = pay_alloc_by_order_id.get(str(order.po_number), []) + pay_alloc_by_order_id.get(str(order.id), [])
            seen_alloc_ids = set()
            payments_parsed = []
            for pa in order_pay_allocs:
                if pa.id not in seen_alloc_ids:
                    seen_alloc_ids.add(pa.id)
                    payments_parsed.append({
                        "id": f"pal-alloc-{pa.id}",
                        "allocation_id": pa.id,
                        "palladium_payment_id": pa.palladium_payment_id,
                        "receipt_no": pa.receipt_no,
                        "amount": float(pa.allocated_amount or 0.0),
                        "type": pa.payment_type or "Deposit Payment",
                        "date": pa.allocated_at.strftime("%Y-%m-%d") if pa.allocated_at else "",
                        "notes": pa.notes or f"Allocated from Palladium Receipt {pa.receipt_no}",
                        "source": "PALLADIUM",
                        "is_palladium": True,
                        "allocated_by": pa.allocated_by
                    })

            effective_paid = round(sum(float(p.get("amount", 0) or 0) for p in payments_parsed), 2)
            total_credited_excl = round(sum(abs(float(cn.get("totalValue", 0) or cn.get("value", 0) or 0)) for cn in credit_notes_parsed), 2)
            vat_pct = float(order.vat_percentage) if getattr(order, 'vat_percentage', None) is not None else 15.0
            vat_mult = 1.0 + (vat_pct / 100.0)
            total_credited_incl = round(total_credited_excl * vat_mult, 2)

            order_val_excl = float(order.value or 0.0)
            order_val_incl = round(order_val_excl * vat_mult, 2)

            net_order_val_excl = max(0.0, round(order_val_excl - total_credited_excl, 2))
            net_order_val_incl = max(0.0, round(order_val_incl - total_credited_incl, 2))
            effective_outstanding = max(0.0, round(net_order_val_incl - effective_paid, 2))

            order_dict = {
                "id": order.po_number,
                "dbId": order.id,
                "projectId": order.project_id,
                "projectKey": order.project_key,
                "poNumber": order.po_number,
                "supplier": order.supplier_name,
                "items": order.items_count,
                "value": net_order_val_excl,
                "grossValue": order_val_excl,
                "creditedValue": total_credited_excl,
                "valueInclVat": net_order_val_incl,
                "grossValueInclVat": order_val_incl,
                "creditedValueInclVat": total_credited_incl,
                "costValue": total_cost_value,
                "paid": effective_paid,
                "outstanding": effective_outstanding,
                "status": order.status,
                "procPct": order_proc_pct,
                "invPct": order_inv_pct,
                "delPct": order_del_pct,
                "eta": order.eta,
                "quote_name": order.quote_name or "General Spec",
                "itemsList": order_items_list,
                "packingLists": packing_lists_parsed,
                "deliveryNotes": delivery_notes_parsed,
                "purchaseOrders": purchase_orders_parsed,
                "goodsReceivedNotes": goods_received_notes_parsed,
                "clientInvoices": client_invoices_parsed,
                "creditNotes": credit_notes_parsed,
                "orderDate": order.order_date,
                "quotationSentDate": order.quotation_sent_date,
                "pfDate": order.pf_date,
                "payments": payments_parsed,
                "vatPercentage": vat_pct,
                "vat_percentage": vat_pct,
                "depositPercentage": order.deposit_percentage,
                "depositValue": order.deposit_value,
                "depositInvoiceSent": order.deposit_invoice_sent,
                "depositPaymentDate": order.deposit_payment_date,
                "balanceValue": order.balance_value,
                "balancePaymentDate": order.balance_payment_date,
                "clientCompany": order.client_company,
                "clientContact": order.client_contact,
                "clientPhone": order.client_phone,
                "clientEmail": order.client_email,
                "client": order.client or order.client_name or order.client_company or order.client_contact,
                "client_name": order.client_name or order.client or order.client_company or order.client_contact,
                "projectFullName": order.project_full_name,
                "projectTier": order.project_tier,
                "projectSize": order.project_size,
                "electrician": order.electrician,
                "electricianPhone": order.electrician_phone,
                "contractor": order.contractor,
                "contractorPhone": order.contractor_phone,
                "interiorDesigner": order.interior_designer,
                "interiorDesignerPhone": order.interior_designer_phone,
                "oneOneRep": order.one_one_rep,
                "pmName": order.pm_name,
                "pmPhone": order.pm_phone,
                "pmEmail": order.pm_email,
                "deliveryAddress": order.delivery_address,
                "billingDetails": order.billing_details,
                "fileSource": order.file_source,
                "projectClass": order.project_class,
                "division": order.division,
                "pfNumber": order.pf_number,
                "discount": order.discount or 0.0,
                "expected_deposit_month": order.expected_deposit_month,
                "expectedDepositMonth": order.expected_deposit_month,
                "takeoffData": enrich_takeoff_stock(order.takeoff_data),
                "notes": order.notes or "",
                "parentOrderId": getattr(order, 'parent_order_id', None),
                "parentPoNumber": getattr(order, 'parent_po_number', None),
                "isSubOrder": bool(getattr(order, 'is_sub_order', False)),
                "is_sub_order": bool(getattr(order, 'is_sub_order', False)),
                "subOrderIndex": getattr(order, 'sub_order_index', 0) or 0,
                "phaseName": getattr(order, 'phase_name', '') or '',
                "phase_name": getattr(order, 'phase_name', '') or '',
                "is_lead": bool(getattr(order, 'is_lead', False)),
                "lead_id": getattr(order, 'lead_id', None),
                "stock_checked": bool(getattr(order, 'stock_checked', False)),
                "stock_checked_by": getattr(order, 'stock_checked_by', None),
                "stock_checked_at": getattr(order, 'stock_checked_at', None)
            }
            orders_by_project[order.project_key].append(order_dict)


        # Pre-fetch all design fees grouped by project_key and project_id
        from models.orm_models import DesignFee
        design_fees_raw = db.query(DesignFee).all()
        fees_by_project = {}
        for df in design_fees_raw:
            p_ref = df.project_key
            if not p_ref and df.project_id:
                p_ref = str(df.project_id)
            if p_ref:
                if p_ref not in fees_by_project:
                    fees_by_project[p_ref] = []
                # Construct fee object from DB row
                fee_dict = df.fee_json if isinstance(df.fee_json, dict) else {}
                if not fee_dict:
                    fee_dict = {
                        "id": df.fee_ref,
                        "name": df.name,
                        "sqm": df.sqm,
                        "feeValue": df.fee_value,
                        "paid": df.paid,
                        "outstanding": df.outstanding,
                        "margin": df.margin,
                        "status": df.status,
                        "date": df.creation_date
                    }
                fee_dict["is_lead"] = bool(getattr(df, 'is_lead', False))
                fee_dict["lead_id"] = getattr(df, 'lead_id', None)
                fees_by_project[p_ref].append(fee_dict)

        # Build projects dictionary
        projects_dict = {}
        import re
        for p in projects:
            p_key = p.project_key
            if not p_key:
                p_key = re.sub(r'[^a-z0-9\-]', '-', (p.name or '').lower())
                p_key = re.sub(r'-+', '-', p_key).strip('-')
                if not p_key:
                    p_key = f"p-{p.id}"
            # Calculate dynamic project status based on orders
            proj_orders = orders_by_project.get(p_key, [])
            computed_status = 'Pending'
            if proj_orders:
                statuses = [o.get("status") or "Pending" for o in proj_orders]
                all_complete = all(s == 'Complete' for s in statuses)
                all_draft = all(s == 'Draft' for s in statuses)
                has_ongoing = any(s == 'Ongoing' or s == 'Complete' for s in statuses)
                has_pending = any(s == 'Pending' for s in statuses)

                if all_complete:
                    computed_status = 'Complete'
                elif has_ongoing:
                    computed_status = 'Ongoing'
                elif has_pending:
                    computed_status = 'Pending'
                elif all_draft:
                    computed_status = 'Draft'

            # Fetch design fees from s1..s5 columns or fallback to relational_fees table
            s_fees = []
            for col in [p.s1, p.s2, p.s3, p.s4, p.s5]:
                if col and isinstance(col, str) and col.strip() and col != "null":
                    try:
                        s_fees.append(json.loads(col))
                    except Exception:
                        pass

            relational_fees = s_fees if s_fees else (fees_by_project.get(p_key, []) or fees_by_project.get(str(p.id), []))

            is_draft_proj = bool((p.status and p.status.lower() == "draft") or p_key.startswith("new-project"))
            proj_status = "Draft" if is_draft_proj else computed_status
            p_meta = p.project_metadata if isinstance(p.project_metadata, dict) else {}

            projects_dict[p_key] = {
                "id": p.id,
                "key": p_key,
                "name": p.name,
                "client": p.client_name,
                "clientCompany": p_meta.get("clientCompany", ""),
                "clientEmail": p_meta.get("clientEmail", ""),
                "clientPhone": p_meta.get("clientPhone", ""),
                "pm": p.pm_name,
                "projectType": p_meta.get("projectType") or "Design & Orders",
                "offering": p.offering,
                "sqm": p.sqm,
                "status": proj_status,
                "isDraft": is_draft_proj,
                "deadline": p.deadline,
                "start": p.start_date,
                "delay": p.delay_reason or p_meta.get("delay") or "None",
                "complete": p.complete_status,
                "targetMargin": p.target_margin,
                "actualMargin": p.actual_margin,
                "architectName": p_meta.get("architectName", ""),
                "architectCompany": p_meta.get("architectCompany", ""),
                "architectEmail": p_meta.get("architectEmail", ""),
                "architectPhone": p_meta.get("architectPhone", ""),
                "contractorName": p_meta.get("contractorName", ""),
                "contractorCompany": p_meta.get("contractorCompany", ""),
                "contractorEmail": p_meta.get("contractorEmail", ""),
                "contractorPhone": p_meta.get("contractorPhone", ""),
                "billingName": p_meta.get("billingName", ""),
                "billingEmail": p_meta.get("billingEmail", ""),
                "billingPhone": p_meta.get("billingPhone", ""),
                "billingDetails": p_meta.get("billingDetails", ""),
                "deliveryAddress": p_meta.get("deliveryAddress", ""),
                "contactsList": p_meta.get("contactsList"),
                "s1": p.s1 or "",
                "s2": p.s2 or "",
                "s3": p.s3 or "",
                "s4": p.s4 or "",
                "s5": p.s5 or "",
                "designFees": relational_fees,
                "orders": proj_orders
            }

        # Ensure all client-direct and unmapped order groups are included in projects_dict
        for p_key, p_orders in orders_by_project.items():
            if p_key not in projects_dict:
                c_name = "Direct Client"
                p_name = p_key
                pm_name = "Martin Döller"
                for o in p_orders:
                    if o.get("client") or o.get("clientCompany") or o.get("clientContact"):
                        c_name = o.get("client") or o.get("clientCompany") or o.get("clientContact")
                    if o.get("projectFullName"):
                        p_name = o.get("projectFullName")
                    if o.get("pmName"):
                        pm_name = o.get("pmName")

                projects_dict[p_key] = {
                    "id": None,
                    "key": p_key,
                    "name": p_name if p_name != p_key else (f"{c_name} (Direct)" if p_key.startswith("client-") else p_key),
                    "client": c_name,
                    "pm": pm_name,
                    "projectType": "Client-Direct" if p_key.startswith("client-") or "direct" in p_key.lower() else "Standard",
                    "offering": "Signature",
                    "sqm": "—",
                    "status": "Ongoing",
                    "deadline": "TBD",
                    "start": p_orders[0].get("orderDate") if p_orders and p_orders[0].get("orderDate") else "2026-01-01",
                    "complete": "Ongoing",
                    "targetMargin": 18.0,
                    "actualMargin": 18.0,
                    "s1": "",
                    "s2": "",
                    "s3": "",
                    "s4": "",
                    "s5": "",
                    "isLeadProject": bool(str(p_key).startswith("lead-")),
                    "designFees": fees_by_project.get(p_key, []),
                    "orders": p_orders
                }

        # Also include any lead-* containers that only have DesignFees (no Orders yet)
        for p_key, p_fees in fees_by_project.items():
            if str(p_key).startswith("lead-") and p_key not in projects_dict:
                projects_dict[p_key] = {
                    "id": p_key,
                    "key": p_key,
                    "name": f"Lead #{p_key.replace('lead-', '')}",
                    "client": "Lead Prospect",
                    "pm": "",
                    "offering": "Signature",
                    "sqm": "—",
                    "status": "Draft",
                    "deadline": "TBD",
                    "start": "2026-01-01",
                    "complete": "Draft",
                    "targetMargin": 18.0,
                    "actualMargin": 18.0,
                    "s1": "", "s2": "", "s3": "", "s4": "", "s5": "",
                    "isLeadProject": True,
                    "designFees": p_fees,
                    "orders": orders_by_project.get(p_key, [])
                }

        return projects_dict
    except Exception as e:
        print(f"Error dynamically building projects dict: {e}")
        raise HTTPException(status_code=500, detail=str(e))



