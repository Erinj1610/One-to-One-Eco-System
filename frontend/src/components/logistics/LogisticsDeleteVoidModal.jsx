import React from 'react';
import { AlertCircle, Ban, Trash2 } from 'lucide-react';

export default function LogisticsDeleteVoidModal({
  closeDeleteModal, deleteModalDoc, deleteVoidReason, handleConfirmDeleteOrVoid, isDeletingDoc, setDeleteVoidReason, setSelectedDocId,
}) {
  return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1300,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={closeDeleteModal}
        >
          <div
            style={{
              background: 'var(--bg-primary)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              width: '100%',
              maxWidth: '480px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
              overflow: 'hidden',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '12px' }}>
              {deleteModalDoc.type === 'packing_list' && deleteModalDoc.deliveryNoteId && deleteModalDoc.status !== 'Pending Dispatch' ? (
                <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'rgba(245, 158, 11, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f59e0b', flexShrink: 0 }}>
                  <AlertCircle size={20} />
                </div>
              ) : (
                <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-danger)', flexShrink: 0 }}>
                  {deleteModalDoc.type === 'packing_list' ? <Trash2 size={20} /> : <Ban size={20} />}
                </div>
              )}
              <div>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {deleteModalDoc.type === 'packing_list'
                    ? (deleteModalDoc.deliveryNoteId && deleteModalDoc.status !== 'Pending Dispatch' ? 'Cannot Delete Dispatched Packing List' : 'Delete Packing List')
                    : 'Void & Cancel Delivery Note'}
                </h3>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                  {deleteModalDoc.id}
                </span>
              </div>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '20px' }}>
              {deleteModalDoc.type === 'packing_list' && deleteModalDoc.deliveryNoteId && deleteModalDoc.status !== 'Pending Dispatch' ? (
                <div>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 12px 0', lineHeight: 1.5 }}>
                    This Packing List is linked to official Delivery Note <strong style={{ color: 'var(--text-primary)' }}>{deleteModalDoc.deliveryNoteId}</strong>.
                  </p>
                  <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '12px', fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    To preserve inventory integrity and avoid stock discrepancies, please <strong style={{ color: 'var(--text-danger)' }}>Void or Cancel the Delivery Note</strong> first. Once voided, this packing list returns to Pending Dispatch and can then be edited or removed.
                  </div>
                </div>
              ) : deleteModalDoc.type === 'packing_list' ? (
                <div>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 14px 0', lineHeight: 1.5 }}>
                    Are you sure you want to permanently delete this Packing List?
                  </p>
                  <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '12px', marginBottom: '14px', fontSize: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Project:</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{deleteModalDoc.projectName}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Order / PO:</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{deleteModalDoc.orderId}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Total Units:</span>
                      <span style={{ fontWeight: 600, color: 'var(--text-info)' }}>
                        {deleteModalDoc.items?.length || 0} lines ({(deleteModalDoc.items || []).reduce((s, i) => s + (Number(i.qtyDelivered) || 0), 0)} pcs)
                      </span>
                    </div>
                  </div>
                  <p style={{ fontSize: '11.5px', color: 'var(--text-tertiary)', margin: 0 }}>
                    ⚠️ All packed items in this document will immediately be restored to unallocated order stock.
                  </p>
                </div>
              ) : (
                <div>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 12px 0', lineHeight: 1.5 }}>
                    Voiding Delivery Note <strong style={{ color: 'var(--text-primary)' }}>{deleteModalDoc.id}</strong> will reverse all delivered quantities on the order and release linked packing lists back to Pending Dispatch.
                  </p>
                  <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Reason for Cancellation / Void:
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    style={{ width: '100%', height: '36px', fontSize: '12.5px' }}
                    value={deleteVoidReason}
                    onChange={e => setDeleteVoidReason(e.target.value)}
                    placeholder="e.g. Dispatched by mistake, customer reschedule, damaged in transit"
                  />
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', background: 'var(--bg-secondary)', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              {deleteModalDoc.type === 'packing_list' && deleteModalDoc.deliveryNoteId && deleteModalDoc.status !== 'Pending Dispatch' ? (
                <>
                  <button className="btn btn-ghost btn-sm" onClick={closeDeleteModal}>
                    Close
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const dnId = deleteModalDoc.deliveryNoteId;
                      closeDeleteModal();
                      setSelectedDocId(dnId);
                    }}
                  >
                    View Delivery Note
                  </button>
                </>
              ) : (
                <>
                  <button className="btn btn-ghost btn-sm" onClick={closeDeleteModal} disabled={isDeletingDoc}>
                    Cancel
                  </button>
                  <button
                    className="btn btn-sm"
                    style={{ background: 'var(--text-danger)', color: 'white', border: 'none', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
                    onClick={handleConfirmDeleteOrVoid}
                    disabled={isDeletingDoc}
                  >
                    {isDeletingDoc ? 'Processing...' : (deleteModalDoc.type === 'packing_list' ? 'Delete Permanently' : 'Confirm Void & Reverse')}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
  );
}
