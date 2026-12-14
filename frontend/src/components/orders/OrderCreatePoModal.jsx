import React from 'react';

export default function OrderCreatePoModal({
  handleCreatePo, isSubmittingPo, newPoForm, poProjectSearch, projects, setNewPoForm, setPoProjectSearch, setShowCreatePoModal,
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
              <div className="card-title">Setup Spec Quotation BOQ</div>
              <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setShowCreatePoModal(false)}>✕</button>
            </div>
            
            <form onSubmit={handleCreatePo}>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Quote / Order Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. General Lighting, Extras 2"
                    value={newPoForm.quote_name || ''} 
                    onChange={e => setNewPoForm({...newPoForm, quote_name: e.target.value})}
                    className="form-control"
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Linked Project</label>
                  <input
                    type="text"
                    placeholder="🔍 Filter project name..."
                    className="form-control"
                    style={{ marginBottom: '6px', fontSize: '12px', padding: '6px 10px', height: '30px' }}
                    value={poProjectSearch}
                    onChange={e => {
                      const search = e.target.value;
                      setPoProjectSearch(search);
                      const filtered = Object.values(projects).filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
                      if (filtered.length > 0) {
                        setNewPoForm(prev => ({ ...prev, projectKey: filtered[0].key }));
                      }
                    }}
                  />
                  <select 
                    className="form-control" 
                    value={projects[newPoForm.projectKey] ? newPoForm.projectKey : (newPoForm.projectKey === 'direct-client' ? 'direct-client' : (Object.keys(projects)[0] || 'direct-client'))} 
                    onChange={e => setNewPoForm({...newPoForm, projectKey: e.target.value})}
                  >
                    <option value="direct-client">-- Client Direct / No Project --</option>
                    {Object.values(projects)
                      .filter(p => (p.name || '').toLowerCase().includes(poProjectSearch.toLowerCase()))
                      .map(p => (
                        <option key={p.key} value={p.key}>{p.name}</option>
                      ))}
                  </select>
                </div>



                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Initial Status</label>
                    <select 
                      className="form-control" 
                      value={newPoForm.status} 
                      onChange={e => setNewPoForm({...newPoForm, status: e.target.value})}
                    >
                      <option>Draft</option>
                      <option>Pending</option>
                      <option>Ongoing</option>
                      <option>Complete</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Delivery ETA</label>
                    <input 
                      type="text" 
                      placeholder="e.g. 28 May"
                      value={newPoForm.eta} 
                      onChange={e => setNewPoForm({...newPoForm, eta: e.target.value})}
                      className="form-control"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 20px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn" disabled={isSubmittingPo} onClick={() => setShowCreatePoModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isSubmittingPo}>
                  {isSubmittingPo ? 'Initializing...' : 'Initialize BOQ & Open Spec 🧠'}
                </button>
              </div>
            </form>
          </div>
        </div>
  );
}
