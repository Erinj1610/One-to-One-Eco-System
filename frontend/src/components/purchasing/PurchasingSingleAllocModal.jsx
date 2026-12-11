import React from 'react';
import { AlertTriangle, Check, RefreshCw, Search, Sparkles, X } from 'lucide-react';
import { createPortal } from 'react-dom';

export default function PurchasingSingleAllocModal({
  DualCurrencyValue, allFlatOrders, allocEta, allocFile, allocNotes, allocQty, allocSearch, allocTargetItem, candidateOrders, crossProjectOrderMatches, fetchProcurementCandidates, filteredManualProjects, handleOpenIssueModal, handleSelectCandidate, handleSubmitSingleAllocation, isLoadingCandidates, isSavingAlloc, manualOrderId, manualProjectId, projects, selectedCandidateKey, selectedDocument, setAllocEta, setAllocFile, setAllocModalOpen, setAllocNotes, setAllocQty, setAllocSearch, setManualOrderId, setManualProjectId, setSelectedCandidateKey, setShowFulfilledCandidates, showFulfilledCandidates,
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
            maxWidth: '680px',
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
                  color: '#0284c7'
                }}>
                  <Sparkles size={16} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.01em' }}>
                    Allocate {allocTargetItem.doc_type} Line to Project Order
                  </h3>
                  <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#64748b' }}>
                    Document: <strong style={{ color: '#0f172a', fontWeight: 600 }}>{allocTargetItem.document_no}</strong> • Vendor: <strong style={{ color: '#0f172a', fontWeight: 600 }}>{allocTargetItem.vendor_name}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAllocModalOpen(false)}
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
            <form onSubmit={handleSubmitSingleAllocation} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', background: 'var(--bg-primary)' }}>
              <div style={{ padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
                
                {/* SKU Info Card */}
                <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '12px 16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>Selected SKU</div>
                      <div style={{ fontSize: '13px', fontWeight: 800, fontFamily: 'monospace', color: 'var(--text-primary)' }}>
                        {allocTargetItem.item_code}
                      </div>
                      <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {allocTargetItem.item_description || 'No description'}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>Available to Allocate</div>
                      <div style={{ fontSize: '14px', fontWeight: 800, color: '#f59e0b' }}>
                        {allocTargetItem.unallocated_qty} <span style={{ fontSize: '10px' }}>{allocTargetItem.item_unit}</span>
                      </div>
                      <div style={{ fontSize: '9.5px', color: 'var(--text-secondary)' }}>
                        Total: {allocTargetItem.total_qty}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>Unit Cost (ERP)</div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        <DualCurrencyValue amount={allocTargetItem.unit_cost} docOrLine={allocTargetItem.currency_code ? allocTargetItem : selectedDocument} inline showRate />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Candidate Orders Section */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                      <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                        🎯 Select Target Project Order:
                      </label>
                      <div style={{ position: 'relative', width: '200px' }}>
                        <Search size={12} style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                        <input
                          type="search"
                          placeholder="Search orders, PO #..."
                          value={allocSearch}
                          onChange={e => setAllocSearch(e.target.value)}
                          className="input input-xs"
                          style={{ width: '100%', paddingLeft: '24px', fontSize: '11px', height: '24px', background: 'var(--bg-primary)' }}
                        />
                        {allocSearch && (
                          <button 
                            type="button" 
                            onClick={() => setAllocSearch('')} 
                            style={{ position: 'absolute', right: '6px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '11px', color: 'var(--text-tertiary)', padding: 0 }}
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <label style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer', userSelect: 'none' }}>
                        <input
                          type="checkbox"
                          checked={showFulfilledCandidates}
                          onChange={(e) => {
                            const val = e.target.checked;
                            setShowFulfilledCandidates(val);
                            fetchProcurementCandidates(allocTargetItem, val);
                          }}
                          style={{ cursor: 'pointer' }}
                        />
                        Show fulfilled orders
                      </label>
                      {isLoadingCandidates && (
                        <span style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <RefreshCw size={10} className="animate-spin" /> Finding matching orders...
                        </span>
                      )}
                    </div>
                  </div>

                  {candidateOrders.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '200px', overflowY: 'auto' }}>
                      {candidateOrders.map(cand => {
                        const isSelected = selectedCandidateKey === cand.order_item_id;
                        const isGRN = (allocTargetItem?.doc_type || '').toUpperCase() === 'GRN';
                        return (
                          <div
                            key={cand.order_item_id}
                            onClick={() => handleSelectCandidate(cand)}
                            style={{
                              padding: '10px 14px',
                              borderRadius: '8px',
                              border: isSelected ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                              background: isSelected ? '#eff6ff' : '#ffffff',
                              boxShadow: isSelected ? '0 1px 3px rgba(37,99,235,0.1)' : '0 1px 2px rgba(0,0,0,0.02)',
                              cursor: 'pointer',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '12px', color: 'var(--text-primary)' }}>
                                {cand.project_name} <span style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>({cand.order_title})</span>
                              </div>
                              <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                                Fitting Code: <strong style={{ color: 'var(--text-primary)' }}>{cand.fitting_code}</strong> {cand.area ? `• Area: ${cand.area}` : ''}
                              </div>
                            </div>

                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontSize: '11px', fontWeight: 700, color: cand.remaining_needed > 0 ? '#f59e0b' : '#10b981' }}>
                                {cand.remaining_needed > 0 ? `Needs: ${cand.remaining_needed} units` : 'Already Fulfilled'}
                              </div>
                              <div style={{ fontSize: '9.5px', color: 'var(--text-secondary)' }}>
                                {isGRN 
                                  ? `Requested: ${cand.requested_qty} • Received: ${cand.received_qty}`
                                  : `Requested: ${cand.requested_qty} • Ordered: ${cand.po_qty_ordered}`
                                }
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ 
                      padding: '14px', 
                      background: 'var(--bg-secondary)', 
                      borderRadius: '8px', 
                      textAlign: 'center', 
                      fontSize: '11.5px', 
                      color: 'var(--text-secondary)' 
                    }}>
                      No exact active orders found requesting SKU <strong>{allocTargetItem.item_code}</strong>. You can manually assign it to any project below.
                    </div>
                  )}

                  {/* DIRECT ORDER SEARCH RESULTS (If user searched and candidates didn't match) */}
                  {allocSearch.trim() && crossProjectOrderMatches.length > 0 && (
                    <div style={{ borderTop: '1px solid var(--border)', paddingTop: '10px', marginTop: '8px' }}>
                      <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Search size={13} color="#3b82f6" />
                        All Company Orders Matching "{allocSearch}":
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '170px', overflowY: 'auto' }}>
                        {crossProjectOrderMatches.map(ord => {
                          const isSelected = selectedCandidateKey === 'MANUAL' && manualOrderId === ord.order_id;
                          return (
                            <div
                              key={ord.order_id}
                              onClick={() => {
                                setSelectedCandidateKey('MANUAL');
                                setManualProjectId(ord.project_id || ord.project_key);
                                setManualOrderId(ord.order_id);
                              }}
                              style={{
                                padding: '8px 12px',
                                borderRadius: '8px',
                                border: isSelected ? '1.5px solid #3b82f6' : '1px solid var(--border)',
                                background: isSelected ? 'rgba(59, 130, 246, 0.08)' : 'var(--bg-secondary)',
                                cursor: 'pointer',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              <div>
                                <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '12px' }}>
                                  {ord.quote_name} ({ord.poNumber || ord.order_id})
                                </div>
                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                  Project: <strong style={{ color: 'var(--text-primary)' }}>{ord.project_name}</strong> {ord.client ? `| Client: ${ord.client}` : ''}
                                </div>
                              </div>
                              <span style={{
                                background: isSelected ? '#3b82f6' : 'var(--bg-primary)',
                                color: isSelected ? '#fff' : 'var(--text-primary)',
                                border: '1px solid var(--border)',
                                padding: '2px 8px',
                                borderRadius: '6px',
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

                  {/* Manual Project Assignment Option */}
                  <div style={{ marginTop: '10px' }}>
                    <div 
                      onClick={() => setSelectedCandidateKey('MANUAL')}
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: '11.5px', 
                        fontWeight: 700, 
                        color: selectedCandidateKey === 'MANUAL' ? '#3b82f6' : 'var(--text-primary)',
                        cursor: 'pointer',
                        marginBottom: '6px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input 
                          type="radio" 
                          name="alloc_target" 
                          checked={selectedCandidateKey === 'MANUAL'} 
                          onChange={() => setSelectedCandidateKey('MANUAL')} 
                        />
                        <span>
                          {manualOrderId
                            ? `Selected Destination: ${allFlatOrders.find(o => o.order_id === manualOrderId)?.quote_name || manualOrderId} (in ${allFlatOrders.find(o => o.order_id === manualOrderId)?.project_name || 'Project'})`
                            : 'Or manually select any Project & Order'}
                        </span>
                      </div>
                      {selectedCandidateKey === 'MANUAL' && manualOrderId && (
                        <button
                          type="button"
                          className="btn btn-xs btn-ghost text-info"
                          onClick={(e) => {
                            e.stopPropagation();
                            setManualOrderId('');
                          }}
                          style={{ fontSize: '10.5px' }}
                        >
                          Change Selection
                        </button>
                      )}
                    </div>

                    {selectedCandidateKey === 'MANUAL' && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '6px', background: 'var(--bg-secondary)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '10.5px', color: 'var(--text-primary)', marginBottom: '3px', fontWeight: 700 }}>Project</label>
                          <select
                            className="form-control"
                            style={{ height: '32px', fontSize: '11.5px', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                            value={manualProjectId}
                            onChange={(e) => {
                              setManualProjectId(e.target.value);
                              setManualOrderId('');
                            }}
                          >
                            <option value="">-- Select Target Project --</option>
                            {filteredManualProjects.map(p => (
                              <option key={p.key || p.id} value={p.id ? String(p.id) : (p.key || '')}>{p.name}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '10.5px', color: 'var(--text-primary)', marginBottom: '3px', fontWeight: 700 }}>Order (Optional)</label>
                          <select
                            className="form-control"
                            style={{ height: '32px', fontSize: '11.5px', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                            value={manualOrderId}
                            onChange={(e) => {
                              setManualOrderId(e.target.value);
                              setSelectedCandidateKey('MANUAL');
                            }}
                            disabled={!manualProjectId}
                          >
                            <option value="">-- General Project Allocation --</option>
                            {(() => {
                              const proj = Object.values(projects || {}).find(p => String(p.id) === String(manualProjectId) || p.key === manualProjectId || p.name === manualProjectId);
                              let ords = proj?.orders || [];
                              if (allocSearch.trim()) {
                                const q = allocSearch.toLowerCase().trim();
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
                    )}
                  </div>
                </div>

                {/* Quantity, ETA & Notes Inputs */}
                <div style={{ display: 'grid', gridTemplateColumns: '130px 160px 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-primary)', marginBottom: '4px', fontWeight: 700 }}>
                      Quantity to Allocate
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input
                        type="number"
                        min="1"
                        max={allocTargetItem.unallocated_qty || 1}
                        step="any"
                        className="form-control"
                        style={{ height: '34px', fontSize: '13px', fontWeight: 700, background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                        value={allocQty}
                        onChange={(e) => setAllocQty(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        className="btn btn-xs btn-ghost"
                        style={{ border: '1px solid var(--border)', fontSize: '10px', height: '34px' }}
                        onClick={() => setAllocQty(allocTargetItem.unallocated_qty || 1)}
                        title="Fill all remaining unallocated units"
                      >
                        Max
                      </button>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-primary)', marginBottom: '4px', fontWeight: 700 }}>
                      ETA / Delivery Date
                    </label>
                    <input
                      type="date"
                      className="form-control"
                      style={{ height: '34px', fontSize: '12px', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                      value={allocEta}
                      onChange={(e) => setAllocEta(e.target.value)}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-primary)', marginBottom: '4px', fontWeight: 700 }}>
                      Internal Notes / Ref (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Phase 1 delivery..."
                      className="form-control"
                      style={{ height: '34px', fontSize: '11.5px', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                      value={allocNotes}
                      onChange={(e) => setAllocNotes(e.target.value)}
                    />
                  </div>
                </div>

                {/* Optional Document Upload directly into Drive */}
                <div style={{ background: 'rgba(59, 130, 246, 0.05)', border: '1px dashed #3b82f6', borderRadius: '8px', padding: '12px 16px' }}>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-primary)', marginBottom: '4px', fontWeight: 700 }}>
                    📎 Attach {allocTargetItem.doc_type === 'GRN' ? 'Goods Received Note (GRN) / Delivery Slip' : 'Supplier PO / Confirmation Document'} (Optional)
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.xlsx,.docx"
                      onChange={(e) => setAllocFile(e.target.files[0] || null)}
                      style={{ fontSize: '11.5px', color: 'var(--text-primary)' }}
                    />
                    {allocFile && (
                      <button 
                        type="button" 
                        className="btn btn-xs btn-ghost text-error" 
                        onClick={() => setAllocFile(null)}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Auto-files directly into Google Drive under <strong>{allocTargetItem.doc_type === 'GRN' ? '03 - Goods Received Notes (GRNs)' : '02 - Supplier POs & Confirmations'}</strong> for this order.
                  </div>
                </div>

              </div>

              {/* Modal Footer */}
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                gap: '12px', 
                padding: '14px 24px', 
                borderTop: '1px solid #e2e8f0', 
                background: '#f8fafc', 
                flexShrink: 0 
              }}>
                <button
                  type="button"
                  onClick={() => {
                    const item = allocTargetItem;
                    setAllocModalOpen(false);
                    handleOpenIssueModal(item);
                  }}
                  style={{
                    color: '#d97706',
                    background: '#ffffff',
                    border: '1px solid #fde68a',
                    borderRadius: '8px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    padding: '7px 12px',
                    cursor: 'pointer'
                  }}
                >
                  <AlertTriangle size={13} />
                  Flag as Issue / Not Found
                </button>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button 
                    type="button" 
                    onClick={() => setAllocModalOpen(false)}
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
                  <button 
                    type="submit" 
                    disabled={isSavingAlloc}
                    style={{
                      padding: '7px 18px',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: '#ffffff',
                      background: '#2563eb',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: isSavingAlloc ? 'not-allowed' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      boxShadow: '0 1px 2px rgba(37, 99, 235, 0.2)'
                    }}
                  >
                    {isSavingAlloc ? <RefreshCw size={13} className="animate-spin" /> : <Check size={13} />}
                    {isSavingAlloc ? 'Allocating...' : 'Confirm Allocation'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body
  );
}
