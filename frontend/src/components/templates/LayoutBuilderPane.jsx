import React, { useState, useRef } from 'react';
import {
  GripVertical, ArrowUp, ArrowDown, Trash2, Plus, Columns2, Columns3,
  Square, ChevronDown, ChevronRight, RotateCcw, Copy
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
];

const BLOCK_LABELS = {
  header_title: 'Document Title & Date',
  logo: 'Company Logo',
  rep_bar: 'Rep / Mobile / Email Bar',
  client_box: 'Client & Delivery Box',
  items_table: 'Line Items / Areas Table',
  totals_box: 'Summary & Totals Box',
  terms_box: 'Terms & Conditions Box',
  notes_block: 'Delivery & LED Notes',
  banking_footer: 'Banking & Address Footer',
  custom_text: 'Custom Text / Signature',
  page_break: 'Page Break',
};

const AVAILABLE_COLUMNS = [
  { key: 'planCode', label: 'Type' },
  { key: 'oneOneCode', label: '1:1 Code' },
  { key: 'code', label: 'Supplier Code' },
  { key: 'area', label: 'Area' },
  { key: 'description', label: 'Description' },
  { key: 'qty', label: 'Qty' },
  { key: 'retail', label: 'Unit' },
  { key: 'totalRetail', label: 'Total' },
  { key: 'total', label: 'Area Total' },
  { key: 'dimming', label: 'Dimming' },
  { key: 'material', label: 'Finish / Material' },
  { key: 'eta', label: 'ETA' },
  { key: 'cutOut', label: 'Cut-Out' },
  { key: 'wattage', label: 'Wattage' },
  { key: 'brand', label: 'Brand' },
];

function makeId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function createDefaultBlock(type, col = 0) {
  const base = { id: makeId('blk'), col, type };
  if (type === 'header_title') return { ...base, align: 'left', titleSizePt: 20, showDocRef: true };
  if (type === 'logo') return { ...base, align: 'right', maxHeightPt: 54 };
  if (type === 'rep_bar') return { ...base, layout: 'horizontal', borderStyle: 'top-bottom', bgColor: '#f8fafc' };
  if (type === 'client_box') return { ...base, align: 'left', bordered: true };
  if (type === 'items_table') {
    return {
      ...base,
      grouping: 'floor_area',
      headerBg: '#0f172a',
      headerText: '#ffffff',
      borderStyle: 'grid',
      zebra: false,
      cellPaddingPt: 5,
      columns: [
        { key: 'area', label: 'Area', widthPct: 76, align: 'left' },
        { key: 'total', label: 'Total', widthPct: 24, align: 'right' },
      ],
    };
  }
  if (type === 'totals_box') return { ...base, widthPct: 100, align: 'right' };
  if (type === 'custom_text') {
    return {
      ...base,
      title: 'Client Acceptance & Signature',
      body: 'Accepted by: ___________________________    Date: _______________\nProject: {{ OrderName }}',
      align: 'left',
      bordered: true,
    };
  }
  return base;
}

export default function LayoutBuilderPane({
  layoutSpec,
  onChange,
  onResetLayout,
}) {
  const [expandedBlockId, setExpandedBlockId] = useState(null);
  const [dragRowIdx, setDragRowIdx] = useState(null);
  const [dragBlock, setDragBlock] = useState(null); // { rowIdx, blkId }
  const [addBlockTypeByRow, setAddBlockTypeByRow] = useState({});
  const [addColKeyByBlk, setAddColKeyByBlk] = useState({});
  const [showVars, setShowVars] = useState(false);
  const lastFocusedRef = useRef(null); // { el, apply: (nextVal) => void }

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

  const spec = layoutSpec || { page: {}, rows: [] };
  const rows = Array.isArray(spec.rows) ? spec.rows : [];
  const page = spec.page || {};

  const updatePage = (key, val) => {
    onChange({ ...spec, page: { ...page, [key]: val } });
  };

  const setRows = (nextRows) => {
    onChange({ ...spec, rows: nextRows });
  };

  const moveRow = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setRows(next);
  };

  const deleteRow = (idx) => {
    setRows(rows.filter((_, i) => i !== idx));
  };

  const changeRowCols = (idx, colsCount) => {
    const next = rows.map((r, i) => {
      if (i !== idx) return r;
      const colWidths = colsCount === 1 ? [100] : colsCount === 2 ? [50, 50] : [33, 34, 33];
      const blocks = (r.blocks || []).map((b) => ({
        ...b,
        col: Math.min(colsCount - 1, Number(b.col || 0)),
      }));
      return { ...r, cols: colsCount, colWidths, blocks };
    });
    setRows(next);
  };

  const updateRowProp = (idx, key, val) => {
    setRows(rows.map((r, i) => (i === idx ? { ...r, [key]: val } : r)));
  };

  const updateBlock = (rowIdx, blkId, patch) => {
    setRows(
      rows.map((r, i) => {
        if (i !== rowIdx) return r;
        return {
          ...r,
          blocks: (r.blocks || []).map((b) => (b.id === blkId ? { ...b, ...patch } : b)),
        };
      })
    );
  };

  const removeBlock = (rowIdx, blkId) => {
    setRows(
      rows.map((r, i) =>
        i === rowIdx ? { ...r, blocks: (r.blocks || []).filter((b) => b.id !== blkId) } : r
      )
    );
  };

  const addBlockToRow = (rowIdx, colIdx, type) => {
    const blk = createDefaultBlock(type, colIdx);
    setRows(
      rows.map((r, i) =>
        i === rowIdx ? { ...r, blocks: [...(r.blocks || []), blk] } : r
      )
    );
    setExpandedBlockId(blk.id);
  };

  const addNewRow = (cols = 1, defaultBlockType = null) => {
    const colWidths = cols === 1 ? [100] : cols === 2 ? [50, 50] : [33, 34, 33];
    const blocks = defaultBlockType ? [createDefaultBlock(defaultBlockType, 0)] : [];
    const newRow = {
      id: makeId('row'),
      cols,
      colWidths,
      marginBottomPt: 8,
      breakInsideAvoid: true,
      blocks,
    };
    setRows([...rows, newRow]);
    if (blocks[0]) setExpandedBlockId(blocks[0].id);
  };

  const handleRowDrop = (targetIdx) => {
    if (dragRowIdx === null || dragRowIdx === targetIdx) {
      setDragRowIdx(null);
      return;
    }
    const next = [...rows];
    const [moved] = next.splice(dragRowIdx, 1);
    next.splice(targetIdx, 0, moved);
    setRows(next);
    setDragRowIdx(null);
  };

  const handleBlockDrop = (targetRowIdx, targetColIdx) => {
    if (!dragBlock) return;
    const { rowIdx: srcRowIdx, blkId } = dragBlock;
    let movedBlk = null;
    const stripped = rows.map((r, i) => {
      if (i !== srcRowIdx) return r;
      const found = (r.blocks || []).find((b) => b.id === blkId);
      if (found) movedBlk = { ...found, col: targetColIdx };
      return { ...r, blocks: (r.blocks || []).filter((b) => b.id !== blkId) };
    });
    if (!movedBlk) {
      setDragBlock(null);
      return;
    }
    const next = stripped.map((r, i) =>
      i === targetRowIdx ? { ...r, blocks: [...(r.blocks || []), movedBlk] } : r
    );
    setRows(next);
    setDragBlock(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12px' }}>
      {/* Page Setup Bar */}
      <div
        style={{
          padding: '10px 12px',
          background: '#f8fafc',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <strong style={{ color: '#0f172a' }}>Page:</strong>
          <select
            className="input"
            value={page.size || 'A4'}
            onChange={(e) => updatePage('size', e.target.value)}
            style={{ width: '78px', height: '28px', fontSize: '11.5px', padding: '0 6px' }}
          >
            <option value="A4">A4</option>
            <option value="Letter">Letter</option>
          </select>
          <select
            className="input"
            value={page.orientation || 'portrait'}
            onChange={(e) => updatePage('orientation', e.target.value)}
            style={{ width: '98px', height: '28px', fontSize: '11.5px', padding: '0 6px' }}
          >
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </select>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer', color: '#334155' }}>
            <input
              type="checkbox"
              checked={page.show_page_numbers !== false}
              onChange={(e) => updatePage('show_page_numbers', e.target.checked)}
            />
            Page X of Y
          </label>
        </div>

        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setShowVars((v) => !v)}
            style={{ color: showVars ? '#2563eb' : undefined }}
          >
            <Copy size={12} /> {showVars ? 'Hide Variables' : 'Variables'}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onResetLayout}>
            <RotateCcw size={12} /> Reset Layout
          </button>
        </div>
      </div>

      {/* Footer Left Text & Variable Picker */}
      <div style={{ padding: '8px 10px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '11px', fontWeight: 600, color: '#475569', whiteSpace: 'nowrap' }}>Page Footer:</span>
          <input
            className="input"
            value={page.footer_left ?? '{{ s.footer_prefix }} {{ InvoiceTitle }} — {{ OrderName }}'}
            onFocus={registerFocus((v) => updatePage('footer_left', v))}
            onChange={(e) => updatePage('footer_left', e.target.value)}
            style={{ flex: 1, height: '26px', fontSize: '11px', minWidth: 0 }}
          />
        </div>

        {showVars && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', paddingTop: '4px', borderTop: '1px dashed #e2e8f0' }}>
            <span style={{ fontSize: '10.5px', color: '#64748b', width: '100%' }}>
              Click any text field below, then click a variable to insert it at your cursor:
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
                  background: '#f8fafc',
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

      {/* Draggable Rows */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {rows.map((row, rowIdx) => {
          const cols = Math.max(1, Math.min(3, Number(row.cols || 1)));
          const widths = row.colWidths || (cols === 1 ? [100] : cols === 2 ? [50, 50] : [33, 34, 33]);
          const rowBlocks = row.blocks || [];

          return (
            <div
              key={row.id}
              draggable
              onDragStart={(e) => {
                if (dragBlock) return;
                setDragRowIdx(rowIdx);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (!dragBlock) handleRowDrop(rowIdx);
              }}
              style={{
                border: '1px solid #cbd5e1',
                borderRadius: '10px',
                background: '#ffffff',
                overflow: 'hidden',
              }}
            >
              {/* Row Header */}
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
                  <span style={{ fontWeight: 700, color: '#334155', fontSize: '11.5px' }}>
                    Row {rowIdx + 1}
                  </span>

                  {/* 1 / 2 / 3 Col Switcher */}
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
                        onClick={() => changeRowCols(rowIdx, c)}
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
                      <span>Split:</span>
                      <input
                        type="range"
                        min="20"
                        max="80"
                        value={widths[0] ?? 50}
                        onChange={(e) => {
                          const left = Number(e.target.value);
                          updateRowProp(rowIdx, 'colWidths', [left, 100 - left]);
                        }}
                        style={{ width: '70px' }}
                      />
                      <span style={{ fontFamily: 'monospace' }}>{widths[0]}/{widths[1]}%</span>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '10.5px', color: '#64748b' }}>Gap:</span>
                  <input
                    type="number"
                    min="0"
                    max="40"
                    value={row.marginBottomPt ?? 8}
                    onChange={(e) => updateRowProp(rowIdx, 'marginBottomPt', Number(e.target.value))}
                    style={{ width: '44px', height: '24px', fontSize: '11px', padding: '0 4px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                    title="Bottom spacing (pt)"
                  />
                  <button type="button" className="btn btn-ghost btn-sm" style={{ padding: '2px 4px' }} onClick={() => moveRow(rowIdx, -1)} disabled={rowIdx === 0}>
                    <ArrowUp size={12} />
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" style={{ padding: '2px 4px' }} onClick={() => moveRow(rowIdx, 1)} disabled={rowIdx === rows.length - 1}>
                    <ArrowDown size={12} />
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" style={{ padding: '2px 4px', color: '#dc2626' }} onClick={() => deleteRow(rowIdx)}>
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              {/* Grid Columns inside Row */}
              <div style={{ display: 'grid', gridTemplateColumns: widths.map((w) => `${w}%`).join(' '), gap: '6px', padding: '8px' }}>
                {Array.from({ length: cols }).map((_, colIdx) => {
                  const colBlocks = rowBlocks.filter((b) => Number(b.col || 0) === colIdx);
                  const addKey = `${row.id}-${colIdx}`;
                  const selectedAddType = addBlockTypeByRow[addKey] || 'custom_text';

                  return (
                    <div
                      key={colIdx}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        handleBlockDrop(rowIdx, colIdx);
                      }}
                      style={{
                        border: '1px dashed #cbd5e1',
                        borderRadius: '8px',
                        padding: '6px',
                        background: '#f8fafc',
                        minHeight: '54px',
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
                              setDragBlock({ rowIdx, blkId: blk.id });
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

                              <button
                                type="button"
                                onClick={() => removeBlock(rowIdx, blk.id)}
                                style={{ border: 'none', background: 'none', color: '#94a3b8', cursor: 'pointer', padding: '2px' }}
                                title="Remove block"
                              >
                                <Trash2 size={11} />
                              </button>
                            </div>

                            {/* Block Inspector */}
                            {isOpen && (
                              <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '11.5px' }}>
                                {(blk.type === 'header_title' || blk.type === 'logo' || blk.type === 'client_box' || blk.type === 'totals_box' || blk.type === 'custom_text') && (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span style={{ color: '#475569', minWidth: '58px' }}>Align:</span>
                                    {['left', 'center', 'right'].map((al) => (
                                      <button
                                        key={al}
                                        type="button"
                                        onClick={() => updateBlock(rowIdx, blk.id, { align: al })}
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
                                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                                      <label>
                                        Title Size (pt):{' '}
                                        <input
                                          type="number"
                                          min="12"
                                          max="34"
                                          value={blk.titleSizePt ?? 20}
                                          onChange={(e) => updateBlock(rowIdx, blk.id, { titleSizePt: Number(e.target.value) })}
                                          style={{ width: '52px', height: '24px', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '0 4px' }}
                                        />
                                      </label>
                                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                        <input
                                          type="checkbox"
                                          checked={blk.showDocRef !== false}
                                          onChange={(e) => updateBlock(rowIdx, blk.id, { showDocRef: e.target.checked })}
                                        />
                                        Show Doc Ref #
                                      </label>
                                    </div>
                                    <input
                                      className="input"
                                      placeholder="Title text / variable"
                                      value={blk.titleTemplate ?? '{{ InvoiceTitle }}'}
                                      onFocus={registerFocus((v) => updateBlock(rowIdx, blk.id, { titleTemplate: v }))}
                                      onChange={(e) => updateBlock(rowIdx, blk.id, { titleTemplate: e.target.value })}
                                      style={{ height: '26px', fontSize: '11px' }}
                                    />
                                    <input
                                      className="input"
                                      placeholder="Subtitle text / variable"
                                      value={blk.subtitleTemplate ?? 'Project - {{ OrderName }}'}
                                      onFocus={registerFocus((v) => updateBlock(rowIdx, blk.id, { subtitleTemplate: v }))}
                                      onChange={(e) => updateBlock(rowIdx, blk.id, { subtitleTemplate: e.target.value })}
                                      style={{ height: '26px', fontSize: '11px' }}
                                    />
                                    <input
                                      className="input"
                                      placeholder="Date / Ref line"
                                      value={blk.metaTemplate ?? 'Date: {{ ReportDate }}{% if DocumentNumber %} | Ref: {{ DocumentNumber }}{% endif %}'}
                                      onFocus={registerFocus((v) => updateBlock(rowIdx, blk.id, { metaTemplate: v }))}
                                      onChange={(e) => updateBlock(rowIdx, blk.id, { metaTemplate: e.target.value })}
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
                                      onChange={(e) => updateBlock(rowIdx, blk.id, { maxHeightPt: Number(e.target.value) })}
                                      style={{ width: '58px', height: '24px', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '0 4px' }}
                                    />
                                  </label>
                                )}

                                {blk.type === 'rep_bar' && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                                      <select
                                        value={blk.layout || 'horizontal'}
                                        onChange={(e) => updateBlock(rowIdx, blk.id, { layout: e.target.value })}
                                        style={{ height: '26px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '11px' }}
                                      >
                                        <option value="horizontal">Horizontal Bar</option>
                                        <option value="stacked">Stacked</option>
                                      </select>
                                      <select
                                        value={blk.borderStyle || 'top-bottom'}
                                        onChange={(e) => updateBlock(rowIdx, blk.id, { borderStyle: e.target.value })}
                                        style={{ height: '26px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '11px' }}
                                      >
                                        <option value="top-bottom">Top &amp; Bottom Line</option>
                                        <option value="box">Full Box</option>
                                        <option value="none">No Border</option>
                                      </select>
                                      <label>
                                        Pt:{' '}
                                        <input
                                          type="number"
                                          step="0.5"
                                          min="6.5"
                                          max="13"
                                          value={blk.fontSizePt ?? 8.5}
                                          onChange={(e) => updateBlock(rowIdx, blk.id, { fontSizePt: Number(e.target.value) })}
                                          style={{ width: '46px', height: '24px', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '0 4px' }}
                                        />
                                      </label>
                                    </div>
                                    <input
                                      className="input"
                                      placeholder="Left slot"
                                      value={blk.leftTemplate ?? '<strong>One to One Rep:</strong> {{ OneOneRep }}'}
                                      onFocus={registerFocus((v) => updateBlock(rowIdx, blk.id, { leftTemplate: v }))}
                                      onChange={(e) => updateBlock(rowIdx, blk.id, { leftTemplate: e.target.value })}
                                      style={{ height: '26px', fontSize: '11px' }}
                                    />
                                    <input
                                      className="input"
                                      placeholder="Center slot"
                                      value={blk.centerTemplate ?? '<strong>Mobile:</strong> {{ PmPhone }}'}
                                      onFocus={registerFocus((v) => updateBlock(rowIdx, blk.id, { centerTemplate: v }))}
                                      onChange={(e) => updateBlock(rowIdx, blk.id, { centerTemplate: e.target.value })}
                                      style={{ height: '26px', fontSize: '11px' }}
                                    />
                                    <input
                                      className="input"
                                      placeholder="Right slot"
                                      value={blk.rightTemplate ?? '<strong>Email:</strong> {{ PmEmail }}'}
                                      onFocus={registerFocus((v) => updateBlock(rowIdx, blk.id, { rightTemplate: v }))}
                                      onChange={(e) => updateBlock(rowIdx, blk.id, { rightTemplate: e.target.value })}
                                      style={{ height: '26px', fontSize: '11px' }}
                                    />
                                  </div>
                                )}

                                {blk.type === 'client_box' && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                        <input
                                          type="checkbox"
                                          checked={blk.bordered !== false}
                                          onChange={(e) => updateBlock(rowIdx, blk.id, { bordered: e.target.checked })}
                                        />
                                        Border Box
                                      </label>
                                      <label>
                                        Pt:{' '}
                                        <input
                                          type="number"
                                          step="0.5"
                                          min="6.5"
                                          max="13"
                                          value={blk.fontSizePt ?? 8.5}
                                          onChange={(e) => updateBlock(rowIdx, blk.id, { fontSizePt: Number(e.target.value) })}
                                          style={{ width: '46px', height: '24px', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '0 4px' }}
                                        />
                                      </label>
                                    </div>
                                    <textarea
                                      rows={3}
                                      placeholder="Client block text & variables"
                                      value={
                                        blk.bodyTemplate ??
                                        '<strong>Client:</strong> {{ ClientCompany or ClientContact }}\n<strong>Email:</strong> {{ ClientEmail }} | <strong>Tel:</strong> {{ ClientPhone }}\n<strong>Delivery:</strong> {{ DeliveryAddress }}'
                                      }
                                      onFocus={registerFocus((v) => updateBlock(rowIdx, blk.id, { bodyTemplate: v }))}
                                      onChange={(e) => updateBlock(rowIdx, blk.id, { bodyTemplate: e.target.value })}
                                      style={{ width: '100%', padding: '6px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '11px' }}
                                    />
                                  </div>
                                )}

                                {blk.type === 'totals_box' && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                      <span>Width:</span>
                                      <input
                                        type="range"
                                        min="40"
                                        max="100"
                                        value={blk.widthPct ?? 100}
                                        onChange={(e) => updateBlock(rowIdx, blk.id, { widthPct: Number(e.target.value) })}
                                      />
                                      <span style={{ fontFamily: 'monospace' }}>{blk.widthPct ?? 100}%</span>
                                    </div>
                                    {[
                                      ['subtotalLabel', 'ORDER VALUE (Excl. VAT) :', 'Subtotal Label'],
                                      ['discountLabel', 'DISCOUNT ({{ DiscountPercent }}) :', 'Discount Label'],
                                      ['vatLabel', 'VAT ({{ VatPercent }}) :', 'VAT Label'],
                                      ['totalLabel', 'TOTAL VALUE (Incl. VAT) :', 'Total Label'],
                                      ['depositLabel', 'DEPOSIT INCL VAT ({{ DepositPercent }}) :', 'Deposit Label'],
                                    ].map(([k, defVal, ph]) => (
                                      <input
                                        key={k}
                                        className="input"
                                        placeholder={ph}
                                        value={blk[k] ?? defVal}
                                        onFocus={registerFocus((v) => updateBlock(rowIdx, blk.id, { [k]: v }))}
                                        onChange={(e) => updateBlock(rowIdx, blk.id, { [k]: e.target.value })}
                                        style={{ height: '25px', fontSize: '11px' }}
                                      />
                                    ))}
                                  </div>
                                )}

                                {blk.type === 'custom_text' && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    <input
                                      className="input"
                                      placeholder="Heading (supports {{ variables }})"
                                      value={blk.title || ''}
                                      onFocus={registerFocus((v) => updateBlock(rowIdx, blk.id, { title: v }))}
                                      onChange={(e) => updateBlock(rowIdx, blk.id, { title: e.target.value })}
                                      style={{ height: '28px', fontSize: '11.5px' }}
                                    />
                                    <textarea
                                      rows={3}
                                      placeholder="Body text (supports {{ variables }} & line breaks)"
                                      value={blk.body || ''}
                                      onFocus={registerFocus((v) => updateBlock(rowIdx, blk.id, { body: v }))}
                                      onChange={(e) => updateBlock(rowIdx, blk.id, { body: e.target.value })}
                                      style={{ width: '100%', padding: '6px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '11.5px' }}
                                    />
                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                        <input
                                          type="checkbox"
                                          checked={blk.bordered !== false}
                                          onChange={(e) => updateBlock(rowIdx, blk.id, { bordered: e.target.checked })}
                                        />
                                        Border
                                      </label>
                                      <label>
                                        Pt:{' '}
                                        <input
                                          type="number"
                                          step="0.5"
                                          min="6.5"
                                          max="14"
                                          value={blk.fontSizePt ?? 8.5}
                                          onChange={(e) => updateBlock(rowIdx, blk.id, { fontSizePt: Number(e.target.value) })}
                                          style={{ width: '46px', height: '24px', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '0 4px' }}
                                        />
                                      </label>
                                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                        Text:
                                        <input type="color" value={blk.textColor || '#0f172a'} onChange={(e) => updateBlock(rowIdx, blk.id, { textColor: e.target.value })} />
                                      </label>
                                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                        Bg:
                                        <input type="color" value={blk.bgColor || '#f8fafc'} onChange={(e) => updateBlock(rowIdx, blk.id, { bgColor: e.target.value })} />
                                      </label>
                                    </div>
                                  </div>
                                )}

                                {blk.type === 'items_table' && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                                      <div>
                                        <span style={{ display: 'block', color: '#64748b', fontSize: '10.5px' }}>Grouping</span>
                                        <select
                                          value={blk.grouping || 'floor_area'}
                                          onChange={(e) => updateBlock(rowIdx, blk.id, { grouping: e.target.value })}
                                          style={{ width: '100%', height: '26px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '11px' }}
                                        >
                                          <option value="floor_area">Floor → Area Summary</option>
                                          <option value="floor_items">Floor → Line Items</option>
                                          <option value="flat">Flat Line Items</option>
                                        </select>
                                      </div>
                                      <div>
                                        <span style={{ display: 'block', color: '#64748b', fontSize: '10.5px' }}>Borders</span>
                                        <select
                                          value={blk.borderStyle || 'grid'}
                                          onChange={(e) => updateBlock(rowIdx, blk.id, { borderStyle: e.target.value })}
                                          style={{ width: '100%', height: '26px', border: '1px solid #cbd5e1', borderRadius: '4px', fontSize: '11px' }}
                                        >
                                          <option value="grid">Full Grid</option>
                                          <option value="horizontal">Horizontal Lines</option>
                                          <option value="minimal">Minimal</option>
                                        </select>
                                      </div>
                                    </div>

                                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                        Header Bg:
                                        <input
                                          type="color"
                                          value={blk.headerBg || '#0f172a'}
                                          onChange={(e) => updateBlock(rowIdx, blk.id, { headerBg: e.target.value })}
                                        />
                                      </label>
                                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                        Header Text:
                                        <input
                                          type="color"
                                          value={blk.headerText || '#ffffff'}
                                          onChange={(e) => updateBlock(rowIdx, blk.id, { headerText: e.target.value })}
                                        />
                                      </label>
                                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                        <input
                                          type="checkbox"
                                          checked={!!blk.zebra}
                                          onChange={(e) => updateBlock(rowIdx, blk.id, { zebra: e.target.checked })}
                                        />
                                        Zebra Rows
                                      </label>
                                    </div>

                                    {/* Table Columns Designer */}
                                    <div style={{ background: '#f8fafc', padding: '6px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                      <div style={{ fontWeight: 700, fontSize: '11px', marginBottom: '5px', color: '#0f172a' }}>
                                        Table Columns (Header, Width %, Alignment)
                                      </div>
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                        {(blk.columns || []).map((col, ci) => (
                                          <div key={`${col.key}-${ci}`} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <input
                                              value={col.label}
                                              onChange={(e) => {
                                                const nextCols = [...(blk.columns || [])];
                                                nextCols[ci] = { ...col, label: e.target.value };
                                                updateBlock(rowIdx, blk.id, { columns: nextCols });
                                              }}
                                              style={{ flex: 1, height: '24px', fontSize: '11px', padding: '0 5px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                                            />
                                            <input
                                              type="number"
                                              min="5"
                                              max="90"
                                              value={col.widthPct ?? 20}
                                              onChange={(e) => {
                                                const nextCols = [...(blk.columns || [])];
                                                nextCols[ci] = { ...col, widthPct: Number(e.target.value) };
                                                updateBlock(rowIdx, blk.id, { columns: nextCols });
                                              }}
                                              style={{ width: '44px', height: '24px', fontSize: '11px', padding: '0 4px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                                              title="Width %"
                                            />
                                            <select
                                              value={col.align || 'left'}
                                              onChange={(e) => {
                                                const nextCols = [...(blk.columns || [])];
                                                nextCols[ci] = { ...col, align: e.target.value };
                                                updateBlock(rowIdx, blk.id, { columns: nextCols });
                                              }}
                                              style={{ height: '24px', fontSize: '11px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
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
                                                updateBlock(rowIdx, blk.id, { columns: nextCols });
                                              }}
                                              style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '2px' }}
                                            >
                                              <ArrowUp size={11} />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const nextCols = (blk.columns || []).filter((_, i) => i !== ci);
                                                updateBlock(rowIdx, blk.id, { columns: nextCols });
                                              }}
                                              style={{ border: 'none', background: 'none', color: '#dc2626', cursor: 'pointer', padding: '2px' }}
                                            >
                                              <Trash2 size={11} />
                                            </button>
                                          </div>
                                        ))}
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
                                            const meta = AVAILABLE_COLUMNS.find((a) => a.key === k) || { key: k, label: k };
                                            const nextCols = [...(blk.columns || []), { key: meta.key, label: meta.label, widthPct: 15, align: 'left' }];
                                            updateBlock(rowIdx, blk.id, { columns: nextCols });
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

                      {/* Add Block to this Column */}
                      <div style={{ display: 'flex', gap: '4px', marginTop: 'auto' }}>
                        <select
                          value={selectedAddType}
                          onChange={(e) => setAddBlockTypeByRow((p) => ({ ...p, [addKey]: e.target.value }))}
                          style={{ flex: 1, height: '24px', fontSize: '10.5px', border: '1px solid #cbd5e1', borderRadius: '4px', background: '#ffffff' }}
                        >
                          {Object.entries(BLOCK_LABELS).map(([k, lbl]) => (
                            <option key={k} value={k}>{lbl}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => addBlockToRow(rowIdx, colIdx, selectedAddType)}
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

      {/* Add Row Palette */}
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', paddingTop: '4px' }}>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => addNewRow(1, 'custom_text')}>
          <Plus size={12} /> 1-Col Section
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => addNewRow(2, null)}>
          <Columns2 size={12} /> 2-Col Split Row
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => addNewRow(3, null)}>
          <Columns3 size={12} /> 3-Col Row
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => addNewRow(1, 'page_break')}>
          <Plus size={12} /> Page Break
        </button>
      </div>
    </div>
  );
}
