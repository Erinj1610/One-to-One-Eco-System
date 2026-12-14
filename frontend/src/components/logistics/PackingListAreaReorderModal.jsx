import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, X } from 'lucide-react';

export default function PackingListAreaReorderModal({
  customAreaOrder, handleMoveArea, handleResetAreaOrderToBoq, handleSortAreasAlpha, plRows, plUniqueAreas, setShowAreaReorderModal,
}) {
  return (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 1350,
              background: 'rgba(0,0,0,0.7)',
              backdropFilter: 'blur(3px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
            onClick={() => setShowAreaReorderModal(false)}
          >
            <div
              style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border)',
                borderRadius: '12px',
                width: '560px',
                maxHeight: '85vh',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                boxShadow: '0 25px 50px rgba(0,0,0,0.6)',
              }}
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ArrowUpDown size={16} style={{ color: 'var(--text-info)' }} />
                    Arrange Area & Room Route Sequence
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Set the physical walking order for warehouse pickers and A4 printouts (Room #1 is picked first).
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => setShowAreaReorderModal(false)}
                >
                  <X size={16} />
                </button>
              </div>

              {/* Presets Toolbar */}
              <div style={{ padding: '8px 16px', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>Presets:</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  style={{ border: '1px solid var(--border)', fontSize: '11px' }}
                  onClick={handleResetAreaOrderToBoq}
                  title="Reset to the original order from the Quotation BOQ"
                >
                  Natural BOQ Order
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  style={{ border: '1px solid var(--border)', fontSize: '11px' }}
                  onClick={() => handleSortAreasAlpha(false)}
                  title="Sort Alphabetically A to Z"
                >
                  Alphabetical (A → Z)
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  style={{ border: '1px solid var(--border)', fontSize: '11px' }}
                  onClick={() => handleSortAreasAlpha(true)}
                  title="Sort Alphabetically Z to A"
                >
                  Alphabetical (Z → A)
                </button>
              </div>

              {/* Area List */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {(customAreaOrder.length > 0 ? customAreaOrder : plUniqueAreas).map((areaName, idx, arr) => {
                  const itemCount = plRows.filter(r => (r.area || 'General / Unspecified').trim() === areaName).length;
                  return (
                    <div
                      key={areaName}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        background: 'var(--bg-primary)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 800, padding: '2px 7px', borderRadius: '4px', background: 'rgba(59, 130, 246, 0.15)', color: 'var(--text-info)', border: '1px solid rgba(59, 130, 246, 0.3)', width: '28px', textAlign: 'center' }}>
                          #{idx + 1}
                        </span>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '12.5px', color: 'var(--text-primary)' }}>
                            {areaName}
                          </div>
                          <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                            {itemCount} line items in this room
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveArea(areaName, 'top')}
                          className="btn btn-ghost btn-xs"
                          style={{ padding: '3px 6px', fontSize: '10px', opacity: idx === 0 ? 0.3 : 1, cursor: idx === 0 ? 'not-allowed' : 'pointer', border: '1px solid var(--border)' }}
                          title="Move directly to Top (#1)"
                        >
                          Top
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveArea(areaName, 'up')}
                          className="btn btn-ghost btn-xs"
                          style={{ padding: '3px 7px', opacity: idx === 0 ? 0.3 : 1, cursor: idx === 0 ? 'not-allowed' : 'pointer', border: '1px solid var(--border)' }}
                          title="Move Up 1 step"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === arr.length - 1}
                          onClick={() => handleMoveArea(areaName, 'down')}
                          className="btn btn-ghost btn-xs"
                          style={{ padding: '3px 7px', opacity: idx === arr.length - 1 ? 0.3 : 1, cursor: idx === arr.length - 1 ? 'not-allowed' : 'pointer', border: '1px solid var(--border)' }}
                          title="Move Down 1 step"
                        >
                          <ArrowDown size={12} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === arr.length - 1}
                          onClick={() => handleMoveArea(areaName, 'bottom')}
                          className="btn btn-ghost btn-xs"
                          style={{ padding: '3px 6px', fontSize: '10px', opacity: idx === arr.length - 1 ? 0.3 : 1, cursor: idx === arr.length - 1 ? 'not-allowed' : 'pointer', border: '1px solid var(--border)' }}
                          title="Move directly to Bottom"
                        >
                          Bottom
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Footer */}
              <div style={{ padding: '12px 18px', borderTop: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ fontWeight: 700 }}
                  onClick={() => setShowAreaReorderModal(false)}
                >
                  Apply & Done ✓
                </button>
              </div>
            </div>
          </div>
  );
}
