import React from 'react';
import { AlertTriangle, Check, RefreshCw, X } from 'lucide-react';
import { createPortal } from 'react-dom';

export default function PurchasingIssueModal({
  handleArchiveDocument, handleMarkInternal, handleResolveIssue, handleSubmitIssue, isSavingIssue, issueNotes, issueReason, issueTargetItem, setIssueModalOpen, setIssueNotes, setIssueReason,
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
            maxWidth: '480px',
            padding: '24px',
            borderRadius: '12px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
            border: '1px solid rgba(245, 158, 11, 0.3)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ padding: '6px', borderRadius: '8px', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', display: 'flex' }}>
                  <AlertTriangle size={20} />
                </span>
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
                    Flag Issue / Not Found
                  </h3>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                    Doc: <strong style={{ color: 'var(--text-primary)' }}>{issueTargetItem.document_no}</strong> {issueTargetItem.item_code ? `(SKU: ${issueTargetItem.item_code})` : ''}
                  </div>
                </div>
              </div>

              <button
                onClick={() => setIssueModalOpen(false)}
                className="btn btn-xs btn-ghost"
                style={{ color: 'var(--text-tertiary)' }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitIssue} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                  Reason Category
                </label>
                <select
                  value={issueReason}
                  onChange={(e) => setIssueReason(e.target.value)}
                  className="input input-sm"
                  style={{ width: '100%', fontSize: '12.5px' }}
                >
                  <option value="Order Not Found">Order Not Found in System</option>
                  <option value="Internal Purchase">🏢 Internal Company Purchase / Office Expense</option>
                  <option value="Archived (Legacy Order)">📦 Archived (Old Order No Longer on Portal)</option>
                  <option value="SKU Mismatch">SKU / Item Code Mismatch</option>
                  <option value="Quantity / Spec Discrepancy">Quantity / Spec Discrepancy</option>
                  <option value="Requires PM Review">Requires PM / Estimator Review</option>
                  <option value="Duplicate Order Item">Duplicate Order Item</option>
                  <option value="Other">Other / Investigation Needed</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
                  Issue Notes & Explanation
                </label>
                <textarea
                  rows={3}
                  value={issueNotes}
                  onChange={(e) => setIssueNotes(e.target.value)}
                  placeholder="Describe why this document / item cannot be matched or what information is needed..."
                  className="textarea input-sm"
                  style={{ width: '100%', fontSize: '12px', resize: 'vertical' }}
                />
              </div>

              <div style={{
                borderTop: '1px solid var(--border)',
                paddingTop: '14px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px'
              }}>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      const item = issueTargetItem;
                      setIssueModalOpen(false);
                      handleMarkInternal(item);
                    }}
                    className="btn btn-sm btn-ghost"
                    style={{ color: '#8b5cf6', border: '1px solid rgba(139, 92, 246, 0.4)', fontSize: '11px' }}
                    title="Mark this document as internal company purchase"
                  >
                    🏢 Mark Internal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const item = issueTargetItem;
                      setIssueModalOpen(false);
                      handleArchiveDocument(item);
                    }}
                    className="btn btn-sm btn-ghost"
                    style={{ color: 'var(--text-secondary)', border: '1px solid var(--border)', fontSize: '11px' }}
                    title="Archive this document (old order no longer on portal)"
                  >
                    📦 Archive
                  </button>
                  {issueTargetItem.is_flagged_issue && (
                    <button
                      type="button"
                      onClick={() => {
                        setIssueModalOpen(false);
                        handleResolveIssue(issueTargetItem);
                      }}
                      className="btn btn-sm btn-ghost"
                      style={{ color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.3)', fontSize: '11px' }}
                    >
                      <Check size={13} /> Resolve
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setIssueModalOpen(false)}
                    className="btn btn-sm btn-ghost"
                    style={{ border: '1px solid var(--border)' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingIssue}
                    className="btn btn-sm"
                    style={{
                      background: '#f59e0b',
                      color: '#000',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    {isSavingIssue && <RefreshCw size={13} className="animate-spin" />}
                    {isSavingIssue ? 'Saving...' : 'Save Issue Flag'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body
  );
}
