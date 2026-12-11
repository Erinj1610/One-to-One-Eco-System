import React from 'react';
import { Copy, X } from 'lucide-react';

export default function TakeoffCopySpecModal({
  availableTargetTags, copySourceTag, copyTargetTag, handleExecuteCopySpec, setCopySourceTag, setCopyTargetTag, setShowCustomCopyInput, showCustomCopyInput, specifications,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1100
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '420px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '10px' }}>
            <div className="card-head" style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-primary)' }}>
              <div className="card-title" style={{ fontSize: '13.5px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Copy size={15} style={{ color: 'var(--text-info)' }} /> Copy Specification from {copySourceTag}
              </div>
              <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setCopySourceTag(null)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <label style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                Select the target plan code on this order to duplicate this fitting, pricing, and all attached accessories to:
              </label>

              {!showCustomCopyInput ? (
                <div>
                  {availableTargetTags.length > 0 ? (
                    <select 
                      className="select select-sm"
                      value={copyTargetTag}
                      onChange={e => setCopyTargetTag(e.target.value)}
                      style={{ width: '100%', fontWeight: 600, fontSize: '12.5px', background: 'var(--bg-primary)' }}
                    >
                      <option value="">-- Select a Plan Code on this Order --</option>
                      {availableTargetTags.map(ut => {
                        const isConfigured = Boolean(specifications[ut.tag]?.product);
                        return (
                          <option key={ut.tag} value={ut.tag}>
                            {ut.tag} ({ut.totalQty} {ut.totalQty === 1 ? 'fixture' : 'fixtures'}) {isConfigured ? '— Already Specified (will overwrite)' : '— Pending Spec'}
                          </option>
                        );
                      })}
                    </select>
                  ) : (
                    <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', fontStyle: 'italic', padding: '10px 12px', background: 'var(--bg-primary)', borderRadius: '6px' }}>
                      No other plan codes found on this order. Add additional plan codes in the Count-Up tab first.
                    </div>
                  )}
                  <div style={{ marginTop: '8px', textAlign: 'right' }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => setShowCustomCopyInput(true)}
                      style={{ fontSize: '11px', color: 'var(--text-info)', padding: '2px 6px' }}
                    >
                      + Or enter a custom plan code
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <input 
                    type="text" 
                    placeholder="e.g. DL2, DL3"
                    value={copyTargetTag}
                    onChange={e => setCopyTargetTag(e.target.value.toUpperCase())}
                    style={{ width: '100%', textTransform: 'uppercase', fontFamily: 'monospace', fontWeight: 700, fontSize: '13px' }}
                    className="input input-sm"
                  />
                  <div style={{ marginTop: '8px', textAlign: 'right' }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => setShowCustomCopyInput(false)}
                      style={{ fontSize: '11px', color: 'var(--text-info)', padding: '2px 6px' }}
                    >
                      ← Back to order plan codes dropdown
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div style={{ padding: '12px 18px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setCopySourceTag(null)}>Cancel</button>
              <button className="btn btn-primary btn-sm" onClick={handleExecuteCopySpec} disabled={!copyTargetTag.trim()}>
                Duplicate Spec
              </button>
            </div>
          </div>
        </div>
  );
}
