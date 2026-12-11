import SearchableFilterDropdown from '../components/common/SearchableFilterDropdown';
import ClientPeekCard from '../components/common/ClientPeekCard';
import TableViewOptions from '../components/common/TableViewOptions';
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import {
  Truck, ClipboardList, FileText, Plus, Printer,
  ArrowLeft, Search, CheckCircle2, AlertCircle, Eye, Trash2,
  Package, Layers, Filter, Check, Clock, Box, Sparkles, X, ChevronDown, ChevronRight,
  Tag, Settings, Link2, Split, MoreVertical, Upload, FileCheck, Ban, Edit3, MapPin, Phone, User,
  ArrowUpDown, ArrowUp, ArrowDown
} from 'lucide-react';
import LogisticsDocPreviewModal from '../components/logistics/LogisticsDocPreviewModal';
import LogisticsCreateDnModal from '../components/logistics/LogisticsCreateDnModal';
import LogisticsPodModal from '../components/logistics/LogisticsPodModal';
import LogisticsDeleteVoidModal from '../components/logistics/LogisticsDeleteVoidModal';
import LabelTemplateModal from '../components/logistics/LabelTemplateModal';
import PackingListLabelPrinterModal from '../components/logistics/PackingListLabelPrinterModal';
import PackingListWorkbenchModal from '../components/logistics/PackingListWorkbenchModal';
import { DEFAULT_LABEL_TEMPLATES } from '../utils/labelGenerator';
import { API_BASE } from '../api_config';

const LABEL_TEMPLATES_STORAGE_KEY = 'oto_custom_label_templates';

export default function LogisticsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { projects, updateProject, refreshProjects, getModuleName } = useStore();

  // Search & ledger navigation state
  // Table View Options (Density & Column Toggles)
  const [tableDensity, setTableDensity] = useState(() => {
    return localStorage.getItem('logistics_table_density') || 'comfortable';
  });
  const [visibleColumns, setVisibleColumns] = useState(() => {
    try {
      const saved = localStorage.getItem('logistics_visible_columns');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const handleToggleColumn = (colId, isVisible) => {
    setVisibleColumns(prev => {
      const updated = { ...prev, [colId]: isVisible };
      localStorage.setItem('logistics_visible_columns', JSON.stringify(updated));
      return updated;
    });
  };

  const handleChangeDensity = (newDensity) => {
    setTableDensity(newDensity);
    localStorage.setItem('logistics_table_density', newDensity);
  };

  const LOGISTICS_TABLE_COLUMNS = useMemo(() => [
    { id: 'id', label: 'Document ID', locked: true },
    { id: 'type', label: 'Type' },
    { id: 'project', label: 'Project & Order' },
    { id: 'client', label: 'Client / Method' },
    { id: 'date', label: 'Date' },
    { id: 'units', label: 'Items & Units' },
    { id: 'status', label: 'Status & POD' }
  ], []);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedDocId, setSelectedDocId] = useState(null);
  const [selectedProjectKey, setSelectedProjectKey] = useState(null);

  // Grouping and Filtering states
  const [activeFilterTab, setActiveFilterTab] = useState('ALL'); // 'ALL' | 'PL' | 'DN' | 'PENDING'
  const [groupingMode, setGroupingMode] = useState('none'); // 'none' | 'project'
  const [filterPm, setFilterPm] = useState('All');
  const [collapsedProjects, setCollapsedProjects] = useState({});

  // Table Sorting state (default: Date descending)
  const [sortField, setSortField] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc' | 'desc'

  // Safe Deletion & Void Modal state
  const [deleteModalDoc, setDeleteModalDoc] = useState(null);
  const [deleteVoidReason, setDeleteVoidReason] = useState('Dispatch cancelled / reversed');
  const [isDeletingDoc, setIsDeletingDoc] = useState(false);

  // Modal display states
  const [showPlWorkbench, setShowPlWorkbench] = useState(false);
  const [workbenchInitialDoc, setWorkbenchInitialDoc] = useState(null);
  const [workbenchPreselectedKey, setWorkbenchPreselectedKey] = useState('');
  const [showDnModal, setShowDnModal] = useState(false);
  const [dnOrderSearchQuery, setDnOrderSearchQuery] = useState('');
  const [dnOrderDropdownOpen, setDnOrderDropdownOpen] = useState(false);
  const [isSavingLogistics, setIsSavingLogistics] = useState(false);

  // Label Printing Engine States
  const [showLabelPrinterModal, setShowLabelPrinterModal] = useState(false);
  const [showLabelTemplateModal, setShowLabelTemplateModal] = useState(false);
  const [labelTargetDoc, setLabelTargetDoc] = useState(null);
  const [labelTemplates, setLabelTemplates] = useState(() => {
    try {
      const cached = localStorage.getItem(LABEL_TEMPLATES_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed.some(t => Array.isArray(t.fields) && t.fields.length > 0)) {
          return parsed;
        }
      }
    } catch (e) {}
    return DEFAULT_LABEL_TEMPLATES;
  });

  // Load custom label templates from Cloud SQL on mount
  useEffect(() => {
    fetch(`${API_BASE}/api/logistics/label-templates`)
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data && Array.isArray(data.templates) && data.templates.length > 0) {
          const valid = data.templates.filter(t => Array.isArray(t.fields || t.elements) && (t.fields || t.elements).length > 0).map(t => ({
            ...t,
            fields: t.fields || t.elements || [],
          }));
          if (valid.length > 0) {
            setLabelTemplates(valid);
            try {
              localStorage.setItem(LABEL_TEMPLATES_STORAGE_KEY, JSON.stringify(valid));
            } catch (e) {}
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveTemplates = (newTemplates) => {
    setLabelTemplates(newTemplates);
    try {
      localStorage.setItem(LABEL_TEMPLATES_STORAGE_KEY, JSON.stringify(newTemplates));
    } catch (e) {}
    fetch(`${API_BASE}/api/logistics/label-templates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ templates: newTemplates }),
    }).catch(err => console.error('Failed to save label templates to Cloud SQL:', err));
  };

  const handleOpenLabelPrinter = (doc) => {
    if (!doc) return;
    setLabelTargetDoc(doc);
    setShowLabelPrinterModal(true);
  };

  // 250ms search debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Gather all orders with clean, human-readable Project Names and Clients
  const allOrders = useMemo(() => {
    return Object.entries(projects || {}).flatMap(([pKey, p]) => {
      const rawName = (p?.name || '').trim();
      const client = (p?.client || p?.client_name || p?.clientCompany || '').trim();
      let cleanProjName = rawName;
      if (!rawName || /^\d+$/.test(rawName)) {
        cleanProjName = client ? `${client} (Project #${rawName || pKey})` : `Project #${rawName || pKey}`;
      }
      return ((p && p.orders) || []).map(o => ({
        ...o,
        projectKey: p.key || p.project_key || pKey,
        projectName: cleanProjName,
        projectClient: client,
        projectPm: p.pm || p.pm_name || o.pmName || '',
        projectLocation: p.location || p.deliveryAddress || '',
        projectPhone: p.phone || p.clientPhone || '',
      }));
    });
  }, [projects]);

  // Read filter routing parameter state on mount (including quick create actions from OrdersPage)
  useEffect(() => {
    if (location.state?.filterOrderId) {
      setSearchQuery(location.state.filterOrderId);
    }
    if (location.state?.openDocId) {
      setSelectedDocId(location.state.openDocId);
      if (location.state?.projectKey) {
        setSelectedProjectKey(location.state.projectKey);
      }
    }
    if (location.state?.createPlForOrder && location.state?.projectKey) {
      const key = `${location.state.projectKey}:::${location.state.createPlForOrder}`;
      handleOpenPlModal(key);
    } else if (location.state?.createDnForOrder && location.state?.projectKey) {
      const key = `${location.state.projectKey}:::${location.state.createDnForOrder}`;
      handleOpenDnModal(key);
    }
    if (location.state) {
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // Gather all issued documents (Packing Lists and Delivery Notes) across all orders
  const allDocs = useMemo(() => {
    const docs = [];
    allOrders.forEach(order => {
      const quoteName = order.quote_name || order.quoteName || '';
      const orderName = quoteName || order.id || '';
      const poNum = order.poNumber || order.order_po_number || '';

      (order.packingLists || []).forEach(pl => {
        const linkedDn = pl.delivery_note_number || pl.deliveryNoteId || '';
        const normalizedItems = (pl.items || []).map(it => ({
          ...it,
          one_one_code: it.one_one_code || '',
          code: it.code || it.one_one_code || '',
          plan_code: it.plan_code || it.type || '',
          supplier_code: it.supplier_code || it.code || '',
          material_colour: it.material_colour || it.materialColour || it.brand || '—',
          first_fix: it.first_fix || it.firstFix || 'No',
          red_list: it.red_list || it.redList || 'No',
          box_number: it.box_number || it.box || it.boxNumber || 'Box 1',
          boxNumber: it.box_number || it.box || it.boxNumber || 'Box 1',
          qty_packed: Number(it.qty_packed ?? it.qtyDelivered ?? it.qty ?? 0),
          qtyDelivered: Number(it.qty_packed ?? it.qtyDelivered ?? it.qty ?? 0),
          qty_ordered: Number(it.qty_ordered ?? it.qtyOrdered ?? 0),
          qty_backorder: Number(it.qty_backorder ?? Math.max(0, Number(it.qty_ordered ?? it.qtyOrdered ?? 0) - Number(it.qty_packed ?? it.qtyDelivered ?? 0))),
        }));
        docs.push({
          ...pl,
          id: pl.id || pl.document_number,
          type: 'packing_list',
          deliveryNoteId: linkedDn,
          status: pl.status || (linkedDn ? 'Dispatched' : 'Pending Dispatch'),
          orderId: order.id,
          order_po_number: poNum,
          quote_name: quoteName,
          orderName: orderName,
          projectKey: order.projectKey,
          projectName: order.projectName,
          projectClient: order.projectClient,
          supplier: order.supplier,
          projectPm: order.projectPm,
          orderObj: order,
          items: normalizedItems,
        });
      });

      (order.deliveryNotes || []).forEach(dn => {
        const normalizedItems = (dn.items || []).map(it => ({
          ...it,
          one_one_code: it.one_one_code || '',
          code: it.code || it.one_one_code || '',
          plan_code: it.plan_code || it.type || '',
          supplier_code: it.supplier_code || it.code || '',
          material_colour: it.material_colour || it.materialColour || it.brand || '—',
          first_fix: it.first_fix || it.firstFix || 'No',
          red_list: it.red_list || it.redList || 'No',
          box_number: it.box_number || it.box || it.boxNumber || 'Box 1',
          boxNumber: it.box_number || it.box || it.boxNumber || 'Box 1',
          qty_delivered: Number(it.qty_delivered ?? it.qtyDelivered ?? it.qty ?? 0),
          qtyDelivered: Number(it.qty_delivered ?? it.qtyDelivered ?? it.qty ?? 0),
          qty_ordered: Number(it.qty_ordered ?? it.qtyOrdered ?? 0),
          qty_remaining: Number(it.qty_remaining ?? 0),
          backorder_eta: it.backorder_eta || it.etaBackOrder || '',
        }));
        docs.push({
          ...dn,
          id: dn.id || dn.document_number,
          type: 'delivery_note',
          status: dn.status || 'Dispatched',
          packingListIds: dn.source_packing_lists || dn.packingListIds || [],
          orderId: order.id,
          order_po_number: poNum,
          quote_name: quoteName,
          orderName: orderName,
          projectKey: order.projectKey,
          projectName: order.projectName,
          projectClient: order.projectClient,
          supplier: order.supplier,
          projectPm: order.projectPm,
          orderObj: order,
          items: normalizedItems,
        });
      });
    });
    docs.sort((a, b) => (b.id || '').localeCompare(a.id || '', undefined, { numeric: true }));
    return docs;
  }, [allOrders]);

  // KPI calculations
  const kpiStats = useMemo(() => {
    const plDocs = allDocs.filter(d => d.type === 'packing_list' && d.status !== 'Cancelled');
    const dnDocs = allDocs.filter(d => d.type === 'delivery_note' && d.status !== 'Cancelled');
    const pendingPls = plDocs.filter(d => !d.deliveryNoteId && d.status === 'Pending Dispatch');

    let totalDispatchedUnits = 0;
    dnDocs.forEach(dn => {
      (dn.items || []).forEach(it => {
        totalDispatchedUnits += Number(it.qtyDelivered) || 0;
      });
    });

    const activeProjectKeys = new Set(allDocs.map(d => d.projectKey).filter(Boolean));

    return {
      totalPlCount: plDocs.length,
      totalDnCount: dnDocs.length,
      pendingPlCount: pendingPls.length,
      totalDispatchedUnits,
      activeProjectsCount: activeProjectKeys.size,
    };
  }, [allDocs]);

  // Unique PMs
  const uniquePms = useMemo(() => {
    const set = new Set();
    Object.values(projects || {}).forEach(p => {
      if (p.pm && p.pm.trim()) set.add(p.pm.trim());
    });
    allOrders.forEach(o => {
      if (o.pmName && o.pmName.trim()) set.add(o.pmName.trim());
    });
    return Array.from(set).sort();
  }, [projects, allOrders]);

  // Robust timestamp helper for reliable date sorting
  const parseDocDateMs = (doc) => {
    const raw = doc.created_at || doc.dispatched_at || doc.date;
    if (!raw) return 0;
    const ms = new Date(raw).getTime();
    return isNaN(ms) ? 0 : ms;
  };

  // Filtered documents for ledger
  const filteredDocs = useMemo(() => {
    return allDocs.filter(doc => {
      if (activeFilterTab === 'PL' && doc.type !== 'packing_list') return false;
      if (activeFilterTab === 'DN' && doc.type !== 'delivery_note') return false;
      if (activeFilterTab === 'PENDING' && (doc.type !== 'packing_list' || doc.deliveryNoteId || doc.status === 'Cancelled')) return false;

      if (filterPm !== 'All' && (!doc.projectPm || doc.projectPm.trim().toLowerCase() !== filterPm.trim().toLowerCase())) {
        return false;
      }

      const q = debouncedSearch.trim().toLowerCase();
      if (!q) return true;

      const searchTokens = q.split(/\s+/).filter(Boolean);
      return searchTokens.every(token => {
        const idMatch = (doc.id || '').toLowerCase().includes(token);
        const projectMatch = (doc.projectName || '').toLowerCase().includes(token) || (doc.projectKey || '').toLowerCase().includes(token);
        const orderMatch = (doc.orderId || '').toLowerCase().includes(token) || (doc.order_po_number || doc.orderObj?.poNumber || '').toLowerCase().includes(token);
        const quoteNameMatch = (doc.quote_name || doc.orderName || doc.orderObj?.quote_name || '').toLowerCase().includes(token);
        const clientMatch = (doc.projectClient || '').toLowerCase().includes(token);
        const statusMatch = (doc.status || '').toLowerCase().includes(token);
        const carrierMatch = (doc.carrier_driver || doc.dispatch_method || '').toLowerCase().includes(token);
        const itemMatch = (doc.items || []).some(
          item =>
            (item.code || '').toLowerCase().includes(token) ||
            (item.one_one_code || '').toLowerCase().includes(token) ||
            (item.plan_code || '').toLowerCase().includes(token) ||
            (item.supplier_code || '').toLowerCase().includes(token) ||
            (item.description || item.name || '').toLowerCase().includes(token)
        );
        return idMatch || projectMatch || orderMatch || quoteNameMatch || clientMatch || statusMatch || carrierMatch || itemMatch;
      });
    });
  }, [allDocs, activeFilterTab, filterPm, debouncedSearch]);

  // Sorted documents for ledger (defaults to chronological date descending)
  const sortedDocs = useMemo(() => {
    const list = [...filteredDocs];
    list.sort((a, b) => {
      let comp = 0;
      if (sortField === 'id') {
        comp = (a.id || '').localeCompare(b.id || '', undefined, { numeric: true });
      } else if (sortField === 'type') {
        comp = (a.type || '').localeCompare(b.type || '');
      } else if (sortField === 'project') {
        const pA = `${a.projectName || ''} ${a.quote_name || ''} ${a.orderId || ''}`;
        const pB = `${b.projectName || ''} ${b.quote_name || ''} ${b.orderId || ''}`;
        comp = pA.localeCompare(pB);
      } else if (sortField === 'client') {
        comp = (a.projectClient || '').localeCompare(b.projectClient || '');
      } else if (sortField === 'date') {
        const tA = parseDocDateMs(a);
        const tB = parseDocDateMs(b);
        comp = tA - tB;
        // Tie-breaker: sort higher/newer document ID first if on the same date
        if (comp === 0) {
          comp = (a.id || '').localeCompare(b.id || '', undefined, { numeric: true });
        }
      } else if (sortField === 'units') {
        const aQty = (a.items || []).reduce((s, i) => s + (Number(i.qty_packed || i.qty_delivered || i.qtyDelivered || i.qty || 0)), 0);
        const bQty = (b.items || []).reduce((s, i) => s + (Number(i.qty_packed || i.qty_delivered || i.qtyDelivered || i.qty || 0)), 0);
        comp = aQty - bQty;
      } else if (sortField === 'status') {
        const aSt = a.deliveryNoteId ? 'Dispatched' : (a.status || '');
        const bSt = b.deliveryNoteId ? 'Dispatched' : (b.status || '');
        comp = aSt.localeCompare(bSt);
      }
      return sortOrder === 'asc' ? comp : -comp;
    });
    return list;
  }, [filteredDocs, sortField, sortOrder]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder(field === 'date' || field === 'units' || field === 'id' ? 'desc' : 'asc');
    }
  };

  const openDeleteModal = (doc) => {
    if (!doc) return;
    setDeleteModalDoc(doc);
    setDeleteVoidReason('Dispatch cancelled / reversed');
  };

  const closeDeleteModal = () => {
    if (isDeletingDoc) return;
    setDeleteModalDoc(null);
  };

  const handleConfirmDeleteOrVoid = async () => {
    if (!deleteModalDoc) return;
    setIsDeletingDoc(true);
    try {
      if (deleteModalDoc.type === 'packing_list') {
        const res = await fetch(`${API_BASE}/api/logistics/packing-list/${encodeURIComponent(deleteModalDoc.id)}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || 'Delete failed');
        }
      } else {
        const res = await fetch(`${API_BASE}/api/logistics/delivery-note/${encodeURIComponent(deleteModalDoc.id)}/void`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ void_reason: deleteVoidReason || 'Dispatch cancelled / reversed' }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || 'Void failed');
        }
      }
      if (selectedDocId === deleteModalDoc.id) {
        setSelectedDocId(null);
        setSelectedProjectKey(null);
      }
      await refreshProjects();
      setDeleteModalDoc(null);
    } catch (err) {
      alert(err.message || 'Operation failed');
    } finally {
      setIsDeletingDoc(false);
    }
  };

  const renderSortHeader = (label, field, align = 'left', customStyle = {}) => {
    const isActive = sortField === field;
    return (
      <th
        onClick={() => handleSort(field)}
        style={{
          padding: '11px 16px',
          textAlign: align,
          cursor: 'pointer',
          userSelect: 'none',
          whiteSpace: 'nowrap',
          color: isActive ? '#0f172a' : '#64748b',
          fontWeight: 700,
          fontSize: '11px',
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
          background: isActive ? '#f1f5f9' : 'transparent',
          transition: 'all 0.15s ease',
          borderBottom: '1px solid #e2e8f0',
          ...customStyle,
        }}
        title={`Sort by ${label}`}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', justifyContent: align === 'right' ? 'flex-end' : 'flex-start' }}>
          <span>{label}</span>
          {isActive ? (
            sortOrder === 'asc' ? (
              <ArrowUp size={12} style={{ color: '#0f172a' }} />
            ) : (
              <ArrowDown size={12} style={{ color: '#0f172a' }} />
            )
          ) : (
            <ArrowUpDown size={11} style={{ opacity: 0.35 }} />
          )}
        </div>
      </th>
    );
  };

  const activeDoc = useMemo(() => {
    return allDocs.find(d => d.id === selectedDocId) || null;
  }, [allDocs, selectedDocId]);

  // ─── 3-STAGE PACKING LIST WORKBENCH STATE & OPEN HANDLER ─────────────────
  const handleOpenPlModal = (preselectedKey = '', docToEdit = null) => {
    setWorkbenchInitialDoc(docToEdit || null);
    setWorkbenchPreselectedKey(preselectedKey || '');
    setShowPlWorkbench(true);
  };

  // ─── DELIVERY NOTE CREATION, POD UPLOAD & VOID HANDLERS ──────────────────

  const [dnOrderKey, setDnOrderKey] = useState(''); // "projectKey:::orderId"
  const [editingDnDoc, setEditingDnDoc] = useState(null);
  const [dnMode, setDnMode] = useState('from_pl'); // 'from_pl' (95% standard) | 'quick_direct' (5% emergency)
  const [dnSelectedPlIds, setDnSelectedPlIds] = useState({});
  const [dnIncludeBackorders, setDnIncludeBackorders] = useState(true);
  const [dnExcludedPlIds, setDnExcludedPlIds] = useState({});
  const [dnRawOrderItems, setDnRawOrderItems] = useState([]);
  const [dnDirectItems, setDnDirectItems] = useState([]);
  const [dnItemEtas, setDnItemEtas] = useState({});
  const [dnDispatchMethod, setDnDispatchMethod] = useState('Internal Driver');
  const [dnCarrierDriver, setDnCarrierDriver] = useState('');
  const [dnVehicleReg, setDnVehicleReg] = useState('');
  const [dnTrackingNumber, setDnTrackingNumber] = useState('');
  const [dnDeliveryAddress, setDnDeliveryAddress] = useState('');
  const [dnSiteContactName, setDnSiteContactName] = useState('');
  const [dnSiteContactPhone, setDnSiteContactPhone] = useState('');
  const [dnSiteInstructions, setDnSiteInstructions] = useState('');
  const [dnNotes, setDnNotes] = useState('');

  // POD Upload modal state
  const [showPodModal, setShowPodModal] = useState(false);
  const [podTargetDoc, setPodTargetDoc] = useState(null);
  const [podReceivedBy, setPodReceivedBy] = useState('');
  const [podFileUrl, setPodFileUrl] = useState('');
  const [podFileName, setPodFileName] = useState('');

  const handleDnOrderChange = async (compositeKey) => {
    setDnOrderKey(compositeKey);
    setDnOrderDropdownOpen(false);
    setDnSelectedPlIds({});
    setDnExcludedPlIds({});
    setDnIncludeBackorders(true);
    setDnItemEtas({});
    setDnDirectItems([]);
    setDnRawOrderItems([]);

    if (!compositeKey) return;
    const [pKey, oId] = compositeKey.split(':::');
    const order = allOrders.find(o => o.projectKey === pKey && o.id === oId);

    // Pre-fill site contact & address from order/project
    if (order) {
      setDnDeliveryAddress(order.deliveryAddress || order.projectLocation || '');
      setDnSiteContactName(order.clientContact || order.projectClient || '');
      setDnSiteContactPhone(order.clientPhone || order.projectPhone || '');
      // Auto-select the first pending Packing List for 1:1 binding
      const pendingPls = (order.packingLists || []).filter(
        pl => !pl.delivery_note_number && !pl.deliveryNoteId && pl.status !== 'Cancelled'
      );
      if (pendingPls.length > 0) {
        const firstId = pendingPls[0].id || pendingPls[0].document_number;
        setDnSelectedPlIds({ [firstId]: true });
      }
    }

    try {
      const res = await fetch(
        `${API_BASE}/api/logistics/order-items/${encodeURIComponent(oId)}?project_key=${encodeURIComponent(pKey)}`
      );
      if (res.ok) {
        const data = await res.json();
        setDnRawOrderItems(data.items || []);
        if (data.site_address) setDnDeliveryAddress(prev => prev || data.site_address);
        if (data.site_contact_name) setDnSiteContactName(prev => prev || data.site_contact_name);
        if (data.site_contact_phone) setDnSiteContactPhone(prev => prev || data.site_contact_phone);
        setDnDirectItems(
          (data.items || []).map(it => ({
            ...it,
            qty_to_deliver: Number(it.remaining_to_deliver || 0),
            box_number: 'Direct Dispatch',
          }))
        );
      }
    } catch (e) {}
  };

  const handleOpenDnModal = (preselectedKey = '', docToEdit = null) => {
    setEditingDnDoc(docToEdit);
    setDnMode(docToEdit?.items?.some(i => !i.packing_list_number) ? 'quick_direct' : 'from_pl');
    setDnNotes(docToEdit?.notes || '');
    setDnDispatchMethod(docToEdit?.dispatch_method || 'Internal Driver');
    setDnCarrierDriver(docToEdit?.carrier_driver || '');
    setDnVehicleReg(docToEdit?.vehicle_reg || '');
    setDnTrackingNumber(docToEdit?.tracking_number || '');
    setDnDeliveryAddress(docToEdit?.delivery_address || '');
    setDnSiteContactName(docToEdit?.site_contact_name || '');
    setDnSiteContactPhone(docToEdit?.site_contact_phone || '');
    setDnSiteInstructions(docToEdit?.site_instructions || '');
    setDnOrderSearchQuery('');
    setDnIncludeBackorders(docToEdit ? (Array.isArray(docToEdit.outstanding_snapshot) && docToEdit.outstanding_snapshot.length > 0) : true);
    setDnExcludedPlIds({});
    setShowDnModal(true);

    if (docToEdit) {
      const pKey = docToEdit.project_key || docToEdit.projectKey;
      const oId = docToEdit.order_id || docToEdit.orderId;
      setDnOrderKey(`${pKey}:::${oId}`);
      const pls = docToEdit.source_packing_lists || [];
      const selPls = {};
      pls.forEach(p => { selPls[p] = true; });
      setDnSelectedPlIds(selPls);
      if (docToEdit.items && docToEdit.items.length > 0) {
        setDnDirectItems(docToEdit.items.map(it => ({
          ...it,
          qty_to_deliver: Number(it.qty_delivered || it.qty || 0),
          remaining_to_deliver: Number(it.qty_remaining || 0) + Number(it.qty_delivered || 0)
        })));
      }
      // Also load raw order items for accurate live calculations
      fetch(`${API_BASE}/api/logistics/order-items/${encodeURIComponent(oId)}?project_key=${encodeURIComponent(pKey)}`)
        .then(r => r.ok ? r.json() : null)
        .then(d => { if (d?.items) setDnRawOrderItems(d.items); })
        .catch(() => {});
    } else if (preselectedKey) {
      handleDnOrderChange(preselectedKey);
    } else {
      setDnOrderKey('');
      setDnSelectedPlIds({});
      setDnDirectItems([]);
      setDnRawOrderItems([]);
    }
  };

  const getAvailablePls = () => {
    if (!dnOrderKey) return [];
    const [pKey, oId] = dnOrderKey.split(':::');
    const order = allOrders.find(o => o.projectKey === pKey && o.id === oId);
    if (!order) return [];
    const editingDnRef = editingDnDoc?.document_number || editingDnDoc?.id;
    return (order.packingLists || []).filter(
      pl => {
        if (pl.status === 'Cancelled') return false;
        if (!pl.deliveryNoteId && !pl.delivery_note_number) return true;
        if (editingDnRef && (pl.deliveryNoteId === editingDnRef || pl.delivery_note_number === editingDnRef)) return true;
        return false;
      }
    );
  };

  const getAggregatedDnItems = () => {
    const availablePls = getAvailablePls();
    const list = [];
    availablePls.forEach(pl => {
      const plId = pl.id || pl.document_number;
      if (dnSelectedPlIds[plId]) {
        (pl.items || []).forEach(pi => {
          list.push({
            ...pi,
            packing_list_number: plId,
            one_one_code: pi.one_one_code || pi.code || '',
            plan_code: pi.plan_code || pi.type || '',
            supplier_code: pi.supplier_code || pi.code || '',
            qtyDelivered: Number(pi.qty_packed ?? pi.qtyDelivered ?? 0),
            boxNumber: pi.box_number || pi.boxNumber || 'Box 1',
          });
        });
      }
    });
    if (list.length === 0 && editingDnDoc?.items?.length) {
      return (editingDnDoc.items || []).map(pi => ({
        ...pi,
        packing_list_number: pi.packing_list_number || (editingDnDoc.source_packing_lists || [])[0] || '—',
        one_one_code: pi.one_one_code || pi.code || '',
        plan_code: pi.plan_code || pi.type || '',
        supplier_code: pi.supplier_code || pi.code || '',
        qtyDelivered: Number(pi.qty_delivered ?? pi.qtyDelivered ?? pi.qty ?? 0),
        boxNumber: pi.box_number || pi.boxNumber || 'Box 1',
      }));
    }
    return list;
  };

  // Calculate live backorders based on order items, selected target PL, and excluded PLs
  const getComputedBackorderItems = () => {
    if (!dnOrderKey || !dnIncludeBackorders) return [];
    const [pKey, oId] = dnOrderKey.split(':::');
    const order = allOrders.find(o => o.projectKey === pKey && o.id === oId);
    if (!order) return [];

    const selectedPlId = Object.keys(dnSelectedPlIds).find(k => dnSelectedPlIds[k]);
    const targetPl = (order.packingLists || []).find(p => (p.id || p.document_number) === selectedPlId);
    const targetPlItems = targetPl?.items || (editingDnDoc?.items || []);

    // Excluded packing lists
    const excludedPlNumbers = Object.keys(dnExcludedPlIds).filter(k => dnExcludedPlIds[k]);
    const excludedPls = (order.packingLists || []).filter(p => excludedPlNumbers.includes(p.id || p.document_number));

    // Calculate sum of packed items in excluded packing lists
    const excludedQuantitiesByItem = {};
    excludedPls.forEach(pl => {
      (pl.items || []).forEach(it => {
        const key = it.order_item_id || it.one_one_code || it.code;
        if (key) {
          const qty = Number(it.qty_packed ?? it.qtyDelivered ?? 0);
          excludedQuantitiesByItem[key] = (excludedQuantitiesByItem[key] || 0) + qty;
        }
      });
    });

    // Quantities in this target PL
    const thisPlQuantitiesByItem = {};
    targetPlItems.forEach(it => {
      const key = it.order_item_id || it.one_one_code || it.code;
      if (key) {
        const qty = Number(it.qty_packed ?? it.qty_delivered ?? it.qtyDelivered ?? 0);
        thisPlQuantitiesByItem[key] = (thisPlQuantitiesByItem[key] || 0) + qty;
      }
    });

    const list = [];
    (dnRawOrderItems || []).forEach(oi => {
      if (oi.is_credit) return;
      const key = oi.id;
      const codeKey = oi.one_one_code || oi.code;
      const ordered = Number(oi.qty || 0);
      const prevDeliv = Number(oi.delivery_qty || oi.qty_delivered || 0);
      const thisDeliv = thisPlQuantitiesByItem[key] || (codeKey ? thisPlQuantitiesByItem[codeKey] || 0 : 0);
      const excludedDeliv = excludedQuantitiesByItem[key] || (codeKey ? excludedQuantitiesByItem[codeKey] || 0 : 0);

      const remaining = Math.max(0, ordered - (prevDeliv + thisDeliv + excludedDeliv));
      if (remaining > 0) {
        list.push({
          order_item_id: oi.id,
          code: oi.one_one_code || oi.code || '',
          one_one_code: oi.one_one_code || oi.code || '',
          plan_code: oi.type || oi.plan_code || '—',
          description: oi.description || '',
          floor: oi.floor || '',
          area: oi.area || '',
          qty_ordered: ordered,
          qty_remaining: remaining,
          backorder_eta: dnItemEtas[oi.id] || oi.eta || 'TBA',
        });
      }
    });

    return list;
  };

  // Quick Stage Progression: Pick Sheet Ready -> Labeled -> Boxed & Packed
  const handleUpdatePlStage = async (doc, newStage) => {
    if (!doc) return;
    try {
      const res = await fetch(`${API_BASE}/api/logistics/packing-list/${encodeURIComponent(doc.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStage,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Failed to update packing stage');
      }
      await refreshProjects();
    } catch (err) {
      alert(`Error updating packing stage: ${err.message}`);
    }
  };

  const handleSaveDeliveryNote = async (e) => {
    e.preventDefault();
    if (!dnOrderKey) return;
    const [pKey, oId] = dnOrderKey.split(':::');

    const selectedPlNumbers = Object.keys(dnSelectedPlIds).filter(k => dnSelectedPlIds[k]);
    if (!editingDnDoc && dnMode === 'from_pl' && selectedPlNumbers.length === 0) {
      alert('Please select at least one Packing List to generate the Delivery Note.');
      return;
    }

    let directPayloadItems = null;
    if (dnMode === 'quick_direct') {
      const activeDirect = dnDirectItems.filter(it => Number(it.qty_to_deliver) > 0);
      if (!editingDnDoc && activeDirect.length === 0) {
        alert('Please enter a quantity > 0 for at least one item in Quick Direct Delivery mode.');
        return;
      }
      directPayloadItems = activeDirect.map(it => ({
        order_item_id: it.order_item_id,
        one_one_code: it.one_one_code,
        plan_code: it.plan_code,
        supplier_code: it.supplier_code,
        description: it.description,
        floor: it.floor,
        area: it.area,
        material_colour: it.material_colour,
        first_fix: it.first_fix,
        red_list: it.red_list,
        box_number: it.box_number || 'Direct Dispatch',
        qty_ordered: Number(it.qty_ordered || 0),
        qty_delivered: Number(it.qty_to_deliver || 0),
        qty_remaining: Math.max(0, Number(it.remaining_to_deliver || 0) - Number(it.qty_to_deliver || 0)),
        backorder_eta: dnItemEtas[it.order_item_id] || it.eta || '',
      }));
    }

    setIsSavingLogistics(true);
    try {
      const isEdit = !!editingDnDoc;
      const url = isEdit
        ? `${API_BASE}/api/logistics/delivery-note/${encodeURIComponent(editingDnDoc.document_number || editingDnDoc.id)}`
        : `${API_BASE}/api/logistics/delivery-note`;
      const method = isEdit ? 'PUT' : 'POST';

      const computedBackorders = getComputedBackorderItems();
      const excludedPlList = Object.keys(dnExcludedPlIds).filter(k => dnExcludedPlIds[k]);

      const payload = isEdit ? {
        dispatch_method: dnDispatchMethod,
        carrier_driver: dnCarrierDriver,
        vehicle_reg: dnVehicleReg,
        tracking_number: dnTrackingNumber,
        delivery_address: dnDeliveryAddress,
        site_contact_name: dnSiteContactName,
        site_contact_phone: dnSiteContactPhone,
        site_instructions: dnSiteInstructions,
        notes: dnNotes,
        include_backorders: dnIncludeBackorders,
        excluded_backorder_pls: excludedPlList,
        outstanding_snapshot: dnIncludeBackorders ? computedBackorders : [],
      } : {
        project_key: pKey,
        order_id: oId,
        source_packing_lists: dnMode === 'from_pl' ? selectedPlNumbers : [],
        dispatch_method: dnDispatchMethod,
        carrier_driver: dnCarrierDriver,
        vehicle_reg: dnVehicleReg,
        tracking_number: dnTrackingNumber,
        delivery_address: dnDeliveryAddress,
        site_contact_name: dnSiteContactName,
        site_contact_phone: dnSiteContactPhone,
        site_instructions: dnSiteInstructions,
        notes: dnNotes,
        backorder_etas: dnItemEtas,
        items: directPayloadItems,
        include_backorders: dnIncludeBackorders,
        excluded_backorder_pls: excludedPlList,
        outstanding_snapshot: dnIncludeBackorders ? computedBackorders : [],
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `Failed to ${isEdit ? 'update' : 'generate'} Delivery Note`);
      }

      const data = await res.json();
      await refreshProjects();
      setShowDnModal(false);
      setEditingDnDoc(null);
      if (data.delivery_note?.id) {
        setSelectedDocId(data.delivery_note.id);
        setSelectedProjectKey(pKey);
      }
    } catch (err) {
      alert(`Error saving Delivery Note: ${err.message}`);
    } finally {
      setIsSavingLogistics(false);
    }
  };

  // Void / Cancel a Delivery Note or Delete a Pending Packing List
  const handleVoidOrDeleteDoc = async (doc) => {
    if (!doc) return;

    if (doc.type === 'packing_list') {
      if (doc.deliveryNoteId && doc.status !== 'Pending Dispatch') {
        alert(`Packing List ${doc.id} is linked to Delivery Note ${doc.deliveryNoteId}. Void the Delivery Note first to release this Packing List.`);
        return;
      }
      if (!(await window.otoConfirm(`Delete Packing List ${doc.id}?`))) return;
      try {
        const res = await fetch(`${API_BASE}/api/logistics/packing-list/${encodeURIComponent(doc.id)}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || 'Delete failed');
        }
        await refreshProjects();
        if (selectedDocId === doc.id) setSelectedDocId(null);
      } catch (err) {
        alert(err.message);
      }
    } else {
      // Delivery Note -> Full Reversal Void
      const reason = window.prompt(
        `VOID / CANCEL DELIVERY NOTE ${doc.id}\n\nThis will:\n1. Mark ${doc.id} as Cancelled\n2. Release linked Packing Lists (${(doc.packingListIds || []).join(', ') || 'if any'}) back to Pending Dispatch\n3. Reverse delivered quantities on the Order & recalculate Sales Tracker metrics.\n\nEnter reason for voiding:`,
        'Dispatch cancelled / reversed'
      );
      if (reason === null) return;
      try {
        const res = await fetch(`${API_BASE}/api/logistics/delivery-note/${encodeURIComponent(doc.id)}/void`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ void_reason: reason }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || 'Void failed');
        }
        await refreshProjects();
      } catch (err) {
        alert(err.message);
      }
    }
  };

  // Upload Signed POD handler
  const handleOpenPodModal = (doc) => {
    setPodTargetDoc(doc);
    setPodReceivedBy(doc.received_by || doc.site_contact_name || '');
    setPodFileUrl(doc.pod_file_url || '');
    setPodFileName(doc.pod_file_name || '');
    setShowPodModal(true);
  };

  const handlePodFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPodFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setPodFileUrl(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitPod = async (e) => {
    e.preventDefault();
    if (!podTargetDoc) return;
    if (!podFileUrl) {
      alert('Please select a scanned image or PDF of the signed Delivery Note.');
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/logistics/delivery-note/${encodeURIComponent(podTargetDoc.id)}/pod`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pod_file_url: podFileUrl,
          pod_file_name: podFileName || 'Signed_POD',
          received_by: podReceivedBy,
          mark_delivered: true,
        }),
      });
      if (!res.ok) throw new Error('Failed to save POD');
      await refreshProjects();
      setShowPodModal(false);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="animation-fade-in" style={{ width: '100%', maxWidth: '1680px', margin: '0 auto', padding: '0 8px 40px 8px' }}>
      {/* PRINT STYLES */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #print-shipment-canvas, #print-shipment-canvas * {
            visibility: visible !important;
          }
          #print-shipment-canvas {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 20px !important;
            box-shadow: none !important;
            color: black !important;
            background: white !important;
          }
        }
      `}</style>

      {/* TOP HEADER STATUS ROW */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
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
              {getModuleName('logistics', 'Logistics')} Suite
            </span>
            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 500 }}>Warehousing, Argox Labels & Dispatches</span>
          </div>
          <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '10px', letterSpacing: '-0.02em' }}>
            <Truck size={20} style={{ color: '#0f172a' }} />
            Logistics & Warehousing Workspace
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            style={{
              background: '#ffffff',
              border: '1px solid #cbd5e1',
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
              boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
              transition: 'all 0.15s ease'
            }}
            onClick={() => setShowLabelTemplateModal(true)}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#94a3b8'; e.currentTarget.style.background = '#f8fafc'; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.background = '#ffffff'; }}
          >
            <Tag size={14} style={{ color: '#0284c7' }} /> Label Templates & Designer
          </button>
          <button
            style={{
              background: '#ffffff',
              border: '1px solid #cbd5e1',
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
              boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
              transition: 'all 0.15s ease'
            }}
            onClick={() => handleOpenPlModal()}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#94a3b8'; e.currentTarget.style.background = '#f8fafc'; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.background = '#ffffff'; }}
          >
            <Plus size={14} /> New Packing List
          </button>
          <button
            style={{
              background: '#0f172a',
              border: 'none',
              color: '#ffffff',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              height: '34px',
              fontWeight: 600,
              padding: '0 16px',
              borderRadius: '8px',
              cursor: 'pointer',
              boxShadow: '0 1px 2px rgba(15, 23, 42, 0.2)',
              transition: 'all 0.15s ease'
            }}
            onClick={() => handleOpenDnModal()}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#1e293b'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = '#0f172a'; }}
          >
            <Plus size={14} /> New Delivery Note
          </button>
        </div>
      </div>

      {/* EXECUTIVE KPI SUMMARY CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px', marginBottom: '20px' }}>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', display: 'block', marginBottom: '4px' }}>
              Packing Lists (PL)
            </span>
            <div style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace', lineHeight: 1.1 }}>
              {kpiStats.totalPlCount} <span style={{ fontSize: '12px', fontWeight: 500, fontFamily: 'inherit', color: '#64748b' }}>docs</span>
            </div>
            <span style={{ fontSize: '11px', color: '#b45309', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
              <Clock size={11} /> {kpiStats.pendingPlCount} ready for dispatch
            </span>
          </div>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0284c7' }}>
            <ClipboardList size={18} />
          </div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', display: 'block', marginBottom: '4px' }}>
              Delivery Notes (DN)
            </span>
            <div style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace', lineHeight: 1.1 }}>
              {kpiStats.totalDnCount} <span style={{ fontSize: '12px', fontWeight: 500, fontFamily: 'inherit', color: '#64748b' }}>docs</span>
            </div>
            <span style={{ fontSize: '11px', color: '#059669', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
              <CheckCircle2 size={11} /> Active Dispatches
            </span>
          </div>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669' }}>
            <Truck size={18} />
          </div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', display: 'block', marginBottom: '4px' }}>
              Total Units Dispatched
            </span>
            <div style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace', lineHeight: 1.1 }}>
              {kpiStats.totalDispatchedUnits.toLocaleString()} <span style={{ fontSize: '12px', fontWeight: 500, fontFamily: 'inherit', color: '#64748b' }}>units</span>
            </div>
            <span style={{ fontSize: '11px', color: '#64748b', marginTop: '4px', display: 'block' }}>
              Synced to Sales Tracker & Orders
            </span>
          </div>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7c3aed' }}>
            <Package size={18} />
          </div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', display: 'block', marginBottom: '4px' }}>
              Active Projects
            </span>
            <div style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace', lineHeight: 1.1 }}>
              {kpiStats.activeProjectsCount} <span style={{ fontSize: '12px', fontWeight: 500, fontFamily: 'inherit', color: '#64748b' }}>projects</span>
            </div>
            <span style={{ fontSize: '11px', color: '#64748b', marginTop: '4px', display: 'block' }}>
              With active logistics documents
            </span>
          </div>
          <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#d97706' }}>
            <Layers size={18} />
          </div>
        </div>
      </div>
{/* INTEGRATED LOGISTICS CARD */}
      <div className="card" style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: 'var(--bg-primary)', marginBottom: '20px' }}>
        
        {/* TIER 1: FILTER TABS & CONTROL BAR */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', background: '#ffffff', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '2px' }}>
              <button
                type="button"
                onClick={() => setActiveFilterTab('ALL')}
                style={{
                  padding: '6px 14px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: activeFilterTab === 'ALL' ? 700 : 500,
                  background: activeFilterTab === 'ALL' ? '#0f172a' : '#ffffff',
                  color: activeFilterTab === 'ALL' ? '#ffffff' : '#64748b',
                  border: activeFilterTab === 'ALL' ? '1px solid #0f172a' : '1px solid #e2e8f0',
                  cursor: 'pointer',
                  boxShadow: activeFilterTab === 'ALL' ? '0 1px 2px rgba(15,23,42,0.15)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                All Documents ({allDocs.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveFilterTab('PL')}
                style={{
                  padding: '6px 14px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: activeFilterTab === 'PL' ? 700 : 500,
                  background: activeFilterTab === 'PL' ? '#0f172a' : '#ffffff',
                  color: activeFilterTab === 'PL' ? '#ffffff' : '#64748b',
                  border: activeFilterTab === 'PL' ? '1px solid #0f172a' : '1px solid #e2e8f0',
                  cursor: 'pointer',
                  boxShadow: activeFilterTab === 'PL' ? '0 1px 2px rgba(15,23,42,0.15)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                Packing Lists ({kpiStats.totalPlCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveFilterTab('DN')}
                style={{
                  padding: '6px 14px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: activeFilterTab === 'DN' ? 700 : 500,
                  background: activeFilterTab === 'DN' ? '#0f172a' : '#ffffff',
                  color: activeFilterTab === 'DN' ? '#ffffff' : '#64748b',
                  border: activeFilterTab === 'DN' ? '1px solid #0f172a' : '1px solid #e2e8f0',
                  cursor: 'pointer',
                  boxShadow: activeFilterTab === 'DN' ? '0 1px 2px rgba(15,23,42,0.15)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                Delivery Notes ({kpiStats.totalDnCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveFilterTab('PENDING')}
                style={{
                  padding: '6px 14px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: activeFilterTab === 'PENDING' ? 700 : 500,
                  background: activeFilterTab === 'PENDING' ? '#0f172a' : '#ffffff',
                  color: activeFilterTab === 'PENDING' ? '#ffffff' : '#b45309',
                  border: activeFilterTab === 'PENDING' ? '1px solid #0f172a' : '1px solid #fde68a',
                  cursor: 'pointer',
                  boxShadow: activeFilterTab === 'PENDING' ? '0 1px 2px rgba(15,23,42,0.15)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                Ready for Dispatch ({kpiStats.pendingPlCount})
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '12px', alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text"
                placeholder="Search by Document # (e.g. PL-2026-0001, DN-2026-0001), Project, Order, Client, or SKU..."
                style={{
                  paddingLeft: '34px',
                  paddingRight: '30px',
                  height: '34px',
                  fontSize: '12px',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  color: '#0f172a',
                  width: '100%',
                  outline: 'none',
                  transition: 'border-color 0.15s ease'
                }}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0 }}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>Group:</span>
              <select
                style={{
                  height: '34px',
                  padding: '0 10px',
                  fontSize: '12px',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  color: '#0f172a',
                  fontWeight: 500,
                  cursor: 'pointer'
                }}
                value={groupingMode}
                onChange={e => setGroupingMode(e.target.value)}
              >
                <option value="none">Flat Document List</option>
                <option value="project">Group Per Project</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>PM:</span>
              <SearchableFilterDropdown
                value={filterPm}
                onChange={setFilterPm}
                options={uniquePms.filter(p => p !== 'All')}
                allLabel="All PMs"
                width="140px"
              />
            </div>
          </div>
        </div>

        {/* TIER 2: MAIN DOCUMENT LEDGER FULL-BLEED TABLE */}
        <div style={{ padding: '10px 20px', borderBottom: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <FileText size={14} style={{ color: '#0284c7' }} />
            Logistics Documents Ledger ({sortedDocs.length})
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '11px', color: '#64748b' }}>
              Click any column header to sort. Click a document to inspect or print.
            </span>
            <TableViewOptions 
              storageKey="logistics"
              columns={LOGISTICS_TABLE_COLUMNS}
              visibleColumns={visibleColumns}
              onToggleColumn={handleToggleColumn}
              density={tableDensity}
              onChangeDensity={handleChangeDensity}
            />
          </div>
        </div>

        {sortedDocs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-tertiary)', fontSize: '13px' }}>
            <Package size={36} style={{ margin: '0 auto 12px auto', opacity: 0.4 }} />
            <div>No issued packing lists or delivery notes found.</div>
            <span style={{ fontSize: '11px', marginTop: '4px', display: 'block' }}>Click "New Packing List" or "New Delivery Note" above to issue one.</span>
          </div>
        ) : (
          <div style={{ overflowX: 'auto', maxHeight: '68vh', position: 'relative' }}>
            <table className={`table ${tableDensity === 'compact' ? 'density-compact' : ''}`} style={{ width: '100%', borderCollapse: 'collapse', fontSize: tableDensity === 'compact' ? '11px' : '12px', textAlign: 'left', margin: 0 }}>
              <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                <tr style={{ background: '#f8fafc', color: '#64748b', borderBottom: '1px solid #e2e8f0' }}>
                  {renderSortHeader('Document ID', 'id', 'left', { width: '190px' })}
                  {visibleColumns.type !== false && renderSortHeader('Type', 'type', 'left', { width: '130px' })}
                  {visibleColumns.project !== false && renderSortHeader('Project & Order', 'project', 'left', { minWidth: '190px' })}
                  {visibleColumns.client !== false && renderSortHeader('Client / Method', 'client', 'left', { minWidth: '170px' })}
                  {visibleColumns.date !== false && renderSortHeader('Date', 'date', 'left', { width: '110px' })}
                  {visibleColumns.units !== false && renderSortHeader('Items & Units', 'units', 'left', { width: '130px' })}
                  {visibleColumns.status !== false && renderSortHeader('Status & POD', 'status', 'left', { minWidth: '170px' })}
                  <th style={{ padding: '10px 14px', textAlign: 'right', width: '140px', whiteSpace: 'nowrap' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedDocs.map(doc => {
                  const isSelected = doc.id === selectedDocId;
                  const isPL = doc.type === 'packing_list';
                  const isVoided = (doc.status || '').toLowerCase() === 'cancelled';
                  const totalQty = (doc.items || []).reduce((s, i) => s + (Number(i.qty_packed || i.qty_delivered || i.qtyDelivered || i.qty || 0)), 0);
                  const cleanOrderId = doc.orderObj?.poNumber
                    ? `PO #${doc.orderObj.poNumber}`
                    : (doc.orderId || '').replace(/^updated---/, '').replace(/---/g, ' - ');
                  const orderDisplayName = doc.quote_name
                    ? `${doc.quote_name} (${cleanOrderId})`
                    : cleanOrderId;

                  return (
                    <tr
                      key={`${doc.type}_${doc.id}`}
                      onClick={() => {
                        setSelectedDocId(doc.id);
                        setSelectedProjectKey(doc.projectKey);
                      }}
                      className="hover-row"
                      style={{
                        borderBottom: '1px solid var(--border)',
                        background: isSelected ? 'rgba(59, 130, 246, 0.10)' : 'transparent',
                        cursor: 'pointer',
                        opacity: isVoided ? 0.55 : 1,
                      }}
                    >
                      <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                        <div
                          style={{
                            fontFamily: 'monospace',
                            fontWeight: 700,
                            fontSize: '11.5px',
                            color: isVoided ? 'var(--text-tertiary)' : 'var(--text-info)',
                            textDecoration: isVoided ? 'line-through' : 'none',
                            maxWidth: '180px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={doc.id}
                        >
                          {doc.id}
                        </div>
                      </td>
                      <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                        <span style={{
                          fontSize: '10.5px',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: '4px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          background: isPL ? 'rgba(59, 130, 246, 0.12)' : 'rgba(34, 197, 94, 0.12)',
                          color: isPL ? 'var(--text-info)' : 'var(--text-success)',
                          border: isPL ? '1px solid rgba(59, 130, 246, 0.25)' : '1px solid rgba(34, 197, 94, 0.25)',
                        }}>
                          {isPL ? '📦 Packing List' : '🚚 Delivery Note'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px', maxWidth: '210px' }}>
                        <div
                          style={{
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                          title={doc.projectName}
                        >
                          {doc.projectName}
                        </div>
                        <div
                          style={{
                            fontSize: '11px',
                            color: 'var(--text-secondary)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                          title={orderDisplayName}
                        >
                          {doc.quote_name ? (
                            <span>
                              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{doc.quote_name}</span>
                              <span style={{ color: 'var(--text-tertiary)', marginLeft: '4px' }}>({cleanOrderId})</span>
                            </span>
                          ) : (
                            cleanOrderId
                          )}
                        </div>
                      </td>
                      <td style={{ padding: '10px 14px', maxWidth: '180px' }} onClick={e => e.stopPropagation()}>
                        <ClientPeekCard clientName={doc.projectClient} style={{ fontSize: '12px' }} />
                        {!isPL && doc.dispatch_method && (
                          <div
                            style={{
                              fontSize: '10.5px',
                              color: 'var(--text-tertiary)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                            title={`${doc.dispatch_method} ${doc.carrier_driver ? `• ${doc.carrier_driver}` : ''}`}
                          >
                            {doc.dispatch_method} {doc.carrier_driver ? `• ${doc.carrier_driver}` : ''}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '10px 14px', fontFamily: 'monospace', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                        {doc.date}
                      </td>
                      <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{doc.items?.length || 0} lines</span>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginLeft: '4px' }}>({totalQty} pcs)</span>
                      </td>
                      <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                        {isVoided ? (
                          <span style={{ color: 'var(--text-danger)', fontWeight: 700, fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Ban size={12} /> Cancelled / Voided
                          </span>
                        ) : isPL ? (
                          doc.deliveryNoteId ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                              <span style={{ color: 'var(--text-success)', fontWeight: 700, fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                <CheckCircle2 size={12} /> Dispatched
                              </span>
                              <span
                                style={{
                                  fontSize: '10px',
                                  color: 'var(--text-tertiary)',
                                  fontFamily: 'monospace',
                                  maxWidth: '140px',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                                title={`Linked DN: ${doc.deliveryNoteId}`}
                              >
                                DN: {doc.deliveryNoteId.replace(/^DEL-/, '')}
                              </span>
                            </div>
                          ) : doc.status === 'Boxed' || doc.status === 'Boxed & Packed' ? (
                            <span style={{ color: '#10b981', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '2px 8px', borderRadius: '4px', fontWeight: 700, fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <Package size={12} /> Stage 3: Boxed
                            </span>
                          ) : doc.status === 'Labels Printed' || doc.status === 'Labeled' ? (
                            <span style={{ color: 'var(--text-info)', background: 'rgba(59, 130, 246, 0.12)', border: '1px solid rgba(59, 130, 246, 0.3)', padding: '2px 8px', borderRadius: '4px', fontWeight: 700, fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <Tag size={12} /> Stage 2: Labeled
                            </span>
                          ) : (
                            <span style={{ color: '#f59e0b', background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '2px 8px', borderRadius: '4px', fontWeight: 700, fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <ClipboardList size={12} /> Stage 1: Pick Sheet
                            </span>
                          )
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ color: 'var(--text-success)', fontWeight: 600, fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <Truck size={12} /> {doc.status || 'Dispatched'}
                            </span>
                            {doc.pod_received && (
                              <span style={{ fontSize: '10px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '1px 6px', borderRadius: '4px', fontWeight: 700 }}>
                                POD ✓
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', whiteSpace: 'nowrap' }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'inline-flex', gap: '5px', alignItems: 'center', justifyContent: 'flex-end' }}>
                          {/* Edit Packing List - always accessible for any active PL */}
                          {isPL && !isVoided && (
                            <button
                              className="btn btn-ghost btn-xs"
                              title="Edit Packing List (Workbench)"
                              style={{ color: 'var(--text-primary)', border: '1px solid var(--border)', padding: '3px 7px' }}
                              onClick={() => handleOpenPlModal('', doc)}
                            >
                              <Edit3 size={13} />
                            </button>
                          )}
                          {/* Edit Delivery Note - always accessible for any active DN */}
                          {!isPL && !isVoided && (
                            <button
                              className="btn btn-ghost btn-xs"
                              title="Edit Delivery Note (Transport & Site Details)"
                              style={{ color: 'var(--text-primary)', border: '1px solid var(--border)', padding: '3px 7px' }}
                              onClick={() => handleOpenDnModal('', doc)}
                            >
                              <Edit3 size={13} />
                            </button>
                          )}
                          <button
                            className="btn btn-ghost btn-xs"
                            title="Print Thermal Labels (Argox O4-250)"
                            style={{ color: 'var(--text-info)', border: '1px solid rgba(59, 130, 246, 0.3)', padding: '3px 7px' }}
                            onClick={() => handleOpenLabelPrinter(doc)}
                          >
                            <Tag size={13} />
                          </button>
                          {!isPL && !isVoided && (
                            <button
                              className="btn btn-ghost btn-xs"
                              title="Upload / View Signed Proof of Delivery (POD)"
                              style={{ color: doc.pod_received ? '#10b981' : 'var(--text-warning)', border: '1px solid var(--border)', padding: '3px 7px' }}
                              onClick={() => handleOpenPodModal(doc)}
                            >
                              <FileCheck size={13} />
                            </button>
                          )}
                          <button
                            className="btn btn-ghost btn-xs"
                            title="Inspect & Print PDF Document"
                            style={{ color: 'var(--text-info)', border: '1px solid var(--border)', padding: '3px 7px' }}
                            onClick={() => {
                              setSelectedDocId(doc.id);
                              setSelectedProjectKey(doc.projectKey);
                            }}
                          >
                            <Eye size={13} />
                          </button>
                          {!isVoided && (
                            <button
                              className="btn btn-ghost btn-xs"
                              title={isPL ? 'Delete Packing List' : 'Void / Cancel Delivery Note'}
                              style={{ color: 'var(--text-danger)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '3px 7px' }}
                              onClick={() => openDeleteModal(doc)}
                            >
                              {isPL ? <Trash2 size={13} /> : <Ban size={13} />}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ─── CENTERED MODAL: HIGH-FIDELITY PRINTABLE DOCUMENT PREVIEW ────────── */}
      {activeDoc && (
        <LogisticsDocPreviewModal
          activeDoc={activeDoc}
          handleOpenDnModal={handleOpenDnModal}
          handleOpenLabelPrinter={handleOpenLabelPrinter}
          handleOpenPlModal={handleOpenPlModal}
          handleOpenPodModal={handleOpenPodModal}
          handleUpdatePlStage={handleUpdatePlStage}
          openDeleteModal={openDeleteModal}
          setSelectedDocId={setSelectedDocId}
          setSelectedProjectKey={setSelectedProjectKey}
        />
      )}

      {/* ─── 3-STAGE LOGISTICAL PACKING LIST WORKBENCH MODAL ───────────── */}
      {showPlWorkbench && (
        <PackingListWorkbenchModal
          isOpen={showPlWorkbench}
          onClose={() => {
            setShowPlWorkbench(false);
            setWorkbenchInitialDoc(null);
            setWorkbenchPreselectedKey('');
          }}
          initialDoc={workbenchInitialDoc}
          preselectedKey={workbenchPreselectedKey}
          projects={projects}
          allOrders={allOrders}
          labelTemplates={labelTemplates}
          onOpenTemplateManager={() => setShowLabelTemplateModal(true)}
          onSaved={async (savedDoc) => {
            await refreshProjects();
            if (savedDoc?.id) {
              setSelectedDocId(savedDoc.id);
              setSelectedProjectKey(savedDoc.projectKey);
            }
          }}
        />
      )}

      {/* ─── MODAL 2: CREATE OFFICIAL DELIVERY NOTE (DN) WITH DISPATCH METADATA ─── */}
      {showDnModal && (
        <LogisticsCreateDnModal
          allOrders={allOrders}
          dnCarrierDriver={dnCarrierDriver}
          dnDeliveryAddress={dnDeliveryAddress}
          dnDirectItems={dnDirectItems}
          dnDispatchMethod={dnDispatchMethod}
          dnExcludedPlIds={dnExcludedPlIds}
          dnIncludeBackorders={dnIncludeBackorders}
          dnMode={dnMode}
          dnNotes={dnNotes}
          dnOrderDropdownOpen={dnOrderDropdownOpen}
          dnOrderKey={dnOrderKey}
          dnOrderSearchQuery={dnOrderSearchQuery}
          dnSelectedPlIds={dnSelectedPlIds}
          dnSiteContactName={dnSiteContactName}
          dnSiteContactPhone={dnSiteContactPhone}
          dnSiteInstructions={dnSiteInstructions}
          dnTrackingNumber={dnTrackingNumber}
          dnVehicleReg={dnVehicleReg}
          editingDnDoc={editingDnDoc}
          getAggregatedDnItems={getAggregatedDnItems}
          getAvailablePls={getAvailablePls}
          getComputedBackorderItems={getComputedBackorderItems}
          handleDnOrderChange={handleDnOrderChange}
          handleSaveDeliveryNote={handleSaveDeliveryNote}
          isSavingLogistics={isSavingLogistics}
          setDnCarrierDriver={setDnCarrierDriver}
          setDnDeliveryAddress={setDnDeliveryAddress}
          setDnDirectItems={setDnDirectItems}
          setDnDispatchMethod={setDnDispatchMethod}
          setDnExcludedPlIds={setDnExcludedPlIds}
          setDnIncludeBackorders={setDnIncludeBackorders}
          setDnMode={setDnMode}
          setDnNotes={setDnNotes}
          setDnOrderDropdownOpen={setDnOrderDropdownOpen}
          setDnOrderSearchQuery={setDnOrderSearchQuery}
          setDnSelectedPlIds={setDnSelectedPlIds}
          setDnSiteContactName={setDnSiteContactName}
          setDnSiteContactPhone={setDnSiteContactPhone}
          setDnSiteInstructions={setDnSiteInstructions}
          setDnTrackingNumber={setDnTrackingNumber}
          setDnVehicleReg={setDnVehicleReg}
          setEditingDnDoc={setEditingDnDoc}
          setShowDnModal={setShowDnModal}
        />
      )}

      {/* ─── MODAL 3: UPLOAD / VIEW SIGNED PROOF OF DELIVERY (POD) ─────────── */}
      {showPodModal && podTargetDoc && (
        <LogisticsPodModal
          handlePodFileSelect={handlePodFileSelect}
          handleSubmitPod={handleSubmitPod}
          podFileName={podFileName}
          podFileUrl={podFileUrl}
          podReceivedBy={podReceivedBy}
          podTargetDoc={podTargetDoc}
          setPodReceivedBy={setPodReceivedBy}
          setShowPodModal={setShowPodModal}
        />
      )}

      {/* THERMAL LABEL TEMPLATE DESIGNER MODAL */}
      <LabelTemplateModal
        isOpen={showLabelTemplateModal}
        onClose={() => setShowLabelTemplateModal(false)}
        templates={labelTemplates}
        onSaveTemplates={handleSaveTemplates}
      />

      {/* PACKING LIST THERMAL LABEL PRINTER MODAL */}
      {showLabelPrinterModal && labelTargetDoc && (
        <PackingListLabelPrinterModal
          isOpen={showLabelPrinterModal}
          onClose={() => {
            setShowLabelPrinterModal(false);
            setLabelTargetDoc(null);
          }}
          packingList={labelTargetDoc}
          project={projects[labelTargetDoc.projectKey] || { name: labelTargetDoc.projectName, client: labelTargetDoc.projectClient }}
          order={labelTargetDoc.orderObj || { id: labelTargetDoc.orderId }}
          templates={labelTemplates}
          onOpenTemplateManager={() => setShowLabelTemplateModal(true)}
        />
      )}

      {/* ─── SAFE DELETION & VOID CONFIRMATION MODAL ────────────────────────── */}
      {deleteModalDoc && (
        <LogisticsDeleteVoidModal
          closeDeleteModal={closeDeleteModal}
          deleteModalDoc={deleteModalDoc}
          deleteVoidReason={deleteVoidReason}
          handleConfirmDeleteOrVoid={handleConfirmDeleteOrVoid}
          isDeletingDoc={isDeletingDoc}
          setDeleteVoidReason={setDeleteVoidReason}
          setSelectedDocId={setSelectedDocId}
        />
      )}
    </div>
  );
}
