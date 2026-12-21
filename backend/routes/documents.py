import re
import difflib
import logging
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Body, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import func, or_

from database.cloud_sql import get_db
from models.orm_models import Project, Client, Order, DesignFee
from services.google_drive_service import (
    ensure_project_drive_tree,
    ensure_order_drive_tree,
    ensure_design_drive_tree,
    ensure_client_folder,
    get_master_drive_tree,
    create_custom_folder,
    rename_drive_item,
    trash_drive_item,
    list_folder_files,
    upload_file_to_drive,
    get_drive_service,
    get_subfolders,
    get_subfolders_batch,
    get_or_create_root_containers,
    get_or_create_drive_folder,
    create_drive_shortcut,
    migrate_drive_to_2_tier,
    normalize_name,
    PROJECT_STANDARD_FOLDERS
)

logger = logging.getLogger(__name__)

router = APIRouter()


class CreateFolderRequest(BaseModel):
    parent_folder_id: str
    name: str


class RenameFolderRequest(BaseModel):
    name: str


# --- 1. Master Drive Tree for Global Folder Module ---
@router.get("/tree")
def get_global_drive_tree():
    """
    Returns the complete Google Drive folder tree for the Global Folder Module.
    Fetches all clients, projects, designs, and orders across the company drive.
    """
    try:
        nodes = get_master_drive_tree()
        return nodes
    except Exception as e:
        logger.error(f"Failed to fetch global drive tree: {e}", exc_info=True)
        return []


@router.get("/diag/inspect/{file_id}")
def inspect_file(file_id: str):
    """Diagnostic endpoint to inspect metadata and children of any Google Drive file or folder."""
    try:
        drive_service = get_drive_service()
        meta = drive_service.files().get(
            fileId=file_id,
            fields="id, name, mimeType, parents, trashed, driveId, shortcutDetails",
            supportsAllDrives=True
        ).execute()
        subs = get_subfolders(drive_service, file_id, include_shortcuts=True)
        return {"meta": meta, "subs": subs}
    except Exception as e:
        return {"error": str(e)}


def resolve_project_client(project: Optional[Project], db: Session) -> tuple[Optional[Client], str]:
    """
    Robustly resolves the canonical Client for a Project.
    1. By project.client_id
    2. By project.client_name matching Client.name (exact or case-insensitive)
    3. By fuzzy matching Client names against project.name or project.client_name
    Persists project.client_id and project.client_name in Cloud SQL when matched.
    Returns (client_instance, canonical_client_name).
    """
    if not project:
        return None, "General Clients"

    client = None
    if project.client_id:
        client = db.query(Client).filter(Client.id == project.client_id).first()
        if client:
            return client, client.name

    if project.client_name and project.client_name.strip():
        c_name = project.client_name.strip()
        client = db.query(Client).filter(func.lower(Client.name) == c_name.lower()).first()
        if not client:
            client = db.query(Client).filter(Client.name.ilike(f"%{c_name}%")).first()

    if not client and project.name:
        all_clients = db.query(Client).all()
        proj_norm = re.sub(r'[^a-z0-9]+', '', (project.name or "").lower())
        best_c = None
        best_score = 0.0
        for c in all_clients:
            c_norm = re.sub(r'[^a-z0-9]+', '', (c.name or "").lower())
            if not c_norm:
                continue
            if c_norm == proj_norm:
                best_c = c
                best_score = 1.0
                break
            ratio = difflib.SequenceMatcher(None, c_norm, proj_norm).ratio()
            if len(c_norm) >= 6 and (c_norm in proj_norm or proj_norm in c_norm):
                ratio = max(ratio, 0.90)
            if ratio >= 0.85 and ratio > best_score:
                best_score = ratio
                best_c = c
        if best_c:
            client = best_c

    if not client:
        # Check if any DesignFee for this project has a linked client
        df_with_client = db.query(DesignFee).filter(
            or_(DesignFee.project_id == project.id, DesignFee.project_key == project.project_key),
            DesignFee.client_id.isnot(None)
        ).first()
        if df_with_client and df_with_client.client_id:
            client = db.query(Client).filter(Client.id == df_with_client.client_id).first()

    if client:
        try:
            changed = False
            if project.client_id != client.id:
                project.client_id = client.id
                changed = True
            if project.client_name != client.name:
                project.client_name = client.name
                changed = True
            if changed:
                db.commit()
                logger.info(f"Relational link saved: Project {project.id} -> Client {client.id} ({client.name})")
        except Exception as e:
            db.rollback()
            logger.warning(f"Could not persist client link on project {project.id}: {e}")
        return client, client.name

    return None, (project.client_name or "General Clients")


# --- 2. Get Folder Tree Scoped to an Order ---
@router.get("/order/{order_id}/folders")
def get_order_folders(order_id: str, db: Session = Depends(get_db)):
    """
    Returns Google Drive folders scoped directly to an Order.
    Auto-provisions: [Client] / [Project] / Orders / [PO - Supplier]
    along with the 4 standard subfolders (BOQs, POs, Logistics, Invoices).
    """
    clean_id = (order_id or "").strip()
    if not clean_id:
        return []

    order = None
    if clean_id.isdigit():
        order = db.query(Order).filter(Order.id == int(clean_id)).first()
    if not order:
        order = db.query(Order).filter(func.lower(Order.po_number) == clean_id.lower()).first()

    client_name = "General Clients"
    project_name = "General Project"
    po_number = clean_id
    supplier_name = ""

    if order:
        po_number = order.po_number or f"ORD-{order.id}"
        supplier_name = order.supplier_name or ""
        order_title = getattr(order, 'quote_name', None) or getattr(order, 'order_name', None) or ""
        
        # Resolve Project & Client
        project = None
        if order.project_id:
            project = db.query(Project).filter(Project.id == order.project_id).first()
        elif order.project_key:
            project = db.query(Project).filter(func.lower(Project.project_key) == order.project_key.lower()).first()

        if project:
            _, client_name = resolve_project_client(project, db)
            project_name = project.name
    else:
        order_title = ""

    try:
        folders = ensure_order_drive_tree(
            client_name=client_name,
            project_name=project_name,
            order_identifier=po_number,
            supplier_name=supplier_name,
            order_name=order_title,
            db=db
        )
        return folders
    except Exception as e:
        logger.error(f"Error ensuring drive tree for order {clean_id}: {e}", exc_info=True)
        return []


@router.get("/order/{order_id}/checklist")
def get_order_drive_checklist(order_id: str, db: Session = Depends(get_db)):
    """
    Returns document completeness flags across an Order's Google Drive subfolders.
    """
    try:
        from services.google_drive_service import get_drive_service, get_subfolders
        drive_svc = get_drive_service()
        folders = get_order_folders(order_id=order_id, db=db) or []
        all_names = []
        for f in folders:
            fid = f.get("gdrive_folder_id") or f.get("id")
            if not fid:
                continue
            try:
                files = list_folder_files(fid) or []
                for fl in files:
                    all_names.append((fl.get("name") or "").lower())
                if f.get("type") != "order_root":
                    subs = get_subfolders(drive_svc, fid, include_shortcuts=False) or []
                    latest_sub = next((s for s in subs if (s.get("name") or "").strip().lower() == "latest"), None)
                    if latest_sub:
                        l_files = list_folder_files(latest_sub["id"]) or []
                        for lf in l_files:
                            all_names.append((lf.get("name") or "").lower())
            except Exception:
                pass
        joined = " | ".join(all_names)
        return {
            "quote": any(k in joined for k in ("quote", "quotation", "boq")),
            "pf": any(k in joined for k in ("proforma", "_pf", "pf_", "pf-")),
            "tech_pack": any(k in joined for k in ("tech", "technical", "pack")),
            "po": any(k in joined for k in ("_po", "po_", "purchase")),
            "invoice_pop": any(k in joined for k in ("invoice", "inv", "pop", "payment", "credit")),
            "logistics_pod": any(k in joined for k in ("packing", "delivery", "pod", "logistics", "grn")),
            "total_files": len(all_names),
        }
    except Exception as e:
        logger.warning(f"Checklist check failed for order {order_id}: {e}")
        return {"quote": False, "pf": False, "tech_pack": False, "po": False, "invoice_pop": False, "logistics_pod": False, "total_files": 0}


# --- 2b. Get Folder Tree Scoped to a Design Package ---
@router.get("/design/{design_id}/folders")
def get_design_folders(design_id: str, db: Session = Depends(get_db)):
    """
    Returns Google Drive folders scoped directly to a Design Package.
    Auto-provisions: [Client] / [Project] / Designs / [Fee Ref - Name]
    along with the 5 standard subfolders (Drawings, Specs, Site Photos, Proposals, Moodboards).
    """
    clean_id = (design_id or "").strip()
    if not clean_id:
        return []

    design = None
    if clean_id.isdigit():
        design = db.query(DesignFee).filter(DesignFee.id == int(clean_id)).first()
    if not design:
        design = db.query(DesignFee).filter(func.lower(DesignFee.fee_ref) == clean_id.lower()).first()

    client_name = "General Clients"
    project_name = "General Project"
    fee_ref = clean_id
    design_name = ""

    if design:
        fee_ref = design.fee_ref or f"DF-{design.id}"
        design_name = design.name or ""
        
        project = None
        if design.project_id:
            project = db.query(Project).filter(Project.id == design.project_id).first()
        elif design.project_key:
            project = db.query(Project).filter(func.lower(Project.project_key) == design.project_key.lower()).first()

        if project:
            _, client_name = resolve_project_client(project, db)
            project_name = project.name

    try:
        folders = ensure_design_drive_tree(
            client_name=client_name,
            project_name=project_name,
            fee_ref=fee_ref,
            design_name=design_name,
            db=db
        )
        return folders
    except Exception as e:
        logger.error(f"Error ensuring drive tree for design {clean_id}: {e}", exc_info=True)
        return []


# --- 2c. Migration Trigger Endpoint for 2-Tier Master Hierarchy ---
@router.post("/migrate-to-2-tier")
def trigger_drive_migration(db: Session = Depends(get_db)):
    """
    Triggers Google Drive restructuring to the 2-Tier Master Hierarchy:
    - Creates '01 - PROJECTS' and '02 - CLIENTS'
    - Eliminates nested duplicate project folders
    - Moves physical project folders to '01 - PROJECTS'
    - Moves client folders to '02 - CLIENTS'
    - Creates native Drive shortcuts from Client folders to their respective projects
    - Syncs Cloud SQL master_drive_folder pointers
    """
    try:
        report = migrate_drive_to_2_tier(db=db)
        return {"success": True, "report": report}
    except Exception as e:
        logger.error(f"Migration to 2-tier Drive hierarchy failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Migration failed: {str(e)}")


# --- 3. Get Folder Tree Scoped to a Client (2-Tier Fast Hierarchical View) ---
@router.get("/client/{client_id}/folders")
def get_client_folders(client_id: str, db: Session = Depends(get_db)):
    """
    Returns Google Drive folders scoped to a Client in the 2-Tier Architecture:
    1. Ensures Client folder exists under '02 - CLIENTS'.
    2. Queries DB for projects belonging to this client.
    3. Finds or links each project folder in '01 - PROJECTS' and ensures a shortcut in the client folder.
    4. Fast batch traversal: fetches immediate subfolders (Drawings, Specs, Photos, Designs, Orders)
       without sequential recursive explosion, returning in <1.5 seconds.
    """
    clean_id = (client_id or "").strip()
    if not clean_id:
        return []

    client = None
    if clean_id.isdigit():
        client = db.query(Client).filter(Client.id == int(clean_id)).first()
    if not client:
        client = db.query(Client).filter(func.lower(Client.name) == clean_id.lower()).first()
    if not client:
        client = db.query(Client).filter(Client.name.ilike(f"%{clean_id}%")).first()

    client_name = client.name if client else clean_id

    try:
        drive_service = get_drive_service()
        projects_root, clients_root = get_or_create_root_containers(drive_service)
        projects_root_id = projects_root['id']
        clients_root_id = clients_root['id']

        client_f = ensure_client_folder(client_name)
        client_folder_id = client_f['id']

        all_nodes = [
            {
                "id": client_folder_id,
                "gdrive_folder_id": client_folder_id,
                "name": client_f['name'],
                "parent_id": None,
                "type": "client_root",
                "sort_order": 0,
                "webViewLink": client_f.get('webViewLink', '')
            }
        ]

        # Query projects associated with this client
        projects = []
        if client:
            related_client_ids = {client.id}
            client_names_to_match = {client.name.lower().strip()}

            # Match sibling/alias clients via similarity (e.g. Wynand Wilsenacht vs Wynand Wilsenach)
            all_clients = db.query(Client).all()
            for other_c in all_clients:
                if other_c.id != client.id:
                    c1_norm = normalize_name(other_c.name)
                    c2_norm = normalize_name(client.name)
                    score = difflib.SequenceMatcher(None, c1_norm, c2_norm).ratio()
                    if score >= 0.85 or (len(c1_norm) >= 6 and (c1_norm in c2_norm or c2_norm in c1_norm)):
                        related_client_ids.add(other_c.id)
                        client_names_to_match.add(other_c.name.lower().strip())

            projects = db.query(Project).filter(
                or_(
                    Project.client_id.in_(related_client_ids),
                    func.lower(Project.client_name).in_(client_names_to_match),
                    *[Project.client_name.ilike(f"%{cn}%") for cn in client_names_to_match],
                    *[Project.name.ilike(f"%{cn}%") for cn in client_names_to_match]
                )
            ).all()

            # Also check if any orders referencing this client belong to additional projects
            client_orders = db.query(Order).filter(
                or_(
                    *[Order.quote_name.ilike(f"%{cn}%") for cn in client_names_to_match]
                )
            ).all()
            order_proj_ids = {o.project_id for o in client_orders if o.project_id}
            if order_proj_ids:
                addl_projects = db.query(Project).filter(Project.id.in_(order_proj_ids)).all()
                existing_pids = {p.id for p in projects}
                for ap in addl_projects:
                    if ap.id not in existing_pids:
                        projects.append(ap)
                        existing_pids.add(ap.id)

        # Query existing items inside client folder (shortcuts or folders)
        client_children = get_subfolders(drive_service, client_folder_id, include_shortcuts=True)
        client_shortcuts_by_target = {}
        client_children_by_norm = {}
        for ch in client_children:
            ch_norm = normalize_name(ch['name'])
            client_children_by_norm[ch_norm] = ch
            if ch.get('mimeType') == 'application/vnd.google-apps.shortcut':
                t_id = ch.get('shortcutDetails', {}).get('targetId')
                if t_id:
                    client_shortcuts_by_target[t_id] = ch

        # Pre-fetch all current projects in 01 - PROJECTS in a single call to avoid per-project latency
        existing_proj_folders = get_subfolders(drive_service, projects_root_id, include_shortcuts=False)
        existing_proj_by_norm = {normalize_name(pf['name']): pf for pf in existing_proj_folders}

        seen_project_ids = set()
        seen_gdrive_ids = {client_folder_id}
        valid_projects = []
        proj_folder_ids = []

        # Filter out redundant 'General Project' records if the client already has real named projects
        named_projects = [p for p in projects if normalize_name(p.name) not in ("generalproject", "generalprojects", "unassignedproject")]
        if named_projects:
            projects = named_projects

        for proj in projects:
            if proj.id in seen_project_ids:
                continue
            seen_project_ids.add(proj.id)

            # Persist relational link if missing
            try:
                if client and (proj.client_id != client.id or proj.client_name != client.name):
                    proj.client_id = client.id
                    proj.client_name = client.name
                    db.commit()
            except Exception:
                db.rollback()

            # Find or create physical project folder in 01 - PROJECTS
            p_norm = normalize_name(proj.name)
            proj_f = existing_proj_by_norm.get(p_norm)
            if not proj_f:
                for ep_norm, ep_f in existing_proj_by_norm.items():
                    if (len(p_norm) >= 4 and p_norm in ep_norm) or (len(ep_norm) >= 4 and ep_norm in p_norm):
                        proj_f = ep_f
                        break
            if not proj_f:
                proj_f = get_or_create_drive_folder(drive_service, proj.name, projects_root_id)
                existing_proj_by_norm[p_norm] = proj_f

            proj_folder_id = proj_f['id']
            if proj.master_drive_folder != proj_folder_id:
                try:
                    proj.master_drive_folder = proj_folder_id
                    db.commit()
                except Exception:
                    db.rollback()

            # Ensure native shortcut in client folder pointing to the active project in 01 - PROJECTS
            if proj_folder_id not in client_shortcuts_by_target:
                sc = create_drive_shortcut(drive_service, proj.name, proj_folder_id, client_folder_id)
                if sc and sc.get('id'):
                    client_shortcuts_by_target[proj_folder_id] = sc

            valid_projects.append((proj, proj_folder_id))
            proj_folder_ids.append(proj_folder_id)

        # Batch 1: Query immediate subfolders of all projects in a single Drive call
        batch_proj_subs = get_subfolders_batch(drive_service, proj_folder_ids, include_shortcuts=False)

        container_ids_to_fetch = []
        proj_containers_map = {}

        for proj, proj_folder_id in valid_projects:
            if proj_folder_id not in seen_gdrive_ids:
                seen_gdrive_ids.add(proj_folder_id)
                all_nodes.append({
                    "id": proj_folder_id,
                    "gdrive_folder_id": proj_folder_id,
                    "name": proj.name,
                    "parent_id": client_folder_id,
                    "project_gdrive_id": proj_folder_id,
                    "type": "project_folder",
                    "sort_order": 1,
                    "webViewLink": f"https://drive.google.com/drive/folders/{proj_folder_id}"
                })

            proj_subs = batch_proj_subs.get(proj_folder_id, [])
            proj_subs_by_name = {ps['name'].lower().strip(): ps for ps in proj_subs}

            # If project standard folders don't exist yet, ensure them
            for starter in PROJECT_STANDARD_FOLDERS:
                s_name = starter["name"]
                match_key = s_name.lower().strip()
                matched = proj_subs_by_name.get(match_key)
                if not matched:
                    stripped = re.sub(r'^\d+\s*-\s*', '', match_key)
                    for ex_name, ex_f in proj_subs_by_name.items():
                        if stripped in ex_name or ex_name in stripped:
                            matched = ex_f
                            break
                if not matched:
                    matched = get_or_create_drive_folder(drive_service, s_name, proj_folder_id)
                    proj_subs_by_name[match_key] = matched

                if matched['id'] not in seen_gdrive_ids:
                    seen_gdrive_ids.add(matched['id'])
                    all_nodes.append({
                        "id": matched['id'],
                        "gdrive_folder_id": matched['id'],
                        "name": matched['name'],
                        "parent_id": proj_folder_id,
                        "project_gdrive_id": proj_folder_id,
                        "type": "project_standard",
                        "sort_order": starter["sort"],
                        "webViewLink": matched.get('webViewLink', '')
                    })

            # Check Designs container
            designs_root = proj_subs_by_name.get("designs")
            if not designs_root:
                designs_root = get_or_create_drive_folder(drive_service, "Designs", proj_folder_id)
                proj_subs_by_name["designs"] = designs_root

            if designs_root['id'] not in seen_gdrive_ids:
                seen_gdrive_ids.add(designs_root['id'])
                all_nodes.append({
                    "id": designs_root['id'],
                    "gdrive_folder_id": designs_root['id'],
                    "name": "📁 Designs",
                    "parent_id": proj_folder_id,
                    "project_gdrive_id": proj_folder_id,
                    "type": "design_root",
                    "sort_order": 4,
                    "webViewLink": designs_root.get('webViewLink', '')
                })

            # Check Orders container
            orders_root = proj_subs_by_name.get("orders")
            if not orders_root:
                orders_root = get_or_create_drive_folder(drive_service, "Orders", proj_folder_id)
                proj_subs_by_name["orders"] = orders_root

            if orders_root['id'] not in seen_gdrive_ids:
                seen_gdrive_ids.add(orders_root['id'])
                all_nodes.append({
                    "id": orders_root['id'],
                    "gdrive_folder_id": orders_root['id'],
                    "name": "📁 Orders",
                    "parent_id": proj_folder_id,
                    "project_gdrive_id": proj_folder_id,
                    "type": "orders_root",
                    "sort_order": 5,
                    "webViewLink": orders_root.get('webViewLink', '')
                })

            proj_containers_map[proj_folder_id] = {
                "designs_root_id": designs_root['id'],
                "orders_root_id": orders_root['id']
            }
            container_ids_to_fetch.append(designs_root['id'])
            container_ids_to_fetch.append(orders_root['id'])

        # Batch 2: Query immediate children inside Designs and Orders in a single Drive call
        batch_container_subs = get_subfolders_batch(drive_service, container_ids_to_fetch, include_shortcuts=False)

        all_known_clients = db.query(Client).all() if client else []
        client_norm = normalize_name(client_name)
        package_and_order_folder_ids = []
        package_proj_map = {}

        for proj, proj_folder_id in valid_projects:
            containers = proj_containers_map.get(proj_folder_id, {})
            d_root_id = containers.get("designs_root_id")
            o_root_id = containers.get("orders_root_id")

            # Designs children
            if d_root_id:
                df_subs = batch_container_subs.get(d_root_id, [])
                for df_sub in df_subs:
                    if df_sub['id'] not in seen_gdrive_ids:
                        seen_gdrive_ids.add(df_sub['id'])
                        all_nodes.append({
                            "id": df_sub['id'],
                            "gdrive_folder_id": df_sub['id'],
                            "name": df_sub['name'],
                            "parent_id": d_root_id,
                            "project_gdrive_id": proj_folder_id,
                            "type": "design_package",
                            "sort_order": 10,
                            "webViewLink": df_sub.get('webViewLink', '')
                        })
                        package_and_order_folder_ids.append(df_sub['id'])
                        package_proj_map[df_sub['id']] = (proj_folder_id, "design_subfolder")

            # Orders children (scoped to client if relevant)
            if o_root_id:
                ord_subs = batch_container_subs.get(o_root_id, [])
                for ord_sub in ord_subs:
                    sub_norm = normalize_name(ord_sub['name'])
                    is_other_client = False
                    if client and all_known_clients:
                        for oc in all_known_clients:
                            if oc.id != client.id:
                                oc_norm = normalize_name(oc.name)
                                if len(oc_norm) >= 6 and oc_norm in sub_norm and oc_norm not in client_norm:
                                    is_other_client = True
                                    break
                    if not is_other_client and ord_sub['id'] not in seen_gdrive_ids:
                        seen_gdrive_ids.add(ord_sub['id'])
                        all_nodes.append({
                            "id": ord_sub['id'],
                            "gdrive_folder_id": ord_sub['id'],
                            "name": ord_sub['name'],
                            "parent_id": o_root_id,
                            "project_gdrive_id": proj_folder_id,
                            "type": "order_folder",
                            "sort_order": 15,
                            "webViewLink": ord_sub.get('webViewLink', '')
                        })
                        package_and_order_folder_ids.append(ord_sub['id'])
                        package_proj_map[ord_sub['id']] = (proj_folder_id, "order_subfolder")

        # Batch 3: Query standard subfolders inside each Design Package and Order Folder in a single batched Drive call
        if package_and_order_folder_ids:
            batch_leaf_subs = get_subfolders_batch(drive_service, package_and_order_folder_ids, include_shortcuts=False)
            for parent_pkg_id, leaf_list in batch_leaf_subs.items():
                proj_f_id, leaf_type = package_proj_map.get(parent_pkg_id, (None, "order_subfolder"))
                for idx, lf in enumerate(sorted(leaf_list, key=lambda x: x.get('name', '').lower())):
                    if lf['id'] not in seen_gdrive_ids:
                        seen_gdrive_ids.add(lf['id'])
                        all_nodes.append({
                            "id": lf['id'],
                            "gdrive_folder_id": lf['id'],
                            "name": lf['name'],
                            "parent_id": parent_pkg_id,
                            "project_gdrive_id": proj_f_id,
                            "type": leaf_type,
                            "sort_order": 20 + idx,
                            "webViewLink": lf.get('webViewLink', '')
                        })

        # Also include any custom folders directly in Drive under Client folder (excluding ghost 'General Project' folders if named projects exist)
        for dc in client_children:
            if dc.get('mimeType') == 'application/vnd.google-apps.folder' and dc['id'] not in seen_gdrive_ids:
                dc_norm = normalize_name(dc.get('name', ''))
                if named_projects and dc_norm in ("generalproject", "generalprojects", "unassignedproject"):
                    continue
                seen_gdrive_ids.add(dc['id'])
                all_nodes.append({
                    "id": dc['id'],
                    "gdrive_folder_id": dc['id'],
                    "name": dc['name'],
                    "parent_id": client_folder_id,
                    "type": "custom",
                    "sort_order": 50,
                    "webViewLink": dc.get('webViewLink', '')
                })

        return all_nodes
    except Exception as e:
        logger.error(f"Error ensuring client folder tree for {clean_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to fetch client folders: {str(e)}")


# --- 4. Get Folder Tree Scoped to a Project ---
@router.get("/{project_id:path}/folders")
def get_project_folders(project_id: str, db: Session = Depends(get_db)):
    """
    Returns the Google Drive folder tree for a project.
    Resolves project by integer ID, project_key, or name.
    Auto-provisions:
    - 01 - Drawings & CAD
    - 02 - Project Specifications
    - 03 - Site Photos & Snags
    - Designs/ (with folders for active design fees)
    - Orders/ (with folders for active orders and their 4 standard subfolders: BOQs, POs, Logistics, Invoices)
    """
    clean_id = (project_id or "").strip()
    if not clean_id:
        return []

    project = None

    # 1. Try resolving by integer ID
    if clean_id.isdigit():
        project = db.query(Project).filter(Project.id == int(clean_id)).first()

    # 2. Try resolving by project_key
    if not project:
        project = db.query(Project).filter(func.lower(Project.project_key) == clean_id.lower()).first()

    # 3. Try resolving by name
    if not project:
        project = db.query(Project).filter(func.lower(Project.name) == clean_id.lower()).first()

    # 4. Resolve client and project names
    if project:
        _, client_name = resolve_project_client(project, db)
        project_name = project.name
        
        # Fetch related design fees
        dfs = db.query(DesignFee).filter(
            or_(DesignFee.project_id == project.id, DesignFee.project_key == project.project_key)
        ).all()
        design_fee_list = []
        seen_df = set()
        for d in dfs:
            ref = (d.fee_ref or f"DF-{d.id}").strip()
            nm = (d.name or "").strip()
            k = (ref.lower(), nm.lower())
            if k not in seen_df:
                seen_df.add(k)
                design_fee_list.append({"id": d.id, "fee_ref": ref, "name": nm})

        # Fetch related orders
        ords = db.query(Order).filter(
            or_(Order.project_id == project.id, Order.project_key == project.project_key)
        ).all()
        order_list = []
        seen_ord = set()
        for o in ords:
            po = (o.po_number or f"ORD-{o.id}").strip()
            supp = (o.supplier_name or "").strip()
            k = (po.lower(), supp.lower())
            if k not in seen_ord:
                seen_ord.add(k)
                order_list.append({"id": o.id, "po_number": po, "supplier_name": supp})
    else:
        client_name = "General Clients"
        project_name = clean_id.replace('-', ' ').replace('_', ' ').title()
        design_fee_list = []
        order_list = []

    try:
        folders = ensure_project_drive_tree(
            client_name=client_name, 
            project_name=project_name,
            design_fees=design_fee_list,
            orders=order_list,
            parent_for_project=None
        )

        # Update master_drive_folder if not set or outdated
        if project and folders:
            first_project_gdrive_id = folders[0].get("project_gdrive_id")
            if first_project_gdrive_id and project.master_drive_folder != first_project_gdrive_id:
                try:
                    project.master_drive_folder = first_project_gdrive_id
                    db.commit()
                except Exception:
                    db.rollback()

        return folders
    except Exception as e:
        logger.error(f"Error ensuring drive tree for project {clean_id}: {e}", exc_info=True)
        return []


# --- 5. List Files Inside a Google Drive Folder ---
@router.get("/folders/{gdrive_folder_id}/files")
def get_folder_files(gdrive_folder_id: str):
    """Lists real files inside the specified Google Drive folder."""
    clean_folder_id = (gdrive_folder_id or "").strip()
    if not clean_folder_id:
        return []
    try:
        files = list_folder_files(clean_folder_id)
        return files
    except Exception as e:
        logger.error(f"Error fetching files for folder {clean_folder_id}: {e}", exc_info=True)
        return []


# --- 6. Upload File Directly into a Google Drive Folder ---
@router.post("/folders/{gdrive_folder_id}/upload")
async def upload_file_to_folder(
    gdrive_folder_id: str,
    file: UploadFile = File(...)
):
    """Streams an uploaded file directly into Google Drive."""
    try:
        contents = await file.read()
        uploaded = upload_file_to_drive(
            folder_id=gdrive_folder_id,
            file_bytes=contents,
            filename=file.filename or "Uploaded Document",
            content_type=file.content_type or "application/octet-stream"
        )
        return {"message": "File uploaded successfully to Google Drive", "file": uploaded}
    except Exception as e:
        logger.error(f"Upload to Google Drive failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")


# --- 6b. Upload File Directly into an Order's Designated Subfolder (PO, Invoice, Logistics, BOQ) ---
@router.post("/order/{order_id}/upload-category")
async def upload_file_to_order_category(
    order_id: str,
    category: str = Query("PO"),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Streams an uploaded document directly into the order's specific standard subfolder:
    - 'PO' -> '02 - Supplier POs & Confirmations'
    - 'INVOICE' / 'CREDIT_NOTE' -> '04 - Invoices & Proof of Payment'
    - 'LOGISTICS' / 'DELIVERY' -> '03 - Logistics (Delivery Notes & Packing Lists)'
    - 'BOQ' / 'QUOTATION' -> '01 - BOQs & Quotations'
    """
    clean_id = (order_id or "").strip()
    if not clean_id:
        raise HTTPException(status_code=400, detail="Order ID is required")

    folders = get_order_folders(order_id=clean_id, db=db)
    if not folders:
        raise HTTPException(status_code=404, detail=f"Could not provision or find Google Drive folder tree for order {clean_id}")

    from services.google_drive_service import get_effective_drive_folder_config
    cfg = get_effective_drive_folder_config(db)
    routing_matrix = cfg.get("routing_matrix", {})

    cat_upper = (category or "PO").upper().strip()
    configured_target_folder_name = (
        routing_matrix.get(cat_upper) or 
        routing_matrix.get(cat_upper.replace(" ", "_")) or
        None
    )

    # Fallback to standard conventions if not found in custom matrix
    if not configured_target_folder_name:
        if "INVOICE" in cat_upper or "CREDIT" in cat_upper:
            configured_target_folder_name = "04 - Invoices"
        elif "LOGISTICS" in cat_upper or "DELIVERY" in cat_upper or "GRN" in cat_upper:
            configured_target_folder_name = "03 - Logistics"
        elif "BOQ" in cat_upper or "QUOTE" in cat_upper or "QUOTATION" in cat_upper:
            configured_target_folder_name = "01 - BOQs"
        else:
            configured_target_folder_name = "02 - Supplier POs"

    target_folder = None
    # 1. Exact or substring match against folders
    norm_target = re.sub(r'[^a-z0-9]+', '', configured_target_folder_name.lower())
    for f in folders:
        f_name = f.get("name", "")
        norm_f = re.sub(r'[^a-z0-9]+', '', f_name.lower())
        if norm_target in norm_f or norm_f in norm_target:
            target_folder = f
            break

    # 2. Fallback to order root or first available subfolder
    target_folder_id = target_folder.get("gdrive_folder_id") if target_folder else folders[0].get("gdrive_folder_id")

    try:
        contents = await file.read()
        uploaded = upload_file_to_drive(
            folder_id=target_folder_id,
            file_bytes=contents,
            filename=file.filename or "Uploaded Document",
            content_type=file.content_type or "application/octet-stream"
        )
        return {
            "message": f"File uploaded successfully to {target_folder.get('name', 'Order')} in Google Drive",
            "file": uploaded,
            "folder": target_folder
        }
    except Exception as e:
        logger.error(f"Failed uploading file to order {clean_id} category {category}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")


# --- 7. Create Custom User Folder ---
@router.post("/folders")
def create_new_folder(req: CreateFolderRequest):
    """Creates a new custom subfolder in Google Drive."""
    if not req.parent_folder_id or not req.name.strip():
        raise HTTPException(status_code=400, detail="parent_folder_id and name are required")
    try:
        created = create_custom_folder(req.parent_folder_id, req.name.strip())
        return {
            "id": created["id"],
            "gdrive_folder_id": created["id"],
            "name": created["name"],
            "parent_id": req.parent_folder_id,
            "type": "custom",
            "sort_order": 99,
            "webViewLink": created.get("webViewLink", "")
        }
    except Exception as e:
        logger.error(f"Failed to create folder: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to create folder: {str(e)}")


# --- 8. Rename Folder ---
@router.patch("/folders/{folder_id}")
def rename_folder(folder_id: str, req: RenameFolderRequest):
    """Renames an existing folder in Google Drive."""
    if not req.name.strip():
        raise HTTPException(status_code=400, detail="New name cannot be empty")
    try:
        updated = rename_drive_item(folder_id, req.name.strip())
        return {"message": "Folder renamed successfully", "folder": updated}
    except Exception as e:
        logger.error(f"Failed to rename folder: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to rename folder: {str(e)}")


# --- 9. Trash Folder ---
@router.delete("/folders/{folder_id}")
def trash_folder(folder_id: str):
    """Moves a folder to Google Drive trash."""
    try:
        trashed = trash_drive_item(folder_id)
        return {"message": "Folder moved to trash successfully", "folder": trashed}
    except Exception as e:
        logger.error(f"Failed to trash folder: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to trash folder: {str(e)}")


# --- 10. Trash File ---
@router.delete("/files/{gdrive_file_id}")
def trash_file(gdrive_file_id: str):
    """Moves a file to Google Drive trash."""
    try:
        trashed = trash_drive_item(gdrive_file_id)
        return {"message": "File moved to trash successfully", "file": trashed}
    except Exception as e:
        logger.error(f"Failed to trash file: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to trash file: {str(e)}")


# --- 10b. Rename File ---
@router.patch("/files/{gdrive_file_id}")
def rename_file(gdrive_file_id: str, req: RenameFolderRequest):
    """Renames an existing file in Google Drive."""
    if not req.name.strip():
        raise HTTPException(status_code=400, detail="New name cannot be empty")
    try:
        updated = rename_drive_item(gdrive_file_id, req.name.strip())
        return {"message": "File renamed successfully", "file": updated}
    except Exception as e:
        logger.error(f"Failed to rename file: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to rename file: {str(e)}")


# --- 10c. Dynamically List Subfolders of Any Drive Folder ---
@router.get("/folders/{gdrive_folder_id}/subfolders")
def get_folder_subfolders_endpoint(gdrive_folder_id: str):
    """Lists immediate child folders inside any Google Drive folder for lazy tree expansion."""
    clean_folder_id = (gdrive_folder_id or "").strip()
    if not clean_folder_id:
        return []
    try:
        drive_service = get_drive_service()
        subs = get_subfolders(drive_service, clean_folder_id, include_shortcuts=False)
        out = []
        for idx, sf in enumerate(sorted(subs, key=lambda x: x.get("name", "").lower())):
            out.append({
                "id": sf["id"],
                "gdrive_folder_id": sf["id"],
                "name": sf["name"],
                "parent_id": clean_folder_id,
                "type": "custom",
                "sort_order": 20 + idx,
                "webViewLink": sf.get("webViewLink", "")
            })
        return out
    except Exception as e:
        logger.error(f"Error listing subfolders for {clean_folder_id}: {e}", exc_info=True)
        return []


# --- 11. Stream File for In-Portal PDF & Image Preview ---
@router.get("/files/{gdrive_file_id}/stream")
def stream_file_content(gdrive_file_id: str):
    """Streams file content directly through backend proxy for seamless in-app preview without CORS/auth blocks."""
    try:
        drive_service = get_drive_service()
        file_meta = drive_service.files().get(
            fileId=gdrive_file_id,
            fields="id, name, mimeType, size",
            supportsAllDrives=True
        ).execute()

        request = drive_service.files().get_media(fileId=gdrive_file_id, supportsAllDrives=True)
        
        def iterfile():
            import io
            from googleapiclient.http import MediaIoBaseDownload
            fh = io.BytesIO()
            downloader = MediaIoBaseDownload(fh, request)
            done = False
            while not done:
                status, done = downloader.next_chunk()
            fh.seek(0)
            yield from fh

        mime_type = file_meta.get("mimeType", "application/pdf")
        filename = file_meta.get("name", "document.pdf")
        return StreamingResponse(
            iterfile(),
            media_type=mime_type,
            headers={
                "Content-Disposition": f"inline; filename=\"{filename}\"",
                "Cache-Control": "public, max-age=3600"
            }
        )
    except Exception as e:
        logger.error(f"Failed to stream file {gdrive_file_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to stream file: {str(e)}")


# --- 13. Jasper PDF Generator Endpoint ---
class JasperGenerateRequest(BaseModel):
    template_name: str = "one_to_one_progress_report"
    template_xml: Optional[str] = None
    parameters: Optional[Dict[str, Any]] = None
    data: List[Dict[str, Any]] = []

@router.post("/generate/jasper-pdf")
def generate_jasper_pdf_endpoint(payload: JasperGenerateRequest):
    """
    Renders an authentic, pixel-perfect PDF directly from a JasperReports .jrxml template
    using the real JasperReports compilation engine.
    Supports either a template_name on the server or raw template_xml provided directly by the user.
    """
    import os
    import tempfile
    from fastapi.responses import FileResponse, Response
    from services.jasper_engine import compile_and_render_jasper_report

    clean_template_name = payload.template_name
    if clean_template_name.lower().endswith(".jrxml"):
        clean_template_name = clean_template_name[:-6]

    temp_custom_xml = None
    if payload.template_xml and payload.template_xml.strip():
        fd, temp_custom_xml = tempfile.mkstemp(suffix=".jrxml")
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(payload.template_xml)
        target_path = temp_custom_xml
    else:
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        possible_paths = [
            os.path.join(base_dir, "jasper_templates", f"{clean_template_name}.jrxml"),
            os.path.join(os.path.dirname(base_dir), "jasper_templates", f"{clean_template_name}.jrxml"),
            os.path.join(base_dir, "templates", f"{clean_template_name}.jrxml")
        ]

        target_path = None
        for p in possible_paths:
            if os.path.exists(p):
                target_path = p
                break

    if not target_path:
        raise HTTPException(status_code=404, detail=f"Jasper template {clean_template_name}.jrxml not found")

    try:
        pdf_path = compile_and_render_jasper_report(
            jrxml_path=target_path,
            data=payload.data,
            parameters=payload.parameters
        )

        with open(pdf_path, "rb") as f:
            pdf_bytes = f.read()

        try:
            os.remove(pdf_path)
        except Exception:
            pass

        if temp_custom_xml and os.path.exists(temp_custom_xml):
            try:
                os.remove(temp_custom_xml)
            except Exception:
                pass

        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"inline; filename=\"{clean_template_name}.pdf\"",
                "Cache-Control": "no-cache, no-store, must-revalidate"
            }
        )
    except Exception as e:
        if temp_custom_xml and os.path.exists(temp_custom_xml):
            try:
                os.remove(temp_custom_xml)
            except Exception:
                pass
        logger.error(f"Jasper compilation failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to generate Jasper PDF: {str(e)}")

@router.get("/templates/{template_name}")
def get_jasper_template_definition(template_name: str):
    """
    Returns the parsed specification of a Jasper .jrxml template (margins, columns, fields, parameters)
    so the portal can render the document dynamically exactly as defined in Jaspersoft Studio.
    """
    import os
    from services.jasper_parser import parse_jrxml_template

    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    # Check in backend/jasper_templates or root jasper_templates
    possible_paths = [
        os.path.join(base_dir, "jasper_templates", f"{template_name}.jrxml"),
        os.path.join(os.path.dirname(base_dir), "jasper_templates", f"{template_name}.jrxml"),
        os.path.join(base_dir, "templates", f"{template_name}.jrxml")
    ]

    target_path = None
    for p in possible_paths:
        if os.path.exists(p):
            target_path = p
            break

    if not target_path:
        raise HTTPException(status_code=404, detail=f"Template {template_name}.jrxml not found on server")

    parsed = parse_jrxml_template(target_path)
    return {
        "status": "success",
        "template": template_name,
        "path": target_path,
        "definition": parsed
    }

