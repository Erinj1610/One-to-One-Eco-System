import React from 'react';

export default function ProjectLinkModal({
  contacts, linkClient, linkModalItem, linkProjectKey, moveDesignFee, moveOrder, orders, p, projects, setLinkClient, setLinkModalItem, setLinkProjectKey, uniqueContacts,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '440px', overflow: 'hidden', background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="card-title" style={{ fontSize: '14px', fontWeight: 700 }}>Link / Shift Document: {linkModalItem.id}</div>
              <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setLinkModalItem(null)}>✕</button>
            </div>
            
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Linked Project</label>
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
                  {Object.values(projects).filter(proj => proj.projectType !== 'Client-Direct').map(proj => (
                    <option key={proj.key} value={proj.key}>{proj.name}</option>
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
                  {uniqueContacts.map(c => (
                    <option key={c.id || c.name} value={c.name}>{c.name} ({c.company || c.type || 'Private'})</option>
                  ))}
                </select>
              </div>

              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', background: 'var(--bg-primary)', padding: '10px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                <strong>Linking Note:</strong> Orders and documents can be assigned custom clients while remaining linked to their project.
              </div>
            </div>

            <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 20px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="btn" onClick={() => setLinkModalItem(null)}>Cancel</button>
              <button 
                type="button" 
                className="btn btn-primary"
                onClick={() => {
                  const targetClient = contacts.find(c => c.name === linkClient) || {};
                  const oldProjectKey = p.key;
                  
                  // Compute target project key
                  let newProjectKey = linkProjectKey;
                  if (!newProjectKey) {
                    if (!linkClient) {
                      alert('Please select a client to link to if unlinking from a project.');
                      return;
                    }
                    newProjectKey = `client-${linkClient.toLowerCase().trim().replace(/\s+/g, '-')}`;
                  }

                  const isOrder = orders.some(o => o.id === linkModalItem.id);
                  if (isOrder) {
                    moveOrder(
                      linkModalItem.id,
                      oldProjectKey,
                      newProjectKey,
                      linkClient,
                      targetClient.company || '',
                      targetClient.phone || '',
                      targetClient.email || ''
                    );
                  } else {
                    moveDesignFee(
                      linkModalItem.id,
                      oldProjectKey,
                      newProjectKey,
                      linkClient,
                      targetClient.company || ''
                    );
                  }
                  
                  setLinkModalItem(null);
                  alert(`Successfully shifted document ${linkModalItem.id}!`);
                }}
              >
                Save & Link Document
              </button>
            </div>
          </div>
        </div>
  );
}
