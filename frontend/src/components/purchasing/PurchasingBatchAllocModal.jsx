import React from 'react';
import { AlertTriangle, Check, RefreshCw, Search, Sparkles, X } from 'lucide-react';
import { createPortal } from 'react-dom';

export default function PurchasingBatchAllocModal({
  DualCurrencyValue, batchEta, batchFile, batchLineMappings, batchNotes, batchOrderId, batchProjectId, batchSearch, crossProjectBatchOrderMatches, filteredBatchProjects, handleSubmitBatchAllocation, isSavingBatchAlloc, matchSkuToOrderItem, projects, selectedDocument, selectedLineIds, setBatchEta, setBatchFile, setBatchLineMappings, setBatchModalOpen, setBatchNotes, setBatchOrderId, setBatchProjectId, setBatchSearch, targetOrderItems,
}) {
  return createPortal(
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '20px'
        }}>
          <div className="card" style={{
            width: '100%',
            maxWidth: '700px',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            padding: 0,
            borderRadius: '14px',
            overflow: 'hidden',
            background: 'var(--bg-primary, #ffffff)',
            border: '1px solid var(--border)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)'
          }}>
            
            {/* Modal Header */}
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', 
              padding: '16px 24px', 
              borderBottom: '1px solid #e2e8f0', 
              background: '#f8fafc'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: '#f1f5f9',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#2563eb'
                }}>
                  <Sparkles size={16} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.01em' }}>
                    Batch Allocate {selectedLineIds.size} Items from {selectedDocument.document_no}
                  </h3>
                  <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#64748b' }}>
                    Supplier: <strong style={{ color: '#0f172a', fontWeight: 600 }}>{selectedDocument.vendor_name}</strong> • Document: <strong style={{ color: '#0f172a', fontWeight: 600 }}>{selectedDocument.document_no}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBatchModalOpen(false)}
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

            {/* Modal Body */}
            <form onSubmit={handleSubmitBatchAllocation} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', background: 'var(--bg-primary)' }}>
              <div style={{ padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
                
                {/* Target Project & Order Selectors */}
                <div style={{ background: 'var(--bg-secondary)', border: '1.5px solid rgba(59, 130, 246, 0.3)', borderRadius: '8px', padding: '14px 16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      🎯 Destination Project & Order
                    </div>
                    <div style={{ position: 'relative', width: '230px' }}>
                      <Search size={12} style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                      <input
                        type="search"
                        placeholder="Search any order, PO#, client..."
                        value={batchSearch}
                        onChange={e => setBatchSearch(e.target.value)}
                        className="input input-xs"
                        style={{ width: '100%', paddingLeft: '24px', fontSize: '11px', height: '24px', background: 'var(--bg-primary)' }}
                      />
                      {batchSearch && (
                        <button 
                          type="button" 
                          onClick={() => setBatchSearch('')} 
                          style={{ position: 'absolute', right: '6px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '11px', color: 'var(--text-tertiary)', padding: 0 }}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Direct search matches across all company orders */}
                  {batchSearch.trim() && crossProjectBatchOrderMatches.length > 0 && (
                    <div style={{ marginBottom: '12px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '8px 10px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: '#3b82f6', marginBottom: '6px' }}>
                        Matching Orders Across Company:
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', maxHeight: '150px', overflowY: 'auto' }}>
                        {crossProjectBatchOrderMatches.map(ord => {
                          const isSelected = batchOrderId === ord.order_id;
                          return (
                            <div
                              key={ord.order_id}
                              onClick={() => {
                                setBatchProjectId(ord.project_id || ord.project_key);
                                setBatchOrderId(ord.order_id);
                              }}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '6px',
                                border: isSelected ? '1.5px solid #3b82f6' : '1px solid var(--border)',
                                background: isSelected ? 'rgba(59, 130, 246, 0.08)' : 'var(--bg-secondary)',
                                cursor: 'pointer',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center'
                              }}
                            >
                              <div>
                                <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '11.5px' }}>
                                  {ord.quote_name} ({ord.poNumber || ord.order_id})
                                </div>
                                <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                                  Project: <strong style={{ color: 'var(--text-primary)' }}>{ord.project_name}</strong> {ord.client ? `| Client: ${ord.client}` : ''}
                                </div>
                              </div>
                              <span style={{
                                background: isSelected ? '#3b82f6' : 'var(--bg-primary)',
                                color: isSelected ? '#fff' : 'var(--text-primary)',
                                border: '1px solid var(--border)',
                                padding: '2px 7px',
                                borderRadius: '5px',
                                fontSize: '10px',
                                fontWeight: 700
                              }}>
                                {isSelected ? 'Selected' : 'Select'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-primary)', marginBottom: '4px', fontWeight: 700 }}>Target Project *</label>
                      <select
                        className="form-control"
                        style={{ height: '34px', fontSize: '12px', fontWeight: 600, background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                        value={batchProjectId}
                        onChange={(e) => {
                          setBatchProjectId(e.target.value);
                          setBatchOrderId('');
                        }}
                        required
                      >
                        <option value="">-- Select Destination Project --</option>
                        {filteredBatchProjects.map(p => (
                          <option key={p.key || p.id} value={p.id ? String(p.id) : (p.key || '')}>{p.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-primary)', marginBottom: '4px', fontWeight: 700 }}>Target Order (Optional)</label>
                      <select
                        className="form-control"
                        style={{ height: '34px', fontSize: '12px', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                        value={batchOrderId}
                        onChange={(e) => setBatchOrderId(e.target.value)}
                        disabled={!batchProjectId}
                      >
                        <option value="">-- General Project Allocation --</option>
                        {(() => {
                          const proj = Object.values(projects || {}).find(p => String(p.id) === String(batchProjectId) || p.key === batchProjectId || p.name === batchProjectId);
                          let ords = proj?.orders || [];
                          if (batchSearch.trim()) {
                            const q = batchSearch.toLowerCase().trim();
                            ords = ords.filter(o => 
                              (o.quoteName || o.quote_name || '').toLowerCase().includes(q) ||
                              String(o.id || o.dbId || '').toLowerCase().includes(q)
                            );
                          }
                          return ords.map(o => (
                            <option key={o.id || o.dbId} value={o.id || o.dbId}>{o.quoteName || o.quote_name || `Order #${o.id || o.dbId}`}</option>
                          ));
                        })()}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Items Being Allocated List with Interactive Matching */}
                {(() => {
                  const selectedLines = (selectedDocument.lines || []).filter(l => selectedLineIds.has(l.id));
                  let validCount = 0;
                  let hasUnmatched = false;

                  const linesWithStatus = selectedLines.map(l => {
                    const override = batchLineMappings[l.id];
                    let status = 'unmatched';
                    let matchedItem = null;

                    if (override?.type === 'ignore') {
                      status = 'ignored';
                    } else if (override?.type === 'service') {
                      status = 'service';
                      validCount++;
                    } else if (override?.type === 'item') {
                      status = 'manual';
                      matchedItem = targetOrderItems.find(i => String(i.id) === String(override.orderItemId));
                      validCount++;
                    } else if (targetOrderItems.length > 0) {
                      const auto = matchSkuToOrderItem(l.item_code, targetOrderItems);
                      if (auto) {
                        status = 'matched';
                        matchedItem = auto;
                        validCount++;
                      } else {
                        hasUnmatched = true;
                      }
                    } else {
                      validCount++;
                    }
                    return { line: l, status, matchedItem, override };
                  });

                  const isOrderSelected = Boolean(batchOrderId && targetOrderItems.length > 0);
                  const isAllocationBlocked = isOrderSelected && validCount === 0;

                  return (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          Items to be Allocated ({selectedLineIds.size}):
                        </div>
                        {isOrderSelected && (
                          <div style={{ fontSize: '11px', color: isAllocationBlocked ? '#ef4444' : '#10b981', fontWeight: 600 }}>
                            {validCount} of {selectedLines.length} items ready to allocate
                          </div>
                        )}
                      </div>

                      {isAllocationBlocked && (
                        <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', borderRadius: '8px', padding: '10px 14px', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px', color: '#ef4444', fontSize: '11.5px' }}>
                          <AlertTriangle size={16} />
                          <span><strong>Allocation Blocked:</strong> None of the selected document items belong to this order. Please map at least one line, or select the correct destination order.</span>
                        </div>
                      )}

                      {isOrderSelected && hasUnmatched && !isAllocationBlocked && (
                        <div style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid #f59e0b', borderRadius: '8px', padding: '8px 12px', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px', color: '#d97706', fontSize: '11px' }}>
                          <Sparkles size={14} />
                          <span>Some items do not match order SKUs. Map them below, mark as Service/Fee, or choose Skip.</span>
                        </div>
                      )}

                      <div style={{ maxHeight: '240px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '8px', background: 'var(--bg-card, #ffffff)' }}>
                        <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse' }}>
                          <thead>
                            <tr style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                              <th style={{ padding: '8px 10px', color: 'var(--text-primary)' }}>SKU</th>
                              <th style={{ padding: '8px 10px', color: 'var(--text-primary)' }}>Description</th>
                              <th style={{ padding: '8px 10px', textAlign: 'center', color: 'var(--text-primary)' }}>Qty</th>
                              <th style={{ padding: '8px 10px', textAlign: 'right', color: 'var(--text-primary)' }}>Cost</th>
                              {isOrderSelected && (
                                <th style={{ padding: '8px 10px', color: 'var(--text-primary)', minWidth: '220px' }}>Order Item Mapping</th>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {linesWithStatus.map(({ line: l, status, matchedItem }) => (
                              <tr key={l.id} style={{ borderBottom: '1px solid var(--border)', opacity: status === 'ignored' ? 0.45 : 1 }}>
                                <td style={{ padding: '8px 10px', fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-primary)' }}>{l.item_code}</td>
                                <td style={{ padding: '8px 10px', color: 'var(--text-secondary)', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.item_description}</td>
                                <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700, color: '#f59e0b' }}>{l.unallocated_qty}</td>
                                <td style={{ padding: '8px 10px', textAlign: 'right', color: 'var(--text-primary)' }}><DualCurrencyValue amount={l.unit_cost} docOrLine={l.currency_code ? l : selectedDocument} showBadge={false} /></td>
                                {isOrderSelected && (
                                  <td style={{ padding: '6px 10px' }}>
                                    {status === 'matched' && (
                                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                                        <span style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', border: '1px solid #10b981', padding: '2px 8px', borderRadius: '6px', fontSize: '10px', fontWeight: 700 }}>
                                          ✓ Matched: {matchedItem?.code || matchedItem?.oneOneCode}
                                        </span>
                                        <button 
                                          type="button" 
                                          className="btn btn-xs btn-ghost" 
                                          style={{ fontSize: '10px', padding: '2px 6px' }}
                                          onClick={() => setBatchLineMappings(prev => ({ ...prev, [l.id]: { type: 'unmatched' } }))}
                                        >
                                          Edit
                                        </button>
                                      </div>
                                    )}
                                    {status === 'manual' && (
                                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                                        <span style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', border: '1px solid #3b82f6', padding: '2px 8px', borderRadius: '6px', fontSize: '10px', fontWeight: 700 }}>
                                          🔗 Mapped: {matchedItem?.code || 'Custom Line'}
                                        </span>
                                        <button 
                                          type="button" 
                                          className="btn btn-xs btn-ghost" 
                                          style={{ fontSize: '10px', padding: '2px 6px' }}
                                          onClick={() => setBatchLineMappings(prev => {
                                            const next = { ...prev };
                                            delete next[l.id];
                                            return next;
                                          })}
                                        >
                                          Reset
                                        </button>
                                      </div>
                                    )}
                                    {status === 'service' && (
                                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                                        <span style={{ background: 'rgba(168, 85, 247, 0.1)', color: '#a855f7', border: '1px solid #a855f7', padding: '2px 8px', borderRadius: '6px', fontSize: '10px', fontWeight: 700 }}>
                                          🏷️ Non-Itemised Service / Fee
                                        </span>
                                        <button 
                                          type="button" 
                                          className="btn btn-xs btn-ghost" 
                                          style={{ fontSize: '10px', padding: '2px 6px' }}
                                          onClick={() => setBatchLineMappings(prev => {
                                            const next = { ...prev };
                                            delete next[l.id];
                                            return next;
                                          })}
                                        >
                                          Reset
                                        </button>
                                      </div>
                                    )}
                                    {status === 'ignored' && (
                                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                                        <span style={{ background: 'rgba(107, 114, 128, 0.15)', color: 'var(--text-secondary)', border: '1px solid var(--border)', padding: '2px 8px', borderRadius: '6px', fontSize: '10px', fontWeight: 600 }}>
                                          ✕ Skipped
                                        </span>
                                        <button 
                                          type="button" 
                                          className="btn btn-xs btn-ghost" 
                                          style={{ fontSize: '10px', padding: '2px 6px' }}
                                          onClick={() => setBatchLineMappings(prev => {
                                            const next = { ...prev };
                                            delete next[l.id];
                                            return next;
                                          })}
                                        >
                                          Include
                                        </button>
                                      </div>
                                    )}
                                    {status === 'unmatched' && (
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                          <select 
                                            style={{ fontSize: '10.5px', height: '24px', flex: 1, background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                                            className="form-control"
                                            onChange={(e) => {
                                              if (e.target.value) {
                                                setBatchLineMappings(prev => ({ ...prev, [l.id]: { type: 'item', orderItemId: e.target.value } }));
                                              }
                                            }}
                                            defaultValue=""
                                          >
                                            <option value="">-- Map to Order Line --</option>
                                            {targetOrderItems.map(it => (
                                              <option key={it.id} value={it.id}>{it.code || it.oneOneCode} ({it.description?.slice(0, 18)})</option>
                                            ))}
                                          </select>
                                          <button 
                                            type="button"
                                            className="btn btn-xs btn-ghost"
                                            style={{ fontSize: '9.5px', padding: '2px 5px', border: '1px solid var(--border)', whiteSpace: 'nowrap' }}
                                            onClick={() => setBatchLineMappings(prev => ({ ...prev, [l.id]: { type: 'service' } }))}
                                          >
                                            Service
                                          </button>
                                          <button 
                                            type="button"
                                            className="btn btn-xs btn-ghost text-error"
                                            style={{ fontSize: '9.5px', padding: '2px 5px', border: '1px solid var(--border)', whiteSpace: 'nowrap' }}
                                            onClick={() => setBatchLineMappings(prev => ({ ...prev, [l.id]: { type: 'ignore' } }))}
                                          >
                                            Skip
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()}

                {/* ETA & Notes Inputs */}
                <div style={{ display: 'grid', gridTemplateColumns: '170px 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-primary)', marginBottom: '4px', fontWeight: 700 }}>
                      ETA / Delivery Date
                    </label>
                    <input
                      type="date"
                      className="form-control"
                      style={{ height: '34px', fontSize: '12px', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                      value={batchEta}
                      onChange={(e) => setBatchEta(e.target.value)}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-primary)', marginBottom: '4px', fontWeight: 700 }}>
                      Internal Allocation Note (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Master Bedroom track & drivers, Phase 1 installation..."
                      className="form-control"
                      style={{ height: '34px', fontSize: '12px', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                      value={batchNotes}
                      onChange={(e) => setBatchNotes(e.target.value)}
                    />
                  </div>
                </div>

                {/* Optional Document Upload directly into Drive */}
                <div style={{ background: 'rgba(59, 130, 246, 0.05)', border: '1px dashed #3b82f6', borderRadius: '8px', padding: '12px 16px' }}>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-primary)', marginBottom: '4px', fontWeight: 700 }}>
                    📎 Attach {selectedDocument.doc_type === 'GRN' ? 'Goods Received Note (GRN) / Delivery Slip' : 'Supplier PO / Confirmation Document'} (Optional)
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.xlsx,.docx"
                      onChange={(e) => setBatchFile(e.target.files[0] || null)}
                      style={{ fontSize: '11.5px', color: 'var(--text-primary)' }}
                    />
                    {batchFile && (
                      <button 
                        type="button" 
                        className="btn btn-xs btn-ghost text-error" 
                        onClick={() => setBatchFile(null)}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Auto-files directly into Google Drive under <strong>{selectedDocument.doc_type === 'GRN' ? '03 - Goods Received Notes (GRNs)' : '02 - Supplier POs & Confirmations'}</strong> for this order.
                  </div>
                </div>

              </div>

              {/* Modal Footer */}
              <div style={{ 
                display: 'flex', 
                justifyContent: 'flex-end', 
                alignItems: 'center',
                gap: '10px', 
                padding: '14px 24px', 
                borderTop: '1px solid #e2e8f0', 
                background: '#f8fafc', 
                flexShrink: 0 
              }}>
                <button 
                  type="button" 
                  onClick={() => setBatchModalOpen(false)}
                  style={{
                    padding: '7px 14px',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#475569',
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                {(() => {
                  const selectedLines = (selectedDocument.lines || []).filter(l => selectedLineIds.has(l.id));
                  let validCount = 0;
                  selectedLines.forEach(l => {
                    const override = batchLineMappings[l.id];
                    if (override?.type === 'service' || override?.type === 'item') {
                      validCount++;
                    } else if (!override && targetOrderItems.length > 0) {
                      if (matchSkuToOrderItem(l.item_code, targetOrderItems)) validCount++;
                    } else if (!batchOrderId) {
                      validCount++;
                    }
                  });
                  const isBlocked = Boolean(batchOrderId && targetOrderItems.length > 0 && validCount === 0);

                  return (
                    <button 
                      type="submit" 
                      disabled={isSavingBatchAlloc || !batchProjectId || isBlocked}
                      style={{ 
                        padding: '7px 18px',
                        fontSize: '12px',
                        fontWeight: 600,
                        color: '#ffffff',
                        background: isBlocked ? '#94a3b8' : '#2563eb',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: (isSavingBatchAlloc || !batchProjectId || isBlocked) ? 'not-allowed' : 'pointer',
                        display: 'inline-flex', 
                        alignItems: 'center', 
                        gap: '6px', 
                        boxShadow: isBlocked ? 'none' : '0 1px 2px rgba(37, 99, 235, 0.2)'
                      }}
                    >
                      {isSavingBatchAlloc ? <RefreshCw size={13} className="animate-spin" /> : <Check size={13} />}
                      {isBlocked ? 'Allocation Blocked (0 Items Mapped)' : `Confirm Batch Allocation (${validCount} items)`}
                    </button>
                  );
                })()}
              </div>
            </form>
          </div>
        </div>,
        document.body
  );
}
