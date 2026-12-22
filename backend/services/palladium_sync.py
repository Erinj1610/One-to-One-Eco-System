import sys
import os
import time
import json
import logging
from datetime import datetime, timezone
from typing import Dict, Any, Optional

import pymssql
from sqlalchemy.orm import Session
from sqlalchemy import text

from database.cloud_sql import SessionLocal, get_db
from models.orm_models import (
    Product, 
    PalladiumPOLine, 
    PalladiumGRNLine, 
    PalladiumInvoiceLine, 
    PalladiumPickTicketLine,
    PalladiumPayment, 
    OrderPaymentAllocation,
    ProcurementAllocation,
    OrderItem
)

logger = logging.getLogger(__name__)

PALLADIUM_CONFIG = {
    "server": os.getenv("PALLADIUM_SERVER", "palladiumacc-db03.kerridgecs.online"),
    "port": int(os.getenv("PALLADIUM_PORT", "61025")),
    "user": os.getenv("PALLADIUM_USER", "OnetoOne"),
    "password": os.getenv("PALLADIUM_PASSWORD", "onetoone_20260223_!@#"),
    "database": os.getenv("PALLADIUM_DATABASE", "paldbOnetoOneLive")
}

def sync_palladium_to_cloud_sql(db_session: Optional[Session] = None) -> Dict[str, Any]:
    """
    Executes a 100% read-only synchronization from Palladium ERP (MS SQL Server)
    into the Portal's Google Cloud SQL Database (PostgreSQL).
    
    1. Reads tblInv (Items), tblInvPrice (Regular Selling Prices), and tblInvExt (Stock per Location).
    2. Reconciles and upserts into the 'products' table.
    3. Preserves all portal-specific lighting design specs and files.
    """
    start_time = time.time()
    db = db_session if db_session else SessionLocal()
    should_close_db = db_session is None

    try:
        # 1. Connect to Palladium MS SQL Server (Read-Only)
        logger.info(f"Connecting read-only to Palladium MS SQL ({PALLADIUM_CONFIG['server']}:{PALLADIUM_CONFIG['port']})...")
        p_conn = pymssql.connect(
            server=PALLADIUM_CONFIG['server'],
            port=PALLADIUM_CONFIG['port'],
            user=PALLADIUM_CONFIG['user'],
            password=PALLADIUM_CONFIG['password'],
            database=PALLADIUM_CONFIG['database']
        )
        p_cursor = p_conn.cursor(as_dict=True)

        # 2. Fetch inventory items and prices from REGULAR, SUPPLIER, and INTERNAL pricelists
        p_cursor.execute("""
            SELECT 
                i.strPartNumber AS sku,
                i.strDesc AS name,
                i.strCategory AS category,
                i.strSubCategory AS family,
                i.strBuyUnit AS buy_unit,
                i.strSellUnit AS sell_unit,
                i.strUnitOfMeasure AS unit_of_measure,
                i.bitInactive AS is_inactive,
                i.decLastPPUnit AS last_cost,
                i.decStandardCost AS standard_cost,
                i.decSumOnHand AS sum_on_hand,
                i.decSumAvail AS sum_avail,
                i.decSumAlloc AS sum_alloc,
                i.decSumOnOrder AS sum_on_order,
                i.decOrderLeadTime AS lead_time_days,
                i.dteRowUpdated AS row_updated,
                p_reg.decSelling AS selling_price,
                p_reg.decEstLocalCost AS price_est_cost,
                p_sup.decEstLocalCost AS supplier_est_cost,
                p_int.decSelling AS internal_price
            FROM tblInv i
            LEFT JOIN tblInvPrice p_reg 
                ON i.strPartNumber = p_reg.strPartNumber 
                AND p_reg.strPricelist = 'REGULAR'
            LEFT JOIN tblInvPrice p_sup 
                ON i.strPartNumber = p_sup.strPartNumber 
                AND p_sup.strPricelist = 'SUPPLIER'
            LEFT JOIN tblInvPrice p_int 
                ON i.strPartNumber = p_int.strPartNumber 
                AND p_int.strPricelist = 'INTERNAL'
        """)
        palladium_items = p_cursor.fetchall()

        # 3. Fetch bin-level stock breakdown (tblInvExtBin + tblInvLocBin)
        p_cursor.execute("""
            SELECT 
                b.strPartNumber AS sku,
                b.strLocName AS loc_name,
                COALESCE(lb.strBinCode, 'DEFAULT') AS bin_code,
                COALESCE(lb.strDescription, 'Default Bin') AS bin_desc,
                b.decOnHand AS on_hand,
                b.decAvail AS avail,
                b.decAlloc AS alloc
            FROM tblInvExtBin b
            LEFT JOIN tblInvLocBin lb ON b.lngBinID = lb.lngID
            WHERE b.decOnHand > 0 OR b.decAvail > 0 OR b.decAlloc > 0
            ORDER BY b.strPartNumber, b.strLocName, lb.strBinCode;
        """)
        bin_rows = p_cursor.fetchall()

        # Location-level stock fallback (tblInvExt)
        p_cursor.execute("""
            SELECT 
                strPartNumber AS sku, 
                strLocName AS loc, 
                decOnHand AS on_hand, 
                decAvail AS avail, 
                decAlloc AS alloc
            FROM tblInvExt
            WHERE decOnHand > 0 OR decAvail > 0 OR decAlloc > 0
        """)
        loc_rows = p_cursor.fetchall()

        # 4. Fetch vendor/supplier links
        p_cursor.execute("""
            SELECT 
                iv.strPartNumber AS sku,
                iv.strVendName AS vendor_number,
                COALESCE(v.strVendDesc, iv.strVendName) AS vendor_name,
                iv.strItemCode AS vendor_item_code,
                iv.strItemDesc AS vendor_item_desc,
                iv.intWarrantyDays AS warranty_days,
                iv.decPrice AS vendor_price,
                CAST(1.0000 AS decimal(18,4)) AS exchange_rate,
                iv.decLocalPrice AS local_price,
                iv.decDiscPerc AS discount_pct,
                iv.decLandedCostFactor AS landed_cost_factor_pct,
                CAST((iv.decLocalPrice * (1.0 + (COALESCE(iv.decLandedCostFactor, 0.0) / 100.0))) AS decimal(18,2)) AS estimated_landed,
                iv.bitPreferred AS is_preferred
            FROM tblInvVend iv
            LEFT JOIN tblVendors v ON iv.strVendName = v.strVendName
            ORDER BY iv.strPartNumber, iv.bitPreferred DESC;
        """)
        vend_rows = p_cursor.fetchall()
        p_conn.close()

        # Group location and bin breakdown by SKU as an Array
        loc_map = {}
        for br in bin_rows:
            sku = str(br['sku']).strip()
            if sku not in loc_map:
                loc_map[sku] = []
            loc_map[sku].append({
                "location": str(br['loc_name']).strip(),
                "bin_code": str(br['bin_code']).strip(),
                "bin_desc": str(br['bin_desc']).strip(),
                "on_hand": float(br['on_hand'] or 0.0),
                "avail": float(br['avail'] or 0.0),
                "alloc": float(br['alloc'] or 0.0)
            })

        for lr in loc_rows:
            sku = str(lr['sku']).strip()
            if sku not in loc_map:
                loc_map[sku] = []
                loc_map[sku].append({
                    "location": str(lr['loc']).strip(),
                    "bin_code": "DEFAULT",
                    "bin_desc": "Main Location",
                    "on_hand": float(lr['on_hand'] or 0.0),
                    "avail": float(lr['avail'] or 0.0),
                    "alloc": float(lr['alloc'] or 0.0)
                })

        # Map list of vendors with complete 12 columns by SKU
        vend_map = {}
        for vr in vend_rows:
            sku = str(vr['sku']).strip()
            if sku not in vend_map:
                vend_map[sku] = []
            vend_map[sku].append({
                "vendor_number": str(vr.get('vendor_number') or '').strip(),
                "vendor_name": str(vr.get('vendor_name') or '').strip(),
                "vendor_item_code": str(vr.get('vendor_item_code') or '').strip(),
                "vendor_item_desc": str(vr.get('vendor_item_desc') or '').strip(),
                "warranty_days": int(vr.get('warranty_days') or 0),
                "vendor_price": float(vr.get('vendor_price') or 0.0),
                "exchange_rate": float(vr.get('exchange_rate') or 1.0),
                "local_price": float(vr.get('local_price') or 0.0),
                "discount_pct": float(vr.get('discount_pct') or 0.0),
                "landed_cost_factor_pct": float(vr.get('landed_cost_factor_pct') or 0.0),
                "estimated_landed": float(vr.get('estimated_landed') or 0.0),
                "is_preferred": bool(vr.get('is_preferred'))
            })

        # 5. Prepare payload for high-performance single-query PostgreSQL bulk update
        payload = []
        new_items = []
        existing_skus = set(r[0] for r in db.query(Product.sku).all() if r[0])
        now_dt = datetime.now(timezone.utc)

        for item in palladium_items:
            raw_sku = item.get('sku')
            if not raw_sku:
                continue
            sku = str(raw_sku).strip()

            name = str(item.get('name') or sku).strip()
            category = str(item.get('category') or '').strip() or None
            family = str(item.get('family') or '').strip() or None

            # True Factory Cost (Supplier) comes from Estimated Local Cost on SUPPLIER pricelist (fallback: REGULAR local cost / last PP unit / standard cost)
            raw_sup_cost = float(item.get('supplier_est_cost') or 0.0)
            raw_reg_cost = float(item.get('price_est_cost') or 0.0)
            supplier_cost_val = raw_sup_cost if raw_sup_cost > 0 else float(raw_reg_cost or item.get('last_cost') or item.get('standard_cost') or 0.0)
            
            # PM Internal Cost comes from REGULAR Estimated Local Cost (or INTERNAL Selling Price if REGULAR local cost is 0), fallback to supplier_cost_val
            raw_internal_price = float(item.get('internal_price') or 0.0)
            if raw_reg_cost > 0:
                internal_cost_val = raw_reg_cost
            elif raw_internal_price > 0:
                internal_cost_val = raw_internal_price
            else:
                internal_cost_val = supplier_cost_val

            # cost_price serves as the PM base cost everywhere in portal
            cost_val = internal_cost_val
            selling_val = float(item.get('selling_price') or 0.0)

            sum_avail = float(item.get('sum_avail') or 0.0)
            sum_on_hand = float(item.get('sum_on_hand') or 0.0)
            sum_alloc = float(item.get('sum_alloc') or 0.0)
            sum_on_order = float(item.get('sum_on_order') or 0.0)

            is_active = not bool(item.get('is_inactive'))
            uom = str(item.get('sell_unit') or item.get('unit_of_measure') or 'EA').strip()
            lead_days = item.get('lead_time_days')
            lead_str = f"{int(lead_days)} days" if lead_days and float(lead_days) > 0 else None
            loc_json = loc_map.get(sku)
            vend_list = vend_map.get(sku) or []
            primary_vendor = vend_list[0]['vendor_name'] if len(vend_list) > 0 else None

            row_data = {
                "sku": sku,
                "name": name,
                "category": category,
                "family": family,
                "supplier_name": primary_vendor,
                "supplier_details_json": json.dumps(vend_list) if vend_list else None,
                "cost_price": cost_val,
                "internal_cost": internal_cost_val,
                "supplier_cost": supplier_cost_val,
                "retail_price": selling_val,
                "sum_avail": sum_avail,
                "sum_on_hand": sum_on_hand,
                "sum_alloc": sum_alloc,
                "sum_on_order": sum_on_order,
                "is_active": is_active,
                "unit_of_measure": uom,
                "lead_time": lead_str,
                "stock_locations_json": json.dumps(loc_json) if loc_json else None
            }

            if sku in existing_skus:
                payload.append(row_data)
            else:
                new_items.append(Product(
                    sku=sku,
                    name=name,
                    client_description=name,
                    category=category,
                    family=family,
                    supplier_name=primary_vendor,
                    supplier_details_json=vend_list,
                    cost_price=cost_val,
                    internal_cost=internal_cost_val,
                    supplier_cost=supplier_cost_val,
                    retail_price=selling_val,
                    trade_price=selling_val,
                    stock_level=int(sum_avail),
                    stock_available=sum_avail,
                    stock_on_hand=sum_on_hand,
                    stock_allocated=sum_alloc,
                    stock_on_order=sum_on_order,
                    is_active=is_active,
                    unit_of_measure=uom,
                    lead_time=lead_str,
                    stock_locations_json=loc_json,
                    palladium_last_synced_at=now_dt
                ))

        # Bulk update existing items in a single query
        updated_count = 0
        if payload:
            bulk_sql = """
            UPDATE products AS p
            SET 
                name = v.name,
                client_description = CASE 
                    WHEN p.client_description IS NULL OR p.client_description = p.name OR p.client_description = '' 
                    THEN v.name 
                    ELSE p.client_description 
                END,
                category = COALESCE(v.category, p.category),
                family = COALESCE(v.family, p.family),
                supplier_name = COALESCE(v.supplier_name, p.supplier_name),
                supplier_details_json = CASE WHEN v.supplier_details_json IS NOT NULL THEN CAST(v.supplier_details_json AS json) ELSE p.supplier_details_json END,
                cost_price = v.cost_price,
                internal_cost = v.internal_cost,
                supplier_cost = v.supplier_cost,
                retail_price = v.retail_price,
                trade_price = v.retail_price,
                stock_level = CAST(v.sum_avail AS integer),
                stock_available = v.sum_avail,
                stock_on_hand = v.sum_on_hand,
                stock_allocated = v.sum_alloc,
                stock_on_order = v.sum_on_order,
                is_active = v.is_active,
                unit_of_measure = v.unit_of_measure,
                lead_time = v.lead_time,
                stock_locations_json = CASE WHEN v.stock_locations_json IS NOT NULL THEN CAST(v.stock_locations_json AS json) ELSE p.stock_locations_json END,
                palladium_last_synced_at = NOW()
            FROM json_to_recordset(CAST(:payload AS json)) AS v(
                sku text,
                name text,
                category text,
                family text,
                supplier_name text,
                supplier_details_json text,
                cost_price float8,
                internal_cost float8,
                supplier_cost float8,
                retail_price float8,
                sum_avail float8,
                sum_on_hand float8,
                sum_alloc float8,
                sum_on_order float8,
                is_active boolean,
                unit_of_measure text,
                lead_time text,
                stock_locations_json text
            )
            WHERE p.sku = v.sku;
            """
            CHUNK_SIZE = 500
            for i in range(0, len(payload), CHUNK_SIZE):
                chunk = payload[i:i + CHUNK_SIZE]
                res = db.execute(text(bulk_sql), {'payload': json.dumps(chunk)})
                updated_count += res.rowcount

        created_count = 0
        if new_items:
            db.add_all(new_items)
            created_count = len(new_items)

        db.commit()

        duration = round(time.time() - start_time, 2)
        logger.info(f"Palladium Sync completed in {duration}s: {updated_count} updated, {created_count} created.")

        return {
            "status": "success",
            "message": f"Successfully synced {len(palladium_items)} items from Palladium ({updated_count} updated, {created_count} new) in {duration}s",
            "total_scanned": len(palladium_items),
            "updated_count": updated_count,
            "created_count": created_count,
            "duration_seconds": duration,
            "synced_at": now_dt.isoformat()
        }

    except Exception as e:
        db.rollback()
        logger.error(f"Palladium Sync Error: {e}", exc_info=True)
        raise RuntimeError(f"Palladium Synchronization Failed: {e}")
    finally:
        if should_close_db:
            db.close()


def sync_palladium_purchase_orders(db_session: Optional[Session] = None) -> Dict[str, Any]:
    """
    100% read-only synchronization of Purchase Orders from Palladium ERP (biPurchaseOrders)
    into Cloud SQL (palladium_po_lines).
    """
    start_time = time.time()
    db = db_session if db_session else SessionLocal()
    should_close_db = db_session is None

    try:
        p_conn = pymssql.connect(
            server=PALLADIUM_CONFIG['server'],
            port=PALLADIUM_CONFIG['port'],
            user=PALLADIUM_CONFIG['user'],
            password=PALLADIUM_CONFIG['password'],
            database=PALLADIUM_CONFIG['database'],
            timeout=25
        )
        p_cursor = p_conn.cursor(as_dict=True)

        # 1. Fetch references from PO header table instantly (0.05s)
        p_cursor.execute("SELECT strOrdPDocID, strReference FROM tblOrderDocP")
        ref_map = {str(r.get("strOrdPDocID") or "").strip(): str(r.get("strReference") or "").strip() for r in p_cursor.fetchall()}

        # 2. Probe and fetch line optional fields (F12) for line-level ETAs
        # Line optional fields in Palladium are dynamically configured and stored in either tblOrderDocPLineUDF or tblOrderDocPDT
        line_eta_map = {}
        try:
            p_cursor.execute("""
                SELECT COLUMN_NAME 
                FROM INFORMATION_SCHEMA.COLUMNS 
                WHERE TABLE_NAME = 'tblOrderDocPLineUDF'
            """)
            udf_cols = [str(c.get("COLUMN_NAME") or "") for c in p_cursor.fetchall()]
            if udf_cols:
                # Find date or user columns
                select_cols = [c for c in udf_cols if c.lower() in ['strordpdocid', 'strpartnumber', 'intsequence', 'dteeta', 'dtdate1', 'dteuser1', 'struser1', 'struser2', 'streta']]
                if not select_cols:
                    select_cols = udf_cols[:8]
                cols_sql = ", ".join(f"[{c}]" for c in select_cols)
                p_cursor.execute(f"SELECT {cols_sql} FROM tblOrderDocPLineUDF")
                udf_rows = p_cursor.fetchall()
                for ur in udf_rows:
                    doc_id = str(ur.get("strOrdPDocID") or ur.get("strDocID") or "").strip()
                    part_no = str(ur.get("strPartNumber") or ur.get("strItemCode") or "").strip()
                    eta_val = None
                    for k, v in ur.items():
                        if v and any(sub in k.lower() for sub in ['eta', 'user1', 'date1', 'dte']):
                            val_str = str(v).strip()
                            if val_str and val_str != 'None':
                                eta_val = val_str.split()[0]
                                break
                    if doc_id and part_no and eta_val:
                        line_eta_map[(doc_id, part_no)] = eta_val
        except Exception as udf_err:
            logger.info(f"tblOrderDocPLineUDF lookup skipped or unavailable: {udf_err}")

        # 3. Fetch PO line records from biPurchaseOrders view (0.1s)
        p_cursor.execute("""
            SELECT 
                [Document #] AS document_no,
                [Vendor Name] AS vendor_name,
                [Item Code] AS item_code,
                [Item Description (Line)] AS item_description,
                [Item Unit] AS item_unit,
                [Original Order Qty] AS order_qty,
                [Open Order Qty] AS open_qty,
                [Shipped Order Qty] AS shipped_qty,
                [Last Unit Cost] AS unit_cost,
                [Original Order Value] AS total_value_excl,
                [Currency Code] AS currency_code,
                [Exchange Rate] AS exchange_rate,
                [Transaction Date] AS transaction_date,
                [Order Required Date] AS order_required_date,
                [Status] AS status,
                [Customer Name] AS customer_name,
                [Copied From Document] AS copied_from_document
            FROM biPurchaseOrders
        """)
        po_rows = p_cursor.fetchall()
        p_conn.close()

        db.query(PalladiumPOLine).delete()
        now_dt = datetime.now(timezone.utc)

        po_objects = []
        for r in po_rows:
            doc_no = str(r.get("document_no") or "").strip()
            item_code = str(r.get("item_code") or "").strip()
            if not doc_no or not item_code:
                continue

            order_qty = float(r.get("order_qty") or 0.0)
            total_val = float(r.get("total_value_excl") or 0.0)
            raw_cost = float(r.get("unit_cost") or 0.0)
            effective_cost = raw_cost if raw_cost > 0 else (round(total_val / order_qty, 2) if order_qty > 0 else 0.0)

            # Fallback cascade: line optional field ETA -> header order required date
            specific_line_eta = line_eta_map.get((doc_no, item_code))
            hdr_req_date = r.get("order_required_date")
            hdr_req_str = str(hdr_req_date).split("T")[0] if hdr_req_date else None
            effective_line_eta = specific_line_eta or hdr_req_str

            po_obj = PalladiumPOLine(
                document_no=doc_no,
                vendor_name=str(r.get("vendor_name") or "").strip() or None,
                item_code=item_code,
                item_description=str(r.get("item_description") or "").strip() or None,
                item_unit=str(r.get("item_unit") or "").strip() or "EA",
                order_qty=order_qty,
                open_qty=float(r.get("open_qty") or 0.0),
                shipped_qty=float(r.get("shipped_qty") or 0.0),
                unit_cost=effective_cost,
                total_value_excl=total_val,
                currency_code=str(r.get("currency_code") or "ZAR").strip(),
                exchange_rate=float(r.get("exchange_rate") or 1.0),
                transaction_date=r.get("transaction_date"),
                order_required_date=hdr_req_date,
                line_eta=effective_line_eta,
                reference=ref_map.get(doc_no) or None,
                status=str(r.get("status") or "Open").strip(),
                customer_name=str(r.get("customer_name") or "").strip() or None,
                copied_from_document=str(r.get("copied_from_document") or "").strip() or None,
                last_synced_at=now_dt
            )
            po_objects.append(po_obj)

        db.bulk_save_objects(po_objects)
        db.flush()

        # 4. DOWNSTREAM CASCADE: Propagate line ETAs to active ProcurementAllocations and OrderItems
        # When ETAs update in Palladium, allocated project OrderItems, Sales Tracker, and Debtors Hub update automatically
        try:
            from routes.procurement import recalc_order_item_procurement

            # Create quick lookup: (doc_no, item_code) -> effective_line_eta
            eta_lookup = {(p.document_no, p.item_code): p.line_eta for p in po_objects if p.line_eta}

            active_po_allocs = db.query(ProcurementAllocation).filter(
                ProcurementAllocation.status == "Active",
                ProcurementAllocation.allocation_type == "PO"
            ).all()

            impacted_item_ids = set()
            for alloc in active_po_allocs:
                target_eta = eta_lookup.get((alloc.source_doc_no, alloc.sku))
                if target_eta and alloc.eta != target_eta:
                    alloc.eta = target_eta
                    if alloc.notes and "ETA:" in alloc.notes:
                        alloc.notes = alloc.notes.split("ETA:")[0].strip() + f" ETA: {target_eta}"
                    if alloc.order_item_id:
                        impacted_item_ids.add(str(alloc.order_item_id))

            if impacted_item_ids:
                items_to_recalc = db.query(OrderItem).filter(OrderItem.id.in_(list(impacted_item_ids))).all()
                for itm in items_to_recalc:
                    recalc_order_item_procurement(db, itm)
                logger.info(f"Propagated Palladium line ETAs to {len(items_to_recalc)} allocated OrderItems.")
        except Exception as cascade_err:
            logger.warning(f"Downstream line ETA propagation notice: {cascade_err}")

        db.commit()

        duration = round(time.time() - start_time, 2)
        logger.info(f"Synced {len(po_objects)} PO lines from Palladium in {duration}s.")
        return {
            "status": "success",
            "po_lines_synced": len(po_objects),
            "duration_seconds": duration
        }
    except Exception as e:
        db.rollback()
        logger.error(f"Failed to sync POs from Palladium: {e}")
        return {"status": "error", "error": str(e), "po_lines_synced": 0}
    finally:
        if should_close_db:
            db.close()


def sync_palladium_goods_received(db_session: Optional[Session] = None) -> Dict[str, Any]:
    """
    100% read-only synchronization of Goods Received / Purchase Invoices from Palladium ERP (biPurchaseInvoice)
    into Cloud SQL (palladium_grn_lines).
    """
    start_time = time.time()
    db = db_session if db_session else SessionLocal()
    should_close_db = db_session is None

    try:
        p_conn = pymssql.connect(
            server=PALLADIUM_CONFIG['server'],
            port=PALLADIUM_CONFIG['port'],
            user=PALLADIUM_CONFIG['user'],
            password=PALLADIUM_CONFIG['password'],
            database=PALLADIUM_CONFIG['database'],
            timeout=25
        )
        p_cursor = p_conn.cursor(as_dict=True)

        p_cursor.execute("""
            SELECT 
                pi.[Document #] AS document_no,
                pi.[Vendor Name] AS vendor_name,
                pi.[Item Code] AS item_code,
                pi.[Item Description (Line)] AS item_description,
                pi.[Item Unit] AS item_unit,
                pi.[Original Invoice Qty] AS received_qty,
                pi.[Last Unit Cost] AS unit_cost,
                pi.[Line Tot Excl] AS line_total_excl,
                pi.[Line Tot Incl] AS line_total_incl,
                pi.[Transaction Date] AS transaction_date,
                pi.[Location] AS location,
                pi.[Currency Code] AS currency_code,
                inv.strReference AS reference
            FROM biPurchaseInvoice pi
            LEFT JOIN tblInvoiceDocP inv ON pi.[Document #] = inv.strInvPDocID
        """)
        grn_rows = p_cursor.fetchall()
        p_conn.close()

        db.query(PalladiumGRNLine).delete()
        now_dt = datetime.now(timezone.utc)

        grn_objects = []
        for r in grn_rows:
            doc_no = str(r.get("document_no") or "").strip()
            item_code = str(r.get("item_code") or "").strip()
            if not doc_no or not item_code:
                continue

            rec_qty = float(r.get("received_qty") or 0.0)
            tot_val = float(r.get("line_total_excl") or 0.0)
            raw_cost = float(r.get("unit_cost") or 0.0)
            effective_cost = raw_cost if raw_cost > 0 else (round(tot_val / rec_qty, 2) if rec_qty > 0 else 0.0)
            ref_val = str(r.get("reference") or "").strip() or None

            grn_obj = PalladiumGRNLine(
                document_no=doc_no,
                vendor_name=str(r.get("vendor_name") or "").strip() or None,
                item_code=item_code,
                item_description=str(r.get("item_description") or "").strip() or None,
                item_unit=str(r.get("item_unit") or "").strip() or "EA",
                received_qty=rec_qty,
                unit_cost=effective_cost,
                line_total_excl=tot_val,
                line_total_incl=float(r.get("line_total_incl") or 0.0),
                transaction_date=r.get("transaction_date"),
                location=str(r.get("location") or "").strip() or None,
                currency_code=str(r.get("currency_code") or "ZAR").strip(),
                reference=ref_val,
                last_synced_at=now_dt
            )
            grn_objects.append(grn_obj)

        db.bulk_save_objects(grn_objects)
        db.commit()

        duration = round(time.time() - start_time, 2)
        logger.info(f"Synced {len(grn_objects)} GRN lines from Palladium in {duration}s.")
        return {
            "status": "success",
            "grn_lines_synced": len(grn_objects),
            "duration_seconds": duration
        }
    except Exception as e:
        db.rollback()
        logger.error(f"Failed to sync GRNs from Palladium: {e}")
        return {"status": "error", "error": str(e), "grn_lines_synced": 0}
    finally:
        if should_close_db:
            db.close()


def sync_palladium_sales_invoices(db_session: Optional[Session] = None) -> Dict[str, Any]:
    """
    100% read-only synchronization of Sales Invoices and Credit Notes from Palladium ERP (biSalesAnalysis)
    into Cloud SQL (palladium_invoice_lines).
    """
    start_time = time.time()
    db = db_session if db_session else SessionLocal()
    should_close_db = db_session is None

    try:
        p_conn = pymssql.connect(
            server=PALLADIUM_CONFIG['server'],
            port=PALLADIUM_CONFIG['port'],
            user=PALLADIUM_CONFIG['user'],
            password=PALLADIUM_CONFIG['password'],
            database=PALLADIUM_CONFIG['database'],
            timeout=35
        )
        p_cursor = p_conn.cursor(as_dict=True)

        p_cursor.execute("""
            SELECT 
                [Document #] AS document_no,
                [Customer Code] AS customer_code,
                [Customer Name] AS customer_name,
                [Reference] AS reference,
                [Item Code] AS item_code,
                [Item Description (Line)] AS item_description,
                [Item Location] AS item_unit,
                [Qty] AS qty,
                [Unit Price Excl] AS unit_price_excl,
                [Unit Price Incl] AS unit_price_incl,
                [Line Total Excl] AS line_total_excl,
                [Line Total Incl] AS line_total_incl,
                [Document Subtotal] AS document_subtotal,
                [Document Discount] AS document_discount,
                [Line Disc Perc] AS line_disc_perc,
                [Line Disc Amount] AS line_disc_amount,
                [Document Total] AS document_total,
                [Transaction Date] AS transaction_date,
                [Currency Code] AS currency_code,
                [Exchange Rate] AS exchange_rate,
                [Is Foreign Trans] AS is_foreign,
                [Unit Price Foreign] AS unit_price_foreign,
                [Line Total Foreign] AS line_total_foreign,
                [Sales Rep] AS sales_rep
            FROM biSalesAnalysis
            ORDER BY [Transaction Date] DESC
        """)
        inv_rows = p_cursor.fetchall()
        p_conn.close()

        db.query(PalladiumInvoiceLine).delete()
        now_dt = datetime.now(timezone.utc)

        inv_objects = []
        for r in inv_rows:
            doc_no = str(r.get("document_no") or "").strip()
            item_code = str(r.get("item_code") or "").strip()
            if not doc_no or not item_code:
                continue

            rate = float(r.get("exchange_rate") or 1.0)
            curr_code = str(r.get("currency_code") or "ZAR").strip().upper()
            is_foreign = (str(r.get("is_foreign") or "").strip().lower() == "yes") or (curr_code and curr_code != "ZAR")

            raw_doc_subtotal = float(r.get("document_subtotal") or 0.0)
            raw_doc_discount = float(r.get("document_discount") or 0.0)
            raw_doc_total = float(r.get("document_total") or 0.0)

            # If foreign currency, convert document subtotal, discount, and total to Home Currency (ZAR)
            if is_foreign and rate > 0:
                doc_subtotal_zar = round(raw_doc_subtotal * rate, 2)
                doc_discount_zar = round(raw_doc_discount * rate, 2)
                doc_total_zar = round(raw_doc_total * rate, 2)
            else:
                doc_subtotal_zar = raw_doc_subtotal
                doc_discount_zar = raw_doc_discount
                doc_total_zar = raw_doc_total

            inv_obj = PalladiumInvoiceLine(
                document_no=doc_no,
                customer_code=str(r.get("customer_code") or "").strip() or None,
                customer_name=str(r.get("customer_name") or "").strip() or None,
                reference=str(r.get("reference") or "").strip() or None,
                item_code=item_code,
                item_description=str(r.get("item_description") or "").strip() or None,
                item_unit=str(r.get("item_unit") or "").strip() or "EA",
                qty=float(r.get("qty") or 0.0),
                unit_price_excl=float(r.get("unit_price_excl") or 0.0),
                unit_price_incl=float(r.get("unit_price_incl") or 0.0),
                line_total_excl=float(r.get("line_total_excl") or 0.0),
                line_total_incl=float(r.get("line_total_incl") or 0.0),
                document_subtotal=doc_subtotal_zar,
                document_discount=doc_discount_zar,
                line_disc_perc=float(r.get("line_disc_perc") or 0.0),
                line_disc_amount=float(r.get("line_disc_amount") or 0.0),
                document_total=doc_total_zar,
                transaction_date=r.get("transaction_date"),
                currency_code=curr_code,
                exchange_rate=rate,
                foreign_unit_price=float(r.get("unit_price_foreign") or 0.0),
                foreign_line_total=float(r.get("line_total_foreign") or 0.0),
                foreign_document_subtotal=raw_doc_subtotal,
                is_foreign_currency=is_foreign,
                sales_rep=str(r.get("sales_rep") or "").strip() or None,
                last_synced_at=now_dt
            )
            inv_objects.append(inv_obj)

        db.bulk_save_objects(inv_objects)
        db.commit()

        duration = round(time.time() - start_time, 2)
        logger.info(f"Synced {len(inv_objects)} Invoice lines from Palladium in {duration}s.")
        return {
            "status": "success",
            "invoice_lines_synced": len(inv_objects),
            "duration_seconds": duration
        }
    except Exception as e:
        db.rollback()
        logger.error(f"Failed to sync Invoices from Palladium: {e}")
        return {"status": "error", "error": str(e), "invoice_lines_synced": 0}
    finally:
        if should_close_db:
            db.close()


def sync_palladium_payments(db_session: Optional[Session] = None) -> Dict[str, Any]:
    """
    100% read-only synchronization of Customer Payments & Receipts from Palladium ERP (tblCustPay + tblCustomers)
    into Cloud SQL (palladium_payments).
    """
    start_time = time.time()
    db = db_session if db_session else SessionLocal()
    should_close_db = db_session is None

    try:
        p_conn = pymssql.connect(
            server=PALLADIUM_CONFIG['server'],
            port=PALLADIUM_CONFIG['port'],
            user=PALLADIUM_CONFIG['user'],
            password=PALLADIUM_CONFIG['password'],
            database=PALLADIUM_CONFIG['database'],
            timeout=35
        )
        p_cursor = p_conn.cursor(as_dict=True)

        p_cursor.execute("""
            SELECT 
                p.lngCustPayID AS payment_id,
                p.strSource AS receipt_no,
                p.dteJournalDate AS payment_date,
                p.dteSystemDate AS system_date,
                p.strCustName AS customer_code,
                c.strCustDesc AS customer_name,
                p.decDeposit AS deposit_amount,
                p.decAmount AS amount,
                p.strComment AS reference,
                p.strPaidBy AS payment_method,
                p.intBankAcct AS bank_account,
                p.strUserName AS captured_by,
                p.strCurrency AS currency_code,
                p.bitReversed AS is_reversed
            FROM tblCustPay p
            LEFT JOIN tblCustomers c ON p.strCustName = c.strCustName
            WHERE p.bitReversed = 0 AND (p.decDeposit > 0 OR p.decAmount > 0)
            ORDER BY p.dteJournalDate DESC, p.lngCustPayID DESC
        """)
        pay_rows = p_cursor.fetchall()
        p_conn.close()

        now_dt = datetime.now(timezone.utc)

        # Get existing payments from Cloud SQL to upsert without breaking allocation linkages
        existing_payments = {p.palladium_payment_id: p for p in db.query(PalladiumPayment).all()}

        created_count = 0
        updated_count = 0

        for r in pay_rows:
            pay_id = r.get("payment_id")
            receipt_no = str(r.get("receipt_no") or "").strip()
            if not pay_id or not receipt_no:
                continue

            eff_amt = float(r.get("deposit_amount") or r.get("amount") or 0.0)

            if pay_id in existing_payments:
                pay_obj = existing_payments[pay_id]
                pay_obj.receipt_no = receipt_no
                pay_obj.payment_date = r.get("payment_date")
                pay_obj.system_date = r.get("system_date")
                pay_obj.customer_code = str(r.get("customer_code") or "").strip() or None
                pay_obj.customer_name = str(r.get("customer_name") or "").strip() or None
                pay_obj.amount = eff_amt
                pay_obj.reference = str(r.get("reference") or "").strip() or None
                pay_obj.payment_method = str(r.get("payment_method") or "").strip() or None
                pay_obj.bank_account = str(r.get("bank_account") or "").strip() or None
                pay_obj.captured_by = str(r.get("captured_by") or "").strip() or None
                pay_obj.currency_code = str(r.get("currency_code") or "ZAR").strip()
                pay_obj.is_reversed = bool(r.get("is_reversed", False))
                pay_obj.last_synced_at = now_dt
                updated_count += 1
            else:
                pay_obj = PalladiumPayment(
                    palladium_payment_id=pay_id,
                    receipt_no=receipt_no,
                    payment_date=r.get("payment_date"),
                    system_date=r.get("system_date"),
                    customer_code=str(r.get("customer_code") or "").strip() or None,
                    customer_name=str(r.get("customer_name") or "").strip() or None,
                    amount=eff_amt,
                    reference=str(r.get("reference") or "").strip() or None,
                    payment_method=str(r.get("payment_method") or "").strip() or None,
                    bank_account=str(r.get("bank_account") or "").strip() or None,
                    captured_by=str(r.get("captured_by") or "").strip() or None,
                    currency_code=str(r.get("currency_code") or "ZAR").strip(),
                    is_reversed=bool(r.get("is_reversed", False)),
                    last_synced_at=now_dt
                )
                db.add(pay_obj)
                created_count += 1

        db.commit()

        duration = round(time.time() - start_time, 2)
        logger.info(f"Synced {len(pay_rows)} Payments from Palladium ({created_count} new, {updated_count} updated) in {duration}s.")
        return {
            "status": "success",
            "payments_synced": len(pay_rows),
            "new_payments": created_count,
            "updated_payments": updated_count,
            "duration_seconds": duration
        }
    except Exception as e:
        db.rollback()
        logger.error(f"Failed to sync Payments from Palladium: {e}")
        return {"status": "error", "error": str(e), "payments_synced": 0}
    finally:
        if should_close_db:
            db.close()


def sync_palladium_pick_tickets(db_session: Optional[Session] = None) -> Dict[str, Any]:
    """
    Syncs Pick Tickets (tblPickTickets + tblPickTicketsDT) read-only from Palladium into Cloud SQL.
    """
    start_time = time.time()
    db = db_session if db_session else SessionLocal()
    should_close_db = db_session is None

    try:
        p_conn = pymssql.connect(
            server=PALLADIUM_CONFIG['server'],
            port=PALLADIUM_CONFIG['port'],
            user=PALLADIUM_CONFIG['user'],
            password=PALLADIUM_CONFIG['password'],
            database=PALLADIUM_CONFIG['database']
        )
        p_cursor = p_conn.cursor(as_dict=True)
        p_cursor.execute("""
            SELECT
                h.strPkTkDocID AS document_no,
                h.strOrdDocID AS sales_order_no,
                h.strCustName AS customer_code,
                COALESCE(NULLIF(LTRIM(RTRIM(h.strField1)), ''), LTRIM(RTRIM(REPLACE(REPLACE(h.strSoldTo, CHAR(13), ' '), CHAR(10), ' ')))) AS customer_name,
                h.strReference AS reference,
                h.strSalesName AS sales_person,
                h.dteJournalDate AS doc_date,
                h.dteRequired AS required_date,
                h.dtePicked AS picked_date,
                h.bitPrinted AS bit_printed,
                h.bitPicked AS bit_picked,
                h.bitCleared AS bit_cleared,
                h.bitDA AS bit_da,
                d.strPartNumber AS item_code,
                d.strPartDesc AS item_description,
                CAST(ISNULL(d.decQty, 0) AS FLOAT) AS qty,
                CAST(ISNULL(d.decQtyPicked, 0) AS FLOAT) AS qty_picked,
                d.strLocation AS location,
                d.strLineField4 AS line_eta
            FROM tblPickTickets h
            INNER JOIN tblPickTicketsDT d ON h.strPkTkDocID = d.strPkTkDocID
        """)
        rows = p_cursor.fetchall()
        p_conn.close()

        db.query(PalladiumPickTicketLine).delete()
        now_dt = datetime.now(timezone.utc)
        objs = []
        for r in rows:
            objs.append(PalladiumPickTicketLine(
                document_no=str(r.get("document_no") or "").strip(),
                sales_order_no=str(r.get("sales_order_no") or "").strip() or None,
                customer_code=str(r.get("customer_code") or "").strip() or None,
                customer_name=str(r.get("customer_name") or "").strip() or None,
                reference=str(r.get("reference") or "").strip() or None,
                sales_person=str(r.get("sales_person") or "").strip() or None,
                doc_date=r.get("doc_date"),
                required_date=r.get("required_date"),
                picked_date=r.get("picked_date"),
                bit_printed=bool(r.get("bit_printed")),
                bit_picked=bool(r.get("bit_picked")),
                bit_cleared=bool(r.get("bit_cleared")),
                bit_da=bool(r.get("bit_da")),
                item_code=str(r.get("item_code") or "").strip() or None,
                item_description=str(r.get("item_description") or "").strip() or None,
                qty=float(r.get("qty") or 0.0),
                qty_picked=float(r.get("qty_picked") or 0.0),
                location=str(r.get("location") or "").strip() or None,
                line_eta=str(r.get("line_eta") or "").strip() or None,
                last_synced_at=now_dt,
            ))
        db.bulk_save_objects(objs)
        db.commit()
        duration = round(time.time() - start_time, 2)
        return {"status": "success", "pick_ticket_lines_synced": len(objs), "duration_seconds": duration}
    except Exception as e:
        db.rollback()
        logger.error(f"Failed to sync Pick Tickets from Palladium: {e}")
        return {"status": "error", "error": str(e), "pick_ticket_lines_synced": 0}
    finally:
        if should_close_db:
            db.close()

