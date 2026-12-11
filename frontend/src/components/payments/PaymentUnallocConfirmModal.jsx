import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { createPortal } from 'react-dom';

export default function PaymentUnallocConfirmModal({
  handleUnallocate, isDeletingAlloc, setUnallocConfirmId, setUnallocConfirmReceiptNo, unallocConfirmId, unallocConfirmReceiptNo,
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
            maxWidth: '420px',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.45)',
            border: '1px solid var(--border)',
            background: 'var(--bg-card, #ffffff)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#ef4444', marginBottom: '12px' }}>
              <AlertTriangle size={22} />
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Confirm Unallocation
              </h3>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 16px 0' }}>
              Are you sure you want to remove this payment allocation{unallocConfirmReceiptNo ? ` from ${unallocConfirmReceiptNo}` : ''}? The allocated amount will be returned to the unallocated pool.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => {
                  setUnallocConfirmId(null);
                  setUnallocConfirmReceiptNo('');
                }}
                className="btn btn-sm btn-ghost"
              >
                Cancel
              </button>
              <button
                onClick={() => handleUnallocate(unallocConfirmId, unallocConfirmReceiptNo)}
                disabled={isDeletingAlloc}
                className="btn btn-sm"
                style={{ background: '#ef4444', color: '#fff', border: 'none', fontWeight: 700 }}
              >
                {isDeletingAlloc ? 'Unallocating...' : 'Yes, Unallocate'}
              </button>
            </div>
          </div>
        </div>,
        document.body
  );
}
