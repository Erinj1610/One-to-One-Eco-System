import React from 'react';

export default function PipelineCreateLeadModal({
  clientSearch, filteredContactsLookup, handleCreateLead, newContactData, newLeadForm, setClientSearch, setNewContactData, setNewLeadForm, setShowContactDropdown, setShowCreateModal, setShowNewContactForm, showContactDropdown, showNewContactForm,
}) {
  return (
        <div className="modal-bg active" onClick={() => { setShowCreateModal(false); setShowContactDropdown(false); setShowNewContactForm(false); }}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '580px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="modal-head">
              <div className="modal-title" style={{ fontWeight: 700 }}>Initialize Pipeline Lead</div>
              <button className="modal-close" onClick={() => { setShowCreateModal(false); setShowContactDropdown(false); setShowNewContactForm(false); }}>✕</button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              
              <div className="form-row" style={{ margin: 0 }}>
                <label className="form-label">Project / Deal Title *</label>
                <input 
                  className="form-control" 
                  placeholder="e.g. Steyn City Penthouse"
                  value={newLeadForm.title} 
                  onChange={e => setNewLeadForm(f => ({ ...f, title: e.target.value }))}
                />
              </div>

              {/* Smart Client Lookup */}
              <div className="form-row" style={{ margin: 0, position: 'relative' }}>
                <label className="form-label">Client Name * (Smart Lookup Search)</label>
                <div style={{ position: 'relative' }}>
                  <input 
                    className="form-control" 
                    placeholder="Search existing clients or enter new name..."
                    value={clientSearch} 
                    onChange={e => {
                      setClientSearch(e.target.value);
                      setNewLeadForm(f => ({ ...f, client: e.target.value }));
                      setShowContactDropdown(true);
                      setShowNewContactForm(false);
                    }}
                    onFocus={() => setShowContactDropdown(true)}
                  />
                  {showContactDropdown && clientSearch && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', zIndex: 100, maxHeight: '180px', overflowY: 'auto', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }}>
                      {filteredContactsLookup.map(c => (
                        <div 
                          key={c.id} 
                          className="clickable"
                          onClick={() => {
                            setNewLeadForm(f => ({ ...f, client: c.name }));
                            setClientSearch(c.name);
                            setShowContactDropdown(false);
                            setShowNewContactForm(false);
                          }}
                          style={{ padding: '8px 12px', fontSize: '11.5px', borderBottom: '0.5px solid var(--border)' }}
                        >
                          👤 <strong>{c.name}</strong> <span style={{ color: 'var(--text-tertiary)', fontSize: '10.5px' }}>({c.company})</span>
                        </div>
                      ))}
                      {filteredContactsLookup.length === 0 && (
                        <div 
                          className="clickable"
                          onClick={() => {
                            setShowContactDropdown(false);
                            setShowNewContactForm(true);
                          }}
                          style={{ padding: '10px 12px', fontSize: '11.5px', color: 'var(--text-info)', fontWeight: 600, borderBottom: '0.5px solid var(--border)' }}
                        >
                          ✨ Create New Client directory entry: "{clientSearch}"
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* On-The-Fly Client Creation */}
              {showNewContactForm && (
                <div className="card animation-fade-in" style={{ margin: 0, background: 'var(--bg-secondary)', border: '1.5px dashed var(--border-info)', padding: '12px' }}>
                  <div className="section-label" style={{ marginBottom: '6px', color: 'var(--text-info)' }}>
                    ✨ Client on-the-fly directory Creation Form
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div className="row-2">
                      <div className="form-row" style={{ margin: 0 }}>
                        <label className="form-label" style={{ fontSize: '10px' }}>Company Name</label>
                        <input 
                          className="form-control" 
                          style={{ padding: '5px 8px', fontSize: '11px' }}
                          placeholder="e.g. Venter Architects"
                          value={newContactData.company}
                          onChange={e => setNewContactData(c => ({ ...c, company: e.target.value }))}
                        />
                      </div>
                      <div className="form-row" style={{ margin: 0 }}>
                        <label className="form-label" style={{ fontSize: '10px' }}>Client Type</label>
                        <select 
                          className="form-control" 
                          style={{ padding: '4px 8px', fontSize: '11px' }}
                          value={newContactData.type}
                          onChange={e => setNewContactData(c => ({ ...c, type: e.target.value }))}
                        >
                          <option>Architect</option>
                          <option>Developer</option>
                          <option>Interior</option>
                          <option>Private</option>
                        </select>
                      </div>
                    </div>
                    <div className="row-2">
                      <div className="form-row" style={{ margin: 0 }}>
                        <label className="form-label" style={{ fontSize: '10px' }}>Email Address</label>
                        <input 
                          className="form-control" 
                          style={{ padding: '5px 8px', fontSize: '11px' }}
                          placeholder="sarah@company.co.za"
                          value={newContactData.email}
                          onChange={e => setNewContactData(c => ({ ...c, email: e.target.value }))}
                        />
                      </div>
                      <div className="form-row" style={{ margin: 0 }}>
                        <label className="form-label" style={{ fontSize: '10px' }}>Phone Number</label>
                        <input 
                          className="form-control" 
                          style={{ padding: '5px 8px', fontSize: '11px' }}
                          placeholder="082 456 7890"
                          value={newContactData.phone}
                          onChange={e => setNewContactData(c => ({ ...c, phone: e.target.value }))}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Mandatory next action inputs (Section 3 rule) */}
              <div className="card" style={{ margin: 0, padding: '12px', background: '#f8fafc', border: '1.5px solid var(--border-info)' }}>
                <div className="section-label" style={{ marginBottom: '6px', color: 'var(--text-info)' }}>
                  🎯 MANDATORY ACTION DRIVER FIELDS
                </div>
                <div className="row-2">
                  <div className="form-row" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '11px' }}>Project Next Step Action *</label>
                    <input 
                      className="form-control" 
                      style={{ padding: '5px 8px', fontSize: '11px' }}
                      placeholder="e.g. Confirm glass layouts layout"
                      value={newLeadForm.nextAction} 
                      onChange={e => setNewLeadForm(f => ({ ...f, nextAction: e.target.value }))}
                    />
                  </div>
                  <div className="form-row" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '11px' }}>Next Action Target Due Date *</label>
                    <input 
                      type="date"
                      className="form-control" 
                      style={{ padding: '4px 8px', fontSize: '11px' }}
                      value={newLeadForm.nextActionDate} 
                      onChange={e => setNewLeadForm(f => ({ ...f, nextActionDate: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              {/* Split Values */}
              <div className="row-2">
                <div className="form-row" style={{ margin: 0 }}>
                  <label className="form-label">Design Fee Value (Rand) *</label>
                  <input 
                    className="form-control" 
                    type="number"
                    placeholder="e.g. 120000"
                    value={newLeadForm.designValue} 
                    onChange={e => setNewLeadForm(f => ({ ...f, designValue: e.target.value }))}
                  />
                </div>
                <div className="form-row" style={{ margin: 0 }}>
                  <label className="form-label">Potential Product Value (Rand) *</label>
                  <input 
                    className="form-control" 
                    type="number"
                    placeholder="e.g. 160000"
                    value={newLeadForm.productValue} 
                    onChange={e => setNewLeadForm(f => ({ ...f, productValue: e.target.value }))}
                  />
                </div>
              </div>

              {/* PM Lead Owner & Offering */}
              <div className="row-2">
                <div className="form-row" style={{ margin: 0 }}>
                  <label className="form-label">Lead Owner (Assigned PM)</label>
                  <select 
                    className="form-control"
                    value={newLeadForm.owner}
                    onChange={e => setNewLeadForm(f => ({ ...f, owner: e.target.value }))}
                  >
                    <option>Dani</option>
                    <option>Martin</option>
                    <option>Alex</option>
                    <option>Sarah</option>
                  </select>
                </div>
                <div className="form-row" style={{ margin: 0 }}>
                  <label className="form-label">Offering Offering Tier</label>
                  <select 
                    className="form-control"
                    value={newLeadForm.offering}
                    onChange={e => setNewLeadForm(f => ({ ...f, offering: e.target.value }))}
                  >
                    <option>Signature</option>
                    <option>Modus</option>
                    <option>Professional</option>
                  </select>
                </div>
              </div>

              {/* Probability & Priority */}
              <div className="row-2">
                <div className="form-row" style={{ margin: 0 }}>
                  <label className="form-label">Probability (Chance %): {newLeadForm.probability}%</label>
                  <input 
                    type="range"
                    min="0"
                    max="100"
                    className="form-control" 
                    value={newLeadForm.probability} 
                    onChange={e => setNewLeadForm(f => ({ ...f, probability: e.target.value }))}
                  />
                </div>
                <div className="form-row" style={{ margin: 0 }}>
                  <label className="form-label">Importance Priority</label>
                  <select 
                    className="form-control"
                    value={newLeadForm.priority}
                    onChange={e => setNewLeadForm(f => ({ ...f, priority: e.target.value }))}
                  >
                    <option>High</option>
                    <option>Low</option>
                  </select>
                </div>
              </div>

              {/* Est Decision Date */}
              <div className="form-row" style={{ margin: 0 }}>
                <label className="form-label">Estimate Decision Date</label>
                <input 
                  type="date"
                  className="form-control" 
                  value={newLeadForm.estimateApprovalDate} 
                  onChange={e => setNewLeadForm(f => ({ ...f, estimateApprovalDate: e.target.value }))}
                />
              </div>

            </div>
            <div className="modal-footer" style={{ borderTop: '0.5px solid var(--border)' }}>
              <button className="btn btn-ghost" onClick={() => { setShowCreateModal(false); setShowContactDropdown(false); setShowNewContactForm(false); }}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateLead}>Create Pipeline Lead</button>
            </div>
          </div>
        </div>
  );
}
