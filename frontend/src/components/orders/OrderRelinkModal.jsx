import React from 'react';

export default function OrderRelinkModal({
  combinedContacts, linkClient, linkModalItem, linkProjectKey, linkProjectSearch, moveOrder, projects, setLinkClient, setLinkModalItem, setLinkProjectKey, setLinkProjectSearch,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, animation: 'fadeIn 0.2s ease'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '440px', overflow: 'hidden' }}>
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="card-title">Link / Shift: {linkModalItem.id}</div>
              <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setLinkModalItem(null)}>✕</button>
            </div>
            
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Linked Project</label>
                <input
                  type="text"
                  placeholder="🔍 Filter project name..."
                  className="form-control"
                  style={{ marginBottom: '6px', fontSize: '12px', padding: '6px 10px', height: '30px' }}
                  value={linkProjectSearch}
                  onChange={e => {
                    const search = e.target.value;
                    setLinkProjectSearch(search);
                    const filtered = Object.values(projects).filter(p => p.projectType !== 'Client-Direct' && p.name.toLowerCase().includes(search.toLowerCase()));
                    if (filtered.length > 0) {
                      const nextKey = filtered[0].key;
                      setLinkProjectKey(nextKey);
                      if (!linkClient && filtered[0].client) {
                        setLinkClient(filtered[0].client);
                      }
                    }
                  }}
                />
                <select 
                  className="form-control" 
                  value={linkProjectKey} 
                  onChange={e => {
                    const nextKey = e.target.value;
                    setLinkProjectKey(nextKey);
                    if (nextKey && !linkClient) {
                      const proj = projects[nextKey];
                      if (proj && proj.client) {
                        setLinkClient(proj.client);
                      }
                    }
                  }}
                >
                  <option value="">-- Client Direct / No Project --</option>
                  {Object.values(projects)
                    .filter(p => p.projectType !== 'Client-Direct' && p.name.toLowerCase().includes(linkProjectSearch.toLowerCase()))
                    .map(p => (
                      <option key={p.key} value={p.key}>{p.name}</option>
                    ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Linked Client (Contact)</label>
                <select 
                  className="form-control" 
                  value={linkClient} 
                  onChange={e => setLinkClient(e.target.value)}
                >
                  <option value="">-- Select Client --</option>
                  {combinedContacts.map(c => (
                    <option key={c.id} value={c.name}>{c.name} ({c.company || 'Private'})</option>
                  ))}
                </select>
              </div>

              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', background: 'var(--bg-secondary)', padding: '10px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                <strong>Linking Note:</strong> Orders can be assigned any custom client while remaining linked to their project.
              </div>
            </div>

            <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 20px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="btn" onClick={() => setLinkModalItem(null)}>Cancel</button>
              <button 
                type="button" 
                className="btn btn-primary"
                onClick={() => {
                  const targetClient = combinedContacts.find(c => c.name === linkClient) || {};
                  const oldProjectKey = linkModalItem.projectKey;
                  
                  // Compute target project key
                  let newProjectKey = linkProjectKey;
                  if (!newProjectKey) {
                    // Client direct - No Project
                    if (!linkClient) {
                      alert('Please select a client to link to if unlinking from a project.');
                      return;
                    }
                    newProjectKey = `client-${linkClient.toLowerCase().trim().replace(/\s+/g, '-')}`;
                  }
                  
                  moveOrder(
                    linkModalItem.id,
                    oldProjectKey,
                    newProjectKey,
                    linkClient,
                    targetClient.company || '',
                    targetClient.phone || '',
                    targetClient.email || ''
                  );
                  
                  setLinkModalItem(null);
                  alert(`Successfully shifted order ${linkModalItem.id}!`);
                }}
              >
                Save & Link Document
              </button>
            </div>
          </div>
        </div>
  );
}
