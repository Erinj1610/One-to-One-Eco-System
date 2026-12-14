import React from 'react';
import { AlertTriangle, CreditCard, RefreshCw, Search, Upload, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { formatNum2 } from '../../utils/currency';

export default function PaymentAllocModal({
  allFlatOrders, allocAmount, allocNotes, allocPaymentType, allocPopFile, allocSearch, allocTargetItem, availableManualOrders, candidateOrders, crossProjectOrderMatches, filteredCandidateOrders, filteredProjectsOrders, handleOpenIssueModal, handleSelectCandidate, handleSubmitAllocation, isLoadingCandidates, isSavingAlloc, manualOrderId, manualProjectId, selectedCandidateKey, setAllocAmount, setAllocModalOpen, setAllocNotes, setAllocPaymentType, setAllocPopFile, setAllocSearch, setManualOrderId, setManualProjectId, setSelectedCandidateKey,
}) {
  return createPortal(
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0,0,0,0.65)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '20px'
        }}>
          <div className="card" style={{
            width: '100%',
            maxWidth: '620px',
            borderRadius: '14px',
            padding: 0,
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.45)',
            border: '1px solid var(--border)',
            background: 'var(--bg-card, #ffffff)'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#f8fafc'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <CreditCard size={18} color="#0f172a" />
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>
                  Allocate Receipt: <span style={{ fontFamily: 'monospace', color: '#0f172a' }}>{allocTargetItem.receipt_no}</span>
                </h3>
              </div>
              <button
                onClick={() => setAllocModalOpen(false)}
                style={{ 
                  background: '#ffffff', 
                  border: '1px solid #cbd5e1', 
                  width: '30px', 
                  height: '30px', 
                  borderRadius: '50%', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#64748b'
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmitAllocation} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              {/* Receipt Summary Info Banner */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '14px 18px',
                fontSize: '12.5px',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '10px'
              }}>
                <div>
                  <span style={{ color: '#64748b', fontSize: '11px', textTransform: 'uppercase', fontWeight: 600 }}>Client:</span>{' '}
                  <div style={{ color: '#0f172a', fontWeight: 800 }}>{allocTargetItem.customer_name}</div>
                </div>
                <div>
                  <span style={{ color: '#64748b', fontSize: '11px', textTransform: 'uppercase', fontWeight: 600 }}>Date:</span>{' '}
                  <div style={{ color: '#0f172a', fontWeight: 700 }}>{allocTargetItem.payment_date || '—'}</div>
                </div>
                <div>
                  <span style={{ color: '#64748b', fontSize: '11px', textTransform: 'uppercase', fontWeight: 600 }}>Total Value:</span>{' '}
                  <div style={{ color: '#0f172a', fontWeight: 800, fontFamily: 'monospace' }}>R {formatNum2(allocTargetItem.amount)}</div>
                </div>
                <div>
                  <span style={{ color: '#64748b', fontSize: '11px', textTransform: 'uppercase', fontWeight: 600 }}>Available Pool:</span>{' '}
                  <div style={{ color: '#b45309', fontWeight: 800, fontFamily: 'monospace' }}>R {formatNum2((allocTargetItem.remaining_amount || allocTargetItem.amount))}</div>
                </div>
              </div>

              {/* CANDIDATE ORDERS SUGGESTIONS (Automatic Intelligent Matching) */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '10px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                    🎯 Destination Project & Order Matches
                  </label>
                  <div style={{ position: 'relative', width: '220px' }}>
                    <Search size={13} style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                    <input
                      type="text"
                      placeholder="Search order, PO #, project..."
                      value={allocSearch}
                      onChange={e => setAllocSearch(e.target.value)}
                      className="input input-xs"
                      style={{ width: '100%', paddingLeft: '26px', fontSize: '11px', height: '26px', background: 'var(--bg-primary)' }}
                    />
                    {allocSearch && (
                      <button 
                        type="button" 
                        onClick={() => setAllocSearch('')} 
                        style={{ position: 'absolute', right: '6px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', color: 'var(--text-tertiary)', padding: 0 }}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                {isLoadingCandidates ? (
                  <div style={{ padding: '14px', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', borderRadius: '6px', fontSize: '12px' }}>
                    <RefreshCw size={14} className="animate-spin" style={{ display: 'inline', marginRight: '6px' }} /> Searching project orders...
                  </div>
                ) : filteredCandidateOrders.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '180px', overflowY: 'auto' }}>
                    {filteredCandidateOrders.map((cand) => {
                      const isSelected = selectedCandidateKey === cand.order_id;
                      return (
                        <div
                          key={cand.order_id}
                          onClick={() => handleSelectCandidate(cand)}
                          style={{
                            padding: '10px 12px',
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
                            <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '12.5px' }}>
                              {cand.quote_name} ({cand.order_id})
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                              Project: <strong style={{ color: 'var(--text-primary)' }}>{cand.project_name}</strong> | Client: {cand.client}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '12px', fontWeight: 700, color: cand.outstanding > 0 ? '#f59e0b' : '#10b981' }}>
                              Outstanding: R {formatNum2(cand.outstanding)}
                            </div>
                            <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                              Total: R {formatNum2(cand.total_value)} (Incl. VAT)
                            </div>
                            <div style={{ fontSize: '10px', color: '#6366f1', marginTop: '2px', fontWeight: 600 }}>
                              70%: R {formatNum2((cand.deposit_70 || (cand.total_value * 0.7)))} | 30%: R {formatNum2((cand.balance_30 || (cand.total_value * 0.3)))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ padding: '10px 12px', fontSize: '11.5px', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', borderRadius: '6px' }}>
                    No automatic client name matches found. Use the manual project & order selector below.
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
                            const needed = ord.outstanding > 0 ? ord.outstanding : (ord.total_value || 0);
                            const available = allocTargetItem?.remaining_amount || allocTargetItem?.amount || 0;
                            if (needed > 0) {
                              setAllocAmount(Math.min(needed, available).toFixed(2));
                            }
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
                              {ord.quote_name} ({ord.po_number || ord.order_id})
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                              Project: <strong style={{ color: 'var(--text-primary)' }}>{ord.project_name}</strong> {ord.client ? `| Client: ${ord.client}` : ''}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '11.5px', fontWeight: 700, color: (ord.outstanding || 0) > 0 ? '#f59e0b' : '#10b981' }}>
                              Outstanding: R {formatNum2((ord.outstanding || 0))}
                            </div>
                            <span style={{
                              background: isSelected ? '#3b82f6' : 'var(--bg-primary)',
                              color: isSelected ? '#fff' : 'var(--text-primary)',
                              border: '1px solid var(--border)',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              fontSize: '10px',
                              fontWeight: 700,
                              display: 'inline-block',
                              marginTop: '2px'
                            }}>
                              {isSelected ? 'Selected' : 'Select'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* MANUAL PROJECT & ORDER SELECTOR (Browse by hierarchy or manual selection) */}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
                <div 
                  onClick={() => setSelectedCandidateKey('MANUAL')}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', marginBottom: '8px' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="radio"
                      name="allocChoice"
                      checked={selectedCandidateKey === 'MANUAL'}
                      onChange={() => setSelectedCandidateKey('MANUAL')}
                    />
                    <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {manualOrderId 
                        ? `Selected Destination: ${allFlatOrders.find(o => o.order_id === manualOrderId)?.quote_name || manualOrderId} (in ${allFlatOrders.find(o => o.order_id === manualOrderId)?.project_name || 'Project'})`
                        : 'Or browse Project & Order dropdowns'}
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
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                        Project
                      </label>
                      <select
                        value={manualProjectId}
                        onChange={(e) => {
                          setManualProjectId(e.target.value);
                          setManualOrderId('');
                        }}
                        className="input input-sm"
                        style={{ width: '100%', fontSize: '12px' }}
                      >
                        <option value="">-- Choose Project --</option>
                        {filteredProjectsOrders.map(p => (
                          <option key={p.project_id || p.project_key} value={p.project_id || p.project_key}>
                            {p.project_name} ({p.orders.length} orders)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                        Order / Quotation
                      </label>
                      <select
                        value={manualOrderId}
                        onChange={(e) => {
                          const oId = e.target.value;
                          setManualOrderId(oId);
                          const chosen = allFlatOrders.find(o => o.order_id === oId);
                          if (chosen) {
                            const needed = chosen.outstanding > 0 ? chosen.outstanding : (chosen.total_value || 0);
                            const available = allocTargetItem?.remaining_amount || allocTargetItem?.amount || 0;
                            if (needed > 0) setAllocAmount(Math.min(needed, available).toFixed(2));
                          }
                        }}
                        disabled={!manualProjectId}
                        className="input input-sm"
                        style={{ width: '100%', fontSize: '12px' }}
                      >
                        <option value="">-- Choose Order --</option>
                        {availableManualOrders.map(o => (
                          <option key={o.id} value={o.id}>
                            {o.quote_name} ({o.po_number}) — Outstanding: R {formatNum2(o.outstanding)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* ALLOCATION AMOUNT & TYPE */}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
                      Allocated Amount (Rands)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={allocAmount}
                      onChange={(e) => setAllocAmount(e.target.value)}
                      className="input input-sm"
                      style={{ width: '100%', fontSize: '13px', fontWeight: 700 }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
                      Payment Type
                    </label>
                    <select
                      value={allocPaymentType}
                      onChange={(e) => setAllocPaymentType(e.target.value)}
                      className="input input-sm"
                      style={{ width: '100%', fontSize: '12px' }}
                    >
                      <option value="Deposit Payment">Deposit Payment (70%)</option>
                      <option value="Balance Payment">Balance Payment (30%)</option>
                      <option value="Interim Payment">Interim Payment</option>
                      <option value="Full Settlement">Full Settlement (100%)</option>
                    </select>
                  </div>
                </div>

                {/* Quick-Fill Calculation Shortcuts */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                  {(() => {
                    const activeCand = candidateOrders.find(c => String(c.order_id) === String(selectedCandidateKey));
                    if (!activeCand) return null;
                    const dep70 = activeCand.deposit_70 || (activeCand.total_value * 0.7);
                    const bal30 = activeCand.balance_30 || (activeCand.total_value * 0.3);
                    const outVal = activeCand.outstanding > 0 ? activeCand.outstanding : activeCand.total_value;
                    return (
                      <>
                        <button
                          type="button"
                          onClick={() => { setAllocAmount(dep70.toFixed(2)); setAllocPaymentType('Deposit Payment'); }}
                          className="btn btn-xs btn-outline"
                          style={{ fontSize: '10px', padding: '2px 8px', borderColor: '#6366f1', color: '#6366f1' }}
                        >
                          70% Deposit (R {formatNum2(dep70)})
                        </button>
                        <button
                          type="button"
                          onClick={() => { setAllocAmount(bal30.toFixed(2)); setAllocPaymentType('Balance Payment'); }}
                          className="btn btn-xs btn-outline"
                          style={{ fontSize: '10px', padding: '2px 8px', borderColor: '#8b5cf6', color: '#8b5cf6' }}
                        >
                          30% Balance (R {formatNum2(bal30)})
                        </button>
                        <button
                          type="button"
                          onClick={() => setAllocAmount(outVal.toFixed(2))}
                          className="btn btn-xs btn-outline"
                          style={{ fontSize: '10px', padding: '2px 8px' }}
                        >
                          Full Outstanding (R {formatNum2(outVal)})
                        </button>
                      </>
                    );
                  })()}
                  <button
                    type="button"
                    onClick={() => setAllocAmount((allocTargetItem?.remaining_amount > 0 ? allocTargetItem.remaining_amount : allocTargetItem?.amount || 0).toFixed(2))}
                    className="btn btn-xs btn-outline"
                    style={{ fontSize: '10px', padding: '2px 8px' }}
                  >
                    Max Available (R {formatNum2((allocTargetItem?.remaining_amount > 0 ? allocTargetItem.remaining_amount : allocTargetItem?.amount || 0))})
                  </button>
                </div>
              </div>

              {/* ALLOCATION NOTES & OPTIONAL POP UPLOAD */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Allocation Notes / Memo
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 70% Deposit for Living Room tracks"
                    value={allocNotes}
                    onChange={(e) => setAllocNotes(e.target.value)}
                    className="input input-sm"
                    style={{ width: '100%', fontSize: '12px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Attach Proof of Payment (Auto-files to Drive 04)
                  </label>
                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '6px 10px',
                    borderRadius: '6px',
                    border: '1px dashed var(--border)',
                    background: 'var(--bg-secondary)',
                    cursor: 'pointer',
                    fontSize: '11.5px',
                    color: allocPopFile ? '#10b981' : 'var(--text-secondary)'
                  }}>
                    <Upload size={13} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {allocPopFile ? allocPopFile.name : 'Choose PDF / Image (Optional)'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      style={{ display: 'none' }}
                      onChange={(e) => setAllocPopFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              </div>

              {/* Modal Footer Buttons */}
              <div style={{
                borderTop: '1px solid var(--border)',
                paddingTop: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px'
              }}>
                <button
                  type="button"
                  onClick={() => {
                    const it = allocTargetItem;
                    setAllocModalOpen(false);
                    handleOpenIssueModal(it);
                  }}
                  className="btn btn-sm btn-ghost"
                  style={{
                    color: '#f59e0b',
                    border: '1px solid rgba(245, 158, 11, 0.4)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '11.5px'
                  }}
                >
                  <AlertTriangle size={13} />
                  Flag as Issue / Not Found
                </button>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setAllocModalOpen(false)}
                    style={{ border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', borderRadius: '8px', padding: '8px 16px', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSavingAlloc || (!selectedCandidateKey && !manualOrderId)}
                    style={{
                      background: '#0f172a',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '8px 20px',
                      fontSize: '12.5px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontWeight: 700,
                      cursor: (isSavingAlloc || (!selectedCandidateKey && !manualOrderId)) ? 'not-allowed' : 'pointer',
                      opacity: (isSavingAlloc || (!selectedCandidateKey && !manualOrderId)) ? 0.5 : 1,
                      boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                    }}
                  >
                    {isSavingAlloc && <RefreshCw size={13} className="animate-spin" />}
                    <span>{isSavingAlloc ? 'Allocating...' : 'Confirm Allocation'}</span>
                  </button>
                </div>
              </div>

            </form>
          </div>
        </div>,
        document.body
  );
}
