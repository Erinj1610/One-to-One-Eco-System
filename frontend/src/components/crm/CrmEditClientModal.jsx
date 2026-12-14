import React from 'react';
import { Edit3, Trash2 } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

export default function CrmEditClientModal({
  clientLtv, clientTypes, clientYtd, currentContact, deleteClient, editClientData, handleSaveClient, selectedClient, setEditClientData, setIsEditingClient, setSelectedClient,
}) {
  return (
      <div className="modal-bg active" style={{ zIndex: 1100 }}>
        <div className="modal" style={{ width: '550px' }} onClick={e => e.stopPropagation()}>
          <div className="modal-head">
            <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Edit3 size={16} />
              <span>Edit Client Profile</span>
            </div>
            <button className="modal-close" onClick={() => setIsEditingClient(false)}>✕</button>
          </div>
          <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto', padding: '16px' }}>
            <div className="form-row">
              <label className="form-label" style={{ fontWeight: 600 }}>Client Name *</label>
              <input 
                className="form-control" 
                value={editClientData.name} 
                onChange={e => setEditClientData(d => ({ ...d, name: e.target.value }))} 
              />
            </div>
            <div className="form-row">
              <label className="form-label" style={{ fontWeight: 600 }}>Company</label>
              <input 
                className="form-control" 
                value={editClientData.company} 
                onChange={e => setEditClientData(d => ({ ...d, company: e.target.value }))} 
              />
            </div>
            <div className="row-2">
              <div className="form-row">
                <label className="form-label" style={{ fontWeight: 600 }}>Category / Type</label>
                <select 
                  className="form-control" 
                  value={editClientData.type} 
                  onChange={e => setEditClientData(d => ({ ...d, type: e.target.value }))}
                >
                  {clientTypes.map(t => (
                    <option key={t.id || t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <label className="form-label" style={{ fontWeight: 600 }}>Client Satisfaction (NPS 1–10)</label>
                <input 
                  type="number" 
                  min="1" 
                  max="10" 
                  placeholder="e.g. 9"
                  className="form-control" 
                  value={editClientData.nps} 
                  onChange={e => setEditClientData(d => ({ ...d, nps: e.target.value }))} 
                />
              </div>
            </div>
            <div className="row-2">
              <div className="form-row">
                <label className="form-label" style={{ fontWeight: 600 }}>Email</label>
                <input 
                  className="form-control" 
                  value={editClientData.email} 
                  onChange={e => setEditClientData(d => ({ ...d, email: e.target.value }))} 
                />
              </div>
              <div className="form-row">
                <label className="form-label" style={{ fontWeight: 600 }}>Phone</label>
                <input 
                  className="form-control" 
                  value={editClientData.phone} 
                  onChange={e => setEditClientData(d => ({ ...d, phone: e.target.value }))} 
                />
              </div>
            </div>
            <div className="form-row">
              <label className="form-label" style={{ fontWeight: 600 }}>Stated Long-Term Objective / Goal</label>
              <input 
                className="form-control" 
                placeholder="e.g. Expand hospitality lighting portfolio across Western Cape"
                value={editClientData.statedGoal} 
                onChange={e => setEditClientData(d => ({ ...d, statedGoal: e.target.value }))} 
              />
            </div>
            <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '12px', marginTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase' }}>Live Calculated Revenue (Orders + Design Fees)</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  Lifetime Spend: <strong style={{ color: 'var(--text-primary)' }}>R {formatNum2(clientLtv)}</strong> · YTD Spend: <strong style={{ color: 'var(--text-success)' }}>R {formatNum2(clientYtd)}</strong>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button
              className="btn btn-ghost"
              style={{ color: 'var(--text-danger)', display: 'flex', alignItems: 'center', gap: '6px' }}
              onClick={async () => {
                if (!(await window.otoConfirm(`Are you sure you want to delete "${currentContact.name}"?`))) return;
                if (deleteClient) {
                  await deleteClient(selectedClient.id);
                }
                setIsEditingClient(false);
                setSelectedClient(null);
              }}
            >
              <Trash2 size={14} /> Delete Client
            </button>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn" onClick={() => setIsEditingClient(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveClient}>Save Changes</button>
            </div>
          </div>
        </div>
      </div>
  );
}
