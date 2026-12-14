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

# Schema for creating/updating products
class ProductBase(BaseModel):
    name: str
    brand: Optional[str] = None
    sku: str
    cost_price: Optional[float] = 0.0
    trade_price: Optional[float] = 0.0
    retail_price: Optional[float] = 0.0
    stock_level: Optional[int] = 0
    supplier_id: Optional[int] = None
    
    family: Optional[str] = None
    category: Optional[str] = None
    reorder_level: Optional[int] = 100
    lead_time: Optional[str] = None
    origin: Optional[str] = None
    color: Optional[str] = None
    dimmable: Optional[str] = None
    dimming_protocol: Optional[str] = None
    driver_incl: Optional[str] = None
    light_source_incl: Optional[str] = None
    light_source_type: Optional[str] = None
    kelvin: Optional[str] = None
    beam_angle: Optional[str] = None
    cri: Optional[str] = None
    ip_rating: Optional[str] = None
    system_power: Optional[float] = 0.0
    lighting_type: Optional[str] = None
    cutout: Optional[str] = None
    driver_spec: Optional[str] = None
    
    # Custom fields from client old DB
    one_to_one_code: Optional[str] = None
    foh_code_description: Optional[str] = None
    client_description: Optional[str] = None
    fitting_type: Optional[str] = None
    consignment: Optional[str] = None
    selection: Optional[str] = None
    first_fix: Optional[str] = None
    red_list: Optional[str] = None
    markup: Optional[str] = None
    recommended_retail_price: Optional[float] = 0.0
    internal_cost: Optional[float] = 0.0
    supplier_cost: Optional[float] = 0.0
    supplier_name: Optional[str] = None
    local_or_import: Optional[str] = None
    driver_location: Optional[str] = None
    fittings_per_driver: Optional[str] = None
    driver_connection_type: Optional[str] = None
    driver_max_cable: Optional[str] = None
    qr: Optional[str] = None
    qr_link: Optional[str] = None
    client_code: Optional[str] = None
    image_url: Optional[str] = None
    technical_image_url: Optional[str] = None
    wetworks: Optional[str] = None
    is_active: Optional[bool] = True
    palladium_status: Optional[str] = 'VERIFIED'
    created_by_name: Optional[str] = None
    source_reference: Optional[str] = None
    pending_notes: Optional[str] = None

class ProductCreate(ProductBase):
    pass

class ProductUpdate(ProductBase):
    pass

# Helper to serialize product with files and supplier
def serialize_product(product: Product):
    from sqlalchemy import inspect as sa_inspect
    files_list = []
    for f in product.files:
        files_list.append({
            "id": f.id,
            "file_path": f.file_path,
            "file_name": f.file_name,
            "file_type": f.file_type,
            "uploaded_at": f.uploaded_at
        })
        
    supplier_info = None
    if product.supplier:
        supplier_info = {
            "id": product.supplier.id,
            "name": product.supplier.name,
            "contact_details": product.supplier.contact_details
        }
        
    # Dynamically extract ALL table columns so future DB schema changes auto-serialize
    mapper = sa_inspect(product.__class__)
    out = {col.key: getattr(product, col.key) for col in mapper.column_attrs}
    out["files"] = files_list
    out["supplier"] = supplier_info
    return out

@public_router.get("/summary")
def products_summary(db: Session = Depends(get_db)):
    """Global aggregate metrics and real stock valuations across the entire master database."""
    from sqlalchemy import func
    total = db.query(func.count(Product.id)).scalar() or 0
    low_stock = db.query(func.count(Product.id)).filter(
        Product.stock_level > 0,
        Product.stock_level <= Product.reorder_level
    ).scalar() or 0
    out_of_stock = db.query(func.count(Product.id)).filter(
        Product.stock_level <= 0
    ).scalar() or 0

    # True global stock valuation (positive stock on hand * unit cost)
    total_valuation = db.query(
        func.sum(Product.cost_price * Product.stock_level)
    ).filter(Product.stock_level > 0).scalar() or 0.0

    # True global retail valuation (positive stock on hand * retail price)
    total_retail_val = db.query(
        func.sum(Product.retail_price * Product.stock_level)
    ).filter(Product.stock_level > 0).scalar() or 0.0

    # True global stock margin
    total_margin_val = max(0.0, total_retail_val - total_valuation)
    avg_margin_pct = round((total_margin_val / total_retail_val * 100)) if total_retail_val > 0 else 37

    # Total physical units on hand
    total_units = db.query(
        func.sum(Product.stock_level)
    ).filter(Product.stock_level > 0).scalar() or 0

    pending_palladium = db.query(func.count(Product.id)).filter(
        Product.palladium_status == 'PENDING_PALLADIUM'
    ).scalar() or 0

    return {
        "total": total,
        "low_stock": low_stock,
        "out_of_stock": out_of_stock,
        "pending_palladium": pending_palladium,
        "total_valuation": round(total_valuation, 2),
        "total_retail_valuation": round(total_retail_val, 2),
        "total_margin_val": round(total_margin_val, 2),
        "avg_margin_pct": avg_margin_pct,
        "total_units": total_units
    }

@public_router.get("/filter-options")
def get_filter_options(db: Session = Depends(get_db)):
    from sqlalchemy import distinct
    categories = [r[0] for r in db.query(distinct(Product.category)).filter(Product.category.isnot(None), Product.category != '').order_by(Product.category).all()]
    suppliers = [r[0] for r in db.query(distinct(Product.supplier_name)).filter(Product.supplier_name.isnot(None), Product.supplier_name != '').order_by(Product.supplier_name).all()]
    brands = [r[0] for r in db.query(distinct(Product.brand)).filter(Product.brand.isnot(None), Product.brand != '').order_by(Product.brand).all()]
    families = [r[0] for r in db.query(distinct(Product.family)).filter(Product.family.isnot(None), Product.family != '').order_by(Product.family).all()]
    
    return {
        "categories": categories,
        "suppliers": suppliers,
        "brands": brands,
        "families": families
    }

@public_router.get("/")
def list_products(
    q: Optional[str] = None,
    category: Optional[str] = None,
    supplier: Optional[str] = None,
    brand: Optional[str] = None,
    family: Optional[str] = None,
    status: Optional[str] = None,
    palladium_status: Optional[str] = None,
    sort_by: Optional[str] = None,
    sort_dir: Optional[str] = "asc",
    limit: Optional[int] = 100,
    offset: Optional[int] = 0,
    db: Session = Depends(get_db)
):
    query = db.query(Product)
    
    if palladium_status:
        query = query.filter(Product.palladium_status == palladium_status)
    
    if q:
        query = query.filter(
            (Product.name.ilike(f"%{q}%")) | 
            (Product.sku.ilike(f"%{q}%")) | 
            (Product.one_to_one_code.ilike(f"%{q}%")) |
            (Product.foh_code_description.ilike(f"%{q}%")) |
            (Product.client_description.ilike(f"%{q}%")) |
            (Product.brand.ilike(f"%{q}%")) |
            (Product.category.ilike(f"%{q}%")) |
            (Product.supplier_name.ilike(f"%{q}%")) |
            (Product.family.ilike(f"%{q}%"))
        )
        
    if category and category not in ('All', 'All Categories', ''):
        query = query.filter(
            (Product.category.ilike(f"%{category}%")) |
            (Product.fitting_type.ilike(f"%{category}%"))
        )

    if supplier and supplier != 'All Suppliers':
        query = query.filter((Product.supplier_name == supplier) | (Product.brand == supplier))
        
    if brand and brand != 'All Brands':
        query = query.filter(Product.brand == brand)

    if family and family != 'All Families':
        query = query.filter(Product.family == family)

    if status:
        if status.lower() == "in stock":
            query = query.filter(Product.stock_level > 0)
        elif status.lower() == "out of stock":
            query = query.filter(Product.stock_level == 0)
        elif status.lower() == "low stock":
            query = query.filter(
                Product.stock_level > 0,
                Product.stock_level <= Product.reorder_level
            )
        elif status.lower() == "pending palladium":
            query = query.filter(Product.palladium_status == 'PENDING_PALLADIUM')

    total_count = query.count()

    # Dynamic Column Sorting
    sort_map = {
        "sku": Product.sku,
        "name": Product.name,
        "description": Product.name,
        "category": Product.category,
        "family": Product.family,
        "brand": Product.brand,
        "supplier": Product.supplier_name,
        "unit_cost": Product.cost_price,
        "unitcost": Product.cost_price,
        "cost_price": Product.cost_price,
        "supplier_cost": Product.supplier_cost,
        "internal_cost": Product.internal_cost,
        "retail_price": Product.retail_price,
        "retailprice": Product.retail_price,
        "rrp": Product.retail_price,
        "stock": Product.stock_level,
        "stock_level": Product.stock_level,
        "image": Product.image_url
    }

    sort_col = sort_map.get((sort_by or "").lower())
    if sort_col is not None:
        if (sort_dir or "asc").lower() == "desc":
            query = query.order_by(sort_col.desc().nullslast())
        else:
            query = query.order_by(sort_col.asc().nullsfirst())
    else:
        query = query.order_by(Product.name.asc())

    products = query.offset(offset).limit(limit).all()
    serialized = [serialize_product(p) for p in products]
            
    return {"items": serialized, "total": total_count, "limit": limit, "offset": offset}


@public_router.get("/specs-sheet-info")
def get_specs_sheet_info(db: Session = Depends(get_db)):
    from models.orm_models import PortalSetting
    from services.google_sheet_specs_service import DEFAULT_SPECS_SPREADSHEET_ID
    setting = db.query(PortalSetting).filter(PortalSetting.key == "google_sheet_product_specs").first()
    if setting and setting.value and isinstance(setting.value, dict):
        return {
            "configured": True,
            **setting.value
        }
    return {
        "configured": True,
        "spreadsheet_id": DEFAULT_SPECS_SPREADSHEET_ID,
        "spreadsheet_url": f"https://docs.google.com/spreadsheets/d/{DEFAULT_SPECS_SPREADSHEET_ID}/edit",
        "last_synced_at": None
    }


@public_router.post("/generate-specs-sheet")
def create_specs_sheet_endpoint(db: Session = Depends(get_db)):
    try:
        from services.google_sheet_specs_service import generate_specs_master_sheet
        res = generate_specs_master_sheet(db=db)
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/sync-sheet-specs")
def sync_sheet_specs_endpoint(db: Session = Depends(get_db)):
    try:
        from services.master_sync_service import execute_master_sync
        res = execute_master_sync(db_session=db)
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@public_router.post("/sync-new-items-to-inbox")
def sync_new_items_to_inbox_endpoint(db: Session = Depends(get_db)):
    try:
        from services.google_sheet_specs_service import sync_new_items_to_inbox
        res = sync_new_items_to_inbox(db=db)
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@public_router.get("/{product_id}")
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return serialize_product(product)


@public_router.post("/")
@router.post("/")
def create_product(product_data: ProductCreate, db: Session = Depends(get_db)):
    # Check if SKU is unique
    existing = db.query(Product).filter(Product.sku == product_data.sku).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Product SKU '{product_data.sku}' already exists.")
        
    from sqlalchemy import inspect as sa_inspect
    valid_cols = {c.key for c in sa_inspect(Product).columns}
    product_dict = {k: v for k, v in product_data.dict().items() if k in valid_cols}

    new_product = Product(**product_dict)
    db.add(new_product)
    db.commit()
    db.refresh(new_product)
    return {"message": "Product created successfully", "id": new_product.id, "product": serialize_product(new_product)}

class RemapSkuPayload(BaseModel):
    new_sku: str

@public_router.post("/{product_id}/verify-palladium")
@router.post("/{product_id}/verify-palladium")
def verify_product_in_palladium(product_id: int, db: Session = Depends(get_db)):
    """
    100% Read-Only verification against Palladium ERP MS SQL.
    Verifies that the product's SKU exists in tblInv.
    If found, sets palladium_status = 'VERIFIED' and syncs latest stock/price.
    """
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    import pymssql
    from services.palladium_sync import PALLADIUM_CONFIG

    try:
        p_conn = pymssql.connect(
            server=PALLADIUM_CONFIG['server'],
            port=PALLADIUM_CONFIG['port'],
            user=PALLADIUM_CONFIG['user'],
            password=PALLADIUM_CONFIG['password'],
            database=PALLADIUM_CONFIG['database'],
            timeout=10
        )
        p_cursor = p_conn.cursor(as_dict=True)
        
        # Read-only existence check
        p_cursor.execute("""
            SELECT TOP 1 
                i.strPartNumber AS sku,
                i.strDesc AS name,
                ISNULL(p.curSellingPrice, 0.0) AS retail_price,
                ISNULL(e.dblOnHand, 0.0) AS stock_on_hand
            FROM tblInv i
            LEFT JOIN tblInvPrice p ON i.strPartNumber = p.strPartNumber AND p.intPriceLevel = 1
            LEFT JOIN tblInvExt e ON i.strPartNumber = e.strPartNumber AND e.strLocation = 'MAIN'
            WHERE UPPER(LTRIM(RTRIM(i.strPartNumber))) = UPPER(LTRIM(RTRIM(%s)))
        """, (product.sku,))
        
        row = p_cursor.fetchone()
        p_conn.close()

        if not row:
            raise HTTPException(
                status_code=400, 
                detail=f"SKU '{product.sku}' was not found in Palladium ERP yet. Please enter this item in Palladium first."
            )

        # Found in Palladium! Mark as verified
        product.palladium_status = "VERIFIED"
        if row.get("retail_price") and row["retail_price"] > 0:
            product.retail_price = float(row["retail_price"])
        if row.get("stock_on_hand") is not None:
            product.stock_on_hand = float(row["stock_on_hand"])
            product.stock_level = int(row["stock_on_hand"])
            
        db.commit()
        db.refresh(product)
        return {
            "success": True,
            "message": f"Successfully verified SKU '{product.sku}' in Palladium ERP!",
            "product": serialize_product(product)
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to query Palladium ERP: {str(e)}")

@public_router.post("/{product_id}/remap-palladium-sku")
@router.post("/{product_id}/remap-palladium-sku")
def remap_product_sku(product_id: int, payload: RemapSkuPayload, db: Session = Depends(get_db)):
    """
    Updates the product SKU (and cascades to active orders/items)
    and verifies it against Palladium ERP read-only.
    """
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    new_sku = payload.new_sku.strip()
    if not new_sku:
        raise HTTPException(status_code=400, detail="New SKU cannot be empty")

    old_sku = product.sku

    import pymssql
    from services.palladium_sync import PALLADIUM_CONFIG
    from models.orm_models import OrderItem, BOQItem, Order

    # 1. Check if the target SKU already exists in the portal database (e.g. synced from Palladium)
    existing_official = db.query(Product).filter(Product.sku == new_sku, Product.id != product_id).first()

    # 2. Read-only existence check in Palladium ERP
    row = None
    try:
        p_conn = pymssql.connect(
            server=PALLADIUM_CONFIG['server'],
            port=PALLADIUM_CONFIG['port'],
            user=PALLADIUM_CONFIG['user'],
            password=PALLADIUM_CONFIG['password'],
            database=PALLADIUM_CONFIG['database'],
            timeout=10
        )
        p_cursor = p_conn.cursor(as_dict=True)
        p_cursor.execute("""
            SELECT TOP 1 
                i.strPartNumber AS sku,
                i.strDesc AS name,
                ISNULL(p.curSellingPrice, 0.0) AS retail_price,
                ISNULL(e.dblOnHand, 0.0) AS stock_on_hand
            FROM tblInv i
            LEFT JOIN tblInvPrice p ON i.strPartNumber = p.strPartNumber AND p.intPriceLevel = 1
            LEFT JOIN tblInvExt e ON i.strPartNumber = e.strPartNumber AND e.strLocation = 'MAIN'
            WHERE UPPER(LTRIM(RTRIM(i.strPartNumber))) = UPPER(LTRIM(RTRIM(%s)))
        """, (new_sku,))
        row = p_cursor.fetchone()
        p_conn.close()
    except Exception as e:
        row = None

    # 3. Resolve target product & its metadata (name, brand, supplier, dimming)
    # If the official product already exists in the portal database (e.g. synced from Palladium),
    # purge the temporary placeholder product completely so no duplicate or temp code remains.
    if existing_official:
        target_product = existing_official
        if row:
            target_product.palladium_status = "VERIFIED"
            if row.get("retail_price") and row["retail_price"] > 0:
                target_product.retail_price = float(row["retail_price"])
            if row.get("stock_on_hand") is not None:
                target_product.stock_on_hand = float(row["stock_on_hand"])
                target_product.stock_level = int(row["stock_on_hand"])

        # Delete the temporary product record completely
        db.delete(product)
        db.commit()
        db.refresh(target_product)
        purged_temp = True
    else:
        # The official product was not in portal DB yet: rename current record to official SKU
        product.sku = new_sku
        if row:
            product.palladium_status = "VERIFIED"
            if row.get("retail_price") and row["retail_price"] > 0:
                product.retail_price = float(row["retail_price"])
            if row.get("stock_on_hand") is not None:
                product.stock_on_hand = float(row["stock_on_hand"])
                product.stock_level = int(row["stock_on_hand"])
        db.commit()
        db.refresh(product)
        target_product = product
        purged_temp = False

    # Extract official metadata to propagate to order line items (while strictly preserving cost/retail prices)
    official_desc = target_product.client_description or target_product.name
    official_brand = target_product.brand or ''
    official_supplier = target_product.supplier_name or ''
    official_dimming = target_product.dimming_protocol or target_product.dimmable or 'Non-dim'
    serialized_target = serialize_product(target_product)

    # 4. Cascade rename across all OrderItems, BOQItems, and Takeoff data
    # (Existing quoted pricing remains locked on the line items)
    order_items = db.query(OrderItem).filter(OrderItem.code == old_sku).all()
    for oi in order_items:
        oi.code = new_sku
        if official_desc:
            oi.description = official_desc
        if official_brand:
            oi.brand = official_brand
        if official_supplier:
            oi.supplier = official_supplier
        if official_dimming and official_dimming != 'NOT FOUND':
            oi.dimming = official_dimming

    boq_items = db.query(BOQItem).filter(BOQItem.product_code == old_sku).all()
    for bi in boq_items:
        bi.product_code = new_sku

    impacted_order_numbers = set()
    for oi in order_items:
        if not oi.order_id:
            continue
        order_rec = None
        # oi.order_id is String in DB and may be an int string ('1042') or formatted string ('Q-2026-0664')
        if str(oi.order_id).isdigit():
            order_rec = db.query(Order).filter(Order.id == int(oi.order_id)).first()
        else:
            order_rec = db.query(Order).filter(Order.po_number == str(oi.order_id)).first()
        
        if order_rec:
            impacted_order_numbers.add(order_rec.po_number or f"ORD-{order_rec.id}")
        else:
            impacted_order_numbers.add(f"Order #{oi.order_id}")

    orders_with_takeoff = db.query(Order).filter(Order.takeoff_data.isnot(None)).all()
    for ord_obj in orders_with_takeoff:
        changed = False
        tdata = ord_obj.takeoff_data
        
        # Format 1: List of items
        if isinstance(tdata, list):
            for item in tdata:
                if isinstance(item, dict) and item.get("code") == old_sku:
                    item["code"] = new_sku
                    if official_desc:
                        item["description"] = official_desc
                    if official_brand:
                        item["brand"] = official_brand
                    if official_supplier:
                        item["supplier"] = official_supplier
                    if official_dimming and official_dimming != 'NOT FOUND':
                        item["dimming"] = official_dimming
                    changed = True
        # Format 2: Dict with specifications and countUpRows
        elif isinstance(tdata, dict):
            # 1. Update specifications map
            specs = tdata.get("specifications")
            if isinstance(specs, dict):
                for tag, s_val in specs.items():
                    if isinstance(s_val, dict):
                        prod_sub = s_val.get("product")
                        if isinstance(prod_sub, dict) and prod_sub.get("sku") == old_sku:
                            # Keep user's customCost and customRetail, but update product object
                            s_val["product"] = serialized_target
                            changed = True
                        if s_val.get("product_code") == old_sku:
                            s_val["product_code"] = new_sku
                            changed = True
            # 2. Update countUpRows
            rows = tdata.get("countUpRows")
            if isinstance(rows, list):
                for r in rows:
                    if isinstance(r, dict) and r.get("code") == old_sku:
                        r["code"] = new_sku
                        changed = True

        if changed:
            impacted_order_numbers.add(ord_obj.po_number or f"ORD-{ord_obj.id}")
            from sqlalchemy.orm.attributes import flag_modified
            flag_modified(ord_obj, "takeoff_data")

    db.commit()

    status_msg = f"Successfully remapped quote line items from '{old_sku}' to official SKU '{new_sku}'."
    if purged_temp:
        status_msg += f" Temporary code '{old_sku}' has been permanently purged from products."
    if row:
        status_msg += " Verified in Palladium ERP."
    else:
        status_msg += " Note: Not found in Palladium yet."

    if impacted_order_numbers:
        status_msg += f" Updated in {len(impacted_order_numbers)} order(s): {', '.join(sorted(impacted_order_numbers))}."

    return {
        "success": True,
        "message": status_msg,
        "is_verified": bool(row),
        "purged_temp_sku": old_sku if purged_temp else None,
        "impacted_orders": list(impacted_order_numbers),
        "product": serialize_product(target_product)
    }

@public_router.put("/{product_id}")
@router.put("/{product_id}")
def update_product(product_id: int, product_data: ProductUpdate, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
        
    # Check SKU uniqueness if changed
    if product.sku != product_data.sku:
        existing = db.query(Product).filter(Product.sku == product_data.sku).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"Product SKU '{product_data.sku}' already exists.")

    from sqlalchemy import inspect as sa_inspect
    valid_cols = {c.key for c in sa_inspect(Product).columns}
    for key, value in product_data.dict().items():
        if key in valid_cols:
            setattr(product, key, value)
        
    db.commit()
    db.refresh(product)
    return {"message": "Product updated successfully", "product": serialize_product(product)}

@public_router.delete("/{product_id}")
@router.delete("/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    sku = product.sku
    # PERMANENT ERP GUARD: Product deletion is completely disabled to protect order/quote history.
    # Automatically convert is_active to False instead.
    setattr(product, 'is_active', False)
    db.commit()
    return {
        "message": f"Product deletion is disabled. SKU '{sku}' has been marked as 'Inactive' so it cannot be used on new orders, while preserving all historical records.",
        "archived": True
    }

# File uploading support
@public_router.post("/{product_id}/upload")
@router.post("/{product_id}/upload")
def upload_product_file(
    product_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
        
    # Ensure local upload dir exists
    upload_dir = "uploads"
    os.makedirs(upload_dir, exist_ok=True)
    
    # Save the file locally
    safe_filename = f"{int(time.time())}_{file.filename.replace(' ', '_')}"
    file_path = os.path.join(upload_dir, safe_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # Create DB entry (serve files relatively using /uploads)
    db_file_path = f"/uploads/{safe_filename}"
    file_type = "image" if file.content_type.startswith("image/") else "pdf" if file.content_type == "application/pdf" else "other"
    
    new_file = ProductFile(
        product_id=product_id,
        file_path=db_file_path,
        file_name=file.filename,
        file_type=file_type,
        uploaded_at=time.strftime("%Y-%m-%d %H:%M:%S")
    )
    
    db.add(new_file)
    db.commit()
    db.refresh(new_file)
    
    return {
        "message": "File uploaded successfully",
        "file": {
            "id": new_file.id,
            "file_path": new_file.file_path,
            "file_name": new_file.file_name,
            "file_type": new_file.file_type
        }
    }

# Dedicated image upload endpoint — stores URL directly on the product row
@public_router.post("/{product_id}/upload-image")
@router.post("/{product_id}/upload-image")
def upload_product_image(
    product_id: int,
    file_category: str = Form(...),  # 'product_image' or 'technical_image'
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    if file_category not in ("product_image", "technical_image"):
        raise HTTPException(status_code=400, detail="file_category must be 'product_image' or 'technical_image'")

    upload_dir = "uploads"
    os.makedirs(upload_dir, exist_ok=True)

    safe_filename = f"{int(time.time())}_{file.filename.replace(' ', '_')}"
    file_path = os.path.join(upload_dir, safe_filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    db_file_path = f"/uploads/{safe_filename}"

    if file_category == "product_image":
        product.image_url = db_file_path
    else:
        product.technical_image_url = db_file_path

    db.commit()
    db.refresh(product)

    return {
        "message": f"{file_category} uploaded successfully",
        "file_path": db_file_path,
        "product": serialize_product(product)
    }

# Also support deleting a file
@public_router.delete("/{product_id}/files/{file_id}")
@router.delete("/{product_id}/files/{file_id}")
def delete_product_file(product_id: int, file_id: int, db: Session = Depends(get_db)):
    db_file = db.query(ProductFile).filter(
        ProductFile.id == file_id,
        ProductFile.product_id == product_id
    ).first()
    
    if not db_file:
        raise HTTPException(status_code=404, detail="File not found")
        
    # Delete local file if it exists
    local_path = db_file.file_path.lstrip("/")
    if os.path.exists(local_path):
        try:
            os.remove(local_path)
        except Exception as e:
            print(f"Warning: could not delete local file {local_path}: {e}")
            
    db.delete(db_file)
    db.commit()
    return {"message": "File deleted successfully"}

# Fetch list of suppliers

# Include split bulk, CSV, repricing & accessories routes
from routes.products_bulk import router as bulk_router, public_router as bulk_public_router
router.include_router(bulk_router)
public_router.include_router(bulk_public_router)
