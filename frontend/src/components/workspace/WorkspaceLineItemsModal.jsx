import React, { useState, useMemo } from 'react';
import { X, Search, ExternalLink, Package, FileText, ShoppingCart, Truck } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

export default function WorkspaceLineItemsModal({
  modalData,
  onClose,
  navigate,
}) {
  const [itemSearch, setItemSearch] = useState('');

  const items = useMemo(() => {
    const raw = modalData?.items || [];
    const q = itemSearch.trim().toLowerCase();
    if (!q) return raw;
    return raw.filter((it) =>
      `${it.code || ''} ${it.one_one_code || ''} ${it.description || ''} ${it.po_ref || ''} ${it.supplier || ''} ${it.stock_status || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [modalData, itemSearch]);

  if (!modalData) return null;

  const totalValue = (modalData.items || []).reduce((s, it) => s + Number(it.line_total || 0), 0);
  const pastEtaCount = (modalData.items || []).filter((it) => it.eta_state === 'PAST_ETA').length;
  const readyLines = (modalData.items || []).filter((it) => Number(it.stock_available || 0) >= Number(it.qty || 0) && Number(it.qty || 0) > 0).length;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1300,
        padding: '20px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '1040px',
          maxHeight: '88vh',
          background: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 25px 50px -12px rgba(0,0,0,0.28)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 22px',
            borderBottom: '1px solid #e2e8f0',
            background: '#f8fafc',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '15px', color: '#2563eb' }}>
                {modalData.po_number || modalData.document_number || 'Order Details'}
              </span>
              {modalData.pm_name && (
                <span className="badge b-info" style={{ fontSize: '11px' }}>
                  PM: {modalData.pm_name}
                </span>
              )}
              {modalData.stageLabel && (
                <span className="badge b-warning" style={{ fontSize: '11px' }}>
                  {modalData.stageLabel}
                </span>
              )}
            </div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', marginTop: '4px' }}>
              {modalData.quote_name || modalData.project_name || '—'}
              {modalData.client ? <span style={{ fontWeight: 400, color: '#64748b' }}> • {modalData.client}</span> : null}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            style={{ padding: '6px', color: '#64748b' }}
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Summary Strip + Jump Links */}
        <div
          style={{
            padding: '12px 22px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            background: '#ffffff',
          }}
        >
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center', fontSize: '12px' }}>
            <div>
              <span style={{ color: '#64748b' }}>Line Items: </span>
              <strong style={{ color: '#0f172a' }}>{(modalData.items || []).length}</strong>
            </div>
            <div>
              <span style={{ color: '#64748b' }}>Total Value: </span>
              <strong style={{ fontFamily: 'monospace', color: '#0f172a' }}>
                R {formatNum2(modalData.value ?? totalValue)}
              </strong>
            </div>
            {modalData.outstanding !== undefined && (
              <div>
                <span style={{ color: '#64748b' }}>Outstanding: </span>
                <strong style={{ fontFamily: 'monospace', color: '#d97706' }}>
                  R {formatNum2(modalData.outstanding)}
                </strong>
              </div>
            )}
            <div>
              <span style={{ color: '#64748b' }}>Stock Ready: </span>
              <strong style={{ color: '#16a34a' }}>
                {readyLines} / {(modalData.items || []).length}
              </strong>
            </div>
            {pastEtaCount > 0 && (
              <span className="badge b-danger">{pastEtaCount} past ETA</span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {modalData.po_number && (
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => {
                  onClose();
                  navigate('/orders', { state: { openOrderPo: modalData.po_number, projectKey: modalData.project_key } });
                }}
              >
                <FileText size={13} /> Open in Orders <ExternalLink size={11} />
              </button>
            )}
            {modalData.project_key && (
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => {
                  onClose();
                  navigate('/sales-tracker', { state: { projectKey: modalData.project_key } });
                }}
              >
                <Package size={13} /> Sales Tracker <ExternalLink size={11} />
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => {
                onClose();
                navigate('/purchasing');
              }}
            >
              <ShoppingCart size={13} /> Purchasing <ExternalLink size={11} />
            </button>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => {
                onClose();
                navigate('/logistics');
              }}
            >
              <Truck size={13} /> Logistics <ExternalLink size={11} />
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div style={{ padding: '10px 22px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ position: 'relative', maxWidth: '340px' }}>
            <Search size={13} style={{ position: 'absolute', left: '10px', top: '9px', color: '#94a3b8' }} />
            <input
              className="form-control"
              style={{ paddingLeft: '30px', height: '30px', fontSize: '12px', background: '#ffffff' }}
              placeholder="Filter line items by code, description, PO, supplier..."
              value={itemSearch}
              onChange={(e) => setItemSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Read-Only Line Items Table */}
        <div style={{ overflowY: 'auto', flex: 1 }}>
          <table className="table" style={{ fontSize: '12px', margin: 0 }}>
            <thead style={{ position: 'sticky', top: 0, background: '#f8fafc', zIndex: 1 }}>
              <tr>
                <th>Code</th>
                <th>Description</th>
                <th style={{ textAlign: 'right' }}>Qty</th>
                <th style={{ textAlign: 'right' }}>On Hand</th>
                <th style={{ textAlign: 'right' }}>PO Ord / Rec</th>
                <th style={{ textAlign: 'right' }}>Invoiced</th>
                <th>PO Ref / Supplier</th>
                <th>ETA</th>
                <th style={{ textAlign: 'right' }}>Line Total</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>
                    No line items match your filter.
                  </td>
                </tr>
              ) : (
                items.map((it, idx) => (
                  <tr key={it.id || idx}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0f172a' }}>
                      {it.code || it.one_one_code || '—'}
                    </td>
                    <td style={{ maxWidth: '280px' }}>
                      <div style={{ fontWeight: 500, color: '#0f172a' }}>{it.description || '—'}</div>
                      {it.stock_status && it.stock_status !== '—' && (
                        <span style={{ fontSize: '10.5px', color: '#64748b' }}>{it.stock_status}</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{it.qty}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', color: Number(it.stock_available || 0) >= Number(it.qty || 0) ? '#16a34a' : '#64748b' }}>
                      {it.stock_available ?? 0}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                      {it.po_qty_ordered ?? 0} / {it.received_qty ?? 0}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                      {it.invoice_qty ?? 0}
                    </td>
                    <td style={{ fontSize: '11.5px', color: '#334155' }}>
                      {it.po_ref ? <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{it.po_ref}</span> : '—'}
                      {it.supplier ? <div style={{ fontSize: '10.5px', color: '#64748b' }}>{it.supplier}</div> : null}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          it.eta_state === 'PAST_ETA'
                            ? 'b-danger'
                            : it.eta_state === 'RECEIVED'
                            ? 'b-success'
                            : it.eta_state === 'EXPECTED'
                            ? 'b-warning'
                            : 'b-default'
                        }`}
                      >
                        {it.eta || it.eta_state || '—'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>
                      R {formatNum2(it.line_total || 0)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
