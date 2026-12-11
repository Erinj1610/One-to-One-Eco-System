import React, { useState, useEffect, useMemo } from 'react';
import {
  X, ClipboardList, Tag, Box, Package, Sparkles, Filter, Printer,
  ChevronDown, Check, ArrowUpDown, ArrowUp, ArrowDown, Split, Link2,
  CheckCircle2, AlertCircle, RefreshCw, Layers, ChevronRight, Plus, Trash2, Unlink,
  Search
} from 'lucide-react';
import PackingListStep1View from './PackingListStep1View';
import PackingListStep2View from './PackingListStep2View';
import PackingListStep4View from './PackingListStep4View';
import PackingListAreaReorderModal from './PackingListAreaReorderModal';
import PackingListLabelPrinterModal from './PackingListLabelPrinterModal';
import { API_BASE } from '../../api_config';

/**
 * Clean & Refined 4-Step Logistical Packing List Workbench:
 * Step 1: Summary & Kits (Consolidated Product Summary & Manual/Auto Kit Linker — No room noise, No AI guessing)
 * Step 2: Pick Sheet (Auto-Organized by Floor & Room with nested accessories, A4 Clipboard Print)
 * Step 3: Fitting Labels (Argox Barcode Label Printing)
 * Step 4: Boxing & Cartons (Box Assignment, Multi-Box Splitting & Outer Carton Labels)
 */
export default function PackingListWorkbenchModal({
  isOpen,
  onClose,
  initialDoc = null,
  preselectedKey = '',
  projects = {},
  allOrders = [],
  labelTemplates = [],
  onOpenTemplateManager,
  onSaved
}) {
  if (!isOpen) return null;

  // ─── WORKBENCH STEP STATE (1 to 4) ────────────────────────────────────────
  const [currentStep, setCurrentStep] = useState(() => {
    if (initialDoc) {
      const st = (initialDoc.status || '').toLowerCase();
      if (st.includes('box')) return 4;
      if (st.includes('label')) return 3;
      if (st.includes('pick') || st.includes('ready')) return 2;
      return 1;
    }
    return 1;
  });

  // Order selection state
  const [plOrderKey, setPlOrderKey] = useState(() => {
    if (initialDoc) return `${initialDoc.projectKey}:::${initialDoc.orderId}`;
    if (preselectedKey) return preselectedKey;
    return '';
  });
  const [plOrderSearchQuery, setPlOrderSearchQuery] = useState('');
  const [plOrderDropdownOpen, setPlOrderDropdownOpen] = useState(false);
  const [plNotes, setPlNotes] = useState(initialDoc?.notes || '');
  const [isSaving, setIsSaving] = useState(false);
  const [savedDoc, setSavedDoc] = useState(initialDoc || null);

  // Raw BOQ line items (original items across all rooms)
  const [rawItems, setRawItems] = useState([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);

  // Step 1: Consolidated Summary Models state
  // Each model: { modelKey, plan_code, one_one_code, supplier_code, description, total_ordered, room_instances: [], attachedItems: [{ itemKey, ratio, name, plan_code }] }
  const [summaryModels, setSummaryModels] = useState([]);
  const [summarySearchQuery, setSummarySearchQuery] = useState('');
  const [attachingToModelKey, setAttachingToModelKey] = useState(null); // modelKey receiving an attachment
  const [attachSelectedItemKey, setAttachSelectedItemKey] = useState('');
  const [attachRatioInput, setAttachRatioInput] = useState(1);
  const [attachModalSearch, setAttachModalSearch] = useState('');
  const [hideFullyPacked, setHideFullyPacked] = useState(false);
  const [plFilterFloor, setPlFilterFloor] = useState('ALL');
  const [expandedKitKeys, setExpandedKitKeys] = useState(() => new Set());
  const [expandedAreaKeys, setExpandedAreaKeys] = useState({});

  // Step 2 & 4: Exploded Room Pick Sheet rows
  const [plRows, setPlRows] = useState([]);
  const [plFilterArea, setPlFilterArea] = useState('ALL');
  const [plSelectedRowKeys, setPlSelectedRowKeys] = useState({});
  const [customAreaOrder, setCustomAreaOrder] = useState([]);
  const [showAreaReorderModal, setShowAreaReorderModal] = useState(false);

  // Step 4: Boxing state
  const [plAvailableBoxes, setPlAvailableBoxes] = useState(['Box 1', 'Box 2', 'Box 3']);
  const [plActiveBox, setPlActiveBox] = useState('Box 1');
  const [showOuterBoxLabelModal, setShowOuterBoxLabelModal] = useState(false);

  // Resolve active Project & Order metadata
  const [activeProjectKey, activeOrderId] = (plOrderKey || '').split(':::');
  const activeProjectObj = projects[activeProjectKey] || (savedDoc ? { name: savedDoc.projectName, client: savedDoc.projectClient } : null);
  const activeOrderObj = useMemo(() => {
    if (!activeOrderId) return null;
    return allOrders.find(o => String(o.id) === String(activeOrderId) && o.projectKey === activeProjectKey) || null;
  }, [allOrders, activeOrderId, activeProjectKey]);

  // Filtered orders list for dropdown
  const filteredOrdersList = useMemo(() => {
    if (!plOrderSearchQuery.trim()) return allOrders.slice(0, 50);
    const q = plOrderSearchQuery.toLowerCase();
    return allOrders.filter(o => {
      const qn = (o.quote_name || '').toLowerCase();
      const oid = String(o.id).toLowerCase();
      const pn = (o.projectName || '').toLowerCase();
      const pc = (o.projectClient || '').toLowerCase();
      return qn.includes(q) || oid.includes(q) || pn.includes(q) || pc.includes(q);
    }).slice(0, 50);
  }, [allOrders, plOrderSearchQuery]);

  // Helper: clean description by stripping room quantity suffixes like " — 5 units - HL", " - 1 units", " (4 units)"
  const cleanDescription = (desc) => {
    if (!desc) return '';
    let d = desc;
    // Strip trailing suffixes like " — 4 units - HL", " - 2 pcs", etc.
    d = d.replace(/\s*[\u2010-\u2015\u2212\-]+\s*\d+\s*(?:units?|pcs?|m?|fixtures?|items?)(?:\s*[\u2010-\u2015\u2212\-].*)?$/i, '');
    // Strip parenthetical/bracketed quantities like "(4 units)", "[4 units - HL]"
    d = d.replace(/\s*[\(\[]\s*\d+\s*(?:units?|pcs?|m?|fixtures?|items?)(?:[^\)\]]*)?[\)\]]\s*$/i, '');
    return d.trim();
  };

  // Helper: generate unique model key based on (plan_code, supplier_code, one_one_code, clean_desc)
  const getModelKey = (item) => {
    const plan = (item.plan_code || '').trim().toUpperCase();
    const sup = (item.supplier_code || '').trim().toUpperCase();
    const oto = (item.one_one_code || '').trim().toUpperCase();
    const desc = cleanDescription(item.description || item.name || '').toUpperCase();

    // 1. If item has Plan Code + (Supplier SKU or 1:1 Code), that defines the exact unique product model
    if (plan && (sup || oto)) {
      return `${plan}:::${sup || oto}`;
    }
    // 2. If item has Plan Code, group by Plan + Clean Base Description
    if (plan) {
      return `${plan}:::${desc || 'FIXTURE'}`;
    }
    // 3. If no Plan Code, group by SKU/1:1 Code + Clean Description
    if (sup || oto) {
      return `NO_PLAN:::${sup || oto}:::${desc}`;
    }
    // 4. Fallback for generic lines
    return `NO_PLAN:::GENERIC:::${desc || 'ITEM'}`;
  };

  // ─── BUILD CONSOLIDATED SUMMARY MODELS FROM RAW ITEMS ─────────────────────
  const buildSummaryModelsFromItems = (itemsList) => {
    const map = {};
    itemsList.forEach(it => {
      const key = getModelKey(it);
      const cleanedDesc = cleanDescription(it.description || it.name || '');
      if (!map[key]) {
        map[key] = {
          modelKey: key,
          plan_code: (it.plan_code || '').trim(),
          one_one_code: (it.one_one_code || '').trim(),
          supplier_code: (it.supplier_code || '').trim(),
          description: cleanedDesc,
          total_ordered: 0,
          total_already_packed: 0,
          total_remaining_to_pack: 0,
          room_instances: [],
          attachedItems: [], // user-defined attachments
        };
      }
      if (!map[key].one_one_code && it.one_one_code) map[key].one_one_code = it.one_one_code.trim();
      if (!map[key].supplier_code && it.supplier_code) map[key].supplier_code = it.supplier_code.trim();
      if (!map[key].description && cleanedDesc) map[key].description = cleanedDesc;
      map[key].total_ordered += Number(it.qty_ordered || 0);
      map[key].total_already_packed += Number(it.qty_already_packed || 0);
      map[key].total_remaining_to_pack += Number(it.remaining_to_pack !== undefined ? it.remaining_to_pack : (it.qty_ordered || 0));
      map[key].room_instances.push({
        ...it,
        description: cleanedDesc,
      });
    });

    return Object.values(map);
  };

  // Natural BOQ area appearance order
  const naturalBoqAreaOrder = useMemo(() => {
    const list = [];
    rawItems.forEach(it => {
      const a = (it.area || 'General / Unspecified').trim();
      if (a && !list.includes(a)) list.push(a);
    });
    return list;
  }, [rawItems]);

  // ─── LOAD RAW ORDER ITEMS ──────────────────────────────────────────────────
  const loadOrderItems = async (compositeKey, existingPlDoc = null) => {
    setPlOrderKey(compositeKey);
    setPlOrderDropdownOpen(false);
    setPlFilterArea('ALL');
    setPlSelectedRowKeys({});

    if (!compositeKey) {
      setRawItems([]);
      setSummaryModels([]);
      setPlRows([]);
      return;
    }

    const [pKey, oId] = compositeKey.split(':::');

    // 1. If editing existing packing list
    if (existingPlDoc && Array.isArray(existingPlDoc.items) && existingPlDoc.items.length > 0) {
      const boxesSet = new Set(['Box 1', 'Box 2', 'Box 3']);
      const existingRows = existingPlDoc.items.map((it, idx) => {
        const b = it.box_number || it.boxNumber || 'Box 1';
        boxesSet.add(b);
        return {
          rowKey: `row_${it.order_item_id || idx}_${idx}`,
          order_item_id: String(it.order_item_id || `item_${idx}`),
          parent_item_id: it.parent_item_id ? String(it.parent_item_id) : null,
          parent_fitting_code: it.parent_fitting_code || null,
          one_one_code: it.one_one_code || '',
          plan_code: it.plan_code || '',
          supplier_code: it.supplier_code || it.code || '',
          description: it.description || it.name || '',
          floor: it.floor || '',
          area: it.area || '',
          material_colour: it.material_colour || '',
          first_fix: it.first_fix || 'No',
          red_list: it.red_list || 'No',
          qty_ordered: Number(it.qty_ordered || it.qtyOrdered || 0),
          qty_packed: Number(it.qty_packed ?? it.qtyDelivered ?? 0),
          box_number: b,
          is_accessory: !!it.is_accessory || !!it.parent_item_id,
          is_split_child: false,
        };
      });
      setPlAvailableBoxes(Array.from(boxesSet));
      setPlRows(existingRows);
      setRawItems(existingRows);
      setSummaryModels(buildSummaryModelsFromItems(existingRows));
      const existingAreaOrder = [];
      existingRows.forEach(it => {
        const a = (it.area || 'General / Unspecified').trim();
        if (a && !existingAreaOrder.includes(a)) existingAreaOrder.push(a);
      });
      setCustomAreaOrder(existingAreaOrder);
      return;
    }

    // 2. Fetch fresh BOQ order items from backend
    setIsLoadingItems(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/logistics/order-items/${encodeURIComponent(oId)}?project_key=${encodeURIComponent(pKey)}`
      );
      if (res.ok) {
        const data = await res.json();
        const apiItems = (data.items || []).filter(
          it => (it.plan_code || '').trim() !== 'SPACER' && ((it.description || '').trim() !== '' || it.one_one_code || it.supplier_code)
        );
        const builtRaw = apiItems.map((it, idx) => {
          const ord = Number(it.qty_ordered || 0);
          const prevPacked = Number(it.qty_already_packed || 0);
          const rem = Math.max(0, it.remaining_to_pack !== undefined ? Number(it.remaining_to_pack) : ord - prevPacked);
          return {
            order_item_id: String(it.order_item_id || `item_${idx}`),
            one_one_code: it.one_one_code || '',
            plan_code: it.plan_code || '',
            supplier_code: it.supplier_code || '',
            description: it.description || '',
            floor: it.floor || '',
            area: it.area || '',
            material_colour: it.material_colour || '',
            first_fix: it.first_fix || 'No',
            red_list: it.red_list || 'No',
            qty_ordered: ord,
            qty_already_packed: prevPacked,
            remaining_to_pack: rem,
            qty_packed: rem, // Default to packing remaining unfulfilled balance!
            box_number: 'Box 1',
          };
        });
        setRawItems(builtRaw);
        const initialModels = buildSummaryModelsFromItems(builtRaw);
        setSummaryModels(initialModels);
        const initialAreas = [];
        builtRaw.forEach(it => {
          const a = (it.area || 'General / Unspecified').trim();
          if (a && !initialAreas.includes(a)) initialAreas.push(a);
        });
        setCustomAreaOrder(initialAreas);
      }
    } catch (err) {
      console.error('Failed to load order items:', err);
    } finally {
      setIsLoadingItems(false);
    }
  };

  // On mount or when props change
  useEffect(() => {
    if (initialDoc) {
      setSavedDoc(initialDoc);
      const composite = `${initialDoc.projectKey}:::${initialDoc.orderId}`;
      loadOrderItems(composite, initialDoc);
    } else if (preselectedKey) {
      loadOrderItems(preselectedKey, null);
    }
  }, [initialDoc, preselectedKey]);

  // ─── STEP 1 ACTIONS: MANUAL & PLAN CODE LINKING ────────────────────────────
  // Auto-link items that share the exact same Plan Code (optional user-triggered shortcut)
  const handleAutoLinkByPlanCode = () => {
    const parentKeysToExpand = [];
    setSummaryModels(prev => {
      const planGroups = {};
      prev.forEach(m => {
        const pc = (m.plan_code || '').trim().toUpperCase();
        if (pc && pc !== 'SPACER') {
          if (!planGroups[pc]) planGroups[pc] = [];
          planGroups[pc].push(m);
        }
      });

      const updated = prev.map(m => ({ ...m, attachedItems: [...(m.attachedItems || [])] }));

      Object.values(planGroups).forEach(group => {
        if (group.length > 1) {
          // The primary fixture is the first item or the one with the highest count of room instances
          const sorted = [...group].sort((a, b) => (b.room_instances?.length || 0) - (a.room_instances?.length || 0));
          const primary = sorted[0];
          const secondaries = sorted.slice(1);

          const targetModel = updated.find(m => m.modelKey === primary.modelKey);
          if (targetModel) {
            parentKeysToExpand.push(targetModel.modelKey);
            const newAtts = [...targetModel.attachedItems];
            secondaries.forEach(sec => {
              if (!newAtts.some(att => att.itemKey === sec.modelKey)) {
                const ratio = targetModel.total_ordered > 0
                  ? Math.max(1, Math.round(sec.total_ordered / targetModel.total_ordered))
                  : 1;
                newAtts.push({
                  itemKey: sec.modelKey,
                  ratio,
                  name: sec.description || sec.supplier_code || sec.plan_code,
                  plan_code: sec.plan_code,
                });
              }
            });
            targetModel.attachedItems = newAtts;
          }
        }
      });
      return updated;
    });

    setExpandedKitKeys(prev => {
      const next = new Set(prev);
      parentKeysToExpand.forEach(k => next.add(k));
      return next;
    });
  };

  const handleClearAllPairings = () => {
    setSummaryModels(prev => prev.map(m => ({ ...m, attachedItems: [] })));
    setExpandedKitKeys(new Set());
  };

  const handleRemoveAttachmentFromModel = (parentModelKey, attachedItemKey) => {
    setSummaryModels(prev => prev.map(m => {
      if (m.modelKey !== parentModelKey) return m;
      return {
        ...m,
        attachedItems: (m.attachedItems || []).filter(a => a.itemKey !== attachedItemKey),
      };
    }));
  };

  const handleConfirmManualAttach = () => {
    if (!attachingToModelKey || !attachSelectedItemKey) return;
    const targetItemModel = summaryModels.find(m => m.modelKey === attachSelectedItemKey);
    if (!targetItemModel) return;

    setSummaryModels(prev => prev.map(m => {
      if (m.modelKey !== attachingToModelKey) return m;
      const filtered = (m.attachedItems || []).filter(a => a.itemKey !== attachSelectedItemKey);
      return {
        ...m,
        attachedItems: [
          ...filtered,
          {
            itemKey: targetItemModel.modelKey,
            ratio: Number(attachRatioInput) || 1,
            name: targetItemModel.description || targetItemModel.supplier_code || targetItemModel.plan_code,
            plan_code: targetItemModel.plan_code,
          }
        ]
      };
    }));
    // Auto-expand the parent kit
    setExpandedKitKeys(prev => {
      const next = new Set(prev);
      next.add(attachingToModelKey);
      return next;
    });
    setAttachingToModelKey(null);
    setAttachSelectedItemKey('');
    setAttachRatioInput(1);
    setAttachModalSearch('');
  };

  // Toggle single kit expand/collapse in tree view
  const toggleKitExpand = (modelKey) => {
    setExpandedKitKeys(prev => {
      const next = new Set(prev);
      if (next.has(modelKey)) next.delete(modelKey);
      else next.add(modelKey);
      return next;
    });
  };

  // Toggle all kits expand/collapse
  const toggleAllKits = () => {
    const kitKeys = summaryModels
      .filter(m => m.attachedItems && m.attachedItems.length > 0)
      .map(m => m.modelKey);
    const allExpanded = kitKeys.length > 0 && kitKeys.every(k => expandedKitKeys.has(k));
    if (allExpanded) {
      setExpandedKitKeys(new Set());
    } else {
      setExpandedKitKeys(new Set(kitKeys));
    }
  };

  // Toggle room breakdown drawer
  const toggleAreaBreakdown = (modelKey) => {
    setExpandedAreaKeys(prev => ({
      ...prev,
      [modelKey]: !prev[modelKey],
    }));
  };

  // Open rich attach modal with smart defaults
  const handleOpenAttachModal = (parentKey) => {
    const parent = summaryModels.find(m => m.modelKey === parentKey);
    if (!parent) return;

    setAttachingToModelKey(parentKey);
    setAttachModalSearch('');

    const candidates = summaryModels.filter(m =>
      m.modelKey !== parentKey &&
      !(parent.attachedItems || []).some(a => a.itemKey === m.modelKey)
    );

    const parentPlan = (parent.plan_code || '').trim().toUpperCase();
    const matchingPlanCandidate = candidates.find(m =>
      parentPlan && m.plan_code && m.plan_code.trim().toUpperCase() === parentPlan
    );

    if (matchingPlanCandidate) {
      setAttachSelectedItemKey(matchingPlanCandidate.modelKey);
      const ratio = parent.total_ordered > 0
        ? Math.max(1, Math.round(matchingPlanCandidate.total_ordered / parent.total_ordered))
        : 1;
      setAttachRatioInput(ratio);
    } else if (candidates.length > 0) {
      setAttachSelectedItemKey(candidates[0].modelKey);
      setAttachRatioInput(1);
    } else {
      setAttachSelectedItemKey('');
      setAttachRatioInput(1);
    }
  };

  // Helper: map of which items have been allocated/consumed under parent kits
  const childAllocationStats = useMemo(() => {
    const stats = {};
    summaryModels.forEach(parent => {
      (parent.attachedItems || []).forEach(att => {
        if (!stats[att.itemKey]) {
          stats[att.itemKey] = { consumedTotal: 0, parentRefs: [] };
        }
        const consumed = (Number(parent.total_ordered) || 0) * (Number(att.ratio) || 1);
        stats[att.itemKey].consumedTotal += consumed;
        stats[att.itemKey].parentRefs.push({
          parentKey: parent.modelKey,
          parentPlan: parent.plan_code,
          parentDesc: parent.description,
          ratio: att.ratio,
          consumedCount: consumed,
        });
      });
    });
    return stats;
  }, [summaryModels]);

  // Backward-compatible attachedItemKeyToParentMap for Step 2 Pick Sheet
  const attachedItemKeyToParentMap = useMemo(() => {
    const map = {};
    summaryModels.forEach(parent => {
      (parent.attachedItems || []).forEach(att => {
        map[att.itemKey] = {
          parentKey: parent.modelKey,
          parentDesc: parent.description,
          parentPlan: parent.plan_code,
          ratio: att.ratio,
        };
      });
    });
    return map;
  }, [summaryModels]);

  // Top-level summary models for Step 1:
  // - Parent models with attached components
  // - Standalone items not attached to anything
  // - Items with remaining leftover spares (total_ordered > consumedTotal)
  const topLevelSummaryModels = useMemo(() => {
    return summaryModels.filter(m => {
      if (m.attachedItems && m.attachedItems.length > 0) return true;
      const stats = childAllocationStats[m.modelKey];
      if (!stats || stats.parentRefs.length === 0) return true;
      const totalOrdered = Number(m.total_ordered) || 0;
      const leftover = totalOrdered - stats.consumedTotal;
      return leftover > 0;
    });
  }, [summaryModels, childAllocationStats]);

  // ─── AREA / ROOM ORDERING CONTROLS ─────────────────────────────────────────
  const handleMoveArea = (areaName, direction) => {
    setCustomAreaOrder(prevOrder => {
      const currentList = prevOrder.length > 0 ? [...prevOrder] : (plUniqueAreas.length > 0 ? [...plUniqueAreas] : [...naturalBoqAreaOrder]);
      const idx = currentList.indexOf(areaName);
      if (idx === -1) return currentList;

      const next = [...currentList];
      if (direction === 'up' && idx > 0) {
        const swap = next[idx - 1];
        next[idx - 1] = next[idx];
        next[idx] = swap;
      } else if (direction === 'down' && idx < next.length - 1) {
        const swap = next[idx + 1];
        next[idx + 1] = next[idx];
        next[idx] = swap;
      } else if (direction === 'top' && idx > 0) {
        const item = next.splice(idx, 1)[0];
        next.unshift(item);
      } else if (direction === 'bottom' && idx < next.length - 1) {
        const item = next.splice(idx, 1)[0];
        next.push(item);
      }
      return next;
    });
  };

  const handleResetAreaOrderToBoq = () => {
    if (naturalBoqAreaOrder.length > 0) {
      setCustomAreaOrder([...naturalBoqAreaOrder]);
    }
  };

  const handleSortAreasAlpha = (descending = false) => {
    setCustomAreaOrder(prev => {
      const list = prev.length > 0 ? [...prev] : [...naturalBoqAreaOrder];
      return [...list].sort((a, b) => descending ? b.localeCompare(a) : a.localeCompare(b));
    });
  };

  // ─── EXPLODE SUMMARY KITS INTO AUTO-ORGANIZED ROOM PICK SHEET (STEP 2) ─────
  const generatePickSheetRows = () => {
    if (rawItems.length === 0) return;

    const attachedKeysSet = new Set(Object.keys(attachedItemKeyToParentMap));
    const explodedRows = [];

    // Group raw BOQ items by area / room
    const roomsMap = {};
    const rawAreasOrder = [];
    rawItems.forEach(it => {
      const room = (it.area || 'General / Unspecified').trim();
      if (!roomsMap[room]) {
        roomsMap[room] = [];
        rawAreasOrder.push(room);
      }
      roomsMap[room].push(it);
    });

    let activeAreaOrder = customAreaOrder.length > 0 ? [...customAreaOrder] : [...rawAreasOrder];
    rawAreasOrder.forEach(r => {
      if (!activeAreaOrder.includes(r)) activeAreaOrder.push(r);
    });
    if (customAreaOrder.length === 0 && activeAreaOrder.length > 0) {
      setCustomAreaOrder(activeAreaOrder);
    }

    const orderedRooms = [
      ...activeAreaOrder.filter(a => roomsMap[a]),
      ...Object.keys(roomsMap).filter(a => !activeAreaOrder.includes(a))
    ];

    orderedRooms.forEach(roomName => {
      const itemsInRoom = roomsMap[roomName];

      itemsInRoom.forEach(it => {
        const itModelKey = getModelKey(it);
        const modelDef = summaryModels.find(m => m.modelKey === itModelKey);
        const isAttachedToOther = attachedKeysSet.has(itModelKey);

        if (isAttachedToOther) return;

        const parentRowKey = `row_${it.order_item_id}_${roomName}_${Math.random().toString(36).slice(2, 6)}`;
        const ord = Number(it.qty_ordered || 0);
        const prevPacked = Number(it.qty_already_packed || 0);
        const rem = it.remaining_to_pack !== undefined ? Number(it.remaining_to_pack) : Math.max(0, ord - prevPacked);

        explodedRows.push({
          rowKey: parentRowKey,
          order_item_id: it.order_item_id,
          parent_item_id: null,
          parent_fitting_code: null,
          one_one_code: it.one_one_code || '',
          plan_code: it.plan_code || '',
          supplier_code: it.supplier_code || '',
          description: cleanDescription(it.description),
          floor: it.floor || '',
          area: it.area || '',
          material_colour: it.material_colour || '',
          first_fix: it.first_fix || 'No',
          red_list: it.red_list || 'No',
          qty_ordered: ord,
          qty_already_packed: prevPacked,
          remaining_to_pack: rem,
          qty_packed: rem, // default to remaining unfulfilled balance!
          box_number: 'Box 1',
          is_accessory: false,
          is_split_child: false,
        });

        // Nest any attached items proportionally in this room
        if (modelDef && Array.isArray(modelDef.attachedItems)) {
          modelDef.attachedItems.forEach((att, attIdx) => {
            const attModel = summaryModels.find(m => m.modelKey === att.itemKey);
            if (!attModel) return;
            const ratio = Number(att.ratio) || 1;
            const nestedTotalQty = ord * ratio;
            const nestedRemQty = rem * ratio;
            const nestedPrevPacked = Math.max(0, nestedTotalQty - nestedRemQty);

            // Find matching raw accessory item in this room if it existed
            const matchingRawInRoom = itemsInRoom.find(x => getModelKey(x) === att.itemKey);
            const rawAccId = matchingRawInRoom?.order_item_id ? String(matchingRawInRoom.order_item_id) : `acc_${it.order_item_id}_${attIdx}`;

            explodedRows.push({
              rowKey: `att_${parentRowKey}_${attIdx}_${Math.random().toString(36).slice(2, 6)}`,
              order_item_id: rawAccId,
              parent_item_id: String(it.order_item_id),
              parent_fitting_code: it.plan_code || it.description || 'Parent Fitting',
              one_one_code: attModel.one_one_code || '',
              plan_code: attModel.plan_code || it.plan_code || '',
              supplier_code: attModel.supplier_code || '',
              description: attModel.description || '',
              floor: it.floor || '',
              area: it.area || '',
              material_colour: '',
              first_fix: 'No',
              red_list: 'No',
              qty_ordered: nestedTotalQty,
              qty_already_packed: nestedPrevPacked,
              remaining_to_pack: nestedRemQty,
              qty_packed: nestedRemQty,
              box_number: 'Box 1',
              is_accessory: true,
              is_split_child: false,
            });
          });
        }
      });
    });

    setPlRows(explodedRows);
  };

  const handleProceedToStep2PickSheet = () => {
    generatePickSheetRows();
    setCurrentStep(2);
  };

  // ─── STEP 2 FILTERS & ACTIONS ─────────────────────────────────────────────
  const plUniqueAreas = useMemo(() => {
    const s = new Set();
    plRows.forEach(r => {
      const a = (r.area || 'General / Unspecified').trim();
      if (a) s.add(a);
    });
    const foundList = Array.from(s);
    return [
      ...customAreaOrder.filter(a => foundList.includes(a)),
      ...foundList.filter(a => !customAreaOrder.includes(a))
    ];
  }, [plRows, customAreaOrder]);

  const sortedPlRows = useMemo(() => {
    if (!customAreaOrder || customAreaOrder.length === 0) return plRows;
    const areaRank = {};
    customAreaOrder.forEach((area, idx) => {
      areaRank[area.trim().toLowerCase()] = idx;
    });

    return [...plRows].sort((a, b) => {
      const aArea = (a.area || 'General / Unspecified').trim().toLowerCase();
      const bArea = (b.area || 'General / Unspecified').trim().toLowerCase();
      const rankA = areaRank[aArea] !== undefined ? areaRank[aArea] : 9999;
      const rankB = areaRank[bArea] !== undefined ? areaRank[bArea] : 9999;
      if (rankA !== rankB) return rankA - rankB;
      return 0; // maintain relative row order within same room
    });
  }, [plRows, customAreaOrder]);

  const plUniqueFloors = useMemo(() => {
    const s = new Set();
    plRows.forEach(r => {
      const f = (r.floor || '').trim();
      if (f) s.add(f);
    });
    return Array.from(s);
  }, [plRows]);

  const visiblePlRows = useMemo(() => {
    let rows = [...sortedPlRows];
    if (plFilterFloor !== 'ALL') {
      rows = rows.filter(r => (r.floor || '').trim().toLowerCase() === plFilterFloor.trim().toLowerCase());
    }
    if (plFilterArea !== 'ALL') {
      rows = rows.filter(r => (r.area || '').trim().toLowerCase() === plFilterArea.trim().toLowerCase());
    }
    return rows;
  }, [sortedPlRows, plFilterFloor, plFilterArea]);

  const handleToggleRoom = (roomName) => {
    const roomRows = plRows.filter(r => (r.area || 'General / Unspecified').trim() === roomName.trim());
    const totalRemaining = roomRows.reduce((sum, r) => sum + Number(r.remaining_to_pack || 0), 0);
    if (totalRemaining <= 0) {
      alert(`Notice: All items in "${roomName}" were already packed in previous packing lists (0 pcs remaining to pack).\n\nTo repack items from this room, please edit or void the existing packing list from the main Logistics table.`);
      return;
    }
    setPlRows(prev => {
      const isAnyPacked = roomRows.some(r => Number(r.qty_packed || 0) > 0);
      return prev.map(r => {
        if ((r.area || 'General / Unspecified').trim() !== roomName.trim()) return r;
        const targetVal = isAnyPacked ? 0 : (r.remaining_to_pack !== undefined ? r.remaining_to_pack : r.qty_ordered);
        return { ...r, qty_packed: targetVal };
      });
    });
  };

  const handlePackRoom = (roomName) => {
    const roomRows = plRows.filter(r => (r.area || 'General / Unspecified').trim() === roomName.trim());
    const totalRemaining = roomRows.reduce((sum, r) => sum + Number(r.remaining_to_pack || 0), 0);
    if (totalRemaining <= 0) {
      alert(`Notice: All items in "${roomName}" were already packed in previous packing lists (0 pcs remaining to pack).\n\nTo repack items from this room, please edit or void the existing packing list from the main Logistics table.`);
      return;
    }
    setPlRows(prev => prev.map(r => {
      if ((r.area || 'General / Unspecified').trim() !== roomName.trim()) return r;
      const targetVal = r.remaining_to_pack !== undefined ? r.remaining_to_pack : r.qty_ordered;
      return { ...r, qty_packed: targetVal };
    }));
  };

  const handleZeroRoom = (roomName) => {
    setPlRows(prev => prev.map(r => {
      if ((r.area || 'General / Unspecified').trim() !== roomName.trim()) return r;
      return { ...r, qty_packed: 0 };
    }));
  };

  const handlePackAllRemaining = () => {
    setPlRows(prev => prev.map(r => ({
      ...r,
      qty_packed: r.remaining_to_pack !== undefined ? r.remaining_to_pack : r.qty_ordered,
    })));
  };

  const handlePackAll = () => handlePackAllRemaining();

  const handleZeroAll = () => {
    setPlRows(prev => prev.map(r => ({ ...r, qty_packed: 0 })));
  };

  // Print warehouse pick sheet (A4 clipboard layout)
  const handlePrintWarehouseWorksheet = () => {
    const printWindow = window.open('', '_blank', 'width=950,height=800');
    if (!printWindow) {
      alert('Please allow popups to print the Warehouse Pick Sheet.');
      return;
    }

    const rowsByRoom = {};
    visiblePlRows.forEach(r => {
      const room = (r.area || 'General / Unspecified').trim();
      if (!rowsByRoom[room]) rowsByRoom[room] = [];
      rowsByRoom[room].push(r);
    });

    const orderedRoomsList = [
      ...customAreaOrder.filter(r => rowsByRoom[r]),
      ...Object.keys(rowsByRoom).filter(r => !customAreaOrder.includes(r))
    ];

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Warehouse Pick Sheet - ${activeOrderObj?.quote_name || activeOrderId || 'Order'}</title>
        <style>
          @page { size: A4 portrait; margin: 12mm 10mm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; font-size: 11px; color: #111; margin: 0; padding: 0; }
          .header { border-bottom: 2px solid #111; padding-bottom: 8px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: flex-start; }
          .title { font-size: 18px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; }
          .meta { font-size: 11px; color: #444; line-height: 1.4; }
          .room-section { margin-bottom: 14px; page-break-inside: avoid; }
          .room-title { font-size: 12px; font-weight: 800; background: #e2e8f0; padding: 4px 8px; border-radius: 4px; border-left: 4px solid #0f172a; margin-bottom: 6px; text-transform: uppercase; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 6px; }
          th { border-bottom: 1.5px solid #333; font-size: 10px; font-weight: 700; text-transform: uppercase; padding: 4px 6px; text-align: left; }
          td { border-bottom: 1px solid #e2e8f0; padding: 5px 6px; font-size: 10.5px; vertical-align: middle; }
          .acc-row { background: #f8fafc; color: #475569; }
          .acc-indent { padding-left: 14px; }
          .chk-box { width: 14px; height: 14px; border: 1.5px solid #111; display: inline-block; vertical-align: middle; border-radius: 2px; }
          .code-badge { font-weight: 800; font-family: monospace; }
          .signoff { margin-top: 20px; border-top: 1px dashed #94a3b8; padding-top: 10px; display: flex; justify-content: space-between; font-size: 11px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="title">Warehouse Pick & Pack Sheet</div>
            <div class="meta">
              <strong>Project:</strong> ${activeProjectObj?.name || '—'} &bull;
              <strong>Client:</strong> ${activeProjectObj?.client || '—'}<br/>
              <strong>Order / BOQ:</strong> ${activeOrderObj?.quote_name || activeOrderId || '—'}
            </div>
          </div>
          <div style="text-align: right;" class="meta">
            <strong>Date:</strong> ${new Date().toLocaleDateString('en-GB')}<br/>
            <strong>Status:</strong> Floor Picking Ready
          </div>
        </div>

        ${orderedRoomsList.map((room, idx) => `
          <div class="room-section">
            <div class="room-title">Room #${idx + 1}: ${room}</div>
            <table>
              <thead>
                <tr>
                  <th style="width: 25px; text-align: center;">Pick</th>
                  <th style="width: 80px;">Plan Code</th>
                  <th style="width: 100px;">SKU / Code</th>
                  <th>Description & Specification</th>
                  <th style="width: 50px; text-align: center;">Ord</th>
                  <th style="width: 50px; text-align: center;">Picked</th>
                </tr>
              </thead>
              <tbody>
                ${rowsByRoom[room].map(r => `
                  <tr class="${r.is_accessory ? 'acc-row' : ''}">
                    <td style="text-align: center;"><div class="chk-box"></div></td>
                    <td class="code-badge">${r.plan_code || '—'}</td>
                    <td>${r.supplier_code || r.one_one_code || '—'}</td>
                    <td class="${r.is_accessory ? 'acc-indent' : ''}">
                      ${r.is_accessory ? '↳ [Attached] ' : ''}${r.description}
                    </td>
                    <td style="text-align: center; font-weight: 700;">${r.qty_ordered}</td>
                    <td style="text-align: center;">______</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `).join('')}

        <div class="signoff">
          <div>Picked By: ___________________________ &nbsp;&nbsp; Date: _____________</div>
          <div>Checked By: ___________________________ &nbsp;&nbsp; Date: _____________</div>
        </div>

        <script>
          window.onload = function() { window.print(); };
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  // ─── SAVE PACKING LIST TO BACKEND ─────────────────────────────────────────
  const savePackingListToBackend = async (targetStageName = 'Pick Sheet Ready') => {
    if (!plOrderKey) {
      alert('Please select a destination order first.');
      return null;
    }
    const [pKey, oId] = plOrderKey.split(':::');

    const activeItems = sortedPlRows
      .filter(r => Number(r.qty_packed) > 0)
      .map(r => ({
        order_item_id: r.order_item_id ? String(r.order_item_id) : null,
        parent_item_id: r.parent_item_id ? String(r.parent_item_id) : null,
        parent_fitting_code: r.parent_fitting_code || null,
        one_one_code: r.one_one_code || '',
        plan_code: r.plan_code || '',
        supplier_code: r.supplier_code || '',
        description: r.description || '',
        floor: r.floor || '',
        area: r.area || '',
        material_colour: r.material_colour || '',
        first_fix: r.first_fix || 'No',
        red_list: r.red_list || 'No',
        qty_ordered: Number(r.qty_ordered || 0),
        qty_packed: Number(r.qty_packed || 0),
        qty_backorder: Math.max(0, Number(r.qty_ordered || 0) - Number(r.qty_packed || 0)),
        box_number: r.box_number || 'Box 1',
        is_accessory: !!r.is_accessory || !!r.parent_item_id,
      }));

    if (activeItems.length === 0) {
      alert('Please specify a Packed Qty greater than 0 for at least one item.');
      return null;
    }

    setIsSaving(true);
    try {
      const docId = savedDoc?.id || initialDoc?.id;
      const url = docId
        ? `${API_BASE}/api/logistics/packing-list/${encodeURIComponent(docId)}`
        : `${API_BASE}/api/logistics/packing-list`;
      const method = docId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_key: pKey,
          order_id: oId,
          notes: plNotes,
          status: targetStageName,
          items: activeItems,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Failed to save packing list');
      }

      const data = await res.json();
      const resultingDoc = data.packing_list || {
        id: data.id || docId,
        projectKey: pKey,
        orderId: oId,
        items: activeItems,
        status: targetStageName,
      };

      setSavedDoc(resultingDoc);
      if (onSaved) onSaved(resultingDoc);
      return resultingDoc;
    } catch (err) {
      alert(`Error saving packing list: ${err.message}`);
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  // Step 2 Proceed
  const handleStep2SaveAndProceed = async () => {
    const doc = await savePackingListToBackend('Pick Sheet Ready');
    if (doc) setCurrentStep(3); // Advance to Step 3: Fitting Labels
  };

  // Step 3 Proceed
  const handleStep3AdvanceToBoxing = async () => {
    if (savedDoc?.id) {
      try {
        await fetch(`${API_BASE}/api/logistics/packing-list/${encodeURIComponent(savedDoc.id)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'Labels Printed' }),
        });
        setSavedDoc(prev => (prev ? { ...prev, status: 'Labels Printed' } : prev));
        if (onSaved) onSaved({ ...savedDoc, status: 'Labels Printed' });
      } catch (e) {
        console.warn('Could not update stage status:', e);
      }
    }
    setCurrentStep(4); // Advance to Step 4: Boxing
  };

  // ─── STEP 4 ACTIONS: BOXING & MULTI-BOX SPLITTING ─────────────────────────
  const handleAddBox = () => {
    const nextNum = plAvailableBoxes.length + 1;
    const name = `Box ${nextNum}`;
    setPlAvailableBoxes(prev => [...prev, name]);
    setPlActiveBox(name);
  };

  const handleAssignSelectedToActiveBox = () => {
    const selectedKeys = Object.keys(plSelectedRowKeys).filter(k => plSelectedRowKeys[k]);
    if (selectedKeys.length === 0) {
      alert(`Check at least one item in the table to assign to ${plActiveBox}`);
      return;
    }
    setPlRows(prev =>
      prev.map(r => (selectedKeys.includes(r.rowKey) ? { ...r, box_number: plActiveBox } : r))
    );
    setPlSelectedRowKeys({});
  };

  // Split quantity across multiple boxes in Step 4
  const handleSplitBoxRow = (row) => {
    const currentPacked = Number(row.qty_packed || 0);
    if (currentPacked <= 1) {
      alert('Packed quantity must be at least 2 to split into another box.');
      return;
    }
    const splitQty = Math.floor(currentPacked / 2);
    const remQty = currentPacked - splitQty;

    setPlRows(prev => {
      const copy = [...prev];
      const targetIdx = copy.findIndex(r => r.rowKey === row.rowKey);
      if (targetIdx === -1) return prev;

      copy[targetIdx] = { ...copy[targetIdx], qty_packed: remQty };
      const nextBoxNum = plAvailableBoxes.length + 1;
      const nextBoxName = `Box ${nextBoxNum}`;
      if (!plAvailableBoxes.includes(nextBoxName)) {
        setPlAvailableBoxes(b => [...b, nextBoxName]);
      }

      const newChild = {
        ...copy[targetIdx],
        rowKey: `split_box_${row.order_item_id}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        qty_packed: splitQty,
        qty_ordered: splitQty,
        box_number: nextBoxName,
        is_split_child: true,
      };
      copy.splice(targetIdx + 1, 0, newChild);
      return copy;
    });
  };

  const boxSummaryCounts = useMemo(() => {
    const map = {};
    plRows.forEach(r => {
      const b = r.box_number || 'Box 1';
      map[b] = (map[b] || 0) + Number(r.qty_packed || 0);
    });
    return map;
  }, [plRows]);

  const handleFinalizeBoxing = async () => {
    const doc = await savePackingListToBackend('Boxed');
    if (doc) {
      alert(`Packing List ${doc.id} is 100% Boxed and Ready for Delivery Note dispatch!`);
      onClose();
    }
  };

  // Filtered summary models for search in Step 1
  const visibleSummaryModels = useMemo(() => {
    let list = topLevelSummaryModels;
    if (hideFullyPacked) {
      list = list.filter(m => m.total_remaining_to_pack > 0 || (m.attachedItems && m.attachedItems.length > 0));
    }
    if (!summarySearchQuery.trim()) return list;
    const q = summarySearchQuery.toLowerCase();
    return list.filter(m =>
      (m.plan_code || '').toLowerCase().includes(q) ||
      (m.supplier_code || '').toLowerCase().includes(q) ||
      (m.description || '').toLowerCase().includes(q)
    );
  }, [topLevelSummaryModels, hideFullyPacked, summarySearchQuery]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        background: 'rgba(0,0,0,0.84)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '12px',
      }}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          borderRadius: '14px',
          width: '97vw',
          maxWidth: '1520px',
          height: '95vh',
          maxHeight: '940px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 25px 60px -15px rgba(0,0,0,0.8)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* ─── WORKBENCH HEADER WITH 4-STEP PIPELINE STEPPER ──────────────────── */}
        <div
          style={{
            padding: '14px 24px',
            borderBottom: '1px solid #e2e8f0',
            background: '#f8fafc',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexShrink: 0,
          }}
        >
          {/* Left: Doc & Project Meta */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                background: '#f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#0284c7',
                border: '1px solid #e2e8f0',
              }}
            >
              <Package size={18} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.01em' }}>
                  {initialDoc ? `PACKING LIST — ${initialDoc.id}` : 'NEW PACKING LIST'}
                </span>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: '4px',
                    background:
                      currentStep === 4
                        ? '#ecfdf5'
                        : currentStep === 3
                        ? '#f5f3ff'
                        : currentStep === 2
                        ? '#f0fdf4'
                        : '#fef3c7',
                    color:
                      currentStep === 4
                        ? '#059669'
                        : currentStep === 3
                        ? '#7c3aed'
                        : currentStep === 2
                        ? '#0284c7'
                        : '#b45309',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  Step {currentStep}: {currentStep === 1 ? 'Product Summary' : currentStep === 2 ? 'Pick Sheet' : currentStep === 3 ? 'Fitting Labels' : 'Boxing & Cartons'}
                </span>
              </div>
              <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>
                Project: <strong style={{ color: '#0f172a', fontWeight: 600 }}>{activeProjectObj?.name || 'Project'}</strong> &bull; Order: <strong style={{ color: '#0f172a', fontWeight: 600 }}>{activeOrderObj?.quote_name || activeOrderObj?.id || '—'}</strong>
              </div>
            </div>
          </div>

          {/* Center: 4-Step Stepper Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#ffffff', padding: '4px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <button
              type="button"
              style={{
                borderRadius: '6px',
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: currentStep === 1 ? 700 : 500,
                background: currentStep === 1 ? '#0f172a' : 'transparent',
                color: currentStep === 1 ? '#ffffff' : '#64748b',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: currentStep === 1 ? '0 1px 2px rgba(15,23,42,0.15)' : 'none',
                transition: 'all 0.15s ease'
              }}
              onClick={() => setCurrentStep(1)}
            >
              <Layers size={13} /> 1. Product Summary
            </button>

            <ChevronRight size={12} style={{ color: '#cbd5e1' }} />

            <button
              type="button"
              style={{
                borderRadius: '6px',
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: currentStep === 2 ? 700 : 500,
                background: currentStep === 2 ? '#0f172a' : 'transparent',
                color: currentStep === 2 ? '#ffffff' : '#64748b',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: currentStep === 2 ? '0 1px 2px rgba(15,23,42,0.15)' : 'none',
                transition: 'all 0.15s ease'
              }}
              onClick={() => {
                if (plRows.length === 0) generatePickSheetRows();
                setCurrentStep(2);
              }}
            >
              <ClipboardList size={13} /> 2. Pick Sheet
            </button>

            <ChevronRight size={12} style={{ color: '#cbd5e1' }} />

            <button
              type="button"
              style={{
                borderRadius: '6px',
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: currentStep === 3 ? 700 : 500,
                background: currentStep === 3 ? '#0f172a' : 'transparent',
                color: currentStep === 3 ? '#ffffff' : '#64748b',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: currentStep === 3 ? '0 1px 2px rgba(15,23,42,0.15)' : 'none',
                transition: 'all 0.15s ease'
              }}
              onClick={() => {
                if (!savedDoc?.id && plRows.length === 0) {
                  alert('Please generate and save your Pick Sheet first.');
                  return;
                }
                setCurrentStep(3);
              }}
            >
              <Tag size={13} /> 3. Fitting Labels
            </button>

            <ChevronRight size={12} style={{ color: '#cbd5e1' }} />

            <button
              type="button"
              style={{
                borderRadius: '6px',
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: currentStep === 4 ? 700 : 500,
                background: currentStep === 4 ? '#0f172a' : 'transparent',
                color: currentStep === 4 ? '#ffffff' : '#64748b',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: currentStep === 4 ? '0 1px 2px rgba(15,23,42,0.15)' : 'none',
                transition: 'all 0.15s ease'
              }}
              onClick={() => {
                if (plRows.length === 0) generatePickSheetRows();
                setCurrentStep(4);
              }}
            >
              <Box size={13} /> 4. Boxing & Cartons
            </button>
          </div>

          {/* Right: Close */}
          <div>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                padding: '5px',
                color: '#64748b',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* ─── STEP 1 VIEW: CONSOLIDATED PRODUCT SUMMARY & ATTACHMENTS ─────────── */}
      {currentStep === 1 && (
        <PackingListStep1View
          activeOrderObj={activeOrderObj}
          attachModalSearch={attachModalSearch}
          attachRatioInput={attachRatioInput}
          attachSelectedItemKey={attachSelectedItemKey}
          attachingToModelKey={attachingToModelKey}
          childAllocationStats={childAllocationStats}
          expandedAreaKeys={expandedAreaKeys}
          expandedKitKeys={expandedKitKeys}
          filteredOrdersList={filteredOrdersList}
          handleAutoLinkByPlanCode={handleAutoLinkByPlanCode}
          handleClearAllPairings={handleClearAllPairings}
          handleConfirmManualAttach={handleConfirmManualAttach}
          handleOpenAttachModal={handleOpenAttachModal}
          handleProceedToStep2PickSheet={handleProceedToStep2PickSheet}
          handleRemoveAttachmentFromModel={handleRemoveAttachmentFromModel}
          hideFullyPacked={hideFullyPacked}
          initialDoc={initialDoc}
          isLoadingItems={isLoadingItems}
          loadOrderItems={loadOrderItems}
          plOrderDropdownOpen={plOrderDropdownOpen}
          plOrderKey={plOrderKey}
          plOrderSearchQuery={plOrderSearchQuery}
          setAttachModalSearch={setAttachModalSearch}
          setAttachRatioInput={setAttachRatioInput}
          setAttachSelectedItemKey={setAttachSelectedItemKey}
          setAttachingToModelKey={setAttachingToModelKey}
          setHideFullyPacked={setHideFullyPacked}
          setPlOrderDropdownOpen={setPlOrderDropdownOpen}
          setPlOrderSearchQuery={setPlOrderSearchQuery}
          setSummarySearchQuery={setSummarySearchQuery}
          summaryModels={summaryModels}
          summarySearchQuery={summarySearchQuery}
          toggleAllKits={toggleAllKits}
          toggleAreaBreakdown={toggleAreaBreakdown}
          toggleKitExpand={toggleKitExpand}
          topLevelSummaryModels={topLevelSummaryModels}
          visibleSummaryModels={visibleSummaryModels}
        />
      )}

        {/* ─── STEP 2 VIEW: AUTO-ORGANIZED ROOM PICK SHEET ─────────────────────── */}
      {currentStep === 2 && (
        <PackingListStep2View
          customAreaOrder={customAreaOrder}
          handleMoveArea={handleMoveArea}
          handlePackAllRemaining={handlePackAllRemaining}
          handlePackRoom={handlePackRoom}
          handlePrintWarehouseWorksheet={handlePrintWarehouseWorksheet}
          handleStep2SaveAndProceed={handleStep2SaveAndProceed}
          handleToggleRoom={handleToggleRoom}
          handleZeroAll={handleZeroAll}
          handleZeroRoom={handleZeroRoom}
          isSaving={isSaving}
          plFilterArea={plFilterArea}
          plFilterFloor={plFilterFloor}
          plOrderKey={plOrderKey}
          plRows={plRows}
          plUniqueAreas={plUniqueAreas}
          plUniqueFloors={plUniqueFloors}
          savePackingListToBackend={savePackingListToBackend}
          setCurrentStep={setCurrentStep}
          setPlFilterArea={setPlFilterArea}
          setPlFilterFloor={setPlFilterFloor}
          setPlRows={setPlRows}
          setShowAreaReorderModal={setShowAreaReorderModal}
          visiblePlRows={visiblePlRows}
        />
      )}

        {/* ─── STEP 3 VIEW: FITTING & ACCESSORY THERMAL LABELS ───────────────── */}
        {currentStep === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
            <PackingListLabelPrinterModal
              isOpen={true}
              inline={true}
              initialMode="item"
              packingList={savedDoc || { id: 'PL-TEMP', projectName: activeProjectObj?.name, items: plRows.filter(r => Number(r.qty_packed) > 0) }}
              project={activeProjectObj}
              order={activeOrderObj}
              templates={labelTemplates}
              onOpenTemplateManager={onOpenTemplateManager}
              onNextStage={handleStep3AdvanceToBoxing}
              nextStageLabel="Mark Labels Printed & Next: Boxing →"
              onClose={() => setCurrentStep(2)}
            />
          </div>
        )}

        {/* ─── STEP 4 VIEW: BOXING & CARTON LABELS (WHERE SPLIT LIVES) ───────── */}
      {currentStep === 4 && (
        <PackingListStep4View
          boxSummaryCounts={boxSummaryCounts}
          customAreaOrder={customAreaOrder}
          handleAddBox={handleAddBox}
          handleAssignSelectedToActiveBox={handleAssignSelectedToActiveBox}
          handleFinalizeBoxing={handleFinalizeBoxing}
          handleSplitBoxRow={handleSplitBoxRow}
          isSaving={isSaving}
          plActiveBox={plActiveBox}
          plAvailableBoxes={plAvailableBoxes}
          plSelectedRowKeys={plSelectedRowKeys}
          savePackingListToBackend={savePackingListToBackend}
          setCurrentStep={setCurrentStep}
          setPlActiveBox={setPlActiveBox}
          setPlAvailableBoxes={setPlAvailableBoxes}
          setPlRows={setPlRows}
          setPlSelectedRowKeys={setPlSelectedRowKeys}
          setShowOuterBoxLabelModal={setShowOuterBoxLabelModal}
          visiblePlRows={visiblePlRows}
        />
      )}

        {/* ─── AREA / ROOM SEQUENCE REORDERING MODAL ──────────────────────── */}
      {showAreaReorderModal && (
        <PackingListAreaReorderModal
          customAreaOrder={customAreaOrder}
          handleMoveArea={handleMoveArea}
          handleResetAreaOrderToBoq={handleResetAreaOrderToBoq}
          handleSortAreasAlpha={handleSortAreasAlpha}
          plRows={plRows}
          plUniqueAreas={plUniqueAreas}
          setShowAreaReorderModal={setShowAreaReorderModal}
        />
      )}

        {/* ─── OUTER BOX CARTON LABELS MODAL ─────────────────────────────────── */}
        {showOuterBoxLabelModal && (
          <PackingListLabelPrinterModal
            isOpen={showOuterBoxLabelModal}
            onClose={() => setShowOuterBoxLabelModal(false)}
            initialMode="box"
            inline={false}
            packingList={savedDoc || { id: 'PL-TEMP', projectName: activeProjectObj?.name, items: plRows.filter(r => Number(r.qty_packed) > 0) }}
            project={activeProjectObj}
            order={activeOrderObj}
            templates={labelTemplates}
            onOpenTemplateManager={onOpenTemplateManager}
          />
        )}
      </div>
    </div>
  );
}
