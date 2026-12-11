import React, { useState, useEffect, useMemo, useRef } from 'react';
import { roundCents, formatNum2, formatZAR } from '../utils/currency';
import TakeoffCountUpTab from './takeoff/TakeoffCountUpTab';
import PointFixturesTab from './takeoff/PointFixturesTab';
import TakeoffMatrixTab from './takeoff/TakeoffMatrixTab';
import TakeoffSwapModal from './takeoff/TakeoffSwapModal';
import TakeoffCatalogPickerModal from './takeoff/TakeoffCatalogPickerModal';
import TakeoffSpecPreviewModal from './takeoff/TakeoffSpecPreviewModal';
import TakeoffCopySpecModal from './takeoff/TakeoffCopySpecModal';
import TakeoffLedRunModal from './takeoff/TakeoffLedRunModal';
import TakeoffGenerateBoqModal from './takeoff/TakeoffGenerateBoqModal';
import TakeoffAdHocProductModal from './takeoff/TakeoffAdHocProductModal';
import { 
  Plus, 
  Trash2, 
  Copy, 
  Search, 
  Sparkles, 
  CheckCircle, 
  AlertCircle, 
  Layers, 
  FileSpreadsheet, 
  Save, 
  Sliders, 
  Grid, 
  List, 
  Check, 
  RefreshCw, 
  FileText, 
  Eye, 
  Download, 
  RotateCcw, 
  ArrowRight,
  Maximize2,
  ExternalLink,
  ChevronDown, ChevronRight,
  X,
  Info,
  Compass,
  Zap,
  Printer
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { API_BASE } from '../api_config';
import CadImportModal from './CadImportModal';
import LinearLedBuilder from './takeoff/LinearLedBuilder';
import TrackSystemBuilder from './takeoff/TrackSystemBuilder';
import TakeoffPasteModal from './takeoff/TakeoffPasteModal';

// Standard room suggestions for smart autocomplete
const COMMON_ROOM_SUGGESTIONS = [
  'Entrance Hall', 'Foyer', 'Living Room', 'Dining Room', 'Kitchen', 'Scullery', 'Pantry',
  'Master Bedroom', 'Master Ensuite', 'Master Dressing', 'Bedroom 2', 'Bedroom 3', 'Bedroom 4',
  'Guest Bedroom', 'Guest Bathroom', 'Guest WC / Powder', 'Passage / Hallway', 'Staircase',
  'Study / Home Office', 'TV Lounge', 'Bar / Entertainment', 'Covered Patio', 'Balcony',
  'Terrace', 'Garage', 'Exterior Façade', 'Garden / Pathway', 'Pool Area', 'BOH / Staff'
];

const FLOOR_LEVEL_SUGGESTIONS = [
  'Basement', 'Lower Ground', 'Ground', 'First Floor', 'Second Floor', 'Roof / Terrace', 'Exterior / Garden'
];

const CATEGORY_OPTIONS = [
  { label: 'All Categories', value: 'All' },
  { label: 'Downlights', value: 'Downlight' },
  { label: 'Spotlights', value: 'Spotlight' },
  { label: 'Pendants & Decorative', value: 'Pendant' },
  { label: 'Linear Profiles', value: 'Linear' },
  { label: 'Track Systems', value: 'Track' },
  { label: 'LED Strips', value: 'LEDStrip' },
  { label: 'Exterior / Outdoor', value: 'Outdoor' },
  { label: 'Accessories & Drivers', value: 'Accessory' }
];

const dedupeRunawaySwapRows = (rows) => {
  if (!Array.isArray(rows) || rows.length < 20) return rows;
  const seenSwapKeys = new Set();
  return rows.filter(r => {
    if (!r?.isSwapMinus && !r?.isSwapPlus) return true;
    const key = `${r.isSwapMinus ? 'M' : 'P'}|${r.tag}|${r.area}|${r.qty}|${r.notes}`;
    if (seenSwapKeys.has(key)) return false;
    seenSwapKeys.add(key);
    return true;
  });
};

export default function TakeoffSpecEngine({
  orderId,
  projectKey,
  orderSupplier,
  initialTakeoffData,
  onSaveTakeoffData,
  onGenerateBOQ,
  onCancel,
  orderNotes = '',
  onUpdateOrderNotes = null
}) {
  // Navigation tabs: 'countup' | 'spec' | 'summary'
  const [activeTab, setActiveTab] = useState('countup');

  // Count-Up Rows: [{ id, tag, floor, area, qty, notes }]
  const [countUpRows, setCountUpRows] = useState(() => {
    if (initialTakeoffData && Array.isArray(initialTakeoffData.countUpRows) && initialTakeoffData.countUpRows.length > 0) {
      return dedupeRunawaySwapRows(initialTakeoffData.countUpRows);
    }
    return [
      { id: 'tu-' + Date.now() + '-1', tag: 'DL1', floor: 'Ground', area: 'Kitchen', qty: 6, notes: 'Recessed downlight' },
      { id: 'tu-' + Date.now() + '-2', tag: 'DL1', floor: 'Ground', area: 'Living', qty: 8, notes: 'Recessed downlight' },
      { id: 'tu-' + Date.now() + '-3', tag: 'SP1', floor: 'Ground', area: 'Kitchen Island', qty: 3, notes: 'Pendant light' }
    ];
  });

  // Specifications: { [tag]: { product, customCost, customTrade, customRetail, accessories: [] } }
  const [specifications, setSpecifications] = useState(() => {
    if (initialTakeoffData && initialTakeoffData.specifications && typeof initialTakeoffData.specifications === 'object') {
      return initialTakeoffData.specifications;
    }
    return {};
  });

  // UI & Feedback state
  const [isSaving, setIsSaving] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Search & Filter in Count-Up
  const [countUpSearch, setCountUpSearch] = useState('');
  const [floorFilter, setFloorFilter] = useState('All');

  // Bulk Paste Modal
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteRawText, setPasteRawText] = useState('');
  const [pasteColumnOrder, setPasteColumnOrder] = useState('auto'); // 'auto' | 'natural' | 'tag_first'

  // CAD Drawing Ingestion Modal
  const [showCadModal, setShowCadModal] = useState(false);

  // Specification Section Sub-Tab ('fixtures' | 'leds' | 'tracks')
  const [specSubTab, setSpecSubTab] = useState('fixtures');

  // Summary & Cross-Tabulation Matrix Sub-Tab ('fixtures' | 'leds' | 'tracks' | 'all')
  const [summarySubTab, setSummarySubTab] = useState('fixtures');
  const [matrixSearch, setMatrixSearch] = useState('');
    const [matrixFloorFilter, setMatrixFloorFilter] = useState('All');
  const [hideEmptyRooms, setHideEmptyRooms] = useState(false);

  // Multi-row Selection for Bulk Batch Actions
  const [selectedRowIds, setSelectedRowIds] = useState(new Set());

  // Interactive Matrix Editing State
  const [editingMatrixCell, setEditingMatrixCell] = useState(null);

  // Local Draft Recovery State
  const draftKey = `oto_takeoff_draft_${orderId || 'default'}`;
  const [recoveredDraft, setRecoveredDraft] = useState(null);

  // Check localStorage on mount for unsaved drafts
  useEffect(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.countUpRows) && parsed.countUpRows.length > 0) {
          parsed.countUpRows = dedupeRunawaySwapRows(parsed.countUpRows);
          // If draft is newer than 1 minute ago and has content
          if (Date.now() - (parsed.timestamp || 0) < 7 * 24 * 3600 * 1000) {
            setRecoveredDraft(parsed);
          }
        }
      }
    } catch (e) {
      console.warn("Draft restore check error:", e);
    }
  }, [draftKey]);

  // Save to localStorage when unsaved changes exist
  useEffect(() => {
    if (!hasUnsavedChanges || countUpRows.length === 0) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify({
        countUpRows,
        specifications,
        timestamp: Date.now()
      }));
    } catch (e) {
      // quota or private mode
    }
  }, [countUpRows, specifications, hasUnsavedChanges, draftKey]);

  const handleApplyDraft = () => {
    if (!recoveredDraft) return;
    setCountUpRows(recoveredDraft.countUpRows || []);
    if (recoveredDraft.specifications) {
      setSpecifications(recoveredDraft.specifications);
    }
    setHasUnsavedChanges(true);
    setRecoveredDraft(null);
  };

  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem(draftKey);
    } catch (e) {}
    setRecoveredDraft(null);
  };

  // Count-Up View Mode & Quick Filter States
  const [countUpViewMode, setCountUpViewMode] = useState('flat'); // 'flat' | 'room_grouped'
  const [countUpStatusFilter, setCountUpStatusFilter] = useState('ALL'); // 'ALL' | 'PENDING' | 'MAPPED' | 'LED' | 'TRACK'
  const [collapsedRooms, setCollapsedRooms] = useState(new Set());

  const toggleRoomCollapse = (roomKey) => {
    setCollapsedRooms(prev => {
      const next = new Set(prev);
      if (next.has(roomKey)) next.delete(roomKey);
      else next.add(roomKey);
      return next;
    });
  };

  // Multi-Run Linear LED Calculator helper
  const handleQtyChange = (id, rawVal) => {
    if (typeof rawVal === 'string' && rawVal.includes('+')) {
      const parts = rawVal.split('+').map(p => parseFloat(p.trim())).filter(n => !isNaN(n) && n > 0);
      if (parts.length > 1) {
        const total = Math.round(parts.reduce((a, b) => a + b, 0) * 100) / 100;
        const cutsStr = parts.map(p => `${p.toFixed(2)}m`).join(' + ');
        const runNote = `${parts.length} runs (${cutsStr})`;
        setCountUpRows(prev => prev.map(r => {
          if (r.id !== id) return r;
          const updatedNotes = r.notes
            ? (r.notes.includes('runs (') ? r.notes.replace(/\d+ runs \([^)]+\)/, runNote) : `${r.notes} | ${runNote}`)
            : runNote;
          return {
            ...r,
            qty: total,
            unit: 'm',
            itemType: 'linear_led',
            notes: updatedNotes
          };
        }));
        return;
      }
    }
    handleUpdateRow(id, 'qty', rawVal);
  };

  // Catalog Picker Modal State
  const [catalogModalOpen, setCatalogModalOpen] = useState(false);
  const [takeoffSwapTarget, setTakeoffSwapTarget] = useState(null);
  const [takeoffSwapScope, setTakeoffSwapScope] = useState('ROW_ONLY'); // 'ALL' | 'ROW_ONLY'
  const [takeoffSwapReason, setTakeoffSwapReason] = useState('');
  const [takeoffSwapQty, setTakeoffSwapQty] = useState(1);
  const [takeoffSwapNewTag, setTakeoffSwapNewTag] = useState('');
  const [takeoffSwapNewArea, setTakeoffSwapNewArea] = useState('');
  const [takeoffSwapModalOpen, setTakeoffSwapModalOpen] = useState(false);

  const handleInitiateRowSwap = (row) => {
    const tag = (row.tag || '').trim().toUpperCase();
    const spec = specifications[tag];
    const isConfigured = Boolean(spec?.product || spec?.ledConfig?.profileProduct || spec?.trackConfig?.railProduct);

    // If tag is not configured yet (first-time mapping), open catalog picker directly without modal friction!
    if (!isConfigured) {
      const currentMode = spec?.itemType || row?.itemType || 'fixture';
      if (currentMode === 'linear_led') {
        openCatalogPicker(tag, 'led_profile', 'Linear');
      } else if (currentMode === 'track_system') {
        openCatalogPicker(tag, 'track_rail', 'Track');
      } else {
        openCatalogPicker(tag, 'product');
      }
      return;
    }

    const matchingRowCount = countUpRows.filter(r => (r.tag || '').trim().toUpperCase() === tag).length;
    setTakeoffSwapTarget({
      mode: 'row',
      row,
      tag,
      currentProduct: spec?.product || null,
      matchingRowCount
    });
    setTakeoffSwapScope('ROW_ONLY');
    setTakeoffSwapQty(Math.max(1, Number(row.qty) || 1));
    setTakeoffSwapNewTag('');
    setTakeoffSwapNewArea('');
    setTakeoffSwapReason('');
    setTakeoffSwapModalOpen(true);
  };

  const handleInitiateSpecSwap = (tag, spec) => {
    const matchingRowCount = countUpRows.filter(r => (r.tag || '').trim().toUpperCase() === tag).length;
    setTakeoffSwapTarget({
      mode: 'spec',
      tag,
      currentProduct: spec?.product || null,
      matchingRowCount
    });
    setTakeoffSwapScope('ALL');
    setTakeoffSwapQty(1);
    setTakeoffSwapNewTag('');
    setTakeoffSwapNewArea('');
    setTakeoffSwapReason('');
    setTakeoffSwapModalOpen(true);
  };

  const handleConfirmSwapAndOpenPicker = () => {
    if (!takeoffSwapReason.trim()) {
      alert('Please enter a brief reason for this fitting variation (e.g. Client site request).');
      return;
    }
    const targetTag = takeoffSwapTarget?.tag;
    const currentMode = specifications[targetTag]?.itemType || takeoffSwapTarget?.row?.itemType || 'fixture';
    setTakeoffSwapModalOpen(false);

    if (currentMode === 'linear_led') {
      openCatalogPicker(targetTag, 'led_profile', 'Linear');
    } else if (currentMode === 'track_system') {
      openCatalogPicker(targetTag, 'track_rail', 'Track');
    } else {
      openCatalogPicker(targetTag, 'product');
    }
  };
  const [catalogTargetTag, setCatalogTargetTag] = useState(null);
  const [catalogTargetMode, setCatalogTargetMode] = useState('product'); // 'product' | 'accessory' | 'led_profile' | 'led_strip' | 'led_driver' | 'track_rail' | 'track_spot' | 'track_driver'
  const [catalogTargetSubId, setCatalogTargetSubId] = useState(null);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('All');
  const [catalogResults, setCatalogResults] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(false);

  // Fitting Specifications Modal (Preview before / after adding)
  const [inspectedProduct, setInspectedProduct] = useState(null);
  const [inspectedForTag, setInspectedForTag] = useState(null);

  // Copy Spec to another tag modal
  const [copySourceTag, setCopySourceTag] = useState(null);
  const [copyTargetTag, setCopyTargetTag] = useState('');
  const [showCustomCopyInput, setShowCustomCopyInput] = useState(false);

  // Per-Run LED Runs & Drivers Configurator Modal State (e.g. 'LC', 'LJ')
  const [activeLedRunConfigTag, setActiveLedRunConfigTag] = useState(null);

  // Generate BOQ Modal State
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generateMode, setGenerateMode] = useState('sync'); // 'sync' | 'append' | 'replace'
  const [groupingMode, setGroupingMode] = useState('plan_code'); // 'plan_code' | 'area'
  const [includeRoomSpacers, setIncludeRoomSpacers] = useState(true);

  // Focus ref for auto-focusing newly added rows
  const newRowTagInputRef = useRef(null);

  // In-Order Ad-Hoc Product Creation Modal State
  const [showCreateProductModal, setShowCreateProductModal] = useState(false);
  const [customSku, setCustomSku] = useState('');
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState('Downlight');
  const [customSupplier, setCustomSupplier] = useState(orderSupplier || 'ELDC');
  const [customBrand, setCustomBrand] = useState('Delta Light');
  const [customCostPrice, setCustomCostPrice] = useState('');
  const [customRetailPrice, setCustomRetailPrice] = useState('');
  const [isCreatingProduct, setIsCreatingProduct] = useState(false);

  const handleOpenCreateProduct = () => {
    setCustomSku(catalogSearch.trim() || '');
    setCustomName(catalogSearch.trim() ? catalogSearch.trim() : (catalogTargetTag ? `Custom Fitting (${catalogTargetTag})` : ''));
    setCustomCategory(catalogCategory !== 'All' ? catalogCategory : 'Downlight');
    setCustomSupplier(orderSupplier || 'ELDC');
    setCustomCostPrice('');
    setCustomRetailPrice('');
    setShowCreateProductModal(true);
  };

  const handleCreateCustomProduct = async (e) => {
    e.preventDefault();
    if (!customSku.trim() || !customName.trim()) {
      alert("Please enter both SKU and Description for the custom product.");
      return;
    }
    setIsCreatingProduct(true);
    const costVal = parseFloat(customCostPrice) || 0.0;
    const retailVal = parseFloat(customRetailPrice) || 0.0;

    const payload = {
      sku: customSku.trim(),
      name: customName.trim(),
      category: customCategory || 'Downlight',
      brand: customBrand || 'Delta Light',
      supplier_name: customSupplier || 'ELDC',
      cost_price: costVal,
      retail_price: retailVal,
      trade_price: roundCents(retailVal * 0.9),
      stock_level: 0,
      reorder_level: 10,
      lead_time: '4-6 Weeks',
      origin: 'Import',
      palladium_status: 'PENDING_PALLADIUM',
      source_reference: orderId ? `Order #${orderId}` : 'Takeoff Engine',
      created_by_name: 'Quoter (Takeoff)'
    };

    try {
      const res = await fetch(`${API_BASE}/api/products/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const data = await res.json();
        const created = data.product || { ...payload, id: data.id };
        // Immediately select/map the product to the active tag
        await handleSelectCatalogItem(created);
        setShowCreateProductModal(false);
        setCatalogModalOpen(false);
      } else {
        const err = await res.json().catch(() => ({}));
        alert(`Could not create product: ${err.detail || 'Server error'}`);
      }
    } catch (err) {
      alert(`Network error creating product: ${err.message}`);
    } finally {
      setIsCreatingProduct(false);
    }
  };

  // Mark unsaved changes
  useEffect(() => {
    setHasUnsavedChanges(true);
  }, [countUpRows, specifications]);

  // Debounced catalog search with in-flight cancellation to prevent search jumping
  useEffect(() => {
    if (!catalogModalOpen) return;
    const controller = new AbortController();

    const fetchCatalog = async () => {
      setCatalogLoading(true);
      try {
        const queryParams = [];
        if (catalogSearch.trim()) {
          queryParams.push(`q=${encodeURIComponent(catalogSearch.trim())}`);
        }
        if (catalogCategory && catalogCategory !== 'All') {
          queryParams.push(`category=${encodeURIComponent(catalogCategory)}`);
        }
        const url = `${API_BASE}/api/products/${queryParams.length ? '?' + queryParams.join('&') : ''}`;
        const res = await fetch(url, { signal: controller.signal });
        if (res.ok) {
          const data = await res.json();
          setCatalogResults(Array.isArray(data) ? data : (data.items || []));
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error("Failed to fetch catalog in Takeoff Engine:", err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setCatalogLoading(false);
        }
      }
    };

    const timer = setTimeout(fetchCatalog, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [catalogModalOpen, catalogSearch, catalogCategory]);

  // Track Builder: Link Count-Up Row Picker State
  const [linkPickerTrackTag, setLinkPickerTrackTag] = useState(null);

  // Derived: Unique tags extracted from Count-Up (excluding rows linked into a Track/Assembly)
  const uniqueTags = useMemo(() => {
    const tagsMap = new Map();
    countUpRows.forEach(row => {
      if (row.linkedToTag) return;
      const t = (row.tag || '').trim().toUpperCase();
      if (t) {
        if (!tagsMap.has(t)) {
          tagsMap.set(t, { 
            tag: t, 
            totalQty: 0, 
            totalMeters: 0, 
            unit: row.unit || 'pcs', 
            itemType: row.itemType || 'fixture',
            areas: new Set(), 
            floors: new Set(),
            runs: []
          });
        }
        const info = tagsMap.get(t);
        const q = Math.max(0, Number(row.qty) || 0);
        info.totalQty += q;
        const m = Number(row.lengthMeters) || (row.unit === 'm' ? q : 0);
        info.totalMeters += m;
        if (row.itemType && row.itemType !== 'fixture') {
          info.itemType = row.itemType;
        }
        if (row.unit === 'm') info.unit = 'm';
        if (row.area) info.areas.add(row.area.trim());
        if (row.floor) info.floors.add(row.floor.trim());
        info.runs.push(row);
      }
    });

    return Array.from(tagsMap.values()).map(item => {
      let inferredType = item.itemType || 'fixture';
      if (inferredType === 'fixture') {
        const u = item.tag.toUpperCase();
        if (u.startsWith('L-') || u.startsWith('LED') || u.startsWith('LF_') || u.startsWith('LF-') || u.startsWith('LIN') || item.unit === 'm' || item.totalMeters > 0) {
          inferredType = 'linear_led';
        } else if (u.startsWith('TRK') || u.startsWith('TRACK')) {
          inferredType = 'track_system';
        }
      }
      return {
        ...item,
        itemType: inferredType,
        totalMeters: Math.round(item.totalMeters * 100) / 100,
        areasCount: item.areas.size,
        floorsCount: item.floors.size
      };
    });
  }, [countUpRows]);

  const pointFixtureTags = useMemo(() => {
    return uniqueTags.filter(ut => (specifications[ut.tag]?.itemType || ut.itemType) === 'fixture');
  }, [uniqueTags, specifications]);

  const linearLedTags = useMemo(() => {
    return uniqueTags.filter(ut => (specifications[ut.tag]?.itemType || ut.itemType) === 'linear_led');
  }, [uniqueTags, specifications]);

  const trackSystemTags = useMemo(() => {
    return uniqueTags.filter(ut => (specifications[ut.tag]?.itemType || ut.itemType) === 'track_system');
  }, [uniqueTags, specifications]);

  // Derived: Unique floors
  const uniqueFloors = useMemo(() => {
    const s = new Set();
    countUpRows.forEach(r => { if (r.floor && r.floor.trim()) s.add(r.floor.trim()); });
    return Array.from(s);
  }, [countUpRows]);

  // Target plan tags available for specification copying
  const availableTargetTags = useMemo(() => {
    if (!copySourceTag) return [];
    return uniqueTags.filter(ut => ut.tag !== copySourceTag);
  }, [uniqueTags, copySourceTag]);

  // Dynamic suggestions for Count-Up: user-typed entries automatically appear in lower rows alongside standard presets
  const dynamicFloorSuggestions = useMemo(() => {
    const custom = countUpRows
      .map(r => (r.floor || '').trim())
      .filter(Boolean);
    const seen = new Set();
    const result = [];
    [...custom, ...FLOOR_LEVEL_SUGGESTIONS].forEach(item => {
      const lower = item.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        result.push(item);
      }
    });
    return result;
  }, [countUpRows]);

  const dynamicRoomSuggestions = useMemo(() => {
    const custom = countUpRows
      .map(r => (r.area || '').trim())
      .filter(Boolean);
    const seen = new Set();
    const result = [];
    [...custom, ...COMMON_ROOM_SUGGESTIONS].forEach(item => {
      const lower = item.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        result.push(item);
      }
    });
    return result;
  }, [countUpRows]);

  const dynamicTagSuggestions = useMemo(() => {
    const custom = countUpRows
      .map(r => (r.tag || '').trim().toUpperCase())
      .filter(Boolean);
    return Array.from(new Set(custom));
  }, [countUpRows]);

  // Derived: Stats
  const stats = useMemo(() => {
    const totalRows = countUpRows.length;
    const rawTotalQty = countUpRows.reduce((s, r) => s + (Number(r.qty) || 0), 0);
    const totalQty = Math.round(rawTotalQty * 100) / 100;

    let totalFittingUnits = 0;
    let totalLinearMeters = 0;
    let totalFirstFixCount = 0;
    const uniqueRoomKeys = new Set();

    countUpRows.forEach(r => {
      const q = Number(r.qty) || 0;
      const isLinear = r.unit === 'm' || r.itemType === 'linear_led' || specifications[(r.tag || '').toUpperCase()]?.itemType === 'linear_led';
      if (isLinear) {
        totalLinearMeters += q;
      } else {
        totalFittingUnits += q;
      }
      if (r.firstFix === 'Yes') {
        totalFirstFixCount += (isLinear ? 1 : q);
      }
      if (r.floor || r.area) {
        uniqueRoomKeys.add(`${(r.floor || '').trim()}__${(r.area || '').trim()}`);
      }
    });

    totalFittingUnits = roundCents(totalFittingUnits);
    totalLinearMeters = Math.round(totalLinearMeters * 100) / 100;
    totalFirstFixCount = roundCents(totalFirstFixCount);

    const configuredTags = uniqueTags.filter(ut => {
      const spec = specifications[ut.tag];
      if (!spec) return false;
      const itemType = spec.itemType || ut.itemType || 'fixture';
      if (itemType === 'linear_led') {
        return Boolean(spec.ledConfig?.profileProduct || spec.ledConfig?.stripProduct);
      }
      if (itemType === 'track_system') {
        return Boolean(spec.trackConfig?.railProduct || (spec.trackConfig?.spots && spec.trackConfig.spots.length > 0));
      }
      return Boolean(spec.product);
    }).length;
    
    // Financial estimates
    let estimatedCost = 0;
    let estimatedRetail = 0;

    countUpRows.forEach(row => {
      const tag = (row.tag || '').trim().toUpperCase();
      const spec = specifications[tag];
      const qty = Number(row.qty) || 0;
      const itemType = spec?.itemType || row.itemType || 'fixture';

      if (spec && itemType === 'linear_led') {
        const runOv = spec.ledConfig?.runOverrides?.[row.id] || {};
        const rowLen = Number(row.lengthMeters) || (row.unit === 'm' ? Number(row.qty) : (Number(row.qty) || 3));
        const profMeters = runOv.profileMeters !== undefined ? Number(runOv.profileMeters) : (spec.ledConfig?.profileMeters !== undefined ? Number(spec.ledConfig.profileMeters) : rowLen);
        const stripMeters = runOv.stripMeters !== undefined ? Number(runOv.stripMeters) : (spec.ledConfig?.stripMeters !== undefined ? Number(spec.ledConfig.stripMeters) : rowLen);
        const drvQty = runOv.driverQty !== undefined ? Number(runOv.driverQty) : (spec.ledConfig?.driverQty !== undefined ? Number(spec.ledConfig.driverQty) : 1);

        const drvProd = runOv.driverProduct || spec.ledConfig?.driverProduct;
        const driverKey = runOv.driverSku || (drvProd ? (drvProd.sku || drvProd.one_to_one_code || drvProd.id) : (spec.ledConfig?.driverSku || 'default-driver'));
        const overridePricing = spec.ledConfig?.driverPricing?.[driverKey] || {};

        const profCost = Number(spec.ledConfig?.profileCost !== undefined ? spec.ledConfig.profileCost : (spec.ledConfig?.profileProduct?.cost_price || 0));
        const profRet = Number(spec.ledConfig?.profileRetail !== undefined ? spec.ledConfig.profileRetail : (spec.ledConfig?.profileProduct?.retail_price || 0));
        const stripCost = Number(spec.ledConfig?.stripCost !== undefined ? spec.ledConfig.stripCost : (spec.ledConfig?.stripProduct?.cost_price || 0));
        const stripRet = Number(spec.ledConfig?.stripRetail !== undefined ? spec.ledConfig.stripRetail : (spec.ledConfig?.stripProduct?.retail_price || 0));
        const drvCost = overridePricing.cost !== undefined ? Number(overridePricing.cost) : (runOv.driverCost !== undefined ? Number(runOv.driverCost) : (spec.ledConfig?.driverCost !== undefined ? Number(spec.ledConfig.driverCost) : Number(drvProd?.cost_price || 0)));
        const drvRet = overridePricing.retail !== undefined ? Number(overridePricing.retail) : (runOv.driverRetail !== undefined ? Number(runOv.driverRetail) : (spec.ledConfig?.driverRetail !== undefined ? Number(spec.ledConfig.driverRetail) : Number(drvProd?.retail_price || 0)));

        estimatedCost += (profMeters * profCost) + (stripMeters * stripCost) + (drvQty * drvCost);
        estimatedRetail += (profMeters * profRet) + (stripMeters * stripRet) + (drvQty * drvRet);
      } else if (spec && itemType === 'track_system') {
        const rowLen = Number(row.lengthMeters) || (row.unit === 'm' ? Number(row.qty) : (Number(row.qty) || 3));
        const railMeters = spec.trackConfig?.railMeters !== undefined ? Number(spec.trackConfig.railMeters) : rowLen;
        const drvQty = spec.trackConfig?.driverQty !== undefined ? Number(spec.trackConfig.driverQty) : 1;

        const railCost = Number(spec.trackConfig?.railCost !== undefined ? spec.trackConfig.railCost : (spec.trackConfig?.railProduct?.cost_price || 0));
        const railRet = Number(spec.trackConfig?.railRetail !== undefined ? spec.trackConfig.railRetail : (spec.trackConfig?.railProduct?.retail_price || 0));
        const drvCost = Number(spec.trackConfig?.driverCost !== undefined ? spec.trackConfig.driverCost : (spec.trackConfig?.driverProduct?.cost_price || 0));
        const drvRet = Number(spec.trackConfig?.driverRetail !== undefined ? spec.trackConfig.driverRetail : (spec.trackConfig?.driverProduct?.retail_price || 0));

        let spotsCost = 0;
        let spotsRet = 0;
        if (Array.isArray(spec.trackConfig?.spots)) {
          spec.trackConfig.spots.forEach(sp => {
            spotsCost += (Number(sp.qty || 1) * Number(sp.cost_price || 0));
            spotsRet += (Number(sp.qty || 1) * Number(sp.retail_price || 0));
          });
        }

        estimatedCost += (railMeters * railCost) + spotsCost + (drvQty * drvCost);
        estimatedRetail += (railMeters * railRet) + spotsRet + (drvQty * drvRet);
      } else if (spec && spec.product) {
        const c = spec.customCost !== undefined ? Number(spec.customCost) : Number(spec.product.cost_price || 0);
        const r = spec.customRetail !== undefined ? Number(spec.customRetail) : Number(spec.product.retail_price || 0);
        estimatedCost += (qty * c);
        estimatedRetail += (qty * r);
      }

      // Dynamic accessories across all item types (fixtures, linear leds, tracks)
      if (spec && Array.isArray(spec.accessories)) {
        const runOv = spec.ledConfig?.runOverrides?.[row.id] || {};
        spec.accessories.forEach((acc, aIdx) => {
          const accKey = acc.id || acc.sku || aIdx;
          const defaultUnits = acc.qtyPerFitting !== undefined 
            ? Math.max(0, parseInt(acc.qtyPerFitting, 10) || 0) 
            : (acc.ratio ? Math.max(0, Math.round(Number(acc.ratio))) : 1);
          const mult = itemType === 'fixture' ? qty : 1;
          const runUnits = (itemType === 'linear_led' && runOv.accessories && runOv.accessories[accKey] !== undefined)
            ? Number(runOv.accessories[accKey])
            : defaultUnits;
          const accQty = mult * runUnits;
          const acCost = acc.customCost !== undefined ? Number(acc.customCost) : Number(acc.cost_price || 0);
          const acRet = acc.customRetail !== undefined ? Number(acc.customRetail) : Number(acc.retail_price || 0);
          estimatedCost += (accQty * acCost);
          estimatedRetail += (accQty * acRet);
        });
      }
    });

    const estimatedMargin = estimatedRetail > 0 
      ? Math.round(((estimatedRetail - estimatedCost) / estimatedRetail) * 100)
      : 0;

    return {
      totalRows,
      totalQty,
      totalFittingUnits,
      totalLinearMeters,
      totalFirstFixCount,
      uniqueRoomsCount: uniqueRoomKeys.size,
      uniqueTagsCount: uniqueTags.length,
      configuredTags,
      pendingTags: uniqueTags.length - configuredTags,
      estimatedCost,
      estimatedRetail,
      estimatedMargin
    };
  }, [countUpRows, uniqueTags, specifications]);

  // -------------------------------------------------------------
  // Bulk Multi-Row Operations & Helpers
  // -------------------------------------------------------------
  const toggleSelectRow = (id) => {
    setSelectedRowIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllFiltered = (rowsToToggle) => {
    const allIds = rowsToToggle.map(r => r.id);
    const areAllSelected = allIds.length > 0 && allIds.every(id => selectedRowIds.has(id));
    setSelectedRowIds(prev => {
      const next = new Set(prev);
      if (areAllSelected) {
        allIds.forEach(id => next.delete(id));
      } else {
        allIds.forEach(id => next.add(id));
      }
      return next;
    });
  };

  const handleBatchUpdate = (field, value) => {
    if (selectedRowIds.size === 0) return;
    setCountUpRows(prev => prev.map(r => {
      if (!selectedRowIds.has(r.id)) return r;
      return { ...r, [field]: value };
    }));
    setHasUnsavedChanges(true);
  };

  const handleBatchDelete = async () => {
    if (selectedRowIds.size === 0) return;
    const count = selectedRowIds.size;
    if (await window.otoConfirm(`Are you sure you want to delete ${count} selected takeoff row${count > 1 ? 's' : ''}?`)) {
      setCountUpRows(prev => prev.filter(r => !selectedRowIds.has(r.id)));
      setSelectedRowIds(new Set());
      setHasUnsavedChanges(true);
    }
  };

  // -------------------------------------------------------------
  // Quick Add Room Helper (By Room Mode)
  // -------------------------------------------------------------
  const handleCreateNewRoom = (roomName) => {
    if (!roomName || !roomName.trim()) return;
    const targetFloor = floorFilter !== 'All' ? floorFilter : (countUpRows[countUpRows.length - 1]?.floor || 'Ground');
    handleAddRow({
      floor: targetFloor,
      area: roomName.trim(),
      tag: 'DL1',
      qty: 1
    });
  };

  // -------------------------------------------------------------
  // Tag Specification Copy / Clone Helper (Tab 2)
  // -------------------------------------------------------------
  const handleCopySpecification = (sourceTag, targetTag) => {
    if (!sourceTag || !targetTag || sourceTag === targetTag) return;
    const srcSpec = specifications[sourceTag];
    if (!srcSpec) return;

    setSpecifications(prev => ({
      ...prev,
      [targetTag]: {
        ...JSON.parse(JSON.stringify(srcSpec)),
        tag: targetTag
      }
    }));

    // Also synchronize itemType and unit on count-up rows for targetTag
    const srcItemType = srcSpec.itemType || 'fixture';
    const srcUnit = srcItemType === 'fixture' ? 'pcs' : 'm';
    setCountUpRows(prev => prev.map(r => {
      if ((r.tag || '').trim().toUpperCase() === targetTag) {
        return { ...r, itemType: srcItemType, unit: srcUnit };
      }
      return r;
    }));

    setHasUnsavedChanges(true);
  };

  // -------------------------------------------------------------
  // Bidirectional Matrix Cell Change Helper (Tab 3)
  // -------------------------------------------------------------
  const handleMatrixCellChange = (floor, area, tag, rawVal) => {
    const val = parseFloat(rawVal);
    const normalizedTag = (tag || '').trim().toUpperCase();

    setCountUpRows(prev => {
      const idx = prev.findIndex(r =>
        (r.floor || '').trim().toUpperCase() === (floor || '').trim().toUpperCase() &&
        (r.area || '').trim().toUpperCase() === (area || '').trim().toUpperCase() &&
        (r.tag || '').trim().toUpperCase() === normalizedTag
      );

      if (isNaN(val) || val <= 0) {
        // If 0 or empty and row exists, remove it
        if (idx !== -1) {
          const next = [...prev];
          next.splice(idx, 1);
          return next;
        }
        return prev;
      }

      if (idx !== -1) {
        // Update existing row quantity
        const next = [...prev];
        next[idx] = { ...next[idx], qty: val };
        return next;
      }

      // Create new row
      const specType = specifications[normalizedTag]?.itemType || 'fixture';
      const newRow = {
        id: 'tu-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
        tag: normalizedTag,
        itemType: specType,
        unit: specType === 'fixture' ? 'pcs' : 'm',
        firstFix: 'No',
        floor: floor || 'Ground',
        area: area || 'General',
        qty: val,
        notes: ''
      };
      return [...prev, newRow];
    });

    setHasUnsavedChanges(true);
  };

  // -------------------------------------------------------------
  // Count-Up Row Operations
  // -------------------------------------------------------------
  const handleAddRow = (defaults = {}, focusAfter = true) => {
    const newId = 'tu-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4);
    const newTag = (defaults.tag || '').trim().toUpperCase();
    const existingSpecType = newTag ? specifications[newTag]?.itemType : null;
    const inferredType = defaults.itemType || existingSpecType || 'fixture';
    const newRow = {
      id: newId,
      tag: newTag,
      itemType: inferredType,
      unit: inferredType === 'fixture' ? 'pcs' : 'm',
      firstFix: defaults.firstFix || 'No',
      floor: defaults.floor || '',
      area: defaults.area || '',
      qty: defaults.qty !== undefined ? defaults.qty : '',
      notes: defaults.notes || ''
    };
    setCountUpRows(prev => [...prev, newRow]);

    if (focusAfter) {
      setTimeout(() => {
        if (newRowTagInputRef.current) {
          newRowTagInputRef.current.focus();
        }
      }, 50);
    }
  };

  const handleAddMultipleRows = (count = 5) => {
    const newRows = Array.from({ length: count }, (_, i) => ({
      id: 'tu-' + Date.now() + '-' + i + '-' + Math.random().toString(36).substr(2, 4),
      tag: '',
      itemType: 'fixture',
      unit: 'pcs',
      firstFix: 'No',
      floor: '',
      area: '',
      qty: '',
      notes: ''
    }));
    setCountUpRows(prev => [...prev, ...newRows]);
  };

  const handleUpdateRow = (id, field, value) => {
    if (field === 'itemType') {
      const targetRow = countUpRows.find(r => r.id === id);
      const tag = (targetRow?.tag || '').trim().toUpperCase();
      // Use handleUpdateTagType to synchronize tag specification and all rows with this tag
      if (tag) {
        handleUpdateTagType(tag, value);
        return;
      }
    }

    setCountUpRows(prev => prev.map(r => {
      if (r.id !== id) return r;
      let formattedVal = value;
      let extraUpdates = {};

      if (field === 'tag') {
        formattedVal = (value || '').toUpperCase();
        const existingType = specifications[formattedVal]?.itemType;
        if (existingType) {
          extraUpdates.itemType = existingType;
          extraUpdates.unit = existingType === 'fixture' ? 'pcs' : 'm';
        }
      }
      if (field === 'qty') {
        const parsed = parseFloat(value);
        formattedVal = isNaN(parsed) ? 1 : Math.max(0.01, parsed);
      }
      return { ...r, [field]: formattedVal, ...extraUpdates };
    }));
  };

  const handleDeleteRow = (id) => {
    setCountUpRows(prev => prev.filter(r => r.id !== id));
  };

  const handleDuplicateRow = (id) => {
    const row = countUpRows.find(r => r.id === id);
    if (!row) return;
    const newId = 'tu-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4);
    const idx = countUpRows.findIndex(r => r.id === id);
    const updated = [...countUpRows];
    updated.splice(idx + 1, 0, { ...row, id: newId });
    setCountUpRows(updated);
  };

  const handleClearAllRows = async () => {
    if (await window.otoConfirm("Are you sure you want to clear all Takeoff count-up rows?")) {
      setCountUpRows([]);
    }
  };

  // Enhanced Keyboard Navigation (Desktop Spreadsheet Standard: Arrows, Enter, Tab)
  const handleKeyDown = (e, index, field) => {
    const fields = ['floor', 'area', 'tag', 'qty', 'notes'];
    const currentFieldIndex = fields.indexOf(field);

    if (e.key === 'Enter') {
      e.preventDefault();
      if (index === countUpRows.length - 1) {
        handleAddRow();
        setTimeout(() => {
          const nextRowInput = document.querySelector(`[data-row-index="${index + 1}"][data-field="${field}"]`);
          if (nextRowInput) {
            nextRowInput.focus();
            if (nextRowInput.select) nextRowInput.select();
          }
        }, 50);
      } else {
        const nextInput = document.querySelector(`[data-row-index="${index + 1}"][data-field="${field}"]`);
        if (nextInput) {
          nextInput.focus();
          if (nextInput.select) nextInput.select();
        }
      }
    } else if (e.key === 'ArrowDown') {
      if (index < countUpRows.length - 1) {
        e.preventDefault();
        const nextInput = document.querySelector(`[data-row-index="${index + 1}"][data-field="${field}"]`);
        if (nextInput) {
          nextInput.focus();
          if (nextInput.select) nextInput.select();
        }
      }
    } else if (e.key === 'ArrowUp') {
      if (index > 0) {
        e.preventDefault();
        const prevInput = document.querySelector(`[data-row-index="${index - 1}"][data-field="${field}"]`);
        if (prevInput) {
          prevInput.focus();
          if (prevInput.select) prevInput.select();
        }
      }
    } else if (e.key === 'ArrowRight' && e.target.selectionStart === e.target.value.length) {
      if (currentFieldIndex < fields.length - 1) {
        e.preventDefault();
        const nextField = fields[currentFieldIndex + 1];
        const nextInput = document.querySelector(`[data-row-index="${index}"][data-field="${nextField}"]`);
        if (nextInput) {
          nextInput.focus();
          if (nextInput.select) nextInput.select();
        }
      }
    } else if (e.key === 'ArrowLeft' && e.target.selectionStart === 0) {
      if (currentFieldIndex > 0) {
        e.preventDefault();
        const prevField = fields[currentFieldIndex - 1];
        const prevInput = document.querySelector(`[data-row-index="${index}"][data-field="${prevField}"]`);
        if (prevInput) {
          prevInput.focus();
          if (prevInput.select) prevInput.select();
        }
      }
    }
  };

  // Bulk Paste Parser (handles TSV from Excel, CSV, or spaces)
  const parsePasteRows = (rawText, orderMode = pasteColumnOrder) => {
    if (!rawText || !rawText.trim()) return [];
    const lines = rawText.trim().split(/\r?\n/);
    const parsedRows = [];

    // Header detection & index mapping
    let colMap = null; // { floor, area, tag, type, firstFix, qty, notes }

    const isNumericOrMath = (val) => {
      const s = String(val || '').trim();
      if (!s) return false;
      if (/^\d+(\.\d+)?$/.test(s)) return true;
      if (s.includes('+') && s.split('+').every(p => /^\d+(\.\d+)?$/.test(p.trim()))) return true;
      return false;
    };

    lines.forEach((line, idx) => {
      if (!line.trim()) return;
      let parts = line.split('\t');
      if (parts.length < 2) parts = line.split(',');
      if (parts.length < 2) parts = line.split(';');

      parts = parts.map(p => p.trim());

      // Auto-detect header row
      const lineLower = line.toLowerCase();
      if (idx === 0 && (lineLower.includes('floor') || lineLower.includes('room') || lineLower.includes('area') || lineLower.includes('tag') || lineLower.includes('qty'))) {
        colMap = {};
        parts.forEach((col, cIdx) => {
          const c = col.toLowerCase();
          if (c.includes('floor')) colMap.floor = cIdx;
          else if (c.includes('room') || c.includes('area')) colMap.area = cIdx;
          else if (c.includes('tag') || c.includes('code')) colMap.tag = cIdx;
          else if (c.includes('type')) colMap.type = cIdx;
          else if (c.includes('fix') || c === 'ff') colMap.firstFix = cIdx;
          else if (c.includes('qty') || c.includes('length') || c.includes('count')) colMap.qty = cIdx;
          else if (c.includes('note') || c.includes('mount') || c.includes('desc')) colMap.notes = cIdx;
        });
        return; // skip header row
      }

      let floor = 'Ground';
      let area = 'General';
      let tag = '';
      let rawType = '';
      let rawFirstFix = 'No';
      let rawQty = '1';
      let notes = '';

      if (colMap && colMap.tag !== undefined) {
        // Mapped via explicit header row
        if (colMap.floor !== undefined) floor = parts[colMap.floor] || floor;
        if (colMap.area !== undefined) area = parts[colMap.area] || area;
        tag = (parts[colMap.tag] || '').toUpperCase();
        if (colMap.type !== undefined) rawType = (parts[colMap.type] || '').toLowerCase();
        if (colMap.firstFix !== undefined) rawFirstFix = parts[colMap.firstFix] || 'No';
        if (colMap.qty !== undefined) rawQty = parts[colMap.qty] || '1';
        if (colMap.notes !== undefined) notes = parts[colMap.notes] || '';
      } else {
        // Determine layout: explicit user override or safe heuristic (avoiding 3-letter room names like "Gym")
        let useNaturalLayout = false;
        if (orderMode === 'natural') {
          useNaturalLayout = true;
        } else if (orderMode === 'tag_first') {
          useNaturalLayout = false;
        } else {
          const p0Upper = (parts[0] || '').toUpperCase();
          const p2Upper = (parts[2] || '').toUpperCase();
          const hasFloorKeyword = ['GROUND', 'BASEMENT', 'FIRST', 'SECOND', 'THIRD', 'LEVEL', 'ROOF', 'EXTERIOR', 'GARAGE', 'LOFT', 'MEZZANINE'].some(f => p0Upper.includes(f));
          const p3IsQty = isNumericOrMath(parts[3]);
          const p5IsQty = isNumericOrMath(parts[5]);
          const p2HasDigits = /^[A-Z]{1,4}[-]?[0-9]{1,3}[A-Z]?$/.test(p2Upper);
          const p0HasDigits = /^[A-Z]{1,4}[-]?[0-9]{1,3}[A-Z]?$/.test(p0Upper);

          if (p3IsQty && !p5IsQty && !hasFloorKeyword) {
            useNaturalLayout = false;
          } else if (hasFloorKeyword || p5IsQty || (p2HasDigits && !p0HasDigits)) {
            useNaturalLayout = parts.length >= 3;
          } else {
            useNaturalLayout = false;
          }
        }

        if (useNaturalLayout) {
          floor = parts[0] || 'Ground';
          area = parts[1] || 'General';
          tag = (parts[2] || '').toUpperCase();
          rawType = (parts[3] || '').toLowerCase();
          rawFirstFix = parts[4] || 'No';
          rawQty = parts[5] || '1';
          notes = parts.slice(6).join(' ').trim();
        } else {
          // Legacy Tag-first
          tag = (parts[0] || '').toUpperCase();
          floor = parts[1] || 'Ground';
          area = parts[2] || 'Area ' + (idx + 1);
          rawQty = parts[3] || '1';
          notes = parts[4] || '';
          rawType = (parts[5] || '').toLowerCase();
        }
      }

      // Parse multi-run math or float
      let parsedQty = 1;
      let extraNotes = '';
      if (typeof rawQty === 'string' && rawQty.includes('+')) {
        const cuts = rawQty.split('+').map(p => parseFloat(p.trim())).filter(n => !isNaN(n) && n > 0);
        if (cuts.length > 1) {
          parsedQty = Math.round(cuts.reduce((a, b) => a + b, 0) * 100) / 100;
          extraNotes = `${cuts.length} runs (${cuts.map(c => `${c.toFixed(2)}m`).join(' + ')})`;
        }
      } else {
        parsedQty = Math.max(0.01, parseFloat(rawQty) || 1);
      }

      // Parse First Fix
      const ffLower = (rawFirstFix || '').toLowerCase();
      const firstFix = (ffLower === 'yes' || ffLower === 'y' || ffLower === 'ff' || ffLower.includes('first')) ? 'Yes' : 'No';

      // Inferred or explicit itemType
      let itemType = 'fixture';
      if (rawType.includes('led') || rawType.includes('linear') || rawType.includes('strip')) {
        itemType = 'linear_led';
      } else if (rawType.includes('track')) {
        itemType = 'track_system';
      } else if (rawType.includes('fit') || rawType.includes('downlight') || rawType.includes('spot')) {
        itemType = 'fixture';
      } else {
        const u = tag.toUpperCase();
        const n = notes.toLowerCase();
        if (u.startsWith('LC') || u.startsWith('LJ') || u.startsWith('L-') || u.startsWith('LED') || u.startsWith('LF') || u.startsWith('LIN') || n.includes('strip') || n.includes('extrusion') || n.includes('linear') || extraNotes) {
          itemType = 'linear_led';
        } else if (u.startsWith('TRK') || u.startsWith('TRACK') || n.includes('track')) {
          itemType = 'track_system';
        }
      }

      const finalNotes = notes ? (extraNotes ? `${notes} | ${extraNotes}` : notes) : extraNotes;

      if (tag) {
        parsedRows.push({
          id: 'tu-paste-' + Date.now() + '-' + idx,
          tag,
          itemType,
          unit: itemType === 'fixture' ? 'pcs' : 'm',
          firstFix,
          floor,
          area,
          qty: parsedQty,
          notes: finalNotes
        });
      }
    });

    return parsedRows;
  };

  const handleProcessPaste = () => {
    if (!pasteRawText.trim()) {
      setShowPasteModal(false);
      return;
    }
    const parsedRows = parsePasteRows(pasteRawText, pasteColumnOrder);

    if (parsedRows.length > 0) {
      setCountUpRows(prev => [...prev, ...parsedRows]);
      alert(`Successfully imported ${parsedRows.length} count-up lines from clipboard!`);
    } else {
      alert("Could not parse rows. Please ensure columns include Floor, Room, Tag, and Quantity.");
    }
    setPasteRawText('');
    setShowPasteModal(false);
  };

    // CAD Import Handler (Append or Replace)
  const handleCadImport = (items, mode) => {
    if (!items || !items.length) return;
    const newRows = items.map((item, idx) => ({
      id: 'tu-cad-' + Date.now() + '-' + idx,
      tag: (item.tag || '').trim().toUpperCase(),
      floor: (item.floor || 'Ground').trim(),
      area: (item.area || 'Landscape').trim(),
      qty: Math.max(0.01, parseFloat(item.qty) || 1),
      unit: item.unit || (item.itemType === 'linear_led' || item.itemType === 'track_system' ? 'm' : 'pcs'),
      itemType: item.itemType || 'fixture',
      lengthMeters: Number(item.lengthMeters) || 0,
      runIndex: Number(item.runIndex) || 0,
      firstFix: item.firstFix || (item.notes?.includes('First Fix') ? 'Yes' : 'No'),
      level: item.level || 'HL',
      notes: item.notes || ''
    }));

    if (mode === 'replace') {
      setCountUpRows(newRows);
    } else {
      setCountUpRows(prev => [...prev, ...newRows]);
    }
    setHasUnsavedChanges(true);
  };

  // -------------------------------------------------------------
  // Specification Mapping & Dynamic Accessories
  // -------------------------------------------------------------
  const openCatalogPicker = (tag, mode = 'product', defaultCategory = 'All', subId = null) => {
    setCatalogTargetTag(tag);
    setCatalogTargetMode(mode);
    setCatalogTargetSubId(subId);
    setCatalogSearch('');
    setCatalogCategory(defaultCategory);
    setCatalogModalOpen(true);
  };

  const handleSelectCatalogItem = async (product, targetTag = null, skipSwapCheck = false) => {
    const activeTag = targetTag || catalogTargetTag;
    if (!activeTag) return;

    if (catalogTargetMode === 'product') {
      // Log variation audit if triggered from swap flow
      if (!skipSwapCheck && takeoffSwapTarget && orderId) {
        try {
          const prevProduct = takeoffSwapTarget.currentProduct;
          const origCode = prevProduct?.sku || prevProduct?.one_to_one_code || takeoffSwapTarget.tag;
          const repCode = product.sku || product.one_to_one_code || product.name;
          const diffVal = (Number(product.retail_price || 0)) - (Number(prevProduct?.retail_price || 0));

          fetch(`${API_BASE}/api/orders/${orderId}/audit-logs`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'ITEM_SWAPPED',
              reason: takeoffSwapReason || 'Fitting variation executed from Takeoff & Specification Engine',
              room: takeoffSwapTarget.row?.area || 'Takeoff Scope',
              item_code: repCode,
              item_description: `Takeoff Swap: ${origCode} -> ${repCode}`,
              retail_delta: diffVal,
              performed_by: 'Dani (PM)'
            })
          }).catch(err => console.error('Error logging takeoff swap audit:', err));
        } catch (e) {
          console.error('Audit log failed:', e);
        }
      }

      // If scope was ROW_ONLY, keep original row untouched and insert Minus (-) and Plus (+) rows!
      if (!skipSwapCheck && takeoffSwapTarget && takeoffSwapTarget.mode === 'row' && takeoffSwapScope === 'ROW_ONLY' && takeoffSwapTarget.row) {
        const origRow = takeoffSwapTarget.row;
        const origTag = takeoffSwapTarget.tag;
        const swapQty = Math.min(Math.max(1, Number(takeoffSwapQty) || 1), Math.max(1, Number(origRow.qty) || 1));
        const customTag = (takeoffSwapNewTag || '').trim().toUpperCase();
        let finalNewTag = customTag || origTag;
        if (!customTag) {
          let altIdx = 1;
          finalNewTag = `${origTag}.${altIdx}`;
          while (countUpRows.some(r => (r.tag || '').toUpperCase() === finalNewTag)) {
            altIdx++;
            finalNewTag = `${origTag}.${altIdx}`;
          }
        }
        const targetArea = (takeoffSwapNewArea || '').trim() || origRow.area;
        const repCode = product.sku || product.one_to_one_code || product.name;

        const minusRow = {
          ...origRow,
          id: `tu-crd-${Date.now()}`,
          qty: -swapQty,
          isSwapMinus: true,
          notes: `MINUS (-${swapQty}): Swapped out for ${repCode} (${finalNewTag}). ${takeoffSwapReason || ''}`.trim()
        };
        const plusRow = {
          ...origRow,
          id: `tu-add-${Date.now() + 1}`,
          tag: finalNewTag,
          area: targetArea,
          qty: swapQty,
          isSwapPlus: true,
          notes: `PLUS (+${swapQty}): Variation from ${origTag} (${origRow.area || 'Room'}). ${takeoffSwapReason || ''}`.trim()
        };

        setCountUpRows(prev => {
          const idx = prev.findIndex(r => r.id === origRow.id);
          if (idx === -1) return [...prev, minusRow, plusRow];
          const copy = [...prev];
          copy.splice(idx + 1, 0, minusRow, plusRow);
          return copy;
        });
        setHasUnsavedChanges(true);
        setTakeoffSwapTarget(null);
        // Configure specification for the new Plus tag (skipSwapCheck=true to prevent recursion!)
        return handleSelectCatalogItem(product, finalNewTag, true);
      }

      setTakeoffSwapTarget(null);

      // 1. Fetch linked accessories from DB
      let fetchedAccessories = [];
      try {
        const accRes = await fetch(`${API_BASE}/api/products/${product.id}/accessories`);
        if (accRes.ok) {
          const accData = await accRes.json();
          if (Array.isArray(accData)) {
            fetchedAccessories = accData.map(a => ({
              ...a,
              product: a,
              id: a.accessory_product_id || a.id,
              sku: a.sku,
              name: a.name,
              category: 'Accessory',
              cost_price: a.cost_price || 0,
              retail_price: a.retail_price || 0,
              customCost: a.cost_price || 0,
              customRetail: a.retail_price || 0,
              qtyPerFitting: 1,
              ratio: 1.0,
              isDefault: true
            }));
          }
        }
      } catch (e) {
        console.warn("Could not load product accessories from DB:", e);
      }

      // Check if external driver needed
      if (
        product.driver_spec && 
        (!product.driver_incl || product.driver_incl.toLowerCase() !== 'yes') &&
        fetchedAccessories.length === 0
      ) {
        fetchedAccessories.push({
          id: 'acc-drv-' + Date.now(),
          sku: 'REMOTE-DRIVER',
          name: `Remote Driver (${product.driver_spec})`,
          category: 'Accessory',
          cost_price: 150,
          retail_price: 280,
          customCost: 150,
          customRetail: 280,
          qtyPerFitting: 1,
          ratio: 1.0,
          isDefault: true
        });
      }

      setSpecifications(prev => ({
        ...prev,
        [activeTag]: {
          product,
          customCost: product.cost_price !== undefined ? Number(product.cost_price) : 0,
          customTrade: product.trade_price !== undefined ? Number(product.trade_price) : 0,
          customRetail: product.retail_price !== undefined ? Number(product.retail_price) : 0,
          accessories: fetchedAccessories
        }
      }));
    } else if (catalogTargetMode === 'accessory') {
      const newAcc = {
        ...product,
        id: product.id,
        product: product,
        sku: product.sku || product.one_to_one_code || product.name,
        name: product.client_description || product.name,
        category: product.category || 'Accessory',
        cost_price: product.cost_price || 0,
        retail_price: product.retail_price || 0,
        customCost: product.cost_price || 0,
        customRetail: product.retail_price || 0,
        qtyPerFitting: 1,
        ratio: 1.0,
        isDefault: false
      };

      setSpecifications(prev => {
        const currentSpec = prev[activeTag] || { 
          product: null, 
          customCost: 0, 
          customTrade: 0, 
          customRetail: 0, 
          accessories: [] 
        };
        return {
          ...prev,
          [activeTag]: {
            ...currentSpec,
            accessories: [...(currentSpec.accessories || []), newAcc]
          }
        };
      });
    } else if (catalogTargetMode === 'led_profile') {
      setSpecifications(prev => {
        const current = prev[activeTag] || {};
        const ledConfig = current.ledConfig || {};
        return {
          ...prev,
          [activeTag]: {
            ...current,
            itemType: 'linear_led',
            ledConfig: {
              ...ledConfig,
              profileProduct: product,
              profileName: product.client_description || product.name,
              profileSku: product.sku || product.one_to_one_code,
              profileCost: product.cost_price !== undefined ? Number(product.cost_price) : 0,
              profileTrade: product.trade_price !== undefined ? Number(product.trade_price) : 0,
              profileRetail: product.retail_price !== undefined ? Number(product.retail_price) : 0
            }
          }
        };
      });
    } else if (catalogTargetMode === 'led_strip') {
      setSpecifications(prev => {
        const current = prev[activeTag] || {};
        const ledConfig = current.ledConfig || {};
        const w = parseFloat(product.wattage) || ledConfig.stripWattsPerMeter || 14.4;
        return {
          ...prev,
          [activeTag]: {
            ...current,
            itemType: 'linear_led',
            ledConfig: {
              ...ledConfig,
              stripProduct: product,
              stripName: product.client_description || product.name,
              stripSku: product.sku || product.one_to_one_code,
              stripWattsPerMeter: w,
              stripCost: product.cost_price !== undefined ? Number(product.cost_price) : 0,
              stripTrade: product.trade_price !== undefined ? Number(product.trade_price) : 0,
              stripRetail: product.retail_price !== undefined ? Number(product.retail_price) : 0
            }
          }
        };
      });
    } else if (catalogTargetMode === 'led_driver') {
      setSpecifications(prev => {
        const current = prev[activeTag] || {};
        const ledConfig = current.ledConfig || {};
        const w = parseFloat(product.wattage) || ledConfig.driverWattage || 150;
        return {
          ...prev,
          [activeTag]: {
            ...current,
            itemType: 'linear_led',
            ledConfig: {
              ...ledConfig,
              driverProduct: product,
              driverName: product.client_description || product.name,
              driverSku: product.sku || product.one_to_one_code,
              driverWattage: w,
              driverCost: product.cost_price !== undefined ? Number(product.cost_price) : 0,
              driverTrade: product.trade_price !== undefined ? Number(product.trade_price) : 0,
              driverRetail: product.retail_price !== undefined ? Number(product.retail_price) : 0
            }
          }
        };
      });
    } else if (catalogTargetMode === 'track_rail') {
      setSpecifications(prev => {
        const current = prev[activeTag] || {};
        const trackConfig = current.trackConfig || {};
        const existingRails = Array.isArray(trackConfig.rails)
          ? trackConfig.rails
          : (trackConfig.railProduct ? [{
              id: 'rail-legacy-' + Date.now(),
              product: trackConfig.railProduct,
              name: trackConfig.railName || trackConfig.railProduct.client_description || trackConfig.railProduct.name,
              sku: trackConfig.railSku || trackConfig.railProduct.sku || trackConfig.railProduct.one_to_one_code,
              meters: trackConfig.railMeters !== undefined ? Number(trackConfig.railMeters) : 1,
              cost_price: trackConfig.railCost !== undefined ? Number(trackConfig.railCost) : (trackConfig.railProduct.cost_price || 0),
              trade_price: trackConfig.railTrade !== undefined ? Number(trackConfig.railTrade) : (trackConfig.railProduct.trade_price || 0),
              retail_price: trackConfig.railRetail !== undefined ? Number(trackConfig.railRetail) : (trackConfig.railProduct.retail_price || 0),
              image_url: trackConfig.railProduct.image_url || ''
            }] : []);
        const parseProfileLengthMeters = (prod) => {
          if (!prod) return null;
          const text = `${prod.dimensions || ''} ${prod.client_description || ''} ${prod.name || ''} ${prod.sku || ''}`;
          const mmMatch = text.match(/(\d+(?:\.\d+)?)\s*mm\b/i);
          if (mmMatch) {
            const mmVal = parseFloat(mmMatch[1]);
            if (mmVal >= 500 && mmVal <= 10000) return Math.round((mmVal / 1000) * 100) / 100;
          }
          const mMatch = text.match(/\b(\d+(?:\.\d+)?)\s*m\b/i);
          if (mMatch) {
            const mVal = parseFloat(mMatch[1]);
            if (mVal >= 0.5 && mVal <= 10) return mVal;
          }
          return null;
        };
        const detectedLen = parseProfileLengthMeters(product) || 1;
        const newRail = {
          id: 'rail-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
          product,
          name: product.client_description || product.name,
          sku: product.sku || product.one_to_one_code,
          pieceLength: detectedLen,
          qty: 1,
          meters: detectedLen,
          cost_price: product.cost_price !== undefined ? Number(product.cost_price) : 0,
          trade_price: product.trade_price !== undefined ? Number(product.trade_price) : 0,
          retail_price: product.retail_price !== undefined ? Number(product.retail_price) : 0,
          image_url: product.image_url || ''
        };
        const nextRails = [...existingRails, newRail];
        return {
          ...prev,
          [activeTag]: {
            ...current,
            itemType: 'track_system',
            trackConfig: {
              ...trackConfig,
              rails: nextRails,
              railProduct: nextRails[0].product,
              railName: nextRails[0].name,
              railSku: nextRails[0].sku,
              railCost: nextRails[0].cost_price,
              railTrade: nextRails[0].trade_price,
              railRetail: nextRails[0].retail_price
            }
          }
        };
      });
    } else if (catalogTargetMode === 'track_spot') {
      setSpecifications(prev => {
        const current = prev[activeTag] || {};
        const trackConfig = current.trackConfig || {};
        const currentSpots = trackConfig.spots || [];
        const newSpot = {
          id: 'spot-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
          productId: product.id,
          product: product,
          name: product.client_description || product.name,
          sku: product.sku || product.one_to_one_code,
          qty: 1,
          beamAngle: product.beam_angle || '24°',
          cct: product.color_temperature || product.cct || '3000K',
          wattage: parseFloat(product.wattage) || 12,
          cost_price: product.cost_price !== undefined ? Number(product.cost_price) : 0,
          trade_price: product.trade_price !== undefined ? Number(product.trade_price) : 0,
          retail_price: product.retail_price !== undefined ? Number(product.retail_price) : 0,
          image_url: product.image_url || ''
        };
        return {
          ...prev,
          [activeTag]: {
            ...current,
            itemType: 'track_system',
            trackConfig: {
              ...trackConfig,
              spots: [...currentSpots, newSpot]
            }
          }
        };
      });
    } else if (catalogTargetMode === 'led_run_driver') {
      const runId = catalogTargetSubId;
      if (runId) {
        setSpecifications(prev => {
          const current = prev[activeTag] || {};
          const ledConfig = current.ledConfig || {};
          const runOverrides = { ...(ledConfig.runOverrides || {}) };
          const existingRun = runOverrides[runId] || {};
          runOverrides[runId] = {
            ...existingRun,
            driverProduct: product,
            driverName: product.client_description || product.name,
            driverSku: product.sku || product.one_to_one_code,
            driverWattage: parseFloat(product.wattage) || existingRun.driverWattage || 60,
            driverCost: product.cost_price !== undefined ? Number(product.cost_price) : 0,
            driverTrade: product.trade_price !== undefined ? Number(product.trade_price) : 0,
            driverRetail: product.retail_price !== undefined ? Number(product.retail_price) : 0
          };
          return {
            ...prev,
            [activeTag]: {
              ...current,
              itemType: 'linear_led',
              ledConfig: {
                ...ledConfig,
                runOverrides
              }
            }
          };
        });
      }
    } else if (catalogTargetMode === 'track_driver') {
      setSpecifications(prev => {
        const current = prev[activeTag] || {};
        const trackConfig = current.trackConfig || {};
        const existingDrivers = Array.isArray(trackConfig.drivers)
          ? trackConfig.drivers
          : (trackConfig.driverProduct ? [{
              id: 'drv-legacy-' + Date.now(),
              product: trackConfig.driverProduct,
              name: trackConfig.driverName || trackConfig.driverProduct.client_description || trackConfig.driverProduct.name,
              sku: trackConfig.driverSku || trackConfig.driverProduct.sku || trackConfig.driverProduct.one_to_one_code,
              qty: trackConfig.driverQty !== undefined ? Number(trackConfig.driverQty) : 1,
              wattage: parseFloat(trackConfig.driverProduct.wattage) || 150,
              cost_price: trackConfig.driverCost !== undefined ? Number(trackConfig.driverCost) : (trackConfig.driverProduct.cost_price || 0),
              trade_price: trackConfig.driverTrade !== undefined ? Number(trackConfig.driverTrade) : (trackConfig.driverProduct.trade_price || 0),
              retail_price: trackConfig.driverRetail !== undefined ? Number(trackConfig.driverRetail) : (trackConfig.driverProduct.retail_price || 0),
              image_url: trackConfig.driverProduct.image_url || ''
            }] : []);
        const newDrv = {
          id: 'drv-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
          product,
          name: product.client_description || product.name,
          sku: product.sku || product.one_to_one_code,
          qty: 1,
          wattage: parseFloat(product.wattage) || 150,
          cost_price: product.cost_price !== undefined ? Number(product.cost_price) : 0,
          trade_price: product.trade_price !== undefined ? Number(product.trade_price) : 0,
          retail_price: product.retail_price !== undefined ? Number(product.retail_price) : 0,
          image_url: product.image_url || ''
        };
        const nextDrivers = [...existingDrivers, newDrv];
        return {
          ...prev,
          [activeTag]: {
            ...current,
            itemType: 'track_system',
            trackConfig: {
              ...trackConfig,
              drivers: nextDrivers,
              driverProduct: nextDrivers[0].product,
              driverName: nextDrivers[0].name,
              driverSku: nextDrivers[0].sku,
              driverCost: nextDrivers[0].cost_price,
              driverTrade: nextDrivers[0].trade_price,
              driverRetail: nextDrivers[0].retail_price
            }
          }
        };
      });
    }

    setCatalogModalOpen(false);
    setInspectedProduct(null);
  };

  const handleInspectItem = async (item, tag = null) => {
    if (!item) return;
    setInspectedForTag(tag);
    const targetProduct = item.product || item;
    setInspectedProduct(targetProduct);

    if (targetProduct.id && typeof targetProduct.id === 'number') {
      try {
        const res = await fetch(`${API_BASE}/api/products/${targetProduct.id}`);
        if (res.ok) {
          const fullProd = await res.json();
          if (fullProd && (fullProd.id || fullProd.sku)) {
            setInspectedProduct(prev => (prev && prev.id === targetProduct.id ? { ...prev, ...fullProd } : prev));
          }
        }
      } catch (err) {
        console.warn('Could not fetch full product details for inspector:', err);
      }
    }
  };

  const handleClearLedComponent = (tag, componentKey) => {
    setSpecifications(prev => {
      const cur = prev[tag] || {};
      const ledCfg = { ...(cur.ledConfig || {}) };
      if (componentKey === 'profile') {
        delete ledCfg.profileProduct;
        delete ledCfg.profileSku;
        delete ledCfg.profileName;
        delete ledCfg.profileCost;
        delete ledCfg.profileTrade;
        delete ledCfg.profileRetail;
        delete ledCfg.profileMeters;
      } else if (componentKey === 'strip') {
        delete ledCfg.stripProduct;
        delete ledCfg.stripSku;
        delete ledCfg.stripName;
        delete ledCfg.stripCost;
        delete ledCfg.stripTrade;
        delete ledCfg.stripRetail;
        delete ledCfg.stripMeters;
        delete ledCfg.stripWattsPerMeter;
      } else if (componentKey === 'driver') {
        delete ledCfg.driverProduct;
        delete ledCfg.driverSku;
        delete ledCfg.driverName;
        delete ledCfg.driverCost;
        delete ledCfg.driverTrade;
        delete ledCfg.driverRetail;
        delete ledCfg.driverQty;
        delete ledCfg.driverWattage;
      }
      return {
        ...prev,
        [tag]: {
          ...cur,
          ledConfig: ledCfg
        }
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleClearTrackComponent = (tag, componentKey) => {
    setSpecifications(prev => {
      const cur = prev[tag] || {};
      const trackCfg = { ...(cur.trackConfig || {}) };
      if (componentKey === 'rail') {
        delete trackCfg.railProduct;
        delete trackCfg.railSku;
        delete trackCfg.railName;
        delete trackCfg.railCost;
        delete trackCfg.railTrade;
        delete trackCfg.railRetail;
        delete trackCfg.railMeters;
      } else if (componentKey === 'driver') {
        delete trackCfg.driverProduct;
        delete trackCfg.driverSku;
        delete trackCfg.driverName;
        delete trackCfg.driverCost;
        delete trackCfg.driverTrade;
        delete trackCfg.driverRetail;
        delete trackCfg.driverQty;
      }
      return {
        ...prev,
        [tag]: {
          ...cur,
          trackConfig: trackCfg
        }
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleUpdateTagType = (tag, newType) => {
    setSpecifications(prev => {
      const cur = prev[tag] || {};
      return {
        ...prev,
        [tag]: {
          ...cur,
          itemType: newType
        }
      };
    });
    setCountUpRows(prev => prev.map(r => {
      if ((r.tag || '').trim().toUpperCase() === tag) {
        return {
          ...r,
          itemType: newType,
          unit: newType === 'fixture' ? 'pcs' : 'm'
        };
      }
      return r;
    }));
    setHasUnsavedChanges(true);
  };

  const handleUpdateLedConfig = (tag, field, value) => {
    setSpecifications(prev => {
      const cur = prev[tag] || {};
      const ledConfig = cur.ledConfig || {};
      return {
        ...prev,
        [tag]: {
          ...cur,
          itemType: 'linear_led',
          ledConfig: {
            ...ledConfig,
            [field]: value
          }
        }
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleUpdateLedRunOverride = (tag, runId, field, value) => {
    setSpecifications(prev => {
      const cur = prev[tag] || {};
      const ledConfig = cur.ledConfig || {};
      const runOverrides = { ...(ledConfig.runOverrides || {}) };
      const existing = runOverrides[runId] || {};
      runOverrides[runId] = {
        ...existing,
        [field]: value
      };
      return {
        ...prev,
        [tag]: {
          ...cur,
          itemType: 'linear_led',
          ledConfig: {
            ...ledConfig,
            runOverrides
          }
        }
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleUpdateLedRunAccessoryQty = (tag, runId, accKey, qty) => {
    setSpecifications(prev => {
      const cur = prev[tag] || {};
      const ledConfig = cur.ledConfig || {};
      const runOverrides = { ...(ledConfig.runOverrides || {}) };
      const existing = runOverrides[runId] || {};
      const existingAccs = { ...(existing.accessories || {}) };
      existingAccs[accKey] = Math.max(0, parseInt(qty, 10) || 0);

      runOverrides[runId] = {
        ...existing,
        accessories: existingAccs
      };
      return {
        ...prev,
        [tag]: {
          ...cur,
          itemType: 'linear_led',
          ledConfig: {
            ...ledConfig,
            runOverrides
          }
        }
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleUpdateLedDriverPrice = (tag, driverKey, field, value) => {
    const valNum = parseFloat(value) || 0;
    setSpecifications(prev => {
      const cur = prev[tag] || {};
      const ledConfig = cur.ledConfig || {};
      const driverPricing = { ...(ledConfig.driverPricing || {}) };
      const existingPrice = driverPricing[driverKey] || {};
      driverPricing[driverKey] = {
        ...existingPrice,
        [field]: valNum
      };

      // Also update master driver pricing if it matches
      const updatedLedConfig = {
        ...ledConfig,
        driverPricing
      };
      const masterKey = ledConfig.driverSku || (ledConfig.driverProduct ? (ledConfig.driverProduct.sku || ledConfig.driverProduct.id) : null);
      if (masterKey === driverKey) {
        if (field === 'cost') updatedLedConfig.driverCost = valNum;
        if (field === 'retail') updatedLedConfig.driverRetail = valNum;
      }

      return {
        ...prev,
        [tag]: {
          ...cur,
          itemType: 'linear_led',
          ledConfig: updatedLedConfig
        }
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleUpdateTrackConfig = (tag, field, value) => {
    setSpecifications(prev => {
      const cur = prev[tag] || {};
      const trackConfig = cur.trackConfig || {};
      return {
        ...prev,
        [tag]: {
          ...cur,
          itemType: 'track_system',
          trackConfig: {
            ...trackConfig,
            [field]: value
          }
        }
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleUpdateTrackSpot = (tag, spotId, field, value) => {
    setSpecifications(prev => {
      const cur = prev[tag] || {};
      const trackConfig = cur.trackConfig || {};
      const spots = (trackConfig.spots || []).map(s => {
        if (s.id === spotId) {
          return { ...s, [field]: value };
        }
        return s;
      });
      return {
        ...prev,
        [tag]: {
          ...cur,
          trackConfig: {
            ...trackConfig,
            spots
          }
        }
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleRemoveTrackSpot = (tag, spotId) => {
    let unlinkedRowId = null;
    setSpecifications(prev => {
      const cur = prev[tag] || {};
      const trackConfig = cur.trackConfig || {};
      const targetSpot = (trackConfig.spots || []).find(s => s.id === spotId);
      if (targetSpot?.linkedRowId) unlinkedRowId = targetSpot.linkedRowId;
      const spots = (trackConfig.spots || []).filter(s => s.id !== spotId);
      return {
        ...prev,
        [tag]: {
          ...cur,
          trackConfig: {
            ...trackConfig,
            spots
          }
        }
      };
    });
    if (unlinkedRowId) {
      setCountUpRows(prev => prev.map(r => r.id === unlinkedRowId ? { ...r, linkedToTag: null } : r));
    }
    setHasUnsavedChanges(true);
  };

  const handleUpdateTrackRail = (tag, railId, field, value) => {
    setSpecifications(prev => {
      const cur = prev[tag] || {};
      const trackConfig = cur.trackConfig || {};
      const rails = (trackConfig.rails || []).map(r => {
        if (r.id !== railId) return r;
        const updated = { ...r, [field]: value };
        if (field === 'pieceLength' || field === 'qty') {
          const pLen = Number(field === 'pieceLength' ? value : (r.pieceLength ?? r.meters ?? 1)) || 0;
          const pQty = Number(field === 'qty' ? value : (r.qty ?? 1)) || 0;
          updated.meters = Math.round(pLen * pQty * 100) / 100;
        }
        return updated;
      });
      return {
        ...prev,
        [tag]: {
          ...cur,
          trackConfig: {
            ...trackConfig,
            rails
          }
        }
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleRemoveTrackRail = (tag, railId) => {
    setSpecifications(prev => {
      const cur = prev[tag] || {};
      const trackConfig = cur.trackConfig || {};
      const rails = (trackConfig.rails || []).filter(r => r.id !== railId);
      return {
        ...prev,
        [tag]: {
          ...cur,
          trackConfig: {
            ...trackConfig,
            rails,
            railProduct: rails[0]?.product || null,
            railName: rails[0]?.name || '',
            railSku: rails[0]?.sku || ''
          }
        }
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleUpdateTrackDriver = (tag, drvId, field, value) => {
    setSpecifications(prev => {
      const cur = prev[tag] || {};
      const trackConfig = cur.trackConfig || {};
      const drivers = (trackConfig.drivers || []).map(d => d.id === drvId ? { ...d, [field]: value } : d);
      return {
        ...prev,
        [tag]: {
          ...cur,
          trackConfig: {
            ...trackConfig,
            drivers
          }
        }
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleRemoveTrackDriver = (tag, drvId) => {
    setSpecifications(prev => {
      const cur = prev[tag] || {};
      const trackConfig = cur.trackConfig || {};
      const drivers = (trackConfig.drivers || []).filter(d => d.id !== drvId);
      return {
        ...prev,
        [tag]: {
          ...cur,
          trackConfig: {
            ...trackConfig,
            drivers,
            driverProduct: drivers[0]?.product || null,
            driverName: drivers[0]?.name || '',
            driverSku: drivers[0]?.sku || ''
          }
        }
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleLinkCountUpRowToTrack = (trackTag, countUpRow) => {
    if (!countUpRow) return;
    const srcTag = (countUpRow.tag || '').trim().toUpperCase();
    const srcSpec = specifications[srcTag];
    const prod = srcSpec?.product || null;

    setCountUpRows(prev => prev.map(r => r.id === countUpRow.id ? { ...r, linkedToTag: trackTag } : r));
    setSpecifications(prev => {
      const cur = prev[trackTag] || {};
      const trackConfig = cur.trackConfig || {};
      const currentSpots = trackConfig.spots || [];
      const linkedSpot = {
        id: 'spot-link-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
        linkedRowId: countUpRow.id,
        linkedTag: srcTag,
        floor: countUpRow.floor || '',
        area: countUpRow.area || '',
        productId: prod?.id || null,
        product: prod,
        name: prod ? (prod.client_description || prod.name) : `${srcTag} (${countUpRow.area || 'Track Luminaire'})`,
        sku: prod ? (prod.sku || prod.one_to_one_code) : srcTag,
        qty: Math.max(1, Number(countUpRow.qty) || 1),
        beamAngle: prod?.beam_angle || '24°',
        cct: prod?.color_temperature || prod?.cct || '3000K',
        wattage: parseFloat(prod?.wattage) || 12,
        cost_price: srcSpec?.customCost !== undefined ? Number(srcSpec.customCost) : (prod?.cost_price || 0),
        trade_price: srcSpec?.customTrade !== undefined ? Number(srcSpec.customTrade) : (prod?.trade_price || 0),
        retail_price: srcSpec?.customRetail !== undefined ? Number(srcSpec.customRetail) : (prod?.retail_price || 0),
        image_url: prod?.image_url || ''
      };
      return {
        ...prev,
        [trackTag]: {
          ...cur,
          itemType: 'track_system',
          trackConfig: {
            ...trackConfig,
            spots: [...currentSpots, linkedSpot]
          }
        }
      };
    });
    setLinkPickerTrackTag(null);
    setHasUnsavedChanges(true);
  };

  const handleUnlinkCountUpRow = (rowId) => {
    const targetRow = countUpRows.find(r => r.id === rowId);
    const parentTrackTag = targetRow?.linkedToTag;
    setCountUpRows(prev => prev.map(r => r.id === rowId ? { ...r, linkedToTag: null } : r));
    if (parentTrackTag) {
      setSpecifications(prev => {
        const cur = prev[parentTrackTag];
        if (!cur?.trackConfig?.spots) return prev;
        return {
          ...prev,
          [parentTrackTag]: {
            ...cur,
            trackConfig: {
              ...cur.trackConfig,
              spots: cur.trackConfig.spots.filter(s => s.linkedRowId !== rowId)
            }
          }
        };
      });
    }
    setHasUnsavedChanges(true);
  };

  const handleUpdateSpecPrice = (tag, field, val) => {
    const num = Math.max(0, parseFloat(val) || 0);
    setSpecifications(prev => {
      const spec = prev[tag];
      if (!spec) return prev;
      return {
        ...prev,
        [tag]: {
          ...spec,
          [field]: num
        }
      };
    });
  };

  const handleUpdateSupplyStatus = (tag, supplyStatus, supplyNote = undefined) => {
    setSpecifications(prev => {
      const cur = prev[tag] || {};
      const nextNote = supplyNote !== undefined ? supplyNote : (cur.supplyNote || '');
      const isNon1to1 = supplyStatus && supplyStatus !== '1TO1';
      return {
        ...prev,
        [tag]: {
          ...cur,
          supplyStatus,
          supplyNote: nextNote,
          ...(isNon1to1 ? { customCost: 0, customTrade: 0, customRetail: 0 } : {})
        }
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleResetSpecPrices = (tag) => {
    setSpecifications(prev => {
      const spec = prev[tag];
      if (!spec || !spec.product) return prev;
      return {
        ...prev,
        [tag]: {
          ...spec,
          customCost: spec.product.cost_price || 0,
          customTrade: spec.product.trade_price || 0,
          customRetail: spec.product.retail_price || 0
        }
      };
    });
  };

  const handleRemoveProductFromSpec = (tag) => {
    setSpecifications(prev => {
      const next = { ...prev };
      delete next[tag];
      return next;
    });
  };

  const handleUpdateAccessoryQtyPerFitting = (tag, accIndex, newQty) => {
    const units = Math.max(1, parseInt(newQty, 10) || 1);
    setSpecifications(prev => {
      const spec = prev[tag];
      if (!spec || !spec.accessories) return prev;
      const updatedAccessories = [...spec.accessories];
      updatedAccessories[accIndex] = {
        ...updatedAccessories[accIndex],
        qtyPerFitting: units,
        ratio: units
      };
      return {
        ...prev,
        [tag]: { ...spec, accessories: updatedAccessories }
      };
    });
  };

  const handleUpdateAccessoryRatio = handleUpdateAccessoryQtyPerFitting;

  const handleUpdateAccessoryPrice = (tag, accIndex, field, val) => {
    const num = Math.max(0, parseFloat(val) || 0);
    setSpecifications(prev => {
      const spec = prev[tag];
      if (!spec || !spec.accessories) return prev;
      const updatedAccessories = [...spec.accessories];
      updatedAccessories[accIndex] = {
        ...updatedAccessories[accIndex],
        [field]: num
      };
      return {
        ...prev,
        [tag]: { ...spec, accessories: updatedAccessories }
      };
    });
  };

  const handleRemoveAccessory = (tag, accIndex) => {
    setSpecifications(prev => {
      const spec = prev[tag];
      if (!spec || !spec.accessories) return prev;
      const updatedAccessories = spec.accessories.filter((_, idx) => idx !== accIndex);
      return {
        ...prev,
        [tag]: { ...spec, accessories: updatedAccessories }
      };
    });
  };

  // Copy spec from one tag to another
  const handleExecuteCopySpec = () => {
    if (!copySourceTag || !copyTargetTag.trim()) return;
    const cleanTarget = copyTargetTag.trim().toUpperCase();
    const sourceSpec = specifications[copySourceTag];
    if (!sourceSpec) return;

    setSpecifications(prev => ({
      ...prev,
      [cleanTarget]: JSON.parse(JSON.stringify(sourceSpec))
    }));
    setCopySourceTag(null);
    setCopyTargetTag('');
    alert(`Copied specification and accessories from ${copySourceTag} to ${cleanTarget}!`);
  };

  // -------------------------------------------------------------
  // Data Persistence (Cloud SQL & Parent Order)
  // -------------------------------------------------------------
  const handleSaveTakeoff = async () => {
    try { localStorage.removeItem(draftKey); } catch (e) {}
    setIsSaving(true);
    const takeoffPayload = {
      countUpRows,
      specifications
    };

    try {
      if (onSaveTakeoffData) {
        await onSaveTakeoffData(takeoffPayload);
      }
      setLastSavedTime(new Date().toLocaleTimeString());
      setHasUnsavedChanges(false);
    } catch (err) {
      console.error("Failed to save takeoff data:", err);
      alert("Error saving Takeoff & Spec data to server.");
    } finally {
      setIsSaving(false);
    }
  };

  // -------------------------------------------------------------
  // BOQ Generation Logic
  // -------------------------------------------------------------
  const handleConfirmGenerateBOQ = async () => {
    if (countUpRows.length === 0) {
      alert("No count-up rows to generate. Please add fixture counts first.");
      return;
    }

    const generatedItems = [];

    // Helper to generate a completely blank spacer divider row
    const makeBlankSpacer = (idSuffix) => ({
      id: 'SPACER-' + Date.now() + '-' + idSuffix + '-' + Math.random().toString(36).substr(2, 4),
      isSpacer: true,
      qty: 0,
      type: 'SPACER',
      oneOneCode: '',
      code: '',
      description: '',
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
    });

    // Helper to generate linear LED hardware for a row
    const buildLinearLedItems = (row, spec, idSuffix) => {
      const items = [];
      const tag = (row.tag || '').trim().toUpperCase();
      const len = Number(row.lengthMeters) || (row.unit === 'm' ? Number(row.qty) : (Number(row.qty) || 3));
      const cleanLen = Math.round(len * 100) / 100;
      const ledCfg = spec?.ledConfig || {};
      const runOv = ledCfg.runOverrides?.[row.id] || {};

      // 1. Aluminium Profile / Extrusion (per-run override or master)
      const profMeters = runOv.profileMeters !== undefined ? Number(runOv.profileMeters) : (ledCfg.profileMeters !== undefined ? Number(ledCfg.profileMeters) : cleanLen);
      const profProd = runOv.profileProduct || ledCfg.profileProduct;
      const profileCost = runOv.profileCost !== undefined ? Number(runOv.profileCost) : (ledCfg.profileCost !== undefined ? Number(ledCfg.profileCost) : (profProd?.cost_price || 120));
      const profileRetail = runOv.profileRetail !== undefined ? Number(runOv.profileRetail) : (ledCfg.profileRetail !== undefined ? Number(ledCfg.profileRetail) : (profProd?.retail_price || 220));
      const profileSku = runOv.profileSku || ledCfg.profileSku || profProd?.sku || 'LED-PROFILE';
      const profileName = runOv.profileName || ledCfg.profileName || profProd?.client_description || profProd?.name || 'Aluminium LED Profile';

      items.push({
        id: 'I-' + Date.now() + '-' + idSuffix + '-prof-' + Math.random().toString(36).substr(2, 4),
        qty: profMeters,
        type: tag,
        itemType: 'Hardware',
        oneOneCode: profProd?.one_to_one_code || '',
        code: profileSku,
        description: profileName,
        floor: row.floor || 'Ground',
        area: row.area || 'General Area',
        dimming: '—',
        brand: profProd?.brand || '',
        supplier: profProd?.supplier || orderSupplier || 'Molecule Dist.',
        unitCost: profileCost,
        unitTrade: profileRetail * 0.8,
        unitRetail: profileRetail,
        selection: 'Profile',
        stockStatus: 'Stock',
        eta: '2 weeks',
        image_url: profProd?.image_url || '',
        stock_available: profProd?.stock_available ?? profProd?.stock_on_hand ?? profProd?.stock_level ?? 0,
        stockAvailable: profProd?.stock_available ?? profProd?.stock_on_hand ?? profProd?.stock_level ?? 0,
        stock_on_hand: profProd?.stock_on_hand ?? profProd?.stock_level ?? 0,
        stockOnHand: profProd?.stock_on_hand ?? profProd?.stock_level ?? 0
      });

      // 2. LED Strip Tape (per-run override or master)
      const stripMeters = runOv.stripMeters !== undefined ? Number(runOv.stripMeters) : (ledCfg.stripMeters !== undefined ? Number(ledCfg.stripMeters) : cleanLen);
      const stripProd = runOv.stripProduct || ledCfg.stripProduct;
      const stripCost = runOv.stripCost !== undefined ? Number(runOv.stripCost) : (ledCfg.stripCost !== undefined ? Number(ledCfg.stripCost) : (stripProd?.cost_price || 95));
      const stripRetail = runOv.stripRetail !== undefined ? Number(runOv.stripRetail) : (ledCfg.stripRetail !== undefined ? Number(ledCfg.stripRetail) : (stripProd?.retail_price || 185));
      const stripSku = runOv.stripSku || ledCfg.stripSku || stripProd?.sku || 'LED-STRIP-24V';
      const stripName = runOv.stripName || ledCfg.stripName || stripProd?.client_description || stripProd?.name || 'LED Strip Tape';

      items.push({
        id: 'I-' + Date.now() + '-' + idSuffix + '-strip-' + Math.random().toString(36).substr(2, 4),
        qty: stripMeters,
        type: tag,
        itemType: 'Hardware',
        oneOneCode: stripProd?.one_to_one_code || '',
        code: stripSku,
        description: stripName,
        floor: row.floor || 'Ground',
        area: row.area || 'General Area',
        dimming: stripProd?.dimming_protocol || 'Phase Cut / 24V',
        brand: stripProd?.brand || '',
        supplier: stripProd?.supplier || orderSupplier || 'Molecule Dist.',
        unitCost: stripCost,
        unitTrade: stripRetail * 0.8,
        unitRetail: stripRetail,
        selection: 'Strip',
        stockStatus: 'Stock',
        eta: '2 weeks',
        image_url: stripProd?.image_url || '',
        stock_available: stripProd?.stock_available ?? stripProd?.stock_on_hand ?? stripProd?.stock_level ?? 0,
        stockAvailable: stripProd?.stock_available ?? stripProd?.stock_on_hand ?? stripProd?.stock_level ?? 0,
        stock_on_hand: stripProd?.stock_on_hand ?? stripProd?.stock_level ?? 0,
        stockOnHand: stripProd?.stock_on_hand ?? stripProd?.stock_level ?? 0
      });

      // 3. LED Driver / Power Supply (per-run tailored driver or master driver)
      const drvQty = runOv.driverQty !== undefined ? Number(runOv.driverQty) : (ledCfg.driverQty !== undefined ? Number(ledCfg.driverQty) : 1);
      const drvProd = runOv.driverProduct || ledCfg.driverProduct;
      const driverSku = runOv.driverSku || ledCfg.driverSku || drvProd?.sku || 'LED-DRIVER-24V';
      const driverKey = runOv.driverSku || (drvProd ? (drvProd.sku || drvProd.one_to_one_code || drvProd.id) : (ledCfg.driverSku || 'default-driver'));
      const overridePricing = ledCfg.driverPricing?.[driverKey] || {};

      const driverCost = overridePricing.cost !== undefined
        ? Number(overridePricing.cost)
        : (runOv.driverCost !== undefined 
            ? Number(runOv.driverCost) 
            : (ledCfg.driverCost !== undefined ? Number(ledCfg.driverCost) : (drvProd?.cost_price || 220)));
      const driverRetail = overridePricing.retail !== undefined
        ? Number(overridePricing.retail)
        : (runOv.driverRetail !== undefined 
            ? Number(runOv.driverRetail) 
            : (ledCfg.driverRetail !== undefined ? Number(ledCfg.driverRetail) : (drvProd?.retail_price || 395)));
      const driverName = runOv.driverName || ledCfg.driverName || drvProd?.client_description || drvProd?.name || '24V Constant Voltage Driver';

      items.push({
        id: 'I-' + Date.now() + '-' + idSuffix + '-drv-' + Math.random().toString(36).substr(2, 4),
        qty: drvQty,
        type: tag,
        itemType: 'Hardware',
        oneOneCode: drvProd?.one_to_one_code || '',
        code: driverSku,
        description: driverName,
        floor: row.floor || 'Ground',
        area: row.area || 'General Area',
        dimming: drvProd?.dimming_protocol || 'Phase Cut',
        brand: drvProd?.brand || '',
        supplier: drvProd?.supplier || orderSupplier || 'Molecule Dist.',
        unitCost: driverCost,
        unitTrade: driverRetail * 0.8,
        unitRetail: driverRetail,
        selection: 'Driver',
        stockStatus: 'Stock',
        eta: '2 weeks',
        image_url: drvProd?.image_url || '',
        stock_available: drvProd?.stock_available ?? drvProd?.stock_on_hand ?? drvProd?.stock_level ?? 0,
        stockAvailable: drvProd?.stock_available ?? drvProd?.stock_on_hand ?? drvProd?.stock_level ?? 0,
        stock_on_hand: drvProd?.stock_on_hand ?? drvProd?.stock_level ?? 0,
        stockOnHand: drvProd?.stock_on_hand ?? drvProd?.stock_level ?? 0
      });

      // 4. Dynamic Accessories (with per-run tailored quantities)
      if (Array.isArray(spec?.accessories) && spec.accessories.length > 0) {
        spec.accessories.forEach((acc, accIdx) => {
          const accKey = acc.id || acc.sku || accIdx;
          const defaultUnits = acc.qtyPerFitting !== undefined 
            ? Math.max(0, parseInt(acc.qtyPerFitting, 10) || 0) 
            : (acc.ratio ? Math.max(0, Math.round(Number(acc.ratio))) : 1);
          const runAccUnits = runOv.accessories && runOv.accessories[accKey] !== undefined
            ? Number(runOv.accessories[accKey])
            : defaultUnits;

          if (runAccUnits > 0) {
            const accCost = acc.customCost !== undefined ? Number(acc.customCost) : (acc.cost_price || 0);
            const accRetail = acc.customRetail !== undefined ? Number(acc.customRetail) : (acc.retail_price || 0);
            items.push({
              id: 'I-' + Date.now() + '-' + idSuffix + '-acc-' + accIdx + '-' + Math.random().toString(36).substr(2, 4),
              qty: runAccUnits,
              type: tag,
              itemType: 'Hardware',
              oneOneCode: acc.one_to_one_code || '',
              code: acc.sku || 'LED-ACC',
              description: acc.client_description || acc.name || 'Linear LED Accessory',
              floor: row.floor || 'Ground',
              area: row.area || 'General Area',
              dimming: '—',
              brand: acc.brand || '',
              supplier: acc.supplier || orderSupplier || 'Molecule Dist.',
              unitCost: accCost,
              unitTrade: accRetail * 0.8,
              unitRetail: accRetail,
              selection: 'Accessory',
              stockStatus: 'Stock',
              eta: '2 weeks',
              image_url: acc.image_url || '',
              stock_available: acc.stock_available ?? acc.stock_on_hand ?? acc.stock_level ?? acc.product?.stock_available ?? acc.product?.stock_on_hand ?? 0,
              stockAvailable: acc.stock_available ?? acc.stock_on_hand ?? acc.stock_level ?? acc.product?.stock_available ?? acc.product?.stock_on_hand ?? 0,
              stock_on_hand: acc.stock_on_hand ?? acc.stock_level ?? acc.product?.stock_on_hand ?? 0,
              stockOnHand: acc.stock_on_hand ?? acc.stock_level ?? acc.product?.stock_on_hand ?? 0
            });
          }
        });
      } else {
        // Fallback default hardware kit if no accessories selected yet
        items.push({
          id: 'I-' + Date.now() + '-' + idSuffix + '-acc-kit-' + Math.random().toString(36).substr(2, 4),
          qty: 1,
          type: tag,
          itemType: 'Hardware',
          oneOneCode: '',
          code: 'LED-ENDCAPS-KIT',
          description: `Profile End Caps (Pair) & Mounting Clips for ${tag}`,
          floor: row.floor || 'Ground',
          area: row.area || 'General Area',
          dimming: '—',
          brand: '',
          supplier: orderSupplier || 'Molecule Dist.',
          unitCost: 25,
          unitTrade: 50,
          unitRetail: 65,
          selection: 'Accessory',
          stockStatus: 'Stock',
          eta: '2 weeks'
        });
      }
      items.forEach((it, idx) => {
        if (idx > 0 && items[0]?.id) {
          it.parent_item_id = items[0].id;
          it.parentItemId = items[0].id;
        }
        if (!it.firstFix) {
          it.firstFix = row.firstFix || "No";
          it.first_fix = row.firstFix || "No";
        }
      });
      return items.map(it => applySupplyStatusToItem(it, spec));
    };

    const applySupplyStatusToItem = (it, spec) => {
      const supStatus = spec?.supplyStatus || '1TO1';
      if (!supStatus || supStatus === '1TO1') {
        return { ...it, supplyStatus: '1TO1', supply_status: '1TO1', supplyNote: '', supply_note: '' };
      }
      const supNote = spec?.supplyNote || '';
      const label = supStatus === 'TBC'
        ? 'TBC'
        : supStatus === 'BY_INTERIOR_DESIGNER'
        ? 'Supplied by Interior Designer'
        : supStatus === 'BY_CLIENT'
        ? 'Supplied by Client'
        : `Supplied by ${supNote || 'Others'}`;
      const baseDesc = (it.description || '').replace(/^Unassigned Fixture/, '').trim();
      const annotatedDesc = baseDesc
        ? (baseDesc.startsWith(`[${label}]`) ? baseDesc : `[${label}] ${baseDesc}`)
        : label;
      return {
        ...it,
        description: annotatedDesc,
        unitCost: 0,
        unitTrade: 0,
        unitRetail: 0,
        stockStatus: supStatus === 'TBC' ? 'TBC' : 'By Others',
        supplyStatus: supStatus,
        supply_status: supStatus,
        supplyNote: supNote,
        supply_note: supNote
      };
    };

    // Helper to generate track system hardware for a row
    const buildTrackSystemItems = (row, spec, idSuffix) => {
      const items = [];
      const tag = (row.tag || '').trim().toUpperCase();
      const trackCfg = spec?.trackConfig || {};
      const len = Number(row.lengthMeters) || (row.unit === 'm' ? Number(row.qty) : (Number(row.qty) || 3));
      const cleanLen = Math.round(len * 100) / 100;

      // 1. Track Rails (multi-rail support + legacy single rail fallback)
      const railsList = Array.isArray(trackCfg.rails) && trackCfg.rails.length > 0
        ? trackCfg.rails
        : [{
            id: 'rail-default',
            product: trackCfg.railProduct,
            name: trackCfg.railName || trackCfg.railProduct?.client_description || trackCfg.railProduct?.name || 'Track Profile Rail',
            sku: trackCfg.railSku || trackCfg.railProduct?.sku || 'TRACK-RAIL',
            meters: trackCfg.railMeters !== undefined ? Number(trackCfg.railMeters) : cleanLen,
            cost_price: trackCfg.railCost !== undefined ? Number(trackCfg.railCost) : (trackCfg.railProduct?.cost_price || 450),
            trade_price: trackCfg.railTrade !== undefined ? Number(trackCfg.railTrade) : ((trackCfg.railRetail || trackCfg.railProduct?.retail_price || 850) * 0.8),
            retail_price: trackCfg.railRetail !== undefined ? Number(trackCfg.railRetail) : (trackCfg.railProduct?.retail_price || 850),
            image_url: trackCfg.railProduct?.image_url || ''
          }];

      railsList.forEach((rail, rIdx) => {
        const railQty = Math.max(0.01, Number(rail.meters) || Number(rail.qty) || cleanLen);
        const railCost = Number(rail.cost_price) || 0;
        const railRetail = Number(rail.retail_price) || 0;
        const railProd = rail.product || {};
        items.push({
          id: 'I-' + Date.now() + '-' + idSuffix + '-rail-' + rIdx + '-' + Math.random().toString(36).substr(2, 4),
          qty: railQty,
          type: tag,
          itemType: 'Hardware',
          oneOneCode: railProd.one_to_one_code || '',
          code: rail.sku || railProd.sku || 'TRACK-RAIL',
          description: rail.name || railProd.client_description || railProd.name || 'Track Profile Rail',
          floor: row.floor || 'Ground',
          area: row.area || 'General Area',
          dimming: '—',
          brand: railProd.brand || '',
          supplier: railProd.supplier || orderSupplier || 'Molecule Dist.',
          unitCost: railCost,
          unitTrade: rail.trade_price !== undefined ? Number(rail.trade_price) : railRetail * 0.8,
          unitRetail: railRetail,
          selection: 'Track Rail',
          stockStatus: 'Stock',
          eta: '3 weeks',
          image_url: rail.image_url || railProd.image_url || '',
          stock_available: railProd.stock_available ?? railProd.stock_on_hand ?? railProd.stock_level ?? 0,
          stockAvailable: railProd.stock_available ?? railProd.stock_on_hand ?? railProd.stock_level ?? 0,
          stock_on_hand: railProd.stock_on_hand ?? railProd.stock_level ?? 0,
          stockOnHand: railProd.stock_on_hand ?? railProd.stock_level ?? 0
        });
      });

      // 2. Track-Mounted Luminaires / Spotlights / Linear Inserts / Pendants (incl. Count-Up linked)
      if (Array.isArray(trackCfg.spots) && trackCfg.spots.length > 0) {
        trackCfg.spots.forEach((spot, spIdx) => {
          const spQty = Math.max(1, Number(spot.qty) || 1);
          const spCost = Number(spot.cost_price) || 0;
          const spRetail = Number(spot.retail_price) || 0;
          const spotName = spot.product?.client_description || spot.product?.name || spot.name || 'Track Luminaire';
          items.push({
            id: 'I-' + Date.now() + '-' + idSuffix + '-spot-' + spIdx + '-' + Math.random().toString(36).substr(2, 4),
            qty: spQty,
            type: tag,
            itemType: 'Hardware',
            oneOneCode: spot.product?.one_to_one_code || '',
            code: spot.sku || 'TRACK-SPOT',
            description: spot.linkedTag ? `[${spot.linkedTag}] ${spotName}` : spotName,
            floor: spot.floor || row.floor || 'Ground',
            area: spot.area || row.area || 'General Area',
            dimming: spot.product?.dimming_protocol || 'DALI / 48V Dim',
            brand: spot.product?.brand || '',
            supplier: spot.product?.supplier || orderSupplier || 'Molecule Dist.',
            unitCost: spCost,
            unitTrade: spRetail * 0.8,
            unitRetail: spRetail,
            selection: 'Track Luminaire',
            stockStatus: 'Stock',
            eta: '3 weeks',
            image_url: spot.image_url || '',
            stock_available: spot.stock_available ?? spot.stock_on_hand ?? spot.stock_level ?? spot.product?.stock_available ?? spot.product?.stock_on_hand ?? 0,
            stockAvailable: spot.stock_available ?? spot.stock_on_hand ?? spot.stock_level ?? spot.product?.stock_available ?? spot.product?.stock_on_hand ?? 0,
            stock_on_hand: spot.stock_on_hand ?? spot.stock_level ?? spot.product?.stock_on_hand ?? 0,
            stockOnHand: spot.stock_on_hand ?? spot.stock_level ?? spot.product?.stock_on_hand ?? 0
          });
        });
      }

      // 3. Track Drivers / Power Boxes (multi-driver support + legacy single driver fallback)
      const driversList = Array.isArray(trackCfg.drivers) && trackCfg.drivers.length > 0
        ? trackCfg.drivers
        : ((trackCfg.driverProduct || trackCfg.driverName) ? [{
            id: 'drv-default',
            product: trackCfg.driverProduct,
            name: trackCfg.driverProduct?.client_description || trackCfg.driverProduct?.name || trackCfg.driverName || '48V DC Low-Voltage Track Power Supply Box',
            sku: trackCfg.driverSku || 'TRACK-DRIVER-48V',
            qty: trackCfg.driverQty !== undefined ? Number(trackCfg.driverQty) : 1,
            cost_price: trackCfg.driverCost !== undefined ? Number(trackCfg.driverCost) : (trackCfg.driverProduct?.cost_price || 480),
            retail_price: trackCfg.driverRetail !== undefined ? Number(trackCfg.driverRetail) : (trackCfg.driverProduct?.retail_price || 890),
            image_url: trackCfg.driverProduct?.image_url || ''
          }] : []);

      driversList.forEach((drv, dIdx) => {
        const drvQty = Math.max(1, Number(drv.qty) || 1);
        const drvCost = Number(drv.cost_price) || 0;
        const drvRetail = Number(drv.retail_price) || 0;
        const drvProd = drv.product || {};
        items.push({
          id: 'I-' + Date.now() + '-' + idSuffix + '-tr-drv-' + dIdx + '-' + Math.random().toString(36).substr(2, 4),
          qty: drvQty,
          type: tag,
          itemType: 'Hardware',
          oneOneCode: drvProd.one_to_one_code || '',
          code: drv.sku || drvProd.sku || 'TRACK-DRIVER-48V',
          description: drv.name || drvProd.client_description || drvProd.name || '48V DC Low-Voltage Track Power Supply Box',
          floor: row.floor || 'Ground',
          area: row.area || 'General Area',
          dimming: drvProd.dimming_protocol || '48V DALI / Dim',
          brand: drvProd.brand || '',
          supplier: drvProd.supplier || orderSupplier || 'Molecule Dist.',
          unitCost: drvCost,
          unitTrade: drv.trade_price !== undefined ? Number(drv.trade_price) : drvRetail * 0.8,
          unitRetail: drvRetail,
          selection: 'Driver',
          stockStatus: 'Stock',
          eta: '3 weeks',
          image_url: drv.image_url || drvProd.image_url || '',
          stock_available: drvProd.stock_available ?? drvProd.stock_on_hand ?? drvProd.stock_level ?? 0,
          stockAvailable: drvProd.stock_available ?? drvProd.stock_on_hand ?? drvProd.stock_level ?? 0,
          stock_on_hand: drvProd.stock_on_hand ?? drvProd.stock_level ?? 0,
          stockOnHand: drvProd.stock_on_hand ?? drvProd.stock_level ?? 0
        });
      });

      // 4. Dynamic Accessories / Track Hardware Kit
      if (Array.isArray(spec?.accessories) && spec.accessories.length > 0) {
        spec.accessories.forEach((acc, accIdx) => {
          const accUnits = acc.qtyPerFitting !== undefined 
            ? Math.max(1, parseInt(acc.qtyPerFitting, 10) || 1) 
            : (acc.ratio ? Math.max(1, Math.round(Number(acc.ratio))) : 1);
          const accCost = acc.customCost !== undefined ? Number(acc.customCost) : (acc.cost_price || 0);
          const accRetail = acc.customRetail !== undefined ? Number(acc.customRetail) : (acc.retail_price || 0);
          items.push({
            id: 'I-' + Date.now() + '-' + idSuffix + '-tr-acc-' + accIdx + '-' + Math.random().toString(36).substr(2, 4),
            qty: accUnits,
            type: tag,
            itemType: 'Hardware',
            oneOneCode: acc.one_to_one_code || '',
            code: acc.sku || 'TRACK-ACC',
            description: acc.name || acc.client_description || 'Track Accessory',
            floor: row.floor || 'Ground',
            area: row.area || 'General Area',
            dimming: '—',
            brand: acc.brand || '',
            supplier: acc.supplier || orderSupplier || 'Molecule Dist.',
            unitCost: accCost,
            unitTrade: accRetail * 0.8,
            unitRetail: accRetail,
            selection: 'Accessory',
            stockStatus: 'Stock',
            eta: '3 weeks',
            image_url: acc.image_url || '',
            stock_available: acc.stock_available ?? acc.stock_on_hand ?? acc.stock_level ?? acc.product?.stock_available ?? acc.product?.stock_on_hand ?? 0,
            stockAvailable: acc.stock_available ?? acc.stock_on_hand ?? acc.stock_level ?? acc.product?.stock_available ?? acc.product?.stock_on_hand ?? 0,
            stock_on_hand: acc.stock_on_hand ?? acc.stock_level ?? acc.product?.stock_on_hand ?? 0,
            stockOnHand: acc.stock_on_hand ?? acc.stock_level ?? acc.product?.stock_on_hand ?? 0
          });
        });
      } else {
        items.push({
          id: 'I-' + Date.now() + '-' + idSuffix + '-tr-kit-' + Math.random().toString(36).substr(2, 4),
          qty: 1,
          type: tag,
          itemType: 'Hardware',
          oneOneCode: '',
          code: 'TRACK-HARDWARE-KIT',
          description: `Track Hardware Kit (1x Live End Power Feed + 1x Dead End Cap for ${tag})`,
          floor: row.floor || 'Ground',
          area: row.area || 'General Area',
          dimming: '—',
          brand: '',
          supplier: orderSupplier || 'Molecule Dist.',
          unitCost: 140,
          unitTrade: 280,
          unitRetail: 350,
          selection: 'Accessory',
          stockStatus: 'Stock',
          eta: '3 weeks'
        });
      }
      items.forEach((it, idx) => {
        if (idx > 0 && items[0]?.id) {
          it.parent_item_id = items[0].id;
          it.parentItemId = items[0].id;
        }
        if (!it.firstFix) {
          it.firstFix = row.firstFix || "No";
          it.first_fix = row.firstFix || "No";
        }
      });
      return items.map(it => applySupplyStatusToItem(it, spec));
    };

    // Helper to generate point fixture item
    const buildPointFixtureItem = (row, spec, product, idSuffix) => {
      const tag = (row.tag || '').trim().toUpperCase();
      const rawQty = Number(row.qty);
      const isMinus = Boolean(row.isSwapMinus) || rawQty < 0;
      const qty = isMinus ? -Math.max(1, Math.abs(rawQty) || 1) : Math.max(1, rawQty || 1);
      const fixtureId = 'I-' + Date.now() + '-' + idSuffix + '-' + Math.random().toString(36).substr(2, 4);
      const costPrice = spec.customCost !== undefined ? Number(spec.customCost) : (product.cost_price || 0);
      const tradePrice = spec.customTrade !== undefined ? Number(spec.customTrade) : (product.trade_price || 0);
      const retailPrice = spec.customRetail !== undefined ? Number(spec.customRetail) : (product.retail_price || 0);

      return applySupplyStatusToItem({
        id: fixtureId,
        qty,
        revision_status: isMinus ? 'SwappedCredit' : (row.isSwapPlus ? 'Added' : 'Active'),
        revisionStatus: isMinus ? 'SwappedCredit' : (row.isSwapPlus ? 'Added' : 'Active'),
        type: tag, // Type column holds Plan Code / Tag (e.g. A1, DL1)
        itemType: 'Hardware',
        oneOneCode: product.one_to_one_code || '',
        code: product.sku || '',
        description: (product.client_description || product.name || '') + (row.notes ? ` — ${row.notes}` : ''),
        notes: row.notes || '',
        floor: row.floor || 'Ground',
        area: row.area || 'General Area',
        dimming: product.dimming_protocol || product.dimmable || 'Non-dim',
        brand: product.brand || '',
        supplier: product.supplier || product.supplier_name || orderSupplier || 'Molecule Dist.',
        unitCost: costPrice,
        unitTrade: tradePrice,
        unitRetail: retailPrice,
        selection: product.selection || 'Selection',
        stockStatus: (product.stock_level || product.stock) > 0 ? 'Stock' : 'Ordered',
        eta: product.lead_time || '4 weeks',
        foh_code_description: product.foh_code_description || '',
        wetworks: product.wetworks || '',
        image_url: product.image_url || '',
        technical_image_url: product.technical_image_url || '',
        spec_sheet_url: product.qr_link || product.spec_sheet_url || '',
        stock_available: product.stock_available !== undefined && product.stock_available !== null
          ? Number(product.stock_available)
          : (product.stock_on_hand !== undefined && product.stock_on_hand !== null
              ? Number(product.stock_on_hand)
              : (product.stock_level !== undefined ? Number(product.stock_level) : 0)),
        stockAvailable: product.stock_available !== undefined && product.stock_available !== null
          ? Number(product.stock_available)
          : (product.stock_on_hand !== undefined && product.stock_on_hand !== null
              ? Number(product.stock_on_hand)
              : (product.stock_level !== undefined ? Number(product.stock_level) : 0)),
        stock_on_hand: product.stock_on_hand !== undefined && product.stock_on_hand !== null
          ? Number(product.stock_on_hand)
          : (product.stock_level !== undefined ? Number(product.stock_level) : 0),
        stockOnHand: product.stock_on_hand !== undefined && product.stock_on_hand !== null
          ? Number(product.stock_on_hand)
          : (product.stock_level !== undefined ? Number(product.stock_level) : 0),
        firstFix: row.firstFix || 'No',
        first_fix: row.firstFix || 'No'
      }, spec);
    };

    // Helper to generate point fixture accessory item
    const buildPointFixtureAccessoryItem = (acc, tag, accQty, product, idSuffix, floor = '', area = '', parentItemId = null, spec = null) => {
      const accId = 'I-' + Date.now() + '-' + idSuffix + '-' + Math.random().toString(36).substr(2, 4);
      const accCost = acc.customCost !== undefined ? Number(acc.customCost) : (acc.cost_price || 0);
      const accRetail = acc.customRetail !== undefined ? Number(acc.customRetail) : (acc.retail_price || 0);

      return applySupplyStatusToItem({
        id: accId,
        parent_item_id: parentItemId,
        parentItemId: parentItemId,
        qty: accQty,
        type: tag, // Type column holds Plan Code / Tag
        itemType: 'Hardware',
        oneOneCode: acc.one_to_one_code || '',
        code: acc.sku || '',
        description: acc.name || acc.client_description || '',
        floor: floor,
        area: area,
        dimming: acc.dimming_protocol || acc.dimmable || '—',
        brand: acc.brand || product?.brand || '',
        supplier: acc.supplier || acc.supplier_name || product?.supplier || orderSupplier || 'Molecule Dist.',
        unitCost: accCost,
        unitTrade: accRetail * 0.8,
        unitRetail: accRetail,
        selection: 'Accessory',
        stockStatus: (acc.stock_level || acc.stock) > 0 ? 'Stock' : 'Ordered',
        eta: acc.lead_time || '4 weeks',
        foh_code_description: acc.foh_code_description || '',
        wetworks: acc.wetworks || '',
        image_url: acc.image_url || '',
        technical_image_url: acc.technical_image_url || '',
        spec_sheet_url: acc.qr_link || acc.spec_sheet_url || '',
        stock_available: acc.stock_available !== undefined && acc.stock_available !== null
          ? Number(acc.stock_available)
          : (acc.stock_on_hand !== undefined && acc.stock_on_hand !== null
              ? Number(acc.stock_on_hand)
              : (acc.stock_level !== undefined ? Number(acc.stock_level) : (acc.product?.stock_available ?? acc.product?.stock_on_hand ?? 0))),
        stockAvailable: acc.stock_available !== undefined && acc.stock_available !== null
          ? Number(acc.stock_available)
          : (acc.stock_on_hand !== undefined && acc.stock_on_hand !== null
              ? Number(acc.stock_on_hand)
              : (acc.stock_level !== undefined ? Number(acc.stock_level) : (acc.product?.stock_available ?? acc.product?.stock_on_hand ?? 0))),
        stock_on_hand: acc.stock_on_hand !== undefined && acc.stock_on_hand !== null
          ? Number(acc.stock_on_hand)
          : (acc.stock_level !== undefined ? Number(acc.stock_level) : (acc.product?.stock_on_hand ?? 0)),
        stockOnHand: acc.stock_on_hand !== undefined && acc.stock_on_hand !== null
          ? Number(acc.stock_on_hand)
          : (acc.stock_level !== undefined ? Number(acc.stock_level) : (acc.product?.stock_on_hand ?? 0))
      });
    };

    // Helper to generate unassigned placeholder item
    const buildUnassignedItem = (row, tag, idSuffix, spec = null) => {
      const rawQty = Number(row.qty);
      const isMinus = Boolean(row.isSwapMinus) || rawQty < 0;
      const qty = isMinus ? -Math.max(1, Math.abs(rawQty) || 1) : Math.max(1, rawQty || 1);
      const fixtureId = 'I-' + Date.now() + '-' + idSuffix + '-' + Math.random().toString(36).substr(2, 4);
      return applySupplyStatusToItem({
        id: fixtureId,
        qty,
        revision_status: isMinus ? 'SwappedCredit' : (row.isSwapPlus ? 'Added' : 'Active'),
        revisionStatus: isMinus ? 'SwappedCredit' : (row.isSwapPlus ? 'Added' : 'Active'),
        type: tag,
        itemType: 'Hardware',
        oneOneCode: '',
        code: '',
        description: 'Unassigned Fixture' + (row.notes ? ` — ${row.notes}` : ''),
        notes: row.notes || '',
        floor: row.floor || 'Ground',
        area: row.area || 'General Area',
        dimming: 'Non-dim',
        brand: '',
        supplier: orderSupplier || 'Molecule Dist.',
        unitCost: 0,
        unitTrade: 0,
        unitRetail: 0,
        selection: 'Selection',
        firstFix: row.firstFix || 'No',
        first_fix: row.firstFix || 'No',
        stockStatus: 'Ordered',
        eta: '4 weeks',
        foh_code_description: '',
        wetworks: '',
        image_url: '',
        technical_image_url: '',
        spec_sheet_url: ''
      }, spec);
    };

    if (groupingMode === 'plan_code') {
      // -------------------------------------------------------------
      // OPTION 1: GROUP BY PLAN CODE / TAG
      // -------------------------------------------------------------
      const rowsByTag = new Map();
      countUpRows.forEach(row => {
        if (row.linkedToTag) return; // Linked into Track/Assembly; skip standalone
        const tag = (row.tag || '').trim().toUpperCase();
        if (!tag) return;
        if (!rowsByTag.has(tag)) {
          rowsByTag.set(tag, []);
        }
        rowsByTag.get(tag).push(row);
      });

      // Natural alphanumeric sort for plan tags: A1, A2, A10, B1, DL1, L-01...
      const sortedTags = Array.from(rowsByTag.keys()).sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
      );

      sortedTags.forEach((tag, tagIdx) => {
        const rows = rowsByTag.get(tag).sort((a, b) => {
          const floorComp = (a.floor || '').localeCompare(b.floor || '');
          if (floorComp !== 0) return floorComp;
          return (a.area || '').localeCompare(b.area || '');
        });

        const spec = specifications[tag];
        const itemType = spec?.itemType || rows[0]?.itemType || 'fixture';
        const product = spec ? spec.product : null;

        // Insert completely blank spacer row between plan codes
        if (includeRoomSpacers && generatedItems.length > 0) {
          generatedItems.push(makeBlankSpacer(`tag-${tagIdx}`));
        }

        if (itemType === 'linear_led') {
          // Linear LEDs stay itemized per run (each area retains its profile, strip, driver, accessories)
          // With blank spacer rows between each individual run
          rows.forEach((row, rIdx) => {
            if (includeRoomSpacers && rIdx > 0 && generatedItems.length > 0) {
              generatedItems.push(makeBlankSpacer(`tag-${tagIdx}-led-run-${rIdx}`));
            }
            generatedItems.push(...buildLinearLedItems(row, spec, `tag-${tagIdx}-r-${rIdx}`));
          });
        } else if (itemType === 'track_system') {
          // Track Systems combine all Count-Up runs for the same tag (e.g. 2m + 3m profiles) into ONE Track System
          const totalLen = rows.reduce((s, r) => s + (Number(r.lengthMeters) || (r.unit === 'm' ? Number(r.qty) : (Number(r.qty) || 0))), 0);
          const combinedRow = { ...rows[0], qty: totalLen > 0 ? totalLen : rows[0].qty };
          generatedItems.push(...buildTrackSystemItems(combinedRow, spec, `tag-${tagIdx}`));
        } else if (product) {
          // Standard Point Fixture:
          // 1. Output all room location rows
          let totalTagQty = 0;
          let firstParentId = null;
          rows.forEach((row, rIdx) => {
            const rawQ = Number(row.qty);
            const qty = (Boolean(row.isSwapMinus) || rawQ < 0) ? -Math.max(1, Math.abs(rawQ) || 1) : Math.max(1, rawQ || 1);
            totalTagQty += qty;
            const built = buildPointFixtureItem(row, spec, product, `tag-${tagIdx}-r-${rIdx}`);
            if (!firstParentId) firstParentId = built.id;
            generatedItems.push(built);
          });

          // 2. Output consolidated accessories directly beneath with blank floor & area
          if (Array.isArray(spec.accessories) && spec.accessories.length > 0) {
            spec.accessories.forEach((acc, accIdx) => {
              const accUnits = acc.qtyPerFitting !== undefined 
                ? Math.max(1, parseInt(acc.qtyPerFitting, 10) || 1) 
                : (acc.ratio ? Math.max(1, Math.round(Number(acc.ratio))) : 1);
              const totalAccQty = totalTagQty * accUnits;
              // Blank floor and blank area space as requested
              generatedItems.push(buildPointFixtureAccessoryItem(
                acc, tag, totalAccQty, product, `tag-${tagIdx}-acc-${accIdx}`, '', '', firstParentId, spec
              ));
            });
          }
        } else {
          // Unassigned / TBC / By Others tag
          rows.forEach((row, rIdx) => {
            generatedItems.push(buildUnassignedItem(row, tag, `tag-${tagIdx}-r-${rIdx}`, spec));
          });
        }
      });

    } else {
      // -------------------------------------------------------------
      // OPTION 2: GROUP BY AREA / ROOM (CURRENT DEFAULT)
      // -------------------------------------------------------------
      const seenRooms = new Set();
      const compiledTrackTags = new Set();
      const sortedRows = [...countUpRows].filter(r => !r.linkedToTag).sort((a, b) => {
        const floorComp = (a.floor || '').localeCompare(b.floor || '');
        if (floorComp !== 0) return floorComp;
        return (a.area || '').localeCompare(b.area || '');
      });

      sortedRows.forEach((row, rowIdx) => {
        const tag = (row.tag || '').trim().toUpperCase();
        if (!tag) return;

        const roomKey = `${row.floor || 'Ground'}: ${row.area || 'General Area'}`;
        
        // Insert completely blank spacer row between rooms
        if (includeRoomSpacers && !seenRooms.has(roomKey) && row.area) {
          if (generatedItems.length > 0) {
            generatedItems.push(makeBlankSpacer(`area-${rowIdx}`));
          }
          seenRooms.add(roomKey);
        }

        const spec = specifications[tag];
        const itemType = spec?.itemType || row.itemType || 'fixture';
        const product = spec ? spec.product : null;
        const rawQ = Number(row.qty);
        const qty = (Boolean(row.isSwapMinus) || rawQ < 0) ? -Math.max(1, Math.abs(rawQ) || 1) : Math.max(1, rawQ || 1);

        if (itemType === 'linear_led') {
          generatedItems.push(...buildLinearLedItems(row, spec, rowIdx));
        } else if (itemType === 'track_system') {
          if (!compiledTrackTags.has(tag)) {
            compiledTrackTags.add(tag);
            const tagRows = countUpRows.filter(r => !r.linkedToTag && (r.tag || '').trim().toUpperCase() === tag);
            const totalLen = tagRows.reduce((s, r) => s + (Number(r.lengthMeters) || (r.unit === 'm' ? Number(r.qty) : (Number(r.qty) || 0))), 0);
            const combinedRow = { ...row, qty: totalLen > 0 ? totalLen : row.qty };
            generatedItems.push(...buildTrackSystemItems(combinedRow, spec, rowIdx));
          }
        } else if (product) {
          const mainItem = buildPointFixtureItem(row, spec, product, rowIdx);
          generatedItems.push(mainItem);
          if (Array.isArray(spec.accessories) && spec.accessories.length > 0) {
            spec.accessories.forEach((acc, accIdx) => {
              const accUnits = acc.qtyPerFitting !== undefined 
                ? Math.max(1, parseInt(acc.qtyPerFitting, 10) || 1) 
                : (acc.ratio ? Math.max(1, Math.round(Number(acc.ratio))) : 1);
              const accQty = qty * accUnits;
              generatedItems.push(buildPointFixtureAccessoryItem(
                acc, tag, accQty, product, `${rowIdx}-acc-${accIdx}`, row.floor || 'Ground', row.area || 'General Area', mainItem.id, spec
              ));
            });
          }
        } else {
          generatedItems.push(buildUnassignedItem(row, tag, rowIdx, spec));
        }
      });
    }

    setShowGenerateModal(false);

    if (onSaveTakeoffData) {
      try {
        localStorage.removeItem(draftKey);
      } catch (e) {}
      try {
        await onSaveTakeoffData({ countUpRows, specifications });
        setLastSavedTime(new Date().toLocaleTimeString());
        setHasUnsavedChanges(false);
      } catch (err) {
        console.error("Failed to auto-save takeoff data on BOQ generation:", err);
      }
    }

    if (onGenerateBOQ) {
      onGenerateBOQ(generatedItems, generateMode);
    }
  };

  // Cross-tabulation Matrix (Areas vs Tags)
  const matrixData = useMemo(() => {
    const areasMap = new Map();
    countUpRows.forEach(r => {
      const areaKey = `${r.floor || 'Ground'} — ${r.area || 'Unassigned'}`;
      if (!areasMap.has(areaKey)) {
        areasMap.set(areaKey, { floor: r.floor || 'Ground', area: r.area || 'Unassigned', tags: {} });
      }
      const node = areasMap.get(areaKey);
      const t = (r.tag || '').toUpperCase();
      const val = Number(r.lengthMeters) || Number(r.qty) || 0;
      node.tags[t] = Math.round(((node.tags[t] || 0) + val) * 100) / 100;
    });
    return Array.from(areasMap.values());
  }, [countUpRows]);

  // Category-specific stats for Summary Sub-Tabs (Fixtures, LEDs, Tracks, All)
  const categoryStats = useMemo(() => {
    const calcCategory = (tagList, type) => {
      const tagSet = new Set(tagList.map(ut => ut.tag.toUpperCase()));
      let totalQtyOrMeters = 0;
      let cost = 0;
      let retail = 0;
      const matchingAreas = new Set();

      countUpRows.forEach(row => {
        const tag = (row.tag || '').trim().toUpperCase();
        if (!tagSet.has(tag)) return;

        const spec = specifications[tag];
        const qty = Number(row.qty) || 0;
        const itemType = spec?.itemType || row.itemType || (type === 'leds' ? 'linear_led' : type === 'tracks' ? 'track_system' : 'fixture');
        const areaKey = `${row.floor || 'Ground'} — ${row.area || 'Unassigned'}`;
        matchingAreas.add(areaKey);

        if (spec && itemType === 'linear_led') {
          const runOv = spec.ledConfig?.runOverrides?.[row.id] || {};
          const rowLen = Number(row.lengthMeters) || (row.unit === 'm' ? Number(row.qty) : (Number(row.qty) || 3));
          const profMeters = runOv.profileMeters !== undefined ? Number(runOv.profileMeters) : (spec.ledConfig?.profileMeters !== undefined ? Number(spec.ledConfig.profileMeters) : rowLen);
          const stripMeters = runOv.stripMeters !== undefined ? Number(runOv.stripMeters) : (spec.ledConfig?.stripMeters !== undefined ? Number(spec.ledConfig.stripMeters) : rowLen);
          const drvQty = runOv.driverQty !== undefined ? Number(runOv.driverQty) : (spec.ledConfig?.driverQty !== undefined ? Number(spec.ledConfig.driverQty) : 1);

          const drvProd = runOv.driverProduct || spec.ledConfig?.driverProduct;
          const driverKey = runOv.driverSku || (drvProd ? (drvProd.sku || drvProd.one_to_one_code || drvProd.id) : (spec.ledConfig?.driverSku || 'default-driver'));
          const overridePricing = spec.ledConfig?.driverPricing?.[driverKey] || {};

          const profCost = Number(spec.ledConfig?.profileCost !== undefined ? spec.ledConfig.profileCost : (spec.ledConfig?.profileProduct?.cost_price || 0));
          const profRet = Number(spec.ledConfig?.profileRetail !== undefined ? spec.ledConfig.profileRetail : (spec.ledConfig?.profileProduct?.retail_price || 0));
          const stripCost = Number(spec.ledConfig?.stripCost !== undefined ? spec.ledConfig.stripCost : (spec.ledConfig?.stripProduct?.cost_price || 0));
          const stripRet = Number(spec.ledConfig?.stripRetail !== undefined ? spec.ledConfig.stripRetail : (spec.ledConfig?.stripProduct?.retail_price || 0));
          const drvCost = overridePricing.cost !== undefined ? Number(overridePricing.cost) : (runOv.driverCost !== undefined ? Number(runOv.driverCost) : (spec.ledConfig?.driverCost !== undefined ? Number(spec.ledConfig.driverCost) : Number(drvProd?.cost_price || 0)));
          const drvRet = overridePricing.retail !== undefined ? Number(overridePricing.retail) : (runOv.driverRetail !== undefined ? Number(runOv.driverRetail) : (spec.ledConfig?.driverRetail !== undefined ? Number(spec.ledConfig.driverRetail) : Number(drvProd?.retail_price || 0)));

          cost += (profMeters * profCost) + (stripMeters * stripCost) + (drvQty * drvCost);
          retail += (profMeters * profRet) + (stripMeters * stripRet) + (drvQty * drvRet);
          totalQtyOrMeters += rowLen;
        } else if (spec && itemType === 'track_system') {
          const rowLen = Number(row.lengthMeters) || (row.unit === 'm' ? Number(row.qty) : (Number(row.qty) || 3));
          const railMeters = spec.trackConfig?.railMeters !== undefined ? Number(spec.trackConfig.railMeters) : rowLen;
          const drvQty = spec.trackConfig?.driverQty !== undefined ? Number(spec.trackConfig.driverQty) : 1;

          const railCost = Number(spec.trackConfig?.railCost !== undefined ? spec.trackConfig.railCost : (spec.trackConfig?.railProduct?.cost_price || 0));
          const railRet = Number(spec.trackConfig?.railRetail !== undefined ? spec.trackConfig.railRetail : (spec.trackConfig?.railProduct?.retail_price || 0));
          const drvCost = Number(spec.trackConfig?.driverCost !== undefined ? spec.trackConfig.driverCost : (spec.trackConfig?.driverProduct?.cost_price || 0));
          const drvRet = Number(spec.trackConfig?.driverRetail !== undefined ? spec.trackConfig.driverRetail : (spec.trackConfig?.driverProduct?.retail_price || 0));

          let spotsCost = 0;
          let spotsRet = 0;
          if (Array.isArray(spec.trackConfig?.spots)) {
            spec.trackConfig.spots.forEach(sp => {
              spotsCost += (Number(sp.qty || 1) * Number(sp.cost_price || 0));
              spotsRet += (Number(sp.qty || 1) * Number(sp.retail_price || 0));
            });
          }

          cost += (railMeters * railCost) + spotsCost + (drvQty * drvCost);
          retail += (railMeters * railRet) + spotsRet + (drvQty * drvRet);
          totalQtyOrMeters += rowLen;
        } else if (spec && spec.product) {
          const c = spec.customCost !== undefined ? Number(spec.customCost) : Number(spec.product.cost_price || 0);
          const r = spec.customRetail !== undefined ? Number(spec.customRetail) : Number(spec.product.retail_price || 0);
          cost += (qty * c);
          retail += (qty * r);
          totalQtyOrMeters += qty;
        } else {
          totalQtyOrMeters += (type === 'fixtures' ? qty : (Number(row.lengthMeters) || (row.unit === 'm' ? qty : qty)));
        }

        if (spec && Array.isArray(spec.accessories)) {
          const runOv = spec.ledConfig?.runOverrides?.[row.id] || {};
          spec.accessories.forEach((acc, aIdx) => {
            const accKey = acc.id || acc.sku || aIdx;
            const defaultUnits = acc.qtyPerFitting !== undefined 
              ? Math.max(0, parseInt(acc.qtyPerFitting, 10) || 0) 
              : (acc.ratio ? Math.max(0, Math.round(Number(acc.ratio))) : 1);
            const mult = itemType === 'fixture' ? qty : 1;
            const runUnits = (itemType === 'linear_led' && runOv.accessories && runOv.accessories[accKey] !== undefined)
              ? Number(runOv.accessories[accKey])
              : defaultUnits;
            const accQty = mult * runUnits;
            const acCost = acc.customCost !== undefined ? Number(acc.customCost) : Number(acc.cost_price || 0);
            const acRet = acc.customRetail !== undefined ? Number(acc.customRetail) : Number(acc.retail_price || 0);
            cost += (accQty * acCost);
            retail += (accQty * acRet);
          });
        }
      });

      const margin = retail > 0 ? Math.round(((retail - cost) / retail) * 100) : 0;
      return {
        totalQtyOrMeters: Math.round(totalQtyOrMeters * 100) / 100,
        areasCount: matchingAreas.size,
        tagsCount: tagList.length,
        cost,
        retail,
        margin
      };
    };

    return {
      fixtures: calcCategory(pointFixtureTags, 'fixtures'),
      leds: calcCategory(linearLedTags, 'leds'),
      tracks: calcCategory(trackSystemTags, 'tracks'),
      all: {
        totalQtyOrMeters: stats.totalQty,
        areasCount: matrixData.length,
        tagsCount: uniqueTags.length,
        cost: stats.estimatedCost,
        retail: stats.estimatedRetail,
        margin: stats.estimatedMargin
      }
    };
  }, [pointFixtureTags, linearLedTags, trackSystemTags, uniqueTags, countUpRows, specifications, stats, matrixData]);

  // Active matrix tags based on summarySubTab
  const activeMatrixTags = useMemo(() => {
    if (summarySubTab === 'fixtures') return pointFixtureTags;
    if (summarySubTab === 'leds') return linearLedTags;
    if (summarySubTab === 'tracks') return trackSystemTags;
    return uniqueTags;
  }, [summarySubTab, pointFixtureTags, linearLedTags, trackSystemTags, uniqueTags]);

  // Stats for Count-Up quick filter pills
  const countUpStatusFilterStats = useMemo(() => {
    let pending = 0;
    let mapped = 0;
    let leds = 0;
    let tracks = 0;
    let firstFixCount = 0;
    countUpRows.forEach(r => {
      const tag = (r.tag || '').trim().toUpperCase();
      const spec = specifications[tag];
      const isConfigured = Boolean(spec?.product || spec?.ledConfig?.profileProduct || spec?.trackConfig?.railProduct);
      if (isConfigured) mapped++; else pending++;
      const currentType = spec?.itemType || r.itemType || 'fixture';
      if (currentType === 'linear_led') leds++;
      if (currentType === 'track_system') tracks++;
      if (r.firstFix === 'Yes') firstFixCount++;
    });
    return { pending, mapped, leds, tracks, firstFix: firstFixCount, total: countUpRows.length };
  }, [countUpRows, specifications]);

  // Filtered Count-Up rows
  const filteredCountUpRows = useMemo(() => {
    return countUpRows.filter(r => {
      if (floorFilter !== 'All' && r.floor !== floorFilter) return false;
      const tag = (r.tag || '').trim().toUpperCase();
      const spec = specifications[tag];
      const isConfigured = Boolean(spec?.product || spec?.ledConfig?.profileProduct || spec?.trackConfig?.railProduct);
      const currentType = spec?.itemType || r.itemType || 'fixture';

      if (countUpStatusFilter === 'PENDING' && isConfigured) return false;
      if (countUpStatusFilter === 'MAPPED' && !isConfigured) return false;
      if (countUpStatusFilter === 'LED' && currentType !== 'linear_led') return false;
      if (countUpStatusFilter === 'TRACK' && currentType !== 'track_system') return false;
      if (countUpStatusFilter === 'FIRST_FIX' && r.firstFix !== 'Yes') return false;

      if (countUpSearch.trim()) {
        const q = countUpSearch.toLowerCase();
        return (
          (r.tag || '').toLowerCase().includes(q) ||
          (r.area || '').toLowerCase().includes(q) ||
          (r.floor || '').toLowerCase().includes(q) ||
          (r.notes || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [countUpRows, floorFilter, countUpSearch, countUpStatusFilter, specifications]);

  // Grouped by Room hierarchy
  const groupedRoomsData = useMemo(() => {
    const roomMap = new Map();
    filteredCountUpRows.forEach((row, idx) => {
      const floor = row.floor || 'Ground';
      const area = row.area || 'General Area';
      const key = `${floor}__${area}`;
      if (!roomMap.has(key)) {
        roomMap.set(key, {
          key,
          floor,
          area,
          rows: [],
          totalQty: 0,
          totalLength: 0,
        });
      }
      const g = roomMap.get(key);
      g.rows.push({ ...row, originalIndex: idx });
      if (row.unit === 'm') {
        g.totalLength += (Number(row.qty) || 0);
      } else {
        g.totalQty += (Number(row.qty) || 0);
      }
    });
    return Array.from(roomMap.values());
  }, [filteredCountUpRows]);

  // Filtered Matrix rows for active filters, search, and hide empty rooms
  const filteredMatrixData = useMemo(() => {
    return matrixData.filter(row => {
      if (matrixFloorFilter !== 'All' && row.floor !== matrixFloorFilter) return false;
      if (matrixSearch.trim()) {
        const q = matrixSearch.toLowerCase();
        const matchesArea = (row.area || '').toLowerCase().includes(q);
        const matchesFloor = (row.floor || '').toLowerCase().includes(q);
        if (!matchesArea && !matchesFloor) return false;
      }
      if (hideEmptyRooms) {
        let rSum = 0;
        activeMatrixTags.forEach(ut => {
          rSum += (row.tags[ut.tag] || 0);
        });
        if (rSum <= 0) return false;
      }
      return true;
    });
  }, [matrixData, matrixFloorFilter, matrixSearch, hideEmptyRooms, activeMatrixTags]);

  // -------------------------------------------------------------
  // ROOM-BY-ROOM COUNT-UP EXPORT HANDLERS (EXCEL & PDF)
  // -------------------------------------------------------------

  // 1. Export Count-Up to Excel (.xlsx) with 3 rich worksheets
  const handleExportCountUpExcel = () => {
    if (!countUpRows || countUpRows.length === 0) {
      alert("No count-up rows to export. Please add fixture counts first.");
      return;
    }

    setIsExportingExcel(true);
    try {
      // --- Sheet 1: Full Room-by-Room Schedule ---
      const scheduleData = countUpRows.map((row, idx) => {
        const tag = (row.tag || '').trim().toUpperCase();
        const spec = specifications[tag];
        const currentType = spec?.itemType || row.itemType || 'fixture';
        const typeLabel = currentType === 'linear_led' ? 'Linear LED' : (currentType === 'track_system' ? 'Track System' : 'Fitting');
        const unit = row.unit || (currentType === 'linear_led' ? 'm' : 'pcs');
        const catalogSku = spec?.product?.sku || spec?.ledConfig?.profileSku || spec?.trackConfig?.railSku || '';
        const catalogName = spec?.product?.name || spec?.product?.title || spec?.ledConfig?.profileProduct?.name || spec?.trackConfig?.railProduct?.name || '';
        const category = spec?.product?.category || '';
        const qtyNum = Number(row.qty) || 0;

        return {
          'Line #': idx + 1,
          'Floor Level': row.floor || 'Ground Floor',
          'Room / Area': row.area || 'General',
          'Plan Tag / Code': tag,
          'Type': typeLabel,
          'First Fix': row.firstFix === 'Yes' ? 'Yes (FF)' : 'No',
          'Qty / Length': qtyNum,
          'Unit': unit,
          'Mounting & Notes': row.notes || '',
          'Catalog SKU': catalogSku,
          'Product Description': catalogName,
          'Category': category
        };
      });

      const wsSchedule = XLSX.utils.json_to_sheet(scheduleData);
      wsSchedule['!cols'] = [
        { wch: 8 },  // Line #
        { wch: 16 }, // Floor Level
        { wch: 24 }, // Room / Area
        { wch: 16 }, // Plan Tag
        { wch: 14 }, // Type
        { wch: 12 }, // First Fix
        { wch: 12 }, // Qty / Length
        { wch: 8 },  // Unit
        { wch: 32 }, // Mounting & Notes
        { wch: 18 }, // Catalog SKU
        { wch: 32 }, // Product Description
        { wch: 16 }  // Category
      ];

      // --- Sheet 2: Summary by Room & Floor ---
      const roomMap = new Map();
      countUpRows.forEach(row => {
        const fl = (row.floor || 'Ground Floor').trim();
        const rm = (row.area || 'General').trim();
        const key = `${fl}__${rm}`;
        if (!roomMap.has(key)) {
          roomMap.set(key, { floor: fl, room: rm, fittings: 0, ledMeters: 0, trackRuns: 0, tags: new Map() });
        }
        const rEntry = roomMap.get(key);
        const tag = (row.tag || '').trim().toUpperCase();
        const currentType = specifications[tag]?.itemType || row.itemType || 'fixture';
        const q = Number(row.qty) || 0;
        if (currentType === 'linear_led') {
          rEntry.ledMeters += q;
        } else if (currentType === 'track_system') {
          rEntry.trackRuns += q;
        } else {
          rEntry.fittings += q;
        }
        const currentTagCount = rEntry.tags.get(tag) || 0;
        rEntry.tags.set(tag, currentTagCount + q);
      });

      const roomSummaryData = Array.from(roomMap.values()).map(r => {
        const tagBreakdown = Array.from(r.tags.entries()).map(([t, cnt]) => `${t} (${cnt})`).join(', ');
        return {
          'Floor Level': r.floor,
          'Room / Area': r.room,
          'Total Fittings (pcs)': Math.round(r.fittings * 100) / 100,
          'Linear LED (m)': Math.round(r.ledMeters * 100) / 100,
          'Track Runs': Math.round(r.trackRuns * 100) / 100,
          'Distinct Tags Count': r.tags.size,
          'Tag Breakdown': tagBreakdown
        };
      });

      const wsRoom = XLSX.utils.json_to_sheet(roomSummaryData);
      wsRoom['!cols'] = [
        { wch: 16 }, // Floor Level
        { wch: 24 }, // Room / Area
        { wch: 18 }, // Total Fittings
        { wch: 16 }, // Linear LED (m)
        { wch: 14 }, // Track Runs
        { wch: 18 }, // Distinct Tags Count
        { wch: 38 }  // Tag Breakdown
      ];

      // --- Sheet 3: Summary by Tag / Code ---
      const tagSummaryData = uniqueTags.map(ut => {
        const tag = ut.tag;
        const spec = specifications[tag];
        const currentType = spec?.itemType || ut.itemType || 'fixture';
        const typeLabel = currentType === 'linear_led' ? 'Linear LED' : (currentType === 'track_system' ? 'Track System' : 'Fitting');
        const unit = ut.unit || (currentType === 'linear_led' ? 'm' : 'pcs');
        const matchingRows = countUpRows.filter(r => (r.tag || '').trim().toUpperCase() === tag);
        const totalQty = matchingRows.reduce((s, r) => s + (Number(r.qty) || 0), 0);
        const hasFF = matchingRows.some(r => r.firstFix === 'Yes');
        const allFF = matchingRows.every(r => r.firstFix === 'Yes');
        const ffStatus = allFF ? 'Yes (All FF)' : (hasFF ? 'Partial FF' : 'No');
        const rooms = Array.from(new Set(matchingRows.map(r => (r.area || '').trim()).filter(Boolean))).join(', ');
        const catalogSku = spec?.product?.sku || spec?.ledConfig?.profileSku || spec?.trackConfig?.railSku || '';
        const catalogName = spec?.product?.name || spec?.product?.title || spec?.ledConfig?.profileProduct?.name || spec?.trackConfig?.railProduct?.name || '';

        return {
          'Plan Tag / Code': tag,
          'Fixture Type': typeLabel,
          'First Fix Status': ffStatus,
          'Total Quantity': Math.round(totalQty * 100) / 100,
          'Unit': unit,
          'Catalog SKU': catalogSku,
          'Product Description': catalogName,
          'Rooms Located In': rooms,
          'Room Count': matchingRows.length
        };
      });

      const wsTag = XLSX.utils.json_to_sheet(tagSummaryData);
      wsTag['!cols'] = [
        { wch: 16 }, // Plan Tag / Code
        { wch: 14 }, // Fixture Type
        { wch: 16 }, // First Fix Status
        { wch: 14 }, // Total Quantity
        { wch: 8 },  // Unit
        { wch: 18 }, // Catalog SKU
        { wch: 32 }, // Product Description
        { wch: 36 }, // Rooms Located In
        { wch: 12 }  // Room Count
      ];

      // Create Workbook & Append Sheets
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, wsSchedule, 'Room_CountUp');
      XLSX.utils.book_append_sheet(wb, wsRoom, 'Summary_By_Room');
      XLSX.utils.book_append_sheet(wb, wsTag, 'Summary_By_Tag');

      const cleanRef = (orderId || projectKey || 'Takeoff').replace(/[^a-zA-Z0-9_-]/g, '_');
      const dateStr = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(wb, `Takeoff_Room_CountUp_${cleanRef}_${dateStr}.xlsx`);
    } catch (err) {
      console.error("Excel export error:", err);
      alert("Failed to export Excel file: " + err.message);
    } finally {
      setIsExportingExcel(false);
    }
  };

  // 2. Download Count-Up as PDF (Calls backend route, with graceful browser fallback)
  const handleDownloadCountUpPdf = async () => {
    if (!countUpRows || countUpRows.length === 0) {
      alert("No count-up rows to export. Please add fixture counts first.");
      return;
    }

    setIsExportingPdf(true);
    try {
      const payload = {
        orderId: orderId || '',
        projectName: projectKey || 'One to One Project',
        date: new Date().toLocaleDateString('en-ZA'),
        rows: countUpRows.map((r, idx) => {
          const tag = (r.tag || '').trim().toUpperCase();
          const spec = specifications[tag];
          return {
            index: idx + 1,
            tag,
            itemType: spec?.itemType || r.itemType || 'fixture',
            firstFix: r.firstFix || 'No',
            floor: r.floor || 'Ground Floor',
            area: r.area || 'General',
            qty: Number(r.qty) || 1,
            unit: r.unit || (r.itemType === 'linear_led' ? 'm' : 'pcs'),
            notes: r.notes || '',
            catalogSku: spec?.product?.sku || spec?.ledConfig?.profileSku || spec?.trackConfig?.railSku || '',
            catalogName: spec?.product?.name || spec?.product?.title || ''
          };
        }),
        summary: {
          totalQty: stats.totalQty,
          totalFittings: countUpRows.filter(r => (specifications[(r.tag || '').trim().toUpperCase()]?.itemType || r.itemType || 'fixture') === 'fixture').reduce((s, r) => s + (Number(r.qty) || 0), 0),
          totalLedMeters: countUpRows.filter(r => (specifications[(r.tag || '').trim().toUpperCase()]?.itemType || r.itemType) === 'linear_led').reduce((s, r) => s + (Number(r.qty) || 0), 0),
          totalTrackMeters: countUpRows.filter(r => (specifications[(r.tag || '').trim().toUpperCase()]?.itemType || r.itemType) === 'track_system').reduce((s, r) => s + (Number(r.qty) || 0), 0),
          uniqueTagsCount: uniqueTags.length,
          totalRoomsCount: Array.from(new Set(countUpRows.map(r => (r.area || '').trim()).filter(Boolean))).length
        }
      };

      const res = await fetch(`${API_BASE}/api/cad/export-countup-pdf`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.detail || 'Server PDF export failed, falling back to browser print...');
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const cleanRef = (orderId || projectKey || 'Takeoff').replace(/[^a-zA-Z0-9_-]/g, '_');
      a.download = `Takeoff_Room_CountUp_${cleanRef}_${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (err) {
      console.warn("Direct PDF download fallback to print preview:", err);
      handlePrintCountUpPdf();
    } finally {
      setIsExportingPdf(false);
    }
  };

  // 3. Print / Save as PDF Layout (Native browser print window with A4 landscape styling)
  const handlePrintCountUpPdf = () => {
    if (!countUpRows || countUpRows.length === 0) {
      alert("No count-up rows to print.");
      return;
    }

    const printWindow = window.open('', '_blank', 'width=1150,height=800');
    if (!printWindow) {
      alert('Please allow popups to open the PDF Print Preview.');
      return;
    }

    const totalFittings = countUpRows.filter(r => (specifications[(r.tag || '').trim().toUpperCase()]?.itemType || r.itemType || 'fixture') === 'fixture').reduce((s, r) => s + (Number(r.qty) || 0), 0);
    const totalLed = countUpRows.filter(r => (specifications[(r.tag || '').trim().toUpperCase()]?.itemType || r.itemType) === 'linear_led').reduce((s, r) => s + (Number(r.qty) || 0), 0);
    const totalTrack = countUpRows.filter(r => (specifications[(r.tag || '').trim().toUpperCase()]?.itemType || r.itemType) === 'track_system').reduce((s, r) => s + (Number(r.qty) || 0), 0);
    const uniqueRooms = Array.from(new Set(countUpRows.map(r => (r.area || '').trim()).filter(Boolean))).length;

    const rowsHtml = countUpRows.map((r, idx) => {
      const tag = (r.tag || '').trim().toUpperCase();
      const spec = specifications[tag];
      const currentType = spec?.itemType || r.itemType || 'fixture';
      const typeBadge = currentType === 'linear_led' ? 'Linear LED' : (currentType === 'track_system' ? 'Track System' : 'Fitting');
      const ffBadge = r.firstFix === 'Yes' 
        ? '<span style="color:#b45309;font-weight:700;background:#fef3c7;padding:2px 6px;border-radius:3px;">Yes (FF)</span>' 
        : '<span style="color:#64748b;">No</span>';
      const qtyStr = `${r.qty} ${r.unit || (currentType === 'linear_led' ? 'm' : 'pcs')}`;
      const mapping = spec?.product?.sku || spec?.ledConfig?.profileSku || spec?.trackConfig?.railSku || '-';
      const notes = r.notes || '-';
      const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';

      return `
        <tr style="background:${bg};border-bottom:1px solid #e2e8f0;">
          <td style="padding:6px 8px;text-align:center;color:#64748b;font-size:8pt;">${idx + 1}</td>
          <td style="padding:6px 8px;font-size:8.5pt;">${r.floor || '-'}</td>
          <td style="padding:6px 8px;font-size:8.5pt;font-weight:600;color:#0f172a;">${r.area || '-'}</td>
          <td style="padding:6px 8px;font-family:monospace;font-weight:700;color:#1d4ed8;font-size:9pt;">${tag}</td>
          <td style="padding:6px 8px;font-size:8.5pt;">${typeBadge}</td>
          <td style="padding:6px 8px;text-align:center;font-size:8pt;">${ffBadge}</td>
          <td style="padding:6px 8px;text-align:center;font-weight:700;font-size:9pt;">${qtyStr}</td>
          <td style="padding:6px 8px;font-size:8pt;color:#334155;">${notes}</td>
          <td style="padding:6px 8px;font-size:8pt;color:#475569;">${mapping}</td>
        </tr>
      `;
    }).join('');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Room-by-Room Count-Up - ${projectKey || orderId || 'Takeoff'}</title>
        <meta charset="utf-8" />
        <style>
          @page { size: A4 landscape; margin: 10mm 12mm 12mm 12mm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; margin: 0; padding: 15px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #2563eb; padding-bottom: 8px; margin-bottom: 12px; }
          .title { font-size: 18px; font-weight: 800; color: #1e3a8a; }
          .sub { font-size: 11px; color: #64748b; margin-top: 2px; }
          .kpis { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; margin-bottom: 12px; }
          .kpi { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 10px; }
          .kpi-lbl { font-size: 9px; font-weight: 700; color: #64748b; text-transform: uppercase; }
          .kpi-val { font-size: 13px; font-weight: 800; color: #0f172a; margin-top: 2px; }
          table { width: 100%; border-collapse: collapse; font-size: 11px; }
          th { background: #1e293b; color: #ffffff; text-align: left; padding: 7px 8px; font-size: 9.5px; text-transform: uppercase; font-weight: 700; }
          @media print {
            body { padding: 0; }
            .no-print { display: none !important; }
          }
        </style>
      </head>
      <body>
        <div class="no-print" style="margin-bottom: 15px; display: flex; justify-content: flex-end; gap: 10px;">
          <button onclick="window.print()" style="background:#2563eb;color:#fff;border:none;border-radius:6px;padding:8px 16px;font-weight:700;cursor:pointer;font-size:12px;">🖨️ Print / Save as PDF</button>
          <button onclick="window.close()" style="background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;border-radius:6px;padding:8px 14px;cursor:pointer;font-size:12px;">Close</button>
        </div>

        <div class="header">
          <div>
            <div class="title">ONE TO ONE ECO SYSTEM • ROOM-BY-ROOM COUNT-UP</div>
            <div class="sub">Lighting Schedule & Spatial Fixture Takeoff • Project: ${projectKey || 'General'}</div>
          </div>
          <div style="text-align: right;">
            <div style="font-weight: 700; font-size: 12px;">Order Ref: ${orderId || 'TAKEOFF-DRAFT'}</div>
            <div style="font-size: 10px; color: #64748b;">Date: ${new Date().toLocaleDateString('en-ZA')}</div>
          </div>
        </div>

        <div class="kpis">
          <div class="kpi"><div class="kpi-lbl">Total Items</div><div class="kpi-val">${stats.totalQty} Units</div></div>
          <div class="kpi"><div class="kpi-lbl">Fittings (pcs)</div><div class="kpi-val">${totalFittings} pcs</div></div>
          <div class="kpi"><div class="kpi-lbl">Linear LED</div><div class="kpi-val">${totalLed} m</div></div>
          <div class="kpi"><div class="kpi-lbl">Track Runs</div><div class="kpi-val">${totalTrack} m</div></div>
          <div class="kpi"><div class="kpi-lbl">Unique Tags</div><div class="kpi-val">${uniqueTags.length} Codes</div></div>
          <div class="kpi"><div class="kpi-lbl">Rooms Counted</div><div class="kpi-val">${uniqueRooms} Rooms</div></div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width:4%;text-align:center;">#</th>
              <th style="width:13%;">Floor</th>
              <th style="width:18%;">Room / Area</th>
              <th style="width:9%;">Tag</th>
              <th style="width:11%;">Type</th>
              <th style="width:8%;text-align:center;">First Fix</th>
              <th style="width:10%;text-align:center;">Qty / Length</th>
              <th style="width:16%;">Mounting & Notes</th>
              <th style="width:11%;">Catalog Mapping</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <div style="margin-top: 15px; border-top: 1px solid #cbd5e1; padding-top: 6px; display: flex; justify-content: space-between; font-size: 9px; color: #64748b;">
          <span>One to One Eco System • Takeoff & Specification Engine • Confidential</span>
          <span>Generated on ${new Date().toLocaleString()}</span>
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); }, 250);
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  // Export Matrix to CSV (Category-aware)
  const handleExportMatrixCSV = (targetSubTab = summarySubTab) => {
    let exportTags = activeMatrixTags;
    let categoryName = 'All_Tags';
    let unitLabel = 'Total';

    if (targetSubTab === 'fixtures') {
      exportTags = pointFixtureTags;
      categoryName = 'Point_Fixtures';
      unitLabel = 'Total (pcs)';
    } else if (targetSubTab === 'leds') {
      exportTags = linearLedTags;
      categoryName = 'Linear_LED';
      unitLabel = 'Total (m)';
    } else if (targetSubTab === 'tracks') {
      exportTags = trackSystemTags;
      categoryName = 'Track_Systems';
      unitLabel = 'Total (m)';
    }

    if (matrixData.length === 0 || exportTags.length === 0) return;
    const headers = ['Floor', 'Room / Area', ...exportTags.map(ut => ut.tag), unitLabel];
    const csvRows = [headers.join(',')];

    filteredMatrixData.forEach(row => {
      let rSum = 0;
      const cells = [
        `"${row.floor}"`,
        `"${row.area}"`,
        ...exportTags.map(ut => {
          const q = row.tags[ut.tag] || 0;
          rSum += q;
          return q > 0 ? q : 0;
        }),
        Math.round(rSum * 100) / 100
      ];
      csvRows.push(cells.join(','));
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvRows.join('\n'));
    const link = document.createElement('a');
    link.setAttribute('href', csvContent);
    link.setAttribute('download', `Takeoff_Matrix_${categoryName}_${orderId || 'Export'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      
      {/* ------------------------------------------------------------- */}
      {/* TOP HEADER CONTROLS BAR */}
      {/* ------------------------------------------------------------- */}
      <div style={{ 
        background: '#ffffff', 
        border: '1px solid #e2e8f0', 
        borderRadius: '12px', 
        padding: 'clamp(12px, 1.2vw, 16px) clamp(14px, 1.5vw, 20px)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 'clamp(10px, 1vw, 16px)',
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
        width: '100%'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
            <span style={{ 
              background: '#f1f5f9', 
              color: '#475569', 
              padding: '3px 8px', 
              borderRadius: '4px', 
              fontSize: '10px', 
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              border: '1px solid #e2e8f0'
            }}>
              <Sparkles size={12} /> TAKEOFF ENGINE
            </span>
            <h2 style={{ margin: 0, fontSize: 'clamp(16px, 1.3vw, 19px)', fontWeight: 700, color: '#0f172a' }}>
              Takeoff & Specification Engine
            </h2>
            {hasUnsavedChanges && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#d97706', background: 'rgba(245, 158, 11, 0.1)', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
                • Unsaved Edits
              </span>
            )}
          </div>
          <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
            Enter fixture counts by room, assign master catalog items with editable pricing, pair dynamic accessories, and compile into your BOQ spreadsheet.
          </p>
        </div>

        {/* METRICS & QUICK ACTIONS */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '6px', padding: '5px 10px', textAlign: 'center', minWidth: '75px' }} title="Point fittings and fixtures counted">
              <div style={{ fontSize: '9px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Fittings</div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-info)' }}>
                {stats.totalFittingUnits || 0} <span style={{ fontSize: '10px', fontWeight: 500, color: 'var(--text-secondary)' }}>pcs</span>
              </div>
            </div>

            <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '6px', padding: '5px 10px', textAlign: 'center', minWidth: '80px' }} title="Total continuous Linear LED extrusion runs">
              <div style={{ fontSize: '9px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Linear LED</div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: '#7c3aed' }}>
                {stats.totalLinearMeters || 0} <span style={{ fontSize: '10px', fontWeight: 500, color: 'var(--text-secondary)' }}>m</span>
              </div>
            </div>

            <div style={{
              background: (stats.totalFirstFixCount || 0) > 0 ? 'rgba(217, 119, 6, 0.08)' : 'var(--bg-primary)',
              border: (stats.totalFirstFixCount || 0) > 0 ? '1px solid rgba(217, 119, 6, 0.35)' : '1px solid var(--border)',
              borderRadius: '6px',
              padding: '5px 10px',
              textAlign: 'center',
              minWidth: '75px'
            }} title="Items marked First Fix for rough-in site delivery">
              <div style={{ fontSize: '9px', color: (stats.totalFirstFixCount || 0) > 0 ? '#d97706' : 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>First Fix</div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: (stats.totalFirstFixCount || 0) > 0 ? '#d97706' : 'var(--text-secondary)' }}>
                {stats.totalFirstFixCount || 0}
              </div>
            </div>

            <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '6px', padding: '5px 12px', textAlign: 'center', minWidth: '90px' }}>
              <div style={{ fontSize: '9.5px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Plan Tags</div>
              <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
                {stats.configuredTags} / {stats.uniqueTagsCount}
                <span style={{ fontSize: '10px', fontWeight: 'normal', color: stats.pendingTags > 0 ? 'var(--text-warning)' : 'var(--text-success)', marginLeft: '4px' }}>
                  ({stats.pendingTags} pending)
                </span>
              </div>
            </div>
          </div>

          <button 
            className="btn btn-secondary btn-sm"
            onClick={handleSaveTakeoff}
            disabled={isSaving}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
          >
            <Save size={14} /> {isSaving ? 'Saving...' : 'Save Takeoff'}
            {lastSavedTime && <span style={{ fontSize: '10px', opacity: 0.8 }}>({lastSavedTime})</span>}
          </button>

          <button 
            className="btn btn-primary btn-sm"
            onClick={() => setShowGenerateModal(true)}
            style={{ 
              background: 'linear-gradient(135deg, #10b981, #059669)', 
              borderColor: '#059669',
              color: '#fff',
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px',
              fontWeight: 700,
              padding: '7px 14px'
            }}
          >
            <FileSpreadsheet size={15} /> 🚀 Generate into BOQ Spreadsheet
          </button>
        </div>
      </div>

      {/* RECOVERED LOCAL DRAFT ALERT BANNER */}
      {recoveredDraft && (
        <div style={{
          background: 'rgba(245, 158, 11, 0.1)',
          border: '1px solid rgba(245, 158, 11, 0.4)',
          borderRadius: '8px',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          fontSize: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#d97706' }}>
            <Info size={16} />
            <span>
              <strong>Unsaved Local Draft Found:</strong> We recovered an unsaved takeoff session with <strong>{recoveredDraft.countUpRows?.length || 0} rows</strong> from this device.
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button type="button" className="btn btn-primary btn-xs" onClick={handleApplyDraft} style={{ fontWeight: 600 }}>
              Restore Draft
            </button>
            <button type="button" className="btn btn-ghost btn-xs" onClick={handleDiscardDraft} style={{ color: 'var(--text-secondary)' }}>
              Discard
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* INNER NAVIGATION TABS (STUDIO PILL CONTROL) */}
      {/* ------------------------------------------------------------- */}
      <div style={{ display: 'flex', gap: '4px', background: '#f8fafc', padding: '4px', borderRadius: '10px', border: '1px solid #e2e8f0', width: 'fit-content' }}>
        <button
          className="btn btn-sm"
          onClick={() => setActiveTab('countup')}
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '6px', 
            borderRadius: '6px', 
            fontWeight: activeTab === 'countup' ? 600 : 500,
            fontSize: '12px',
            border: 'none',
            background: activeTab === 'countup' ? '#0f172a' : 'transparent',
            color: activeTab === 'countup' ? '#ffffff' : '#64748b',
            padding: '6px 12px'
          }}
        >
          <List size={14} /> 1. Room-by-Room Count-Up ({countUpRows.length})
        </button>
        <button
          className="btn btn-sm"
          onClick={() => setActiveTab('spec')}
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '6px', 
            borderRadius: '6px', 
            fontWeight: activeTab === 'spec' ? 600 : 500,
            fontSize: '12px',
            border: 'none',
            background: activeTab === 'spec' ? '#0f172a' : 'transparent',
            color: activeTab === 'spec' ? '#ffffff' : '#64748b',
            padding: '6px 12px'
          }}
        >
          <Sliders size={14} /> 2. Tag Specification & Accessories ({uniqueTags.length})
        </button>
        <button
          className="btn btn-sm"
          onClick={() => setActiveTab('summary')}
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '6px', 
            borderRadius: '6px', 
            fontWeight: activeTab === 'summary' ? 600 : 500,
            fontSize: '12px',
            border: 'none',
            background: activeTab === 'summary' ? '#0f172a' : 'transparent',
            color: activeTab === 'summary' ? '#ffffff' : '#64748b',
            padding: '6px 12px'
          }}
        >
          <Grid size={14} /> 3. Summary & Takeoff Matrix
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* TAB 1: COUNT-UP (SLEEK SPREADSHEET DATA GRID - NO BLOCKS) */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'countup' && (
        <TakeoffCountUpTab
          collapsedRooms={collapsedRooms}
          countUpRows={countUpRows}
          countUpSearch={countUpSearch}
          countUpStatusFilter={countUpStatusFilter}
          countUpStatusFilterStats={countUpStatusFilterStats}
          countUpViewMode={countUpViewMode}
          dynamicFloorSuggestions={dynamicFloorSuggestions}
          dynamicRoomSuggestions={dynamicRoomSuggestions}
          dynamicTagSuggestions={dynamicTagSuggestions}
          filteredCountUpRows={filteredCountUpRows}
          floorFilter={floorFilter}
          groupedRoomsData={groupedRoomsData}
          handleAddMultipleRows={handleAddMultipleRows}
          handleAddRow={handleAddRow}
          handleBatchDelete={handleBatchDelete}
          handleBatchUpdate={handleBatchUpdate}
          handleClearAllRows={handleClearAllRows}
          handleCreateNewRoom={handleCreateNewRoom}
          handleDeleteRow={handleDeleteRow}
          handleDownloadCountUpPdf={handleDownloadCountUpPdf}
          handleDuplicateRow={handleDuplicateRow}
          handleExportCountUpExcel={handleExportCountUpExcel}
          handleInitiateRowSwap={handleInitiateRowSwap}
          handleInspectItem={handleInspectItem}
          handleKeyDown={handleKeyDown}
          handlePrintCountUpPdf={handlePrintCountUpPdf}
          handleQtyChange={handleQtyChange}
          handleUnlinkCountUpRow={handleUnlinkCountUpRow}
          handleUpdateRow={handleUpdateRow}
          handleUpdateSupplyStatus={handleUpdateSupplyStatus}
          isExportingExcel={isExportingExcel}
          isExportingPdf={isExportingPdf}
          newRowTagInputRef={newRowTagInputRef}
          selectedRowIds={selectedRowIds}
          setActiveTab={setActiveTab}
          setCountUpSearch={setCountUpSearch}
          setCountUpStatusFilter={setCountUpStatusFilter}
          setCountUpViewMode={setCountUpViewMode}
          setFloorFilter={setFloorFilter}
          setSelectedRowIds={setSelectedRowIds}
          setShowCadModal={setShowCadModal}
          setShowPasteModal={setShowPasteModal}
          specifications={specifications}
          toggleRoomCollapse={toggleRoomCollapse}
          toggleSelectAllFiltered={toggleSelectAllFiltered}
          toggleSelectRow={toggleSelectRow}
          uniqueFloors={uniqueFloors}
        />
      )}

            {activeTab === 'spec' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          <div style={{ 
            background: 'var(--bg-secondary)', 
            border: '1px solid var(--border)', 
            borderRadius: '8px', 
            padding: '12px 16px',
            fontSize: '12px',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Info size={16} style={{ color: 'var(--text-info)' }} />
              <div>
                <strong>Centralized Plan Tag Specification:</strong> Default prices automatically populate from the catalog, and you can <strong>edit Cost, Trade, and Retail prices directly</strong> for this project.
              </div>
            </div>
            <button 
              className="btn btn-primary btn-xs"
              onClick={() => setShowGenerateModal(true)}
              style={{ display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap', fontWeight: 600 }}
            >
              <FileSpreadsheet size={12} /> Generate BOQ
            </button>
          </div>

          {uniqueTags.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border)' }}>
              No Plan Tags found yet. Head over to <strong>1. Room-by-Room Count-Up</strong> to enter fixture tags first.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* SUB-TAB NAVIGATOR (Point Fixtures | Linear LED Builder | Track Systems Builder) */}
              <div style={{ 
                display: 'flex', 
                gap: '8px', 
                borderBottom: '1px solid var(--border)', 
                paddingBottom: '10px' 
              }}>
                <button
                  className={`btn btn-sm ${specSubTab === 'fixtures' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setSpecSubTab('fixtures')}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: specSubTab === 'fixtures' ? 700 : 500 }}
                >
                  💡 Point Fixtures ({pointFixtureTags.length})
                </button>
                <button
                  className={`btn btn-sm ${specSubTab === 'leds' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setSpecSubTab('leds')}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: specSubTab === 'leds' ? 700 : 500 }}
                >
                  〰️ Linear LED Builder ({linearLedTags.length})
                </button>
                <button
                  className={`btn btn-sm ${specSubTab === 'tracks' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setSpecSubTab('tracks')}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: specSubTab === 'tracks' ? 700 : 500 }}
                >
                  🛤️ Track Systems Builder ({trackSystemTags.length})
                </button>
              </div>

              {/* -------------------------------------------------------- */}
              {/* SUB-TAB 1: POINT FIXTURES */}
              {/* -------------------------------------------------------- */}
      {specSubTab === 'fixtures' && (
        <PointFixturesTab
          handleCopySpecification={handleCopySpecification}
          handleInitiateSpecSwap={handleInitiateSpecSwap}
          handleInspectItem={handleInspectItem}
          handleRemoveAccessory={handleRemoveAccessory}
          handleRemoveProductFromSpec={handleRemoveProductFromSpec}
          handleResetSpecPrices={handleResetSpecPrices}
          handleUpdateAccessoryPrice={handleUpdateAccessoryPrice}
          handleUpdateAccessoryQtyPerFitting={handleUpdateAccessoryQtyPerFitting}
          handleUpdateSpecPrice={handleUpdateSpecPrice}
          handleUpdateSupplyStatus={handleUpdateSupplyStatus}
          handleUpdateTagType={handleUpdateTagType}
          openCatalogPicker={openCatalogPicker}
          pointFixtureTags={pointFixtureTags}
          setCopySourceTag={setCopySourceTag}
          setCopyTargetTag={setCopyTargetTag}
          setShowCustomCopyInput={setShowCustomCopyInput}
          specifications={specifications}
          uniqueTags={uniqueTags}
        />
      )}

              {/* -------------------------------------------------------- */}
              {/* SUB-TAB 2: LINEAR LED BUILDER */}
              {/* -------------------------------------------------------- */}
              {specSubTab === 'leds' && (
                <LinearLedBuilder
                  handleClearLedComponent={handleClearLedComponent}
                  handleInspectItem={handleInspectItem}
                  handleRemoveAccessory={handleRemoveAccessory}
                  handleRemoveProductFromSpec={handleRemoveProductFromSpec}
                  handleUpdateAccessoryPrice={handleUpdateAccessoryPrice}
                  handleUpdateAccessoryQtyPerFitting={handleUpdateAccessoryQtyPerFitting}
                  handleUpdateLedConfig={handleUpdateLedConfig}
                  handleUpdateLedDriverPrice={handleUpdateLedDriverPrice}
                  handleUpdateTagType={handleUpdateTagType}
                  linearLedTags={linearLedTags}
                  openCatalogPicker={openCatalogPicker}
                  setActiveLedRunConfigTag={setActiveLedRunConfigTag}
                  specifications={specifications}
                />
              )}

              {/* -------------------------------------------------------- */}
              {/* SUB-TAB 3: TRACK SYSTEMS BUILDER */}
              {/* -------------------------------------------------------- */}
              {specSubTab === 'tracks' && (
                <TrackSystemBuilder
                  countUpRows={countUpRows}
                  handleInspectItem={handleInspectItem}
                  handleLinkCountUpRowToTrack={handleLinkCountUpRowToTrack}
                  handleRemoveAccessory={handleRemoveAccessory}
                  handleRemoveProductFromSpec={handleRemoveProductFromSpec}
                  handleRemoveTrackDriver={handleRemoveTrackDriver}
                  handleRemoveTrackRail={handleRemoveTrackRail}
                  handleRemoveTrackSpot={handleRemoveTrackSpot}
                  handleUpdateAccessoryPrice={handleUpdateAccessoryPrice}
                  handleUpdateAccessoryQtyPerFitting={handleUpdateAccessoryQtyPerFitting}
                  handleUpdateTagType={handleUpdateTagType}
                  handleUpdateTrackDriver={handleUpdateTrackDriver}
                  handleUpdateTrackRail={handleUpdateTrackRail}
                  handleUpdateTrackSpot={handleUpdateTrackSpot}
                  linkPickerTrackTag={linkPickerTrackTag}
                  openCatalogPicker={openCatalogPicker}
                  setLinkPickerTrackTag={setLinkPickerTrackTag}
                  specifications={specifications}
                  trackSystemTags={trackSystemTags}
                />
              )}

            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAB 3: SUMMARY & TAKEOFF MATRIX */}
      {/* ------------------------------------------------------------- */}
      {activeTab === 'summary' && (
        <TakeoffMatrixTab
          activeMatrixTags={activeMatrixTags}
          categoryStats={categoryStats}
          filteredMatrixData={filteredMatrixData}
          handleExportMatrixCSV={handleExportMatrixCSV}
          handleMatrixCellChange={handleMatrixCellChange}
          hideEmptyRooms={hideEmptyRooms}
          linearLedTags={linearLedTags}
          matrixFloorFilter={matrixFloorFilter}
          matrixSearch={matrixSearch}
          pointFixtureTags={pointFixtureTags}
          setHideEmptyRooms={setHideEmptyRooms}
          setMatrixFloorFilter={setMatrixFloorFilter}
          setMatrixSearch={setMatrixSearch}
          setSummarySubTab={setSummarySubTab}
          specifications={specifications}
          stats={stats}
          summarySubTab={summarySubTab}
          trackSystemTags={trackSystemTags}
          uniqueFloors={uniqueFloors}
          uniqueTags={uniqueTags}
        />
      )}

      {/* ------------------------------------------------------------- */}
      {/* TAKEOFF FITTING SWAP VARIATION MODAL                           */}
      {/* ------------------------------------------------------------- */}
      {takeoffSwapModalOpen && takeoffSwapTarget && (
        <TakeoffSwapModal
          handleConfirmSwapAndOpenPicker={handleConfirmSwapAndOpenPicker}
          setTakeoffSwapModalOpen={setTakeoffSwapModalOpen}
          setTakeoffSwapNewArea={setTakeoffSwapNewArea}
          setTakeoffSwapNewTag={setTakeoffSwapNewTag}
          setTakeoffSwapQty={setTakeoffSwapQty}
          setTakeoffSwapReason={setTakeoffSwapReason}
          setTakeoffSwapScope={setTakeoffSwapScope}
          takeoffSwapNewArea={takeoffSwapNewArea}
          takeoffSwapNewTag={takeoffSwapNewTag}
          takeoffSwapQty={takeoffSwapQty}
          takeoffSwapReason={takeoffSwapReason}
          takeoffSwapScope={takeoffSwapScope}
          takeoffSwapTarget={takeoffSwapTarget}
        />
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: CATALOG SEARCH & PICKER */}
      {/* ------------------------------------------------------------- */}
      {catalogModalOpen && (
        <TakeoffCatalogPickerModal
          CATEGORY_OPTIONS={CATEGORY_OPTIONS}
          catalogCategory={catalogCategory}
          catalogLoading={catalogLoading}
          catalogResults={catalogResults}
          catalogSearch={catalogSearch}
          catalogTargetMode={catalogTargetMode}
          catalogTargetTag={catalogTargetTag}
          handleOpenCreateProduct={handleOpenCreateProduct}
          handleSelectCatalogItem={handleSelectCatalogItem}
          setCatalogCategory={setCatalogCategory}
          setCatalogModalOpen={setCatalogModalOpen}
          setCatalogSearch={setCatalogSearch}
          setInspectedForTag={setInspectedForTag}
          setInspectedProduct={setInspectedProduct}
        />
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: FULL FITTING SPECIFICATIONS PREVIEW (BEFORE / AFTER) */}
      {/* ------------------------------------------------------------- */}
      {inspectedProduct && (
        <TakeoffSpecPreviewModal
          catalogModalOpen={catalogModalOpen}
          catalogTargetMode={catalogTargetMode}
          handleSelectCatalogItem={handleSelectCatalogItem}
          inspectedForTag={inspectedForTag}
          inspectedProduct={inspectedProduct}
          setInspectedProduct={setInspectedProduct}
        />
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: BULK PASTE FROM EXCEL */}
      {/* ------------------------------------------------------------- */}
      {showPasteModal && (
        <TakeoffPasteModal
          handleProcessPaste={handleProcessPaste}
          parsePasteRows={parsePasteRows}
          pasteColumnOrder={pasteColumnOrder}
          pasteRawText={pasteRawText}
          setPasteColumnOrder={setPasteColumnOrder}
          setPasteRawText={setPasteRawText}
          setShowPasteModal={setShowPasteModal}
        />
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: CAD DRAWING (.DWG) INGESTION */}
      {/* ------------------------------------------------------------- */}
      {showCadModal && (
        <CadImportModal 
          isOpen={showCadModal}
          onClose={() => setShowCadModal(false)}
          onImportData={handleCadImport}
        />
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: COPY SPEC TO ANOTHER TAG */}
      {/* ------------------------------------------------------------- */}
      {copySourceTag && (
        <TakeoffCopySpecModal
          availableTargetTags={availableTargetTags}
          copySourceTag={copySourceTag}
          copyTargetTag={copyTargetTag}
          handleExecuteCopySpec={handleExecuteCopySpec}
          setCopySourceTag={setCopySourceTag}
          setCopyTargetTag={setCopyTargetTag}
          setShowCustomCopyInput={setShowCustomCopyInput}
          showCustomCopyInput={showCustomCopyInput}
          specifications={specifications}
        />
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: PER-RUN LED RUNS & DRIVERS CONFIGURATOR (e.g. 'LC', 'LJ') */}
      {/* ------------------------------------------------------------- */}
      {activeLedRunConfigTag && (
        <TakeoffLedRunModal
          activeLedRunConfigTag={activeLedRunConfigTag}
          countUpRows={countUpRows}
          handleUpdateLedRunAccessoryQty={handleUpdateLedRunAccessoryQty}
          handleUpdateLedRunOverride={handleUpdateLedRunOverride}
          handleUpdateRow={handleUpdateRow}
          openCatalogPicker={openCatalogPicker}
          setActiveLedRunConfigTag={setActiveLedRunConfigTag}
          specifications={specifications}
        />
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: GENERATE INTO BOQ SPREADSHEET CONFIRMATION */}
      {/* ------------------------------------------------------------- */}
      {showGenerateModal && (
        <TakeoffGenerateBoqModal
          countUpRows={countUpRows}
          generateMode={generateMode}
          groupingMode={groupingMode}
          handleConfirmGenerateBOQ={handleConfirmGenerateBOQ}
          includeRoomSpacers={includeRoomSpacers}
          setGenerateMode={setGenerateMode}
          setGroupingMode={setGroupingMode}
          setIncludeRoomSpacers={setIncludeRoomSpacers}
          setShowGenerateModal={setShowGenerateModal}
          stats={stats}
        />
      )}

      {/* ORDER-LEVEL IMPORTANT NOTES (EXCEL BOQ NOTES SECTION) */}
      <div className="card" style={{
        marginTop: '24px',
        marginBottom: '20px',
        border: '2px solid #3b82f6',
        borderRadius: '8px',
        overflow: 'hidden',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
      }}>
        <div style={{
          background: '#3b82f6',
          color: '#ffffff',
          padding: '8px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontWeight: 800,
          fontSize: '13px',
          letterSpacing: '0.5px'
        }}>
          <span>📝 NOTES:</span>
          <span style={{ fontSize: '11.5px', fontWeight: 500, opacity: 0.9 }}>
            Please use this space to leave important notes :)
          </span>
        </div>
        <div style={{ padding: '12px 16px', background: 'var(--bg-secondary)' }}>
          <textarea
            className="form-control"
            rows={3}
            placeholder="Type important order notes, instructions, project-specific requirements, or contractor notes here..."
            value={orderNotes || ''}
            onChange={(e) => onUpdateOrderNotes && onUpdateOrderNotes(e.target.value)}
            readOnly={!onUpdateOrderNotes}
            style={{
              width: '100%',
              fontSize: '13px',
              lineHeight: '1.5',
              background: 'var(--bg-primary)',
              color: 'var(--text-primary)',
              borderRadius: '6px',
              border: '1px solid var(--border)',
              padding: '10px 12px'
            }}
          />
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* MODAL: IN-ORDER AD-HOC PRODUCT CREATION (TAKEOFF SPEC)       */}
      {/* ------------------------------------------------------------- */}
      {showCreateProductModal && (
        <TakeoffAdHocProductModal
          catalogTargetTag={catalogTargetTag}
          customBrand={customBrand}
          customCategory={customCategory}
          customCostPrice={customCostPrice}
          customName={customName}
          customRetailPrice={customRetailPrice}
          customSku={customSku}
          customSupplier={customSupplier}
          handleCreateCustomProduct={handleCreateCustomProduct}
          isCreatingProduct={isCreatingProduct}
          setCustomBrand={setCustomBrand}
          setCustomCategory={setCustomCategory}
          setCustomCostPrice={setCustomCostPrice}
          setCustomName={setCustomName}
          setCustomRetailPrice={setCustomRetailPrice}
          setCustomSku={setCustomSku}
          setCustomSupplier={setCustomSupplier}
          setShowCreateProductModal={setShowCreateProductModal}
        />
      )}

    </div>
  );
}
