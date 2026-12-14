import PurchasingDocumentWorkspace from '../components/purchasing/PurchasingDocumentWorkspace';
import PurchasingDocumentsLedger from '../components/purchasing/PurchasingDocumentsLedger';
import PurchasingBatchAllocModal from '../components/purchasing/PurchasingBatchAllocModal';
import PurchasingSingleAllocModal from '../components/purchasing/PurchasingSingleAllocModal';
import PurchasingNoDocModal from '../components/purchasing/PurchasingNoDocModal';
import PurchasingIssueModal from '../components/purchasing/PurchasingIssueModal';
import PurchasingSmartBulkModal from '../components/purchasing/PurchasingSmartBulkModal';
import PurchasingManualBatchModal from '../components/purchasing/PurchasingManualBatchModal';
import SearchableFilterDropdown from '../components/common/SearchableFilterDropdown';
import { roundCents, formatNum2, formatZAR } from '../utils/currency';
import ClientPeekCard from '../components/common/ClientPeekCard';
import TableViewOptions from '../components/common/TableViewOptions';
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useLocation } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { API_BASE } from '../api_config';
import { 
  ClipboardList, Search, RefreshCw, AlertTriangle, Check, Layers, ExternalLink, Filter, 
  ArrowLeft, ArrowRight, ShieldCheck, ChevronDown, ChevronRight, ChevronLeft, ChevronsLeft, ChevronsRight, X, Sparkles, Box, 
  CheckCircle2, Clock, Trash2, FileText, Package, CheckSquare, Square,
  ArrowUpDown, ArrowUp, ArrowDown
} from 'lucide-react';

const PREFIX_REGEX = /^(?:LED:|1A-|PC-|ATZ-)\s*/i;

const CURRENCY_SYMBOLS = {
  ZAR: 'R',
  EUR: '€',
  USD: '$',
  GBP: '£',
  AUD: 'A$',
  CAD: 'C$',
  CHF: 'CHF',
  JPY: '¥',
};

const getCurrencyCode = (obj) => {
  const c = (obj?.currency_code || 'ZAR').toString().trim().toUpperCase();
  return c || 'ZAR';
};

const formatCurrencyAmount = (amount, currencyCode = 'ZAR') => {
  const num = Number(amount || 0);
  const code = (currencyCode || 'ZAR').toString().trim().toUpperCase() || 'ZAR';
  const sym = CURRENCY_SYMBOLS[code] || code;
  return `${sym} ${formatNum2(num)}`;
};

const getZarEquivalent = (amount, obj) => {
  const num = Number(amount || 0);
  const code = getCurrencyCode(obj);
  if (code === 'ZAR') return num;
  const rate = Number(obj?.exchange_rate || 1);
  return rate > 0 && rate !== 1 ? num * rate : null;
};

const DualCurrencyValue = ({ amount, docOrLine, inline = false, showRate = false, showBadge = true }) => {
  const code = getCurrencyCode(docOrLine);
  const isForeign = code !== 'ZAR';
  const formattedNative = formatCurrencyAmount(amount, code);
  const zarEquiv = isForeign ? getZarEquivalent(amount, docOrLine) : Number(amount || 0);
  const rate = Number(docOrLine?.exchange_rate || 1);

  if (!isForeign) {
    return <span>{formattedNative}</span>;
  }

  // Primary display is always Local Currency (ZAR) when exchange rate is known;
  // International currency is shown strictly as a secondary reference.
  const primaryText = zarEquiv !== null ? formatCurrencyAmount(zarEquiv, 'ZAR') : formattedNative;
  const refText = `${code} ${Number(amount || 0).toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${showRate && zarEquiv !== null ? ` (@ ${rate.toFixed(2)})` : ''}`;

  if (inline) {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
        <span>{primaryText}</span>
        <span style={{
          fontSize: '10.5px',
          background: '#f8fafc',
          color: '#0284c7',
          border: '1px solid #e0f2fe',
          padding: '2px 6px',
          borderRadius: '4px',
          fontWeight: 600
        }}>
          Ref: {refText}
        </span>
      </span>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '1px' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
        <span>{primaryText}</span>
        {showBadge && (
          <span style={{
            fontSize: '9px',
            background: '#eff6ff',
            color: '#1d4ed8',
            border: '1px solid #bfdbfe',
            padding: '0px 4px',
            borderRadius: '3px',
            fontWeight: 700,
            lineHeight: 1.4
          }}>
            {code}
          </span>
        )}
      </div>
      {zarEquiv !== null && (
        <div style={{ fontSize: '10px', color: '#0284c7', fontWeight: 600, fontFamily: 'monospace' }}>
          {refText}
        </div>
      )}
    </div>
  );
};

const stripSkuPrefix = (s) => {
  if (!s) return '';
  return String(s).trim().replace(PREFIX_REGEX, '').trim();
};

const normalizeSku = (s) => {
  if (!s) return '';
  return stripSkuPrefix(s).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
};

const matchSkuToOrderItem = (sku, candItems) => {
  if (!sku || !candItems || candItems.length === 0) return null;
  const cleanSku = String(sku).trim().toUpperCase();
  const strippedTarget = stripSkuPrefix(sku).toUpperCase();
  const normSku = normalizeSku(sku);

  // Tier 1: Exact code or one_one_code match
  for (const it of candItems) {
    const code = String(it.code || '').trim().toUpperCase();
    const ooc = String(it.oneOneCode || it.one_one_code || '').trim().toUpperCase();
    if ((code && code === cleanSku) || (ooc && ooc === cleanSku)) return it;
  }

  // Tier 1b: Stripped prefix match (e.g. LED:ATOZCLINEMED1 -> ATOZCLINEMED1)
  if (strippedTarget) {
    for (const it of candItems) {
      const code = stripSkuPrefix(it.code || '').toUpperCase();
      const ooc = stripSkuPrefix(it.oneOneCode || it.one_one_code || '').toUpperCase();
      if ((code && code === strippedTarget) || (ooc && ooc === strippedTarget)) return it;
    }
  }

  // Tier 2: Normalized alphanumeric match
  if (normSku) {
    for (const it of candItems) {
      const codeNorm = normalizeSku(it.code || '');
      const oocNorm = normalizeSku(it.oneOneCode || it.one_one_code || '');
      if ((codeNorm && codeNorm === normSku) || (oocNorm && oocNorm === normSku)) return it;
    }
  }

  // Tier 3: Substring / description match
  for (const it of candItems) {
    const desc = String(it.description || '').toUpperCase();
    if (desc && (desc.includes(cleanSku) || (strippedTarget && desc.includes(strippedTarget)))) return it;
    if (desc && normSku && normalizeSku(desc).includes(normSku)) return it;
  }

  return null;
};

export default function PurchasingPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { projects, getModuleName, refreshProjects } = useStore();

  // Toast notifications
  const [toastMessage, setToastMessage] = useState(null);
  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  };

  // -------------------------------------------------------------
  // PALLADIUM PROCUREMENT STATE
  // -------------------------------------------------------------
  const [procurementSummary, setProcurementSummary] = useState({
    unallocated_count: 0,
    partially_allocated_count: 0,
    fully_allocated_count: 0,
    total_documents: 0,
    total_lines: 0,
    total_unallocated_units: 0
  });

  // Selected Document for Deep Workspace View (null = show all documents list)
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [isLoadingDocumentDetails, setIsLoadingDocumentDetails] = useState(false);

  // Multi-selection checkboxes in Document Workspace
  const [selectedLineIds, setSelectedLineIds] = useState(new Set());

  const [procurementDocs, setProcurementDocs] = useState([]);
  const [docSortField, setDocSortField] = useState('date');
  const [docSortDirection, setDocSortDirection] = useState('desc');
  const [lineSortField, setLineSortField] = useState('item_code');
  const [lineSortDirection, setLineSortDirection] = useState('asc');
  const [isLoadingProcurement, setIsLoadingProcurement] = useState(false);
  const [activeFilterTab, setActiveFilterTab] = useState('NEEDS_ALLOCATION'); // 'NEEDS_ALLOCATION' | 'PARTIAL' | 'FULLY_ALLOCATED' | 'PO' | 'GRN' | 'ALL'
  const [supplierFilter, setSupplierFilter] = useState('All Suppliers');
  // Table View Options (Density & Column Toggles)
  const [tableDensity, setTableDensity] = useState(() => {
    return localStorage.getItem('purchasing_table_density') || 'comfortable';
  });
  const [visibleColumns, setVisibleColumns] = useState(() => {
    try {
      const saved = localStorage.getItem('purchasing_visible_columns');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const handleToggleColumn = (colId, isVisible) => {
    setVisibleColumns(prev => {
      const updated = { ...prev, [colId]: isVisible };
      localStorage.setItem('purchasing_visible_columns', JSON.stringify(updated));
      return updated;
    });
  };

  const handleChangeDensity = (newDensity) => {
    setTableDensity(newDensity);
    localStorage.setItem('purchasing_table_density', newDensity);
  };

  const PURCHASING_TABLE_COLUMNS = useMemo(() => [
    { id: 'document_no', label: 'Document #', locked: true },
    { id: 'doc_type', label: 'Type' },
    { id: 'date', label: 'Date' },
    { id: 'supplier', label: 'Supplier' },
    { id: 'reference', label: 'Project Reference' },
    { id: 'items_qty', label: 'Items / Qty' },
    { id: 'total_value', label: 'Total Value' },
    { id: 'status', label: 'Allocation Status' }
  ], []);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [jumpPageInput, setJumpPageInput] = useState('');
  const [expandedLineId, setExpandedLineId] = useState(null);
  const [isSyncingPalladium, setIsSyncingPalladium] = useState(false);

  // Single Allocation Modal State
  const [allocModalOpen, setAllocModalOpen] = useState(false);
  const [allocTargetItem, setAllocTargetItem] = useState(null);
  const [candidateOrders, setCandidateOrders] = useState([]);
  const [showFulfilledCandidates, setShowFulfilledCandidates] = useState(false);
  const [isLoadingCandidates, setIsLoadingCandidates] = useState(false);
  const [selectedCandidateKey, setSelectedCandidateKey] = useState(null); // 'orderItemId' or 'MANUAL'
  const [manualProjectId, setManualProjectId] = useState('');
  const [manualOrderId, setManualOrderId] = useState('');
  const [allocSearch, setAllocSearch] = useState('');
  const [allocQty, setAllocQty] = useState(1);
  const [allocEta, setAllocEta] = useState('');
  const [allocNotes, setAllocNotes] = useState('');
  const [allocFile, setAllocFile] = useState(null);
  const [showNoDocPrompt, setShowNoDocPrompt] = useState(false);
  const [isSavingAlloc, setIsSavingAlloc] = useState(false);

  // Batch Allocation Modal State
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchProjectId, setBatchProjectId] = useState('');
  const [batchOrderId, setBatchOrderId] = useState('');
  const [batchSearch, setBatchSearch] = useState('');
  const [batchEta, setBatchEta] = useState('');
  const [batchNotes, setBatchNotes] = useState('');
  const [batchFile, setBatchFile] = useState(null);
  const [showBatchNoDocPrompt, setShowBatchNoDocPrompt] = useState(false);
  const [isSavingBatchAlloc, setIsSavingBatchAlloc] = useState(false);
  const [batchLineMappings, setBatchLineMappings] = useState({}); // { [line_id]: { type: 'item'|'service'|'ignore', orderItemId?: string } }

  // Filtered Candidates in Single Alloc Modal
  const filteredCandidateOrders = useMemo(() => {
    if (!allocSearch.trim()) return candidateOrders;
    const q = allocSearch.toLowerCase().trim();
    return candidateOrders.filter(c => 
      (c.project_name || '').toLowerCase().includes(q) ||
      (c.order_title || '').toLowerCase().includes(q) ||
      (c.fitting_code || '').toLowerCase().includes(q) ||
      (c.area || '').toLowerCase().includes(q)
    );
  }, [candidateOrders, allocSearch]);

  // Filtered Projects for Single Alloc Manual Dropdown
  const filteredManualProjects = useMemo(() => {
    if (!allocSearch.trim()) return Object.values(projects || {});
    const q = allocSearch.toLowerCase().trim();
    return Object.values(projects || {}).filter(p => 
      (p.name || '').toLowerCase().includes(q) ||
      (p.client || '').toLowerCase().includes(q) ||
      (p.orders || []).some(o => 
        (o.quoteName || o.quote_name || '').toLowerCase().includes(q) ||
        String(o.id || o.dbId || '').toLowerCase().includes(q)
      )
    );
  }, [projects, allocSearch]);

  // Filtered Projects for Batch Alloc Dropdown
  const filteredBatchProjects = useMemo(() => {
    if (!batchSearch.trim()) return Object.values(projects || {});
    const q = batchSearch.toLowerCase().trim();
    return Object.values(projects || {}).filter(p => 
      (p.name || '').toLowerCase().includes(q) ||
      (p.client || '').toLowerCase().includes(q) ||
      (p.orders || []).some(o => 
        (o.quoteName || o.quote_name || '').toLowerCase().includes(q) ||
        String(o.id || o.dbId || '').toLowerCase().includes(q)
      )
    );
  }, [projects, batchSearch]);

  const selectedBatchOrder = useMemo(() => {
    if (!batchProjectId || !batchOrderId) return null;
    const proj = Object.values(projects || {}).find(p => String(p.id) === String(batchProjectId) || p.key === batchProjectId || p.name === batchProjectId);
    if (!proj) return null;
    return (proj.orders || []).find(o => String(o.id) === String(batchOrderId) || String(o.poNumber) === String(batchOrderId) || String(o.dbId) === String(batchOrderId)) || null;
  }, [projects, batchProjectId, batchOrderId]);

  const targetOrderItems = useMemo(() => {
    return selectedBatchOrder?.itemsList || [];
  }, [selectedBatchOrder]);

  // -------------------------------------------------------------
  // MANUAL / PAPER PO & GRN RECORDING STATE (Legacy Reconciliation)
  // -------------------------------------------------------------
  const [manualProcurementModalOpen, setManualProcurementModalOpen] = useState(false);
  const [manualProcDocType, setManualProcDocType] = useState('PO'); // 'PO' or 'GRN'
  const [manualBatchProjectKey, setManualBatchProjectKey] = useState('');
  const [manualBatchOrderKey, setManualBatchOrderKey] = useState('');
  const [manualBatchDocRef, setManualBatchDocRef] = useState('');
  const [manualBatchSupplier, setManualBatchSupplier] = useState('');
  const [manualBatchDate, setManualBatchDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [manualBatchRows, setManualBatchRows] = useState([]);
  const [isLoadingOrderItems, setIsLoadingOrderItems] = useState(false);
  const [isSavingManualBatch, setIsSavingManualBatch] = useState(false);

  // Smart Bulk PO Allocation Wizard State
  const [isBulkWizardOpen, setIsBulkWizardOpen] = useState(false);
  const [isLoadingWizard, setIsLoadingWizard] = useState(false);
  const [wizardData, setWizardData] = useState([]);
  const [wizardAvailableProjects, setWizardAvailableProjects] = useState([]);
  const [wizardFilterTab, setWizardFilterTab] = useState('ALL'); // 'ALL' | 'READY' | 'REVIEW'
  const [wizardSearchQuery, setWizardSearchQuery] = useState('');
  const [wizardSelectedDocNos, setWizardSelectedDocNos] = useState(new Set());
  const [wizardRowOverrides, setWizardRowOverrides] = useState({});
  const [wizardExpandedDocNos, setWizardExpandedDocNos] = useState(new Set());
  const [isSubmittingWizard, setIsSubmittingWizard] = useState(false);
  const [wizardSubmitProgress, setWizardSubmitProgress] = useState(null);
  const [wizardSortField, setWizardSortField] = useState('document_no');
  const [wizardSortDirection, setWizardSortDirection] = useState('asc');

  // Issue Flagging State
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [issueTargetItem, setIssueTargetItem] = useState(null);
  const [issueReason, setIssueReason] = useState('Order Not Found');
  const [issueNotes, setIssueNotes] = useState('');
  const [isSavingIssue, setIsSavingIssue] = useState(false);

  // -------------------------------------------------------------
  // FETCH SUMMARY & DOCUMENTS
  // -------------------------------------------------------------
  const fetchSummary = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/procurement/summary`);
      if (res.ok) {
        setProcurementSummary(await res.json());
      }
    } catch (_) {}
  };

  const fetchProcurementDocuments = async (
    newPage = page, 
    newTab = activeFilterTab, 
    newSupplier = supplierFilter, 
    newQ = searchQuery,
    newLimit = limit,
    newSortField = docSortField,
    newSortDir = docSortDirection
  ) => {
    setIsLoadingProcurement(true);
    try {
      let docTypeParam = 'ALL';
      let statusParam = 'ALL';

      if (newTab === 'PO') {
        docTypeParam = 'PO';
      } else if (newTab === 'GRN') {
        docTypeParam = 'GRN';
      } else if (newTab === 'NEEDS_ALLOCATION') {
        statusParam = 'NEEDS_ALLOCATION';
      } else if (newTab === 'PARTIAL') {
        statusParam = 'PARTIAL';
      } else if (newTab === 'FULLY_ALLOCATED') {
        statusParam = 'FULLY_ALLOCATED';
      } else if (newTab === 'ISSUES') {
        statusParam = 'ISSUES';
      } else if (newTab === 'INTERNAL') {
        statusParam = 'INTERNAL';
      } else if (newTab === 'ARCHIVED') {
        statusParam = 'ARCHIVED';
      }

      const params = new URLSearchParams({
        doc_type: docTypeParam,
        status: statusParam,
        page: newPage.toString(),
        limit: newLimit.toString(),
        view_level: 'document',
        sort_by: newSortField,
        sort_dir: newSortDir
      });

      if (newSupplier && newSupplier !== 'All Suppliers') {
        params.append('supplier', newSupplier);
      }
      if (newQ && newQ.trim()) {
        params.append('q', newQ.trim());
      }

      const res = await fetch(`${API_BASE}/api/procurement/documents?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setProcurementDocs(data.items || []);
        setTotalCount(data.total_count || 0);
        setTotalPages(data.total_pages || 1);
        setPage(data.page || 1);
      }
    } catch (err) {
      console.error('Failed to fetch procurement documents:', err);
    } finally {
      setIsLoadingProcurement(false);
    }
  };

  // Fetch full details of an individual document when opened
  const fetchSingleDocumentDetails = async (docType, docNo) => {
    setIsLoadingDocumentDetails(true);
    try {
      const res = await fetch(`${API_BASE}/api/procurement/document-details?doc_type=${encodeURIComponent(docType)}&document_no=${encodeURIComponent(docNo)}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedDocument(data);
        setSelectedLineIds(new Set()); // Reset selection
      }
    } catch (e) {
      console.error('Failed to fetch document details:', e);
    } finally {
      setIsLoadingDocumentDetails(false);
    }
  };

  // Helper for generating smart pagination pages
  const getPaginationPages = () => {
    const pages = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push('...');
      
      const start = Math.max(2, page - 1);
      const end = Math.min(totalPages - 1, page + 1);
      
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      
      if (page < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };

  // Trigger master sync from top button
  const handleTriggerMasterSync = async () => {
    setIsSyncingPalladium(true);
    triggerToast("⚡ Initiating unified master sync (Palladium ERP + Google Sheets)...");
    try {
      const res = await fetch(`${API_BASE}/api/palladium/sync`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        triggerToast(`🎉 ${data.message || 'Master sync completed successfully!'}`);
      } else {
        triggerToast(`⚠️ Sync notice: ${data.detail || 'Sync in progress'}`);
      }
    } catch (e) {
      triggerToast(`⚠️ Sync connection error: ${e.message}`);
    } finally {
      await fetchSummary();
      await fetchProcurementDocuments(1);
      if (selectedDocument) {
        await fetchSingleDocumentDetails(selectedDocument.doc_type, selectedDocument.document_no);
      }
      setIsSyncingPalladium(false);
    }
  };

  useEffect(() => {
    fetchSummary();
    fetchProcurementDocuments(1, activeFilterTab, supplierFilter, searchQuery);
  }, []);

  // Handle direct deep-link opening from OrdersPage or other tabs
  useEffect(() => {
    if (location.state?.openDocId) {
      const rawId = String(location.state.openDocId).trim();
      const docNo = rawId.replace(/^(PO_|GRN_)/, '');
      const docType = rawId.startsWith('GRN') || docNo.startsWith('PI-') ? 'GRN' : 'PO';
      fetchSingleDocumentDetails(docType, docNo);
      window.history.replaceState({}, document.title);
    } else if (location.state?.filterOrderId) {
      const rawOrdId = String(location.state.filterOrderId).trim();
      let filterTerm = rawOrdId;
      for (const p of Object.values(projects || {})) {
        const foundOrd = (p.orders || []).find(
          o => String(o.id) === rawOrdId || String(o.dbId) === rawOrdId || String(o.poNumber) === rawOrdId
        );
        if (foundOrd) {
          filterTerm = foundOrd.poNumber || foundOrd.quoteName || foundOrd.quote_name || p.name || rawOrdId;
          break;
        }
      }
      if (filterTerm.includes('--')) {
        filterTerm = filterTerm.split('--')[0];
      }
      setActiveFilterTab('ALL');
      setSearchQuery(filterTerm);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // Debounced Search & Tab Change Effect
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProcurementDocuments(1, activeFilterTab, supplierFilter, searchQuery, limit, docSortField, docSortDirection);
    }, 250);
    return () => clearTimeout(timer);
  }, [activeFilterTab, supplierFilter, searchQuery, docSortField, docSortDirection]);

  // Extract unique suppliers for filter (combine summary all_suppliers + current page docs)
  const uniqueSuppliers = useMemo(() => {
    const set = new Set(procurementSummary.all_suppliers || []);
    procurementDocs.forEach(item => {
      if (item.vendor_name && item.vendor_name.trim()) set.add(item.vendor_name.trim());
    });
    return Array.from(set).sort();
  }, [procurementDocs, procurementSummary.all_suppliers]);

  // -------------------------------------------------------------
  // MULTI-SELECTION HANDLERS
  // -------------------------------------------------------------
  const handleToggleSelectLine = (lineId) => {
    const newSet = new Set(selectedLineIds);
    if (newSet.has(lineId)) {
      newSet.delete(lineId);
    } else {
      newSet.add(lineId);
    }
    setSelectedLineIds(newSet);
  };

  const handleToggleSelectAll = () => {
    if (!selectedDocument || !selectedDocument.lines) return;
    if (selectedLineIds.size === selectedDocument.lines.length) {
      setSelectedLineIds(new Set());
    } else {
      setSelectedLineIds(new Set(selectedDocument.lines.map(l => l.id)));
    }
  };

  const handleSelectAllUnallocated = () => {
    if (!selectedDocument || !selectedDocument.lines) return;
    const unallocated = selectedDocument.lines.filter(l => (l.unallocated_qty || 0) > 0);
    if (selectedLineIds.size >= unallocated.length && unallocated.length > 0) {
      setSelectedLineIds(new Set()); // Deselect all
    } else {
      const newSet = new Set(unallocated.map(l => l.id));
      setSelectedLineIds(newSet);
    }
  };

  // -------------------------------------------------------------
  // ALLOCATION ACTIONS (SINGLE & BATCH)
  // -------------------------------------------------------------
  const fetchProcurementCandidates = async (item, includeFulfilled = false) => {
    if (!item?.item_code) return;
    setIsLoadingCandidates(true);
    try {
      const docTypeParam = encodeURIComponent(item.doc_type || selectedDocument?.doc_type || 'PO');
      const skuParam = encodeURIComponent(item.item_code);
      const res = await fetch(`${API_BASE}/api/procurement/candidate-orders?sku=${skuParam}&doc_type=${docTypeParam}&include_fulfilled=${includeFulfilled}`);
      if (res.ok) {
        const data = await res.json();
        const cands = data.candidates || [];
        setCandidateOrders(cands);
        if (cands.length > 0) {
          // If current selected key is not in new list, pick first with remaining_needed > 0
          const firstNeeded = cands.find(c => c.remaining_needed > 0) || cands[0];
          setSelectedCandidateKey(firstNeeded.order_item_id);
          const needed = firstNeeded.remaining_needed || 1;
          setAllocQty(Math.min(needed, item.unallocated_qty || needed));
        } else {
          setSelectedCandidateKey('MANUAL');
        }
      }
    } catch (e) {
      console.error('Failed to load candidate orders:', e);
    } finally {
      setIsLoadingCandidates(false);
    }
  };

  const handleOpenAllocModal = async (item) => {
    setAllocTargetItem(item);
    setAllocQty(Math.max(1, Math.min(item.unallocated_qty || 1, item.total_qty || 1)));
    const defaultEta = (item?.order_required_date || selectedDocument?.order_required_date || '').split('T')[0];
    setAllocEta(defaultEta);
    setAllocNotes('');
    setAllocFile(null);
    setShowNoDocPrompt(false);
    setSelectedCandidateKey(null);
    setShowFulfilledCandidates(false);
    setManualProjectId('');
    setManualOrderId('');
    setAllocSearch('');
    setAllocModalOpen(true);

    await fetchProcurementCandidates(item, false);
  };

  const handleSelectCandidate = (cand) => {
    setSelectedCandidateKey(cand.order_item_id);
    const needed = cand.remaining_needed || 1;
    const available = allocTargetItem?.unallocated_qty || 1;
    setAllocQty(Math.min(needed, available));
  };

  const handleSubmitSingleAllocation = async (e, bypassDocPrompt = false) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!allocTargetItem) return;

    if (allocQty <= 0) {
      alert("Please specify an allocation quantity greater than 0.");
      return;
    }
    if (allocQty > (allocTargetItem.unallocated_qty || 0)) {
      alert(`Allocation quantity (${allocQty}) exceeds unallocated balance (${allocTargetItem.unallocated_qty}).`);
      return;
    }

    if (!selectedCandidateKey) {
      alert("Please select a target Project Order or choose manual assignment.");
      return;
    }

    if (selectedCandidateKey === 'MANUAL' && !manualProjectId) {
      alert("Please select a target Project to allocate to.");
      return;
    }

    // Prompt user if no document file has been attached yet
    if (!allocFile && !bypassDocPrompt) {
      setShowNoDocPrompt(true);
      return;
    }

    let payload = {
      allocation_type: allocTargetItem.doc_type,
      source_doc_no: allocTargetItem.document_no,
      vendor_name: allocTargetItem.vendor_name,
      doc_date: allocTargetItem.transaction_date,
      eta: allocEta,
      source_line_id: allocTargetItem.line_id,
      sku: allocTargetItem.item_code,
      allocated_qty: Number(allocQty),
      unit_cost: Math.round((getZarEquivalent(allocTargetItem.unit_cost, allocTargetItem.currency_code ? allocTargetItem : selectedDocument) ?? Number(allocTargetItem.unit_cost || 0)) * 100) / 100,
      notes: allocNotes,
      allocated_by_name: 'Staff'
    };

    if (selectedCandidateKey && selectedCandidateKey !== 'MANUAL') {
      const cand = candidateOrders.find(c => String(c.order_item_id) === String(selectedCandidateKey));
      if (cand) {
        payload.project_id = cand.project_id;
        payload.project_name = cand.project_name;
        payload.order_id = cand.order_id;
        payload.order_item_id = cand.order_item_id;
        payload.fitting_code = cand.fitting_code;
      }
    } else {
      if (!manualProjectId) {
        alert("Please select a target Project to allocate to.");
        return;
      }
      const proj = Object.values(projects || {}).find(p => (p.key && p.key === manualProjectId) || (p.id && String(p.id) === String(manualProjectId)) || p.name === manualProjectId);
      payload.project_id = proj?.id || null;
      payload.project_key = proj?.key || manualProjectId;
      payload.project_name = proj ? proj.name : manualProjectId;
      payload.order_id = manualOrderId || null;
      payload.fitting_code = allocTargetItem.item_code;
    }

    setIsSavingAlloc(true);
    try {
      const res = await fetch(`${API_BASE}/api/procurement/allocate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        const targetOrderId = payload.order_id || manualOrderId;
        const uploadCat = (allocTargetItem.doc_type || '').toUpperCase() === 'GRN' ? 'GRN' : 'PO';
        const uploadFolderLabel = uploadCat === 'GRN' ? '03 - Goods Received Notes (GRNs)' : '02 - Supplier POs';
        if (allocFile && targetOrderId) {
          try {
            const formData = new FormData();
            formData.append('file', allocFile);
            await fetch(`${API_BASE}/api/documents/order/${targetOrderId}/upload-category?category=${uploadCat}`, {
              method: 'POST',
              body: formData
            });
            triggerToast(`🎉 Allocated & file uploaded to ${uploadFolderLabel} in Drive!`);
          } catch (uploadErr) {
            console.warn("Could not upload attached file to Drive:", uploadErr);
            triggerToast(`🎉 Allocated! (Drive upload note: check file format)`);
          }
        } else {
          triggerToast(`🎉 ${data.message || 'Allocated successfully!'}`);
        }
        setAllocFile(null);
        setAllocModalOpen(false);
        fetchSummary();
        fetchProcurementDocuments(page, activeFilterTab, supplierFilter, searchQuery);
        if (selectedDocument) {
          fetchSingleDocumentDetails(selectedDocument.doc_type, selectedDocument.document_no);
        }
        if (refreshProjects) refreshProjects();
      } else {
        alert(`Allocation notice: ${data.detail || 'Could not complete allocation.'}`);
      }
    } catch (e) {
      alert(`Network error: ${e.message}`);
    } finally {
      setIsSavingAlloc(false);
    }
  };

  // Open Batch Allocation Modal with Intelligent Destination Pre-selection
  const handleOpenBatchModal = () => {
    if (selectedLineIds.size === 0 || !selectedDocument) return;

    const selectedSkus = new Set(
      (selectedDocument.lines || [])
        .filter(l => selectedLineIds.has(l.id))
        .map(l => (l.item_code || '').trim().toUpperCase())
    );

    const docRef = (selectedDocument.reference || '').trim().toLowerCase();
    const vendor = (selectedDocument.vendor_name || '').trim().toLowerCase();
    let bestProjId = '';
    let bestMatchScore = 0;

    Object.values(projects || {}).forEach(p => {
      let score = 0;
      const pName = (p.name || '').toLowerCase();
      const pClient = (p.client || '').toLowerCase();
      const pIdStr = p.id ? String(p.id) : (p.key || '');

      // 1. Direct Reference match
      if (docRef && pName && (docRef.includes(pName) || pName.includes(docRef))) {
        score += 60;
      }
      // 2. Keyword token matching
      const refTokens = docRef.split(/[\s,()-_]+/).filter(w => w.length >= 3);
      refTokens.forEach(t => {
        if (pName.includes(t)) score += 25;
        if (pClient.includes(t)) score += 15;
      });

      // 3. SKU overlap in project order items
      (p.orders || []).forEach(o => {
        (o.itemsList || []).forEach(it => {
          const code = (it.code || '').trim().toUpperCase();
          const oneOne = (it.oneOneCode || '').trim().toUpperCase();
          if (selectedSkus.has(code) || selectedSkus.has(oneOne)) {
            score += 15;
          }
        });
      });

        if (score > bestMatchScore) {
        bestMatchScore = score;
        bestProjId = pIdStr;
      }
    });

    let bestOrderId = '';
    if (bestProjId) {
      const matchedProj = Object.values(projects || {}).find(p => String(p.id) === String(bestProjId) || p.key === bestProjId || p.name === bestProjId);
      if (matchedProj?.orders?.length === 1) {
        bestOrderId = matchedProj.orders[0].id || matchedProj.orders[0].dbId || '';
      } else if (matchedProj?.orders?.length > 1) {
        // Pick order whose title or items best match docRef or selected SKUs
        let bestOrderScore = 0;
        matchedProj.orders.forEach(o => {
          let oScore = 0;
          const oTitle = (o.quote_name || o.name || o.po_number || o.id || '').toLowerCase();
          const oTokens = oTitle.split(/[\s,()-_]+/).filter(w => w.length >= 3);
          oTokens.forEach(t => {
            if (docRef.includes(t)) oScore += 20;
          });
          (o.itemsList || []).forEach(it => {
            const code = (it.code || '').trim().toUpperCase();
            const oneOne = (it.oneOneCode || '').trim().toUpperCase();
            if (selectedSkus.has(code) || selectedSkus.has(oneOne)) {
              oScore += 10;
            }
          });
          if (oScore > bestOrderScore) {
            bestOrderScore = oScore;
            bestOrderId = o.id || o.dbId || '';
          }
        });
      }
    }

    setBatchProjectId(bestProjId || '');
    setBatchOrderId(bestOrderId ? String(bestOrderId) : '');
    const defaultEta = (selectedDocument?.order_required_date || '').split('T')[0];
    setBatchEta(defaultEta);
    setBatchNotes('');
    setBatchFile(null);
    setShowBatchNoDocPrompt(false);
    setBatchLineMappings({});
    setBatchSearch('');
    setBatchModalOpen(true);
  };

  // Submit Batch Allocation
  const handleSubmitBatchAllocation = async (e, bypassDocPrompt = false) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!selectedDocument || selectedLineIds.size === 0) return;

    if (!batchProjectId) {
      alert("Please select a destination Project.");
      return;
    }

    // Prompt user if no document file has been attached yet
    if (!batchFile && !bypassDocPrompt) {
      setShowBatchNoDocPrompt(true);
      return;
    }

    const proj = Object.values(projects || {}).find(p => (p.key && p.key === batchProjectId) || (p.id && String(p.id) === String(batchProjectId)) || p.name === batchProjectId);
    const selectedLines = (selectedDocument.lines || []).filter(l => selectedLineIds.has(l.id) && (l.unallocated_qty || 0) > 0);

    if (selectedLines.length === 0) {
      alert("None of the selected items have unallocated quantities available.");
      return;
    }

    const itemsPayload = [];
    for (const l of selectedLines) {
      const override = batchLineMappings[l.id];
      if (override?.type === 'ignore') {
        continue;
      }
      
      const isService = override?.type === 'service';
      let mappedItemId = null;
      if (!isService) {
        if (override?.type === 'item' && override.orderItemId) {
          mappedItemId = override.orderItemId;
        } else if (targetOrderItems.length > 0) {
          const autoMatch = matchSkuToOrderItem(l.item_code, targetOrderItems);
          if (autoMatch) mappedItemId = autoMatch.id;
        }
      }

      itemsPayload.push({
        source_line_id: l.line_id,
        sku: l.item_code,
        allocated_qty: Number(l.unallocated_qty || 1),
        unit_cost: Math.round((getZarEquivalent(l.unit_cost, l.currency_code ? l : selectedDocument) ?? Number(l.unit_cost || 0)) * 100) / 100,
        fitting_code: l.item_code,
        order_item_id: mappedItemId,
        is_service: isService
      });
    }

    if (itemsPayload.length === 0) {
      alert("All selected lines were marked as ignored or skipped. Nothing to allocate.");
      return;
    }

    const payload = {
      allocation_type: selectedDocument.doc_type,
      source_doc_no: selectedDocument.document_no,
      vendor_name: selectedDocument.vendor_name,
      doc_date: selectedDocument.transaction_date,
      eta: batchEta,
      project_id: proj?.id || null,
      project_key: proj?.key || batchProjectId,
      project_name: proj ? proj.name : batchProjectId,
      order_id: batchOrderId || null,
      allocated_by_name: 'Staff',
      notes: batchNotes || `Batch allocated ${itemsPayload.length} items`,
      items: itemsPayload
    };

    setIsSavingBatchAlloc(true);
    try {
      const res = await fetch(`${API_BASE}/api/procurement/batch-allocate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        const uploadCat = (selectedDocument.doc_type || '').toUpperCase() === 'GRN' ? 'GRN' : 'PO';
        const uploadFolderLabel = uploadCat === 'GRN' ? '03 - Goods Received Notes (GRNs)' : '02 - Supplier POs';
        if (batchFile && batchOrderId) {
          try {
            const formData = new FormData();
            formData.append('file', batchFile);
            await fetch(`${API_BASE}/api/documents/order/${batchOrderId}/upload-category?category=${uploadCat}`, {
              method: 'POST',
              body: formData
            });
            triggerToast(`🎉 Batch allocated & file uploaded to ${uploadFolderLabel} in Drive!`);
          } catch (uploadErr) {
            console.warn("Could not upload attached batch file to Drive:", uploadErr);
            triggerToast(`🎉 Batch allocated! (Drive upload note: check file format)`);
          }
        } else {
          triggerToast(`🎉 ${data.message || 'Batch allocated successfully!'}`);
        }
        setBatchFile(null);
        setBatchModalOpen(false);
        setSelectedLineIds(new Set());
        fetchSummary();
        fetchProcurementDocuments(page, activeFilterTab, supplierFilter, searchQuery);
        fetchSingleDocumentDetails(selectedDocument.doc_type, selectedDocument.document_no);
        if (refreshProjects) refreshProjects();
      } else {
        alert(`Batch allocation notice: ${data.detail || 'Could not complete batch allocation.'}`);
      }
    } catch (e) {
      alert(`Network error: ${e.message}`);
    } finally {
      setIsSavingBatchAlloc(false);
    }
  };

  const handleUnallocate = async (allocationId, docNo) => {
    if (!(await window.otoConfirm(`Release this allocation from ${docNo}? The quantity will return to Unallocated.`))) {
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/procurement/unallocate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allocation_id: allocationId })
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`Released allocation: ${data.message}`);
        fetchSummary();
        fetchProcurementDocuments(page, activeFilterTab, supplierFilter, searchQuery);
        if (selectedDocument) {
          fetchSingleDocumentDetails(selectedDocument.doc_type, selectedDocument.document_no);
        }
        if (refreshProjects) refreshProjects();
      } else {
        alert(`Notice: ${data.detail || 'Failed to unallocate.'}`);
      }
    } catch (e) {
      alert(`Error: ${e.message}`);
    }
  };

  // Unallocate Entire Line (All allocations for a specific line item)
  const handleUnallocateLine = async (line, docNo) => {
    const allocIds = (line.allocations || []).map(a => a.id).filter(Boolean);
    if (!(await window.otoConfirm(`Unallocate ${line.item_code} from ${docNo}? All allocated quantities for this item will return to unallocated.`))) {
      return;
    }
    try {
      const payload = allocIds.length > 0
        ? { allocation_ids: allocIds }
        : { document_no: docNo, skus: [line.item_code] };

      const res = await fetch(`${API_BASE}/api/procurement/batch-unallocate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`🔄 ${data.message || 'Item unallocated.'}`);
        fetchSummary();
        fetchProcurementDocuments(page, activeFilterTab, supplierFilter, searchQuery);
        if (selectedDocument) {
          fetchSingleDocumentDetails(selectedDocument.doc_type, selectedDocument.document_no);
        }
        if (refreshProjects) refreshProjects();
      } else {
        alert(`Unallocate notice: ${data.detail || 'Could not unallocate line.'}`);
      }
    } catch (e) {
      alert(`Error releasing allocation: ${e.message}`);
    }
  };

  // Bulk Unallocate Multiple Selected Lines
  const handleBulkUnallocateSelected = async () => {
    if (!selectedDocument || selectedLineIds.size === 0) return;

    const selectedLines = (selectedDocument.lines || []).filter(l => selectedLineIds.has(l.id));
    const allocIdsToCancel = [];
    const skusToCancel = [];

    selectedLines.forEach(l => {
      if (l.allocations && l.allocations.length > 0) {
        l.allocations.forEach(a => {
          if (a.id) allocIdsToCancel.push(a.id);
        });
      } else if (l.allocated_qty > 0) {
        skusToCancel.push(l.item_code);
      }
    });

    if (allocIdsToCancel.length === 0 && skusToCancel.length === 0) {
      alert("None of the selected items have active allocations to release.");
      return;
    }

    if (!(await window.otoConfirm(`Are you sure you want to unallocate all active allocations for the ${selectedLines.length} selected item(s)?`))) {
      return;
    }

    try {
      const payload = allocIdsToCancel.length > 0
        ? { allocation_ids: allocIdsToCancel }
        : { document_no: selectedDocument.document_no, skus: skusToCancel };

      const res = await fetch(`${API_BASE}/api/procurement/batch-unallocate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`🔄 ${data.message || 'Selected items unallocated.'}`);
        setSelectedLineIds(new Set());
        fetchSummary();
        fetchProcurementDocuments(page, activeFilterTab, supplierFilter, searchQuery);
        fetchSingleDocumentDetails(selectedDocument.doc_type, selectedDocument.document_no);
        if (refreshProjects) refreshProjects();
      } else {
        alert(`Unallocate notice: ${data.detail || 'Could not unallocate items.'}`);
      }
    } catch (e) {
      alert(`Error releasing allocations: ${e.message}`);
    }
  };

  // Bulk Unallocate Entire Document
  const handleUnallocateEntireDocument = async (docNo) => {
    if (!docNo) return;
    if (!(await window.otoConfirm(`Are you sure you want to unallocate ALL items from ${docNo}? Every item in this document will return to unallocated.`))) {
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/procurement/batch-unallocate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document_no: docNo })
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`🔄 ${data.message || 'Entire document unallocated.'}`);
        setSelectedLineIds(new Set());
        fetchSummary();
        fetchProcurementDocuments(page, activeFilterTab, supplierFilter, searchQuery);
        if (selectedDocument) {
          fetchSingleDocumentDetails(selectedDocument.doc_type, docNo);
        }
        if (refreshProjects) refreshProjects();
      } else {
        alert(`Unallocate notice: ${data.detail || 'Could not unallocate document.'}`);
      }
    } catch (e) {
      alert(`Error in bulk unallocation: ${e.message}`);
    }
  };

  // -------------------------------------------------------------
  // MANUAL / PAPER BATCH RECORDING HANDLERS (PO & GRN)
  // -------------------------------------------------------------
  const handleOpenManualProcModal = (type = 'PO') => {
    setManualProcDocType(type);
    setManualBatchProjectKey('');
    setManualBatchOrderKey('');
    setManualBatchDocRef('');
    setManualBatchSupplier('');
    setManualBatchDate(new Date().toISOString().split('T')[0]);
    setManualBatchRows([]);
    setManualProcurementModalOpen(true);
  };

  const handleSelectManualOrder = async (projKey, ordKey, docType = manualProcDocType) => {
    setManualBatchProjectKey(projKey);
    setManualBatchOrderKey(ordKey);
    if (!ordKey) {
      setManualBatchRows([]);
      return;
    }

    setIsLoadingOrderItems(true);
    try {
      const res = await fetch(`${API_BASE}/api/orders/${encodeURIComponent(ordKey)}/items`);
      if (res.ok) {
        const items = await res.json();
        const initialRows = (items || []).filter(it => !it.is_credit && !it.isCredit).map(it => {
          const reqQty = Number(it.qty || 0);
          const doneQty = docType === 'PO' ? Number(it.po_qty_ordered || it.poQtyOrdered || 0) : Number(it.received_qty || it.receivedQty || 0);
          const stStatus = String(it.stockStatus || it.stock_status || '').trim();
          const stOnHand = Number(it.stockOnHand !== undefined ? it.stockOnHand : (it.stock_on_hand !== undefined ? it.stock_on_hand : 0));

          // Smart Net Balance Calculation:
          // If All Stock on Hand: nothing needs to be ordered (rem = 0)
          // If Partial Stock on Hand: rem = max(0, reqQty - stockOnHand - already_ordered)
          // Otherwise: rem = max(0, reqQty - already_ordered)
          let rem = 0;
          if (docType === 'PO') {
            if (stStatus === 'All Stock on Hand') {
              rem = 0;
            } else if (stStatus === 'Partial Stock on Hand') {
              rem = Math.max(0, reqQty - stOnHand - doneQty);
            } else {
              rem = Math.max(0, reqQty - doneQty);
            }
          } else {
            // GRN: what is still unreceived
            rem = Math.max(0, reqQty - doneQty);
          }

          return {
            order_item_id: it.id,
            sku: it.code || it.oneOneCode || 'CUSTOM',
            one_one_code: it.oneOneCode || it.one_one_code || '—',
            description: it.description || it.code || 'Item',
            stock_status: stStatus,
            stock_on_hand: stOnHand,
            required_qty: reqQty,
            already_done: doneQty,
            unit_cost: Number(it.unit_cost || it.unitCost || 0),
            supplier_name: it.supplier || it.po_supplier || manualBatchSupplier || 'Supplier',
            doc_no: manualBatchDocRef || '',
            qty: rem > 0 ? rem : 0,
            doc_date: manualBatchDate,
            included: rem > 0
          };
        });
        setManualBatchRows(initialRows);
      } else {
        alert("Failed to load items for this order.");
      }
    } catch (err) {
      alert(`Error loading order items: ${err.message}`);
    } finally {
      setIsLoadingOrderItems(false);
    }
  };

  const handleApplyGlobalDocRef = (refVal) => {
    setManualBatchDocRef(refVal);
    setManualBatchRows(prev => prev.map(r => r.included ? { ...r, doc_no: refVal } : r));
  };

  const handleApplyGlobalSupplier = (supVal) => {
    setManualBatchSupplier(supVal);
    setManualBatchRows(prev => prev.map(r => r.included ? { ...r, supplier_name: supVal } : r));
  };

  const handleApplyGlobalDocDate = (dateVal) => {
    setManualBatchDate(dateVal);
    setManualBatchRows(prev => prev.map(r => ({ ...r, doc_date: dateVal })));
  };

  const handleFillAllRemaining = () => {
    setManualBatchRows(prev => prev.map(r => {
      let rem = 0;
      if (manualProcDocType === 'PO') {
        if (r.stock_status === 'All Stock on Hand') {
          rem = 0;
        } else if (r.stock_status === 'Partial Stock on Hand') {
          rem = Math.max(0, r.required_qty - (Number(r.stock_on_hand) || 0) - r.already_done);
        } else {
          rem = Math.max(0, r.required_qty - r.already_done);
        }
      } else {
        rem = Math.max(0, r.required_qty - r.already_done);
      }
      return { ...r, qty: rem, included: rem > 0 };
    }));
  };

  const handleSubmitManualBatchProcurement = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const activeItems = manualBatchRows.filter(r => r.included && r.doc_no && Number(r.qty) > 0);
    if (activeItems.length === 0) {
      alert(`Please ensure at least one row is checked with a ${manualProcDocType} # and a Quantity > 0.`);
      return;
    }

    setIsSavingManualBatch(true);
    try {
      const payload = {
        doc_type: manualProcDocType,
        project_id: manualBatchProjectKey,
        order_id: manualBatchOrderKey,
        created_by: "Admin",
        items: activeItems.map(r => ({
          order_item_id: r.order_item_id,
          sku: r.sku,
          description: r.description,
          unit_cost: r.unit_cost,
          supplier_name: r.supplier_name || manualBatchSupplier,
          qty: Number(r.qty),
          doc_no: r.doc_no.trim(),
          doc_date: r.doc_date || manualBatchDate
        }))
      };

      const res = await fetch(`${API_BASE}/api/procurement/manual-batch-record`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`🎉 ${data.message || `Paper ${manualProcDocType} recorded and allocated successfully!`}`);
        setManualProcurementModalOpen(false);
        fetchSummary();
        fetchProcurementDocuments();
        if (refreshProjects) refreshProjects();
      } else {
        alert(`Error recording paper ${manualProcDocType}: ${data.detail || 'Could not complete request.'}`);
      }
    } catch (err) {
      alert(`Network error: ${err.message}`);
    } finally {
      setIsSavingManualBatch(false);
    }
  };

  const handleDeleteManualDocument = async (doc) => {
    if (!doc) return;
    const isLegacy = doc.reference && doc.reference.includes('[LEGACY]');
    if (!isLegacy) {
      alert("⚠️ Protected: This document is synced from Palladium ERP and cannot be deleted.");
      return;
    }

    if (!(await window.otoConfirm(`Are you sure you want to delete manual ${doc.doc_type} '${doc.document_no}'?\n\nThis will remove the manual record and roll back any allocations and order line progress.`))) {
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/procurement/manual-document?doc_type=${encodeURIComponent(doc.doc_type)}&document_no=${encodeURIComponent(doc.document_no)}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`🗑️ ${data.message || `Manual ${doc.doc_type} deleted successfully.`}`);
        fetchSummary();
        fetchProcurementDocuments();
        if (refreshProjects) refreshProjects();
      } else {
        alert(data.detail || 'Could not delete manual document.');
      }
    } catch (err) {
      alert(`Network error: ${err.message}`);
    }
  };

  // -------------------------------------------------------------
  // SMART BULK PO ALLOCATION WIZARD HANDLERS
  // -------------------------------------------------------------
  const handleOpenBulkWizard = async () => {
    setIsBulkWizardOpen(true);
    setIsLoadingWizard(true);
    try {
      const res = await fetch(`${API_BASE}/api/procurement/auto-match-preview`);
      if (res.ok) {
        const data = await res.json();
        const docs = data.documents || [];
        setWizardData(docs);
        setWizardAvailableProjects(data.available_projects || []);

        // Pre-select HIGH & MEDIUM confidence matches
        const initialSelected = new Set();
        const initialOverrides = {};

        docs.forEach(d => {
          if (d.match_confidence === 'HIGH' || d.match_confidence === 'MEDIUM') {
            initialSelected.add(d.document_no);
          }
          initialOverrides[d.document_no] = {
            project_id: d.detected_project_id ? String(d.detected_project_id) : '',
            order_id: d.suggested_order_id ? String(d.suggested_order_id) : '',
            eta: d.default_eta || ''
          };
        });

        setWizardSelectedDocNos(initialSelected);
        setWizardRowOverrides(initialOverrides);
      } else {
        alert("Failed to load auto-match preview from server.");
      }
    } catch (e) {
      alert(`Error loading bulk wizard: ${e.message}`);
    } finally {
      setIsLoadingWizard(false);
    }
  };

  const handleWizardRowChange = (docNo, field, val) => {
    setWizardRowOverrides(prev => {
      const cur = prev[docNo] || {};
      const updated = { ...cur, [field]: val };

      // If project changed, auto-select first order if available
      if (field === 'project_id') {
        const proj = wizardAvailableProjects.find(p => String(p.id) === String(val));
        if (proj && proj.orders && proj.orders.length > 0) {
          updated.order_id = String(proj.orders[0].id);
        } else {
          updated.order_id = '';
        }
      }

      return { ...prev, [docNo]: updated };
    });
  };

  const handleToggleWizardSelect = (docNo) => {
    setWizardSelectedDocNos(prev => {
      const next = new Set(prev);
      if (next.has(docNo)) next.delete(docNo);
      else next.add(docNo);
      return next;
    });
  };

  const handleWizardSort = (field) => {
    if (wizardSortField === field) {
      setWizardSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setWizardSortField(field);
      setWizardSortDirection('asc');
    }
  };

  const renderWizardSortIcon = (field) => {
    if (wizardSortField !== field) {
      return <ArrowUpDown size={12} style={{ marginLeft: '4px', opacity: 0.35, verticalAlign: 'middle' }} />;
    }
    return wizardSortDirection === 'asc' 
      ? <ArrowUp size={12} style={{ marginLeft: '4px', color: '#6366f1', verticalAlign: 'middle' }} />
      : <ArrowDown size={12} style={{ marginLeft: '4px', color: '#6366f1', verticalAlign: 'middle' }} />;
  };

  const handleExecuteBulkWizard = async () => {
    if (wizardSelectedDocNos.size === 0) {
      alert("Please select at least one PO to allocate.");
      return;
    }

    const selectedDocs = wizardData.filter(d => wizardSelectedDocNos.has(d.document_no));

    // Check if any selected PO is missing a project
    const missingProject = selectedDocs.find(d => {
      const row = wizardRowOverrides[d.document_no] || {};
      return !row.project_id && !d.detected_project_id;
    });

    if (missingProject) {
      alert(`PO ${missingProject.document_no} does not have a destination Project assigned. Please select a project or uncheck it.`);
      return;
    }

    if (!(await window.otoConfirm(`Allocate ${selectedDocs.length} Purchase Orders to their selected projects and update ETAs?`, { title: "Allocate Purchase Orders", confirmText: "Allocate" }))) {
      return;
    }

    setIsSubmittingWizard(true);
    setWizardSubmitProgress(`Allocating ${selectedDocs.length} purchase orders...`);

    try {
      const approvedPayload = selectedDocs.map(d => {
        const override = wizardRowOverrides[d.document_no] || {};
        return {
          document_no: d.document_no,
          project_id: override.project_id || d.detected_project_id,
          order_id: override.order_id || d.suggested_order_id || null,
          eta: override.eta || d.default_eta || null,
          notes: "Smart Wizard Bulk PO Allocation"
        };
      });

      const res = await fetch(`${API_BASE}/api/procurement/bulk-allocate-approved`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          approved_allocations: approvedPayload,
          allocated_by_name: 'Staff'
        })
      });

      const data = await res.json();
      if (res.ok) {
        triggerToast(`🎉 ${data.message || 'Successfully allocated POs!'}`);
        setIsBulkWizardOpen(false);
        fetchSummary();
        fetchProcurementDocuments(page, activeFilterTab, supplierFilter, searchQuery);
        if (selectedDocument) {
          fetchSingleDocumentDetails(selectedDocument.doc_type, selectedDocument.document_no);
        }
        if (refreshProjects) refreshProjects();
      } else {
        alert(`Bulk allocation notice: ${data.detail || 'Failed to complete allocations.'}`);
      }
    } catch (e) {
      alert(`Error executing bulk allocation: ${e.message}`);
    } finally {
      setIsSubmittingWizard(false);
      setWizardSubmitProgress(null);
    }
  };

  const handleOpenIssueModal = (docOrLine) => {
    setIssueTargetItem(docOrLine);
    setIssueReason(docOrLine.issue_reason || 'Order Not Found');
    setIssueNotes(docOrLine.issue_notes || '');
    setIssueModalOpen(true);
  };

  const handleSubmitIssue = async (e) => {
    if (e) e.preventDefault();
    if (!issueTargetItem) return;

    setIsSavingIssue(true);
    try {
      const moduleType = (issueTargetItem.document_type || issueTargetItem.doc_type || (issueTargetItem.document_no?.startsWith('GRN') ? 'GRN' : 'PO')).toUpperCase();
      const res = await fetch(`${API_BASE}/api/procurement/flag-issue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          module: moduleType,
          document_no: issueTargetItem.document_no,
          line_id: issueTargetItem.line_id !== undefined ? issueTargetItem.line_id : (typeof issueTargetItem.id === 'number' ? issueTargetItem.id : null),
          sku: issueTargetItem.item_code || issueTargetItem.sku || null,
          reason: issueReason,
          notes: issueNotes,
          flagged_by: 'Staff'
        })
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`⚠️ ${issueTargetItem.document_no} flagged as "${issueReason}"`);
        setIssueModalOpen(false);
        if (allocModalOpen) setAllocModalOpen(false);
        fetchSummary();
        fetchProcurementDocuments(page, activeFilterTab, supplierFilter, searchQuery, limit);
        if (selectedDocument) fetchSingleDocumentDetails(selectedDocument.doc_type, selectedDocument.document_no);
      } else {
        alert(data.detail || 'Could not flag issue.');
      }
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setIsSavingIssue(false);
    }
  };

  const handleMarkInternal = async (docOrLine) => {
    if (!docOrLine) return;
    const docNo = docOrLine.document_no;
    const moduleType = (docOrLine.document_type || docOrLine.doc_type || (docNo?.startsWith('GRN') ? 'GRN' : 'PO')).toUpperCase();

    if (!(await window.otoConfirm(`Mark ${moduleType} "${docNo}" as Internal Company Purchase / Office Expense?\n\nThis will remove it from the unallocated and issues lists and place it under the "Internal / Office" tab.`, { title: "Mark Internal", confirmText: "Mark Internal" }))) {
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/procurement/mark-internal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          module: moduleType,
          document_no: docNo,
          notes: 'Internal company purchase / showroom / tools / stock',
          marked_by: 'Staff'
        })
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`🏢 ${docNo} marked as Internal / Office!`);
        fetchSummary();
        fetchProcurementDocuments(page, activeFilterTab, supplierFilter, searchQuery, limit);
        if (selectedDocument) fetchSingleDocumentDetails(selectedDocument.doc_type, selectedDocument.document_no);
      } else {
        alert(data.detail || 'Could not mark as internal.');
      }
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  const handleArchiveDocument = async (docOrLine) => {
    if (!docOrLine) return;
    const docNo = docOrLine.document_no;
    const moduleType = (docOrLine.document_type || docOrLine.doc_type || (docNo?.startsWith('GRN') ? 'GRN' : 'PO')).toUpperCase();

    if (!(await window.otoConfirm(`Archive ${moduleType} "${docNo}"?\n\nChoose this for old purchase orders/GRNs whose client orders are no longer on the portal. It will be moved into the "Archived / Old Orders" tab and cleared from all active counters.`, { title: "Archive Order", confirmText: "Archive" }))) {
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/procurement/archive-document`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          module: moduleType,
          document_no: docNo,
          notes: 'Archived - Order no longer on portal',
          marked_by: 'Staff'
        })
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`📦 ${docNo} archived successfully!`);
        fetchSummary();
        fetchProcurementDocuments(page, activeFilterTab, supplierFilter, searchQuery, limit);
        if (selectedDocument) fetchSingleDocumentDetails(selectedDocument.doc_type, selectedDocument.document_no);
      } else {
        alert(data.detail || 'Could not archive document.');
      }
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  const handleUnmarkSpecial = async (docOrLine) => {
    if (!docOrLine) return;
    const docNo = docOrLine.document_no;
    const moduleType = (docOrLine.document_type || docOrLine.doc_type || (docNo?.startsWith('GRN') ? 'GRN' : 'PO')).toUpperCase();

    if (!(await window.otoConfirm(`Restore ${moduleType} "${docNo}" back to active unallocated queue?`, { title: "Restore Order", confirmText: "Restore" }))) {
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/procurement/unmark-special`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          module: moduleType,
          document_no: docNo
        })
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`🔄 ${docNo} restored to active queue!`);
        fetchSummary();
        fetchProcurementDocuments(page, activeFilterTab, supplierFilter, searchQuery, limit);
        if (selectedDocument) fetchSingleDocumentDetails(selectedDocument.doc_type, selectedDocument.document_no);
      } else {
        alert(data.detail || 'Could not restore document.');
      }
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  const handleResolveIssue = async (docOrLine) => {
    if (!docOrLine) return;
    try {
      const moduleType = (docOrLine.document_type || docOrLine.doc_type || (docOrLine.document_no?.startsWith('GRN') ? 'GRN' : 'PO')).toUpperCase();
      const res = await fetch(`${API_BASE}/api/procurement/resolve-issue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          module: moduleType,
          document_no: docOrLine.document_no,
          resolved_by: 'Staff'
        })
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`✅ Issue on ${docOrLine.document_no} resolved!`);
        fetchSummary();
        fetchProcurementDocuments(page, activeFilterTab, supplierFilter, searchQuery, limit);
        if (selectedDocument) fetchSingleDocumentDetails(selectedDocument.doc_type, selectedDocument.document_no);
      } else {
        alert(data.detail || 'Could not resolve issue.');
      }
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  const unallocatedLinesInDoc = useMemo(() => {
    if (!selectedDocument || !selectedDocument.lines) return [];
    return selectedDocument.lines.filter(l => (l.unallocated_qty || 0) > 0);
  }, [selectedDocument]);

  const allocatedLinesInDoc = useMemo(() => {
    if (!selectedDocument || !selectedDocument.lines) return [];
    return selectedDocument.lines.filter(l => (l.allocated_qty || 0) > 0);
  }, [selectedDocument]);

  const handleDocSort = (field) => {
    const nextDir = docSortField === field ? (docSortDirection === 'asc' ? 'desc' : 'asc') : 'desc';
    setDocSortField(field);
    setDocSortDirection(nextDir);
    setPage(1);
    fetchProcurementDocuments(1, activeFilterTab, supplierFilter, searchQuery, limit, field, nextDir);
  };

  const renderDocSortIcon = (field) => {
    if (docSortField !== field) {
      return <ArrowUpDown size={12} style={{ marginLeft: '4px', opacity: 0.35, verticalAlign: 'middle' }} />;
    }
    return docSortDirection === 'asc'
      ? <ArrowUp size={12} style={{ marginLeft: '4px', color: 'var(--text-info, #3b82f6)', verticalAlign: 'middle' }} />
      : <ArrowDown size={12} style={{ marginLeft: '4px', color: 'var(--text-info, #3b82f6)', verticalAlign: 'middle' }} />;
  };

  const sortedProcurementDocs = useMemo(() => {
    const list = [...procurementDocs];
    list.sort((a, b) => {
      let valA = a[docSortField];
      let valB = b[docSortField];

      if (docSortField === 'document_no') {
        valA = (a.document_no || '').toLowerCase();
        valB = (b.document_no || '').toLowerCase();
      } else if (docSortField === 'doc_type') {
        valA = (a.doc_type || '').toLowerCase();
        valB = (b.doc_type || '').toLowerCase();
      } else if (docSortField === 'date') {
        valA = a.transaction_date ? new Date(a.transaction_date).getTime() : 0;
        valB = b.transaction_date ? new Date(b.transaction_date).getTime() : 0;
      } else if (docSortField === 'supplier') {
        valA = (a.vendor_name || '').toLowerCase();
        valB = (b.vendor_name || '').toLowerCase();
      } else if (docSortField === 'reference') {
        valA = (a.reference || a.customer_name || '').toLowerCase();
        valB = (b.reference || b.customer_name || '').toLowerCase();
      } else if (docSortField === 'items_qty') {
        valA = Number(a.total_qty || 0);
        valB = Number(b.total_qty || 0);
      } else if (docSortField === 'total_value') {
        valA = Number(a.total_value || 0);
        valB = Number(b.total_value || 0);
      } else if (docSortField === 'status') {
        const order = { 'NEEDS_ALLOCATION': 0, 'PARTIAL': 1, 'FULLY_ALLOCATED': 2 };
        valA = a.is_internal ? 3 : (a.is_archived ? 4 : (a.is_open_issue || a.is_flagged_issue ? -1 : (order[a.allocation_status] ?? 5)));
        valB = b.is_internal ? 3 : (b.is_archived ? 4 : (b.is_open_issue || b.is_flagged_issue ? -1 : (order[b.allocation_status] ?? 5)));
      }

      if (typeof valA === 'number' && typeof valB === 'number') {
        return docSortDirection === 'asc' ? valA - valB : valB - valA;
      }
      if (valA < valB) return docSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return docSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [procurementDocs, docSortField, docSortDirection]);

  const handleLineSort = (field) => {
    if (lineSortField === field) {
      setLineSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setLineSortField(field);
      setLineSortDirection('asc');
    }
  };

  const renderLineSortIcon = (field) => {
    if (lineSortField !== field) {
      return <ArrowUpDown size={12} style={{ marginLeft: '4px', opacity: 0.35, verticalAlign: 'middle' }} />;
    }
    return lineSortDirection === 'asc'
      ? <ArrowUp size={12} style={{ marginLeft: '4px', color: 'var(--text-info, #3b82f6)', verticalAlign: 'middle' }} />
      : <ArrowDown size={12} style={{ marginLeft: '4px', color: 'var(--text-info, #3b82f6)', verticalAlign: 'middle' }} />;
  };

  // Flatten all orders across all projects for direct search
  const allFlatOrders = useMemo(() => {
    const list = [];
    Object.values(projects || {}).forEach(p => {
      (p.orders || []).forEach(o => {
        list.push({
          ...o,
          order_id: String(o.id || o.dbId || ''),
          project_id: p.id ? String(p.id) : (p.key || ''),
          project_key: p.key || (p.id ? String(p.id) : ''),
          project_name: p.name || 'Direct Project',
          client: p.client || o.clientCompany || o.clientContact || 'Client',
          quote_name: o.quoteName || o.quote_name || o.poNumber || `Order #${o.id || o.dbId}`
        });
      });
    });
    return list;
  }, [projects]);

  // Cross-project direct order search matches for procurement allocation
  const crossProjectOrderMatches = useMemo(() => {
    if (!allocSearch.trim()) return [];
    const q = allocSearch.toLowerCase().trim();
    return allFlatOrders.filter(o => 
      (o.quote_name || '').toLowerCase().includes(q) ||
      (o.poNumber || '').toLowerCase().includes(q) ||
      String(o.order_id || '').toLowerCase().includes(q) ||
      (o.project_name || '').toLowerCase().includes(q) ||
      (o.client || '').toLowerCase().includes(q)
    ).slice(0, 15);
  }, [allFlatOrders, allocSearch]);

  // Cross-project direct order search matches for procurement batch allocation
  const crossProjectBatchOrderMatches = useMemo(() => {
    if (!batchSearch.trim()) return [];
    const q = batchSearch.toLowerCase().trim();
    return allFlatOrders.filter(o => 
      (o.quote_name || '').toLowerCase().includes(q) ||
      (o.poNumber || '').toLowerCase().includes(q) ||
      String(o.order_id || '').toLowerCase().includes(q) ||
      (o.project_name || '').toLowerCase().includes(q) ||
      (o.client || '').toLowerCase().includes(q)
    ).slice(0, 15);
  }, [allFlatOrders, batchSearch]);

  const sortedDocumentLines = useMemo(() => {
    if (!selectedDocument || !selectedDocument.lines) return [];
    const list = [...selectedDocument.lines];
    list.sort((a, b) => {
      let valA = a[lineSortField];
      let valB = b[lineSortField];

      if (lineSortField === 'item_code') {
        valA = (a.item_code || '').toLowerCase();
        valB = (b.item_code || '').toLowerCase();
      } else if (lineSortField === 'unit_cost') {
        valA = Number(a.unit_cost || 0);
        valB = Number(b.unit_cost || 0);
      } else if (lineSortField === 'ordered_qty') {
        valA = Number(a.total_qty || 0);
        valB = Number(b.total_qty || 0);
      } else if (lineSortField === 'allocated_qty') {
        valA = Number(a.allocated_qty || 0);
        valB = Number(b.allocated_qty || 0);
      } else if (lineSortField === 'unallocated_qty') {
        valA = Number(a.unallocated_qty || 0);
        valB = Number(b.unallocated_qty || 0);
      } else if (lineSortField === 'status') {
        valA = (a.allocation_status || '').toLowerCase();
        valB = (b.allocation_status || '').toLowerCase();
      }

      if (typeof valA === 'number' && typeof valB === 'number') {
        return lineSortDirection === 'asc' ? valA - valB : valB - valA;
      }
      if (valA < valB) return lineSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return lineSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [selectedDocument, lineSortField, lineSortDirection]);

  return (
    <div className="animation-fade-in" style={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 85px)', padding: '0 4px' }}>
      
      {/* Toast Notification Banner */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
          border: '1px solid rgba(59, 130, 246, 0.4)',
          color: '#f8fafc',
          padding: '12px 20px',
          borderRadius: '10px',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: '13px',
          fontWeight: 600
        }}>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER SECTION */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '20px', 
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span style={{ 
              background: '#f1f5f9', 
              color: '#475569', 
              fontSize: '10px', 
              fontWeight: 700, 
              letterSpacing: '0.06em', 
              textTransform: 'uppercase', 
              padding: '3px 8px', 
              borderRadius: '4px',
              border: '1px solid #e2e8f0'
            }}>
              {getModuleName('purchasing', 'Purchasing & Receiving')} Suite
            </span>
            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 500 }}>Live Read-Only Feed from Palladium ERP</span>
          </div>
          <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '10px', letterSpacing: '-0.02em' }}>
            <ClipboardList size={20} style={{ color: '#0f172a' }} />
            {selectedDocument ? (
              <span>
                Document Workspace: <span style={{ fontFamily: 'monospace', color: '#0f172a', fontWeight: 700 }}>{selectedDocument.document_no}</span>
              </span>
            ) : (
              'Procurement & Order Allocation Hub'
            )}
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {selectedDocument && (
            <button
              onClick={() => setSelectedDocument(null)}
              style={{ 
                background: '#ffffff',
                border: '1px solid #e2e8f0', 
                color: '#334155',
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: '6px', 
                fontSize: '12px', 
                height: '34px', 
                fontWeight: 600,
                padding: '0 14px',
                borderRadius: '8px',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.background = '#f8fafc'; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.background = '#ffffff'; }}
            >
              <ArrowLeft size={14} /> Back to All Documents
            </button>
          )}

          {!selectedDocument && (
            <>
              <button
                onClick={() => handleOpenManualProcModal('PO')}
                title="Record pre-March 2026 paper POs directly against order line items"
                style={{
                  background: '#ffffff',
                  color: '#334155',
                  border: '1px solid #e2e8f0',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  height: '34px',
                  fontWeight: 600,
                  padding: '0 14px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.background = '#f8fafc'; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.background = '#ffffff'; }}
              >
                <ClipboardList size={14} style={{ color: '#0284c7' }} /> Record Paper PO
              </button>

              <button
                onClick={() => handleOpenManualProcModal('GRN')}
                title="Record pre-March 2026 paper GRNs directly against order line items"
                style={{
                  background: '#ffffff',
                  color: '#334155',
                  border: '1px solid #e2e8f0',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  height: '34px',
                  fontWeight: 600,
                  padding: '0 14px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.background = '#f8fafc'; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.background = '#ffffff'; }}
              >
                <Package size={14} style={{ color: '#059669' }} /> Record Paper GRN
              </button>

              <button
                onClick={handleOpenBulkWizard}
                title="Auto-match and bulk allocate unallocated POs to projects with review"
                style={{
                  background: '#0f172a',
                  color: '#ffffff',
                  border: '1px solid #0f172a',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  height: '34px',
                  fontWeight: 600,
                  padding: '0 14px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#1e293b'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = '#0f172a'; }}
              >
                <Sparkles size={14} /> Smart Bulk Allocate POs
              </button>
            </>
          )}

          <button
            onClick={handleTriggerMasterSync}
            disabled={isSyncingPalladium}
            title="Unified Sync from Palladium ERP and Master Google Sheet"
            style={{ 
              border: '1px solid #e2e8f0', 
              color: '#0f172a', 
              background: '#f8fafc', 
              display: 'inline-flex', 
              alignItems: 'center', 
              gap: '6px', 
              fontSize: '12px', 
              height: '34px',
              fontWeight: 600,
              padding: '0 14px',
              borderRadius: '8px',
              cursor: isSyncingPalladium ? 'wait' : 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => { if (!isSyncingPalladium) { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.background = '#ffffff'; } }}
            onMouseLeave={(e) => { if (!isSyncingPalladium) { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.background = '#f8fafc'; } }}
          >
            <RefreshCw size={13} className={isSyncingPalladium ? 'animate-spin' : ''} style={{ color: '#059669' }} />
            {isSyncingPalladium ? 'Syncing...' : 'Sync Palladium'}
          </button>
        </div>
      </div>

      {/* TOP 4 KPI CARDS (Always visible on Document list) */}
      {!selectedDocument && (
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', 
          gap: '14px', 
          marginBottom: '20px' 
        }}>
          {/* CARD 1: NEEDS ALLOCATION */}
          <div 
            onClick={() => setActiveFilterTab('NEEDS_ALLOCATION')}
            style={{ 
              padding: '16px 20px', 
              borderRadius: '10px',
              border: activeFilterTab === 'NEEDS_ALLOCATION' ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
              background: '#ffffff',
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
              transition: 'all 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: '#b45309', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Needs Allocation
              </span>
              <span style={{ background: '#fef3c7', color: '#92400e', fontSize: '9.5px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Action
              </span>
            </div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', marginTop: '6px', lineHeight: 1.1, fontFamily: 'monospace' }}>
              {procurementSummary.unallocated_count.toLocaleString()} <span style={{ fontSize: '12px', fontWeight: 500, fontFamily: 'inherit', color: '#64748b' }}>docs</span>
            </div>
            <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '4px' }}>
              {procurementSummary.total_unallocated_units.toLocaleString()} unallocated items
            </div>
          </div>

          {/* CARD 2: PARTIALLY ALLOCATED */}
          <div 
            onClick={() => setActiveFilterTab('PARTIAL')}
            style={{ 
              padding: '16px 20px', 
              borderRadius: '10px',
              border: activeFilterTab === 'PARTIAL' ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
              background: '#ffffff',
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
              transition: 'all 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: '#0284c7', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Partially Allocated
              </span>
              <Clock size={13} color="#0284c7" />
            </div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', marginTop: '6px', lineHeight: 1.1, fontFamily: 'monospace' }}>
              {procurementSummary.partially_allocated_count.toLocaleString()} <span style={{ fontSize: '12px', fontWeight: 500, fontFamily: 'inherit', color: '#64748b' }}>docs</span>
            </div>
            <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '4px' }}>
              Split or in-progress items
            </div>
          </div>

          {/* CARD 3: FULLY ALLOCATED */}
          <div 
            onClick={() => setActiveFilterTab('FULLY_ALLOCATED')}
            style={{ 
              padding: '16px 20px', 
              borderRadius: '10px',
              border: activeFilterTab === 'FULLY_ALLOCATED' ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
              background: '#ffffff',
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
              transition: 'all 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: '#059669', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Fully Allocated
              </span>
              <CheckCircle2 size={13} color="#059669" />
            </div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', marginTop: '6px', lineHeight: 1.1, fontFamily: 'monospace' }}>
              {procurementSummary.fully_allocated_count.toLocaleString()} <span style={{ fontSize: '12px', fontWeight: 500, fontFamily: 'inherit', color: '#64748b' }}>docs</span>
            </div>
            <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '4px' }}>
              100% matched to project orders
            </div>
          </div>

          {/* CARD 4: TOTAL VOLUME */}
          <div 
            onClick={() => setActiveFilterTab('ALL')}
            style={{ 
              padding: '16px 20px', 
              borderRadius: '10px',
              border: activeFilterTab === 'ALL' ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
              background: '#ffffff',
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
              transition: 'all 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Total ERP Documents
              </span>
              <Box size={13} color="#64748b" />
            </div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', marginTop: '6px', lineHeight: 1.1, fontFamily: 'monospace' }}>
              {procurementSummary.total_documents.toLocaleString()} <span style={{ fontSize: '12px', fontWeight: 500, fontFamily: 'inherit', color: '#64748b' }}>docs</span>
            </div>
            <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '4px' }}>
              {procurementSummary.total_lines.toLocaleString()} total line items
            </div>
          </div>
        </div>
      )}
      {/* ============================================================ */}
      {/* VIEW A: INDIVIDUAL DOCUMENT WORKSPACE (Opened Document View) */}
      {/* ============================================================ */}
      {selectedDocument ? (
        <PurchasingDocumentWorkspace
          DualCurrencyValue={DualCurrencyValue}
          expandedLineId={expandedLineId}
          handleArchiveDocument={handleArchiveDocument}
          handleBulkUnallocateSelected={handleBulkUnallocateSelected}
          handleLineSort={handleLineSort}
          handleMarkInternal={handleMarkInternal}
          handleOpenAllocModal={handleOpenAllocModal}
          handleOpenBatchModal={handleOpenBatchModal}
          handleSelectAllUnallocated={handleSelectAllUnallocated}
          handleToggleSelectAll={handleToggleSelectAll}
          handleToggleSelectLine={handleToggleSelectLine}
          handleUnallocate={handleUnallocate}
          handleUnallocateEntireDocument={handleUnallocateEntireDocument}
          handleUnallocateLine={handleUnallocateLine}
          handleUnmarkSpecial={handleUnmarkSpecial}
          renderLineSortIcon={renderLineSortIcon}
          selectedDocument={selectedDocument}
          selectedLineIds={selectedLineIds}
          setExpandedLineId={setExpandedLineId}
          setSelectedLineIds={setSelectedLineIds}
          sortedDocumentLines={sortedDocumentLines}
          tableDensity={tableDensity}
          unallocatedLinesInDoc={unallocatedLinesInDoc}
        />
        ) : (
        <PurchasingDocumentsLedger
          DualCurrencyValue={DualCurrencyValue}
          PURCHASING_TABLE_COLUMNS={PURCHASING_TABLE_COLUMNS}
          activeFilterTab={activeFilterTab}
          fetchProcurementDocuments={fetchProcurementDocuments}
          getPaginationPages={getPaginationPages}
          getZarEquivalent={getZarEquivalent}
          handleArchiveDocument={handleArchiveDocument}
          handleChangeDensity={handleChangeDensity}
          handleDeleteManualDocument={handleDeleteManualDocument}
          handleDocSort={handleDocSort}
          handleMarkInternal={handleMarkInternal}
          handleOpenIssueModal={handleOpenIssueModal}
          handleResolveIssue={handleResolveIssue}
          handleToggleColumn={handleToggleColumn}
          handleUnmarkSpecial={handleUnmarkSpecial}
          isLoadingProcurement={isLoadingProcurement}
          jumpPageInput={jumpPageInput}
          limit={limit}
          page={page}
          procurementDocs={procurementDocs}
          procurementSummary={procurementSummary}
          renderDocSortIcon={renderDocSortIcon}
          searchQuery={searchQuery}
          setActiveFilterTab={setActiveFilterTab}
          setJumpPageInput={setJumpPageInput}
          setLimit={setLimit}
          setPage={setPage}
          setSearchQuery={setSearchQuery}
          setSelectedDocument={setSelectedDocument}
          setSupplierFilter={setSupplierFilter}
          sortedProcurementDocs={sortedProcurementDocs}
          supplierFilter={supplierFilter}
          tableDensity={tableDensity}
          totalCount={totalCount}
          totalPages={totalPages}
          uniqueSuppliers={uniqueSuppliers}
          visibleColumns={visibleColumns}
        />
      )}

      {/* ============================================================ */}
      {/* BATCH ALLOCATION MODAL (Multiple Items at Once)              */}
      {/* ============================================================ */}
      {batchModalOpen && selectedDocument && (
        <PurchasingBatchAllocModal
          DualCurrencyValue={DualCurrencyValue}
          batchEta={batchEta}
          batchFile={batchFile}
          batchLineMappings={batchLineMappings}
          batchNotes={batchNotes}
          batchOrderId={batchOrderId}
          batchProjectId={batchProjectId}
          batchSearch={batchSearch}
          crossProjectBatchOrderMatches={crossProjectBatchOrderMatches}
          filteredBatchProjects={filteredBatchProjects}
          handleSubmitBatchAllocation={handleSubmitBatchAllocation}
          isSavingBatchAlloc={isSavingBatchAlloc}
          matchSkuToOrderItem={matchSkuToOrderItem}
          projects={projects}
          selectedDocument={selectedDocument}
          selectedLineIds={selectedLineIds}
          setBatchEta={setBatchEta}
          setBatchFile={setBatchFile}
          setBatchLineMappings={setBatchLineMappings}
          setBatchModalOpen={setBatchModalOpen}
          setBatchNotes={setBatchNotes}
          setBatchOrderId={setBatchOrderId}
          setBatchProjectId={setBatchProjectId}
          setBatchSearch={setBatchSearch}
          targetOrderItems={targetOrderItems}
        />
      )}

      {/* ============================================================ */}
      {/* SINGLE ITEM ALLOCATION MODAL                                 */}
      {/* ============================================================ */}
      {allocModalOpen && allocTargetItem && (
        <PurchasingSingleAllocModal
          DualCurrencyValue={DualCurrencyValue}
          allFlatOrders={allFlatOrders}
          allocEta={allocEta}
          allocFile={allocFile}
          allocNotes={allocNotes}
          allocQty={allocQty}
          allocSearch={allocSearch}
          allocTargetItem={allocTargetItem}
          candidateOrders={candidateOrders}
          crossProjectOrderMatches={crossProjectOrderMatches}
          fetchProcurementCandidates={fetchProcurementCandidates}
          filteredManualProjects={filteredManualProjects}
          handleOpenIssueModal={handleOpenIssueModal}
          handleSelectCandidate={handleSelectCandidate}
          handleSubmitSingleAllocation={handleSubmitSingleAllocation}
          isLoadingCandidates={isLoadingCandidates}
          isSavingAlloc={isSavingAlloc}
          manualOrderId={manualOrderId}
          manualProjectId={manualProjectId}
          projects={projects}
          selectedCandidateKey={selectedCandidateKey}
          selectedDocument={selectedDocument}
          setAllocEta={setAllocEta}
          setAllocFile={setAllocFile}
          setAllocModalOpen={setAllocModalOpen}
          setAllocNotes={setAllocNotes}
          setAllocQty={setAllocQty}
          setAllocSearch={setAllocSearch}
          setManualOrderId={setManualOrderId}
          setManualProjectId={setManualProjectId}
          setSelectedCandidateKey={setSelectedCandidateKey}
          setShowFulfilledCandidates={setShowFulfilledCandidates}
          showFulfilledCandidates={showFulfilledCandidates}
        />
      )}

      {/* NO DOCUMENT ATTACHED REMINDER MODAL */}
      {(showNoDocPrompt || showBatchNoDocPrompt) && (
        <PurchasingNoDocModal
          allocFile={allocFile}
          allocTargetItem={allocTargetItem}
          batchFile={batchFile}
          handleSubmitBatchAllocation={handleSubmitBatchAllocation}
          handleSubmitSingleAllocation={handleSubmitSingleAllocation}
          selectedDocument={selectedDocument}
          setAllocFile={setAllocFile}
          setBatchFile={setBatchFile}
          setShowBatchNoDocPrompt={setShowBatchNoDocPrompt}
          setShowNoDocPrompt={setShowNoDocPrompt}
          showBatchNoDocPrompt={showBatchNoDocPrompt}
          showNoDocPrompt={showNoDocPrompt}
        />
      )}

      {/* FLAG / MANAGE ISSUE MODAL */}
      {issueModalOpen && issueTargetItem && (
        <PurchasingIssueModal
          handleArchiveDocument={handleArchiveDocument}
          handleMarkInternal={handleMarkInternal}
          handleResolveIssue={handleResolveIssue}
          handleSubmitIssue={handleSubmitIssue}
          isSavingIssue={isSavingIssue}
          issueNotes={issueNotes}
          issueReason={issueReason}
          issueTargetItem={issueTargetItem}
          setIssueModalOpen={setIssueModalOpen}
          setIssueNotes={setIssueNotes}
          setIssueReason={setIssueReason}
        />
      )}

      {/* ============================================================ */}
      {/* SMART BULK PO ALLOCATION WIZARD MODAL (OPTION A)              */}
      {/* ============================================================ */}
      {isBulkWizardOpen && (
        <PurchasingSmartBulkModal
          DualCurrencyValue={DualCurrencyValue}
          handleExecuteBulkWizard={handleExecuteBulkWizard}
          handleToggleWizardSelect={handleToggleWizardSelect}
          handleWizardRowChange={handleWizardRowChange}
          handleWizardSort={handleWizardSort}
          isLoadingWizard={isLoadingWizard}
          isSubmittingWizard={isSubmittingWizard}
          renderWizardSortIcon={renderWizardSortIcon}
          setIsBulkWizardOpen={setIsBulkWizardOpen}
          setWizardExpandedDocNos={setWizardExpandedDocNos}
          setWizardFilterTab={setWizardFilterTab}
          setWizardSearchQuery={setWizardSearchQuery}
          setWizardSelectedDocNos={setWizardSelectedDocNos}
          wizardAvailableProjects={wizardAvailableProjects}
          wizardData={wizardData}
          wizardExpandedDocNos={wizardExpandedDocNos}
          wizardFilterTab={wizardFilterTab}
          wizardRowOverrides={wizardRowOverrides}
          wizardSearchQuery={wizardSearchQuery}
          wizardSelectedDocNos={wizardSelectedDocNos}
          wizardSortDirection={wizardSortDirection}
          wizardSortField={wizardSortField}
          wizardSubmitProgress={wizardSubmitProgress}
        />
      )}

      {/* ============================================================ */}
      {/* MODAL: MANUAL / PAPER BATCH PO & GRN RECORDING               */}
      {/* ============================================================ */}
      {manualProcurementModalOpen && (
        <PurchasingManualBatchModal
          handleApplyGlobalDocDate={handleApplyGlobalDocDate}
          handleApplyGlobalDocRef={handleApplyGlobalDocRef}
          handleApplyGlobalSupplier={handleApplyGlobalSupplier}
          handleFillAllRemaining={handleFillAllRemaining}
          handleSelectManualOrder={handleSelectManualOrder}
          handleSubmitManualBatchProcurement={handleSubmitManualBatchProcurement}
          isLoadingOrderItems={isLoadingOrderItems}
          isSavingManualBatch={isSavingManualBatch}
          manualBatchDate={manualBatchDate}
          manualBatchDocRef={manualBatchDocRef}
          manualBatchOrderKey={manualBatchOrderKey}
          manualBatchProjectKey={manualBatchProjectKey}
          manualBatchRows={manualBatchRows}
          manualBatchSupplier={manualBatchSupplier}
          manualProcDocType={manualProcDocType}
          projects={projects}
          setManualBatchOrderKey={setManualBatchOrderKey}
          setManualBatchProjectKey={setManualBatchProjectKey}
          setManualBatchRows={setManualBatchRows}
          setManualProcDocType={setManualProcDocType}
          setManualProcurementModalOpen={setManualProcurementModalOpen}
        />
      )}

    </div>
  );
}
