// Bump chunk v1.0.1
import SearchableFilterDropdown from '../components/common/SearchableFilterDropdown';
import { roundCents, formatNum2, formatZAR } from '../utils/currency';
import ClientPeekCard from '../components/common/ClientPeekCard';
import TableViewOptions from '../components/common/TableViewOptions';
import EmptyStateBanner from '../components/common/EmptyStateBanner';
import OneToOneLoader from '../components/common/OneToOneLoader';
import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import ClientDocumentModal from '../components/documents/ClientDocumentModal';
import { useStore } from '../context/StoreContext';
import { API_BASE } from '../api_config';
import MobileSalesViewer from '../components/mobile/MobileSalesViewer';
import UniversalWorkflowBar from '../components/workflow/UniversalWorkflowBar';
import { useAuth } from '../context/AuthContext';


import { useLocation, useNavigate } from 'react-router-dom';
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
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  Sparkles,
  ClipboardList,
  Calendar,
  Clock,
  Play,
  CreditCard,
  Lock,
  Unlock,
  Download
} from 'lucide-react';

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

const toInputDate = (dateStr) => {
  if (!dateStr) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const parts = dateStr.split('/');
  if (parts.length === 3) {
    const day = parts[0].padStart(2, '0');
    const month = parts[1].padStart(2, '0');
    const year = parts[2];
    return `${year}-${month}-${day}`;
  }
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) {
    return d.toISOString().split('T')[0];
  }
  return dateStr;
};

const getFittingType = (item) => {
  const code = (item.code || '').toUpperCase();
  const desc = (item.description || '').toUpperCase();
  
  // 1. Direct Catalog Match
  if (code.includes('28402 9240') || code.includes('TA8') || code.includes('MOD-LED')) return 'Downlight';
  if (code.includes('LA_128598')) return 'Lamp';
  if (code.includes('MOD-STR')) return 'Strip';
  if (code.includes('SIG-PND')) return 'Pendant';
  if (code.includes('MOL-DRV')) return 'Driver';
  if (code.includes('MOD-WAL')) return 'Wall Washer';
  if (code.includes('SIG-FLR')) return 'Uplight';
  if (code.includes('MOL-TRK')) return 'Track';
  
  // 2. Keyword check on Description
  if (desc.includes('DOWNLIGHT')) return 'Downlight';
  if (desc.includes('FOOTLIGHT')) return 'Footlight';
  if (desc.includes('UPLIGHT')) return 'Uplight';
  if (desc.includes('SPOTLIGHT')) return 'Spotlight';
  if (desc.includes('TRACK')) return 'Track';
  if (desc.includes('PENDANT') || desc.includes('CHANDELIER')) return 'Pendant';
  if (desc.includes('LAMP') || desc.includes('BULB')) return 'Lamp';
  if (desc.includes('STRIP') || desc.includes('FLEX')) return 'Strip';
  if (desc.includes('PROFILE') || desc.includes('CHANNEL')) return 'Profile';
  if (desc.includes('DRIVER') || desc.includes('POWER SUPPLY') || desc.includes('TRANSFORMER')) return 'Driver';
  if (desc.includes('END CAP') || desc.includes(' EC ') || desc.includes('CONNECTOR') || desc.includes('ACCESSORY')) return 'Accessories';
  
  // 3. Fallback check on Code
  if (code.includes('DRV') || code.includes('DRIVE') || code.includes('PSU')) return 'Driver';
  if (code.includes('STRIP') || code.includes('STRP')) return 'Strip';
  if (code.includes('PROF') || code.includes('PRFL')) return 'Profile';
  if (code.includes('EC') || code.includes('END')) return 'Accessories';
  if (code.includes('LAMP')) return 'Lamp';
  
  // Default fallback
  return 'Fitting';
};

// Global Product Catalog for Item Code selection
const PRODUCT_CATALOG = [
  { code: '28402 9240 W', description: 'Downlight - Entero RD-S 14W 2700K 30° White', brand: 'Delta Light', dimming: 'Non-dim', unitCost: 2238.63, unitRetail: 2995.00 },
  { code: 'TA8-WWW', description: 'Downlight - Club Series TA8 GU10 White', brand: 'NEKO', dimming: 'Phase', unitCost: 450.00, unitRetail: 690.00 },
  { code: 'LA_12859898', description: 'Lamp - Classic LED GU10 5.5W 2700K 36°', brand: 'Spazio', dimming: 'Non-dim', unitCost: 65.00, unitRetail: 110.00 },
  { code: 'MOD-LED-001', description: 'Recessed LED Downlight 10W', brand: 'Modus', dimming: 'Non-dim', unitCost: 590.00, unitRetail: 890.00 },
  { code: 'MOD-STR-003', description: 'Surface Strip 2700K 1200mm', brand: 'Modus', dimming: 'Phase', unitCost: 820.00, unitRetail: 1240.00 },
  { code: 'SIG-PND-007', description: 'Bespoke Pendant Cluster', brand: 'Signature', dimming: 'DALI', unitCost: 5400.00, unitRetail: 8400.00 },
  { code: 'MOL-DRV-012', description: 'DALI Driver 100W', brand: 'Molecule', dimming: 'DALI', unitCost: 1400.00, unitRetail: 2100.00 },
  { code: 'MOD-WAL-002', description: 'Wall Washer Exterior 20W', brand: 'Modus', dimming: 'Non-dim', unitCost: 1100.00, unitRetail: 1650.00 },
  { code: 'SIG-FLR-019', description: 'Architectural Floor Uplight', brand: 'Signature', dimming: 'Non-dim', unitCost: 2100.00, unitRetail: 3200.00 },
  { code: 'MOL-TRK-005', description: '3-Phase Track System 2m', brand: 'Molecule', dimming: 'Non-dim', unitCost: 520.00, unitRetail: 780.00 },
];

// Helper to parse history arrays safely from array or JSON string
const parseHist = (val) => {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string' && val.trim().startsWith('[')) {
    try { return JSON.parse(val); } catch (_) { return []; }
  }
  return [];
};

// Helper to calculate credited and settled billing quantity for an item
const getItemCreditSettledQty = (item, orderCreditNotes = []) => {
  const itemCode = (item.code || '').trim().toUpperCase();
  const itemOneOne = (item.oneOneCode || '').trim().toUpperCase();
  const itemDesc = (item.description || '').trim().toLowerCase();

  // 1. Credit Notes from order level
  const fromOrderCN = (orderCreditNotes || [])
    .filter(cn => cn.re_invoice_intent !== 'WILL_REINVOICE')
    .flatMap(cn => cn.items || [])
    .filter(it => {
      if (it.re_invoice_intent === 'WILL_REINVOICE') return false;
      const c = (it.code || '').trim().toUpperCase();
      const sku = (it.sku || '').trim().toUpperCase();
      const codeMatch = (c && (c === itemCode || (itemOneOne && c === itemOneOne))) ||
                        (sku && (sku === itemCode || (itemOneOne && sku === itemOneOne)));
      if (codeMatch) return true;
      const itDesc = (it.description || '').trim().toLowerCase();
      return !!(itDesc && itemDesc && itDesc === itemDesc);
    })
    .reduce((sum, it) => sum + Math.abs(Number(it.qtyAction || it.qty || 0)), 0);

  // 2. Credit entries from item invoiceHistory (e.g. negative qty or CN-/CR- ref)
  const iHistory = parseHist(item.invoiceHistory ?? item.invoice_history);
  const fromItemHist = iHistory
    .filter(h => {
      if (h.re_invoice_intent === 'WILL_REINVOICE') return false;
      const q = Number(h.qty) || 0;
      const ref = String(h.ref || '').toUpperCase();
      return q < 0 || ref.startsWith('CN-') || ref.startsWith('CR-');
    })
    .reduce((sum, h) => sum + Math.abs(Number(h.qty) || 0), 0);

  return Math.max(fromOrderCN, fromItemHist);
};

const getItemDefaults = (item) => {
  const resolved = { ...item };
  
  // Phase 1: Order Phase (Procurement)
  const pHistory = parseHist(resolved.purchaseHistory ?? resolved.purchase_history);
  if (pHistory.length > 0) {
    resolved.poQtyOrdered = pHistory.reduce((sum, h) => sum + (Number(h.qty) || 0), 0);
    resolved.poRef = Array.from(new Set(pHistory.map(h => h.ref).filter(Boolean))).join('; ');
    resolved.poSupplier = Array.from(new Set(pHistory.map(h => h.supplier).filter(Boolean))).join('; ') || item.supplier || '';
    resolved.poDate = pHistory.map(h => h.date).filter(Boolean).reduce((latest, curr) => curr > latest ? curr : latest, '');
    resolved.poEta = pHistory.map(h => h.eta).filter(Boolean).reduce((latest, curr) => curr > latest ? curr : latest, '');
  } else {
    resolved.poRef = item.poRef || item.po_ref || '';
    resolved.poSupplier = item.poSupplier || item.po_supplier || item.supplier || '';
    resolved.poDate = item.poDate || item.po_date || '';
    resolved.poQtyOrdered = Number(item.poQtyOrdered ?? item.po_qty_ordered ?? 0);
    resolved.poEta = item.poEta || item.po_eta || '';
  }
  
  // Phase 2: Receiving Phase
  const rHistory = parseHist(resolved.receivingHistory ?? resolved.receiving_history);
  if (rHistory.length > 0) {
    resolved.receivedQty = rHistory.reduce((sum, h) => sum + (Number(h.qty) || 0), 0);
    resolved.receivedRef = Array.from(new Set(rHistory.map(h => h.ref).filter(Boolean))).join('; ');
    resolved.receivedDate = rHistory.map(h => h.date).filter(Boolean).reduce((latest, curr) => curr > latest ? curr : latest, '');
  } else {
    resolved.receivedQty = Number(item.receivedQty ?? item.received_qty ?? 0);
    resolved.receivedRef = item.receivedRef || item.received_ref || '';
    resolved.receivedDate = item.receivedDate || item.received_date || '';
  }
  
  // Phase 3: Invoicing Phase
  const iHistory = parseHist(resolved.invoiceHistory ?? resolved.invoice_history);
  if (iHistory.length > 0) {
    resolved.invoiceQty = iHistory.reduce((sum, h) => sum + (Number(h.qty) || 0), 0);
    resolved.invoiceRef = Array.from(new Set(iHistory.map(h => h.ref).filter(Boolean))).join('; ');
    resolved.invoiceDate = iHistory.map(h => h.date).filter(Boolean).reduce((latest, curr) => curr > latest ? curr : latest, '');
    resolved.invoiceValue = Math.round(iHistory.reduce((sum, h) => {
      if (h.total !== undefined && h.total !== null) return sum + (Number(h.total) || 0);
      const q = Number(h.qty) || 0;
      const price = Number(h.unitPrice ?? h.rate ?? resolved.unitRetail ?? resolved.unit_retail ?? 0);
      return sum + (q * price);
    }, 0) * 100) / 100;
  } else {
    resolved.invoiceQty = Number(item.invoiceQty ?? item.invoice_qty ?? 0);
    resolved.invoiceRef = item.invoiceRef || item.invoice_ref || '';
    resolved.invoiceDate = item.invoiceDate || item.invoice_date || '';
    resolved.invoiceValue = Number(item.invoiceValue ?? item.invoice_value ?? 0);
  }
  
  // Process delivery history if exists to sync with warehouse documents
  const history = Array.isArray(resolved.deliveryHistory) ? resolved.deliveryHistory : [];
  if (history.length > 0) {
    resolved.deliveryQty = history.reduce((sum, h) => sum + (Number(h.qty) || 0), 0);
    // Find the latest delivery date
    resolved.deliveryDate = history
      .map(h => h.date)
      .filter(Boolean)
      .reduce((latest, curr) => curr > latest ? curr : latest, '');
    
    resolved.deliveryStatus = resolved.deliveryQty >= (resolved.qty || 0) ? 'Delivered' : 'Partial';
    
    // Aggregate waybill references
    resolved.deliveryNotes = Array.from(new Set(history.map(h => h.ref).filter(Boolean))).join('; ');
  } else {
    resolved.deliveryQty = 0;
    resolved.deliveryDate = '';
    resolved.deliveryStatus = 'Pending';
    resolved.deliveryNotes = '';
  }
  
  if (resolved.deliveryComments === undefined) {
    resolved.deliveryComments = '';
  }
  if (resolved.deliveryHistory === undefined) {
    resolved.deliveryHistory = [];
  }
  if (resolved.stockStatus === undefined) {
    resolved.stockStatus = '';
  }
  if (resolved.stockOnHand === undefined) {
    resolved.stockOnHand = item.stock_on_hand !== undefined ? item.stock_on_hand : 0;
  }
  
  return resolved;
};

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
  if (/^[A-Za-z0-9]+-[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/.test(raw) && raw.length <= 18) {
    return raw;
  }
  const cleaned = raw.replace(/[-_]+/g, ' ').trim();
  const words = cleaned.split(/\s+/);
  if (words.length >= 2) {
    const shortSlug = `${words[0]}-${words[1]}`;
    return shortSlug.length > 13 ? shortSlug.slice(0, 12) + '…' : shortSlug + '…';
  }
  if (raw.length > 14) return raw.slice(0, 13) + '…';
  return raw;
};

export default function SalesTracker() {
  const { user, isAdmin } = useAuth();
  const [marginMode, setMarginMode] = useState('pm'); // 'pm' (internal cost) | 'supplier' (confidential true factory cost)
  const { isStoreLoading, projects, updateProject, contacts, getModuleName, projectManagers, setProjectManagers, setInvoices, refreshProjects } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleNavigateToDoc = (page, docId, projectKey) => {
    navigate(page, { state: { openDocId: docId, projectKey } });
  };

  const handleOpenItemLedgerModal = (item, type, clickedToken) => {
    if (!item) return;
    const rawCode = (item.code || '').trim().toUpperCase();
    const rawOneOne = (item.oneOneCode || '').trim().toUpperCase();
    const rows = [];

    if (type === 'invoicing') {
      const itemDesc = (item.description || '').trim().toLowerCase();
      const existingRefs = new Set();

      // 1. Transactions from item.invoiceHistory
      const invHistory = Array.isArray(item.invoiceHistory) ? item.invoiceHistory : [];
      if (invHistory.length > 0) {
        invHistory.forEach(h => {
          if (!h || !h.ref) return;
          const refStr = String(h.ref).trim();
          const qRaw = Number(h.qty) || 0;
          const isCN = qRaw < 0 || refStr.toUpperCase().startsWith('CN-') || refStr.toUpperCase().startsWith('CR-');
          const absQ = Math.abs(qRaw);
          const price = Number(h.unitPrice ?? h.rate ?? item.unitRetail ?? 0);
          const totalVal = (h.total !== undefined && h.total !== null) ? Math.abs(Number(h.total)) : (absQ * price);
          existingRefs.add(refStr.toUpperCase());
          rows.push({
            type: isCN ? 'credit_note' : 'invoice',
            typeLabel: isCN ? 'Credit Note' : 'Invoice',
            ref: refStr,
            date: h.date || '—',
            qty: isCN ? -absQ : absQ,
            unitPrice: price,
            total: isCN ? -totalVal : totalVal,
            re_invoice_intent: h.re_invoice_intent,
            page: '/invoices'
          });
        });
      } else if (item.invoiceRef) {
        // Fallback for flat invoiceRef string if invoiceHistory was not populated
        const refs = item.invoiceRef.split(/[,;]+/).map(s => s.trim()).filter(Boolean);
        refs.forEach(r => {
          const isCN = r.toUpperCase().startsWith('CN-') || r.toUpperCase().startsWith('CR-');
          if (r.toUpperCase() !== '[LEGACY]') {
            const q = Number(item.invoiceQty) || Number(item.qty) || 0;
            const price = Number(item.unitRetail) || 0;
            existingRefs.add(r.toUpperCase());
            rows.push({
              type: isCN ? 'credit_note' : 'invoice',
              typeLabel: isCN ? 'Credit Note' : 'Invoice',
              ref: r,
              date: item.invoiceDate || '—',
              qty: isCN ? -Math.abs(q) : Math.abs(q),
              unitPrice: price,
              total: isCN ? -(Math.abs(q) * price) : (Math.abs(q) * price),
              page: '/invoices'
            });
          }
        });
      }

      // 2. Credit Notes from orderCreditNotes (if not already added via invoiceHistory)
      (orderCreditNotes || []).forEach(cn => {
        if (existingRefs.has(String(cn.id || '').trim().toUpperCase())) return;
        const cnItems = (cn.items || []).filter(it => {
          const c = (it.code || it.sku || '').trim().toUpperCase();
          if (c && (c === rawCode || (rawOneOne && c === rawOneOne))) return true;
          const itDesc = (it.description || '').trim().toLowerCase();
          return !!(itDesc && itemDesc && itDesc === itemDesc);
        });
        cnItems.forEach(it => {
          const rawQ = it.qtyAction !== undefined ? it.qtyAction : (it.qty !== undefined ? it.qty : 1);
          const absQ = Math.abs(Number(rawQ) || 1);
          const unitPrice = Math.abs(Number(it.unitPrice || it.unitRetail || it.price || item.unitRetail || 0));
          const totalVal = it.total !== undefined ? Math.abs(Number(it.total)) : (absQ * unitPrice);
          rows.push({
            type: 'credit_note',
            typeLabel: 'Credit Note',
            ref: cn.id,
            date: String(cn.date || '').split('T')[0] || '—',
            qty: -absQ,
            unitPrice: unitPrice,
            total: -totalVal,
            re_invoice_intent: cn.re_invoice_intent,
            page: '/invoices'
          });
        });
      });
    } else if (type === 'purchasing') {
      const pHist = Array.isArray(item.purchaseHistory) ? item.purchaseHistory : [];
      if (pHist.length > 0) {
        pHist.forEach(h => {
          if (!h || !h.ref) return;
          const q = Number(h.qty) || 0;
          const price = Number(h.unitPrice ?? h.rate ?? item.unitCost ?? 0);
          rows.push({
            type: 'po',
            typeLabel: 'Purchase Order',
            ref: h.ref,
            date: h.date || '—',
            qty: q,
            unitPrice: price,
            total: q * price,
            supplier: h.supplier || item.supplier || '',
            page: '/purchasing'
          });
        });
      } else if (item.poRef) {
        const refs = item.poRef.split(/[,;]+/).map(s => s.trim()).filter(Boolean);
        refs.forEach(r => {
          if (r.toUpperCase() !== '[LEGACY]') {
            const q = Number(item.poQtyOrdered) || Number(item.qty) || 0;
            const price = Number(item.unitCost) || 0;
            rows.push({
              type: 'po',
              typeLabel: 'Purchase Order',
              ref: r,
              date: item.poDate || '—',
              qty: q,
              unitPrice: price,
              total: q * price,
              supplier: item.poSupplier || item.supplier || '',
              page: '/purchasing'
            });
          }
        });
      }
    } else if (type === 'receiving') {
      const rHist = Array.isArray(item.receivingHistory) ? item.receivingHistory : [];
      if (rHist.length > 0) {
        rHist.forEach(h => {
          if (!h || !h.ref) return;
          const q = Number(h.qty) || 0;
          const price = Number(item.unitCost) || 0;
          rows.push({
            type: 'grn',
            typeLabel: 'Goods Received (GRN)',
            ref: h.ref,
            date: h.date || '—',
            qty: q,
            unitPrice: price,
            total: q * price,
            page: '/purchasing'
          });
        });
      } else if (item.receivedRef) {
        const refs = item.receivedRef.split(/[,;]+/).map(s => s.trim()).filter(Boolean);
        refs.forEach(r => {
          if (r.toUpperCase() !== '[LEGACY]') {
            const q = Number(item.receivedQty) || 0;
            const price = Number(item.unitCost) || 0;
            rows.push({
              type: 'grn',
              typeLabel: 'Goods Received (GRN)',
              ref: r,
              date: item.receivedDate || '—',
              qty: q,
              unitPrice: price,
              total: q * price,
              page: '/purchasing'
            });
          }
        });
      }
    }

    // Sort chronologically if dates available
    rows.sort((a, b) => (String(a.date) > String(b.date) ? 1 : -1));

    setActiveItemLedgerModal({
      item,
      type, // 'invoicing' | 'purchasing' | 'receiving'
      clickedToken,
      transactions: rows
    });
  };

  const renderDocLinks = (refStr, page, projectKey, item, type) => {
    if (!refStr) return '—';
    const tokens = refStr.split(/[;,]+/).map(t => t.trim()).filter(Boolean);
    if (tokens.length === 0) return '—';
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' }}>
        {tokens.map((tok, idx) => {
          if (tok.toUpperCase() === '[LEGACY]') {
            return (
              <span
                key={idx}
                style={{
                  padding: '2px 6px',
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  fontWeight: 800,
                  color: '#b45309',
                  background: '#fef3c7',
                  borderRadius: '4px',
                  border: '1px solid #fde68a',
                  display: 'inline-flex',
                  alignItems: 'center',
                  lineHeight: '1.2'
                }}
                title="Historical baseline fulfillment"
              >
                ⚖️ LEGACY
              </span>
            );
          }
          const isCN = tok.toUpperCase().startsWith('CN-') || tok.toUpperCase().startsWith('CR-');
          return (
            <button
              key={idx}
              className="btn btn-xs btn-ghost"
              style={{
                padding: '2px 6px',
                fontSize: '10.5px',
                fontFamily: 'monospace',
                fontWeight: 700,
                color: isCN ? 'var(--text-danger)' : 'var(--text-info)',
                background: isCN ? 'rgba(239, 68, 68, 0.12)' : 'rgba(59, 130, 246, 0.08)',
                borderRadius: '4px',
                border: isCN ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(59, 130, 246, 0.25)',
                textDecoration: 'none',
                cursor: 'pointer',
                height: 'auto',
                minHeight: 0
              }}
              title={`View ${tok} item transaction breakdown`}
              onClick={(e) => {
                e.stopPropagation();
                if (item && type) {
                  handleOpenItemLedgerModal(item, type, tok);
                } else {
                  handleNavigateToDoc(page, tok, projectKey);
                }
              }}
            >
              {isCN ? `🔴 ${tok}` : tok}
            </button>
          );
        })}
      </div>
    );
  };

  const [selectedOrderId, setSelectedOrderId] = useState(null);

  // Listen for sidebar navigation clicks to reset to root sales tracker ledger
  useEffect(() => {
    const handleNavReset = (e) => {
      if (e?.detail?.path === '/sales-tracker' || e?.detail?.id === 'sales-tracker' || e?.detail?.path === '/tracker') {
        setSelectedOrderId(null);
        setSelectedProjectKey(null);
      }
    };
    window.addEventListener('portal-nav-reset', handleNavReset);
    return () => window.removeEventListener('portal-nav-reset', handleNavReset);
  }, []);
  
  // Audit comparison modal state
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [auditSheetUrl, setAuditSheetUrl] = useState('');
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditResult, setAuditResult] = useState(null);
  const [auditProgress, setAuditProgress] = useState({ percent: 0, stage: '' });
  const [selectedProjectKey, setSelectedProjectKey] = useState(null);
  const [orderPayments, setOrderPayments] = useState([]);
  
   // Temporary state for the active order items in the spreadsheet workspace
  const [activeOrderItems, setActiveOrderItems] = useState([]);

  // Reconciliation Import UI state
  const [reconcileSummary, setReconcileSummary] = useState(null); // { totalRows, totalOrders, projectsList: [{ key, name, ordersCount }] }
  const [importProgress, setImportProgress] = useState(null); // { statusText, percent, total, current }
  const [pendingImportData, setPendingImportData] = useState(null); // stores parsed groupings to run upon confirmation


  const [activeTab, setActiveTab] = useState('order'); // 'order' | 'purchasing' | 'invoicing' | 'delivery'
  const [salesTrackerCreditsOpen, setSalesTrackerCreditsOpen] = useState(true);
  const [showHeaderDetails, setShowHeaderDetails] = useState(false);
  const [showMilestones, setShowMilestones] = useState(false);
  const [showMonthlyGrid, setShowMonthlyGrid] = useState(false);
  const [gridFinYearStart, setGridFinYearStart] = useState(2025);
  const [gridSubTab, setGridSubTab] = useState('receiving');

  const groupedItems = useMemo(() => {
    const groups = {};
    activeOrderItems.forEach(item => {
      // 1. Strictly filter out spacer rows
      const isSpacer = !!(
        item.isSpacer ||
        String(item.type || '').trim().toUpperCase() === 'SPACER' ||
        String(item.code || '').trim().toUpperCase() === 'SPACER'
      );
      if (isSpacer) return;

      // 2. Group by 1:1 Code and Item Code
      const oneOne = (item.oneOneCode || item.one_one_code || '').trim();
      const itemCode = (item.code || '').trim();
      const codeKey = (oneOne || itemCode) ? `${oneOne}__${itemCode}` : ('CUSTOM_' + item.id);

      if (!groups[codeKey]) {
        groups[codeKey] = {
          code: item.code,
          oneOneCode: oneOne,
          description: item.description,
          type: item.type,
          typesSet: new Set(),
          planBreakdown: [],
          unitRetail: item.unitRetail || 0,
          unitCost: item.unitCost || 0,
          supplierCost: Number(item.supplierCost !== undefined ? item.supplierCost : (item.supplier_cost !== undefined ? item.supplier_cost : item.unitCost)) || (item.unitCost || 0),
          brand: item.brand,
          supplier: item.supplier,
          qty: 0,
          poQtyOrdered: 0,
          receivedQty: 0,
          invoiceQty: 0,
          deliveryQty: 0,
          stockOnHand: 0,
          itemIds: [],
          poRefs: new Set(),
          poSuppliers: new Set(),
          poDates: new Set(),
          poEtas: new Set(),
          receivedRefs: new Set(),
          receivedDates: new Set(),
          invoiceRefs: new Set(),
          invoiceDates: new Set(),
          invoiceValues: 0,
          deliveryDates: new Set(),
          deliveryStatuses: new Set(),
          deliveryNotesRefs: new Set(),
          areasSet: new Set(),
          stockStatuses: new Set(),
          deliveryCommentsList: [],
          deliveryHistories: [],
          purchaseHistories: [],
          receivingHistories: [],
          invoiceHistories: [],
          is_credit: item.is_credit || item.isCredit || false,
          itemType: item.itemType || item.item_type || 'Hardware'
        };
      }

      const g = groups[codeKey];
      const itemQty = Number(item.qty) || 0;
      g.qty += itemQty;
      g.itemIds.push(item.id);

      if (item.type) g.typesSet.add(item.type);
      g.planBreakdown.push({
        id: item.id,
        type: item.type || '—',
        qty: itemQty,
        area: item.area || '—',
        floor: item.floor || 'Ground',
        description: item.description || '',
        unitRetail: item.unitRetail || 0,
      });

      const defaults = getItemDefaults(item);
      const poRefVal = item.poRef !== undefined ? item.poRef : defaults.poRef;
      const poSupplierVal = item.poSupplier !== undefined ? item.poSupplier : defaults.poSupplier;
      const poDateVal = item.poDate !== undefined ? item.poDate : defaults.poDate;
      const poQtyOrderedVal = item.poQtyOrdered !== undefined ? item.poQtyOrdered : defaults.poQtyOrdered;
      const poEtaVal = item.poEta !== undefined ? item.poEta : defaults.poEta;

      const receivedRefVal = item.receivedRef !== undefined ? item.receivedRef : defaults.receivedRef;
      const receivedDateVal = item.receivedDate !== undefined ? item.receivedDate : defaults.receivedDate;
      const receivedQtyVal = item.receivedQty !== undefined ? item.receivedQty : defaults.receivedQty;
      const stockStatusVal = item.stockStatus !== undefined ? item.stockStatus : defaults.stockStatus;
      const deliveryCommentsVal = item.deliveryComments !== undefined ? item.deliveryComments : defaults.deliveryComments;
      const deliveryHistoryVal = item.deliveryHistory !== undefined ? item.deliveryHistory : defaults.deliveryHistory;

      const invoiceQtyVal = item.invoiceQty !== undefined ? item.invoiceQty : defaults.invoiceQty;
      const invoiceRefVal = item.invoiceRef !== undefined ? item.invoiceRef : defaults.invoiceRef;
      const invoiceDateVal = item.invoiceDate !== undefined ? item.invoiceDate : defaults.invoiceDate;
      const invoiceValueVal = item.invoiceValue !== undefined ? item.invoiceValue : defaults.invoiceValue;

      const deliveryQtyVal = item.deliveryQty !== undefined ? item.deliveryQty : defaults.deliveryQty;
      const deliveryDateVal = item.deliveryDate !== undefined ? item.deliveryDate : defaults.deliveryDate;
      const deliveryStatusVal = item.deliveryStatus !== undefined ? item.deliveryStatus : defaults.deliveryStatus;
      const deliveryNotesVal = item.deliveryNotes !== undefined ? item.deliveryNotes : defaults.deliveryNotes;

      const stockOnHandVal = item.stockOnHand !== undefined ? item.stockOnHand : defaults.stockOnHand;

      g.poQtyOrdered += Number(poQtyOrderedVal) || 0;
      g.receivedQty += Number(receivedQtyVal) || 0;
      g.invoiceQty += Number(invoiceQtyVal) || 0;
      g.invoiceValues += Number(invoiceValueVal) || 0;
      g.deliveryQty += Number(deliveryQtyVal) || 0;
      g.stockOnHand += Number(stockOnHandVal) || 0;

      if (poRefVal) {
        poRefVal.split(/[,;]/).forEach(s => {
          const trimmed = s.trim();
          if (trimmed) g.poRefs.add(trimmed);
        });
      }
      if (poSupplierVal) g.poSuppliers.add(poSupplierVal);
      if (poDateVal) g.poDates.add(poDateVal);
      if (poEtaVal) g.poEtas.add(poEtaVal);
      if (receivedRefVal) {
        receivedRefVal.split(/[,;]/).forEach(s => {
          const trimmed = s.trim();
          if (trimmed) g.receivedRefs.add(trimmed);
        });
      }
      if (receivedDateVal) g.receivedDates.add(receivedDateVal);
      if (invoiceRefVal) {
        invoiceRefVal.split(/[,;]/).forEach(s => {
          const trimmed = s.trim();
          if (trimmed) g.invoiceRefs.add(trimmed);
        });
      }
      if (invoiceDateVal) g.invoiceDates.add(invoiceDateVal);
      if (deliveryDateVal) g.deliveryDates.add(deliveryDateVal);
      if (deliveryStatusVal) g.deliveryStatuses.add(deliveryStatusVal);
      if (deliveryNotesVal) {
        deliveryNotesVal.split(';').forEach(s => {
          const trimmed = s.trim();
          if (trimmed) g.deliveryNotesRefs.add(trimmed);
        });
      }
      if (item.area) g.areasSet.add(`${item.area} (${item.floor || 'Ground'})`);
      if (stockStatusVal) g.stockStatuses.add(stockStatusVal);
      if (deliveryCommentsVal) g.deliveryCommentsList.push(deliveryCommentsVal);
      if (deliveryHistoryVal && Array.isArray(deliveryHistoryVal)) g.deliveryHistories.push(...deliveryHistoryVal);

      // Accumulate procurement & billing histories
      const pHist = parseHist(item.purchaseHistory ?? item.purchase_history);
      if (pHist.length > 0) g.purchaseHistories.push(...pHist);
      const rHist = parseHist(item.receivingHistory ?? item.receiving_history);
      if (rHist.length > 0) g.receivingHistories.push(...rHist);
      const iHist = parseHist(item.invoiceHistory ?? item.invoice_history);
      if (iHist.length > 0) g.invoiceHistories.push(...iHist);
    });

    return Object.values(groups).map(g => {
      const typeDisplay = g.typesSet.size > 0 ? Array.from(g.typesSet).join(', ') : (g.type || '—');
      return {
        id: g.itemIds[0],
        code: g.code || 'CUSTOM',
        oneOneCode: g.oneOneCode,
        description: g.description,
        type: typeDisplay,
        typesList: Array.from(g.typesSet),
        planBreakdown: g.planBreakdown,
        unitRetail: g.unitRetail,
        unitCost: g.unitCost,
        supplierCost: g.supplierCost !== undefined ? g.supplierCost : g.unitCost,
        brand: g.brand,
        supplier: g.supplier,
        qty: g.qty,
        itemIds: g.itemIds,
        poRef: g.poRefs.size > 0 ? Array.from(g.poRefs).join(', ') : '',
        poSupplier: g.poSuppliers.size > 0 ? Array.from(g.poSuppliers)[0] : g.supplier || '',
        stockStatus: g.stockStatuses.size > 0 ? Array.from(g.stockStatuses)[0] : '',
        stockOnHand: g.stockOnHand,
        poDate: g.poDates.size > 0 ? Array.from(g.poDates)[0] : '',
        poQtyOrdered: g.poQtyOrdered,
        poEta: g.poEtas.size > 0 ? Array.from(g.poEtas)[0] : '',
        receivedQty: g.receivedQty,
        receivedRef: g.receivedRefs.size > 0 ? Array.from(g.receivedRefs).join(', ') : '',
        receivedDate: g.receivedDates.size > 0 ? Array.from(g.receivedDates)[0] : '',
        invoiceQty: g.invoiceQty,
        invoiceRef: g.invoiceRefs.size > 0 ? Array.from(g.invoiceRefs).join(', ') : '',
        invoiceDate: g.invoiceDates.size > 0 ? Array.from(g.invoiceDates)[0] : '',
        invoiceValue: g.invoiceValues,
        deliveryQty: g.deliveryQty,
        deliveryDate: g.deliveryDates.size > 0 ? Array.from(g.deliveryDates)[0] : '',
        deliveryStatus: g.deliveryStatuses.size > 0 ? Array.from(g.deliveryStatuses)[0] : 'Pending',
        deliveryNotes: g.deliveryNotesRefs.size > 0 ? Array.from(g.deliveryNotesRefs).join('; ') : '',
        deliveryComments: g.deliveryCommentsList.length > 0 ? g.deliveryCommentsList.filter(Boolean).join('; ') : '',
        deliveryHistory: (() => {
          const historyMap = {};
          g.deliveryHistories.forEach(dh => {
            if (!dh || !dh.ref) return;
            const key = `${dh.ref}_${dh.date}`;
            if (!historyMap[key]) {
              historyMap[key] = { qty: 0, ref: dh.ref, date: dh.date };
            }
            historyMap[key].qty += (dh.qty || 0);
          });
          return Object.values(historyMap);
        })(),
        area: g.areasSet.size > 0 ? Array.from(g.areasSet).join(', ') : '—',
        purchaseHistory: g.purchaseHistories,
        receivingHistory: g.receivingHistories,
        invoiceHistory: g.invoiceHistories,
        is_credit: g.is_credit,
        itemType: g.itemType
      };
    }).sort((a, b) => {
      if (a.is_credit && !b.is_credit) return 1;
      if (!a.is_credit && b.is_credit) return -1;
      return 0;
    });
  }, [activeOrderItems]);


  const getVisibleCols = () => {
    if (activeTab === 'purchasing') {
      return ['stockStatus', 'stockOnHand', 'poRef', 'poSupplier', 'poDate', 'poQtyOrdered', 'poEta', 'receivedQty', 'receivedDate'];
    }
    if (activeTab === 'invoicing') {
      return ['invoiceQty', 'invoiceRef', 'invoiceDate'];
    }
    if (activeTab === 'delivery') {
      return ['deliveryQty', 'deliveryDate', 'deliveryStatus', 'deliveryComments'];
    }
    return [];
  };

  const handleSpreadsheetKeyDown = (e) => {
    const target = e.target;
    if (target.tagName !== 'INPUT' && target.tagName !== 'SELECT' && target.tagName !== 'TEXTAREA') return;

    const rowStr = target.getAttribute('data-row');
    const col = target.getAttribute('data-col');
    if (rowStr === null || !col) return;

    const row = parseInt(rowStr);
    const visibleCols = getVisibleCols();
    const colIndex = visibleCols.indexOf(col);
    if (colIndex === -1) return;

    let nextRow = row;
    let nextColIndex = colIndex;

    // Intercept keyboard copy (Ctrl+C / Cmd+C) to copy cell value, particularly useful for date inputs
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
      const currentItem = groupedItems[row];
      const val = currentItem[col];
      navigator.clipboard.writeText(val !== undefined && val !== null ? String(val) : '');
      // Don't preventDefault to allow natural text copy selection where possible
    }

    // Intercept keyboard fill down (Ctrl+D / Cmd+D) to duplicate the cell value above
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
      e.preventDefault();
      if (row > 0) {
        const prevRowItem = groupedItems[row - 1];
        const valToCopy = prevRowItem[col];
        const currentItem = groupedItems[row];
        
        if (col === 'stockStatus') {
          handleStockStatusChange(currentItem.itemIds, valToCopy);
        } else {
          handleUpdateSpreadsheetCell(currentItem.itemIds, col, valToCopy);
        }
        
        // Auto-advance focus to the next row (if there is one) for quick sequential fills
        const nextTargetRow = Math.min(groupedItems.length - 1, row + 1);
        setTimeout(() => {
          const selector = `[data-row="${nextTargetRow}"][data-col="${col}"]`;
          const nextElement = document.querySelector(selector);
          if (nextElement) {
            nextElement.focus();
            if (nextElement.select) nextElement.select();
          }
        }, 10);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      nextRow = Math.max(0, row - 1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      nextRow = Math.min(groupedItems.length - 1, row + 1);
    } else if (e.key === 'ArrowLeft') {
      if (target.tagName === 'SELECT' || target.selectionStart === 0 || target.type === 'number') {
        e.preventDefault();
        nextColIndex = Math.max(0, colIndex - 1);
      }
    } else if (e.key === 'ArrowRight') {
      if (target.tagName === 'SELECT' || target.selectionStart === target.value.length || target.type === 'number') {
        e.preventDefault();
        nextColIndex = Math.min(visibleCols.length - 1, colIndex + 1);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      nextRow = Math.min(groupedItems.length - 1, row + 1);
    } else {
      return;
    }

    const nextCol = visibleCols[nextColIndex];
    const selector = `[data-row="${nextRow}"][data-col="${nextCol}"]`;
    const nextElement = document.querySelector(selector);
    if (nextElement) {
      nextElement.focus();
      if (nextElement.select) {
        nextElement.select();
      }
    }
  };

  const handleSpreadsheetPaste = (e) => {
    const target = e.target;
    if (target.tagName !== 'INPUT' && target.tagName !== 'SELECT' && target.tagName !== 'TEXTAREA') return;

    const rowStr = target.getAttribute('data-row');
    const col = target.getAttribute('data-col');
    if (rowStr === null || !col) return;

    e.preventDefault();
    const clipboardData = e.clipboardData || window.clipboardData;
    const pastedData = clipboardData.getData('text');

    const rows = pastedData.split(/\r?\n/).filter(line => line.length > 0);
    const parsedGrid = rows.map(r => r.split('\t'));

    const startRow = parseInt(rowStr);
    const visibleCols = getVisibleCols();
    const startColIndex = visibleCols.indexOf(col);
    if (startColIndex === -1) return;

    setActiveOrderItems(prevItems => {
      const newItems = [...prevItems];
      
      parsedGrid.forEach((gridRow, rOffset) => {
        const targetGroupedRowIndex = startRow + rOffset;
        if (targetGroupedRowIndex >= groupedItems.length) return;

        const targetGroupedItem = groupedItems[targetGroupedRowIndex];
        const targetItemIds = targetGroupedItem.itemIds;

        gridRow.forEach((cellValue, cOffset) => {
          const targetColIndex = startColIndex + cOffset;
          if (targetColIndex >= visibleCols.length) return;

          const targetCol = visibleCols[targetColIndex];
          
          const qtyFields = ['poQtyOrdered', 'receivedQty', 'invoiceQty', 'deliveryQty'];
          if (qtyFields.includes(targetCol)) {
            const totalQty = Math.max(0, parseInt(cellValue) || 0);
            let remaining = totalQty;
            newItems.forEach((item, idx) => {
              if (targetItemIds.includes(item.id)) {
                const maxForItem = item.qty || 0;
                const allocated = Math.min(maxForItem, remaining);
                remaining -= allocated;
                const extraFields = {};
                if (targetCol === 'invoiceQty') {
                  extraFields.invoiceValue = allocated * (item.unitRetail || 0);
                }
                newItems[idx] = {
                  ...newItems[idx],
                  [targetCol]: allocated,
                  ...extraFields
                };
              }
            });
          } else {
            newItems.forEach((item, idx) => {
              if (targetItemIds.includes(item.id)) {
                let parsedVal = cellValue;
                if (targetCol === 'qty') parsedVal = Math.max(0, parseInt(cellValue) || 0);
                if (targetCol === 'unitCost') parsedVal = Math.max(0, parseFloat(cellValue) || 0);
                if (targetCol === 'unitTrade') parsedVal = Math.max(0, parseFloat(cellValue) || 0);
                if (targetCol === 'unitRetail') parsedVal = Math.max(0, parseFloat(cellValue) || 0);
                if (targetCol === 'invoiceValue') parsedVal = Math.max(0, parseFloat(cellValue) || 0);
                newItems[idx] = {
                  ...newItems[idx],
                  [targetCol]: parsedVal
                };
              }
            });
          }
        });
      });
      return newItems;
    });
  };

  const [orderDiscount, setOrderDiscount] = useState(0);
  const [orderSupplier, setSupplier] = useState('');
  const [quoteName, setQuoteName] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [orderEta, setOrderEta] = useState('');
  const orderPaidAmount = useMemo(() => {
    return (orderPayments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0);
  }, [orderPayments]);
  const [orderVatRate, setOrderVatRate] = useState(15);
  const [depositValue, setDepositValue] = useState(0);
  const [balanceValue, setBalanceValue] = useState(0);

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
  const [expectedDepositMonth, setExpectedDepositMonth] = useState('TBC');

  const [quotationSentDate, setQuotationSentDate] = useState('2025-12-09');
  const [projectClass, setProjectClass] = useState('Singita');
  const [fileSource, setFileSource] = useState('Singita - 02 Bed Guest Unit');
  const [pfNumber, setPfNumber] = useState('PF-00931 - SO000025');
  const [pfDate, setPfDate] = useState('2026-01-16');

  // BOTTOM MILESTONE FIELDS
  const [depositInvoiceSent, setDepositInvoiceSent] = useState('No');
  const [pfInvoiceSentDate, setPfInvoiceSentDate] = useState('');
  const [commissionValue, setCommissionValue] = useState(0);
  const [depositPaymentDate, setDepositPaymentDate] = useState('');
  const [balancePaymentDate, setBalancePaymentDate] = useState('');
  const [ongoingTime, setOngoingTime] = useState('');
  const [latestStatementSentDate, setLatestStatementSentDate] = useState('');
  const [progressPaymentDateSent, setProgressPaymentDateSent] = useState('');
  const [dateCompleted, setDateCompleted] = useState('');
  const [paymentResponse, setPaymentResponse] = useState('');




  // DOCUMENT SCRATCHPAD & LIVING LEDGER HISTORIC CONTAINER STATE
  const [actionQuantities, setActionQuantities] = useState({}); // { itemId: number }
  const [priceOverrides, setPriceOverrides] = useState({});     // { itemId: number }
  const [orderDocumentsHistory, setOrderDocumentsHistory] = useState([]); // List of saved sub-documents
  const [selectedViewingDocument, setSelectedViewingDocument] = useState(null); // Currently selected historical document to display
  const [expandedItemId, setExpandedItemId] = useState(null); // Which item is expanded for the pipeline tracking details
  const [showCosts, setShowCosts] = useState(false); // Controls whether cost columns are visible in the ledger
  const [bulkField, setBulkField] = useState('poRef');
  const [bulkValue, setBulkValue] = useState('');
  
  // States for Document-Centric Logger Modal
  const [waybillHistoryModalItem, setWaybillHistoryModalItem] = useState(null);
  const [planBreakdownModalItem, setPlanBreakdownModalItem] = useState(null);
  const [activeItemLedgerModal, setActiveItemLedgerModal] = useState(null);
  const [showPaymentViewer, setShowPaymentViewer] = useState(false);
  const [activeItemNoteView, setActiveItemNoteView] = useState(null);



  // Search & Filter state for the ledger list
  // Table View Options (Density & Column Toggles)
  const [tableDensity, setTableDensity] = useState(() => {
    return localStorage.getItem('salestracker_table_density') || 'comfortable';
  });
  const [visibleColumns, setVisibleColumns] = useState(() => {
    try {
      const saved = localStorage.getItem('salestracker_visible_columns');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const handleToggleColumn = (colId, isVisible) => {
    setVisibleColumns(prev => {
      const updated = { ...prev, [colId]: isVisible };
      localStorage.setItem('salestracker_visible_columns', JSON.stringify(updated));
      return updated;
    });
  };

  const handleChangeDensity = (newDensity) => {
    setTableDensity(newDensity);
    localStorage.setItem('salestracker_table_density', newDensity);
  };

  const ST_TABLE_COLUMNS = useMemo(() => [
    { id: 'id', label: 'Order ID', locked: true },
    { id: 'quote_name', label: 'Order Name', locked: true },
    { id: 'project', label: 'Linked Project' },
    { id: 'client', label: 'Client' },
    { id: 'pm', label: 'Project Manager' },
    { id: 'margin', label: 'Margin' },
    { id: 'value', label: 'Order Value' },
    { id: 'paid', label: 'Paid' },
    { id: 'outstanding', label: 'Balance' },
    { id: 'status', label: 'Status' },
    { id: 'paymentStatus', label: 'Payment' },
    { id: 'procPct', label: 'Proc %' },
    { id: 'invPct', label: 'Inv %' },
    { id: 'delPct', label: 'Del %' }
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
  const [subOrderFilter, setSubOrderFilter] = useState('All'); // 'All' | 'Master' | 'Sub'
  const [expandedMasterOrders, setExpandedMasterOrders] = useState(new Set());
  const toggleExpandMaster = (masterId, e) => {
    if (e) e.stopPropagation();
    React.startTransition(() => {
      setExpandedMasterOrders(prev => {
        const next = new Set(prev);
        if (next.has(masterId)) next.delete(masterId);
        else next.add(masterId);
        return next;
      });
    });
  };

  const checkIsSubOrder = React.useCallback((ord) => {
    if (!ord) return false;
    // 1. Explicit database boolean (highest authority)
    if (typeof ord.is_sub_order === 'boolean') {
      if (ord.is_sub_order === false) return false;
      if (ord.is_sub_order === true) return true;
    }
    if (typeof ord.isSubOrder === 'boolean') {
      if (ord.isSubOrder === false) return false;
      if (ord.isSubOrder === true) return true;
    }
    // 2. Parent PO check
    const parent = ord.parent_po_number || ord.parentPoNumber;
    const id = String(ord.id || ord.po_number || ord.poNumber || '').trim();
    if (parent && String(parent).trim() !== id) return true;
    // 3. Fallback regex: sub-order IDs strictly end with a 1-2 digit phase suffix (-01, -02) following a quote number
    // Format: e.g. Q-2026-0667-01 (master Q-2026-0667 will NEVER match)
    return /-\d{3,}-\d{1,2}$/.test(id);
  }, []);
  const [projectFilterKey, setProjectFilterKey] = useState('All');
  const [clientFilter, setClientFilter] = useState('All');
  const [pmFilter, setPmFilter] = useState('All');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('All');

  // Top View Mode: 'ledger' (Standard Orders Ledger) | 'pipeline' (Deposit Pipeline Manager)
  const [viewMode, setViewMode] = useState('ledger');
  const [pipelinePmFilter, setPipelinePmFilter] = useState('All');
  const [pipelineDivFilter, setPipelineDivFilter] = useState('All');
  const [pipelineTbcOnly, setPipelineTbcOnly] = useState(false);
  const [pipelineSearch, setPipelineSearch] = useState('');
  const [pipelineSortField, setPipelineSortField] = useState('id');
  const [pipelineSortDirection, setPipelineSortDirection] = useState('desc');

  // Sorting States
  const [sortField, setSortField] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc'); // 'asc' | 'desc'

  // Date Filter States
  const [datePreset, setDatePreset] = useState('All Time');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeKpiFilter, setActiveKpiFilter] = useState(null); // null | 'all' | 'pending' | 'active' | 'complete'

  // Workspace View State (BOQ Spreadsheet vs Document Generator)
  const [workspaceSubTab, setWorkspaceSubTab] = useState('boq'); // 'boq' | 'docs'
  const [showRegForm, setShowRegForm] = useState(true);
  const [activeDocType, setActiveDocType] = useState('quote'); // 'quote' | 'invoice' | 'schedule' | 'delivery' | 'statement'
  const [customTerms, setCustomTerms] = useState('Payment: 50% deposit to initiate order, 40% on delivery, 10% post-installation sign-off. Validity: 30 days from date of issue.');

  // Checkbox state for Bulk Excel Operations
  const [selectedOrders, setSelectedOrders] = useState([]); // Array of strings: "projectKey_orderId"

  // Checkbox state for Hardware Item Ledger Legacy Baseline
  const [selectedLedgerItemIds, setSelectedLedgerItemIds] = useState(new Set());
  const [isApplyingBaseline, setIsApplyingBaseline] = useState(false);


  // Pricing consistency assistant modal state
  const [pendingPriceEdit, setPendingPriceEdit] = useState(null); // { itemId, field, value, code }

  // Modal creation state
  const [showCreatePoModal, setShowCreatePoModal] = useState(false);
  const [showClientDocModal, setShowClientDocModal] = useState(false);
  const [isSubmittingPo, setIsSubmittingPo] = useState(false);
  const [newPoForm, setNewPoForm] = useState({
    projectKey: 'upper',
    supplier: 'Molecule Dist.',
    status: 'Pending',
    eta: 'TBD'
  });

  // External Sheet Actuals Comparison States (Saved to Portal Cloud SQL via /api/settings/salestracker_sheet_comparison_data)
  const [showSheetComparisonModal, setShowSheetComparisonModal] = useState(false);
  const [sheetComparisonRawText, setSheetComparisonRawText] = useState('');
  const [sheetComparisonRows, setSheetComparisonRows] = useState([]);
  const [sheetComparisonFilterTab, setSheetComparisonFilterTab] = useState('all'); // 'all' | 'discrepancies' | 'not_found' | 'in_sync'
  const [sheetComparisonSearch, setSheetComparisonSearch] = useState('');
  const [isSavingSheetComparison, setIsSavingSheetComparison] = useState(false);
  const [isLoadingSheetComparison, setIsLoadingSheetComparison] = useState(false);

  // Metric Audit Toggles (which metrics to check for discrepancies)
  const [auditCheckStatus, setAuditCheckStatus] = useState(true);
  const [auditCheckProc, setAuditCheckProc] = useState(true);
  const [auditCheckInv, setAuditCheckInv] = useState(true);
  const [auditCheckDel, setAuditCheckDel] = useState(false);

  // Column Sorting States for Comparison Table
  const [sheetSortField, setSheetSortField] = useState('orderName');
  const [sheetSortDirection, setSheetSortDirection] = useState('asc'); // 'asc' | 'desc'

  // Load saved comparison data from Portal Cloud SQL on mount
  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        setIsLoadingSheetComparison(true);
        const res = await fetch(`${API_BASE}/api/settings/salestracker_sheet_comparison_data`);
        if (res.ok) {
          const json = await res.json();
          if (json && json.value && isMounted) {
            if (Array.isArray(json.value.rows)) {
              setSheetComparisonRows(json.value.rows);
            }
            if (typeof json.value.rawText === 'string') {
              setSheetComparisonRawText(json.value.rawText);
            }
          }
        }
      } catch (err) {
        console.error("Failed to load saved external sheet comparison data from Portal:", err);
      } finally {
        if (isMounted) setIsLoadingSheetComparison(false);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  // Date parser helper
  const parseProjectDate = (dateStr) => {
    if (!dateStr || dateStr === '—') return null;
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? null : d;
  };

  // Date range checking logic
  const isDateInRange = (dateStr) => {
    if (!startDate && !endDate) return true;
    if (!dateStr) return false;
    const pDate = parseProjectDate(dateStr);
    if (!pDate) return false;
    
    if (startDate) {
      const start = new Date(startDate);
      if (pDate < start) return false;
    }
    if (endDate) {
      const end = new Date(endDate);
      if (pDate > end) return false;
    }
    return true;
  };

  // Preset Date Applier
  const applyPreset = (preset) => {
    setDatePreset(preset);
    if (preset === 'All Time') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'Last Week') {
      setStartDate('2026-05-11');
      setEndDate('2026-05-18');
    } else if (preset === 'Last 30 Days') {
      setStartDate('2026-04-18');
      setEndDate('2026-05-18');
    } else if (preset === 'Financial Year') {
      setStartDate('2026-03-01');
      setEndDate('2027-02-28');
    }
  };

  // Aggregate all orders/quotations from all projects in the store
  const allOrders = useMemo(() => {
    const list = [];
    Object.values(projects).forEach(p => {
      if (p.orders) {
        p.orders.forEach(o => {
          // Compute progress percentages dynamically for the main ledger view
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
            
            const defaults = getItemDefaults(item);
            const invoiced = item.invoiceQty !== undefined ? item.invoiceQty : defaults.invoiceQty || 0;

            const creditedSettledQty = getItemCreditSettledQty(item, orderCreditNotes);
            const effectiveInvoiced = Math.min(q, (Number(invoiced) || 0) + creditedSettledQty);

            if (isService) {
              totalQtyForInv += q;
              totalInvQty += effectiveInvoiced;
              return;
            }

            totalQtyForProc += q;
            totalQtyForInv += q;
            totalQtyForDel += q;

            const received = item.receivedQty !== undefined ? item.receivedQty : defaults.receivedQty || 0;
            const delivered = item.deliveryQty !== undefined ? item.deliveryQty : defaults.deliveryQty || 0;
            const stockStatus = item.stockStatus !== undefined ? item.stockStatus : defaults.stockStatus || '';
            const stockOnHand = item.stockOnHand !== undefined ? item.stockOnHand : (item.stock_on_hand !== undefined ? item.stock_on_hand : defaults.stockOnHand || 0);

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
          const isVatEnabled = true; // Assume standard 15% VAT on outstanding calculations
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
          // If it is in DB, it is saved. Reevaluate if saved status was not draft (in workspace we handle Draft/Saved)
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

          // Calculate aggregated costs: PM Cost (costValue) and True Factory Cost (supplierCostValue)
          let orderCostTotal = 0;
          let orderSupplierCostTotal = 0;
          itemsList.filter(item => !item.is_credit && !item.isCredit).forEach(item => {
            const q = Number(item.qty) || 0;
            const pmCost = Number(item.unitCost !== undefined ? item.unitCost : item.unit_cost) || 0;
            const suppCost = Number(item.supplierCost !== undefined ? item.supplierCost : (item.supplier_cost !== undefined ? item.supplier_cost : pmCost)) || pmCost;
            orderCostTotal += q * pmCost;
            orderSupplierCostTotal += q * suppCost;
          });

          const resolvedCostValue = o.costValue !== undefined && o.costValue !== null ? Number(o.costValue) : roundCents(orderCostTotal);
          const resolvedSupplierCostValue = orderSupplierCostTotal > 0 ? roundCents(orderSupplierCostTotal) : resolvedCostValue;

          list.push({
            ...o,
            costValue: resolvedCostValue,
            supplierCostValue: resolvedSupplierCostValue,
            projectKey: p.key,
            projectName: p.name,
            projectClient: p.client,
            projectPm: p.pm || p.pmName || '',
            projectStart: p.start,
            procPct,
            invPct,
            delPct,
            paymentStatus,
            status: computedStatus
          });
        });
      }
    });
    return list;
  }, [projects]);

  const subOrdersByParent = useMemo(() => {
    const map = {};
    allOrders.forEach(ord => {
      if (checkIsSubOrder(ord)) {
        const parentKey = ord.parent_po_number || ord.parentPoNumber || (String(ord.id).includes('-') ? String(ord.id).replace(/-\d{1,2}$/, '') : ord.id);
        if (!map[parentKey]) map[parentKey] = [];
        map[parentKey].push(ord);
      }
    });
    return map;
  }, [allOrders, checkIsSubOrder]);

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

  // Check router state from location for automatic redirection/filtering
  useEffect(() => {
    if (location.state?.view) {
      setViewMode(location.state.view);
    }
    if (location.state?.projectKey) {
      setProjectFilterKey(location.state.projectKey);
    }
    if (location.state?.openOrderId) {
      const targetOrder = allOrders.find(o => o.id === location.state.openOrderId);
      if (targetOrder) {
        handleOpenWorkspace(targetOrder);
      }
    }
    if (location.state) {
      window.history.replaceState({}, document.title);
    }
  }, [location.state, allOrders]);

  // Filter orders by Date Preset/Range
  const dateFilteredOrders = useMemo(() => {
    return allOrders.filter(o => isDateInRange(o.orderDate || o.projectStart));
  }, [allOrders, startDate, endDate]);

  // Dynamic KPI Metrics calculations (All, Pending, Active, Complete)
  const kpis = useMemo(() => {
    const getGroupMetrics = (groupList) => {
      const value = groupList.reduce((sum, o) => sum + (Number(o.value) || 0), 0);
      const paid = groupList.reduce((sum, o) => sum + (Number(o.paid) || 0), 0);
      const outstanding = groupList.reduce((sum, o) => sum + (Number(o.outstanding) || 0), 0);
      return {
        qty: groupList.length,
        value,
        paid,
        outstanding
      };
    };

    const allGroup = dateFilteredOrders;
    const pendingGroup = dateFilteredOrders.filter(o => o.status === 'Pending' || o.status === 'Draft');
    const activeGroup = dateFilteredOrders.filter(o => o.status === 'Ongoing');
    const completeGroup = dateFilteredOrders.filter(o => o.status === 'Complete');

    return {
      all: getGroupMetrics(allGroup),
      pending: getGroupMetrics(pendingGroup),
      active: getGroupMetrics(activeGroup),
      complete: getGroupMetrics(completeGroup)
    };
  }, [dateFilteredOrders]);

  // Filtered orders list for the ledger overview
  const filteredOrders = useMemo(() => {
    return dateFilteredOrders.filter(o => {
      const query = debouncedSearchQuery.toLowerCase().trim();
      const matchesSearch = !query ||
        (o.id || '').toLowerCase().includes(query) ||
        (o.quote_name || '').toLowerCase().includes(query) ||
        (o.projectName || '').toLowerCase().includes(query) ||
        (o.projectClient || '').toLowerCase().includes(query) ||
        (o.projectPm || '').toLowerCase().includes(query);
        
      const matchesStatus = filterStatus === 'All' || o.status === filterStatus;
      const matchesProject = projectFilterKey === 'All' || o.projectKey === projectFilterKey;
      const matchesClient = clientFilter === 'All' || o.projectClient === clientFilter;
      const matchesPm = pmFilter === 'All' || o.projectPm === pmFilter;
      const matchesPaymentStatus = paymentStatusFilter === 'All' || o.paymentStatus === paymentStatusFilter;
      
      // Option 3 Sub-Order Filter & Hierarchy Matching
      let matchesSubOrder = true;
      const isSub = checkIsSubOrder(o);
      if (subOrderFilter === 'Master') {
        matchesSubOrder = !isSub;
      } else if (subOrderFilter === 'Sub') {
        matchesSubOrder = isSub;
      } else if (subOrderFilter === 'All') {
        // In 'All' view, top-level rows are master orders. Sub-orders are nested under their master order.
        // If a sub-order directly matches search or its parent is not present, display it in root.
        if (isSub) {
          const parentKey = o.parent_po_number || o.parentPoNumber || (String(o.id).includes('-') ? String(o.id).replace(/-\d{1,2}$/, '') : o.id);
          const hasParent = dateFilteredOrders.some(p => String(p.id) === String(parentKey));
          matchesSubOrder = Boolean((debouncedSearchQuery && matchesSearch) || !hasParent);
        } else {
          matchesSubOrder = true;
        }
      }

      // KPI interactive filter matching
      let matchesKpi = true;
      if (activeKpiFilter === 'all') {
        matchesKpi = true;
      } else if (activeKpiFilter === 'pending') {
        matchesKpi = o.status === 'Pending' || o.status === 'Draft';
      } else if (activeKpiFilter === 'active') {
        matchesKpi = o.status === 'Ongoing';
      } else if (activeKpiFilter === 'complete') {
        matchesKpi = o.status === 'Complete';
      }

      return matchesSearch && matchesStatus && matchesProject && matchesClient && matchesPm && matchesPaymentStatus && matchesKpi && matchesSubOrder;
    });
  }, [dateFilteredOrders, debouncedSearchQuery, filterStatus, projectFilterKey, clientFilter, pmFilter, paymentStatusFilter, activeKpiFilter, subOrderFilter]);

  // Sort Logic for All Columns in Sales Tracker Module
  // Pagination with Page Memory
  const [pageSize, setPageSize] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  const sortedOrders = useMemo(() => {
    if (!sortField) return filteredOrders;

    const getVal = (o, field) => {
      const cost = (isAdmin && marginMode === 'supplier') ? (o.supplierCostValue || o.costValue || 0) : (o.costValue || 0);
      const retail = o.value || 0;
      const margin = retail > 0 ? Math.round(((retail - cost) / retail) * 100) : 0;
      const outstandingVal = o.outstanding || 0;

      switch (field) {
        case 'id':
          return (o.id || '').toLowerCase();
        case 'quote_name':
          return (o.quote_name || '').toLowerCase();
        case 'project':
          return (o.projectFullName || o.projectName || '').toLowerCase();
        case 'client':
          return ((o.clientCompany || o.projectClient) || '').toLowerCase();
        case 'pm':
          return (o.projectPm || '').toLowerCase();
        case 'supplier':
          return (o.supplier || '').toLowerCase();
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
        case 'procPct':
          return o.procPct || 0;
        case 'invPct':
          return o.invPct || 0;
        case 'delPct':
          return o.delPct || 0;
        default:
          return '';
      }
    };

    return [...filteredOrders].sort((a, b) => {
      const valA = getVal(a, sortField);
      const valB = getVal(b, sortField);

      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDirection === 'asc' ? valA - valB : valB - valA;
      }
      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredOrders, sortField, sortDirection, marginMode, isAdmin]);

  const totalPages = useMemo(() => {
    if (pageSize === 'All') return 1;
    return Math.max(1, Math.ceil(sortedOrders.length / Number(pageSize)));
  }, [sortedOrders.length, pageSize]);

  // Page memory: safely clamp active page
  const activePage = Math.min(currentPage, totalPages);

  const paginatedOrders = useMemo(() => {
    if (pageSize === 'All') return sortedOrders;
    const size = Number(pageSize);
    const start = (activePage - 1) * size;
    return sortedOrders.slice(start, start + size);
  }, [sortedOrders, activePage, pageSize]);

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

  // Helper: map PM Name to Division
  const mapOrderToDivision = (o) => {
    if (o.division && o.division !== 'Auto-Detect (PM Name)' && o.division !== 'UNALLOCATED / UNASSIGNED') return o.division;
    const name = `${o.pmName || o.projectPm || ''} ${o.oneOneRep || ''} ${o.salesRep || ''}`.trim().toLowerCase();
    const proj = (o.projectName || o.projectFullName || '').trim().toLowerCase();
    if (name.includes('internal') || name.includes('office') || proj.includes('internal') || proj.includes('office') || proj.includes('decorex') || proj.includes('head office')) return 'INTERNAL - Office';
    if (name.includes('ryan') || proj.includes('professional')) return 'MODUS PROFESSIONAL ( Ryan )';
    if (name.includes('thando') || proj.includes('signature')) return 'MODUS SIGNATURE ( Thando )';
    if (name.includes('peer') || name.includes('jon') || name.includes('made') || proj.includes('made')) return 'MADE ( Jon-Peer)';
    if (name.includes('luxe') || proj.includes('luxe')) return 'LUXELINE';
    if (name.includes('dani') || name.includes('daniel')) {
      if (proj.includes('own') || proj.includes('personal')) return 'PROJECTS (Dani own)';
      return 'MODUS PROJECTS ( Dani )';
    }
    if (name.includes('mood') || proj.includes('mood') || proj.includes('store')) return 'MOOD STORES';
    return 'UNALLOCATED / UNASSIGNED';
  };

  // Helper: Calculate deposit % and ex-vat deposit value following OrdersPage business rules
  const getOrderDepositInfo = (o) => {
    const rawVal = Number(o.value) || 0;
    let pct = null;
    if (o.depositPercentage !== undefined && o.depositPercentage !== null && o.depositPercentage !== '') {
      pct = Number(o.depositPercentage);
    } else if (o.deposit_percentage !== undefined && o.deposit_percentage !== null && o.deposit_percentage !== '') {
      pct = Number(o.deposit_percentage);
    }
    if (pct === null || isNaN(pct)) {
      const grossInclVat = rawVal * 1.15;
      pct = (grossInclVat < 10000 && grossInclVat > 0) ? 100 : 70;
    }
    const depositVal = rawVal * (pct / 100);
    return { depositPercent: pct, depositValue: depositVal };
  };

  // All pre-deposit prospective orders (eligible for deposit scheduling & KPI 3)
  const preDepositOrders = useMemo(() => {
    return allOrders.filter(o => {
      // Must be pre-deposit: Draft, or Pending without paid deposit
      const isPreDeposit = (o.status === 'Draft' || !o.status || o.status === 'Pending') && ((Number(o.paid) || 0) === 0 || o.paymentStatus === 'Unpaid');
      return isPreDeposit;
    });
  }, [allOrders]);

  // Filtered pre-deposit orders for the Deposit Pipeline Manager view
  const filteredPipelineOrders = useMemo(() => {
    return preDepositOrders.filter(o => {
      const q = (pipelineSearch || '').trim().toLowerCase();
      if (q) {
        const matchesQ = (o.id || '').toLowerCase().includes(q) ||
          (o.quote_name || '').toLowerCase().includes(q) ||
          (o.projectName || '').toLowerCase().includes(q) ||
          (o.projectClient || '').toLowerCase().includes(q) ||
          (o.projectPm || '').toLowerCase().includes(q);
        if (!matchesQ) return false;
      }
      if (pipelinePmFilter !== 'All' && o.projectPm !== pipelinePmFilter) return false;
      const orderDiv = mapOrderToDivision(o);
      if (pipelineDivFilter !== 'All' && orderDiv !== pipelineDivFilter) return false;
      if (pipelineTbcOnly) {
        const exp = String(o.expected_deposit_month || o.expectedDepositMonth || '').trim();
        if (exp && exp.toUpperCase() !== 'TBC' && exp.toUpperCase() !== 'NONE') return false;
      }
      return true;
    }).sort((a, b) => {
      let valA = a[pipelineSortField] ?? '';
      let valB = b[pipelineSortField] ?? '';
      if (pipelineSortField === 'value') {
        valA = Number(a.value) || 0;
        valB = Number(b.value) || 0;
      } else if (pipelineSortField === 'deposit_value') {
        valA = getOrderDepositInfo(a).depositValue;
        valB = getOrderDepositInfo(b).depositValue;
      } else if (pipelineSortField === 'division') {
        valA = mapOrderToDivision(a);
        valB = mapOrderToDivision(b);
      } else if (pipelineSortField === 'expected_deposit_month') {
        valA = a.expected_deposit_month || a.expectedDepositMonth || 'TBC';
        valB = b.expected_deposit_month || b.expectedDepositMonth || 'TBC';
      }
      if (typeof valA === 'number' && typeof valB === 'number') {
        return pipelineSortDirection === 'asc' ? valA - valB : valB - valA;
      }
      return pipelineSortDirection === 'asc' ? String(valA).localeCompare(String(valB)) : String(valB).localeCompare(String(valA));
    });
  }, [preDepositOrders, pipelineSearch, pipelinePmFilter, pipelineDivFilter, pipelineTbcOnly, pipelineSortField, pipelineSortDirection]);

  const handlePipelineSort = (field) => {
    if (pipelineSortField === field) {
      setPipelineSortDirection(pipelineSortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setPipelineSortField(field);
      setPipelineSortDirection('asc');
    }
  };

  const renderPipelineSortIcon = (field) => {
    if (pipelineSortField !== field) return <ArrowUpDown size={12} style={{ marginLeft: '4px', opacity: 0.5 }} />;
    return pipelineSortDirection === 'asc' 
      ? <ArrowUp size={12} style={{ marginLeft: '4px', color: '#f59e0b' }} />
      : <ArrowDown size={12} style={{ marginLeft: '4px', color: '#f59e0b' }} />;
  };

  // Instant update of an order's expected deposit month with auto-sync to Cloud SQL
  const [pipelineSavingId, setPipelineSavingId] = useState(null);
  const handleUpdateOrderExpectedMonth = async (orderItem, newMonth) => {
    setPipelineSavingId(orderItem.id);
    const targetProjectKey = orderItem.projectKey;
    const proj = projects[targetProjectKey];
    if (!proj) {
      setPipelineSavingId(null);
      return;
    }

    const updatedOrders = (proj.orders || []).map(o => {
      if (o.id === orderItem.id) {
        return {
          ...o,
          expected_deposit_month: newMonth,
          expectedDepositMonth: newMonth
        };
      }
      return o;
    });

    try {
      // 1. Direct targeted Cloud SQL endpoint update
      await fetch(`${API_BASE}/api/orders/${orderItem.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expected_deposit_month: newMonth,
          expectedDepositMonth: newMonth
        })
      });

      // 2. Sync to reactive store context
      await updateProject(targetProjectKey, 'orders', updatedOrders);
    } catch (err) {
      console.error("Failed to update expected deposit month:", err);
    } finally {
      setTimeout(() => setPipelineSavingId(null), 500);
    }
  };

  // Generate rolling 18 month options for dropdown
  const monthPickerOptions = useMemo(() => {
    const opts = ['TBC'];
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth();
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    for (let i = 0; i < 18; i++) {
      const d = new Date(curYear, curMonth + i, 1);
      opts.push(`${monthNames[d.getMonth()]} ${d.getFullYear()}`);
    }
    return opts;
  }, []);

  // Dynamic statistics based on PM Cost vs True Factory Cost (Admin toggle)
  const isSupplierMarginMode = isAdmin && marginMode === 'supplier';
  const totalCostCompany = allOrders.reduce((sum, o) => {
    const c = isSupplierMarginMode ? (o.supplierCostValue || o.costValue || 0) : (o.costValue || 0);
    return sum + c;
  }, 0);
  const totalValueCompany = allOrders.reduce((sum, o) => sum + (o.value || 0), 0);
  const blendedMarginCompany = totalValueCompany > 0 ? Math.round(((totalValueCompany - totalCostCompany) / totalValueCompany) * 100) : 0;
  const lowMarginPoCount = allOrders.filter(o => {
    const cost = isSupplierMarginMode ? (o.supplierCostValue || o.costValue || 0) : (o.costValue || 0);
    const retail = o.value || 0;
    if (retail === 0) return false;
    return ((retail - cost) / retail) * 100 < 39;
  }).length;

  const currentSelectedOrder = useMemo(() => {
    if (!selectedOrderId) return null;
    return allOrders.find(o => String(o.id) === String(selectedOrderId)) || null;
  }, [allOrders, selectedOrderId]);

  const orderCreditNotes = useMemo(() => {
    if (!currentSelectedOrder) return [];
    return (currentSelectedOrder.creditNotes && currentSelectedOrder.creditNotes.length > 0)
      ? currentSelectedOrder.creditNotes
      : (currentSelectedOrder.clientInvoices || []).filter(i => i.is_credit || String(i.id).toUpperCase().startsWith('CN-') || String(i.id).toUpperCase().startsWith('CR-'));
  }, [currentSelectedOrder]);

  const totalCreditVal = useMemo(() => {
    const fromErp = orderCreditNotes.reduce((s, cn) => s + Math.abs(Number(cn.totalValue || cn.value || cn.amount || 0)), 0);
    if (fromErp > 0) return fromErp;
    return activeOrderItems.filter(item => item.is_credit || item.isCredit).reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0), 0) * -1;
  }, [orderCreditNotes, activeOrderItems]);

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
          notes: cn.notes || 'Allocated from Palladium ERP'
        };
      })
    );
  }, [orderCreditNotes, activeOrderItems]);

  const { procPct, invPct, delPct } = useMemo(() => {
    let totalQtyForProc = 0;
    let totalProcQty = 0;
    
    let totalQtyForInv = 0;
    let totalInvQty = 0;
    
    let totalQtyForDel = 0;
    let totalDelQty = 0;

    activeOrderItems.filter(item => !item.is_credit && !item.isCredit).forEach(item => {
      const q = Number(item.qty) || 0;
      const isService = (item.itemType || item.item_type) === 'Service';
      
      const defaults = getItemDefaults(item);
      const invoiced = item.invoiceQty !== undefined ? item.invoiceQty : defaults.invoiceQty || 0;

      const creditedSettledQty = getItemCreditSettledQty(item, orderCreditNotes);
      const effectiveInvoiced = Math.min(q, (Number(invoiced) || 0) + creditedSettledQty);

      if (isService) {
        // Services only impact invoicing
        totalQtyForInv += q;
        totalInvQty += effectiveInvoiced;
        return;
      }

      // Hardware impacts all three
      totalQtyForProc += q;
      totalQtyForInv += q;
      totalQtyForDel += q;

      const received = item.receivedQty !== undefined ? item.receivedQty : defaults.receivedQty || 0;
      const delivered = item.deliveryQty !== undefined ? item.deliveryQty : defaults.deliveryQty || 0;
      const stockStatus = item.stockStatus !== undefined ? item.stockStatus : defaults.stockStatus || '';
      const stockOnHand = item.stockOnHand !== undefined ? item.stockOnHand : defaults.stockOnHand || 0;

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

    return { procPct, invPct, delPct };
  }, [activeOrderItems, orderCreditNotes]);

  // Open the spreadsheet workspace
  const handleOpenWorkspace = (order) => {
    React.startTransition(() => {
      setSelectedOrderId(order.id);
    setSelectedProjectKey(order.projectKey);
    setSelectedLedgerItemIds(new Set());
    // Dynamically calculate delivery properties from deliveryHistory on load to prevent overwrite
    const loadedItems = (order.itemsList || []).map(item => getItemDefaults(item));
    setActiveOrderItems(loadedItems);
    setOrderDiscount(order.discount || 0);
    setSupplier(order.supplier);
    setQuoteName(order.quote_name || 'General Spec');
    setOrderStatus(order.status);
    setOrderEta(order.eta || '—');

    const rawPayments = order.payments;
    let parsedPayments = [];
    if (typeof rawPayments === 'string') {
      try { parsedPayments = JSON.parse(rawPayments); } catch (_) { parsedPayments = []; }
    } else if (Array.isArray(rawPayments)) {
      parsedPayments = rawPayments;
    }
    setOrderPayments(parsedPayments);

    const orderIdToFetch = order.id || order.poNumber || order.po_number;
    if (orderIdToFetch) {
      fetch(`${API_BASE}/api/payments/order/${encodeURIComponent(orderIdToFetch)}`)
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data && data.payments) {
            setOrderPayments(data.payments);
          }
        })
        .catch(() => {});
    }

    setWorkspaceSubTab('boq');

    const orderDateStr = order.orderDate || new Date().toISOString().split('T')[0];
    const orderDateObj = new Date(orderDateStr);
    const startYr = (!isNaN(orderDateObj.getTime()) && orderDateObj.getMonth() >= 2) ? orderDateObj.getFullYear() : (orderDateObj.getFullYear() - 1);
    setGridFinYearStart(startYr);
    setGridSubTab('receiving');

    // Load living ledger historical documents list
    setOrderDocumentsHistory(order.documents || []);
    setSelectedViewingDocument(null);

    // Initialize Active Scratchpad Action Quantities and price overrides map
    const initialQtys = {};
    const initialPriceOverrides = {};
    (order.itemsList || []).forEach(item => {
      // Calculate already delivered count to default action quantity to remaining
      const deliveredCount = (order.documents || [])
        .filter(d => d.type === 'delivery')
        .reduce((sum, doc) => {
          const docItem = (doc.items || []).find(di => di.id === item.id);
          return sum + (docItem ? (Number(docItem.qtyAction) || 0) : 0);
        }, 0);
      initialQtys[item.id] = Math.max(0, (Number(item.qty) || 0) - deliveredCount);
      initialPriceOverrides[item.id] = Number(item.unitRetail) || 0;
    });
    setActionQuantities(initialQtys);
    setPriceOverrides(initialPriceOverrides);

    // Retrieve linked project & contact info for automatic defaults
    const proj = projects[order.projectKey] || {};
    const contact = (contacts || []).find(c => c.name === proj.client || c.company === proj.client) || {};

    // Auto-populate or read existing order-adjusted properties
    setClientCompany(order.clientCompany !== undefined ? order.clientCompany : (contact.company || proj.client || ''));
    setClientContact(order.clientContact !== undefined ? order.clientContact : (contact.name || proj.client || ''));
    setClientPhone(order.clientPhone !== undefined ? order.clientPhone : (contact.phone || ''));
    setClientEmail(order.clientEmail !== undefined ? order.clientEmail : (contact.email || ''));

    setProjectFullName(order.projectFullName !== undefined ? order.projectFullName : (proj.name || ''));
    setProjectTier(order.projectTier !== undefined ? order.projectTier : (proj.offering || 'Signature'));
    setProjectSize(order.projectSize !== undefined ? order.projectSize : (proj.sqm || '—'));
    
    setElectrician(order.electrician || 'TBD Electrician');
    setElectricianPhone(order.electricianPhone || '—');
    setContractor(order.contractor || 'TBD Contractor');
    setContractorPhone(order.contractorPhone || '—');
    setInteriorDesigner(order.interiorDesigner || 'TBD Designer');
    setInteriorDesignerPhone(order.interiorDesignerPhone || '—');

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

    const formattedToday = new Date().toISOString().split('T')[0]; // "yyyy-mm-dd"
    setOrderDate(toInputDate(order.orderDate || formattedToday));
    setExpectedDepositMonth(order.expected_deposit_month || order.expectedDepositMonth || 'TBC');

    setQuotationSentDate(toInputDate(order.quotationSentDate || order.orderDate || formattedToday));
    setProjectClass(order.projectClass || proj.name || 'Singita');
    setFileSource(order.fileSource || (proj.name ? `${proj.name} - Spec` : 'Singita - 02 Bed Guest Unit'));
    setPfNumber(order.pfNumber || `PF-00${proj.key === 'upper' ? '931' : '542'} - SO0000${order.id.slice(-2)}`);
    setPfDate(toInputDate(order.pfDate || order.orderDate || formattedToday));

    setDepositInvoiceSent(order.depositInvoiceSent || 'No');
    setPfInvoiceSentDate(toInputDate(order.pfInvoiceSentDate || ''));
    setCommissionValue(order.commissionValue || 0);
    setDepositPaymentDate(toInputDate(order.depositPaymentDate || ''));
    setBalancePaymentDate(toInputDate(order.balancePaymentDate || ''));
    setOngoingTime(order.ongoingTime || '');
    setLatestStatementSentDate(toInputDate(order.latestStatementSentDate || ''));
    setProgressPaymentDateSent(toInputDate(order.progressPaymentDateSent || ''));
    setPaymentResponse(order.paymentResponse || '');
    setOrderVatRate(order.vatRate !== undefined ? order.vatRate : 15);
    const tempActiveItems = order.itemsList || [];
    const tempDiscount = order.discount || 0;
    const tempVatRate = order.vatRate !== undefined ? order.vatRate : 15;
    const tempTotalRetail = tempActiveItems.reduce((sum, item) => sum + ((Number(item.qty) || 0) * (Number(item.unitRetail) || 0)), 0);
    const tempDiscountedRetail = Math.max(0, tempTotalRetail * (1 - (Number(tempDiscount) || 0) / 100));
    const tempCalculatedVat = tempDiscountedRetail * (Number(tempVatRate) / 100);
    const tempTotalPriceInclVat = tempDiscountedRetail + tempCalculatedVat;

    setDepositValue(order.depositValue !== undefined ? order.depositValue : (tempTotalPriceInclVat * 0.7));
    setBalanceValue(order.balanceValue !== undefined ? order.balanceValue : (tempTotalPriceInclVat * 0.3));

    setDeliveryAddress(order.deliveryAddress || proj.deliveryAddress || '7 RAVENSCRAIG ROAD, WOODSTOCK, CAPE TOWN, 7941');
    setBillingDetails(order.billingDetails || proj.billingDetails || 'TEST TSTETESSETSETEESTSETEST\nTEST TSTETESSETSETEESTSETEST');
    });
  };

  const handleApplyBulkValue = () => {
    if (!bulkField) return;
    setActiveOrderItems(prev => prev.map(item => {
      let val = bulkValue;
      if (bulkField === 'poQtyOrdered' || bulkField === 'receivedQty' || bulkField === 'invoiceQty' || bulkField === 'deliveryQty') {
        val = Math.max(0, parseInt(bulkValue) || 0);
      } else if (bulkField === 'invoiceValue') {
        val = Math.max(0, parseFloat(bulkValue) || 0);
      }
      return {
        ...item,
        [bulkField]: val
      };
    }));
    alert(`Bulk Applied: Set all items' "${bulkField}" field to "${bulkValue}".`);
  };

  const handleCopyFirstRowBulk = () => {
    if (!bulkField || activeOrderItems.length === 0) return;
    const firstItem = activeOrderItems[0];
    const defaults = getItemDefaults(firstItem);
    let val = firstItem[bulkField];
    if (val === undefined) {
      val = defaults[bulkField];
    }
    setActiveOrderItems(prev => prev.map((item, idx) => {
      if (idx === 0) return item;
      return {
        ...item,
        [bulkField]: val
      };
    }));
    alert(`Fill Down: Duplicated first row's "${bulkField}" value to all other rows.`);
  };

  // Legacy Baseline Handlers (Instant In-Memory Balancing in Sales Tracker)
  const handleApplyLegacyBaseline = (scope = 'ALL') => {
    if (selectedLedgerItemIds.size === 0) {
      alert("Please select at least one item using the checkboxes on the left.");
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const userTag = user?.email || user?.name || 'Sales Tracker User';
    const targetIdSet = selectedLedgerItemIds;

    setActiveOrderItems(prevItems => {
      return prevItems.map(rawItem => {
        if (!targetIdSet.has(rawItem.id)) {
          return rawItem;
        }

        const item = { ...rawItem };
        const reqQty = Number(item.qty) || 0;
        if (reqQty <= 0) return item;

        const stStatus = String(item.stockStatus || item.stock_status || '').trim();
        const stOnHand = Number(item.stockOnHand !== undefined ? item.stockOnHand : (item.stock_on_hand || 0));

        // 1. PO Scope
        if (scope === 'ALL' || scope === 'PO' || scope === 'PROC') {
          let neededPo = 0;
          if (stStatus === 'All Stock on Hand') {
            neededPo = 0;
          } else if (stStatus === 'Partial Stock on Hand') {
            neededPo = Math.max(0, reqQty - stOnHand - (Number(item.poQtyOrdered ?? item.po_qty_ordered) || 0));
          } else {
            neededPo = Math.max(0, reqQty - (Number(item.poQtyOrdered ?? item.po_qty_ordered) || 0));
          }

          let pHist = Array.isArray(item.purchaseHistory) ? [...item.purchaseHistory] : 
                      Array.isArray(item.purchase_history) ? [...item.purchase_history] : [];
          pHist = pHist.filter(h => String(h?.ref || h?.id || '').trim() !== '[LEGACY]');

          if (neededPo > 0) {
            pHist.push({
              id: '[LEGACY]',
              ref: '[LEGACY]',
              qty: neededPo,
              cost: Number(item.unitCost || item.unit_cost || 0),
              supplier: item.poSupplier || item.supplier || 'Legacy',
              date: item.poDate || item.po_date || todayStr,
              by: userTag,
              type: 'PO'
            });
          }

          item.purchaseHistory = pHist;
          item.purchase_history = pHist;
          item.poQtyOrdered = pHist.reduce((s, h) => s + (Number(h.qty) || 0), 0);
          item.po_qty_ordered = item.poQtyOrdered;
          const poRefs = Array.from(new Set(pHist.map(h => String(h.ref || '').trim()).filter(Boolean)));
          item.poRef = poRefs.join('; ');
          item.po_ref = item.poRef;
        }

        // 2. GRN Scope
        if (scope === 'ALL' || scope === 'GRN' || scope === 'PROC') {
          const neededGrn = Math.max(0, reqQty - (Number(item.receivedQty ?? item.received_qty) || 0));
          let rHist = Array.isArray(item.receivingHistory) ? [...item.receivingHistory] : 
                      Array.isArray(item.receiving_history) ? [...item.receiving_history] : [];
          rHist = rHist.filter(h => String(h?.ref || h?.id || '').trim() !== '[LEGACY]');

          if (neededGrn > 0) {
            rHist.push({
              id: '[LEGACY]',
              ref: '[LEGACY]',
              qty: neededGrn,
              date: item.receivedDate || item.received_date || todayStr,
              by: userTag,
              type: 'GRN'
            });
          }

          item.receivingHistory = rHist;
          item.receiving_history = rHist;
          item.receivedQty = rHist.reduce((s, h) => s + (Number(h.qty) || 0), 0);
          item.received_qty = item.receivedQty;
          const recRefs = Array.from(new Set(rHist.map(h => String(h.ref || '').trim()).filter(Boolean)));
          item.receivedRef = recRefs.join('; ');
          item.received_ref = item.receivedRef;
        }

        // 3. Invoice Scope
        if (scope === 'ALL' || scope === 'INVOICE') {
          const neededInv = Math.max(0, reqQty - (Number(item.invoiceQty ?? item.invoice_qty) || 0));
          let iHist = Array.isArray(item.invoiceHistory) ? [...item.invoiceHistory] : 
                      Array.isArray(item.invoice_history) ? [...item.invoice_history] : [];
          iHist = iHist.filter(h => String(h?.ref || h?.id || '').trim() !== '[LEGACY]');

          const unitRet = Number(item.unitRetail || item.unit_retail || 0);
          if (neededInv > 0) {
            iHist.push({
              id: '[LEGACY]',
              ref: '[LEGACY]',
              qty: neededInv,
              unitPrice: unitRet,
              total: Math.round(neededInv * unitRet * 100) / 100,
              date: item.invoiceDate || item.invoice_date || todayStr,
              by: userTag,
              type: 'Invoice'
            });
          }

          item.invoiceHistory = iHist;
          item.invoice_history = iHist;
          item.invoiceQty = iHist.reduce((s, h) => s + (Number(h.qty) || 0), 0);
          item.invoice_qty = item.invoiceQty;
          item.invoiceValue = Math.round(iHist.reduce((s, h) => s + (Number(h.total) || (Number(h.qty || 0) * Number(h.unitPrice || 0))), 0) * 100) / 100;
          item.invoice_value = item.invoiceValue;
          const invRefs = Array.from(new Set(iHist.map(h => String(h.ref || '').trim()).filter(Boolean)));
          item.invoiceRef = invRefs.join('; ');
          item.invoice_ref = item.invoiceRef;
        }

        return item;
      });
    });

    setSelectedLedgerItemIds(new Set());
  };

  const handleClearLegacyBaseline = () => {
    if (selectedLedgerItemIds.size === 0) {
      alert("Please select at least one item using the checkboxes on the left.");
      return;
    }

    const targetIdSet = selectedLedgerItemIds;

    setActiveOrderItems(prevItems => {
      return prevItems.map(rawItem => {
        if (!targetIdSet.has(rawItem.id)) {
          return rawItem;
        }

        const item = { ...rawItem };

        // Clear PO Legacy
        let pHist = Array.isArray(item.purchaseHistory) ? [...item.purchaseHistory] : 
                    Array.isArray(item.purchase_history) ? [...item.purchase_history] : [];
        pHist = pHist.filter(h => String(h?.ref || h?.id || '').trim() !== '[LEGACY]');
        item.purchaseHistory = pHist;
        item.purchase_history = pHist;
        item.poQtyOrdered = pHist.reduce((s, h) => s + (Number(h.qty) || 0), 0);
        item.po_qty_ordered = item.poQtyOrdered;
        const poRefs = Array.from(new Set(pHist.map(h => String(h.ref || '').trim()).filter(Boolean)));
        item.poRef = poRefs.join('; ');
        item.po_ref = item.poRef;

        // Clear GRN Legacy
        let rHist = Array.isArray(item.receivingHistory) ? [...item.receivingHistory] : 
                    Array.isArray(item.receiving_history) ? [...item.receiving_history] : [];
        rHist = rHist.filter(h => String(h?.ref || h?.id || '').trim() !== '[LEGACY]');
        item.receivingHistory = rHist;
        item.receiving_history = rHist;
        item.receivedQty = rHist.reduce((s, h) => s + (Number(h.qty) || 0), 0);
        item.received_qty = item.receivedQty;
        const recRefs = Array.from(new Set(rHist.map(h => String(h.ref || '').trim()).filter(Boolean)));
        item.receivedRef = recRefs.join('; ');
        item.received_ref = item.receivedRef;

        // Clear Invoice Legacy
        let iHist = Array.isArray(item.invoiceHistory) ? [...item.invoiceHistory] : 
                    Array.isArray(item.invoice_history) ? [...item.invoice_history] : [];
        iHist = iHist.filter(h => String(h?.ref || h?.id || '').trim() !== '[LEGACY]');
        item.invoiceHistory = iHist;
        item.invoice_history = iHist;
        item.invoiceQty = iHist.reduce((s, h) => s + (Number(h.qty) || 0), 0);
        item.invoice_qty = item.invoiceQty;
        item.invoiceValue = Math.round(iHist.reduce((s, h) => s + (Number(h.total) || (Number(h.qty || 0) * Number(h.unitPrice || 0))), 0) * 100) / 100;
        item.invoice_value = item.invoiceValue;
        const invRefs = Array.from(new Set(iHist.map(h => String(h.ref || '').trim()).filter(Boolean)));
        item.invoiceRef = invRefs.join('; ');
        item.invoice_ref = item.invoiceRef;

        return item;
      });
    });

    setSelectedLedgerItemIds(new Set());
  };

  // Cell modification in the spreadsheet workspace
  const handleUpdateSpreadsheetCell = (itemOrItemIds, field, val) => {
    const itemIds = Array.isArray(itemOrItemIds) ? itemOrItemIds : [itemOrItemIds];
    const qtyFields = ['poQtyOrdered', 'receivedQty', 'invoiceQty', 'deliveryQty'];
    
    if (qtyFields.includes(field)) {
      // Distribute sequentially!
      const totalQty = Math.max(0, parseInt(val) || 0);
      setActiveOrderItems(prev => {
        let remaining = totalQty;
        return prev.map(item => {
          if (itemIds.includes(item.id)) {
            // Locking rule: All Stock on Hand -> poQtyOrdered & receivedQty must be 0
            if (item.stockStatus === 'All Stock on Hand' && (field === 'poQtyOrdered' || field === 'receivedQty')) {
              return {
                ...item,
                [field]: 0
              };
            }

            let maxForItem = item.qty || 0;
            // Clamping rule: Partial Stock on Hand -> receivedQty cannot exceed poQtyOrdered
            if (item.stockStatus === 'Partial Stock on Hand' && field === 'receivedQty') {
              maxForItem = item.poQtyOrdered || 0;
            }

            const allocated = Math.min(maxForItem, remaining);
            remaining -= allocated;
            
            const extraFields = {};
            if (field === 'invoiceQty') {
              extraFields.invoiceValue = allocated * (item.unitRetail || 0);
            }

            // Clamping rule: Partial Stock on Hand -> if we reduce poQtyOrdered below receivedQty, receivedQty must clamp down
            if (item.stockStatus === 'Partial Stock on Hand' && field === 'poQtyOrdered') {
              if ((item.receivedQty || 0) > allocated) {
                extraFields.receivedQty = allocated;
              }
            }

            return {
              ...item,
              [field]: allocated,
              ...extraFields
            };
          }
          return item;
        });
      });
    } else {
      // Set all items with itemIds to the same value
      setActiveOrderItems(prev => prev.map(item => {
        if (itemIds.includes(item.id)) {
          // Locking rule: All Stock on Hand -> no date ordered, ETA, received date
          if (item.stockStatus === 'All Stock on Hand' && (field === 'poDate' || field === 'poEta' || field === 'receivedDate')) {
            return item; // Do not update
          }

          const updated = { ...item };
          let parsedVal = val;
          if (field === 'qty') parsedVal = Math.max(0, parseInt(val) || 0);
          if (field === 'unitCost') parsedVal = Math.max(0, parseFloat(val) || 0);
          if (field === 'unitTrade') parsedVal = Math.max(0, parseFloat(val) || 0);
          if (field === 'unitRetail') parsedVal = Math.max(0, parseFloat(val) || 0);
          updated[field] = parsedVal;
          return updated;
        }
        return item;
      }));
    }
  };


  // Handle stock status selection and enforce lock clearing rules
  const handleStockStatusChange = (itemOrItemIds, statusVal) => {
    const itemIds = Array.isArray(itemOrItemIds) ? itemOrItemIds : [itemOrItemIds];
    setActiveOrderItems(prev => prev.map(item => {
      if (itemIds.includes(item.id)) {
        const updated = {
          ...item,
          stockStatus: statusVal
        };

        if (statusVal === 'All Stock on Hand') {
          // Locked and cleared values
          updated.poDate = '';
          updated.poQtyOrdered = 0;
          updated.poEta = '';
          updated.receivedQty = 0;
          updated.receivedDate = '';
          updated.poRef = 'Stock on Hand';
          updated.poSupplier = 'Warehouse Inventory';
          updated.stockOnHand = item.qty || 0;
        } else if (statusVal === 'Partial Stock on Hand') {
          // Ensure receivedQty does not exceed poQtyOrdered on transition
          if ((updated.receivedQty || 0) > (updated.poQtyOrdered || 0)) {
            updated.receivedQty = updated.poQtyOrdered || 0;
          }
        }
        return updated;
      }
      return item;
    }));
  };

  const handleDeleteWaybill = async (groupedItem, waybillRef, waybillDate) => {
    if (!(await window.otoConfirm(`Are you sure you want to remove waybill "${waybillRef}"?`))) return;
    
    setActiveOrderItems(prev => {
      return prev.map(item => {
        if (groupedItem.itemIds.includes(item.id)) {
          const history = Array.isArray(item.deliveryHistory) ? item.deliveryHistory : [];
          const updatedHistory = history.filter(dh => !(dh.ref === waybillRef && dh.date === waybillDate));
          const newDeliveryQty = updatedHistory.reduce((sum, dh) => sum + (dh.qty || 0), 0);
          const latestDate = updatedHistory.map(dh => dh.date).filter(Boolean).reduce((latest, current) => current > latest ? current : latest, '');
          
          return {
            ...item,
            deliveryHistory: updatedHistory,
            deliveryQty: newDeliveryQty,
            deliveryDate: latestDate,
            deliveryStatus: newDeliveryQty >= item.qty ? 'Delivered' : newDeliveryQty > 0 ? 'Partial' : 'Pending'
          };
        }
        return item;
      });
    });
    
    setWaybillHistoryModalItem(prev => {
      if (!prev) return null;
      const updatedHistory = prev.deliveryHistory.filter(dh => !(dh.ref === waybillRef && dh.date === waybillDate));
      const newDeliveryQty = updatedHistory.reduce((sum, dh) => sum + (dh.qty || 0), 0);
      const latestDate = updatedHistory.map(dh => dh.date).filter(Boolean).reduce((latest, current) => current > latest ? current : latest, '');
      return {
        ...prev,
        deliveryHistory: updatedHistory,
        deliveryQty: newDeliveryQty,
        deliveryDate: latestDate,
        deliveryStatus: newDeliveryQty >= prev.qty ? 'Delivered' : newDeliveryQty > 0 ? 'Partial' : 'Pending'
      };
    });
  };


  // Populate row fields based on selected product from catalog
  const handleItemCodeChange = (itemId, newCode) => {
    const catalogItem = PRODUCT_CATALOG.find(p => p.code === newCode);
    if (catalogItem) {
      setActiveOrderItems(prev => prev.map(item => {
        if (item.id === itemId) {
          return {
            ...item,
            code: catalogItem.code,
            description: catalogItem.description,
            brand: catalogItem.brand,
            dimming: catalogItem.dimming,
            unitCost: catalogItem.unitCost,
            unitRetail: catalogItem.unitRetail
          };
        }
        return item;
      }));
    }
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

  // Add a new row to the active spreadsheet
  const handleAddSpreadsheetRow = () => {
    const newId = 'I-' + Date.now();
    const newRow = {
      id: newId,
      qty: 1,
      type: 'NEW',
      code: '',
      description: 'New custom fixture description',
      floor: 'Ground',
      area: 'TBD Area',
      dimming: 'Non-dim',
      brand: 'Delta Light',
      supplier: orderSupplier,
      unitCost: 100,
      unitTrade: 130,
      unitRetail: 150,
      selection: 'Selection',
      stockStatus: 'Ordered'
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

  // Save the spreadsheet and update the global store context
  const handleSaveOrderSpreadsheet = () => {
    const proj = projects[selectedProjectKey];
    if (!proj) return;

    // Calculate aggregated order totals from items list
    const totalCostTotal = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitCost) || 0)), 0);
    const totalRetailTotal = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitRetail) || 0)), 0);
    const discountedValue = Math.max(0, totalRetailTotal * (1 - (Number(orderDiscount) || 0) / 100));
    const itemsCount = activeOrderItems.reduce((s, item) => s + (Number(item.qty) || 0), 0);
    const totalPriceInclVat = discountedValue * (1 + (Number(orderVatRate) / 100));
    const balanceOutstanding = Math.max(0, totalPriceInclVat - Number(orderPaidAmount));
    const depVal = totalPriceInclVat * 0.7;
    const balVal = totalPriceInclVat * 0.3;

    const updatedOrders = (proj.orders || []).map(o => {
      if (o.id === selectedOrderId) {
        return {
          ...o,
          supplier: orderSupplier,
          status: orderStatus,
          eta: orderEta,
          items: itemsCount,
          value: roundCents(discountedValue),
          costValue: roundCents(totalCostTotal),
          discount: Number(orderDiscount) || 0,
          paid: Number(orderPaidAmount) || 0,
          outstanding: roundCents(balanceOutstanding),
          itemsList: activeOrderItems,
          // Save order-specific adjusted metadata fields
          clientCompany,
          clientContact,
          clientPhone,
          clientEmail,
          projectFullName,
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
          expected_deposit_month: expectedDepositMonth,
          quotationSentDate,
          projectClass,
          fileSource,
          pfNumber,
          pfDate,
          depositInvoiceSent,
          pfInvoiceSentDate,
          commissionValue,
          depositPaymentDate,
          balancePaymentDate,
          ongoingTime,
          latestStatementSentDate,
          progressPaymentDateSent,
          dateCompleted,
          paymentResponse,
          vatRate: orderVatRate,
          depositValue: depVal,
          balanceValue: balVal,
          depositPercent: 70,
          balancePercent: 30,
          payments: orderPayments,
          documents: orderDocumentsHistory
        };
      }
      return o;
    });


    // Save back to dynamic project state
    updateProject(selectedProjectKey, 'orders', updatedOrders);

    // Calculate global margins for the project
    const designTotal = (proj.designFees || []).reduce((s, f) => s + (f.feeValue || 0), 0);
    const orderTotal = updatedOrders.reduce((s, o) => s + (o.value || 0), 0);
    const contractTotal = designTotal + orderTotal;
    
    const designMarginValue = (proj.designFees || []).reduce((s, f) => s + ((f.feeValue || 0) * ((f.margin || 20) / 100)), 0);
    const orderMarginValue = updatedOrders.reduce((s, o) => s + ((o.value || 0) - (o.costValue || 0)), 0);
    const totalProfit = designMarginValue + orderMarginValue;
    const blendedMargin = contractTotal > 0 ? Math.round((totalProfit / contractTotal) * 100) : 18;

    updateProject(selectedProjectKey, 'actualMargin', blendedMargin);

    // PERSIST DIRECTLY TO CLOUD SQL (Items batch & Order metadata)
    (async () => {
      try {
        const itemsPayload = activeOrderItems.map((item, idx) => ({
          id: String(item.id),
          qty: Math.round(Number(item.qty) || 0),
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
          stock_on_hand: Math.round(Number(item.stockOnHand !== undefined ? item.stockOnHand : (item.stock_on_hand || 0))),
          stock_available: Number(item.stock_available ?? item.stockAvailable ?? 0),
          is_credit: !!(item.isCredit || item.is_credit),
          item_type: item.itemType || item.item_type || "Hardware",
          sort_order: roundCents(Number(item.sortOrder !== undefined ? item.sortOrder : (item.sort_order !== undefined ? item.sort_order : idx)) || 0)
        }));

        const batchRes = await fetch(`${API_BASE}/api/orders/${selectedOrderId}/items/batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(itemsPayload)
        });

        if (!batchRes.ok) {
          console.error("Batch upsert returned non-ok status:", batchRes.status);
        }

        // Also persist order header updates to database
        const targetOrder = updatedOrders.find(o => o.id === selectedOrderId);
        if (targetOrder) {
          await fetch(`${API_BASE}/api/orders/${selectedOrderId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              status: targetOrder.status,
              eta: targetOrder.eta,
              supplier: targetOrder.supplier,
              discount: targetOrder.discount,
              vat_percentage: targetOrder.vatRate,
              clientCompany: targetOrder.clientCompany,
              clientContact: targetOrder.clientContact,
              clientPhone: targetOrder.clientPhone,
              clientEmail: targetOrder.clientEmail,
              projectFullName: targetOrder.projectFullName,
              projectTier: targetOrder.projectTier,
              projectSize: targetOrder.projectSize,
              electrician: targetOrder.electrician,
              electricianPhone: targetOrder.electricianPhone,
              contractor: targetOrder.contractor,
              contractorPhone: targetOrder.contractorPhone,
              interiorDesigner: targetOrder.interiorDesigner,
              interiorDesignerPhone: targetOrder.interiorDesignerPhone,
              oneOneRep: targetOrder.oneOneRep,
              pmName: targetOrder.pmName,
              pmPhone: targetOrder.pmPhone,
              pmEmail: targetOrder.pmEmail,
              deliveryAddress: targetOrder.deliveryAddress,
              billingDetails: targetOrder.billingDetails,
              orderDate: targetOrder.orderDate,
              quotationSentDate: targetOrder.quotationSentDate,
              projectClass: targetOrder.projectClass,
              fileSource: targetOrder.fileSource,
              pfNumber: targetOrder.pfNumber,
              pfDate: targetOrder.pfDate,
              depositInvoiceSent: targetOrder.depositInvoiceSent,
              pfInvoiceSentDate: targetOrder.pfInvoiceSentDate,
              commissionValue: targetOrder.commissionValue,
              depositPaymentDate: targetOrder.depositPaymentDate,
              balancePaymentDate: targetOrder.balancePaymentDate,
              ongoingTime: targetOrder.ongoingTime,
              latestStatementSentDate: targetOrder.latestStatementSentDate,
              progressPaymentDateSent: targetOrder.progressPaymentDateSent,
              dateCompleted: targetOrder.dateCompleted,
              paymentResponse: targetOrder.paymentResponse
            })
          });
        }

        if (refreshProjects) {
          await refreshProjects();
        }
      } catch (saveErr) {
        console.error("Error persisting Sales Tracker spreadsheet to Cloud SQL:", saveErr);
      }
    })();

    alert(`Quotation Workspace Brain Synced & Saved to Cloud SQL!\n- Billed Value: R ${formatNum2(discountedValue)}\n- Total Cost: R ${formatNum2(totalCostTotal)}\n- Recalculated dynamic project blended margins to ${blendedMargin}%.`);
    setSelectedOrderId(null);
  };

  // EXPORT SUMMARY ROWS FOR PALLADIUM SALES ORDER ITEM IMPORT (EXACTLY AS SHOWN IN SALES TRACKER)
  const handleExportPalladiumOrder = () => {
    if (!groupedItems || groupedItems.length === 0) {
      alert('No summarized items in this order to export.');
      return;
    }

    // Export the exact summarized rows as displayed in the Sales Tracker table (excluding credit items and 0 qty)
    const validSummaryItems = groupedItems.filter(item => !item.is_credit && !item.isCredit && (Number(item.qty) || 0) > 0);
    if (validSummaryItems.length === 0) {
      alert('No valid summarized items with quantity found to export.');
      return;
    }

    // Format strictly for Palladium Item Import: Column A = Number, Column B = Quantity
    // Prefer Supplier Item Code (item.code), then 1:1 Code (item.oneOneCode)
    const rows = validSummaryItems.map(item => ({
      Number: (item.code || item.oneOneCode || 'ITEM').trim(),
      Quantity: Math.round(Number(item.qty) || 0)
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');

    worksheet['!cols'] = [{ wch: 25 }, { wch: 15 }];

    const safeQuote = (quoteName || selectedOrderId || 'Order').replace(/[^a-zA-Z0-9_-]/g, '_');
    XLSX.writeFile(workbook, `Palladium_SO_Summary_${safeQuote}_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleBulkExcelExport = () => {
    if (selectedOrders.length === 0) {
      alert("Please select at least one order to export.");
      return;
    }

    const rows = [];
    selectedOrders.forEach(key => {
      const [projKey, orderId] = key.split('_');
      const proj = projects[projKey];
      if (!proj) return;
      const order = (proj.orders || []).find(o => o.id === orderId);
      if (!order) return;

      const items = order.itemsList || [];
      items.forEach(item => {
        const defaults = item.purchaseHistory?.length ? {
          purchaseHistory: item.purchaseHistory,
          receivingHistory: item.receivingHistory || [],
          deliveryHistory: item.deliveryHistory || [],
          invoiceHistory: item.invoiceHistory || []
        } : {};

        const pHist = item.purchaseHistory || defaults.purchaseHistory || [];
        const rHist = item.receivingHistory || defaults.receivingHistory || [];
        const dHist = item.deliveryHistory || defaults.deliveryHistory || [];
        const iHist = item.invoiceHistory || defaults.invoiceHistory || [];

        rows.push({
          "Order ID": order.id,
          "Quote Name": order.quote_name || "—",
          "Retail Value Ex VAT": Number(order.value) || 0,
          "Qty (Ordered)": item.qty || 0,
          "Item ID": item.id,

          "Item Code": item.code || "—",
          "Description": item.description || "—",
          "Stock Status": item.stockStatus !== undefined ? item.stockStatus : (item.stock_status || "—"),
          "Stock on Hand": item.stockOnHand !== undefined ? item.stockOnHand : (item.stock_on_hand || 0),
          "PO Reference": pHist.map(h => h.ref).join(', ') || "",
          "Supplier": pHist.map(h => h.supplier || item.supplier).join(', ') || item.supplier || "",
          "Date Ordered": pHist.map(h => h.date).join(', ') || "",
          "Qty Ordered (PO)": pHist.reduce((s, h) => s + (Number(h.qty) || 0), 0) || 0,
          "Delivery ETA": pHist.map(h => h.eta).join(', ') || "",
          "Qty REC": rHist.reduce((s, h) => s + (Number(h.qty) || 0), 0) || 0,
          "GRN Reference": rHist.map(h => h.ref).join(', ') || "",
          "Date REC": rHist.map(h => h.date).join(', ') || "",
          "Qty INV": iHist.reduce((s, h) => s + (Number(h.qty) || 0), 0) || 0,
          "Invoice Reference": iHist.map(h => h.ref).join(', ') || "",
          "Date INV": iHist.map(h => h.date).join(', ') || "",
          "Qty DEL": dHist.reduce((s, h) => s + (Number(h.qty) || 0), 0) || 0,
          "Date DEL": dHist.map(h => h.date).join(', ') || "",
          "Delivery Comments": item.deliveryComments || ""
        });
      });
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Selected Ledger Items");
    
    // Auto-fit column widths
    const maxCols = rows.length > 0 ? Object.keys(rows[0]).length : 10;
    const wscols = [];
    for (let i = 0; i < maxCols; i++) {
      wscols.push({ wch: 18 });
    }
    worksheet['!cols'] = wscols;

    XLSX.writeFile(workbook, `Bulk_Ledger_Export_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleGenerateReconciliationTemplate = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const parseExcelDate = (val) => {
      if (!val) return "";
      if (val instanceof Date && !isNaN(val.getTime())) {
        return val.toISOString().split('T')[0];
      }
      if (!isNaN(val)) {
        const valStr = String(val).trim();
        if (valStr.length === 8 && /^\d{8}$/.test(valStr)) {
          const d = valStr.substring(0, 2);
          const m = valStr.substring(2, 4);
          const y = valStr.substring(4, 8);
          return `${y}-${m}-${d}`;
        }
        const dateNum = Number(val);
        const dateObj = new Date((dateNum - 25569) * 86400 * 1000);
        if (!isNaN(dateObj.getTime())) {
          return dateObj.toISOString().split('T')[0];
        }
      }
      const str = String(val).trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
      const parts = str.split(/[-/]/);
      if (parts.length === 3) {
        if (parts[0].length === 4) {
          const y = parts[0];
          const m = parts[1].padStart(2, '0');
          const d = parts[2].padStart(2, '0');
          return `${y}-${m}-${d}`;
        } else {
          const d = parts[0].padStart(2, '0');
          const m = parts[1].padStart(2, '0');
          const y = parts[2];
          return `${y}-${m}-${d}`;
        }
      }
      const parsed = new Date(str);
      return !isNaN(parsed.getTime()) ? parsed.toISOString().split('T')[0] : str;
    };

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target.result;
        const workbook = XLSX.read(data, { type: 'binary', cellDates: true });
        
        let foundTemplate = false;
        const targetSheets = [];
        workbook.SheetNames.forEach(name => {
          if (name.trim().toLowerCase() === 'template') {
            foundTemplate = true;
            return;
          }
          if (foundTemplate) {
            targetSheets.push(name);
          }
        });

        if (targetSheets.length === 0) {
          alert("No order/project tabs found after the 'Template' sheet.");
          return;
        }

        const flatRows = [];

        targetSheets.forEach(sheetName => {
          const sheet = workbook.Sheets[sheetName];
          if (!sheet) return;

          // Extract single header metadata values
          const getVal = (cellRef) => (sheet[cellRef] ? String(sheet[cellRef].v || '').trim() : '');
          
          const clientCompany = getVal('D2');
          const orderName = getVal('D3') || sheetName;
          const projectF5 = getVal('F5') || 'General Project';
          const deliveryAddress = getVal('D6');
          const salesRep = getVal('F1');
          const orderStatusG98 = getVal('G98');
          
          // Generate an Order Reference code
          const safeOrderRef = orderName.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();

          // We will parse rows 9 to 89
          for (let r = 9; r <= 89; r++) {
            const getRowVal = (col) => {
              const cell = sheet[`${col}${r}`];
              return cell ? cell.v : undefined;
            };

            const qty = Number(getRowVal('B'));
            if (isNaN(qty) || qty === 0) continue; // skip empty rows

            const oneOneCode = String(getRowVal('C') || '').trim();
            const itemCode = String(getRowVal('D') || '').trim();

            const description = String(getRowVal('E') || '').trim();
            const unitRetail = Number(getRowVal('F')) || 0;
            const unitCost = Number(getRowVal('I')) || 0;
            const brand = String(getRowVal('L') || '').trim();
            const supplier = String(getRowVal('M') || '').trim();
            const productType = String(getRowVal('N') || '').trim() || "Hardware";

            // Transactional columns
            const poRefFromSheet = String(getRowVal('Q') || '').trim(); 
            const poSupplier = String(getRowVal('R') || supplier || 'Warehouse Inventory').trim();
            const dateOrderedRaw = getRowVal('S');
            const dateOrdered = dateOrderedRaw ? parseExcelDate(dateOrderedRaw) : '';
            const etaRaw = getRowVal('T');
            const eta = etaRaw ? parseExcelDate(etaRaw) : '';

            const dateRecRaw = getRowVal('U');
            const dateRec = dateRecRaw ? parseExcelDate(dateRecRaw) : '';
            const qtyRec = Number(getRowVal('V')) || 0;

            const qtyInv = Number(getRowVal('Y')) || 0;
            const invoiceRef = String(getRowVal('Z') || '').trim();
            const dateInvRaw = getRowVal('AA');
            const dateInv = dateInvRaw ? parseExcelDate(dateInvRaw) : '';

            const deliveryComments = String(getRowVal('AC') || '').trim();

            // PO Reference from Column Q, fallback to generated if missing but ordered date present
            let poRef = poRefFromSheet;
            if (!poRef && dateOrdered) {
              const cleanDate = dateOrdered.replace(/[^0-9]/g, '');
              const cleanSupp = poSupplier.replace(/[^a-zA-Z0-9]/g, '').substring(0, 8).toLowerCase();
              poRef = `PO-${safeOrderRef}-${cleanSupp}-${cleanDate}`;
            }

            // Auto-generate GRN Reference if received date and quantity exist
            let grnRef = '';
            if (dateRec && qtyRec > 0) {
              const cleanDate = dateRec.replace(/[^0-9]/g, '');
              grnRef = `GRN-${safeOrderRef}-${cleanDate}`;
            }

            // Auto-generate dynamic invoice reference if missing but invoice details exist
            let invRefValue = invoiceRef;
            if (!invRefValue && dateInv && qtyInv > 0) {
              const cleanDate = dateInv.replace(/[^0-9]/g, '');
              invRefValue = `INV-${safeOrderRef}-${cleanDate}`;
            }

            // Delivery reference auto-generated if comments present
            const deliveryRef = deliveryComments ? `DEL-${safeOrderRef}` : '';

            // Temporary unique ID
            const tempItemId = `ITEM-${safeOrderRef}-${oneOneCode || itemCode || 'FITTING'}-${r}`;

            // Extract deposit and payment values from sheet cells
            const depositInvoiceSent = getVal('D90') || 'No';
            const depositPaymentDate = getVal('D95') ? parseExcelDate(getVal('D95')) : '';
            const balancePaymentDate = getVal('D96') ? parseExcelDate(getVal('D96')) : '';
            const depositValue = Number(getVal('G95')) || 0;
            const balanceValue = Number(getVal('G96')) || 0;
            
            // Calculate a default amount paid
            let amountPaid = 0;
            if (depositPaymentDate) amountPaid += depositValue;
            if (balancePaymentDate) amountPaid += balanceValue;

            flatRows.push({
              "Project Key": projectF5.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase(),
              "Project Name": projectF5,
              "Client Company": clientCompany,
              "Order ID": safeOrderRef,
              "Quote Name": orderName,
              "Sales Rep": salesRep,
              "Delivery Address": deliveryAddress,
              "Item ID": tempItemId,
              "Qty": qty,
              "1:1 Code": oneOneCode,
              "Item Code": itemCode,
              "Description": description,
              "Unit Cost Ex VAT": unitCost,
              "Unit Retail Price Ex VAT": unitRetail,
              "Brand": brand,
              "Supplier": supplier,
              "Item Type": productType,
              "Stock Status": "",
              "Stock on Hand": "",
              "Qty Ordered (PO)": "",
              "PO Supplier": poSupplier,
              "Date Ordered": dateOrdered,
              "PO Reference": poRef,
              "Delivery ETA": eta,

              "Qty REC": qtyRec > 0 ? qtyRec : "",
              "Date REC": dateRec,
              "GRN Reference": grnRef,
              "Qty INV": qtyInv > 0 ? qtyInv : "",
              "Invoice Reference": invRefValue,
              "Date INV": dateInv,
              "Qty DEL": "",
              "Date DEL": "",
              "Delivery Reference": deliveryRef,
              "Delivery Comments": deliveryComments,
              "Sheet Order Status": orderStatusG98,
              
              "Deposit Value": depositValue,
              "Deposit Invoice Sent": depositInvoiceSent,
              "Deposit Payment Date": depositPaymentDate,
              "Balance Value": balanceValue,
              "Balance Payment Date": balancePaymentDate,
              "Amount Paid": amountPaid
            });


          }
        });

        // Export the reconciliation flat sheet
        const worksheet = XLSX.utils.json_to_sheet(flatRows);
        const workbookOut = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbookOut, worksheet, "Reconciliation_Master");
        
        // Auto-fit column widths
        const wscols = [];
        if (flatRows.length > 0) {
          Object.keys(flatRows[0]).forEach(() => {
            wscols.push({ wch: 22 });
          });
          worksheet['!cols'] = wscols;
        }

        XLSX.writeFile(workbookOut, `Reconciliation_Master_Template_${new Date().toISOString().split('T')[0]}.xlsx`);
        alert("Reconciliation spreadsheet successfully generated! Please fill in the Delivery quantities, project mappings, and upload back to the portal to overwrite.");
      } catch (err) {
        console.error("EXCEL EXTRACTION ERROR DETECTED:", err);
        alert(`Failed to extract template: ${err.message}. Please verify the Excel tabs match the expected layout.`);
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleAuditExcelUpload = (file) => {
    if (!file) return;
    setAuditLoading(true);
    setAuditResult(null);
    setAuditProgress({ percent: 20, stage: 'Reading Master Excel workbook in browser...' });

    const parseExcelDate = (val) => {
      if (!val) return '';
      if (val instanceof Date) return !isNaN(val.getTime()) ? val.toISOString().split('T')[0] : '';
      const str = String(val).trim();
      if (!str) return '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
      if (str.includes('/')) {
        const parts = str.split('/');
        if (parts.length === 3) {
          const d = parts[0].padStart(2, '0');
          const m = parts[1].padStart(2, '0');
          const y = parts[2];
          return `${y}-${m}-${d}`;
        }
      }
      const parsed = new Date(str);
      return !isNaN(parsed.getTime()) ? parsed.toISOString().split('T')[0] : str;
    };

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const data = evt.target.result;
        const workbook = XLSX.read(data, { type: 'binary', cellDates: true });
        
        let flatRows = [];

        // Check if the uploaded file is ALREADY a pre-formatted 41-column Reconciliation Table / CSV / Sheet
        const firstSheetName = workbook.SheetNames[0];
        const firstSheet = workbook.Sheets[firstSheetName];
        const rawJson = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

        const isReconciliationFile = rawJson.length > 0 && (
          ('Project Name' in rawJson[0] || 'project_name' in rawJson[0] || 'Project Key' in rawJson[0]) &&
          ('Order ID' in rawJson[0] || 'order_id' in rawJson[0] || 'PO Number' in rawJson[0] || 'po_number' in rawJson[0] || 'Quote Name' in rawJson[0]) &&
          ('Description' in rawJson[0] || 'description' in rawJson[0] || 'Qty' in rawJson[0] || 'qty' in rawJson[0])
        );

        if (isReconciliationFile) {
          setAuditProgress({ percent: 50, stage: `Reading direct Reconciliation Table (${rawJson.length} rows)...` });

          flatRows = rawJson.map((row, idx) => {
            const getVal = (key1, key2, key3) => {
              if (row[key1] !== undefined && row[key1] !== '') return row[key1];
              if (key2 && row[key2] !== undefined && row[key2] !== '') return row[key2];
              if (key3 && row[key3] !== undefined && row[key3] !== '') return row[key3];
              return '';
            };

            const safeOrderRef = String(getVal('Order ID', 'order_id', 'PO Number') || 'ORDER').replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
            const projName = String(getVal('Project Name', 'project_name', 'Project') || 'General Project').trim();
            const projKey = String(getVal('Project Key', 'project_key') || projName.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()).trim();

            const oneOneCode = String(getVal('1:1 Code', 'one_one_code', 'One One Code')).trim();
            const itemCode = String(getVal('Item Code', 'item_code', 'Code')).trim();

            return {
              "Project Key": projKey,
              "Project Name": projName,
              "Client Company": String(getVal('Client Company', 'client_company', 'Client')).trim(),
              "Order ID": safeOrderRef,
              "Quote Name": String(getVal('Quote Name', 'quote_name', 'Order ID')).trim(),
              "Sales Rep": String(getVal('Sales Rep', 'sales_rep', 'PM')).trim(),
              "Delivery Address": String(getVal('Delivery Address', 'delivery_address')).trim(),
              "Item ID": String(getVal('Item ID', 'item_id') || `ITEM-${safeOrderRef}-${oneOneCode || itemCode || 'FITTING'}-${idx + 1}`).trim(),
              "Qty": Number(getVal('Qty', 'qty')) || 0,
              "1:1 Code": oneOneCode,
              "Item Code": itemCode,
              "Description": String(getVal('Description', 'description')).trim(),
              "Unit Cost Ex VAT": Number(getVal('Unit Cost Ex VAT', 'unit_cost', 'Unit Cost')) || 0,
              "Unit Retail Price Ex VAT": Number(getVal('Unit Retail Price Ex VAT', 'unit_retail', 'Unit Retail')) || 0,
              "Brand": String(getVal('Brand', 'brand')).trim(),
              "Supplier": String(getVal('Supplier', 'supplier')).trim(),
              "Item Type": String(getVal('Item Type', 'item_type') || 'Hardware').trim(),
              "Stock Status": String(getVal('Stock Status', 'stock_status')).trim(),
              "Stock on Hand": Number(getVal('Stock on Hand', 'stock_on_hand')) || 0,
              "Qty Ordered (PO)": Number(getVal('Qty Ordered (PO)', 'qty_ordered')) || 0,
              "PO Supplier": String(getVal('PO Supplier', 'po_supplier', 'Supplier')).trim(),
              "Date Ordered": parseExcelDate(getVal('Date Ordered', 'date_ordered')),
              "PO Reference": String(getVal('PO Reference', 'po_ref', 'Order ID')).trim(),
              "Delivery ETA": parseExcelDate(getVal('Delivery ETA', 'eta', 'ETA')),
              "Qty REC": Number(getVal('Qty REC', 'qty_rec', 'Received Qty')) || 0,
              "Date REC": parseExcelDate(getVal('Date REC', 'date_rec', 'Received Date')),
              "GRN Reference": String(getVal('GRN Reference', 'grn_ref')).trim(),
              "Qty INV": Number(getVal('Qty INV', 'qty_inv', 'Invoiced Qty')) || 0,
              "Invoice Reference": String(getVal('Invoice Reference', 'invoice_ref')).trim(),
              "Date INV": parseExcelDate(getVal('Date INV', 'date_inv', 'Invoice Date')),
              "Qty DEL": Number(getVal('Qty DEL', 'qty_del')) || 0,
              "Date DEL": parseExcelDate(getVal('Date DEL', 'date_del')),
              "Delivery Reference": String(getVal('Delivery Reference', 'delivery_ref')).trim(),
              "Delivery Comments": String(getVal('Delivery Comments', 'delivery_comments')).trim(),
              "Sheet Order Status": String(getVal('Sheet Order Status', 'order_status', 'status')).trim(),
              "Deposit Value": Number(getVal('Deposit Value', 'deposit_value')) || 0,
              "Deposit Invoice Sent": String(getVal('Deposit Invoice Sent', 'deposit_invoice_sent') || 'No').trim(),
              "Deposit Payment Date": parseExcelDate(getVal('Deposit Payment Date', 'deposit_payment_date')),
              "Balance Value": Number(getVal('Balance Value', 'balance_value')) || 0,
              "Balance Payment Date": parseExcelDate(getVal('Balance Payment Date', 'balance_payment_date')),
              "Amount Paid": Number(getVal('Amount Paid', 'amount_paid')) || 0
            };
          }).filter(r => r["Qty"] > 0 || r["Description"] || r["1:1 Code"] || r["Item Code"]);

        } else {
          // Multi-tab raw workbook extraction
          let foundTemplate = false;
          const targetSheets = [];
          workbook.SheetNames.forEach(name => {
            if (name.trim().toLowerCase() === 'template') {
              foundTemplate = true;
              return;
            }
            if (foundTemplate) {
              targetSheets.push(name);
            }
          });

          if (targetSheets.length === 0) {
            const skipNames = new Set(['template', 'control', 'summary', 'instructions', 'readme', 'master']);
            workbook.SheetNames.forEach(name => {
              if (!skipNames.has(name.trim().toLowerCase())) {
                targetSheets.push(name);
              }
            });
          }

          if (targetSheets.length === 0) {
            alert("No order/project tabs or reconciliation table found in the uploaded file.");
            setAuditLoading(false);
            return;
          }

          setAuditProgress({ percent: 45, stage: `Extracting ${targetSheets.length} project tabs...` });

          targetSheets.forEach(sheetName => {
            const sheet = workbook.Sheets[sheetName];
            if (!sheet) return;

            const getVal = (cellRef) => (sheet[cellRef] ? String(sheet[cellRef].v || '').trim() : '');
            
            const clientCompany = getVal('D2');
            const orderName = getVal('D3') || sheetName;
            const projectF5 = getVal('F5') || 'General Project';
            const deliveryAddress = getVal('D6');
            const salesRep = getVal('F1');
            const orderStatusG98 = getVal('G98') || 'Processing';
            
            const safeOrderRef = orderName.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();

            const parseExcelNumber = (val) => {
              if (val === undefined || val === null || val === '') return 0;
              if (typeof val === 'number') return val;
              const s = String(val).trim().replace(/\s/g, '');
              if (/,\d{1,2}$/.test(s) && !s.includes('.')) {
                return parseFloat(s.replace(',', '.')) || 0;
              }
              return parseFloat(s.replace(/,/g, '')) || 0;
            };

            const depositInvoiceSent = getVal('D90') || 'No';
            const depositPaymentDate = parseExcelDate(sheet['D95'] ? sheet['D95'].v : undefined);
            const balancePaymentDate = parseExcelDate(sheet['D96'] ? sheet['D96'].v : undefined);
            const depositValue = parseExcelNumber(sheet['G95'] ? sheet['G95'].v : 0);
            const balanceValue = parseExcelNumber(sheet['G96'] ? sheet['G96'].v : 0);
            let amountPaid = 0;
            if (depositPaymentDate || depositValue > 0) amountPaid += depositValue;
            if (balancePaymentDate || balanceValue > 0) amountPaid += balanceValue;

            for (let r = 9; r <= 89; r++) {
              const getRowVal = (col) => {
                const cell = sheet[`${col}${r}`];
                return cell ? cell.v : undefined;
              };

              const qty = parseExcelNumber(getRowVal('B'));
              if (isNaN(qty) || qty === 0) continue;

              const oneOneCode = String(getRowVal('C') || '').trim();
              const itemCode = String(getRowVal('D') || '').trim();
              const description = String(getRowVal('E') || '').trim();
              const unitRetail = parseExcelNumber(getRowVal('F'));
              const unitCost = parseExcelNumber(getRowVal('I'));
              const brand = String(getRowVal('L') || '').trim();
              const supplier = String(getRowVal('M') || '').trim();
              const productType = String(getRowVal('N') || '').trim() || 'Hardware';

              const poRefFromSheet = String(getRowVal('Q') || '').trim(); 
              const poSupplier = String(getRowVal('R') || supplier || 'Warehouse Inventory').trim();
              const dateOrderedRaw = getRowVal('S');
              const dateOrdered = dateOrderedRaw ? parseExcelDate(dateOrderedRaw) : '';
              const etaRaw = getRowVal('T');
              const eta = etaRaw ? parseExcelDate(etaRaw) : '';

              const dateRecRaw = getRowVal('U');
              const dateRec = dateRecRaw ? parseExcelDate(dateRecRaw) : '';
              const qtyRec = Number(getRowVal('V')) || 0;

              const qtyInv = Number(getRowVal('Y')) || 0;
              const invoiceRef = String(getRowVal('Z') || '').trim();
              const dateInvRaw = getRowVal('AA');
              const dateInv = dateInvRaw ? parseExcelDate(dateInvRaw) : '';

              const deliveryComments = String(getRowVal('AC') || '').trim();

              let poRef = poRefFromSheet;
              if (!poRef && dateOrdered) {
                const cleanDate = dateOrdered.replace(/[^0-9]/g, '');
                const cleanSupp = poSupplier.replace(/[^a-zA-Z0-9]/g, '').substring(0, 8).toLowerCase();
                poRef = `PO-${safeOrderRef}-${cleanSupp}-${cleanDate}`;
              }

              let grnRef = '';
              if (dateRec && qtyRec > 0) {
                const cleanDate = dateRec.replace(/[^0-9]/g, '');
                grnRef = `GRN-${safeOrderRef}-${cleanDate}`;
              }

              let invRefValue = invoiceRef;
              if (!invRefValue && dateInv && qtyInv > 0) {
                const cleanDate = dateInv.replace(/[^0-9]/g, '');
                invRefValue = `INV-${safeOrderRef}-${cleanDate}`;
              }

              const deliveryRef = deliveryComments ? `DEL-${safeOrderRef}` : '';
              const tempItemId = `ITEM-${safeOrderRef}-${oneOneCode || itemCode || 'FITTING'}-${r}`;

              flatRows.push({
                "Project Key": projectF5.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase(),
                "Project Name": projectF5,
                "Client Company": clientCompany,
                "Order ID": safeOrderRef,
                "Quote Name": orderName,
                "Sales Rep": salesRep,
                "Delivery Address": deliveryAddress,
                "Item ID": tempItemId,
                "Qty": qty,
                "1:1 Code": oneOneCode,
                "Item Code": itemCode,
                "Description": description,
                "Unit Cost Ex VAT": unitCost,
                "Unit Retail Price Ex VAT": unitRetail,
                "Brand": brand,
                "Supplier": supplier,
                "Item Type": productType,
                "Stock Status": "",
                "Stock on Hand": "",
                "Qty Ordered (PO)": "",
                "PO Supplier": poSupplier,
                "Date Ordered": dateOrdered,
                "PO Reference": poRef,
                "Delivery ETA": eta,
                "Qty REC": qtyRec > 0 ? qtyRec : "",
                "Date REC": dateRec,
                "GRN Reference": grnRef,
                "Qty INV": qtyInv > 0 ? qtyInv : "",
                "Invoice Reference": invRefValue,
                "Date INV": dateInv,
                "Qty DEL": "",
                "Date DEL": "",
                "Delivery Reference": deliveryRef,
                "Delivery Comments": deliveryComments,
                "Sheet Order Status": orderStatusG98,
                "Deposit Value": depositValue,
                "Deposit Invoice Sent": depositInvoiceSent,
                "Deposit Payment Date": depositPaymentDate,
                "Balance Value": balanceValue,
                "Balance Payment Date": balancePaymentDate,
                "Amount Paid": amountPaid
              });
            }
          });
        }

        setAuditProgress({ percent: 75, stage: `Cross-referencing Cloud SQL database & generating 3-tab heatmap (${flatRows.length} items)...` });

        const res = await fetch(`${API_BASE}/api/admin/audit-comparison/finalize`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            legacy_rows: flatRows,
            user_email: 'erin.jones@1-to-1.world'
          })
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.detail || 'Finalization failed');
        }

        const finalData = await res.json();
        setAuditProgress({ percent: 100, stage: 'Complete!' });
        setAuditResult(finalData);

      } catch (err) {
        console.error("Audit error:", err);
        alert(`Audit comparison failed: ${err.message}`);
      } finally {
        setAuditLoading(false);
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleBulkExcelImport = (e) => {
    const file = e.target.files?.[0];

    const parseExcelDate = (val) => {
      if (!val) return "";
      if (val instanceof Date && !isNaN(val.getTime())) {
        return val.toISOString().split('T')[0];
      }
      if (!isNaN(val)) {
        const valStr = String(val).trim();
        if (valStr.length === 8 && /^\d{8}$/.test(valStr)) {
          const d = valStr.substring(0, 2);
          const m = valStr.substring(2, 4);
          const y = valStr.substring(4, 8);
          return `${y}-${m}-${d}`;
        }
        const dateNum = Number(val);
        const dateObj = new Date((dateNum - 25569) * 86400 * 1000);
        if (!isNaN(dateObj.getTime())) {
          return dateObj.toISOString().split('T')[0];
        }
      }
      const str = String(val).trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
      const parts = str.split(/[-/]/);
      if (parts.length === 3) {
        if (parts[0].length === 4) {
          const y = parts[0];
          const m = parts[1].padStart(2, '0');
          const d = parts[2].padStart(2, '0');
          return `${y}-${m}-${d}`;
        } else {
          const d = parts[0].padStart(2, '0');
          const m = parts[1].padStart(2, '0');
          const y = parts[2];
          return `${y}-${m}-${d}`;
        }
      }
      const parsed = new Date(str);
      return !isNaN(parsed.getTime()) ? parsed.toISOString().split('T')[0] : str;
    };

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target.result;
        const workbook = XLSX.read(data, { type: 'binary', cellDates: true });
        
        let rows = [];
        workbook.SheetNames.forEach(sheetName => {
          // Skip known non-project metadata worksheets if any
          if (["Template", "Control", "Summary", "Instructions"].includes(sheetName)) return;
          const sheet = workbook.Sheets[sheetName];
          const sheetRows = XLSX.utils.sheet_to_json(sheet);
          if (sheetRows && sheetRows.length > 0) {
            rows = rows.concat(sheetRows);
          }
        });

        if (rows.length === 0) {
          alert("Imported sheet contains no data rows.");
          return;
        }

        // We will perform a complete wipe of the selected orders to start clean
        const projectUpdatesMap = {};
        const globalInvoicesList = [];

        // 1. Group records by unique Order ID
        rows.forEach(row => {

          const orderId = String(row["Order ID"] || "").trim();
          const projKey = String(row["Project Key"] || "general-spec").trim();
          const projName = String(row["Project Name"] || "General Project").trim();
          const clientCompany = String(row["Client Company"] || "—").trim();
          const quoteName = String(row["Quote Name"] || "General Spec").trim();
          const salesRep = String(row["Sales Rep"] || "—").trim();
          const deliveryAddress = String(row["Delivery Address"] || "").trim();
          
          if (!orderId) return;

          if (!projectUpdatesMap[projKey]) {
            projectUpdatesMap[projKey] = {
              projName,
              clientCompany,
              orders: {}
            };
          }

          if (!projectUpdatesMap[projKey].orders[orderId]) {
            projectUpdatesMap[projKey].orders[orderId] = {
              id: orderId,
              quote_name: quoteName,
              supplier: "Multiple Suppliers",
              pm: salesRep,
              pmName: salesRep !== '—' ? salesRep : '',
              salesRep: salesRep !== '—' ? salesRep : '',
              clientCompany: clientCompany !== '—' ? clientCompany : '',
              clientContact: clientCompany !== '—' ? clientCompany : '',
              deliveryAddress,
              value: 0,
              paid: 0,
              outstanding: 0,
              status: "Processing",
              orderDate: parseExcelDate(row["Date Ordered"]) || new Date().toISOString().split('T')[0],
              quotationSentDate: parseExcelDate(row["Quotation Sent Date"]) || parseExcelDate(row["Date Ordered"]),
              pfDate: parseExcelDate(row["PF Date"]) || parseExcelDate(row["Date Ordered"]),
              
              depositValue: Number(row["Deposit Value"]) || 0,
              depositInvoiceSent: String(row["Deposit Invoice Sent"] || "No").trim(),
              depositPaymentDate: parseExcelDate(row["Deposit Payment Date"]) || "",
              balanceValue: Number(row["Balance Value"]) || 0,
              balancePaymentDate: parseExcelDate(row["Balance Payment Date"]) || "",
              payments: [],

              itemsList: [],
              purchaseOrders: [],
              goodsReceivedNotes: [],
              clientInvoices: [],
              packingLists: [],
              deliveryNotes: []
            };
          }

          const targetOrder = projectUpdatesMap[projKey].orders[orderId];

          // Parse and populate dynamic payments list
          const depVal = Number(row["Deposit Value"]) || 0;
          const depDate = parseExcelDate(row["Deposit Payment Date"]) || "";
          const balVal = Number(row["Balance Value"]) || 0;
          const balDate = parseExcelDate(row["Balance Payment Date"]) || "";
          const amtPaid = Number(row["Amount Paid"]) || 0;

          targetOrder.depositValue = depVal;
          targetOrder.depositInvoiceSent = String(row["Deposit Invoice Sent"] || "No").trim();
          targetOrder.depositPaymentDate = depDate;
          targetOrder.balanceValue = balVal;
          targetOrder.balancePaymentDate = balDate;
          targetOrder.paid = amtPaid;

          const pList = [];
          if (depDate && depVal > 0) {
            pList.push({
              date: depDate,
              amount: depVal,
              type: "Deposit Payment",
              reference: "Imported Deposit"
            });
          }
          if (balDate && balVal > 0) {
            pList.push({
              date: balDate,
              amount: balVal,
              type: "Balance Payment",
              reference: "Imported Balance"
            });
          }
          // If amount paid is manually set but doesn't match dates, add fallback payment
          if (amtPaid > 0 && pList.length === 0) {
            pList.push({
              date: targetOrder.orderDate || new Date().toISOString().split('T')[0],
              amount: amtPaid,
              type: "Deposit Payment",
              reference: "Imported Pre-payment"
            });
          }
          targetOrder.payments = pList;

          // If a subsequent row has valid dates, make sure we backport them to targetOrder
          const rowDateOrdered = parseExcelDate(row["Date Ordered"]);
          if (rowDateOrdered) {
            targetOrder.orderDate = rowDateOrdered;
          }
          const rowQuotationSent = parseExcelDate(row["Quotation Sent Date"]);
          if (rowQuotationSent) {
            targetOrder.quotationSentDate = rowQuotationSent;
          }
          const rowPfDate = parseExcelDate(row["PF Date"]);
          if (rowPfDate) {
            targetOrder.pfDate = rowPfDate;
          }
          const rowInvRef = String(row["Invoice Reference"] || "").trim();
          if (rowInvRef) {
            targetOrder.invoiceRef = rowInvRef;
          }
          const rowDateInv = parseExcelDate(row["Date INV"]);
          if (rowDateInv) {
            targetOrder.invoiceDate = rowDateInv;
          }

          const qty = Number(row["Qty"]) || 0;
          const unitCost = Number(row["Unit Cost Ex VAT"]) || 0;
          const unitRetail = Number(row["Unit Retail Price Ex VAT"]) || 0;
          const itemCode = String(row["Item Code"] || "").trim();
          const description = String(row["Description"] || "").trim();
          const oneOneCode = String(row["1:1 Code"] || "").trim();
          const brand = String(row["Brand"] || "").trim();
          const supplier = String(row["Supplier"] || "").trim();
          const itemType = String(row["Item Type"] || "Hardware").trim();
          const isCredit = qty < 0;

          // Rebuild histories
          const poRef = String(row["PO Reference"] || "").trim();
          const dateOrdered = parseExcelDate(row["Date Ordered"]);
          const poQty = Number(row["Qty Ordered (PO)"]) || 0;
          const poSupplier = String(row["PO Supplier"] || supplier).trim();
          const poEta = parseExcelDate(row["Delivery ETA"]) || "TBD";

          const purchaseHistory = [];
          if (poRef && dateOrdered && poQty !== 0) {
            purchaseHistory.push({
              id: poRef,
              ref: poRef,
              date: dateOrdered,
              qty: poQty,
              eta: poEta,
              supplier: poSupplier
            });
          }

          const grnRef = String(row["GRN Reference"] || "").trim();
          const dateRec = parseExcelDate(row["Date REC"]);
          const qtyRec = Number(row["Qty REC"]) || 0;

          const receivingHistory = [];
          if (grnRef && dateRec && qtyRec !== 0) {
            receivingHistory.push({
              qty: qtyRec,
              ref: grnRef,
              poId: poRef || `PO-${orderId}`,
              date: dateRec
            });
          }

          const invRef = String(row["Invoice Reference"] || "").trim();
          const dateInv = parseExcelDate(row["Date INV"]);
          let qtyInv = Number(row["Qty INV"]) || 0;
          if (invRef && dateInv && qtyInv === 0 && qty !== 0) {
            qtyInv = Math.abs(qty);
          }

          const invoiceHistory = [];
          if (invRef && dateInv) {
            invoiceHistory.push({
              qty: qtyInv,
              ref: invRef,
              date: dateInv,
              rate: unitRetail
            });
          }

          let delRef = String(row["Delivery Reference"] || "").trim();
          let dateDel = parseExcelDate(row["Date DEL"]);
          const qtyDel = Number(row["Qty DEL"]) || 0;
          const delComments = String(row["Delivery Comments"] || "").trim();

          if (qtyDel > 0) {
            if (!delRef) {
              delRef = `DN-${orderId}-auto`;
            }
            if (!dateDel) {
              dateDel = dateRec || new Date().toISOString().split('T')[0];
            }
          }

          const deliveryHistory = [];
          if (delRef && dateDel && qtyDel !== 0) {
            deliveryHistory.push({
              qty: qtyDel,
              ref: delRef,
              date: dateDel
            });
          }

          const targetItem = {
            id: String(row["Item ID"] || `ITEM-${orderId}-${itemCode}-${Date.now()}`),
            qty: isCredit ? -Math.abs(qty) : Math.abs(qty),
            code: itemCode,
            oneOneCode: oneOneCode,
            description,
            unitCost,
            unitRetail,
            brand,
            supplier,
            itemType: isCredit ? "Credit" : itemType,
            isCredit,
            is_credit: isCredit,
            stockStatus: String(row["Stock Status"] || "").trim(),
            stockOnHand: Number(row["Stock on Hand"]) || 0,
            poQtyOrdered: isCredit ? 0 : poQty,
            receivedQty: isCredit ? 0 : qtyRec,
            invoiceQty: qtyInv,
            deliveryQty: isCredit ? 0 : qtyDel,
            receivedDate: isCredit ? "" : dateRec,
            invoiceDate: dateInv,
            deliveryDate: isCredit ? "" : dateDel,
            invoiceRef: invRef,
            deliveryStatus: isCredit ? "Complete" : (qtyDel >= Math.abs(qty) ? "Delivered" : "Pending"),
            deliveryComments: delComments,
            purchaseHistory,

            receivingHistory,
            invoiceHistory,
            deliveryHistory
          };


          targetOrder.itemsList.push(targetItem);
          if (!isCredit) {
            targetOrder.value += (Math.abs(qty) * unitRetail);
          }
        });

        // 2. Perform Grouping for headers and write back to portal
        Object.entries(projectUpdatesMap).forEach(([projKey, projObj]) => {
          let project = projects[projKey];
          
          // Auto-create project if missing
          if (!project) {
            project = {
              key: projKey,
              name: projObj.projName,
              client: projObj.clientCompany,
              orders: []
            };
            projects[projKey] = project;
          }

          let currentOrdersList = [...(project.orders || [])];
 
          Object.values(projObj.orders).forEach(newOrder => {
            newOrder.outstanding = Math.max(0, newOrder.value - newOrder.paid);
            const hardwareItems = newOrder.itemsList.filter(item => !item.isCredit && item.itemType !== 'Service');
            const allItems = newOrder.itemsList;
 
            // Generate Grouped Document Headers
            const poGroups = {};
            hardwareItems.forEach(item => {
              const pHist = item.purchaseHistory?.[0];
              if (!pHist) return;
              const key = `${pHist.ref}_${pHist.date}_${pHist.supplier}`;
              if (!poGroups[key]) poGroups[key] = [];
              poGroups[key].push({
                code: item.code || 'NO-CODE',
                description: item.description,
                qtyAction: pHist.qty,
                eta: pHist.eta
              });
            });
 
            Object.entries(poGroups).forEach(([key, items]) => {
              const [ref, date, supplier] = key.split('_');
              newOrder.purchaseOrders.push({
                id: ref,
                date: date,
                supplier,
                notes: 'Reconciled Bulk PO',
                items
              });
            });
 
            const grnGroups = {};
            hardwareItems.forEach(item => {
              const rHist = item.receivingHistory?.[0];
              if (!rHist) return;
              const key = `${rHist.ref}_${rHist.date}_${rHist.poId}`;
              if (!grnGroups[key]) grnGroups[key] = [];
              grnGroups[key].push({
                code: item.code || 'NO-CODE',
                description: item.description,
                qtyAction: rHist.qty
              });
            });
 
            Object.entries(grnGroups).forEach(([key, items]) => {
              const [ref, date, poId] = key.split('_');
              newOrder.goodsReceivedNotes.push({
                id: ref,
                poId,
                date: date,
                notes: 'Reconciled Bulk GRN',
                items
              });
            });
 
            const invGroups = {};
            allItems.forEach(item => {
              const iHist = item.invoiceHistory?.[0];
              if (!iHist) return;
              const key = `${iHist.ref}_${iHist.date}`;
              if (!invGroups[key]) invGroups[key] = [];
              invGroups[key].push({
                code: item.code || 'NO-CODE',
                description: item.description,
                qtyAction: iHist.qty,
                rate: iHist.rate
              });
            });
 
            Object.entries(invGroups).forEach(([key, items]) => {
              const [ref, date] = key.split('_');
              newOrder.clientInvoices.push({
                id: ref,
                date: date,
                notes: 'Reconciled Bulk Invoice',
                items
              });
 
              const totalValue = items.reduce((s, it) => s + ((Number(it.qtyAction) || 0) * (Number(it.rate) || 0)), 0);
              
              globalInvoicesList.push({
                id: ref,
                project: newOrder.projectName || projObj.projName,
                client: newOrder.clientCompany || projObj.clientCompany || '—',
                amount: `R ${formatNum2(totalValue)}`,
                issued: date,
                due: date,
                status: 'Unpaid',
                paid: false,
                type: 'order_invoice',
                projectKey: projKey,
                orderId: newOrder.id,
                items: items,
                notes: 'Reconciled Bulk Invoice'
              });
            });
 
            // Rebuild Packing Lists and Delivery Notes
            const delGroups = {};
            hardwareItems.forEach(item => {
              const dHist = item.deliveryHistory?.[0];
              if (!dHist) return;
              const key = `${dHist.ref}_${dHist.date}`;
              if (!delGroups[key]) delGroups[key] = [];
              delGroups[key].push({
                id: item.id,
                code: item.code || 'NO-CODE',
                type: item.itemType || 'Fittings',
                description: item.description,
                qtyDelivered: dHist.qty,
                boxNumber: 'Box 1',
                redList: 'No',
                firstFix: 'No'
              });
            });
 
            Object.entries(delGroups).forEach(([key, items]) => {
              const [ref, date] = key.split('_');
              newOrder.packingLists.push({
                id: `PL-${ref}`,
                date: date,
                notes: 'Reconciled Bulk PL',
                items,
                deliveryNoteId: ref
              });
 
              newOrder.deliveryNotes.push({
                id: ref,
                date: date,
                notes: 'Reconciled Bulk DN',
                items
              });
            });
 
             // Remove existing matched order first to perform a clean overwrite in the database
            currentOrdersList = currentOrdersList.filter(o => o.id !== newOrder.id);
            currentOrdersList.push(newOrder);
          });
          projectUpdatesMap[projKey].finalOrdersList = currentOrdersList;
        });

        // 3. Compute in-memory summary of changes for user review
        const summaryProjectsList = Object.entries(projectUpdatesMap).map(([projKey, projObj]) => {
          return {
            key: projKey,
            name: projObj.projName,
            ordersCount: Object.keys(projObj.orders).length
          };
        });

        const totalOrdersCount = Object.values(projectUpdatesMap).reduce((acc, current) => {
          return acc + Object.keys(current.orders).length;
        }, 0);

        setPendingImportData({
          projectUpdatesMap,
          globalInvoicesList
        });

        setReconcileSummary({
          totalRows: rows.length,
          totalOrders: totalOrdersCount,
          projectsList: summaryProjectsList
        });

      } catch (err) {
        console.error("IMPORT ERROR DETECTED:", err);
        alert(`Failed to parse reconciliation sheet: ${err.message}`);
      }
    };
    reader.readAsBinaryString(file);
  };

  // 4. Executed when user clicks "Confirm Import" inside summary modal
  const executeBulkImportSync = async () => {
    if (!pendingImportData) return;
    const { projectUpdatesMap, globalInvoicesList } = pendingImportData;
    
    setReconcileSummary(null); // Close summary screen
    
    const entries = Object.entries(projectUpdatesMap);
    setImportProgress({
      statusText: "Initializing batch updates...",
      percent: 0,
      total: entries.length,
      current: 0
    });

    let isCancelled = false;
    window.currentImportAbortController = () => {
      isCancelled = true;
    };

    try {
      for (let index = 0; index < entries.length; index++) {
        if (isCancelled) {
          alert("Import cancelled by user. Note: Projects synced up to this point have been successfully saved.");
          setImportProgress(null);
          window.location.reload();
          return;
        }

        const [projKey, projObj] = entries[index];
        setImportProgress({
          statusText: `Project: "${projObj.projName}" (Project ${index + 1} of ${entries.length} projects)`,
          percent: Math.round((index / entries.length) * 100),
          total: entries.length,
          current: index
        });

        // Trigger updates sequentially via fast single project transaction
        const response = await fetch(`${API_BASE}/api/projects/reconcile-project-bulk`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            project_key: projKey,
            proj_name: projObj.projName,
            client_company: projObj.clientCompany || '—',
            orders: projObj.orders
          })
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.detail || `Server failed to process project "${projObj.projName}"`);
        }
      }

      setImportProgress({
        statusText: "Registering global invoices...",
        percent: 95,
        total: entries.length,
        current: entries.length
      });

      // Sync global invoices
      if (globalInvoicesList.length > 0) {
        setInvoices(prev => {
          const nextInvs = prev.filter(x => !globalInvoicesList.some(n => n.id === x.id));
          globalInvoicesList.forEach(newInv => {
            nextInvs.unshift(newInv);
          });
          return nextInvs;
        });
      }

      // Auto-register new Project Managers into projectManagers state list
      const extractedPms = new Set();
      entries.forEach(([_, projObj]) => {
        const firstOrd = Object.values(projObj.orders || {})[0];
        if (firstOrd) {
          const rep = firstOrd.pmName || firstOrd.salesRep || firstOrd.pm;
          if (rep && rep !== '—' && rep !== 'Select Project Manager...') {
            extractedPms.add(rep.trim());
          }
        }
      });
      if (extractedPms.size > 0) {
        setProjectManagers(prev => {
          const updated = [...prev];
          extractedPms.forEach(pmNameStr => {
            const exists = updated.some(p => p && p.name && (p.name.toLowerCase() === pmNameStr.toLowerCase() || p.name.toLowerCase().includes(pmNameStr.toLowerCase())));
            if (!exists) {
              updated.push({
                id: `pm-imported-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
                name: pmNameStr,
                email: `${pmNameStr.toLowerCase().replace(/\s+/g, '.')}@1-to-1.world`,
                phone: '083 570 7795',
                active: true
              });
            }
          });
          return updated;
        });
      }

      setImportProgress({
        statusText: "Completing write operations...",
        percent: 100,
        total: entries.length,
        current: entries.length
      });
 
      alert("Success! Reconciled overwrite import completed successfully. Re-loading the workspace...");
      window.location.reload();
    } catch (error) {
      console.error("IMPORT UPDATE EXCEPTION:", error);
      alert(`Import failed: ${error.message}`);
      setImportProgress(null);
    }
  };

  // --- EXTERNAL SHEET ACTUALS COMPARISON ENGINE ---

  // Normalize string for fuzzy comparison
  const normalizeSheetText = (text) => {
    if (!text) return '';
    return String(text).toLowerCase().replace(/[^a-z0-9]/g, '').trim();
  };

  // Parse raw pasted text (from Excel / Google Sheets) or array of arrays into structured rows
  const parsePastedSheetText = (raw) => {
    if (!raw || !raw.trim()) return [];
    const lines = raw.trim().split(/\r?\n/);
    if (lines.length === 0) return [];

    // Parse each line (tab or comma delimited)
    const parsedMatrix = lines.map(line => {
      if (line.includes('\t')) {
        return line.split('\t').map(c => c.trim());
      }
      // Simple CSV split (fallback)
      return line.split(',').map(c => c.replace(/^["']|["']$/g, '').trim());
    });

    if (parsedMatrix.length === 0) return [];

    // Detect header row or check if first row is data
    let startIdx = 0;
    const firstRowStr = parsedMatrix[0].join(' ').toLowerCase();
    let colMap = { order: 0, status: 1, proc: 2, inv: 3, del: 4 };

    if (firstRowStr.includes('order') || firstRowStr.includes('status') || firstRowStr.includes('procur')) {
      startIdx = 1;
      parsedMatrix[0].forEach((col, idx) => {
        const cLower = col.toLowerCase();
        if (cLower.includes('order')) colMap.order = idx;
        else if (cLower.includes('status')) colMap.status = idx;
        else if (cLower.includes('proc')) colMap.proc = idx;
        else if (cLower.includes('inv')) colMap.inv = idx;
        else if (cLower.includes('del')) colMap.del = idx;
      });
    }

    const parsePct = (val) => {
      if (val === undefined || val === null || val === '') return 0;
      const clean = String(val).replace(/%/g, '').replace(/,/g, '.').trim();
      const num = parseFloat(clean);
      return isNaN(num) ? 0 : Math.round(num * 100) / 100;
    };

    const rows = [];
    for (let i = startIdx; i < parsedMatrix.length; i++) {
      const row = parsedMatrix[i];
      if (!row || row.length === 0 || !row.some(c => c)) continue;

      const orderName = (row[colMap.order] !== undefined ? row[colMap.order] : (row[0] || '')).trim();
      if (!orderName) continue;

      const status = (row[colMap.status] !== undefined ? row[colMap.status] : (row[1] || '')).trim();
      const procPct = parsePct(row[colMap.proc] !== undefined ? row[colMap.proc] : row[2]);
      const invPct = parsePct(row[colMap.inv] !== undefined ? row[colMap.inv] : row[3]);
      const delPct = parsePct(row[colMap.del] !== undefined ? row[colMap.del] : row[4]);

      rows.push({
        id: `row-${i}-${Date.now()}`,
        orderName,
        status,
        procPct,
        invPct,
        delPct
      });
    }

    return rows;
  };

  // Save comparison rows & text to Portal Cloud SQL via /api/settings/salestracker_sheet_comparison_data
  const persistSheetComparisonToPortal = async (rows, rawText) => {
    try {
      setIsSavingSheetComparison(true);
      const res = await fetch(`${API_BASE}/api/settings/salestracker_sheet_comparison_data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          value: {
            updatedAt: new Date().toISOString(),
            rows: rows || [],
            rawText: rawText || ''
          }
        })
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch (err) {
      console.error("Error saving sheet comparison to Portal Cloud SQL:", err);
      alert(`Notice: Failed to save to Portal DB (${err.message}). Revisions are still held in local screen session.`);
    } finally {
      setIsSavingSheetComparison(false);
    }
  };

  // Handler when user pastes or clicks parse
  const handleApplyPastedSheet = async (textToApply) => {
    const raw = textToApply !== undefined ? textToApply : sheetComparisonRawText;
    if (!raw.trim()) {
      alert("Please paste data or upload a file first.");
      return;
    }
    const parsed = parsePastedSheetText(raw);
    if (parsed.length === 0) {
      alert("Could not detect any valid order rows. Ensure the format includes order names and percentage columns.");
      return;
    }
    setSheetComparisonRows(parsed);
    await persistSheetComparisonToPortal(parsed, raw);
  };

  // Clear comparison data from Portal
  const handleClearSheetComparison = async () => {
    if (!confirm("Are you sure you want to clear the saved sheet comparison data from the Portal?")) return;
    setSheetComparisonRows([]);
    setSheetComparisonRawText('');
    await persistSheetComparisonToPortal([], '');
  };

  // File Upload Handler (.xlsx or .csv)
  const handleSheetComparisonFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const firstSheetName = wb.SheetNames[0];
        const ws = wb.Sheets[firstSheetName];
        const rawCsv = XLSX.utils.sheet_to_csv(ws);
        setSheetComparisonRawText(rawCsv);
        const parsed = parsePastedSheetText(rawCsv);
        setSheetComparisonRows(parsed);
        await persistSheetComparisonToPortal(parsed, rawCsv);
      } catch (err) {
        console.error("Failed to parse sheet file:", err);
        alert(`Failed to read spreadsheet file: ${err.message}`);
      }
    };
    reader.readAsBinaryString(file);
  };

  // Evaluate comparison between external sheet rows and live allOrders
  const evaluatedComparisonRows = useMemo(() => {
    if (!sheetComparisonRows || sheetComparisonRows.length === 0) return [];

    return sheetComparisonRows.map(sheetRow => {
      const rawName = sheetRow.orderName || '';
      
      // Extract project name & quote name components
      // e.g. "Singita (Gym Lighting)" -> project: "Singita", quote: "Gym Lighting"
      let parsedProjPart = '';
      let parsedQuotePart = '';
      const parenMatch = rawName.match(/^(.*)\((.*)\)(.*)$/);
      if (parenMatch) {
        parsedProjPart = parenMatch[1].trim();
        parsedQuotePart = (parenMatch[2] + ' ' + (parenMatch[3] || '')).trim();
      } else if (rawName.includes('-')) {
        const hyphenParts = rawName.split('-');
        parsedProjPart = hyphenParts[0].trim();
        parsedQuotePart = hyphenParts.slice(1).join('-').trim();
      } else {
        parsedProjPart = rawName.trim();
        parsedQuotePart = rawName.trim();
      }

      const normFullName = normalizeSheetText(rawName);
      const normProjPart = normalizeSheetText(parsedProjPart);
      const normQuotePart = normalizeSheetText(parsedQuotePart);

      // Strict matching against allOrders:
      // Must match on the order's specific quote name, order ID, or exact combined title.
      // NEVER match a different order under the same project.
      let bestMatch = null;

      for (const ord of allOrders) {
        const ordId = normalizeSheetText(ord.id);
        const ordQuote = normalizeSheetText(ord.quote_name);
        const ordProj = normalizeSheetText(ord.projectFullName || ord.projectName);
        const ordCombined = `${ordProj}${ordQuote}`;

        // 1. Combined exact match (e.g. "45victoriapenthousesproductest" === "45victoriapenthousesproductest")
        if (normFullName && (ordCombined === normFullName || normFullName === `${ordQuote}${ordProj}`)) {
          bestMatch = ord;
          break;
        }

        // 2. Exact match of sheet name to order's quote name or order ID
        if (normFullName && (ordQuote === normFullName || ordId === normFullName)) {
          bestMatch = ord;
          break;
        }

        // 3. Exact match of extracted quote part to order's quote name or order ID
        if (normQuotePart && (ordQuote === normQuotePart || ordId === normQuotePart)) {
          bestMatch = ord;
          break;
        }

        // 4. Exact match when project matches AND quote matches
        if (normProjPart && ordProj && ordProj === normProjPart) {
          if (normQuotePart && ordQuote && ordQuote === normQuotePart) {
            bestMatch = ord;
            break;
          }
        }
      }

      if (!bestMatch) {
        return {
          ...sheetRow,
          matchStatus: 'NOT_FOUND',
          portalOrder: null,
          discrepancies: ['Order not found in Portal']
        };
      }


      // Check differences against portal order based on active metric audit toggles
      const discrepancies = [];

      // Status comparison: normalize "7) Complete - Product" -> "complete"
      const normSheetStatus = (sheetRow.status || '').toLowerCase();
      const normPortalStatus = (bestMatch.status || '').toLowerCase();
      let statusMatches = false;
      if (normSheetStatus && normPortalStatus) {
        if (normSheetStatus.includes(normPortalStatus) || normPortalStatus.includes(normSheetStatus)) {
          statusMatches = true;
        } else if (normSheetStatus.includes('complete') && normPortalStatus === 'complete') {
          statusMatches = true;
        } else if (normSheetStatus.includes('pending') && normPortalStatus === 'pending') {
          statusMatches = true;
        } else if (normSheetStatus.includes('ongoing') && normPortalStatus === 'ongoing') {
          statusMatches = true;
        }
      } else if (!normSheetStatus) {
        statusMatches = true; // Not provided in sheet
      }

      if (auditCheckStatus && !statusMatches) {
        discrepancies.push(`Status: Sheet "${sheetRow.status}" vs Portal "${bestMatch.status}"`);
      }

      // Percentage tolerances (within 1%)
      const procDiff = Math.abs((sheetRow.procPct || 0) - (bestMatch.procPct || 0));
      if (auditCheckProc && procDiff > 1) {
        discrepancies.push(`Procured %: Sheet ${sheetRow.procPct}% vs Portal ${bestMatch.procPct || 0}%`);
      }

      const invDiff = Math.abs((sheetRow.invPct || 0) - (bestMatch.invPct || 0));
      if (auditCheckInv && invDiff > 1) {
        discrepancies.push(`Invoiced %: Sheet ${sheetRow.invPct}% vs Portal ${bestMatch.invPct || 0}%`);
      }

      const delDiff = Math.abs((sheetRow.delPct || 0) - (bestMatch.delPct || 0));
      if (auditCheckDel && delDiff > 1) {
        discrepancies.push(`Delivered %: Sheet ${sheetRow.delPct}% vs Portal ${bestMatch.delPct || 0}%`);
      }

      return {
        ...sheetRow,
        matchStatus: discrepancies.length === 0 ? 'IN_SYNC' : 'DISCREPANCY',
        portalOrder: bestMatch,
        discrepancies,
        statusMatches,
        procDiff,
        invDiff,
        delDiff
      };
    });
  }, [sheetComparisonRows, allOrders, auditCheckStatus, auditCheckProc, auditCheckInv, auditCheckDel]);

  // Statistics for comparison
  const comparisonStats = useMemo(() => {
    const total = evaluatedComparisonRows.length;
    const inSync = evaluatedComparisonRows.filter(r => r.matchStatus === 'IN_SYNC').length;
    const discrepancies = evaluatedComparisonRows.filter(r => r.matchStatus === 'DISCREPANCY').length;
    const notFound = evaluatedComparisonRows.filter(r => r.matchStatus === 'NOT_FOUND').length;
    return { total, inSync, discrepancies, notFound };
  }, [evaluatedComparisonRows]);

  // Filtered and Sorted comparison rows for display
  const filteredComparisonRows = useMemo(() => {
    let list = evaluatedComparisonRows;

    if (sheetComparisonFilterTab === 'discrepancies') {
      list = list.filter(r => r.matchStatus === 'DISCREPANCY');
    } else if (sheetComparisonFilterTab === 'not_found') {
      list = list.filter(r => r.matchStatus === 'NOT_FOUND');
    } else if (sheetComparisonFilterTab === 'in_sync') {
      list = list.filter(r => r.matchStatus === 'IN_SYNC');
    }

    if (sheetComparisonSearch && sheetComparisonSearch.trim()) {
      const q = sheetComparisonSearch.toLowerCase().trim();
      list = list.filter(r => 
        (r.orderName || '').toLowerCase().includes(q) ||
        (r.status || '').toLowerCase().includes(q) ||
        (r.portalOrder?.id || '').toLowerCase().includes(q) ||
        (r.portalOrder?.quote_name || '').toLowerCase().includes(q) ||
        (r.portalOrder?.projectName || '').toLowerCase().includes(q)
      );
    }

    // Sort list according to sheetSortField & sheetSortDirection
    return [...list].sort((a, b) => {
      let valA = '';
      let valB = '';

      switch (sheetSortField) {
        case 'orderName':
          valA = (a.orderName || '').toLowerCase();
          valB = (b.orderName || '').toLowerCase();
          break;
        case 'portalOrder':
          valA = (a.portalOrder?.quote_name || a.portalOrder?.id || '').toLowerCase();
          valB = (b.portalOrder?.quote_name || b.portalOrder?.id || '').toLowerCase();
          break;
        case 'status':
          valA = (a.status || '').toLowerCase();
          valB = (b.status || '').toLowerCase();
          break;
        case 'procPct':
          valA = a.procPct || 0;
          valB = b.procPct || 0;
          break;
        case 'invPct':
          valA = a.invPct || 0;
          valB = b.invPct || 0;
          break;
        case 'delPct':
          valA = a.delPct || 0;
          valB = b.delPct || 0;
          break;
        case 'matchStatus':
          // Sort by NOT_FOUND (1), DISCREPANCY (2), IN_SYNC (3)
          const rank = { NOT_FOUND: 1, DISCREPANCY: 2, IN_SYNC: 3 };
          valA = rank[a.matchStatus] || 4;
          valB = rank[b.matchStatus] || 4;
          break;
        default:
          valA = (a.orderName || '').toLowerCase();
          valB = (b.orderName || '').toLowerCase();
      }

      if (valA < valB) return sheetSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sheetSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [evaluatedComparisonRows, sheetComparisonFilterTab, sheetComparisonSearch, sheetSortField, sheetSortDirection]);

  // Download Discrepancy Report as Excel
  const handleExportComparisonExcel = () => {
    if (evaluatedComparisonRows.length === 0) {
      alert("No comparison rows to export.");
      return;
    }

    const reportData = evaluatedComparisonRows.map(r => ({
      "Sheet Order Name": r.orderName,
      "Match Status": r.matchStatus === 'IN_SYNC' ? 'In Sync' : r.matchStatus === 'DISCREPANCY' ? 'Discrepancy' : 'Not Found',
      "Matched Portal Project": r.portalOrder ? (r.portalOrder.projectFullName || r.portalOrder.projectName) : '—',
      "Matched Portal Order ID": r.portalOrder ? r.portalOrder.id : '—',
      "Matched Portal Quote Name": r.portalOrder ? (r.portalOrder.quote_name || 'General Spec') : '—',
      "Sheet Status": r.status || '—',
      "Portal Status": r.portalOrder ? r.portalOrder.status : '—',
      "Sheet Procured %": `${r.procPct}%`,
      "Portal Procured %": r.portalOrder ? `${r.portalOrder.procPct || 0}%` : '—',
      "Sheet Invoiced %": `${r.invPct}%`,
      "Portal Invoiced %": r.portalOrder ? `${r.portalOrder.invPct || 0}%` : '—',
      "Sheet Delivered %": `${r.delPct}%`,
      "Portal Delivered %": r.portalOrder ? `${r.portalOrder.delPct || 0}%` : '—',
      "Discrepancies Summary": r.discrepancies.join(' | ')
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(reportData);
    XLSX.utils.book_append_sheet(wb, ws, "Sheet Comparison Audit");
    XLSX.writeFile(wb, `SalesTracker_Sheet_Actuals_Comparison_${new Date().toISOString().split('T')[0]}.xlsx`);
  };



  // SAVE NEW DOCUMENT RUN TO HISTORY
  const handleSaveDocumentToHistory = () => {
    const proj = projects[selectedProjectKey];
    if (!proj) return;

    const docItems = activeOrderItems.map(item => ({
      id: item.id,
      code: item.code,
      description: item.description,
      brand: item.brand,
      type: item.type,
      area: item.area,
      floor: item.floor,
      dimming: item.dimming,
      qtyAction: Number(actionQuantities[item.id]) !== undefined ? Number(actionQuantities[item.id]) : Number(item.qty),
      unitRetailAction: Number(priceOverrides[item.id]) !== undefined ? Number(priceOverrides[item.id]) : Number(item.unitRetail)
    }));

    const newDocId = activeDocType.toUpperCase().substring(0, 3) + '-' + selectedOrderId + '-' + (orderDocumentsHistory.length + 1);
    const newDoc = {
      id: newDocId,
      type: activeDocType,
      dateCreated: new Date().toLocaleDateString('en-GB'),
      customTerms,
      items: docItems
    };

    const updatedHistory = [...orderDocumentsHistory, newDoc];
    setOrderDocumentsHistory(updatedHistory);

    // Auto-save to parent order container in global state
    const updatedOrders = (proj.orders || []).map(o => {
      if (o.id === selectedOrderId) {
        return {
          ...o,
          documents: updatedHistory
        };
      }
      return o;
    });
    updateProject(selectedProjectKey, 'orders', updatedOrders);

    alert(`Successfully saved ${activeDocType.toUpperCase()} document (${newDocId}) to order history!`);
  };

  // Create a brand-new Purchase Order / Quotation
  const handleCreatePo = async (e) => {
    e.preventDefault();
    if (isSubmittingPo) return;
    setIsSubmittingPo(true);

    try {
      const proj = projects[newPoForm.projectKey];
      if (!proj) return;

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

      const newOrder = {
        id: newPoId,
        supplier: newPoForm.supplier,
        items: 1,
        value: 1500,
        paid: 0,
        outstanding: 1500,
        status: newPoForm.status,
        eta: newPoForm.eta,
        costValue: 900,
        discount: 0,
        itemsList: [
          {
            id: 'I-' + Date.now(),
            qty: 1,
            type: 'DL-01',
            code: '28402 9240 W',
            description: 'Default Downlight Spec fixture',
            floor: 'Ground',
            area: 'Lobby',
            dimming: 'Non-dim',
            brand: 'Delta Light',
            supplier: newPoForm.supplier,
            unitCost: 900,
            unitTrade: 1200,
            unitRetail: 1500,
            selection: 'Selection',
            stockStatus: 'Ordered'
          }
        ]
      };

      const updatedOrders = [...(proj.orders || []), newOrder];
      await updateProject(newPoForm.projectKey, 'orders', updatedOrders);
      
      setShowCreatePoModal(false);
      handleOpenWorkspace({
        ...newOrder,
        projectKey: newPoForm.projectKey,
        projectName: proj.name,
        projectClient: proj.client
      });
    } catch (err) {
      console.error('Error creating sales order:', err);
    } finally {
      setIsSubmittingPo(false);
    }
  };

  return (
    <div className="animation-fade-in" style={{ width: '100%', maxWidth: '1600px', margin: '0 auto', padding: '0 4px' }}>
      
      {/* STYLE INJECTION FOR PREMIUM CLEAN DOCUMENT PRINTING & GS-CELLS */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #print-document-canvas, #print-document-canvas * {
            visibility: visible !important;
          }
          #print-document-canvas {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            box-shadow: none !important;
            background: white !important;
            color: #0f172a !important;
          }
        }
        .gs-cell-input {
          width: 100% !important;
          height: 100% !important;
          min-height: 32px !important;
          border: none !important;
          border-radius: 0 !important;
          background: transparent !important;
          color: var(--text-primary) !important;
          padding: 6px 8px !important;
          margin: 0 !important;
          font-size: 11.5px !important;
          font-family: inherit !important;
          outline: none !important;
          text-align: inherit !important;
          transition: box-shadow 0.1s ease, background-color 0.1s ease !important;
        }
        .gs-cell-input:focus {
          background-color: var(--bg-secondary) !important;
          box-shadow: inset 0 0 0 2px var(--text-info) !important;
        }
        .gs-cell-select {
          width: 100% !important;
          height: 100% !important;
          min-height: 32px !important;
          border: none !important;
          border-radius: 0 !important;
          background: transparent !important;
          color: var(--text-primary) !important;
          padding: 4px 8px !important;
          margin: 0 !important;
          font-size: 11.5px !important;
          font-family: inherit !important;
          outline: none !important;
          transition: box-shadow 0.1s ease, background-color 0.1s ease !important;
        }
        .gs-cell-select:focus {
          background-color: var(--bg-secondary) !important;
          box-shadow: inset 0 0 0 2px var(--text-info) !important;
        }
      `}</style>

      {/* HEADER BANNER */}
      {selectedOrderId === null ? (
        isMobile ? (
          <MobileSalesViewer orders={sortedOrders} kpis={kpis} onRefresh={refreshProjects} />
        ) : (
        <>
          <div style={{ background: 'transparent', marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                  <span style={{ 
                    display: 'inline-flex', 
                    alignItems: 'center', 
                    padding: '3px 8px', 
                    borderRadius: '4px', 
                    fontSize: '11px', 
                    fontWeight: 700, 
                    letterSpacing: '0.08em', 
                    textTransform: 'uppercase', 
                    background: '#f1f5f9', 
                    color: '#475569', 
                    border: '1px solid #e2e8f0' 
                  }}>
                    SALES SUITE
                  </span>
                  <span style={{ fontSize: '11.5px', color: '#64748b' }}>
                    Central Quotations, Production Pipeline & Area-by-Area BOQ Builder
                  </span>
                </div>
                <h1 style={{ margin: '0 0 14px 0', fontSize: '20px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em' }}>
                  Sales Tracker Hub
                </h1>

                {/* VIEW MODE TOGGLE BUTTONS */}
                <div style={{ display: 'inline-flex', gap: '4px', background: '#f8fafc', padding: '3px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <button
                    type="button"
                    onClick={() => setViewMode('ledger')}
                    className="btn btn-sm"
                    style={{
                      padding: '6px 14px',
                      fontSize: '12px',
                      fontWeight: 600,
                      borderRadius: '6px',
                      border: 'none',
                      background: viewMode === 'ledger' ? '#0f172a' : 'transparent',
                      color: viewMode === 'ledger' ? '#ffffff' : '#64748b',
                      transition: 'all 0.15s ease',
                      boxShadow: viewMode === 'ledger' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none'
                    }}
                  >
                    Orders Ledger ({sortedOrders.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('pipeline')}
                    className="btn btn-sm"
                    style={{
                      padding: '6px 14px',
                      fontSize: '12px',
                      fontWeight: 600,
                      borderRadius: '6px',
                      border: 'none',
                      background: viewMode === 'pipeline' ? '#0f172a' : 'transparent',
                      color: viewMode === 'pipeline' ? '#ffffff' : '#64748b',
                      transition: 'all 0.15s ease',
                      boxShadow: viewMode === 'pipeline' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none'
                    }}
                  >
                    Deposit Pipeline Manager ({preDepositOrders.length})
                    {preDepositOrders.filter(o => !o.expected_deposit_month || o.expected_deposit_month === 'TBC').length > 0 && (
                      <span style={{ 
                        marginLeft: '6px', 
                        background: viewMode === 'pipeline' ? 'rgba(255,255,255,0.2)' : '#fee2e2', 
                        color: viewMode === 'pipeline' ? '#ffffff' : '#b91c1c', 
                        padding: '1px 6px', 
                        borderRadius: '10px', 
                        fontSize: '10.5px', 
                        fontWeight: 700 
                      }}>
                        {preDepositOrders.filter(o => !o.expected_deposit_month || o.expected_deposit_month === 'TBC').length} TBC
                      </span>
                    )}
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                {projectFilterKey !== 'All' && (
                  <button 
                    className="btn btn-sm" 
                    onClick={() => setProjectFilterKey('All')}
                    style={{ 
                      fontSize: '12px', 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '6px', 
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      color: '#64748b',
                      borderRadius: '8px',
                      padding: '6px 12px'
                    }}
                  >
                    Clear Filter ({projectFilterKey}) ×
                  </button>
                )}
                
                <button 
                  type="button"
                  className="btn btn-sm" 
                  onClick={() => navigate('/debtors-hub')}
                  style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '6px', 
                    background: '#ffffff', 
                    color: '#0f172a', 
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '6px 12px',
                    fontSize: '12px',
                    fontWeight: 600,
                    boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
                  }}
                  title="Open Debtors & Billing Forecast Hub (Dynamic Pivot: Division -> Project -> Order)"
                >
                  <TrendingUp size={14} color="#64748b" /> Debtors Forecast Hub
                </button>

                <button 
                  type="button"
                  className="btn btn-sm" 
                  onClick={() => setShowClientDocModal(true)}
                  style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '6px', 
                    background: '#0f172a', 
                    color: '#ffffff', 
                    border: '1px solid #0f172a',
                    borderRadius: '8px',
                    padding: '6px 14px',
                    fontSize: '12px',
                    fontWeight: 600,
                    boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                  }}
                  title="Generate Statements, Progress Reports and Client Documents"
                >
                  <FileText size={14} /> Generate Document
                </button>
              </div>
            </div>
          </div>
          {viewMode === 'ledger' ? (
            <>
              {/* Date range filter banner */}
          <div style={{ 
            display: 'flex', 
            flexWrap: 'wrap', 
            gap: '12px', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            background: '#ffffff', 
            border: '1px solid #e2e8f0', 
            borderRadius: '12px', 
            padding: '12px 16px', 
            marginBottom: '20px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Date Range
              </span>
              <div style={{ display: 'flex', gap: '4px', background: '#f8fafc', padding: '2px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                {['All Time', 'Last Week', 'Last 30 Days', 'Financial Year'].map(preset => {
                  const isActive = datePreset === preset;
                  return (
                    <button
                      key={preset}
                      onClick={() => applyPreset(preset)}
                      type="button"
                      style={{ 
                        padding: '4px 10px', 
                        fontSize: '11.5px', 
                        fontWeight: 600,
                        borderRadius: '4px',
                        border: 'none',
                        background: isActive ? '#0f172a' : 'transparent',
                        color: isActive ? '#ffffff' : '#64748b',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '11.5px', color: '#64748b' }}>Custom:</span>
              <input
                type="date"
                className="form-control"
                style={{ width: '130px', height: '30px', padding: '2px 8px', fontSize: '11.5px', borderRadius: '6px', border: '1px solid #e2e8f0', background: '#ffffff', color: '#0f172a' }}
                value={startDate}
                onChange={e => { setStartDate(e.target.value); setDatePreset('Custom'); }}
              />
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>to</span>
              <input
                type="date"
                className="form-control"
                style={{ width: '130px', height: '30px', padding: '2px 8px', fontSize: '11.5px', borderRadius: '6px', border: '1px solid #e2e8f0', background: '#ffffff', color: '#0f172a' }}
                value={endDate}
                onChange={e => { setEndDate(e.target.value); setDatePreset('Custom'); }}
              />
            </div>
          </div>
          {/* KPI STATS GRID */}
          {/* KPI STATS GRID */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px', marginBottom: '20px' }}>
            {/* Total Orders Card */}
            <div 
              onClick={() => setActiveKpiFilter(activeKpiFilter === 'all' ? null : 'all')}
              style={{ 
                background: '#ffffff', 
                border: activeKpiFilter === 'all' ? '1.5px solid #0f172a' : '1px solid #e2e8f0', 
                borderRadius: '12px', 
                padding: '16px 18px', 
                cursor: 'pointer',
                boxShadow: activeKpiFilter === 'all' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Total Orders
                </span>
                <span style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  padding: '1px 6px', 
                  borderRadius: '4px', 
                  fontSize: '10px', 
                  fontWeight: 600, 
                  background: '#f1f5f9', 
                  color: '#475569' 
                }}>
                  {kpis.all.qty} docs
                </span>
              </div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em', fontFamily: 'monospace' }}>
                R {formatNum2(kpis.all.value)}
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: '6px' }}>
                <span>Paid: <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>R {formatNum2(kpis.all.paid)}</strong></span>
                <span>Bal: <strong style={{ color: '#64748b', fontFamily: 'monospace' }}>R {formatNum2(kpis.all.outstanding)}</strong></span>
              </div>
            </div>

            {/* Pending Orders Card */}
            <div 
              onClick={() => setActiveKpiFilter(activeKpiFilter === 'pending' ? null : 'pending')}
              style={{ 
                background: '#ffffff', 
                border: activeKpiFilter === 'pending' ? '1.5px solid #0f172a' : '1px solid #e2e8f0', 
                borderRadius: '12px', 
                padding: '16px 18px', 
                cursor: 'pointer',
                boxShadow: activeKpiFilter === 'pending' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Pending Orders
                </span>
                <span style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  padding: '1px 6px', 
                  borderRadius: '4px', 
                  fontSize: '10px', 
                  fontWeight: 600, 
                  background: '#fef3c7', 
                  color: '#b45309' 
                }}>
                  {kpis.pending.qty} docs
                </span>
              </div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em', fontFamily: 'monospace' }}>
                R {formatNum2(kpis.pending.value)}
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: '6px' }}>
                <span>Paid: <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>R {formatNum2(kpis.pending.paid)}</strong></span>
                <span>Bal: <strong style={{ color: '#64748b', fontFamily: 'monospace' }}>R {formatNum2(kpis.pending.outstanding)}</strong></span>
              </div>
            </div>

            {/* Active Orders Card */}
            <div 
              onClick={() => setActiveKpiFilter(activeKpiFilter === 'active' ? null : 'active')}
              style={{ 
                background: '#ffffff', 
                border: activeKpiFilter === 'active' ? '1.5px solid #0f172a' : '1px solid #e2e8f0', 
                borderRadius: '12px', 
                padding: '16px 18px', 
                cursor: 'pointer',
                boxShadow: activeKpiFilter === 'active' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Active Orders
                </span>
                <span style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  padding: '1px 6px', 
                  borderRadius: '4px', 
                  fontSize: '10px', 
                  fontWeight: 600, 
                  background: '#dcfce7', 
                  color: '#15803d' 
                }}>
                  {kpis.active.qty} docs
                </span>
              </div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em', fontFamily: 'monospace' }}>
                R {formatNum2(kpis.active.value)}
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: '6px' }}>
                <span>Paid: <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>R {formatNum2(kpis.active.paid)}</strong></span>
                <span>Bal: <strong style={{ color: '#64748b', fontFamily: 'monospace' }}>R {formatNum2(kpis.active.outstanding)}</strong></span>
              </div>
            </div>

            {/* Complete Orders Card */}
            <div 
              onClick={() => setActiveKpiFilter(activeKpiFilter === 'complete' ? null : 'complete')}
              style={{ 
                background: '#ffffff', 
                border: activeKpiFilter === 'complete' ? '1.5px solid #0f172a' : '1px solid #e2e8f0', 
                borderRadius: '12px', 
                padding: '16px 18px', 
                cursor: 'pointer',
                boxShadow: activeKpiFilter === 'complete' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)',
                transition: 'all 0.15s ease'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Complete Orders
                </span>
                <span style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  padding: '1px 6px', 
                  borderRadius: '4px', 
                  fontSize: '10px', 
                  fontWeight: 600, 
                  background: '#f1f5f9', 
                  color: '#475569' 
                }}>
                  {kpis.complete.qty} docs
                </span>
              </div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em', fontFamily: 'monospace' }}>
                R {formatNum2(kpis.complete.value)}
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: '6px' }}>
                <span>Paid: <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>R {formatNum2(kpis.complete.paid)}</strong></span>
                <span>Bal: <strong style={{ color: '#64748b', fontFamily: 'monospace' }}>R {formatNum2(kpis.complete.outstanding)}</strong></span>
              </div>
            </div>
          </div>


          {/* SEARCH, FILTER & LEDGER GRID */}
          <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: 'var(--bg-primary)' }}>
            
            {/* TIER 1: TOP FILTER TOOLBAR */}
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '10px', flex: 1, minWidth: '300px' }}>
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
                  
                  {/* OPTION 3: SUB-ORDER HIERARCHY FILTER TOGGLE */}
                  <SearchableFilterDropdown 
                    value={subOrderFilter}
                    onChange={setSubOrderFilter}
                    options={[
                      { value: 'All', label: 'All Orders' },
                      { value: 'Master', label: 'Master Only' },
                      { value: 'Sub', label: 'Sub-Orders Only' }
                    ]}
                    allLabel="All Orders"
                    width="145px"
                  />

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
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    Showing <strong>{filteredOrders.length}</strong> active sales records
                  </div>
                  <TableViewOptions 
                    storageKey="salestracker"
                    columns={ST_TABLE_COLUMNS}
                    visibleColumns={visibleColumns}
                    onToggleColumn={handleToggleColumn}
                    density={tableDensity}
                    onChangeDensity={handleChangeDensity}
                  />
                </div>
              </div>

              {/* BULK OPERATIONS CONTROL BAR */}
              <div 
                style={{ 
                  background: 'var(--bg-secondary)', 
                  border: '1px solid var(--border-strong)', 
                  borderRadius: '8px', 
                  padding: '12px 16px', 
                  marginBottom: '15px', 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  flexWrap: 'wrap', 
                  gap: '12px' 
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  ⚙️ Bulk Document Operations ({selectedOrders.length} orders selected)
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button 
                    type="button" 
                    className="btn btn-sm btn-outline" 
                    onClick={handleBulkExcelExport}
                    disabled={selectedOrders.length === 0}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', height: '30px', fontSize: '12px' }}
                  >
                    📥 Export Selected to Excel
                  </button>

                  <span style={{ borderLeft: '1px solid var(--border)', height: '20px', margin: '0 4px' }}></span>

                  <label 
                    className="btn btn-sm btn-secondary" 
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', height: '30px', margin: 0, fontSize: '12px', background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
                  >
                    🔍 1. Extract Reconciliation Template
                    <input 
                      type="file" 
                      accept=".xlsx, .xls" 
                      onChange={handleGenerateReconciliationTemplate} 
                      style={{ display: 'none' }} 
                    />
                  </label>

                  <label 
                    className="btn btn-sm btn-primary" 
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', height: '30px', margin: 0, fontSize: '12px' }}
                  >
                    📤 2. Upload Reconciled Overwrite Sheet
                    <input 
                      type="file" 
                      accept=".xlsx, .xls" 
                      onChange={handleBulkExcelImport} 
                      style={{ display: 'none' }} 
                    />
                  </label>

                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setShowAuditModal(true)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', height: '30px', margin: 0, fontSize: '12px', background: '#7c3aed', color: '#ffffff', border: 'none', borderRadius: '4px', fontWeight: 700 }}
                  >
                    🔍 3. Live Read-Only Audit Heatmap
                  </button>

                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setShowSheetComparisonModal(true)}
                    style={{ 
                      display: 'inline-flex', 
                      alignItems: 'center', 
                      gap: '6px', 
                      height: '30px', 
                      margin: 0, 
                      fontSize: '12px', 
                      background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)', 
                      color: '#ffffff', 
                      border: 'none', 
                      borderRadius: '4px', 
                      fontWeight: 700,
                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                    }}
                    title="Paste or upload tracking sheet to compare against live Portal order actuals"
                  >
                    📊 4. Compare External Sheet Actuals
                    {sheetComparisonRows.length > 0 && (
                      <span style={{ background: 'rgba(255,255,255,0.25)', padding: '1px 6px', borderRadius: '10px', fontSize: '11px' }}>
                        {sheetComparisonRows.length}
                      </span>
                    )}
                  </button>
                </div>

              </div>

              {/* TIER 2: ORDERS LEDGER FULL-BLEED TABLE */}
              <div style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: '68vh', position: 'relative' }}>
                <table className={`table ${tableDensity === 'compact' ? 'density-compact' : ''}`} style={{ margin: 0, width: '100%', fontSize: tableDensity === 'compact' ? '11.5px' : '12.5px', borderCollapse: 'collapse' }}>
                  <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: '#f8fafc' }}>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                      <th style={{ width: '40px', textAlign: 'center', padding: '10px 8px', fontSize: '11px', fontWeight: 600, color: '#64748b' }}>
                        <input 
                          type="checkbox" 
                          checked={sortedOrders.length > 0 && selectedOrders.length === sortedOrders.length}
                          onChange={e => {
                            if (e.target.checked) {
                              setSelectedOrders(sortedOrders.map(o => `${o.projectKey}_${o.id}`));
                            } else {
                              setSelectedOrders([]);
                            }
                          }}
                        />
                      </th>
                      <th onClick={() => handleSort('id')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order ID {renderSortIcon('id')}</div>
                      </th>
                      <th onClick={() => handleSort('quote_name')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order Name {renderSortIcon('quote_name')}</div>
                      </th>
                      {visibleColumns.project !== false && (
                        <th onClick={() => handleSort('project')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Linked Project {renderSortIcon('project')}</div>
                        </th>
                      )}
                      {visibleColumns.client !== false && (
                        <th onClick={() => handleSort('client')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Client {renderSortIcon('client')}</div>
                        </th>
                      )}
                      {visibleColumns.pm !== false && (
                        <th onClick={() => handleSort('pm')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Project Manager {renderSortIcon('pm')}</div>
                        </th>
                      )}
                      {visibleColumns.margin !== false && (
                        <th onClick={() => handleSort('margin')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', background: isSupplierMarginMode ? '#fee2e2' : undefined }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: isSupplierMarginMode ? '#b91c1c' : undefined }}>
                            {isSupplierMarginMode ? '🔒 Factory Margin' : 'Margin'} {renderSortIcon('margin')}
                          </div>
                        </th>
                      )}
                      {visibleColumns.value !== false && (
                        <th onClick={() => handleSort('value')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order Value {renderSortIcon('value')}</div>
                        </th>
                      )}
                      {visibleColumns.paid !== false && (
                        <th onClick={() => handleSort('paid')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Paid {renderSortIcon('paid')}</div>
                        </th>
                      )}
                      {visibleColumns.outstanding !== false && (
                        <th onClick={() => handleSort('outstanding')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Balance {renderSortIcon('outstanding')}</div>
                        </th>
                      )}
                      {visibleColumns.status !== false && (
                        <th onClick={() => handleSort('status')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Status {renderSortIcon('status')}</div>
                        </th>
                      )}
                      {visibleColumns.paymentStatus !== false && (
                        <th onClick={() => handleSort('paymentStatus')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Payment {renderSortIcon('paymentStatus')}</div>
                        </th>
                      )}
                      {visibleColumns.procPct !== false && (
                        <th onClick={() => handleSort('procPct')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Proc % {renderSortIcon('procPct')}</div>
                        </th>
                      )}
                      {visibleColumns.invPct !== false && (
                        <th onClick={() => handleSort('invPct')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Inv % {renderSortIcon('invPct')}</div>
                        </th>
                      )}
                      {visibleColumns.delPct !== false && (
                        <th onClick={() => handleSort('delPct')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Del % {renderSortIcon('delPct')}</div>
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedOrders.map(o => {
                      const cost = isSupplierMarginMode ? (o.supplierCostValue || o.costValue || 0) : (o.costValue || 0);
                      const retail = o.value || 0;
                      const margin = retail > 0 ? Math.round(((retail - cost) / retail) * 100) : 0;
                      const isLowMargin = margin < 39;
                      const isSelected = selectedOrders.includes(`${o.projectKey}_${o.id}`);
                      const isSub = checkIsSubOrder(o);
                      const childSubs = (!isSub && subOrdersByParent[o.id]) || [];
                      const hasChildSubs = childSubs.length > 0;
                      const isExpanded = expandedMasterOrders.has(o.id);

                      return (
                        <React.Fragment key={o.id}>
                        <tr 
                          className="clickable" 
                          onClick={() => handleOpenWorkspace(o)}
                          style={{ 
                            background: isSelected ? 'rgba(59, 130, 246, 0.08)' : (hasChildSubs ? 'rgba(59, 130, 246, 0.02)' : 'transparent'),
                            borderLeft: hasChildSubs ? '3px solid #3b82f6' : (isSub ? '3px solid #8b5cf6' : '3px solid transparent')
                          }}
                        >
                          <td style={{ textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                            <input 
                              type="checkbox" 
                              checked={isSelected}
                              onChange={e => {
                                const key = `${o.projectKey}_${o.id}`;
                                if (e.target.checked) {
                                  setSelectedOrders(prev => [...prev, key]);
                                } else {
                                  setSelectedOrders(prev => prev.filter(k => k !== key));
                                }
                              }}
                            />
                          </td>
                          <td style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-info)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              {hasChildSubs && (
                                <button
                                  type="button"
                                  className="btn-ghost"
                                  style={{
                                    padding: 0,
                                    height: '18px',
                                    width: '18px',
                                    borderRadius: '4px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: isExpanded ? 'var(--text-primary)' : 'var(--text-tertiary)',
                                    background: isExpanded ? 'rgba(255, 255, 255, 0.06)' : 'transparent',
                                    border: 'none',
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
                              <span title={o.id} style={{ display: 'inline-block', maxWidth: '125px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{formatCompactOrderId(o.id, o.po_number || o.poNumber)}</span>
                              {hasChildSubs && (
                                <span 
                                  style={{ 
                                    fontSize: '9.5px', 
                                    padding: '1px 6px', 
                                    borderRadius: '3px', 
                                    border: '1px solid var(--border)', 
                                    background: 'var(--bg-secondary)', 
                                    color: 'var(--text-secondary)', 
                                    fontWeight: 600,
                                    letterSpacing: '0.02em'
                                  }}
                                >
                                  Master · {childSubs.length} {childSubs.length === 1 ? 'Phase' : 'Phases'}
                                </span>
                              )}
                              {isSub && (
                                <span 
                                  style={{ 
                                    fontSize: '9.5px', 
                                    padding: '1px 6px', 
                                    borderRadius: '3px', 
                                    border: '1px solid var(--border)', 
                                    background: 'var(--bg-secondary)', 
                                    color: 'var(--text-secondary)', 
                                    fontWeight: 600 
                                  }}
                                >
                                  Phase
                                </span>
                              )}
                            </div>
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            {o.quote_name || 'General Spec'}
                            {(o.phase_name || o.phaseName) && (
                              <span style={{ display: 'block', fontSize: '10.5px', color: '#8b5cf6', fontWeight: 500 }}>
                                {o.phase_name || o.phaseName}
                              </span>
                            )}
                          </td>
                          <td style={{ fontWeight: 600, color: 'var(--text-info)', cursor: 'pointer', textDecoration: 'underline' }} onClick={(e) => { e.stopPropagation(); navigate(`/projects/${o.projectKey}`); }}>{o.projectFullName || o.projectName}</td>
                          <td onClick={(e) => e.stopPropagation()}>
                            <ClientPeekCard clientName={(o.clientCompany || o.projectClient)} style={{ fontSize: '12px' }} />
                          </td>
                          <td style={{ fontWeight: 600 }}>{o.projectPm || '—'}</td>
                          <td style={{ 
                            fontWeight: 700, 
                            color: isSupplierMarginMode ? '#ef4444' : (isLowMargin ? 'var(--text-danger)' : 'var(--text-success)'),
                            background: isSupplierMarginMode ? 'rgba(239, 68, 68, 0.05)' : undefined
                          }}>
                            {margin}% {isLowMargin && !isSupplierMarginMode && <AlertTriangle size={12} style={{ display: 'inline', marginLeft: '3px' }} />}
                            {isSupplierMarginMode && <Lock size={11} style={{ display: 'inline', marginLeft: '4px' }} />}
                          </td>
                          <td style={{ fontWeight: 600 }}>R {formatNum2(retail)}</td>
                          <td style={{ color: 'var(--text-success)' }}>R {formatNum2((o.paid || 0))}</td>
                          <td style={{ fontWeight: 600, color: (o.outstanding || 0) > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)' }}>
                            R {formatNum2((o.outstanding || 0))}
                          </td>
                          <td>
                            <span className={`badge ${statusColor[o.status] || 'b-default'}`}>{o.status}</span>
                          </td>
                          <td>
                            <span className={`badge ${
                                o.paymentStatus === 'Fully Paid' ? 'b-success' : o.paymentStatus === 'Partially Paid' ? 'b-warning' : 'b-danger'
                              }`}>{o.paymentStatus}</span>
                          </td>
                          <td>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', fontWeight: 600, padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--border)', background: 'rgba(74, 222, 128, 0.08)', color: '#4ade80' }}>
                              Proc: {o.procPct || 0}%
                            </div>
                          </td>
                          <td>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', fontWeight: 600, padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--border)', background: 'rgba(245, 158, 11, 0.08)', color: '#f59e0b' }}>
                              Inv: {o.invPct || 0}%
                            </div>
                          </td>
                          <td>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', fontWeight: 600, padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--border)', background: 'rgba(96, 165, 250, 0.08)', color: '#60a5fa' }}>
                              Del: {o.delPct || 0}%
                            </div>
                          </td>
                        </tr>

                        {/* EXPANDED SUB-ORDER CHILDREN ROWS */}
                        {hasChildSubs && isExpanded && subOrderFilter === 'All' && childSubs.map(sub => {
                          const subCost = isSupplierMarginMode ? (sub.supplierCostValue || sub.costValue || 0) : (sub.costValue || 0);
                          const subRetail = sub.value || 0;
                          const subMargin = subRetail > 0 ? Math.round(((subRetail - subCost) / subRetail) * 100) : 0;
                          const subIsLowMargin = subMargin < 39;
                          const subIsSelected = selectedOrders.includes(`${sub.projectKey}_${sub.id}`);

                          return (
                            <tr
                              key={sub.id}
                              className="clickable"
                              onClick={() => handleOpenWorkspace(sub)}
                              style={{
                                background: subIsSelected ? 'rgba(59, 130, 246, 0.08)' : 'rgba(255, 255, 255, 0.015)',
                                borderLeft: subIsSelected ? '3px solid #3b82f6' : '3px solid transparent'
                              }}
                            >
                              <td style={{ textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                                <input
                                  type="checkbox"
                                  checked={subIsSelected}
                                  onChange={e => {
                                    const key = `${sub.projectKey}_${sub.id}`;
                                    if (e.target.checked) setSelectedOrders(prev => [...prev, key]);
                                    else setSelectedOrders(prev => prev.filter(k => k !== key));
                                  }}
                                />
                              </td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, paddingLeft: '32px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                  <span style={{ color: 'var(--text-tertiary)', fontSize: '11px', userSelect: 'none' }}>↳</span>
                                  <span style={{ color: 'var(--text-secondary)' }}>{sub.id}</span>
                                  <span 
                                    style={{ 
                                      fontSize: '9.5px', 
                                      padding: '1px 6px', 
                                      borderRadius: '3px', 
                                      border: '1px solid var(--border)', 
                                      background: 'var(--bg-secondary)', 
                                      color: 'var(--text-secondary)', 
                                      fontWeight: 600 
                                    }}
                                  >
                                    {sub.phase_name || sub.phaseName || `Phase ${sub.sub_order_index || 1}`}
                                  </span>
                                </div>
                              </td>
                              <td style={{ fontWeight: 600 }}>
                                {sub.quote_name || 'Phase Scope'}
                              </td>
                              <td style={{ color: 'var(--text-secondary)' }}>{sub.projectFullName || sub.projectName}</td>
                              <td onClick={(e) => e.stopPropagation()}>
                                <ClientPeekCard clientName={(sub.clientCompany || sub.projectClient)} style={{ fontSize: '11.5px' }} />
                              </td>
                              <td style={{ color: 'var(--text-secondary)' }}>{sub.projectPm || '—'}</td>
                              <td style={{ fontWeight: 700, color: subMargin < 39 ? 'var(--text-danger)' : 'var(--text-success)' }}>
                                {subMargin}%
                              </td>
                              <td style={{ fontWeight: 600 }}>R {formatNum2(subRetail)}</td>
                              <td style={{ color: 'var(--text-success)' }}>R {formatNum2((sub.paid || 0))}</td>
                              <td style={{ fontWeight: 600, color: (sub.outstanding || 0) > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)' }}>
                                R {formatNum2((sub.outstanding || 0))}
                              </td>
                              <td>
                                <span className={`badge ${statusColor[sub.status] || 'b-default'}`}>{sub.status}</span>
                              </td>
                              <td>
                                <span className={`badge ${
                                  sub.paymentStatus === 'Fully Paid' ? 'b-success' : sub.paymentStatus === 'Partially Paid' ? 'b-warning' : 'b-danger'
                                }`}>{sub.paymentStatus}</span>
                              </td>
                              <td>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', fontWeight: 600, padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--border)', background: 'rgba(74, 222, 128, 0.08)', color: '#4ade80' }}>
                                  Proc: {sub.procPct || 0}%
                                </div>
                              </td>
                              <td>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', fontWeight: 600, padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--border)', background: 'rgba(245, 158, 11, 0.08)', color: '#f59e0b' }}>
                                  Inv: {sub.invPct || 0}%
                                </div>
                              </td>
                              <td>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', fontWeight: 600, padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--border)', background: 'rgba(96, 165, 250, 0.08)', color: '#60a5fa' }}>
                                  Del: {sub.delPct || 0}%
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        </React.Fragment>
                      );
                    })}

                    {isStoreLoading && (
                      <tr>
                        <td colSpan={14} style={{ textAlign: 'center', padding: '48px' }}>
                          <OneToOneLoader size="lg" text="Loading live sales tracker..." />
                        </td>
                      </tr>
                    )}
                    {!isStoreLoading && filteredOrders.length === 0 && (
                      <EmptyStateBanner
                        colSpan={14}
                        title="No sales tracker records found"
                        subtitle="No active quotations or Bills of Quantity match your selected search or filters."
                        onClear={() => { setSearchQuery(''); setFilterStatus('All'); setSubOrderFilter('All'); setProjectFilterKey('All'); }}
                        clearLabel="Reset filters"
                      />
                    )}
                  </tbody>
                </table>
              </div>

              {/* TIER 3: INTEGRATED CARD FOOTER (High-Performance Paged Pagination Toolbar) */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 20px', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Showing <strong>{sortedOrders.length > 0 ? (activePage - 1) * (pageSize === 'All' ? sortedOrders.length : Number(pageSize)) + 1 : 0}</strong>–<strong>{Math.min(activePage * (pageSize === 'All' ? sortedOrders.length : Number(pageSize)), sortedOrders.length)}</strong> of <strong>{sortedOrders.length}</strong> orders
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    <span>Rows per page:</span>
                    <select 
                      value={pageSize} 
                      onChange={e => {
                        const val = e.target.value === 'All' ? 'All' : Number(e.target.value);
                        React.startTransition(() => {
                          setPageSize(val);
                          setCurrentPage(1);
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
                  {pageSize !== 'All' && totalPages > 1 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button 
                        type="button"
                        className="btn btn-ghost btn-sm" 
                        disabled={activePage <= 1} 
                        onClick={() => React.startTransition(() => setCurrentPage(1))}
                        style={{ padding: '4px 8px', fontSize: '11.5px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        title="First Page"
                      >
                        <ChevronsLeft size={13} /> First
                      </button>
                      <button 
                        type="button"
                        className="btn btn-ghost btn-sm" 
                        disabled={activePage <= 1} 
                        onClick={() => React.startTransition(() => setCurrentPage(p => Math.max(1, p - 1)))}
                        style={{ padding: '4px 8px', fontSize: '11.5px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        title="Previous Page"
                      >
                        <ChevronLeft size={13} /> Prev
                      </button>
                      <span style={{ fontSize: '12px', fontWeight: 600, padding: '0 8px', color: 'var(--text-primary)' }}>
                        Page {activePage} of {totalPages}
                      </span>
                      <button 
                        type="button"
                        className="btn btn-ghost btn-sm" 
                        disabled={activePage >= totalPages} 
                        onClick={() => React.startTransition(() => setCurrentPage(p => Math.min(totalPages, p + 1)))}
                        style={{ padding: '4px 8px', fontSize: '11.5px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        title="Next Page"
                      >
                        Next <ChevronRight size={13} />
                      </button>
                      <button 
                        type="button"
                        className="btn btn-ghost btn-sm" 
                        disabled={activePage >= totalPages} 
                        onClick={() => React.startTransition(() => setCurrentPage(totalPages))}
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
        </>
        ) : (
          /* DEPOSIT PIPELINE MANAGER VIEW */
          <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: 'var(--bg-primary)' }}>
            <div style={{ padding: '16px 20px' }}>
              {/* Pipeline Header Summary & Info Banner */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', padding: '16px 20px', background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(217, 119, 6, 0.03) 100%)', borderRadius: '12px', border: '1px solid rgba(245, 158, 11, 0.25)' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span className="badge b-warning" style={{ textTransform: 'uppercase', fontSize: '9px', fontWeight: 800, letterSpacing: '0.5px' }}>Pre-Deposit Pipeline</span>
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Orders pending initial deposit payment</span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    ⚡ Deposit Pipeline & Expected Month Manager
                  </h2>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Assign expected deposit months to feed <strong>Executive KPI 3 (Expected Deposits Pipeline)</strong>. Orders left as <strong>TBC</strong> are strictly kept off monthly KPI columns.
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ background: 'var(--bg-primary)', padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border)', textAlign: 'right' }}>
                    <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 700 }}>Total Order Value (Ex-VAT)</div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
                      R {formatNum2(preDepositOrders.reduce((sum, o) => sum + (Number(o.value) || 0), 0))}
                    </div>
                  </div>
                  <div style={{ background: 'var(--bg-primary)', padding: '8px 14px', borderRadius: '8px', border: '1px solid rgba(245, 158, 11, 0.4)', textAlign: 'right' }}>
                    <div style={{ fontSize: '10px', textTransform: 'uppercase', color: '#f59e0b', fontWeight: 700 }}>Projected Deposit (Ex-VAT)</div>
                    <div style={{ fontSize: '16px', fontWeight: 800, color: '#f59e0b' }}>
                      R {formatNum2(preDepositOrders.reduce((sum, o) => sum + getOrderDepositInfo(o).depositValue, 0))}
                    </div>
                  </div>
                  <div style={{ background: 'var(--bg-primary)', padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border)', textAlign: 'right' }}>
                    <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 700 }}>Scheduled / TBC</div>
                    <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
                      <span style={{ color: 'var(--text-success)' }}>{preDepositOrders.filter(o => o.expected_deposit_month && o.expected_deposit_month !== 'TBC').length}</span>
                      <span style={{ color: 'var(--text-tertiary)', margin: '0 4px' }}>/</span>
                      <span style={{ color: '#ef4444' }}>{preDepositOrders.filter(o => !o.expected_deposit_month || o.expected_deposit_month === 'TBC').length} TBC</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Filters Bar */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                <div style={{ display: 'flex', gap: '10px', flex: 1, minWidth: '300px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <div style={{ position: 'relative', width: '100%', maxWidth: '320px' }}>
                    <Search size={14} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-tertiary)' }} />
                    <input 
                      type="search"
                      placeholder="Search Quote, Order ID, Project, Client or PM..."
                      className="form-control"
                      style={{ paddingLeft: '32px', fontSize: '13px', height: '34px' }}
                      value={pipelineSearch}
                      onChange={e => setPipelineSearch(e.target.value)}
                    />
                  </div>

                  <select 
                    className="form-control"
                    style={{ width: '160px', height: '34px', fontSize: '13px' }}
                    value={pipelinePmFilter}
                    onChange={e => setPipelinePmFilter(e.target.value)}
                  >
                    <option value="All">All PMs ({pmOptions.length})</option>
                    {pmOptions.map(pm => (
                      <option key={pm} value={pm}>{pm}</option>
                    ))}
                  </select>

                  <select 
                    className="form-control"
                    style={{ width: '200px', height: '34px', fontSize: '13px' }}
                    value={pipelineDivFilter}
                    onChange={e => setPipelineDivFilter(e.target.value)}
                  >
                    <option value="All">All Divisions</option>
                    <option value="MODUS PROFESSIONAL ( Ryan )">MODUS PROFESSIONAL ( Ryan )</option>
                    <option value="MODUS SIGNATURE ( Thando )">MODUS SIGNATURE ( Thando )</option>
                    <option value="MADE ( Jon-Peer)">MADE ( Jon-Peer)</option>
                    <option value="LUXELINE">LUXELINE</option>
                    <option value="MODUS PROJECTS ( Dani )">MODUS PROJECTS ( Dani )</option>
                    <option value="PROJECTS (Dani own)">PROJECTS (Dani own)</option>
                    <option value="MOOD STORES">MOOD STORES</option>
                    <option value="INTERNAL - Office">INTERNAL - Office</option>
                    <option value="UNALLOCATED / UNASSIGNED">UNALLOCATED / UNASSIGNED</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => setPipelineTbcOnly(!pipelineTbcOnly)}
                    className="btn btn-sm"
                    style={{
                      height: '34px',
                      padding: '0 12px',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      borderRadius: '6px',
                      border: pipelineTbcOnly ? '1.5px solid #ef4444' : '1px solid var(--border)',
                      background: pipelineTbcOnly ? 'rgba(239, 68, 68, 0.12)' : 'var(--bg-secondary)',
                      color: pipelineTbcOnly ? '#ef4444' : 'var(--text-secondary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: 'pointer'
                    }}
                  >
                    ⚠️ TBC Only ({preDepositOrders.filter(o => !o.expected_deposit_month || o.expected_deposit_month === 'TBC').length})
                  </button>

                  {(pipelineSearch || pipelinePmFilter !== 'All' || pipelineDivFilter !== 'All' || pipelineTbcOnly) && (
                    <button
                      type="button"
                      onClick={() => {
                        setPipelineSearch('');
                        setPipelinePmFilter('All');
                        setPipelineDivFilter('All');
                        setPipelineTbcOnly(false);
                      }}
                      className="btn btn-ghost btn-sm"
                      style={{ height: '34px', fontSize: '12px', color: 'var(--text-secondary)' }}
                    >
                      Clear Filters ×
                    </button>
                  )}
                </div>

                <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Showing {filteredPipelineOrders.length} of {preDepositOrders.length} pre-deposit orders
                </div>
              </div>

            </div>

            {/* TIER 2: Pipeline Orders Full-Bleed Table */}
            <div style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: '68vh', position: 'relative' }}>
              <table className="table" style={{ margin: 0, width: '100%', fontSize: '12.5px', borderCollapse: 'collapse' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: '#f8fafc' }}>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                      <th onClick={() => handlePipelineSort('id')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order ID {renderPipelineSortIcon('id')}</div>
                      </th>
                      <th onClick={() => handlePipelineSort('quote_name')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Quote / Order Name {renderPipelineSortIcon('quote_name')}</div>
                      </th>
                      <th onClick={() => handlePipelineSort('projectName')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Linked Project {renderPipelineSortIcon('projectName')}</div>
                      </th>
                      <th onClick={() => handlePipelineSort('projectClient')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Client {renderPipelineSortIcon('projectClient')}</div>
                      </th>
                      <th onClick={() => handlePipelineSort('projectPm')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Project Manager {renderPipelineSortIcon('projectPm')}</div>
                      </th>
                      <th onClick={() => handlePipelineSort('division')} style={{ cursor: 'pointer', userSelect: 'none', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Division {renderPipelineSortIcon('division')}</div>
                      </th>
                      <th onClick={() => handlePipelineSort('value')} style={{ cursor: 'pointer', userSelect: 'none', textAlign: 'right', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', justifyContent: 'flex-end', width: '100%' }}>Order Value (Ex-VAT) {renderPipelineSortIcon('value')}</div>
                      </th>
                      <th onClick={() => handlePipelineSort('deposit_value')} style={{ cursor: 'pointer', userSelect: 'none', textAlign: 'right', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#b45309', textTransform: 'uppercase', letterSpacing: '0.04em', background: '#fef3c7' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', justifyContent: 'flex-end', width: '100%', color: '#b45309', fontWeight: 700 }}>
                          Projected Deposit {renderPipelineSortIcon('deposit_value')}
                        </div>
                      </th>
                      <th onClick={() => handlePipelineSort('status')} style={{ cursor: 'pointer', userSelect: 'none', textAlign: 'center', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Status {renderPipelineSortIcon('status')}</div>
                      </th>
                      <th onClick={() => handlePipelineSort('expected_deposit_month')} style={{ cursor: 'pointer', userSelect: 'none', minWidth: '220px', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#b45309', textTransform: 'uppercase', letterSpacing: '0.04em', background: '#fef3c7' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#b45309', fontWeight: 700 }}>
                          Expected Deposit Month {renderPipelineSortIcon('expected_deposit_month')}
                        </div>
                      </th>
                      <th style={{ width: '80px', textAlign: 'center', padding: '10px 12px', fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPipelineOrders.map(o => {
                      const retail = Number(o.value) || 0;
                      const { depositValue: depVal, depositPercent: depPct } = getOrderDepositInfo(o);
                      const currentMonth = o.expected_deposit_month || o.expectedDepositMonth || 'TBC';
                      const isTbc = !currentMonth || currentMonth === 'TBC';
                      const isSaving = pipelineSavingId === o.id;
                      const div = mapOrderToDivision(o);

                      return (
                        <tr 
                          key={o.id}
                          style={{
                            background: isTbc ? 'rgba(239, 68, 68, 0.03)' : 'transparent',
                            transition: 'background 0.15s ease'
                          }}
                        >
                          <td style={{ fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-info)' }}>
                            <span title={o.id} style={{ display: 'inline-block', maxWidth: '125px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {formatCompactOrderId(o.id, o.po_number || o.poNumber)}
                            </span>
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            {o.quote_name || o.orderName || o.name || '—'}
                          </td>
                          <td>
                            <span style={{ fontWeight: 600 }}>{o.projectName || '—'}</span>
                          </td>
                          <td onClick={(e) => e.stopPropagation()}>
                            <ClientPeekCard clientName={o.projectClient} style={{ fontSize: '12px' }} />
                          </td>
                          <td>
                            <span className="badge b-secondary" style={{ fontSize: '11px', fontWeight: 600 }}>
                              {o.projectPm || 'Unassigned'}
                            </span>
                          </td>
                          <td style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                            {div}
                          </td>
                          <td style={{ fontWeight: 600, textAlign: 'right', color: 'var(--text-primary)' }}>
                            R {formatNum2(retail)}
                          </td>
                          <td style={{ fontWeight: 700, textAlign: 'right', color: '#f59e0b', background: 'rgba(245, 158, 11, 0.03)' }}>
                            <div>R {formatNum2(depVal)}</div>
                            <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontWeight: 600 }}>({depPct}% deposit)</span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span className={`badge ${statusColor[o.status] || 'b-warning'}`}>{o.status || 'Draft'}</span>
                          </td>
                          <td style={{ background: isTbc ? 'rgba(239, 68, 68, 0.06)' : 'rgba(16, 185, 129, 0.05)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <select
                                className="form-control"
                                style={{
                                  height: '32px',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  borderColor: isTbc ? '#ef4444' : '#10b981',
                                  background: 'var(--bg-primary)',
                                  color: isTbc ? '#ef4444' : 'var(--text-primary)',
                                  cursor: 'pointer'
                                }}
                                value={currentMonth}
                                onChange={e => handleUpdateOrderExpectedMonth(o, e.target.value)}
                              >
                                {monthPickerOptions.map(opt => (
                                  <option key={opt} value={opt}>
                                    {opt === 'TBC' ? '⚠️ TBC (Unscheduled / Excluded from KPI 3)' : opt}
                                  </option>
                                ))}
                              </select>
                              {isSaving && (
                                <span style={{ fontSize: '11px', color: 'var(--text-info)', fontWeight: 600 }}>Saving...</span>
                              )}
                            </div>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <button
                              type="button"
                              onClick={() => handleOpenWorkspace(o)}
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '4px 10px', fontSize: '11.5px', color: 'var(--text-info)', fontWeight: 600 }}
                              title="Open in Workspace"
                            >
                              Open ↗
                            </button>
                          </td>
                        </tr>
                      );
                    })}

                    {filteredPipelineOrders.length === 0 && (
                      <tr>
                        <td colSpan={10} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-tertiary)' }}>
                          No pre-deposit orders match your filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
          </div>
        )}
        </>
        )
      ) : (
        
        /* THE STANDALONE SPECIFICATION SPREADSHEET ENGINE WORKSPACE */
        <div className="card" style={{ border: '1.5px solid var(--border)', width: '100%', minWidth: 0 }}>
          <div className="card-body" style={{ padding: 'clamp(14px, 1.4vw, 24px)' }}>
            
            {/* UNIVERSAL PROJECT WORKFLOW HANDOVER BAR */}
            {selectedProjectKey && (
              <UniversalWorkflowBar 
                projectKey={selectedProjectKey} 
                currentUser={user} 
                onRouted={() => {
                  refreshProjects();
                }} 
              />
            )}

            {/* WORKSPACE TOP NAV HEADER: 2-TIER FLUID PROPORTIONAL FLOW */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderBottom: '1px solid var(--border)', paddingBottom: '14px', marginBottom: '16px', width: '100%' }}>
              
              {/* TIER 1: ORDER TITLE & NAV (LEFT) + ACTIONS (RIGHT) */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', width: '100%', marginBottom: '4px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <button 
                      type="button"
                      className="btn btn-sm" 
                      style={{ 
                        padding: '4px 10px', 
                        height: 'auto', 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '6px', 
                        fontSize: '11.5px', 
                        fontWeight: 600,
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        color: '#475569',
                        borderRadius: '6px'
                      }}
                      onClick={() => {
                        if (confirm('Exit Workspace? Ensure you have saved your revisions.')) setSelectedOrderId(null);
                      }}
                    >
                      <ArrowLeft size={13} /> Back to Ledger
                    </button>
                    <span style={{ 
                      fontSize: '11px', 
                      textTransform: 'uppercase', 
                      letterSpacing: '0.04em', 
                      background: '#f1f5f9', 
                      color: '#475569', 
                      border: '1px solid #e2e8f0',
                      padding: '2px 8px', 
                      borderRadius: '6px', 
                      fontWeight: 600 
                    }}>
                      Sales Tracker Workspace
                    </span>
                  </div>
                  <h2 style={{ margin: '2px 0 0 0', fontSize: '22px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span>{quoteName}</span> <span style={{ color: '#64748b', fontWeight: 400 }}>·</span> <span style={{ color: '#0f172a', fontFamily: 'monospace', fontSize: '18px' }}>{selectedOrderId}</span>
                  </h2>
                </div>

                {/* ACTION BUTTONS */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button 
                    type="button"
                    className="btn btn-sm" 
                    onClick={() => {
                      if (confirm('Discard edits and close workspace?')) setSelectedOrderId(null);
                    }}
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      color: '#64748b',
                      fontSize: '12px',
                      fontWeight: 600,
                      borderRadius: '8px',
                      padding: '6px 14px'
                    }}
                  >
                    Cancel
                  </button>
                  
                  <button 
                    type="button"
                    className="btn btn-sm" 
                    onClick={handleExportPalladiumOrder}
                    title="Export clean XLSX (Number & Quantity) ready for Palladium Sales Order Item Import"
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '6px', 
                      border: '1px solid #e2e8f0', 
                      background: '#ffffff',
                      color: '#0f172a',
                      fontWeight: 600,
                      fontSize: '12px',
                      borderRadius: '8px',
                      padding: '6px 14px',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                    }}
                  >
                    <Download size={14} style={{ color: '#64748b' }} /> Export Palladium SO (.xlsx)
                  </button>

                  <button 
                    type="button"
                    className="btn btn-sm" 
                    onClick={handleSaveOrderSpreadsheet}
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '6px',
                      background: '#0f172a',
                      border: '1px solid #0f172a',
                      color: '#ffffff',
                      fontWeight: 600,
                      fontSize: '12px',
                      borderRadius: '8px',
                      padding: '6px 16px',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.06)'
                    }}
                  >
                    <Save size={14} /> Save & Sync Sales Record
                  </button>
                </div>
              </div>

              {/* TIER 2: FINANCIAL VITALS GRID (FULL 100% WIDTH, PERCENTAGE PROPORTIONS, NO HARDCODED MIN-WIDTH) */}
              {(() => {
                const totalCost = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitCost || item.unit_cost) || 0)), 0);
                const totalRetail = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0)), 0);
                const discountedRetail = Math.max(0, totalRetail * (1 - (Number(orderDiscount) || 0) / 100));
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

                  const creditedSettledQty = getItemCreditSettledQty(item, orderCreditNotes);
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
                    background: '#ffffff', 
                    padding: '10px 14px', 
                    borderRadius: '10px', 
                    border: '1px solid #e2e8f0', 
                    boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                    width: '100%' 
                  }}>
                    <div style={{ textAlign: 'center', borderRight: '1px solid #f1f5f9', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.04em' }}>Status</span>
                      <span style={{ 
                        fontSize: '11px', 
                        display: 'inline-block', 
                        marginTop: '3px',
                        padding: '1px 8px',
                        borderRadius: '4px',
                        fontWeight: 600,
                        background: computedStatus === 'Complete' ? '#f1f5f9' : computedStatus === 'Ongoing' ? '#f8fafc' : '#fef3c7',
                        color: computedStatus === 'Complete' ? '#0f172a' : computedStatus === 'Ongoing' ? '#0f172a' : '#b45309',
                        border: '1px solid #e2e8f0'
                      }}>
                        {computedStatus}
                      </span>
                    </div>
                    <div style={{ borderRight: '1px solid #f1f5f9', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '2px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', fontWeight: 600, padding: '1px 5px', borderRadius: '3px', background: '#f8fafc', color: '#475569' }}>
                        <span>Proc:</span> <span style={{ color: '#0f172a', fontFamily: 'monospace' }}>{procPct}%</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', fontWeight: 600, padding: '1px 5px', borderRadius: '3px', background: '#f8fafc', color: '#475569' }}>
                        <span>Inv:</span> <span style={{ color: '#0f172a', fontFamily: 'monospace' }}>{invPct}%</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', fontWeight: 600, padding: '1px 5px', borderRadius: '3px', background: '#f8fafc', color: '#475569' }}>
                        <span>Del:</span> <span style={{ color: '#0f172a', fontFamily: 'monospace' }}>{delPct}%</span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'center', borderRight: '1px solid #f1f5f9', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.04em' }}>Order Value</span>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', display: 'block', marginTop: '2px', fontFamily: 'monospace' }}>R {formatNum2(valueInclVat)}</span>
                    </div>
                    {totalCreditVal > 0 && (
                      <div 
                        style={{ textAlign: 'center', borderRight: '1px solid #f1f5f9', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center', cursor: 'pointer', background: '#fee2e2', borderRadius: '6px', padding: '2px 6px' }}
                        onClick={() => setSalesTrackerCreditsOpen(true)}
                        title="Click to view Credited Items & Returns"
                      >
                        <span style={{ fontSize: '9px', color: '#b91c1c', textTransform: 'uppercase', display: 'block', fontWeight: 700, letterSpacing: '0.04em' }}>Credits</span>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: '#b91c1c', display: 'block', marginTop: '1px', fontFamily: 'monospace' }}>-R {formatNum2(totalCreditVal)}</span>
                      </div>
                    )}
                    <div style={{ textAlign: 'center', borderRight: '1px solid #f1f5f9', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.04em' }}>Paid</span>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', display: 'block', marginTop: '2px', fontFamily: 'monospace' }}>R {formatNum2(orderPaidAmount)}</span>
                    </div>
                    <div style={{ textAlign: 'center', borderRight: '1px solid #f1f5f9', paddingRight: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.04em' }}>Outstanding</span>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: balanceOutstanding > 0 ? '#b45309' : '#0f172a', display: 'block', marginTop: '2px', fontFamily: 'monospace' }}>R {formatNum2(balanceOutstanding)}</span>
                    </div>
                    <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <span style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', display: 'block', fontWeight: 600, letterSpacing: '0.04em' }}>Margin</span>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: overallMargin < 39 ? '#dc2626' : '#0f172a', display: 'block', marginTop: '2px', fontFamily: 'monospace' }}>{overallMargin}%</span>
                    </div>
                  </div>
                );
              })()}
            </div>


            {/* SALES TRACKER MIRROR VIEW TITLE */}
            <div style={{ padding: '0 4px', fontSize: '12px', fontWeight: 700, color: 'var(--text-info)', textTransform: 'uppercase', letterSpacing: '0.8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              📈 Sales Tracker Mirror View
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

              {/* COMPACT ORDER DETAILS HEADER */}
              <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '10px 14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '15px', fontSize: '12px', color: 'var(--text-secondary)', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      📋 Order Registration Details
                    </span>
                    {!showHeaderDetails && (
                      <>
                        <span style={{ borderLeft: '1px solid var(--border)', paddingLeft: '10px' }}><strong>Company:</strong> {clientCompany || '—'}</span>
                        <span style={{ borderLeft: '1px solid var(--border)', paddingLeft: '10px' }}><strong>Project:</strong> {projectFullName || '—'}</span>
                        <span style={{ borderLeft: '1px solid var(--border)', paddingLeft: '10px' }}><strong>PM Name:</strong> {pmName || '—'}</span>
                        <span style={{ borderLeft: '1px solid var(--border)', paddingLeft: '10px' }}><strong>PF:</strong> {pfNumber || '—'}</span>
                        <span style={{ borderLeft: '1px solid var(--border)', paddingLeft: '10px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <strong style={{ color: 'var(--text-info)' }}>⚡ Expected Deposit:</strong>
                          <span className={`badge ${expectedDepositMonth === 'TBC' || !expectedDepositMonth ? 'b-warning' : 'b-info'}`} style={{ fontSize: '11px', fontWeight: 700 }}>
                            {expectedDepositMonth || 'TBC'}
                          </span>
                        </span>
                      </>
                    )}
                  </div>
                  <button 
                    type="button" 
                    className="btn btn-sm btn-ghost" 
                    onClick={() => setShowHeaderDetails(!showHeaderDetails)}
                    style={{ fontSize: '11px', padding: '4px 10px', border: '1px solid var(--border)', height: '28px', borderRadius: '6px' }}
                  >
                    {showHeaderDetails ? 'Collapse Details ▲' : 'View Details ▼'}
                  </button>
                </div>
                
                {showHeaderDetails && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px 18px', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
                    {/* Company */}
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>Company</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-primary)', fontWeight: 600 }}>{clientCompany || '—'}</span>
                    </div>

                    {/* Project */}
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>Project Details</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-primary)', fontWeight: 600 }}>{projectFullName || '—'}</span>
                    </div>

                    {/* Delivery Address */}
                    <div style={{ gridColumn: 'span 2' }}>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>Delivery Address</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{deliveryAddress || '—'}</span>
                    </div>

                    {/* PM Name */}
                    <div style={{ gridColumn: 'span 2' }}>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>PM Name</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-primary)', fontWeight: 600 }}>{pmName || '—'}</span>
                    </div>

                    {/* Expected Deposit Month */}
                    <div style={{ gridColumn: 'span 2', background: 'rgba(59, 130, 246, 0.06)', padding: '6px 10px', borderRadius: '6px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                      <span style={{ fontSize: '10.5px', color: 'var(--text-info)', textTransform: 'uppercase', display: 'block', fontWeight: 700, marginBottom: '4px' }}>
                        ⚡ Expected Deposit Month (KPI 3 Pipeline Schedule)
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <select
                          className="form-control"
                          style={{ height: '30px', fontSize: '12px', fontWeight: 600, maxWidth: '240px' }}
                          value={expectedDepositMonth || 'TBC'}
                          onChange={e => setExpectedDepositMonth(e.target.value)}
                        >
                          <option value="TBC">TBC (Unscheduled / Hidden from KPI 3)</option>
                          {(() => {
                            const options = [];
                            const now = new Date();
                            const curYear = now.getFullYear();
                            const curMonth = now.getMonth();
                            const monthNames = [
                              'January', 'February', 'March', 'April', 'May', 'June',
                              'July', 'August', 'September', 'October', 'November', 'December'
                            ];
                            for (let i = 0; i < 18; i++) {
                              const d = new Date(curYear, curMonth + i, 1);
                              const label = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
                              options.push(<option key={label} value={label}>{label}</option>);
                            }
                            return options;
                          })()}
                        </select>
                        <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                          {expectedDepositMonth === 'TBC' || !expectedDepositMonth 
                            ? '⚠️ Excluded from KPI 3 Monthly Columns' 
                            : `✅ Projected in KPI 3 under ${expectedDepositMonth}`}
                        </span>
                      </div>
                    </div>

                    {/* Date Created */}
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>Date Created</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{orderDate || '—'}</span>
                    </div>

                    {/* Quotation Sent */}
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>Quotation Sent</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{quotationSentDate || '—'}</span>
                    </div>

                    {/* Class */}
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>Class</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{projectClass || '—'}</span>
                    </div>

                    {/* Tier */}
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>Tier</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{projectTier || '—'}</span>
                    </div>

                    {/* File Source */}
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>File Source</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{fileSource || '—'}</span>
                    </div>

                    {/* PF Number & Date */}
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>PF Number & Date</span>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                        {pfNumber ? `${pfNumber} (${pfDate || '—'})` : '—'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
                
                {/* TOP SUMMARY STRIP */}
                {(() => {
                  const nonCreditItems = activeOrderItems.filter(item => !item.is_credit && !item.isCredit);
                  const totalMasterQty = nonCreditItems.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
                  const totalMasterCost = activeOrderItems.reduce((sum, item) => sum + ((Number(item.qty) || 0) * (Number(item.unitCost) || 0)), 0);
                  const totalMasterRetailGross = activeOrderItems.reduce((sum, item) => sum + ((Number(item.qty) || 0) * (Number(item.unitRetail) || 0)), 0);
                  const totalCreditDeduction = totalCreditVal || 0;
                  const totalMasterRetail = Math.max(0, totalMasterRetailGross - totalCreditDeduction);
                  const masterDiscounted = Math.max(0, totalMasterRetail * (1 - (Number(orderDiscount) || 0) / 100));

                  // Delivery metrics calculated from items directly
                  const totalDeliveredQty = nonCreditItems.reduce((sum, item) => {
                    const defaults = getItemDefaults(item);
                    const val = item.deliveryQty !== undefined ? item.deliveryQty : defaults.deliveryQty;
                    return sum + (Number(val) || 0);
                  }, 0);
                  
                  // Financial invoice metrics calculated from items directly
                  const totalInvoicedRetail = activeOrderItems.reduce((sum, item) => {
                    const defaults = getItemDefaults(item);
                    const val = item.invoiceValue !== undefined ? item.invoiceValue : defaults.invoiceValue;
                    return sum + (Number(val) || 0);
                  }, 0);
                  const invoicedDiscounted = Math.max(0, totalInvoicedRetail * (1 - (Number(orderDiscount) || 0) / 100));
                  
                  const remainingToInvoice = Math.max(0, masterDiscounted - invoicedDiscounted);
                  const backOrderQty = Math.max(0, totalMasterQty - totalDeliveredQty);
                  const totalStockOnHand = nonCreditItems.reduce((sum, item) => {
                    const defaults = getItemDefaults(item);
                    const val = item.stockStatus === 'All Stock on Hand' ? item.qty : (item.stockOnHand !== undefined ? item.stockOnHand : defaults.stockOnHand || 0);
                    return sum + (Number(val) || 0);
                  }, 0);

                  return (
                    <>
                      {/* ORDER-LEVEL IMPORTANT NOTES */}
                      {currentSelectedOrder?.notes && (
                        <div style={{
                          background: 'rgba(59, 130, 246, 0.08)',
                          border: '1.5px solid rgba(59, 130, 246, 0.35)',
                          borderRadius: '8px',
                          padding: '12px 16px',
                          marginBottom: '16px',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '12px',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                        }}>
                          <span style={{ fontSize: '18px', lineHeight: 1 }}>📝</span>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '11px', fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '3px' }}>
                              Order Notes & Special Instructions
                            </div>
                            <div style={{ fontSize: '12.5px', color: 'var(--text-primary)', whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                              {currentSelectedOrder.notes}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* ITEM-BY-ITEM TRACKING SHEET */}
                      <div className="card" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '12px', flexWrap: 'wrap', gap: '12px' }}>
                          <h4 style={{ margin: 0, fontSize: '14px', color: 'var(--text-primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                            📋 Hardware Item Ledger & Fulfillment
                            {activeTab === 'purchasing' && (
                              <span style={{ fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: '4px', background: 'rgba(59, 130, 246, 0.15)', color: 'var(--text-info)' }}>
                                Stock on Hand: {totalStockOnHand} / {totalMasterQty} total
                              </span>
                            )}
                            {activeTab === 'purchasing' && currentSelectedOrder && (
                              <button
                                type="button"
                                className="btn btn-sm"
                                style={{
                                  height: '26px',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  padding: '0 10px',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  background: currentSelectedOrder.stock_checked ? '#dcfce7' : '#ffffff',
                                  color: currentSelectedOrder.stock_checked ? '#16a34a' : '#0f172a',
                                  border: currentSelectedOrder.stock_checked ? '1px solid #86efac' : '1px solid #cbd5e1',
                                }}
                                onClick={async () => {
                                  const po = currentSelectedOrder.po_number || currentSelectedOrder.id;
                                  const nextVal = !currentSelectedOrder.stock_checked;
                                  try {
                                    const res = await fetch(`${API_BASE}/api/workspace/orders/${encodeURIComponent(po)}/stock-checked`, {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ stock_checked: nextVal, checked_by: user?.name || user?.email || 'Team' }),
                                    });
                                    if (res.ok) {
                                      currentSelectedOrder.stock_checked = nextVal;
                                      if (refreshData) refreshData();
                                      alert(nextVal ? `Order ${po} marked as Stock Checked! Purchasing has been notified.` : `Order ${po} unmarked from Stock Checked.`);
                                    }
                                  } catch (err) {
                                    alert('Failed to update stock checked status');
                                  }
                                }}
                              >
                                {currentSelectedOrder.stock_checked ? '✓ Stock Checked (Ready for Purchasing)' : 'Mark Stock Checked ✓'}
                              </button>
                            )}
                          </h4>
                          
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            {totalCreditVal > 0 && (
                              <button
                                type="button"
                                className="btn btn-sm"
                                style={{
                                  background: 'rgba(239, 68, 68, 0.12)',
                                  border: '1px solid rgba(239, 68, 68, 0.35)',
                                  color: 'var(--text-danger)',
                                  fontWeight: 700,
                                  fontSize: '11px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  cursor: 'pointer',
                                  height: '32px'
                                }}
                                onClick={() => setSalesTrackerCreditsOpen(!salesTrackerCreditsOpen)}
                              >
                                🔴 {salesTrackerCreditsOpen ? 'Hide Credited Items ˄' : `Credited Items (${erpCreditedItems.length || orderCreditNotes.length || 1}) ˅`}
                              </button>
                            )}
                            {activeTab !== 'order' && (
                              <button
                                className="btn btn-sm"
                                onClick={() => {
                                  if (activeTab === 'purchasing') {
                                    navigate('/purchasing', { state: { filterOrderId: selectedOrderId } });
                                  } else if (activeTab === 'invoicing') {
                                    navigate('/invoices');
                                  } else if (activeTab === 'delivery') {
                                    navigate('/logistics', { state: { filterOrderId: selectedOrderId } });
                                  }
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  border: '1px solid var(--border)',
                                  color: 'var(--text-info)',
                                  height: '32px'
                                }}
                              >
                                {activeTab === 'purchasing' ? '⚙️ Open Purchasing Ledger' : 
                                 activeTab === 'invoicing' ? '💵 Open Invoices Ledger' : '🚚 Open Logistics Ledger'}
                              </button>
                            )}

                            {/* Admin / Procurement Cost & Margin View Toggle */}
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => setMarginMode(marginMode === 'supplier' ? 'pm' : 'supplier')}
                                className="btn btn-sm"
                                style={{
                                  borderRadius: '8px',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  height: '32px',
                                  background: marginMode === 'supplier' ? 'rgba(239, 68, 68, 0.12)' : 'var(--bg-primary)',
                                  color: marginMode === 'supplier' ? '#ef4444' : 'var(--text-secondary)',
                                  border: marginMode === 'supplier' ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid var(--border)',
                                  cursor: 'pointer'
                                }}
                                title={marginMode === 'supplier' ? "Currently viewing True Factory Cost & Company Margin. Click to switch to PM Cost." : "Currently viewing PM Internal Cost & PM Margin. Click to switch to True Factory Cost."}
                              >
                                {marginMode === 'supplier' ? <Unlock size={14} color="#ef4444" /> : <Lock size={14} />}
                                <span>{marginMode === 'supplier' ? '🔒 True Factory Margins' : 'PM Margins (Internal Cost)'}</span>
                              </button>
                            )}

                            {/* Phase tabs */}
                            <div style={{ display: 'flex', gap: '4px', background: '#f8fafc', padding: '3px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                            {[
                              { id: 'order', label: 'Order Spec' },
                              { id: 'purchasing', label: 'Purchasing & Receiving' },
                              { id: 'invoicing', label: 'Invoicing' },
                              { id: 'delivery', label: 'Delivery Logistics' }
                            ].map(tab => {
                              const isActive = activeTab === tab.id;
                              return (
                                <button
                                  key={tab.id}
                                  type="button"
                                  onClick={() => setActiveTab(tab.id)}
                                  className="btn btn-sm"
                                  style={{
                                    padding: '6px 14px',
                                    fontSize: '12px',
                                    fontWeight: 600,
                                    borderRadius: '6px',
                                    border: 'none',
                                    background: isActive ? '#0f172a' : 'transparent',
                                    color: isActive ? '#ffffff' : '#64748b',
                                    transition: 'all 0.15s ease',
                                    boxShadow: isActive ? '0 1px 2px rgba(0,0,0,0.06)' : 'none'
                                  }}
                                >
                                  {tab.label}
                                </button>
                              );
                            })}
                          </div>
                          </div>
                        </div>

                        {/* Bulk Legacy Baseline Action Bar */}
                        {selectedLedgerItemIds.size > 0 && (
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '12px',
                            background: 'linear-gradient(90deg, rgba(245, 158, 11, 0.15) 0%, rgba(59, 130, 246, 0.1) 100%)',
                            border: '1px solid rgba(245, 158, 11, 0.4)',
                            borderRadius: '6px',
                            padding: '10px 16px',
                            marginBottom: '12px'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                ⚡ {selectedLedgerItemIds.size} row{selectedLedgerItemIds.size > 1 ? 's' : ''} selected
                              </span>
                              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                                (1-Click Historical Fulfillment Baseline)
                              </span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                                Mark as Legacy:
                              </span>
                              <button
                                type="button"
                                className="btn btn-xs"
                                onClick={() => handleApplyLegacyBaseline('ALL')}
                                style={{
                                  background: '#f59e0b',
                                  color: '#000',
                                  fontWeight: 700,
                                  borderRadius: '4px',
                                  padding: '5px 10px',
                                  border: 'none',
                                  cursor: 'pointer'
                                }}
                                title="Fills PO, GRN, and Invoicing balances so item reflects 100% completed"
                              >
                                ⚖️ All (PO, GRN & Inv)
                              </button>
                              <button
                                type="button"
                                className="btn btn-xs"
                                onClick={() => handleApplyLegacyBaseline('PROC')}
                                style={{
                                  background: 'rgba(59, 130, 246, 0.2)',
                                  color: 'var(--text-info)',
                                  border: '1px solid rgba(59, 130, 246, 0.4)',
                                  fontWeight: 600,
                                  borderRadius: '4px',
                                  padding: '5px 10px',
                                  cursor: 'pointer'
                                }}
                                title="Fills only PO and GRN balance"
                              >
                                📦 PO & GRN Only
                              </button>
                              <button
                                type="button"
                                className="btn btn-xs"
                                onClick={() => handleApplyLegacyBaseline('INVOICE')}
                                style={{
                                  background: 'rgba(16, 185, 129, 0.2)',
                                  color: 'var(--text-success)',
                                  border: '1px solid rgba(16, 185, 129, 0.4)',
                                  fontWeight: 600,
                                  borderRadius: '4px',
                                  padding: '5px 10px',
                                  cursor: 'pointer'
                                }}
                                title="Fills only Invoicing balance"
                              >
                                💵 Invoice Only
                              </button>
                              <div style={{ width: '1px', height: '20px', background: 'var(--border-strong)', margin: '0 4px' }} />
                              <button
                                type="button"
                                className="btn btn-xs"
                                onClick={handleClearLegacyBaseline}
                                style={{
                                  background: 'rgba(239, 68, 68, 0.15)',
                                  color: 'var(--text-danger)',
                                  border: '1px solid rgba(239, 68, 68, 0.3)',
                                  fontWeight: 600,
                                  borderRadius: '4px',
                                  padding: '5px 10px',
                                  cursor: 'pointer'
                                }}
                                title="Strips [LEGACY] placeholder baseline and restores live Palladium values"
                              >
                                ✕ Clear Legacy
                              </button>
                              <button
                                type="button"
                                className="btn btn-xs btn-ghost"
                                onClick={() => setSelectedLedgerItemIds(new Set())}
                                style={{ color: 'var(--text-secondary)', fontSize: '11px' }}
                              >
                                Deselect
                              </button>
                            </div>
                          </div>
                        )}
                        
                        <div style={{ overflowX: 'auto', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '6px' }}>
                          <table className="table" style={{ margin: 0, fontSize: '12px', verticalAlign: 'middle', borderCollapse: 'separate', borderSpacing: '0', minWidth: activeTab === 'purchasing' ? '1380px' : activeTab === 'order' ? '1140px' : activeTab === 'invoicing' ? '1140px' : '1240px' }}>
                            <thead>
                              <tr style={{ background: 'var(--bg-secondary)' }}>
                                <th colSpan={9} style={{ background: 'rgba(0,0,0,0.1)', textAlign: 'center', borderRight: '1px solid var(--border-strong)', fontWeight: 700, fontSize: '11px' }}>CORE FITTING DETAILS</th>
                                
                                {activeTab === 'order' && (
                                  <th 
                                    colSpan={6} 
                                    style={{ background: 'rgba(255, 255, 255, 0.02)', textAlign: 'center', borderRight: '1px solid var(--border-strong)', fontWeight: 700, fontSize: '11px' }}
                                  >
                                    COSTS & SPEC DETAILS
                                  </th>
                                )}

                                {activeTab === 'purchasing' && (
                                  <th 
                                    colSpan={10} 
                                    style={{ background: 'rgba(59, 130, 246, 0.1)', textAlign: 'center', borderRight: '1px solid var(--border-strong)', fontWeight: 700, fontSize: '11px', color: 'var(--text-info)' }}
                                  >
                                    PHASE 1: PROCUREMENT & RECEIVING
                                  </th>
                                )}

                                {activeTab === 'invoicing' && (
                                  <th 
                                    colSpan={5} 
                                    style={{ background: 'rgba(245, 158, 11, 0.1)', textAlign: 'center', borderRight: '1px solid var(--border-strong)', fontWeight: 700, fontSize: '11px', color: 'var(--text-warning)' }}
                                  >
                                    PHASE 2: INVOICING
                                  </th>
                                )}

                                {activeTab === 'delivery' && (
                                  <th 
                                    colSpan={5} 
                                    style={{ background: 'rgba(236, 72, 153, 0.1)', textAlign: 'center', fontWeight: 700, fontSize: '11px', color: 'var(--text-danger)' }}
                                  >
                                    PHASE 3: DELIVERY LOGISTICS
                                  </th>
                                )}
                              </tr>
                              <tr style={{ background: 'var(--bg-secondary)', borderBottom: '2px solid var(--border-strong)' }}>
                                <th style={{ width: '38px', textAlign: 'center', padding: '4px' }}>
                                  <input
                                    type="checkbox"
                                    checked={
                                      groupedItems.filter(i => !(i.is_credit || i.isCredit)).length > 0 &&
                                      groupedItems.filter(i => !(i.is_credit || i.isCredit)).every(i => (i.itemIds || [i.id]).every(id => selectedLedgerItemIds.has(id)))
                                    }
                                    onChange={(e) => {
                                      const nonCredit = groupedItems.filter(i => !(i.is_credit || i.isCredit));
                                      if (e.target.checked) {
                                        const next = new Set(selectedLedgerItemIds);
                                        nonCredit.forEach(item => {
                                          (item.itemIds || [item.id]).forEach(id => next.add(id));
                                        });
                                        setSelectedLedgerItemIds(next);
                                      } else {
                                        const next = new Set(selectedLedgerItemIds);
                                        nonCredit.forEach(item => {
                                          (item.itemIds || [item.id]).forEach(id => next.delete(id));
                                        });
                                        setSelectedLedgerItemIds(next);
                                      }
                                    }}
                                    title="Select / Deselect all hardware ledger items"
                                    style={{ cursor: 'pointer' }}
                                  />
                                </th>
                                <th style={{ width: '50px', textAlign: 'center' }}>Qty</th>
                                <th style={{ width: '100px' }}>1:1 Code</th>
                                <th style={{ width: '55px', textAlign: 'center' }} title="Plan Drawing Breakdown">Plans</th>
                                <th style={{ width: '130px' }}>Item Code</th>
                                <th style={{ width: '250px' }}>Description</th>
                                <th style={{ width: '90px', textAlign: 'right' }}>Unit Retail</th>
                                <th style={{ width: '100px', textAlign: 'right' }}>Total Retail</th>
                                <th style={{ width: '150px', textAlign: 'center', borderRight: '1px solid var(--border-strong)' }}>Fulfillment</th>
                                
                                {activeTab === 'order' && (
                                  <>
                                    <th style={{ width: '90px', textAlign: 'right', color: isSupplierMarginMode ? '#ef4444' : 'inherit' }}>
                                      {isSupplierMarginMode ? '🔒 Factory Cost' : 'Cost'}
                                    </th>
                                    <th style={{ width: '90px', textAlign: 'right', color: isSupplierMarginMode ? '#ef4444' : 'inherit' }}>
                                      {isSupplierMarginMode ? '🔒 Total Factory' : 'Total Cost'}
                                    </th>
                                    <th style={{ width: '65px', textAlign: 'center', color: isSupplierMarginMode ? '#ef4444' : 'inherit' }}>
                                      {isSupplierMarginMode ? '🔒 Margin' : 'Margin'}
                                    </th>
                                    <th style={{ width: '90px' }}>Brand</th>
                                    <th style={{ width: '100px' }}>Supplier</th>
                                    <th style={{ width: '120px', borderRight: '1px solid var(--border-strong)' }}>Fitting Type</th>
                                  </>
                                )}

                                {activeTab === 'purchasing' && (
                                  <>
                                    <th style={{ width: '155px' }}>Stock Status</th>
                                    <th style={{ width: '90px', textAlign: 'center' }}>Stock on Hand</th>
                                    <th style={{ width: '100px' }}>PO Reference</th>
                                    <th style={{ width: '120px' }}>Supplier</th>
                                    <th style={{ width: '100px' }}>Date Ordered</th>
                                    <th style={{ width: '70px', textAlign: 'center' }}>Qty Ord</th>
                                    <th style={{ width: '100px', borderRight: '1px solid var(--border-strong)' }}>Delivery ETA</th>
                                    <th style={{ width: '70px', textAlign: 'center' }}>Qty Rec</th>
                                    <th style={{ width: '110px' }}>GRN Reference</th>
                                    <th style={{ width: '100px' }}>Date Rec</th>
                                    <th style={{ width: '100px', textAlign: 'right', borderRight: '1px solid var(--border-strong)' }}>Rec Value</th>
                                  </>
                                )}

                                {activeTab === 'invoicing' && (
                                  <>
                                    <th style={{ width: '70px', textAlign: 'center' }}>Qty Inv</th>
                                    <th style={{ width: '100px' }}>Invoice Ref</th>
                                    <th style={{ width: '100px' }}>Date Inv</th>
                                    <th style={{ width: '100px', textAlign: 'right' }}>Inv Value</th>
                                    <th style={{ width: '100px', textAlign: 'right', borderRight: '1px solid var(--border-strong)' }}>Outstanding</th>
                                  </>
                                )}

                                {activeTab === 'delivery' && (
                                  <>
                                    <th style={{ width: '70px', textAlign: 'center' }}>Qty Del</th>
                                    <th style={{ width: '100px' }}>Date Del</th>
                                    <th style={{ width: '100px' }}>Status</th>
                                    <th style={{ width: '200px' }}>User Comments</th>
                                    <th>Waybill Log</th>
                                  </>
                                )}
                              </tr>
                            </thead>
                            <tbody onKeyDown={handleSpreadsheetKeyDown} onPaste={handleSpreadsheetPaste}>
                              {groupedItems.filter(item => !(item.is_credit || item.isCredit)).map((item, rowIndex) => {
                                const effectiveUnitCost = isSupplierMarginMode ? (item.supplierCost || item.unitCost || 0) : (item.unitCost || 0);
                                const lineMargin = item.unitRetail > 0 ? ((item.unitRetail - effectiveUnitCost) / item.unitRetail) * 100 : 0;
                                const isLowMargin = lineMargin < 39;

                                const poRefVal = item.poRef;
                                const poSupplierVal = item.poSupplier;
                                const poDateVal = item.poDate;
                                const poQtyOrderedVal = item.poQtyOrdered;
                                const poEtaVal = item.poEta;

                                const receivedDateVal = item.receivedDate;
                                const receivedQtyVal = item.receivedQty;

                                const invoiceQtyVal = item.invoiceQty;
                                const invoiceRefVal = item.invoiceRef;
                                const invoiceDateVal = item.invoiceDate;
                                const invoiceValueVal = item.invoiceValue;

                                const deliveryQtyVal = item.deliveryQty;
                                const deliveryDateVal = item.deliveryDate;
                                const deliveryStatusVal = item.deliveryStatus;
                                const deliveryNotesVal = item.deliveryNotes;

                                const calculatedValueReceived = Number(receivedQtyVal) * (item.unitCost || 0);
                                const totalRetailPrice = item.qty * (item.unitRetail || 0);
                                const rowCredQ = getItemCreditSettledQty(item, orderCreditNotes);
                                const creditedValueSettled = rowCredQ * (item.unitRetail || 0);
                                const calculatedOutstandingInvoiceValue = Math.max(0, totalRetailPrice - (Number(invoiceValueVal) || 0) - creditedValueSettled);

                                const targetItemIds = item.itemIds || [item.id];
                                const isRowSelected = targetItemIds.every(id => selectedLedgerItemIds.has(id));

                                return (
                                  <tr 
                                    key={item.id} 
                                    style={{
                                      borderBottom: '1px solid var(--border)',
                                      backgroundColor: isRowSelected ? 'rgba(245, 158, 11, 0.06)' : undefined
                                    }}
                                  >
                                    <td style={{ textAlign: 'center', padding: '4px' }}>
                                      <input
                                        type="checkbox"
                                        checked={isRowSelected}
                                        onChange={(e) => {
                                          const next = new Set(selectedLedgerItemIds);
                                          if (e.target.checked) {
                                            targetItemIds.forEach(id => next.add(id));
                                          } else {
                                            targetItemIds.forEach(id => next.delete(id));
                                          }
                                          setSelectedLedgerItemIds(next);
                                        }}
                                        title="Select item for legacy baseline action"
                                        style={{ cursor: 'pointer' }}
                                      />
                                    </td>
                                    <td style={{ textAlign: 'center', fontWeight: 700 }}>{item.qty}</td>
                                    <td style={{ fontFamily: 'monospace' }}>{item.oneOneCode || '—'}</td>
                                    <td style={{ textAlign: 'center', padding: '4px 6px' }}>
                                      {item.planBreakdown && item.planBreakdown.length > 0 ? (
                                        <button
                                          type="button"
                                          className="btn btn-xs btn-ghost"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setPlanBreakdownModalItem(item);
                                          }}
                                          title={`View Plan Locations: ${item.type || '—'}`}
                                          style={{
                                            padding: '3px 7px',
                                            fontSize: '12px',
                                            color: 'var(--text-info)',
                                            background: 'rgba(59, 130, 246, 0.1)',
                                            borderRadius: '4px',
                                            border: '1px solid rgba(59, 130, 246, 0.3)',
                                            cursor: 'pointer',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            minHeight: '24px',
                                            height: '24px'
                                          }}
                                        >
                                          🔍
                                        </button>
                                      ) : (
                                        <span style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>—</span>
                                      )}
                                    </td>
                                    <td style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-info)' }}>{item.code || 'CUSTOM'}</td>
                                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                                        <span>{item.description}</span>
                                        {item.notes && (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setActiveItemNoteView({
                                                code: item.oneOneCode || item.code || 'Fitting',
                                                description: item.description,
                                                notes: item.notes
                                              });
                                            }}
                                            style={{
                                              padding: '1px 6px',
                                              fontSize: '10px',
                                              borderRadius: '4px',
                                              background: 'rgba(245, 158, 11, 0.18)',
                                              border: '1px solid #f59e0b',
                                              color: '#d97706',
                                              cursor: 'pointer',
                                              display: 'inline-flex',
                                              alignItems: 'center',
                                              gap: '3px',
                                              flexShrink: 0
                                            }}
                                            title={`Note: ${item.notes}`}
                                          >
                                            <span>📝</span>
                                            <span style={{ fontWeight: 700 }}>Note</span>
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>R {formatNum2(item.unitRetail || 0)}</td>
                                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>R {formatNum2(item.qty * (item.unitRetail || 0))}</td>
                                    <td style={{ borderRight: '1px solid var(--border-strong)', padding: '4px 6px', verticalAlign: 'middle' }}>
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '10px' }}>
                                        {/* Procured Badge */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(74, 222, 128, 0.08)', padding: '2px 4px', borderRadius: '4px' }}>
                                          <span style={{ color: '#4ade80', fontWeight: 600 }}>Proc:</span>
                                          <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--text-primary)' }}>
                                            {item.is_credit ? '—' : ((item.itemType || item.item_type) === 'Service' ? '100%' : (item.stockStatus === 'All Stock on Hand' ? '100%' : `${Math.min(100, Math.round((((Number(item.receivedQty) || 0) + (Number(item.stockOnHand ?? item.stock_on_hand) || 0)) / (Number(item.qty) || 1)) * 100))}%`))}
                                          </span>
                                        </div>
                                        {/* Invoiced Badge */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(245, 158, 11, 0.08)', padding: '2px 4px', borderRadius: '4px' }}>
                                          <span style={{ color: '#f59e0b', fontWeight: 600 }}>Inv:</span>
                                          <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--text-primary)' }}>
                                            {(() => {
                                              if (item.is_credit) return '—';
                                              const q = Number(item.qty) || 1;
                                              const invQ = Number(item.invoiceQty) || 0;
                                              const credQ = getItemCreditSettledQty(item, orderCreditNotes);
                                              const effInv = Math.min(q, invQ + credQ);
                                              return `${Math.round((effInv / q) * 100)}%`;
                                            })()}
                                          </span>
                                        </div>
                                        {/* Delivered Badge */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(96, 165, 250, 0.08)', padding: '2px 4px', borderRadius: '4px' }}>
                                          <span style={{ color: '#60a5fa', fontWeight: 600 }}>Del:</span>
                                          <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--text-primary)' }}>
                                            {item.is_credit ? '—' : ((item.itemType || item.item_type) === 'Service' ? '100%' : `${Math.round(((item.deliveryQty || 0) / (item.qty || 1)) * 100)}%`)}
                                          </span>
                                        </div>
                                      </div>
                                    </td>

                                    {activeTab === 'order' && (
                                      <>
                                        <td style={{ textAlign: 'right', fontFamily: 'monospace', color: isSupplierMarginMode ? '#ef4444' : 'inherit' }}>
                                          R {formatNum2(effectiveUnitCost)}
                                        </td>
                                        <td style={{ textAlign: 'right', fontFamily: 'monospace', color: isSupplierMarginMode ? '#ef4444' : 'inherit' }}>
                                          R {formatNum2(item.qty * effectiveUnitCost)}
                                        </td>
                                        <td style={{ textAlign: 'center', fontWeight: 700, color: isSupplierMarginMode ? '#ef4444' : (isLowMargin ? 'var(--text-danger)' : 'var(--text-success)') }}>
                                          {Math.round(lineMargin)}%
                                        </td>
                                        <td>{item.brand || '—'}</td>
                                        <td>{item.supplier || '—'}</td>
                                        <td style={{ borderRight: '1px solid var(--border-strong)', verticalAlign: 'middle', padding: '4px 8px' }}>
                                          <span style={{ fontSize: '11px', color: 'var(--text-primary)', fontWeight: 500 }}>
                                            {getFittingType(item)}
                                          </span>
                                        </td>
                                      </>
                                    )}

                                    {activeTab === 'purchasing' && (
                                      <>
                                        <td style={{ padding: 0 }}>
                                          <select 
                                            className="gs-cell-select" 
                                            value={item.stockStatus || ''}
                                            data-row={rowIndex}
                                            data-col="stockStatus"
                                            onChange={(e) => handleStockStatusChange(item.itemIds, e.target.value)}
                                            style={{
                                              fontWeight: '600',
                                              padding: '4px',
                                              color: (item.stockStatus === 'All Stock on Hand') ? '#4ade80' : 
                                                     (item.stockStatus === 'Partial Stock on Hand') ? '#60a5fa' : 'var(--text-primary)',
                                              backgroundColor: 'transparent',
                                              border: 'none',
                                              outline: 'none',
                                              width: '100%',
                                              height: '100%'
                                            }}
                                          >
                                            <option value="">—</option>
                                            <option value="All Stock on Hand">All Stock on Hand</option>
                                            <option value="Partial Stock on Hand">Partial Stock on Hand</option>
                                            <option value="To Be Ordered">To Be Ordered</option>
                                          </select>
                                        </td>
                                        <td style={{ padding: 0 }}>
                                          <input 
                                            type="number" 
                                            className="gs-cell-input" 
                                            style={{ textAlign: 'center', fontWeight: 'bold', opacity: item.stockStatus === 'All Stock on Hand' ? 0.5 : 1 }}
                                            value={item.stockStatus === 'All Stock on Hand' ? item.qty : (item.stockOnHand !== undefined ? item.stockOnHand : 0)}
                                            disabled={item.stockStatus === 'All Stock on Hand'}
                                            data-row={rowIndex}
                                            data-col="stockOnHand"
                                            onChange={(e) => handleUpdateSpreadsheetCell(item.itemIds, 'stockOnHand', Math.max(0, parseInt(e.target.value) || 0))}
                                          />
                                        </td>
                                        <td style={{ padding: '8px', fontSize: '11.5px', fontFamily: 'monospace', color: 'var(--text-info)', fontWeight: 500 }}>
                                          {renderDocLinks(poRefVal, '/purchasing', selectedProjectKey, item, 'purchasing')}
                                        </td>
                                        <td style={{ padding: '8px', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                                          {poSupplierVal || '—'}
                                        </td>
                                        <td style={{ padding: '8px', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                                          {poDateVal || '—'}
                                        </td>
                                        <td style={{ padding: '8px', textAlign: 'center', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                                          {poQtyOrderedVal || 0}
                                        </td>
                                        <td style={{ padding: '8px', borderRight: '1px solid var(--border-strong)', color: 'var(--text-info)', fontWeight: 500 }}>
                                          {poEtaVal || '—'}
                                        </td>
                                        <td style={{ padding: '8px', textAlign: 'center', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                                          {receivedQtyVal || 0}
                                        </td>
                                        <td style={{ padding: '8px', fontSize: '11.5px', fontFamily: 'monospace', color: 'var(--text-info)', fontWeight: 500 }}>
                                          {renderDocLinks(item.receivedRef, '/purchasing', selectedProjectKey, item, 'receiving')}
                                        </td>
                                        <td style={{ padding: '8px', color: 'var(--text-secondary)' }}>
                                          {receivedDateVal || '—'}
                                        </td>
                                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, borderRight: '1px solid var(--border-strong)', color: 'var(--text-success)', paddingRight: '10px' }}>
                                          R {formatNum2(calculatedValueReceived)}
                                        </td>
                                      </>
                                    )}

                                    {activeTab === 'invoicing' && (
                                      <>
                                        <td style={{ padding: '8px', textAlign: 'center', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                                          {invoiceQtyVal || 0}
                                        </td>
                                        <td style={{ padding: '8px', fontSize: '11.5px', fontFamily: 'monospace', color: 'var(--text-info)', fontWeight: 500 }}>
                                          {renderDocLinks(invoiceRefVal, '/invoices', selectedProjectKey, item, 'invoicing')}
                                        </td>
                                        <td style={{ padding: '8px', color: 'var(--text-secondary)' }}>
                                          {invoiceDateVal || '—'}
                                        </td>
                                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, paddingRight: '10px' }}>
                                          R {formatNum2(invoiceValueVal)}
                                        </td>
                                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, borderRight: '1px solid var(--border-strong)', color: calculatedOutstandingInvoiceValue > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)', paddingRight: '10px' }}>
                                          R {formatNum2(calculatedOutstandingInvoiceValue)}
                                        </td>
                                      </>
                                    )}

                                    {activeTab === 'delivery' && (
                                      <>
                                        <td style={{ padding: 0, textAlign: 'center' }}>
                                          <input 
                                            type="number" 
                                            className="gs-cell-input" 
                                            style={{
                                              border: (deliveryQtyVal > (item.stockStatus === 'All Stock on Hand' ? item.qty : receivedQtyVal + (item.stockStatus === 'Partial Stock on Hand' ? (item.qty - poQtyOrderedVal) : 0))) ? '1.5px dashed #ef4444' : ''
                                            }}
                                            value={deliveryQtyVal}
                                            data-row={rowIndex}
                                            data-col="deliveryQty"
                                            disabled={true}
                                            title={(deliveryQtyVal > (item.stockStatus === 'All Stock on Hand' ? item.qty : receivedQtyVal + (item.stockStatus === 'Partial Stock on Hand' ? (item.qty - poQtyOrderedVal) : 0))) ? "Warning: Qty Delivered exceeds Qty Received/In-stock" : ""}
                                            onChange={(e) => handleUpdateSpreadsheetCell(item.itemIds, 'deliveryQty', Math.max(0, parseInt(e.target.value) || 0))}
                                          />
                                        </td>
                                        <td style={{ padding: 0 }}>
                                          <input 
                                            type="date" 
                                            className="gs-cell-input" 
                                            style={{ colorScheme: 'dark' }}
                                            value={toInputDate(deliveryDateVal)}
                                            data-row={rowIndex}
                                            data-col="deliveryDate"
                                            disabled={true}
                                            onChange={(e) => handleUpdateSpreadsheetCell(item.itemIds, 'deliveryDate', e.target.value)}
                                          />
                                        </td>
                                        <td style={{ padding: 0 }}>
                                          <select 
                                            className="gs-cell-select" 
                                            value={deliveryStatusVal}
                                            data-row={rowIndex}
                                            data-col="deliveryStatus"
                                            disabled={true}
                                            onChange={(e) => handleUpdateSpreadsheetCell(item.itemIds, 'deliveryStatus', e.target.value)}
                                          >
                                            <option>Pending</option>
                                            <option>Partial</option>
                                            <option>Delivered</option>
                                          </select>
                                        </td>
                                        <td style={{ padding: 0 }}>
                                          <input 
                                            type="text" 
                                            className="gs-cell-input" 
                                            placeholder="e.g. comments..."
                                            value={item.deliveryComments || ''}
                                            data-row={rowIndex}
                                            data-col="deliveryComments"
                                            disabled={true}
                                            onChange={(e) => handleUpdateSpreadsheetCell(item.itemIds, 'deliveryComments', e.target.value)}
                                          />
                                        </td>
                                        <td style={{ padding: '4px 8px', fontSize: '11px', verticalAlign: 'middle', background: 'rgba(0,0,0,0.03)' }}>
                                          {item.deliveryHistory && item.deliveryHistory.length > 0 ? (
                                            <button
                                              type="button"
                                              className="btn btn-xs btn-outline"
                                              style={{ textTransform: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'var(--bg-card)', border: '1px solid var(--border)' }}
                                              onClick={() => setWaybillHistoryModalItem(item)}
                                            >
                                              📦 {item.deliveryHistory.length} Waybill{item.deliveryHistory.length > 1 ? 's' : ''} ({item.deliveryQty} units)
                                            </button>
                                          ) : (
                                            <span style={{ color: 'var(--text-tertiary)' }}>{item.deliveryNotes || '—'}</span>
                                          )}
                                        </td>
                                      </>
                                    )}
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        {/* COLLAPSIBLE CREDITS SECTION AT THE BOTTOM OF THE LEDGER */}
                        {erpCreditedItems.length > 0 && (
                          <div style={{ marginTop: '20px', borderTop: '2px solid var(--border-danger)', paddingTop: '16px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                              <h4 style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-danger)', display: 'flex', alignItems: 'center', gap: '6px', margin: 0 }}>
                                🔴 Credited Items & Returns (Allocated from Palladium ERP — {erpCreditedItems.length} line item{erpCreditedItems.length === 1 ? '' : 's'})
                              </h4>
                              <button 
                                type="button" 
                                className="btn btn-sm btn-ghost" 
                                style={{ padding: '2px 8px', fontSize: '11px', color: 'var(--text-danger)', border: '1px solid var(--border)', background: 'var(--bg-primary)' }}
                                onClick={() => setSalesTrackerCreditsOpen(!salesTrackerCreditsOpen)}
                              >
                                {salesTrackerCreditsOpen ? 'Collapse ˄' : 'Expand ˅'}
                              </button>
                            </div>
                            {salesTrackerCreditsOpen && (
                              <div style={{ overflowX: 'auto', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '6px' }}>
                                <table className="table" style={{ margin: 0, fontSize: '12px', verticalAlign: 'middle', borderCollapse: 'collapse', width: '100%', minWidth: '900px' }}>
                                  <thead>
                                    <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(239, 68, 68, 0.08)', color: 'var(--text-danger)', fontWeight: 700 }}>
                                      <th style={{ padding: '8px 12px', width: '70px', textAlign: 'center' }}>Qty</th>
                                      <th style={{ padding: '8px 12px', width: '140px' }}>Credit Note #</th>
                                      <th style={{ padding: '8px 12px', width: '110px' }}>Date Issued</th>
                                      <th style={{ padding: '8px 12px', width: '160px' }}>Item Code</th>
                                      <th style={{ padding: '8px 12px' }}>Description</th>
                                      <th style={{ padding: '8px 12px', width: '110px', textAlign: 'right' }}>Unit Retail</th>
                                      <th style={{ padding: '8px 12px', width: '120px', textAlign: 'right' }}>Total Credited</th>
                                      <th style={{ padding: '8px 12px', width: '140px' }}>Allocated By</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {erpCreditedItems.map((item, index) => (
                                      <tr key={item.id || index} style={{ background: 'rgba(239, 68, 68, 0.03)', borderBottom: '1px solid var(--border)' }}>
                                        <td style={{ textAlign: 'center', fontWeight: 'bold', color: 'var(--text-danger)', padding: '8px 12px' }}>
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
                                        <td style={{ textAlign: 'right', padding: '8px 12px', fontFamily: 'monospace' }}>
                                          R {formatNum2(item.unitRetail)}
                                        </td>
                                        <td style={{ textAlign: 'right', color: 'var(--text-danger)', fontWeight: 'bold', padding: '8px 12px', fontFamily: 'monospace' }}>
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

                      <div className="card" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px', marginTop: '20px' }}>
                        
                        {(() => {
                          const subTotal = totalMasterRetail;
                          const discountVal = totalMasterRetail * (Number(orderDiscount) || 0) / 100;
                          const priceExVat = masterDiscounted;
                          const calculatedVat = priceExVat * (Number(orderVatRate) / 100);
                          const totalPriceInclVat = priceExVat + calculatedVat;
                          const totalPaid = Number(orderPaidAmount) || (orderPayments || []).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
                          const depositTarget = totalPriceInclVat * 0.7;
                          const explicitDepositPaid = (orderPayments || []).filter(p => (p.type || '').toLowerCase().includes('deposit')).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
                          const explicitBalancePaid = (orderPayments || []).filter(p => (p.type || '').toLowerCase().includes('balance')).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
                          const explicitInterimPaid = (orderPayments || []).filter(p => (p.type || '').toLowerCase().includes('interim')).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

                          const depositPaidVal = explicitDepositPaid > 0 ? explicitDepositPaid : Math.min(totalPaid, depositTarget);
                          const balancePaidVal = explicitBalancePaid > 0 ? explicitBalancePaid : Math.max(0, totalPaid - depositPaidVal);
                          const interimPaidVal = explicitInterimPaid;
                          const outstandingBalance = Math.max(0, totalPriceInclVat - totalPaid);

                          // 1. Spec & Cost Totals
                          const specCost = totalMasterCost;
                          const specRetail = totalMasterRetail;
                          const specMargin = specRetail > 0 ? Math.round(((specRetail - specCost) / specRetail) * 100) : 0;

                          // 2. Purchasing & Receiving Totals
                          let lastReceivedDate = '—';
                          let lastExpectedEta = '—';
                          let allReceived = true;
                          let valueReceived = 0;
                          let valueOutstandingRec = 0;

                          activeOrderItems.forEach(item => {
                            const defaults = getItemDefaults(item);
                            const qty = Number(item.qty) || 0;
                            const retail = Number(item.unitRetail) || 0;
                            const isService = (item.itemType || item.item_type) === 'Service';

                            // Service items are always fully received
                            if (isService) {
                              valueReceived += qty * retail;
                              return;
                            }

                            const receivedQty = Number(item.receivedQty !== undefined ? item.receivedQty : defaults.receivedQty) || 0;
                            const stockStatus = item.stockStatus !== undefined ? item.stockStatus : defaults.stockStatus || '';

                            if (stockStatus !== 'All Stock on Hand' && receivedQty < qty) {
                              allReceived = false;
                            }
                            
                            valueReceived += (stockStatus === 'All Stock on Hand' ? qty : receivedQty) * retail;
                            valueOutstandingRec += (stockStatus === 'All Stock on Hand' ? 0 : Math.max(0, qty - receivedQty)) * retail;

                            const rDate = item.receivedDate || defaults.receivedDate;
                            if (rDate && rDate !== '—') {
                              if (lastReceivedDate === '—' || new Date(rDate) > new Date(lastReceivedDate)) {
                                lastReceivedDate = rDate;
                              }
                            }

                            const etaDate = item.poEta || defaults.poEta;
                            if (etaDate && etaDate !== '—') {
                              if (lastExpectedEta === '—' || new Date(etaDate) > new Date(lastExpectedEta)) {
                                lastExpectedEta = etaDate;
                              }
                            }
                          });

                          if (allReceived) {
                            lastExpectedEta = 'None (All Received)';
                          }

                          // 3. Invoicing Totals
                          let valueInvoiced = 0;
                          let valueStillToInvoice = 0;
                          activeOrderItems.forEach(item => {
                            const defaults = getItemDefaults(item);
                            const invoiceQty = Number(item.invoiceQty !== undefined ? item.invoiceQty : defaults.invoiceQty) || 0;
                            const qty = Number(item.qty) || 0;
                            const retail = Number(item.unitRetail) || 0;
                            valueInvoiced += invoiceQty * retail;
                            valueStillToInvoice += Math.max(0, qty - invoiceQty) * retail;
                          });

                          // 4. Delivery Totals
                          let valueDelivered = 0;
                          let valueStillToDeliver = 0;
                          activeOrderItems.forEach(item => {
                            const defaults = getItemDefaults(item);
                            const deliveryQty = Number(item.deliveryQty !== undefined ? item.deliveryQty : defaults.deliveryQty) || 0;
                            const qty = Number(item.qty) || 0;
                            const retail = Number(item.unitRetail) || 0;
                            valueDelivered += deliveryQty * retail;
                            valueStillToDeliver += Math.max(0, qty - deliveryQty) * retail;
                          });

                          return (
                            <>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
                                <div style={{ display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap', fontSize: '12px' }}>
                                  <span style={{ fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    🚩 Milestones & Financials Summary
                                  </span>
                                  {!showMilestones && (
                                    <div style={{ display: 'flex', gap: '15px', color: 'var(--text-secondary)' }}>
                                      <span><strong>Sub Total:</strong> R {formatNum2(subTotal)}</span>
                                      <span><strong>Excl. VAT:</strong> R {formatNum2(priceExVat)}</span>
                                      <span><strong>Total Incl. VAT:</strong> <strong style={{ color: 'var(--text-info)' }}>R {formatNum2(totalPriceInclVat)}</strong></span>
                                      <span><strong>Outstanding Balance:</strong> <strong style={{ color: outstandingBalance > 0 ? 'var(--text-warning)' : 'var(--text-success)' }}>R {formatNum2(outstandingBalance)}</strong></span>
                                    </div>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-ghost"
                                  onClick={() => setShowMilestones(!showMilestones)}
                                  style={{ fontSize: '11px', padding: '4px 10px', border: '1px solid var(--border)', height: '28px', borderRadius: '6px' }}
                                >
                                  {showMilestones ? 'Collapse Milestones ▲' : 'Show Milestones & Details ▼'}
                                </button>
                              </div>

                              {showMilestones && (
                                <div style={{ display: 'grid', gridTemplateColumns: '0.8fr 2.2fr', gap: '30px', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
                                  
                                  {/* LEFT SIDE: PROJECT STATUS & PAYMENTS */}
                                  <div>
                                    <h4 style={{ margin: '0 0 16px 0', fontSize: '13px', color: 'var(--text-primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                      Project Status & Payments
                                    </h4>
                                    
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px', alignItems: 'center' }}>
                                      <div>
                                        <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', marginBottom: '4px' }}>Project Status</label>
                                        <select 
                                          className="form-control"
                                          style={{ height: '32px', fontSize: '12.5px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)', width: '100%', padding: '4px 8px' }}
                                          value={orderStatus}
                                          onChange={e => setOrderStatus(e.target.value)}
                                        >
                                          <option value="Pending">Pending</option>
                                          <option value="Delayed">Delayed</option>
                                          <option value="Ongoing">Ongoing</option>
                                          <option value="Complete">Complete</option>
                                          <option value="Cancelled">Cancelled</option>
                                        </select>
                                      </div>

                                      {/* Payment Viewer / Action */}
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        <div style={{ fontSize: '12px', color: 'var(--text-primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                          💳 Order Payments
                                        </div>
                                        <button
                                          type="button"
                                          className="btn btn-sm btn-outline"
                                          style={{ width: '100%', height: '32px', fontSize: '12px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', border: '1px solid var(--border)', background: 'var(--bg-primary)', color: 'var(--text-info)' }}
                                          onClick={() => setShowPaymentViewer(true)}
                                        >
                                          🔍 View Payments (R {formatNum2(orderPaidAmount)} Paid)
                                        </button>
                                      </div>
                                    </div>
                                  </div>

                                  {/* RIGHT SIDE: FINANCIAL SUMMARY & MONTHLY REALIZATION GRID */}
                                  <div style={{ borderLeft: '1.5px solid var(--border)', paddingLeft: '30px', display: 'flex', flexDirection: 'column' }}>
                                    <h4 style={{ margin: '0 0 16px 0', fontSize: '13px', color: 'var(--text-primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                          Financial Calculations & Summaries
                                    </h4>

                                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
                                      
                                      {/* Left Column: Traditional Financial Calculations */}
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                                        {/* Sub Total */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                                          <span style={{ color: 'var(--text-secondary)' }}>SUB TOTAL</span>
                                          <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>R {formatNum2(subTotal)}</strong>
                                        </div>

                                        {totalCreditDeduction > 0 && (
                                          <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                                            <span style={{ color: 'var(--text-danger)', fontSize: '11px' }}>LESS: CREDITED (CN)</span>
                                            <strong style={{ fontFamily: 'monospace', color: 'var(--text-danger)' }}>- R {formatNum2(totalCreditDeduction)}</strong>
                                          </div>
                                        )}

                                        {/* Discount */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <span style={{ color: 'var(--text-secondary)' }}>DISCOUNT (%)</span>
                                            <input 
                                              type="number"
                                              className="form-control"
                                              style={{ width: '50px', height: '20px', fontSize: '11px', padding: '1px 4px', textAlign: 'center', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
                                              value={orderDiscount}
                                              onChange={e => setOrderDiscount(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)))}
                                            />
                                          </div>
                                          <span style={{ fontFamily: 'monospace', color: discountVal > 0 ? 'var(--text-warning)' : 'var(--text-secondary)' }}>
                                            R {formatNum2(discountVal)}
                                          </span>
                                        </div>

                                        {/* Price Excl VAT */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                                          <span style={{ color: 'var(--text-secondary)' }}>PRICE EXCL. VAT</span>
                                          <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>R {formatNum2(priceExVat)}</strong>
                                        </div>

                                        {/* VAT */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <span style={{ color: 'var(--text-secondary)' }}>VAT (%)</span>
                                            <input 
                                              type="number"
                                              className="form-control"
                                              style={{ width: '50px', height: '20px', fontSize: '11px', padding: '1px 4px', textAlign: 'center', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
                                              value={orderVatRate}
                                              onChange={e => setOrderVatRate(Math.max(0, parseFloat(e.target.value) || 0))}
                                            />
                                          </div>
                                          <span style={{ fontFamily: 'monospace', color: 'var(--text-secondary)' }}>R {formatNum2(calculatedVat)}</span>
                                        </div>

                                        {/* Total Price Incl VAT */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '2px solid var(--border-strong)' }}>
                                          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>TOTAL PRICE INCL. VAT</span>
                                          <strong style={{ fontSize: '13px', color: 'var(--text-info)', fontFamily: 'monospace' }}>
                                            R {formatNum2(totalPriceInclVat)}
                                          </strong>
                                        </div>

                                        {/* Deposit Incl VAT */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                                          <span style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>Deposit Paid (70% Target: R {formatNum2(totalPriceInclVat * 0.7)})</span>
                                          <span style={{ fontFamily: 'monospace', color: 'var(--text-primary)', fontWeight: 600 }}>R {formatNum2(depositPaidVal)}</span>
                                        </div>

                                        {/* Balance Payment */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                                          <span style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>Balance Paid (30% Target: R {formatNum2(totalPriceInclVat * 0.3)})</span>
                                          <span style={{ fontFamily: 'monospace', color: 'var(--text-primary)', fontWeight: 600 }}>R {formatNum2(balancePaidVal)}</span>
                                        </div>

                                        {/* Interim Payment */}
                                        {interimPaidVal > 0 && (
                                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                                            <span style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>Interim Payment Paid</span>
                                            <span style={{ fontFamily: 'monospace', color: 'var(--text-primary)', fontWeight: 600 }}>R {formatNum2(interimPaidVal)}</span>
                                          </div>
                                        )}

                                        {/* Outstanding Balance */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '4px' }}>
                                          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Outstanding Balance</span>
                                          <strong style={{ fontSize: '13px', color: outstandingBalance > 0 ? 'var(--text-warning)' : 'var(--text-success)', fontFamily: 'monospace' }}>
                                            R {formatNum2(outstandingBalance)}
                                          </strong>
                                        </div>
                                      </div>

                                      {/* Right Column: Active Tab specific phase totals next to it */}
                                      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'stretch' }}>
                                        {activeTab === 'order' && (
                                          <div style={{ 
                                            background: 'linear-gradient(135deg, var(--bg-secondary) 0%, var(--bg-primary) 100%)', 
                                            border: '1.5px solid var(--border)', 
                                            borderRadius: '8px', 
                                            padding: '20px',
                                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
                                            height: '100%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'center'
                                          }}>
                                            <div style={{ fontSize: '10.5px', color: 'var(--text-info)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>Cost & Spec Details</div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span style={{ color: 'var(--text-secondary)' }}>Total Cost:</span>
                                                <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>R {formatNum2(specCost)}</strong>
                                              </div>
                                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span style={{ color: 'var(--text-secondary)' }}>Total Retail:</span>
                                                <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>R {formatNum2(specRetail)}</strong>
                                              </div>
                                              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '8px', marginTop: '4px' }}>
                                                <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Blended Margin:</span>
                                                <strong style={{ color: 'var(--text-success)', fontWeight: 700 }}>{specMargin}%</strong>
                                              </div>
                                            </div>
                                          </div>
                                        )}

                                        {activeTab === 'purchasing' && (
                                          <div style={{ 
                                            background: 'linear-gradient(135deg, var(--bg-secondary) 0%, var(--bg-primary) 100%)', 
                                            border: '1.5px solid var(--border)', 
                                            borderRadius: '8px', 
                                            padding: '20px',
                                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
                                            height: '100%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'center'
                                          }}>
                                            <div style={{ fontSize: '10.5px', color: 'var(--text-info)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>Purchasing & Receiving</div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span style={{ color: 'var(--text-secondary)' }}>Last Rec Date:</span>
                                                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{lastReceivedDate}</span>
                                              </div>
                                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span style={{ color: 'var(--text-secondary)' }}>Last ETA:</span>
                                                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{lastExpectedEta}</span>
                                              </div>
                                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span style={{ color: 'var(--text-secondary)' }}>Received Value:</span>
                                                <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>R {formatNum2(valueReceived)}</strong>
                                              </div>
                                              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '8px', marginTop: '4px' }}>
                                                <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Outstanding:</span>
                                                <strong style={{ fontFamily: 'monospace', color: valueOutstandingRec > 0 ? 'var(--text-warning)' : 'var(--text-success)' }}>R {formatNum2(valueOutstandingRec)}</strong>
                                              </div>
                                            </div>
                                          </div>
                                        )}

                                        {activeTab === 'invoicing' && (
                                          <div style={{ 
                                            background: 'linear-gradient(135deg, var(--bg-secondary) 0%, var(--bg-primary) 100%)', 
                                            border: '1.5px solid var(--border)', 
                                            borderRadius: '8px', 
                                            padding: '20px',
                                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
                                            height: '100%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'center'
                                          }}>
                                            <div style={{ fontSize: '10.5px', color: 'var(--text-info)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>Invoicing Totals</div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span style={{ color: 'var(--text-secondary)' }}>Invoiced Value:</span>
                                                <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>R {formatNum2(valueInvoiced)}</strong>
                                              </div>
                                              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '8px', marginTop: '4px' }}>
                                                <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Still to Invoice:</span>
                                                <strong style={{ fontFamily: 'monospace', color: valueStillToInvoice > 0 ? 'var(--text-warning)' : 'var(--text-success)' }}>R {formatNum2(valueStillToInvoice)}</strong>
                                              </div>
                                            </div>
                                          </div>
                                        )}

                                        {activeTab === 'delivery' && (
                                          <div style={{ 
                                            background: 'linear-gradient(135deg, var(--bg-secondary) 0%, var(--bg-primary) 100%)', 
                                            border: '1.5px solid var(--border)', 
                                            borderRadius: '8px', 
                                            padding: '20px',
                                            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
                                            height: '100%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'center'
                                          }}>
                                            <div style={{ fontSize: '10.5px', color: 'var(--text-info)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>Delivery Logistics</div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span style={{ color: 'var(--text-secondary)' }}>Delivered Value:</span>
                                                <strong style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>R {formatNum2(valueDelivered)}</strong>
                                              </div>
                                              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '8px', marginTop: '4px' }}>
                                                <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Still to Deliver:</span>
                                                <strong style={{ fontFamily: 'monospace', color: valueStillToDeliver > 0 ? 'var(--text-warning)' : 'var(--text-success)' }}>R {formatNum2(valueStillToDeliver)}</strong>
                                              </div>
                                            </div>
                                          </div>
                                        )}
                                      </div>

                                    </div>

                                    {/* Monthly Realization Grid with collapse toggle */}
                                    {(() => {
                                      const parseDate = (str) => {
                                        if (!str || str === '—' || str === 'TBD') return null;
                                        let d = new Date(str);
                                        if (!isNaN(d.getTime())) return d;
                                        const parts = str.split(/[-/]/);
                                        if (parts.length === 3) {
                                          if (parts[2].length === 4) {
                                            const dd = parseInt(parts[0], 10);
                                            const mm = parseInt(parts[1], 10) - 1;
                                            const yyyy = parseInt(parts[2], 10);
                                            d = new Date(yyyy, mm, dd);
                                            if (!isNaN(d.getTime())) return d;
                                          } else if (parts[0].length === 4) {
                                            const yyyy = parseInt(parts[0], 10);
                                            const mm = parseInt(parts[1], 10) - 1;
                                            const dd = parseInt(parts[2], 10);
                                            d = new Date(yyyy, mm, dd);
                                            if (!isNaN(d.getTime())) return d;
                                          }
                                        }
                                        return null;
                                      };

                                      const intervals = [];
                                      const today = new Date();
                                      let earliestDate = new Date(today.getFullYear(), today.getMonth(), 1);

                                      activeOrderItems.forEach(item => {
                                        const defaults = getItemDefaults(item);
                                        const poEta = item.poEta !== undefined ? item.poEta : defaults.poEta;
                                        const receivedDate = item.receivedDate !== undefined ? item.receivedDate : defaults.receivedDate;
                                        const invoiceDate = item.invoiceDate !== undefined ? item.invoiceDate : defaults.invoiceDate;
                                        
                                        const d1 = parseDate(poEta);
                                        const d2 = parseDate(receivedDate);
                                        const d3 = parseDate(invoiceDate);
                                        
                                        if (d1 && d1 < earliestDate) earliestDate = d1;
                                        if (d2 && d2 < earliestDate) earliestDate = d2;
                                        if (d3 && d3 < earliestDate) earliestDate = d3;
                                        
                                        const history = item.deliveryHistory || defaults.deliveryHistory || [];
                                        history.forEach(h => {
                                          const d4 = parseDate(h.date);
                                          if (d4 && d4 < earliestDate) earliestDate = d4;
                                        });
                                      });

                                      const startYear = gridFinYearStart;
                                      const startMonth = 2; // March (0-indexed is 2)

                                      for (let i = 0; i < 12; i++) {
                                        const sDate = new Date(startYear, startMonth + i, 1);
                                        const eDate = new Date(startYear, startMonth + i + 1, 0);
                                        
                                        const pad = (n) => String(n).padStart(2, '0');
                                        const startStr = `${pad(sDate.getDate())}/${pad(sDate.getMonth() + 1)}/${sDate.getFullYear()}`;
                                        const endStr = `${pad(eDate.getDate())}/${pad(eDate.getMonth() + 1)}/${eDate.getFullYear()}`;
                                        
                                        intervals.push({
                                          startYear: sDate.getFullYear(),
                                          startMonth: sDate.getMonth(),
                                          startStr,
                                          endStr,
                                          expectedRec: 0,
                                          received: 0,
                                          expectedInv: 0,
                                          invoiced: 0,
                                          expectedDel: 0,
                                          delivered: 0
                                        });
                                      }

                                      activeOrderItems.forEach(item => {
                                        const defaults = getItemDefaults(item);
                                        const qty = Number(item.qty) || 0;
                                        const retail = Number(item.unitRetail) || 0;
                                        const isService = (item.itemType || item.item_type) === 'Service';
                                        const stockStatus = item.stockStatus !== undefined ? item.stockStatus : defaults.stockStatus || '';
                                        
                                        // Service items count as fully received
                                        const recQty = isService ? qty : (stockStatus === 'All Stock on Hand' ? qty : (Number(item.receivedQty !== undefined ? item.receivedQty : defaults.receivedQty) || 0));
                                        const recVal = recQty * retail;
                                        const outRecVal = isService ? 0 : (stockStatus === 'All Stock on Hand' ? 0 : Math.max(0, qty - recQty)) * retail;
                                        
                                        const rDate = parseDate(item.receivedDate || defaults.receivedDate) || new Date();
                                        const etaDate = parseDate(item.poEta || defaults.poEta) || new Date();
                                        
                                        if (recVal > 0) {
                                          const match = intervals.find(inv => inv.startYear === rDate.getFullYear() && inv.startMonth === rDate.getMonth());
                                          if (match) match.received += recVal;
                                          else if (rDate < new Date(startYear, startMonth, 1)) intervals[0].received += recVal;
                                          else intervals[11].received += recVal;
                                        }
                                        if (outRecVal > 0) {
                                          const match = intervals.find(inv => inv.startYear === etaDate.getFullYear() && inv.startMonth === etaDate.getMonth());
                                          if (match) match.expectedRec += outRecVal;
                                          else if (etaDate < new Date(startYear, startMonth, 1)) intervals[0].expectedRec += outRecVal;
                                          else intervals[11].expectedRec += outRecVal;
                                        }
                                        
                                        const invQty = Number(item.invoiceQty !== undefined ? item.invoiceQty : defaults.invoiceQty) || 0;
                                        const invVal = invQty * retail;
                                        const outInvVal = Math.max(0, qty - invQty) * retail;
                                        const iDate = parseDate(item.invoiceDate || defaults.invoiceDate) || new Date();
                                        
                                        if (invVal > 0) {
                                          const match = intervals.find(inv => inv.startYear === iDate.getFullYear() && inv.startMonth === iDate.getMonth());
                                          if (match) match.invoiced += invVal;
                                          else if (iDate < new Date(startYear, startMonth, 1)) intervals[0].invoiced += invVal;
                                          else intervals[11].invoiced += invVal;
                                        }
                                        if (outInvVal > 0) {
                                          const match = intervals.find(inv => inv.startYear === etaDate.getFullYear() && inv.startMonth === etaDate.getMonth());
                                          if (match) match.expectedInv += outInvVal;
                                          else if (etaDate < new Date(startYear, startMonth, 1)) intervals[0].expectedInv += outInvVal;
                                          else intervals[11].expectedInv += outInvVal;
                                        }
                                        
                                        const delQty = Number(item.deliveryQty !== undefined ? item.deliveryQty : defaults.deliveryQty) || 0;
                                        const outDelVal = Math.max(0, qty - delQty) * retail;
                                        const history = item.deliveryHistory || defaults.deliveryHistory || [];
                                        
                                        history.forEach(h => {
                                          const dVal = (Number(h.qty) || 0) * retail;
                                          if (dVal > 0) {
                                            const dDate = parseDate(h.date) || new Date();
                                            const match = intervals.find(inv => inv.startYear === dDate.getFullYear() && inv.startMonth === dDate.getMonth());
                                            if (match) match.delivered += dVal;
                                            else if (dDate < new Date(startYear, startMonth, 1)) intervals[0].delivered += dVal;
                                            else intervals[11].delivered += dVal;
                                          }
                                        });
                                        if (outDelVal > 0) {
                                          const match = intervals.find(inv => inv.startYear === etaDate.getFullYear() && inv.startMonth === etaDate.getMonth());
                                          if (match) match.expectedDel += outDelVal;
                                          else if (etaDate < new Date(startYear, startMonth, 1)) intervals[0].expectedDel += outDelVal;
                                          else intervals[11].expectedDel += outDelVal;
                                        }
                                      });

                                      // Get starting year of the order for reference
                                      const currentOrderObj = allOrders.find(o => o.id === selectedOrderId) || {};
                                      const orderDateStr = currentOrderObj.orderDate || new Date().toISOString().split('T')[0];
                                      const orderDateObj = new Date(orderDateStr);
                                      const orderFinYearStart = (!isNaN(orderDateObj.getTime()) && orderDateObj.getMonth() >= 2) 
                                        ? orderDateObj.getFullYear() 
                                        : (orderDateObj.getFullYear() - 1);

                                      return (
                                        <div style={{ marginTop: '24px', borderTop: '1px solid var(--border)', paddingTop: '20px' }}>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                              <h5 style={{ margin: 0, fontSize: '12px', color: 'var(--text-primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                                Monthly Financial Projections & Ledger
                                              </h5>
                                              {showMonthlyGrid && (
                                                <select
                                                  value={gridFinYearStart}
                                                  onChange={(e) => setGridFinYearStart(Number(e.target.value))}
                                                  style={{
                                                    fontSize: '11px',
                                                    padding: '2px 8px',
                                                    height: '24px',
                                                    borderRadius: '4px',
                                                    border: '1px solid var(--border)',
                                                    background: 'var(--bg-primary)',
                                                    color: 'var(--text-primary)',
                                                    outline: 'none'
                                                  }}
                                                >
                                                  <option value={orderFinYearStart - 1}>Previous FY ({orderFinYearStart - 1}/{String(orderFinYearStart).slice(2)})</option>
                                                  <option value={orderFinYearStart}>Order FY ({orderFinYearStart}/{String(orderFinYearStart + 1).slice(2)})</option>
                                                  <option value={orderFinYearStart + 1}>Next FY ({orderFinYearStart + 1}/{String(orderFinYearStart + 2).slice(2)})</option>
                                                </select>
                                              )}
                                            </div>
                                            <button
                                              type="button"
                                              className="btn btn-xs btn-ghost"
                                              onClick={() => setShowMonthlyGrid(!showMonthlyGrid)}
                                              style={{ fontSize: '10px', height: '24px', padding: '2px 10px', border: '1px solid var(--border)', borderRadius: '4px', background: 'var(--bg-primary)' }}
                                            >
                                              {showMonthlyGrid ? 'Hide Table ▲' : 'Show Table ▼'}
                                            </button>
                                          </div>
                                          
                                          {showMonthlyGrid && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                              {/* Sub-tab selection bar for distinct module grid */}
                                              <div style={{ display: 'flex', gap: '4px', background: 'var(--bg-primary)', padding: '3px', borderRadius: '6px', width: 'fit-content', border: '1px solid var(--border)' }}>
                                                {[
                                                  { key: 'receiving', label: 'Procurement & Receiving' },
                                                  { key: 'invoicing', label: 'Invoicing Progress' },
                                                  { key: 'delivery', label: 'Delivery Logistics' }
                                                ].map(tab => (
                                                  <button
                                                    key={tab.key}
                                                    type="button"
                                                    onClick={() => setGridSubTab(tab.key)}
                                                    style={{
                                                      fontSize: '10.5px',
                                                      padding: '4px 12px',
                                                      borderRadius: '4px',
                                                      border: 'none',
                                                      cursor: 'pointer',
                                                      fontWeight: gridSubTab === tab.key ? 600 : 400,
                                                      background: gridSubTab === tab.key ? 'var(--bg-secondary)' : 'transparent',
                                                      color: gridSubTab === tab.key ? 'var(--text-info)' : 'var(--text-secondary)',
                                                      transition: 'all 0.15s ease'
                                                    }}
                                                  >
                                                    {tab.label}
                                                  </button>
                                                ))}
                                              </div>

                                              <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '6px' }}>
                                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'left' }}>
                                                  <thead>
                                                    <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-secondary)', fontWeight: 600 }}>
                                                      <th style={{ padding: '8px 12px' }}>Start Date</th>
                                                      <th style={{ padding: '8px 12px' }}>End Date</th>
                                                      {gridSubTab === 'receiving' && (
                                                        <>
                                                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Expected to Receive</th>
                                                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Realized (Received)</th>
                                                        </>
                                                      )}
                                                      {gridSubTab === 'invoicing' && (
                                                        <>
                                                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Expected to Invoice</th>
                                                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Realized (Invoiced)</th>
                                                        </>
                                                      )}
                                                      {gridSubTab === 'delivery' && (
                                                        <>
                                                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Expected to Deliver</th>
                                                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Realized (Delivered)</th>
                                                        </>
                                                      )}
                                                    </tr>
                                                  </thead>
                                                  <tbody>
                                                    {intervals.map((inv, idx) => (
                                                      <tr key={idx} style={{ borderBottom: '1px solid var(--border)', background: idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                                                        <td style={{ padding: '8px 12px', color: 'var(--text-primary)', fontFamily: 'monospace' }}>{inv.startStr}</td>
                                                        <td style={{ padding: '8px 12px', color: 'var(--text-primary)', fontFamily: 'monospace' }}>{inv.endStr}</td>
                                                        {gridSubTab === 'receiving' && (
                                                          <>
                                                            <td style={{ padding: '8px 12px', textAlign: 'right', color: inv.expectedRec > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)', fontFamily: 'monospace' }}>
                                                              R {formatNum2(inv.expectedRec)}
                                                            </td>
                                                            <td style={{ padding: '8px 12px', textAlign: 'right', color: inv.received > 0 ? 'var(--text-success)' : 'var(--text-tertiary)', fontFamily: 'monospace' }}>
                                                              R {formatNum2(inv.received)}
                                                            </td>
                                                          </>
                                                        )}
                                                        {gridSubTab === 'invoicing' && (
                                                          <>
                                                            <td style={{ padding: '8px 12px', textAlign: 'right', color: inv.expectedInv > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)', fontFamily: 'monospace' }}>
                                                              R {formatNum2(inv.expectedInv)}
                                                            </td>
                                                            <td style={{ padding: '8px 12px', textAlign: 'right', color: inv.invoiced > 0 ? 'var(--text-success)' : 'var(--text-tertiary)', fontFamily: 'monospace' }}>
                                                              R {formatNum2(inv.invoiced)}
                                                            </td>
                                                          </>
                                                        )}
                                                        {gridSubTab === 'delivery' && (
                                                          <>
                                                            <td style={{ padding: '8px 12px', textAlign: 'right', color: inv.expectedDel > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)', fontFamily: 'monospace' }}>
                                                              R {formatNum2(inv.expectedDel)}
                                                            </td>
                                                            <td style={{ padding: '8px 12px', textAlign: 'right', color: inv.delivered > 0 ? 'var(--text-success)' : 'var(--text-tertiary)', fontFamily: 'monospace' }}>
                                                              R {formatNum2(inv.delivered)}
                                                            </td>
                                                          </>
                                                        )}
                                                      </tr>
                                                    ))}
                                                  </tbody>
                                                </table>
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })()}
                                  </div>
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </div>

                    </>
                  );
                })()}
              </div>

          </div>
        </div>
      )}

      {/* CREATE PURCHASE ORDER MODAL */}
      <ClientDocumentModal
        isOpen={showClientDocModal}
        onClose={() => setShowClientDocModal(false)}
        projects={projects}
        allOrders={allOrders}
        initialProjectKey={projectFilterKey !== 'All' ? projectFilterKey : null}
        initialOrderId={selectedOrderId || null}
      />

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
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Linked Project</label>
                  <select 
                    className="form-control" 
                    value={newPoForm.projectKey} 
                    onChange={e => setNewPoForm({...newPoForm, projectKey: e.target.value})}
                  >
                    {Object.values(projects).map(p => (
                      <option key={p.key} value={p.key}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Hardware Supplier</label>
                  <select 
                    className="form-control" 
                    value={newPoForm.supplier} 
                    onChange={e => setNewPoForm({...newPoForm, supplier: e.target.value})}
                  >
                    <option>Molecule Dist.</option>
                    <option>Modus Lighting</option>
                    <option>Philips Advance</option>
                    <option>Made by 1-to-1</option>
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
                  {isSubmittingPo ? 'Initializing...' : 'Initialize Sales Order & Open Spec 📈'}
                </button>
              </div>
            </form>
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
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-primary)', fontWeight: 500, lineHeight: '1.5' }}>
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
      {/* PO Reference Datalist Options */}
      <datalist id="po-ref-options">
        <option value="Stock in Hand" />
        <option value="Client Supplied" />
      </datalist>


      {/* MODAL: ITEM NOTE VIEWER (SALES TRACKER) */}
      {activeItemNoteView && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1300
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '480px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '10px', overflow: 'hidden', boxShadow: '0 8px 30px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: 700 }}>
                <span>📝 Item Note</span>
                <span style={{ fontFamily: 'monospace', color: 'var(--text-info)', fontSize: '12px' }}>[{activeItemNoteView.code}]</span>
              </div>
              <button 
                type="button" 
                className="btn btn-ghost" 
                style={{ padding: '4px' }} 
                onClick={() => setActiveItemNoteView(null)}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', padding: '8px 12px', borderRadius: '6px' }}>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Description: </span>
                {activeItemNoteView.description || 'No description'}
              </div>

              <div style={{ background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '6px', padding: '12px 14px' }}>
                <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: '#d97706', marginBottom: '4px' }}>
                  Notes Attached
                </div>
                <div style={{ fontSize: '13px', color: 'var(--text-primary)', whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                  {activeItemNoteView.notes}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '12px 18px', borderTop: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setActiveItemNoteView(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WAYBILL HISTORY MODAL */}
      {waybillHistoryModalItem && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
          paddingTop: '5vh', overflowY: 'auto',
          zIndex: 1200, animation: 'fadeIn 0.2s ease'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '500px', overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-primary)', padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
              <div className="card-title" style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                📦 Waybill Delivery Log - {waybillHistoryModalItem.code}
              </div>
              <button type="button" className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setWaybillHistoryModalItem(null)}>✕</button>
            </div>
            
            <div style={{ padding: '20px', maxHeight: '60vh', overflowY: 'auto' }}>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '15px' }}>
                {waybillHistoryModalItem.description}
              </p>
              
              <table className="table" style={{ width: '100%', fontSize: '12px' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-primary)' }}>
                    <th style={{ textAlign: 'left', padding: '8px' }}>Waybill / Delivery Note</th>
                    <th style={{ textAlign: 'center', padding: '8px', width: '80px' }}>Qty Del</th>
                    <th style={{ textAlign: 'right', padding: '8px', width: '100px' }}>Date</th>
                    <th style={{ textAlign: 'center', padding: '8px', width: '50px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {waybillHistoryModalItem.deliveryHistory.map((dh, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '8px', fontWeight: 500 }}><code>{dh.ref}</code></td>
                      <td style={{ padding: '8px', textAlign: 'center', fontWeight: 'bold', color: 'var(--text-danger)' }}>{dh.qty}</td>
                      <td style={{ padding: '8px', textAlign: 'right', color: 'var(--text-secondary)' }}>{dh.date}</td>
                      <td style={{ padding: '8px', textAlign: 'center', display: 'flex', gap: '4px', justifyContent: 'center' }}>
                        <button 
                          type="button" 
                          className="btn btn-xs btn-ghost text-error" 
                          style={{ minHeight: 'unset', height: '24px', padding: '0 6px', color: 'var(--text-danger)' }}
                          onClick={() => handleDeleteWaybill(waybillHistoryModalItem, dh.ref, dh.date)}
                          title="Delete Waybill Log"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  ))}

                </tbody>
              </table>
            </div>

            <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 20px', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn" onClick={() => setWaybillHistoryModalItem(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* PLAN BREAKDOWN MODAL */}
      {planBreakdownModalItem && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
          paddingTop: '6vh', overflowY: 'auto',
          zIndex: 1200, animation: 'fadeIn 0.2s ease'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '580px', overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg-secondary)', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)' }}>
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-primary)', padding: '14px 20px', borderBottom: '1px solid var(--border)' }}>
              <div>
                <div className="card-title" style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>📐 Plan Code & Location Breakdown</span>
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px', fontFamily: 'monospace' }}>
                  1:1 Code: <strong style={{ color: 'var(--text-primary)' }}>{planBreakdownModalItem.oneOneCode || '—'}</strong> │ Item: <strong style={{ color: 'var(--text-info)' }}>{planBreakdownModalItem.code || 'CUSTOM'}</strong>
                </div>
              </div>
              <button type="button" className="btn btn-ghost" style={{ padding: '4px 8px' }} onClick={() => setPlanBreakdownModalItem(null)}>✕</button>
            </div>
            
            <div style={{ padding: '16px 20px', maxHeight: '60vh', overflowY: 'auto' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '14px', lineHeight: 1.4 }}>
                {planBreakdownModalItem.description}
              </div>
              
              <table className="table" style={{ width: '100%', fontSize: '12px' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-primary)', borderBottom: '2px solid var(--border)' }}>
                    <th style={{ textAlign: 'left', padding: '8px 10px', width: '90px' }}>Plan Code</th>
                    <th style={{ textAlign: 'center', padding: '8px 10px', width: '60px' }}>Qty</th>
                    <th style={{ textAlign: 'left', padding: '8px 10px' }}>Area / Room</th>
                    <th style={{ textAlign: 'left', padding: '8px 10px', width: '90px' }}>Floor</th>
                  </tr>
                </thead>
                <tbody>
                  {(planBreakdownModalItem.planBreakdown || []).map((pb, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '8px 10px' }}>
                        <span style={{
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          color: 'var(--text-info)',
                          background: 'rgba(59, 130, 246, 0.1)',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          fontSize: '11px'
                        }}>
                          {pb.type || '—'}
                        </span>
                      </td>
                      <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700, fontSize: '12px' }}>
                        {pb.qty}
                      </td>
                      <td style={{ padding: '8px 10px', color: 'var(--text-primary)', fontWeight: 500 }}>
                        {pb.area || '—'}
                      </td>
                      <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>
                        {pb.floor || 'Ground'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ background: 'var(--bg-primary)', fontWeight: 700, borderTop: '2px solid var(--border-strong)' }}>
                    <td style={{ padding: '10px' }}>Total Units:</td>
                    <td style={{ padding: '10px', textAlign: 'center', color: 'var(--text-success)', fontSize: '13px' }}>
                      {planBreakdownModalItem.qty}
                    </td>
                    <td colSpan={2} style={{ padding: '10px', color: 'var(--text-secondary)', fontSize: '11px' }}>
                      Across {(planBreakdownModalItem.planBreakdown || []).length} specification entries
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 20px', display: 'flex', justifyContent: 'flex-end', background: 'var(--bg-primary)' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setPlanBreakdownModalItem(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ITEM TRANSACTION LEDGER MODAL */}
      {activeItemLedgerModal && (() => {
        const { item, type, transactions } = activeItemLedgerModal;
        const totalOrdered = Number(item.qty) || 0;
        const netQty = transactions.reduce((sum, t) => sum + (Number(t.qty) || 0), 0);
        const netTotalVal = transactions.reduce((sum, t) => sum + (Number(t.total) || 0), 0);
        
        let modalTitle = 'Item Transaction History';
        let modalIcon = '📊';
        let typeBadgeColor = '#3b82f6';
        let typeBadgeBg = 'rgba(59, 130, 246, 0.12)';
        
        if (type === 'invoicing') {
          modalTitle = 'Item Invoicing & Credit History';
          modalIcon = '🧾';
          typeBadgeColor = '#f59e0b';
          typeBadgeBg = 'rgba(245, 158, 11, 0.12)';
        } else if (type === 'purchasing') {
          modalTitle = 'Item Procurement & PO History';
          modalIcon = '📦';
          typeBadgeColor = '#8b5cf6';
          typeBadgeBg = 'rgba(139, 92, 246, 0.12)';
        } else if (type === 'receiving') {
          modalTitle = 'Item Goods Received (GRN) History';
          modalIcon = '🚚';
          typeBadgeColor = '#10b981';
          typeBadgeBg = 'rgba(16, 185, 129, 0.12)';
        }

        const creditedSettledQty = type === 'invoicing'
          ? transactions.filter(t => t.type === 'credit_note' && t.re_invoice_intent !== 'WILL_REINVOICE').reduce((sum, t) => sum + Math.abs(Number(t.qty) || 0), 0)
          : 0;
        const effectiveSettledQty = Math.min(totalOrdered, Math.max(0, netQty) + creditedSettledQty);
        const isFullySettled = totalOrdered > 0 && (effectiveSettledQty >= totalOrdered || (netQty === 0 && creditedSettledQty >= totalOrdered));
        const isCredited = transactions.some(t => t.qty < 0 || t.type === 'credit_note');

        return (
          <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(5px)',
            display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
            paddingTop: '6vh', paddingBottom: '6vh', overflowY: 'auto',
            zIndex: 1250, animation: 'fadeIn 0.2s ease'
          }}>
            <div className="card" style={{ width: '100%', maxWidth: '780px', overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg-secondary)', boxShadow: '0 25px 35px -5px rgba(0, 0, 0, 0.55)', borderRadius: '12px' }}>
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', background: 'var(--bg-primary)', padding: '16px 22px', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontSize: '18px' }}>{modalIcon}</span>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {modalTitle}
                    </h3>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '6px',
                      color: typeBadgeColor,
                      background: typeBadgeBg,
                      textTransform: 'uppercase',
                      letterSpacing: '0.4px'
                    }}>
                      {type}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                    <span>1:1 Code: <strong style={{ color: 'var(--text-primary)', fontFamily: 'monospace' }}>{item.oneOneCode || '—'}</strong></span>
                    <span>│</span>
                    <span>Supplier Code: <strong style={{ color: 'var(--text-info)', fontFamily: 'monospace' }}>{item.code || 'CUSTOM'}</strong></span>
                    <span>│</span>
                    <span>Ordered: <strong style={{ color: 'var(--text-primary)' }}>{totalOrdered} units</strong></span>
                  </div>
                  {item.description && (
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '4px', maxWidth: '620px', lineHeight: 1.35 }}>
                      {item.description}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: '4px 8px', fontSize: '14px', lineHeight: 1 }}
                  onClick={() => setActiveItemLedgerModal(null)}
                >
                  ✕
                </button>
              </div>

              {/* Transactions List */}
              <div style={{ padding: '18px 22px', maxHeight: '55vh', overflowY: 'auto' }}>
                {transactions.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-tertiary)' }}>
                    <div style={{ fontSize: '32px', marginBottom: '8px' }}>📋</div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>No Transaction Entries Found</div>
                    <div style={{ fontSize: '11.5px', marginTop: '4px' }}>
                      There are currently no detailed line allocations recorded for this item under {type}.
                    </div>
                  </div>
                ) : (
                  <table className="table" style={{ width: '100%', fontSize: '12px', borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead>
                      <tr style={{ background: 'var(--bg-primary)', borderBottom: '2px solid var(--border)' }}>
                        <th style={{ textAlign: 'left', padding: '10px 12px' }}>Document Ref</th>
                        <th style={{ textAlign: 'left', padding: '10px 12px', width: '110px' }}>Date</th>
                        <th style={{ textAlign: 'center', padding: '10px 12px', width: '85px' }}>Qty Delta</th>
                        <th style={{ textAlign: 'right', padding: '10px 12px', width: '110px' }}>Unit Price</th>
                        <th style={{ textAlign: 'right', padding: '10px 12px', width: '120px' }}>Net Value</th>
                        <th style={{ textAlign: 'center', padding: '10px 12px', width: '110px' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((tr, idx) => {
                        const isNegative = Number(tr.qty) < 0;
                        const qtySign = isNegative ? '' : '+';
                        const qtyColor = isNegative ? 'var(--text-danger)' : 'var(--text-success)';
                        const valColor = isNegative ? 'var(--text-danger)' : 'var(--text-primary)';
                        const isCN = tr.type === 'credit_note';

                        return (
                          <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                            {/* Document Ref & Badge */}
                            <td style={{ padding: '10px 12px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{
                                  fontFamily: 'monospace',
                                  fontWeight: 700,
                                  fontSize: '11.5px',
                                  color: isCN ? 'var(--text-danger)' : 'var(--text-info)',
                                  background: isCN ? 'rgba(239, 68, 68, 0.12)' : 'rgba(59, 130, 246, 0.1)',
                                  border: isCN ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(59, 130, 246, 0.25)',
                                  padding: '2px 7px',
                                  borderRadius: '4px'
                                }}>
                                  {isCN ? `🔴 ${tr.ref}` : tr.ref}
                                </span>
                                <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                                  ({tr.typeLabel || tr.type})
                                </span>
                              </div>
                              {tr.re_invoice_intent && (
                                <div style={{ fontSize: '10px', color: tr.re_invoice_intent === 'WILL_NOT_REINVOICE' ? '#10b981' : '#f59e0b', marginTop: '2px', fontWeight: 600 }}>
                                  {tr.re_invoice_intent === 'WILL_NOT_REINVOICE' ? '✓ Will Not Re-invoice (Permanent Credit)' : '↻ Will Re-invoice (Temporary Correction)'}
                                </div>
                              )}
                              {tr.supplier && (
                                <div style={{ fontSize: '10px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                  Supplier: {tr.supplier}
                                </div>
                              )}
                            </td>

                            {/* Date */}
                            <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontFamily: 'monospace', fontSize: '11.5px' }}>
                              {tr.date || '—'}
                            </td>

                            {/* Signed Quantity Delta */}
                            <td style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 700, fontFamily: 'monospace', fontSize: '12.5px', color: qtyColor }}>
                              {qtySign}{tr.qty}
                            </td>

                            {/* Unit Price */}
                            <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                              R {formatNum2(tr.unitPrice || 0)}
                            </td>

                            {/* Net Value */}
                            <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: valColor }}>
                              {isNegative ? '-' : ''}R {formatNum2(Math.abs(roundCents(tr.total || 0)))}
                            </td>

                            {/* Direct Deep-link Action Button */}
                            <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                              <button
                                type="button"
                                className="btn btn-xs btn-primary"
                                style={{
                                  padding: '3px 8px',
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  height: '24px',
                                  minHeight: '24px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                                title={`Navigate directly to ${tr.ref} in ${tr.page}`}
                                onClick={() => {
                                  setActiveItemLedgerModal(null);
                                  handleNavigateToDoc(tr.page, tr.ref, selectedProjectKey);
                                }}
                              >
                                View Doc ↗
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr style={{ background: 'var(--bg-primary)', fontWeight: 700, borderTop: '2px solid var(--border-strong)' }}>
                        <td style={{ padding: '12px' }}>
                          <span style={{ fontSize: '12px', color: 'var(--text-primary)' }}>Net Totals:</span>
                        </td>
                        <td style={{ padding: '12px', color: 'var(--text-secondary)', fontSize: '11px' }}>
                          {transactions.length} entries
                        </td>
                        <td style={{ padding: '12px', textAlign: 'center', color: (isFullySettled || netQty >= totalOrdered) ? 'var(--text-success)' : 'var(--text-warning)', fontSize: '13px', fontFamily: 'monospace' }}>
                          {netQty} / {totalOrdered}
                          {type === 'invoicing' && creditedSettledQty > 0 && (
                            <div style={{ fontSize: '10px', color: '#10b981', fontWeight: 600 }}>
                              ({creditedSettledQty} Credited/Settled)
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '12px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '11px' }}>
                          Net Value:
                        </td>
                        <td style={{ padding: '12px', textAlign: 'right', color: 'var(--text-primary)', fontSize: '13px', fontFamily: 'monospace' }}>
                          R {formatNum2(netTotalVal)}
                        </td>
                        <td style={{ padding: '12px' }}></td>
                      </tr>
                    </tfoot>
                  </table>
                )}
              </div>

              {/* Modal Footer */}
              <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-primary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Status:</span>
                  {totalOrdered > 0 && isFullySettled ? (
                    <span className="badge b-success" style={{ fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      ✓ 100% Settled {isCredited && (creditedSettledQty > 0 ? `(${creditedSettledQty} Credited)` : '(Credited)')}
                    </span>
                  ) : (totalOrdered > 0 && netQty === 0 && isCredited) ? (
                    <span className="badge b-warning" style={{ fontSize: '11px' }}>
                      Fully Credited (0 Active Invoiced)
                    </span>
                  ) : (totalOrdered > 0 && netQty > 0) ? (
                    <span className="badge b-info" style={{ fontSize: '11px' }}>
                      Partially Fulfilled ({Math.round((effectiveSettledQty / totalOrdered) * 100)}%)
                    </span>
                  ) : (
                    <span className="badge" style={{ fontSize: '11px', background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
                      Pending (0%)
                    </span>
                  )}
                </div>
                <button type="button" className="btn btn-secondary" onClick={() => setActiveItemLedgerModal(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* PAYMENTS VIEWER MODAL */}
      {showPaymentViewer && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
          paddingTop: '5vh', overflowY: 'auto',
          zIndex: 1200, animation: 'fadeIn 0.2s ease'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '600px', overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-primary)', padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
              <div className="card-title" style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                💳 Payments Log Viewer - Quotation {selectedOrderId}
              </div>
              <button type="button" className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setShowPaymentViewer(false)}>✕</button>
            </div>
            
            <div style={{ padding: '20px' }}>
              <table className="table" style={{ width: '100%', fontSize: '12.5px', marginBottom: '15px' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-primary)' }}>
                    <th style={{ textAlign: 'left', padding: '8px' }}>Receipt #</th>
                    <th style={{ textAlign: 'left', padding: '8px' }}>Date</th>
                    <th style={{ textAlign: 'left', padding: '8px' }}>Payment Type</th>
                    <th style={{ textAlign: 'left', padding: '8px' }}>Reference / Notes</th>
                    <th style={{ textAlign: 'right', padding: '8px', width: '120px' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {orderPayments.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                        No payments allocated yet for this order.
                      </td>
                    </tr>
                  ) : (
                    orderPayments.map((p, idx) => (
                      <tr key={p.id || idx} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '8px', fontWeight: 700, fontFamily: 'monospace', color: '#3b82f6' }}>
                          {p.receipt_no || p.receiptNo || (p.reference && p.reference.startsWith('RC-') ? p.reference : `RC-00000${idx + 1}`)}
                        </td>
                        <td style={{ padding: '8px' }}>{p.date || '—'}</td>
                        <td style={{ padding: '8px' }}>
                          <span style={{ fontSize: '11px', fontWeight: 600, padding: '2px 6px', borderRadius: '4px', background: 'rgba(96, 165, 250, 0.15)', color: 'var(--text-info)' }}>
                            {p.type || 'Deposit Payment'}
                          </span>
                        </td>
                        <td style={{ padding: '8px', color: 'var(--text-secondary)' }}>{p.notes || p.reference || '—'}</td>
                        <td style={{ padding: '8px', textAlign: 'right', fontWeight: 'bold', color: 'var(--text-success)', fontFamily: 'monospace' }}>
                          R {formatNum2((Number(p.amount) || 0))}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              
              <div style={{ background: 'var(--bg-primary)', borderRadius: '6px', padding: '12px', display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 600 }}>
                <span>Total Paid to Date:</span>
                <span style={{ color: 'var(--text-success)', fontFamily: 'monospace' }}>R {formatNum2((Number(orderPaidAmount) || 0))}</span>
              </div>
            </div>

            <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button 
                type="button" 
                className="btn btn-sm btn-outline"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                onClick={() => {
                  setShowPaymentViewer(false);
                  navigate('/payments');
                }}
              >
                <CreditCard size={13} /> Open Payments & Allocations Hub
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setShowPaymentViewer(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* READ-ONLY AUDIT COMPARISON HEATMAP MODAL (INSTANT EXCEL UPLOAD) */}
      {showAuditModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1250
        }}>
          <div style={{ width: '100%', maxWidth: '580px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '12px', padding: '22px', boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                🔍 3. Read-Only Audit Heatmap (Instant Excel Upload)
              </h3>
              <button onClick={() => { setShowAuditModal(false); setAuditResult(null); }} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '16px' }}>✕</button>
            </div>

            <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: '1.5' }}>
              Upload your <b>Master Reconciliation File (.xlsx / .csv)</b> or <b>Master Multi-Tab Excel (.xlsx)</b> to cross-reference directly against the live Cloud SQL database.
              <br/><br/>
              <span style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#60a5fa', padding: '4px 8px', borderRadius: '4px', border: '1px solid rgba(59, 130, 246, 0.3)', fontSize: '11px', display: 'inline-block' }}>
                🛡️ 100% READ-ONLY AUDIT: Your Portal database will NEVER be updated, modified, or overwritten.
              </span>
            </div>

            {/* UPLOAD FILE ZONE */}
            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>
                📁 Select or Drop Reconciliation File (.xlsx / .csv) or Master Excel Workbook
              </label>
              <div
                style={{
                  border: '2px dashed var(--border)',
                  borderRadius: '8px',
                  padding: '24px 16px',
                  textAlign: 'center',
                  background: 'var(--bg-secondary)',
                  cursor: 'pointer'
                }}
                onClick={() => document.getElementById('audit-excel-file-input').click()}
                onDragOver={(e) => { e.preventDefault(); }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    handleAuditExcelUpload(e.dataTransfer.files[0]);
                  }
                }}
              >
                <div style={{ fontSize: '28px', marginBottom: '8px' }}>📊</div>
                <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)', marginBottom: '4px' }}>
                  Click to browse or drag & drop Reconciliation File (.xlsx / .csv)
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                  Supports both pre-formatted 41-column master tables and raw multi-tab project workbooks.
                </div>
                <input
                  id="audit-excel-file-input"
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleAuditExcelUpload(e.target.files[0]);
                    }
                  }}
                />
              </div>
            </div>

            {auditLoading && (
              <div style={{ padding: '14px', background: 'rgba(59, 130, 246, 0.08)', border: '1px solid rgba(59, 130, 246, 0.25)', borderRadius: '10px', marginBottom: '16px', fontSize: '12.5px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontWeight: 700, color: '#60a5fa' }}>{auditProgress.stage || 'Analyzing Live Data...'}</span>
                  <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>{auditProgress.percent}%</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: `${auditProgress.percent}%`, height: '100%', background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)', borderRadius: '4px', transition: 'width 0.3s ease' }}></div>
                </div>
              </div>
            )}

            {auditResult && !auditLoading && (
              <div style={{ padding: '14px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '10px', marginBottom: '16px', fontSize: '12.5px' }}>
                <div style={{ color: '#10b981', fontWeight: 700, fontSize: '13.5px', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>✅ Audit Comparison Complete!</span>
                </div>

                {auditResult.stats && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '12px' }}>
                    <div style={{ background: 'var(--bg-secondary)', padding: '8px', borderRadius: '6px', textAlign: 'center', border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>{auditResult.stats.total_orders_audited}</div>
                      <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>Total Orders</div>
                    </div>
                    <div style={{ background: 'rgba(16, 185, 129, 0.15)', padding: '8px', borderRadius: '6px', textAlign: 'center', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                      <div style={{ fontSize: '16px', fontWeight: 800, color: '#10b981' }}>{auditResult.stats.matches_count}</div>
                      <div style={{ fontSize: '10.5px', color: '#10b981' }}>🟢 Matching</div>
                    </div>
                    <div style={{ background: 'rgba(239, 68, 68, 0.15)', padding: '8px', borderRadius: '6px', textAlign: 'center', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                      <div style={{ fontSize: '16px', fontWeight: 800, color: '#ef4444' }}>{auditResult.stats.mismatches_count}</div>
                      <div style={{ fontSize: '10.5px', color: '#ef4444' }}>🔴 Mismatches</div>
                    </div>
                    <div style={{ background: 'rgba(245, 158, 11, 0.15)', padding: '8px', borderRadius: '6px', textAlign: 'center', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                      <div style={{ fontSize: '16px', fontWeight: 800, color: '#f59e0b' }}>{auditResult.stats.missing_in_portal_count}</div>
                      <div style={{ fontSize: '10.5px', color: '#f59e0b' }}>🛑 Missing in Portal</div>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
                  {auditResult.spreadsheet_url && (
                    <a
                      href={auditResult.spreadsheet_url}
                      target="_blank"
                      rel="noreferrer"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#2563eb', color: '#ffffff', padding: '7px 14px', borderRadius: '6px', textDecoration: 'none', fontWeight: 700, fontSize: '12px' }}
                    >
                      📊 Open Live Heatmap in Google Sheets ↗
                    </a>
                  )}

                  {auditResult.heatmap_rows && (
                    <button
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => {
                        const wb = XLSX.utils.book_new();
                        
                        // Tab 1: Audit Heatmap
                        const ws1 = XLSX.utils.aoa_to_sheet(auditResult.heatmap_rows);
                        XLSX.utils.book_append_sheet(wb, ws1, "🚨 AUDIT & DISCREPANCY HEATMAP");

                        // Tab 2: Current Live System Data
                        if (auditResult.legacy_rows && auditResult.legacy_rows.length > 0) {
                          const ws2 = XLSX.utils.aoa_to_sheet(auditResult.legacy_rows);
                          XLSX.utils.book_append_sheet(wb, ws2, "Current Live System Data");
                        }

                        // Tab 3: Portal Cloud SQL Database
                        if (auditResult.portal_rows && auditResult.portal_rows.length > 0) {
                          const ws3 = XLSX.utils.aoa_to_sheet(auditResult.portal_rows);
                          XLSX.utils.book_append_sheet(wb, ws3, "Portal Cloud SQL Database");
                        }

                        XLSX.writeFile(wb, `1-to-1_World_Live_System_Audit_Comparison_${new Date().toISOString().split('T')[0]}.xlsx`);
                      }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border)', padding: '7px 14px', borderRadius: '6px', fontWeight: 700, fontSize: '12px', cursor: 'pointer' }}
                    >
                      📥 Download Audit Excel (.xlsx)
                    </button>
                  )}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button className="btn btn-secondary" onClick={() => { setShowAuditModal(false); setAuditResult(null); }}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* EXTERNAL SHEET ACTUALS RECONCILIATION & DISCREPANCY AUDIT MODAL */}
      {showSheetComparisonModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1350, animation: 'fadeIn 0.2s ease', padding: '16px'
        }}>
          <div className="card" style={{ 
            width: '100%', 
            maxWidth: '1280px', 
            height: '92vh', 
            display: 'flex', 
            flexDirection: 'column', 
            background: 'var(--bg-primary)', 
            border: '1px solid var(--border)', 
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)', 
            borderRadius: '12px', 
            overflow: 'hidden' 
          }}>
            
            {/* MODAL HEADER */}
            <div style={{ 
              padding: '16px 20px', 
              background: 'var(--bg-secondary)', 
              borderBottom: '1px solid var(--border)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '24px' }}>📊</span>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      External Sheet Actuals vs Portal Live Audit
                    </h3>
                    {isSavingSheetComparison && (
                      <span style={{ fontSize: '11px', color: 'var(--text-info)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12} /> Saving to Portal DB...
                      </span>
                    )}
                  </div>
                  <p style={{ margin: 0, fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                    Paste your tracking spreadsheet (ORDERS, STATUS, PROCURED %, INVOICED %, DELIVERED %) — data persists in Portal Cloud SQL so you can inspect & fix orders.
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {evaluatedComparisonRows.length > 0 && (
                  <button 
                    type="button" 
                    className="btn btn-sm btn-outline" 
                    onClick={handleExportComparisonExcel}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', height: '32px' }}
                  >
                    📥 Export Discrepancies Excel
                  </button>
                )}
                <button 
                  type="button" 
                  className="btn btn-sm btn-secondary" 
                  onClick={() => setShowSheetComparisonModal(false)}
                  style={{ height: '32px', padding: '0 14px', fontSize: '12px' }}
                >
                  Close
                </button>
              </div>
            </div>

            {/* KPI STATS CARDS */}
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
              gap: '12px', 
              padding: '14px 20px', 
              background: 'var(--bg-primary)',
              borderBottom: '1px solid var(--border)' 
            }}>
              <div style={{ padding: '10px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 600 }}>Total Sheet Rows</div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)' }}>{comparisonStats.total}</div>
                </div>
                <ClipboardList size={22} style={{ opacity: 0.4, color: 'var(--text-primary)' }} />
              </div>

              <div 
                style={{ 
                  padding: '10px 14px', 
                  background: sheetComparisonFilterTab === 'in_sync' ? 'rgba(74, 222, 128, 0.15)' : 'var(--bg-secondary)', 
                  border: sheetComparisonFilterTab === 'in_sync' ? '1.5px solid #4ade80' : '1px solid var(--border)', 
                  borderRadius: '8px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between',
                  cursor: 'pointer' 
                }}
                onClick={() => setSheetComparisonFilterTab(sheetComparisonFilterTab === 'in_sync' ? 'all' : 'in_sync')}
                title="Click to filter In Sync orders"
              >
                <div>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#4ade80', fontWeight: 700 }}>✅ In Sync</div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: '#4ade80' }}>{comparisonStats.inSync}</div>
                </div>
                <CheckCircle size={22} style={{ color: '#4ade80' }} />
              </div>

              <div 
                style={{ 
                  padding: '10px 14px', 
                  background: sheetComparisonFilterTab === 'discrepancies' ? 'rgba(245, 158, 11, 0.15)' : 'var(--bg-secondary)', 
                  border: sheetComparisonFilterTab === 'discrepancies' ? '1.5px solid #f59e0b' : '1px solid var(--border)', 
                  borderRadius: '8px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between',
                  cursor: 'pointer' 
                }}
                onClick={() => setSheetComparisonFilterTab(sheetComparisonFilterTab === 'discrepancies' ? 'all' : 'discrepancies')}
                title="Click to filter Discrepancies"
              >
                <div>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#f59e0b', fontWeight: 700 }}>⚠️ Discrepancies</div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: '#f59e0b' }}>{comparisonStats.discrepancies}</div>
                </div>
                <AlertTriangle size={22} style={{ color: '#f59e0b' }} />
              </div>

              <div 
                style={{ 
                  padding: '10px 14px', 
                  background: sheetComparisonFilterTab === 'not_found' ? 'rgba(239, 68, 68, 0.15)' : 'var(--bg-secondary)', 
                  border: sheetComparisonFilterTab === 'not_found' ? '1.5px solid #ef4444' : '1px solid var(--border)', 
                  borderRadius: '8px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between',
                  cursor: 'pointer' 
                }}
                onClick={() => setSheetComparisonFilterTab(sheetComparisonFilterTab === 'not_found' ? 'all' : 'not_found')}
                title="Click to filter Not Found orders"
              >
                <div>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#ef4444', fontWeight: 700 }}>❌ Not Found in Portal</div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: '#ef4444' }}>{comparisonStats.notFound}</div>
                </div>
                <AlertCircle size={22} style={{ color: '#ef4444' }} />
              </div>
            </div>

            {/* INPUT ACCORDION / QUICK PASTE BAR */}
            <div style={{ padding: '12px 20px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                
                {/* File Upload Button */}
                <label className="btn btn-sm btn-outline" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', margin: 0, height: '32px', fontSize: '12px' }}>
                  📂 Upload Sheet (.xlsx, .csv)
                  <input 
                    type="file" 
                    accept=".xlsx, .xls, .csv" 
                    onChange={handleSheetComparisonFileUpload} 
                    style={{ display: 'none' }} 
                  />
                </label>

                {/* Paste Area Quick Toggle */}
                <details style={{ flex: 1, minWidth: '280px' }}>
                  <summary style={{ cursor: 'pointer', fontSize: '12px', fontWeight: 600, color: 'var(--text-info)', userSelect: 'none' }}>
                    📋 {sheetComparisonRows.length > 0 ? `Update / Paste New Cells (Currently ${sheetComparisonRows.length} rows saved in Portal)` : 'Click here to paste cells directly from Excel / Google Sheets'}
                  </summary>
                  <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <textarea 
                      className="form-control"
                      rows={4}
                      placeholder="Paste cells directly from Excel/Google Sheets (Columns: ORDERS, STATUS, PROCURED %, INVOICED %, DELIVERED %)..."
                      value={sheetComparisonRawText}
                      onChange={e => setSheetComparisonRawText(e.target.value)}
                      style={{ fontFamily: 'monospace', fontSize: '11.5px', resize: 'vertical' }}
                    />
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button 
                        type="button" 
                        className="btn btn-sm btn-primary"
                        onClick={() => handleApplyPastedSheet()}
                        disabled={isSavingSheetComparison || !sheetComparisonRawText.trim()}
                        style={{ fontSize: '12px', height: '28px' }}
                      >
                        💾 Save & Compare Against Live Actuals
                      </button>
                    </div>
                  </div>
                </details>

                {sheetComparisonRows.length > 0 && (
                  <button 
                    type="button" 
                    className="btn btn-sm btn-ghost" 
                    onClick={handleClearSheetComparison}
                    style={{ color: 'var(--text-danger)', fontSize: '12px', height: '32px' }}
                  >
                    <Trash2 size={13} style={{ marginRight: '4px' }} /> Clear Saved Sheet
                  </button>
                )}
              </div>
            </div>

            {/* METRIC AUDIT TOGGLES & SEARCH/FILTER BAR */}
            <div style={{ 
              padding: '10px 20px', 
              background: 'var(--bg-primary)', 
              borderBottom: '1px solid var(--border)', 
              display: 'flex', 
              flexDirection: 'column',
              gap: '10px'
            }}>
              {/* Row 1: Active Audit Metrics Selector */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', background: 'var(--bg-secondary)', padding: '6px 12px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Audit Discrepancies On:
                  </span>

                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', userSelect: 'none', color: auditCheckProc ? '#4ade80' : 'var(--text-tertiary)' }}>
                    <input 
                      type="checkbox" 
                      checked={auditCheckProc} 
                      onChange={e => setAuditCheckProc(e.target.checked)} 
                    />
                    Procured %
                  </label>

                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', userSelect: 'none', color: auditCheckInv ? '#f59e0b' : 'var(--text-tertiary)' }}>
                    <input 
                      type="checkbox" 
                      checked={auditCheckInv} 
                      onChange={e => setAuditCheckInv(e.target.checked)} 
                    />
                    Invoiced %
                  </label>

                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', userSelect: 'none', color: auditCheckDel ? '#60a5fa' : 'var(--text-tertiary)' }}>
                    <input 
                      type="checkbox" 
                      checked={auditCheckDel} 
                      onChange={e => setAuditCheckDel(e.target.checked)} 
                    />
                    Delivered %
                  </label>

                  <span style={{ borderLeft: '1px solid var(--border)', height: '16px' }}></span>

                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', userSelect: 'none', color: auditCheckStatus ? 'var(--text-info)' : 'var(--text-tertiary)' }}>
                    <input 
                      type="checkbox" 
                      checked={auditCheckStatus} 
                      onChange={e => setAuditCheckStatus(e.target.checked)} 
                    />
                    Status
                  </label>
                </div>

                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                  *Unchecked metrics are ignored in sync/discrepancy calculations
                </div>
              </div>

              {/* Row 2: Filter Tabs & Search */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn btn-xs ${sheetComparisonFilterTab === 'all' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setSheetComparisonFilterTab('all')}
                    style={{ fontSize: '11.5px', padding: '4px 10px' }}
                  >
                    All Rows ({comparisonStats.total})
                  </button>
                  <button
                    type="button"
                    className={`btn btn-xs ${sheetComparisonFilterTab === 'discrepancies' ? 'btn-warning' : 'btn-outline'}`}
                    onClick={() => setSheetComparisonFilterTab('discrepancies')}
                    style={{ fontSize: '11.5px', padding: '4px 10px', color: sheetComparisonFilterTab === 'discrepancies' ? '#000' : '#f59e0b' }}
                  >
                    ⚠️ Discrepancies ({comparisonStats.discrepancies})
                  </button>
                  <button
                    type="button"
                    className={`btn btn-xs ${sheetComparisonFilterTab === 'not_found' ? 'btn-danger' : 'btn-outline'}`}
                    onClick={() => setSheetComparisonFilterTab('not_found')}
                    style={{ fontSize: '11.5px', padding: '4px 10px', color: sheetComparisonFilterTab === 'not_found' ? '#fff' : '#ef4444' }}
                  >
                    ❌ Not Found ({comparisonStats.notFound})
                  </button>
                  <button
                    type="button"
                    className={`btn btn-xs ${sheetComparisonFilterTab === 'in_sync' ? 'btn-success' : 'btn-outline'}`}
                    onClick={() => setSheetComparisonFilterTab('in_sync')}
                    style={{ fontSize: '11.5px', padding: '4px 10px', color: sheetComparisonFilterTab === 'in_sync' ? '#000' : '#4ade80' }}
                  >
                    ✅ In Sync ({comparisonStats.inSync})
                  </button>
                </div>

                {/* Search input */}
                <div style={{ position: 'relative', width: '280px' }}>
                  <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                  <input 
                    type="text"
                    className="form-control"
                    placeholder="Filter rows by order name..."
                    value={sheetComparisonSearch}
                    onChange={e => setSheetComparisonSearch(e.target.value)}
                    style={{ paddingLeft: '32px', height: '32px', fontSize: '12px' }}
                  />
                </div>
              </div>
            </div>

            {/* COMPARISON RESULTS TABLE */}
            <div style={{ flex: 1, overflowY: 'auto', overflowX: 'auto', background: 'var(--bg-primary)' }}>
              {filteredComparisonRows.length > 0 ? (
                <table className="table" style={{ margin: 0, width: '100%', fontSize: '12px', borderCollapse: 'separate', borderSpacing: 0 }}>
                  <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--bg-secondary)', borderBottom: '1.5px solid var(--border)' }}>
                    <tr>
                      {/* External Sheet Order Header */}
                      <th 
                        style={{ padding: '10px 14px', width: '240px', cursor: 'pointer', userSelect: 'none' }}
                        onClick={() => {
                          if (sheetSortField === 'orderName') {
                            setSheetSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSheetSortField('orderName');
                            setSheetSortDirection('asc');
                          }
                        }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          External Sheet Order
                          {sheetSortField === 'orderName' 
                            ? (sheetSortDirection === 'asc' ? <ArrowUp size={12} color="var(--text-info)" /> : <ArrowDown size={12} color="var(--text-info)" />)
                            : <ArrowUpDown size={12} style={{ opacity: 0.4 }} />}
                        </div>
                      </th>

                      {/* Matched Portal Order Header */}
                      <th 
                        style={{ padding: '10px 14px', width: '240px', cursor: 'pointer', userSelect: 'none' }}
                        onClick={() => {
                          if (sheetSortField === 'portalOrder') {
                            setSheetSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSheetSortField('portalOrder');
                            setSheetSortDirection('asc');
                          }
                        }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          Matched Portal Order
                          {sheetSortField === 'portalOrder' 
                            ? (sheetSortDirection === 'asc' ? <ArrowUp size={12} color="var(--text-info)" /> : <ArrowDown size={12} color="var(--text-info)" />)
                            : <ArrowUpDown size={12} style={{ opacity: 0.4 }} />}
                        </div>
                      </th>

                      {/* Status Header */}
                      <th 
                        style={{ padding: '10px 14px', width: '130px', textAlign: 'center', cursor: 'pointer', userSelect: 'none' }}
                        onClick={() => {
                          if (sheetSortField === 'status') {
                            setSheetSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSheetSortField('status');
                            setSheetSortDirection('asc');
                          }
                        }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          Status
                          {sheetSortField === 'status' 
                            ? (sheetSortDirection === 'asc' ? <ArrowUp size={12} color="var(--text-info)" /> : <ArrowDown size={12} color="var(--text-info)" />)
                            : <ArrowUpDown size={12} style={{ opacity: 0.4 }} />}
                        </div>
                      </th>

                      {/* Procured % Header */}
                      <th 
                        style={{ padding: '10px 14px', width: '120px', textAlign: 'center', cursor: 'pointer', userSelect: 'none', opacity: auditCheckProc ? 1 : 0.4 }}
                        onClick={() => {
                          if (sheetSortField === 'procPct') {
                            setSheetSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSheetSortField('procPct');
                            setSheetSortDirection('desc');
                          }
                        }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          Procured %
                          {sheetSortField === 'procPct' 
                            ? (sheetSortDirection === 'asc' ? <ArrowUp size={12} color="var(--text-info)" /> : <ArrowDown size={12} color="var(--text-info)" />)
                            : <ArrowUpDown size={12} style={{ opacity: 0.4 }} />}
                        </div>
                      </th>

                      {/* Invoiced % Header */}
                      <th 
                        style={{ padding: '10px 14px', width: '120px', textAlign: 'center', cursor: 'pointer', userSelect: 'none', opacity: auditCheckInv ? 1 : 0.4 }}
                        onClick={() => {
                          if (sheetSortField === 'invPct') {
                            setSheetSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSheetSortField('invPct');
                            setSheetSortDirection('desc');
                          }
                        }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          Invoiced %
                          {sheetSortField === 'invPct' 
                            ? (sheetSortDirection === 'asc' ? <ArrowUp size={12} color="var(--text-info)" /> : <ArrowDown size={12} color="var(--text-info)" />)
                            : <ArrowUpDown size={12} style={{ opacity: 0.4 }} />}
                        </div>
                      </th>

                      {/* Delivered % Header */}
                      <th 
                        style={{ padding: '10px 14px', width: '120px', textAlign: 'center', cursor: 'pointer', userSelect: 'none', opacity: auditCheckDel ? 1 : 0.4 }}
                        onClick={() => {
                          if (sheetSortField === 'delPct') {
                            setSheetSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSheetSortField('delPct');
                            setSheetSortDirection('desc');
                          }
                        }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          Delivered %
                          {sheetSortField === 'delPct' 
                            ? (sheetSortDirection === 'asc' ? <ArrowUp size={12} color="var(--text-info)" /> : <ArrowDown size={12} color="var(--text-info)" />)
                            : <ArrowUpDown size={12} style={{ opacity: 0.4 }} />}
                        </div>
                      </th>

                      {/* Discrepancies & Actions Header */}
                      <th 
                        style={{ padding: '10px 14px', minWidth: '180px', cursor: 'pointer', userSelect: 'none' }}
                        onClick={() => {
                          if (sheetSortField === 'matchStatus') {
                            setSheetSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSheetSortField('matchStatus');
                            setSheetSortDirection('asc');
                          }
                        }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          Discrepancies & Actions
                          {sheetSortField === 'matchStatus' 
                            ? (sheetSortDirection === 'asc' ? <ArrowUp size={12} color="var(--text-info)" /> : <ArrowDown size={12} color="var(--text-info)" />)
                            : <ArrowUpDown size={12} style={{ opacity: 0.4 }} />}
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredComparisonRows.map((row, idx) => {
                      const isNotFound = row.matchStatus === 'NOT_FOUND';
                      const isInSync = row.matchStatus === 'IN_SYNC';
                      const hasDiscrepancy = row.matchStatus === 'DISCREPANCY';
                      const po = row.portalOrder;

                      return (
                        <tr 
                          key={row.id || idx}
                          style={{
                            borderBottom: '1px solid var(--border)',
                            background: isNotFound 
                              ? 'rgba(239, 68, 68, 0.04)' 
                              : hasDiscrepancy 
                                ? 'rgba(245, 158, 11, 0.04)' 
                                : 'transparent'
                          }}
                        >
                          {/* Sheet Order Name */}
                          <td style={{ padding: '10px 14px', verticalAlign: 'middle', fontWeight: 600, color: 'var(--text-primary)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span>{row.orderName}</span>
                            </div>
                          </td>

                          {/* Matched Portal Order */}
                          <td style={{ padding: '10px 14px', verticalAlign: 'middle' }}>
                            {po ? (
                              <div>
                                <div style={{ fontWeight: 600, color: 'var(--text-info)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span style={{ fontFamily: 'monospace', fontSize: '11px' }}>{po.id}</span>
                                  <span>—</span>
                                  <span>{po.quote_name || 'General Spec'}</span>
                                </div>
                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                  Project: <strong>{po.projectFullName || po.projectName}</strong>
                                </div>
                              </div>
                            ) : (
                              <span style={{ color: '#ef4444', fontStyle: 'italic', fontSize: '11.5px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                <AlertCircle size={13} /> No matching quote in portal
                              </span>
                            )}
                          </td>

                          {/* Status: Sheet vs Portal */}
                          <td style={{ padding: '10px 14px', verticalAlign: 'middle', textAlign: 'center', opacity: auditCheckStatus ? 1 : 0.4 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
                              <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>Sheet:</span>
                              <span className="badge b-default" style={{ fontSize: '10.5px' }}>{row.status || '—'}</span>
                              {po && (
                                <>
                                  <span style={{ fontSize: '10px', color: 'var(--text-secondary)', marginTop: '2px' }}>Portal:</span>
                                  <span 
                                    className={`badge ${statusColor[po.status] || 'b-default'}`} 
                                    style={{ 
                                      fontSize: '10.5px',
                                      border: (auditCheckStatus && !row.statusMatches) ? '1.5px solid #ef4444' : undefined 
                                    }}
                                  >
                                    {po.status}
                                  </span>
                                </>
                              )}
                            </div>
                          </td>

                          {/* Procured % */}
                          <td style={{ padding: '10px 14px', verticalAlign: 'middle', textAlign: 'center', opacity: auditCheckProc ? 1 : 0.4 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
                              <div style={{ fontSize: '11px', fontWeight: 600 }}>Sheet: {row.procPct}%</div>
                              {po && (
                                <div style={{ 
                                  fontSize: '11px', 
                                  fontWeight: 700, 
                                  color: !auditCheckProc ? 'var(--text-secondary)' : row.procDiff > 1 ? '#ef4444' : '#4ade80',
                                  background: !auditCheckProc ? 'transparent' : row.procDiff > 1 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(74, 222, 128, 0.1)',
                                  padding: '2px 6px',
                                  borderRadius: '4px'
                                }}>
                                  Portal: {po.procPct || 0}%
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Invoiced % */}
                          <td style={{ padding: '10px 14px', verticalAlign: 'middle', textAlign: 'center', opacity: auditCheckInv ? 1 : 0.4 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
                              <div style={{ fontSize: '11px', fontWeight: 600 }}>Sheet: {row.invPct}%</div>
                              {po && (
                                <div style={{ 
                                  fontSize: '11px', 
                                  fontWeight: 700, 
                                  color: !auditCheckInv ? 'var(--text-secondary)' : row.invDiff > 1 ? '#ef4444' : '#4ade80',
                                  background: !auditCheckInv ? 'transparent' : row.invDiff > 1 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(74, 222, 128, 0.1)',
                                  padding: '2px 6px',
                                  borderRadius: '4px'
                                }}>
                                  Portal: {po.invPct || 0}%
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Delivered % */}
                          <td style={{ padding: '10px 14px', verticalAlign: 'middle', textAlign: 'center', opacity: auditCheckDel ? 1 : 0.4 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
                              <div style={{ fontSize: '11px', fontWeight: 600 }}>Sheet: {row.delPct}%</div>
                              {po && (
                                <div style={{ 
                                  fontSize: '11px', 
                                  fontWeight: 700, 
                                  color: !auditCheckDel ? 'var(--text-secondary)' : row.delDiff > 1 ? '#ef4444' : '#4ade80',
                                  background: !auditCheckDel ? 'transparent' : row.delDiff > 1 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(74, 222, 128, 0.1)',
                                  padding: '2px 6px',
                                  borderRadius: '4px'
                                }}>
                                  Portal: {po.delPct || 0}%
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Discrepancies & Direct Open Action */}
                          <td style={{ padding: '10px 14px', verticalAlign: 'middle' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                              <div>
                                {isInSync && (
                                  <span className="badge b-success" style={{ fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    <CheckCircle size={12} /> In Sync
                                  </span>
                                )}
                                {hasDiscrepancy && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                    {row.discrepancies.map((d, dIdx) => (
                                      <span key={dIdx} style={{ fontSize: '11px', color: '#f59e0b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '3px' }}>
                                        ⚠️ {d}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {isNotFound && (
                                  <span className="badge b-danger" style={{ fontSize: '11px' }}>
                                    Not Found in Database
                                  </span>
                                )}
                              </div>

                              {po && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-primary"
                                  onClick={() => {
                                    setShowSheetComparisonModal(false);
                                    handleOpenWorkspace(po);
                                  }}
                                  style={{
                                    fontSize: '11px',
                                    height: '28px',
                                    whiteSpace: 'nowrap',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '0 10px',
                                    fontWeight: 600
                                  }}
                                  title="Open this quotation workspace to adjust items or allocations"
                                >
                                  Open Workspace ↗
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-tertiary)' }}>
                  <div style={{ fontSize: '42px', marginBottom: '10px' }}>📋</div>
                  {sheetComparisonRows.length === 0 ? (
                    <>
                      <h4 style={{ color: 'var(--text-primary)', margin: '0 0 6px 0' }}>No External Sheet Data Loaded</h4>
                      <p style={{ maxWidth: '500px', margin: '0 auto 16px auto', fontSize: '13px' }}>
                        Paste rows directly from your tracking sheet above or upload an Excel/CSV file.
                        Your pasted sheet will be saved to the Portal database so you can inspect and fix orders.
                      </p>
                    </>
                  ) : (
                    <>
                      <h4 style={{ color: 'var(--text-primary)', margin: '0 0 6px 0' }}>No Matching Rows Found</h4>
                      <p style={{ margin: 0, fontSize: '13px' }}>
                        Try changing your filter tab or clearing the search query.
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* MODAL FOOTER */}
            <div style={{ 
              padding: '12px 20px', 
              background: 'var(--bg-secondary)', 
              borderTop: '1px solid var(--border)', 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px'
            }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Showing <strong>{filteredComparisonRows.length}</strong> of <strong>{evaluatedComparisonRows.length}</strong> rows
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowSheetComparisonModal(false)}
                  style={{ height: '32px', fontSize: '12px' }}
                >
                  Done
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* RECONCILIATION SUMMARY APPROVAL MODAL */}
      {reconcileSummary && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1300, animation: 'fadeIn 0.2s ease', padding: '20px'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '650px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)', borderRadius: '12px', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', background: 'var(--bg-primary)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '24px' }}>📋</span>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>Reconciliation Import Summary Preview</h3>
                <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-secondary)' }}>Review parsed contents before committing overwrite to the database</p>
              </div>
            </div>
            
            <div style={{ padding: '24px', maxHeight: '55vh', overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div style={{ padding: '16px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', textAlign: 'center' }}>
                  <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-info)' }}>{reconcileSummary.totalRows}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '4px' }}>Ledger Rows Parsed</div>
                </div>
                <div style={{ padding: '16px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', textAlign: 'center' }}>
                  <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-success)' }}>{reconcileSummary.totalOrders}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '4px' }}>Total Orders To Overwrite</div>
                </div>
              </div>

              <div style={{ marginBottom: '10px', fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Target Project Breakdown:
              </div>

              <div style={{ border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden' }}>
                <table className="table" style={{ margin: 0, width: '100%', fontSize: '12.5px' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-primary)' }}>
                      <th style={{ padding: '10px 16px', textAlign: 'left' }}>Project Name</th>
                      <th style={{ padding: '10px 16px', textAlign: 'right', width: '150px' }}>Orders Overwritten</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reconcileSummary.projectsList.map((p, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '10px 16px', fontWeight: 500 }}>{p.name}</td>
                        <td style={{ padding: '10px 16px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-info)' }}>{p.ordersCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ marginTop: '20px', padding: '12px', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '8px', display: 'flex', gap: '10px' }}>
                <span style={{ fontSize: '16px' }}>⚠️</span>
                <p style={{ margin: 0, fontSize: '11.5px', color: 'var(--text-danger)', lineHeight: 1.4 }}>
                  <strong>Important Note:</strong> This operation will perform a clean, transactional overwrite on all matching Order IDs listed above. This matches your spreadsheet data and cannot be undone.
                </p>
              </div>
            </div>

            <div style={{ padding: '16px 24px', background: 'var(--bg-primary)', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button 
                type="button" 
                className="btn btn-ghost" 
                onClick={() => {
                  setReconcileSummary(null);
                  setPendingImportData(null);
                }}
              >
                Cancel Import
              </button>
              <button 
                type="button" 
                className="btn btn-primary"
                onClick={executeBulkImportSync}
              >
                Confirm & Overwrite Database
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SYNCHRONOUS IMPORT PROGRESS TRACKER OVERLAY */}
      {importProgress && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1400
        }}>
          <div style={{ width: '100%', maxWidth: '450px', padding: '30px', textAlign: 'center', color: '#fff' }}>
            <span style={{ fontSize: '40px', display: 'block', animation: 'spin 4s linear infinite', marginBottom: '20px' }}>⏳</span>
            <h3 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 10px 0' }}>Syncing Database Records</h3>
            <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', margin: '0 0 20px 0' }}>
              {importProgress.statusText}
            </p>

            <div style={{ height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden', marginBottom: '10px' }}>
              <div 
                style={{ 
                  height: '100%', 
                  width: `${importProgress.percent}%`, 
                  background: 'var(--primary-color, #3b82f6)', 
                  transition: 'width 0.3s ease',
                  boxShadow: '0 0 10px rgba(59, 130, 246, 0.5)'
                }} 
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'rgba(255,255,255,0.5)', marginBottom: '20px' }}>
              <span>Please do not close this browser tab</span>
              <span>{importProgress.percent}% Complete</span>
            </div>

            <button
              type="button"
              className="btn btn-sm"
              style={{ background: 'rgba(239, 68, 68, 0.2)', border: '1px solid rgba(239, 68, 68, 0.4)', color: 'var(--text-danger)', padding: '6px 16px', fontSize: '12px' }}
              onClick={() => {
                if (window.currentImportAbortController) {
                  window.currentImportAbortController();
                }
              }}
            >
              🛑 Stop / Cancel Import
            </button>
          </div>
        </div>
      )}

    </div>
  );
}