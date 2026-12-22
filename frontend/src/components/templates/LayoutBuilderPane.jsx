import React, { useState, useRef } from 'react';
import {
  GripVertical, ArrowUp, ArrowDown, Trash2, Plus, Columns2, Columns3,
  Square, ChevronDown, ChevronRight, RotateCcw, Copy, BookmarkPlus
} from 'lucide-react';

const TEMPLATE_VARS = [
  '{{ InvoiceTitle }}',
  '{{ OrderName }}',
  '{{ ProjectName }}',
  '{{ ReportDate }}',
  '{{ DocumentNumber }}',
  '{{ OneOneRep }}',
  '{{ PmPhone }}',
  '{{ PmEmail }}',
  '{{ ClientCompany }}',
  '{{ ClientContact }}',
  '{{ ClientEmail }}',
  '{{ ClientPhone }}',
  '{{ DeliveryAddress }}',
  '{{ Subtotal }}',
  '{{ DiscountPercent }}',
  '{{ DiscountAmount }}',
  '{{ VatPercent }}',
  '{{ VatAmount }}',
  '{{ TotalRetail }}',
  '{{ DepositPercent }}',
  '{{ DepositAmount }}',
  '{{ TotalPaid }}',
  '{{ BalanceOutstanding }}',
  '{{ it.floor }}',
  '{{ it.area }}',
  '{{ it.planCode }}',
  '{{ it.oneOneCode }}',
  '{{ it.description }}',
  '{{ it.qty }}',
  '{{ it.retail }}',
  '{{ it.totalRetail }}',
  '{{ it.material }}',
  '{{ it.eta }}',
  '{{ it.itemClass }}',
  '{{ it.dimming }}',
  '{{ it.cutOut }}',
  '{{ it.wattage }}',
  '{{ it.brand }}',
];

const BLOCK_LABELS = {
  text_block: 'Text Block',
  custom_text: 'Text Block',
  header_title: 'Document Title & Date',
  logo: 'Logo / Image',
  items_table: 'Data Table',
  totals_box: 'Totals Table',
  divider: 'Divider Line',
  spacer: 'Spacer',
  page_break: 'Page Break',
  rep_bar: 'Rep Bar',
  client_box: 'Client Info',
  terms_box: 'Terms Box',
  notes_block: 'Notes Block',
  banking_footer: 'Banking Footer',
};

// Focused 7-item Add menu (no rigid/locked types)
const ADD_BLOCK_OPTIONS = [
  { key: 'text_block', label: 'Text Block' },
  { key: 'logo', label: 'Logo / Image' },
  { key: 'items_table', label: 'Data Table' },
  { key: 'totals_box', label: 'Totals Table' },
  { key: 'divider', label: 'Divider Line' },
  { key: 'spacer', label: 'Spacer' },
  { key: 'page_break', label: 'Page Break' },
];

const PRESET_BLOCKS = [
  {
    key: 'client_preset',
    label: 'Client Info',
    make: (col) => ({
      id: makeId('blk'),
      col,
      type: 'text_block',
      title: '',
      body: '<strong>Client:</strong> {{ ClientCompany or ClientContact }}\n<strong>Email:</strong> {{ ClientEmail }} | <strong>Tel:</strong> {{ ClientPhone }}\n<strong>Delivery:</strong> {{ DeliveryAddress }}',
      align: 'left',
      fontSizePt: 8.5,
      textColor: '#0f172a',
      bgColor: '#ffffff',
      bordered: true,
    }),
  },
  {
    key: 'rep_preset',
    label: 'Rep Bar',
    make: (col) => ({
      id: makeId('blk'),
      col,
      type: 'rep_bar',
      layout: 'horizontal',
      borderStyle: 'top-bottom',
      bgColor: '#f8fafc',
      fontSizePt: 8.5,
      leftTemplate: '<strong>One to One Rep:</strong> {{ OneOneRep }}',
      centerTemplate: '<strong>Mobile:</strong> {{ PmPhone }}',
      rightTemplate: '<strong>Email:</strong> {{ PmEmail }}',
    }),
  },
  {
    key: 'terms_preset',
    label: 'Terms Box',
    make: (col) => ({
      id: makeId('blk'),
      col,
      type: 'text_block',
      title: '',
      body: '<strong>Please see Terms and Conditions which are applicable to all purchases. (Attached)</strong>',
      align: 'center',
      fontSizePt: 8.5,
      textColor: '#0f172a',
      bgColor: '#ffffff',
      bordered: true,
    }),
  },
  {
    key: 'banking_preset',
    label: 'Banking & Address',
    make: (col) => ({
      id: makeId('blk'),
      col,
      type: 'text_block',
      title: '',
      body: '<strong>BANKING DETAILS: 1TO1 Design Studio - FNB Cape Town City - BC 201409 - Acc 630 430 807 36 - Swift Code - FIRNZAJJ</strong>\n1TO1 Design Studio - 7 Ravenscraig Road, Woodstock, Unit 116 Masons Press Building\nVAT No: 4590312965 - Reg No: 2022/863083/07 - Tel No: 087 711 0660',
      align: 'left',
      fontSizePt: 7.8,
      textColor: '#334155',
      bgColor: '#ffffff',
      bordered: false,
    }),
  },
  {
    key: 'sig_preset',
    label: 'Signature Block',
    make: (col) => ({
      id: makeId('blk'),
      col,
      type: 'text_block',
      title: 'Client Acceptance & Signature',
      body: 'Accepted by: ___________________________    Date: _______________\nProject: {{ OrderName }}',
      align: 'left',
      fontSizePt: 8.5,
      textColor: '#0f172a',
      bgColor: '#f8fafc',
      bordered: true,
    }),
  },
];

const AVAILABLE_COLUMNS = [
  { key: 'custom', label: 'Blank / Custom', cellTemplate: '' },
  { key: 'area', label: 'Area (Grouped)', cellTemplate: '{{ area.name }}' },
  { key: 'total', label: 'Area Total', cellTemplate: '{{ area.total }}' },
  { key: 'planCode', label: 'Type', cellTemplate: '<strong>{{ it.planCode or "-" }}</strong>' },
  { key: 'oneOneCode', label: '1:1 Code', cellTemplate: '{{ it.oneOneCode or "-" }}' },
  { key: 'code', label: 'Supplier Code', cellTemplate: '{{ it.code or "-" }}' },
  { key: 'description', label: 'Description', cellTemplate: '[{{ it.area }}] {{ it.description }}' },
  { key: 'qty', label: 'Qty', cellTemplate: '{{ it.qty }}' },
  { key: 'retail', label: 'Unit', cellTemplate: '{{ it.retail }}' },
  { key: 'totalRetail', label: 'Total', cellTemplate: '{{ it.totalRetail }}' },
  { key: 'dimming', label: 'Dimming', cellTemplate: '{{ it.dimming }}' },
  { key: 'material', label: 'Finish / Material', cellTemplate: '{{ it.material or "-" }}' },
  { key: 'eta', label: 'Lead Time / ETA', cellTemplate: '{{ it.eta or "-" }}' },
  { key: 'itemClass', label: 'Class', cellTemplate: '{{ it.itemClass or "Standard" }}' },
  { key: 'cutOut', label: 'Cut-Out', cellTemplate: '{{ it.cutOut }}' },
  { key: 'wattage', label: 'Wattage', cellTemplate: '{{ it.wattage }}' },
  { key: 'brand', label: 'Brand', cellTemplate: '{{ it.brand or "-" }}' },
];

function makeId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function createDefaultBlock(type, col = 0) {
  const base = { id: makeId('blk'), col, type };
  if (type === 'header_title') {
    return {
      ...base,
      align: 'left',
      titleSizePt: 20,
      titleTemplate: '{{ InvoiceTitle }}',
      subtitleTemplate: 'Project - {{ OrderName }}',
      metaTemplate: 'Date: {{ ReportDate }}{% if DocumentNumber %} | Ref: {{ DocumentNumber }}{% endif %}',
    };
  }
  if (type === 'logo') return { ...base, align: 'right', maxHeightPt: 54 };
  if (type === 'items_table') {
    return {
      ...base,
      grouping: 'floor_area',
      floorHeadingTemplate: '{{ floor.name }}',
      showSubtotalRow: true,
      subtotalLabelTemplate: '{{ floor.name }} Subtotal:',
      subtotalValueTemplate: '{{ floor.subtotal }}',
      headerBg: '#0f172a',
      headerText: '#ffffff',
      borderStyle: 'grid',
      zebra: false,
      cellPaddingPt: 5,
      columns: [
        { key: 'area', label: 'Area', cellTemplate: '{{ area.name }}', widthPct: 76, align: 'left' },
        { key: 'total', label: 'Total', cellTemplate: '{{ area.total }}', widthPct: 24, align: 'right' },
      ],
    };
  }
  if (type === 'totals_box') {
    return {
      ...base,
      widthPct: 100,
      align: 'right',
      fontSizePt: 9,
      rows: [
        { label: 'ORDER VALUE (Excl. VAT) :', value: '{{ Subtotal }}', style: 'normal' },
        { label: 'DISCOUNT ({{ DiscountPercent }}) :', value: '{{ DiscountAmount }}', style: 'highlight' },
        { label: 'VAT ({{ VatPercent }}) :', value: '{{ VatAmount }}', style: 'normal' },
        { label: 'TOTAL VALUE (Incl. VAT) :', value: '{{ TotalRetail }}', style: 'grand' },
        { label: 'DEPOSIT INCL VAT ({{ DepositPercent }}) :', value: '{{ DepositAmount }}', style: 'highlight' },
      ],
    };
  }
  if (type === 'text_block' || type === 'custom_text') {
    return {
      ...base,
      type: 'text_block',
      title: '',
      body: '',
      align: 'left',
      fontSizePt: 8.5,
      textColor: '#0f172a',
      bgColor: '#ffffff',
      bordered: false,
    };
  }
  if (type === 'divider') return { ...base, thicknessPt: 1, color: '#cbd5e1' };
  if (type === 'spacer') return { ...base, heightPt: 14 };
  return base;
}

export default function LayoutBuilderPane({
  layoutSpec,
  studioSettings = {},
  snippets = [],
  onChange,
  onSettingsChange,
  onSaveSnippet,
  onDeleteSnippet,
  onResetLayout,
}) {
  const [expandedBlockId, setExpandedBlockId] = useState(null);
  const [dragSecIdx, setDragSecIdx] = useState(null);
  const [dragBlock, setDragBlock] = useState(null);
  const [addBlockTypeBySec, setAddBlockTypeBySec] = useState({});
  const [addColKeyByBlk, setAddColKeyByBlk] = useState({});
  const [selectedPreset, setSelectedPreset] = useState('client_preset');
  const [selectedSnippetId, setSelectedSnippetId] = useState('');
  const [showVars, setShowVars] = useState(false);
  const lastFocusedRef = useRef(null);

  const spec = layoutSpec || { page: {}, rows: [] };
  const sections = Array.isArray(spec.rows) ? spec.rows : [];
  const page = spec.page || {};

  const registerFocus = (applyFn) => (e) => {
    lastFocusedRef.current = { el: e.target, apply: applyFn };
  };

  const insertVarIntoFocused = (token) => {
    const target = lastFocusedRef.current;
    if (!target || !target.el) {
      navigator.clipboard?.writeText(token);
      if (window.otoToast) window.otoToast(`Copied ${token} — click any text box first to insert directly`, 'info');
      return;
    }
    const { el, apply } = target;
    const val = el.value ?? '';
    const start = el.selectionStart ?? val.length;
    const end = el.selectionEnd ?? val.length;
    const next = val.slice(0, start) + token + val.slice(end);
    apply(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    }, 0);
  };

  const updatePage = (key, val) => {
    onChange({ ...spec, page: { ...page, [key]: val } });
  };

  const updateSetting = (key, val) => {
    if (onSettingsChange) onSettingsChange({ ...studioSettings, [key]: val });
  };

  const setSections = (next) => {
    onChange({ ...spec, rows: next });
  };

  const moveSection = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setSections(next);
  };

  const deleteSection = (idx) => {
    setSections(sections.filter((_, i) => i !== idx));
  };

  const changeSectionCols = (idx, colsCount) => {
    setSections(
      sections.map((s, i) => {
        if (i !== idx) return s;
        const colWidths = colsCount === 1 ? [100] : colsCount === 2 ? [50, 50] : [33, 34, 33];
        const blocks = (s.blocks || []).map((b) => ({
          ...b,
          col: Math.min(colsCount - 1, Number(b.col || 0)),
        }));
        return { ...s, cols: colsCount, colWidths, blocks };
      })
    );
  };

  const updateSectionProp = (idx, key, val) => {
    setSections(sections.map((s, i) => (i === idx ? { ...s, [key]: val } : s)));
  };

  const updateBlock = (secIdx, blkId, patch) => {
    setSections(
      sections.map((s, i) => {
        if (i !== secIdx) return s;
        return {
          ...s,
          blocks: (s.blocks || []).map((b) => (b.id === blkId ? { ...b, ...patch } : b)),
        };
      })
    );
  };

  const removeBlock = (secIdx, blkId) => {
    setSections(
      sections.map((s, i) =>
        i === secIdx ? { ...s, blocks: (s.blocks || []).filter((b) => b.id !== blkId) } : s
      )
    );
  };

  const addBlockToSection = (secIdx, colIdx, type) => {
    const blk = createDefaultBlock(type, colIdx);
    setSections(
      sections.map((s, i) =>
        i === secIdx ? { ...s, blocks: [...(s.blocks || []), blk] } : s
      )
    );
    setExpandedBlockId(blk.id);
  };

  const addNewSection = (cols = 1, blockObj = null) => {
    const colWidths = cols === 1 ? [100] : cols === 2 ? [50, 50] : [33, 34, 33];
    const blocks = blockObj ? [blockObj] : [];
    const newSec = {
      id: makeId('sec'),
      cols,
      colWidths,
      marginBottomPt: 8,
      breakInsideAvoid: true,
      blocks,
    };
    setSections([...sections, newSec]);
    if (blocks[0]) setExpandedBlockId(blocks[0].id);
  };

  const handleSectionDrop = (targetIdx) => {
    if (dragSecIdx === null || dragSecIdx === targetIdx) {
      setDragSecIdx(null);
      return;
    }
    const next = [...sections];
    const [moved] = next.splice(dragSecIdx, 1);
    next.splice(targetIdx, 0, moved);
    setSections(next);
    setDragSecIdx(null);
  };

  const handleBlockDrop = (targetSecIdx, targetColIdx) => {
    if (!dragBlock) return;
    const { secIdx: srcSecIdx, blkId } = dragBlock;
    let movedBlk = null;
    const stripped = sections.map((s, i) => {
      if (i !== srcSecIdx) return s;
      const found = (s.blocks || []).find((b) => b.id === blkId);
      if (found) movedBlk = { ...found, col: targetColIdx };
      return { ...s, blocks: (s.blocks || []).filter((b) => b.id !== blkId) };
    });
    if (!movedBlk) {
      setDragBlock(null);
      return;
    }
    setSections(
      stripped.map((s, i) =>
        i === targetSecIdx ? { ...s, blocks: [...(s.blocks || []), movedBlk] } : s
      )
    );
    setDragBlock(null);
  };

  const duplicateSection = (secIdx) => {
    const src = sections[secIdx];
    if (!src) return;
    const cloned = {
      ...JSON.parse(JSON.stringify(src)),
      id: makeId('sec'),
      blocks: (src.blocks || []).map((b) => ({ ...JSON.parse(JSON.stringify(b)), id: makeId('blk') })),
    };
    const next = [...sections];
    next.splice(secIdx + 1, 0, cloned);
    setSections(next);
  };

  const duplicateBlock = (secIdx, blkId) => {
    const sec = sections[secIdx];
    const src = (sec?.blocks || []).find((b) => b.id === blkId);
    if (!src) return;
    const cloned = { ...JSON.parse(JSON.stringify(src)), id: makeId('blk') };
    setSections(
      sections.map((s, i) =>
        i === secIdx ? { ...s, blocks: [...(s.blocks || []), cloned] } : s
      )
    );
    setExpandedBlockId(cloned.id);
  };

  const moveBlockToSection = (srcSecIdx, blkId, targetSecIdx, targetColIdx = 0) => {
    if (srcSecIdx === targetSecIdx) {
      updateBlock(srcSecIdx, blkId, { col: targetColIdx });
      return;
    }
    let movedBlk = null;
    const stripped = sections.map((s, i) => {
      if (i !== srcSecIdx) return s;
      const found = (s.blocks || []).find((b) => b.id === blkId);
      if (found) movedBlk = { ...found, col: targetColIdx };
      return { ...s, blocks: (s.blocks || []).filter((b) => b.id !== blkId) };
    });
    if (!movedBlk) return;
    setSections(
      stripped.map((s, i) =>
        i === targetSecIdx ? { ...s, blocks: [...(s.blocks || []), movedBlk] } : s
      )
    );
  };

  const insertSavedSnippet = (snippetId) => {
    const snip = snippets.find((s) => s.id === snippetId);
    if (!snip || !snip.item) return;
    if (snip.kind === 'section') {
      const cloned = {
        ...JSON.parse(JSON.stringify(snip.item)),
        id: makeId('sec'),
        blocks: (snip.item.blocks || []).map((b) => ({ ...JSON.parse(JSON.stringify(b)), id: makeId('blk') })),
      };
      setSections([...sections, cloned]);
    } else {
      const clonedBlk = { ...JSON.parse(JSON.stringify(snip.item)), id: makeId('blk'), col: 0 };
      addNewSection(1, clonedBlk);
    }
  };

  const getTotalsRows = (blk) => {
    if (Array.isArray(blk.rows) && blk.rows.length > 0) return blk.rows;
    return [
      { label: blk.subtotalLabel ?? 'ORDER VALUE (Excl. VAT) :', value: '{{ Subtotal }}', style: 'normal' },
      { label: blk.discountLabel ?? 'DISCOUNT ({{ DiscountPercent }}) :', value: '{{ DiscountAmount }}', style: 'highlight' },
      { label: blk.vatLabel ?? 'VAT ({{ VatPercent }}) :', value: '{{ VatAmount }}', style: 'normal' },
      { label: blk.totalLabel ?? 'TOTAL VALUE (Incl. VAT) :', value: '{{ TotalRetail }}', style: 'grand' },
      { label: blk.depositLabel ?? 'DEPOSIT INCL VAT ({{ DepositPercent }}) :', value: '{{ DepositAmount }}', style: 'highlight' },
    ];
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12px' }}>
      {/* Unified Document Theme & Page Setup */}
      <div
        style={{
          padding: '10px 12px',
          background: '#f8fafc',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <strong style={{ color: '#0f172a' }}>Theme:</strong>
            <select
              className="input"
              value={page.size || 'A4'}
              onChange={(e) => updatePage('size', e.target.value)}
              style={{ width: '72px', height: '26px', fontSize: '11px', padding: '0 4px' }}
            >
              <option value="A4">A4</option>
              <option value="Letter">Letter</option>
            </select>
            <select
              className="input"
              value={page.orientation || 'portrait'}
              onChange={(e) => updatePage('orientation', e.target.value)}
              style={{ width: '88px', height: '26px', fontSize: '11px', padding: '0 4px' }}
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px' }} title="Base Font Size (pt)">
              Pt:
              <input
                type="number"
                step="0.5"
                min="7"
                max="13"
                value={studioSettings.font_size_pt ?? 9.5}
                onChange={(e) => updateSetting('font_size_pt', Number(e.target.value))}
                style={{ width: '44px', height: '26px', fontSize: '11px', padding: '0 4px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
              />
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px' }} title="Page Margin (mm)">
              Margin:
              <input
                type="number"
                min="6"
                max="25"
                value={studioSettings.page_margin_mm ?? 12}
                onChange={(e) => updateSetting('page_margin_mm', Number(e.target.value))}
                style={{ width: '42px', height: '26px', fontSize: '11px', padding: '0 4px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
              />
            </label>
            <input
              type="color"
              title="Accent Color"
              value={studioSettings.accent_color || '#0f172a'}
              onChange={(e) => updateSetting('accent_color', e.target.value)}
              style={{ width: '24px', height: '24px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
            />
            <input
              type="color"
              title="Highlight Color"
              value={studioSettings.highlight_color || '#dc2626'}
              onChange={(e) => updateSetting('highlight_color', e.target.value)}
              style={{ width: '24px', height: '24px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
            />
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', cursor: 'pointer', fontSize: '11px', color: '#334155' }}>
              <input
                type="checkbox"
                checked={page.show_page_numbers !== false}
                onChange={(e) => updatePage('show_page_numbers', e.target.checked)}
              />
              Page #
            </label>
          </div>

          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowVars((v) => !v)}
              style={{ color: showVars ? '#2563eb' : undefined, padding: '3px 8px', fontSize: '11px' }}
            >
              <Copy size={11} /> {showVars ? 'Hide Vars' : 'Variables'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onResetLayout} style={{ padding: '3px 8px', fontSize: '11px' }}>
              <RotateCcw size={11} /> Reset
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '11px', fontWeight: 600, color: '#475569', whiteSpace: 'nowrap' }}>Page Footer:</span>
          <input
            className="input"
            value={page.footer_left ?? '{{ s.footer_prefix }} {{ InvoiceTitle }} — {{ OrderName }}'}
            onFocus={registerFocus((v) => updatePage('footer_left', v))}
            onChange={(e) => updatePage('footer_left', e.target.value)}
            style={{ flex: 1, height: '26px', fontSize: '11px', minWidth: 0, background: '#ffffff' }}
          />
        </div>

        {showVars && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', paddingTop: '6px', borderTop: '1px dashed #cbd5e1' }}>
            <span style={{ fontSize: '10.5px', color: '#64748b', width: '100%' }}>
              Click any text or value field below, then click a variable to insert it at your cursor:
            </span>
            {TEMPLATE_VARS.map((v) => (
              <button
                key={v}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  insertVarIntoFocused(v);
                }}
                style={{
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  padding: '2px 5px',
                  borderRadius: '4px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#0f172a',
                  cursor: 'pointer',
                }}
              >
                {v}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Draggable Sections */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {sections.map((sec, secIdx) => {
          const cols = Math.max(1, Math.min(3, Number(sec.cols || 1)));
          const widths = sec.colWidths || (cols === 1 ? [100] : cols === 2 ? [50, 50] : [33, 34, 33]);
          const secBlocks = sec.blocks || [];
          const summaryName = secBlocks[0] ? (BLOCK_LABELS[secBlocks[0].type] || secBlocks[0].type) : 'Empty';

          return (
            <div
              key={sec.id}
              draggable
              onDragStart={(e) => {
                if (dragBlock) return;
                setDragSecIdx(secIdx);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (!dragBlock) handleSectionDrop(secIdx);
              }}
              style={{
                border: '1px solid #cbd5e1',
                borderRadius: '10px',
                background: '#ffffff',
                overflow: 'hidden',
              }}
            >
              {/* Section Header */}
              <div
                style={{
                  padding: '6px 10px',
                  background: '#f1f5f9',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '6px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <GripVertical size={14} color="#64748b" style={{ cursor: 'grab' }} />
                  <span style={{ fontWeight: 700, color: '#0f172a', fontSize: '11.5px' }}>
                    Section {secIdx + 1}
                  </span>
                  <span style={{ fontSize: '11px', color: '#64748b' }}>• {summaryName}</span>

                  <div style={{ display: 'inline-flex', border: '1px solid #cbd5e1', borderRadius: '5px', overflow: 'hidden', background: '#ffffff' }}>
                    {[
                      { c: 1, icon: Square, title: '1 Column' },
                      { c: 2, icon: Columns2, title: '2 Columns' },
                      { c: 3, icon: Columns3, title: '3 Columns' },
                    ].map(({ c, icon: Icon, title }) => (
                      <button
                        key={c}
                        type="button"
                        title={title}
                        onClick={() => changeSectionCols(secIdx, c)}
                        style={{
                          padding: '3px 6px',
                          border: 'none',
                          cursor: 'pointer',
                          background: cols === c ? '#2563eb' : 'transparent',
                          color: cols === c ? '#ffffff' : '#475569',
                          display: 'inline-flex',
                          alignItems: 'center',
                        }}
                      >
                        <Icon size={12} />
                      </button>
                    ))}
                  </div>

                  {cols === 2 && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#475569' }}>
                      <input
                        type="range"
                        min="20"
                        max="80"
                        value={widths[0] ?? 50}
                        onChange={(e) => {
                          const left = Number(e.target.value);
                          updateSectionProp(secIdx, 'colWidths', [left, 100 - left]);
                        }}
                        style={{ width: '64px' }}
                      />
                      <span style={{ fontFamily: 'monospace' }}>{widths[0]}/{widths[1]}%</span>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', color: '#64748b' }} title="Section band background color">
                    Band:
                    <input
                      type="color"
                      value={sec.bgColor || '#ffffff'}
                      onChange={(e) => updateSectionProp(secIdx, 'bgColor', e.target.value)}
                      style={{ width: '20px', height: '20px', padding: 0, border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer' }}
                    />
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    placeholder="Pad"
                    value={sec.paddingPt ?? ''}
                    onChange={(e) => updateSectionProp(secIdx, 'paddingPt', e.target.value === '' ? undefined : Number(e.target.value))}
                    style={{ width: '42px', height: '24px', fontSize: '11px', padding: '0 4px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                    title="Section inner padding (pt)"
                  />
                  {(sec.bgColor || sec.paddingPt !== undefined) && (
                    <button
                      type="button"
                      onClick={() => {
                        updateSectionProp(secIdx, 'bgColor', undefined);
                        updateSectionProp(secIdx, 'paddingPt', undefined);
                      }}
                      style={{ border: 'none', background: 'none', fontSize: '10px', color: '#2563eb', cursor: 'pointer', padding: '0 3px' }}
                      title="Reset section band style"
                    >
                      Reset
                    </button>
                  )}
                  <span style={{ fontSize: '10.5px', color: '#64748b' }}>Gap:</span>
                  <input
                    type="number"
                    min="0"
                    max="40"
                    value={sec.marginBottomPt ?? 8}
                    onChange={(e) => updateSectionProp(secIdx, 'marginBottomPt', Number(e.target.value))}
                    style={{ width: '42px', height: '24px', fontSize: '11px', padding: '0 4px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                    title="Bottom spacing (pt)"
                  />
                  <button type="button" className="btn btn-ghost btn-sm" style={{ padding: '2px 4px' }} title="Duplicate Section" onClick={() => duplicateSection(secIdx)}>
                    <Copy size={12} />
                  </button>
                  {onSaveSnippet && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '2px 4px' }}
                      title="Save Section to Reusable Library"
                      onClick={() => {
                        const name = window.prompt('Name this reusable Section (available in all templates):', summaryName);
                        if (name && name.trim()) onSaveSnippet(name.trim(), 'section', sec);
                      }}
                    >
                      <BookmarkPlus size={12} />
                    </button>
                  )}
                  <button type="button" className="btn btn-ghost btn-sm" style={{ padding: '2px 4px' }} onClick={() => moveSection(secIdx, -1)} disabled={secIdx === 0}>
                    <ArrowUp size={12} />
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" style={{ padding: '2px 4px' }} onClick={() => moveSection(secIdx, 1)} disabled={secIdx === sections.length - 1}>
                    <ArrowDown size={12} />
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" style={{ padding: '2px 4px', color: '#dc2626' }} onClick={() => deleteSection(secIdx)}>
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              {/* Grid Columns inside Section */}
              <div style={{ display: 'grid', gridTemplateColumns: widths.map((w) => `${w}%`).join(' '), gap: '6px', padding: '8px' }}>
                {Array.from({ length: cols }).map((_, colIdx) => {
                  const colBlocks = secBlocks.filter((b) => Number(b.col || 0) === colIdx);
                  const addKey = `${sec.id}-${colIdx}`;
                  const selectedAddType = addBlockTypeBySec[addKey] || 'text_block';

                  return (
                    <div
                      key={colIdx}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        handleBlockDrop(secIdx, colIdx);
                      }}
                      style={{
                        border: '1px dashed #cbd5e1',
                        borderRadius: '8px',
                        padding: '6px',
                        background: '#f8fafc',
                        minHeight: '52px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      {colBlocks.map((blk) => {
                        const isOpen = expandedBlockId === blk.id;
                        return (
                          <div
                            key={blk.id}
                            draggable
                            onDragStart={(e) => {
                              e.stopPropagation();
                              setDragBlock({ secIdx, blkId: blk.id });
                            }}
                            onDragEnd={() => setDragBlock(null)}
                            style={{
                              background: '#ffffff',
                              border: '1px solid #cbd5e1',
                              borderRadius: '6px',
                              padding: '6px 8px',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                              <button
                                type="button"
                                onClick={() => setExpandedBlockId(isOpen ? null : blk.id)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  border: 'none',
                                  background: 'none',
                                  padding: 0,
                                  cursor: 'pointer',
                                  fontWeight: 700,
                                  fontSize: '11.5px',
                                  color: '#0f172a',
                                }}
                              >
                                <GripVertical size={12} color="#94a3b8" />
                                {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                                {BLOCK_LABELS[blk.type] || blk.type}
                              </button>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                                <button
                                  type="button"
                                  onClick={() => duplicateBlock(secIdx, blk.id)}
                                  style={{ border: 'none', background: 'none', color: '#64748b', cursor: 'pointer', padding: '2px' }}
                                  title="Duplicate block"
                                >
                                  <Copy size={11} />
                                </button>
                                {onSaveSnippet && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const name = window.prompt('Name this reusable Block (available in all templates):', BLOCK_LABELS[blk.type] || blk.type);
                                      if (name && name.trim()) onSaveSnippet(name.trim(), 'block', blk);
                                    }}
                                    style={{ border: 'none', background: 'none', color: '#64748b', cursor: 'pointer', padding: '2px' }}
                                    title="Save block to Reusable Library"
                                  >
                                    <BookmarkPlus size={11} />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => removeBlock(secIdx, blk.id)}
                                  style={{ border: 'none', background: 'none', color: '#94a3b8', cursor: 'pointer', padding: '2px' }}
                                  title="Remove block"
                                >
                                  <Trash2 size={11} />
                                </button>
                              </div>
                            </div>

                            {isOpen && (
                              <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '11.5px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', paddingBottom: '4px', borderBottom: '1px dashed #e2e8f0' }}>
                                  <span style={{ color: '#64748b', fontSize: '10.5px' }}>Move to:</span>
                                  <select
                                    value={secIdx}
                                    onChange={(e) => moveBlockToSection(secIdx, blk.id, Number(e.target.value), 0)}
                                    style={{ height: '22px', fontSize: '10.5px', border: '1px solid #cbd5e1', borderRadius: '4px', background: '#f8fafc' }}
                                  >
                                    {sections.map((sOpt, sOptIdx) => (
                                      <option key={sOpt.id} value={sOptIdx}>Section {sOptIdx + 1}</option>
                                    ))}
                                  </select>
                                  {cols > 1 && (
                                    <select
                                      value={Number(blk.col || 0)}
                                      onChange={(e) => updateBlock(secIdx, blk.id, { col: Number(e.target.value) })}
                                      style={{ height: '22px', fontSize: '10.5px', border: '1px solid #cbd5e1', borderRadius: '4px', background: '#f8fafc' }}
                                    >
                                      {Array.from({ length: cols }).map((_, cOpt) => (
                                        <option key={cOpt} value={cOpt}>Col {cOpt + 1}</option>
                                      ))}
                                    </select>
                                  )}
                                </div>
                                {blk.type !== 'divider' && blk.type !== 'spacer' && blk.type !== 'page_break' && blk.type !== 'logo' && (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', padding: '5px 8px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                    <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#475569' }}>Style:</span>
                                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', color: '#475569' }}>
                                      Size(pt):
                                      <input
                                        type="number"
                                        step="0.5"
                                        min="6"
                                        max="24"
                                        value={blk.fontSizePt ?? ''}
                                        placeholder="Auto"
                                        onChange={(e) => updateBlock(secIdx, blk.id, { fontSizePt: e.target.value === '' ? undefined : Number(e.target.value) })}
                                        style={{ width: '48px', height: '22px', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '0 4px', fontSize: '11px' }}
                                      />
                                    </label>
                                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', color: '#475569' }}>
                                      Text:
                                      <input
                                        type="color"
                                        value={blk.textColor || '#0f172a'}
                                        onChange={(e) => updateBlock(secIdx, blk.id, { textColor: e.target.value })}
                                        style={{ width: '22px', height: '22px', padding: 0, border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer' }}
                                      />
                                    </label>
                                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', color: '#475569' }}>
                                      Bg:
                                      <input
                                        type="color"
                                        value={blk.bgColor || '#ffffff'}
                                        onChange={(e) => updateBlock(secIdx, blk.id, { bgColor: e.target.value })}
                                        style={{ width: '22px', height: '22px', padding: 0, border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer' }}
                                      />
                                    </label>
                                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', color: '#475569' }}>
                                      Pad(pt):
                                      <input
                                        type="number"
                                        min="0"
                                        max="24"
                                        value={blk.paddingPt ?? ''}
                                        placeholder="Auto"
                                        onChange={(e) => updateBlock(secIdx, blk.id, { paddingPt: e.target.value === '' ? undefined : Number(e.target.value) })}
                                        style={{ width: '44px', height: '22px', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '0 4px', fontSize: '11px' }}
                                      />
                                    </label>
                                    {blk.type === 'header_title' && (
                                      <>
                                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', color: '#475569' }}>
                                          Title(pt):
                                          <input
                                            type="number"
                                            min="10"
                                            max="36"
                                            value={blk.titleSizePt ?? 20}
                                            onChange={(e) => updateBlock(secIdx, blk.id, { titleSizePt: Number(e.target.value) })}
                                            style={{ width: '46px', height: '22px', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '0 4px', fontSize: '11px' }}
                                          />
                                        </label>
                                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', color: '#475569' }}>
                                          Title Color:
                                          <input
                                            type="color"
                                            value={blk.titleColor || '#0f172a'}
                                            onChange={(e) => updateBlock(secIdx, blk.id, { titleColor: e.target.value })}
                                            style={{ width: '22px', height: '22px', padding: 0, border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer' }}
                                          />
                                        </label>
                                      </>
                                    )}
                                    {(blk.type === 'text_block' || blk.type === 'custom_text' || blk.type === 'client_box') && (
                                      <>
                                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', color: '#475569' }}>
                                          Hdg(pt):
                                          <input
                                            type="number"
                                            step="0.5"
                                            min="6"
                                            max="20"
                                            value={blk.titleSizePt ?? ''}
                                            placeholder="Auto"
                                            onChange={(e) => updateBlock(secIdx, blk.id, { titleSizePt: e.target.value === '' ? undefined : Number(e.target.value) })}
                                            style={{ width: '46px', height: '22px', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '0 4px', fontSize: '11px' }}
                                          />
                                        </label>
                                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', color: '#475569' }}>
                                          Hdg Color:
                                          <input
                                            type="color"
                                            value={blk.titleColor || '#0f172a'}
                                            onChange={(e) => updateBlock(secIdx, blk.id, { titleColor: e.target.value })}
                                            style={{ width: '22px', height: '22px', padding: 0, border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer' }}
                                          />
                                        </label>
                                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', color: '#475569' }}>
                                          <input
                                            type="checkbox"
                                            checked={!!blk.bordered}
                                            onChange={(e) => updateBlock(secIdx, blk.id, { bordered: e.target.checked })}
                                          />
                                          Border
                                        </label>
                                        {blk.bordered && (
                                          <input
                                            type="color"
                                            title="Border color"
                                            value={blk.borderColor || '#cbd5e1'}
                                            onChange={(e) => updateBlock(secIdx, blk.id, { borderColor: e.target.value })}
                                            style={{ width: '22px', height: '22px', padding: 0, border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer' }}
                                          />
                                        )}
                                      </>
                                    )}
                                    {blk.type === 'items_table' && (
                                      <>
                                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', color: '#475569' }}>
                                          Floor(pt):
                                          <input
                                            type="number"
                                            step="0.5"
                                            min="7"
                                            max="18"
                                            value={blk.floorSizePt ?? 10}
                                            onChange={(e) => updateBlock(secIdx, blk.id, { floorSizePt: Number(e.target.value) })}
                                            style={{ width: '44px', height: '22px', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '0 4px', fontSize: '11px' }}
                                          />
                                        </label>
                                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', color: '#475569' }}>
                                          Floor Color:
                                          <input
                                            type="color"
                                            value={blk.floorColor || '#0f172a'}
                                            onChange={(e) => updateBlock(secIdx, blk.id, { floorColor: e.target.value })}
                                            style={{ width: '22px', height: '22px', padding: 0, border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer' }}
                                          />
                                        </label>
                                      </>
                                    )}
                                    {blk.type === 'totals_box' && (
                                      <>
                                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', color: '#475569' }}>
                                          Hl Text:
                                          <input
                                            type="color"
                                            value={blk.hlColor || '#dc2626'}
                                            onChange={(e) => updateBlock(secIdx, blk.id, { hlColor: e.target.value })}
                                            style={{ width: '22px', height: '22px', padding: 0, border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer' }}
                                          />
                                        </label>
                                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', color: '#475569' }}>
                                          Total Bg:
                                          <input
                                            type="color"
                                            value={blk.grandBg || '#0f172a'}
                                            onChange={(e) => updateBlock(secIdx, blk.id, { grandBg: e.target.value })}
                                            style={{ width: '22px', height: '22px', padding: 0, border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer' }}
                                          />
                                        </label>
                                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10.5px', color: '#475569' }}>
                                          Total Text:
                                          <input
                                            type="color"
                                            value={blk.grandText || '#ffffff'}
                                            onChange={(e) => updateBlock(secIdx, blk.id, { grandText: e.target.value })}
                                            style={{ width: '22px', height: '22px', padding: 0, border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer' }}
                                          />
                                        </label>
                                      </>
                                    )}
                                    {(blk.fontSizePt !== undefined || blk.textColor || blk.bgColor || blk.paddingPt !== undefined || blk.titleColor || blk.titleSizePt !== undefined || blk.borderColor || blk.floorColor || blk.floorSizePt !== undefined || blk.hlColor || blk.grandBg || blk.grandText) && (
                                      <button
                                        type="button"
                                        onClick={() => updateBlock(secIdx, blk.id, {
                                          fontSizePt: undefined,
                                          textColor: undefined,
                                          bgColor: undefined,
                                          paddingPt: undefined,
                                          titleSizePt: undefined,
                                          titleColor: undefined,
                                          borderColor: undefined,
                                          floorSizePt: undefined,
                                          floorColor: undefined,
                                          hlColor: undefined,
                                          grandBg: undefined,
                                          grandText: undefined,
                                        })}
                                        style={{ border: 'none', background: 'none', fontSize: '10.5px', color: '#2563eb', cursor: 'pointer', padding: '0 4px', marginLeft: 'auto' }}
                                      >
                                        Reset to Page Theme
                                      </button>
                                    )}
                                  </div>
                                )}
                                {(blk.type === 'header_title' || blk.type === 'logo' || blk.type === 'client_box' || blk.type === 'totals_box' || blk.type === 'text_block' || blk.type === 'custom_text') && (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span style={{ color: '#475569', minWidth: '42px' }}>Align:</span>
                                    {['left', 'center', 'right'].map((al) => (
                                      <button
                                        key={al}
                                        type="button"
                                        onClick={() => updateBlock(secIdx, blk.id, { align: al })}
                                        style={{
                                          padding: '2px 8px',
                                          borderRadius: '4px',
                                          border: '1px solid #cbd5e1',
                                          background: (blk.align || 'left') === al ? '#2563eb' : '#ffffff',
                                          color: (blk.align || 'left') === al ? '#ffffff' : '#334155',
                                          cursor: 'pointer',
                                          fontSize: '11px',
                                        }}
                                      >
                                        {al}
                                      </button>
                                    ))}
                                  </div>
                                )}

                                {blk.type === 'header_title' && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    <input
                                      className="input"
                                      placeholder="Title text / variable"
                                      value={blk.titleTemplate ?? '{{ InvoiceTitle }}'}
                                      onFocus={registerFocus((v) => updateBlock(secIdx, blk.id, { titleTemplate: v }))}
                                      onChange={(e) => updateBlock(secIdx, blk.id, { titleTemplate: e.target.value })}
                                      style={{ height: '26px', fontSize: '11px' }}
                                    />
                                    <input
                                      className="input"
                                      placeholder="Subtitle text / variable"
                                      value={blk.subtitleTemplate ?? 'Project - {{ OrderName }}'}
                                      onFocus={registerFocus((v) => updateBlock(secIdx, blk.id, { subtitleTemplate: v }))}
                                      onChange={(e) => updateBlock(secIdx, blk.id, { subtitleTemplate: e.target.value })}
                                      style={{ height: '26px', fontSize: '11px' }}
                                    />
                                    <input
                                      className="input"
                                      placeholder="Date / Ref line"
                                      value={blk.metaTemplate ?? 'Date: {{ ReportDate }}{% if DocumentNumber %} | Ref: {{ DocumentNumber }}{% endif %}'}
                                      onFocus={registerFocus((v) => updateBlock(secIdx, blk.id, { metaTemplate: v }))}
                                      onChange={(e) => updateBlock(secIdx, blk.id, { metaTemplate: e.target.value })}
                                      style={{ height: '26px', fontSize: '11px' }}
                                    />
                                  </div>
                                )}

                                {blk.type === 'logo' && (
                                  <label>
                                    Logo Height (pt):{' '}
                                    <input
                                      type="number"
                                      min="24"
                                      max="120"
                                      value={blk.maxHeightPt ?? 54}
                                      onChange={(e) => updateBlock(secIdx, blk.id, { maxHeightPt: Number(e.target.value) })}
                                      style={{ width: '58px', height: '24px', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '0 4px' }}
                                    />
                                  </label>
                                )}

                                {blk.type === 'rep_bar' && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                                      <select
                                        value={blk.layout || 'horizontal'}
                                        onChange={(e) => updateBlock(secIdx, blk.id, { layout: e.target.value })}
                                        style={{ height: '26px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '11px' }}
                                      >
                                        <option value="horizontal">Horizontal Bar</option>
                                        <option value="stacked">Stacked</option>
                                      </select>
                                      <select
                                        value={blk.borderStyle || 'top-bottom'}
                                        onChange={(e) => updateBlock(secIdx, blk.id, { borderStyle: e.target.value })}
                                        style={{ height: '26px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '11px' }}
                                      >
                                        <option value="top-bottom">Top &amp; Bottom Line</option>
                                        <option value="box">Full Box</option>
                                        <option value="none">No Border</option>
                                      </select>
                                    </div>
                                    <input
                                      className="input"
                                      placeholder="Left slot"
                                      value={blk.leftTemplate ?? '<strong>One to One Rep:</strong> {{ OneOneRep }}'}
                                      onFocus={registerFocus((v) => updateBlock(secIdx, blk.id, { leftTemplate: v }))}
                                      onChange={(e) => updateBlock(secIdx, blk.id, { leftTemplate: e.target.value })}
                                      style={{ height: '26px', fontSize: '11px' }}
                                    />
                                    <input
                                      className="input"
                                      placeholder="Center slot"
                                      value={blk.centerTemplate ?? '<strong>Mobile:</strong> {{ PmPhone }}'}
                                      onFocus={registerFocus((v) => updateBlock(secIdx, blk.id, { centerTemplate: v }))}
                                      onChange={(e) => updateBlock(secIdx, blk.id, { centerTemplate: e.target.value })}
                                      style={{ height: '26px', fontSize: '11px' }}
                                    />
                                    <input
                                      className="input"
                                      placeholder="Right slot"
                                      value={blk.rightTemplate ?? '<strong>Email:</strong> {{ PmEmail }}'}
                                      onFocus={registerFocus((v) => updateBlock(secIdx, blk.id, { rightTemplate: v }))}
                                      onChange={(e) => updateBlock(secIdx, blk.id, { rightTemplate: e.target.value })}
                                      style={{ height: '26px', fontSize: '11px' }}
                                    />
                                  </div>
                                )}

                                {(blk.type === 'text_block' || blk.type === 'custom_text' || blk.type === 'client_box') && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    <input
                                      className="input"
                                      placeholder="Optional heading (leave blank for plain text)"
                                      value={blk.title || ''}
                                      onFocus={registerFocus((v) => updateBlock(secIdx, blk.id, { title: v }))}
                                      onChange={(e) => updateBlock(secIdx, blk.id, { title: e.target.value })}
                                      style={{ height: '26px', fontSize: '11px' }}
                                    />
                                    <textarea
                                      rows={3}
                                      placeholder="Type text or click Variables above to insert {{ OrderName }}, {{ Subtotal }}, etc."
                                      value={blk.body ?? blk.bodyTemplate ?? ''}
                                      onFocus={registerFocus((v) => updateBlock(secIdx, blk.id, { body: v }))}
                                      onChange={(e) => updateBlock(secIdx, blk.id, { body: e.target.value })}
                                      style={{ width: '100%', padding: '6px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '11px', lineHeight: 1.4 }}
                                    />
                                  </div>
                                )}

                                {blk.type === 'divider' && (
                                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                    <label>
                                      Thickness (pt):{' '}
                                      <input
                                        type="number"
                                        step="0.5"
                                        min="0.5"
                                        max="6"
                                        value={blk.thicknessPt ?? 1}
                                        onChange={(e) => updateBlock(secIdx, blk.id, { thicknessPt: Number(e.target.value) })}
                                        style={{ width: '48px', height: '24px', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '0 4px' }}
                                      />
                                    </label>
                                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                      Color:
                                      <input type="color" value={blk.color || '#cbd5e1'} onChange={(e) => updateBlock(secIdx, blk.id, { color: e.target.value })} />
                                    </label>
                                  </div>
                                )}

                                {blk.type === 'spacer' && (
                                  <label>
                                    Height (pt):{' '}
                                    <input
                                      type="number"
                                      min="4"
                                      max="120"
                                      value={blk.heightPt ?? 14}
                                      onChange={(e) => updateBlock(secIdx, blk.id, { heightPt: Number(e.target.value) })}
                                      style={{ width: '58px', height: '24px', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '0 4px' }}
                                    />
                                  </label>
                                )}

                                {blk.type === 'totals_box' && (() => {
                                  const tRows = getTotalsRows(blk);
                                  return (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                        <span>Width:</span>
                                        <input
                                          type="range"
                                          min="40"
                                          max="100"
                                          value={blk.widthPct ?? 100}
                                          onChange={(e) => updateBlock(secIdx, blk.id, { widthPct: Number(e.target.value) })}
                                        />
                                        <span style={{ fontFamily: 'monospace' }}>{blk.widthPct ?? 100}%</span>
                                      </div>

                                      <div style={{ background: '#f8fafc', padding: '6px', borderRadius: '6px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                        <div style={{ fontWeight: 700, fontSize: '10.5px', color: '#475569' }}>
                                          Totals Rows (Left Label | Right Value / Variable | Style)
                                        </div>
                                        {tRows.map((tr, ti) => (
                                          <div key={ti} style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                            <input
                                              placeholder="Label"
                                              value={tr.label ?? ''}
                                              onFocus={registerFocus((v) => {
                                                const next = [...tRows];
                                                next[ti] = { ...tr, label: v };
                                                updateBlock(secIdx, blk.id, { rows: next });
                                              })}
                                              onChange={(e) => {
                                                const next = [...tRows];
                                                next[ti] = { ...tr, label: e.target.value };
                                                updateBlock(secIdx, blk.id, { rows: next });
                                              }}
                                              style={{ flex: 1.2, minWidth: 0, height: '24px', fontSize: '11px', padding: '0 5px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                                            />
                                            <input
                                              placeholder="Value ({{ Subtotal }})"
                                              value={tr.value ?? ''}
                                              onFocus={registerFocus((v) => {
                                                const next = [...tRows];
                                                next[ti] = { ...tr, value: v };
                                                updateBlock(secIdx, blk.id, { rows: next });
                                              })}
                                              onChange={(e) => {
                                                const next = [...tRows];
                                                next[ti] = { ...tr, value: e.target.value };
                                                updateBlock(secIdx, blk.id, { rows: next });
                                              }}
                                              style={{ flex: 1, minWidth: 0, height: '24px', fontSize: '11px', fontFamily: 'monospace', padding: '0 5px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                                            />
                                            <select
                                              value={tr.style || 'normal'}
                                              onChange={(e) => {
                                                const next = [...tRows];
                                                next[ti] = { ...tr, style: e.target.value };
                                                updateBlock(secIdx, blk.id, { rows: next });
                                              }}
                                              style={{ height: '24px', fontSize: '10.5px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                                            >
                                              <option value="normal">Normal</option>
                                              <option value="highlight">Highlight</option>
                                              <option value="grand">Grand</option>
                                            </select>
                                            <button
                                              type="button"
                                              disabled={ti === 0}
                                              onClick={() => {
                                                const next = [...tRows];
                                                const [m] = next.splice(ti, 1);
                                                next.splice(ti - 1, 0, m);
                                                updateBlock(secIdx, blk.id, { rows: next });
                                              }}
                                              style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '2px' }}
                                            >
                                              <ArrowUp size={11} />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const next = tRows.filter((_, idx) => idx !== ti);
                                                updateBlock(secIdx, blk.id, { rows: next });
                                              }}
                                              style={{ border: 'none', background: 'none', color: '#dc2626', cursor: 'pointer', padding: '2px' }}
                                            >
                                              <Trash2 size={11} />
                                            </button>
                                          </div>
                                        ))}
                                        <button
                                          type="button"
                                          className="btn btn-ghost btn-sm"
                                          style={{ alignSelf: 'flex-start', padding: '2px 8px', fontSize: '11px' }}
                                          onClick={() => updateBlock(secIdx, blk.id, { rows: [...tRows, { label: 'New Row :', value: '{{ Subtotal }}', style: 'normal' }] })}
                                        >
                                          <Plus size={11} /> Add Totals Row
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })()}

                                {blk.type === 'items_table' && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                                      <div>
                                        <span style={{ display: 'block', color: '#64748b', fontSize: '10.5px' }}>Data Source</span>
                                        <select
                                          value={blk.dataSource || 'all'}
                                          onChange={(e) => updateBlock(secIdx, blk.id, { dataSource: e.target.value })}
                                          style={{ width: '100%', height: '26px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '11px' }}
                                        >
                                          <option value="all">All Items</option>
                                          <option value="regular">Standard Items (Excl. Credits)</option>
                                          <option value="credits">Credits Only (Auto-Hide)</option>
                                          <option value="payments">Payments Received</option>
                                        </select>
                                      </div>
                                      <div>
                                        <span style={{ display: 'block', color: '#64748b', fontSize: '10.5px' }}>Grouping</span>
                                        <select
                                          value={blk.grouping || 'floor_area'}
                                          onChange={(e) => updateBlock(secIdx, blk.id, { grouping: e.target.value })}
                                          style={{ width: '100%', height: '26px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '11px' }}
                                        >
                                          <option value="floor_area">Floor → Area Summary</option>
                                          <option value="floor_items">Floor → Line Items</option>
                                          <option value="boq_grouped">BOQ (By Plan Code)</option>
                                          <option value="flat">Flat Line Items</option>
                                        </select>
                                      </div>
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 0.7fr', gap: '6px', alignItems: 'end' }}>
                                      <input
                                        className="input"
                                        placeholder="Optional Table Heading (e.g. Credits / Deductions)"
                                        value={blk.tableTitle || ''}
                                        onFocus={registerFocus((v) => updateBlock(secIdx, blk.id, { tableTitle: v }))}
                                        onChange={(e) => updateBlock(secIdx, blk.id, { tableTitle: e.target.value })}
                                        style={{ height: '26px', fontSize: '11px' }}
                                      />
                                      <select
                                        value={blk.borderStyle || 'grid'}
                                        onChange={(e) => updateBlock(secIdx, blk.id, { borderStyle: e.target.value })}
                                        style={{ width: '100%', height: '26px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '11px' }}
                                      >
                                        <option value="grid">Full Grid</option>
                                        <option value="horizontal">Horizontal</option>
                                        <option value="minimal">Minimal</option>
                                      </select>
                                    </div>

                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                        Header Bg:
                                        <input type="color" value={blk.headerBg || '#0f172a'} onChange={(e) => updateBlock(secIdx, blk.id, { headerBg: e.target.value })} />
                                      </label>
                                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                        Header Text:
                                        <input type="color" value={blk.headerText || '#ffffff'} onChange={(e) => updateBlock(secIdx, blk.id, { headerText: e.target.value })} />
                                      </label>
                                      <label>
                                        Pad:{' '}
                                        <input
                                          type="number"
                                          step="0.5"
                                          min="2"
                                          max="10"
                                          value={blk.cellPaddingPt ?? 5}
                                          onChange={(e) => updateBlock(secIdx, blk.id, { cellPaddingPt: Number(e.target.value) })}
                                          style={{ width: '40px', height: '24px', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '0 4px' }}
                                        />
                                      </label>
                                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                        <input type="checkbox" checked={!!blk.zebra} onChange={(e) => updateBlock(secIdx, blk.id, { zebra: e.target.checked })} />
                                        Zebra
                                      </label>
                                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                        <input
                                          type="checkbox"
                                          checked={blk.hideIfEmpty !== false && (blk.hideIfEmpty || blk.dataSource === 'credits' || blk.dataSource === 'payments')}
                                          onChange={(e) => updateBlock(secIdx, blk.id, { hideIfEmpty: e.target.checked })}
                                        />
                                        Hide if empty
                                      </label>
                                      {(blk.grouping === 'floor_area' || blk.grouping === 'floor_items') && (
                                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                          <input type="checkbox" checked={blk.showSubtotalRow !== false} onChange={(e) => updateBlock(secIdx, blk.id, { showSubtotalRow: e.target.checked })} />
                                          Subtotal
                                        </label>
                                      )}
                                    </div>

                                    {(blk.grouping === 'floor_area' || blk.grouping === 'floor_items') && (
                                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                                        <input
                                          className="input"
                                          placeholder="Floor heading"
                                          value={blk.floorHeadingTemplate ?? '{{ floor.name }}'}
                                          onFocus={registerFocus((v) => updateBlock(secIdx, blk.id, { floorHeadingTemplate: v }))}
                                          onChange={(e) => updateBlock(secIdx, blk.id, { floorHeadingTemplate: e.target.value })}
                                          style={{ height: '24px', fontSize: '11px' }}
                                        />
                                        <input
                                          className="input"
                                          placeholder="Subtotal label"
                                          value={blk.subtotalLabelTemplate ?? '{{ floor.name }} Subtotal:'}
                                          onFocus={registerFocus((v) => updateBlock(secIdx, blk.id, { subtotalLabelTemplate: v }))}
                                          onChange={(e) => updateBlock(secIdx, blk.id, { subtotalLabelTemplate: e.target.value })}
                                          style={{ height: '24px', fontSize: '11px' }}
                                        />
                                      </div>
                                    )}

                                    {/* Table Columns Designer with explicit Cell Variable */}
                                    <div style={{ background: '#f8fafc', padding: '6px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                      {(() => {
                                        const colsList = blk.columns || [];
                                        const sumPct = Math.round(colsList.reduce((acc, c) => acc + Number(c.widthPct || 0), 0));
                                        const isExact = sumPct === 100;
                                        return (
                                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px', gap: '6px', flexWrap: 'wrap' }}>
                                            <span style={{ fontWeight: 700, fontSize: '10.5px', color: '#0f172a' }}>
                                              Columns (Header | Cell Variable | Width % | Align)
                                            </span>
                                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                              <span style={{ fontSize: '10.5px', fontWeight: 700, color: isExact ? '#16a34a' : '#dc2626' }}>
                                                Total: {sumPct}%
                                              </span>
                                              {!isExact && colsList.length > 0 && (
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    const denom = sumPct || 100;
                                                    let running = 0;
                                                    const normalized = colsList.map((c, idx) => {
                                                      if (idx === colsList.length - 1) {
                                                        return { ...c, widthPct: Math.max(1, 100 - running) };
                                                      }
                                                      const w = Math.max(1, Math.round((Number(c.widthPct || 0) / denom) * 100));
                                                      running += w;
                                                      return { ...c, widthPct: w };
                                                    });
                                                    updateBlock(secIdx, blk.id, { columns: normalized });
                                                  }}
                                                  style={{ fontSize: '10px', padding: '1px 6px', borderRadius: '4px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer' }}
                                                >
                                                  Fit 100%
                                                </button>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      })()}
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                        {(blk.columns || []).map((col, ci) => {
                                          const defaultExpr =
                                            col.cellTemplate ??
                                            (AVAILABLE_COLUMNS.find((a) => a.key === col.key)?.cellTemplate || `{{ it.${col.key} }}`);
                                          return (
                                            <div key={`${col.key}-${ci}`} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                              <input
                                                placeholder="Header"
                                                value={col.label}
                                                onFocus={registerFocus((v) => {
                                                  const nextCols = [...(blk.columns || [])];
                                                  nextCols[ci] = { ...col, label: v };
                                                  updateBlock(secIdx, blk.id, { columns: nextCols });
                                                })}
                                                onChange={(e) => {
                                                  const nextCols = [...(blk.columns || [])];
                                                  nextCols[ci] = { ...col, label: e.target.value };
                                                  updateBlock(secIdx, blk.id, { columns: nextCols });
                                                }}
                                                style={{ flex: 0.9, minWidth: 0, height: '24px', fontSize: '11px', padding: '0 5px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                                              />
                                              <input
                                                placeholder="Cell variable e.g. {{ it.description }}"
                                                value={defaultExpr}
                                                onFocus={registerFocus((v) => {
                                                  const nextCols = [...(blk.columns || [])];
                                                  nextCols[ci] = { ...col, cellTemplate: v };
                                                  updateBlock(secIdx, blk.id, { columns: nextCols });
                                                })}
                                                onChange={(e) => {
                                                  const nextCols = [...(blk.columns || [])];
                                                  nextCols[ci] = { ...col, cellTemplate: e.target.value };
                                                  updateBlock(secIdx, blk.id, { columns: nextCols });
                                                }}
                                                style={{ flex: 1.3, minWidth: 0, height: '24px', fontSize: '10.5px', fontFamily: 'monospace', padding: '0 5px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                                              />
                                              <input
                                                type="number"
                                                min="5"
                                                max="90"
                                                value={col.widthPct ?? 20}
                                                onChange={(e) => {
                                                  const nextCols = [...(blk.columns || [])];
                                                  nextCols[ci] = { ...col, widthPct: Number(e.target.value) };
                                                  updateBlock(secIdx, blk.id, { columns: nextCols });
                                                }}
                                                style={{ width: '40px', height: '24px', fontSize: '11px', padding: '0 3px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                                                title="Width %"
                                              />
                                              <select
                                                value={col.align || 'left'}
                                                onChange={(e) => {
                                                  const nextCols = [...(blk.columns || [])];
                                                  nextCols[ci] = { ...col, align: e.target.value };
                                                  updateBlock(secIdx, blk.id, { columns: nextCols });
                                                }}
                                                style={{ height: '24px', fontSize: '10.5px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                                              >
                                                <option value="left">L</option>
                                                <option value="center">C</option>
                                                <option value="right">R</option>
                                              </select>
                                              <button
                                                type="button"
                                                disabled={ci === 0}
                                                onClick={() => {
                                                  const nextCols = [...(blk.columns || [])];
                                                  const [m] = nextCols.splice(ci, 1);
                                                  nextCols.splice(ci - 1, 0, m);
                                                  updateBlock(secIdx, blk.id, { columns: nextCols });
                                                }}
                                                style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '2px' }}
                                              >
                                                <ArrowUp size={11} />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const nextCols = (blk.columns || []).filter((_, i) => i !== ci);
                                                  updateBlock(secIdx, blk.id, { columns: nextCols });
                                                }}
                                                style={{ border: 'none', background: 'none', color: '#dc2626', cursor: 'pointer', padding: '2px' }}
                                              >
                                                <Trash2 size={11} />
                                              </button>
                                            </div>
                                          );
                                        })}
                                      </div>

                                      <div style={{ display: 'flex', gap: '4px', marginTop: '6px' }}>
                                        <select
                                          value={addColKeyByBlk[blk.id] || 'description'}
                                          onChange={(e) => setAddColKeyByBlk((p) => ({ ...p, [blk.id]: e.target.value }))}
                                          style={{ flex: 1, height: '24px', fontSize: '11px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                                        >
                                          {AVAILABLE_COLUMNS.map((ac) => (
                                            <option key={ac.key} value={ac.key}>{ac.label}</option>
                                          ))}
                                        </select>
                                        <button
                                          type="button"
                                          className="btn btn-ghost btn-sm"
                                          style={{ padding: '2px 8px', fontSize: '11px' }}
                                          onClick={() => {
                                            const k = addColKeyByBlk[blk.id] || 'description';
                                            const meta = AVAILABLE_COLUMNS.find((a) => a.key === k) || { key: k, label: k, cellTemplate: '' };
                                            const nextCols = [
                                              ...(blk.columns || []),
                                              { key: meta.key, label: meta.key === 'custom' ? 'Column' : meta.label, cellTemplate: meta.cellTemplate, widthPct: 15, align: 'left' },
                                            ];
                                            updateBlock(secIdx, blk.id, { columns: nextCols });
                                          }}
                                        >
                                          <Plus size={11} /> Col
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {/* Focused 7-item Add Block to Column */}
                      <div style={{ display: 'flex', gap: '4px', marginTop: 'auto' }}>
                        <select
                          value={selectedAddType}
                          onChange={(e) => setAddBlockTypeBySec((p) => ({ ...p, [addKey]: e.target.value }))}
                          style={{ flex: 1, height: '24px', fontSize: '10.5px', border: '1px solid #cbd5e1', borderRadius: '4px', background: '#ffffff' }}
                        >
                          {ADD_BLOCK_OPTIONS.map((opt) => (
                            <option key={opt.key} value={opt.key}>{opt.label}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => addBlockToSection(secIdx, colIdx, selectedAddType)}
                          style={{
                            height: '24px',
                            padding: '0 7px',
                            border: '1px solid #cbd5e1',
                            borderRadius: '4px',
                            background: '#ffffff',
                            cursor: 'pointer',
                            fontSize: '10.5px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '2px',
                          }}
                        >
                          <Plus size={10} /> Add
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Section & Quick Presets */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', paddingTop: '4px' }}>
        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => addNewSection(1, createDefaultBlock('text_block', 0))}>
            <Plus size={12} /> Text Section
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => addNewSection(2, null)}>
            <Columns2 size={12} /> 2-Col Section
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => addNewSection(3, null)}>
            <Columns3 size={12} /> 3-Col Section
          </button>
        </div>

        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
          <select
            value={selectedPreset}
            onChange={(e) => setSelectedPreset(e.target.value)}
            style={{ height: '26px', fontSize: '11px', border: '1px solid #cbd5e1', borderRadius: '5px', background: '#ffffff' }}
          >
            {PRESET_BLOCKS.map((p) => (
              <option key={p.key} value={p.key}>Preset: {p.label}</option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              const p = PRESET_BLOCKS.find((x) => x.key === selectedPreset);
              if (p) addNewSection(1, p.make(0));
            }}
          >
            <Plus size={11} /> Insert
          </button>
        </div>
      </div>

      {snippets.length > 0 && (
        <div
          style={{
            padding: '8px 10px',
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            borderRadius: '8px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '6px',
          }}
        >
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#1e40af' }}>
            Saved Library ({snippets.length}):
          </span>
          <div style={{ display: 'flex', gap: '4px', alignItems: 'center', flex: 1, minWidth: '180px' }}>
            <select
              value={selectedSnippetId || snippets[0]?.id || ''}
              onChange={(e) => setSelectedSnippetId(e.target.value)}
              style={{ flex: 1, height: '26px', fontSize: '11px', border: '1px solid #93c5fd', borderRadius: '5px', background: '#ffffff' }}
            >
              {snippets.map((sn) => (
                <option key={sn.id} value={sn.id}>
                  [{sn.kind === 'section' ? 'Section' : 'Block'}] {sn.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ padding: '3px 9px', fontSize: '11px' }}
              onClick={() => insertSavedSnippet(selectedSnippetId || snippets[0]?.id)}
            >
              <Plus size={11} /> Insert
            </button>
            {onDeleteSnippet && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: '3px 6px', color: '#dc2626' }}
                title="Delete saved snippet"
                onClick={() => onDeleteSnippet(selectedSnippetId || snippets[0]?.id)}
              >
                <Trash2 size={11} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
