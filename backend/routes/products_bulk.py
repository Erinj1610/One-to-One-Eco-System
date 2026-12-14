import os
import time
import shutil
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from database.cloud_sql import get_db
from models.orm_models import Product, ProductFile, Supplier
from pydantic import BaseModel
from services.firebase_auth import verify_firebase_token

router = APIRouter(dependencies=[Depends(verify_firebase_token)])
public_router = APIRouter()

@public_router.get("/suppliers/list")
@router.get("/suppliers/list")
def list_suppliers(db: Session = Depends(get_db)):
    suppliers = db.query(Supplier).all()
    return [{"id": s.id, "name": s.name} for s in suppliers]

from fastapi.responses import StreamingResponse
import io
import csv

@public_router.get("/template/csv")
def download_csv_template():
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Headers
    headers = [
        "sku", "name", "brand", "cost_price", "trade_price", "retail_price",
        "stock_level", "family", "category", "reorder_level", "lead_time",
        "origin", "color", "dimmable", "dimming_protocol", "driver_incl",
        "light_source_incl", "light_source_type", "kelvin", "beam_angle",
        "cri", "ip_rating", "system_power", "lighting_type", "cutout", "driver_spec",
        "one_to_one_code", "foh_code_description", "client_description", "fitting_type",
        "consignment", "selection", "first_fix", "red_list", "markup",
        "recommended_retail_price", "qr", "qr_link", "client_code",
        "image_url", "technical_image_url"
    ]
    writer.writerow(headers)
    
    # A sample row
    sample_row = [
        "28402 9240 FW", "Downlight - Entero RD-S 14W 2700K 30° IP20 White", "Delta Light",
        "2416.37", "3451.95", "3835.50", "100", "Entero RD-S", "Downlight", "100", "6-8 Weeks",
        "Import", "White", "Yes", "Driver Dependent", "No", "Yes", "LED", "2700K", "30°",
        "90", "IP20", "14.0", "Architectural", "Ø76mm", "- External or Remote Driver",
        "1:1-ENT-RDS", "Front of House Entero S Description", "Entero RD-S Downlight White", "Recessed Downlight",
        "No", "Primary Selection", "First Fix", "No", "37%",
        "3835.50", "QR-CODE", "https://example.com/qr", "CLIENT-1002", "", ""
    ]
    writer.writerow(sample_row)
    
    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode("utf-8")),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=product_import_template.csv"}
    )

@public_router.post("/import/csv")
@router.post("/import/csv")
async def import_csv_file(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")
        
    contents = await file.read()
    decoded = contents.decode("utf-8")
    csv_reader = csv.DictReader(io.StringIO(decoded))
    
    added_count = 0
    updated_count = 0
    
    for row in csv_reader:
        sku = str(row.get("sku", "") or "").strip()
        name = str(row.get("name", "") or "").strip()
        if not sku or not name:
            continue
            
        try:
            cost = float(row.get("cost_price", 0) or 0)
            trade = float(row.get("trade_price", 0) or 0)
            retail = float(row.get("retail_price", 0) or 0)
            stock = int(row.get("stock_level", 0) or 0)
            reorder = int(row.get("reorder_level", 100) or 100)
            power = float(row.get("system_power", 0) or 0)
            rrp = float(row.get("recommended_retail_price", 0) or 0)
        except ValueError:
            cost = 0.0
            trade = 0.0
            retail = 0.0
            stock = 0
            reorder = 100
            power = 0.0
            rrp = 0.0
            
        prod_data = {
            "name": name,
            "brand": str(row.get("brand") or ""),
            "sku": sku,
            "cost_price": cost,
            "trade_price": trade,
            "retail_price": retail,
            "stock_level": stock,
            "reorder_level": reorder,
            "family": row.get("family"),
            "category": row.get("category"),
            "lead_time": row.get("lead_time"),
            "origin": row.get("origin"),
            "color": row.get("color"),
            "dimmable": row.get("dimmable"),
            "dimming_protocol": row.get("dimming_protocol"),
            "driver_incl": row.get("driver_incl"),
            "light_source_incl": row.get("light_source_incl"),
            "light_source_type": row.get("light_source_type"),
            "kelvin": row.get("kelvin"),
            "beam_angle": row.get("beam_angle"),
            "cri": row.get("cri"),
            "ip_rating": row.get("ip_rating"),
            "system_power": power,
            "lighting_type": row.get("lighting_type"),
            "cutout": row.get("cutout"),
            "driver_spec": row.get("driver_spec"),
            "one_to_one_code": row.get("one_to_one_code"),
            "foh_code_description": row.get("foh_code_description"),
            "client_description": row.get("client_description"),
            "fitting_type": row.get("fitting_type"),
            "consignment": row.get("consignment"),
            "selection": row.get("selection"),
            "first_fix": row.get("first_fix"),
            "red_list": row.get("red_list"),
            "markup": row.get("markup"),
            "recommended_retail_price": rrp,
            "qr": row.get("qr"),
            "qr_link": row.get("qr_link"),
            "client_code": row.get("client_code"),
            "image_url": row.get("image_url") or None,
            "technical_image_url": row.get("technical_image_url") or None
        }
        
        existing = db.query(Product).filter(Product.sku == sku).first()
        if existing:
            for key, val in prod_data.items():
                setattr(existing, key, val)
            updated_count += 1
        else:
            new_p = Product(**prod_data)
            db.add(new_p)
            added_count += 1
            
    db.commit()
    return {"message": "CSV imported successfully", "added": added_count, "updated": updated_count}

class ReconcileProductsSchema(BaseModel):
    products: List[dict]

@public_router.post("/reconcile-products-bulk")
@router.post("/reconcile-products-bulk")
def reconcile_products_bulk(payload: ReconcileProductsSchema, db: Session = Depends(get_db)):
    added_count = 0
    updated_count = 0

    # Get valid column names so we never try to set a column that doesn't exist yet
    from sqlalchemy import inspect as sa_inspect
    valid_cols = {c.key for c in sa_inspect(Product).mapper.column_attrs}

    try:
        seen_skus = set()  # Track SKUs processed in this batch to avoid duplicates
        for row in payload.products:
            sku = str(row.get("sku", "") or "").strip()
            name = str(row.get("name", "") or "").strip()
            if not sku or not name or sku in seen_skus:
                continue
            seen_skus.add(sku)

            try:
                cost = float(row.get("cost_price", 0) or 0)
                trade = float(row.get("trade_price", 0) or 0)
                retail = float(row.get("retail_price", 0) or 0)
                stock = int(row.get("stock_level", 0) or 0)
                reorder = int(row.get("reorder_level", 100) or 100)
                power = float(row.get("system_power", 0) or 0)
                rrp = float(row.get("recommended_retail_price", 0) or 0)
                internal_cost = float(row.get("internal_cost", 0) or 0)
            except (ValueError, TypeError):
                cost = 0.0; trade = 0.0; retail = 0.0
                stock = 0; reorder = 100; power = 0.0; rrp = 0.0; internal_cost = 0.0

            prod_data = {
                "name": name,
                "brand": row.get("brand"),
                "sku": sku,
                "cost_price": cost,
                "trade_price": trade,
                "retail_price": retail,
                "stock_level": stock,
                "reorder_level": reorder,
                "family": row.get("family"),
                "category": row.get("category"),
                "lead_time": row.get("lead_time"),
                "origin": row.get("origin"),
                "color": row.get("color"),
                "dimmable": row.get("dimmable"),
                "dimming_protocol": row.get("dimming_protocol"),
                "driver_incl": row.get("driver_incl"),
                "light_source_incl": row.get("light_source_incl"),
                "light_source_type": row.get("light_source_type"),
                "kelvin": row.get("kelvin"),
                "beam_angle": row.get("beam_angle"),
                "cri": row.get("cri"),
                "ip_rating": row.get("ip_rating"),
                "system_power": power,
                "lighting_type": row.get("lighting_type"),
                "cutout": row.get("cutout"),
                "driver_spec": row.get("driver_spec"),
                "one_to_one_code": row.get("one_to_one_code"),
                "foh_code_description": row.get("foh_code_description"),
                "client_description": row.get("client_description"),
                "fitting_type": row.get("fitting_type"),
                "consignment": row.get("consignment"),
                "selection": row.get("selection"),
                "first_fix": row.get("first_fix"),
                "red_list": row.get("red_list"),
                "markup": row.get("markup"),
                "recommended_retail_price": rrp,
                "internal_cost": internal_cost,
                "supplier_name": row.get("supplier_name") or row.get("supplier"),
                "local_or_import": row.get("local_or_import") or row.get("origin"),
                "driver_location": row.get("driver_location"),
                "fittings_per_driver": row.get("fittings_per_driver"),
                "driver_connection_type": row.get("driver_connection_type"),
                "driver_max_cable": row.get("driver_max_cable"),
                "qr": row.get("qr"),
                "qr_link": row.get("qr_link"),
                "client_code": row.get("client_code"),
                "image_url": row.get("image_url") or None,
                "technical_image_url": row.get("technical_image_url") or None,
            }

            # Only keep keys that actually exist as DB columns
            prod_data = {k: v for k, v in prod_data.items() if k in valid_cols}

            existing = db.query(Product).filter(Product.sku == sku).first()
            if existing:
                for key, val in prod_data.items():
                    setattr(existing, key, val)
                updated_count += 1
            else:
                new_p = Product(**prod_data)
                db.add(new_p)
                db.flush()  # Flush so subsequent queries in same transaction see this row
                added_count += 1

        db.commit()
        return {"message": "Reconciliation successful", "added": added_count, "updated": updated_count}

    except Exception as e:
        db.rollback()
        print(f"Reconcile error: {e}")
        raise HTTPException(status_code=500, detail=f"Import failed: {str(e)}")

# Enterprise Batch Update Payload Schemas
class BatchItemUpdate(BaseModel):
    id: int
    sku: Optional[str] = None
    changes: dict

class BatchUpdatePayload(BaseModel):
    updated_by_user_id: Optional[int] = None
    updated_by_name: Optional[str] = "Product Manager"
    updates: List[BatchItemUpdate]

@public_router.post("/batch-update")
@router.post("/batch-update")
def batch_update_products(
    payload: BatchUpdatePayload,
    db: Session = Depends(get_db)
):
    """
    Enterprise Batch Update Endpoint:
    - Atomically updates multiple products inside a single SQL Transaction.
    - Validates values (non-negative prices/stock, SKU uniqueness).
    - If ANY validation fails, ROLLBACKS the entire batch.
    - Records field-level changes to `product_audit_logs` table (ON DELETE RESTRICT).
    """
    from models.orm_models import ProductAuditLog
    from sqlalchemy import inspect as sa_inspect
    
    if not payload.updates:
        return {"message": "No updates provided", "updated_count": 0, "logs_count": 0}

    valid_cols = set(c.key for c in sa_inspect(Product).column_attrs)
    
    audit_logs = []
    updated_products = 0

    try:
        # Begin explicit SQL Transaction (FastAPI get_db handles session transaction)
        for item in payload.updates:
            prod = db.query(Product).filter(Product.id == item.id).first()
            if not prod:
                db.rollback()
                raise HTTPException(
                    status_code=400, 
                    detail=f"Batch Rollback: Product ID {item.id} not found in database."
                )

            changes = item.changes or {}
            
            # Validation Step
            for field, new_val in changes.items():
                if field not in valid_cols:
                    continue

                # 1. Price non-negative check
                if field in ("cost_price", "trade_price", "retail_price", "recommended_retail_price", "internal_cost"):
                    try:
                        val_num = float(new_val) if new_val is not None else 0.0
                        if val_num < 0:
                            db.rollback()
                            raise HTTPException(
                                status_code=400, 
                                detail=f"Batch Rollback Validation Error: Field '{field}' on SKU '{prod.sku}' cannot be negative (got {new_val})."
                            )
                    except (ValueError, TypeError):
                        db.rollback()
                        raise HTTPException(
                            status_code=400, 
                            detail=f"Batch Rollback Validation Error: Invalid numeric price '{new_val}' for '{field}' on SKU '{prod.sku}'."
                        )

                # 2. Stock non-negative check
                if field in ("stock_level", "reorder_level"):
                    try:
                        val_int = int(new_val) if new_val is not None else 0
                        if val_int < 0:
                            db.rollback()
                            raise HTTPException(
                                status_code=400, 
                                detail=f"Batch Rollback Validation Error: '{field}' on SKU '{prod.sku}' cannot be negative."
                            )
                    except (ValueError, TypeError):
                        db.rollback()
                        raise HTTPException(
                            status_code=400, 
                            detail=f"Batch Rollback Validation Error: Invalid integer value for '{field}' on SKU '{prod.sku}'."
                        )

                # 3. SKU Uniqueness check if SKU modified
                if field == "sku" and new_val != prod.sku:
                    existing_sku = db.query(Product).filter(Product.sku == new_val, Product.id != prod.id).first()
                    if existing_sku:
                        db.rollback()
                        raise HTTPException(
                            status_code=400, 
                            detail=f"Batch Rollback Validation Error: SKU '{new_val}' already exists on another product."
                        )

                # Track Audit Log entry if value actually changed
                old_val = getattr(prod, field, None)
                old_val_str = str(old_val) if old_val is not None else ""
                new_val_str = str(new_val) if new_val is not None else ""

                if old_val_str != new_val_str:
                    setattr(prod, field, new_val)
                    audit_entry = ProductAuditLog(
                        product_id=int(prod.id),
                        sku=str(prod.sku),
                        field_changed=str(field),
                        old_value=old_val_str,
                        new_value=new_val_str,
                        updated_by_user_id=payload.updated_by_user_id,
                        updated_by_name=payload.updated_by_name
                    )
                    audit_logs.append(audit_entry)

            updated_products += 1

        # Add all audit log records to DB session
        for log in audit_logs:
            db.add(log)

        # Commit entire transaction atomically
        db.commit()
        return {
            "message": f"Successfully updated {updated_products} product(s) in a single atomic transaction.",
            "updated_count": updated_products,
            "audit_logs_written": len(audit_logs)
        }

    except HTTPException:
        db.rollback()
        raise
    except Exception as err:
        db.rollback()
        print(f"Batch update error: {err}")
        raise HTTPException(status_code=500, detail=f"Batch Transaction Failed & Rolled Back: {str(err)}")

# 1. Fetch Audit Logs for a specific Product
@public_router.get("/{product_id}/audit-logs")
@router.get("/{product_id}/audit-logs")
def get_product_audit_logs(product_id: int, db: Session = Depends(get_db)):
    from models.orm_models import ProductAuditLog
    logs = db.query(ProductAuditLog).filter(ProductAuditLog.product_id == product_id).order_by(ProductAuditLog.timestamp.desc()).all()
    return [
        {
            "id": l.id,
            "product_id": l.product_id,
            "sku": l.sku,
            "field_changed": l.field_changed,
            "old_value": l.old_value,
            "new_value": l.new_value,
            "updated_by_name": l.updated_by_name or "Product Manager",
            "timestamp": l.timestamp.strftime("%d %b %Y, %H:%M:%S") if l.timestamp else ""
        }
        for l in logs
    ]

# 2. Bulk Supplier Re-Pricing Endpoint (Apply % Shift)
class BulkRepricingPayload(BaseModel):
    supplier_name: Optional[str] = None
    category: Optional[str] = None
    cost_percent_shift: float = 0.0   # e.g. 5.0 for +5%
    retail_percent_shift: float = 0.0 # e.g. 5.0 for +5%
    updated_by_name: Optional[str] = "Product Manager"

@public_router.post("/bulk-repricing")
@router.post("/bulk-repricing")
def bulk_repricing_shift(payload: BulkRepricingPayload, db: Session = Depends(get_db)):
    from models.orm_models import ProductAuditLog
    
    query = db.query(Product).filter(Product.is_active == True)
    if payload.supplier_name and payload.supplier_name != "All Suppliers":
        query = query.filter(Product.supplier_name == payload.supplier_name)
    if payload.category and payload.category not in ("All", "All Categories", ""):
        query = query.filter(
            (Product.category.ilike(f"%{payload.category}%")) |
            (Product.fitting_type.ilike(f"%{payload.category}%"))
        )

    target_products = query.all()
    if not target_products:
        return {"message": "No products matched the bulk re-pricing criteria.", "updated_count": 0}

    audit_logs = []
    updated_count = 0

    try:
        for p in target_products:
            # Shift Cost Price
            if payload.cost_percent_shift != 0.0:
                old_cost = p.cost_price or 0.0
                new_cost = round(old_cost * (1.0 + (payload.cost_percent_shift / 100.0)), 2)
                if old_cost != new_cost:
                    audit_logs.append(ProductAuditLog(
                        product_id=p.id, sku=p.sku, field_changed="cost_price",
                        old_value=str(old_cost), new_value=str(new_cost),
                        updated_by_name=payload.updated_by_name
                    ))
                    p.cost_price = new_cost

            # Shift Retail Price
            if payload.retail_percent_shift != 0.0:
                old_retail = p.retail_price or 0.0
                new_retail = round(old_retail * (1.0 + (payload.retail_percent_shift / 100.0)), 2)
                if old_retail != new_retail:
                    audit_logs.append(ProductAuditLog(
                        product_id=p.id, sku=p.sku, field_changed="retail_price",
                        old_value=str(old_retail), new_value=str(new_retail),
                        updated_by_name=payload.updated_by_name
                    ))
                    p.retail_price = new_retail
                    p.recommended_retail_price = new_retail

            updated_count += 1

        for log in audit_logs:
            db.add(log)

        db.commit()
        return {
            "message": f"Successfully re-priced {updated_count} product(s) by {payload.cost_percent_shift}% cost / {payload.retail_percent_shift}% retail.",
            "updated_count": updated_count,
            "audit_logs_written": len(audit_logs)
        }
    except Exception as err:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Bulk Re-pricing Failed: {str(err)}")

# 3. Product Accessories & Linking Endpoints
class AddAccessoryPayload(BaseModel):
    accessory_product_id: int
    relationship_type: str = "Required Driver"
    notes: Optional[str] = None

@public_router.get("/{product_id}/accessories")
@router.get("/{product_id}/accessories")
def get_product_accessories(product_id: int, db: Session = Depends(get_db)):
    from models.orm_models import ProductAccessory
    accs = db.query(ProductAccessory).filter(ProductAccessory.parent_product_id == product_id).all()
    out = []
    for a in accs:
        if a.accessory_product:
            out.append({
                "id": a.id,
                "parent_product_id": a.parent_product_id,
                "accessory_product_id": a.accessory_product_id,
                "relationship_type": a.relationship_type,
                "notes": a.notes,
                "sku": a.accessory_product.sku,
                "name": a.accessory_product.name,
                "cost_price": a.accessory_product.cost_price,
                "retail_price": a.accessory_product.retail_price,
                "stock": a.accessory_product.stock_level
            })
    return out

@public_router.post("/{product_id}/accessories")
@router.post("/{product_id}/accessories")
def add_product_accessory(product_id: int, payload: AddAccessoryPayload, db: Session = Depends(get_db)):
    from models.orm_models import ProductAccessory
    acc_prod = db.query(Product).filter(Product.id == payload.accessory_product_id).first()
    if not acc_prod:
        raise HTTPException(status_code=404, detail="Accessory product not found")
        
    new_acc = ProductAccessory(
        parent_product_id=product_id,
        accessory_product_id=payload.accessory_product_id,
        relationship_type=payload.relationship_type,
        notes=payload.notes
    )
    db.add(new_acc)
    db.commit()
    db.refresh(new_acc)
    return {"message": f"Linked accessory '{acc_prod.sku}' successfully.", "id": new_acc.id}

@public_router.delete("/{product_id}/accessories/{accessory_link_id}")
@router.delete("/{product_id}/accessories/{accessory_link_id}")
def delete_product_accessory(product_id: int, accessory_link_id: int, db: Session = Depends(get_db)):
    from models.orm_models import ProductAccessory
    acc = db.query(ProductAccessory).filter(ProductAccessory.id == accessory_link_id, ProductAccessory.parent_product_id == product_id).first()
    if not acc:
        raise HTTPException(status_code=404, detail="Linked accessory relationship not found")
    db.delete(acc)
    db.commit()
    return {"message": "Unlinked accessory successfully."}
