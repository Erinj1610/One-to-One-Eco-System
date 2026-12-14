import React from 'react';
import { AlertTriangle, Check, RefreshCw, Search, Sparkles, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { formatNum2 } from '../../utils/currency';

export default function InvoiceSingleAllocModal({
  allFlatOrders, allocCreditIntent, allocFile, allocNotes, allocQty, allocSearch, allocTargetItem, crossProjectOrderMatches, fetchInvoicingCandidates, filteredCandidateOrders, filteredManualProjects, handleOpenIssueModal, handleSelectCandidate, handleSubmitSingleAllocation, isLoadingCandidates, isSavingAlloc, manualOrderId, manualProjectId, projects, selectedCandidateKey, selectedDocument, setAllocCreditIntent, setAllocFile, setAllocModalOpen, setAllocNotes, setAllocQty, setAllocSearch, setManualOrderId, setManualProjectId, setSelectedCandidateKey, setShowFulfilledCandidates, showFulfilledCandidates,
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
            maxWidth: '640px',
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
              padding: '16px 22px', 
              borderBottom: '1px solid #f1f5f9', 
              background: '#f8fafc'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sparkles size={16} style={{ color: '#0f172a' }} />
                  Allocate Item: {allocTargetItem.item_code}
                </h3>
                <p style={{ margin: '3px 0 0 0', fontSize: '11.5px', color: '#64748b' }}>
                  From Invoice: <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>{selectedDocument?.document_no}</strong> • Client: <strong style={{ color: '#0f172a' }}>{selectedDocument?.customer_name}</strong>
                </p>
              </div>
              <button 
                type="button"
                onClick={() => setAllocModalOpen(false)}
                style={{ 
                  background: '#ffffff', 
                  border: '1px solid #e2e8f0', 
                  borderRadius: '50%', 
                  width: '28px', 
                  height: '28px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  cursor: 'pointer',
                  color: '#64748b'
                }}
              >
                <X size={15} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmitSingleAllocation} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', background: 'var(--bg-primary)' }}>
              <div style={{ padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
                
                {/* Quantity & Unit Price */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-primary)', marginBottom: '4px', fontWeight: 700 }}>
                      Quantity to Allocate *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={allocTargetItem.unallocated_qty || 9999}
                      className="form-control"
                      style={{ height: '34px', fontSize: '13px', fontWeight: 700, background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                      value={allocQty}
                      onChange={(e) => setAllocQty(Number(e.target.value))}
                      required
                    />
                    <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Available: <strong>{allocTargetItem.unallocated_qty} units</strong>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-primary)', marginBottom: '4px', fontWeight: 700 }}>
                      Line Unit Price (Excl VAT)
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ height: '34px', fontSize: '12px', background: 'var(--bg-secondary)', fontWeight: 600, color: 'var(--text-primary)' }}
                      value={`R ${formatNum2(Number(allocTargetItem.unit_price_excl || 0))}`}
                      disabled
                    />
                  </div>
                </div>

                {/* Candidate Orders (Intelligent ERP Matching) */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                      <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Sparkles size={13} color="#3b82f6" />
                        Candidate Matches:
                      </div>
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
                            fetchInvoicingCandidates(allocTargetItem, val);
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

                  {filteredCandidateOrders.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {filteredCandidateOrders.map(cand => {
                        const isSelected = selectedCandidateKey === cand.candidate_key;
                        const reqQty = cand.required_qty ?? cand.needed_qty ?? 0;
                        const invQty = cand.invoiced_qty ?? 0;
                        const remNeeded = cand.remaining_needed !== undefined ? cand.remaining_needed : Math.max(0, reqQty - invQty);
                        return (
                          <div 
                            key={cand.candidate_key}
                            onClick={() => handleSelectCandidate(cand)}
                            style={{
                              border: isSelected ? '1.5px solid #3b82f6' : '1px solid var(--border)',
                              background: isSelected ? 'rgba(59, 130, 246, 0.08)' : 'var(--bg-secondary)',
                              borderRadius: '8px',
                              padding: '10px 14px',
                              cursor: 'pointer',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '12px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <span>{cand.project_name}</span>
                                <span style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>•</span>
                                <span>{cand.order_title}</span>
                                {/-\d{1,2}$/.test(String(cand.po_number || cand.order_title || '')) && (
                                  <span style={{ background: 'rgba(139, 92, 246, 0.15)', color: '#8b5cf6', padding: '1px 6px', borderRadius: '4px', fontSize: '9.5px', fontWeight: 700 }}>
                                    Phase {String(cand.po_number || cand.order_title).split('-').pop()}
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                Client: <strong style={{ color: 'var(--text-primary)' }}>{cand.client}</strong> • Match: <span style={{ color: '#3b82f6', fontWeight: 600 }}>{cand.match_type}</span>
                              </div>
                              {cand.fitting_code && (
                                <div style={{ fontSize: '10px', color: 'var(--text-secondary)', marginTop: '1px' }}>
                                  Fitting: <strong>{cand.fitting_code}</strong> {reqQty > 0 ? `(Req: ${reqQty} • Invoiced: ${invQty})` : ''}
                                </div>
                              )}
                            </div>

                            <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                              <div style={{ fontSize: '10.5px', fontWeight: 700, color: remNeeded > 0 ? '#f59e0b' : '#10b981' }}>
                                {remNeeded > 0 ? `Needs: ${remNeeded}` : 'Already Fulfilled'}
                              </div>
                              <span style={{ 
                                background: isSelected ? '#3b82f6' : 'var(--bg-primary)', 
                                color: isSelected ? '#fff' : 'var(--text-primary)', 
                                border: '1px solid var(--border)',
                                padding: '3px 8px', 
                                borderRadius: '6px', 
                                fontSize: '10.5px', 
                                fontWeight: 700 
                              }}>
                                {isSelected ? 'Selected' : 'Select'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ padding: '12px', textAlign: 'center', background: 'var(--bg-secondary)', borderRadius: '8px', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                      No direct project / item matches found. You can select any project below.
                    </div>
                  )}
                </div>

                {/* DIRECT ORDER SEARCH RESULTS (If user searched and candidates didn't match) */}
                {allocSearch.trim() && crossProjectOrderMatches.length > 0 && (
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: '10px', marginTop: '4px' }}>
                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Search size={13} color="#3b82f6" />
                      All Company Orders Matching "{allocSearch}":
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '180px', overflowY: 'auto' }}>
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
                              <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <span>{ord.quote_name} ({ord.poNumber || ord.order_id})</span>
                                {/-\d{1,2}$/.test(String(ord.poNumber || ord.order_id || '')) && (
                                  <span style={{ background: 'rgba(139, 92, 246, 0.15)', color: '#8b5cf6', padding: '1px 6px', borderRadius: '4px', fontSize: '9.5px', fontWeight: 700 }}>
                                    Phase {String(ord.poNumber || ord.order_id).split('-').pop()}
                                  </span>
                                )}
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

                {/* Manual Project Selection Override */}
                <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '14px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {manualOrderId
                        ? `Selected Destination: ${allFlatOrders.find(o => o.order_id === manualOrderId)?.quote_name || manualOrderId} (in ${allFlatOrders.find(o => o.order_id === manualOrderId)?.project_name || 'Project'})`
                        : 'Or browse Project & Order dropdowns:'}
                    </div>
                    {manualOrderId && (
                      <button
                        type="button"
                        className="btn btn-xs btn-ghost text-info"
                        onClick={() => {
                          setManualOrderId('');
                          setSelectedCandidateKey(null);
                        }}
                        style={{ fontSize: '10.5px' }}
                      >
                        Change Selection
                      </button>
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-primary)', marginBottom: '4px', fontWeight: 700 }}>Project</label>
                      <select
                        className="form-control"
                        style={{ height: '32px', fontSize: '11.5px', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                        value={manualProjectId}
                        onChange={(e) => {
                          setManualProjectId(e.target.value);
                          setManualOrderId('');
                          setSelectedCandidateKey(null);
                        }}
                      >
                        <option value="">-- Choose Project --</option>
                        {filteredManualProjects.map(p => (
                          <option key={p.key || p.id} value={p.id ? String(p.id) : (p.key || '')}>{p.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-primary)', marginBottom: '4px', fontWeight: 700 }}>Order (Optional)</label>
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
                        <option value="">-- General Project Order --</option>
                        {(() => {
                          const proj = Object.values(projects || {}).find(p => (p.key && p.key === manualProjectId) || (p.id && String(p.id) === String(manualProjectId)) || p.name === manualProjectId);
                          return (proj?.orders || []).map(o => (
                            <option key={o.dbId || o.id} value={o.dbId || o.id}>{o.quote_name || o.quoteName || o.poNumber || `Order #${o.id}`}</option>
                          ));
                        })()}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Credit Note Intent Selector (When allocating a Credit Note) */}
                {(selectedDocument?.doc_type === 'CREDIT_NOTE' || String(selectedDocument?.document_no || '').startsWith('CN-') || String(selectedDocument?.document_no || '').startsWith('CR-')) && (
                  <div style={{ background: 'rgba(239, 68, 68, 0.06)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '8px', padding: '12px 14px' }}>
                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-danger)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      🔴 Credit Note Action / Billing Intent:
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer', fontSize: '11.5px', color: 'var(--text-primary)' }}>
                        <input
                          type="radio"
                          name="single_credit_intent"
                          checked={allocCreditIntent === 'WILL_NOT_REINVOICE'}
                          onChange={() => setAllocCreditIntent('WILL_NOT_REINVOICE')}
                          style={{ marginTop: '2px', cursor: 'pointer' }}
                        />
                        <div>
                          <strong>Will NOT Re-invoice</strong> <span style={{ color: 'var(--text-secondary)' }}>(Cancellation / Client Credit / Order Closed)</span>
                          <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginTop: '1px' }}>
                            Settles the line item obligation. Reduces un-invoiced target so order can complete and clears from KPI 2 backlog.
                          </div>
                        </div>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer', fontSize: '11.5px', color: 'var(--text-primary)' }}>
                        <input
                          type="radio"
                          name="single_credit_intent"
                          checked={allocCreditIntent === 'WILL_REINVOICE'}
                          onChange={() => setAllocCreditIntent('WILL_REINVOICE')}
                          style={{ marginTop: '2px', cursor: 'pointer' }}
                        />
                        <div>
                          <strong>Will Re-invoice</strong> <span style={{ color: 'var(--text-secondary)' }}>(Internal Correction / Pending Replacement Re-bill)</span>
                          <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginTop: '1px' }}>
                            Drops invoiced % and keeps item in KPI 2 to alert staff that a replacement invoice must be issued.
                          </div>
                        </div>
                      </label>
                    </div>
                  </div>
                )}

                {/* Notes Input */}
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-primary)', marginBottom: '4px', fontWeight: 700 }}>
                    Internal Allocation Note (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Deposit invoice allocation, Progress invoice..."
                    className="form-control"
                    style={{ height: '34px', fontSize: '12px', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                    value={allocNotes}
                    onChange={(e) => setAllocNotes(e.target.value)}
                  />
                </div>

                {/* Optional Document Upload directly into Drive */}
                <div style={{ background: 'rgba(59, 130, 246, 0.05)', border: '1px dashed #3b82f6', borderRadius: '8px', padding: '12px 16px' }}>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-primary)', marginBottom: '4px', fontWeight: 700 }}>
                    📎 Attach Customer Invoice / Credit Note Document (Optional)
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
                    Auto-files directly into Google Drive under <strong>04 - Invoices & Proof of Payment</strong> for this order.
                  </div>
                </div>

              </div>

              {/* Modal Footer */}
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                gap: '10px', 
                padding: '14px 22px', 
                borderTop: '1px solid #f1f5f9', 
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
                    background: '#ffffff',
                    color: '#b45309',
                    border: '1px solid #fef3c7',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    padding: '6px 12px',
                    borderRadius: '6px',
                    cursor: 'pointer'
                  }}
                >
                  <AlertTriangle size={13} style={{ color: '#d97706' }} />
                  Flag as Issue / Not Found
                </button>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button 
                    type="button" 
                    onClick={() => setAllocModalOpen(false)}
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      color: '#64748b',
                      fontSize: '12px',
                      fontWeight: 600,
                      padding: '6px 14px',
                      borderRadius: '6px',
                      cursor: 'pointer'
                    }}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    disabled={isSavingAlloc}
                    style={{
                      background: '#0f172a',
                      color: '#ffffff',
                      border: '1px solid #0f172a',
                      fontWeight: 600,
                      fontSize: '12px',
                      padding: '7px 18px',
                      borderRadius: '6px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: isSavingAlloc ? 'wait' : 'pointer'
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
