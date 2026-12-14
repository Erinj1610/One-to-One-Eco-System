import React from 'react';

export default function ProjectCreateOrderModal({
  handleCreateProductOrder, newOrderForm, setNewOrderForm, setShowCreateOrderModal,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, animation: 'fadeIn 0.2s ease'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '400px', overflow: 'hidden' }}>
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="card-title">Create Order</div>
              <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setShowCreateOrderModal(false)}>✕</button>
            </div>
            
            <form onSubmit={handleCreateProductOrder}>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Hardware Supplier</label>
                  <select 
                    className="t-sel" 
                    value={newOrderForm.supplier} 
                    onChange={e => setNewOrderForm({...newOrderForm, supplier: e.target.value})}
                    style={{ fontSize: '13px' }}
                  >
                    <option>Modus Lighting</option>
                    <option>Molecule Dist.</option>
                    <option>Philips Advance</option>
                    <option>Made by 1-to-1</option>
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Items Count</label>
                    <input 
                      type="number" 
                      placeholder="e.g. 15"
                      value={newOrderForm.items} 
                      onChange={e => setNewOrderForm({...newOrderForm, items: e.target.value})}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', color: 'white', fontSize: '13px' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Order Value (ZAR)</label>
                    <input 
                      type="number" 
                      placeholder="e.g. 45000"
                      value={newOrderForm.value} 
                      onChange={e => setNewOrderForm({...newOrderForm, value: e.target.value})}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', color: 'white', fontSize: '13px' }}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Amount Paid (ZAR)</label>
                    <input 
                      type="number" 
                      placeholder="e.g. 20000"
                      value={newOrderForm.paid} 
                      onChange={e => setNewOrderForm({...newOrderForm, paid: e.target.value})}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', color: 'white', fontSize: '13px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Delivery ETA</label>
                    <input 
                      type="text" 
                      placeholder="e.g. 28 May"
                      value={newOrderForm.eta} 
                      onChange={e => setNewOrderForm({...newOrderForm, eta: e.target.value})}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', color: 'white', fontSize: '13px' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Initial Order Status</label>
                  <select 
                    className="t-sel" 
                    value={newOrderForm.status} 
                    onChange={e => setNewOrderForm({...newOrderForm, status: e.target.value})}
                    style={{ fontSize: '13px' }}
                  >
                    <option>Draft</option>
                    <option>Pending</option>
                    <option>Ongoing</option>
                    <option>Complete</option>
                  </select>
                </div>
              </div>

              <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 20px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn" onClick={() => setShowCreateOrderModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Order</button>
              </div>
            </form>
          </div>
        </div>
  );
}
