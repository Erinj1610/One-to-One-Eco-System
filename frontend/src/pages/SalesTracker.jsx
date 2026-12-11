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
import SalesTrackerLedgerView from '../components/sales/SalesTrackerLedgerView';
import SalesTrackerPipelineView from '../components/sales/SalesTrackerPipelineView';
import SalesTrackerWorkspaceView from '../components/sales/SalesTrackerWorkspaceView';
import SalesTrackerCreatePoModal from '../components/sales/SalesTrackerCreatePoModal';
import SalesTrackerPricingAssistantModal from '../components/sales/SalesTrackerPricingAssistantModal';
import SalesTrackerItemNoteModal from '../components/sales/SalesTrackerItemNoteModal';
import SalesTrackerWaybillModal from '../components/sales/SalesTrackerWaybillModal';
import SalesTrackerPlanBreakdownModal from '../components/sales/SalesTrackerPlanBreakdownModal';
import SalesTrackerItemLedgerModal from '../components/sales/SalesTrackerItemLedgerModal';
import SalesTrackerPaymentViewerModal from '../components/sales/SalesTrackerPaymentViewerModal';
import SalesTrackerSheetComparisonModal from '../components/sales/SalesTrackerSheetComparisonModal';
import SalesTrackerReconcileSummaryModal from '../components/sales/SalesTrackerReconcileSummaryModal';
import SalesTrackerImportProgressModal from '../components/sales/SalesTrackerImportProgressModal';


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

  // Sub-order functionality disabled pre-launch (underlying DB schema preserved)
  const checkIsSubOrder = React.useCallback(() => false, []);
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
        <SalesTrackerLedgerView
          ST_TABLE_COLUMNS={ST_TABLE_COLUMNS}
          activeKpiFilter={activeKpiFilter}
          activePage={activePage}
          applyPreset={applyPreset}
          checkIsSubOrder={checkIsSubOrder}
          clientFilter={clientFilter}
          clientOptions={clientOptions}
          datePreset={datePreset}
          endDate={endDate}
          expandedMasterOrders={expandedMasterOrders}
          filterStatus={filterStatus}
          filteredOrders={filteredOrders}
          formatCompactOrderId={formatCompactOrderId}
          handleBulkExcelExport={handleBulkExcelExport}
          handleBulkExcelImport={handleBulkExcelImport}
          handleChangeDensity={handleChangeDensity}
          handleGenerateReconciliationTemplate={handleGenerateReconciliationTemplate}
          handleOpenWorkspace={handleOpenWorkspace}
          handleSort={handleSort}
          handleToggleColumn={handleToggleColumn}
          isStoreLoading={isStoreLoading}
          isSupplierMarginMode={isSupplierMarginMode}
          kpis={kpis}
          navigate={navigate}
          pageSize={pageSize}
          paginatedOrders={paginatedOrders}
          paymentStatusFilter={paymentStatusFilter}
          pmFilter={pmFilter}
          pmOptions={pmOptions}
          projectFilterKey={projectFilterKey}
          projectOptions={projectOptions}
          renderSortIcon={renderSortIcon}
          searchQuery={searchQuery}
          selectedOrders={selectedOrders}
          setActiveKpiFilter={setActiveKpiFilter}
          setClientFilter={setClientFilter}
          setCurrentPage={setCurrentPage}
          setDatePreset={setDatePreset}
          setEndDate={setEndDate}
          setFilterStatus={setFilterStatus}
          setPageSize={setPageSize}
          setPaymentStatusFilter={setPaymentStatusFilter}
          setPmFilter={setPmFilter}
          setProjectFilterKey={setProjectFilterKey}
          setSearchQuery={setSearchQuery}
          setSelectedOrders={setSelectedOrders}
          setShowSheetComparisonModal={setShowSheetComparisonModal}
          setStartDate={setStartDate}
          setSubOrderFilter={setSubOrderFilter}
          sheetComparisonRows={sheetComparisonRows}
          sortedOrders={sortedOrders}
          startDate={startDate}
          statusColor={statusColor}
          subOrderFilter={subOrderFilter}
          subOrdersByParent={subOrdersByParent}
          tableDensity={tableDensity}
          toggleExpandMaster={toggleExpandMaster}
          totalPages={totalPages}
          visibleColumns={visibleColumns}
        />
        ) : (
          /* DEPOSIT PIPELINE MANAGER VIEW */
        <SalesTrackerPipelineView
          filteredPipelineOrders={filteredPipelineOrders}
          formatCompactOrderId={formatCompactOrderId}
          getOrderDepositInfo={getOrderDepositInfo}
          handleOpenWorkspace={handleOpenWorkspace}
          handlePipelineSort={handlePipelineSort}
          handleUpdateOrderExpectedMonth={handleUpdateOrderExpectedMonth}
          mapOrderToDivision={mapOrderToDivision}
          monthPickerOptions={monthPickerOptions}
          pipelineDivFilter={pipelineDivFilter}
          pipelinePmFilter={pipelinePmFilter}
          pipelineSavingId={pipelineSavingId}
          pipelineSearch={pipelineSearch}
          pipelineTbcOnly={pipelineTbcOnly}
          pmOptions={pmOptions}
          preDepositOrders={preDepositOrders}
          renderPipelineSortIcon={renderPipelineSortIcon}
          setPipelineDivFilter={setPipelineDivFilter}
          setPipelinePmFilter={setPipelinePmFilter}
          setPipelineSearch={setPipelineSearch}
          setPipelineTbcOnly={setPipelineTbcOnly}
          statusColor={statusColor}
        />
        )}
        </>
        )
      ) : (
        
        /* THE STANDALONE SPECIFICATION SPREADSHEET ENGINE WORKSPACE */
        <SalesTrackerWorkspaceView
          activeOrderItems={activeOrderItems}
          activeTab={activeTab}
          allOrders={allOrders}
          clientCompany={clientCompany}
          currentSelectedOrder={currentSelectedOrder}
          deliveryAddress={deliveryAddress}
          erpCreditedItems={erpCreditedItems}
          expectedDepositMonth={expectedDepositMonth}
          fileSource={fileSource}
          getFittingType={getFittingType}
          getItemCreditSettledQty={getItemCreditSettledQty}
          getItemDefaults={getItemDefaults}
          gridFinYearStart={gridFinYearStart}
          gridSubTab={gridSubTab}
          groupedItems={groupedItems}
          handleApplyLegacyBaseline={handleApplyLegacyBaseline}
          handleClearLegacyBaseline={handleClearLegacyBaseline}
          handleExportPalladiumOrder={handleExportPalladiumOrder}
          handleSaveOrderSpreadsheet={handleSaveOrderSpreadsheet}
          handleSpreadsheetKeyDown={handleSpreadsheetKeyDown}
          handleSpreadsheetPaste={handleSpreadsheetPaste}
          handleStockStatusChange={handleStockStatusChange}
          handleUpdateSpreadsheetCell={handleUpdateSpreadsheetCell}
          isAdmin={isAdmin}
          isSupplierMarginMode={isSupplierMarginMode}
          marginMode={marginMode}
          navigate={navigate}
          orderCreditNotes={orderCreditNotes}
          orderDate={orderDate}
          orderDiscount={orderDiscount}
          orderPaidAmount={orderPaidAmount}
          orderPayments={orderPayments}
          orderStatus={orderStatus}
          orderVatRate={orderVatRate}
          pfDate={pfDate}
          pfNumber={pfNumber}
          pmName={pmName}
          projectClass={projectClass}
          projectFullName={projectFullName}
          projectTier={projectTier}
          quotationSentDate={quotationSentDate}
          quoteName={quoteName}
          refreshProjects={refreshProjects}
          renderDocLinks={renderDocLinks}
          salesTrackerCreditsOpen={salesTrackerCreditsOpen}
          selectedLedgerItemIds={selectedLedgerItemIds}
          selectedOrderId={selectedOrderId}
          selectedProjectKey={selectedProjectKey}
          setActiveItemNoteView={setActiveItemNoteView}
          setActiveTab={setActiveTab}
          setExpectedDepositMonth={setExpectedDepositMonth}
          setGridFinYearStart={setGridFinYearStart}
          setGridSubTab={setGridSubTab}
          setMarginMode={setMarginMode}
          setOrderDiscount={setOrderDiscount}
          setOrderStatus={setOrderStatus}
          setOrderVatRate={setOrderVatRate}
          setPlanBreakdownModalItem={setPlanBreakdownModalItem}
          setSalesTrackerCreditsOpen={setSalesTrackerCreditsOpen}
          setSelectedLedgerItemIds={setSelectedLedgerItemIds}
          setSelectedOrderId={setSelectedOrderId}
          setShowHeaderDetails={setShowHeaderDetails}
          setShowMilestones={setShowMilestones}
          setShowMonthlyGrid={setShowMonthlyGrid}
          setShowPaymentViewer={setShowPaymentViewer}
          setWaybillHistoryModalItem={setWaybillHistoryModalItem}
          showHeaderDetails={showHeaderDetails}
          showMilestones={showMilestones}
          showMonthlyGrid={showMonthlyGrid}
          toInputDate={toInputDate}
          totalCreditVal={totalCreditVal}
          user={user}
        />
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
        <SalesTrackerCreatePoModal
          handleCreatePo={handleCreatePo}
          isSubmittingPo={isSubmittingPo}
          newPoForm={newPoForm}
          projects={projects}
          setNewPoForm={setNewPoForm}
          setShowCreatePoModal={setShowCreatePoModal}
        />
      )}

      {/* PRICING CONSISTENCY ASSISTANT MODAL */}
      {pendingPriceEdit && (
        <SalesTrackerPricingAssistantModal
          activeOrderItems={activeOrderItems}
          handleUpdateSpreadsheetCell={handleUpdateSpreadsheetCell}
          pendingPriceEdit={pendingPriceEdit}
          setActiveOrderItems={setActiveOrderItems}
          setPendingPriceEdit={setPendingPriceEdit}
        />
      )}
      {/* PO Reference Datalist Options */}
      <datalist id="po-ref-options">
        <option value="Stock in Hand" />
        <option value="Client Supplied" />
      </datalist>


      {/* MODAL: ITEM NOTE VIEWER (SALES TRACKER) */}
      {activeItemNoteView && (
        <SalesTrackerItemNoteModal
          activeItemNoteView={activeItemNoteView}
          setActiveItemNoteView={setActiveItemNoteView}
        />
      )}

      {/* WAYBILL HISTORY MODAL */}
      {waybillHistoryModalItem && (
        <SalesTrackerWaybillModal
          handleDeleteWaybill={handleDeleteWaybill}
          setWaybillHistoryModalItem={setWaybillHistoryModalItem}
          waybillHistoryModalItem={waybillHistoryModalItem}
        />
      )}

      {/* PLAN BREAKDOWN MODAL */}
      {planBreakdownModalItem && (
        <SalesTrackerPlanBreakdownModal
          planBreakdownModalItem={planBreakdownModalItem}
          setPlanBreakdownModalItem={setPlanBreakdownModalItem}
        />
      )}

      {/* ITEM TRANSACTION LEDGER MODAL */}
      {activeItemLedgerModal && (
        <SalesTrackerItemLedgerModal
          activeItemLedgerModal={activeItemLedgerModal}
          handleNavigateToDoc={handleNavigateToDoc}
          selectedProjectKey={selectedProjectKey}
          setActiveItemLedgerModal={setActiveItemLedgerModal}
        />
      )}

      {/* PAYMENTS VIEWER MODAL */}
      {showPaymentViewer && (
        <SalesTrackerPaymentViewerModal
          navigate={navigate}
          orderPaidAmount={orderPaidAmount}
          orderPayments={orderPayments}
          selectedOrderId={selectedOrderId}
          setShowPaymentViewer={setShowPaymentViewer}
        />
      )}

      {/* READ-ONLY AUDIT COMPARISON HEATMAP MODAL (DISABLED PRE-LAUNCH) */}
      {false && showAuditModal && (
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
        <SalesTrackerSheetComparisonModal
          auditCheckDel={auditCheckDel}
          auditCheckInv={auditCheckInv}
          auditCheckProc={auditCheckProc}
          auditCheckStatus={auditCheckStatus}
          comparisonStats={comparisonStats}
          evaluatedComparisonRows={evaluatedComparisonRows}
          filteredComparisonRows={filteredComparisonRows}
          handleApplyPastedSheet={handleApplyPastedSheet}
          handleClearSheetComparison={handleClearSheetComparison}
          handleExportComparisonExcel={handleExportComparisonExcel}
          handleOpenWorkspace={handleOpenWorkspace}
          handleSheetComparisonFileUpload={handleSheetComparisonFileUpload}
          isSavingSheetComparison={isSavingSheetComparison}
          setAuditCheckDel={setAuditCheckDel}
          setAuditCheckInv={setAuditCheckInv}
          setAuditCheckProc={setAuditCheckProc}
          setAuditCheckStatus={setAuditCheckStatus}
          setSheetComparisonFilterTab={setSheetComparisonFilterTab}
          setSheetComparisonRawText={setSheetComparisonRawText}
          setSheetComparisonSearch={setSheetComparisonSearch}
          setSheetSortDirection={setSheetSortDirection}
          setSheetSortField={setSheetSortField}
          setShowSheetComparisonModal={setShowSheetComparisonModal}
          sheetComparisonFilterTab={sheetComparisonFilterTab}
          sheetComparisonRawText={sheetComparisonRawText}
          sheetComparisonRows={sheetComparisonRows}
          sheetComparisonSearch={sheetComparisonSearch}
          sheetSortDirection={sheetSortDirection}
          sheetSortField={sheetSortField}
          statusColor={statusColor}
        />
      )}

      {/* RECONCILIATION SUMMARY APPROVAL MODAL */}
      {reconcileSummary && (
        <SalesTrackerReconcileSummaryModal
          executeBulkImportSync={executeBulkImportSync}
          reconcileSummary={reconcileSummary}
          setPendingImportData={setPendingImportData}
          setReconcileSummary={setReconcileSummary}
        />
      )}

      {/* SYNCHRONOUS IMPORT PROGRESS TRACKER OVERLAY */}
      {importProgress && (
        <SalesTrackerImportProgressModal
          importProgress={importProgress}
        />
      )}

    </div>
  );
}