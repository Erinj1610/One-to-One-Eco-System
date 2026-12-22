import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, Plus } from 'lucide-react';
import { formatZAR } from '../../utils/currency';

export default function DesignLinkedOrdersPanel({ projectKey, projectOrders = [] }) {
  const navigate = useNavigate();

  return (
    <div className="card" style={{ padding: '16px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>Linked Orders &amp; Takeoff Handoff</div>
          <div style={{ fontSize: '12px', color: '#64748b' }}>
            Orders on this project ({projectOrders.length}) — click any order to open Takeoff &amp; BOQ.
          </div>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() => navigate('/orders', { state: { projectKey, openCreateModal: true } })}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
        >
          <Plus size={14} /> Create Order
        </button>
      </div>

      {projectOrders.length === 0 ? (
        <div style={{ fontSize: '12.5px', color: '#64748b', padding: '12px 0' }}>
          No orders created for this project yet. Click <strong>Create Order</strong> to start Takeoff &amp; BOQ.
        </div>
      ) : (
        <table className="table" style={{ width: '100%', fontSize: '12.5px' }}>
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Quote Name</th>
              <th>Status</th>
              <th>Value (Ex VAT)</th>
              <th style={{ textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {projectOrders.map((ord) => (
              <tr key={ord.id || ord.po_number}>
                <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{ord.po_number || ord.id}</td>
                <td>{ord.quote_name || 'Standard Quotation'}</td>
                <td><span className="badge b-default">{ord.status || 'Draft'}</span></td>
                <td style={{ fontFamily: 'monospace' }}>{formatZAR(ord.value || 0)}</td>
                <td style={{ textAlign: 'right' }}>
                  <button
                    type="button"
                    className="btn btn-xs btn-ghost"
                    onClick={() => navigate('/orders', { state: { projectKey, openOrderId: ord.po_number || ord.id } })}
                    style={{ border: '1px solid var(--border)' }}
                  >
                    <ExternalLink size={12} /> Open Order
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
