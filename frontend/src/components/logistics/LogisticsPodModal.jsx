import React from 'react';
import { FileCheck, X } from 'lucide-react';

export default function LogisticsPodModal({
  handlePodFileSelect, handleSubmitPod, podFileName, podFileUrl, podReceivedBy, podTargetDoc, setPodReceivedBy, setShowPodModal,
}) {
  return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1300,
            background: 'rgba(0,0,0,0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={e => {
            if (e.target === e.currentTarget) setShowPodModal(false);
          }}
        >
          <div
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              width: '100%',
              maxWidth: '560px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px rgba(0,0,0,0.7)',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileCheck size={17} style={{ color: '#10b981' }} />
                Signed Proof of Delivery (POD) — {podTargetDoc.id}
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowPodModal(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitPod} style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                  Signed / Received By (Site Representative Name)
                </label>
                <input
                  type="text"
                  className="form-control"
                  style={{ height: '34px', fontSize: '12.5px' }}
                  placeholder="Enter full name of person who signed on site..."
                  value={podReceivedBy}
                  onChange={e => setPodReceivedBy(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
                  Upload Scanned Signed DN (Image or PDF)
                </label>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handlePodFileSelect}
                  className="form-control"
                  style={{ padding: '6px', fontSize: '12px' }}
                />
              </div>

              {podFileUrl && (
                <div style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '10px', background: 'var(--bg-primary)', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#10b981', marginBottom: '6px' }}>
                    Attached File: {podFileName || 'Signed_POD'}
                  </div>
                  {podFileUrl.startsWith('data:image') ? (
                    <img src={podFileUrl} alt="Signed POD" style={{ maxWidth: '100%', maxHeight: '220px', borderRadius: '4px' }} />
                  ) : (
                    <a href={podFileUrl} target="_blank" rel="noreferrer" className="btn btn-ghost btn-xs" style={{ color: 'var(--text-info)' }}>
                      Open Attached POD Document
                    </a>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowPodModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" style={{ fontWeight: 700 }}>
                  Save POD & Mark Delivered ✓
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}
