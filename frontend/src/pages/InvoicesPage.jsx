import InvoiceDocumentWorkspace from '../components/invoicing/InvoiceDocumentWorkspace';
import InvoiceDocumentsLedger from '../components/invoicing/InvoiceDocumentsLedger';
import InvoiceBatchAllocModal from '../components/invoicing/InvoiceBatchAllocModal';
import InvoiceSingleAllocModal from '../components/invoicing/InvoiceSingleAllocModal';
import InvoiceNoDocModal from '../components/invoicing/InvoiceNoDocModal';
import InvoiceIssueModal from '../components/invoicing/InvoiceIssueModal';
import InvoiceManualBatchModal from '../components/invoicing/InvoiceManualBatchModal';
import SearchableFilterDropdown from '../components/common/SearchableFilterDropdown';
import { roundCents, formatNum2, formatZAR } from '../utils/currency';
import ClientPeekCard from '../components/common/ClientPeekCard';
import TableViewOptions from '../components/common/TableViewOptions';
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useLocation } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { API_BASE } from '../api_config';
import MobileInvoicesViewer from '../components/mobile/MobileInvoicesViewer';
import { 
  FileText, Search, RefreshCw, AlertTriangle, Check, Layers, ExternalLink, Filter, 
  ArrowLeft, ArrowRight, ShieldCheck, ChevronDown, ChevronRight, ChevronLeft, ChevronsLeft, ChevronsRight, X, Sparkles, Box, 
  CheckCircle2, Clock, Trash2, Package, CheckSquare, Square, DollarSign, Receipt,
  ArrowUpDown, ArrowUp, ArrowDown
} from 'lucide-react';

const PREFIX_REGEX = /^(?:LED:|1A-|PC-|ATZ-)\s*/i;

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

export default function InvoicesPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { projects, getModuleName, refreshProjects } = useStore();
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Toast notifications
  const [toastMessage, setToastMessage] = useState(null);
  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  };

  // -------------------------------------------------------------
  // PALLADIUM INVOICING STATE
  // -------------------------------------------------------------
  const [invoicingSummary, setInvoicingSummary] = useState({
    unallocated_count: 0,
    partially_allocated_count: 0,
    fully_allocated_count: 0,
    total_documents: 0,
    total_lines: 0,
    total_invoiced_value: 0.0
  });

  // Selected Document for Deep Workspace View (null = show all documents list)
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [isLoadingDocumentDetails, setIsLoadingDocumentDetails] = useState(false);

  // Multi-selection checkboxes in Document Workspace
  const [selectedLineIds, setSelectedLineIds] = useState(new Set());

  const [invoicingDocs, setInvoicingDocs] = useState([]);
  const [docSortField, setDocSortField] = useState('date');
  const [docSortDirection, setDocSortDirection] = useState('desc');
  const [lineSortField, setLineSortField] = useState('item_code');
  const [lineSortDirection, setLineSortDirection] = useState('asc');
  const [isLoadingInvoicing, setIsLoadingInvoicing] = useState(false);
  const [activeFilterTab, setActiveFilterTab] = useState('NEEDS_ALLOCATION'); // 'NEEDS_ALLOCATION' | 'PARTIAL' | 'FULLY_ALLOCATED' | 'IN' | 'CN' | 'ALL'
  const [customerFilter, setCustomerFilter] = useState('All Clients');
  // Table View Options (Density & Column Toggles)
  const [tableDensity, setTableDensity] = useState(() => {
    return localStorage.getItem('invoices_table_density') || 'comfortable';
  });
  const [visibleColumns, setVisibleColumns] = useState(() => {
    try {
      const saved = localStorage.getItem('invoices_visible_columns');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const handleToggleColumn = (colId, isVisible) => {
    setVisibleColumns(prev => {
      const updated = { ...prev, [colId]: isVisible };
      localStorage.setItem('invoices_visible_columns', JSON.stringify(updated));
      return updated;
    });
  };

  const handleChangeDensity = (newDensity) => {
    setTableDensity(newDensity);
    localStorage.setItem('invoices_table_density', newDensity);
  };

  const INVOICES_TABLE_COLUMNS = useMemo(() => [
    { id: 'document_no', label: 'Document #', locked: true },
    { id: 'doc_type', label: 'Type' },
    { id: 'date', label: 'Date' },
    { id: 'client', label: 'Client Name' },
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
  const [selectedCandidateKey, setSelectedCandidateKey] = useState(null);
  const [manualProjectId, setManualProjectId] = useState('');
  const [manualOrderId, setManualOrderId] = useState('');
  const [allocSearch, setAllocSearch] = useState('');
  const [allocQty, setAllocQty] = useState(1);
  const [allocNotes, setAllocNotes] = useState('');
  const [allocFile, setAllocFile] = useState(null);
  const [showNoDocPrompt, setShowNoDocPrompt] = useState(false);
  const [isSavingAlloc, setIsSavingAlloc] = useState(false);
  const [allocCreditIntent, setAllocCreditIntent] = useState('WILL_NOT_REINVOICE');

  // Batch Allocation Modal State
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchProjectId, setBatchProjectId] = useState('');
  const [batchOrderId, setBatchOrderId] = useState('');
  const [batchSearch, setBatchSearch] = useState('');
  const [batchNotes, setBatchNotes] = useState('');
  const [batchFile, setBatchFile] = useState(null);
  const [showBatchNoDocPrompt, setShowBatchNoDocPrompt] = useState(false);
  const [isSavingBatchAlloc, setIsSavingBatchAlloc] = useState(false);
  const [batchCreditIntent, setBatchCreditIntent] = useState('WILL_NOT_REINVOICE');
  const [batchLineMappings, setBatchLineMappings] = useState({}); // { [line_id]: { type: 'item'|'service'|'ignore', orderItemId?: string } }

  // Filtered Candidates in Single Alloc Modal
  const filteredCandidateOrders = useMemo(() => {
    if (!allocSearch.trim()) return candidateOrders;
    const q = allocSearch.toLowerCase().trim();
    return candidateOrders.filter(c => 
      (c.project_name || '').toLowerCase().includes(q) ||
      (c.order_title || '').toLowerCase().includes(q) ||
      (c.client || '').toLowerCase().includes(q) ||
      (c.fitting_code || '').toLowerCase().includes(q)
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
  // MANUAL / PAPER INVOICE RECORDING STATE (Legacy Reconciliation)
  // -------------------------------------------------------------
  const [manualInvoiceModalOpen, setManualInvoiceModalOpen] = useState(false);
  const [manualBatchProjectKey, setManualBatchProjectKey] = useState('');
  const [manualBatchOrderKey, setManualBatchOrderKey] = useState('');
  const [manualBatchInvoiceDate, setManualBatchInvoiceDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [manualBatchInvoiceRef, setManualBatchInvoiceRef] = useState('');
  const [manualBatchRows, setManualBatchRows] = useState([]); // [{ order_item_id, sku, description, required_qty, already_invoiced, unit_price, invoice_no, qty_invoiced, invoice_date }]
  const [isLoadingOrderItems, setIsLoadingOrderItems] = useState(false);
  const [isSavingManualBatch, setIsSavingManualBatch] = useState(false);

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
      const res = await fetch(`${API_BASE}/api/invoicing/summary`);
      if (res.ok) {
        const data = await res.json();
        setInvoicingSummary(data);
      }
    } catch (_) {}
  };

  const fetchInvoicingDocuments = async (
    newPage = page, 
    newTab = activeFilterTab, 
    newCustomer = customerFilter, 
    newQ = searchQuery,
    newLimit = limit
  ) => {
    setIsLoadingInvoicing(true);
    try {
      let tabParam = 'all';
      if (newTab === 'NEEDS_ALLOCATION') tabParam = 'needs_allocation';
      else if (newTab === 'PARTIAL') tabParam = 'partially_allocated';
      else if (newTab === 'FULLY_ALLOCATED') tabParam = 'fully_allocated';
      else if (newTab === 'ISSUES') tabParam = 'issues';
      else if (newTab === 'IN') tabParam = 'in';
      else if (newTab === 'CN') tabParam = 'cn';

      const params = new URLSearchParams({
        tab: tabParam,
        page: newPage.toString(),
        page_size: newLimit.toString()
      });

      if (newCustomer && newCustomer !== 'All Clients') {
        params.append('customer_filter', newCustomer);
      }
      if (newQ && newQ.trim()) {
        params.append('search', newQ.trim());
      }

      const res = await fetch(`${API_BASE}/api/invoicing/documents?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setInvoicingDocs(data.documents || []);
        setTotalCount(data.total_documents || 0);
        setTotalPages(data.total_pages || 1);
        setPage(data.page || 1);
      }
    } catch (err) {
      console.error('Failed to fetch invoicing documents:', err);
    } finally {
      setIsLoadingInvoicing(false);
    }
  };

  // Fetch full details of an individual document when opened
  const fetchSingleDocumentDetails = async (docNo) => {
    setIsLoadingDocumentDetails(true);
    try {
      const res = await fetch(`${API_BASE}/api/invoicing/document/${encodeURIComponent(docNo)}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedDocument(data);
        setSelectedLineIds(new Set());
      }
    } catch (err) {
      console.error('Failed to fetch invoice details:', err);
    } finally {
      setIsLoadingDocumentDetails(false);
    }
  };

  // -------------------------------------------------------------
  // SYNC FROM PALLADIUM
  // -------------------------------------------------------------
  const handleTriggerSync = async () => {
    setIsSyncingPalladium(true);
    try {
      const res = await fetch(`${API_BASE}/api/invoicing/sync`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        triggerToast(`🎉 Sync complete: ${data.invoice_lines_synced} invoice lines read in ${data.duration_seconds}s!`);
        fetchSummary();
        fetchInvoicingDocuments(page, activeFilterTab, customerFilter, searchQuery, limit);
        if (selectedDocument) {
          fetchSingleDocumentDetails(selectedDocument.document_no);
        }
      } else {
        alert('Sync notice: Could not complete synchronization.');
      }
    } catch (e) {
      alert(`Sync error: ${e.message}`);
    } finally {
      setIsSyncingPalladium(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  // Deep-link support from Orders Module ("View in Invoicing")
  useEffect(() => {
    const filterOrderId = location.state?.filterOrderId;
    if (!filterOrderId) return;

    let resolvedQuery = String(filterOrderId);
    for (const p of Object.values(projects || {})) {
      const found = (p.orders || []).find(
        o => String(o.id) === String(filterOrderId) || String(o.dbId) === String(filterOrderId) || String(o.poNumber) === String(filterOrderId)
      );
      if (found) {
        resolvedQuery = found.poNumber || found.quoteName || found.quote_name || p.name || String(filterOrderId);
        break;
      }
    }

    setActiveFilterTab('ALL');
    setSearchQuery(resolvedQuery);
    setPage(1);
    window.history.replaceState({}, document.title);
  }, [location.state?.filterOrderId, projects]);

  // Debounced Search & Tab Change Effect
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchInvoicingDocuments(1, activeFilterTab, customerFilter, searchQuery, limit);
    }, 250);
    return () => clearTimeout(timer);
  }, [activeFilterTab, customerFilter, searchQuery]);

  // Filter change handlers
  const handleTabChange = (newTab) => {
    setActiveFilterTab(newTab);
    setPage(1);
  };

  const handleCustomerChange = (newCust) => {
    setCustomerFilter(newCust);
    setPage(1);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchInvoicingDocuments(1, activeFilterTab, customerFilter, searchQuery, limit);
  };

  // Distinct clients list for filtering (all ERP clients + current page)
  const uniqueCustomers = useMemo(() => {
    const custs = new Set(invoicingSummary?.all_customers || []);
    invoicingDocs.forEach(d => {
      if (d.customer_name) custs.add(d.customer_name);
    });
    return Array.from(custs).sort();
  }, [invoicingDocs, invoicingSummary?.all_customers]);

  // -------------------------------------------------------------
  // ALLOCATION ACTIONS
  // -------------------------------------------------------------
  const handleOpenAllocModal = async (line) => {
    const unalloc = Number(line.unallocated_qty || 0);
    setAllocTargetItem(line);
    setAllocQty(unalloc > 0 ? unalloc : 1);
    setAllocNotes('');
    setAllocFile(null);
    setShowNoDocPrompt(false);
    setAllocCreditIntent('WILL_NOT_REINVOICE');

    const cleanSku = (line.item_code || '').trim().toUpperCase();
    const docRef = (selectedDocument?.reference || '').trim().toLowerCase();
    const custName = (selectedDocument?.customer_name || '').trim().toLowerCase();

    setShowFulfilledCandidates(false);
    setAllocSearch('');
    await fetchInvoicingCandidates(line, false, docRef, custName);
    setAllocModalOpen(true);
  };

  const fetchInvoicingCandidates = async (line, includeFulfilled = false, docRefParam = null, custNameParam = null) => {
    if (!line?.item_code) return;
    setIsLoadingCandidates(true);

    const cleanSku = (line.item_code || '').trim().toUpperCase();
    const docRef = (docRefParam !== null ? docRefParam : (selectedDocument?.reference || '')).trim().toLowerCase();
    const custName = (custNameParam !== null ? custNameParam : (selectedDocument?.customer_name || '')).trim().toLowerCase();

    // 1. Try Backend Candidates API first
    try {
      const res = await fetch(`${API_BASE}/api/invoicing/candidate-orders?sku=${encodeURIComponent(line.item_code)}&include_fulfilled=${includeFulfilled}`);
      if (res.ok) {
        const data = await res.json();
        if (data.candidates && (data.candidates.length > 0 || !includeFulfilled)) {
          const backendCandidates = (data.candidates || []).map((cand, idx) => ({
            ...cand,
            candidate_key: String(cand.order_item_id || cand.id || idx),
            order_title: cand.order_title || cand.quote_name || cand.po_number || `Order #${cand.order_id}`,
            client: cand.client || cand.customer_name || custName || 'Client',
            match_type: cand.match_type || (cand.is_direct_sku_match ? 'Exact SKU Match' : 'Project Match'),
            is_direct_sku_match: cand.is_direct_sku_match !== false
          }));
          setCandidateOrders(backendCandidates);
          if (backendCandidates.length > 0) {
            const firstNeeded = backendCandidates.find(c => c.remaining_needed > 0) || backendCandidates[0];
            setSelectedCandidateKey(firstNeeded.candidate_key);
            setManualProjectId(firstNeeded.project_id ? String(firstNeeded.project_id) : (firstNeeded.project_key || ''));
            setManualOrderId(firstNeeded.order_id ? String(firstNeeded.order_id) : '');
          } else {
            setSelectedCandidateKey('MANUAL');
          }
          setIsLoadingCandidates(false);
          return;
        }
      }
    } catch (_) {}

    // 2. Fallback: Smart client-side candidate matcher
    const candidates = [];
    Object.values(projects || {}).forEach(p => {
      const pName = (p.name || '').toLowerCase();
      const pClient = (p.client || '').toLowerCase();
      const pKey = (p.key || '').toLowerCase();
      const pIdStr = p.id ? String(p.id) : (p.key || '');
      let projMatchScore = 0;

      if (docRef && pName && (pName.includes(docRef) || docRef.includes(pName))) {
        projMatchScore += 60;
      }
      if (custName && pClient && (pClient.includes(custName) || custName.includes(pClient))) {
        projMatchScore += 40;
      }
      if (custName && pName && (pName.includes(custName) || custName.includes(pName))) {
        projMatchScore += 35;
      }
      const refWords = docRef.split(/[\s,()-_]+/).filter(w => w.length >= 3);
      refWords.forEach(w => {
        if (pName.includes(w) || pClient.includes(w)) projMatchScore += 20;
      });

      (p.orders || []).forEach(o => {
        (o.itemsList || []).forEach((it, idx) => {
          const itemCode = (it.code || '').trim().toUpperCase();
          const oneOneCode = (it.oneOneCode || '').trim().toUpperCase();
          const isDirectSkuMatch = itemCode === cleanSku || oneOneCode === cleanSku;
          const isDescMatch = it.description && cleanSku && it.description.toUpperCase().includes(cleanSku);

          const reqQty = Number(it.qty || it.quantity || 0);
          const invoicedQty = Number(it.invoice_qty || 0);
          const remainingNeeded = Math.max(0, reqQty - invoicedQty);

          if (!includeFulfilled && remainingNeeded <= 0) {
            return;
          }

          if (isDirectSkuMatch || isDescMatch || projMatchScore > 0) {
            let itemScore = projMatchScore;
            if (isDirectSkuMatch) itemScore += 100;
            else if (isDescMatch) itemScore += 20;

            const cKey = String(it.id || `${pIdStr}_${o.id || o.dbId}_${idx}`);
            candidates.push({
              candidate_key: cKey,
              project_id: p.id || null,
              project_name: p.name,
              project_key: p.key || pKey,
              order_id: o.dbId || o.id,
              order_title: o.quoteName || o.quote_name || o.poNumber || `Order #${o.id || o.dbId}`,
              order_po_number: o.poNumber || o.id,
              order_item_id: it.id,
              client: p.client || custName || 'Client',
              match_type: isDirectSkuMatch ? 'Exact SKU Match' : (projMatchScore > 0 ? 'Project & Reference Match' : 'Keyword Match'),
              fitting_code: it.code || it.oneOneCode || line.item_code,
              description: it.description || it.name,
              required_qty: reqQty,
              invoiced_qty: invoicedQty,
              remaining_needed: remainingNeeded,
              is_direct_sku_match: isDirectSkuMatch,
              match_score: itemScore
            });
          }
        });
      });
    });

    candidates.sort((a, b) => (b.remaining_needed > 0 ? 1 : 0) - (a.remaining_needed > 0 ? 1 : 0) || b.match_score - a.match_score);
    setCandidateOrders(candidates);

    if (candidates.length > 0) {
      const firstNeeded = candidates.find(c => c.remaining_needed > 0) || candidates[0];
      setSelectedCandidateKey(firstNeeded.candidate_key);
      setManualProjectId(firstNeeded.project_id ? String(firstNeeded.project_id) : (firstNeeded.project_key || ''));
      setManualOrderId(firstNeeded.order_id ? String(firstNeeded.order_id) : '');
    } else {
      setSelectedCandidateKey('MANUAL');
      setManualProjectId('');
      setManualOrderId('');
    }

    setIsLoadingCandidates(false);
  };

  const handleSelectCandidate = (cand) => {
    if (!cand) return;
    setSelectedCandidateKey(cand.candidate_key);
    setManualProjectId(cand.project_id ? String(cand.project_id) : (cand.project_key || ''));
    setManualOrderId(cand.order_id ? String(cand.order_id) : '');
  };

  const handleSubmitSingleAllocation = async (e, bypassDocPrompt = false) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!allocTargetItem || !selectedDocument) return;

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
      source_doc_no: selectedDocument.document_no,
      doc_date: selectedDocument.transaction_date,
      source_line_id: allocTargetItem.line_id,
      sku: allocTargetItem.item_code,
      allocated_qty: Number(allocQty),
      unit_cost: Number(allocTargetItem.unit_price_excl || 0),
      notes: allocNotes,
      allocated_by_name: 'Staff',
      re_invoice_intent: (selectedDocument?.doc_type === 'CREDIT_NOTE' || String(selectedDocument?.document_no || '').startsWith('CN-') || String(selectedDocument?.document_no || '').startsWith('CR-'))
        ? allocCreditIntent
        : 'WILL_NOT_REINVOICE'
    };

    if (selectedCandidateKey && selectedCandidateKey !== 'MANUAL') {
      const cand = candidateOrders.find(c => String(c.candidate_key) === String(selectedCandidateKey) || String(c.order_item_id) === String(selectedCandidateKey));
      if (cand) {
        payload.project_id = cand.project_id || null;
        payload.project_key = cand.project_key || null;
        payload.project_name = cand.project_name;
        payload.order_id = cand.order_id || null;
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
      payload.project_name = proj?.name || manualProjectId;
      payload.order_id = manualOrderId || null;
      payload.fitting_code = allocTargetItem.item_code;
    }

    setIsSavingAlloc(true);
    try {
      const res = await fetch(`${API_BASE}/api/invoicing/allocate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        const targetOrderId = payload.order_id || manualOrderId;
        if (allocFile && targetOrderId) {
          try {
            const formData = new FormData();
            formData.append('file', allocFile);
            await fetch(`${API_BASE}/api/documents/order/${targetOrderId}/upload-category?category=INVOICE`, {
              method: 'POST',
              body: formData
            });
            triggerToast(`🎉 Allocated & file uploaded to 04 - Invoices & Proof of Payment!`);
          } catch (uploadErr) {
            console.warn("Could not upload attached invoice file to Drive:", uploadErr);
            triggerToast(`🎉 Allocated! (Drive upload note: check file format)`);
          }
        } else {
          triggerToast(`🎉 ${data.message || 'Invoice allocated successfully!'}`);
        }
        setAllocFile(null);
        setAllocModalOpen(false);
        fetchSummary();
        fetchInvoicingDocuments(page, activeFilterTab, customerFilter, searchQuery, limit);
        if (selectedDocument) {
          fetchSingleDocumentDetails(selectedDocument.document_no);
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
        .filter(l => selectedLineIds.has(l.line_id))
        .map(l => (l.item_code || '').trim().toUpperCase())
    );

    const docRef = (selectedDocument.reference || '').trim().toLowerCase();
    const docCust = (selectedDocument.customer_name || '').trim().toLowerCase();
    let bestProjId = '';
    let bestMatchScore = 0;

    Object.values(projects || {}).forEach(p => {
      let score = 0;
      const pName = (p.name || '').toLowerCase();
      const pClient = (p.client || '').toLowerCase();
      const pIdStr = p.id ? String(p.id) : (p.key || '');

      // 1. Direct Reference match (e.g. "Ramenhead (Extra Tracks)" contains "Ramenhead")
      if (docRef && pName && (docRef.includes(pName) || pName.includes(docRef))) {
        score += 60;
      }
      // 2. Direct Client match (e.g. "Ramenhead (Pty) Ltd" matches client "Ramenhead")
      if (docCust && pClient && (docCust.includes(pClient) || pClient.includes(docCust))) {
        score += 45;
      }
      if (docCust && pName && (docCust.includes(pName) || pName.includes(docCust))) {
        score += 40;
      }

      // 3. Keyword token matching
      const refTokens = docRef.split(/[\s,()-_]+/).filter(w => w.length >= 3);
      refTokens.forEach(t => {
        if (pName.includes(t)) score += 25;
        if (pClient.includes(t)) score += 15;
      });

      const custTokens = docCust.split(/[\s,()-_]+/).filter(w => w.length >= 3 && !['pty', 'ltd', 'cc', 'holdings', 'trust', 'the'].includes(w));
      custTokens.forEach(t => {
        if (pName.includes(t)) score += 25;
        if (pClient.includes(t)) score += 15;
      });

      // 4. SKU overlap in project order items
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

    // Auto-select order if project only has 1 order
    let bestOrderId = '';
    if (bestProjId) {
      const matchedProj = Object.values(projects || {}).find(p => String(p.id) === String(bestProjId) || p.key === bestProjId || p.name === bestProjId);
      if (matchedProj?.orders?.length === 1) {
        bestOrderId = matchedProj.orders[0].id || matchedProj.orders[0].dbId || '';
      }
    }

    setBatchProjectId(bestProjId || '');
    setBatchOrderId(bestOrderId ? String(bestOrderId) : '');
    setBatchNotes('');
    setBatchFile(null);
    setBatchLineMappings({});
    setShowBatchNoDocPrompt(false);
    setBatchCreditIntent('WILL_NOT_REINVOICE');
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
    const selectedLines = (selectedDocument.lines || []).filter(l => selectedLineIds.has(l.line_id) && (l.unallocated_qty || 0) > 0);

    if (selectedLines.length === 0) {
      alert("None of the selected items have unallocated quantities available.");
      return;
    }

    const itemsPayload = [];
    for (const l of selectedLines) {
      const override = batchLineMappings[l.line_id];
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
        unit_cost: Number(l.unit_price_excl || 0),
        fitting_code: l.item_code,
        order_item_id: mappedItemId,
        is_service: isService
      });
    }

    if (itemsPayload.length === 0) {
      alert("All selected lines were marked as ignored or skipped. Nothing to allocate.");
      return;
    }

    const isCreditDoc = selectedDocument?.doc_type === 'CREDIT_NOTE' || String(selectedDocument?.document_no || '').startsWith('CN-') || String(selectedDocument?.document_no || '').startsWith('CR-');

    const payload = {
      source_doc_no: selectedDocument.document_no,
      doc_date: selectedDocument.transaction_date,
      project_id: proj?.id || null,
      project_key: proj?.key || batchProjectId,
      project_name: proj?.name || batchProjectId,
      order_id: batchOrderId || null,
      allocated_by_name: 'Staff',
      notes: batchNotes || `Batch allocated ${itemsPayload.length} invoice items`,
      re_invoice_intent: isCreditDoc ? batchCreditIntent : 'WILL_NOT_REINVOICE',
      items: itemsPayload
    };

    setIsSavingBatchAlloc(true);
    try {
      const res = await fetch(`${API_BASE}/api/invoicing/batch-allocate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        if (batchFile && batchOrderId) {
          try {
            const formData = new FormData();
            formData.append('file', batchFile);
            await fetch(`${API_BASE}/api/documents/order/${batchOrderId}/upload-category?category=INVOICE`, {
              method: 'POST',
              body: formData
            });
            triggerToast(`🎉 Batch allocated & file uploaded to 04 - Invoices & Proof of Payment!`);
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
        fetchInvoicingDocuments(page, activeFilterTab, customerFilter, searchQuery, limit);
        fetchSingleDocumentDetails(selectedDocument.document_no);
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

  // -------------------------------------------------------------
  // MANUAL / PAPER BATCH RECORDING HANDLERS
  // -------------------------------------------------------------
  const handleOpenManualInvoiceModal = () => {
    setManualBatchProjectKey('');
    setManualBatchOrderKey('');
    setManualBatchInvoiceRef('');
    setManualBatchInvoiceDate(new Date().toISOString().split('T')[0]);
    setManualBatchRows([]);
    setManualInvoiceModalOpen(true);
  };

  const handleSelectManualOrder = async (projKey, ordKey) => {
    setManualBatchProjectKey(projKey);
    setManualBatchOrderKey(ordKey);
    if (!ordKey) {
      setManualBatchRows([]);
      return;
    }

    setIsLoadingOrderItems(true);
    try {
      // Fetch order items directly from orders endpoint
      const res = await fetch(`${API_BASE}/api/orders/${encodeURIComponent(ordKey)}/items`);
      if (res.ok) {
        const items = await res.json();
        const initialRows = (items || []).filter(it => !it.is_credit && !it.isCredit).map(it => {
          const reqQty = Number(it.qty || 0);
          const invQty = Number(it.invoice_qty || it.invoiceQty || 0);
          const rem = Math.max(0, reqQty - invQty);
          return {
            order_item_id: it.id,
            sku: it.code || it.oneOneCode || 'CUSTOM',
            one_one_code: it.oneOneCode || it.one_one_code || '—',
            description: it.description || it.code || 'Item',
            required_qty: reqQty,
            already_invoiced: invQty,
            unit_price: Number(it.unit_retail || it.unitRetail || 0),
            invoice_no: manualBatchInvoiceRef || '',
            qty_invoiced: rem > 0 ? rem : 0,
            invoice_date: manualBatchInvoiceDate,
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

  const handleApplyGlobalInvoiceRef = (refVal) => {
    setManualBatchInvoiceRef(refVal);
    setManualBatchRows(prev => prev.map(r => r.included ? { ...r, invoice_no: refVal } : r));
  };

  const handleApplyGlobalInvoiceDate = (dateVal) => {
    setManualBatchInvoiceDate(dateVal);
    setManualBatchRows(prev => prev.map(r => ({ ...r, invoice_date: dateVal })));
  };

  const handleFillAllRemaining = () => {
    setManualBatchRows(prev => prev.map(r => {
      const rem = Math.max(0, r.required_qty - r.already_invoiced);
      return { ...r, qty_invoiced: rem, included: rem > 0 };
    }));
  };

  const handleSubmitManualBatchInvoices = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const activeItems = manualBatchRows.filter(r => r.included && r.invoice_no && Number(r.qty_invoiced) > 0);
    if (activeItems.length === 0) {
      alert("Please ensure at least one row is checked with an Invoice # and a Quantity > 0.");
      return;
    }

    setIsSavingManualBatch(true);
    try {
      const payload = {
        project_id: manualBatchProjectKey,
        order_id: manualBatchOrderKey,
        created_by: "Admin",
        items: activeItems.map(r => ({
          order_item_id: r.order_item_id,
          sku: r.sku,
          description: r.description,
          unit_price: r.unit_price,
          qty_invoiced: Number(r.qty_invoiced),
          invoice_no: r.invoice_no.trim(),
          invoice_date: r.invoice_date || manualBatchInvoiceDate
        }))
      };

      const res = await fetch(`${API_BASE}/api/invoicing/manual-batch-record`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`🎉 ${data.message || 'Paper invoices recorded and allocated successfully!'}`);
        setManualInvoiceModalOpen(false);
        fetchSummary();
        fetchInvoicingDocuments();
        if (refreshProjects) refreshProjects();
      } else {
        alert(`Error recording paper invoices: ${data.detail || 'Could not complete request.'}`);
      }
    } catch (err) {
      alert(`Network error: ${err.message}`);
    } finally {
      setIsSavingManualBatch(false);
    }
  };

  // Unallocate Single Allocation Handler
  const handleUnallocate = async (allocationId, docNo) => {
    if (!(await window.otoConfirm(`Release this invoice allocation from ${docNo}? The quantity will return to Unallocated.`))) {
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/invoicing/unallocate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allocation_id: allocationId })
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`🔄 ${data.message || 'Allocation released.'}`);
        fetchSummary();
        fetchInvoicingDocuments(page, activeFilterTab, customerFilter, searchQuery, limit);
        if (selectedDocument) {
          fetchSingleDocumentDetails(selectedDocument.document_no);
        }
        if (refreshProjects) refreshProjects();
      } else {
        alert(`Unallocate notice: ${data.detail || 'Could not release allocation.'}`);
      }
    } catch (e) {
      alert(`Error releasing allocation: ${e.message}`);
    }
  };

  // Unallocate Entire Line (All allocations for a specific line item)
  const handleUnallocateLine = async (line, docNo) => {
    const allocIds = (line.allocations || []).map(a => a.id || a.allocation_id).filter(Boolean);
    if (!(await window.otoConfirm(`Unallocate ${line.item_code} from ${docNo}? All allocated quantities for this item will return to unallocated.`))) {
      return;
    }
    try {
      const payload = {
        document_no: docNo,
        source_line_id: line.line_id,
        skus: [line.item_code],
        allocation_ids: allocIds
      };

      const res = await fetch(`${API_BASE}/api/invoicing/batch-unallocate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`🔄 ${data.message || 'Item unallocated.'}`);
        fetchSummary();
        fetchInvoicingDocuments(page, activeFilterTab, customerFilter, searchQuery, limit);
        if (selectedDocument) {
          fetchSingleDocumentDetails(selectedDocument.document_no);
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

    const selectedLines = (selectedDocument.lines || []).filter(l => selectedLineIds.has(l.line_id));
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

      const res = await fetch(`${API_BASE}/api/invoicing/batch-unallocate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`🔄 ${data.message || 'Selected items unallocated.'}`);
        setSelectedLineIds(new Set());
        fetchSummary();
        fetchInvoicingDocuments(page, activeFilterTab, customerFilter, searchQuery, limit);
        fetchSingleDocumentDetails(selectedDocument.document_no);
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
    if (!(await window.otoConfirm(`Are you sure you want to unallocate ALL items from invoice ${docNo}? Every item in this document will return to unallocated.`))) {
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/invoicing/batch-unallocate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document_no: docNo })
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`🔄 ${data.message || 'Entire document unallocated.'}`);
        setSelectedLineIds(new Set());
        fetchSummary();
        fetchInvoicingDocuments(page, activeFilterTab, customerFilter, searchQuery, limit);
        fetchSingleDocumentDetails(docNo);
        if (refreshProjects) refreshProjects();
      } else {
        alert(`Unallocate notice: ${data.detail || 'Could not unallocate document.'}`);
      }
    } catch (e) {
      alert(`Error in bulk unallocation: ${e.message}`);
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
      const res = await fetch(`${API_BASE}/api/invoicing/flag-issue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_no: issueTargetItem.document_no,
          line_id: issueTargetItem.line_id || null,
          sku: issueTargetItem.item_code || issueTargetItem.sku || null,
          reason: issueReason,
          notes: issueNotes,
          flagged_by: 'Staff'
        })
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`⚠️ Invoice ${issueTargetItem.document_no} flagged as "${issueReason}"`);
        setIssueModalOpen(false);
        if (allocModalOpen) setAllocModalOpen(false);
        fetchSummary();
        fetchInvoicingDocuments(page, activeFilterTab, customerFilter, searchQuery, limit);
        if (selectedDocument) fetchSingleDocumentDetails(selectedDocument.document_no);
      } else {
        alert(data.detail || 'Could not flag issue.');
      }
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setIsSavingIssue(false);
    }
  };

  const handleResolveIssue = async (docOrLine) => {
    if (!docOrLine) return;
    try {
      const res = await fetch(`${API_BASE}/api/invoicing/resolve-issue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_no: docOrLine.document_no,
          resolved_by: 'Staff'
        })
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`✅ Issue on invoice ${docOrLine.document_no} resolved!`);
        fetchSummary();
        fetchInvoicingDocuments(page, activeFilterTab, customerFilter, searchQuery, limit);
        if (selectedDocument) fetchSingleDocumentDetails(selectedDocument.document_no);
      } else {
        alert(data.detail || 'Could not resolve issue.');
      }
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  const handleDeleteManualInvoice = async (doc) => {
    if (!doc) return;
    const isLegacy = doc.reference && doc.reference.includes('[LEGACY]');
    if (!isLegacy) {
      alert("⚠️ Protected: This invoice is synced from Palladium ERP and cannot be deleted.");
      return;
    }

    if (!(await window.otoConfirm(`Are you sure you want to delete manual Tax Invoice '${doc.document_no}'?\n\nThis will remove the manual record and roll back any invoicing allocations and order line progress.`))) {
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/invoicing/manual-document?document_no=${encodeURIComponent(doc.document_no)}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(`🗑️ ${data.message || `Manual invoice deleted successfully.`}`);
        fetchSummary();
        fetchInvoicingDocuments(page, activeFilterTab, customerFilter, searchQuery, limit);
        if (refreshProjects) refreshProjects();
      } else {
        alert(data.detail || 'Could not delete manual invoice.');
      }
    } catch (err) {
      alert(`Network error: ${err.message}`);
    }
  };

  // Multi-select helpers
  const handleToggleSelectLine = (lineId) => {
    const next = new Set(selectedLineIds);
    if (next.has(lineId)) next.delete(lineId);
    else next.add(lineId);
    setSelectedLineIds(next);
  };

  const handleSelectAllLines = () => {
    if (!selectedDocument || !selectedDocument.lines) return;
    if (selectedLineIds.size === selectedDocument.lines.length) {
      setSelectedLineIds(new Set());
    } else {
      setSelectedLineIds(new Set(selectedDocument.lines.map(l => l.line_id)));
    }
  };

  const handleSelectAllUnallocated = () => {
    if (!selectedDocument || !selectedDocument.lines) return;
    const unallocated = selectedDocument.lines.filter(l => (l.unallocated_qty || 0) > 0);
    if (selectedLineIds.size >= unallocated.length && unallocated.length > 0) {
      setSelectedLineIds(new Set());
    } else {
      setSelectedLineIds(new Set(unallocated.map(l => l.line_id)));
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

  if (isMobile) {
    return (
      <div className="animation-fade-in" style={{ width: '100%', maxWidth: '100%' }}>
        <MobileInvoicesViewer docs={invoicingDocs} summary={invoicingSummary} />
      </div>
    );
  }

  const handleDocSort = (field) => {
    if (docSortField === field) {
      setDocSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setDocSortField(field);
      setDocSortDirection('asc');
    }
  };

  const renderDocSortIcon = (field) => {
    if (docSortField !== field) {
      return <ArrowUpDown size={12} style={{ marginLeft: '4px', opacity: 0.35, verticalAlign: 'middle' }} />;
    }
    return docSortDirection === 'asc'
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

  // Cross-project direct order search matches for single allocation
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

  // Cross-project direct order search matches for batch allocation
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

  const sortedInvoicingDocs = useMemo(() => {
    const list = [...invoicingDocs];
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
      } else if (docSortField === 'client') {
        valA = (a.customer_name || '').toLowerCase();
        valB = (b.customer_name || '').toLowerCase();
      } else if (docSortField === 'reference') {
        valA = (a.reference || '').toLowerCase();
        valB = (b.reference || '').toLowerCase();
      } else if (docSortField === 'items_qty') {
        valA = Number(a.total_qty || 0);
        valB = Number(b.total_qty || 0);
      } else if (docSortField === 'total_value') {
        valA = Number(a.total_value_excl || 0);
        valB = Number(b.total_value_excl || 0);
      } else if (docSortField === 'status') {
        const order = { 'Needs Allocation': 0, 'Partially Allocated': 1, 'Fully Allocated': 2 };
        valA = a.is_flagged_issue ? -1 : (order[a.allocation_status] ?? 3);
        valB = b.is_flagged_issue ? -1 : (order[b.allocation_status] ?? 3);
      }

      if (typeof valA === 'number' && typeof valB === 'number') {
        return docSortDirection === 'asc' ? valA - valB : valB - valA;
      }
      if (valA < valB) return docSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return docSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [invoicingDocs, docSortField, docSortDirection]);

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

  const sortedDocumentLines = useMemo(() => {
    if (!selectedDocument || !selectedDocument.lines) return [];
    const list = [...selectedDocument.lines];
    list.sort((a, b) => {
      let valA = a[lineSortField];
      let valB = b[lineSortField];

      if (lineSortField === 'item_code') {
        valA = (a.item_code || '').toLowerCase();
        valB = (b.item_code || '').toLowerCase();
      } else if (lineSortField === 'description') {
        valA = (a.item_description || '').toLowerCase();
        valB = (b.item_description || '').toLowerCase();
      } else if (lineSortField === 'unit_price') {
        valA = Number(a.effective_unit_price_excl || a.unit_price_excl || 0);
        valB = Number(b.effective_unit_price_excl || b.unit_price_excl || 0);
      } else if (lineSortField === 'invoiced_qty') {
        valA = Number(a.invoiced_qty ?? a.total_qty ?? 0);
        valB = Number(b.invoiced_qty ?? b.total_qty ?? 0);
      } else if (lineSortField === 'allocated_qty') {
        valA = Number(a.allocated_qty || 0);
        valB = Number(b.allocated_qty || 0);
      } else if (lineSortField === 'unallocated_qty') {
        valA = Number(a.unallocated_qty || 0);
        valB = Number(b.unallocated_qty || 0);
      } else if (lineSortField === 'status') {
        valA = (a.status || a.allocation_status || '').toLowerCase();
        valB = (b.status || b.allocation_status || '').toLowerCase();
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

  const handleToggleCreditIntent = async (allocId, currentIntent) => {
    const nextIntent = currentIntent === 'WILL_REINVOICE' ? 'WILL_NOT_REINVOICE' : 'WILL_REINVOICE';
    try {
      const res = await fetch(`${API_BASE}/api/invoicing/update-credit-intent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          allocation_id: allocId,
          re_invoice_intent: nextIntent
        })
      });
      if (res.ok) {
        triggerToast(`✅ Credit Note intent updated to ${nextIntent === 'WILL_REINVOICE' ? 'Will Re-invoice' : 'Will NOT Re-invoice'}`);
        if (selectedDocument) fetchSingleDocumentDetails(selectedDocument.document_no);
        if (refreshProjects) refreshProjects();
      }
    } catch (e) {
      console.error('Error updating credit intent:', e);
    }
  };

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
              {getModuleName('invoicing', 'Client Invoicing & Allocations')} Suite
            </span>
            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 500 }}>Live Read-Only Feed from Palladium ERP</span>
          </div>
          <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '10px', letterSpacing: '-0.02em' }}>
            <Receipt size={20} style={{ color: '#0f172a' }} />
            {selectedDocument ? (
              <span>
                Document Workspace: <span style={{ fontFamily: 'monospace', color: '#0f172a', fontWeight: 700 }}>{selectedDocument.document_no}</span>
              </span>
            ) : (
              'Client Invoicing & Order Allocation Hub'
            )}
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
            <button
              onClick={handleOpenManualInvoiceModal}
              title="Record pre-March 2026 paper invoices directly against order line items"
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
              <FileText size={14} style={{ color: '#d97706' }} /> Record Paper Invoices
            </button>
          )}

          <button
            onClick={handleTriggerSync}
            disabled={isSyncingPalladium}
            title="Read live Sales Invoices & Credit Notes from Palladium ERP"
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
              {invoicingSummary.unallocated_count.toLocaleString()} <span style={{ fontSize: '12px', fontWeight: 500, fontFamily: 'inherit', color: '#64748b' }}>docs</span>
            </div>
            <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '4px' }}>
              Awaiting project order matching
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
              {invoicingSummary.partially_allocated_count.toLocaleString()} <span style={{ fontSize: '12px', fontWeight: 500, fontFamily: 'inherit', color: '#64748b' }}>docs</span>
            </div>
            <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '4px' }}>
              Split or in-progress line items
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
              {invoicingSummary.fully_allocated_count.toLocaleString()} <span style={{ fontSize: '12px', fontWeight: 500, fontFamily: 'inherit', color: '#64748b' }}>docs</span>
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
                Total ERP Invoices
              </span>
              <Layers size={13} color="#64748b" />
            </div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', marginTop: '6px', lineHeight: 1.1, fontFamily: 'monospace' }}>
              {invoicingSummary.total_documents.toLocaleString()} <span style={{ fontSize: '12px', fontWeight: 500, fontFamily: 'inherit', color: '#64748b' }}>docs</span>
            </div>
            <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '4px' }}>
              Total: <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>R {formatNum2(Number(invoicingSummary.total_invoiced_value || 0))}</strong> (Excl)
            </div>
          </div>
        </div>
      )}
      {/* ============================================================ */}
      {/* VIEW A: INDIVIDUAL DOCUMENT WORKSPACE (Opened Document View) */}
      {/* ============================================================ */}
      {selectedDocument ? (
        <InvoiceDocumentWorkspace
          allocatedLinesInDoc={allocatedLinesInDoc}
          expandedLineId={expandedLineId}
          handleBulkUnallocateSelected={handleBulkUnallocateSelected}
          handleLineSort={handleLineSort}
          handleOpenAllocModal={handleOpenAllocModal}
          handleOpenBatchModal={handleOpenBatchModal}
          handleSelectAllLines={handleSelectAllLines}
          handleSelectAllUnallocated={handleSelectAllUnallocated}
          handleToggleCreditIntent={handleToggleCreditIntent}
          handleToggleSelectLine={handleToggleSelectLine}
          handleUnallocate={handleUnallocate}
          handleUnallocateEntireDocument={handleUnallocateEntireDocument}
          handleUnallocateLine={handleUnallocateLine}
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
        <InvoiceDocumentsLedger
          INVOICES_TABLE_COLUMNS={INVOICES_TABLE_COLUMNS}
          activeFilterTab={activeFilterTab}
          customerFilter={customerFilter}
          fetchInvoicingDocuments={fetchInvoicingDocuments}
          fetchSingleDocumentDetails={fetchSingleDocumentDetails}
          handleChangeDensity={handleChangeDensity}
          handleCustomerChange={handleCustomerChange}
          handleDeleteManualInvoice={handleDeleteManualInvoice}
          handleDocSort={handleDocSort}
          handleOpenIssueModal={handleOpenIssueModal}
          handleResolveIssue={handleResolveIssue}
          handleTabChange={handleTabChange}
          handleToggleColumn={handleToggleColumn}
          invoicingDocs={invoicingDocs}
          invoicingSummary={invoicingSummary}
          isLoadingInvoicing={isLoadingInvoicing}
          jumpPageInput={jumpPageInput}
          limit={limit}
          page={page}
          renderDocSortIcon={renderDocSortIcon}
          searchQuery={searchQuery}
          setJumpPageInput={setJumpPageInput}
          setPage={setPage}
          setSearchQuery={setSearchQuery}
          sortedInvoicingDocs={sortedInvoicingDocs}
          tableDensity={tableDensity}
          totalCount={totalCount}
          totalPages={totalPages}
          uniqueCustomers={uniqueCustomers}
          visibleColumns={visibleColumns}
        />
      )}

      {/* ============================================================ */}
      {/* BATCH ALLOCATION MODAL (Multiple items to 1 Project Order)   */}
      {/* ============================================================ */}
      {batchModalOpen && selectedDocument && (
        <InvoiceBatchAllocModal
          batchCreditIntent={batchCreditIntent}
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
          setBatchCreditIntent={setBatchCreditIntent}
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
      {/* SINGLE ALLOCATION MODAL (1 Item to 1 Order)                  */}
      {/* ============================================================ */}
      {allocModalOpen && allocTargetItem && (
        <InvoiceSingleAllocModal
          allFlatOrders={allFlatOrders}
          allocCreditIntent={allocCreditIntent}
          allocFile={allocFile}
          allocNotes={allocNotes}
          allocQty={allocQty}
          allocSearch={allocSearch}
          allocTargetItem={allocTargetItem}
          crossProjectOrderMatches={crossProjectOrderMatches}
          fetchInvoicingCandidates={fetchInvoicingCandidates}
          filteredCandidateOrders={filteredCandidateOrders}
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
          setAllocCreditIntent={setAllocCreditIntent}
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
        <InvoiceNoDocModal
          allocFile={allocFile}
          batchFile={batchFile}
          handleSubmitBatchAllocation={handleSubmitBatchAllocation}
          handleSubmitSingleAllocation={handleSubmitSingleAllocation}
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
        <InvoiceIssueModal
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
      {/* MODAL: MANUAL / PAPER BATCH INVOICE RECORDING                */}
      {/* ============================================================ */}
      {manualInvoiceModalOpen && (
        <InvoiceManualBatchModal
          handleApplyGlobalInvoiceDate={handleApplyGlobalInvoiceDate}
          handleApplyGlobalInvoiceRef={handleApplyGlobalInvoiceRef}
          handleFillAllRemaining={handleFillAllRemaining}
          handleSelectManualOrder={handleSelectManualOrder}
          handleSubmitManualBatchInvoices={handleSubmitManualBatchInvoices}
          isLoadingOrderItems={isLoadingOrderItems}
          isSavingManualBatch={isSavingManualBatch}
          manualBatchInvoiceDate={manualBatchInvoiceDate}
          manualBatchInvoiceRef={manualBatchInvoiceRef}
          manualBatchOrderKey={manualBatchOrderKey}
          manualBatchProjectKey={manualBatchProjectKey}
          manualBatchRows={manualBatchRows}
          projects={projects}
          setManualBatchOrderKey={setManualBatchOrderKey}
          setManualBatchProjectKey={setManualBatchProjectKey}
          setManualBatchRows={setManualBatchRows}
          setManualInvoiceModalOpen={setManualInvoiceModalOpen}
        />
      )}

    </div>
  );
}
