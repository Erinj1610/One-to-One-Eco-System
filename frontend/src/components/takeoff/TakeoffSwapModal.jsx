import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

export default function TakeoffSwapModal({
  handleConfirmSwapAndOpenPicker, setTakeoffSwapModalOpen, setTakeoffSwapNewArea, setTakeoffSwapNewTag, setTakeoffSwapQty, setTakeoffSwapReason, setTakeoffSwapScope, takeoffSwapNewArea, takeoffSwapNewTag, takeoffSwapQty, takeoffSwapReason, takeoffSwapScope, takeoffSwapTarget,
}) {
  return (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.65)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '20px'
        }}>
          <div style={{
            background: 'var(--bg-primary)',
            border: '1px solid var(--border)',
            borderRadius: '10px',
            width: '100%',
            maxWidth: '520px',
            boxShadow: '0 12px 36px rgba(0,0,0,0.3)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}>
            {/* MODAL HEADER */}
            <div style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'var(--bg-secondary)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <RotateCcw size={16} color="#f59e0b" />
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Swap Fitting Variation &bull; Tag <span style={{ fontFamily: 'monospace', color: 'var(--text-info)' }}>{takeoffSwapTarget.tag}</span>
                </h3>
              </div>
              <button 
                type="button"
                className="btn btn-ghost btn-sm" 
                style={{ padding: '4px' }} 
                onClick={() => setTakeoffSwapModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            {/* MODAL BODY */}
            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ background: 'var(--bg-secondary)', padding: '12px 14px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '12px' }}>
                <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '10.5px', textTransform: 'uppercase', fontWeight: 700 }}>Current Fitting</span>
                <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>
                  {takeoffSwapTarget.currentProduct?.sku || takeoffSwapTarget.currentProduct?.name || 'Unmapped Specification'}
                </strong>
                {takeoffSwapTarget.currentProduct?.retail_price && (
                  <span style={{ marginLeft: '8px', color: 'var(--text-info)', fontWeight: 600 }}>
                    (R {formatNum2(Number(takeoffSwapTarget.currentProduct.retail_price))} ea)
                  </span>
                )}
              </div>

              {/* SCOPE SELECTION (Row vs All) */}
              {takeoffSwapTarget.mode === 'row' && (
                <div>
                  <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
                    Replacement Scope
                  </label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '6px',
                      border: '1px solid',
                      borderColor: takeoffSwapScope === 'ALL' ? '#f59e0b' : 'var(--border)',
                      background: takeoffSwapScope === 'ALL' ? 'rgba(245, 158, 11, 0.08)' : 'var(--bg-primary)',
                      cursor: 'pointer'
                    }}>
                      <input 
                        type="radio" 
                        name="swapScope" 
                        checked={takeoffSwapScope === 'ALL'} 
                        onChange={() => setTakeoffSwapScope('ALL')} 
                        style={{ accentColor: '#f59e0b' }}
                      />
                      <div>
                        <strong style={{ fontSize: '12.5px', color: 'var(--text-primary)' }}>
                          Replace for ALL rows using tag {takeoffSwapTarget.tag}
                        </strong>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                          Applies the replacement fitting across all {takeoffSwapTarget.matchingRowCount} occurrences in the project.
                        </div>
                      </div>
                    </label>

                    <label style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '6px',
                      border: '1px solid',
                      borderColor: takeoffSwapScope === 'ROW_ONLY' ? '#f59e0b' : 'var(--border)',
                      background: takeoffSwapScope === 'ROW_ONLY' ? 'rgba(245, 158, 11, 0.08)' : 'var(--bg-primary)',
                      cursor: 'pointer'
                    }}>
                      <input 
                        type="radio" 
                        name="swapScope" 
                        checked={takeoffSwapScope === 'ROW_ONLY'} 
                        onChange={() => setTakeoffSwapScope('ROW_ONLY')} 
                        style={{ accentColor: '#f59e0b' }}
                      />
                      <div>
                        <strong style={{ fontSize: '12.5px', color: 'var(--text-primary)' }}>
                          3-Row Minus / Plus Swap for THIS ROW ({takeoffSwapTarget.row?.area || 'Selected Room'})
                        </strong>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                          Keeps the original row, inserts a Minus (-qty) credit row and a Plus (+qty) replacement row with your exact Plan Code &amp; Target Area.
                        </div>
                      </div>
                    </label>
                  </div>

                  {takeoffSwapScope === 'ROW_ONLY' && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginTop: '10px', padding: '10px', background: 'var(--bg-secondary)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                      <div>
                        <label style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-danger)', display: 'block', marginBottom: '3px' }}>
                          Swap Qty (Max {Number(takeoffSwapTarget.row?.qty) || 1})
                        </label>
                        <input
                          type="number"
                          min="1"
                          max={Math.max(1, Number(takeoffSwapTarget.row?.qty) || 1)}
                          className="form-control"
                          style={{ height: '30px', fontSize: '12px', fontWeight: 700 }}
                          value={takeoffSwapQty}
                          onChange={e => setTakeoffSwapQty(Math.min(Math.max(1, parseInt(e.target.value, 10) || 1), Math.max(1, Number(takeoffSwapTarget.row?.qty) || 1)))}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: '3px' }}>
                          Exact New Plan Code
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          style={{ height: '30px', fontSize: '12px', fontFamily: 'monospace', fontWeight: 700 }}
                          placeholder="e.g. A4 (or blank)"
                          value={takeoffSwapNewTag}
                          onChange={e => setTakeoffSwapNewTag(e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: '3px' }}>
                          New Room / Area
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          style={{ height: '30px', fontSize: '12px' }}
                          placeholder={`Keep ${takeoffSwapTarget.row?.area || 'same'}`}
                          value={takeoffSwapNewArea}
                          onChange={e => setTakeoffSwapNewArea(e.target.value)}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* REASON FOR VARIATION */}
              <div>
                <label style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                  Reason for Variation / Instruction <span style={{ color: 'var(--text-danger)' }}>*</span>
                </label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={takeoffSwapReason}
                  onChange={e => setTakeoffSwapReason(e.target.value)}
                  placeholder="e.g. Client requested 2700K warm white pendant on-site during architect walkthrough"
                  style={{ width: '100%', fontSize: '12.5px', padding: '8px 10px', resize: 'vertical' }}
                  required
                />
                <span style={{ fontSize: '10.5px', color: 'var(--text-tertiary)', marginTop: '4px', display: 'block' }}>
                  This reason will be recorded on the official Client Revision & Variation Audit Schedule.
                </span>
              </div>
            </div>

            {/* MODAL FOOTER */}
            <div style={{
              padding: '14px 20px',
              borderTop: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '10px',
              background: 'var(--bg-secondary)'
            }}>
              <button 
                type="button" 
                className="btn btn-ghost btn-sm" 
                onClick={() => setTakeoffSwapModalOpen(false)}
              >
                Cancel
              </button>
              <button 
                type="button" 
                className="btn btn-warning btn-sm" 
                onClick={handleConfirmSwapAndOpenPicker}
                style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                Proceed to Catalogue &rarr;
              </button>
            </div>
          </div>
        </div>
  );
}
