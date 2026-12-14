import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Filter, Printer } from 'lucide-react';

export default function PackingListStep2View({
  customAreaOrder, handleMoveArea, handlePackAllRemaining, handlePackRoom, handlePrintWarehouseWorksheet, handleStep2SaveAndProceed, handleToggleRoom, handleZeroAll, handleZeroRoom, isSaving, plFilterArea, plFilterFloor, plOrderKey, plRows, plUniqueAreas, plUniqueFloors, savePackingListToBackend, setCurrentStep, setPlFilterArea, setPlFilterFloor, setPlRows, setShowAreaReorderModal, visiblePlRows,
}) {
  return (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
            {/* Top Toolbar */}
            <div style={{ padding: '12px 18px', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                {/* Floor Filter (if floors exist) */}
                {plUniqueFloors.length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                      Floor:
                    </span>
                    <select
                      className="form-control"
                      style={{ height: '30px', fontSize: '12px', fontWeight: 650, width: '130px', background: 'var(--bg-secondary)' }}
                      value={plFilterFloor}
                      onChange={e => setPlFilterFloor(e.target.value)}
                    >
                      <option value="ALL">All Floors</option>
                      {plUniqueFloors.map(f => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Filter by Area */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Filter size={12} style={{ color: 'var(--text-info)' }} /> Area:
                  </span>
                  <select
                    className="form-control"
                    style={{ height: '30px', fontSize: '12px', fontWeight: 650, width: '180px', background: 'var(--bg-secondary)' }}
                    value={plFilterArea}
                    onChange={e => setPlFilterArea(e.target.value)}
                  >
                    <option value="ALL">All Rooms ({plRows.length} items)</option>
                    {plUniqueAreas.map(a => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    style={{ border: '1px solid rgba(59, 130, 246, 0.4)', background: 'rgba(59, 130, 246, 0.08)', color: 'var(--text-info)', fontSize: '11.5px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px', padding: '4px 8px', height: '30px' }}
                    onClick={() => setShowAreaReorderModal(true)}
                    title="Control and arrange the walking sequence of areas and rooms"
                  >
                    <ArrowUpDown size={12} /> Sequence ({customAreaOrder.length || plUniqueAreas.length})
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    style={{ border: '1px solid var(--border)', fontSize: '11px', padding: '4px 8px' }}
                    onClick={handlePackAllRemaining}
                    title="Pack remaining balance for all visible lines"
                  >
                    Pack All Remaining
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    style={{ border: '1px solid var(--border)', fontSize: '11px', padding: '4px 8px' }}
                    onClick={handleZeroAll}
                    title="Zero out packed quantities for all lines"
                  >
                    Zero All
                  </button>
                </div>

                {/* Live Count Pill */}
                {(() => {
                  const packedUnits = visiblePlRows.reduce((sum, r) => sum + Number(r.qty_packed || 0), 0);
                  const remUnits = visiblePlRows.reduce((sum, r) => sum + Number(r.remaining_to_pack || 0), 0);
                  return (
                    <span style={{ fontSize: '11.5px', color: 'var(--text-info)', background: 'rgba(59, 130, 246, 0.09)', padding: '3px 8px', borderRadius: '4px', border: '1px solid rgba(59, 130, 246, 0.25)', fontWeight: 650 }}>
                      Selected: <strong>{packedUnits}</strong> of {remUnits} pcs remaining
                    </span>
                  );
                })()}
              </div>

              {/* Print Pick Sheet Button */}
              <div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 650 }}
                  onClick={handlePrintWarehouseWorksheet}
                  title="Print official A4 clipboard pick sheet for warehouse packers"
                >
                  <Printer size={14} /> Print Warehouse Pick Sheet
                </button>
              </div>
            </div>

            {/* Room Pick Sheet Table */}
            <div style={{ flex: 1, overflowY: 'auto', background: 'var(--bg-primary)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--bg-primary)', boxShadow: '0 1px 0 var(--border)' }}>
                  <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)', fontWeight: 650 }}>
                    <th style={{ padding: '9px 10px', width: '45px', textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={visiblePlRows.length > 0 && visiblePlRows.every(r => Number(r.qty_packed || 0) > 0)}
                        ref={el => {
                          if (el) {
                            const some = visiblePlRows.some(r => Number(r.qty_packed || 0) > 0);
                            const all = visiblePlRows.length > 0 && visiblePlRows.every(r => Number(r.qty_packed || 0) > 0);
                            el.indeterminate = some && !all;
                          }
                        }}
                        onChange={e => {
                          if (e.target.checked) handlePackAllRemaining();
                          else handleZeroAll();
                        }}
                        style={{ cursor: 'pointer', width: '15px', height: '15px' }}
                        title="Toggle all items in view"
                      />
                    </th>
                    <th style={{ padding: '9px 8px', width: '85px', textAlign: 'center' }}>Plan Code</th>
                    <th style={{ padding: '9px 10px', minWidth: '110px' }}>One to One Code</th>
                    <th style={{ padding: '9px 10px', minWidth: '110px' }}>Supplier / SKU</th>
                    <th style={{ padding: '9px 10px', minWidth: '240px' }}>Description & Spec</th>
                    <th style={{ padding: '9px 10px', minWidth: '120px' }}>Area / Room</th>
                    <th style={{ padding: '9px 6px', width: '50px', textAlign: 'center' }} title="Quotation Total Order Quantity">Ord</th>
                    <th style={{ padding: '9px 6px', width: '50px', textAlign: 'center' }} title="Quantity Already Packed in Other Packing Lists">Prev</th>
                    <th style={{ padding: '9px 6px', width: '55px', textAlign: 'center' }} title="Remaining Quantity Unpacked in Order">Rem</th>
                    <th style={{ padding: '9px 8px', width: '75px', textAlign: 'center' }} title="Quantity Packed in THIS Packing List">Packed</th>
                    <th style={{ padding: '9px 6px', width: '50px', textAlign: 'center' }} title="Backorder Left After This Packing List">B/O</th>
                  </tr>
                </thead>
                <tbody>
                  {visiblePlRows.length === 0 ? (
                    <tr>
                      <td colSpan={11} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
                        No items found for area "{plFilterArea}".
                      </td>
                    </tr>
                  ) : (
                    visiblePlRows.map((row, rowIdx) => {
                      const backorder = Math.max(0, Number(row.remaining_to_pack || 0) - Number(row.qty_packed || 0));
                      const currentAreaName = (row.area || 'General / Unspecified').trim();
                      const prevRow = rowIdx > 0 ? visiblePlRows[rowIdx - 1] : null;
                      const prevAreaName = prevRow ? (prevRow.area || 'General / Unspecified').trim() : null;
                      const isNewArea = rowIdx === 0 || currentAreaName !== prevAreaName;
                      
                      const areaIdx = customAreaOrder.indexOf(currentAreaName);
                      const displayRoomNum = areaIdx >= 0 ? areaIdx + 1 : (rowIdx + 1);
                      const totalAreas = customAreaOrder.length || plUniqueAreas.length;

                      const roomRows = visiblePlRows.filter(r => (r.area || 'General / Unspecified').trim() === currentAreaName);
                      const roomPackedCount = roomRows.reduce((sum, r) => sum + Number(r.qty_packed || 0), 0);
                      const roomRemCount = roomRows.reduce((sum, r) => sum + Number(r.remaining_to_pack || 0), 0);
                      const isRoomAllPacked = roomRows.length > 0 && roomRows.every(r => Number(r.qty_packed || 0) > 0);
                      const isRoomPartiallyPacked = roomRows.some(r => Number(r.qty_packed || 0) > 0) && !isRoomAllPacked;

                      return (
                        <React.Fragment key={row.rowKey}>
                          {isNewArea && (
                            <tr style={{ background: 'var(--bg-secondary)', borderTop: '2px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
                              <td colSpan={11} style={{ padding: '8px 12px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <input
                                      type="checkbox"
                                      checked={roomRemCount > 0 ? isRoomAllPacked : true}
                                      disabled={roomRemCount === 0}
                                      ref={el => { if (el) el.indeterminate = roomRemCount > 0 && isRoomPartiallyPacked; }}
                                      onChange={() => handleToggleRoom(currentAreaName)}
                                      style={{ cursor: roomRemCount === 0 ? 'not-allowed' : 'pointer', width: '16px', height: '16px' }}
                                      title={roomRemCount === 0 ? `All items in ${currentAreaName} were already packed in previous packing lists` : `Toggle all items in ${currentAreaName}`}
                                    />
                                    <span style={{ fontSize: '10.5px', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', background: 'var(--text-info)', color: '#fff', letterSpacing: '0.5px' }}>
                                      ROOM #{displayRoomNum}
                                    </span>
                                    <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', textTransform: 'uppercase' }}>
                                      {currentAreaName}
                                    </span>
                                    {roomRemCount === 0 ? (
                                      <span style={{ fontSize: '10.5px', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', background: 'rgba(16, 185, 129, 0.12)', color: 'var(--text-success)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                                        ✓ 100% Fulfilled in Prior Packing List ({roomRows.length} items • 0 pcs remaining)
                                      </span>
                                    ) : (
                                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                        ({roomRows.length} items • <strong style={{ color: 'var(--text-primary)' }}>{roomPackedCount} of {roomRemCount} pcs selected</strong>)
                                      </span>
                                    )}
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <button
                                      type="button"
                                      onClick={() => handlePackRoom(currentAreaName)}
                                      disabled={roomRemCount === 0}
                                      className="btn btn-ghost btn-xs"
                                      style={{ padding: '3px 8px', fontSize: '11px', border: '1px solid var(--border)', background: 'var(--bg-primary)', opacity: roomRemCount === 0 ? 0.5 : 1, cursor: roomRemCount === 0 ? 'not-allowed' : 'pointer' }}
                                      title={roomRemCount === 0 ? "All items in this room were already packed in previous packing lists" : "Pack remaining balance for this room"}
                                    >
                                      {roomRemCount === 0 ? 'Fully Packed' : `Pack Room (${roomRemCount})`}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleZeroRoom(currentAreaName)}
                                      className="btn btn-ghost btn-xs"
                                      style={{ padding: '3px 8px', fontSize: '11px', border: '1px solid var(--border)', background: 'var(--bg-primary)' }}
                                      title="Zero out this room"
                                    >
                                      Zero Room
                                    </button>
                                    <button
                                      type="button"
                                      disabled={areaIdx <= 0}
                                      onClick={() => handleMoveArea(currentAreaName, 'up')}
                                      className="btn btn-ghost btn-xs"
                                      style={{ padding: '3px 8px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px', border: '1px solid var(--border)', opacity: areaIdx <= 0 ? 0.35 : 1, cursor: areaIdx <= 0 ? 'not-allowed' : 'pointer', background: 'var(--bg-primary)' }}
                                      title="Move this room UP in the walking sequence"
                                    >
                                      <ArrowUp size={12} />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={areaIdx >= totalAreas - 1}
                                      onClick={() => handleMoveArea(currentAreaName, 'down')}
                                      className="btn btn-ghost btn-xs"
                                      style={{ padding: '3px 8px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px', border: '1px solid var(--border)', opacity: areaIdx >= totalAreas - 1 ? 0.35 : 1, cursor: areaIdx >= totalAreas - 1 ? 'not-allowed' : 'pointer', background: 'var(--bg-primary)' }}
                                      title="Move this room DOWN in the walking sequence"
                                    >
                                      <ArrowDown size={12} />
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                          <tr
                            style={{
                              borderBottom: '1px solid var(--border)',
                              background: row.is_accessory
                                ? 'rgba(168, 85, 247, 0.04)'
                                : Number(row.qty_packed || 0) > 0
                                ? 'rgba(59, 130, 246, 0.02)'
                                : 'transparent',
                              opacity: row.remaining_to_pack <= 0 ? 0.55 : 1,
                            }}
                          >
                            {/* Checkbox */}
                            <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                              <input
                                type="checkbox"
                                checked={Number(row.qty_packed || 0) > 0}
                                disabled={row.remaining_to_pack <= 0}
                                onChange={e => {
                                  const willPack = e.target.checked;
                                  const targetVal = willPack ? (row.remaining_to_pack || row.qty_ordered || 0) : 0;
                                  setPlRows(prev => prev.map(r => r.rowKey === row.rowKey ? { ...r, qty_packed: targetVal } : r));
                                }}
                                style={{ cursor: row.remaining_to_pack <= 0 ? 'not-allowed' : 'pointer', width: '15px', height: '15px' }}
                              />
                            </td>

                            {/* Plan Code */}
                            <td style={{ padding: '8px', textAlign: 'center' }}>
                              {row.plan_code ? (
                                <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 800, fontFamily: 'monospace', background: 'rgba(59, 130, 246, 0.12)', color: 'var(--text-info)', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                                  {row.plan_code}
                                </span>
                              ) : (
                                <span style={{ color: 'var(--text-tertiary)', fontSize: '11px' }}>—</span>
                              )}
                            </td>

                            {/* One to One Code */}
                            <td style={{ padding: '8px 10px', fontWeight: 700, fontFamily: 'monospace', fontSize: '12px', color: 'var(--text-primary)' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                {row.is_accessory && (
                                  <span style={{ color: '#a855f7', fontWeight: 800, fontSize: '13px' }}>↳</span>
                                )}
                                <span>{row.one_one_code || '—'}</span>
                              </div>
                            </td>

                            {/* Supplier SKU */}
                            <td style={{ padding: '8px 10px', fontFamily: 'monospace', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                              {row.supplier_code || '—'}
                            </td>

                            {/* Description */}
                            <td style={{ padding: '8px 10px' }}>
                              <div style={{ fontWeight: row.is_accessory ? 500 : 650, color: row.is_accessory ? '#a855f7' : 'var(--text-primary)' }}>
                                {row.description}
                              </div>
                              {row.is_accessory && row.parent_fitting_code && (
                                <span style={{ fontSize: '10.5px', color: '#a855f7', opacity: 0.85 }}>
                                  ↳ Attached to {row.parent_fitting_code}
                                </span>
                              )}
                            </td>

                            {/* Area / Room */}
                            <td style={{ padding: '8px 10px', fontWeight: 600, color: 'var(--text-primary)' }}>
                              <div>{row.area || 'General / Unspecified'}</div>
                              {row.floor && <div style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>Floor: {row.floor}</div>}
                            </td>

                            {/* Ord (Quotation Total) */}
                            <td style={{ padding: '8px 6px', textAlign: 'center', fontWeight: 600, color: 'var(--text-secondary)' }}>
                              {row.qty_ordered || 0}
                            </td>

                            {/* Prev (Already Packed in other PLs) */}
                            <td style={{ padding: '8px 6px', textAlign: 'center', fontSize: '11px', color: Number(row.qty_already_packed || 0) > 0 ? 'var(--text-info)' : 'var(--text-tertiary)' }}>
                              {row.qty_already_packed || 0}
                            </td>

                            {/* Rem (Remaining Unfulfilled Balance) */}
                            <td style={{ padding: '8px 6px', textAlign: 'center', fontWeight: 700, fontSize: '12px', color: row.remaining_to_pack > 0 ? 'var(--text-primary)' : 'var(--text-success)' }}>
                              {row.remaining_to_pack !== undefined ? row.remaining_to_pack : row.qty_ordered}
                            </td>

                            {/* Packed Input */}
                            <td style={{ padding: '8px', textAlign: 'center' }}>
                              {row.remaining_to_pack <= 0 ? (
                                <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-success)', background: 'rgba(16, 185, 129, 0.1)', padding: '2px 6px', borderRadius: '4px' }}>
                                  ✓ Done
                                </span>
                              ) : (
                                <input
                                  type="number"
                                  min={0}
                                  max={Number(row.remaining_to_pack || 999)}
                                  className="form-control"
                                  style={{
                                    width: '65px',
                                    height: '28px',
                                    padding: '2px 4px',
                                    fontSize: '12px',
                                    fontWeight: 800,
                                    textAlign: 'center',
                                    borderColor: Number(row.qty_packed || 0) > 0 ? 'var(--text-info)' : 'var(--border)',
                                    background: Number(row.qty_packed || 0) > 0 ? 'rgba(59, 130, 246, 0.08)' : 'var(--bg-secondary)',
                                  }}
                                  value={row.qty_packed ?? 0}
                                  onChange={e => {
                                    const val = Math.max(0, Math.min(row.remaining_to_pack || 999, parseInt(e.target.value, 10) || 0));
                                    setPlRows(prev => prev.map(r => (r.rowKey === row.rowKey ? { ...r, qty_packed: val } : r)));
                                  }}
                                />
                              )}
                            </td>

                            {/* Backorder: remaining_to_pack - qty_packed */}
                            <td style={{ padding: '8px 6px', textAlign: 'center', fontSize: '11.5px', fontWeight: backorder > 0 ? 800 : 400, color: backorder > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)' }}>
                              {backorder}
                            </td>
                          </tr>
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Step 2 Footer */}
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setCurrentStep(1)}
                style={{ border: '1px solid var(--border)', fontSize: '12px' }}
              >
                ← Back to Step 1: Product Summary
              </button>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => savePackingListToBackend('Pick Sheet Ready')}
                  disabled={isSaving || !plOrderKey}
                  style={{ border: '1px solid var(--border)', fontSize: '12px' }}
                >
                  {isSaving ? 'Saving...' : 'Save Pick Sheet Progress'}
                </button>

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ fontWeight: 700, fontSize: '12.5px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  onClick={handleStep2SaveAndProceed}
                  disabled={isSaving || !plOrderKey}
                >
                  Save & Proceed to Step 3: Labels →
                </button>
              </div>
            </div>
          </div>
  );
}
