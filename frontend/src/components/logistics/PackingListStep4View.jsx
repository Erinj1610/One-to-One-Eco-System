import React from 'react';
import { Box, Check, Split, Tag } from 'lucide-react';

export default function PackingListStep4View({
  boxSummaryCounts, customAreaOrder, handleAddBox, handleAssignSelectedToActiveBox, handleFinalizeBoxing, handleSplitBoxRow, isSaving, plActiveBox, plAvailableBoxes, plSelectedRowKeys, savePackingListToBackend, setCurrentStep, setPlActiveBox, setPlAvailableBoxes, setPlRows, setPlSelectedRowKeys, setShowOuterBoxLabelModal, visiblePlRows,
}) {
  return (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
            {/* Top Toolbar: Box Management & Buckets */}
            <div style={{ padding: '12px 18px', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              {/* Left: Active Box Selector */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-secondary)', padding: '5px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                <Box size={15} style={{ color: 'var(--text-info)' }} />
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>Active Box:</span>
                <select
                  className="form-control"
                  style={{ height: '28px', fontSize: '12px', fontWeight: 700, width: '110px', padding: '2px 6px' }}
                  value={plActiveBox}
                  onChange={e => setPlActiveBox(e.target.value)}
                >
                  {plAvailableBoxes.map(b => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  style={{ border: '1px solid var(--border)', fontSize: '11px', padding: '3px 8px' }}
                  onClick={handleAddBox}
                >
                  + Add Box
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-xs"
                  style={{ fontSize: '11.5px', fontWeight: 700, padding: '3px 10px' }}
                  onClick={handleAssignSelectedToActiveBox}
                >
                  Assign Checked to {plActiveBox}
                </button>
              </div>

              {/* Center: Live Box Counts */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                {plAvailableBoxes.map(b => (
                  <span
                    key={b}
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: '4px',
                      background: plActiveBox === b ? 'rgba(59, 130, 246, 0.15)' : 'var(--bg-secondary)',
                      color: plActiveBox === b ? 'var(--text-info)' : 'var(--text-secondary)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    {b}: <strong>{boxSummaryCounts[b] || 0} pcs</strong>
                  </span>
                ))}
              </div>

              {/* Right: Print Outer Box Carton Labels Button */}
              <div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ border: '1px solid rgba(59, 130, 246, 0.4)', background: 'rgba(59, 130, 246, 0.08)', color: 'var(--text-info)', fontSize: '12px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}
                  onClick={() => setShowOuterBoxLabelModal(true)}
                  title="Print outer box manifest labels with QR/Barcode and list of fittings inside"
                >
                  <Tag size={14} /> Print Outer Box Carton Labels
                </button>
              </div>
            </div>

            {/* Boxing Items Table */}
            <div style={{ flex: 1, overflowY: 'auto', background: 'var(--bg-primary)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--bg-primary)', boxShadow: '0 1px 0 var(--border)' }}>
                  <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)', fontWeight: 650 }}>
                    <th style={{ padding: '9px 8px', width: '32px', textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        onChange={e => {
                          const checked = e.target.checked;
                          const next = {};
                          visiblePlRows.forEach(r => { next[r.rowKey] = checked; });
                          setPlSelectedRowKeys(next);
                        }}
                      />
                    </th>
                    <th style={{ padding: '9px 10px', minWidth: '115px' }}>One to One Code</th>
                    <th style={{ padding: '9px 8px', width: '90px', textAlign: 'center' }}>Plan Code</th>
                    <th style={{ padding: '9px 10px', minWidth: '115px' }}>Supplier / SKU</th>
                    <th style={{ padding: '9px 10px' }}>Description & Spec</th>
                    <th style={{ padding: '9px 10px', minWidth: '130px' }}>Area / Room</th>
                    <th style={{ padding: '9px 8px', width: '70px', textAlign: 'center' }}>Packed</th>
                    <th style={{ padding: '9px 10px', width: '140px', color: '#a855f7', fontWeight: 800 }}>Assigned Box #</th>
                    <th style={{ padding: '9px 8px', textAlign: 'right', width: '110px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visiblePlRows.filter(r => Number(r.qty_packed) > 0).map((row, rowIdx, boxedRows) => {
                    const isChecked = !!plSelectedRowKeys[row.rowKey];
                    const currentAreaName = (row.area || 'General / Unspecified').trim();
                    const prevRow = rowIdx > 0 ? boxedRows[rowIdx - 1] : null;
                    const prevAreaName = prevRow ? (prevRow.area || 'General / Unspecified').trim() : null;
                    const isNewArea = rowIdx === 0 || currentAreaName !== prevAreaName;
                    const areaIdx = customAreaOrder.indexOf(currentAreaName);
                    const displayRoomNum = areaIdx >= 0 ? areaIdx + 1 : (rowIdx + 1);

                    return (
                      <React.Fragment key={row.rowKey}>
                        {isNewArea && (
                          <tr style={{ background: 'var(--bg-secondary)', borderTop: '2px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
                            <td colSpan={9} style={{ padding: '6px 12px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px', background: 'var(--text-info)', color: '#fff' }}>
                                  ROOM #{displayRoomNum}
                                </span>
                                <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)', textTransform: 'uppercase' }}>
                                  {currentAreaName}
                                </span>
                              </div>
                            </td>
                          </tr>
                        )}
                        <tr
                          style={{
                            borderBottom: '1px solid var(--border)',
                            background: isChecked ? 'rgba(59, 130, 246, 0.04)' : 'transparent',
                          }}
                        >
                        <td style={{ padding: '8px', textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={e => {
                              const checked = e.target.checked;
                              setPlSelectedRowKeys(prev => ({ ...prev, [row.rowKey]: checked }));
                            }}
                          />
                        </td>
                        <td style={{ padding: '8px 10px', fontWeight: 700, fontFamily: 'monospace', fontSize: '12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {row.is_accessory && (
                              <span style={{ color: '#a855f7', fontWeight: 800, fontSize: '13px' }}>↳</span>
                            )}
                            <span>{row.one_one_code || '—'}</span>
                          </div>
                        </td>
                        <td style={{ padding: '8px', textAlign: 'center' }}>
                          {row.plan_code ? (
                            <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 800, fontFamily: 'monospace', background: 'rgba(59, 130, 246, 0.12)', color: 'var(--text-info)', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                              {row.plan_code}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-tertiary)', fontSize: '11px' }}>—</span>
                          )}
                        </td>
                        <td style={{ padding: '8px 10px', fontFamily: 'monospace', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                          {row.supplier_code || '—'}
                        </td>
                        <td style={{ padding: '8px 10px' }}>
                          <div style={{ fontWeight: row.is_accessory ? 500 : 650, color: row.is_accessory ? '#a855f7' : 'var(--text-primary)' }}>
                            {row.description}
                          </div>
                        </td>
                        <td style={{ padding: '8px 10px', fontWeight: 600 }}>
                          {row.area || 'General / Unspecified'}
                        </td>
                        <td style={{ padding: '8px', textAlign: 'center', fontWeight: 800, fontSize: '12.5px', color: 'var(--text-info)' }}>
                          {row.qty_packed}
                        </td>
                        <td style={{ padding: '8px 10px' }}>
                          <select
                            className="form-control"
                            style={{ height: '30px', fontSize: '12px', fontWeight: 700, width: '130px', borderColor: '#a855f7', background: 'var(--bg-secondary)' }}
                            value={row.box_number || 'Box 1'}
                            onChange={e => {
                              const val = e.target.value;
                              if (val === '__ADD_NEW__') {
                                const newBox = prompt('Enter new Box / Carton name (e.g. Box 4, Pallet A):');
                                if (newBox && newBox.trim()) {
                                  const trimmed = newBox.trim();
                                  if (!plAvailableBoxes.includes(trimmed)) {
                                    setPlAvailableBoxes(prev => [...prev, trimmed]);
                                  }
                                  setPlRows(prev => prev.map(r => (r.rowKey === row.rowKey ? { ...r, box_number: trimmed } : r)));
                                }
                              } else {
                                setPlRows(prev => prev.map(r => (r.rowKey === row.rowKey ? { ...r, box_number: val } : r)));
                              }
                            }}
                          >
                            {plAvailableBoxes.map(b => (
                              <option key={b} value={b}>{b}</option>
                            ))}
                            {row.box_number && !plAvailableBoxes.includes(row.box_number) && (
                              <option value={row.box_number}>{row.box_number}</option>
                            )}
                            <option value="__ADD_NEW__">+ New Box...</option>
                          </select>
                        </td>
                        <td style={{ padding: '8px', textAlign: 'right' }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            style={{ border: '1px solid var(--border)', fontSize: '10.5px', padding: '2px 6px', color: 'var(--text-info)' }}
                            title="Split quantity into another box"
                            onClick={() => handleSplitBoxRow(row)}
                          >
                            <Split size={11} /> Split Box
                          </button>
                        </td>
                      </tr>
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Step 4 Footer: Save & Finalize */}
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setCurrentStep(3)}
                style={{ border: '1px solid var(--border)', fontSize: '12px' }}
              >
                ← Back to Step 3: Labels
              </button>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => savePackingListToBackend('Boxed')}
                  disabled={isSaving}
                  style={{ border: '1px solid var(--border)', fontSize: '12px' }}
                >
                  {isSaving ? 'Saving...' : 'Save Box Assignments'}
                </button>

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ fontWeight: 800, fontSize: '13px', background: '#10b981', borderColor: '#059669', color: '#ffffff', display: 'flex', alignItems: 'center', gap: '6px' }}
                  onClick={handleFinalizeBoxing}
                  disabled={isSaving}
                >
                  <Check size={16} /> Finalize Packing List (Mark 100% Boxed) ✓
                </button>
              </div>
            </div>
          </div>
  );
}
