import EmptyStateBanner from '../components/common/EmptyStateBanner';
import { roundCents, formatNum2, formatZAR } from '../utils/currency';
import ClientPeekCard from '../components/common/ClientPeekCard';
import OneToOneLoader from '../components/common/OneToOneLoader';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { useResizableTable } from '../components/common/ResizableTable';
import CollapsibleAlertSidebar from '../components/common/CollapsibleAlertSidebar';
import TakeoffSpecEngine from '../components/TakeoffSpecEngine';
import MobileOrdersViewer from '../components/mobile/MobileOrdersViewer';
import DriveFileExplorer from '../components/common/DriveFileExplorer';
import TechnicalPackModal from '../components/orders/TechnicalPackModal';
import SubOrderModal from '../components/orders/SubOrderModal';
import SearchableFilterDropdown from '../components/common/SearchableFilterDropdown';
import TableViewOptions from '../components/common/TableViewOptions';
import ItemSwapModal from '../components/orders/ItemSwapModal';
import AuditHistoryTab from '../components/orders/AuditHistoryTab';
import ClientVariationDocument from '../components/orders/ClientVariationDocument';
import { API_BASE } from '../api_config';
import { 
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Save, 
  TrendingUp, 
  AlertCircle, 
  Trash2, 
  Copy, 
  Plus, 
  Search, 
  ArrowLeft, 
  HelpCircle, 
  Edit3, 
  Filter, 
  CheckCircle,
  FileSpreadsheet,
  AlertTriangle,
  BadgeAlert,
  Printer,
  FileText,
  DollarSign,
  Truck,
  Layers,
  GitBranch,
  RotateCcw,
  History,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  Sparkles,
  ClipboardList,
  TrendingDown,
  Calendar,
  Download,
  Settings,
  GripVertical,
  CreditCard,
  Folder,
  CheckSquare,
  Square,
  Check,
  Loader2,
  RefreshCw,
  BookOpen, X } from 'lucide-react';

const PHI_ADVISORIES = {
  orders: {
    author: "Eliyahu M. Goldratt (The Goal)",
    quote: "An hour lost at a bottleneck is an hour lost for the entire system. An hour saved at a non-bottleneck is a mirage.",
    advice: "Constraint-Driven Buffering. Ensure your specification spreadsheet highlights custom selections (green) vs off-the-shelf stock items (blue). Prioritize expediting custom selections, as their procurement lead time represents the primary critical path bottleneck."
  }
};

const statusColor = { 
  Complete: 'b-success', 
  Ongoing: 'b-info', 
  Pending: 'b-warning', 
  Draft: 'b-default',
  Cancelled: 'b-danger'
};

// Vector image mock rendering for fittings
const ProductImageRenderer = ({ type, color = '#1a202c', width = "100%", height = 240 }) => {
  return (
    <svg width={width} height={height} viewBox="0 0 400 300" style={{ background: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--border)' }}>
      <line x1="40" y1="80" x2="360" y2="80" stroke="var(--border-strong)" strokeWidth="3" />
      <polygon points="200,80 80,260 320,260" fill="url(#pendantBeam)" opacity="0.3" />
      <rect x="150" y="50" width="100" height="30" fill="#2d3748" rx="2" />
      <path d="M 140 80 Q 200 85 260 80" fill="none" stroke="#718096" strokeWidth="2" />
      <ellipse cx="200" cy="80" rx="45" ry="10" fill="#1a202c" stroke="#4a5568" strokeWidth="1" />
      <ellipse cx="200" cy="80" rx="35" ry="7" fill="#edf2f7" />
      <circle cx="200" cy="80" r="10" fill="#fff" filter="blur(3px)" />
      <text x="200" y="275" fill="var(--text-tertiary)" fontSize="10.5" fontWeight="600" textAnchor="middle">{type ? type.toUpperCase() : 'FITTING'}</text>
      <defs>
        <linearGradient id="pendantBeam" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.8" />
          <stop offset="25%" stopColor="#fefcbf" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#fefcbf" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
};

// Vector CAD Wireframe Downlight Blueprint Component
const ProductCADRenderer = ({ cutout = 'Ø76mm' }) => {
  return (
    <svg width="100%" height={240} viewBox="0 0 240 240" style={{ border: '1.5px dashed var(--border)', borderRadius: '12px', background: 'var(--bg-secondary)' }}>
      <line x1="30" y1="0" x2="30" y2="240" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
      <line x1="120" y1="0" x2="120" y2="240" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
      <line x1="210" y1="0" x2="210" y2="240" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
      <line x1="0" y1="80" x2="240" y2="80" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
      <line x1="0" y1="160" x2="240" y2="160" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
      <line x1="20" y1="100" x2="220" y2="100" stroke="var(--text-info)" strokeWidth="1.5" />
      <rect x="70" y="60" width="100" height="40" fill="none" stroke="var(--text-info)" strokeWidth="1.5" />
      <path d="M 60 100 L 180 100" stroke="var(--text-info)" strokeWidth="2" />
      <ellipse cx="120" cy="100" rx="50" ry="10" fill="none" stroke="var(--text-info)" strokeWidth="1" />
      <circle cx="120" cy="100" r="12" fill="none" stroke="var(--text-tertiary)" strokeWidth="0.75" />
      <path d="M 70 80 Q 50 60 45 70" fill="none" stroke="var(--text-info)" strokeWidth="1" />
      <path d="M 170 80 Q 190 60 195 70" fill="none" stroke="var(--text-info)" strokeWidth="1" />
      <line x1="70" y1="130" x2="170" y2="130" stroke="var(--text-warning)" strokeWidth="1" />
      <line x1="70" y1="125" x2="70" y2="135" stroke="var(--text-warning)" strokeWidth="1" />
      <line x1="170" y1="125" x2="170" y2="135" stroke="var(--text-warning)" strokeWidth="1" />
      <text x="120" y="145" fill="var(--text-warning)" fontSize="10" fontWeight="600" textAnchor="middle">Cut-Out: {cutout}</text>
      <line x1="200" y1="60" x2="200" y2="100" stroke="var(--text-warning)" strokeWidth="1" />
      <line x1="195" y1="60" x2="205" y2="60" stroke="var(--text-warning)" strokeWidth="1" />
      <line x1="195" y1="100" x2="205" y2="100" stroke="var(--text-warning)" strokeWidth="1" />
      <text x="212" y="85" fill="var(--text-warning)" fontSize="10" fontWeight="600" textAnchor="start">40 mm</text>
    </svg>
  );
};

// Global Product Catalog for Item Code selection
const PRODUCT_CATALOG = [
  { code: '28402 9240 W', description: 'Downlight - Entero RD-S 14W 2700K 30° White', brand: 'Delta Light', dimming: 'Non-dim', unitCost: 2238.63, unitRetail: 2995.00, stockQty: 45, eta: '6 weeks' },
  { code: 'TA8-WWW', description: 'Downlight - Club Series TA8 GU10 White', brand: 'NEKO', dimming: 'Phase', unitCost: 450.00, unitRetail: 690.00, stockQty: 120, eta: '3 weeks' },
  { code: 'LA_12859898', description: 'Lamp - Classic LED GU10 5.5W 2700K 36°', brand: 'Spazio', dimming: 'Non-dim', unitCost: 65.00, unitRetail: 110.00, stockQty: 250, eta: '2 weeks' },
  { code: 'MOD-LED-001', description: 'Recessed LED Downlight 10W', brand: 'Modus', dimming: 'Non-dim', unitCost: 590.00, unitRetail: 890.00, stockQty: 85, eta: '2 weeks' },
  { code: 'MOD-STR-003', description: 'Surface Strip 2700K 1200mm', brand: 'Modus', dimming: 'Phase', unitCost: 820.00, unitRetail: 1240.00, stockQty: 14, eta: '2 weeks' },
  { code: 'SIG-PND-007', description: 'Bespoke Pendant Cluster', brand: 'Signature', dimming: 'DALI', unitCost: 5400.00, unitRetail: 8400.00, stockQty: 3, eta: '8 weeks' },
  { code: 'MOL-DRV-012', description: 'DALI Driver 100W', brand: 'Molecule', dimming: 'DALI', unitCost: 1400.00, unitRetail: 2100.00, stockQty: 60, eta: '4 weeks' },
  { code: 'MOD-WAL-002', description: 'Wall Washer Exterior 20W', brand: 'Modus', dimming: 'Non-dim', unitCost: 1100.00, unitRetail: 1650.00, stockQty: 22, eta: '3 weeks' },
  { code: 'SIG-FLR-019', description: 'Architectural Floor Uplight', brand: 'Signature', dimming: 'Non-dim', unitCost: 2100.00, unitRetail: 3200.00, stockQty: 8, eta: '4 weeks' },
  { code: 'MOL-TRK-005', description: '3-Phase Track System 2m', brand: 'Molecule', dimming: 'Non-dim', unitCost: 520.00, unitRetail: 780.00, stockQty: 30, eta: '2 weeks' },
];

const PRODUCT_CATALOG_MAP = new Map(PRODUCT_CATALOG.map(p => [(p.code || '').trim(), p]));

function SearchableCodeSelect({ value, onChange, onSelect, onOpenCreateProduct, rowIdx, colIdx, onKeyDown }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchVal, setSearchVal] = useState(value || '');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [apiProducts, setApiProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);

  // Sync internal search value with prop
  useEffect(() => {
    setSearchVal(value || '');
  }, [value]);

  // Fetch options dynamically from backend API /api/products/
  useEffect(() => {
    if (!isOpen) return;
    const fetchOptions = async () => {
      setLoading(true);
      try {
        const query = searchVal.trim();
        const url = `${API_BASE}/api/products/?limit=50${query ? `&q=${encodeURIComponent(query)}` : ''}`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          const items = Array.isArray(data) ? data : (data.items || []);
          const mapped = items.map(p => {
            const availStock = p.stock_available !== undefined && p.stock_available !== null
              ? p.stock_available
              : (p.stock_on_hand !== undefined && p.stock_on_hand !== null ? p.stock_on_hand : (p.stock_level || 0));
            const onHandStock = p.stock_on_hand !== undefined && p.stock_on_hand !== null ? p.stock_on_hand : (p.stock_level || 0);
            return {
              code: p.sku,
              description: p.client_description || p.name || '',
              client_description: p.client_description || '',
              brand: p.brand || '',
              supplier: p.supplier || p.supplier_name || '',
              dimming: p.dimming_protocol || p.dimmable || 'Non-dim',
              unitCost: p.cost_price || 0,
              unitRetail: p.retail_price || p.trade_price || 0,
              stock_available: availStock,
              stockAvailable: availStock,
              stock_on_hand: onHandStock,
              stockOnHand: onHandStock,
              stockQty: availStock,
              eta: p.lead_time || '4 weeks'
            };
          });
          setApiProducts(mapped);
        }
      } catch (err) {
        console.error('Failed to fetch product code options', err);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchOptions, 250);
    return () => clearTimeout(timer);
  }, [searchVal, isOpen]);

  const filteredList = useMemo(() => {
    const list = apiProducts.length > 0 ? apiProducts : PRODUCT_CATALOG;
    const query = searchVal.toLowerCase();
    if (!query) return list;
    return list.filter(prod =>
      (prod.code || '').toLowerCase().includes(query) ||
      (prod.description || '').toLowerCase().includes(query)
    );
  }, [apiProducts, searchVal]);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIndex(0);
        e.preventDefault();
        e.stopPropagation();
      } else {
        setHighlightedIndex(prev => Math.min(filteredList.length - 1, prev + 1));
        e.preventDefault();
        e.stopPropagation();
      }
    } else if (e.key === 'ArrowUp') {
      if (isOpen) {
        setHighlightedIndex(prev => Math.max(0, prev - 1));
        e.preventDefault();
        e.stopPropagation();
      }
    } else if (e.key === 'Enter') {
      if (isOpen && highlightedIndex >= 0 && filteredList[highlightedIndex]) {
        e.preventDefault();
        e.stopPropagation();
        const selected = filteredList[highlightedIndex];
        onSelect(selected);
        setSearchVal(selected.code);
        setIsOpen(false);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      e.preventDefault();
      e.stopPropagation();
    } else {
      if (onKeyDown) {
        onKeyDown(e);
      }
    }
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', display: 'flex', alignItems: 'center' }}>
      <input
        type="text"
        className="boq-cell-input"
        style={{ fontFamily: 'monospace', fontSize: '13.5px', width: '100%', border: 'none', background: 'transparent', paddingRight: '20px' }}
        value={searchVal}
        placeholder="Type code..."
        onChange={e => {
          const val = e.target.value;
          setSearchVal(val);
          onChange(val);
          setIsOpen(true);
          setHighlightedIndex(0);
        }}
        onFocus={() => {
          setIsOpen(true);
          setHighlightedIndex(0);
        }}
        onBlur={() => {
          setTimeout(() => setIsOpen(false), 200);
        }}
        onKeyDown={handleKeyDown}
        data-row={rowIdx}
        data-col={colIdx}
        data-field="code"
      />
      <button
        type="button"
        tabIndex={-1}
        onMouseDown={(e) => {
          e.preventDefault();
          setIsOpen(prev => !prev);
          setHighlightedIndex(0);
        }}
        style={{
          position: 'absolute',
          right: '2px',
          top: '50%',
          transform: 'translateY(-50%)',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          color: 'var(--text-tertiary)',
          opacity: 0.6,
          fontSize: '10px',
          padding: '4px',
          zIndex: 5
        }}
        title="Toggle Product List"
      >
        ▼
      </button>
      {isOpen && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          backgroundColor: 'var(--bg-primary, #ffffff)',
          border: '1px solid var(--border-strong, #ccc)',
          borderRadius: '6px',
          boxShadow: '0 6px 16px rgba(0,0,0,0.18)',
          maxHeight: '280px',
          overflowY: 'auto',
          zIndex: 1000,
          textAlign: 'left'
        }}>
          {/* IN-ORDER QUICK CREATE ACTION */}
          {onOpenCreateProduct && (
            <div 
              onMouseDown={(e) => {
                e.preventDefault();
                setIsOpen(false);
                onOpenCreateProduct(searchVal.trim());
              }}
              style={{
                padding: '8px 12px',
                background: 'rgba(24, 95, 165, 0.08)',
                borderBottom: '1px solid var(--border)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                color: 'var(--text-info)',
                fontWeight: 700,
                fontSize: '12px'
              }}
            >
              <span>✨</span>
              <span>+ Create New Product {searchVal.trim() ? `"${searchVal.trim()}"` : ''}</span>
            </div>
          )}

          {loading && (
            <div style={{ padding: '8px 12px', fontSize: '11.5px', color: 'var(--text-tertiary)' }}>
              Loading matching products...
            </div>
          )}
          {!loading && filteredList.length === 0 && (
            <div style={{ padding: '12px', fontSize: '11.5px', color: 'var(--text-tertiary)', textAlign: 'center' }}>
              No catalog match for "{searchVal}". Click above to create this as a new product.
            </div>
          )}
          {!loading && filteredList.map((prod, idx) => {
            const isHighlighted = idx === highlightedIndex;
            return (
              <div
                key={prod.code + idx}
                onMouseDown={() => {
                  onSelect(prod);
                  setSearchVal(prod.code);
                  setIsOpen(false);
                }}
                onMouseEnter={() => setHighlightedIndex(idx)}
                style={{
                  padding: '8px 12px',
                  cursor: 'pointer',
                  fontSize: '12.5px',
                  backgroundColor: isHighlighted ? 'var(--bg-info, rgba(23, 100, 230, 0.15))' : 'transparent',
                  borderBottom: '1px solid var(--border)',
                  color: isHighlighted ? 'var(--text-info, #1764e6)' : 'var(--text-primary)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '10px'
                }}
              >
                <span style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>{prod.code}</span>
                <span style={{ opacity: 0.7, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '220px' }}>
                  {prod.description}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}


const formatCompactOrderId = (rawId, poNumber = null) => {
  if (poNumber && String(poNumber).trim()) {
    const poStr = String(poNumber).trim();
    if (poStr.toUpperCase().startsWith('PO') || poStr.toUpperCase().startsWith('Q-')) {
      return poStr;
    }
    return `PO #${poStr}`;
  }
  if (!rawId) return '—';
  const raw = String(rawId).trim();
  // Standard formatted codes (e.g. Q-2026-0667, Q-2026-0667-01, PO-001) stay intact
  if (/^[A-Za-z0-9]+-[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/.test(raw) && raw.length <= 18) {
    return raw;
  }
  // Slugified IDs (e.g. 'wynand-wilsenacht-architects--...')
  const cleaned = raw.replace(/[-_]+/g, ' ').trim();
  const words = cleaned.split(/\s+/);
  if (words.length >= 2) {
    const shortSlug = `${words[0]}-${words[1]}`;
    return shortSlug.length > 13 ? shortSlug.slice(0, 12) + '…' : shortSlug + '…';
  }
  if (raw.length > 14) return raw.slice(0, 13) + '…';
  return raw;
};

export default function OrdersPage() {
  const { 
    isStoreLoading, projects, setProjects, updateProject, contacts, setContacts, logAttrition, moveOrder, getModuleName, projectManagers, logActivity,
    refreshProjects, bulkDeleteOrders, bulkRelinkOrders, bulkRenameOrders 
  } = useStore();
  const { isAdmin } = useAuth();
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Bulk Selection States
  const [selectedPoNumbers, setSelectedPoNumbers] = useState(new Set());

  const toggleSelectPo = (po, e) => {
    e.stopPropagation();
    setSelectedPoNumbers(prev => {
      const next = new Set(prev);
      if (next.has(po)) {
        next.delete(po);
      } else {
        next.add(po);
      }
      return next;
    });
  };

  const toggleSelectAllPos = (ordersList) => {
    setSelectedPoNumbers(prev => {
      const allSelected = ordersList.length > 0 && ordersList.every(o => prev.has(o.id));
      const next = new Set(prev);
      if (allSelected) {
        ordersList.forEach(o => next.delete(o.id));
      } else {
        ordersList.forEach(o => next.add(o.id));
      }
      return next;
    });
  };

  const handleBulkDeleteOrders = async () => {
    if (selectedPoNumbers.size === 0) return;
    if (await window.otoConfirm(`Are you sure you want to delete the ${selectedPoNumbers.size} selected orders and all their items? This cannot be undone.`, { title: "Delete Orders", confirmText: "Delete Orders" })) {
      await bulkDeleteOrders(Array.from(selectedPoNumbers));
      setSelectedPoNumbers(new Set());
    }
  };

  const handleBulkRelinkOrders = async (targetProjectKey) => {
    if (selectedPoNumbers.size === 0 || !targetProjectKey) return;
    const targetProject = Object.values(projects).find(p => p.key === targetProjectKey);
    if (!targetProject) return;
    if (await window.otoConfirm(`Are you sure you want to shift/re-link the ${selectedPoNumbers.size} selected orders to project '${targetProject.name}'?`, { title: "Re-link Orders", confirmText: "Re-link" })) {
      await bulkRelinkOrders(Array.from(selectedPoNumbers), targetProjectKey);
      setSelectedPoNumbers(new Set());
    }
  };

  const handleBulkRenameOrders = async () => {
    if (selectedPoNumbers.size === 0) return;
    const newName = window.prompt("Enter a new Quote Name for all selected orders:");
    if (newName && newName.trim()) {
      await bulkRenameOrders(Array.from(selectedPoNumbers), newName.trim());
      setSelectedPoNumbers(new Set());
    }
  };
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebar_collapsed_orders');
    return saved !== null ? saved === 'true' : true; // Default to collapsed (full width table)
  });
  const location = useLocation();
  const navigate = useNavigate();

  // Attrition/Cancellation modal state
  const [cancelModalItem, setCancelModalItem] = useState(null); // { orderId, projectKey, clientName }
  const [lossReason, setLossReason] = useState('Price');
  const [lossNotes, setLossNotes] = useState('');

  // Technical Pack Modal State
  const [isTechPackModalOpen, setIsTechPackModalOpen] = useState(false);

  const { widths, onResizeStart } = useResizableTable('orders_boq_spreadsheet_v2', {
    qty: 60,
    oneOneCode: 100,
    subOrder: 110,
    type: 80,
    firstFix: 80,
    itemType: 90,
    code: 165,
    description: 250,
    floor: 90,
    area: 120,
    dimming: 95,
    brand: 90,
    supplier: 100,
    cost: 95,
    retail: 95,
    totalRetail: 100,
    margin: 60,
    stock: 90,
    actions: 70
  }, ['qty', 'oneOneCode', 'subOrder', 'type', 'firstFix', 'itemType', 'code', 'description', 'floor', 'area', 'dimming', 'brand', 'supplier', 'cost', 'retail', 'totalRetail', 'margin', 'stock', 'actions']);

  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedProjectKey, setSelectedProjectKey] = useState(null);

  // Listen for sidebar navigation clicks to reset to root orders ledger
  useEffect(() => {
    const handleNavReset = (e) => {
      if (e?.detail?.path === '/orders' || e?.detail?.id === 'orders') {
        setSelectedOrderId(null);
        setSelectedProjectKey(null);
      }
    };
    window.addEventListener('portal-nav-reset', handleNavReset);
    return () => window.removeEventListener('portal-nav-reset', handleNavReset);
  }, []);
  
  // Temporary state for the active order items in the spreadsheet workspace
  const [activeOrderItems, setActiveOrderItems] = useState([]);
  const [orderDiscount, setOrderDiscount] = useState(0);
  const [orderVatPercent, setOrderVatPercent] = useState(15);
  const [orderDepositPercent, setOrderDepositPercent] = useState(null);
  const [orderSupplier, setSupplier] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [orderEta, setOrderEta] = useState('');
  const [orderPaidAmount, setOrderPaidAmount] = useState(0);
  const [orderPayments, setOrderPayments] = useState([]);
  const [takeoffData, setTakeoffData] = useState({ countUpRows: [], specifications: {} });
  const [showAreaBreakdown, setShowAreaBreakdown] = useState(true);
  
  // In-Order Ad-Hoc Product Creation Modal State (for BOQ Spreadsheet)
  const [showBoqCreateProductModal, setShowBoqCreateProductModal] = useState(false);
  const [boqTargetItemId, setBoqTargetItemId] = useState(null);
  const [showSubOrderModal, setShowSubOrderModal] = useState(false);
  const [expandedMasterOrders, setExpandedMasterOrders] = useState(new Set());

  const toggleExpandMaster = (masterId, e) => {
    if (e) e.stopPropagation();
    setExpandedMasterOrders(prev => {
      const next = new Set(prev);
      if (next.has(masterId)) next.delete(masterId);
      else next.add(masterId);
      return next;
    });
  };

  const checkIsSubOrder = (ord) => {
    if (!ord) return false;
    if (typeof ord.is_sub_order === 'boolean') return ord.is_sub_order;
    if (typeof ord.isSubOrder === 'boolean') return ord.isSubOrder;
    if (ord.parent_po_number && String(ord.parent_po_number).trim() !== String(ord.id).trim()) return true;
    if (ord.parent_order_id) return true;
    return /-\d{3,}-\d{1,2}$/.test(String(ord.id || ord.po_number || '').trim());
  };
  const [swapTargetItem, setSwapTargetItem] = useState(null);
  const [scopeFilter, setScopeFilter] = useState('ALL');
  const [revisionStatusFilter, setRevisionStatusFilter] = useState('ACTIVE');
  const [boqSearchQuery, setBoqSearchQuery] = useState('');

  // Currently open order in spreadsheet workspace
  const currentOrderObj = useMemo(() => {
    if (!selectedOrderId) return {};
    return Object.values(projects || {}).flatMap(p => Array.isArray(p.orders) ? p.orders : Object.values(p.orders || {})).find(o => String(o.id) === String(selectedOrderId) || String(o.po_number || o.poNumber) === String(selectedOrderId)) || {};
  }, [projects, selectedOrderId]);

  // Sync breadcrumb subContext with Topbar
  useEffect(() => {
    if (selectedOrderId) {
      const orderName = currentOrderObj?.name || currentOrderObj?.title || selectedOrderId;
      const clientName = currentOrderObj?.client || currentOrderObj?.client_name;
      const label = clientName ? `${clientName} › ${orderName}` : orderName;
      window.dispatchEvent(new CustomEvent('portal-context-change', {
        detail: { subContext: label }
      }));
    } else {
      window.dispatchEvent(new CustomEvent('portal-context-change', {
        detail: { subContext: null }
      }));
    }
  }, [selectedOrderId, currentOrderObj]);

  const isSubOrderWorkspace = useMemo(() => {
    if (!selectedOrderId) return false;
    // 1. Explicit database boolean (highest authority)
    if (currentOrderObj && typeof currentOrderObj.is_sub_order === 'boolean') {
      if (currentOrderObj.is_sub_order === false) return false;
      if (currentOrderObj.is_sub_order === true) return true;
    }
    if (currentOrderObj && typeof currentOrderObj.isSubOrder === 'boolean') {
      if (currentOrderObj.isSubOrder === false) return false;
      if (currentOrderObj.isSubOrder === true) return true;
    }
    // 2. Parent PO check
    const parent = currentOrderObj?.parent_po_number || currentOrderObj?.parentPoNumber;
    if (parent && String(parent).trim() !== String(selectedOrderId).trim()) {
      return true;
    }
    // 3. Fallback regex: sub-order IDs strictly end with a 1-2 digit phase suffix (-01, -02) following a quote number
    // Format: e.g. Q-2026-0667-01 (master Q-2026-0667 will NEVER match)
    return /-\d{3,}-\d{1,2}$/.test(String(selectedOrderId).trim());
  }, [currentOrderObj, selectedOrderId]);

  const masterPoRef = useMemo(() => {
    if (!selectedOrderId) return null;
    const parent = currentOrderObj?.parent_po_number || currentOrderObj?.parentPoNumber;
    if (parent && String(parent).trim() !== String(selectedOrderId).trim()) {
      return String(parent).trim();
    }
    const id = String(selectedOrderId).trim();
    if (/-\d{3,}-\d{1,2}$/.test(id)) {
      return id.replace(/-\d{1,2}$/, '');
    }
    return id;
  }, [currentOrderObj, selectedOrderId]);

  const fetchCurrentOrderItems = async (orderId) => {
    const idToFetch = orderId || selectedOrderId;
    if (!idToFetch) return;
    try {
      const res = await fetch(`${API_BASE}/api/orders/${idToFetch}/items`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setActiveOrderItems(data);
        }
      }
    } catch (e) {
      console.error('Failed to reload order items:', e);
    }
  };
  const [boqCustomSku, setBoqCustomSku] = useState('');
  const [boqCustomName, setBoqCustomName] = useState('');
  const [boqCustomCategory, setBoqCustomCategory] = useState('Downlight');
  const [boqCustomSupplier, setBoqCustomSupplier] = useState('ELDC');
  const [boqCustomBrand, setBoqCustomBrand] = useState('Delta Light');
  const [boqCustomCost, setBoqCustomCost] = useState('');
  const [boqCustomRetail, setBoqCustomRetail] = useState('');
  const [isCreatingBoqProduct, setIsCreatingBoqProduct] = useState(false);

  const handleOpenBoqCreateProduct = (initialText = '', targetItemId = null) => {
    setBoqTargetItemId(targetItemId);
    setBoqCustomSku(initialText || '');
    setBoqCustomName(initialText || '');
    setBoqCustomCategory('Downlight');
    setBoqCustomSupplier(orderSupplier || 'ELDC');
    setBoqCustomBrand('Delta Light');
    setBoqCustomCost('');
    setBoqCustomRetail('');
    setShowBoqCreateProductModal(true);
  };

  const handleCreateCustomProductInBOQ = async (e) => {
    e.preventDefault();
    if (!boqCustomSku.trim() || !boqCustomName.trim()) {
      alert("Please enter both SKU and Description for the custom product.");
      return;
    }
    setIsCreatingBoqProduct(true);
    const costVal = parseFloat(boqCustomCost) || 0.0;
    const retailVal = parseFloat(boqCustomRetail) || 0.0;

    const payload = {
      sku: boqCustomSku.trim(),
      name: boqCustomName.trim(),
      category: boqCustomCategory || 'Downlight',
      brand: boqCustomBrand || 'Delta Light',
      supplier_name: boqCustomSupplier || 'ELDC',
      cost_price: costVal,
      retail_price: retailVal,
      trade_price: roundCents(retailVal * 0.9),
      stock_level: 0,
      reorder_level: 10,
      lead_time: '4-6 Weeks',
      origin: 'Import',
      palladium_status: 'PENDING_PALLADIUM',
      source_reference: selectedOrderId ? `Order #${selectedOrderId}` : 'BOQ Spreadsheet',
      created_by_name: 'Quoter (BOQ)'
    };

    try {
      const res = await fetch(`${API_BASE}/api/products/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const data = await res.json();
        const createdProd = {
          code: boqCustomSku.trim(),
          description: boqCustomName.trim(),
          brand: boqCustomBrand || '',
          supplier: boqCustomSupplier || '',
          dimming: 'Non-dim',
          unitCost: costVal,
          unitRetail: retailVal,
          stock_available: 0,
          stock_on_hand: 0,
          stockQty: 0,
          eta: '4-6 Weeks'
        };

        if (boqTargetItemId) {
          // If launched from an existing row's code input
          handleSelectProductFromCatalog(boqTargetItemId, createdProd);
        } else {
          // If launched from catalogue panel or top button, insert new row
          const newRow = {
            id: 'it-' + Date.now(),
            qty: 1,
            oneOneCode: '',
            type: '',
            itemType: 'Hardware',
            code: createdProd.code,
            description: createdProd.description,
            floor: 'Ground',
            area: 'General',
            dimming: createdProd.dimming,
            brand: createdProd.brand,
            supplier: createdProd.supplier,
            unitCost: createdProd.unitCost,
            unitRetail: createdProd.unitRetail,
            stockStatus: 'Pending ERP',
            eta: createdProd.eta,
            stock_available: 0,
            stock_on_hand: 0
          };
          setActiveOrderItems(prev => [...prev, newRow]);
        }

        setShowBoqCreateProductModal(false);
      } else {
        const err = await res.json().catch(() => ({}));
        alert(`Could not create product: ${err.detail || 'Server error'}`);
      }
    } catch (err) {
      alert(`Network error creating product: ${err.message}`);
    } finally {
      setIsCreatingBoqProduct(false);
    }
  };
  
  // Link/Unlink modal state
  const [linkModalItem, setLinkModalItem] = useState(null);
  const [linkClient, setLinkClient] = useState('');
  const [linkProjectKey, setLinkProjectKey] = useState('');

  // Union of hardcoded contacts and unique client names from database projects
  const combinedContacts = useMemo(() => {
    const projectClients = new Set();
    Object.values(projects || {}).forEach(p => {
      if (p.client && p.client.trim()) {
        projectClients.add(p.client.trim());
      }
    });

    const list = [...(contacts || [])];
    projectClients.forEach(clientName => {
      const exists = list.some(c => (c.name || '').toLowerCase() === clientName.toLowerCase());
      if (!exists) {
        list.push({
          id: `dyn-${clientName.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`,
          name: clientName,
          company: clientName,
          type: 'Private',
          email: '',
          phone: '',
          status: 'Active'
        });
      }
    });
    return list;
  }, [contacts, projects]);

  // Editable Client & Project Registration details on the order
  const [clientCompany, setClientCompany] = useState('');
  const [clientContact, setClientContact] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');

  const [projectFullName, setProjectFullName] = useState('');
  const [projectTier, setProjectTier] = useState('');
  const [projectSize, setProjectSize] = useState('');
  const [electrician, setElectrician] = useState('');
  const [electricianPhone, setElectricianPhone] = useState('');
  const [contractor, setContractor] = useState('');
  const [contractorPhone, setContractorPhone] = useState('');
  const [interiorDesigner, setInteriorDesigner] = useState('');
  const [interiorDesignerPhone, setInteriorDesignerPhone] = useState('');

  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [billingDetails, setBillingDetails] = useState('');

  const [oneOneRep, setOneOneRep] = useState('Martin Döller');
  const [pmName, setPmName] = useState('Merlyn Mittins');
  const [pmPhone, setPmPhone] = useState('083 570 7795');
  const [pmEmail, setPmEmail] = useState('merlyn.mittins@1-to-1.world');
  const [orderDate, setOrderDate] = useState('');
  const [pfNumber, setPfNumber] = useState('');
  const [pfDate, setPfDate] = useState('');
  const [fileSource, setFileSource] = useState('');
  const [projectClass, setProjectClass] = useState('');
  const [quotationSentDate, setQuotationSentDate] = useState('');
  const [division, setDivision] = useState('');
  const [quoteName, setQuoteName] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [activeItemNoteModal, setActiveItemNoteModal] = useState(null);

  // Search & Filter state for the ledger list
  // Custom Table View Options (Density & Column Toggles)
  const [tableDensity, setTableDensity] = useState(() => {
    return localStorage.getItem('orders_table_density') || 'comfortable';
  });
  const [visibleColumns, setVisibleColumns] = useState(() => {
    try {
      const saved = localStorage.getItem('orders_visible_columns');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const handleToggleColumn = (colId, isVisible) => {
    setVisibleColumns(prev => {
      const updated = { ...prev, [colId]: isVisible };
      localStorage.setItem('orders_visible_columns', JSON.stringify(updated));
      return updated;
    });
  };

  const handleChangeDensity = (newDensity) => {
    setTableDensity(newDensity);
    localStorage.setItem('orders_table_density', newDensity);
  };

  const ORDERS_TABLE_COLUMNS = useMemo(() => [
    { id: 'id', label: 'Order ID', locked: true },
    { id: 'quote_name', label: 'Order Name', locked: true },
    { id: 'project', label: 'Linked Project' },
    { id: 'client', label: 'Client' },
    { id: 'pm', label: 'Project Manager' },
    { id: 'margin', label: 'Order Margin' },
    { id: 'value', label: 'Order Value' },
    { id: 'paid', label: 'Amount Paid' },
    { id: 'outstanding', label: 'Balance Outstanding' },
    { id: 'status', label: 'Order Status' },
    { id: 'paymentStatus', label: 'Payment Status' }
  ], []);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const [filterStatus, setFilterStatus] = useState('All');
  const [projectFilterKey, setProjectFilterKey] = useState('All');
  const [includeLeadDrafts, setIncludeLeadDrafts] = useState(false);
  const [clientFilter, setClientFilter] = useState('All');
  const [pmFilter, setPmFilter] = useState('All');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('All');

  // Sorting States
  const [sortField, setSortField] = useState('id');
  const [sortDirection, setSortDirection] = useState('desc'); // 'asc' | 'desc'

  const [datePreset, setDatePreset] = useState('All Time');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const applyPreset = (preset) => {
    setDatePreset(preset);
    const today = new Date();
    if (preset === 'All Time') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'Last Week') {
      const past = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      setStartDate(past.toISOString().split('T')[0]);
      setEndDate(today.toISOString().split('T')[0]);
    } else if (preset === 'Last 30 Days') {
      const past = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
      setStartDate(past.toISOString().split('T')[0]);
      setEndDate(today.toISOString().split('T')[0]);
    } else if (preset === 'Financial Year') {
      const currentYear = today.getFullYear();
      const march1 = new Date(currentYear, 2, 1);
      if (today < march1) {
        setStartDate(`${currentYear - 1}-03-01`);
        const isLeap = (currentYear % 4 === 0 && currentYear % 100 !== 0) || (currentYear % 400 === 0);
        setEndDate(`${currentYear}-02-${isLeap ? '29' : '28'}`);
      } else {
        const nextYear = currentYear + 1;
        const isLeap = (nextYear % 4 === 0 && nextYear % 100 !== 0) || (nextYear % 400 === 0);
        setStartDate(`${currentYear}-03-01`);
        setEndDate(`${nextYear}-02-${isLeap ? '29' : '28'}`);
      }
    }
  };

  // Workspace View State (BOQ Spreadsheet vs Document Generator)
  const [workspaceSubTab, setWorkspaceSubTab] = useState('pr'); // 'pr' | 'takeoff' | 'boq' | 'doc_gen' | 'files' | 'operations' | 'audits'
  const [showVoidedLogisticsDocs, setShowVoidedLogisticsDocs] = useState(false);
  const [creditsSectionOpen, setCreditsSectionOpen] = useState(true);
  const [interactiveCreditsOpen, setInteractiveCreditsOpen] = useState(true);
  const [showAddCreditModal, setShowAddCreditModal] = useState(false);
  const [selectedItemToCredit, setSelectedItemToCredit] = useState('');
  const [qtyToCredit, setQtyToCredit] = useState(1);
  const [creditSourceType, setCreditSourceType] = useState('existing'); // 'existing' | 'custom'
  const [customCreditForm, setCustomCreditForm] = useState({
    code: '',
    description: '',
    brand: '',
    supplier: '',
    floor: '',
    area: '',
    dimming: 'Non-dim',
    unitCost: 0,
    unitRetail: 0,
    qty: 1
  });
  const [selectedDocType, setSelectedDocType] = useState('quote'); // 'quote' | 'boq_doc' | 'invoice' | 'schedule' | 'statement'
  const [checkedDocTypes, setCheckedDocTypes] = useState(['quote']);
  const [docViewMode, setDocViewMode] = useState('sheet'); // 'sheet' | 'pdf'
  const [operationsSubSection, setOperationsSubSection] = useState('all'); // 'all' | 'payments' | 'purchasing' | 'invoices' | 'logistics' | 'credits'
  const [showRegForm, setShowRegForm] = useState(true);
  
  // Product Catalogue Tab & Filter States
  const [sidePanelTab, setSidePanelTab] = useState('breakdown'); // 'breakdown' | 'catalog'
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('All');
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [selectedCatalogProduct, setSelectedCatalogProduct] = useState(null);

  // Fetch products dynamically when catalogue search or category changes
  useEffect(() => {
    if (sidePanelTab !== 'catalog') return;
    
    const fetchCatalogProducts = async () => {
      setCatalogLoading(true);
      try {
        const queryParams = [];
        if (catalogSearch.trim()) {
          queryParams.push(`q=${encodeURIComponent(catalogSearch.trim())}`);
        }
        if (catalogCategory && catalogCategory !== 'All') {
          queryParams.push(`category=${encodeURIComponent(catalogCategory)}`);
        }
        const urlStr = `${API_BASE}/api/products/${queryParams.length ? '?' + queryParams.join('&') : ''}`;
        const res = await fetch(urlStr);
        if (res.ok) {
          const data = await res.json();
          const itemsList = Array.isArray(data) ? data : (data.items || []);
          setCatalogProducts(itemsList);
        }
      } catch (err) {
        console.error("Failed to load catalog products", err);
      } finally {
        setCatalogLoading(false);
      }
    };

    const timer = setTimeout(() => {
      fetchCatalogProducts();
    }, 300);

    return () => clearTimeout(timer);
  }, [sidePanelTab, catalogSearch, catalogCategory]);

  const activeDocType = workspaceSubTab === 'boq' ? 'quote' : selectedDocType;
  const [customTerms, setCustomTerms] = useState('Payment: 70% deposit to initiate order, remaining balance prior to delivery/dispatch. Validity: 30 days from date of issue.');

  // Pricing consistency assistant modal state
  const [pendingPriceEdit, setPendingPriceEdit] = useState(null); // { itemId, field, value, code }

  const [exportingDocx, setExportingDocx] = useState(false);
  const [exportingXlsx, setExportingXlsx] = useState(false);
  const [activeEngineMode, setActiveEngineMode] = useState('word');
  const [liveCustomDocs, setLiveCustomDocs] = useState({});

  useEffect(() => {
    fetch(`${API_BASE}/admin/configs/MASTER_TEMPLATE_ORDER`)
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data && data.config_json && data.config_json.templates) {
          setLiveCustomDocs(data.config_json.templates);
        } else {
          fetch(`${API_BASE}/admin/configs/CUSTOM_DOC_TYPES`)
            .then(res => res.ok ? res.json() : null)
            .then(legacy => {
              if (legacy && legacy.config_json) setLiveCustomDocs(legacy.config_json);
            }).catch(() => {});
        }
      })
      .catch(err => console.error("Error loading master template order in Orders:", err));
  }, []);

  // Dynamically fetch the selected document's active template engine mode configuration
  useEffect(() => {
    const fetchActiveEngineMode = async () => {
      let docType = activeDocType === 'boq_doc' ? 'BOQ' : activeDocType.toUpperCase();
      try {
        const res = await fetch(`${API_BASE}/admin/configs/${docType}`);
        if (res.ok) {
          const data = await res.json();
          if (data.config_json && data.config_json.engine_mode) {
            setActiveEngineMode(data.config_json.engine_mode);
          } else {
            setActiveEngineMode('excel');
          }
        } else {
          setActiveEngineMode('excel');
        }
      } catch (err) {
        console.error("Error fetching active template engine mode:", err);
      }
    };
    fetchActiveEngineMode();
  }, [activeDocType]);


  const handleDownloadXlsxTemplate = async () => {
    let docType = activeDocType === 'boq_doc' ? 'BOQ' : activeDocType.toUpperCase();
    try {
      const res = await fetch(`${API_BASE}/admin/templates/${docType}/xlsx/download`);
      if (!res.ok) throw new Error("Failed to download Excel template.");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${docType.toLowerCase()}_template.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (err) {
      alert(`Error downloading Excel template: ${err.message}`);
    }
  };

  const handleUploadXlsxTemplate = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      alert("Only .xlsx files are allowed.");
      return;
    }
    let docType = activeDocType === 'boq_doc' ? 'BOQ' : activeDocType.toUpperCase();
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API_BASE}/admin/templates/${docType}/xlsx/upload`, {
        method: 'POST',
        body: formData
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Upload failed.");
      }
      alert("Excel template uploaded successfully!");
    } catch (err) {
      alert(`Error uploading Excel template: ${err.message}`);
    }
  };

  const buildOrderDocumentTokens = () => {
    const isZeroSupply = (it) => (it.supplyStatus || it.supply_status || '1TO1') !== '1TO1';
    const totalCost = activeOrderItems.reduce((s, item) => s + (isZeroSupply(item) ? 0 : ((Number(item.qty) || 0) * (Number(item.unitCost || item.unit_cost) || 0))), 0);
    const totalRetail = activeOrderItems.reduce((s, item) => s + (isZeroSupply(item) ? 0 : ((Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0))), 0);
    const discountedRetail = Math.max(0, totalRetail * (1 - (Number(orderDiscount) || 0) / 100));
    const effectiveVatPercent = orderVatPercent !== null && orderVatPercent !== undefined ? Number(orderVatPercent) : 15;
    const vatAmount = discountedRetail * (effectiveVatPercent / 100);
    const finalTotalInclVat = discountedRetail + vatAmount;

    const finalItems = activeOrderItems.map((item, idx) => {
      const isSpacer = !!(item.isSpacer || item.type === 'SPACER');
      const supplyStatus = item.supplyStatus || item.supply_status || '1TO1';
      const supplyNote = (item.supplyNote || item.supply_note || '').trim();
      const isTbc = !isSpacer && supplyStatus === 'TBC';
      const isByOthers = !isSpacer && ['BY_INTERIOR_DESIGNER', 'BY_CLIENT', 'BY_OTHERS'].includes(supplyStatus);
      const byOthersLabel = supplyStatus === 'BY_INTERIOR_DESIGNER'
        ? 'By Interior Designer'
        : (supplyStatus === 'BY_CLIENT' ? 'By Client' : (supplyNote || 'By Others'));

      const rawCode = (item.code || item.oneOneCode || item.one_one_code || '').trim();
      const rawDesc = (item.description || item.client_description || item.clientDescription || '').trim();
      const isUnconfirmed = !isSpacer && !isTbc && !isByOthers && (!rawCode || rawDesc.toLowerCase().includes('unassigned'));

      const displayCode = isSpacer
        ? ''
        : (isTbc
            ? (rawCode || 'TBC')
            : (isByOthers
                ? (rawCode || byOthersLabel)
                : (isUnconfirmed ? 'To be confirmed' : (item.oneOneCode || item.one_one_code || item.code || ''))));

      const baseDesc = rawDesc || (isTbc ? 'To Be Confirmed' : (isByOthers ? byOthersLabel : ''));
      const statusSuffix = isTbc ? ' [TBC]' : (isByOthers ? ` [${byOthersLabel}]` : '');
      const displayDesc = isSpacer
        ? ''
        : (isUnconfirmed
            ? 'To be confirmed'
            : (statusSuffix && !baseDesc.includes(statusSuffix.trim()) ? `${baseDesc}${statusSuffix}` : baseDesc));

      const displayRetail = isSpacer
        ? ''
        : ((isTbc || isByOthers)
            ? 'R 0.00'
            : (isUnconfirmed ? 'To be confirmed' : `R ${formatNum2((Number(item.unitRetail || item.unit_retail) || 0))}`));
      const displayTotalRetail = isSpacer
        ? ''
        : ((isTbc || isByOthers)
            ? 'R 0.00'
            : (isUnconfirmed ? 'To be confirmed' : `R ${formatNum2(((Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0)))}`));
      const displayEta = isSpacer
        ? ''
        : (isTbc
            ? 'TBC'
            : (isByOthers
                ? byOthersLabel
                : (isUnconfirmed ? 'To be confirmed' : (item.eta || '4 weeks'))));

      return {
        index: (idx + 1).toString(),
        isSpacer,
        supplyStatus,
        supplyNote,
        code: displayCode,
        oneOneCode: displayCode,
        type: item.type || '',
        description: displayDesc,
        clientDescription: displayDesc,
        client_description: displayDesc,
        qty: isSpacer ? '' : (item.qty || 0).toString(),
        brand: isUnconfirmed ? '' : (item.brand || ''),
        retail: displayRetail,
        totalRetail: displayTotalRetail,
        floor: item.floor || '',
        area: item.area || '',
        dimming: (isTbc || isByOthers) ? (isTbc ? 'TBC' : byOthersLabel) : (isUnconfirmed ? 'To be confirmed' : (item.dimming || 'Non-dim')),
        stockStatus: isTbc ? 'TBC' : (isByOthers ? byOthersLabel : (isUnconfirmed ? 'To be confirmed' : (item.stockStatus || item.stock_status || 'In Stock'))),
        eta: displayEta,
      image_url: item.image_url || item.imageUrl || item.image || item.Image || item.photo || '',
      imageUrl: item.image_url || item.imageUrl || item.image || item.Image || item.photo || '',
      image: item.image_url || item.imageUrl || item.image || item.Image || item.photo || '',
      technical_image: item.technical_image || item.technical_image_url || item.technicalImageUrl || item.tech_image || '',
      technical_image_url: item.technical_image || item.technical_image_url || item.technicalImageUrl || item.tech_image || '',
      technicalImageUrl: item.technical_image || item.technical_image_url || item.technicalImageUrl || item.tech_image || '',
      driver_information: item.driver_information || item.driver_spec || item.driverInformation || item.driver || '',
      driverInformation: item.driver_information || item.driver_spec || item.driverInformation || item.driver || '',
      qr_code: item.qr_code || item.qr || item.qr_link || '',
      qr_code_link: item.qr_code_link || item.qr_link || item.qr || '',
      QR_CODE: item.qr_code || item.qr || item.qr_link || '',
      QR_CODE_LINK: item.qr_code_link || item.qr_link || item.qr || ''
      };
    });

    // Resolve Representative & PM Info
    const resolvedRep = oneOneRep || pmName || 'Martin Döller';
    const matchedRepInfo = (projectManagers || []).find(pm => {
      if (!pm || !pm.name) return false;
      const pmLower = pm.name.toLowerCase();
      const repLower = resolvedRep.toLowerCase();
      return pmLower === repLower || pmLower.includes(repLower) || repLower.includes(pmLower);
    });

    const repPhone = pmPhone || (matchedRepInfo ? matchedRepInfo.phone : '078 452 5643');
    const repEmail = pmEmail || (matchedRepInfo ? matchedRepInfo.email : `${resolvedRep.toLowerCase().replace(/\s+/g, '.')}@1-to-1.world`);

    // Dynamic Deposit calculations:
    // Default is 70%, but if total gross value is under R10,000 it is 100%
    const defaultDepositRate = (finalTotalInclVat < 10000 && finalTotalInclVat > 0) ? 100 : 70;
    const effectiveDepositPercent = orderDepositPercent !== null && orderDepositPercent !== undefined 
      ? Number(orderDepositPercent) 
      : defaultDepositRate;

    const depositVal = finalTotalInclVat * (effectiveDepositPercent / 100);
    const balanceVal = Math.max(0, finalTotalInclVat - depositVal);
    const depositFormatted = `R ${formatNum2(depositVal)}`;
    const balanceFormatted = `R ${formatNum2(balanceVal)}`;
    const depositFormatted50 = `R ${formatNum2((finalTotalInclVat * 0.50))}`;
    const depositFormatted70 = `R ${formatNum2((finalTotalInclVat * 0.70))}`;
    const depositFormatted100 = `R ${formatNum2((finalTotalInclVat * 1.00))}`;

    const currentOrderObj = Object.values(projects || {}).flatMap(p => Array.isArray(p.orders) ? p.orders : Object.values(p.orders || {})).find(o => String(o.id) === String(selectedOrderId) || String(o.po_number || o.poNumber) === String(selectedOrderId)) || {};
    const effectivePaidFromOrder = Number(currentOrderObj.paid) || 0;
    const effectivePaymentsFromOrder = Array.isArray(currentOrderObj.payments) ? currentOrderObj.payments : [];

    const activePaymentsList = (orderPayments && orderPayments.length > 0)
      ? orderPayments
      : (effectivePaymentsFromOrder.length > 0 ? effectivePaymentsFromOrder : []);
    const paidSum = activePaymentsList.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const totalPaidNum = paidSum > 0 
      ? paidSum 
      : (Number(orderPaidAmount) > 0 ? Number(orderPaidAmount) : effectivePaidFromOrder);
    const balanceOutstandingNum = Math.max(0, finalTotalInclVat - totalPaidNum);

    return {
      PROJECT_NAME: projectFullName || 'Private Client Project',
      CLIENT_NAME: clientContact || clientCompany || 'Client Name',
      DATE: orderDate || new Date().toLocaleDateString('en-GB'),
      DOCUMENT_NUMBER: selectedOrderId || 'Q-2026-XXX',
      ORDER_NUMBER: selectedOrderId || 'Q-2026-XXX',
      ORDER_NAME: quoteName || selectedOrderId || '',
      QUOTE_NAME: quoteName || '',
      DOC_TYPE: 'ORDER',
      ORDER_STATUS: orderStatus || 'Draft',
      
      CLIENT_COMPANY: clientCompany || 'Private Client',
      CLIENT_CONTACT_PERSON: clientContact || clientCompany || 'Client Name',
      CLIENT_EMAIL: clientEmail || '',
      CLIENT_PHONE: clientPhone || '',
      CLIENT_VAT: '',
      DELIVERY_ADDRESS: deliveryAddress || '',
      DELIVERY_DETAILS: deliveryAddress || '',
      BILLING_DETAILS: billingDetails || '',
      
      ONEONE_REP: resolvedRep,
      ONEONE_REP_PHONE: repPhone,
      ONEONE_REP_EMAIL: repEmail,
      REP_NAME: resolvedRep,
      REP_PHONE: repPhone,
      REP_EMAIL: repEmail,
      
      PM_NAME: pmName || resolvedRep,
      PM_EMAIL: repEmail,
      PM_PHONE: repPhone,
      PM_PPHONE: repPhone,
      PROJECT_PM: pmName || resolvedRep,
      PROJECT_SIZE: projectSize || '—',
      PROJECT_TIER: projectTier || 'Signature',
      
      SUBTOTAL: `R ${formatNum2(totalRetail)}`,
      DISCOUNT: `R ${formatNum2((totalRetail - discountedRetail))}`,
      DISCOUNT_AMOUNT: `R ${formatNum2((totalRetail - discountedRetail))}`,
      DISCOUNT_PERCENT: `${orderDiscount || 0}%`,
      DISCOUNT_PERCENTAGE: `${orderDiscount || 0}%`,
      orderDiscount: Number(orderDiscount) || 0,
      VAT_PERCENT: `${effectiveVatPercent}%`,
      VAT_PERCENTAGE: `${effectiveVatPercent}%`,
      VAT_RATE: `${effectiveVatPercent}%`,
      VAT_RATE_NUM: effectiveVatPercent,
      VAT_AMOUNT: `R ${formatNum2(vatAmount)}`,
      VAT_VALUE: `R ${formatNum2(vatAmount)}`,
      VAT: `R ${formatNum2(vatAmount)}`,
      VAT_TOTAL: `R ${formatNum2(vatAmount)}`,
      VAT_AMOUNT_NUM: vatAmount,
      SUBTOTAL_EXCL_VAT: `R ${formatNum2(discountedRetail)}`,
      TOTAL_INCL_VAT: `R ${formatNum2(finalTotalInclVat)}`,
      TOTAL_RETAIL: `R ${formatNum2(finalTotalInclVat)}`,
      TOTAL_COST: `R ${formatNum2(totalCost)}`,
      MARGIN_PERCENT: totalRetail > 0 ? `${Math.round(((totalRetail - totalCost) / totalRetail) * 100)}%` : '0%',
      
      DEPOSIT: depositFormatted,
      DEPOSIT_AMOUNT: depositFormatted,
      DEPOSIT_REQUIRED: depositFormatted,
      DEPOSIT_VALUE: depositFormatted,
      DEPOSIT_PERCENT: `${effectiveDepositPercent}%`,
      DEPOSIT_PERCENTAGE: `${effectiveDepositPercent}%`,
      DEPOSIT_RATE: `${effectiveDepositPercent}%`,
      DEPOSIT_50: depositFormatted50,
      DEPOSIT_70: depositFormatted70,
      DEPOSIT_100: depositFormatted100,
      
      BALANCE: balanceFormatted,
      BALANCE_DUE: balanceFormatted,
      BALANCE_OUTSTANDING: `R ${formatNum2(balanceOutstandingNum)}`,
      OUTSTANDING: `R ${formatNum2(balanceOutstandingNum)}`,
      OUTSTANDING_BALANCE: `R ${formatNum2(balanceOutstandingNum)}`,
      BALANCE_REMAINING: `R ${formatNum2(balanceOutstandingNum)}`,

      TOTAL_PAID: `R ${formatNum2(totalPaidNum)}`,
      PAID: `R ${formatNum2(totalPaidNum)}`,
      AMOUNT_PAID: `R ${formatNum2(totalPaidNum)}`,
      VALUE_PAID: `R ${formatNum2(totalPaidNum)}`,
      TOTAL_AMOUNT_PAID: `R ${formatNum2(totalPaidNum)}`,
      
      items: finalItems,
      payments: activePaymentsList.map((p, idx) => ({
        index: (idx + 1).toString(),
        date: p.date ? (typeof p.date === 'string' && p.date.includes('T') ? p.date.split('T')[0] : p.date) : '',
        reference: p.receipt_no || p.receiptNo || p.reference || p.notes || (p.id ? `Receipt #${p.id}` : `Payment #${idx + 1}`),
        amount: `R ${formatNum2((Number(p.amount) || 0))}`
      })),
      floors: (() => {
        const floorMap = {};
        finalItems.forEach(item => {
          if (item.isSpacer || item.type === 'SPACER') return;
          const fName = item.floor || 'Unspecified';
          const aName = item.area || 'Unspecified';
          if (!floorMap[fName]) {
            floorMap[fName] = { name: fName, areas: {} };
          }
          if (!floorMap[fName].areas[aName]) {
            floorMap[fName].areas[aName] = { name: aName, items: [] };
          }
          floorMap[fName].areas[aName].items.push(item);
        });
        return Object.values(floorMap).map(f => ({
          name: f.name,
          areas: Object.values(f.areas)
        }));
      })()
    };
  };

  const handleExportXlsxTemplate = async () => {
    let docType = activeDocType === 'boq_doc' ? 'BOQ' : activeDocType.toUpperCase();
    setExportingXlsx(true);
    if (logActivity) {
      logActivity('document_export', `Exported ${docType} Excel-rendered PDF for order ${selectedOrderId}`);
    }
    try {
      const tokens = buildOrderDocumentTokens();

      let res;
      let targetDocTypes = checkedDocTypes.length > 0 
        ? checkedDocTypes.map(d => d === 'boq_doc' ? 'BOQ' : d === 'quote' ? 'QUOTATION' : d.toUpperCase())
        : [docType];

      if (targetDocTypes.length > 1) {
        res = await fetch(`${API_BASE}/admin/generate-batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            doc_types: targetDocTypes,
            data: tokens
          })
        });
      } else {
        const singleDoc = targetDocTypes[0] || docType;
        res = await fetch(`${API_BASE}/admin/generate/${singleDoc}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(tokens)
        });
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Failed to generate document from Excel template.');
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = targetDocTypes.length > 1 ? `Combined_Documents_${selectedOrderId}.pdf` : `${targetDocTypes[0].toLowerCase()}_${selectedOrderId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (err) {
      console.error(err);
      alert(`Error generating spreadsheet PDF: ${err.message}`);
    } finally {
      setExportingXlsx(false);
    }
  };

  const handleDownloadExcelFile = async () => {
    let docType = activeDocType === 'boq_doc' ? 'BOQ' : activeDocType.toUpperCase();
    setExportingXlsx(true);
    if (logActivity) {
      logActivity('document_export', `Exported ${docType} Excel file for order ${selectedOrderId}`);
    }
    try {
      const tokens = buildOrderDocumentTokens();

      const res = await fetch(`${API_BASE}/admin/generate/${docType}?format=xlsx`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tokens)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Failed to generate Excel spreadsheet.');
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${docType.toLowerCase()}_${selectedOrderId}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (err) {
      console.error(err);
      alert(`Error generating Excel spreadsheet: ${err.message}`);
    } finally {
      setExportingXlsx(false);
    }
  };

  const [livePreviewUrl, setLivePreviewUrl] = useState(null);
  const [loadingLivePreview, setLoadingLivePreview] = useState(false);
  const [previewPage, setPreviewPage] = useState(1);
  const showIframe = !!livePreviewUrl;

  // Helper to roll up items for the summarized Quotation
  const groupItemsForQuotation = (items) => {
    const grouped = {};
    (items || []).forEach(item => {
      if (item.isSpacer || item.type === 'SPACER') return;
      const supplyStatus = item.supplyStatus || item.supply_status || '1TO1';
      const isZero = supplyStatus !== '1TO1';
      const byLabel = supplyStatus === 'TBC'
        ? 'TBC'
        : (supplyStatus === 'BY_INTERIOR_DESIGNER'
            ? 'By Interior Designer'
            : (supplyStatus === 'BY_CLIENT' ? 'By Client' : (item.supplyNote || item.supply_note || 'By Others')));
      const unitRet = isZero ? 0 : (Number(item.unitRetail) || 0);
      const key = `${item.code || item.description || 'Custom'}_${unitRet}_${supplyStatus}`;
      if (!grouped[key]) {
        const desc = item.description || (isZero ? byLabel : '');
        grouped[key] = {
          code: item.code || (isZero ? byLabel : ''),
          description: isZero && !desc.includes(byLabel) ? `${desc} [${byLabel}]`.trim() : desc,
          qty: 0,
          unitRetail: unitRet,
          totalRetail: 0,
          brand: item.brand || '',
          eta: isZero ? byLabel : (item.eta || '4 weeks')
        };
      }
      const q = Number(item.qty) || 0;
      grouped[key].qty += q;
      grouped[key].totalRetail += (q * unitRet);
    });
    return Object.values(grouped).map(g => ({
      ...g,
      qty: g.qty.toString(),
      retail: `R ${formatNum2(g.unitRetail)}`,
      totalRetail: `R ${formatNum2(g.totalRetail)}`
    }));
  };

  const triggerLivePreviewCompile = async (targetTab, pageNum = 1) => {
    if (!selectedOrderId) {
      setLivePreviewUrl(null);
      return;
    }
    let docType = '';
    if (targetTab === 'quote') {
      docType = 'QUOTATION';
    } else if (targetTab === 'boq_doc') {
      docType = 'BOQ';
    } else if (targetTab === 'schedule') {
      docType = 'SCHEDULE';
    } else if (targetTab === 'deposit_invoice') {
      docType = 'DEPOSIT_INVOICE';
    } else if (targetTab === 'balance_invoice') {
      docType = 'BALANCE_INVOICE';
    } else if (targetTab === 'tax_invoice') {
      docType = 'TAX_INVOICE';
    } else if (targetTab === 'statement') {
      docType = 'PROGRESS_STATEMENT';
    } else if (targetTab) {
      docType = targetTab.toUpperCase();
    } else {
      setLivePreviewUrl(null);
      return;
    }

    setLoadingLivePreview(true);
    if (logActivity) {
      logActivity('document_generation', `Initiated preview compile of ${docType} for order ${selectedOrderId}`);
    }
    try {
      const tokens = buildOrderDocumentTokens();

      const res = await fetch(`${API_BASE}/admin/generate/${docType}?page=${pageNum}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tokens)
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(`Preview compilation failed: ${errorData.detail || 'Status ' + res.status} ${errorData.trace || ''}`);
      }

      const blob = await res.blob();
      if (livePreviewUrl) {
        window.URL.revokeObjectURL(livePreviewUrl);
      }
      const url = window.URL.createObjectURL(blob);
      setLivePreviewUrl(url);
    } catch (err) {
      console.error("Failed to compile preview:", err);
      alert(`Preview compile error: ${err.message}`);
    } finally {
      setLoadingLivePreview(false);
    }
  };

  useEffect(() => {
    setPreviewPage(1);
  }, [workspaceSubTab, selectedDocType, selectedOrderId, activeOrderItems.length]);

  useEffect(() => {
    if (workspaceSubTab === 'doc_gen' && docViewMode === 'pdf' && selectedDocType) {
      triggerLivePreviewCompile(selectedDocType, previewPage);
    } else if (workspaceSubTab !== 'doc_gen') {
      setLivePreviewUrl(null);
    }
  }, [workspaceSubTab, docViewMode, selectedDocType, selectedOrderId, activeOrderItems.length, previewPage]);

  const handleExportDocxTemplate = async () => {
    let docType = '';
    if (activeDocType === 'quote') {
      docType = 'QUOTATION';
    } else if (activeDocType === 'boq_doc') {
      docType = 'BOQ';
    } else if (activeDocType === 'schedule') {
      docType = 'SCHEDULE';
    } else if (activeDocType === 'deposit_invoice') {
      docType = 'DEPOSIT_INVOICE';
    } else if (activeDocType === 'balance_invoice') {
      docType = 'BALANCE_INVOICE';
    } else if (activeDocType === 'tax_invoice') {
      docType = 'TAX_INVOICE';
    } else if (activeDocType === 'statement') {
      docType = 'PROGRESS_STATEMENT';
    } else if (activeDocType) {
      docType = activeDocType.toUpperCase();
    } else {
      alert(`${activeDocType} is not supported.`);
      return;
    }

    setExportingDocx(true);
    if (logActivity) {
      logActivity('document_export', `Exported ${docType} PDF for order ${selectedOrderId}`);
    }
    try {
      const tokens = buildOrderDocumentTokens();

      const res = await fetch(`${API_BASE}/admin/generate/${docType}?is_save_action=false`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tokens)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Failed to generate document from Word template.');
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${docType.toLowerCase()}_${selectedOrderId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (err) {
      console.error(err);
      alert(`Error generating document: ${err.message}`);
    } finally {
      setExportingDocx(false);
    }
  };

  // Modal creation state
  const [showCreatePoModal, setShowCreatePoModal] = useState(false);
  const [isSubmittingPo, setIsSubmittingPo] = useState(false);
  const [newPoForm, setNewPoForm] = useState({
    projectKey: 'upper',
    supplier: 'Molecule Dist.',
    status: 'Pending',
    eta: 'TBD',
    quote_name: 'General Spec'
  });
  const [poProjectSearch, setPoProjectSearch] = useState("");
  const [linkProjectSearch, setLinkProjectSearch] = useState("");

  // Aggregate all orders/quotations from all projects in the store (Memoized to prevent recomputing on keystrokes)
  const allOrders = useMemo(() => {
    return Object.values(projects).flatMap(p => 
      (p.orders || []).map(o => {
        // Calculate progress percentages dynamically
        let totalQtyForProc = 0;
        let totalProcQty = 0;
        let totalQtyForInv = 0;
        let totalInvQty = 0;
        let totalQtyForDel = 0;
        let totalDelQty = 0;

        const itemsList = o.itemsList || [];
        const orderCreditNotes = (o.creditNotes && o.creditNotes.length > 0)
          ? o.creditNotes
          : (o.clientInvoices || []).filter(cinv => cinv.is_credit || String(cinv.id).toUpperCase().startsWith('CN-') || String(cinv.id).toUpperCase().startsWith('CR-'));

        itemsList.filter(item => !item.is_credit && !item.isCredit).forEach(item => {
          const q = Number(item.qty) || 0;
          const isService = (item.itemType || item.item_type) === 'Service';
          
          // Simple mock defaults to calculate progress
          const invoiced = item.invoiceQty !== undefined ? item.invoiceQty : 0;

          // Credit notes with WILL_NOT_REINVOICE settle the item's billing obligation
          const itemCode = (item.code || '').trim().toUpperCase();
          const itemOneOne = (item.oneOneCode || '').trim().toUpperCase();
          const creditedSettledQty = orderCreditNotes
            .filter(cn => cn.re_invoice_intent !== 'WILL_REINVOICE')
            .flatMap(cn => cn.items || [])
            .filter(it => {
              const c = (it.code || '').trim().toUpperCase();
              return c && (c === itemCode || (itemOneOne && c === itemOneOne));
            })
            .reduce((sum, it) => sum + Math.abs(Number(it.qtyAction || it.qty || 0)), 0);

          const effectiveInvoiced = Math.min(q, (Number(invoiced) || 0) + creditedSettledQty);

          if (isService) {
            totalQtyForInv += q;
            totalInvQty += effectiveInvoiced;
            return;
          }

          totalQtyForProc += q;
          totalQtyForInv += q;
          totalQtyForDel += q;

          const received = item.receivedQty !== undefined ? item.receivedQty : 0;
          const delivered = item.deliveryQty !== undefined ? item.deliveryQty : 0;
          const stockStatus = item.stockStatus !== undefined ? item.stockStatus : '';
          const stockOnHand = item.stockOnHand !== undefined ? item.stockOnHand : (item.stock_on_hand !== undefined ? item.stock_on_hand : 0);

          const effectiveProc = stockStatus === 'All Stock on Hand' 
            ? q 
            : stockStatus === 'Partial Stock on Hand'
              ? Math.min(q, (Number(received) || 0) + (Number(stockOnHand) || 0))
              : (Number(received) || 0);

          totalProcQty += effectiveProc;
          totalInvQty += effectiveInvoiced;
          totalDelQty += Number(delivered) || 0;
        });

        let procPct = o.procPct !== undefined ? Number(o.procPct) : null;
        let invPct = o.invPct !== undefined ? Number(o.invPct) : null;
        let delPct = o.delPct !== undefined ? Number(o.delPct) : null;

        if (procPct === null || invPct === null || delPct === null) {
          procPct = totalQtyForProc > 0 ? Math.round((totalProcQty / totalQtyForProc) * 100) : 100;
          invPct = totalQtyForInv > 0 ? Math.round((totalInvQty / totalQtyForInv) * 100) : 0;
          delPct = totalQtyForDel > 0 ? Math.round((totalDelQty / totalQtyForDel) * 100) : 100;
        }

        // Standalone Payment Status calculation
        const totalPaidVal = Number(o.paid) || 0;
        const totalRetailVal = Number(o.value) || 0;
        const valueInclVat = totalRetailVal * 1.15;
        let paymentStatus = 'Unpaid';
        if (totalPaidVal > 0) {
          if (totalPaidVal >= valueInclVat - 1) { // 1 ZAR tolerance for rounding
            paymentStatus = 'Fully Paid';
          } else {
            paymentStatus = 'Partially Paid';
          }
        }

        // Dynamic Overhanging Order Status computation
        let computedStatus = o.status; 
        if (o.status !== 'Draft') {
          const isFullyPaid = paymentStatus === 'Fully Paid';
          if (totalPaidVal === 0 && procPct === 0 && delPct === 0) {
            computedStatus = 'Pending';
          } else if (procPct === 100 && invPct === 100 && delPct === 100 && isFullyPaid) {
            computedStatus = 'Complete';
          } else {
            computedStatus = 'Ongoing';
          }
        }

        const effectiveClient = (o.clientCompany || o.client_company || o.clientContact || o.client_contact || o.client || o.client_name || p.client || '').trim();
        return {
          ...o,
          projectKey: p.key,
          projectName: o.projectFullName || o.project_full_name || p.name,
          projectClient: effectiveClient || p.client,
          client: effectiveClient || p.client,
          clientCompany: o.clientCompany !== undefined ? o.clientCompany : (o.client_company !== undefined ? o.client_company : ''),
          clientContact: o.clientContact !== undefined ? o.clientContact : (o.client_contact !== undefined ? o.client_contact : ''),
          projectPm: o.pmName || o.pm_name || p.pm || p.pmName || '',
          paymentStatus,
          status: computedStatus
        };
      })
    );
  }, [projects]);

  // Memoized unique dropdown lists for instant O(1) filter rendering
  const projectOptions = useMemo(() => {
    const list = Array.from(new Set(allOrders.map(o => o.projectName).filter(Boolean))).sort();
    return list.map(projName => {
      const foundObj = allOrders.find(o => o.projectName === projName);
      return { key: foundObj?.projectKey || projName, name: projName };
    });
  }, [allOrders]);

  const clientOptions = useMemo(() => {
    return Array.from(new Set(allOrders.map(o => o.projectClient).filter(Boolean))).sort();
  }, [allOrders]);

  const pmOptions = useMemo(() => {
    return Array.from(new Set(allOrders.map(o => o.projectPm).filter(Boolean))).sort();
  }, [allOrders]);

  // Ref tracking open order IDs to prevent background polling from re-triggering handleOpenWorkspace
  const handledOpenOrderRef = useRef(null);

  // Check router state from location for automatic redirection/filtering
  useEffect(() => {
    if (location.state?.projectKey) {
      setProjectFilterKey(location.state.projectKey);
    }
    const requestedOrderId = location.state?.openOrderId || location.state?.selectedOrderId;
    if (requestedOrderId && handledOpenOrderRef.current !== requestedOrderId) {
      // Find the specific quotation
      const targetOrder = allOrders.find(o => o.id === requestedOrderId);
      if (targetOrder) {
        handledOpenOrderRef.current = requestedOrderId;
        handleOpenWorkspace(targetOrder);
        if (location.state?.initialSubTab) {
          setWorkspaceSubTab(location.state.initialSubTab);
        }
      } else if (allOrders.length > 0) {
        // Fallback: order object might still be resolving; set selectedOrderId directly
        handledOpenOrderRef.current = requestedOrderId;
        setSelectedOrderId(requestedOrderId);
        if (location.state?.selectedProjectKey) {
          setSelectedProjectKey(location.state.selectedProjectKey);
        }
      }
    }
    if (location.state) {
      window.history.replaceState({}, document.title);
    }
  }, [location.state, allOrders]);

  // Filtered orders/quotations list for the ledger overview
  const isAnyFilterActive = searchQuery !== '' || filterStatus !== 'All' || projectFilterKey !== 'All' || clientFilter !== 'All' || pmFilter !== 'All' || paymentStatusFilter !== 'All' || !!startDate || !!endDate;

  const handleClearFilters = () => {
    setSearchQuery('');
    setDebouncedSearchQuery('');
    setFilterStatus('All');
    setProjectFilterKey('All');
    setClientFilter('All');
    setPmFilter('All');
    setPaymentStatusFilter('All');
    setStartDate('');
    setEndDate('');
  };

  // Map all sub-orders by their parent PO number / ID (defined first so filteredOrders & tree can use it)
  const subOrdersByParent = useMemo(() => {
    const map = {};
    (allOrders || []).forEach(ord => {
      if (checkIsSubOrder(ord)) {
        const parentKey = ord.parent_po_number || ord.parentPoNumber || (String(ord.id).includes('-') ? String(ord.id).replace(/-\d{1,2}$/, '') : ord.id);
        if (!map[parentKey]) map[parentKey] = [];
        map[parentKey].push(ord);
      }
    });
    return map;
  }, [allOrders]);

  const filteredOrders = useMemo(() => {
    const query = debouncedSearchQuery.toLowerCase().trim();
    return allOrders.filter(o => {
      if (!includeLeadDrafts && (o.is_lead || String(o.projectKey || '').startsWith('lead-'))) return false;
      const childSubs = subOrdersByParent[o.id] || subOrdersByParent[o.po_number] || [];
      const childMatch = query && childSubs.some(sub => 
        (sub.id || '').toLowerCase().includes(query) ||
        (sub.quote_name || '').toLowerCase().includes(query) ||
        (sub.phase_name || '').toLowerCase().includes(query)
      );

      const matchesSearch = !query ||
        (o.id || '').toLowerCase().includes(query) ||
        (o.quote_name || '').toLowerCase().includes(query) ||
        (o.projectName || '').toLowerCase().includes(query) ||
        (o.projectClient || '').toLowerCase().includes(query) ||
        (o.projectPm || '').toLowerCase().includes(query) ||
        childMatch;
        
      const matchesStatus = filterStatus === 'All' || o.status === filterStatus;
      const matchesProject = projectFilterKey === 'All' || o.projectKey === projectFilterKey || o.projectName === projectFilterKey;
      const matchesClient = clientFilter === 'All' || o.projectClient === clientFilter || o.client === clientFilter || o.clientCompany === clientFilter || o.clientContact === clientFilter;
      const matchesPm = pmFilter === 'All' || o.projectPm === pmFilter;
      const matchesPaymentStatus = paymentStatusFilter === 'All' || o.paymentStatus === paymentStatusFilter;
      
      let matchesDate = true;
      if (startDate || endDate) {
        const rawDate = o.orderDate || o.order_date || o.quotationSentDate || o.quotation_sent_date || o.created_at || o.date || '';
        let orderTime = NaN;
        if (rawDate) {
          const strDate = String(rawDate).trim();
          // Handle DD/MM/YYYY format produced by toLocaleDateString('en-GB')
          const dmyMatch = strDate.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
          if (dmyMatch) {
            orderTime = new Date(Number(dmyMatch[3]), Number(dmyMatch[2]) - 1, Number(dmyMatch[1])).getTime();
          } else {
            orderTime = new Date(strDate).getTime();
          }
        }
        if (!isNaN(orderTime)) {
          if (startDate && orderTime < new Date(startDate).getTime()) matchesDate = false;
          if (endDate && orderTime > new Date(endDate).getTime() + 86400000) matchesDate = false;
        } else {
          matchesDate = false;
        }
      }
      
      return matchesSearch && matchesStatus && matchesProject && matchesClient && matchesPm && matchesPaymentStatus && matchesDate;
    });
  }, [allOrders, debouncedSearchQuery, filterStatus, projectFilterKey, clientFilter, pmFilter, paymentStatusFilter, startDate, endDate, subOrdersByParent, includeLeadDrafts]);

  // Primary rows for the ledger: master orders + orphan sub-orders (if any)
  const topLevelOrders = useMemo(() => {
    return filteredOrders.filter(o => {
      if (!checkIsSubOrder(o)) return true;
      const parentKey = o.parent_po_number || o.parentPoNumber || (String(o.id).includes('-') ? String(o.id).replace(/-\d{1,2}$/, '') : o.id);
      const parentExists = (allOrders || []).some(p => p.id === parentKey || p.po_number === parentKey);
      return !parentExists;
    });
  }, [filteredOrders, allOrders]);

  // Dynamic statistics - calculate strictly from master orders to eliminate double-counting
  const { totalCostCompany, totalValueCompany, blendedMarginCompany, lowMarginPoCount, masterOrdersCount } = useMemo(() => {
    const masterOnly = filteredOrders.filter(o => !checkIsSubOrder(o));
    const cost = masterOnly.reduce((sum, o) => sum + (o.costValue || 0), 0);
    const value = masterOnly.reduce((sum, o) => sum + (o.value || 0), 0);
    const margin = value > 0 ? Math.round(((value - cost) / value) * 100) : 0;
    const lowMargin = masterOnly.filter(o => {
      const c = o.costValue || 0;
      const r = o.value || 0;
      if (r === 0) return false;
      return ((r - c) / r) * 100 < 39;
    }).length;

    return {
      totalCostCompany: cost,
      totalValueCompany: value,
      blendedMarginCompany: margin,
      lowMarginPoCount: lowMargin,
      masterOrdersCount: masterOnly.length
    };
  }, [filteredOrders]);

  // Sort Logic for All Columns in Orders Module
  // Pagination with Page Memory
  const [ordersPageSize, setOrdersPageSize] = useState(50);
  const [ordersCurrentPage, setOrdersCurrentPage] = useState(1);

  const sortedOrders = useMemo(() => {
    if (!sortField) return topLevelOrders;

    const getVal = (o, field) => {
      const cost = o.costValue || 0;
      const retail = o.value || 0;
      const margin = retail > 0 ? Math.round(((retail - cost) / retail) * 100) : 0;
      const outstandingVal = o.outstanding || 0;

      switch (field) {
        case 'id':
          return (o.id || '').toLowerCase();
        case 'quote_name':
          return (o.quote_name || '').toLowerCase();
        case 'project':
          return (o.projectName || '').toLowerCase();
        case 'client':
          return (o.projectClient || '').toLowerCase();
        case 'pm':
          return (o.projectPm || o.pm || '').toLowerCase();
        case 'supplier':
          return (o.supplier || '').toLowerCase();
        case 'items':
          return o.items || 0;
        case 'value':
          return retail;
        case 'paid':
          return o.paid || 0;
        case 'outstanding':
          return outstandingVal;
        case 'margin':
          return margin;
        case 'status':
          return (o.status || '').toLowerCase();
        case 'paymentStatus':
          return (o.paymentStatus || '').toLowerCase();
        default:
          return '';
      }
    };

    return [...topLevelOrders].sort((a, b) => {
      const valA = getVal(a, sortField);
      const valB = getVal(b, sortField);

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [topLevelOrders, sortField, sortDirection]);

  const ordersTotalPages = useMemo(() => {
    if (ordersPageSize === 'All') return 1;
    return Math.max(1, Math.ceil(sortedOrders.length / Number(ordersPageSize)));
  }, [sortedOrders.length, ordersPageSize]);

  const ordersActivePage = Math.min(ordersCurrentPage, ordersTotalPages);

  const paginatedOrders = useMemo(() => {
    if (ordersPageSize === 'All') return sortedOrders;
    const size = Number(ordersPageSize);
    const start = (ordersActivePage - 1) * size;
    return sortedOrders.slice(start, start + size);
  }, [sortedOrders, ordersActivePage, ordersPageSize]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const renderSortIcon = (field) => {
    if (sortField !== field) return <ArrowUpDown size={12} style={{ marginLeft: '4px', opacity: 0.5 }} />;
    return sortDirection === 'asc' 
      ? <ArrowUp size={12} style={{ marginLeft: '4px', color: 'var(--text-info)' }} />
      : <ArrowDown size={12} style={{ marginLeft: '4px', color: 'var(--text-info)' }} />;
  };

  // Open the spreadsheet workspace
  const handleOpenWorkspace = (order) => {
    React.startTransition(() => {
      setSelectedOrderId(order.id);
      setSelectedProjectKey(order.projectKey);
      setScopeFilter('ALL');
      setBoqSearchQuery('');
      setRevisionStatusFilter('ACTIVE');
      setWorkspaceSubTab(checkIsSubOrder(order) ? 'boq' : 'pr');
    const loadedItems = (order.itemsList || []).map(item => {
      let etaVal = item.eta;
      if (!etaVal) {
        const catalogItem = PRODUCT_CATALOG_MAP.get((item.code || '').trim()) || PRODUCT_CATALOG.find(p => p.code === item.code);
        etaVal = catalogItem ? catalogItem.eta : '4 weeks';
      }
      return {
        ...item,
        eta: etaVal,
        stock_available: item.stock_available ?? item.stockAvailable,
        stockAvailable: item.stock_available ?? item.stockAvailable,
        stock_on_hand: item.stock_on_hand ?? item.stockOnHand,
        stockOnHand: item.stock_on_hand ?? item.stockOnHand,
        firstFix: item.first_fix || item.firstFix || 'No',
        first_fix: item.first_fix || item.firstFix || 'No',
        supplyStatus: item.supply_status || item.supplyStatus || '1TO1',
        supply_status: item.supply_status || item.supplyStatus || '1TO1',
        supplyNote: item.supply_note || item.supplyNote || '',
        supply_note: item.supply_note || item.supplyNote || '',
        parentItemId: item.parent_item_id || item.parentItemId || null,
        parent_item_id: item.parent_item_id || item.parentItemId || null
      };
    });
    loadedItems.sort((a, b) => (a.sortOrder ?? a.sort_order ?? 0) - (b.sortOrder ?? b.sort_order ?? 0));
    setActiveOrderItems(loadedItems);
    setOrderDiscount(order.discount || 0);
    if (order.vatPercentage !== undefined && order.vatPercentage !== null) {
      setOrderVatPercent(Number(order.vatPercentage));
    } else if (order.vat_percentage !== undefined && order.vat_percentage !== null) {
      setOrderVatPercent(Number(order.vat_percentage));
    } else {
      setOrderVatPercent(15);
    }
    if (order.depositPercentage !== undefined && order.depositPercentage !== null) {
      setOrderDepositPercent(Number(order.depositPercentage));
    } else if (order.deposit_percentage !== undefined && order.deposit_percentage !== null) {
      setOrderDepositPercent(Number(order.deposit_percentage));
    } else {
      setOrderDepositPercent(null);
    }
    setSupplier(order.supplier);
    setOrderStatus(order.status);
    setOrderPaidAmount(Number(order.paid) || 0);
    const rawPayments = order.payments;
    let parsedPayments = [];
    if (typeof rawPayments === 'string') {
      try { parsedPayments = JSON.parse(rawPayments); } catch (_) { parsedPayments = []; }
    } else if (Array.isArray(rawPayments)) {
      parsedPayments = rawPayments;
    }
    setOrderPayments(parsedPayments);

    const rawTakeoff = order.takeoffData || order.takeoff_data;
    let parsedTakeoff = { countUpRows: [], specifications: {} };
    if (rawTakeoff) {
      if (typeof rawTakeoff === 'string') {
        try { parsedTakeoff = JSON.parse(rawTakeoff); } catch (_) {}
      } else if (typeof rawTakeoff === 'object') {
        parsedTakeoff = rawTakeoff;
      }
    }
    setTakeoffData(parsedTakeoff);

    const orderIdToFetch = order.id || order.poNumber || order.po_number;
    if (orderIdToFetch) {
      fetch(`${API_BASE}/api/payments/order/${encodeURIComponent(orderIdToFetch)}`)
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data && data.payments) {
            setOrderPayments(data.payments);
            setOrderPaidAmount(Number(data.paid) || 0);
          }
        })
        .catch(() => {});
      fetchCurrentOrderItems(orderIdToFetch);
    }

    // Retrieve linked project & contact info for automatic defaults
    const proj = projects[order.projectKey] || {};
    const orderClient = order.clientCompany || order.client_company || order.clientContact || order.client_contact || order.client || order.client_name || '';
    const contact = (contacts || []).find(c => (orderClient && (c.name === orderClient || c.company === orderClient)) || (proj.client && (c.name === proj.client || c.company === proj.client))) || {};

    // Auto-populate or read existing order-adjusted properties
    const hasOrderComp = order.clientCompany !== undefined && order.clientCompany !== null ? order.clientCompany : (order.client_company !== undefined && order.client_company !== null ? order.client_company : null);
    const hasOrderCont = order.clientContact !== undefined && order.clientContact !== null ? order.clientContact : (order.client_contact !== undefined && order.client_contact !== null ? order.client_contact : null);
    const hasOrderPhone = order.clientPhone !== undefined && order.clientPhone !== null ? order.clientPhone : (order.client_phone !== undefined && order.client_phone !== null ? order.client_phone : null);
    const hasOrderEmail = order.clientEmail !== undefined && order.clientEmail !== null ? order.clientEmail : (order.client_email !== undefined && order.client_email !== null ? order.client_email : null);

    setClientCompany(hasOrderComp !== null ? hasOrderComp : (contact.company || proj.client || ''));
    setClientContact(hasOrderCont !== null ? hasOrderCont : (contact.name || order.client || proj.client || ''));
    setClientPhone(hasOrderPhone !== null ? hasOrderPhone : (contact.phone || ''));
    setClientEmail(hasOrderEmail !== null ? hasOrderEmail : (contact.email || ''));

    setProjectFullName(order.projectFullName || order.project_full_name || proj.name || '');
    setProjectTier(order.projectTier || order.project_tier || proj.offering || 'Signature');
    setProjectSize(order.projectSize || order.project_size || proj.sqm || '—');
    
    setElectrician(order.electrician || proj.electricianName || '');
    setElectricianPhone(order.electricianPhone || order.electrician_phone || proj.electricianPhone || '');
    setContractor(order.contractor || proj.contractorName || '');
    setContractorPhone(order.contractorPhone || order.contractor_phone || proj.contractorPhone || '');
    setInteriorDesigner(order.interiorDesigner || order.interior_designer || proj.architectName || '');
    setInteriorDesignerPhone(order.interiorDesignerPhone || order.interior_designer_phone || proj.architectPhone || '');

    setOneOneRep(order.oneOneRep || order.salesRep || order.sales_rep || order.sales_rep_name || proj.pm || 'Martin Döller');
    
    // Resolve PM Name, matching partial names like "Ryan" or "Dani" to full names in projectManagers list
    let rawPm = order.pmName || order.pm_name || order.salesRep || order.sales_rep || order.sales_rep_name || order.pm || proj.pm || '';
    if (rawPm && typeof rawPm === 'string') {
      const lowerRaw = rawPm.trim().toLowerCase();
      const matchedPmObj = (projectManagers || []).find(pm => {
        if (!pm || !pm.name || typeof pm.name !== 'string') return false;
        const pmLower = pm.name.toLowerCase();
        const firstName = pmLower.split(' ')[0] || '';
        return pmLower === lowerRaw || pmLower.includes(lowerRaw) || (firstName && lowerRaw.includes(firstName));
      });
      if (matchedPmObj && matchedPmObj.name) {
        rawPm = matchedPmObj.name;
      }
    }
    const resolvedPm = rawPm;
    setPmName(resolvedPm);
    
    const matchedPmInfo = (projectManagers || []).find(pm => pm && pm.name === resolvedPm);
    setPmPhone(order.pmPhone || (matchedPmInfo ? matchedPmInfo.phone : '083 570 7795'));
    setPmEmail(order.pmEmail || (matchedPmInfo ? matchedPmInfo.email : (resolvedPm && typeof resolvedPm === 'string' ? `${resolvedPm.toLowerCase().replace(/\s+/g, '.')}@1-to-1.world` : 'merlyn.mittins@1-to-1.world')));
    
    const formattedToday = new Date().toLocaleDateString('en-GB'); // "dd/mm/yyyy"
    setOrderDate(order.orderDate || formattedToday);

    setPfNumber(order.pfNumber || '');
    setPfDate(order.pfDate || '');
    setFileSource(order.fileSource || '');
    setProjectClass(order.projectClass || '');
    setQuotationSentDate(order.quotationSentDate || '');
    setOrderNotes(order.notes || '');

    // Auto-resolve Division based on PM Name or Project if unassigned
    let resolvedDiv = order.division || proj.division || '';
    if (!resolvedDiv || resolvedDiv === 'INTERNAL - Office') {
      const name = resolvedPm.toLowerCase();
      if (name.includes('ryan')) resolvedDiv = 'MODUS PROFESSIONAL ( Ryan )';
      else if (name.includes('thando')) resolvedDiv = 'MODUS SIGNATURE ( Thando )';
      else if (name.includes('peer') || name.includes('jon') || name.includes('made')) resolvedDiv = 'MADE ( Jon-Peer)';
      else if (name.includes('luxe')) resolvedDiv = 'LUXELINE';
      else if (name.includes('dani') || name.includes('daniel')) resolvedDiv = 'MODUS PROJECTS ( Dani )';
    }
    setDivision(resolvedDiv);
    setQuoteName(order.quote_name || 'General Spec');

    const cleanDeliv = (order.deliveryAddress || order.delivery_address || proj.deliveryAddress || contact.address || '').trim();
    setDeliveryAddress(cleanDeliv === '7 RAVENSCRAIG ROAD, WOODSTOCK, CAPE TOWN, 7941' ? (proj.deliveryAddress || contact.address || '') : cleanDeliv);

    const rawBilling = (order.billingDetails || order.billing_details || proj.billingDetails || contact.billingAddress || '').trim();
    setBillingDetails(rawBilling.includes('TEST TSTETESSET') ? (proj.billingDetails || contact.billingAddress || '') : rawBilling);
    });
  };

  // Cell modification in the spreadsheet workspace
  const handleUpdateSpreadsheetCell = (itemId, field, val) => {
    setActiveOrderItems(prev => prev.map(item => {
      if (item.id === itemId) {
        let updated = { ...item, [field]: val };
        
        // Auto-populate details from PRODUCT_CATALOG if code changes
        if (field === 'code') {
          const catalogItem = PRODUCT_CATALOG_MAP.get((val || "").trim()) || PRODUCT_CATALOG.find(p => p.code === val);
          if (catalogItem) {
            updated.description = catalogItem.description;
            updated.brand = catalogItem.brand;
            updated.dimming = catalogItem.dimming;
            updated.unitCost = catalogItem.unitCost;
            updated.unitRetail = catalogItem.unitRetail;
            updated.eta = catalogItem.eta;
          }
        }

        // Parse numbers safely for real-time recalculations (supporting 2-decimal precision for linear LED/runs)
        if (field === 'qty') {
          if (item.is_credit || item.isCredit) {
            const numVal = parseFloat(val) || 0;
            updated.qty = numVal > 0 ? -numVal : numVal;
          } else {
            updated.qty = Math.max(0, parseFloat(val) || 0);
          }
        }
        if (field === 'unitCost') updated.unitCost = Math.max(0, parseFloat(val) || 0);
        if (field === 'unitTrade') updated.unitTrade = Math.max(0, parseFloat(val) || 0);
        if (field === 'unitRetail') updated.unitRetail = Math.max(0, parseFloat(val) || 0);
        if (field === 'supplyStatus') {
          updated.supplyStatus = val || '1TO1';
          updated.supply_status = val || '1TO1';
          if (updated.supplyStatus !== '1TO1') {
            updated.unitCost = 0;
            updated.unitTrade = 0;
            updated.unitRetail = 0;
          }
        }
        if (field === 'supplyNote') {
          updated.supplyNote = val;
          updated.supply_note = val;
        }
        
        return updated;
      }
      return item;
    }));
  };

  // Google Sheets-style Keyboard Navigation
  const handleGridKeyDown = (e) => {
    const target = e.target;
    if (!target.classList.contains('boq-cell-input')) return;

    const row = parseInt(target.getAttribute('data-row'), 10);
    const col = parseInt(target.getAttribute('data-col'), 10);
    const field = target.getAttribute('data-field');

    let nextRow = row;
    let nextCol = col;
    const maxCols = 12; // 0 to 12

    if (e.key === 'ArrowUp') {
      nextRow = Math.max(0, row - 1);
    } else if (e.key === 'ArrowDown') {
      nextRow = Math.min(activeOrderItems.length - 1, row + 1);
    } else if (e.key === 'ArrowLeft') {
      if (target.tagName === 'SELECT' || target.selectionStart === 0) {
        nextCol = Math.max(0, col - 1);
      } else {
        return;
      }
    } else if (e.key === 'ArrowRight') {
      if (target.tagName === 'SELECT' || target.selectionEnd === target.value.length) {
        nextCol = Math.min(maxCols, col + 1);
      } else {
        return;
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) {
        nextRow = Math.max(0, row - 1);
      } else {
        if (row === activeOrderItems.length - 1) {
          handleAddSpreadsheetRow();
          setTimeout(() => {
            const nextInput = document.querySelector(`[data-row="${row + 1}"][data-col="${col}"]`);
            if (nextInput) {
              nextInput.focus();
              if (nextInput.select) nextInput.select();
            }
          }, 50);
          return;
        } else {
          nextRow = row + 1;
        }
      }
    } else if (e.key === 'Tab') {
      const lastRowIdx = activeOrderItems.length - 1;
      const lastColIdx = 12;
      if (row === lastRowIdx && col === lastColIdx && !e.shiftKey) {
        e.preventDefault();
        handleAddSpreadsheetRow();
        setTimeout(() => {
          const nextInput = document.querySelector(`[data-row="${row + 1}"][data-col="0"]`);
          if (nextInput) {
            nextInput.focus();
            if (nextInput.select) nextInput.select();
          }
        }, 50);
        return;
      } else {
        return;
      }
    } else if (e.ctrlKey && e.key.toLowerCase() === 'd') {
      e.preventDefault();
      if (row > 0) {
        const prevItem = activeOrderItems[row - 1];
        if (prevItem) {
          const valToCopy = prevItem[field];
          handleUpdateSpreadsheetCell(activeOrderItems[row].id, field, valToCopy);
        }
      }
      return;
    } else {
      return;
    }

    if (nextRow !== row || nextCol !== col) {
      e.preventDefault();
      const nextInput = document.querySelector(`[data-row="${nextRow}"][data-col="${nextCol}"]`);
      if (nextInput) {
        nextInput.focus();
        if (nextInput.select) nextInput.select();
      }
    }
  };

  const EDITABLE_COLUMNS = [
    'qty',         // 0
    'oneOneCode',  // 1
    'type',        // 2
    'code',        // 3
    'description', // 4
    'floor',       // 5
    'area',        // 6
    'dimming',     // 7
    'brand',       // 8
    'supplier',    // 9
    'unitCost',    // 10
    'unitRetail',  // 11
    'eta'          // 12
  ];

  // Excel/Google Sheets copy/paste parsing
  const handleGridPaste = (e) => {
    const target = e.target;
    if (!target.classList.contains('boq-cell-input')) return;

    const startRow = parseInt(target.getAttribute('data-row'), 10);
    const startCol = parseInt(target.getAttribute('data-col'), 10);
    const targetField = target.getAttribute('data-field');

    const clipboardData = e.clipboardData || window.clipboardData;
    if (!clipboardData) return;
    const pastedText = clipboardData.getData('Text');

    const lines = pastedText.split(/\r?\n/).filter(line => line.length > 0);
    if (lines.length === 0) return;

    // Single-cell paste handler (e.g. pasting text into ETA, Description, Supplier, or Cost)
    if (lines.length === 1 && !pastedText.includes('\t')) {
      if (targetField && !isNaN(startRow) && activeOrderItems[startRow]) {
        e.preventDefault();
        const itemId = activeOrderItems[startRow].id;
        let cleanedVal = pastedText.trim();
        if (['qty', 'unitCost', 'unitRetail'].includes(targetField)) {
          cleanedVal = Number(cleanedVal.replace(/[^0-9.-]/g, '')) || 0;
          if (targetField === 'unitCost' || targetField === 'unitRetail') {
            handlePriceEdit(itemId, targetField, cleanedVal, activeOrderItems[startRow].code);
          } else {
            handleUpdateSpreadsheetCell(itemId, targetField, cleanedVal);
          }
        } else {
          handleUpdateSpreadsheetCell(itemId, targetField, cleanedVal);
        }
        return;
      }
    }

    e.preventDefault();

    let updatedItems = [...activeOrderItems];

    lines.forEach((line, rowOffset) => {
      const cells = line.split('\t');
      const targetRowIdx = startRow + rowOffset;

      if (targetRowIdx >= updatedItems.length) {
        const newRow = {
          id: 'I-' + (Date.now() + rowOffset),
          qty: 1,
          type: 'NEW',
          oneOneCode: '',
          code: '',
          description: 'New custom fixture description',
          floor: 'Ground',
          area: 'TBD Area',
          dimming: 'Non-dim',
          brand: 'Delta Light',
          supplier: orderSupplier || '',
          unitCost: 100,
          unitTrade: 130,
          unitRetail: 150,
          selection: 'Selection',
          stockStatus: 'Ordered',
          eta: '4 weeks'
        };
        updatedItems.push(newRow);
      }

      const itemToUpdate = { ...updatedItems[targetRowIdx] };

      cells.forEach((cellVal, colOffset) => {
        const targetColIdx = startCol + colOffset;
        if (targetColIdx < EDITABLE_COLUMNS.length) {
          const fieldName = EDITABLE_COLUMNS[targetColIdx];
          let cleanedVal = cellVal.trim();

          if (['qty', 'unitCost', 'unitRetail'].includes(fieldName)) {
            cleanedVal = Number(cleanedVal.replace(/[^0-9.-]/g, '')) || 0;
          }
          itemToUpdate[fieldName] = cleanedVal;
        }
      });

      updatedItems[targetRowIdx] = itemToUpdate;
    });

    setActiveOrderItems(updatedItems);
  };

  // Populate row fields based on selected product from catalog
  const handleItemCodeChange = (itemId, newCode) => {
    // When code is selected, we want to look it up in both local catalog fallback or dynamically loaded products list
    // We can also retrieve the product details from the dynamic search select options callback
    // (SearchableCodeSelect passes the entire selected product object to onSelect)
  };

  const handleSelectProductFromCatalog = (itemId, selectedProduct) => {
    if (!selectedProduct) return;
    setActiveOrderItems(prev => prev.map(item => {
      if (item.id === itemId) {
        const availStock = selectedProduct.stock_available ?? selectedProduct.stockAvailable ?? selectedProduct.stock_on_hand ?? selectedProduct.stockOnHand ?? selectedProduct.stockQty ?? 0;
        const onHandStock = selectedProduct.stock_on_hand ?? selectedProduct.stockOnHand ?? selectedProduct.stockQty ?? 0;
        return {
          ...item,
          code: selectedProduct.code,
          description: selectedProduct.description || '',
          brand: selectedProduct.brand || '',
          dimming: selectedProduct.dimming || 'Non-dim',
          unitCost: Number(selectedProduct.unitCost) || 0,
          unitRetail: Number(selectedProduct.unitRetail) || 0,
          eta: selectedProduct.eta || '4 weeks',
          supplier: selectedProduct.supplier || '',
          stock_available: availStock,
          stockAvailable: availStock,
          stock_on_hand: onHandStock,
          stockOnHand: onHandStock,
          stockQty: availStock
        };
      }
      return item;
    }));
  };

  // Intercept unit cost/retail edits to check if item is used multiple times
  const handlePriceEdit = (itemId, field, val, itemCode) => {
    const parsedVal = Math.max(0, parseFloat(val) || 0);
    
    // Count how many times this item code is used
    const count = activeOrderItems.filter(item => item.code && item.code === itemCode).length;
    
    if (itemCode && itemCode !== 'CUSTOM' && count > 1) {
      // Trigger prompt modal
      setPendingPriceEdit({ itemId, field, value: parsedVal, code: itemCode });
    } else {
      // Apply single update directly
      handleUpdateSpreadsheetCell(itemId, field, parsedVal);
    }
  };

  const handleAddProductToOrder = (product) => {
    const newId = 'I-' + Date.now();
    const availStock = product.stock_available !== undefined && product.stock_available !== null
      ? Number(product.stock_available)
      : (product.stock_on_hand !== undefined && product.stock_on_hand !== null
          ? Number(product.stock_on_hand)
          : (product.stock_level !== undefined ? Number(product.stock_level) : 0));
    const onHandStock = product.stock_on_hand !== undefined && product.stock_on_hand !== null
      ? Number(product.stock_on_hand)
      : (product.stock_level !== undefined ? Number(product.stock_level) : 0);
    const newRow = {
      id: newId,
      qty: 1,
      type: product.category || 'Hardware',
      oneOneCode: product.one_to_one_code || '',
      code: product.sku || '',
      description: product.client_description || product.name || '',
      floor: 'Ground',
      area: 'TBD Area',
      dimming: product.dimming_protocol || product.dimmable || 'Non-dim',
      brand: product.brand || '',
      supplier: product.supplier || orderSupplier || 'Molecule Dist.',
      unitCost: product.cost_price || 0,
      unitTrade: product.trade_price || 0,
      unitRetail: product.retail_price || 0,
      selection: product.selection || 'Selection',
      stockStatus: availStock > 0 ? 'Stock' : 'Ordered',
      eta: product.lead_time || '4 weeks',
      foh_code_description: product.foh_code_description || '',
      wetworks: product.wetworks || '',
      image_url: product.image_url || '',
      technical_image_url: product.technical_image_url || '',
      spec_sheet_url: product.qr_link || product.spec_sheet_url || '',
      stock_available: availStock,
      stockAvailable: availStock,
      stock_on_hand: onHandStock,
      stockOnHand: onHandStock,
      stockQty: availStock
    };
    setActiveOrderItems(prev => [...prev, newRow]);
    alert(`Added "${product.one_to_one_code || product.sku || product.name}" to the order!`);
  };

  // Add a blank spacer row to the active spreadsheet
  const handleAddBlankSpacerRow = () => {
    const newId = 'SPACER-' + Date.now();
    const newRow = {
      id: newId,
      isSpacer: true,
      qty: 0,
      type: 'SPACER',
      oneOneCode: '',
      code: '',
      description: '— Space Row —',
      floor: '',
      area: '',
      dimming: '',
      brand: '',
      supplier: '',
      unitCost: 0,
      unitTrade: 0,
      unitRetail: 0,
      selection: '',
      stockStatus: '',
      eta: ''
    };
    setActiveOrderItems(prev => [...prev, newRow]);
  };

  // Add a new row to the active spreadsheet (starts blank)
  const handleAddSpreadsheetRow = () => {
    const newId = 'I-' + Date.now();
    const newRow = {
      id: newId,
      qty: '',
      type: '',
      oneOneCode: '',
      code: '',
      description: '',
      floor: '',
      area: '',
      dimming: 'Non-dim',
      brand: '',
      supplier: orderSupplier || '',
      unitCost: 0,
      unitTrade: 0,
      unitRetail: 0,
      selection: 'Selection',
      stockStatus: 'Ordered',
      supplyStatus: '1TO1',
      supply_status: '1TO1',
      eta: ''
    };
    setActiveOrderItems(prev => [...prev, newRow]);
  };

  // Duplicate an existing row
  const handleDuplicateSpreadsheetRow = (item) => {
    const newId = 'I-' + Date.now();
    const duplicated = {
      ...item,
      id: newId,
      qty: 1
    };
    setActiveOrderItems(prev => [...prev, duplicated]);
  };

  // Delete a row
  const handleDeleteSpreadsheetRow = (itemId) => {
    setActiveOrderItems(prev => prev.filter(item => item.id !== itemId));
  };

  // Issue a credit item
  const handleIssueCreditItem = () => {
    if (creditSourceType === 'existing') {
      const originalItem = activeOrderItems.find(item => item.id === selectedItemToCredit);
      if (!originalItem) return;

      // Constrain the return qty
      const creditQtyVal = Math.max(1, Math.min(originalItem.qty, Number(qtyToCredit) || 1));

      const creditId = 'C-' + Date.now();
      const creditItem = {
        ...originalItem,
        id: creditId,
        qty: -creditQtyVal, // Negative quantity
        is_credit: true,   // Flagged as credit
        isCredit: true
      };

      setActiveOrderItems(prev => [...prev, creditItem]);
    } else {
      // Custom Credit Note Item
      if (!customCreditForm.description) return;

      const creditId = 'C-CUSTOM-' + Date.now();
      const creditItem = {
        id: creditId,
        oneOneCode: customCreditForm.oneOneCode || '',
        type: 'Custom Credit',
        code: customCreditForm.code || 'Custom',
        description: customCreditForm.description,
        brand: customCreditForm.brand || '—',
        supplier: customCreditForm.supplier || '—',
        floor: customCreditForm.floor || '—',
        area: customCreditForm.area || '—',
        dimming: customCreditForm.dimming || 'Non-dim',
        unitCost: Number(customCreditForm.unitCost) || 0,
        unitRetail: Number(customCreditForm.unitRetail) || 0,
        qty: -Math.abs(Number(customCreditForm.qty) || 1), // Force negative quantity
        is_credit: true,
        isCredit: true
      };

      setActiveOrderItems(prev => [...prev, creditItem]);
      // Reset form
      setCustomCreditForm({
        code: '',
        description: '',
        brand: '',
        supplier: '',
        floor: '',
        area: '',
        dimming: 'Non-dim',
        unitCost: 0,
        unitRetail: 0,
        qty: 1
      });
    }

    setShowAddCreditModal(false);
    setSelectedItemToCredit('');
    setQtyToCredit(1);
  };

  // Remove a credit item
  const handleRemoveCreditItem = (itemId) => {
    setActiveOrderItems(prev => prev.filter(item => item.id !== itemId));
  };

  // Add a blank credit row
  const handleAddCreditRow = () => {
    const newId = 'C-' + Date.now();
    const newCreditItem = {
      id: newId,
      qty: -1, // Negative quantity
      oneOneCode: '',
      type: 'Credit Note',
      code: '',
      description: '',
      floor: '',
      area: '',
      dimming: 'Non-dim',
      brand: '',
      supplier: '',
      unitCost: 0,
      unitRetail: 0,
      is_credit: true,
      isCredit: true
    };
    setActiveOrderItems(prev => [...prev, newCreditItem]);
  };

  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState(null);

  // Document selection modal states
  const [showDocVaultModal, setShowDocVaultModal] = useState(false);
  const [selectedVaultDocs, setSelectedVaultDocs] = useState([
    'QUOTATION', 'BOQ', 'LIGHTING_SCHEDULE', 'DEPOSIT_INVOICE', 'BALANCE_INVOICE', 'TAX_INVOICE', 'STATEMENT'
  ]);
  const [isVaultGenerating, setIsVaultGenerating] = useState(false);
  const [vaultProgress, setVaultProgress] = useState({});
  const [isVaultComplete, setIsVaultComplete] = useState(false);

  // Comprehensive order documents registry
  const getAllAvailableOrderDocs = () => {
    const standardDocs = [
      { id: 'QUOTATION', name: 'Quotation (Summarized)', subtitle: 'Standard client quotation with summarized line items and pricing' },
      { id: 'BOQ', name: 'BOQ (Bill of Quantities)', subtitle: 'Detailed item breakdown with unit cost, trade, retail & total prices' },
      { id: 'LIGHTING_SCHEDULE', name: 'Lighting Schedule', subtitle: 'Technical schedule with area, dimming, brands and fixture specifications' },
      { id: 'DEPOSIT_INVOICE', name: 'Deposit Invoice (Pro-Forma)', subtitle: 'Initial deposit request billing based on configured deposit rate' },
      { id: 'BALANCE_INVOICE', name: 'Balance Invoice', subtitle: 'Outstanding balance billing for final client payment' },
      { id: 'TAX_INVOICE', name: 'Tax Invoice (Full)', subtitle: 'Full tax invoice with detailed VAT calculations and company billing details' },
      { id: 'STATEMENT', name: 'Progress Statement', subtitle: 'Statement of account showing recorded payments and balance ledger' }
    ];

    if (liveCustomDocs && typeof liveCustomDocs === 'object' && Object.keys(liveCustomDocs).length > 0) {
      const customEntries = Object.values(liveCustomDocs)
        .filter(cd => cd && (cd.id || cd.name))
        .filter(cd => !standardDocs.some(sd => sd.id.toLowerCase() === (cd.id || cd.name).toLowerCase()))
        .map(cd => ({
          id: (cd.id || cd.name).toUpperCase(),
          name: cd.name || cd.id,
          subtitle: cd.description || 'Custom configured template'
        }));
      return [...standardDocs, ...customEntries];
    }
    return standardDocs;
  };

  const handleToggleSelectAllVaultDocs = () => {
    const allDocs = getAllAvailableOrderDocs();
    if (selectedVaultDocs.length === allDocs.length) {
      setSelectedVaultDocs([]);
    } else {
      setSelectedVaultDocs(allDocs.map(d => d.id));
    }
  };

  const handleToggleVaultDoc = (docId) => {
    setSelectedVaultDocs(prev => 
      prev.includes(docId) ? prev.filter(id => id !== docId) : [...prev, docId]
    );
  };

  const handleOpenVaultModal = () => {
    const allDocs = getAllAvailableOrderDocs();
    if (!selectedVaultDocs || selectedVaultDocs.length === 0) {
      setSelectedVaultDocs(allDocs.map(d => d.id));
    }
    setIsVaultGenerating(false);
    setIsVaultComplete(false);
    setVaultProgress({});
    setShowDocVaultModal(true);
  };

  const handleExecuteVaultGeneration = async () => {
    if (selectedVaultDocs.length === 0 || isVaultGenerating) return;
    setIsVaultGenerating(true);
    setIsVaultComplete(false);

    // Initial status: all selected docs are 'generating'
    const initialProg = {};
    selectedVaultDocs.forEach(d => {
      initialProg[d] = { status: 'generating' };
    });
    setVaultProgress(initialProg);

    // 1. First save order & line items to Cloud SQL database silently
    try {
      await handleSaveOrderSpreadsheet(false, true);
    } catch (dbErr) {
      console.error("Database save before vault sync notice:", dbErr);
    }

    // 2. Build complete order document tokens
    const vaultTokens = buildOrderDocumentTokens();

    // 3. Sequential execution: Generate first document to establish and cache the folder, then remaining documents
    for (const docType of selectedVaultDocs) {
      setVaultProgress(prev => ({
        ...prev,
        [docType]: { status: 'generating' }
      }));
      try {
        const res = await fetch(`${API_BASE}/admin/generate/${docType}?is_save_action=true`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(vaultTokens)
        });
        if (res.ok) {
          setVaultProgress(prev => ({
            ...prev,
            [docType]: { status: 'done' }
          }));
        } else {
          const errData = await res.json().catch(() => ({}));
          const errMsg = errData.detail || res.statusText || 'Generation failed';
          setVaultProgress(prev => ({
            ...prev,
            [docType]: { status: 'error', errorMsg: errMsg }
          }));
        }
      } catch (e) {
        setVaultProgress(prev => ({
          ...prev,
          [docType]: { status: 'error', errorMsg: e.message }
        }));
      }
    }

    setIsVaultGenerating(false);
    setIsVaultComplete(true);
  };

  // Save the spreadsheet and update the global store context
  const handleSaveOrderSpreadsheet = async (syncVault = false, silent = false) => {
    if (syncVault) {
      handleOpenVaultModal();
      return;
    }

    if (isSavingOrder) return;
    setIsSavingOrder(true);

    // Locate source project
    let sourceProjectKey = selectedProjectKey;
    if (!sourceProjectKey || !projects[sourceProjectKey]?.orders?.some(o => o.id === selectedOrderId)) {
      for (const pKey of Object.keys(projects)) {
        if (projects[pKey]?.orders?.some(o => o.id === selectedOrderId)) {
          sourceProjectKey = pKey;
          break;
        }
      }
    }

    const effectiveTargetKey = selectedProjectKey || sourceProjectKey || (clientContact ? `client-${clientContact.toLowerCase().trim().replace(/\s+/g, '-')}` : 'direct-client');
    const targetProj = projects[effectiveTargetKey] || projects[sourceProjectKey] || {};
    const existingOrder = (targetProj.orders || []).find(o => String(o.id) === String(selectedOrderId) || String(o.poNumber) === String(selectedOrderId) || String(o.po_number) === String(selectedOrderId)) || {};

    // Calculate aggregated order totals from items list
    const totalCostTotal = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitCost || item.unit_cost) || 0)), 0);
    const totalRetailTotal = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0)), 0);
    const discountedValue = Math.max(0, totalRetailTotal * (1 - (Number(orderDiscount) || 0) / 100));
    const itemsCount = activeOrderItems.filter(item => !(item.is_credit || item.isCredit)).reduce((s, item) => s + (Number(item.qty) || 0), 0);
    
    // Compute authentic payments and paid sum
    const paidSum = (orderPayments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const effectivePaid = paidSum > 0 ? paidSum : (Number(orderPaidAmount) > 0 ? Number(orderPaidAmount) : (Number(existingOrder.paid) || 0));
    const effectivePayments = (orderPayments && orderPayments.length > 0) ? orderPayments : (existingOrder.payments || []);
    const effectiveVatPercent = orderVatPercent !== null && orderVatPercent !== undefined ? Number(orderVatPercent) : 15;
    const finalGrossWithVat = discountedValue * (1 + (effectiveVatPercent / 100));
    const balanceOutstanding = Math.max(0, finalGrossWithVat - effectivePaid);
    const defaultDepositRate = (finalGrossWithVat < 10000 && finalGrossWithVat > 0) ? 100 : 70;
    const effectiveDepositPercent = orderDepositPercent !== null && orderDepositPercent !== undefined 
      ? Number(orderDepositPercent) 
      : defaultDepositRate;
    const calculatedDepositValue = Math.round(finalGrossWithVat * (effectiveDepositPercent / 100));
    const calculatedBalanceValue = Math.max(0, roundCents(finalGrossWithVat - calculatedDepositValue));

    // Attach explicit sequential sortOrder index to preserve exact drag-and-drop sequence in DB
    const orderedItemsWithIndex = activeOrderItems.map((item, idx) => ({
      ...item,
      sortOrder: idx
    }));

    const orderPayload = {
      project_key: effectiveTargetKey,
      po_number: selectedOrderId,
      supplier_name: orderSupplier,
      items_count: itemsCount,
      value: roundCents(discountedValue),
      costValue: roundCents(totalCostTotal),
      discount: Number(orderDiscount) || 0,
      vatPercentage: effectiveVatPercent,
      vat_percentage: effectiveVatPercent,
      depositPercentage: effectiveDepositPercent,
      deposit_percentage: effectiveDepositPercent,
      depositValue: calculatedDepositValue,
      deposit_value: calculatedDepositValue,
      balanceValue: calculatedBalanceValue,
      balance_value: calculatedBalanceValue,
      paid: effectivePaid,
      payments: effectivePayments,
      outstanding: roundCents(balanceOutstanding),
      status: orderStatus === 'Draft' ? 'Pending' : orderStatus,
      eta: orderEta,
      quote_name: quoteName,
      client: (clientCompany || clientContact || targetProj.client || '').trim(),
      client_name: (clientCompany || clientContact || targetProj.client || '').trim(),
      clientCompany,
      clientContact,
      clientPhone,
      clientEmail,
      projectFullName: projectFullName || targetProj.name || '',
      projectTier,
      projectSize,
      electrician,
      electricianPhone,
      contractor,
      contractorPhone,
      interiorDesigner,
      interiorDesignerPhone,
      oneOneRep,
      pmName,
      pmPhone,
      pmEmail,
      deliveryAddress,
      billingDetails,
      orderDate,
      pfNumber,
      pfDate,
      fileSource,
      projectClass,
      quotationSentDate,
      division,
      takeoffData: takeoffData,
      takeoff_data: takeoffData,
      notes: orderNotes || null
    };

    // 1. Direct Cloud SQL order update
    try {
      const updateRes = await fetch(`${API_BASE}/api/orders/${selectedOrderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload)
      });
      if (!updateRes.ok && updateRes.status === 404) {
        await fetch(`${API_BASE}/api/orders/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(orderPayload)
        });
      }
    } catch (e) {
      console.error("Error saving order in database:", e);
    }

    // 2. Direct Cloud SQL items batch upsert (single high-performance request)
    const itemsPayload = orderedItemsWithIndex.map(item => ({
      id: String(item.id),
      qty: Math.round((Number(item.qty) || 0) * 100) / 100,
      type: item.type || null,
      one_one_code: item.oneOneCode || item.one_one_code || null,
      code: item.code || null,
      description: item.description || null,
      floor: item.floor || null,
      area: item.area || null,
      dimming: item.dimming || null,
      brand: item.brand || null,
      supplier: item.supplier || null,
      unit_cost: Number(item.unitCost || item.unit_cost) || 0.0,
      unit_trade: Number(item.unitTrade || item.unit_trade) || 0.0,
      unit_retail: Number(item.unitRetail || item.unit_retail) || 0.0,
      selection: item.selection || null,
      stock_status: item.stockStatus || item.stock_status || null,
      eta: item.eta || null,
      po_ref: item.poRef || item.po_ref || null,
      po_qty_ordered: Math.round(Number(item.poQtyOrdered || item.po_qty_ordered) || 0),
      po_eta: item.poEta || item.po_eta || null,
      invoice_qty: Math.round(Number(item.invoiceQty || item.invoice_qty) || 0),
      po_supplier: item.poSupplier || item.po_supplier || null,
      po_date: item.poDate || item.po_date || null,
      received_qty: Math.round(Number(item.receivedQty || item.received_qty) || 0),
      received_date: item.receivedDate || item.received_date || null,
      invoice_ref: item.invoiceRef || item.invoice_ref || null,
      invoice_date: item.invoiceDate || item.invoice_date || null,
      invoice_value: Number(item.invoiceValue || item.invoice_value) || 0.0,
      delivery_qty: Math.round(Number(item.deliveryQty || item.delivery_qty) || 0),
      delivery_date: item.deliveryDate || item.delivery_date || null,
      delivery_status: item.deliveryStatus || item.delivery_status || null,
      delivery_history: Array.isArray(item.deliveryHistory || item.delivery_history) ? (item.deliveryHistory || item.delivery_history) : [],
      purchase_history: Array.isArray(item.purchaseHistory || item.purchase_history) ? (item.purchaseHistory || item.purchase_history) : [],
      receiving_history: Array.isArray(item.receivingHistory || item.receiving_history) ? (item.receivingHistory || item.receiving_history) : [],
      invoice_history: Array.isArray(item.invoiceHistory || item.invoice_history) ? (item.invoiceHistory || item.invoice_history) : [],
      stock_on_hand: Math.round(Number(item.stockOnHand || item.stock_on_hand) || 0),
      stock_available: Number(item.stock_available ?? item.stockAvailable ?? 0),
      is_credit: !!(item.isCredit || item.is_credit),
      item_type: item.itemType || item.item_type || "Hardware",
      sort_order: roundCents(Number(item.sortOrder !== undefined ? item.sortOrder : (item.sort_order !== undefined ? item.sort_order : 0)) || 0),
      notes: item.notes || null,
      first_fix: item.firstFix || item.first_fix || 'No',
      sub_order_ref: item.sub_order_ref || item.subOrderRef || null,
      revision_status: item.revision_status || item.revisionStatus || 'Active',
      swap_reason: item.swap_reason || item.swapReason || null,
      parent_item_id: item.parent_item_id || item.parentItemId || null,
      supply_status: item.supply_status || item.supplyStatus || '1TO1',
      supply_note: item.supply_note || item.supplyNote || null
    }));

    // Step 2: Persist items batch ONLY on Master Orders (Sub-Order BOQ is View-Only)
    if (!isSubOrderWorkspace) {
      try {
        const batchRes = await fetch(`${API_BASE}/api/orders/${selectedOrderId}/items/batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(itemsPayload)
        });
        if (!batchRes.ok) {
          throw new Error(`Batch upsert error: ${batchRes.status}`);
        }
      } catch (batchErr) {
        console.warn("Batch item upsert fallback to parallel individual calls:", batchErr);
        await Promise.allSettled(itemsPayload.map(itemSchema => 
          fetch(`${API_BASE}/api/orders/${selectedOrderId}/items`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(itemSchema)
          })
        ));
      }
    }

    // 3. Immediately re-fetch and refresh projects state
    if (refreshProjects) {
      await refreshProjects();
    }

    setIsSavingOrder(false);
    if (!silent) {
      setSaveSuccessMsg('✓ Order & items saved successfully!');
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    }
  };

  // Dedicated saver for Takeoff & Specification data
  const handleSaveTakeoffData = async (newTakeoffData) => {
    setTakeoffData(newTakeoffData);
    if (!selectedOrderId) return;
    try {
      const putRes = await fetch(`${API_BASE}/api/orders/${selectedOrderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ takeoffData: newTakeoffData, takeoff_data: newTakeoffData })
      });
      if (!putRes.ok && putRes.status === 404) {
        await fetch(`${API_BASE}/api/orders/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            project_key: selectedProjectKey || 'direct-client',
            po_number: selectedOrderId,
            takeoffData: newTakeoffData,
            takeoff_data: newTakeoffData
          })
        });
      }
      // Also update projects store
      setProjects(prev => {
        const next = { ...prev };
        for (const pKey of Object.keys(next)) {
          if (next[pKey]?.orders) {
            next[pKey].orders = next[pKey].orders.map(o => {
              if (String(o.id) === String(selectedOrderId) || String(o.poNumber) === String(selectedOrderId)) {
                return { ...o, takeoffData: newTakeoffData, takeoff_data: newTakeoffData };
              }
              return o;
            });
          }
        }
        return next;
      });
    } catch (err) {
      console.error("Error saving takeoff data:", err);
    }
  };

  // Compiler callback: receives generated items from Takeoff engine and performs Smart Sync / Diff
  const handleGenerateBOQFromTakeoff = async (generatedItems, mode = 'sync') => {
    // Composite key generator: [floor]__[area]__[tag/code]__[revBucket]
    const makeKey = (item) => {
      const f = (item.floor || 'Ground').trim().toLowerCase();
      const a = (item.area || 'General Area').trim().toLowerCase();
      const t = (item.tag || item.code || '').trim().toUpperCase();
      const rev = item.revision_status || item.revisionStatus || (Number(item.qty) < 0 ? 'SwappedCredit' : 'Active');
      const revBucket = rev === 'SwappedCredit' ? 'MINUS' : (rev === 'Added' ? 'PLUS' : 'BASE');
      return `${f}__${a}__${t}__${revBucket}`;
    };

    let updatedList = [];
    let updatedCount = 0;
    let addedCount = 0;
    let preservedCustomCount = 0;

    if (mode === 'replace') {
      // 1. Complete clean overwrite
      updatedList = generatedItems.map((item, idx) => ({
        ...item,
        id: item.id || `boq-gen-${Date.now()}-${idx}`,
        source: 'takeoff',
        isTakeoffItem: true,
      }));
      addedCount = updatedList.length;
    } else if (mode === 'append') {
      // 2. Simple append
      const stamped = generatedItems.map((item, idx) => ({
        ...item,
        id: item.id || `boq-gen-${Date.now()}-${idx}`,
        source: 'takeoff',
        isTakeoffItem: true,
      }));
      updatedList = [...activeOrderItems, ...stamped];
      addedCount = stamped.length;
    } else {
      // 3. Smart Sync / Diff Engine (Default)
      const incomingMap = new Map();
      generatedItems.forEach((item, idx) => {
        const key = makeKey(item);
        incomingMap.set(key, { ...item, _idx: idx });
      });

      const matchedIncomingKeys = new Set();

      // Step A: Iterate over existing items, update matched Takeoff rows and preserve operational metadata
      updatedList = activeOrderItems.map(existing => {
        // If it's a blank spacer row, retain as is
        if (existing.isBlankSpacer || (!existing.code && !existing.description && !existing.tag)) {
          return existing;
        }

        const key = makeKey(existing);
        if (incomingMap.has(key)) {
          matchedIncomingKeys.add(key);
          const incoming = incomingMap.get(key);
          updatedCount++;
          return {
            ...existing,
            qty: incoming.qty,
            unitRetail: incoming.unitRetail !== undefined ? incoming.unitRetail : existing.unitRetail,
            unitCost: incoming.unitCost !== undefined ? incoming.unitCost : existing.unitCost,
            description: incoming.description || existing.description,
            brand: incoming.brand || existing.brand,
            supplier: incoming.supplier || existing.supplier,
            dimming: incoming.dimming || existing.dimming,
            tag: incoming.tag || existing.tag,
            source: 'takeoff',
            isTakeoffItem: true,
            firstFix: incoming.firstFix || incoming.first_fix || existing.firstFix || existing.first_fix || 'No',
            first_fix: incoming.firstFix || incoming.first_fix || existing.firstFix || existing.first_fix || 'No',
            supplyStatus: incoming.supplyStatus || incoming.supply_status || existing.supplyStatus || existing.supply_status || '1TO1',
            supply_status: incoming.supplyStatus || incoming.supply_status || existing.supplyStatus || existing.supply_status || '1TO1',
            supplyNote: incoming.supplyNote ?? incoming.supply_note ?? existing.supplyNote ?? existing.supply_note ?? '',
            supply_note: incoming.supplyNote ?? incoming.supply_note ?? existing.supplyNote ?? existing.supply_note ?? '',
            parentItemId: incoming.parentItemId || incoming.parent_item_id || existing.parentItemId || existing.parent_item_id || null,
            parent_item_id: incoming.parentItemId || incoming.parent_item_id || existing.parentItemId || existing.parent_item_id || null,
            // Retain operational tracking links
            po_ref: existing.po_ref || existing.poRef,
            po_qty_ordered: existing.po_qty_ordered,
            po_eta: existing.po_eta,
            po_supplier: existing.po_supplier,
            invoice_ref: existing.invoice_ref,
            invoice_qty: existing.invoice_qty,
            received_qty: existing.received_qty,
            delivery_qty: existing.delivery_qty,
            delivery_status: existing.delivery_status,
            notes: existing.notes,
          };
        } else {
          // Manual line item, custom allowance, or untagged entry
          preservedCustomCount++;
          return existing;
        }
      });

      // Step B: Append any brand-new Takeoff items that didn't previously exist
      const idRemap = new Map();
      activeOrderItems.forEach(existing => {
        if (existing.isBlankSpacer || (!existing.code && !existing.description && !existing.tag)) return;
        const key = makeKey(existing);
        if (incomingMap.has(key)) {
          const inc = incomingMap.get(key);
          if (inc?.id && existing?.id && inc.id !== existing.id) {
            idRemap.set(inc.id, existing.id);
          }
        }
      });

      generatedItems.forEach((incoming, idx) => {
        const key = makeKey(incoming);
        if (!matchedIncomingKeys.has(key)) {
          addedCount++;
          const rawParent = incoming.parent_item_id || incoming.parentItemId || null;
          const mappedParent = rawParent && idRemap.has(rawParent) ? idRemap.get(rawParent) : rawParent;
          updatedList.push({
            ...incoming,
            id: incoming.id || `boq-gen-${Date.now()}-${idx}`,
            parent_item_id: mappedParent,
            parentItemId: mappedParent,
            source: 'takeoff',
            isTakeoffItem: true,
          });
        }
      });

      updatedList = updatedList.map(it => {
        const pId = it.parent_item_id || it.parentItemId;
        if (pId && idRemap.has(pId)) {
          const newPId = idRemap.get(pId);
          return { ...it, parent_item_id: newPId, parentItemId: newPId };
        }
        return it;
      });
    }

    setActiveOrderItems(updatedList);
    setWorkspaceSubTab('boq');

    // Auto-persist compiled BOQ lines directly to Cloud SQL backend
    setTimeout(() => {
      try {
        handleSaveOrderSpreadsheet(false, true);
      } catch (err) {
        console.warn("Auto-save BOQ after takeoff error:", err);
      }
    }, 200);

    // Display non-blocking luxury status banner
    const toastMsg = mode === 'replace'
      ? `Compiled ${addedCount} items into BOQ Spreadsheet.`
      : `Takeoff Synced: ${updatedCount} updated, ${addedCount} added, ${preservedCustomCount} manual rows preserved.`;
    
    setSaveSuccessMsg(toastMsg);
    setTimeout(() => setSaveSuccessMsg(null), 4000);
  };

  // Create a brand-new Purchase Order / Quotation
  const handleCreatePo = async (e) => {
    e.preventDefault();
    if (isSubmittingPo) return;
    setIsSubmittingPo(true);

    try {
      const firstAvailableKey = Object.keys(projects)[0] || '';
      const targetKey = (newPoForm.projectKey && projects[newPoForm.projectKey])
        ? newPoForm.projectKey
        : (newPoForm.projectKey === 'direct-client' ? 'direct-client' : firstAvailableKey);
      const proj = projects[targetKey] || { name: 'Client Direct', client: '', pm: '' };

      let newPoId = '';
      try {
        const resp = await fetch(`${API_BASE}/api/orders/next-quote-number`);
        if (resp.ok) {
          const data = await resp.json();
          if (data.next_po_id) {
            newPoId = data.next_po_id;
          }
        }
      } catch (err) {
        console.warn('Could not fetch atomic next quote ID, using timestamp fallback:', err);
      }

      if (!newPoId) {
        const year = new Date().getFullYear();
        newPoId = `Q-${year}-${Date.now().toString().slice(-4)}`;
      }

      const contact = (contacts || []).find(c => c.name === proj.client || c.company === proj.client) || {};
      const formattedToday = new Date().toLocaleDateString('en-GB');
      const newOrder = {
        id: newPoId,
        po_number: newPoId,
        project_key: targetKey || 'direct-client',
        quote_name: newPoForm.quote_name || 'General Spec',
        supplier: 'Made by 1-to-1',
        items: 0,
        items_count: 0,
        value: 0,
        paid: 0,
        outstanding: 0,
        status: newPoForm.status || 'Draft',
        eta: newPoForm.eta || '4 weeks',
        costValue: 0,
        discount: 0,
        orderDate: formattedToday,
        client: proj.client || '',
        client_name: proj.client || '',
        clientCompany: contact.company || proj.client || '',
        client_company: contact.company || proj.client || '',
        clientContact: contact.name || proj.client || '',
        client_contact: contact.name || proj.client || '',
        clientPhone: contact.phone || '',
        client_phone: contact.phone || '',
        clientEmail: contact.email || '',
        client_email: contact.email || '',
        projectFullName: proj.name || '',
        pmName: proj.pm || '',
        itemsList: []
      };

      if (targetKey && projects[targetKey]) {
        const updatedOrders = [...(proj.orders || []), newOrder];
        await updateProject(targetKey, 'orders', updatedOrders);
      } else {
        try {
          await fetch(`${API_BASE}/api/orders/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newOrder)
          });
        } catch (err) {
          console.warn('Direct order creation fallback:', err);
        }
        if (refreshProjects) {
          await refreshProjects();
        }
      }
      
      setShowCreatePoModal(false);
      handleOpenWorkspace({
        ...newOrder,
        projectKey: targetKey || 'direct-client',
        projectName: proj.name || 'Client Direct',
        projectClient: newOrder.clientCompany || newOrder.clientContact || proj.client || ''
      });
    } catch (err) {
      console.error('Error creating order:', err);
    } finally {
      setIsSubmittingPo(false);
    }
  };

  const activeOrderObject = useMemo(() => {
    if (selectedOrderId === null) return null;
    return Object.values(projects)
      .flatMap(p => p.orders || [])
      .find(o => o.id === selectedOrderId);
  }, [projects, selectedOrderId]);

  const orderCreditNotes = useMemo(() => {
    if (!activeOrderObject) return [];
    return (activeOrderObject.creditNotes && activeOrderObject.creditNotes.length > 0)
      ? activeOrderObject.creditNotes
      : (activeOrderObject?.clientInvoices || []).filter(i => i.is_credit || String(i.id).toUpperCase().startsWith('CN-') || String(i.id).toUpperCase().startsWith('CR-'));
  }, [activeOrderObject]);

  const erpCreditedItems = useMemo(() => {
    return orderCreditNotes.flatMap(cn => 
      (cn.items || []).map(it => {
        const rawQty = it.qtyAction !== undefined ? it.qtyAction : (it.qty !== undefined ? it.qty : -1);
        const absQty = Math.abs(Number(rawQty) || 1);
        const unitPrice = Math.abs(Number(it.unitPrice || it.unitRetail || it.price || 0));
        const totalVal = it.total !== undefined ? it.total : (Number(it.totalValue || it.amount || 0));
        const finalTotal = totalVal !== undefined && totalVal !== 0 ? -Math.abs(Number(totalVal)) : -(absQty * unitPrice);

        const codeVal = it.code || it.sku || '';
        const boqMatch = (activeOrderItems || []).find(b => (b.code || '').trim() === codeVal.trim());
        const desc = it.description && it.description !== it.code ? it.description : (boqMatch?.description || it.description || codeVal);

        return {
          id: `${cn.id}-${codeVal}`,
          creditNoteId: cn.id,
          creditNoteDate: String(cn.date || '').split('T')[0] || '—',
          qty: -absQty,
          code: codeVal,
          description: desc,
          unitRetail: unitPrice,
          totalRetail: finalTotal,
          allocatedBy: cn.allocated_by || cn.allocated_by_name || 'Staff',
          notes: cn.notes || 'Allocated from Palladium ERP',
          allocationId: it.allocation_id || cn.allocation_id,
          reInvoiceIntent: it.re_invoice_intent || cn.re_invoice_intent || 'WILL_NOT_REINVOICE'
        };
      })
    );
  }, [orderCreditNotes, activeOrderItems]);

  const handleUpdateCreditNoteIntent = async (docNo, newIntent) => {
    try {
      const res = await fetch(`${API_BASE}/api/invoicing/update-credit-intent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source_doc_no: docNo,
          re_invoice_intent: newIntent
        })
      });
      if (res.ok) {
        if (refreshProjects) refreshProjects();
      } else {
        const err = await res.json();
        alert(`Could not update credit note intent: ${err.detail || 'Error'}`);
      }
    } catch (e) {
      alert(`Network error: ${e.message}`);
    }
  };

  return (
    <>
      <div className="animation-fade-in" style={{ width: '100%', maxWidth: '1600px', margin: '0 auto', padding: '0 4px' }}>
      
      {/* STYLE INJECTION FOR PREMIUM CLEAN DOCUMENT PRINTING */}
      <style>{`
        @media print {
          /* Hide sidebar, navigation header, tabs, buttons, forms, and settings cards */
          .sidebar, .navbar, .tabs, button, select, input, .btn, .section-label, .search-box-container, .card-title,
          div[style*="display: flex; flex-direction: column; gap: 8px;"] {
            display: none !important;
          }
          
          /* Un-restrict layout wrappers so they don't block the canvas */
          #root, body, html, main, .app-container, .main-content {
            background: white !important;
            color: #0f172a !important;
            margin: 0 !important;
            padding: 0 !important;
            box-shadow: none !important;
            border: none !important;
            overflow: visible !important;
          }

          #print-document-canvas-container {
            display: block !important;
            width: 100% !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          #print-document-canvas {
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 20px 40px !important;
            box-shadow: none !important;
            border: none !important;
            background: white !important;
            color: #0f172a !important;
          }
          .no-print {
            display: none !important;
          }
        }
        @media screen {
          .print-only-canvas {
            display: none !important;
          }
        }
      `}</style>

      {/* HEADER BANNER */}
      {selectedOrderId === null ? (
        isMobile ? (
          <MobileOrdersViewer orders={allOrders} onRefresh={refreshProjects} />
        ) : (
        <div style={{ width: '100%' }}>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px 20px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', background: '#f1f5f9', color: '#475569', padding: '3px 8px', borderRadius: '4px', border: '1px solid #e2e8f0' }}>
                    ORDERS SUITE
                  </span>
                  <span style={{ fontSize: '11.5px', color: '#64748b' }}>Central Quotations & Area-by-Area BOQ Builder</span>
                </div>
                <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em' }}>
                  Orders & Quotations Hub
                </h1>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {/* Date Filters */}
                <div style={{ display: 'flex', background: '#f8fafc', borderRadius: '8px', padding: '3px', border: '1px solid #e2e8f0' }}>
                  {['All Time', 'Last Week', 'Last 30 Days', 'Financial Year'].map(preset => (
                    <button 
                      key={preset} 
                      className="btn btn-sm"
                      style={{ 
                        border: 'none', 
                        background: datePreset === preset ? '#0f172a' : 'transparent', 
                        color: datePreset === preset ? '#ffffff' : '#64748b',
                        fontWeight: datePreset === preset ? 600 : 500,
                        fontSize: '11.5px',
                        borderRadius: '6px',
                        padding: '4px 10px'
                      }}
                      onClick={() => applyPreset(preset)}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                {/* Custom Date Inputs */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', borderLeft: '1px solid #e2e8f0', paddingLeft: '10px' }}>
                  <Calendar size={13} color="#94a3b8" />
                  <input 
                    type="date" 
                    className="form-control" 
                    style={{ width: '125px', padding: '4px 8px', fontSize: '11px', border: '1px solid #e2e8f0', borderRadius: '6px' }}
                    value={startDate}
                    onChange={e => {
                      setStartDate(e.target.value);
                      setDatePreset('Custom');
                    }}
                  />
                  <span style={{ fontSize: '11px', color: '#94a3b8' }}>to</span>
                  <input 
                    type="date" 
                    className="form-control" 
                    style={{ width: '125px', padding: '4px 8px', fontSize: '11px', border: '1px solid #e2e8f0', borderRadius: '6px' }}
                    value={endDate}
                    onChange={e => {
                      setEndDate(e.target.value);
                      setDatePreset('Custom');
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '8px', marginLeft: '8px' }}>
                  {projectFilterKey !== 'All' && (
                    <button 
                      className="btn btn-ghost" 
                      onClick={() => setProjectFilterKey('All')}
                      style={{ fontSize: '11.5px', display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid #e2e8f0', height: '32px', borderRadius: '8px', color: '#64748b' }}
                    >
                      Clear Project Filter ×
                    </button>
                  )}
                  
                  <button 
                    className="btn btn-primary" 
                    onClick={() => setShowCreatePoModal(true)}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', height: '32px', fontSize: '12px', background: '#0f172a', borderColor: '#0f172a', color: '#ffffff', borderRadius: '8px', fontWeight: 600 }}
                  >
                    <Plus size={15} /> Create Quotation BOQ
                  </button>
                </div>
              </div>
          </div>

          {/* 4-COLUMN HIGH-FIDELITY KPI METRICS GRID (ARCHITECTURAL STUDIO STYLING) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '14px', marginBottom: '20px' }}>
            {/* Card 1 */}
            <div 
              style={{ 
                background: '#ffffff', 
                padding: '16px 18px', 
                borderRadius: '12px', 
                border: '1px solid #e2e8f0',
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b' }}>TOTAL ACTIVE QUOTATIONS</span>
                <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ClipboardList size={14} color="#0f172a" />
                </div>
              </div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                {masterOrdersCount} <span style={{ fontSize: '12px', fontWeight: 500, color: '#94a3b8' }}>BOQs</span>
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                Total active quotations in system
              </div>
            </div>

            {/* Card 2 */}
            <div 
              style={{ 
                background: '#ffffff', 
                padding: '16px 18px', 
                borderRadius: '12px', 
                border: '1px solid #e2e8f0',
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b' }}>AGGREGATE COST BASIS</span>
                <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <DollarSign size={14} color="#d97706" />
                </div>
              </div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                R {formatNum2(totalCostCompany)}
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                Supplier cost basis across portfolio
              </div>
            </div>

            {/* Card 3 */}
            <div 
              style={{ 
                background: '#ffffff', 
                padding: '16px 18px', 
                borderRadius: '12px', 
                border: '1px solid #e2e8f0',
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b' }}>TOTAL QUOTATION VALUE</span>
                <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <TrendingUp size={14} color="#16a34a" />
                </div>
              </div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                R {formatNum2(totalValueCompany)}
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                Aggregate retail quotation value
              </div>
            </div>

            {/* Card 4 */}
            <div 
              style={{ 
                background: '#ffffff', 
                padding: '16px 18px', 
                borderRadius: '12px', 
                border: '1px solid #e2e8f0',
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#64748b' }}>BLENDED RETAIL MARGIN</span>
                <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Layers size={14} color="#0f172a" />
                </div>
              </div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: blendedMarginCompany < 39 ? '#dc2626' : '#16a34a', fontFamily: 'monospace' }}>
                {blendedMarginCompany}%
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                Average margin across filtered quotes
              </div>
            </div>
          </div>

          {/* SEARCH, FILTER & LEDGER GRID */}
          <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: 'var(--bg-primary)' }}>
            
            {/* TIER 1: TOP FILTER TOOLBAR */}
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: '10px', flex: 1, minWidth: '300px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', width: '100%', maxWidth: '360px' }}>
                  <Search size={14} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-tertiary)' }} />
                  <input 
                    type="search"
                    placeholder="Search Order ID, Order name, Linked Project, Client or PM..."
                    className="form-control"
                    style={{ paddingLeft: '32px', fontSize: '13px', height: '34px' }}
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                  />
                </div>
                
                <SearchableFilterDropdown 
                  value={filterStatus}
                  onChange={setFilterStatus}
                  options={['Draft', 'Pending', 'Ongoing', 'Complete', 'Cancelled']}
                  allLabel="All Statuses"
                  width="135px"
                />

                <SearchableFilterDropdown 
                  value={projectFilterKey}
                  onChange={setProjectFilterKey}
                  options={projectOptions}
                  allLabel="All Projects"
                  width="155px"
                />

                <SearchableFilterDropdown 
                  value={clientFilter}
                  onChange={setClientFilter}
                  options={clientOptions}
                  allLabel="All Clients"
                  width="155px"
                />

                <SearchableFilterDropdown 
                  value={pmFilter}
                  onChange={setPmFilter}
                  options={pmOptions}
                  allLabel="All PMs"
                  width="140px"
                />

                <SearchableFilterDropdown 
                  value={paymentStatusFilter}
                  onChange={setPaymentStatusFilter}
                  options={['Fully Paid', 'Partially Paid', 'Unpaid']}
                  allLabel="All Payments"
                  width="140px"
                />

                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#64748b', cursor: 'pointer', userSelect: 'none' }}>
                  <input type="checkbox" checked={includeLeadDrafts} onChange={e => setIncludeLeadDrafts(e.target.checked)} />
                  Include Lead Drafts
                </label>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {isAnyFilterActive && (
                  <button 
                    className="btn btn-ghost btn-sm" 
                    onClick={handleClearFilters}
                    style={{ fontSize: '11px', color: 'var(--text-info)', border: '1px solid var(--border)' }}
                  >
                    Clear Filters
                  </button>
                )}
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Showing <strong>{filteredOrders.length}</strong> active BOQs
                </div>
                <TableViewOptions 
                  storageKey="orders"
                  columns={ORDERS_TABLE_COLUMNS}
                  visibleColumns={visibleColumns}
                  onToggleColumn={handleToggleColumn}
                  density={tableDensity}
                  onChangeDensity={handleChangeDensity}
                />
              </div>
            </div>

            {/* ORDERS BULK ACTIONS TOOLBAR */}
            {selectedPoNumbers.size > 0 && (
              <div style={{ padding: '10px 20px', background: 'rgba(59, 130, 246, 0.08)', borderBottom: '1px solid rgba(59, 130, 246, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', animation: 'fadeIn 0.2s ease' }}>
                <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>
                  {selectedPoNumbers.size} orders selected
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <button 
                    className="btn btn-sm btn-ghost" 
                    onClick={() => setSelectedPoNumbers(new Set())}
                    style={{ fontSize: '12px' }}
                  >
                    Cancel
                  </button>
                  
                  <button 
                    className="btn btn-sm btn-secondary" 
                    onClick={handleBulkRenameOrders}
                    style={{ fontSize: '12px' }}
                  >
                    Rename Quote Name
                  </button>
                  
                  <select 
                    className="form-control" 
                    style={{ width: '180px', height: '28px', fontSize: '12px', padding: '0 8px', display: 'inline-block', border: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                    onChange={e => {
                      if (e.target.value) {
                        handleBulkRelinkOrders(e.target.value);
                        e.target.value = ''; // Reset
                      }
                    }}
                  >
                    <option value="">Shift to Project...</option>
                    {Object.values(projects).map(p => (
                      <option key={p.key} value={p.key}>{p.name}</option>
                    ))}
                  </select>

                  <button 
                    className="btn btn-sm btn-danger" 
                    onClick={handleBulkDeleteOrders}
                    style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Trash2 size={12} />
                    Delete Selected ({selectedPoNumbers.size})
                  </button>
                </div>
              </div>
            )}

            {/* TIER 2: ORDERS LEDGER FULL-BLEED TABLE */}
            <div style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: '68vh', position: 'relative' }}>
              <table className={`table ${tableDensity === 'compact' ? 'density-compact' : ''}`} style={{ margin: 0, width: '100%', fontSize: tableDensity === 'compact' ? '11.5px' : '12.5px', borderCollapse: 'collapse' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ width: '40px', textAlign: 'center', padding: '10px 8px', verticalAlign: 'middle' }}>
                      <input 
                        type="checkbox" 
                        checked={sortedOrders.length > 0 && sortedOrders.every(o => selectedPoNumbers.has(o.id))}
                        onChange={() => toggleSelectAllPos(sortedOrders)}
                        style={{ cursor: 'pointer' }}
                      />
                    </th>
                    <th onClick={() => handleSort('id')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order ID {renderSortIcon('id')}</div>
                    </th>
                    <th onClick={() => handleSort('quote_name')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order Name {renderSortIcon('quote_name')}</div>
                    </th>
                    {visibleColumns.project !== false && (
                      <th onClick={() => handleSort('project')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Linked Project {renderSortIcon('project')}</div>
                      </th>
                    )}
                    {visibleColumns.client !== false && (
                      <th onClick={() => handleSort('client')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Client {renderSortIcon('client')}</div>
                      </th>
                    )}
                    {visibleColumns.pm !== false && (
                      <th onClick={() => handleSort('pm')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Project Manager {renderSortIcon('pm')}</div>
                      </th>
                    )}
                    {visibleColumns.margin !== false && (
                      <th onClick={() => handleSort('margin')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order Margin {renderSortIcon('margin')}</div>
                      </th>
                    )}
                    {visibleColumns.value !== false && (
                      <th onClick={() => handleSort('value')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order Value {renderSortIcon('value')}</div>
                      </th>
                    )}
                    {visibleColumns.paid !== false && (
                      <th onClick={() => handleSort('paid')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Amount Paid {renderSortIcon('paid')}</div>
                      </th>
                    )}
                    {visibleColumns.outstanding !== false && (
                      <th onClick={() => handleSort('outstanding')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Balance Outstanding {renderSortIcon('outstanding')}</div>
                      </th>
                    )}
                    {visibleColumns.status !== false && (
                      <th onClick={() => handleSort('status')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order Status {renderSortIcon('status')}</div>
                      </th>
                    )}
                    {visibleColumns.paymentStatus !== false && (
                      <th onClick={() => handleSort('paymentStatus')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Payment Status {renderSortIcon('paymentStatus')}</div>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {paginatedOrders.map(o => {
                    const cost = o.costValue || 0;
                    const retail = o.value || 0;
                    const margin = retail > 0 ? Math.round(((retail - cost) / retail) * 100) : 0;
                    const isLowMargin = margin < 39;
                    const isSelected = selectedPoNumbers.has(o.id);

                    const childSubs = subOrdersByParent[o.id] || subOrdersByParent[o.po_number] || [];
                    const hasChildSubs = childSubs.length > 0;
                    const isExpanded = expandedMasterOrders.has(o.id) || (debouncedSearchQuery && childSubs.some(sub => (sub.id || '').toLowerCase().includes(debouncedSearchQuery.toLowerCase())));

                    return (
                      <React.Fragment key={o.id}>
                        <tr 
                          className="clickable" 
                          onClick={() => handleOpenWorkspace(o)}
                          style={{
                            background: isSelected ? 'rgba(59, 130, 246, 0.08)' : (hasChildSubs ? 'rgba(59, 130, 246, 0.02)' : 'transparent'),
                            borderLeft: isSelected ? '3px solid #3b82f6' : '3px solid transparent'
                          }}
                        >
                          <td onClick={e => e.stopPropagation()} style={{ textAlign: 'center' }}>
                            <input 
                              type="checkbox" 
                              checked={selectedPoNumbers.has(o.id)}
                              onChange={(e) => toggleSelectPo(o.id, e)}
                              style={{ cursor: 'pointer' }}
                            />
                          </td>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600 }} onClick={e => e.stopPropagation()}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'nowrap' }}>
                              {hasChildSubs && (
                                <button
                                  type="button"
                                  style={{
                                    padding: 0,
                                    height: '20px',
                                    width: '20px',
                                    borderRadius: '4px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: isExpanded ? '#0f172a' : '#94a3b8',
                                    background: isExpanded ? '#f1f5f9' : 'transparent',
                                    border: '1px solid #e2e8f0',
                                    cursor: 'pointer',
                                    transition: 'all 0.15s ease'
                                  }}
                                  onClick={(e) => toggleExpandMaster(o.id, e)}
                                  title={isExpanded ? "Collapse Sub-Orders" : `Expand ${childSubs.length} Sub-Orders`}
                                >
                                  <ChevronRight 
                                    size={12} 
                                    style={{ 
                                      transform: isExpanded ? 'rotate(90deg)' : 'none', 
                                      transition: 'transform 0.15s ease' 
                                    }} 
                                  />
                                </button>
                              )}
                              <span 
                                style={{ 
                                  cursor: 'pointer', 
                                  textDecoration: 'none', 
                                  color: '#0f172a',
                                  fontSize: '11.5px',
                                  fontWeight: 600,
                                  padding: '2px 7px',
                                  borderRadius: '5px',
                                  background: '#f8fafc',
                                  border: '1px solid #e2e8f0',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  maxWidth: '125px',
                                  display: 'inline-block'
                                }} 
                                onClick={() => handleOpenWorkspace(o)}
                                title={o.id}
                              >
                                {formatCompactOrderId(o.id, o.po_number || o.poNumber)}
                              </span>
                              {hasChildSubs && (
                                <span 
                                  style={{ 
                                    fontSize: '9.5px', 
                                    padding: '2px 6px', 
                                    borderRadius: '4px', 
                                    border: '1px solid #e2e8f0', 
                                    background: '#f1f5f9', 
                                    color: '#475569', 
                                    fontWeight: 700,
                                    letterSpacing: '0.04em',
                                    textTransform: 'uppercase',
                                    whiteSpace: 'nowrap'
                                  }}
                                >
                                  {childSubs.length}P
                                </span>
                              )}
                            </div>
                          </td>
                          <td style={{ fontWeight: 600, color: '#0f172a' }}>{o.quote_name || 'Standard Quotation'}</td>
                          <td style={{ fontWeight: 600, color: '#334155', cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); navigate(`/projects/${o.projectKey}`); }}>
                            <span style={{ borderBottom: '1px dotted #cbd5e1' }}>{o.projectName}</span>
                          </td>
                          <td onClick={e => e.stopPropagation()}>
                            <ClientPeekCard clientName={o.projectClient} />
                          </td>
                          <td style={{ color: '#64748b' }}>{o.projectPm || '—'}</td>
                          <td style={{ fontWeight: 700, color: isLowMargin ? '#dc2626' : '#16a34a', fontFamily: 'monospace' }}>
                            {margin}%
                          </td>
                          <td style={{ fontWeight: 600, fontFamily: 'monospace', color: '#0f172a' }}>R {formatNum2(retail)}</td>
                          <td style={{ color: '#16a34a', fontFamily: 'monospace' }}>R {formatNum2(o.paid || 0)}</td>
                          <td style={{ fontWeight: 600, color: o.outstanding > 0 ? '#d97706' : '#94a3b8', fontFamily: 'monospace' }}>
                            R {formatNum2(o.outstanding || 0)}
                          </td>
                          <td>
                            <span className={`status-pill ${
                              o.status === 'Complete' ? 'complete' : o.status === 'Ongoing' ? 'ongoing' : o.status === 'Pending' ? 'pending' : 'draft'
                            }`}>
                              <span className="status-pill-dot" />
                              {o.status || 'Draft'}
                            </span>
                          </td>
                          <td>
                            <span className={`status-pill ${
                              o.paymentStatus === 'Fully Paid' ? 'complete' : o.paymentStatus === 'Partially Paid' ? 'partial' : 'draft'
                            }`}>
                              <span className="status-pill-dot" />
                              {o.paymentStatus || 'Unpaid'}
                            </span>
                          </td>
                        </tr>

                        {/* Hierarchical Sub-Orders List */}
                        {isExpanded && childSubs.map(sub => {
                          const subCost = sub.costValue || 0;
                          const subRetail = sub.value || 0;
                          const subMargin = subRetail > 0 ? Math.round(((subRetail - subCost) / subRetail) * 100) : 0;
                          const subPaid = sub.paid || 0;
                          const subOut = sub.outstanding || 0;
                          const isSubSelected = selectedPoNumbers.has(sub.id);

                          return (
                            <tr 
                              key={sub.id}
                              className="clickable"
                              onClick={() => handleOpenWorkspace(sub)}
                              style={{ 
                                background: isSubSelected ? 'rgba(59, 130, 246, 0.08)' : 'rgba(255, 255, 255, 0.015)',
                                borderLeft: isSubSelected ? '3px solid #3b82f6' : '3px solid transparent'
                              }}
                            >
                              <td onClick={e => e.stopPropagation()} style={{ textAlign: 'center' }}>
                                <input 
                                  type="checkbox" 
                                  checked={selectedPoNumbers.has(sub.id)}
                                  onChange={(e) => toggleSelectPo(sub.id, e)}
                                  style={{ cursor: 'pointer' }}
                                />
                              </td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, paddingLeft: '32px' }} onClick={e => e.stopPropagation()}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'nowrap' }}>
                                  <span style={{ color: '#94a3b8', fontSize: '11px', userSelect: 'none' }}>↳</span>
                                  <span 
                                    style={{ 
                                      cursor: 'pointer', 
                                      color: '#475569', 
                                      textDecoration: 'none',
                                      fontSize: '11px',
                                      fontWeight: 600,
                                      padding: '1px 6px',
                                      borderRadius: '4px',
                                      background: '#f8fafc',
                                      border: '1px solid #e2e8f0',
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      maxWidth: '120px'
                                    }} 
                                    onClick={() => handleOpenWorkspace(sub)}
                                    title={sub.id}
                                  >
                                    {formatCompactOrderId(sub.id, sub.po_number || sub.poNumber)}
                                  </span>
                                  <span 
                                    style={{ 
                                      fontSize: '9.5px', 
                                      padding: '1px 5px', 
                                      borderRadius: '4px', 
                                      border: '1px solid #e2e8f0', 
                                      background: '#f1f5f9', 
                                      color: '#64748b', 
                                      fontWeight: 600,
                                      whiteSpace: 'nowrap'
                                    }}
                                  >
                                    {sub.phase_name || sub.phaseName || `Phase ${sub.sub_order_index || 1}`}
                                  </span>
                                </div>
                              </td>
                              <td style={{ fontWeight: 500, color: '#475569' }}>{sub.quote_name || 'Phase Scope'}</td>
                              <td style={{ fontWeight: 500, color: '#475569', cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); navigate(`/projects/${sub.projectKey || o.projectKey}`); }}>
                                <span style={{ borderBottom: '1px dotted #cbd5e1' }}>{sub.projectName || o.projectName}</span>
                              </td>
                              <td onClick={e => e.stopPropagation()}>
                                <ClientPeekCard clientName={sub.projectClient || o.projectClient} />
                              </td>
                              <td style={{ color: '#94a3b8' }}>{sub.projectPm || o.projectPm || '—'}</td>
                              <td style={{ fontWeight: 600, color: subMargin < 39 ? '#dc2626' : '#16a34a', fontFamily: 'monospace' }}>
                                {subMargin}%
                              </td>
                              <td style={{ fontWeight: 600, fontFamily: 'monospace', color: '#0f172a' }}>R {formatNum2(subRetail)}</td>
                              <td style={{ color: '#16a34a', fontFamily: 'monospace' }}>R {formatNum2(subPaid)}</td>
                              <td style={{ fontWeight: 600, color: subOut > 0 ? '#d97706' : '#94a3b8', fontFamily: 'monospace' }}>
                                R {formatNum2(subOut)}
                              </td>
                              <td>
                                <span className={`status-pill ${
                                  sub.status === 'Complete' ? 'complete' : sub.status === 'Ongoing' ? 'ongoing' : sub.status === 'Pending' ? 'pending' : 'draft'
                                }`}>
                                  <span className="status-pill-dot" />
                                  {sub.status || 'Draft'}
                                </span>
                              </td>
                              <td>
                                <span className={`status-pill ${
                                  sub.paymentStatus === 'Fully Paid' ? 'complete' : sub.paymentStatus === 'Partially Paid' ? 'partial' : 'draft'
                                }`}>
                                  <span className="status-pill-dot" />
                                  {sub.paymentStatus || 'Unpaid'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}

                  {isStoreLoading && (
                    <tr>
                      <td colSpan={12} style={{ textAlign: 'center', padding: '48px' }}>
                        <OneToOneLoader size="lg" text="Loading live orders & quotations..." />
                      </td>
                    </tr>
                  )}
                  {!isStoreLoading && filteredOrders.length === 0 && (
                    <EmptyStateBanner
                      colSpan={12}
                      title="No orders or quotations found"
                      subtitle="No records matched your search terms or active status filters."
                      onClear={() => { setSearchQuery(''); setFilterStatus('All'); setSubOrderFilter('All'); }}
                      clearLabel="Reset search & filters"
                    />
                  )}
                </tbody>
                {sortedOrders.length > 0 && (() => {
                  const totalVal = sortedOrders.reduce((s, o) => s + (Number(o.value) || 0), 0);
                  const totalPaid = sortedOrders.reduce((s, o) => s + (Number(o.paid) || 0), 0);
                  const totalOut = sortedOrders.reduce((s, o) => s + (Number(o.outstanding) || 0), 0);
                  return (
                    <tfoot style={{ position: 'sticky', bottom: 0, background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)', zIndex: 5, boxShadow: '0 -2px 6px rgba(0,0,0,0.06)' }}>
                      <tr>
                        <td colSpan={6} style={{ fontWeight: 700, fontSize: '11px', color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em', padding: '12px 14px', whiteSpace: 'nowrap' }}>
                          LEDGER TOTAL ({sortedOrders.length} {sortedOrders.length === 1 ? 'Order' : 'Orders'})
                        </td>
                        <td style={{ fontWeight: 700, fontSize: '12px', color: blendedMarginCompany < 39 ? 'var(--text-danger)' : 'var(--text-success)', padding: '12px 12px', whiteSpace: 'nowrap' }}>
                          {blendedMarginCompany}%
                        </td>
                        <td style={{ fontWeight: 700, fontSize: '12.5px', color: 'var(--text-primary)', fontFamily: 'monospace', fontVariantNumeric: 'tabular-nums', padding: '12px 12px', whiteSpace: 'nowrap' }}>
                          R {formatNum2(totalVal)}
                        </td>
                        <td style={{ fontWeight: 700, fontSize: '12.5px', color: 'var(--text-success)', fontFamily: 'monospace', fontVariantNumeric: 'tabular-nums', padding: '12px 12px', whiteSpace: 'nowrap' }}>
                          R {formatNum2(totalPaid)}
                        </td>
                        <td style={{ fontWeight: 700, fontSize: '12.5px', color: totalOut > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)', fontFamily: 'monospace', fontVariantNumeric: 'tabular-nums', padding: '12px 12px', whiteSpace: 'nowrap' }}>
                          R {formatNum2(totalOut)}
                        </td>
                        <td colSpan={2} />
                      </tr>
                    </tfoot>
                  );
                })()}
              </table>
            </div>

            {/* TIER 3: INTEGRATED CARD FOOTER (High-Performance Paged Pagination Toolbar) */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 20px', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Showing <strong>{sortedOrders.length > 0 ? (ordersActivePage - 1) * (ordersPageSize === 'All' ? sortedOrders.length : Number(ordersPageSize)) + 1 : 0}</strong>–<strong>{Math.min(ordersActivePage * (ordersPageSize === 'All' ? sortedOrders.length : Number(ordersPageSize)), sortedOrders.length)}</strong> of <strong>{sortedOrders.length}</strong> orders
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                  <span>Rows per page:</span>
                  <select 
                    value={ordersPageSize} 
                    onChange={e => {
                      const val = e.target.value === 'All' ? 'All' : Number(e.target.value);
                      React.startTransition(() => {
                        setOrdersPageSize(val);
                        setOrdersCurrentPage(1);
                      });
                    }}
                    style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '12px', fontWeight: 600 }}
                  >
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                    <option value="All">All ({sortedOrders.length})</option>
                  </select>
                </div>
                {ordersPageSize !== 'All' && ordersTotalPages > 1 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <button 
                      type="button"
                      className="btn btn-ghost btn-sm" 
                      disabled={ordersActivePage <= 1} 
                      onClick={() => React.startTransition(() => setOrdersCurrentPage(1))}
                      style={{ padding: '4px 8px', fontSize: '11.5px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      title="First Page"
                    >
                      <ChevronsLeft size={13} /> First
                    </button>
                    <button 
                      type="button"
                      className="btn btn-ghost btn-sm" 
                      disabled={ordersActivePage <= 1} 
                      onClick={() => React.startTransition(() => setOrdersCurrentPage(p => Math.max(1, p - 1)))}
                      style={{ padding: '4px 8px', fontSize: '11.5px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      title="Previous Page"
                    >
                      <ChevronLeft size={13} /> Prev
                    </button>
                    <span style={{ fontSize: '12px', fontWeight: 600, padding: '0 8px', color: 'var(--text-primary)' }}>
                      Page {ordersActivePage} of {ordersTotalPages}
                    </span>
                    <button 
                      type="button"
                      className="btn btn-ghost btn-sm" 
                      disabled={ordersActivePage >= ordersTotalPages} 
                      onClick={() => React.startTransition(() => setOrdersCurrentPage(p => Math.min(ordersTotalPages, p + 1)))}
                      style={{ padding: '4px 8px', fontSize: '11.5px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      title="Next Page"
                    >
                      Next <ChevronRight size={13} />
                    </button>
                    <button 
                      type="button"
                      className="btn btn-ghost btn-sm" 
                      disabled={ordersActivePage >= ordersTotalPages} 
                      onClick={() => React.startTransition(() => setOrdersCurrentPage(ordersTotalPages))}
                      style={{ padding: '4px 8px', fontSize: '11.5px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      title="Last Page"
                    >
                      Last <ChevronsRight size={13} />
                    </button>
                  </div>
                )}
              </div>
            </div>

          </div>
          <CollapsibleAlertSidebar 
            module="orders" 
            onNavigate={(path, state) => {
              if (path === '/orders' && state?.selectedOrderId) {
                setSelectedOrderId(state.selectedOrderId);
                const targetOrd = allOrders.find(o => String(o.id) === String(state.selectedOrderId));
                setWorkspaceSubTab(targetOrd && checkIsSubOrder(targetOrd) ? 'boq' : 'pr');
                if (state.selectedProjectKey) setSelectedProjectKey(state.selectedProjectKey);
              } else {
                navigate(path, { state });
              }
            }}
            isCollapsed={isSidebarCollapsed}
            onToggle={() => setIsSidebarCollapsed(prev => !prev)}
          />
        </div>
        )
      ) : (
        
        /* THE STANDALONE SPECIFICATION SPREADSHEET ENGINE WORKSPACE */
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', width: '100%', minWidth: 0, boxShadow: '0 1px 3px rgba(0,0,0,0.02)', overflow: 'hidden' }}>
          <div style={{ padding: 'clamp(14px, 1.4vw, 24px)' }}>
            
            {/* WORKSPACE TOP NAV HEADER: 2-TIER FLUID PROPORTIONAL FLOW */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderBottom: '1px solid #e2e8f0', paddingBottom: '16px', marginBottom: '16px', width: '100%' }}>
              
              {/* TIER 1: ORDER TITLE & NAV (LEFT) + ACTIONS (RIGHT) */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', width: '100%' }}>
                <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <button 
                      className="btn btn-ghost btn-sm" 
                      style={{ padding: '4px 10px', height: 'auto', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', color: '#64748b', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px' }}
                      onClick={() => {
                        if (confirm('Exit Workspace? Ensure you have saved your revisions.')) setSelectedOrderId(null);
                      }}
                    >
                      <ArrowLeft size={13} /> Back to Ledger
                    </button>
                    {(location.state?.fromLeadId || currentOrderObj?.is_lead) && (
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        style={{ color: '#2563eb', borderColor: '#bfdbfe', background: '#eff6ff', fontWeight: 600 }}
                        onClick={() => navigate('/leads', { state: { openLeadId: location.state?.fromLeadId || currentOrderObj?.lead_id } })}
                      >
                        <ArrowLeft size={13} /> Back to Lead
                      </button>
                    )}
                    <span style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', background: '#f1f5f9', color: '#475569', padding: '3px 8px', borderRadius: '4px', fontWeight: 700, border: '1px solid #e2e8f0' }}>
                      ORDER & BOQ WORKSPACE
                    </span>
                  </div>
                  <h2 style={{ margin: '2px 0 0 0', fontSize: 'clamp(18px, 1.5vw, 22px)', color: '#0f172a', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span>{quoteName}</span> — <span style={{ color: '#475569', fontFamily: 'monospace' }}>{selectedOrderId}</span>
                  </h2>
                </div>

                {/* ACTION BUTTONS */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  {saveSuccessMsg && (
                    <div style={{
                      fontSize: '12px',
                      color: '#10b981',
                      background: 'rgba(16, 185, 129, 0.1)',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      {saveSuccessMsg}
                    </div>
                  )}

                  <button 
                    className="btn btn-ghost btn-sm" 
                    onClick={() => {
                      if (confirm('Discard edits and close workspace?')) setSelectedOrderId(null);
                    }}
                    disabled={isSavingOrder || isVaultGenerating}
                  >
                    Close
                  </button>
                  
                  <button 
                    className="btn btn-secondary btn-sm" 
                    onClick={() => handleSaveOrderSpreadsheet(false)}
                    disabled={isSavingOrder || isVaultGenerating}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: (isSavingOrder || isVaultGenerating) ? 'not-allowed' : 'pointer' }}
                    title="Instantly save all edits, line items, and pricing to database without Google Drive sync"
                  >
                    <Save size={14} /> {isSavingOrder ? 'Saving...' : 'Save & Update'}
                  </button>

                  <button 
                    className="btn btn-primary btn-sm" 
                    onClick={handleOpenVaultModal}
                    disabled={isSavingOrder || isVaultGenerating}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: (isSavingOrder || isVaultGenerating) ? 'not-allowed' : 'pointer' }}
                    title="Select and generate order documents to Google Drive (Documents/Latest)"
                  >
                    <FileText size={14} /> {isVaultGenerating ? '⏳ Generating Docs...' : 'Save & Document'}
                  </button>

                  <button 
                    className="btn btn-secondary btn-sm" 
                    onClick={() => setIsTechPackModalOpen(true)}
                    disabled={isSavingOrder || isVaultGenerating}
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '6px', 
                      background: 'rgba(24, 95, 165, 0.1)', 
                      borderColor: '#185fa5', 
                      color: 'var(--text-info)',
                      fontWeight: 600
                    }}
                    title="Build and export standardized One to One Technical Pack and handover specifications"
                  >
                    <BookOpen size={14} /> 📘 Technical Pack
                  </button>
                </div>
              </div>

              {/* SUB-ORDER GOVERNANCE BANNER */}
              {isSubOrderWorkspace && (
                <div style={{
                  background: 'linear-gradient(90deg, rgba(139, 92, 246, 0.12) 0%, rgba(59, 130, 246, 0.08) 100%)',
                  border: '1px solid rgba(139, 92, 246, 0.35)',
                  borderRadius: '8px',
                  padding: '12px 18px',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                  width: '100%'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '22px' }}>🔒</span>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '13.5px', color: '#8b5cf6', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span>Sub-Order Phase Workspace: {selectedOrderId}</span>
                        {(currentOrderObj.phase_name || currentOrderObj.phaseName) && (
                          <span style={{ background: 'rgba(139, 92, 246, 0.2)', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', color: '#8b5cf6', fontWeight: 700 }}>
                            {currentOrderObj.phase_name || currentOrderObj.phaseName}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        Line items, quantities, and Takeoff are centrally governed by Master Order <strong>{masterPoRef}</strong>. Edits to line items must be performed on the Master Order. Document Generator, Tech Packs, Payments, Logistics, and Invoicing are active for this phase.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-info)' }}
                    onClick={() => {
                      if (masterPoRef) {
                        const masterObj = Object.values(projects || {}).flatMap(p => Array.isArray(p.orders) ? p.orders : Object.values(p.orders || {})).find(o => String(o.id) === String(masterPoRef) || String(o.po_number || o.poNumber) === String(masterPoRef));
                        if (masterObj) handleOpenWorkspace(masterObj);
                        else setSelectedOrderId(masterPoRef);
                      }
                    }}
                  >
                    <span>↗ Switch to Master Order ({masterPoRef})</span>
                  </button>
                </div>
              )}

              {/* TIER 2: FINANCIAL VITALS GRID (FULL 100% WIDTH, PERCENTAGE PROPORTIONS, NO HARDCODED MIN-WIDTH) */}
              {(() => {
                const totalCost = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitCost || item.unit_cost) || 0)), 0);
                const totalRetailGross = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0)), 0);
                const totalCreditedRetail = (erpCreditedItems || []).reduce((s, item) => s + Math.abs(Number(item.totalRetail || 0)), 0);
                const netRetail = Math.max(0, totalRetailGross - totalCreditedRetail);
                const discountedRetail = Math.max(0, netRetail * (1 - (Number(orderDiscount) || 0) / 100));
                const overallMargin = discountedRetail > 0 ? Math.round(((discountedRetail - totalCost) / discountedRetail) * 100) : 0;
                
                // Calculate dynamic status and percentages
                let totalQtyForProc = 0;
                let totalProcQty = 0;
                let totalQtyForInv = 0;
                let totalInvQty = 0;
                let totalQtyForDel = 0;
                let totalDelQty = 0;

                activeOrderItems.filter(item => !item.is_credit && !item.isCredit).forEach(item => {
                  const q = Number(item.qty) || 0;
                  const isService = (item.itemType || item.item_type) === 'Service';
                  const invoiced = item.invoiceQty !== undefined ? item.invoiceQty : 0;

                  // Credit notes with WILL_NOT_REINVOICE settle the item's billing obligation
                  const itemCode = (item.code || '').trim().toUpperCase();
                  const itemOneOne = (item.oneOneCode || '').trim().toUpperCase();
                  const creditedSettledQty = orderCreditNotes
                    .filter(cn => cn.re_invoice_intent !== 'WILL_REINVOICE')
                    .flatMap(cn => cn.items || [])
                    .filter(it => {
                      const c = (it.code || '').trim().toUpperCase();
                      return c && (c === itemCode || (itemOneOne && c === itemOneOne));
                    })
                    .reduce((sum, it) => sum + Math.abs(Number(it.qtyAction || it.qty || 0)), 0);

                  const effectiveInvoiced = Math.min(q, (Number(invoiced) || 0) + creditedSettledQty);

                  if (isService) {
                    totalQtyForInv += q;
                    totalInvQty += effectiveInvoiced;
                    return;
                  }

                  totalQtyForProc += q;
                  totalQtyForInv += q;
                  totalQtyForDel += q;

                  const received = item.receivedQty !== undefined ? item.receivedQty : 0;
                  const delivered = item.deliveryQty !== undefined ? item.deliveryQty : 0;
                  const stockStatus = item.stockStatus !== undefined ? item.stockStatus : '';
                  const stockOnHand = item.stockOnHand !== undefined ? item.stockOnHand : (item.stock_on_hand !== undefined ? item.stock_on_hand : 0);

                  const effectiveProc = stockStatus === 'All Stock on Hand' 
                    ? q 
                    : stockStatus === 'Partial Stock on Hand'
                      ? Math.min(q, (Number(received) || 0) + (Number(stockOnHand) || 0))
                      : (Number(received) || 0);

                  totalProcQty += effectiveProc;
                  totalInvQty += effectiveInvoiced;
                  totalDelQty += Number(delivered) || 0;
                });

                const procPct = totalQtyForProc > 0 ? Math.round((totalProcQty / totalQtyForProc) * 100) : 100;
                const invPct = totalQtyForInv > 0 ? Math.round((totalInvQty / totalQtyForInv) * 100) : 0;
                const delPct = totalQtyForDel > 0 ? Math.round((totalDelQty / totalQtyForDel) * 100) : 100;

                const valueInclVat = discountedRetail * 1.15;
                let paymentStatus = 'Unpaid';
                if (orderPaidAmount > 0) {
                  if (orderPaidAmount >= valueInclVat - 1) {
                    paymentStatus = 'Fully Paid';
                  } else {
                    paymentStatus = 'Partially Paid';
                  }
                }

                let computedStatus = orderStatus || 'Pending';
                if (computedStatus !== 'Draft' && computedStatus !== 'Cancelled') {
                  const isFullyPaid = paymentStatus === 'Fully Paid';
                  if (orderPaidAmount === 0 && procPct === 0 && delPct === 0) {
                    computedStatus = 'Pending';
                  } else if (procPct === 100 && invPct === 100 && delPct === 100 && isFullyPaid) {
                    computedStatus = 'Complete';
                  } else {
                    computedStatus = 'Ongoing';
                  }
                }

                const balanceOutstanding = Math.max(0, valueInclVat - Number(orderPaidAmount));

                return (
                  <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))', 
                    gap: '8px', 
                    background: 'rgba(255,255,255,0.7)', 
                    padding: '8px 12px', 
                    borderRadius: 'var(--radius-md)', 
                    border: '1px solid var(--border)', 
                    width: '100%' 
                  }}>
                    <div style={{ textAlign: 'center', borderRight: '1px solid var(--border)', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <span style={{ fontSize: '9px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.5px' }}>Order Status</span>
                      <span className={`badge ${computedStatus === 'Complete' ? 'b-success' : computedStatus === 'Ongoing' ? 'b-info' : computedStatus === 'Pending' ? 'b-warning' : 'b-default'}`} style={{ fontSize: '10px', display: 'inline-block', marginTop: '2px' }}>{computedStatus}</span>
                    </div>
                    <div style={{ borderRight: '1px solid var(--border)', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '2px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9.5px', fontWeight: 600, padding: '1px 5px', borderRadius: '3px', background: 'rgba(74, 222, 128, 0.08)', color: '#4ade80' }}>
                        <span>Proc:</span> <span style={{ color: 'var(--text-primary)' }}>{procPct}%</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9.5px', fontWeight: 600, padding: '1px 5px', borderRadius: '3px', background: 'rgba(245, 158, 11, 0.08)', color: '#f59e0b' }}>
                        <span>Inv:</span> <span style={{ color: 'var(--text-primary)' }}>{invPct}%</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9.5px', fontWeight: 600, padding: '1px 5px', borderRadius: '3px', background: 'rgba(96, 165, 250, 0.08)', color: '#60a5fa' }}>
                        <span>Del:</span> <span style={{ color: 'var(--text-primary)' }}>{delPct}%</span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'center', borderRight: '1px solid var(--border)', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <span style={{ fontSize: '9px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.5px' }}>Order Value</span>
                      <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginTop: '2px' }}>R {formatNum2(valueInclVat)}</span>
                      {totalCreditedRetail > 0 && (
                        <span style={{ fontSize: '8px', color: 'var(--text-danger)', fontWeight: 600 }}>
                          Credited: -R {formatNum2(totalCreditedRetail * 1.15)}
                        </span>
                      )}
                    </div>
                    <div style={{ textAlign: 'center', borderRight: '1px solid var(--border)', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <span style={{ fontSize: '9px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.5px' }}>Value Paid</span>
                      <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-success)', display: 'block', marginTop: '2px' }}>R {formatNum2(orderPaidAmount)}</span>
                    </div>
                    <div style={{ textAlign: 'center', borderRight: '1px solid var(--border)', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <span style={{ fontSize: '9px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.5px' }}>Outstanding</span>
                      <span style={{ fontSize: '12.5px', fontWeight: 700, color: balanceOutstanding > 0 ? 'var(--text-warning)' : 'var(--text-success)', display: 'block', marginTop: '2px' }}>R {formatNum2(balanceOutstanding)}</span>
                    </div>
                    <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <span style={{ fontSize: '9px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.5px' }}>Margin</span>
                      <span style={{ fontSize: '12.5px', fontWeight: 700, color: overallMargin < 39 ? 'var(--text-danger)' : 'var(--text-success)', display: 'block', marginTop: '2px' }}>{overallMargin}%</span>
                    </div>
                  </div>
                );
              })()}
            </div>


            {/* CSS STYLE INJECTIONS FOR ENHANCED LEGIBILITY & SPACING */}
            <style>{`
              @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
              }
              .boq-cell-input {
                padding: 6px 10px !important;
                font-size: 13.5px !important;
                height: 36px !important;
                background: transparent !important;
                border: 1px solid transparent !important;
                color: var(--text-primary) !important;
                border-radius: 0px !important;
                width: 100% !important;
                outline: none !important;
              }
              .boq-cell-input:hover {
                border: 1px solid var(--border) !important;
              }
              .boq-cell-input:focus {
                border: 2px solid #185fa5 !important;
                background: rgba(24, 95, 165, 0.05) !important;
                border-radius: 2px !important;
              }
              .boq-table th {
                padding: 12px 14px !important;
                font-size: 13px !important;
                font-weight: 600 !important;
                text-transform: uppercase !important;
                letter-spacing: 0.5px !important;
                background: var(--bg-secondary) !important;
                color: var(--text-secondary) !important;
                border-bottom: 2px solid var(--border-strong) !important;
                position: sticky !important;
                top: 0 !important;
                z-index: 10 !important;
              }
              .boq-table td {
                padding: 6px 8px !important;
                vertical-align: middle !important;
                border-bottom: 1px solid var(--border) !important;
              }
            `}</style>

            {/* DYNAMIC SEGMENTED WORKSPACE TAB CONTROL (ARCHITECTURAL STUDIO PILL CONTROL) */}
            <div style={{ display: 'flex', background: '#f8fafc', padding: '4px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '16px', gap: '4px', overflowX: 'auto', scrollbarWidth: 'thin', width: '100%' }}>
              <button 
                className="btn btn-sm"
                style={{ 
                  borderRadius: '6px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  padding: '6px 12px', 
                  fontSize: '12px', 
                  whiteSpace: 'nowrap', 
                  flexShrink: 0,
                  border: 'none',
                  background: workspaceSubTab === 'pr' ? '#0f172a' : 'transparent',
                  color: workspaceSubTab === 'pr' ? '#ffffff' : '#64748b',
                  fontWeight: workspaceSubTab === 'pr' ? 600 : 500
                }}
                onClick={() => setWorkspaceSubTab('pr')}
              >
                <ClipboardList size={13} /> 📋 PR (Registration)
              </button>
              <button 
                className="btn btn-sm"
                style={{ 
                  borderRadius: '6px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  padding: '6px 12px', 
                  fontSize: '12px', 
                  whiteSpace: 'nowrap', 
                  flexShrink: 0,
                  border: 'none',
                  background: workspaceSubTab === 'takeoff' ? '#0f172a' : 'transparent',
                  color: workspaceSubTab === 'takeoff' ? '#ffffff' : '#64748b',
                  fontWeight: workspaceSubTab === 'takeoff' ? 600 : 500
                }}
                onClick={() => setWorkspaceSubTab('takeoff')}
              >
                <Sparkles size={13} /> ⚡ Takeoff & Spec
              </button>
              <button 
                className="btn btn-sm"
                style={{ 
                  borderRadius: '6px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  padding: '6px 12px', 
                  fontSize: '12px', 
                  whiteSpace: 'nowrap', 
                  flexShrink: 0,
                  border: 'none',
                  background: workspaceSubTab === 'boq' ? '#0f172a' : 'transparent',
                  color: workspaceSubTab === 'boq' ? '#ffffff' : '#64748b',
                  fontWeight: workspaceSubTab === 'boq' ? 600 : 500
                }}
                onClick={() => setWorkspaceSubTab('boq')}
              >
                <FileSpreadsheet size={13} /> 📊 BOQ Spreadsheet
              </button>
              <button 
                className="btn btn-sm"
                style={{ 
                  borderRadius: '6px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  padding: '6px 12px', 
                  fontSize: '12px', 
                  whiteSpace: 'nowrap', 
                  flexShrink: 0,
                  border: 'none',
                  background: workspaceSubTab === 'doc_gen' ? '#0f172a' : 'transparent',
                  color: workspaceSubTab === 'doc_gen' ? '#ffffff' : '#64748b',
                  fontWeight: workspaceSubTab === 'doc_gen' ? 600 : 500
                }}
                onClick={() => setWorkspaceSubTab('doc_gen')}
              >
                <FileText size={13} /> 📄 Docs & Generator
              </button>
              <button 
                className="btn btn-sm"
                style={{ 
                  borderRadius: '6px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  padding: '6px 12px', 
                  fontSize: '12px', 
                  whiteSpace: 'nowrap', 
                  flexShrink: 0,
                  border: 'none',
                  background: workspaceSubTab === 'files' ? '#0f172a' : 'transparent',
                  color: workspaceSubTab === 'files' ? '#ffffff' : '#64748b',
                  fontWeight: workspaceSubTab === 'files' ? 600 : 500
                }}
                onClick={() => setWorkspaceSubTab('files')}
              >
                <Folder size={13} /> 📁 Drive & Files
              </button>
              <button 
                className="btn btn-sm"
                style={{ 
                  borderRadius: '6px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  padding: '6px 12px', 
                  fontSize: '12px', 
                  whiteSpace: 'nowrap', 
                  flexShrink: 0,
                  border: 'none',
                  background: workspaceSubTab === 'operations' ? '#0f172a' : 'transparent',
                  color: workspaceSubTab === 'operations' ? '#ffffff' : '#64748b',
                  fontWeight: workspaceSubTab === 'operations' ? 600 : 500
                }}
                onClick={() => setWorkspaceSubTab('operations')}
              >
                <Truck size={13} /> 🚀 Operations & Fulfillment Hub
              </button>
              <button 
                className="btn btn-sm"
                style={{ 
                  borderRadius: '6px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  padding: '6px 12px', 
                  fontSize: '12px', 
                  whiteSpace: 'nowrap', 
                  flexShrink: 0,
                  border: 'none',
                  background: workspaceSubTab === 'audits' ? '#0f172a' : 'transparent',
                  color: workspaceSubTab === 'audits' ? '#ffffff' : '#64748b',
                  fontWeight: workspaceSubTab === 'audits' ? 600 : 500
                }}
                onClick={() => setWorkspaceSubTab('audits')}
              >
                <History size={13} /> 📜 Revisions & Audits
              </button>
            </div>

            {/* SUB-TAB: PROJECT REGISTRATION (PR) */}
            {workspaceSubTab === 'pr' && (
              <div>
                <fieldset disabled={isSubOrderWorkspace} style={{ border: 'none', padding: 0, margin: 0, minWidth: 0 }}>
                {/* PROJECT REGISTRATION & METADATA VITALS COLLAPSIBLE BLOCK */}
                <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px', marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '10px', marginBottom: '12px' }}>
                    <h3 style={{ margin: 0, fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-info)' }}>
                      📋 Project Registration Form & Metadata Vitals
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button 
                        className="btn btn-secondary btn-xs"
                        onClick={() => setWorkspaceSubTab('takeoff')}
                        style={{ padding: '2px 8px', fontSize: '11px', color: 'var(--text-info)', display: 'flex', alignItems: 'center', gap: '4px' }}
                        title="Open Takeoff & Spec Engine to count fixtures and generate items"
                      >
                        <Sparkles size={11} /> ⚡ Populate from Takeoff & Spec
                      </button>
                      {isSubOrderWorkspace && (
                        <span style={{ fontSize: '11px', fontWeight: 600, color: '#b45309', background: '#fef3c7', border: '1px solid #fde68a', padding: '2px 8px', borderRadius: '6px' }}>
                          Read-Only (Inherited from Master Order)
                        </span>
                      )}
                    </div>
                  </div>
                  
                  {true && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {/* TOP ROW: REP & PM VITALS */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', background: 'rgba(139, 92, 246, 0.05)', padding: '10px', borderRadius: '4px', border: '1px solid rgba(139, 92, 246, 0.15)' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-secondary)', marginBottom: '3px', textTransform: 'uppercase' }}>PM Name</label>
                          <select 
                            className="form-control" 
                            style={{ height: '26px', fontSize: '11.5px', padding: '2px 6px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
                            value={pmName} 
                            onChange={e => {
                              const val = e.target.value;
                              setPmName(val);
                              setOneOneRep(val);
                              const found = (projectManagers || []).find(pm => pm.name === val);
                              if (found) {
                                setPmPhone(found.phone || '');
                                setPmEmail(found.email || '');
                              }
                              // Auto-select matching Division
                              const n = val.toLowerCase();
                              if (n.includes('ryan')) setDivision('MODUS PROFESSIONAL ( Ryan )');
                              else if (n.includes('thando')) setDivision('MODUS SIGNATURE ( Thando )');
                              else if (n.includes('peer') || n.includes('jon') || n.includes('made')) setDivision('MADE ( Jon-Peer)');
                              else if (n.includes('luxe')) setDivision('LUXELINE');
                              else if (n.includes('dani') || n.includes('daniel')) setDivision('MODUS PROJECTS ( Dani )');
                            }}
                          >
                            <option value="">Select Project Manager...</option>
                            {(projectManagers || []).map(pm => (
                              <option key={pm.id} value={pm.name}>{pm.name} {pm.active === false ? '(Inactive)' : ''}</option>
                            ))}
                            {pmName && !(projectManagers || []).some(pm => pm.name === pmName) && (
                              <option value={pmName}>{pmName}</option>
                            )}
                          </select>
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-secondary)', marginBottom: '3px', textTransform: 'uppercase' }}>Division / Team</label>
                          <select 
                            className="form-control" 
                            style={{ height: '26px', fontSize: '11.5px', padding: '2px 6px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
                            value={division} 
                            onChange={e => setDivision(e.target.value)}
                          >
                            <option value="">Auto-Detect (PM Name)</option>
                            <option value="MODUS PROFESSIONAL ( Ryan )">MODUS PROFESSIONAL ( Ryan )</option>
                            <option value="MOOD STORES">MOOD STORES</option>
                            <option value="MODUS PROJECTS ( Dani )">MODUS PROJECTS ( Dani )</option>
                            <option value="PROJECTS (Dani own)">PROJECTS (Dani own)</option>
                            <option value="MODUS SIGNATURE ( Thando )">MODUS SIGNATURE ( Thando )</option>
                            <option value="MADE ( Jon-Peer)">MADE ( Jon-Peer)</option>
                            <option value="LUXELINE">LUXELINE</option>
                            <option value="INTERNAL - Office">INTERNAL - Office</option>
                          </select>
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-secondary)', marginBottom: '3px', textTransform: 'uppercase' }}>PM Mobile</label>
                          <input 
                            type="text" 
                            className="form-control" 
                            style={{ height: '26px', fontSize: '11.5px', padding: '2px 6px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
                            value={pmPhone} 
                            onChange={e => setPmPhone(e.target.value)} 
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-secondary)', marginBottom: '3px', textTransform: 'uppercase' }}>PM Email</label>
                          <input 
                            type="text" 
                            className="form-control" 
                            style={{ height: '26px', fontSize: '11.5px', padding: '2px 6px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
                            value={pmEmail} 
                            onChange={e => setPmEmail(e.target.value)} 
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-secondary)', marginBottom: '3px', textTransform: 'uppercase' }}>Date Registered</label>
                          <input 
                            type="text" 
                            className="form-control" 
                            style={{ height: '26px', fontSize: '11.5px', padding: '2px 6px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
                            value={orderDate} 
                            onChange={e => setOrderDate(e.target.value)} 
                          />
                        </div>
                      </div>

                      {/* MIDDLE SECTION: CUSTOMER DETAILS vs DELIVERY ADDRESS */}
                      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: '15px' }}>
                        {/* CUSTOMER DETAILS CONTAINER */}
                        <div style={{ background: 'rgba(0,0,0,0.1)', padding: '10px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                          <span style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--text-info)', display: 'block', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            Customer Details
                          </span>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                            <div style={{ gridColumn: 'span 2', marginBottom: '2px' }}>
                              <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-info)', marginBottom: '2px', fontWeight: 600 }}>Linked Contact (Select to Auto-Fill)</label>
                              <select 
                                className="form-control" 
                                style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                                value={combinedContacts.find(c => c.name === clientContact)?.name || ''}
                                onChange={e => {
                                  const contact = combinedContacts.find(c => c.name === e.target.value);
                                  if (contact) {
                                    setClientContact(contact.name);
                                    setClientCompany(contact.company || '');
                                    setClientPhone(contact.phone || '');
                                    setClientEmail(contact.email || '');
                                  }
                                }}
                              >
                                <option value="">-- Choose from Contacts CRM --</option>
                                {combinedContacts.map(c => (
                                  <option key={c.id} value={c.name}>{c.name} ({c.company || 'Private'})</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Company Name</label>
                              <input 
                                type="text" 
                                className="form-control" 
                                style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                                value={clientCompany} 
                                onChange={e => setClientCompany(e.target.value)} 
                              />
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Contact Person</label>
                              <input 
                                type="text" 
                                className="form-control" 
                                style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                                value={clientContact} 
                                onChange={e => setClientContact(e.target.value)} 
                              />
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Mobile Phone</label>
                              <input 
                                type="text" 
                                className="form-control" 
                                style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                                value={clientPhone} 
                                onChange={e => setClientPhone(e.target.value)} 
                              />
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Email Address</label>
                              <input 
                                type="text" 
                                className="form-control" 
                                style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                                value={clientEmail} 
                                onChange={e => setClientEmail(e.target.value)} 
                              />
                            </div>
                          </div>
                        </div>

                        {/* DELIVERY ADDRESS CONTAINER */}
                        <div style={{ background: 'rgba(0,0,0,0.1)', padding: '10px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                          <span style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--text-info)', display: 'block', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            Delivery Details
                          </span>
                          <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Delivery Address</label>
                          <textarea 
                            className="form-control" 
                            rows={2} 
                            style={{ fontSize: '11px', padding: '4px 6px', resize: 'vertical', minHeight: '52px', lineHeight: '1.4' }}
                            value={deliveryAddress} 
                            onChange={e => setDeliveryAddress(e.target.value)}
                          />
                        </div>
                      </div>

                      {/* LOWER SECTION: PROJECT VITALS vs BILLING DETAILS */}
                      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: '15px' }}>
                        {/* PROJECT DETAILS CONTAINER */}
                        <div style={{ background: 'rgba(0,0,0,0.1)', padding: '10px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                          <span style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--text-info)', display: 'block', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            Project Details
                          </span>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '8px' }}>
                            <div style={{ gridColumn: 'span 3' }}>
                              <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-info)', marginBottom: '2px', fontWeight: 600 }}>Project Name</label>
                              <select 
                                className="form-control" 
                                style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                                value={selectedProjectKey || Object.keys(projects).find(k => projects[k].name === projectFullName) || ''}
                                onChange={e => {
                                  const projKey = e.target.value;
                                  setSelectedProjectKey(projKey);
                                  const proj = projects[projKey];
                                  if (proj) {
                                    setProjectFullName(proj.name);
                                    setProjectTier(proj.offering || 'Signature');
                                    setProjectSize(proj.sqm || '—');
                                    setPmName(proj.pm || '');
                                    
                                    if (proj.deliveryAddress) {
                                      setDeliveryAddress(proj.deliveryAddress);
                                    }
                                    if (proj.billingDetails) {
                                      setBillingDetails(proj.billingDetails);
                                    }

                                    // If no client is set yet, default from project
                                    if (!clientContact && !clientCompany && proj.client) {
                                      setClientContact(proj.client);
                                      const contact = contacts.find(c => c.name === proj.client);
                                      if (contact) {
                                        setClientCompany(contact.company || '');
                                        setClientPhone(contact.phone || '');
                                        setClientEmail(contact.email || '');
                                      }
                                    }
                                  } else {
                                    setProjectFullName('');
                                    setProjectTier('');
                                    setProjectSize('—');
                                    setPmName('');
                                    setDeliveryAddress('');
                                    setBillingDetails('');
                                  }
                                }}
                              >
                                <option value="">-- Client Direct / No Project --</option>
                                {Object.values(projects).filter(p => p.projectType !== 'Client-Direct').map(p => (
                                  <option key={p.key} value={p.key}>{p.name}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Project Tier</label>
                              <input 
                                type="text" 
                                className="form-control" 
                                style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                                value={projectTier} 
                                onChange={e => setProjectTier(e.target.value)} 
                              />
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Project Size (sqm)</label>
                              <input 
                                type="text" 
                                className="form-control" 
                                style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                                value={projectSize} 
                                onChange={e => setProjectSize(e.target.value)} 
                              />
                            </div>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '8px' }}>
                            <div style={{ gridColumn: 'span 4' }}>
                              <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Quote Name</label>
                              <input 
                                type="text" 
                                className="form-control" 
                                style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                                value={quoteName} 
                                onChange={e => setQuoteName(e.target.value)} 
                              />
                            </div>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginTop: '8px', marginBottom: '8px' }}>
                            <div style={{ gridColumn: 'span 2' }}>
                              <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>PF Number & Date</label>
                              <div style={{ display: 'flex', gap: '4px' }}>
                                <input 
                                  type="text" 
                                  placeholder="PF Number" 
                                  className="form-control" 
                                  style={{ height: '24px', fontSize: '11px', flex: 1, padding: '2px 6px' }}
                                  value={pfNumber} 
                                  onChange={e => setPfNumber(e.target.value)}
                                />
                                <input 
                                  type="date" 
                                  className="form-control" 
                                  style={{ height: '24px', fontSize: '11px', width: '95px', padding: '2px 4px', colorScheme: 'dark' }}
                                  value={pfDate} 
                                  onChange={e => setPfDate(e.target.value)}
                                />
                              </div>
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Project Class</label>
                              <input 
                                type="text" 
                                className="form-control" 
                                style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                                value={projectClass} 
                                onChange={e => setProjectClass(e.target.value)} 
                              />
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Quotation Sent</label>
                              <input 
                                type="date" 
                                className="form-control" 
                                style={{ height: '24px', fontSize: '11px', padding: '2px 6px', colorScheme: 'dark' }}
                                value={quotationSentDate} 
                                onChange={e => setQuotationSentDate(e.target.value)} 
                              />
                            </div>
                            <div style={{ gridColumn: 'span 4' }}>
                              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>
                                <span>File Source</span>
                                {fileSource && (
                                  <a 
                                    href={fileSource.startsWith('http') ? fileSource : `https://${fileSource}`} 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    style={{ color: 'var(--text-info)', textDecoration: 'underline', fontWeight: 600, fontSize: '9.5px' }}
                                  >
                                    🔗 Open Link
                                  </a>
                                )}
                              </label>
                              <input 
                                type="text" 
                                className="form-control" 
                                placeholder="Paste link to file source here..."
                                style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                                value={fileSource} 
                                onChange={e => setFileSource(e.target.value)} 
                              />
                            </div>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                            <div>
                              <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Electrician Name & Mobile</label>
                              <div style={{ display: 'flex', gap: '4px' }}>
                                <input 
                                  type="text" 
                                  className="form-control" 
                                  placeholder="Name" 
                                  style={{ height: '24px', fontSize: '11px', padding: '2px 6px', flex: 1 }}
                                  value={electrician} 
                                  onChange={e => setElectrician(e.target.value)} 
                                />
                                <input 
                                  type="text" 
                                  className="form-control" 
                                  placeholder="Mobile" 
                                  style={{ height: '24px', fontSize: '11px', padding: '2px 6px', width: '90px' }}
                                  value={electricianPhone} 
                                  onChange={e => setElectricianPhone(e.target.value)} 
                                />
                              </div>
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Contractor Name & Mobile</label>
                              <div style={{ display: 'flex', gap: '4px' }}>
                                <input 
                                  type="text" 
                                  className="form-control" 
                                  placeholder="Name" 
                                  style={{ height: '24px', fontSize: '11px', padding: '2px 6px', flex: 1 }}
                                  value={contractor} 
                                  onChange={e => setContractor(e.target.value)} 
                                />
                                <input 
                                  type="text" 
                                  className="form-control" 
                                  placeholder="Mobile" 
                                  style={{ height: '24px', fontSize: '11px', padding: '2px 6px', width: '90px' }}
                                  value={contractorPhone} 
                                  onChange={e => setContractorPhone(e.target.value)} 
                                />
                              </div>
                            </div>
                            <div style={{ gridColumn: 'span 2' }}>
                              <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Interior Designer Name & Mobile</label>
                              <div style={{ display: 'flex', gap: '4px' }}>
                                <input 
                                  type="text" 
                                  className="form-control" 
                                  placeholder="Designer Name" 
                                  style={{ height: '24px', fontSize: '11px', padding: '2px 6px', flex: 1 }}
                                  value={interiorDesigner} 
                                  onChange={e => setInteriorDesigner(e.target.value)} 
                                />
                                <input 
                                  type="text" 
                                  className="form-control" 
                                  placeholder="Designer Mobile" 
                                  style={{ height: '24px', fontSize: '11px', padding: '2px 6px', width: '120px' }}
                                  value={interiorDesignerPhone} 
                                  onChange={e => setInteriorDesignerPhone(e.target.value)} 
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* BILLING DETAILS CONTAINER */}
                        <div style={{ background: 'rgba(0,0,0,0.1)', padding: '10px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                          <span style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--text-info)', display: 'block', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            Billing Details
                          </span>
                          <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Billing Address & Terms</label>
                          <textarea 
                            className="form-control" 
                            rows={5} 
                            style={{ fontSize: '11px', padding: '4px 6px', resize: 'vertical', minHeight: '114px', lineHeight: '1.4' }}
                            value={billingDetails} 
                            onChange={e => setBillingDetails(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                </fieldset>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                  {!isSubOrderWorkspace && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setWorkspaceSubTab('takeoff')}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      Continue to Takeoff & Spec →
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* SUB-TAB 0: TAKEOFF & SPECIFICATION ENGINE */}
            {workspaceSubTab === 'takeoff' && (
              isSubOrderWorkspace ? (
                <div style={{
                  padding: '48px 24px',
                  textAlign: 'center',
                  background: 'var(--bg-primary)',
                  borderRadius: '8px',
                  border: '1px solid var(--border)',
                  maxWidth: '680px',
                  margin: '36px auto'
                }}>
                  <div style={{ fontSize: '38px', marginBottom: '12px' }}>🔒</div>
                  <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Takeoff & Specification Locked for Sub-Orders
                  </h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 20px 0' }}>
                    Fittings, quantities, and room specifications are centrally mastered on <strong>{masterPoRef}</strong>. Line item changes must be executed on the Master Order to prevent scope conflicts across phases.
                  </p>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      if (masterPoRef) {
                        const masterObj = Object.values(projects || {}).flatMap(p => Array.isArray(p.orders) ? p.orders : Object.values(p.orders || {})).find(o => String(o.id) === String(masterPoRef) || String(o.po_number || o.poNumber) === String(masterPoRef));
                        if (masterObj) handleOpenWorkspace(masterObj);
                        else setSelectedOrderId(masterPoRef);
                      }
                    }}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    ↗ Switch to Master Order ({masterPoRef})
                  </button>
                </div>
              ) : (
                <TakeoffSpecEngine
                  orderId={selectedOrderId}
                  projectKey={selectedProjectKey}
                  orderSupplier={orderSupplier}
                  initialTakeoffData={takeoffData}
                  orderNotes={orderNotes}
                  onUpdateOrderNotes={setOrderNotes}
                  onSaveTakeoffData={handleSaveTakeoffData}
                  onGenerateBOQ={handleGenerateBOQFromTakeoff}
                />
              )
            )}

            {workspaceSubTab === 'boq' && (
              
              /* SUB-TAB 1: BOQ SPREADSHEET ENGINE */
              <div>

                {(() => {
                  const totalCost = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitCost || item.unit_cost) || 0)), 0);
                  const totalRetailGross = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0)), 0);
                  const totalCreditedRetail = (erpCreditedItems || []).reduce((s, item) => s + Math.abs(Number(item.totalRetail || 0)), 0);
                  const totalRetail = Math.max(0, totalRetailGross - totalCreditedRetail);
                  const totalTrade = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitTrade || item.unit_trade) || 0)), 0);
                  const discountedRetail = Math.max(0, totalRetail * (1 - (Number(orderDiscount) || 0) / 100));
                  const overallMargin = discountedRetail > 0 ? Math.round(((discountedRetail - totalCost) / discountedRetail) * 100) : 0;
                  const effectiveVatPercent = orderVatPercent !== null && orderVatPercent !== undefined ? Number(orderVatPercent) : 15;
                  const finalGrossInclVat = discountedRetail * (1 + (effectiveVatPercent / 100));
                  const balanceOutstanding = Math.max(0, finalGrossInclVat - Number(orderPaidAmount));

                  const defaultDepositRate = (finalGrossInclVat < 10000 && finalGrossInclVat > 0) ? 100 : 70;
                  const effectiveDepositPercent = orderDepositPercent !== null && orderDepositPercent !== undefined 
                    ? Number(orderDepositPercent) 
                    : defaultDepositRate;
                  const calculatedDepositVal = finalGrossInclVat * (effectiveDepositPercent / 100);
                  const calculatedBalanceVal = Math.max(0, finalGrossInclVat - calculatedDepositVal);

                  const hasLowMargins = activeOrderItems.filter(item => !(item.is_credit || item.isCredit)).some(item => {
                    const cost = Number(item.unitCost || item.unit_cost) || 0;
                    const retail = Number(item.unitRetail || item.unit_retail) || 0;
                    if (retail === 0) return false;
                    return (((retail - cost) / retail) * 100) < 39;
                  });

                  // Compile Area Subtotals
                  const areaTotals = {};
                  activeOrderItems.forEach(item => {
                    const areaName = item.area || 'General';
                    const lineCost = (Number(item.qty) || 0) * (Number(item.unitCost || item.unit_cost) || 0);
                    const lineRetail = (Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0);
                    
                    if (!areaTotals[areaName]) {
                      areaTotals[areaName] = { cost: 0, retail: 0 };
                    }
                    areaTotals[areaName].cost += lineCost;
                    areaTotals[areaName].retail += lineRetail;
                  });

                  return (
                    <>
                      {/* VITAL METRICS CARD GRID */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px', marginBottom: '20px' }}>
                        <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Cost Price</span>
                          <span style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)', display: 'block', margin: '4px 0' }}>R {formatNum2(totalCost)}</span>
                          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>Supplier cost EX VAT</span>
                        </div>

                        <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Billed Retail EX VAT</span>
                          <span style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)', display: 'block', margin: '4px 0' }}>R {formatNum2(totalRetail)}</span>
                          <span style={{ fontSize: '10px', color: totalCreditedRetail > 0 ? 'var(--text-danger)' : 'var(--text-tertiary)' }}>
                            {totalCreditedRetail > 0 ? `Less CN: -R ${formatNum2(totalCreditedRetail)}` : 'Subtotal before discount'}
                          </span>
                        </div>

                        <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Volume Discount (%)</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                            <input 
                              type="number"
                              className="form-control"
                              style={{ padding: '2px 6px', fontSize: '13px', width: '56px', height: '28px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
                              value={orderDiscount}
                              onChange={e => setOrderDiscount(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                            />
                            <span style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>%</span>
                          </div>
                          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', marginTop: '2px' }}>Reduces final retail price</span>
                        </div>

                        {/* VAT RATE (%) */}
                        <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>VAT Rate (%)</span>
                            <span style={{ fontSize: '10px', fontWeight: 700, color: effectiveVatPercent === 0 ? 'var(--text-warning)' : 'var(--text-info)' }}>
                              {effectiveVatPercent === 0 ? '0% (Export)' : `${effectiveVatPercent}%`}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                            <input 
                              type="number"
                              min="0"
                              max="100"
                              className="form-control"
                              style={{ padding: '2px 4px', fontSize: '13px', width: '48px', height: '28px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)', fontWeight: 700 }}
                              value={effectiveVatPercent}
                              onChange={e => setOrderVatPercent(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                            />
                            <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>%</span>
                            <div style={{ display: 'flex', gap: '2px', marginLeft: 'auto' }}>
                              <button 
                                type="button"
                                title="Zero VAT (Foreign currency / Export)"
                                onClick={() => setOrderVatPercent(0)}
                                className="btn btn-ghost btn-xs"
                                style={{ padding: '1px 3px', fontSize: '9.5px', height: '22px', background: effectiveVatPercent === 0 ? 'rgba(245, 158, 11, 0.15)' : 'transparent', color: effectiveVatPercent === 0 ? 'var(--text-warning)' : 'var(--text-secondary)', border: '1px solid var(--border)', fontWeight: effectiveVatPercent === 0 ? 700 : 400 }}
                              >
                                0%
                              </button>
                              <button 
                                type="button"
                                title="Standard 15% VAT"
                                onClick={() => setOrderVatPercent(15)}
                                className="btn btn-ghost btn-xs"
                                style={{ padding: '1px 3px', fontSize: '9.5px', height: '22px', background: effectiveVatPercent === 15 ? 'rgba(59, 130, 246, 0.15)' : 'transparent', color: effectiveVatPercent === 15 ? 'var(--text-info)' : 'var(--text-secondary)', border: '1px solid var(--border)', fontWeight: effectiveVatPercent === 15 ? 700 : 400 }}
                              >
                                15%
                              </button>
                            </div>
                          </div>
                          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', marginTop: '2px' }}>
                            {effectiveVatPercent === 0 ? 'Zero-rated (No VAT)' : 'Standard 15% VAT'}
                          </span>
                        </div>

                        <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Final Client Price</span>
                          <span style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-info)', display: 'block', margin: '4px 0' }}>R {formatNum2(discountedRetail)}</span>
                          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>
                            {effectiveVatPercent === 0 ? 'VAT EXEMPT (0%)' : 'VAT EXCLUDED'}
                          </span>
                        </div>

                        <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Deposit (%)</span>
                            <span style={{ fontSize: '10px', fontWeight: 600, color: finalGrossInclVat < 10000 && finalGrossInclVat > 0 && orderDepositPercent === null ? 'var(--text-warning)' : 'var(--text-info)' }}>
                              {finalGrossInclVat < 10000 && finalGrossInclVat > 0 && orderDepositPercent === null ? '100% (<R10k)' : `${effectiveDepositPercent}%`}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                            <input 
                              type="number"
                              min="0"
                              max="100"
                              className="form-control"
                              style={{ padding: '2px 4px', fontSize: '13px', width: '50px', height: '28px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)', fontWeight: 700 }}
                              value={effectiveDepositPercent}
                              onChange={e => setOrderDepositPercent(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                            />
                            <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>%</span>
                            <div style={{ display: 'flex', gap: '2px', marginLeft: 'auto' }}>
                              <button 
                                type="button"
                                title="Set standard 70% deposit"
                                onClick={() => setOrderDepositPercent(70)}
                                className="btn btn-ghost btn-xs"
                                style={{ padding: '1px 3px', fontSize: '9.5px', height: '22px', background: effectiveDepositPercent === 70 ? 'rgba(59, 130, 246, 0.15)' : 'transparent', color: effectiveDepositPercent === 70 ? 'var(--text-info)' : 'var(--text-secondary)', border: '1px solid var(--border)' }}
                              >
                                70%
                              </button>
                              <button 
                                type="button"
                                title="Set full 100% deposit"
                                onClick={() => setOrderDepositPercent(100)}
                                className="btn btn-ghost btn-xs"
                                style={{ padding: '1px 3px', fontSize: '9.5px', height: '22px', background: effectiveDepositPercent === 100 ? 'rgba(59, 130, 246, 0.15)' : 'transparent', color: effectiveDepositPercent === 100 ? 'var(--text-info)' : 'var(--text-secondary)', border: '1px solid var(--border)' }}
                              >
                                100%
                              </button>
                            </div>
                          </div>
                          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', marginTop: '2px' }}>
                            Due: R {formatNum2(calculatedDepositVal)} {effectiveVatPercent === 0 ? '(0% VAT)' : '(incl VAT)'}
                          </span>
                        </div>

                        <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: `1px solid ${overallMargin < 39 ? 'var(--text-danger)' : 'var(--text-success)'}`, boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Blended Margin</span>
                          <span style={{ fontSize: '17px', fontWeight: 700, color: overallMargin < 39 ? 'var(--text-danger)' : 'var(--text-success)', display: 'block', margin: '4px 0' }}>
                            {overallMargin}%
                          </span>
                          <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>Target: &gt;= 39% overall</span>
                        </div>
                      </div>

                      {hasLowMargins && (
                        <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1.5px dashed rgba(239, 68, 68, 0.4)', borderRadius: '6px', padding: '12px 16px', marginBottom: '20px', fontSize: '12px', color: '#f87171', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <BadgeAlert size={16} />
                          <span><strong>RED ALARM MARGIN DETECTED:</strong> There are individual fixtures in this specification sheet below the baseline 39% target margin. Increase markups to avoid pricing erosion.</span>
                        </div>
                      )}

                      {/* SUB-ORDER & REVISION VARIATION WORKFLOW TOOLBAR */}
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border)',
                        borderRadius: '8px',
                        padding: '10px 14px',
                        marginBottom: '14px',
                        flexWrap: 'wrap',
                        gap: '10px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            Scope Filter:
                          </span>
                          <div style={{ display: 'inline-flex', gap: '4px', background: 'var(--bg-primary)', padding: '2px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                            <button
                              type="button"
                              onClick={() => setScopeFilter('ALL')}
                              className="btn btn-xs"
                              style={{
                                padding: '3px 10px',
                                fontSize: '11px',
                                fontWeight: 600,
                                borderRadius: '4px',
                                border: 'none',
                                background: scopeFilter === 'ALL' ? 'var(--text-info)' : 'transparent',
                                color: scopeFilter === 'ALL' ? '#fff' : 'var(--text-secondary)',
                                cursor: 'pointer'
                              }}
                            >
                              All Scope ({activeOrderItems.filter(it => !it.is_credit && !it.isCredit).length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setScopeFilter('UNASSIGNED')}
                              className="btn btn-xs"
                              style={{
                                padding: '3px 10px',
                                fontSize: '11px',
                                fontWeight: 600,
                                borderRadius: '4px',
                                border: 'none',
                                background: scopeFilter === 'UNASSIGNED' ? 'var(--text-warning)' : 'transparent',
                                color: scopeFilter === 'UNASSIGNED' ? '#fff' : 'var(--text-secondary)',
                                cursor: 'pointer'
                              }}
                            >
                              Unassigned Scope ({activeOrderItems.filter(it => !it.is_credit && !it.isCredit && !it.sub_order_ref && !it.subOrderRef).length})
                            </button>
                            {Object.values(projects || {}).flatMap(p => Array.isArray(p.orders) ? p.orders : Object.values(p.orders || {})).filter(o => 
                              (o.parent_order_id && String(o.parent_order_id) === String(selectedOrderId)) ||
                              (o.parentOrderId && String(o.parentOrderId) === String(selectedOrderId)) ||
                              (o.parent_po_number && String(o.parent_po_number) === String(selectedOrderId)) ||
                              (o.parentPoNumber && String(o.parentPoNumber) === String(selectedOrderId)) ||
                              ((o.is_sub_order || o.isSubOrder) && String(o.po_number || o.id || '').startsWith(String(selectedOrderId) + '-'))
                            ).map(sub => (
                              <div
                                key={sub.id || sub.po_number}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '2px',
                                  background: scopeFilter === (sub.po_number || sub.poNumber || sub.id) ? '#8b5cf6' : 'rgba(139, 92, 246, 0.08)',
                                  borderRadius: '4px',
                                  padding: '1px 3px'
                                }}
                              >
                                <button
                                  type="button"
                                  onClick={() => setScopeFilter(sub.po_number || sub.poNumber || sub.id)}
                                  className="btn btn-xs"
                                  style={{
                                    padding: '2px 7px',
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    borderRadius: '3px',
                                    border: 'none',
                                    background: 'transparent',
                                    color: scopeFilter === (sub.po_number || sub.poNumber || sub.id) ? '#fff' : 'var(--text-primary)',
                                    cursor: 'pointer'
                                  }}
                                  title="Filter Master BOQ to this phase"
                                >
                                  {sub.po_number || sub.id} ({sub.phase_name || sub.phaseName || 'Sub'})
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenWorkspace(sub)}
                                  className="btn btn-xs"
                                  style={{
                                    padding: '2px 5px',
                                    fontSize: '10px',
                                    fontWeight: 700,
                                    borderRadius: '3px',
                                    border: 'none',
                                    background: scopeFilter === (sub.po_number || sub.poNumber || sub.id) ? 'rgba(255,255,255,0.22)' : 'rgba(139, 92, 246, 0.16)',
                                    color: scopeFilter === (sub.po_number || sub.poNumber || sub.id) ? '#fff' : '#7c3aed',
                                    cursor: 'pointer'
                                  }}
                                  title={`Open Sub-Order ${sub.po_number || sub.id}`}
                                >
                                  Open ↗
                                </button>
                              </div>
                            ))}
                          </div>

                          {/* REVISION VISIBILITY TOGGLE */}
                          <button
                            type="button"
                            onClick={() => setRevisionStatusFilter(prev => prev === 'ACTIVE' ? 'ALL' : 'ACTIVE')}
                            className="btn btn-xs btn-ghost"
                            style={{ fontSize: '11px', border: '1px solid var(--border)', color: revisionStatusFilter === 'ALL' ? 'var(--text-warning)' : 'var(--text-secondary)' }}
                          >
                            {revisionStatusFilter === 'ALL' ? '👁️ Showing Swapped Out Items' : '👁️ Hide Swapped Items'}
                          </button>
                        </div>

                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                          {/* QUICK IN-TABLE SEARCH BAR */}
                          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                            <Search size={13} style={{ position: 'absolute', left: '10px', color: '#64748b', pointerEvents: 'none' }} />
                            <input
                              type="text"
                              placeholder="Filter by tag, room, SKU, description..."
                              value={boqSearchQuery}
                              onChange={e => setBoqSearchQuery(e.target.value)}
                              style={{
                                padding: '5px 26px 5px 28px',
                                fontSize: '11.5px',
                                borderRadius: '6px',
                                border: '1px solid var(--border)',
                                background: 'var(--bg-primary)',
                                color: 'var(--text-primary)',
                                width: '240px',
                                height: '28px'
                              }}
                            />
                            {boqSearchQuery && (
                              <button
                                type="button"
                                onClick={() => setBoqSearchQuery('')}
                                style={{
                                  position: 'absolute',
                                  right: '6px',
                                  background: 'none',
                                  border: 'none',
                                  color: '#94a3b8',
                                  cursor: 'pointer',
                                  padding: 0,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center'
                                }}
                                title="Clear filter"
                              >
                                <X size={12} />
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            onClick={() => setWorkspaceSubTab('audits')}
                            style={{ fontSize: '11.5px', display: 'flex', alignItems: 'center', gap: '4px', border: '1px solid var(--border)' }}
                          >
                            <History size={13} color="var(--text-info)" /> Audit History
                          </button>
                          {!isSubOrderWorkspace && (
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              onClick={async () => {
                                await handleSaveOrderSpreadsheet(false, true);
                                setShowSubOrderModal(true);
                              }}
                              style={{ fontSize: '11.5px', display: 'flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', border: 'none', color: '#fff' }}
                            >
                              <GitBranch size={13} /> ⚡ Create Sub-Order / Phase (-01)
                            </button>
                          )}
                        </div>
                      </div>

                      {isSubOrderWorkspace && (
                        <div style={{
                          background: 'rgba(139, 92, 246, 0.08)',
                          border: '1px solid rgba(139, 92, 246, 0.3)',
                          borderRadius: '8px',
                          padding: '10px 14px',
                          marginBottom: '14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          fontSize: '12px',
                          color: 'var(--text-primary)'
                        }}>
                          <span>
                            🔒 <strong>Sub-Order BOQ is View-Only</strong> — all scope, pricing, and item edits must be done on the Master Order ({masterPoRef}).
                          </span>
                          <button
                            type="button"
                            className="btn btn-xs btn-secondary"
                            onClick={() => {
                              const masterObj = allOrders.find(o => String(o.id) === String(masterPoRef) || String(o.po_number) === String(masterPoRef));
                              if (masterObj) handleOpenWorkspace(masterObj);
                            }}
                          >
                            Open Master Order
                          </button>
                        </div>
                      )}

                      {/* TWO-COLUMN SPREADSHEET + AREA BREAKDOWN LAYOUT */}
                      <div style={{ display: 'grid', gridTemplateColumns: showAreaBreakdown ? '1fr 340px' : '1fr', gap: '20px', marginBottom: '20px' }}>
                        
                        {/* LEFT COLUMN: INTERACTIVE HIGH-DENSITY SPREADSHEET */}
<div 
                          style={{ maxHeight: '600px', overflowY: 'auto', overflowX: 'auto', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}
                          onKeyDown={handleGridKeyDown}
                          onPaste={handleGridPaste}
                        >
                          <fieldset disabled={isSubOrderWorkspace} style={{ border: 'none', padding: 0, margin: 0, minWidth: 0 }}>
                          <table className="table boq-table" style={{ margin: 0, tableLayout: 'fixed', width: '100%', minWidth: '1300px', fontSize: '12px' }}>
                            <thead>
                              <tr style={{ background: 'rgba(0,0,0,0.03)' }}>
                                <th style={{ width: '32px', textAlign: 'center', color: 'var(--text-tertiary)', userSelect: 'none' }}>
                                  ⋮⋮
                                </th>
                                <th style={{ width: widths.qty, position: 'relative', textAlign: 'center' }}>
                                  Qty
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('qty', e)} />
                                </th>
                                <th style={{ width: widths.oneOneCode, position: 'relative' }}>
                                  1:1 Code
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('oneOneCode', e)} />
                                </th>
                                <th style={{ width: widths.subOrder, position: 'relative', textAlign: 'center' }}>
                                  Sub-Order / Phase
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('subOrder', e)} />
                                </th>
                                <th style={{ width: widths.type, position: 'relative' }}>
                                  Type
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('type', e)} />
                                </th>
                                <th style={{ width: widths.firstFix, position: 'relative', textAlign: 'center' }}>
                                  First Fix
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('firstFix', e)} />
                                </th>
                                <th style={{ width: widths.itemType, position: 'relative' }}>
                                  Item Type
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('itemType', e)} />
                                </th>
                                <th style={{ width: '135px', position: 'relative' }}>
                                  Supply Status
                                </th>
                                <th style={{ width: widths.code, position: 'relative' }}>
                                  Item Code
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('code', e)} />
                                </th>
                                <th style={{ width: widths.description, position: 'relative' }}>
                                  Description
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('description', e)} />
                                </th>
                                <th style={{ width: widths.floor, position: 'relative' }}>
                                  Floor
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('floor', e)} />
                                </th>
                                <th style={{ width: widths.area, position: 'relative' }}>
                                  Area Space
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('area', e)} />
                                </th>
                                <th style={{ width: widths.dimming, position: 'relative' }}>
                                  Dimming
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('dimming', e)} />
                                </th>
                                <th style={{ width: widths.brand, position: 'relative' }}>
                                  Brand
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('brand', e)} />
                                </th>
                                <th style={{ width: widths.supplier, position: 'relative' }}>
                                  Supplier
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('supplier', e)} />
                                </th>
                                <th style={{ width: widths.cost, position: 'relative', textAlign: 'right' }}>
                                  Cost Ex VAT
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('cost', e)} />
                                </th>
                                <th style={{ width: widths.retail, position: 'relative', textAlign: 'right' }}>
                                  Retail Price
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('retail', e)} />
                                </th>
                                <th style={{ width: widths.totalRetail, position: 'relative', textAlign: 'right' }}>
                                  Total Retail
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('totalRetail', e)} />
                                </th>
                                <th style={{ width: widths.margin, position: 'relative', textAlign: 'center' }}>
                                  Margin
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('margin', e)} />
                                </th>
                                <th style={{ width: widths.stock, position: 'relative' }} title="Available stock quantity in inventory">
                                  Avail Stock
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('stock', e)} />
                                </th>
                                <th style={{ width: widths.eta, position: 'relative' }}>
                                  ETA
                                  <div className="resize-handle" onMouseDown={e => onResizeStart('eta', e)} />
                                </th>
                                <th style={{ width: widths.actions, position: 'relative', textAlign: 'center' }}>
                                  Actions
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {activeOrderItems.filter(item => {
                                if (item.is_credit || item.isCredit) return false;
                                if (revisionStatusFilter === 'ACTIVE' && item.revision_status === 'Swapped') return false;
                                if (revisionStatusFilter === 'SWAPPED' && !['Swapped', 'SwappedCredit'].includes(item.revision_status)) return false;
                                if (scopeFilter === 'UNASSIGNED') {
                                  return !item.sub_order_ref && !item.subOrderRef;
                                }
                                if (scopeFilter !== 'ALL') {
                                  const ref = item.sub_order_ref || item.subOrderRef;
                                  return ref === scopeFilter || (ref && ref.endsWith(scopeFilter));
                                }
                                if (boqSearchQuery && boqSearchQuery.trim()) {
                                  const q = boqSearchQuery.toLowerCase().trim();
                                  const tag = (item.oneOneCode || item.one_one_code || item.tag || '').toLowerCase();
                                  const room = (item.area || '').toLowerCase();
                                  const floor = (item.floor || '').toLowerCase();
                                  const code = (item.code || '').toLowerCase();
                                  const desc = (item.description || '').toLowerCase();
                                  const brand = (item.brand || '').toLowerCase();
                                  const supplier = (item.supplier || '').toLowerCase();
                                  const type = (item.type || '').toLowerCase();
                                  if (!tag.includes(q) && !room.includes(q) && !floor.includes(q) && !code.includes(q) && !desc.includes(q) && !brand.includes(q) && !supplier.includes(q) && !type.includes(q)) {
                                    return false;
                                  }
                                }
                                return true;
                              }).map((item, index) => {
                                const cost = Number(item.unitCost) || 0;
                                const retail = Number(item.unitRetail) || 0;
                                const qty = Number(item.qty) || 0;
                                const totalRetailLine = qty * retail;
                                const lineMargin = retail > 0 ? ((retail - cost) / retail) * 100 : 0;
                                const isLowMargin = lineMargin < 39;

                                const itemSupplyStatus = item.supplyStatus || item.supply_status || '1TO1';
                                // Google Sheet & Revision Highlighting rules
                                let rowStyle = {};
                                if (item.revision_status === 'SwappedCredit') {
                                  rowStyle = { background: 'rgba(239, 68, 68, 0.06)' };
                                } else if (item.revision_status === 'Swapped') {
                                  rowStyle = { background: 'rgba(239, 68, 68, 0.08)', opacity: 0.75, textDecoration: 'line-through' };
                                } else if (itemSupplyStatus === 'TBC') {
                                  rowStyle = { background: 'rgba(245, 158, 11, 0.09)' };
                                } else if (itemSupplyStatus !== '1TO1') {
                                  rowStyle = { background: 'rgba(100, 116, 139, 0.08)' };
                                } else if (item.revision_status === 'Added') {
                                  rowStyle = { background: 'rgba(16, 185, 129, 0.08)' };
                                } else if (item.stockStatus === 'In Stock') {
                                  rowStyle = { background: 'rgba(59, 130, 246, 0.08)' };
                                } else if (item.selection === 'Selection') {
                                  rowStyle = { background: 'rgba(16, 185, 129, 0.06)' };
                                }

                                if (item.isSpacer || item.type === 'SPACER') {
                                  return (
                                    <tr 
                                      key={item.id}
                                      draggable
                                      onDragStart={(e) => {
                                        e.dataTransfer.setData('text/plain', index.toString());
                                        e.dataTransfer.effectAllowed = 'move';
                                      }}
                                      onDragOver={(e) => {
                                        e.preventDefault();
                                        e.dataTransfer.dropEffect = 'move';
                                      }}
                                      onDrop={(e) => {
                                        e.preventDefault();
                                        const dragIndexStr = e.dataTransfer.getData('text/plain');
                                        if (dragIndexStr === '') return;
                                        const fromIndex = parseInt(dragIndexStr, 10);
                                        const toIndex = index;
                                        if (fromIndex === toIndex || isNaN(fromIndex)) return;

                                        setActiveOrderItems(prev => {
                                          const nonCreditItems = prev.filter(it => !(it.is_credit || it.isCredit));
                                          const creditItems = prev.filter(it => (it.is_credit || it.isCredit));
                                          const updated = [...nonCreditItems];
                                          const [movedItem] = updated.splice(fromIndex, 1);
                                          updated.splice(toIndex, 0, movedItem);
                                          return [...updated, ...creditItems];
                                        });
                                      }}
                                      style={{ background: 'rgba(0, 0, 0, 0.05)', height: '9px' }}
                                    >
                                      <td 
                                        style={{ textAlign: 'center', cursor: 'grab', userSelect: 'none', color: 'var(--text-tertiary)', padding: 0 }}
                                        title="Click & Drag to reorder space row"
                                      >
                                        <GripVertical size={9} style={{ verticalAlign: 'middle', opacity: 0.5 }} />
                                      </td>
                                      <td colSpan={20} style={{ background: 'rgba(0, 0, 0, 0.04)', height: '9px', padding: 0, borderTop: '1px solid rgba(0,0,0,0.08)', borderBottom: '1px solid rgba(0,0,0,0.08)' }}>
                                        <div style={{ height: '100%', width: '100%' }} />
                                      </td>
                                      <td style={{ textAlign: 'center', padding: '0 4px', verticalAlign: 'middle' }}>
                                        <button 
                                          type="button"
                                          className="btn btn-ghost"
                                          style={{ padding: '0', height: 'auto', color: 'var(--text-danger)', opacity: 0.6 }}
                                          title="Delete Space Row"
                                          onClick={() => handleDeleteSpreadsheetRow(item.id)}
                                        >
                                          <Trash2 size={11} />
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                }

                                return (
                                  <tr 
                                    key={item.id} 
                                    style={rowStyle}
                                    draggable
                                    onDragStart={(e) => {
                                      e.dataTransfer.setData('text/plain', index.toString());
                                      e.dataTransfer.effectAllowed = 'move';
                                    }}
                                    onDragOver={(e) => {
                                      e.preventDefault();
                                      e.dataTransfer.dropEffect = 'move';
                                    }}
                                    onDrop={(e) => {
                                      e.preventDefault();
                                      const dragIndexStr = e.dataTransfer.getData('text/plain');
                                      if (dragIndexStr === '') return;
                                      const fromIndex = parseInt(dragIndexStr, 10);
                                      const toIndex = index;
                                      if (fromIndex === toIndex || isNaN(fromIndex)) return;

                                      setActiveOrderItems(prev => {
                                        const nonCreditItems = prev.filter(it => !(it.is_credit || it.isCredit));
                                        const creditItems = prev.filter(it => (it.is_credit || it.isCredit));
                                        const updated = [...nonCreditItems];
                                        const [movedItem] = updated.splice(fromIndex, 1);
                                        updated.splice(toIndex, 0, movedItem);
                                        return [...updated, ...creditItems];
                                      });
                                    }}
                                  >
                                    {/* ROW DRAG HANDLE */}
                                    <td 
                                      style={{ 
                                        textAlign: 'center', 
                                        cursor: 'grab', 
                                        userSelect: 'none', 
                                        color: 'var(--text-tertiary)',
                                        fontWeight: 'bold',
                                        fontSize: '14px'
                                      }}
                                      title="Click & Drag to reorder row"
                                    >
                                      <GripVertical size={14} style={{ verticalAlign: 'middle', opacity: 0.6 }} />
                                    </td>

                                    {/* QUANTITY */}
                                    <td>
                                      <input 
                                        type="number"
                                        step="any"
                                        className="boq-cell-input"
                                        style={{ textAlign: 'center' }}
                                        value={item.qty}
                                        onChange={e => handleUpdateSpreadsheetCell(item.id, 'qty', e.target.value)}
                                        data-row={index}
                                        data-col={0}
                                        data-field="qty"
                                      />
                                    </td>
                                    
                                    {/* 1:1 CODE */}
                                    <td>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                                        <input 
                                          type="text"
                                          className="boq-cell-input"
                                          style={{ textDecoration: item.revision_status === 'Swapped' ? 'line-through' : 'none' }}
                                          value={item.oneOneCode || ''}
                                          onChange={e => handleUpdateSpreadsheetCell(item.id, 'oneOneCode', e.target.value)}
                                          data-row={index}
                                          data-col={1}
                                          data-field="oneOneCode"
                                        />
                                        {(item.sub_order_ref || item.subOrderRef) && (
                                          <span className="badge" title={`Assigned to ${item.sub_order_ref || item.subOrderRef}`} style={{ fontSize: '9px', padding: '1px 4px', background: 'rgba(139, 92, 246, 0.15)', color: '#8b5cf6', fontWeight: 700, flexShrink: 0, textDecoration: 'none' }}>
                                            {(item.sub_order_ref || item.subOrderRef).slice(-3)}
                                          </span>
                                        )}
                                        {item.revision_status === 'SwappedCredit' && (
                                          <span className="badge b-danger" title={`${item.stock_status || item.stockStatus || 'Variation Credit'}: ${item.swap_reason || ''}`} style={{ fontSize: '8.5px', padding: '1px 4px', flexShrink: 0, textDecoration: 'none' }}>
                                            Minus
                                          </span>
                                        )}
                                        {item.revision_status === 'Swapped' && (
                                          <span className="badge b-danger" title={`Swapped: ${item.swap_reason || ''}`} style={{ fontSize: '8.5px', padding: '1px 3px', flexShrink: 0, textDecoration: 'none' }}>
                                            Swap
                                          </span>
                                        )}
                                        {item.revision_status === 'Added' && (
                                          <span className="badge b-success" title={`Replacement: ${item.swap_reason || ''}`} style={{ fontSize: '8.5px', padding: '1px 3px', flexShrink: 0, textDecoration: 'none' }}>
                                            Add
                                          </span>
                                        )}
                                      </div>
                                    </td>

                                    {/* SUB-ORDER / PHASE ALLOCATION */}
                                    <td style={{ textAlign: 'center', verticalAlign: 'middle', padding: '2px 4px' }}>
                                      {(item.sub_order_ref || item.subOrderRef) ? (
                                        <button
                                          type="button"
                                          onClick={() => setScopeFilter(item.sub_order_ref || item.subOrderRef)}
                                          className="btn btn-ghost"
                                          title={`Filter BOQ to ${item.sub_order_ref || item.subOrderRef}`}
                                          style={{
                                            padding: '2px 6px',
                                            height: 'auto',
                                            borderRadius: '4px',
                                            background: 'rgba(139, 92, 246, 0.12)',
                                            border: '1px solid rgba(139, 92, 246, 0.3)',
                                            color: '#8b5cf6',
                                            fontSize: '10px',
                                            fontWeight: 700,
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '3px',
                                            cursor: 'pointer'
                                          }}
                                        >
                                          <span>{(item.sub_order_ref || item.subOrderRef).replace(/^Q-\d{4}-\d+-?/, 'Phase ')}</span>
                                        </button>
                                      ) : (
                                        <span 
                                          style={{ 
                                            fontSize: '10px', 
                                            color: 'var(--text-tertiary)', 
                                            background: 'var(--bg-secondary)', 
                                            padding: '2px 6px', 
                                            borderRadius: '4px',
                                            border: '1px dashed var(--border)' 
                                          }}
                                          title="Unallocated to any phase"
                                        >
                                          Unallocated
                                        </span>
                                      )}
                                    </td>

                                    {/* TYPE CODE */}
                                    <td>
                                      <input 
                                        type="text"
                                        className="boq-cell-input"
                                        value={item.type || ''}
                                        onChange={e => handleUpdateSpreadsheetCell(item.id, 'type', e.target.value)}
                                        data-row={index}
                                        data-col={2}
                                        data-field="type"
                                      />
                                    </td>

                                    {/* FIRST FIX TOGGLE */}
                                    <td style={{ textAlign: 'center', verticalAlign: 'middle', padding: '2px 4px' }}>
                                      <button
                                        type="button"
                                        onClick={() => handleUpdateSpreadsheetCell(
                                          item.id,
                                          'firstFix',
                                          (item.firstFix || item.first_fix) === 'Yes' ? 'No' : 'Yes'
                                        )}
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '4px',
                                          padding: '2px 8px',
                                          borderRadius: '12px',
                                          fontSize: '10px',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                          border: 'none',
                                          letterSpacing: '0.3px',
                                          transition: 'all 0.15s',
                                          ...(((item.firstFix || item.first_fix) === 'Yes') ? {
                                            background: 'rgba(245, 158, 11, 0.18)',
                                            color: '#d97706',
                                            outline: '1px solid rgba(245, 158, 11, 0.4)'
                                          } : {
                                            background: 'rgba(100, 116, 139, 0.1)',
                                            color: 'var(--text-secondary)',
                                            outline: '1px solid rgba(100, 116, 139, 0.2)'
                                          })
                                        }}
                                        title="Click to toggle First Fix (Yes / No)"
                                      >
                                        {((item.firstFix || item.first_fix) === 'Yes') ? '⚡ Yes (FF)' : 'No'}
                                      </button>
                                    </td>

                                    {/* ITEM TYPE - Styled badge toggle */}
                                    <td style={{ textAlign: 'center', verticalAlign: 'middle', padding: '2px 4px' }}>
                                      <button
                                        type="button"
                                        onClick={() => handleUpdateSpreadsheetCell(item.id, 'itemType', (item.itemType || item.item_type || 'Hardware') === 'Hardware' ? 'Service' : 'Hardware')}
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '4px',
                                          padding: '2px 8px',
                                          borderRadius: '12px',
                                          fontSize: '10px',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                          border: 'none',
                                          letterSpacing: '0.3px',
                                          transition: 'all 0.15s',
                                          ...(((item.itemType || item.item_type) === 'Service') ? {
                                            background: 'rgba(245, 158, 11, 0.15)',
                                            color: '#d97706',
                                            outline: '1px solid rgba(245, 158, 11, 0.4)'
                                          } : {
                                            background: 'rgba(59, 130, 246, 0.12)',
                                            color: '#3b82f6',
                                            outline: '1px solid rgba(59, 130, 246, 0.3)'
                                          })
                                        }}
                                        title="Click to toggle Hardware / Service"
                                      >
                                        {((item.itemType || item.item_type) === 'Service') ? '⚙ Service' : '🔩 Hardware'}
                                      </button>
                                    </td>

                                    {/* SUPPLY STATUS (DEDICATED COLUMN) */}
                                    <td style={{ padding: '2px 4px', verticalAlign: 'middle' }}>
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                        <select
                                          value={itemSupplyStatus}
                                          onChange={e => handleUpdateSpreadsheetCell(item.id, 'supplyStatus', e.target.value)}
                                          title="Supply Status (TBC / By Others zeroes item price to R 0.00)"
                                          style={{
                                            width: '100%',
                                            fontSize: '10.5px',
                                            fontWeight: 700,
                                            padding: '2px 5px',
                                            borderRadius: '4px',
                                            border: itemSupplyStatus === 'TBC'
                                              ? '1px solid #f59e0b'
                                              : (itemSupplyStatus !== '1TO1' ? '1px solid #64748b' : '1px solid var(--border)'),
                                            background: itemSupplyStatus === 'TBC'
                                              ? 'rgba(245, 158, 11, 0.2)'
                                              : (itemSupplyStatus !== '1TO1' ? 'rgba(100, 116, 139, 0.16)' : 'var(--bg-secondary)'),
                                            color: itemSupplyStatus === 'TBC'
                                              ? '#b45309'
                                              : (itemSupplyStatus !== '1TO1' ? 'var(--text-primary)' : 'var(--text-secondary)'),
                                            cursor: 'pointer',
                                            height: '22px'
                                          }}
                                        >
                                          <option value="1TO1">1TO1</option>
                                          <option value="TBC">⚠️ TBC</option>
                                          <option value="BY_INTERIOR_DESIGNER">🏷️ By Interior Designer</option>
                                          <option value="BY_CLIENT">🏷️ By Client</option>
                                          <option value="BY_OTHERS">🏷️ By Others</option>
                                        </select>
                                        {itemSupplyStatus === 'BY_OTHERS' && (
                                          <input
                                            type="text"
                                            placeholder="Provider..."
                                            value={item.supplyNote || item.supply_note || ''}
                                            onChange={e => handleUpdateSpreadsheetCell(item.id, 'supplyNote', e.target.value)}
                                            style={{
                                              width: '100%',
                                              height: '20px',
                                              fontSize: '10px',
                                              padding: '1px 4px',
                                              borderRadius: '4px',
                                              border: '1px solid var(--border)',
                                              background: 'var(--bg-primary)',
                                              color: 'var(--text-primary)'
                                            }}
                                          />
                                        )}
                                      </div>
                                    </td>

                                    {/* ITEM CODE SELECTOR / CUSTOM ENTRY */}
                                    <td>
                                      <SearchableCodeSelect 
                                        value={item.code || ''}
                                        onChange={val => handleUpdateSpreadsheetCell(item.id, 'code', val)}
                                        onSelect={prod => {
                                          handleSelectProductFromCatalog(item.id, prod);
                                        }}
                                        onOpenCreateProduct={codeText => handleOpenBoqCreateProduct(codeText, item.id)}
                                        rowIdx={index}
                                        colIdx={3}
                                        onKeyDown={handleGridKeyDown}
                                      />
                                    </td>

                                    {/* DESCRIPTION & ITEM NOTE MARKING */}
                                    <td>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <input 
                                          type="text"
                                          className="boq-cell-input"
                                          value={item.description || ''}
                                          onChange={e => handleUpdateSpreadsheetCell(item.id, 'description', e.target.value)}
                                          data-row={index}
                                          data-col={4}
                                          data-field="description"
                                          style={{ flex: 1 }}
                                        />
                                        <button
                                          type="button"
                                          onClick={() => setActiveItemNoteModal({
                                            itemId: item.id,
                                            code: item.oneOneCode || item.code || 'Fitting',
                                            description: item.description || '',
                                            notes: item.notes || ''
                                          })}
                                          style={{
                                            padding: '1px 5px',
                                            fontSize: '11px',
                                            borderRadius: '4px',
                                            border: item.notes ? '1px solid #f59e0b' : '1px solid var(--border)',
                                            background: item.notes ? 'rgba(245, 158, 11, 0.18)' : 'transparent',
                                            color: item.notes ? '#d97706' : 'var(--text-tertiary)',
                                            cursor: 'pointer',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '2px',
                                            flexShrink: 0,
                                            transition: 'all 0.15s ease'
                                          }}
                                          title={item.notes ? `Note: ${item.notes}` : "Click to view or add notes for this item"}
                                        >
                                          <span>📝</span>
                                          {item.notes && <span style={{ fontSize: '9.5px', fontWeight: 700 }}>Note</span>}
                                        </button>
                                      </div>
                                    </td>

                                    {/* FLOOR */}
                                    <td>
                                      <input 
                                        type="text"
                                        className="boq-cell-input"
                                        value={item.floor || ''}
                                        onChange={e => handleUpdateSpreadsheetCell(item.id, 'floor', e.target.value)}
                                        data-row={index}
                                        data-col={5}
                                        data-field="floor"
                                      />
                                    </td>

                                    {/* AREA SPACE */}
                                    <td>
                                      <input 
                                        type="text"
                                        className="boq-cell-input"
                                        value={item.area || ''}
                                        onChange={e => handleUpdateSpreadsheetCell(item.id, 'area', e.target.value)}
                                        data-row={index}
                                        data-col={6}
                                        data-field="area"
                                      />
                                    </td>

                                    {/* DIMMING TYPE */}
                                    <td>
                                      <select 
                                        className="boq-cell-input"
                                        value={item.dimming || 'Non-dim'}
                                        onChange={e => handleUpdateSpreadsheetCell(item.id, 'dimming', e.target.value)}
                                        data-row={index}
                                        data-col={7}
                                        data-field="dimming"
                                      >
                                        <option>Non-dim</option>
                                        <option>Phase</option>
                                        <option>DALI</option>
                                        <option>1-10V</option>
                                      </select>
                                    </td>

                                    {/* BRAND */}
                                    <td>
                                      <input 
                                        type="text"
                                        className="boq-cell-input"
                                        value={item.brand || ''}
                                        onChange={e => handleUpdateSpreadsheetCell(item.id, 'brand', e.target.value)}
                                        data-row={index}
                                        data-col={8}
                                        data-field="brand"
                                      />
                                    </td>

                                    {/* SUPPLIER */}
                                    <td>
                                      <input 
                                        type="text"
                                        className="boq-cell-input"
                                        value={item.supplier || ''}
                                        onChange={e => handleUpdateSpreadsheetCell(item.id, 'supplier', e.target.value)}
                                        data-row={index}
                                        data-col={9}
                                        data-field="supplier"
                                      />
                                    </td>

                                    {/* COST */}
                                    <td>
                                      <input 
                                        type="number"
                                        className="boq-cell-input"
                                        style={{ textAlign: 'right' }}
                                        value={item.unitCost}
                                        onChange={e => handlePriceEdit(item.id, 'unitCost', e.target.value, item.code)}
                                        data-row={index}
                                        data-col={10}
                                        data-field="unitCost"
                                      />
                                    </td>

                                    {/* RETAIL */}
                                    <td>
                                      <input 
                                        type="number"
                                        className="boq-cell-input"
                                        style={{ textAlign: 'right' }}
                                        value={item.unitRetail}
                                        onChange={e => handlePriceEdit(item.id, 'unitRetail', e.target.value, item.code)}
                                        data-row={index}
                                        data-col={11}
                                        data-field="unitRetail"
                                      />
                                    </td>

                                    {/* LINE TOTAL */}
                                    <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--text-primary)', fontSize: '13.5px' }}>
                                      R {formatNum2(totalRetailLine)}
                                    </td>

                                    {/* MARGIN */}
                                    <td style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '13.5px', color: isLowMargin ? 'var(--text-danger)' : 'var(--text-success)' }}>
                                      {Math.round(lineMargin)}%
                                    </td>

                                    {/* STOCK STATUS (Available Stock) */}
                                    <td style={{ textAlign: 'center', fontWeight: 600, fontSize: '13px' }}>
                                      {(() => {
                                        const rawAvail = item.stock_available ?? item.stockAvailable ?? item.stock_on_hand ?? item.stockOnHand ?? item.stockQty;
                                        let avail = (rawAvail !== undefined && rawAvail !== null && rawAvail !== '') ? Number(rawAvail) : null;
                                        if (avail === null || isNaN(avail)) {
                                          const catalogItem = PRODUCT_CATALOG_MAP.get((item.code || '').trim()) || PRODUCT_CATALOG.find(p => p.code === item.code);
                                          if (catalogItem) {
                                            avail = Number(catalogItem.stockQty);
                                          }
                                        }
                                        if (avail === null || isNaN(avail)) {
                                          return <span style={{ color: 'var(--text-tertiary)' }}>—</span>;
                                        }
                                        return (
                                          <span style={{ color: avail > 0 ? 'var(--text-success)' : 'var(--text-warning)' }}>
                                            {avail} Avail
                                          </span>
                                        );
                                      })()}
                                    </td>

                                    {/* ETA */}
                                    <td>
                                      <input 
                                        type="text"
                                        className="boq-cell-input"
                                        style={{ textAlign: 'center' }}
                                        value={item.eta || ''}
                                        onChange={e => handleUpdateSpreadsheetCell(item.id, 'eta', e.target.value)}
                                        data-row={index}
                                        data-col={12}
                                        data-field="eta"
                                      />
                                    </td>

                                    {/* ACTIONS */}
                                    <td>
                                      <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                                        <button 
                                          type="button"
                                          className="btn btn-ghost"
                                          style={{ padding: '2px', height: 'auto', color: 'var(--text-info)' }}
                                          title="Duplicate Row"
                                          onClick={() => handleDuplicateSpreadsheetRow(item)}
                                        >
                                          <Copy size={12} />
                                        </button>
                                        <button 
                                          type="button"
                                          className="btn btn-ghost"
                                          style={{ padding: '2px', height: 'auto', color: '#f59e0b' }}
                                          disabled={item.revision_status === 'SwappedCredit'}
                                          title={item.revision_status === 'SwappedCredit' ? 'Cannot swap a Minus credit row' : 'On-Site Item Variation & Swap'}
                                          onClick={() => item.revision_status !== 'SwappedCredit' && setSwapTargetItem(item)}
                                        >
                                          <RotateCcw size={12} />
                                        </button>
                                        <button 
                                          type="button"
                                          className="btn btn-ghost"
                                          style={{ padding: '2px', height: 'auto', color: 'var(--text-danger)' }}
                                          title="Delete Row"
                                          onClick={() => handleDeleteSpreadsheetRow(item.id)}
                                        >
                                          <Trash2 size={12} />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                          </fieldset>

                          {erpCreditedItems.length > 0 && (
                            <div style={{ marginTop: '20px', borderTop: '2px solid var(--border-danger)', paddingTop: '16px', paddingBottom: '16px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', marginLeft: '12px', marginRight: '12px' }}>
                                <h4 style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-danger)', display: 'flex', alignItems: 'center', gap: '6px', margin: 0 }}>
                                  🔴 Credited Items & Returns (Allocated from Palladium ERP — {erpCreditedItems.length} line item{erpCreditedItems.length === 1 ? '' : 's'})
                                </h4>
                                <button 
                                  type="button" 
                                  className="btn btn-sm btn-ghost" 
                                  style={{ padding: '2px 8px', fontSize: '11px', color: 'var(--text-danger)', border: '1px solid var(--border)', background: 'var(--bg-primary)' }}
                                  onClick={() => setCreditsSectionOpen(!creditsSectionOpen)}
                                >
                                  {creditsSectionOpen ? 'Collapse ˄' : 'Expand ˅'}
                                </button>
                              </div>
                              {creditsSectionOpen && (
                                <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '6px', margin: '0 12px' }}>
                                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left', minWidth: '900px' }}>
                                    <thead>
                                      <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(239, 68, 68, 0.08)', color: 'var(--text-danger)', fontWeight: 700 }}>
                                        <th style={{ padding: '8px 12px', width: '70px', textAlign: 'center' }}>Qty</th>
                                        <th style={{ padding: '8px 12px', width: '140px' }}>Credit Note #</th>
                                        <th style={{ padding: '8px 12px', width: '110px' }}>Date Issued</th>
                                        <th style={{ padding: '8px 12px', width: '160px' }}>Item Code</th>
                                        <th style={{ padding: '8px 12px' }}>Description</th>
                                        <th style={{ padding: '8px 12px', width: '110px', textAlign: 'right' }}>Unit Retail</th>
                                        <th style={{ padding: '8px 12px', width: '120px', textAlign: 'right' }}>Total Credited</th>
                                        <th style={{ padding: '8px 12px', width: '140px' }}>Source / By</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {erpCreditedItems.map((item, idx) => (
                                        <tr key={item.id || idx} style={{ borderBottom: '1px solid var(--border)', background: 'rgba(239, 68, 68, 0.03)' }}>
                                          <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: 700, color: 'var(--text-danger)' }}>
                                            {item.qty}
                                          </td>
                                          <td 
                                            style={{ padding: '8px 12px', fontWeight: 700, color: 'var(--text-danger)', fontFamily: 'monospace', cursor: 'pointer', textDecoration: 'underline' }}
                                            onClick={() => navigate('/invoices')}
                                          >
                                            🔴 {item.creditNoteId}
                                          </td>
                                          <td style={{ padding: '8px 12px', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                                            {item.creditNoteDate || '—'}
                                          </td>
                                          <td style={{ padding: '8px 12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                                            {item.code}
                                          </td>
                                          <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>
                                            {item.description}
                                          </td>
                                          <td style={{ padding: '8px 12px', textAlign: 'right', fontFamily: 'monospace' }}>
                                            R {formatNum2(item.unitRetail)}
                                          </td>
                                          <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 700, color: 'var(--text-danger)', fontFamily: 'monospace' }}>
                                            -R {formatNum2(Math.abs(item.totalRetail || 0))}
                                          </td>
                                          <td style={{ padding: '8px 12px', fontSize: '11px', color: 'var(--text-tertiary)' }}>
                                            {item.allocatedBy || 'Palladium ERP'}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* RIGHT COLUMN: BOQ AREA FINANCIAL SUMMARY / PRODUCT CATALOGUE */}
                        {showAreaBreakdown && (
                          <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.02)', minWidth: '340px' }}>
                            {/* Tab selector */}
                            <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', paddingBottom: '8px', gap: '12px', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <button
                                  type="button"
                                  style={{
                                    fontSize: '11.5px',
                                    fontWeight: 600,
                                    border: 'none',
                                    background: 'none',
                                    color: sidePanelTab === 'breakdown' ? 'var(--text-info)' : 'var(--text-tertiary)',
                                    borderBottom: sidePanelTab === 'breakdown' ? '2px solid var(--text-info)' : 'none',
                                    padding: '4px 2px',
                                    cursor: 'pointer'
                                  }}
                                  onClick={() => setSidePanelTab('breakdown')}
                                >
                                  Breakdown
                                </button>
                                <button
                                  type="button"
                                  style={{
                                    fontSize: '11.5px',
                                    fontWeight: 600,
                                    border: 'none',
                                    background: 'none',
                                    color: sidePanelTab === 'catalog' ? 'var(--text-info)' : 'var(--text-tertiary)',
                                    borderBottom: sidePanelTab === 'catalog' ? '2px solid var(--text-info)' : 'none',
                                    padding: '4px 2px',
                                    cursor: 'pointer'
                                  }}
                                  onClick={() => setSidePanelTab('catalog')}
                                >
                                  Catalogue 📖
                                </button>
                              </div>
                              <button 
                                type="button" 
                                className="btn btn-ghost btn-sm" 
                                style={{ padding: '2px 6px', fontSize: '10px', height: 'auto', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
                                onClick={() => setShowAreaBreakdown(false)}
                              >
                                Collapse ✕
                              </button>
                            </div>

                            {sidePanelTab === 'breakdown' ? (
                              <>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <h4 style={{ margin: 0, fontSize: '13px', color: 'var(--text-primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Layers size={14} color="var(--text-info)" /> Area BOQ Breakdown
                                  </h4>
                                </div>
                                
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '400px', overflowY: 'auto' }}>
                                  {Object.entries(areaTotals)
                                    .filter(([_, totals]) => totals.retail > 0 || totals.cost > 0)
                                    .map(([areaName, totals]) => {
                                      const areaMargin = totals.retail > 0 ? Math.round(((totals.retail - totals.cost) / totals.retail) * 100) : 0;
                                      return (
                                        <div key={areaName} style={{ borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
                                          <span style={{ fontSize: '11px', color: 'var(--text-primary)', fontWeight: 600, display: 'block' }}>{areaName}</span>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                            <span>Billed Retail:</span>
                                            <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>R {formatNum2(totals.retail)}</span>
                                          </div>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                                            <span>Margin:</span>
                                            <span style={{ fontWeight: 700, color: areaMargin < 39 ? 'var(--text-danger)' : 'var(--text-success)' }}>{areaMargin}%</span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                </div>
                                
                                <div style={{ borderTop: '1px dashed var(--border)', paddingTop: '10px', fontSize: '10px', color: 'var(--text-tertiary)' }}>
                                  Allows PM to review spacing budgets before output generation.
                                </div>
                              </>
                            ) : (
                              /* PRODUCT CATALOGUE VIEW */
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <div style={{ display: 'flex', gap: '6px' }}>
                                  <input
                                    type="search"
                                    className="form-control"
                                    style={{ height: '28px', fontSize: '11px', padding: '4px 8px', flex: 1 }}
                                    placeholder="Search catalog..."
                                    value={catalogSearch}
                                    onChange={e => setCatalogSearch(e.target.value)}
                                  />
                                  <select
                                    className="form-control"
                                    style={{ height: '28px', fontSize: '11px', padding: '2px 4px', width: '90px' }}
                                    value={catalogCategory}
                                    onChange={e => setCatalogCategory(e.target.value)}
                                  >
                                    <option value="All">All Categories</option>
                                    <option value="Downlight">Downlight</option>
                                    <option value="Linear">Linear</option>
                                    <option value="Track">Track</option>
                                    <option value="Wall">Wall</option>
                                    <option value="Pendant">Pendant</option>
                                    <option value="Decorative">Decorative</option>
                                    <option value="Outer">Outer</option>
                                    <option value="Power">Power</option>
                                  </select>
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-xs"
                                    style={{ height: '28px', fontSize: '11px', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                                    onClick={() => handleOpenBoqCreateProduct(catalogSearch)}
                                    title="Create an ad-hoc product and add to BOQ"
                                  >
                                    <Plus size={12} /> + New
                                  </button>
                                </div>

                                {catalogLoading ? (
                                  <div style={{ textAlign: 'center', padding: '20px 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                                    Loading Catalogue...
                                  </div>
                                ) : catalogProducts.length === 0 ? (
                                  <div style={{ textAlign: 'center', padding: '24px 10px', fontSize: '12px', color: 'var(--text-secondary)', background: 'var(--bg-primary)', border: '1px dashed var(--border)', borderRadius: '6px' }}>
                                    <div>No products found matching "{catalogSearch}"</div>
                                    <button
                                      type="button"
                                      className="btn btn-primary btn-xs"
                                      style={{ marginTop: '10px', fontSize: '11px' }}
                                      onClick={() => handleOpenBoqCreateProduct(catalogSearch)}
                                    >
                                      + Create "{catalogSearch || 'Custom Product'}"
                                    </button>
                                  </div>
                                ) : (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '450px', overflowY: 'auto', paddingRight: '4px' }}>
                                    {catalogProducts.map(prod => (
                                      <div 
                                        key={prod.id} 
                                        style={{ 
                                          padding: '10px', 
                                          background: 'var(--bg-primary)', 
                                          border: '1px solid var(--border)', 
                                          borderRadius: '8px', 
                                          fontSize: '11px',
                                          display: 'flex',
                                          flexDirection: 'column',
                                          gap: '6px'
                                        }}
                                      >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <span style={{ fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'monospace' }}>{prod.sku}</span>
                                            {prod.one_to_one_code && (
                                              <span className="badge b-info" style={{ fontSize: '9px', padding: '1px 5px', fontWeight: 700, fontFamily: 'monospace' }}>
                                                {prod.one_to_one_code}
                                              </span>
                                            )}
                                          </div>
                                          <span style={{ fontSize: '9px', color: 'var(--text-secondary)', textTransform: 'uppercase', background: 'var(--bg-secondary)', padding: '2px 5px', borderRadius: '4px', border: '1px solid var(--border)', fontWeight: 600 }}>
                                            {prod.category || 'Product'}
                                          </span>
                                        </div>

                                        <div style={{ color: 'var(--text-primary)', fontSize: '11.5px', fontWeight: 600, lineHeight: '1.3' }}>
                                          {prod.client_description || prod.name}
                                        </div>

                                        {/* Specs Badges */}
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                                          {prod.brand && (
                                            <span style={{ fontSize: '9.5px', background: 'var(--bg-secondary)', padding: '1px 5px', borderRadius: '3px', color: 'var(--text-secondary)' }}>
                                              {prod.brand}
                                            </span>
                                          )}
                                          {prod.system_power && (
                                            <span style={{ fontSize: '9.5px', background: 'var(--bg-secondary)', padding: '1px 5px', borderRadius: '3px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                                              {prod.system_power}W
                                            </span>
                                          )}
                                          {prod.kelvin && (
                                            <span style={{ fontSize: '9.5px', background: 'var(--bg-secondary)', padding: '1px 5px', borderRadius: '3px', color: 'var(--text-secondary)' }}>
                                              {prod.kelvin}
                                            </span>
                                          )}
                                          {prod.dimming_protocol && (
                                            <span style={{ fontSize: '9.5px', background: 'var(--bg-secondary)', padding: '1px 5px', borderRadius: '3px', color: 'var(--text-info)' }}>
                                              {prod.dimming_protocol}
                                            </span>
                                          )}
                                          <span style={{ fontSize: '9.5px', color: prod.stock_level > 0 ? 'var(--text-success)' : 'var(--text-warning)', marginLeft: 'auto', fontWeight: 600 }}>
                                            {prod.stock_level > 0 ? `${prod.stock_level} In Stock` : 'Out of Stock'}
                                          </span>
                                        </div>

                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2px', paddingTop: '6px', borderTop: '1px solid var(--border)' }}>
                                          <span style={{ fontWeight: 800, color: 'var(--text-info)', fontSize: '12px' }}>
                                            R {formatNum2(prod.retail_price || 0)}
                                          </span>
                                          <div style={{ display: 'flex', gap: '6px' }}>
                                            <button
                                              type="button"
                                              className="btn btn-xs btn-ghost"
                                              style={{ fontSize: '10.5px', padding: '3px 8px', border: '1px solid var(--border)' }}
                                              onClick={() => setSelectedCatalogProduct(prod)}
                                            >
                                              Specs ↗
                                            </button>
                                            <button
                                              type="button"
                                              className="btn btn-xs btn-primary"
                                              style={{ fontSize: '10.5px', padding: '3px 10px', fontWeight: 600 }}
                                              onClick={() => handleAddProductToOrder(prod)}
                                            >
                                              + Add
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* ADD ROW CONTROLS */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button 
                            type="button"
                            className="btn btn-ghost"
                            style={{ border: '1px dashed var(--border)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
                            onClick={handleAddSpreadsheetRow}
                          >
                             <Plus size={14} /> Add new fixture row
                          </button>
                          
                          <button 
                            type="button"
                            className="btn btn-ghost"
                            style={{ border: '1px dashed var(--border-tertiary)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', background: 'rgba(0,0,0,0.02)' }}
                            onClick={handleAddBlankSpacerRow}
                            title="Insert a thin blank space row to group fixtures"
                          >
                             <Plus size={14} /> Add blank space row
                          </button>
                          
                          {!showAreaBreakdown && (
                            <button 
                              type="button"
                              className="btn btn-ghost"
                              style={{ border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', background: 'var(--bg-secondary)' }}
                              onClick={() => setShowAreaBreakdown(true)}
                            >
                              Show Area Breakdown 📊
                            </button>
                          )}
                        </div>
                        
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                          * Stock items highlight in <span style={{ color: 'var(--text-info)', fontWeight: 600 }}>blue</span>. Selections highlight in <span style={{ color: 'var(--text-success)', fontWeight: 600 }}>green</span>. Low-margins highlight in <span style={{ color: 'var(--text-danger)', fontWeight: 600 }}>red</span>.
                        </div>
                      </div>

                      {/* ORDER-LEVEL IMPORTANT NOTES (IMAGE 3 SPREADSHEET STYLE) */}
                      <div style={{ marginTop: '24px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                        <div style={{ background: '#3b82f6', color: '#ffffff', padding: '9px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '13px', letterSpacing: '0.4px' }}>
                            <span>NOTES:</span>
                            <span style={{ fontWeight: 500, fontSize: '12px', opacity: 0.95 }}>Please use this space to leave important notes :)</span>
                          </div>
                          {orderNotes && (
                            <span style={{ fontSize: '10px', fontWeight: 700, background: 'rgba(255,255,255,0.25)', padding: '2px 8px', borderRadius: '4px' }}>
                              Notes Attached
                            </span>
                          )}
                        </div>
                        <div style={{ padding: '14px 16px' }}>
                          <textarea
                            className="form-control"
                            rows={5}
                            placeholder="Please use this space to leave important notes for the order (e.g. The 13 drivers are meant for Kenzo's inside Owners Villa and Hoseki. They were originally meant to be 1-10V Dim, not DALI. We are not charging the client)..."
                            value={orderNotes}
                            onChange={e => {
                              setOrderNotes(e.target.value);
                              setHasUnsavedChanges(true);
                            }}
                            style={{
                              width: '100%',
                              fontSize: '12.5px',
                              lineHeight: '1.6',
                              padding: '10px 12px',
                              background: 'var(--bg-secondary)',
                              border: '1px solid var(--border)',
                              borderRadius: '6px',
                              color: 'var(--text-primary)',
                              resize: 'vertical',
                              minHeight: '100px',
                              fontFamily: 'inherit'
                            }}
                          />
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', fontSize: '11px', color: 'var(--text-tertiary)' }}>
                            <span>Order notes are shared across Takeoff and Sales Tracker. Click 'Save & Update' above to commit changes.</span>
                            <span>{orderNotes.length} characters</span>
                          </div>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}

            {workspaceSubTab === 'doc_gen' && (() => {
              const totalCost = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitCost || item.unit_cost) || 0)), 0);
              const totalRetailGross = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0)), 0);
              const totalCreditedRetail = (erpCreditedItems || []).reduce((s, item) => s + Math.abs(Number(item.totalRetail || 0)), 0);
              const totalRetail = Math.max(0, totalRetailGross - totalCreditedRetail);
              const discountedRetail = Math.max(0, totalRetail * (1 - (Number(orderDiscount) || 0) / 100));
              const effectiveVatPercent = orderVatPercent !== null && orderVatPercent !== undefined ? Number(orderVatPercent) : 15;
              const vatAmount = discountedRetail * (effectiveVatPercent / 100);
              const finalTotalInclVat = discountedRetail + vatAmount;
              const balanceOutstanding = Math.max(0, finalTotalInclVat - Number(orderPaidAmount));

              const groupedItems = {};
              activeOrderItems.forEach(item => {
                const areaName = item.area || 'General Spaces';
                if (!groupedItems[areaName]) groupedItems[areaName] = [];
                groupedItems[areaName].push(item);
              });

              const docCategories = [
                {
                  category: 'Commercial & Invoicing',
                  badge: 'Client Facing',
                  docs: [
                    { id: 'quote', name: 'Quotation (Summarized)', icon: <FileText size={14} /> },
                    { id: 'deposit_invoice', name: 'Deposit Invoice (70%)', icon: <DollarSign size={14} /> },
                    { id: 'balance_invoice', name: 'Balance Invoice', icon: <DollarSign size={14} /> },
                    { id: 'tax_invoice', name: 'Tax Invoice (Full)', icon: <DollarSign size={14} /> },
                    { id: 'statement', name: 'Progress Statement', icon: <TrendingUp size={14} /> }
                  ]
                },
                {
                  category: 'Site Execution & Specs',
                  badge: 'Contractor Safe',
                  docs: [
                    { id: 'schedule', name: 'Lighting Schedule', icon: <ClipboardList size={14} /> },
                    { id: 'boq_doc', name: 'Detailed BOQ Breakdown', icon: <Layers size={14} /> },
                    { id: 'technical_pack', name: 'Technical Pack Studio', icon: <BookOpen size={14} /> }
                  ]
                },
                {
                  category: 'Revisions & Variations',
                  badge: 'Audit Trail',
                  docs: [
                    { id: 'revision_audit', name: 'Revision & Variation Audit', icon: <History size={14} /> }
                  ]
                }
              ];

              const allDocIds = ['quote', 'deposit_invoice', 'balance_invoice', 'tax_invoice', 'statement', 'schedule', 'boq_doc', 'technical_pack', 'revision_audit'];

              const getDocTitle = (id) => {
                for (const cat of docCategories) {
                  const found = cat.docs.find(d => d.id === id);
                  if (found) return found.name;
                }
                return (id || '').toUpperCase();
              };

              return (
                <div className="animation-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
                  
                  {/* 1. TOP PUBLISHING STUDIO COMMAND BAR */}
                  <div className="card no-print" style={{
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border)',
                    borderRadius: '10px',
                    padding: '14px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '14px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
                  }}>
                    {/* Left: Active doc title & order metadata */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '8px',
                        background: 'rgba(23, 100, 230, 0.12)',
                        color: '#1764e6',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <FileText size={20} />
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                            {getDocTitle(selectedDocType)}
                          </h3>
                          <span style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: '12px',
                            background: 'var(--bg-secondary)',
                            color: 'var(--text-secondary)',
                            border: '1px solid var(--border)'
                          }}>
                            {selectedOrderId}
                          </span>
                        </div>
                        <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                          {clientCompany || 'Client'} • {activeOrderItems.length} active fittings • R {formatNum2(finalTotalInclVat)} Incl VAT
                        </span>
                      </div>
                    </div>

                    {/* Middle: Canvas View vs Compiled PDF View toggle */}
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      background: 'var(--bg-secondary)',
                      padding: '3px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)'
                    }}>
                      <button
                        type="button"
                        className="btn btn-xs"
                        style={{
                          background: docViewMode === 'sheet' ? 'var(--bg-primary)' : 'transparent',
                          color: docViewMode === 'sheet' ? 'var(--text-primary)' : 'var(--text-secondary)',
                          fontWeight: docViewMode === 'sheet' ? 700 : 500,
                          border: docViewMode === 'sheet' ? '1px solid var(--border)' : 'none',
                          borderRadius: '6px',
                          padding: '6px 14px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                          boxShadow: docViewMode === 'sheet' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                        }}
                        onClick={() => setDocViewMode('sheet')}
                      >
                        <FileText size={13} /> Presentation Sheet
                      </button>
                      <button
                        type="button"
                        className="btn btn-xs"
                        style={{
                          background: docViewMode === 'pdf' ? 'var(--bg-primary)' : 'transparent',
                          color: docViewMode === 'pdf' ? 'var(--text-primary)' : 'var(--text-secondary)',
                          fontWeight: docViewMode === 'pdf' ? 700 : 500,
                          border: docViewMode === 'pdf' ? '1px solid var(--border)' : 'none',
                          borderRadius: '6px',
                          padding: '6px 14px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                          boxShadow: docViewMode === 'pdf' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                        }}
                        onClick={() => {
                          setDocViewMode('pdf');
                          if (!livePreviewUrl) {
                            triggerLivePreviewCompile(selectedDocType, previewPage);
                          }
                        }}
                      >
                        <Printer size={13} /> PDF Template File
                      </button>
                    </div>

                    {/* Right: Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
                        onClick={() => window.print()}
                        title="Print Presentation Canvas"
                      >
                        <Printer size={14} /> Print Preview
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
                        onClick={handleDownloadExcelFile}
                        disabled={exportingXlsx}
                        title="Download Master Excel Spreadsheet (.xlsx)"
                      >
                        <FileSpreadsheet size={14} color="#107c41" /> Export Excel (.xlsx)
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-success"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          background: 'linear-gradient(135deg, #1f9a55 0%, #156b3b 100%)',
                          color: '#ffffff',
                          border: 'none',
                          boxShadow: '0 2px 6px rgba(21, 107, 59, 0.25)'
                        }}
                        onClick={handleExportXlsxTemplate}
                        disabled={exportingXlsx || checkedDocTypes.length === 0}
                      >
                        <Download size={14} />
                        {exportingXlsx
                          ? 'Compiling PDF Batch...'
                          : checkedDocTypes.length > 1
                          ? `Download Batch (${checkedDocTypes.length}) PDFs 📄`
                          : 'Download Official PDF 📄'}
                      </button>
                    </div>
                  </div>

                  {/* 2. HORIZONTAL CATEGORIZED DOCUMENT SHELF */}
                  <div className="card no-print" style={{
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border)',
                    borderRadius: '10px',
                    padding: '14px 18px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                          Document Catalog & Multi-Document Publisher
                        </span>
                        <span style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '10px',
                          background: checkedDocTypes.length > 0 ? 'rgba(16, 185, 129, 0.12)' : 'var(--bg-secondary)',
                          color: checkedDocTypes.length > 0 ? '#10b981' : 'var(--text-secondary)'
                        }}>
                          {checkedDocTypes.length} Selected for Batch Export
                        </span>
                      </div>

                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        style={{ fontSize: '11px', color: 'var(--text-info)', padding: '2px 8px' }}
                        onClick={() => {
                          if (checkedDocTypes.length === allDocIds.length) {
                            setCheckedDocTypes(['quote']);
                          } else {
                            setCheckedDocTypes(allDocIds);
                          }
                        }}
                      >
                        {checkedDocTypes.length === allDocIds.length ? 'Reset Batch to Quotation' : 'Select All 9 Documents'}
                      </button>
                    </div>

                    {/* Three Category Blocks */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                      gap: '14px'
                    }}>
                      {docCategories.map((cat) => (
                        <div
                          key={cat.category}
                          style={{
                            background: 'var(--bg-secondary)',
                            border: '1px solid var(--border)',
                            borderRadius: '8px',
                            padding: '10px 12px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                              {cat.category}
                            </span>
                            <span style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-secondary)', background: 'var(--bg-primary)', padding: '1px 6px', borderRadius: '4px' }}>
                              {cat.badge}
                            </span>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                            {cat.docs.map(doc => {
                              const isSelected = selectedDocType === doc.id;
                              const isChecked = checkedDocTypes.includes(doc.id);
                              return (
                                <div
                                  key={doc.id}
                                  onClick={() => setSelectedDocType(doc.id)}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    padding: '6px 10px',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    background: isSelected ? 'rgba(59, 130, 246, 0.12)' : 'var(--bg-primary)',
                                    border: '1px solid',
                                    borderColor: isSelected ? 'var(--border-info, #3b82f6)' : 'var(--border)',
                                    transition: 'all 0.15s ease'
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                                    <span style={{ color: isSelected ? 'var(--color-primary, #3b82f6)' : 'var(--text-secondary)' }}>
                                      {doc.icon}
                                    </span>
                                    <span style={{ fontSize: '12px', fontWeight: isSelected ? 700 : 500, color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                                      {doc.name}
                                    </span>
                                  </div>

                                  {/* Batch Export Checkbox Button */}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (isChecked) {
                                        setCheckedDocTypes(prev => prev.filter(id => id !== doc.id));
                                      } else {
                                        setCheckedDocTypes(prev => [...prev, doc.id]);
                                      }
                                    }}
                                    style={{
                                      background: 'transparent',
                                      border: 'none',
                                      padding: '2px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      cursor: 'pointer',
                                      color: isChecked ? '#10b981' : 'var(--text-secondary)',
                                      opacity: isChecked ? 1 : 0.6
                                    }}
                                    title={isChecked ? "Included in Batch PDF export" : "Click to include in Batch PDF export"}
                                  >
                                    {isChecked ? <CheckSquare size={15} /> : <Square size={15} />}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 3. DOCUMENT PRESENTATION ARTBOARD / VIEWER */}
                  {selectedDocType === 'revision_audit' ? (
                    <ClientVariationDocument
                      poNumber={selectedOrderId}
                      order={currentOrderObj}
                      onBackToWorkspace={() => setWorkspaceSubTab('boq')}
                    />
                  ) : selectedDocType === 'technical_pack' ? (
                    <div style={{
                      background: 'var(--bg-primary)',
                      color: 'var(--text-primary)',
                      padding: '48px 32px',
                      borderRadius: '10px',
                      border: '1px solid var(--border)',
                      boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
                      maxWidth: '880px',
                      margin: '0 auto',
                      textAlign: 'center'
                    }}>
                      <div style={{ fontSize: '42px', marginBottom: '12px' }}>📘</div>
                      <h3 style={{ margin: '0 0 8px 0', fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        One to One Architectural Technical Pack Studio
                      </h3>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px', maxWidth: '580px', margin: '0 auto 24px auto', lineHeight: 1.6 }}>
                        Compile high-resolution, standardized PDF Technical Packs containing complete photometric specs, wiring diagrams, cutouts, and installation guidelines for <strong>{selectedOrderId}</strong> ({activeOrderItems.length} active fittings).
                      </p>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
                        <button
                          className="btn btn-primary"
                          onClick={() => setIsTechPackModalOpen(true)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 26px', fontSize: '13.5px', fontWeight: 700 }}
                        >
                          <BookOpen size={16} /> Launch Technical Pack Studio
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div id="print-document-canvas-container" style={{
                      display: 'flex',
                      flexDirection: 'column',
                      width: '100%',
                      alignItems: 'center',
                      overflowX: 'auto',
                      padding: '24px 12px 48px 12px',
                      background: 'var(--bg-secondary)',
                      borderRadius: '10px',
                      border: '1px solid var(--border)'
                    }}>
                      {/* IF IN PDF MODE: SHOW PDF IFRAME */}
                      {docViewMode === 'pdf' && (
                        loadingLivePreview ? (
                          <div style={{
                            width: '100%',
                            maxWidth: '880px',
                            height: '600px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: 'var(--bg-primary)',
                            border: '1px dashed var(--border)',
                            borderRadius: '8px',
                            color: 'var(--text-secondary)',
                            marginBottom: '20px'
                          }}>
                            <div style={{
                              width: '40px',
                              height: '40px',
                              border: '3px solid rgba(255,255,255,0.1)',
                              borderTopColor: 'var(--primary, #1764e6)',
                              borderRadius: '50%',
                              animation: 'spin 1s linear infinite',
                              marginBottom: '16px'
                            }}></div>
                            <span style={{ fontSize: '14px', fontWeight: 600 }}>Compiling Document Preview...</span>
                            <span style={{ fontSize: '11px', opacity: 0.7, marginTop: '4px' }}>Generating from Master Excel template</span>
                          </div>
                        ) : livePreviewUrl ? (
                          <div className="no-print" style={{ width: '100%', maxWidth: '880px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '15px',
                              background: 'var(--bg-primary)',
                              border: '1px solid var(--border)',
                              borderRadius: '20px',
                              padding: '6px 16px',
                              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                            }}>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs"
                                disabled={previewPage <= 1}
                                onClick={() => setPreviewPage(p => Math.max(1, p - 1))}
                                style={{ fontSize: '14px', padding: '0 8px', minWidth: '32px', color: 'var(--text-primary)' }}
                              >
                                ◀
                              </button>
                              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', minWidth: '90px', textAlign: 'center' }}>
                                Page {previewPage}
                              </span>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs"
                                onClick={() => setPreviewPage(p => p + 1)}
                                style={{ fontSize: '14px', padding: '0 8px', minWidth: '32px', color: 'var(--text-primary)' }}
                              >
                                ▶
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs"
                                onClick={() => triggerLivePreviewCompile(selectedDocType, previewPage)}
                                style={{ fontSize: '12px', padding: '0 8px', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-info)' }}
                                title="Refresh Preview"
                              >
                                <RefreshCw size={12} /> Refresh
                              </button>
                            </div>
                            <iframe
                              src={`${livePreviewUrl}#page=${previewPage}&toolbar=0&navpanes=0`}
                              style={{
                                width: '100%',
                                height: '1000px',
                                border: 'none',
                                borderRadius: '8px',
                                boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
                                background: 'white'
                              }}
                              title="Live Document Preview"
                            />
                          </div>
                        ) : (
                          <div style={{
                            width: '100%',
                            maxWidth: '880px',
                            padding: '40px',
                            background: 'var(--bg-primary)',
                            border: '1px dashed var(--border)',
                            borderRadius: '8px',
                            textAlign: 'center',
                            marginBottom: '20px'
                          }}>
                            <Printer size={32} style={{ color: 'var(--text-secondary)', marginBottom: '12px' }} />
                            <h4 style={{ margin: '0 0 6px 0', fontSize: '15px', fontWeight: 700 }}>Compile Official PDF File</h4>
                            <p style={{ margin: '0 0 16px 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                              Click below to render the official binary PDF template from Cloud Run.
                            </p>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => triggerLivePreviewCompile(selectedDocType, previewPage)}
                            >
                              Compile PDF Preview
                            </button>
                          </div>
                        )
                      )}

                      {/* THE PRISTINE PRESENTATION ARTBOARD SHEET */}
                      <div 
                        id="print-document-canvas" 
                        className={docViewMode === 'pdf' ? "print-only-canvas" : ""}
                        style={{ 
                          width: '100%', 
                          maxWidth: '880px', 
                          background: '#ffffff', 
                          color: '#1e293b', 
                          padding: '48px 54px', 
                          borderRadius: '8px', 
                          boxShadow: '0 14px 44px rgba(0,0,0,0.14), 0 3px 8px rgba(0,0,0,0.06)',
                          fontFamily: 'system-ui, -apple-system, sans-serif'
                        }}
                      >
{/* Dynamic Document Header Letterhead */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2.5px solid #0f172a', paddingBottom: '20px', marginBottom: '24px' }}>
                          <div>
                            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: '#0f172a', letterSpacing: '0.5px' }}>
                              ONE TO ONE LIGHTING DESIGN
                            </h2>
                            <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '2px' }}>
                              Ecosystem Portal Output Engine • Premium Architectural Fixtures
                            </span>
                            <span style={{ fontSize: '10.5px', color: '#64748b', display: 'block' }}>
                              VAT Reg No: 4590312965 • Reg No: 2022/863083/07
                            </span>
                          </div>

                          <div style={{ textAlign: 'right' }}>
                            <span style={{ 
                              fontSize: '11px', 
                              textTransform: 'uppercase', 
                              letterSpacing: '1px', 
                              background: '#f1f5f9', 
                              color: '#0f172a', 
                              padding: '4px 10px', 
                              borderRadius: '4px', 
                              fontWeight: 700 
                            }}>
                              {activeDocType === 'quote' && 'BOQ Client Quotation'}
                              {activeDocType === 'deposit_invoice' && 'Deposit Invoice'}
                              {activeDocType === 'balance_invoice' && 'Balance Invoice'}
                              {activeDocType === 'tax_invoice' && 'Tax Invoice (Full)'}
                              {activeDocType === 'invoice' && 'Tax Invoice'}
                              {activeDocType === 'schedule' && 'Lighting Schedule'}
                              {activeDocType === 'delivery' && 'Warehouse Delivery Note'}
                              {activeDocType === 'statement' && 'Quotation Progress Statement'}
                            </span>
                            <h3 style={{ margin: '8px 0 0 0', fontSize: '18px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                              {selectedOrderId}
                            </h3>
                            <span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>Date: {orderDate}</span>
                            <span style={{ fontSize: '10px', color: '#64748b', display: 'block', fontStyle: 'italic' }}>Rep: {oneOneRep} | PM: {pmName}</span>
                          </div>
                        </div>

                        {/* RECIPIENT & CLIENT DETAILS METADATA BLOCK */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', fontSize: '11px', color: '#334155', marginBottom: '24px', background: '#f8fafc', padding: '16px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                          <div>
                            <span style={{ fontSize: '8.5px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block', marginBottom: '4px' }}>Client & Customer Details</span>
                            <strong style={{ fontSize: '12px', color: '#0f172a', display: 'block' }}>{clientCompany || 'Private Client'}</strong>
                            <span style={{ display: 'block', fontWeight: 500 }}>Attn: {clientContact || 'Erin Jones'}</span>
                            <span style={{ display: 'block' }}>Phone: {clientPhone || '—'}</span>
                            <span style={{ display: 'block' }}>Email: {clientEmail || '—'}</span>

                            <span style={{ fontSize: '8.5px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block', marginTop: '10px', marginBottom: '4px' }}>Project Vitals</span>
                            <strong style={{ fontSize: '12px', color: '#0f172a', display: 'block' }}>{projectFullName || 'Upper Primrose'}</strong>
                            <span style={{ display: 'block' }}>Tier: {projectTier || 'Signature'} | Size: {projectSize || '—'}</span>
                            <span style={{ display: 'block', fontSize: '10px', marginTop: '4px', fontStyle: 'italic' }}>
                              Electrician: {electrician} ({electricianPhone})
                            </span>
                            <span style={{ display: 'block', fontSize: '10px', fontStyle: 'italic' }}>
                              Contractor: {contractor} ({contractorPhone})
                            </span>
                            <span style={{ display: 'block', fontSize: '10px', fontStyle: 'italic' }}>
                              Designer: {interiorDesigner} ({interiorDesignerPhone})
                            </span>
                          </div>
                          
                          <div>
                            <span style={{ fontSize: '8.5px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block', marginBottom: '4px' }}>Delivery Address</span>
                            <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.4', background: 'white', padding: '8px', borderRadius: '4px', border: '1px solid #e2e8f0', minHeight: '50px' }}>
                              {deliveryAddress || '7 Ravenscraig Road, Woodstock, Cape Town, 7941'}
                            </div>

                            <span style={{ fontSize: '8.5px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block', marginTop: '10px', marginBottom: '4px' }}>Billing Details & Terms</span>
                            <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.4', background: 'white', padding: '8px', borderRadius: '4px', border: '1px solid #e2e8f0', minHeight: '70px', fontFamily: 'monospace', fontSize: '10px' }}>
                              {billingDetails || 'Standard Billing Details'}
                            </div>
                          </div>
                        </div>

                        {/* RENDER DYNAMIC TABLES BASED ON SELECTED DOCUMENT TYPE */}

                        {/* 1. CLIENT QUOTATION OUTFLOW */}
                        {activeDocType === 'quote' && (
                          <div>
                            <h4 style={{ margin: '0 0 12px 0', fontSize: '12.5px', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                              Itemized Bill of Quantity (BOQ) by Area
                            </h4>

                            {Object.entries(groupedItems).map(([areaName, items]) => {
                              const areaSum = items.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitRetail) || 0)), 0);
                              return (
                                <div key={areaName} style={{ marginBottom: '18px' }}>
                                  <div style={{ background: '#f1f5f9', padding: '6px 10px', fontSize: '11.5px', fontWeight: 700, color: '#0f172a', borderRadius: '4px', display: 'flex', justifyContent: 'space-between' }}>
                                    <span>Area: {areaName}</span>
                                    <span>Area Sub-total: R {formatNum2(areaSum)}</span>
                                  </div>

                                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginTop: '6px' }}>
                                    <thead>
                                      <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', textAlign: 'left' }}>
                                        <th style={{ padding: '6px', width: '40px', textAlign: 'center' }}>Qty</th>
                                        <th style={{ padding: '6px', width: '80px' }}>Type</th>
                                        <th style={{ padding: '6px' }}>Description</th>
                                        <th style={{ padding: '6px', width: '90px' }}>Brand</th>
                                        <th style={{ padding: '6px', width: '100px' }}>Supplier</th>
                                        <th style={{ padding: '6px', width: '100px', textAlign: 'right' }}>Unit Retail</th>
                                        <th style={{ padding: '6px', width: '100px', textAlign: 'right' }}>Total Retail</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {items.map(item => (
                                        <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                          <td style={{ padding: '6px', textAlign: 'center', fontWeight: 600 }}>{item.qty}</td>
                                          <td style={{ padding: '6px', fontFamily: 'monospace' }}>{item.type}</td>
                                          <td style={{ padding: '6px' }}>{item.description}</td>
                                          <td style={{ padding: '6px' }}>{item.brand}</td>
                                          <td style={{ padding: '6px' }}>{item.supplier || '—'}</td>
                                          <td style={{ padding: '6px', textAlign: 'right' }}>R {formatNum2(Number(item.unitRetail) || 0)}</td>
                                          <td style={{ padding: '6px', textAlign: 'right', fontWeight: 600 }}>
                                            R {formatNum2((Number(item.qty) || 0) * (Number(item.unitRetail) || 0))}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              );
                            })}

                            {/* VAT CALCULATIONS & FINAL BALANCES */}
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
                              <div style={{ width: '280px', fontSize: '11.5px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                  <span>BOQ Retail Subtotal:</span>
                                  <span>R {formatNum2(totalRetail)}</span>
                                </div>
                                {orderDiscount > 0 && (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-danger)' }}>
                                    <span>Volume Discount ({orderDiscount}%):</span>
                                    <span>- R {formatNum2(totalRetail * (orderDiscount/100))}</span>
                                  </div>
                                )}
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 600, borderTop: '1px solid #e2e8f0', paddingTop: '6px' }}>
                                  <span>Total Net Excl VAT:</span>
                                  <span>R {formatNum2(discountedRetail)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                  <span>VAT (15%):</span>
                                  <span>R {formatNum2(vatAmount)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 800, fontSize: '13.5px', borderTop: '2px solid #0f172a', paddingTop: '6px', background: '#f8fafc', padding: '6px', borderRadius: '4px' }}>
                                  <span>Total Billed Incl VAT:</span>
                                  <span>R {formatNum2(finalTotalInclVat)}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 1.5 DETAIL BOQ DOCUMENT OUTFLOW */}
                        {activeDocType === 'boq_doc' && (
                          <div>
                            <h4 style={{ margin: '0 0 12px 0', fontSize: '12.5px', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                              Detailed Bill of Quantity (BOQ) Breakdown
                            </h4>

                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginTop: '6px' }}>
                              <thead>
                                <tr style={{ borderBottom: '2px solid #0f172a', color: '#0f172a', textAlign: 'left', fontWeight: 700 }}>
                                  <th style={{ padding: '6px', width: '40px', textAlign: 'center' }}>#</th>
                                  <th style={{ padding: '6px', width: '120px' }}>Location (Floor/Area)</th>
                                  <th style={{ padding: '6px', width: '90px' }}>Code</th>
                                  <th style={{ padding: '6px' }}>Description</th>
                                  <th style={{ padding: '6px', width: '80px' }}>Dimming</th>
                                  <th style={{ padding: '6px', width: '80px' }}>ETA</th>
                                  <th style={{ padding: '6px', width: '40px', textAlign: 'center' }}>Qty</th>
                                  <th style={{ padding: '6px', width: '90px', textAlign: 'right' }}>Unit Retail</th>
                                  <th style={{ padding: '6px', width: '90px', textAlign: 'right' }}>Total Retail</th>
                                </tr>
                              </thead>
                              <tbody>
                                {[...activeOrderItems]
                                  .sort((a, b) => {
                                    const floorA = (a.floor || '').toLowerCase();
                                    const floorB = (b.floor || '').toLowerCase();
                                    if (floorA !== floorB) return floorA.localeCompare(floorB);
                                    return (a.area || '').toLowerCase().localeCompare((b.area || '').toLowerCase());
                                  })
                                  .map((item, idx) => (
                                    <tr key={item.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                      <td style={{ padding: '6px', textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                                      <td style={{ padding: '6px', fontWeight: 500 }}>
                                        {item.floor ? `${item.floor} - ` : ''}{item.area || '—'}
                                      </td>
                                      <td style={{ padding: '6px', fontFamily: 'monospace', color: '#0284c7' }}>{item.code || '—'}</td>
                                      <td style={{ padding: '6px' }}>
                                        <strong>{item.brand ? `[${item.brand}] ` : ''}</strong>
                                        {item.description}
                                      </td>
                                      <td style={{ padding: '6px' }}>
                                        <span style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontSize: '10px' }}>
                                          {item.dimming || 'Non-dim'}
                                        </span>
                                      </td>
                                      <td style={{ padding: '6px', whiteSpace: 'nowrap' }}>{item.eta || '4 weeks'}</td>
                                      <td style={{ padding: '6px', textAlign: 'center', fontWeight: 600 }}>{item.qty}</td>
                                      <td style={{ padding: '6px', textAlign: 'right' }}>R {formatNum2(Number(item.unitRetail) || 0)}</td>
                                      <td style={{ padding: '6px', textAlign: 'right', fontWeight: 600 }}>
                                        R {formatNum2((Number(item.qty) || 0) * (Number(item.unitRetail) || 0))}
                                      </td>
                                    </tr>
                                  ))}
                              </tbody>
                            </table>

                            {/* VAT CALCULATIONS & FINAL BALANCES */}
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
                              <div style={{ width: '280px', fontSize: '11.5px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                  <span>BOQ Retail Subtotal:</span>
                                  <span>R {formatNum2(totalRetail)}</span>
                                </div>
                                {orderDiscount > 0 && (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-danger)' }}>
                                    <span>Volume Discount ({orderDiscount}%):</span>
                                    <span>- R {formatNum2(totalRetail * (orderDiscount/100))}</span>
                                  </div>
                                )}
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 600, borderTop: '1px solid #e2e8f0', paddingTop: '6px' }}>
                                  <span>Total Net Excl VAT:</span>
                                  <span>R {formatNum2(discountedRetail)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                  <span>VAT (15%):</span>
                                  <span>R {formatNum2(vatAmount)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 800, fontSize: '13.5px', borderTop: '2px solid #0f172a', paddingTop: '6px', background: '#f8fafc', padding: '6px', borderRadius: '4px' }}>
                                  <span>Total Billed Incl VAT:</span>
                                  <span>R {formatNum2(finalTotalInclVat)}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 2. TAX INVOICE OUTFLOW */}
                        {(activeDocType === 'invoice' || activeDocType === 'deposit_invoice' || activeDocType === 'balance_invoice' || activeDocType === 'tax_invoice') && (() => {
                          const defaultDepositRate = (finalTotalInclVat < 10000 && finalTotalInclVat > 0) ? 100 : 70;
                          const effectiveDepositPercent = orderDepositPercent !== null && orderDepositPercent !== undefined 
                            ? Number(orderDepositPercent) 
                            : defaultDepositRate;
                          const calculatedDepositVal = finalTotalInclVat * (effectiveDepositPercent / 100);
                          const calculatedBalanceVal = Math.max(0, finalTotalInclVat - calculatedDepositVal);

                          return (
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                              <h4 style={{ margin: 0, fontSize: '12.5px', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px', flex: 1 }}>
                                {activeDocType === 'deposit_invoice' && `Official Billing Deposit Invoice (${effectiveDepositPercent}% Due)`}
                                {activeDocType === 'balance_invoice' && 'Official Billing Remaining Balance Invoice'}
                                {activeDocType === 'tax_invoice' && 'Official Tax Billing Invoice (Full Value)'}
                                {activeDocType === 'invoice' && 'Official Tax Billing Invoice'}
                              </h4>
                              
                              {/* Large Diagonal Style Paid Badge */}
                              <div style={{ 
                                border: `2.5px solid ${balanceOutstanding === 0 ? '#10b981' : '#f59e0b'}`, 
                                color: balanceOutstanding === 0 ? '#10b981' : '#f59e0b', 
                                textTransform: 'uppercase', 
                                padding: '4px 12px', 
                                borderRadius: '6px', 
                                fontSize: '12px', 
                                fontWeight: 900,
                                transform: 'rotate(-5deg)',
                                marginLeft: '15px'
                              }}>
                                {activeDocType === 'deposit_invoice' ? (
                                  orderPaidAmount >= calculatedDepositVal ? 'DEPOSIT PAID ✓' : 'DEPOSIT PENDING'
                                ) : balanceOutstanding === 0 ? 'PAID IN FULL ✓' : 'BALANCE OUTSTANDING'}
                              </div>
                            </div>

                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginBottom: '20px' }}>
                              <thead>
                                <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', textAlign: 'left' }}>
                                  <th style={{ padding: '8px', width: '50px', textAlign: 'center' }}>Qty</th>
                                  <th style={{ padding: '8px' }}>Description</th>
                                  <th style={{ padding: '8px', width: '120px' }}>Area Space</th>
                                  <th style={{ padding: '8px', width: '100px', textAlign: 'right' }}>Unit Price (Ex VAT)</th>
                                  <th style={{ padding: '8px', width: '100px', textAlign: 'right' }}>Total (Ex VAT)</th>
                                </tr>
                              </thead>
                              <tbody>
                                {activeOrderItems.map(item => (
                                  <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                    <td style={{ padding: '8px', textAlign: 'center', fontWeight: 600 }}>{item.qty}</td>
                                    <td style={{ padding: '8px' }}>
                                      <strong>{item.brand}</strong> - {item.description}
                                    </td>
                                    <td style={{ padding: '8px', color: '#64748b' }}>{item.area} ({item.floor})</td>
                                    <td style={{ padding: '8px', textAlign: 'right' }}>R {formatNum2(Number(item.unitRetail) * (1 - orderDiscount/100))}</td>
                                    <td style={{ padding: '8px', textAlign: 'right', fontWeight: 600 }}>
                                      R {formatNum2((Number(item.qty) || 0) * (Number(item.unitRetail) || 0) * (1 - orderDiscount/100))}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>

                            {/* TAX BREAKDOWN TABLE */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '20px', marginTop: '20px' }}>
                              <div style={{ fontSize: '10.5px', color: '#64748b', background: '#f8fafc', padding: '12px', borderRadius: '6px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div>
                                  <strong>Standard Payment Bank Details:</strong><br />
                                  First National Bank (FNB)<br />
                                  Account Number: 6289012345<br />
                                  Branch Code: 250655<br />
                                  Reference: Quote ID <strong>{selectedOrderId}</strong><br />
                                  Send POP to finance@1to1lighting.com
                                </div>
                                {orderPayments && orderPayments.length > 0 && (
                                  <div style={{ borderTop: '1px solid #cbd5e1', paddingTop: '8px', marginTop: '4px' }}>
                                    <strong>Payments Received:</strong>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
                                      {orderPayments.map((p, idx) => (
                                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e2e8f0', paddingBottom: '2px' }}>
                                          <span>{p.date} - {p.reference || 'EFT'}</span>
                                          <strong style={{ color: '#10b981' }}>R {formatNum2(Number(p.amount))}</strong>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div style={{ fontSize: '11.5px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                {activeDocType === 'deposit_invoice' ? (
                                  <>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                      <span>Total Project Value (Incl VAT):</span>
                                      <span>R {formatNum2(finalTotalInclVat)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                      <span>Deposit Percentage Required:</span>
                                      <span>{effectiveDepositPercent}%</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 800, fontSize: '13px', borderTop: '2px solid #0f172a', paddingTop: '6px', background: '#f8fafc', padding: '6px', borderRadius: '4px' }}>
                                      <span>DEPOSIT AMOUNT DUE:</span>
                                      <span>R {formatNum2(calculatedDepositVal)}</span>
                                    </div>
                                  </>
                                ) : activeDocType === 'balance_invoice' ? (
                                  <>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                      <span>Total Project Value (Incl VAT):</span>
                                      <span>R {formatNum2(finalTotalInclVat)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#10b981', fontWeight: 600 }}>
                                      <span>Less: Deposit Paid ({effectiveDepositPercent}%):</span>
                                      <span>R {formatNum2(calculatedDepositVal)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 800, fontSize: '13px', borderTop: '2px solid #0f172a', paddingTop: '6px', background: '#f8fafc', padding: '6px', borderRadius: '4px' }}>
                                      <span>BALANCE OUTSTANDING:</span>
                                      <span>R {formatNum2(calculatedBalanceVal)}</span>
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                      <span>Total Net Invoice EX VAT:</span>
                                      <span>R {formatNum2(discountedRetail)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                      <span>VAT (15%):</span>
                                      <span>R {formatNum2(vatAmount)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 700, borderTop: '1px solid #e2e8f0', paddingTop: '6px' }}>
                                      <span>Gross Value (Incl VAT):</span>
                                      <span>R {formatNum2(finalTotalInclVat)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#10b981', fontWeight: 600 }}>
                                      <span>Amount Paid Received:</span>
                                      <span>R {formatNum2(Number(orderPaidAmount))}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#f59e0b', fontWeight: 800, borderTop: '2px solid #0f172a', paddingTop: '6px', background: '#f8fafc', padding: '6px', borderRadius: '4px' }}>
                                      <span>Balance Outstanding:</span>
                                      <span>R {formatNum2(balanceOutstanding)}</span>
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                          );
                        })()}

                        {/* 3. TECHNICAL LIGHTING SCHEDULE OUTFLOW (PRICES COMPLETELY HIDDEN) */}
                        {activeDocType === 'schedule' && (
                          <div>
                            <div style={{ background: '#f8fafc', border: '1.5px solid #cbd5e1', borderRadius: '6px', padding: '12px', marginBottom: '18px', fontSize: '11px', color: '#475569' }}>
                              <strong>TECHNICAL INSTALLATION DIRECTIVE:</strong> This lighting schedule contains exclusively installation and product specification details for site execution. **All pricing structures are hidden** to maintain clean logistics focus on site.
                            </div>

                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
                              <thead>
                                <tr style={{ borderBottom: '2px solid #0f172a', color: '#0f172a', textAlign: 'left', fontWeight: 700 }}>
                                  <th style={{ padding: '8px', width: '40px', textAlign: 'center' }}>Qty</th>
                                  <th style={{ padding: '8px', width: '90px' }}>1:1 Code</th>
                                  <th style={{ padding: '8px', width: '70px' }}>Type</th>
                                  <th style={{ padding: '8px', width: '110px' }}>Item Code</th>
                                  <th style={{ padding: '8px' }}>Internal Technical Specification</th>
                                  <th style={{ padding: '8px', width: '90px' }}>Floor</th>
                                  <th style={{ padding: '8px', width: '100px' }}>Area Space</th>
                                  <th style={{ padding: '8px', width: '80px' }}>Dimming</th>
                                  <th style={{ padding: '8px', width: '90px' }}>Brand</th>
                                  <th style={{ padding: '8px', width: '100px' }}>Supplier</th>
                                </tr>
                              </thead>
                              <tbody>
                                {activeOrderItems.map(item => (
                                  <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                                    <td style={{ padding: '8px', textAlign: 'center', fontWeight: 700 }}>{item.qty}</td>
                                    <td style={{ padding: '8px', fontFamily: 'monospace' }}>{item.oneOneCode || '—'}</td>
                                    <td style={{ padding: '8px', fontFamily: 'monospace', fontWeight: 600 }}>{item.type}</td>
                                    <td style={{ padding: '8px', fontFamily: 'monospace', color: '#0284c7' }}>{item.code || '—'}</td>
                                    <td style={{ padding: '8px' }}>{item.description}</td>
                                    <td style={{ padding: '8px' }}>{item.floor}</td>
                                    <td style={{ padding: '8px', fontWeight: 500 }}>{item.area}</td>
                                    <td style={{ padding: '8px' }}>
                                      <span style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontSize: '10px' }}>
                                        {item.dimming || 'Non-dim'}
                                      </span>
                                    </td>
                                    <td style={{ padding: '8px' }}>{item.brand}</td>
                                    <td style={{ padding: '8px' }}>{item.supplier || '—'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}



                        {/* 5. QUOTATION PROGRESS STATEMENT */}
                        {activeDocType === 'statement' && (
                          <div>
                            <h4 style={{ margin: '0 0 16px 0', fontSize: '13px', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                              Quotation Balance Statement & Delivery Status
                            </h4>

                            {/* Ledger Statement Card */}
                            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px', marginBottom: '24px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
                              <div>
                                <span style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block' }}>Total Quotation (EX VAT)</span>
                                <span style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a', display: 'block', marginTop: '4px' }}>R {formatNum2(discountedRetail)}</span>
                              </div>
                              <div>
                                <span style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block' }}>Total Paid (Received)</span>
                                <span style={{ fontSize: '18px', fontWeight: 800, color: '#10b981', display: 'block', marginTop: '4px' }}>R {formatNum2(Number(orderPaidAmount))}</span>
                              </div>
                              <div>
                                <span style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block' }}>Outstanding Balance</span>
                                <span style={{ fontSize: '18px', fontWeight: 800, color: balanceOutstanding > 0 ? '#f59e0b' : '#64748b', display: 'block', marginTop: '4px' }}>R {formatNum2(balanceOutstanding)}</span>
                              </div>
                            </div>

                            {/* Progress Bar Indicators */}
                            <div style={{ marginBottom: '30px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#475569', marginBottom: '6px' }}>
                                <span>Quotation Payment Cleared:</span>
                                <strong>{finalTotalInclVat > 0 ? Math.min(100, Math.round((Number(orderPaidAmount) / finalTotalInclVat) * 100)) : 0}%</strong>
                              </div>
                              <div style={{ background: '#f1f5f9', height: '10px', borderRadius: '5px', overflow: 'hidden' }}>
                                <div style={{ 
                                  background: '#10b981', 
                                  height: '100%', 
                                  width: `${finalTotalInclVat > 0 ? Math.min(100, Math.round((Number(orderPaidAmount) / finalTotalInclVat) * 100)) : 0}%` 
                                }}></div>
                              </div>
                            </div>
                            
                            {/* Spacing areas delivery summary */}
                            <h5 style={{ margin: '0 0 8px 0', fontSize: '11.5px', color: '#0f172a' }}>Site Area Delivery Summaries</h5>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              {Object.entries(groupedItems).map(([areaName, items]) => {
                                const inStockCount = items.filter(item => 
                                  item.stockStatus === 'In Stock' || 
                                  (item.itemType || item.item_type) === 'Service'
                                ).length;
                                const percentDelivered = items.length > 0 ? Math.round((inStockCount / items.length) * 100) : 0;
                                
                                return (
                                  <div key={areaName} style={{ border: '1px solid #e2e8f0', borderRadius: '6px', padding: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px' }}>
                                    <div>
                                      <strong>{areaName}</strong>
                                      <span style={{ display: 'block', fontSize: '10px', color: '#64748b', marginTop: '2px' }}>
                                        {inStockCount} of {items.length} fixtures in stock/delivered on site
                                      </span>
                                    </div>
                                    
                                    <div style={{ textAlign: 'right' }}>
                                      <span style={{ 
                                        background: percentDelivered === 100 ? '#d1fae5' : '#fef3c7', 
                                        color: percentDelivered === 100 ? '#065f46' : '#92400e', 
                                        padding: '2px 8px', 
                                        borderRadius: '4px', 
                                        fontSize: '10px',
                                        fontWeight: 600
                                      }}>
                                        {percentDelivered === 100 ? 'Fully Delivered' : `${percentDelivered}% Completed`}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* CUSTOM DYNAMIC DOCUMENT OUTFLOW FALLBACK */}
                        {!['quote', 'boq_doc', 'schedule', 'deposit_invoice', 'balance_invoice', 'tax_invoice', 'statement'].includes(activeDocType) && (
                          <div>
                            <h4 style={{ margin: '0 0 12px 0', fontSize: '12.5px', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px', textTransform: 'capitalize' }}>
                              {activeDocType.replace(/_/g, ' ')} Document Preview
                            </h4>

                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginTop: '6px' }}>
                              <thead>
                                <tr style={{ borderBottom: '2px solid #0f172a', color: '#0f172a', textAlign: 'left', fontWeight: 700 }}>
                                  <th style={{ padding: '6px', width: '40px', textAlign: 'center' }}>#</th>
                                  <th style={{ padding: '6px', width: '120px' }}>Location</th>
                                  <th style={{ padding: '6px', width: '90px' }}>Code</th>
                                  <th style={{ padding: '6px' }}>Description</th>
                                  <th style={{ padding: '6px', width: '40px', textAlign: 'center' }}>Qty</th>
                                  <th style={{ padding: '6px', width: '90px', textAlign: 'right' }}>Unit Retail</th>
                                  <th style={{ padding: '6px', width: '90px', textAlign: 'right' }}>Total Retail</th>
                                </tr>
                              </thead>
                              <tbody>
                                {activeOrderItems.map((item, idx) => (
                                  <tr key={item.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                    <td style={{ padding: '6px', textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                                    <td style={{ padding: '6px', fontWeight: 500 }}>{item.area || 'General'}</td>
                                    <td style={{ padding: '6px', fontFamily: 'monospace', color: '#0284c7' }}>{item.code || '—'}</td>
                                    <td style={{ padding: '6px' }}>{item.description}</td>
                                    <td style={{ padding: '6px', textAlign: 'center', fontWeight: 600 }}>{item.qty}</td>
                                    <td style={{ padding: '6px', textAlign: 'right' }}>R {formatNum2(Number(item.unitRetail) || 0)}</td>
                                    <td style={{ padding: '6px', textAlign: 'right', fontWeight: 600 }}>
                                      R {formatNum2((Number(item.qty) || 0) * (Number(item.unitRetail) || 0))}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
                              <div style={{ width: '280px', fontSize: '11.5px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 600, borderTop: '1px solid #e2e8f0', paddingTop: '6px' }}>
                                  <span>Subtotal Excl VAT:</span>
                                  <span>R {formatNum2(discountedRetail)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                  <span>VAT (15%):</span>
                                  <span>R {formatNum2(vatAmount)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 800, fontSize: '13.5px', borderTop: '2px solid #0f172a', paddingTop: '6px', background: '#f8fafc', padding: '6px', borderRadius: '4px' }}>
                                  <span>Total Billed Incl VAT:</span>
                                  <span>R {formatNum2(finalTotalInclVat)}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* CUSTOM TERMS AND NOTES BLOCK */}
                        <div style={{ marginTop: '36px', borderTop: '1px solid #cbd5e1', paddingTop: '16px', fontSize: '10.5px', color: '#475569', lineHeight: '1.5' }}>
                          <span style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block', marginBottom: '4px' }}>Notes & Contractual Terms</span>
                          {customTerms}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
            {/* SUB-TAB: GOOGLE DRIVE & FILES SCOPED TO THIS ORDER */}
            {workspaceSubTab === 'files' && (
              <div className="animation-fade-in" style={{ padding: '4px 0', minHeight: '620px' }}>
                <DriveFileExplorer
                  scope="order"
                  orderId={selectedOrderId}
                  orderRef={selectedOrderId}
                  projectName={selectedProjectKey || ''}
                />
              </div>
            )}

            {workspaceSubTab === 'operations' && (() => {
              const totalCost = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitCost || item.unit_cost) || 0)), 0);
              const totalRetailGross = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0)), 0);
              const totalCreditedRetail = (erpCreditedItems || []).reduce((s, item) => s + Math.abs(Number(item.totalRetail || 0)), 0);
              const totalRetail = Math.max(0, totalRetailGross - totalCreditedRetail);
              const discountedRetail = Math.max(0, totalRetail * (1 - (Number(orderDiscount) || 0) / 100));
              const effectiveVatPercent = orderVatPercent !== null && orderVatPercent !== undefined ? Number(orderVatPercent) : 15;
              const vatAmount = discountedRetail * (effectiveVatPercent / 100);
              const finalTotalInclVat = discountedRetail + vatAmount;
              const balanceOutstanding = Math.max(0, finalTotalInclVat - Number(orderPaidAmount));
              const defaultDepositRate = (finalTotalInclVat < 10000 && finalTotalInclVat > 0) ? 100 : 70;
              const effectiveDepositPercent = orderDepositPercent !== null && orderDepositPercent !== undefined 
                ? Number(orderDepositPercent) 
                : defaultDepositRate;
              const depositRequired = finalTotalInclVat * (effectiveDepositPercent / 100);
              const depositCleared = orderPaidAmount >= depositRequired;

              const totalErpCredited = (orderCreditNotes || []).reduce((sum, cn) => sum + Math.abs(Number(cn.totalValue || cn.value || cn.amount || 0)), 0);
              const grossOrderValue = activeOrderItems.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0), 0) * (1 - (orderDiscount || 0) / 100);
              const netOrderValue = Math.max(0, grossOrderValue - totalErpCredited);

              const isDocVoided = (doc) => {
                const s = String(doc?.status || '').toLowerCase();
                return s === 'cancelled' || s === 'voided' || Boolean(doc?.voided_at);
              };

              const allPls = activeOrderObject?.packingLists || [];
              const allDns = activeOrderObject?.deliveryNotes || [];
              const voidedCount = allPls.filter(isDocVoided).length + allDns.filter(isDocVoided).length;
              const displayedPackingLists = allPls.filter(pl => showVoidedLogisticsDocs || !isDocVoided(pl));
              const displayedDeliveryNotes = allDns.filter(dn => showVoidedLogisticsDocs || !isDocVoided(dn));
              const totalVisible = displayedPackingLists.length + displayedDeliveryNotes.length;

              const poList = activeOrderObject?.purchaseOrders || [];
              const grnList = activeOrderObject?.goodsReceivedNotes || [];
              const invoiceList = activeOrderObject?.invoices || [];

              return (
                <div className="animation-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '18px', width: '100%' }}>
                  {/* 1. TOP EXECUTIVE OPERATIONS RIBBON (4 KPI CARDS) */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                    
                    {/* KPI 1: CASH FLOW & PAYMENTS */}
                    <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '16px', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.4px' }}>
                          Cash Flow & Balance
                        </span>
                        <DollarSign size={16} color="var(--text-info)" />
                      </div>
                      <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        R {formatNum2(orderPaidAmount)}
                        <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-secondary)', marginLeft: '6px' }}>Paid</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '11.5px', color: 'var(--text-secondary)', paddingTop: '6px', borderTop: '1px dashed var(--border)' }}>
                        <span>Total: <strong>R {formatNum2(finalTotalInclVat)}</strong></span>
                        <span style={{ color: balanceOutstanding > 0 ? 'var(--text-warning)' : 'var(--text-success)', fontWeight: 600 }}>
                          Bal: R {formatNum2(balanceOutstanding)}
                        </span>
                      </div>
                    </div>

                    {/* KPI 2: 70% DEPOSIT PROCUREMENT GATE */}
                    <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '16px', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.4px' }}>
                          {effectiveDepositPercent}% Deposit Gate
                        </span>
                        <CheckCircle size={16} color={depositCleared ? '#10b981' : '#f59e0b'} />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '3px 10px',
                          borderRadius: '12px',
                          background: depositCleared ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
                          color: depositCleared ? '#10b981' : '#d97706',
                          border: '1px solid',
                          borderColor: depositCleared ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'
                        }}>
                          {depositCleared ? 'CLEARED FOR PROCUREMENT ✓' : 'DEPOSIT PENDING'}
                        </span>
                      </div>
                      <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--text-secondary)', paddingTop: '6px', borderTop: '1px dashed var(--border)' }}>
                        {depositCleared
                          ? `Cleared full ${effectiveDepositPercent}% required (R ${formatNum2(depositRequired)})`
                          : `Requires R ${formatNum2(Math.max(0, depositRequired - orderPaidAmount))} more before releasing POs`}
                      </div>
                    </div>

                    {/* KPI 3: SUPPLIER PURCHASING */}
                    <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '16px', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.4px' }}>
                          Supplier Procurement
                        </span>
                        <ClipboardList size={16} color="var(--text-info)" />
                      </div>
                      <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {poList.length} <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Purchase Orders</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '11.5px', color: 'var(--text-secondary)', paddingTop: '6px', borderTop: '1px dashed var(--border)' }}>
                        <span>GRNs: <strong>{grnList.length} Received</strong></span>
                        <span>Items: <strong>{activeOrderItems.length} Fittings</strong></span>
                      </div>
                    </div>

                    {/* KPI 4: LOGISTICS & CREDITS */}
                    <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '16px', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.4px' }}>
                          Site Fulfillment & Returns
                        </span>
                        <Truck size={16} color="var(--text-info)" />
                      </div>
                      <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {displayedDeliveryNotes.length} <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Delivery Notes</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '11.5px', color: 'var(--text-secondary)', paddingTop: '6px', borderTop: '1px dashed var(--border)' }}>
                        <span>Invoices: <strong>{invoiceList.length}</strong></span>
                        <span style={{ color: orderCreditNotes.length > 0 ? 'var(--text-danger)' : 'var(--text-secondary)' }}>
                          Credits: <strong>{orderCreditNotes.length}</strong>
                        </span>
                      </div>
                    </div>

                  </div>

                  {/* 2. OPERATIONS FILTER / DRILL-DOWN SUB-PILL BAR */}
                  <div style={{
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border)',
                    borderRadius: '10px',
                    padding: '10px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      {[
                        { id: 'all', label: '⚡ All Operations Overview', count: null },
                        { id: 'payments', label: '💳 Payments & Receipts', count: orderPayments.length },
                        { id: 'purchasing', label: '📋 Supplier POs & GRNs', count: poList.length + grnList.length },
                        { id: 'invoices', label: '💵 Client Invoices', count: invoiceList.length },
                        { id: 'logistics', label: '📦 Logistics & Waybills', count: displayedDeliveryNotes.length },
                        { id: 'credits', label: '🔴 ERP Credit Notes', count: orderCreditNotes.length }
                      ].map(tab => {
                        const isActive = operationsSubSection === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            className="btn btn-xs"
                            style={{
                              background: isActive ? 'var(--bg-secondary)' : 'transparent',
                              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                              fontWeight: isActive ? 700 : 500,
                              border: isActive ? '1px solid var(--border)' : '1px solid transparent',
                              borderRadius: '6px',
                              padding: '5px 12px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              cursor: 'pointer'
                            }}
                            onClick={() => setOperationsSubSection(tab.id)}
                          >
                            <span>{tab.label}</span>
                            {tab.count !== null && (
                              <span style={{
                                fontSize: '10px',
                                padding: '1px 5px',
                                borderRadius: '8px',
                                background: isActive ? 'var(--color-primary, #3b82f6)' : 'var(--border)',
                                color: isActive ? '#fff' : 'var(--text-secondary)'
                              }}>
                                {tab.count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                      Order {selectedOrderId} &bull; Operational Health Cockpit
                    </span>
                  </div>

                  {/* 3. OPERATIONS CONTENT SECTIONS */}
                  {/* PAYMENTS SECTION */}
                  {(operationsSubSection === 'all' || operationsSubSection === 'payments') && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {operationsSubSection === 'all' && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.4px' }}>
                            💳 Section 1: Customer Payments & Receipts ({orderPayments.length})
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            style={{ fontSize: '11px', color: 'var(--text-info)' }}
                            onClick={() => setOperationsSubSection('payments')}
                          >
                            Focus Section ↗
                          </button>
                        </div>
                      )}
                      /* SUB-TAB 3: DEDICATED PALLADIUM PAYMENTS LOG WORKSPACE */
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px' }}>
                
                {/* Left Side: Authentic Palladium Allocations Ledger */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  
                  <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-info)' }}>
                          💳 Palladium Payments Received Ledger
                        </h4>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                          Live read-only receipts allocated from Palladium ERP ({orderPayments.length} payment{orderPayments.length === 1 ? '' : 's'})
                        </span>
                      </div>

                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', fontWeight: 600 }}
                        onClick={() => navigate('/payments', { state: { filterOrderId: selectedOrderId } })}
                      >
                        <CreditCard size={13} /> Open Payments & Allocations Hub
                      </button>
                    </div>
                    
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ borderBottom: '2px solid var(--border)', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', fontSize: '10.5px', letterSpacing: '0.5px' }}>
                            <th style={{ padding: '8px 10px' }}>Receipt / Doc #</th>
                            <th style={{ padding: '8px 10px' }}>Date</th>
                            <th style={{ padding: '8px 10px' }}>Payment Type</th>
                            <th style={{ padding: '8px 10px' }}>Reference / ERP Memo</th>
                            <th style={{ padding: '8px 10px', textAlign: 'right' }}>Amount Paid</th>
                            <th style={{ padding: '8px 10px', textAlign: 'center' }}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {orderPayments.length === 0 ? (
                            <tr>
                              <td colSpan={6} style={{ padding: '36px 10px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                <CreditCard size={28} style={{ margin: '0 auto 8px auto', opacity: 0.4 }} />
                                <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>No customer payments allocated yet for this quotation.</div>
                                <div style={{ fontSize: '11.5px', marginTop: '4px' }}>Allocate receipts from Palladium ERP via the Payments Hub.</div>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-primary"
                                  style={{ marginTop: '12px', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11.5px' }}
                                  onClick={() => navigate('/payments', { state: { filterOrderId: selectedOrderId } })}
                                >
                                  <CreditCard size={13} /> Go to Payments & Allocations
                                </button>
                              </td>
                            </tr>
                          ) : (
                            orderPayments.map((p, idx) => (
                              <tr key={p.id || idx} style={{ borderBottom: '1px solid var(--border)' }}>
                                <td style={{ padding: '10px', fontWeight: 700, fontFamily: 'monospace', color: '#3b82f6' }}>
                                  {p.receipt_no || p.receiptNo || (p.reference && p.reference.startsWith('RC-') ? p.reference : `RC-00000${idx + 1}`)}
                                </td>
                                <td style={{ padding: '10px', color: 'var(--text-secondary)' }}>
                                  {p.date ? new Date(p.date).toLocaleDateString('en-ZA', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                                </td>
                                <td style={{ padding: '10px' }}>
                                  <span className="badge b-info" style={{ fontSize: '11px', fontWeight: 600 }}>
                                    {p.type || 'Deposit Payment'}
                                  </span>
                                </td>
                                <td style={{ padding: '10px', color: 'var(--text-secondary)', maxWidth: '220px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {p.notes || p.reference || '—'}
                                </td>
                                <td style={{ padding: '10px', textAlign: 'right', fontWeight: 800, color: 'var(--text-success)', fontSize: '13px' }}>
                                  R {formatNum2((Number(p.amount) || 0))}
                                </td>
                                <td style={{ padding: '10px', textAlign: 'center' }}>
                                  <span style={{ fontSize: '10.5px', fontWeight: 700, padding: '2px 8px', borderRadius: '10px', background: 'rgba(16,185,129,0.12)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }}>
                                    Active ✓
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Right Side: Payment Status Vitals Card */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {(() => {
                    const totalCost = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitCost || item.unit_cost) || 0)), 0);
                    const totalRetailGross = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0)), 0);
                    const totalCreditedRetail = (erpCreditedItems || []).reduce((s, item) => s + Math.abs(Number(item.totalRetail || 0)), 0);
                    const totalRetail = Math.max(0, totalRetailGross - totalCreditedRetail);
                    const discountedRetail = Math.max(0, totalRetail * (1 - (Number(orderDiscount) || 0) / 100));
                    const effectiveVatPercent = orderVatPercent !== null && orderVatPercent !== undefined ? Number(orderVatPercent) : 15;
                    const vatAmount = discountedRetail * (effectiveVatPercent / 100);
                    const finalTotalInclVat = discountedRetail + vatAmount;
                    const balanceOutstanding = Math.max(0, finalTotalInclVat - Number(orderPaidAmount));
                    const defaultDepositRate = (finalTotalInclVat < 10000 && finalTotalInclVat > 0) ? 100 : 70;
                    const effectiveDepositPercent = orderDepositPercent !== null && orderDepositPercent !== undefined 
                      ? Number(orderDepositPercent) 
                      : defaultDepositRate;
                    const depositRequired = finalTotalInclVat * (effectiveDepositPercent / 100);
                    const depositCleared = orderPaidAmount >= depositRequired;

                    return (
                      <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        <h4 style={{ margin: 0, fontSize: '13px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                          Payment Vitals & Balances
                        </h4>

                        <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Total Quotation Value (Ex VAT):</span>
                          <strong style={{ display: 'block', fontSize: '18px', color: 'var(--text-primary)', marginTop: '2px' }}>
                            R {formatNum2(discountedRetail)}
                          </strong>
                        </div>

                        <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Gross Value ({effectiveVatPercent === 0 ? '0% VAT' : `Incl ${effectiveVatPercent}% VAT`}):</span>
                          <strong style={{ display: 'block', fontSize: '18px', color: 'var(--text-primary)', marginTop: '2px' }}>
                            R {formatNum2(finalTotalInclVat)}
                          </strong>
                        </div>

                        <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Total Paid to Date:</span>
                          <strong style={{ display: 'block', fontSize: '18px', color: 'var(--text-success)', marginTop: '2px' }}>
                            R {formatNum2(orderPaidAmount)}
                          </strong>
                        </div>

                        <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Outstanding Balance:</span>
                          <strong style={{ display: 'block', fontSize: '18px', color: balanceOutstanding > 0 ? 'var(--text-warning)' : 'var(--text-muted)', marginTop: '2px' }}>
                            R {formatNum2(balanceOutstanding)}
                          </strong>
                        </div>

                        <div style={{ background: 'var(--bg-primary)', padding: '10px 14px', borderRadius: '6px', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ 
                            width: '12px', 
                            height: '12px', 
                            borderRadius: '50%', 
                            background: depositCleared ? 'var(--text-success)' : 'var(--text-warning)' 
                          }}></div>
                          <div>
                            <span style={{ fontSize: '11px', fontWeight: 600, display: 'block' }}>{effectiveDepositPercent}% Deposit Status</span>
                            <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                              {depositCleared ? 'Cleared ✓' : `Requires R ${formatNum2(Math.max(0, depositRequired - orderPaidAmount))} more`}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="btn btn-sm btn-outline"
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', width: '100%', fontSize: '11.5px', fontWeight: 600 }}
                          onClick={() => navigate('/payments', { state: { filterOrderId: selectedOrderId } })}
                        >
                          <CreditCard size={13} /> Open Payments & Allocations
                        </button>
                      </div>
                    );
                  })()}
                </div>
              </div>
                    </div>
                  )}

                  {/* PURCHASING SECTION */}
                  {(operationsSubSection === 'all' || operationsSubSection === 'purchasing') && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {operationsSubSection === 'all' && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.4px' }}>
                            📋 Section 2: Supplier Procurement & Goods Received ({poList.length + grnList.length})
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            style={{ fontSize: '11px', color: 'var(--text-info)' }}
                            onClick={() => setOperationsSubSection('purchasing')}
                          >
                            Focus Section ↗
                          </button>
                        </div>
                      )}
                      /* SUB-TAB 5: PURCHASING & RECEIVING REFERENCE VIEW */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-info)' }}>
                        📋 Purchasing & Receiving Documents
                      </h4>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Purchase Orders and Goods Received Notes issued for this quotation order.</span>
                    </div>
                    <button 
                      type="button" 
                      className="btn btn-sm btn-outline" 
                      style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                      onClick={() => navigate('/purchasing', { state: { filterOrderId: selectedOrderId } })}
                    >
                      <ClipboardList size={14} /> Open Purchasing Dashboard
                    </button>
                  </div>

                  <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '6px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'var(--text-secondary)', fontWeight: 600 }}>
                          <th style={{ padding: '10px 12px' }}>Document ID</th>
                          <th style={{ padding: '10px 12px' }}>Document Type</th>
                          <th style={{ padding: '10px 12px' }}>Date Issued</th>
                          <th style={{ padding: '10px 12px' }}>Items Count</th>
                          <th style={{ padding: '10px 12px' }}>Supplier</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(!activeOrderObject?.purchaseOrders?.length && !activeOrderObject?.goodsReceivedNotes?.length) ? (
                          <tr>
                            <td colSpan={5} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                              No purchase orders or goods received notes have been generated for this order yet. Go to Purchasing & Receiving to draft one.
                            </td>
                          </tr>
                        ) : (
                          <>
                            {/* Render POs */}
                            {(activeOrderObject?.purchaseOrders || []).map((po, idx) => (
                              <tr key={`po-${idx}`} style={{ borderBottom: '1px solid var(--border)', background: 'transparent' }}>
                                <td 
                                  style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-info)', fontFamily: 'monospace', cursor: 'pointer', textDecoration: 'underline' }}
                                  onClick={() => navigate('/purchasing', { state: { openDocId: po.id, projectKey: activeOrderObject.projectKey } })}
                                >
                                  {po.id}
                                </td>
                                <td style={{ padding: '10px 12px' }}>📋 Purchase Order</td>
                                <td style={{ padding: '10px 12px', fontFamily: 'monospace' }}>{po.date || '—'}</td>
                                <td style={{ padding: '10px 12px' }}>{(po.items || []).length} items</td>
                                <td style={{ padding: '10px 12px' }}>{po.supplier || '—'}</td>
                              </tr>
                            ))}
                            {/* Render GRNs */}
                            {(activeOrderObject?.goodsReceivedNotes || []).map((grn, idx) => (
                              <tr key={`grn-${idx}`} style={{ borderBottom: '1px solid var(--border)', background: 'transparent' }}>
                                <td 
                                  style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-info)', fontFamily: 'monospace', cursor: 'pointer', textDecoration: 'underline' }}
                                  onClick={() => navigate('/purchasing', { state: { openDocId: grn.id, projectKey: activeOrderObject.projectKey } })}
                                >
                                  {grn.id}
                                </td>
                                <td style={{ padding: '10px 12px' }}>📥 Goods Received Note</td>
                                <td style={{ padding: '10px 12px', fontFamily: 'monospace' }}>{grn.date || '—'}</td>
                                <td style={{ padding: '10px 12px' }}>{(grn.items || []).length} items</td>
                                <td style={{ padding: '10px 12px' }}>{activeOrderObject.supplier || '—'}</td>
                              </tr>
                            ))}
                          </>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
                    </div>
                  )}

                  {/* INVOICES SECTION */}
                  {(operationsSubSection === 'all' || operationsSubSection === 'invoices') && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {operationsSubSection === 'all' && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.4px' }}>
                            💵 Section 3: Client Invoicing ({invoiceList.length})
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            style={{ fontSize: '11px', color: 'var(--text-info)' }}
                            onClick={() => setOperationsSubSection('invoices')}
                          >
                            Focus Section ↗
                          </button>
                        </div>
                      )}
                      /* SUB-TAB 6: INVOICING REFERENCE VIEW */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-info)' }}>
                        💵 Client Product Invoices
                      </h4>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Client product invoices generated for this quotation order.</span>
                    </div>
                    <button 
                      type="button" 
                      className="btn btn-sm btn-outline" 
                      style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                      onClick={() => navigate('/invoices', { state: { filterOrderId: selectedOrderId } })}
                    >
                      <FileText size={14} /> Open Invoices Dashboard
                    </button>
                  </div>

                  <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '6px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'var(--text-secondary)', fontWeight: 600 }}>
                          <th style={{ padding: '10px 12px' }}>Invoice ID</th>
                          <th style={{ padding: '10px 12px' }}>Document Type</th>
                          <th style={{ padding: '10px 12px' }}>Date Issued</th>
                          <th style={{ padding: '10px 12px' }}>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {!activeOrderObject?.clientInvoices?.length ? (
                          <tr>
                            <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                              No product invoices have been issued for this order yet. Go to Invoices ledger to create one.
                            </td>
                          </tr>
                        ) : (
                          activeOrderObject.clientInvoices.map((inv, idx) => (
                            <tr key={`inv-${idx}`} style={{ borderBottom: '1px solid var(--border)', background: 'transparent' }}>
                              <td 
                                style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-info)', fontFamily: 'monospace', cursor: 'pointer', textDecoration: 'underline' }}
                                onClick={() => navigate('/invoices', { state: { openDocId: inv.id, filterOrderId: selectedOrderId } })}
                              >
                                {inv.id}
                              </td>
                              <td style={{ padding: '10px 12px' }}>💵 Client Product Invoice</td>
                              <td style={{ padding: '10px 12px', fontFamily: 'monospace' }}>{inv.date || '—'}</td>
                              <td style={{ padding: '10px 12px', fontWeight: 600 }}>
                                R {formatNum2(Number(inv.totalValue || inv.value || inv.amount || (inv.items ? inv.items.reduce((s, it) => s + ((it.qtyAction || it.qty || 0) * (it.unitPrice || it.rate || it.unitCost || 0)), 0) : 0)))}
                              </td>

                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
                    </div>
                  )}

                  {/* LOGISTICS SECTION */}
                  {(operationsSubSection === 'all' || operationsSubSection === 'logistics') && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {operationsSubSection === 'all' && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.4px' }}>
                            📦 Section 4: Site Logistics & Waybills ({displayedDeliveryNotes.length})
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            style={{ fontSize: '11px', color: 'var(--text-info)' }}
                            onClick={() => setOperationsSubSection('logistics')}
                          >
                            Focus Section ↗
                          </button>
                        </div>
                      )}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-info)' }}>
                          📦 Logistics Documents & Waybills
                        </h4>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Packing Lists and Delivery Notes issued for this quotation order.</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        {voidedCount > 0 && (
                          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)', cursor: 'pointer', userSelect: 'none', background: 'var(--bg-primary)', border: '1px solid var(--border)', padding: '5px 10px', borderRadius: '4px' }}>
                            <input 
                              type="checkbox" 
                              checked={showVoidedLogisticsDocs} 
                              onChange={(e) => setShowVoidedLogisticsDocs(e.target.checked)} 
                              style={{ cursor: 'pointer' }}
                            />
                            Show Voided / Cancelled ({voidedCount})
                          </label>
                        )}
                        <button 
                          type="button" 
                          className="btn btn-sm btn-outline" 
                          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                          onClick={() => navigate('/logistics', { state: { filterOrderId: selectedOrderId } })}
                        >
                          <Truck size={14} /> Open Logistics Dashboard
                        </button>
                      </div>
                    </div>

                    <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '6px' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'var(--text-secondary)', fontWeight: 600 }}>
                            <th style={{ padding: '10px 12px' }}>Document ID</th>
                            <th style={{ padding: '10px 12px' }}>Document Type</th>
                            <th style={{ padding: '10px 12px' }}>Date Issued</th>
                            <th style={{ padding: '10px 12px' }}>Items Count</th>
                            <th style={{ padding: '10px 12px' }}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {totalVisible === 0 ? (
                            <tr>
                              <td colSpan={5} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                {voidedCount > 0 && !showVoidedLogisticsDocs
                                  ? `All ${voidedCount} document(s) on this order are voided. Tick 'Show Voided / Cancelled' to view them.`
                                  : 'No packing lists or delivery notes have been generated for this order yet. Go to Logistics to draft one.'}
                              </td>
                            </tr>
                          ) : (
                            <>
                              {/* Render Packing Lists */}
                              {displayedPackingLists.map((pl, idx) => {
                                const isVoided = isDocVoided(pl);
                                return (
                                  <tr 
                                    key={`pl-${idx}`} 
                                    style={{ 
                                      borderBottom: '1px solid var(--border)', 
                                      background: isVoided ? 'rgba(239, 68, 68, 0.03)' : 'transparent',
                                      opacity: isVoided ? 0.65 : 1
                                    }}
                                  >
                                    <td 
                                      style={{ 
                                        padding: '10px 12px', 
                                        fontWeight: 600, 
                                        color: isVoided ? 'var(--text-secondary)' : 'var(--text-info)', 
                                        fontFamily: 'monospace', 
                                        cursor: 'pointer', 
                                        textDecoration: isVoided ? 'line-through' : 'underline' 
                                      }}
                                      onClick={() => navigate('/logistics', { state: { openDocId: pl.id, projectKey: pl.projectKey || activeOrderObject.projectKey } })}
                                    >
                                      {pl.id}
                                    </td>
                                    <td style={{ padding: '10px 12px' }}>📋 Packing List / Box Label</td>
                                    <td style={{ padding: '10px 12px', fontFamily: 'monospace' }}>{pl.date || '—'}</td>
                                    <td style={{ padding: '10px 12px' }}>{(pl.items || []).length} items</td>
                                    <td style={{ padding: '10px 12px' }}>
                                      {isVoided ? (
                                        <span className="badge b-danger" style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>Voided</span>
                                      ) : pl.status === 'Delivered' ? (
                                        <span className="badge b-success">Delivered</span>
                                      ) : (
                                        <span className="badge b-info">{pl.status || 'Issued'}</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                              {/* Render Delivery Notes */}
                              {displayedDeliveryNotes.map((dn, idx) => {
                                const isVoided = isDocVoided(dn);
                                const dnStatusLower = String(dn.status || '').toLowerCase();
                                const isDelivered = dnStatusLower === 'delivered';
                                return (
                                  <tr 
                                    key={`dn-${idx}`} 
                                    style={{ 
                                      borderBottom: '1px solid var(--border)', 
                                      background: isVoided ? 'rgba(239, 68, 68, 0.03)' : 'transparent',
                                      opacity: isVoided ? 0.65 : 1
                                    }}
                                  >
                                    <td 
                                      style={{ 
                                        padding: '10px 12px', 
                                        fontWeight: 600, 
                                        color: isVoided ? 'var(--text-secondary)' : 'var(--text-info)', 
                                        fontFamily: 'monospace', 
                                        cursor: 'pointer', 
                                        textDecoration: isVoided ? 'line-through' : 'underline' 
                                      }}
                                      onClick={() => navigate('/logistics', { state: { openDocId: dn.id, projectKey: dn.projectKey || activeOrderObject.projectKey } })}
                                    >
                                      {dn.id}
                                    </td>
                                    <td style={{ padding: '10px 12px' }}>🚚 Delivery Note (Waybill)</td>
                                    <td style={{ padding: '10px 12px', fontFamily: 'monospace' }}>{dn.date || '—'}</td>
                                    <td style={{ padding: '10px 12px' }}>{(dn.items || []).length} items</td>
                                    <td style={{ padding: '10px 12px' }}>
                                      {isVoided ? (
                                        <span className="badge b-danger" style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>Voided</span>
                                      ) : isDelivered ? (
                                        <span className="badge b-success" style={{ background: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0' }}>Delivered</span>
                                      ) : (
                                        <span className="badge b-warning" style={{ background: '#fffbeb', color: '#b45309', border: '1px solid #fde68a' }}>🚚 Dispatched</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
                    </div>
                  )}

                  {/* CREDITS SECTION */}
                  {((operationsSubSection === 'all' && orderCreditNotes.length > 0) || operationsSubSection === 'credits') && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {operationsSubSection === 'all' && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 4px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-danger)', letterSpacing: '0.4px' }}>
                            🔴 Section 5: ERP Credit Notes & Returned Items ({orderCreditNotes.length})
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            style={{ fontSize: '11px', color: 'var(--text-danger)' }}
                            onClick={() => setOperationsSubSection('credits')}
                          >
                            Focus Section ↗
                          </button>
                        </div>
                      )}
                      /* SUB-TAB: CREDITS & RETURNS */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* VITAL METRICS CARD GRID FOR CREDITS */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
                  <div style={{ background: 'var(--bg-primary)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total ERP Credit Notes</span>
                    <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-danger)', display: 'block', margin: '4px 0' }}>
                      {orderCreditNotes.length} Document{orderCreditNotes.length === 1 ? '' : 's'}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>Allocated from Palladium ERP</span>
                  </div>

                  <div style={{ background: 'var(--bg-primary)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Retail Credited</span>
                    <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-danger)', display: 'block', margin: '4px 0' }}>
                      -R {formatNum2(totalErpCredited)}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>Customer credit deduction</span>
                  </div>

                  <div style={{ background: 'var(--bg-primary)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Net Order Value</span>
                    <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', display: 'block', margin: '4px 0' }}>
                      R {formatNum2(netOrderValue)}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>Gross order minus total ERP credits</span>
                  </div>
                </div>

                {/* 1. OFFICIAL PALLADIUM ERP CREDIT NOTES TABLE */}
                <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-danger)' }}>
                        🔴 Official Palladium ERP Credit Notes ({orderCreditNotes.length})
                      </h4>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Credit Notes allocated from Palladium ERP against this quotation order.</span>
                    </div>
                    <button 
                      type="button" 
                      className="btn btn-sm btn-outline" 
                      style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                      onClick={() => navigate('/invoices')}
                    >
                      <FileText size={14} /> Open Invoices Workspace
                    </button>
                  </div>

                  <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '6px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-secondary)', fontWeight: 600 }}>
                          <th style={{ padding: '10px 12px' }}>Document ID</th>
                          <th style={{ padding: '10px 12px' }}>Document Type</th>
                          <th style={{ padding: '10px 12px' }}>Date Issued</th>
                          <th style={{ padding: '10px 12px' }}>Items Credited</th>
                          <th style={{ padding: '10px 12px', textAlign: 'center' }}>Billing Intent</th>
                          <th style={{ padding: '10px 12px', textAlign: 'right' }}>Credited Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orderCreditNotes.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                              No Credit Notes have been allocated to this order yet. Go to Invoices workspace to allocate pending Credit Notes from Palladium.
                            </td>
                          </tr>
                        ) : (
                          orderCreditNotes.map((cn, idx) => {
                            const isReInvoice = cn.re_invoice_intent === 'WILL_REINVOICE';
                            return (
                              <tr key={`cn-${idx}`} style={{ borderBottom: '1px solid var(--border)', background: 'transparent' }}>
                                <td 
                                  style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--text-danger)', fontFamily: 'monospace', cursor: 'pointer', textDecoration: 'underline' }}
                                  onClick={() => navigate('/invoices')}
                                >
                                  {cn.id}
                                </td>
                                <td style={{ padding: '10px 12px' }}>
                                  <span style={{ padding: '2px 8px', borderRadius: '4px', background: 'rgba(239, 68, 68, 0.12)', color: 'var(--text-danger)', fontSize: '10.5px', fontWeight: 700 }}>
                                    🔴 Credit Note (ERP)
                                  </span>
                                </td>
                                <td style={{ padding: '10px 12px', fontFamily: 'monospace' }}>{String(cn.date || '').split('T')[0] || '—'}</td>
                                <td style={{ padding: '10px 12px' }}>
                                  {cn.items?.length > 0 ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                      {cn.items.map((it, iIdx) => (
                                        <span key={iIdx} style={{ fontSize: '11px', color: 'var(--text-primary)' }}>
                                          {it.code} (Qty: {Math.abs(Number(it.qtyAction || it.qty || 1))})
                                        </span>
                                      ))}
                                    </div>
                                  ) : `${cn.items?.length || 1} items`}
                                </td>
                                <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                                  <select
                                    value={isReInvoice ? 'WILL_REINVOICE' : 'WILL_NOT_REINVOICE'}
                                    onChange={(e) => handleUpdateCreditNoteIntent(cn.id, e.target.value)}
                                    style={{
                                      fontSize: '11px',
                                      fontWeight: 600,
                                      padding: '3px 8px',
                                      borderRadius: '4px',
                                      border: isReInvoice ? '1px solid #f59e0b' : '1px solid #10b981',
                                      background: isReInvoice ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                                      color: isReInvoice ? '#b45309' : '#047857',
                                      cursor: 'pointer',
                                      outline: 'none'
                                    }}
                                  >
                                    <option value="WILL_NOT_REINVOICE">✓ Will NOT Re-invoice (Closed)</option>
                                    <option value="WILL_REINVOICE">⏳ Will Re-invoice (Pending Re-bill)</option>
                                  </select>
                                </td>
                                <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--text-danger)', textAlign: 'right' }}>
                                  -R {formatNum2(Math.abs(Number(cn.totalValue || cn.value || cn.amount || 0)))}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 2. ITEMIZED CREDITED LINES BREAKDOWN TABLE */}
                {erpCreditedItems.length > 0 && (
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '20px' }}>
                    <div style={{ marginBottom: '16px' }}>
                      <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-danger)' }}>
                        📋 Itemized Credited Line Items ({erpCreditedItems.length})
                      </h4>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>All individual line items credited across allocated Palladium ERP Credit Notes.</span>
                    </div>

                    <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '6px' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(239, 68, 68, 0.08)', color: 'var(--text-danger)', fontWeight: 700 }}>
                            <th style={{ padding: '10px 12px', width: '70px', textAlign: 'center' }}>Qty</th>
                            <th style={{ padding: '10px 12px', width: '140px' }}>Credit Note #</th>
                            <th style={{ padding: '10px 12px', width: '110px' }}>Date Issued</th>
                            <th style={{ padding: '10px 12px', width: '160px' }}>Item Code</th>
                            <th style={{ padding: '10px 12px' }}>Description</th>
                            <th style={{ padding: '10px 12px', width: '110px', textAlign: 'right' }}>Unit Retail</th>
                            <th style={{ padding: '10px 12px', width: '120px', textAlign: 'right' }}>Total Credited</th>
                            <th style={{ padding: '10px 12px', width: '130px', textAlign: 'center' }}>Billing Intent</th>
                            <th style={{ padding: '10px 12px', width: '140px' }}>Allocated By</th>
                          </tr>
                        </thead>
                        <tbody>
                          {erpCreditedItems.map((item, idx) => (
                            <tr key={item.id || idx} style={{ borderBottom: '1px solid var(--border)', background: 'rgba(239, 68, 68, 0.02)' }}>
                              <td style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 700, color: 'var(--text-danger)' }}>
                                {item.qty}
                              </td>
                              <td 
                                style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--text-danger)', fontFamily: 'monospace', cursor: 'pointer', textDecoration: 'underline' }}
                                onClick={() => navigate('/invoices')}
                              >
                                🔴 {item.creditNoteId}
                              </td>
                              <td style={{ padding: '10px 12px', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                                {String(item.creditNoteDate || '').split('T')[0] || '—'}
                              </td>
                              <td style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                                {item.code}
                              </td>
                              <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>
                                {item.description}
                              </td>
                              <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'monospace' }}>
                                R {formatNum2(item.unitRetail)}
                              </td>
                              <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, color: 'var(--text-danger)', fontFamily: 'monospace' }}>
                                -R {formatNum2(Math.abs(item.totalRetail || 0))}
                              </td>
                              <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                                {item.reInvoiceIntent === 'WILL_REINVOICE' ? (
                                  <span style={{ fontSize: '10.5px', padding: '2px 6px', borderRadius: '4px', background: 'rgba(245, 158, 11, 0.12)', color: '#b45309', fontWeight: 600, border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                                    ⏳ Re-invoice
                                  </span>
                                ) : (
                                  <span style={{ fontSize: '10.5px', padding: '2px 6px', borderRadius: '4px', background: 'rgba(16, 185, 129, 0.12)', color: '#047857', fontWeight: 600, border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                                    ✓ Closed
                                  </span>
                                )}
                              </td>
                              <td style={{ padding: '10px 12px', fontSize: '11px', color: 'var(--text-tertiary)' }}>
                                {item.allocatedBy || 'Palladium ERP'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {workspaceSubTab === 'audits' && (
              <AuditHistoryTab
                poNumber={selectedOrderId}
                order={currentOrderObj}
                onOpenVariationDocument={() => {
                  setSelectedDocType('revision_audit');
                  setWorkspaceSubTab('doc_gen');
                }}
              />
            )}

            

          </div>
        </div>
      )}

      {/* SUB-ORDER / PHASE CREATION MODAL */}
      <SubOrderModal
        isOpen={showSubOrderModal}
        onClose={() => setShowSubOrderModal(false)}
        masterOrder={currentOrderObj?.po_number ? currentOrderObj : { po_number: selectedOrderId, quote_name: quoteName }}
        items={activeOrderItems}
        onSubOrderCreated={async (res) => {
          if (refreshProjects) await refreshProjects();
          if (selectedOrderId) {
            fetchCurrentOrderItems(selectedOrderId);
          }
        }}
      />

      {/* ON-SITE ITEM VARIATION & SWAP MODAL */}
      <ItemSwapModal
        isOpen={!!swapTargetItem}
        onClose={() => setSwapTargetItem(null)}
        item={swapTargetItem}
        poNumber={selectedOrderId}
        catalogProducts={catalogProducts}
        onSwapCompleted={(res) => {
          refreshProjects();
          if (selectedOrderId) {
            fetchCurrentOrderItems(selectedOrderId);
          }
        }}
      />

      {/* CREATE PURCHASE ORDER MODAL */}
      {showCreatePoModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, animation: 'fadeIn 0.2s ease'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '400px', overflow: 'hidden' }}>
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="card-title">Setup Spec Quotation BOQ</div>
              <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setShowCreatePoModal(false)}>✕</button>
            </div>
            
            <form onSubmit={handleCreatePo}>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Quote / Order Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. General Lighting, Extras 2"
                    value={newPoForm.quote_name || ''} 
                    onChange={e => setNewPoForm({...newPoForm, quote_name: e.target.value})}
                    className="form-control"
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Linked Project</label>
                  <input
                    type="text"
                    placeholder="🔍 Filter project name..."
                    className="form-control"
                    style={{ marginBottom: '6px', fontSize: '12px', padding: '6px 10px', height: '30px' }}
                    value={poProjectSearch}
                    onChange={e => {
                      const search = e.target.value;
                      setPoProjectSearch(search);
                      const filtered = Object.values(projects).filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
                      if (filtered.length > 0) {
                        setNewPoForm(prev => ({ ...prev, projectKey: filtered[0].key }));
                      }
                    }}
                  />
                  <select 
                    className="form-control" 
                    value={projects[newPoForm.projectKey] ? newPoForm.projectKey : (newPoForm.projectKey === 'direct-client' ? 'direct-client' : (Object.keys(projects)[0] || 'direct-client'))} 
                    onChange={e => setNewPoForm({...newPoForm, projectKey: e.target.value})}
                  >
                    <option value="direct-client">-- Client Direct / No Project --</option>
                    {Object.values(projects)
                      .filter(p => (p.name || '').toLowerCase().includes(poProjectSearch.toLowerCase()))
                      .map(p => (
                        <option key={p.key} value={p.key}>{p.name}</option>
                      ))}
                  </select>
                </div>



                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Initial Status</label>
                    <select 
                      className="form-control" 
                      value={newPoForm.status} 
                      onChange={e => setNewPoForm({...newPoForm, status: e.target.value})}
                    >
                      <option>Draft</option>
                      <option>Pending</option>
                      <option>Ongoing</option>
                      <option>Complete</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Delivery ETA</label>
                    <input 
                      type="text" 
                      placeholder="e.g. 28 May"
                      value={newPoForm.eta} 
                      onChange={e => setNewPoForm({...newPoForm, eta: e.target.value})}
                      className="form-control"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 20px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn" disabled={isSubmittingPo} onClick={() => setShowCreatePoModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isSubmittingPo}>
                  {isSubmittingPo ? 'Initializing...' : 'Initialize BOQ & Open Spec 🧠'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      
      </div>

      {/* LINK/UNLINK SHIFT PROJECT OR CLIENT MODAL */}
      {linkModalItem && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, animation: 'fadeIn 0.2s ease'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '440px', overflow: 'hidden' }}>
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="card-title">Link / Shift: {linkModalItem.id}</div>
              <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setLinkModalItem(null)}>✕</button>
            </div>
            
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Linked Project</label>
                <input
                  type="text"
                  placeholder="🔍 Filter project name..."
                  className="form-control"
                  style={{ marginBottom: '6px', fontSize: '12px', padding: '6px 10px', height: '30px' }}
                  value={linkProjectSearch}
                  onChange={e => {
                    const search = e.target.value;
                    setLinkProjectSearch(search);
                    const filtered = Object.values(projects).filter(p => p.projectType !== 'Client-Direct' && p.name.toLowerCase().includes(search.toLowerCase()));
                    if (filtered.length > 0) {
                      const nextKey = filtered[0].key;
                      setLinkProjectKey(nextKey);
                      if (!linkClient && filtered[0].client) {
                        setLinkClient(filtered[0].client);
                      }
                    }
                  }}
                />
                <select 
                  className="form-control" 
                  value={linkProjectKey} 
                  onChange={e => {
                    const nextKey = e.target.value;
                    setLinkProjectKey(nextKey);
                    if (nextKey && !linkClient) {
                      const proj = projects[nextKey];
                      if (proj && proj.client) {
                        setLinkClient(proj.client);
                      }
                    }
                  }}
                >
                  <option value="">-- Client Direct / No Project --</option>
                  {Object.values(projects)
                    .filter(p => p.projectType !== 'Client-Direct' && p.name.toLowerCase().includes(linkProjectSearch.toLowerCase()))
                    .map(p => (
                      <option key={p.key} value={p.key}>{p.name}</option>
                    ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Linked Client (Contact)</label>
                <select 
                  className="form-control" 
                  value={linkClient} 
                  onChange={e => setLinkClient(e.target.value)}
                >
                  <option value="">-- Select Client --</option>
                  {combinedContacts.map(c => (
                    <option key={c.id} value={c.name}>{c.name} ({c.company || 'Private'})</option>
                  ))}
                </select>
              </div>

              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', background: 'var(--bg-secondary)', padding: '10px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                <strong>Linking Note:</strong> Orders can be assigned any custom client while remaining linked to their project.
              </div>
            </div>

            <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 20px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="btn" onClick={() => setLinkModalItem(null)}>Cancel</button>
              <button 
                type="button" 
                className="btn btn-primary"
                onClick={() => {
                  const targetClient = combinedContacts.find(c => c.name === linkClient) || {};
                  const oldProjectKey = linkModalItem.projectKey;
                  
                  // Compute target project key
                  let newProjectKey = linkProjectKey;
                  if (!newProjectKey) {
                    // Client direct - No Project
                    if (!linkClient) {
                      alert('Please select a client to link to if unlinking from a project.');
                      return;
                    }
                    newProjectKey = `client-${linkClient.toLowerCase().trim().replace(/\s+/g, '-')}`;
                  }
                  
                  moveOrder(
                    linkModalItem.id,
                    oldProjectKey,
                    newProjectKey,
                    linkClient,
                    targetClient.company || '',
                    targetClient.phone || '',
                    targetClient.email || ''
                  );
                  
                  setLinkModalItem(null);
                  alert(`Successfully shifted order ${linkModalItem.id}!`);
                }}
              >
                Save & Link Document
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRICING CONSISTENCY ASSISTANT MODAL */}
      {pendingPriceEdit && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1100, animation: 'fadeIn 0.2s ease'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '440px', overflow: 'hidden', border: '1px solid var(--border-info)', background: 'var(--bg-secondary)' }}>
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-info)', padding: '12px 16px' }}>
              <div className="card-title" style={{ color: 'white', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: 600 }}>
                <AlertCircle size={16} color="var(--text-info)" /> Pricing Consistency Assistant
              </div>
              <button type="button" className="btn btn-ghost" style={{ padding: '4px', color: 'white' }} onClick={() => setPendingPriceEdit(null)}>✕</button>
            </div>
            
            <div className="card-body" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                The product code <strong style={{ color: 'var(--text-info)', fontFamily: 'monospace' }}>{pendingPriceEdit.code}</strong> is used in multiple areas across this BOQ specification.
              </p>
              <p style={{ margin: 0, fontSize: '13px', color: 'white', fontWeight: 500, lineHeight: '1.5' }}>
                Would you like to update the {pendingPriceEdit.field === 'unitCost' ? 'cost price' : 'retail price'} to <strong style={{ color: 'var(--text-success)' }}>R {pendingPriceEdit.value}</strong> for all rows matching this item code, or apply it to this specific row only?
              </p>
            </div>

            <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '8px', background: 'rgba(0,0,0,0.1)' }}>
              <button 
                type="button"
                className="btn btn-primary" 
                style={{ width: '100%', justifyContent: 'center', display: 'flex', fontSize: '12.5px', padding: '8px' }}
                onClick={() => {
                  // Apply to all
                  const { field, value, code } = pendingPriceEdit;
                  setActiveOrderItems(prev => prev.map(item => {
                    if (item.code === code) {
                      return { ...item, [field]: value };
                    }
                    return item;
                  }));
                  setPendingPriceEdit(null);
                }}
              >
                Update All Matching Rows ({activeOrderItems.filter(item => item.code === pendingPriceEdit.code).length} items)
              </button>
              <button 
                type="button"
                className="btn btn-ghost" 
                style={{ width: '100%', justifyContent: 'center', display: 'flex', border: '1px solid var(--border)', fontSize: '12.5px', padding: '8px' }}
                onClick={() => {
                  // Apply to this line only
                  const { itemId, field, value } = pendingPriceEdit;
                  handleUpdateSpreadsheetCell(itemId, field, value);
                  setPendingPriceEdit(null);
                }}
              >
                Update This Single Row Only
              </button>
              <button 
                type="button"
                className="btn btn-ghost" 
                style={{ width: '100%', justifyContent: 'center', display: 'flex', color: 'var(--text-danger)', fontSize: '12.5px', padding: '6px' }}
                onClick={() => setPendingPriceEdit(null)}
              >
                Cancel Change
              </button>
            </div>
          </div>
        </div>
      )}

      {cancelModalItem && (
        <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="modal" style={{ background: 'var(--bg-primary)', borderRadius: '12px', width: '450px', border: '1px solid var(--border)', boxShadow: '0 8px 32px rgba(0,0,0,0.4)', overflow: 'hidden' }}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', borderBottom: '1px solid var(--border)' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>Confirm Order Attrition</h3>
              <button className="modal-close" style={{ background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', fontSize: '16px' }} onClick={() => setCancelModalItem(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ padding: '16px' }}>
              <div style={{ background: 'rgba(239,68,68,0.03)', border: '1px solid rgba(239,68,68,0.1)', padding: '12px', borderRadius: '6px', fontSize: '12px', marginBottom: '16px', lineHeight: 1.4, color: 'var(--text-secondary)' }}>
                <strong>Post-Mortem Policy:</strong> Before marking this order as Cancelled, you must log the exact friction reason. This data feeds directly into our Attrition Analytics to help leadership retain key partnerships.
              </div>
              
              <div className="form-row" style={{ marginBottom: '12px' }}>
                <label className="form-label" style={{ fontWeight: 600, display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-secondary)' }}>Client Name</label>
                <input className="form-control" readOnly style={{ width: '100%', background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }} value={cancelModalItem.clientName || '—'} />
              </div>

              <div className="form-row" style={{ marginBottom: '12px' }}>
                <label className="form-label" style={{ fontWeight: 600, display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-secondary)' }}>Attrition Primary Reason</label>
                <select className="form-control" style={{ width: '100%' }} value={lossReason} onChange={e => setLossReason(e.target.value)}>
                  <option value="Price">Price Resistance / Budget caps</option>
                  <option value="PM friction">Project Manager friction / Handoff delays</option>
                  <option value="Competitor">Competitor (cheaper/local packaging)</option>
                  <option value="Other">Other Reason</option>
                </select>
              </div>

              <div className="form-row" style={{ marginBottom: '12px' }}>
                <label className="form-label" style={{ fontWeight: 600, display: 'block', marginBottom: '4px', fontSize: '12px', color: 'var(--text-secondary)' }}>Detailed Post-Mortem Notes</label>
                <textarea 
                  className="form-control" 
                  rows={4} 
                  required
                  style={{ width: '100%', resize: 'none' }}
                  placeholder="Log detail: Why are we losing them? What could we have done differently?"
                  value={lossNotes}
                  onChange={e => setLossNotes(e.target.value)}
                />
              </div>
            </div>
            <div className="modal-footer" style={{ padding: '12px 16px', background: 'var(--bg-secondary)', display: 'flex', justifyContent: 'flex-end', gap: '8px', borderTop: '1px solid var(--border)' }}>
              <button className="btn" style={{ padding: '6px 12px', fontSize: '12px', cursor: 'pointer' }} onClick={() => setCancelModalItem(null)}>Cancel</button>
              <button 
                className="btn btn-primary" 
                disabled={!lossNotes.trim()}
                style={{ padding: '6px 12px', fontSize: '12px', background: '#ef4444', borderColor: '#ef4444', color: 'white', cursor: 'pointer' }}
                onClick={() => {
                  const { orderId, projectKey, clientName } = cancelModalItem;
                  
                  // 1. Update the order status to Cancelled in the specific project
                  const project = projects[projectKey];
                  if (project) {
                    const updatedOrders = (project.orders || []).map(o => {
                      if (o.id === orderId) {
                        return { ...o, status: 'Cancelled' };
                      }
                      return o;
                    });
                    updateProject(projectKey, 'orders', updatedOrders);
                  }

                  // 2. Resolve or log attrition
                  const contact = (contacts || []).find(c => c.name === clientName);
                  const clientId = contact ? contact.id : Date.now();
                  logAttrition(clientId, clientName, lossReason, lossNotes);

                  // 3. Mark client contact as Inactive (Lost)
                  setContacts(prev => prev.map(c => {
                    if (c.name === clientName) {
                      return { 
                        ...c, 
                        status: 'Inactive', 
                        lastContactDate: '2026-05-19', 
                        lastContactSummary: `Post-Mortem: Order ${orderId} cancelled due to ${lossReason}` 
                      };
                    }
                    return c;
                  }));
                  
                  // 4. Update the orderStatus state if workspace is currently open for it
                  if (selectedOrderId === orderId) {
                    setOrderStatus('Cancelled');
                  }
                  
                  setCancelModalItem(null);
                  setLossNotes('');
                }}
              >
                Log Post-Mortem & Cancel Order
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedCatalogProduct && (
        <div className="modal-backdrop" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1200 }}>
          <div className="modal-container" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '14px', width: '920px', maxHeight: '92vh', display: 'flex', flexDirection: 'column', boxShadow: '0 12px 35px rgba(0,0,0,0.3)', overflow: 'hidden' }}>
            <div className="modal-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-primary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  📖 Fitting Specifications: {selectedCatalogProduct.name || selectedCatalogProduct.sku}
                </span>
                {selectedCatalogProduct.one_to_one_code && (
                  <span className="badge b-info" style={{ fontSize: '11px', padding: '2px 8px', fontFamily: 'monospace', fontWeight: 700 }}>
                    {selectedCatalogProduct.one_to_one_code}
                  </span>
                )}
                <span className="badge b-ghost" style={{ fontSize: '11px', padding: '2px 6px', fontFamily: 'monospace' }}>
                  SKU: {selectedCatalogProduct.sku}
                </span>
                <span className={`badge ${selectedCatalogProduct.selection?.toLowerCase().includes('non') ? 'b-ghost' : 'b-success'}`} style={{ fontSize: '11px', padding: '2px 8px', fontWeight: 700 }}>
                  {selectedCatalogProduct.selection || 'Selection'}
                </span>
              </div>
              <button style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setSelectedCatalogProduct(null)}>✕</button>
            </div>
            
            <div className="modal-body" style={{ padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              {/* Client Description Heading */}
              {selectedCatalogProduct.client_description && (
                <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '10px 14px' }}>
                  <span style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 700 }}>Client Specification Description</span>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginTop: '2px' }}>
                    {selectedCatalogProduct.client_description}
                  </div>
                </div>
              )}

              {/* DUAL COLUMN: Visuals on Left, Specs on Right */}
              <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '18px' }}>
                
                {/* LEFT: Visual Photo & CAD Drawing */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {/* Photo Card */}
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: '8px', textAlign: 'left' }}>
                      📷 Product Visual Asset
                    </span>
                    <div style={{ width: '100%', aspectRatio: '4/3', background: 'var(--bg-secondary)', borderRadius: '6px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)' }}>
                      {selectedCatalogProduct.image_url ? (
                        <img
                          src={selectedCatalogProduct.image_url.startsWith('http') ? selectedCatalogProduct.image_url : `${API_BASE}${selectedCatalogProduct.image_url}`}
                          alt={selectedCatalogProduct.name}
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <div style={{ textAlign: 'center', padding: '16px', color: 'var(--text-tertiary)' }}>
                          <span style={{ fontSize: '24px', display: 'block', marginBottom: '4px', opacity: 0.6 }}>📷</span>
                          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>No Visual Photo</div>
                        </div>
                      )}
                    </div>
                    <div style={{ marginTop: '8px', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {selectedCatalogProduct.family || selectedCatalogProduct.category || 'Catalog Spec'}
                    </div>
                  </div>

                  {/* CAD Drawing Card */}
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '12px' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: '8px' }}>
                      📐 Technical / CAD Drawing
                    </span>
                    <div style={{ width: '100%', aspectRatio: '4/3', background: 'var(--bg-secondary)', borderRadius: '6px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)' }}>
                      {selectedCatalogProduct.technical_image_url ? (
                        <img
                          src={selectedCatalogProduct.technical_image_url.startsWith('http') ? selectedCatalogProduct.technical_image_url : `${API_BASE}${selectedCatalogProduct.technical_image_url}`}
                          alt={`${selectedCatalogProduct.name} CAD`}
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <div style={{ textAlign: 'center', padding: '16px', color: 'var(--text-tertiary)' }}>
                          <span style={{ fontSize: '24px', display: 'block', marginBottom: '4px', opacity: 0.6 }}>📐</span>
                          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>No CAD Drawing</div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* PDF Spec Sheet Link */}
                  {(selectedCatalogProduct.qr_link || selectedCatalogProduct.spec_sheet_url) && (
                    <a 
                      href={selectedCatalogProduct.qr_link || selectedCatalogProduct.spec_sheet_url} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="btn btn-outline" 
                      style={{ width: '100%', justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11.5px', padding: '8px' }}
                    >
                      <FileText size={14} color="var(--text-info)" /> Open Official Spec Sheet (PDF) ↗
                    </a>
                  )}
                </div>

                {/* RIGHT: Technical Specifications & Details */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  
                  {/* Optical Performance Metrics KPI */}
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '14px' }}>
                    <h4 style={{ margin: '0 0 10px 0', fontSize: '12px', fontWeight: 700, color: 'var(--text-info)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      💡 Optical & Fitting Performance
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Power</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                          {selectedCatalogProduct.system_power ? `${selectedCatalogProduct.system_power} W` : '—'}
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Kelvin (CCT)</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                          {selectedCatalogProduct.kelvin || '—'}
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Color Rendering</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                          {selectedCatalogProduct.cri ? (String(selectedCatalogProduct.cri).toUpperCase().startsWith('CRI') ? selectedCatalogProduct.cri : `CRI ${selectedCatalogProduct.cri}`) : '—'}
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Beam Angle</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                          {selectedCatalogProduct.beam_angle || '—'}
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>IP Rating</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                          {selectedCatalogProduct.ip_rating ? (String(selectedCatalogProduct.ip_rating).toUpperCase().startsWith('IP') || String(selectedCatalogProduct.ip_rating).toLowerCase().includes('non') ? selectedCatalogProduct.ip_rating : `IP${selectedCatalogProduct.ip_rating}`) : '—'}
                        </div>
                      </div>
                      <div style={{ background: 'var(--bg-secondary)', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Cutout</span>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px', fontFamily: 'monospace' }}>
                          {selectedCatalogProduct.cutout || '—'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Dimming & Light Source Specifications */}
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '14px' }}>
                    <h4 style={{ margin: '0 0 10px 0', fontSize: '12px', fontWeight: 700, color: 'var(--text-warning)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      ⚡ Control, Dimming & Light Source
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', fontSize: '11.5px' }}>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Brand:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCatalogProduct.brand || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Dimmable:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCatalogProduct.dimmable || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Dimming Protocol:</span>
                        <div style={{ fontWeight: 700, color: 'var(--text-info)' }}>{selectedCatalogProduct.dimming_protocol || 'On-Off'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Driver Included:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCatalogProduct.driver_incl || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Light Source Included:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCatalogProduct.light_source_incl || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Light Source Type:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCatalogProduct.light_source_type || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Finish / Color:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCatalogProduct.color || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>FOH Code:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCatalogProduct.foh_code_description || '—'}</div>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-tertiary)' }}>Origin:</span>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedCatalogProduct.local_or_import || '—'}</div>
                      </div>
                    </div>
                  </div>

                  {/* Wetworks & Installation Specifications Card */}
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '14px' }}>
                    <h4 style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: 700, color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      🌊 Wetworks & Installation Constraints
                    </h4>
                    <div style={{ 
                      background: 'rgba(245, 158, 11, 0.06)', 
                      border: '1px solid rgba(245, 158, 11, 0.25)', 
                      borderRadius: '6px', 
                      padding: '10px 12px', 
                      fontSize: '11.5px', 
                      lineHeight: '1.5', 
                      color: 'var(--text-primary)',
                      whiteSpace: 'pre-line'
                    }}>
                      {selectedCatalogProduct.wetworks ? selectedCatalogProduct.wetworks : 'No special wetworks or installation constraints recorded.'}
                    </div>
                  </div>

                </div>

              </div>

              {/* FINANCIAL & INVENTORY COORDINATES */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '16px', background: 'rgba(24, 95, 165, 0.03)', padding: '14px 18px', borderRadius: '10px', border: '1px solid rgba(24, 95, 165, 0.12)' }}>
                <div>
                  <h4 style={{ fontSize: '10.5px', textTransform: 'uppercase', color: 'var(--text-info)', fontWeight: 700, borderBottom: '1.5px solid rgba(24, 95, 165, 0.2)', paddingBottom: '4px', marginBottom: '8px' }}>Pricing Details</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', fontSize: '11.5px' }}>
                    <div>
                      <span style={{ color: 'var(--text-tertiary)' }}>Cost Price:</span>
                      <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>R {formatNum2(selectedCatalogProduct.cost_price || 0)}</div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-tertiary)' }}>Trade Price:</span>
                      <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>R {formatNum2(selectedCatalogProduct.trade_price || 0)}</div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-tertiary)' }}>Retail Price:</span>
                      <div style={{ fontWeight: 700, color: 'var(--text-info)' }}>R {formatNum2(selectedCatalogProduct.retail_price || 0)}</div>
                    </div>
                  </div>
                </div>
                <div>
                  <h4 style={{ fontSize: '10.5px', textTransform: 'uppercase', color: 'var(--text-info)', fontWeight: 700, borderBottom: '1.5px solid rgba(24, 95, 165, 0.2)', paddingBottom: '4px', marginBottom: '8px' }}>Inventory Summary</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '11.5px' }}>
                    <div>
                      <span style={{ color: 'var(--text-tertiary)' }}>Stock Level:</span>
                      <div style={{ fontWeight: 700, color: selectedCatalogProduct.stock_level > 0 ? 'var(--text-success)' : 'var(--text-warning)' }}>
                        {selectedCatalogProduct.stock_level > 0 ? `${selectedCatalogProduct.stock_level} In Stock` : 'Out of Stock'}
                      </div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-tertiary)' }}>Lead Time:</span>
                      <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{selectedCatalogProduct.lead_time || '4 weeks'}</div>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            <div className="modal-footer" style={{ padding: '12px 20px', background: 'var(--bg-secondary)', display: 'flex', justifyContent: 'flex-end', gap: '8px', borderTop: '1px solid var(--border)' }}>
              <button className="btn" style={{ padding: '6px 14px', fontSize: '12px', cursor: 'pointer' }} onClick={() => setSelectedCatalogProduct(null)}>Close</button>
              <button 
                className="btn btn-primary" 
                style={{ padding: '6px 16px', fontSize: '12px', cursor: 'pointer', fontWeight: 600 }} 
                onClick={() => {
                  handleAddProductToOrder(selectedCatalogProduct);
                  setSelectedCatalogProduct(null);
                }}
              >
                + Add to Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DOCUMENT SELECTION & GOOGLE DRIVE VAULT MODAL */}
      {showDocVaultModal && (
        <div 
          className="modal-backdrop" 
          style={{ 
            position: 'fixed', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0, 
            background: 'rgba(0, 0, 0, 0.65)', 
            backdropFilter: 'blur(5px)', 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            zIndex: 1300 
          }}
          onClick={() => { if (!isVaultGenerating) setShowDocVaultModal(false); }}
        >
          <div 
            className="modal-container" 
            style={{ 
              background: 'var(--bg-primary)', 
              border: '1px solid var(--border)', 
              borderRadius: '14px', 
              width: '580px', 
              maxWidth: '92vw', 
              maxHeight: '90vh', 
              display: 'flex', 
              flexDirection: 'column', 
              boxShadow: '0 16px 40px rgba(0,0,0,0.35)', 
              overflow: 'hidden' 
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div 
              className="modal-header" 
              style={{ 
                padding: '16px 20px', 
                borderBottom: '1px solid var(--border)', 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                background: 'var(--bg-secondary)' 
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FileText size={18} color="var(--color-primary)" />
                  <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {isVaultComplete 
                      ? '✓ Documents Vaulted Successfully' 
                      : isVaultGenerating 
                        ? '⏳ Compiling & Saving Documents to Drive...' 
                        : 'Select Documents to Save to Google Drive'}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                  {isVaultComplete
                    ? 'All generated PDFs are ready in Google Drive: Documents / Latest'
                    : isVaultGenerating
                      ? 'Generating high-res PDFs in parallel and uploading to Documents / Latest...'
                      : `Target Folder: Orders / ${selectedOrderId || 'Order'} / Documents / Latest`}
                </div>
              </div>
              {!isVaultGenerating && (
                <button 
                  type="button" 
                  className="btn btn-ghost btn-sm" 
                  style={{ padding: '4px 8px', fontSize: '16px', lineHeight: 1 }} 
                  onClick={() => setShowDocVaultModal(false)}
                >
                  ✕
                </button>
              )}
            </div>

            {/* MODAL BODY */}
            <div className="modal-body" style={{ padding: '16px 20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* SELECT ALL TOOLBAR (Shown before generation) */}
              {!isVaultGenerating && !isVaultComplete && (
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  padding: '8px 12px', 
                  background: 'var(--bg-secondary)', 
                  border: '1px solid var(--border)', 
                  borderRadius: '8px' 
                }}>
                  <button 
                    type="button" 
                    className="btn btn-sm btn-ghost" 
                    onClick={handleToggleSelectAllVaultDocs}
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '8px', 
                      fontWeight: 600, 
                      fontSize: '12px', 
                      cursor: 'pointer',
                      padding: '4px 8px'
                    }}
                  >
                    {selectedVaultDocs.length === getAllAvailableOrderDocs().length ? (
                      <>
                        <CheckSquare size={16} color="var(--color-primary)" />
                        <span>Deselect All</span>
                      </>
                    ) : (
                      <>
                        <Square size={16} color="var(--text-tertiary)" />
                        <span>Select All Documents</span>
                      </>
                    )}
                  </button>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-info)' }}>
                    {selectedVaultDocs.length} of {getAllAvailableOrderDocs().length} Selected
                  </span>
                </div>
              )}

              {/* DOCUMENT CHECKLIST OR PROGRESS LIST */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {getAllAvailableOrderDocs().map(doc => {
                  const isChecked = selectedVaultDocs.includes(doc.id);
                  const prog = vaultProgress[doc.id];
                  
                  // If generating or complete, only display the documents that were selected
                  if ((isVaultGenerating || isVaultComplete) && !isChecked) return null;

                  return (
                    <div 
                      key={doc.id}
                      onClick={() => {
                        if (!isVaultGenerating && !isVaultComplete) {
                          handleToggleVaultDoc(doc.id);
                        }
                      }}
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'space-between', 
                        padding: '10px 14px', 
                        borderRadius: '8px', 
                        border: '1px solid', 
                        borderColor: isChecked ? 'var(--border-info)' : 'var(--border)', 
                        background: isChecked ? 'rgba(59, 130, 246, 0.04)' : 'var(--bg-secondary)', 
                        cursor: (isVaultGenerating || isVaultComplete) ? 'default' : 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                        {!isVaultGenerating && !isVaultComplete && (
                          <input 
                            type="checkbox" 
                            checked={isChecked} 
                            onChange={() => handleToggleVaultDoc(doc.id)}
                            onClick={e => e.stopPropagation()}
                            style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: 'var(--color-primary)' }}
                          />
                        )}
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                            {doc.name}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            {doc.subtitle}
                          </div>
                        </div>
                      </div>

                      {/* STATUS BADGE WHEN GENERATING / COMPLETED */}
                      {(isVaultGenerating || isVaultComplete) && (
                        <div>
                          {prog?.status === 'done' && (
                            <span style={{ 
                              display: 'inline-flex', 
                              alignItems: 'center', 
                              gap: '5px', 
                              padding: '3px 10px', 
                              borderRadius: '20px', 
                              fontSize: '11px', 
                              fontWeight: 600, 
                              background: 'rgba(16, 185, 129, 0.12)', 
                              color: 'var(--text-success)' 
                            }}>
                              <Check size={13} /> Saved to Drive
                            </span>
                          )}
                          {prog?.status === 'generating' && (
                            <span style={{ 
                              display: 'inline-flex', 
                              alignItems: 'center', 
                              gap: '6px', 
                              padding: '3px 10px', 
                              borderRadius: '20px', 
                              fontSize: '11px', 
                              fontWeight: 600, 
                              background: 'rgba(59, 130, 246, 0.12)', 
                              color: 'var(--color-primary)' 
                            }}>
                              <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> Generating...
                            </span>
                          )}
                          {prog?.status === 'error' && (
                            <span style={{ 
                              display: 'inline-flex', 
                              alignItems: 'center', 
                              gap: '5px', 
                              padding: '3px 10px', 
                              borderRadius: '20px', 
                              fontSize: '11px', 
                              fontWeight: 600, 
                              background: 'rgba(239, 68, 68, 0.12)', 
                              color: 'var(--text-danger)' 
                            }} title={prog.errorMsg}>
                              <AlertCircle size={13} /> {prog.errorMsg || 'Failed'}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* PROGRESS BAR WHEN GENERATING */}
              {isVaultGenerating && (() => {
                const total = selectedVaultDocs.length;
                const completed = Object.values(vaultProgress).filter(p => p.status === 'done' || p.status === 'error').length;
                const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
                return (
                  <div style={{ marginTop: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      <span>Parallel Progress</span>
                      <span>{completed} of {total} completed ({pct}%)</span>
                    </div>
                    <div style={{ width: '100%', height: '6px', background: 'var(--bg-secondary)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: 'var(--color-primary)', transition: 'width 0.3s ease' }} />
                    </div>
                  </div>
                );
              })()}

              {/* COMPLETION BANNER */}
              {isVaultComplete && (
                <div style={{ 
                  background: 'rgba(16, 185, 129, 0.08)', 
                  border: '1px solid rgba(16, 185, 129, 0.3)', 
                  borderRadius: '8px', 
                  padding: '12px 16px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '12px', 
                  marginTop: '8px' 
                }}>
                  <CheckCircle size={22} color="var(--text-success)" style={{ flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-success)' }}>
                      All {selectedVaultDocs.length} Documents Saved to Google Drive!
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Stored under: <code>Orders / {selectedOrderId} / Documents / Latest /</code>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* MODAL FOOTER */}
            <div 
              className="modal-footer" 
              style={{ 
                padding: '12px 20px', 
                background: 'var(--bg-secondary)', 
                display: 'flex', 
                justifyContent: 'flex-end', 
                gap: '10px', 
                borderTop: '1px solid var(--border)' 
              }}
            >
              {!isVaultGenerating && !isVaultComplete && (
                <>
                  <button 
                    type="button" 
                    className="btn btn-secondary btn-sm" 
                    onClick={() => setShowDocVaultModal(false)}
                  >
                    Cancel
                  </button>
                  <button 
                    type="button" 
                    className="btn btn-primary btn-sm" 
                    onClick={handleExecuteVaultGeneration}
                    disabled={selectedVaultDocs.length === 0}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: selectedVaultDocs.length === 0 ? 'not-allowed' : 'pointer' }}
                  >
                    <FileText size={14} /> Generate & Save to Drive ({selectedVaultDocs.length})
                  </button>
                </>
              )}

              {isVaultGenerating && (
                <button 
                  type="button" 
                  className="btn btn-primary btn-sm" 
                  disabled 
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'not-allowed' }}
                >
                  <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Generating in Parallel... Please wait
                </button>
              )}

              {isVaultComplete && (
                <button 
                  type="button" 
                  className="btn btn-primary btn-sm" 
                  onClick={() => setShowDocVaultModal(false)}
                  style={{ minWidth: '90px' }}
                >
                  ✓ Done
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: ITEM NOTES VIEWER & EDITOR */}
      {activeItemNoteModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1300
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '520px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', overflow: 'hidden', boxShadow: '0 8px 30px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: 700 }}>
                <span>📝 Item Notes</span>
                <span style={{ fontFamily: 'monospace', color: 'var(--text-info)', fontSize: '12px' }}>[{activeItemNoteModal.code}]</span>
              </div>
              <button 
                type="button" 
                className="btn btn-ghost" 
                style={{ padding: '4px' }} 
                onClick={() => setActiveItemNoteModal(null)}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', padding: '8px 12px', borderRadius: '6px' }}>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Description: </span>
                {activeItemNoteModal.description || 'No description'}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Specific Item Instructions & Notes
                </label>
                <textarea
                  className="form-control"
                  rows={4}
                  autoFocus
                  placeholder="Leave specific instructions for this fixture (e.g. cut length, custom driver specs, special mounting, client requirements)..."
                  value={activeItemNoteModal.notes}
                  onChange={e => setActiveItemNoteModal(prev => ({ ...prev, notes: e.target.value }))}
                  style={{
                    width: '100%',
                    fontSize: '12.5px',
                    lineHeight: '1.5',
                    padding: '8px 10px',
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border)',
                    borderRadius: '6px',
                    color: 'var(--text-primary)'
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 18px', borderTop: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
              {activeItemNoteModal.notes ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--text-danger)', fontSize: '11.5px' }}
                  onClick={() => {
                    handleUpdateSpreadsheetCell(activeItemNoteModal.itemId, 'notes', '');
                    setActiveItemNoteModal(null);
                  }}
                >
                  Clear Note
                </button>
              ) : <div />}
              
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActiveItemNoteModal(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    handleUpdateSpreadsheetCell(activeItemNoteModal.itemId, 'notes', activeItemNoteModal.notes);
                    setActiveItemNoteModal(null);
                  }}
                >
                  Save Note
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: IN-ORDER AD-HOC PRODUCT CREATION (BOQ SPREADSHEET) */}
      {/* ========================================================= */}
      {showBoqCreateProductModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1300, padding: '20px'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '520px', borderRadius: '16px', background: 'var(--bg-primary)', border: '1px solid var(--border)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>✨</span> Add New Product to Quote / Order
                </h3>
                <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                  Will be inserted into BOQ for <strong style={{ color: 'var(--text-info)' }}>{selectedOrderId ? `Order #${selectedOrderId}` : 'Current Quote'}</strong>
                </span>
              </div>
              <button 
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: '4px' }}
                onClick={() => setShowBoqCreateProductModal(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateCustomProductInBOQ} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              
              <div style={{ background: 'rgba(239, 68, 68, 0.06)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: '8px', padding: '10px 14px', fontSize: '11.5px', color: 'var(--text-primary)' }}>
                <strong>🔴 Pending Palladium Queue:</strong> Item will be active in your BOQ and client quotes immediately. Accounting will receive an alert to set it up in Palladium ERP.
              </div>

              {/* SKU & NAME */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
                    Proposed SKU *
                  </label>
                  <input 
                    type="text"
                    required
                    placeholder="e.g. DL-TEMP-01"
                    className="form-control"
                    style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: '12px' }}
                    value={boqCustomSku}
                    onChange={e => setBoqCustomSku(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
                    Description / Product Name *
                  </label>
                  <input 
                    type="text"
                    required
                    placeholder="e.g. Custom Trimless Downlight 3000K"
                    className="form-control"
                    style={{ fontSize: '12px' }}
                    value={boqCustomName}
                    onChange={e => setBoqCustomName(e.target.value)}
                  />
                </div>
              </div>

              {/* CATEGORY, SUPPLIER & BRAND */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
                    Category
                  </label>
                  <input 
                    type="text"
                    placeholder="Downlight"
                    className="form-control"
                    style={{ fontSize: '12px' }}
                    value={boqCustomCategory}
                    onChange={e => setBoqCustomCategory(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
                    Supplier
                  </label>
                  <input 
                    type="text"
                    placeholder="ELDC"
                    className="form-control"
                    style={{ fontSize: '12px' }}
                    value={boqCustomSupplier}
                    onChange={e => setBoqCustomSupplier(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
                    Brand
                  </label>
                  <input 
                    type="text"
                    placeholder="Delta Light"
                    className="form-control"
                    style={{ fontSize: '12px' }}
                    value={boqCustomBrand}
                    onChange={e => setBoqCustomBrand(e.target.value)}
                  />
                </div>
              </div>

              {/* PRICING */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
                    Unit Cost Price (R)
                  </label>
                  <input 
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className="form-control"
                    style={{ fontSize: '12.5px', fontWeight: 600 }}
                    value={boqCustomCost}
                    onChange={e => setBoqCustomCost(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '4px' }}>
                    RRP Retail Price (R)
                  </label>
                  <input 
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className="form-control"
                    style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-success)' }}
                    value={boqCustomRetail}
                    onChange={e => setBoqCustomRetail(e.target.value)}
                  />
                </div>
              </div>

              {/* ACTIONS */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', borderTop: '1px solid var(--border)', paddingTop: '14px', marginTop: '4px' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowBoqCreateProductModal(false)}
                  disabled={isCreatingBoqProduct}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary btn-sm"
                  disabled={isCreatingBoqProduct || !boqCustomSku.trim() || !boqCustomName.trim()}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}
                >
                  {isCreatingBoqProduct ? <RefreshCw size={13} className="spin" /> : <Check size={13} />}
                  {isCreatingBoqProduct ? 'Creating...' : 'Create & Add to BOQ'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ONE TO ONE TECHNICAL PACK MODAL */}
      <TechnicalPackModal
        isOpen={isTechPackModalOpen}
        onClose={() => setIsTechPackModalOpen(false)}
        orderId={selectedOrderId}
        projectFullName={projectFullName}
        clientCompany={clientCompany}
        supplierName={orderSupplier}
        orderItems={activeOrderItems}
      />

    </>
  );
}
