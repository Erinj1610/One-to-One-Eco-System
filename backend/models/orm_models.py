from sqlalchemy import Column, Integer, BigInteger, String, Text, Float, ForeignKey, Enum, JSON, Boolean, Date, DateTime, LargeBinary
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database.cloud_sql import Base

class TemplateConfig(Base):
    __tablename__ = "template_configs"
    
    id = Column(Integer, primary_key=True, index=True)
    template_key = Column(String, unique=True, index=True) # e.g., "DESIGN_FEE_PROPOSAL"
    config_json = Column(JSON, nullable=False) # Stores all visual/text settings
    docx_binary = Column(LargeBinary, nullable=True) # Binary data of the uploaded docx template
    xlsx_binary = Column(LargeBinary, nullable=True) # Binary data of the uploaded xlsx template
    html_content = Column(String, nullable=True) # Visually designed HTML template content


class FeeStatus(str, enum.Enum):
    unpaid = "unpaid"
    paid = "paid"

class KanbanState(str, enum.Enum):
    locked = "locked"
    unlocked = "unlocked"

# --- SPECIFICATION TABLES ---

class ProjectTemplate(Base):
    __tablename__ = "project_templates"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    template_type = Column(String, nullable=True) # e.g. "Design only", "Design + supply", "Supply only"

class TemplateField(Base):
    __tablename__ = "template_fields"
    
    id = Column(Integer, primary_key=True, index=True)
    template_id = Column(Integer, ForeignKey("project_templates.id"))
    name = Column(String, nullable=False)
    field_type = Column(String, nullable=False) # e.g. text, number, date, dropdown, toggle, currency
    options = Column(JSON, nullable=True) # Options list for dropdown

class TemplatePhase(Base):
    __tablename__ = "template_phases"
    
    id = Column(Integer, primary_key=True, index=True)
    template_id = Column(Integer, ForeignKey("project_templates.id"))
    name = Column(String, nullable=False)
    phase_order = Column(Integer, default=0)
    requires_approval = Column(Boolean, default=True)
    triggers_invoice = Column(Boolean, default=False)

class Project(Base):
    __tablename__ = "projects"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    design_fee_status = Column(Enum(FeeStatus), default=FeeStatus.unpaid)
    kanban_state = Column(Enum(KanbanState), default=KanbanState.locked)
    master_drive_folder = Column(String, nullable=True)
    drive_folder_id = Column(String, nullable=True)
    
    # Specification extensions
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=True)
    pm_id = Column(Integer, ForeignKey("employees.id"), nullable=True)
    template_id = Column(Integer, ForeignKey("project_templates.id"), nullable=True)
    offering = Column(String, nullable=True)
    sqm = Column(String, nullable=True)
    start_date = Column(String, nullable=True)
    deadline = Column(String, nullable=True)
    status = Column(String, default="On track")
    delay_reason = Column(String, nullable=True)
    complete_status = Column(String, default="Ongoing")
    design_fee = Column(Float, default=0.0)
    outstanding_amount = Column(Float, default=0.0)

    # New columns for relational sync
    project_key = Column(String, nullable=True)
    client_name = Column(String, nullable=True)
    pm_name = Column(String, nullable=True)
    target_margin = Column(Float, default=0.0)
    actual_margin = Column(Float, default=0.0)
    s1 = Column(String, nullable=True)
    s2 = Column(String, nullable=True)
    s3 = Column(String, nullable=True)
    s4 = Column(String, nullable=True)
    s5 = Column(String, nullable=True)
    days_left = Column(String, nullable=True)

    # Design Fee Rate Snapshots
    design_fee_rates_snapshot = Column(JSON, nullable=True)
    design_fee_rates_original = Column(JSON, nullable=True)
    project_metadata = Column(JSON, nullable=True, default=dict)

    # 1-to-Many Relationships
    quotes = relationship("Quote", back_populates="project")
    field_values = relationship("ProjectFieldValue", back_populates="project")
    phases = relationship("ProjectPhase", back_populates="project")
    design_fees = relationship("DesignFee", back_populates="project", cascade="all, delete-orphan")

class DesignFee(Base):
    __tablename__ = "design_fees"

    id = Column(Integer, primary_key=True, index=True)
    fee_ref = Column(String, index=True, nullable=False) # e.g. DF-101
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    project_key = Column(String, index=True, nullable=True)
    name = Column(String, nullable=False)
    sqm = Column(Float, default=1000.0)
    landscape_sqm = Column(Float, default=500.0)
    fee_type = Column(String, default="Signature")
    flat_base_fee = Column(Float, default=50000.0)
    fee_value = Column(Float, default=0.0)
    paid = Column(Float, default=0.0)
    outstanding = Column(Float, default=0.0)
    margin = Column(Float, default=18.0)
    status = Column(String, default="Draft") # Draft, Approved, In Review, Cancelled
    creation_date = Column(String, nullable=True)
    fee_json = Column(JSON, nullable=True) # Full configuration payload including milestones & adjustments
    is_lead = Column(Boolean, default=False)
    lead_id = Column(Integer, nullable=True)
    drive_folder_id = Column(String, nullable=True)

    project = relationship("Project", back_populates="design_fees")

class ProjectFieldValue(Base):
    __tablename__ = "project_field_values"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    field_name = Column(String, nullable=False)
    field_value = Column(String, nullable=True)
    
    project = relationship("Project", back_populates="field_values")

class ProjectPhase(Base):
    __tablename__ = "project_phases"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    name = Column(String, nullable=False)
    status = Column(String, default="locked") # locked, ongoing, completed
    approved_date = Column(String, nullable=True)
    client_note = Column(String, nullable=True)
    
    project = relationship("Project", back_populates="phases")

class Client(Base):
    __tablename__ = "clients"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    company = Column(String, nullable=True)
    email = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    status = Column(String, default="Active")
    nps = Column(Integer, nullable=True)
    lifetime_revenue = Column(Float, default=0.0)

    # New columns for relational sync
    type = Column(String, nullable=True)
    last_project_date = Column(String, nullable=True)
    last_contact_date = Column(String, nullable=True)
    last_contact_summary = Column(String, nullable=True)
    stated_goal = Column(String, nullable=True)
    annual_revenue = Column(Float, default=0.0)
    order_gap_months = Column(Integer, nullable=True)
    date_started = Column(String, nullable=True)
    avg_payment_delay_days = Column(Integer, nullable=True)
    activities = Column(JSON, nullable=True, default=list)

class Contact(Base):
    __tablename__ = "contacts"
    
    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(Integer, ForeignKey("clients.id"))
    name = Column(String, nullable=False)
    email = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    role = Column(String, nullable=True)

class Lead(Base):
    __tablename__ = "leads"
    
    id = Column(Integer, primary_key=True, index=True)
    # Section 1: Client Info (Pre-CRM staging or linked existing client)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=True)
    prospect_name = Column(String, nullable=True)
    prospect_company = Column(String, nullable=True)
    prospect_email = Column(String, nullable=True)
    prospect_phone = Column(String, nullable=True)
    prospect_type = Column(String, default="Private")
    prospect_city = Column(String, nullable=True)

    # Section 2: Project Info (Pre-Project scope)
    title = Column(String, nullable=False)
    offering = Column(String, nullable=True)
    sqm = Column(Float, default=0.0)
    landscape_sqm = Column(Float, default=0.0)
    site_location = Column(String, nullable=True)
    target_start_date = Column(String, nullable=True)
    start_design_date = Column(String, nullable=True)
    start_order_date = Column(String, nullable=True)
    expected_close_date = Column(String, nullable=True)
    source = Column(String, nullable=True)
    owner_name = Column(String, nullable=True)
    owner_email = Column(String, nullable=True)
    drive_folder_id = Column(String, nullable=True)

    # Section 3: Quotes & Estimates (Design Fee + Order Estimate / Full Order BOQ)
    estimate_mode = Column(String, default="manual")
    has_draft_design_fee = Column(Boolean, default=False)
    draft_design_fee = Column(JSON, nullable=True)
    order_mode = Column(String, default="estimate")  # "none" | "estimate" | "full_order"
    draft_order = Column(JSON, nullable=True)
    design_fee_id = Column(Integer, nullable=True)
    order_id = Column(Integer, nullable=True)
    order_po_number = Column(String, nullable=True)
    design_fee_value = Column(Float, default=0.0)
    value = Column(Float, default=0.0)  # Estimated Order Value (from Design Fee placeholder, manual, or full order)
    probability = Column(Integer, default=10)
    quote_reference = Column(String, nullable=True)

    # Section 4: Stages, Tracking & Notes
    pipeline_status = Column(String, default="Enquiry")  # Enquiry, Brief, Proposal, Approved, Converted, Lost
    next_action = Column(String, nullable=True)
    next_follow_up_date = Column(String, nullable=True)
    loss_reason = Column(String, nullable=True)
    activities = Column(JSON, default=list)

    # Conversion tracking
    converted_client_id = Column(Integer, nullable=True)
    converted_project_id = Column(Integer, nullable=True)
    converted_project_key = Column(String, nullable=True)
    converted_at = Column(String, nullable=True)
    created_at = Column(String, nullable=True)
    updated_at = Column(String, nullable=True)

class Proposal(Base):
    __tablename__ = "proposals"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=True)
    title = Column(String, nullable=False)
    value = Column(Float, default=0.0)
    status = Column(String, default="draft") # draft, sent, approved, lost
    notes = Column(String, nullable=True)

class BOQ(Base):
    __tablename__ = "boqs"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    status = Column(String, default="draft") # draft, approved
    created_at = Column(String, nullable=True)

class BOQItem(Base):
    __tablename__ = "boq_items"
    
    id = Column(Integer, primary_key=True, index=True)
    boq_id = Column(Integer, ForeignKey("boqs.id"))
    product_code = Column(String, nullable=True)
    quantity = Column(Integer, default=1)
    area = Column(String, nullable=True)
    spec_notes = Column(String, nullable=True)
    cost_price = Column(Float, default=0.0)
    retail_price = Column(Float, default=0.0)

class Order(Base):
    __tablename__ = "orders"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    boq_id = Column(Integer, ForeignKey("boqs.id"), nullable=True)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=True)
    status = Column(String, default="Draft") # Draft, Ordered, Awaiting delivery, Complete
    expected_delivery_date = Column(String, nullable=True)
    notes = Column(String, nullable=True)

    # New columns for relational sync
    po_number = Column(String, unique=True, nullable=True)
    supplier_name = Column(String, nullable=True)
    items_count = Column(Float, default=0.0)
    value = Column(Float, default=0.0)
    paid = Column(Float, default=0.0)
    outstanding = Column(Float, default=0.0)
    eta = Column(String, nullable=True)
    project_key = Column(String, nullable=True)
    quote_name = Column(String, default="General Spec", nullable=True)
    
    # JSON columns to persist issued documents
    packing_lists = Column(JSON, nullable=True)
    delivery_notes = Column(JSON, nullable=True)
    purchase_orders = Column(JSON, nullable=True)
    goods_received_notes = Column(JSON, nullable=True)
    client_invoices = Column(JSON, nullable=True)
    takeoff_data = Column(JSON, nullable=True)

    order_date = Column(String, nullable=True)
    is_lead = Column(Boolean, default=False)
    lead_id = Column(Integer, nullable=True)
    drive_folder_id = Column(String, nullable=True)
    stock_checked = Column(Boolean, default=False)
    stock_checked_by = Column(String, nullable=True)
    stock_checked_at = Column(String, nullable=True)
    quotation_sent_date = Column(String, nullable=True)
    pf_date = Column(String, nullable=True)

    payments = Column(JSON, nullable=True)
    deposit_percentage = Column(Float, nullable=True)
    deposit_value = Column(Float, nullable=True)
    deposit_invoice_sent = Column(String, nullable=True)
    deposit_payment_date = Column(String, nullable=True)
    balance_value = Column(Float, nullable=True)
    balance_payment_date = Column(String, nullable=True)
    pm_name = Column(String, nullable=True)

    # Order-specific client and metadata overrides
    client_name = Column(String, nullable=True)
    client_company = Column(String, nullable=True)
    client_contact = Column(String, nullable=True)
    client_phone = Column(String, nullable=True)
    client_email = Column(String, nullable=True)
    client = Column(String, nullable=True)
    project_full_name = Column(String, nullable=True)
    project_tier = Column(String, nullable=True)
    project_size = Column(String, nullable=True)
    electrician = Column(String, nullable=True)
    electrician_phone = Column(String, nullable=True)
    contractor = Column(String, nullable=True)
    contractor_phone = Column(String, nullable=True)
    interior_designer = Column(String, nullable=True)
    interior_designer_phone = Column(String, nullable=True)
    one_one_rep = Column(String, nullable=True)
    pm_phone = Column(String, nullable=True)
    pm_email = Column(String, nullable=True)
    delivery_address = Column(String, nullable=True)
    billing_details = Column(String, nullable=True)
    file_source = Column(String, nullable=True)
    project_class = Column(String, nullable=True)
    division = Column(String, nullable=True)
    pf_number = Column(String, nullable=True)
    discount = Column(Float, default=0.0)
    vat_percentage = Column(Float, default=15.0, nullable=True)
    expected_deposit_month = Column(String, nullable=True)

    # Sub-order and phase hierarchy fields
    parent_order_id = Column(Integer, ForeignKey("orders.id", ondelete="SET NULL"), nullable=True)
    parent_po_number = Column(String, nullable=True)
    is_sub_order = Column(Boolean, default=False, nullable=True)
    sub_order_index = Column(Integer, default=0, nullable=True)
    phase_name = Column(String, nullable=True)

    # Deduplicated Proforma (PF Sent) tracking fields
    first_pf_sent_date = Column(String, nullable=True)
    last_pf_sent_date = Column(String, nullable=True)
    pf_revision_count = Column(Integer, default=0, nullable=True)




class OrderItem(Base):
    __tablename__ = "order_items"
    
    id = Column(String, primary_key=True, index=True)
    order_id = Column(String, nullable=True)
    qty = Column(Float, default=0.0)
    type = Column(String, nullable=True)
    one_one_code = Column(String, nullable=True)
    code = Column(String, nullable=True)
    description = Column(String, nullable=True)
    floor = Column(String, nullable=True)
    area = Column(String, nullable=True)
    dimming = Column(String, nullable=True)
    brand = Column(String, nullable=True)
    supplier = Column(String, nullable=True)
    unit_cost = Column(Float, default=0.0)
    unit_trade = Column(Float, default=0.0)
    unit_retail = Column(Float, default=0.0)
    selection = Column(String, nullable=True)
    stock_status = Column(String, nullable=True)
    eta = Column(String, nullable=True)
    po_ref = Column(String, nullable=True)
    po_qty_ordered = Column(Integer, default=0)
    po_eta = Column(String, nullable=True)
    invoice_qty = Column(Integer, default=0)
    po_supplier = Column(String, nullable=True)
    po_date = Column(String, nullable=True)
    received_qty = Column(Integer, default=0)
    received_date = Column(String, nullable=True)
    invoice_ref = Column(String, nullable=True)
    invoice_date = Column(String, nullable=True)
    invoice_value = Column(Float, default=0.0)
    delivery_qty = Column(Integer, default=0)
    delivery_date = Column(String, nullable=True)
    delivery_status = Column(String, default="Pending")
    delivery_history = Column(JSON, nullable=True)
    purchase_history = Column(JSON, nullable=True)
    receiving_history = Column(JSON, nullable=True)
    invoice_history = Column(JSON, nullable=True)
    stock_on_hand = Column(Integer, default=0)
    stock_available = Column(Float, default=0.0, nullable=True)
    is_credit = Column(Boolean, default=False, nullable=True)
    item_type = Column(String, default="Hardware", nullable=True)
    sort_order = Column(Integer, default=0, nullable=True)
    notes = Column(Text, nullable=True)
    first_fix = Column(String, default="No", nullable=True)
    # Sub-order tagging, parent-child component grouping, supply status, and revision/audit tracking
    sub_order_ref = Column(String, nullable=True)
    parent_item_id = Column(String, nullable=True)
    supply_status = Column(String, default="1TO1", nullable=True) # 1TO1, TBC, BY_INTERIOR_DESIGNER, BY_CLIENT, BY_OTHERS
    supply_note = Column(String, nullable=True)
    revision_status = Column(String, default="Active", nullable=True) # Active, Swapped, Credited, Added
    swap_parent_id = Column(String, nullable=True)
    swap_reason = Column(Text, nullable=True)



class OrderDocument(Base):
    __tablename__ = "order_documents"
    
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"))
    doc_type = Column(String, nullable=False) # Quote, PO, Delivery Note, Progress Statement, Invoice
    file_path = Column(String, nullable=True)

class OrderAuditLog(Base):
    __tablename__ = "order_audit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), nullable=True, index=True)
    order_po = Column(String, nullable=False, index=True)
    action = Column(String, nullable=False) # SUB_ORDER_CREATED, ITEM_SWAPPED, ITEM_CREDITED, ITEM_ADDED, ITEM_REMOVED, QTY_CHANGED, PRICE_CHANGED, STATUS_CHANGED, REVISION_SAVED
    item_id = Column(String, nullable=True)
    item_code = Column(String, nullable=True)
    item_description = Column(String, nullable=True)
    room = Column(String, nullable=True)
    previous_qty = Column(Float, nullable=True)
    new_qty = Column(Float, nullable=True)
    previous_value = Column(Float, nullable=True)
    new_value = Column(Float, nullable=True)
    delta_value = Column(Float, nullable=True)
    reason = Column(Text, nullable=True)
    performed_by = Column(String, nullable=True)
    metadata_json = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

class Invoice(Base):
    __tablename__ = "invoices"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=True)
    invoice_type = Column(String, nullable=False) # Design Fee, Product Supply
    status = Column(String, default="Draft") # Draft, Sent, Partially paid, Paid, Overdue
    amount = Column(Float, default=0.0)

class Payment(Base):
    __tablename__ = "payments"
    
    id = Column(Integer, primary_key=True, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=True)
    amount = Column(Float, default=0.0) # Negative for refunds
    payment_date = Column(String, nullable=True)

class Product(Base):
    __tablename__ = "products"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    brand = Column(String, nullable=True)
    sku = Column(String, unique=True, index=True)
    cost_price = Column(Float, default=0.0)
    supplier_cost = Column(Float, default=0.0)  # Confidential True Factory / Supplier Cost
    trade_price = Column(Float, default=0.0)
    retail_price = Column(Float, default=0.0)
    stock_level = Column(Integer, default=0)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=True)
    
    # Newly expanded fields
    family = Column(String, nullable=True)
    category = Column(String, nullable=True)
    reorder_level = Column(Integer, default=100)
    lead_time = Column(String, nullable=True)
    origin = Column(String, nullable=True)
    color = Column(String, nullable=True)
    dimmable = Column(String, nullable=True)
    dimming_protocol = Column(String, nullable=True)
    driver_incl = Column(String, nullable=True)
    light_source_incl = Column(String, nullable=True)
    light_source_type = Column(String, nullable=True)
    kelvin = Column(String, nullable=True)
    beam_angle = Column(String, nullable=True)
    cri = Column(String, nullable=True)
    ip_rating = Column(String, nullable=True)
    system_power = Column(Float, default=0.0)
    lighting_type = Column(String, nullable=True)
    cutout = Column(String, nullable=True)
    driver_spec = Column(String, nullable=True)
    
    # Custom fields from client's old database
    one_to_one_code = Column(String, nullable=True)
    foh_code_description = Column(String, nullable=True)
    client_description = Column(String, nullable=True)
    fitting_type = Column(String, nullable=True)
    consignment = Column(String, nullable=True)
    selection = Column(String, nullable=True)
    first_fix = Column(String, nullable=True)
    red_list = Column(String, nullable=True)
    markup = Column(String, nullable=True)
    recommended_retail_price = Column(Float, nullable=True)
    internal_cost = Column(Float, default=0.0)
    supplier_name = Column(String, nullable=True)
    local_or_import = Column(String, nullable=True)
    driver_location = Column(String, nullable=True)
    fittings_per_driver = Column(String, nullable=True)
    driver_connection_type = Column(String, nullable=True)
    driver_max_cable = Column(String, nullable=True)
    qr = Column(String, nullable=True)
    qr_link = Column(String, nullable=True)
    client_code = Column(String, nullable=True)
    image_url = Column(String, nullable=True)        # Main product photo URL
    technical_image_url = Column(String, nullable=True)  # Technical drawing/spec image URL
    wetworks = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)  # Enterprise soft-delete flag
    
    # Palladium ERP Synchronization Fields
    stock_available = Column(Float, default=0.0)
    stock_on_hand = Column(Float, default=0.0)
    stock_allocated = Column(Float, default=0.0)
    stock_on_order = Column(Float, default=0.0)
    stock_locations_json = Column(JSON, nullable=True)
    unit_of_measure = Column(String, nullable=True)
    palladium_last_synced_at = Column(DateTime, nullable=True)
    supplier_details_json = Column(JSON, nullable=True)
    
    # Ad-hoc / New Product Workflow Fields
    palladium_status = Column(String, default="VERIFIED", index=True)  # 'VERIFIED', 'PENDING_PALLADIUM'
    created_by_name = Column(String, nullable=True)
    source_reference = Column(String, nullable=True)  # e.g., 'Quote #1042' or 'Order #501'
    pending_notes = Column(Text, nullable=True)
    
    # Relationships
    files = relationship("ProductFile", back_populates="product", cascade="all, delete-orphan")
    supplier = relationship("Supplier", back_populates="products")
    audit_logs = relationship("ProductAuditLog", back_populates="product")
    accessories = relationship("ProductAccessory", foreign_keys="ProductAccessory.parent_product_id", back_populates="parent_product")

class ProductAuditLog(Base):
    __tablename__ = "product_audit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="RESTRICT"), nullable=False)
    sku = Column(String, nullable=False)
    field_changed = Column(String, nullable=False)
    old_value = Column(String, nullable=True)
    new_value = Column(String, nullable=True)
    updated_by_user_id = Column(Integer, nullable=True)
    updated_by_name = Column(String, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    product = relationship("Product", back_populates="audit_logs")

class ProductAccessory(Base):
    __tablename__ = "product_accessories"
    
    id = Column(Integer, primary_key=True, index=True)
    parent_product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    accessory_product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    relationship_type = Column(String, default="Required Driver") # e.g. "Required Driver", "Optional Bezel", "Emergency Pack"
    notes = Column(String, nullable=True)
    
    parent_product = relationship("Product", foreign_keys=[parent_product_id], back_populates="accessories")
    accessory_product = relationship("Product", foreign_keys=[accessory_product_id])

class ProductFile(Base):
    __tablename__ = "product_files"
    
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    file_path = Column(String, nullable=False)
    file_name = Column(String, nullable=False)
    file_type = Column(String, nullable=False) # e.g. "image", "pdf"
    uploaded_at = Column(String, nullable=True)
    
    product = relationship("Product", back_populates="files")

class Supplier(Base):
    __tablename__ = "suppliers"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    contact_details = Column(String, nullable=True)
    
    products = relationship("Product", back_populates="supplier")

class Employee(Base):
    __tablename__ = "employees"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    role = Column(String, nullable=True)
    department = Column(String, nullable=True)
    start_date = Column(String, nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    manager_id = Column(Integer, ForeignKey("employees.id"), nullable=True)

class LeaveType(Base):
    __tablename__ = "leave_types"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False) # Annual, Sick, Family responsibility, Unpaid, Study, Other
    entitlement_days = Column(Integer, default=0)
    max_carry_over = Column(Integer, default=0)
    requires_documentation = Column(Boolean, default=False)

class LeaveBalance(Base):
    __tablename__ = "leave_balances"
    
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"))
    leave_type_id = Column(Integer, ForeignKey("leave_types.id"))
    year = Column(Integer, nullable=False)
    taken = Column(Float, default=0.0)
    remaining = Column(Float, default=0.0)

class LeaveRequest(Base):
    __tablename__ = "leave_requests"
    
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"))
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    leave_type_id = Column(Integer, ForeignKey("leave_types.id"))
    start_date = Column(String, nullable=False)
    end_date = Column(String, nullable=False)
    reason = Column(String, nullable=True)
    status = Column(String, default="Pending") # Pending, Approved, Rejected
    manager_id = Column(Integer, ForeignKey("employees.id"), nullable=True)

class PulseSurvey(Base):
    __tablename__ = "pulse_surveys"
    
    id = Column(Integer, primary_key=True, index=True)
    date = Column(String, nullable=False)
    stress_score = Column(Integer, nullable=False)
    comment_text = Column(String, nullable=True)

class WellbeingCheckIn(Base):
    __tablename__ = "wellbeing_checkins"
    
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"))
    manager_id = Column(Integer, ForeignKey("employees.id"))
    date = Column(String, nullable=False)
    sentiment = Column(String, nullable=False) # e.g. "Healthy", "Stressed", "Burnout Risk"
    workload_rating = Column(Integer, nullable=False) # 1-5 scale
    notes = Column(String, nullable=True)

class StaffSelfAssessment(Base):
    __tablename__ = "staff_self_assessments"
    
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"))
    date = Column(String, nullable=False)
    happiness = Column(Integer, nullable=False) # 1-5
    workload_feeling = Column(Integer, nullable=False) # 1-5
    busyness = Column(String, nullable=False) # e.g. "Underloaded", "Normal", "Overloaded"
    notes = Column(String, nullable=True)

class TimeLog(Base):
    __tablename__ = "time_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"))
    project_id = Column(Integer, ForeignKey("projects.id"))
    task_description = Column(String, nullable=True)
    date = Column(String, nullable=False)
    hours = Column(Float, default=0.0)

class Document(Base):
    __tablename__ = "documents"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    name = Column(String, nullable=False)
    category = Column(String, nullable=True) # Design files, Proposals, Invoices, Contracts, Other
    client_visible = Column(Boolean, default=False)
    file_url = Column(String, nullable=True)

class Role(Base):
    __tablename__ = "roles"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False) # e.g. Senior Designer, Estimator

class RolePermission(Base):
    __tablename__ = "role_permissions"
    
    id = Column(Integer, primary_key=True, index=True)
    role_id = Column(Integer, ForeignKey("roles.id"))
    section = Column(String, nullable=False) # e.g. CRM, Projects, Settings
    permission_level = Column(String, nullable=False) # Full access, Can edit, View only, No access

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=True)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=True)
    disabled = Column(Boolean, default=False)
    custom_permissions = Column(JSON, default=dict)

class Quote(Base):
    __tablename__ = "quotes"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    phase_name = Column(String, nullable=False) # e.g., Phase 1 - Reception
    fulfillment_percentage = Column(Float, default=0.0)
    status = Column(String, default="draft")
    
    # Parent relationship
    project = relationship("Project", back_populates="quotes")

class ProjectFolder(Base):
    __tablename__ = "project_folders"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    gdrive_folder_id = Column(String, nullable=False)
    parent_id = Column(Integer, ForeignKey("project_folders.id"), nullable=True)
    sort_order = Column(Integer, default=0)
    name = Column(String, nullable=False)

class PortalSetting(Base):
    __tablename__ = "portal_settings"
    
    key = Column(String, primary_key=True, index=True)
    value = Column(JSON, nullable=False)

class SupportTicket(Base):
    __tablename__ = "support_tickets"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    status = Column(String, default="Open")
    urgency = Column(String, default="Medium")
    category = Column(String, default="Bug")
    raised_by = Column(String, nullable=True)
    eta = Column(String, nullable=True)
    project_name = Column(String, nullable=True)
    image_url = Column(String, nullable=True)
    attachments_json = Column(JSON, nullable=True)
    comments_json = Column(JSON, nullable=True)
    rating = Column(Integer, nullable=True)
    response_text = Column(String, nullable=True)
    created_at = Column(String, nullable=True)
    updated_at = Column(String, nullable=True)


class LookupValue(Base):
    __tablename__ = "lookup_values"
    
    id = Column(Integer, primary_key=True, index=True)
    category = Column(String, index=True, nullable=False) # e.g. "client_type", "loss_reason"
    label = Column(String, nullable=False)                 # Display name, e.g. "Architect"
    value = Column(String, nullable=False)                 # Stored system code, e.g. "Architect"
    is_active = Column(Boolean, default=True)
    sort_order = Column(Integer, default=0)
    metadata_json = Column(JSON, nullable=True)            # Optional additional configuration / colors etc.


class ProjectTicket(Base):
    __tablename__ = "project_tickets"
    
    id = Column(Integer, primary_key=True, index=True)
    ticket_number = Column(String, index=True, nullable=True) # e.g. "PM-TKT-001"
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    project_name = Column(String, index=True, nullable=True)
    client_name = Column(String, nullable=True)
    pm_name = Column(String, index=True, nullable=True)
    stage = Column(String, default="Stage 5: Installation & Snagging")
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    ticket_type = Column(String, default="Site Snag / Defect")
    priority = Column(String, default="Medium")
    status = Column(String, default="Open")
    order_id = Column(String, index=True, nullable=True)
    root_cause = Column(String, nullable=True)
    liability = Column(String, nullable=True)
    location_area = Column(String, nullable=True)
    fitting_code = Column(String, nullable=True)
    cost_impact = Column(Float, default=0.0)
    schedule_impact_days = Column(Integer, default=0)
    raised_by = Column(String, nullable=True)
    assigned_to = Column(String, nullable=True)
    due_date = Column(String, nullable=True)
    resolved_date = Column(String, nullable=True)
    resolution_notes = Column(String, nullable=True)
    attachments_json = Column(JSON, nullable=True)
    after_attachments_json = Column(JSON, nullable=True)
    comments_json = Column(JSON, nullable=True)
    created_at = Column(String, nullable=True)
    updated_at = Column(String, nullable=True)


class PalladiumPOLine(Base):
    __tablename__ = "palladium_po_lines"
    
    id = Column(Integer, primary_key=True, index=True)
    document_no = Column(String, index=True, nullable=False) # e.g. "PO-000000388"
    vendor_name = Column(String, index=True, nullable=True)
    item_code = Column(String, index=True, nullable=False)   # SKU
    item_description = Column(Text, nullable=True)
    item_unit = Column(String, nullable=True)
    order_qty = Column(Float, default=0.0)
    open_qty = Column(Float, default=0.0)
    shipped_qty = Column(Float, default=0.0)
    unit_cost = Column(Float, default=0.0)
    total_value_excl = Column(Float, default=0.0)
    currency_code = Column(String, default="ZAR")
    exchange_rate = Column(Float, default=1.0)
    transaction_date = Column(DateTime, nullable=True)
    order_required_date = Column(DateTime, nullable=True)
    line_eta = Column(String, nullable=True)                 # Optional line field from Palladium (F12)
    reference = Column(String, nullable=True)                # e.g. "Fir Road (Interior Footlights)"
    status = Column(String, default="Open")                  # Open, Closed, Partial
    customer_name = Column(String, nullable=True)
    copied_from_document = Column(String, nullable=True)     # e.g. "SO-000000001"
    last_synced_at = Column(DateTime, default=datetime.utcnow)


class PalladiumGRNLine(Base):
    __tablename__ = "palladium_grn_lines"
    
    id = Column(Integer, primary_key=True, index=True)
    document_no = Column(String, index=True, nullable=False) # e.g. "GRN-000000120" or Invoice #
    vendor_name = Column(String, index=True, nullable=True)
    item_code = Column(String, index=True, nullable=False)   # SKU
    item_description = Column(Text, nullable=True)
    item_unit = Column(String, nullable=True)
    received_qty = Column(Float, default=0.0)
    unit_cost = Column(Float, default=0.0)
    line_total_excl = Column(Float, default=0.0)
    line_total_incl = Column(Float, default=0.0)
    transaction_date = Column(DateTime, nullable=True)
    location = Column(String, nullable=True)
    currency_code = Column(String, default="ZAR")
    reference = Column(String, nullable=True)                # e.g. "PO 01792 -House Fleming"
    last_synced_at = Column(DateTime, default=datetime.utcnow)


class ProcurementAllocation(Base):
    __tablename__ = "procurement_allocations"
    
    id = Column(Integer, primary_key=True, index=True)
    allocation_type = Column(String, index=True, default="PO") # "PO" or "GRN"
    source_doc_no = Column(String, index=True, nullable=False) # e.g. "PO-000000388"
    source_line_id = Column(Integer, nullable=True)
    sku = Column(String, index=True, nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    project_name = Column(String, nullable=True)
    order_id = Column(Integer, nullable=True)
    order_item_id = Column(String, nullable=True)
    fitting_code = Column(String, nullable=True)
    allocated_qty = Column(Float, default=1.0)
    unit_cost = Column(Float, default=0.0)
    vendor_name = Column(String, nullable=True)
    doc_date = Column(String, nullable=True)
    eta = Column(String, nullable=True)
    allocated_by_name = Column(String, nullable=True)
    allocated_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String, default="Active")                  # "Active", "Cancelled"
    notes = Column(Text, nullable=True)
    re_invoice_intent = Column(String, default="WILL_NOT_REINVOICE", nullable=True) # "WILL_NOT_REINVOICE", "WILL_REINVOICE"


class PalladiumInvoiceLine(Base):
    __tablename__ = "palladium_invoice_lines"
    
    id = Column(Integer, primary_key=True, index=True)
    document_no = Column(String, index=True, nullable=False) # e.g. "IN-000000483", "CN-000000001"
    customer_code = Column(String, index=True, nullable=True)
    customer_name = Column(String, index=True, nullable=True)
    reference = Column(String, index=True, nullable=True)     # e.g. "Rietspruit (LED Lighting)"
    item_code = Column(String, index=True, nullable=False)    # SKU
    item_description = Column(Text, nullable=True)
    item_unit = Column(String, nullable=True)
    qty = Column(Float, default=0.0)
    unit_price_excl = Column(Float, default=0.0)
    unit_price_incl = Column(Float, default=0.0)
    line_total_excl = Column(Float, default=0.0)
    line_total_incl = Column(Float, default=0.0)
    document_subtotal = Column(Float, default=0.0)
    document_discount = Column(Float, default=0.0)
    line_disc_perc = Column(Float, default=0.0)
    line_disc_amount = Column(Float, default=0.0)
    document_total = Column(Float, default=0.0)
    transaction_date = Column(DateTime, nullable=True)
    currency_code = Column(String, default="ZAR")
    exchange_rate = Column(Float, default=1.0)
    foreign_unit_price = Column(Float, default=0.0)
    foreign_line_total = Column(Float, default=0.0)
    foreign_document_subtotal = Column(Float, default=0.0)
    is_foreign_currency = Column(Boolean, default=False)
    sales_rep = Column(String, nullable=True)
    last_synced_at = Column(DateTime, default=datetime.utcnow)


class PalladiumPickTicketLine(Base):
    __tablename__ = "palladium_pick_tickets"

    id = Column(Integer, primary_key=True, index=True)
    document_no = Column(String, index=True, nullable=False)      # strPkTkDocID e.g. "TK-000000001"
    sales_order_no = Column(String, index=True, nullable=True)    # strOrdDocID e.g. "SO-000000002"
    customer_code = Column(String, index=True, nullable=True)     # strCustName
    customer_name = Column(String, index=True, nullable=True)     # strSoldTo / strField1
    reference = Column(String, index=True, nullable=True)         # strReference
    sales_person = Column(String, nullable=True)                  # strSalesName
    doc_date = Column(DateTime, nullable=True)                    # dteJournalDate
    required_date = Column(DateTime, nullable=True)               # dteRequired
    picked_date = Column(DateTime, nullable=True)                 # dtePicked
    bit_printed = Column(Boolean, default=False)
    bit_picked = Column(Boolean, default=False)
    bit_cleared = Column(Boolean, default=False)
    bit_da = Column(Boolean, default=False)                       # Delivery Advice created
    item_code = Column(String, index=True, nullable=True)         # strPartNumber
    item_description = Column(Text, nullable=True)                # strPartDesc
    qty = Column(Float, default=0.0)                              # decQty
    qty_picked = Column(Float, default=0.0)                       # decQtyPicked
    location = Column(String, nullable=True)                      # strLocation
    line_eta = Column(String, nullable=True)                      # strLineField4
    last_synced_at = Column(DateTime, default=datetime.utcnow)


class PalladiumPayment(Base):
    __tablename__ = "palladium_payments"
    
    id = Column(Integer, primary_key=True, index=True)
    palladium_payment_id = Column(BigInteger, unique=True, index=True, nullable=False) # lngCustPayID in tblCustPay
    receipt_no = Column(String, index=True, nullable=False) # strSource (e.g. "RC-000000674")
    payment_date = Column(DateTime, nullable=True)          # dteJournalDate
    system_date = Column(DateTime, nullable=True)           # dteSystemDate
    customer_code = Column(String, index=True, nullable=True) # strCustName (e.g. "RMH001")
    customer_name = Column(String, index=True, nullable=True) # strCustDesc from tblCustomers
    amount = Column(Float, default=0.0)                     # decDeposit or decAmount
    reference = Column(String, index=True, nullable=True)   # strComment
    payment_method = Column(String, nullable=True)          # strPaidBy (e.g. "EFT")
    bank_account = Column(String, nullable=True)            # intBankAcct
    captured_by = Column(String, nullable=True)             # strUserName
    currency_code = Column(String, default="ZAR")
    is_reversed = Column(Boolean, default=False)
    last_synced_at = Column(DateTime, default=datetime.utcnow)


class OrderPaymentAllocation(Base):
    __tablename__ = "order_payment_allocations"
    
    id = Column(Integer, primary_key=True, index=True)
    palladium_payment_id = Column(BigInteger, index=True, nullable=False)
    receipt_no = Column(String, index=True, nullable=False)
    order_id = Column(String, index=True, nullable=False)   # Order po_number / id (e.g. "Q-2026-001")
    project_key = Column(String, index=True, nullable=True) # Project key (e.g. "testej")
    allocated_amount = Column(Float, default=0.0)
    payment_type = Column(String, default="Deposit Payment") # "Deposit Payment", "Balance Payment", "Interim Payment"
    allocated_by = Column(String, nullable=True)
    allocated_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String, default="Active")                # "Active", "Cancelled"
    notes = Column(Text, nullable=True)


class AllocationIssue(Base):
    __tablename__ = "allocation_issues"
    
    id = Column(Integer, primary_key=True, index=True)
    module = Column(String, index=True, nullable=False)      # "PO", "GRN", "INVOICE", "PAYMENT"
    document_no = Column(String, index=True, nullable=False) # e.g. "PO-000000312", "IN-000000485", "RC-000000674"
    line_id = Column(Integer, nullable=True)
    sku = Column(String, nullable=True)
    amount = Column(Float, default=0.0)
    customer_vendor = Column(String, nullable=True)
    reason = Column(String, default="Order Not Found")       # "Order Not Found", "Price Mismatch", "Requires PM Review", "Other"
    notes = Column(Text, nullable=True)
    flagged_by = Column(String, default="Staff")
    flagged_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String, default="Open")                  # "Open", "Resolved"
    resolved_at = Column(DateTime, nullable=True)
    resolved_by = Column(String, nullable=True)


class WorkflowStage(Base):
    __tablename__ = "workflow_stages"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)                    # e.g. "Procurement / Purchasing"
    slug = Column(String, unique=True, index=True)           # e.g. "procurement"
    order_index = Column(Integer, default=0)
    default_role = Column(String, nullable=True)             # e.g. "Purchasing", "Design", "Accounts"
    color = Column(String, default="#3b82f6")                # Hex color tag
    icon = Column(String, default="CheckCircle")             # Lucide icon name
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class WorkflowTicket(Base):
    __tablename__ = "workflow_tickets"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=True, index=True)
    project_key = Column(String, index=True, nullable=False) # e.g. "villa_clifton"
    stage_id = Column(Integer, ForeignKey("workflow_stages.id", ondelete="SET NULL"), nullable=True)
    stage_name = Column(String, index=True, nullable=False)   # Name at the time of routing
    assigned_to = Column(String, index=True, nullable=True)  # User name or email
    assigned_role = Column(String, index=True, nullable=True) # Department / Role e.g. "Purchasing"
    routed_by = Column(String, nullable=True)                # User who routed this ticket
    action_note = Column(Text, nullable=True)                # Explanation / instructions
    target_module = Column(String, default="sales-tracker")  # e.g. "sales-tracker", "takeoff", "orders"
    target_tab = Column(String, nullable=True)               # e.g. "purchasing", "invoicing"
    priority = Column(String, default="Normal")              # "Normal", "Urgent", "Low"
    status = Column(String, default="pending", index=True)   # "pending", "in_progress", "completed"
    created_at = Column(DateTime, default=datetime.utcnow, index=True) # Indexed for strict FIFO
    completed_at = Column(DateTime, nullable=True)
    completed_by = Column(String, nullable=True)


class LogisticsPackingList(Base):
    __tablename__ = "logistics_packing_lists"

    id = Column(Integer, primary_key=True, index=True)
    document_number = Column(String, unique=True, index=True, nullable=False)  # e.g. "PL-2026-0001"
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="SET NULL"), nullable=True, index=True)
    project_key = Column(String, index=True, nullable=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    order_po_number = Column(String, index=True, nullable=True)                # e.g. "ORD-2026-101"
    status = Column(String, default="Pending Dispatch", index=True)            # "Draft", "Pending Dispatch", "Dispatched", "Delivered", "Cancelled"
    total_boxes = Column(Integer, default=1)
    total_items = Column(Integer, default=0)
    notes = Column(Text, nullable=True)
    delivery_note_id = Column(Integer, nullable=True, index=True)              # Linked DN id if dispatched
    delivery_note_number = Column(String, nullable=True, index=True)           # Linked DN number e.g. "DN-2026-0001"
    created_by = Column(String, default="Warehouse Team")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    items = relationship("LogisticsPackingListItem", back_populates="packing_list", cascade="all, delete-orphan")


class LogisticsPackingListItem(Base):
    __tablename__ = "logistics_packing_list_items"

    id = Column(Integer, primary_key=True, index=True)
    packing_list_id = Column(Integer, ForeignKey("logistics_packing_lists.id", ondelete="CASCADE"), nullable=False, index=True)
    order_item_id = Column(String, nullable=True, index=True)                  # Matches OrderItem.id (String)
    parent_item_id = Column(String, nullable=True, index=True)                 # Set if this is an accessory attached to a parent fitting
    parent_fitting_code = Column(String, nullable=True)                        # Display reference for parent fitting
    one_one_code = Column(String, index=True, nullable=True)
    plan_code = Column(String, nullable=True)
    supplier_code = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    floor = Column(String, nullable=True)
    area = Column(String, nullable=True)
    material_colour = Column(String, nullable=True)
    first_fix = Column(String, default="No")                                   # "Yes" / "No"
    red_list = Column(String, default="No")                                    # "Yes" / "No"
    qty_ordered = Column(Integer, default=0)
    qty_packed = Column(Integer, default=0)
    qty_backorder = Column(Integer, default=0)
    box_number = Column(String, default="Box 1")                               # e.g. "Box 1", "Box 2", "Pallet 1"
    is_accessory = Column(Boolean, default=False)
    notes = Column(Text, nullable=True)

    packing_list = relationship("LogisticsPackingList", back_populates="items")


class LogisticsDeliveryNote(Base):
    __tablename__ = "logistics_delivery_notes"

    id = Column(Integer, primary_key=True, index=True)
    document_number = Column(String, unique=True, index=True, nullable=False)  # e.g. "DN-2026-0001"
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="SET NULL"), nullable=True, index=True)
    project_key = Column(String, index=True, nullable=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    order_po_number = Column(String, index=True, nullable=True)
    status = Column(String, default="Dispatched", index=True)                  # "Pending", "In Transit", "Dispatched", "Delivered", "Cancelled"
    delivery_type = Column(String, default="Full")                             # "Full", "Partial"
    source_packing_lists = Column(JSON, default=list)                          # e.g. ["PL-2026-0001"]
    dispatch_method = Column(String, default="Internal Driver")                # "Internal Driver", "Third-Party Courier", "Client Collection"
    carrier_driver = Column(String, nullable=True)
    vehicle_reg = Column(String, nullable=True)
    tracking_number = Column(String, nullable=True)
    delivery_address = Column(Text, nullable=True)
    site_contact_name = Column(String, nullable=True)
    site_contact_phone = Column(String, nullable=True)
    site_instructions = Column(Text, nullable=True)
    received_by = Column(String, nullable=True)
    received_at = Column(DateTime, nullable=True)
    pod_received = Column(Boolean, default=False)
    pod_file_url = Column(Text, nullable=True)                                 # Data URL or storage link of signed POD
    pod_file_name = Column(String, nullable=True)
    outstanding_snapshot = Column(JSON, default=list)                          # Snapshot of remaining backordered items & ETAs at dispatch time
    notes = Column(Text, nullable=True)
    dispatched_by = Column(String, default="Logistics Team")
    dispatched_at = Column(DateTime, default=datetime.utcnow)
    voided_at = Column(DateTime, nullable=True)
    voided_by = Column(String, nullable=True)
    void_reason = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    items = relationship("LogisticsDeliveryNoteItem", back_populates="delivery_note", cascade="all, delete-orphan")


class LogisticsDeliveryNoteItem(Base):
    __tablename__ = "logistics_delivery_note_items"

    id = Column(Integer, primary_key=True, index=True)
    delivery_note_id = Column(Integer, ForeignKey("logistics_delivery_notes.id", ondelete="CASCADE"), nullable=False, index=True)
    packing_list_id = Column(Integer, ForeignKey("logistics_packing_lists.id", ondelete="SET NULL"), nullable=True)
    packing_list_number = Column(String, nullable=True)
    order_item_id = Column(String, nullable=True, index=True)                  # Matches OrderItem.id (String)
    parent_item_id = Column(String, nullable=True)
    parent_fitting_code = Column(String, nullable=True)
    one_one_code = Column(String, index=True, nullable=True)
    plan_code = Column(String, nullable=True)
    supplier_code = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    floor = Column(String, nullable=True)
    area = Column(String, nullable=True)
    material_colour = Column(String, nullable=True)
    first_fix = Column(String, default="No")
    red_list = Column(String, default="No")
    box_number = Column(String, default="Box 1")
    qty_ordered = Column(Integer, default=0)
    qty_delivered = Column(Integer, default=0)
    qty_remaining = Column(Integer, default=0)
    backorder_eta = Column(String, nullable=True)
    is_accessory = Column(Boolean, default=False)

    delivery_note = relationship("LogisticsDeliveryNote", back_populates="items")


class LogisticsLabelTemplate(Base):
    __tablename__ = "logistics_label_templates"

    id = Column(Integer, primary_key=True, index=True)
    template_id = Column(String, unique=True, index=True, nullable=False)      # e.g. "tpl_fitting_50x30"
    name = Column(String, nullable=False)
    type = Column(String, default="item")                                      # "item" | "box"
    width_mm = Column(Float, default=50.0)
    height_mm = Column(Float, default=30.0)
    gap_mm = Column(Float, default=3.0)
    dpi = Column(Integer, default=203)
    is_default = Column(Boolean, default=False)
    elements_json = Column(JSON, default=list)
    updated_by = Column(String, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class UserActivityLog(Base):
    __tablename__ = "user_activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    log_id = Column(String, unique=True, index=True, nullable=False)
    timestamp = Column(String, index=True, nullable=False)
    user_email = Column(String, index=True, nullable=False)
    type = Column(String, index=True, nullable=False)
    details = Column(Text, nullable=True)


class AntigravityFeedbackEntry(Base):
    __tablename__ = "antigravity_feedback_entries"

    id = Column(Integer, primary_key=True, index=True)
    session_date = Column(String, index=True, nullable=False)
    title = Column(String, nullable=False)
    commit_sha = Column(String, nullable=True)
    overall_score = Column(Integer, default=30)
    wasted_pct = Column(Integer, default=70)
    prompt_clarity_score = Column(Integer, default=35)
    architecture_score = Column(Integer, default=20)
    verification_score = Column(Integer, default=15)
    design_first_score = Column(Integer, default=50)
    what_worked = Column(Text, nullable=True)
    where_user_limited_ai = Column(Text, nullable=True)
    where_ai_failed = Column(Text, nullable=True)
    next_recommendation = Column(Text, nullable=True)
    user_reply = Column(Text, nullable=True)
    user_rating = Column(Integer, nullable=True)
    standing_rules = Column(Text, nullable=True)
    author_name = Column(String, default="Antigravity AI")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class OrderWorkflowEvent(Base):
    __tablename__ = "order_workflow_events"

    id = Column(Integer, primary_key=True, index=True)
    order_po = Column(String, index=True, nullable=False)
    project_key = Column(String, index=True, nullable=True)
    event_type = Column(String, index=True, nullable=False)  # SEND_BACK | SPEC_CHANGE_ALERT | RESOLVED | STAGE_NOTE
    from_stage = Column(String, nullable=True)
    to_stage = Column(String, nullable=True)
    target_department = Column(String, index=True, nullable=True)  # Design / Takeoff | PM | Stock Check | Purchasing | Warehouse / Receiving | Invoicing | Packing / Logistics | Finance
    reason = Column(String, nullable=True)
    note = Column(Text, nullable=True)
    status = Column(String, index=True, default="OPEN")  # OPEN | RESOLVED | INFO
    created_by = Column(String, default="User")
    resolved_by = Column(String, nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    resolution_note = Column(Text, nullable=True)
    metadata_json = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)


class AlertState(Base):
    __tablename__ = "alert_states"

    id = Column(Integer, primary_key=True, index=True)
    alert_key = Column(String, unique=True, index=True, nullable=False)
    status = Column(String, index=True, default="OPEN")  # OPEN | SNOOZED | RESOLVED
    snoozed_until = Column(DateTime, nullable=True)
    resolved_by = Column(String, nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    resolution_note = Column(Text, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow)










