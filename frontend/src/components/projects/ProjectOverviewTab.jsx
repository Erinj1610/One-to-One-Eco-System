import React from 'react';
import { ClipboardList, Lock, Save, Trash2, User, Users } from 'lucide-react';

export default function ProjectOverviewTab({
  blendedMargin, computedProgress, computedStage, contacts, grandContractValue, handleDeleteProject, handleSaveOverview, id, isLockedForDeletion, isSavingDraft, overviewForm, p, projectManagers, saveStatus, setOverviewForm, setShowCreatePMModal, uniqueContacts,
}) {
  return (
            <div className="animation-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div style={{ 
                background: 'var(--bg-info)', 
                borderRadius: 'var(--radius-md)', 
                padding: '12px 16px', 
                fontSize: '12.5px', 
                color: 'var(--text-info)', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ClipboardList size={14} />
                  <span><strong>Overview Section:</strong> Configure basic project criteria, stakeholder details, and manage the contacts directory.</span>
                </div>
                <button
                  type="button"
                  className={`btn ${saveStatus === 'saved' ? 'btn-success' : 'btn-primary'}`}
                  onClick={handleSaveOverview}
                  disabled={saveStatus === 'saving' || isSavingDraft}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 16px',
                    fontWeight: 600,
                    fontSize: '12px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <Save size={14} />
                  <span>
                    {saveStatus === 'saving' || isSavingDraft 
                      ? 'Saving...' 
                      : saveStatus === 'saved' 
                      ? 'Saved to Database ✓' 
                      : (p.isDraft || id.startsWith('new-project') ? 'Save & Create Project' : 'Save Project Details')}
                  </span>
                </button>
              </div>

              {/* 1. Project Information Details Card */}
              <div className="card" style={{ margin: 0, border: '1px solid var(--border)' }}>
                <div className="card-head" style={{ padding: '12px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
                  <div className="card-title" style={{ fontSize: '13px', color: 'var(--text-info)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ClipboardList size={16} /> Project Information Details
                  </div>
                </div>
                <div className="card-body" style={{ padding: '20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Project Name:</span>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="e.g. Villa Bella"
                      value={overviewForm.name} 
                      onChange={(e) => setOverviewForm(prev => ({ ...prev, name: e.target.value }))} 
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Project Type Workflow:</span>
                    <select 
                      className="form-control" 
                      value={overviewForm.projectType} 
                      onChange={(e) => setOverviewForm(prev => ({ ...prev, projectType: e.target.value }))}
                    >
                      <option value="Design & Orders">Design & Orders</option>
                      <option value="Design-Only">Design-Only</option>
                      <option value="Orders-Only">Orders-Only</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Project Manager:</span>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <select 
                        className="form-control" 
                        value={overviewForm.pm} 
                        onChange={(e) => setOverviewForm(prev => ({ ...prev, pm: e.target.value }))}
                        style={{ flex: 1 }}
                      >
                        {(projectManagers || []).map(pm => (
                          <option key={pm.id} value={pm.name}>{pm.name} {pm.active === false ? '(Inactive)' : ''}</option>
                        ))}
                      </select>
                      <button 
                        type="button" 
                        className="btn btn-primary" 
                        style={{ padding: '8px 12px', height: '36px', minWidth: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', fontWeight: 'bold' }} 
                        onClick={() => setShowCreatePMModal(true)}
                        title="Add New Project Manager"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Current Stage & Progress:</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="badge b-info" style={{ fontSize: '11px', fontWeight: 700 }}>{computedStage}</span>
                      <span style={{ fontSize: '12px', color: 'var(--text-primary)', fontWeight: 600 }}>({computedProgress}%)</span>
                    </div>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', lineHeight: '1.4', marginTop: '2px' }}>
                      ⚙️ Dynamic sync based on design fees and order status
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Start Date:</span>
                    <input 
                      type="date" 
                      className="form-control" 
                      value={overviewForm.start} 
                      onChange={(e) => setOverviewForm(prev => ({ ...prev, start: e.target.value }))} 
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Deadline Date:</span>
                    <input 
                      type="date" 
                      className="form-control" 
                      value={overviewForm.deadline} 
                      onChange={(e) => setOverviewForm(prev => ({ ...prev, deadline: e.target.value }))} 
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Meterage Scope (m²):</span>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={overviewForm.sqm} 
                      onChange={(e) => setOverviewForm(prev => ({ ...prev, sqm: e.target.value }))} 
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Target Margin (%):</span>
                    <input 
                      type="number" 
                      className="form-control" 
                      value={overviewForm.targetMargin} 
                      onChange={(e) => setOverviewForm(prev => ({ ...prev, targetMargin: Number(e.target.value) || 0 }))} 
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', gridColumn: 'span 2' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Delay / Blockers:</span>
                    <select 
                      className="form-control" 
                      value={overviewForm.delay} 
                      onChange={(e) => setOverviewForm(prev => ({ ...prev, delay: e.target.value }))}
                    >
                      <option value="None">None</option>
                      <option value="Awaiting feedback/approval">Awaiting feedback/approval</option>
                      <option value="Supply Chain Blocked">Supply Chain Blocked</option>
                      <option value="Budget Constraint">Budget Constraint</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 2. Client Information Card */}
              <div className="card" style={{ margin: 0, border: '1px solid var(--border)' }}>
                <div className="card-head" style={{ padding: '12px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
                  <div className="card-title" style={{ fontSize: '13px', color: 'var(--text-info)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <User size={16} /> Client Information
                  </div>
                </div>
                <div className="card-body" style={{ padding: '20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Client Name:</span>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={overviewForm.client} 
                      onChange={(e) => {
                        const val = e.target.value;
                        const contact = contacts.find(c => c.name === val);
                        if (contact) {
                          setOverviewForm(prev => ({
                            ...prev,
                            client: val,
                            clientCompany: contact.company || '',
                            clientEmail: contact.email || '',
                            clientPhone: contact.phone || '',
                            billingName: contact.name,
                            billingEmail: contact.email || '',
                            billingPhone: contact.phone || '',
                            billingDetails: `${contact.name}\n${contact.company || ''}`
                          }));
                        } else {
                          setOverviewForm(prev => ({ ...prev, client: val }));
                        }
                      }} 
                      placeholder="Type client name or select..."
                      list="client-datalist"
                    />
                    <datalist id="client-datalist">
                      {uniqueContacts.map(c => (
                        <option key={c.id || c.name} value={c.name}>{c.company && c.company !== c.name ? `${c.company} (${c.type || 'Private'})` : (c.type || 'Private')}</option>
                      ))}
                    </datalist>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Company Name:</span>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={overviewForm.clientCompany} 
                      onChange={(e) => setOverviewForm(prev => ({ ...prev, clientCompany: e.target.value }))} 
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Client Email Address:</span>
                    <input 
                      type="email" 
                      className="form-control" 
                      value={overviewForm.clientEmail} 
                      onChange={(e) => setOverviewForm(prev => ({ ...prev, clientEmail: e.target.value }))} 
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Client Mobile Number:</span>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={overviewForm.clientPhone} 
                      onChange={(e) => setOverviewForm(prev => ({ ...prev, clientPhone: e.target.value }))} 
                    />
                  </div>
                </div>
              </div>

              {/* 3. Project Stakeholders & Billing Details Card */}
              <div className="card" style={{ margin: 0, border: '1px solid var(--border)' }}>
                <div className="card-head" style={{ padding: '12px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
                  <div className="card-title" style={{ fontSize: '13px', color: 'var(--text-info)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Users size={16} /> Project Stakeholders & Billing Details
                  </div>
                </div>
                <div className="card-body" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    
                    {/* Architect Column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderRight: '1px dashed var(--border)', paddingRight: '20px' }}>
                      <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-info)' }}>Architect Details:</span>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Architect Name:</span>
                        <input 
                          type="text" 
                          className="form-control" 
                          value={overviewForm.architectName} 
                          list="architect-datalist"
                          onChange={(e) => {
                            const val = e.target.value;
                            const contact = contacts.find(c => c.name === val);
                            if (contact) {
                              setOverviewForm(prev => ({
                                ...prev,
                                architectName: val,
                                architectCompany: contact.company || '',
                                architectEmail: contact.email || '',
                                architectPhone: contact.phone || ''
                              }));
                            } else {
                              setOverviewForm(prev => ({ ...prev, architectName: val }));
                            }
                          }}
                          placeholder="Type or select architect..."
                        />
                        <datalist id="architect-datalist">
                          {uniqueContacts.filter(c => c.type === 'Architect').map(c => (
                            <option key={c.id || c.name} value={c.name}>{c.company || 'Architect'}</option>
                          ))}
                        </datalist>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Company Name:</span>
                        <input 
                          type="text" 
                          className="form-control" 
                          value={overviewForm.architectCompany} 
                          onChange={(e) => setOverviewForm(prev => ({ ...prev, architectCompany: e.target.value }))} 
                          placeholder="Architect Company"
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Email Address:</span>
                        <input 
                          type="email" 
                          className="form-control" 
                          value={overviewForm.architectEmail} 
                          onChange={(e) => setOverviewForm(prev => ({ ...prev, architectEmail: e.target.value }))} 
                          placeholder="architect@email.com"
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Contact Number:</span>
                        <input 
                          type="text" 
                          className="form-control" 
                          value={overviewForm.architectPhone} 
                          onChange={(e) => setOverviewForm(prev => ({ ...prev, architectPhone: e.target.value }))} 
                          placeholder="Contact Number"
                        />
                      </div>
                    </div>

                    {/* Contractor Column */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-info)' }}>Contractor Details:</span>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Contractor Name:</span>
                        <input 
                          type="text" 
                          className="form-control" 
                          value={overviewForm.contractorName} 
                          list="contractor-datalist"
                          onChange={(e) => {
                            const val = e.target.value;
                            const contact = contacts.find(c => c.name === val);
                            if (contact) {
                              setOverviewForm(prev => ({
                                ...prev,
                                contractorName: val,
                                contractorCompany: contact.company || '',
                                contractorEmail: contact.email || '',
                                contractorPhone: contact.phone || ''
                              }));
                            } else {
                              setOverviewForm(prev => ({ ...prev, contractorName: val }));
                            }
                          }}
                          placeholder="Type or select contractor..."
                        />
                        <datalist id="contractor-datalist">
                          {uniqueContacts.filter(c => c.type === 'Contractor').map(c => (
                            <option key={c.id || c.name} value={c.name}>{c.company || 'Contractor'}</option>
                          ))}
                        </datalist>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Company Name:</span>
                        <input 
                          type="text" 
                          className="form-control" 
                          value={overviewForm.contractorCompany} 
                          onChange={(e) => setOverviewForm(prev => ({ ...prev, contractorCompany: e.target.value }))} 
                          placeholder="Contractor Company"
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Email Address:</span>
                        <input 
                          type="email" 
                          className="form-control" 
                          value={overviewForm.contractorEmail} 
                          onChange={(e) => setOverviewForm(prev => ({ ...prev, contractorEmail: e.target.value }))} 
                          placeholder="contractor@email.com"
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Contact Number:</span>
                        <input 
                          type="text" 
                          className="form-control" 
                          value={overviewForm.contractorPhone} 
                          onChange={(e) => setOverviewForm(prev => ({ ...prev, contractorPhone: e.target.value }))} 
                          placeholder="Contact Number"
                        />
                      </div>
                    </div>
                  </div>

                  <div style={{ borderTop: '1px dashed var(--border)', margin: '10px 0' }}></div>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-info)' }}>Billing Details Override:</span>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Billing Name:</span>
                      <input 
                        type="text" 
                        className="form-control" 
                        value={overviewForm.billingName} 
                        list="billing-datalist"
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === `Use Client Details (${overviewForm.client})` || val === overviewForm.client) {
                            setOverviewForm(prev => ({
                              ...prev,
                              billingName: prev.client || '',
                              billingEmail: prev.clientEmail || '',
                              billingPhone: prev.clientPhone || '',
                              billingDetails: `${prev.client || ''}\n${prev.clientCompany || ''}`
                            }));
                            return;
                          }

                          const contact = contacts.find(c => c.name === val);
                          if (contact) {
                            setOverviewForm(prev => ({
                              ...prev,
                              billingName: contact.name,
                              billingEmail: contact.email || '',
                              billingPhone: contact.phone || '',
                              billingDetails: `${contact.name}\n${contact.company || ''}`
                            }));
                          } else {
                            setOverviewForm(prev => ({ ...prev, billingName: val }));
                          }
                        }} 
                        placeholder="Type billing name or select..."
                      />
                      <datalist id="billing-datalist">
                        {overviewForm.client && <option value={`Use Client Details (${overviewForm.client})`} />}
                        {uniqueContacts.map(c => (
                          <option key={c.id || c.name} value={c.name}>{c.company && c.company !== c.name ? `${c.company} (${c.type || 'Private'})` : (c.type || 'Private')}</option>
                        ))}
                      </datalist>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Billing Email:</span>
                      <input 
                        type="email" 
                        className="form-control" 
                        value={overviewForm.billingEmail} 
                        onChange={(e) => setOverviewForm(prev => ({ ...prev, billingEmail: e.target.value }))} 
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Billing Mobile:</span>
                      <input 
                        type="text" 
                        className="form-control" 
                        value={overviewForm.billingPhone} 
                        onChange={(e) => setOverviewForm(prev => ({ ...prev, billingPhone: e.target.value }))} 
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Full Billing Address:</span>
                    <textarea 
                      className="form-control" 
                      rows={2} 
                      placeholder="Full business legal/VAT billing coordinates"
                      value={overviewForm.billingDetails} 
                      onChange={(e) => setOverviewForm(prev => ({ ...prev, billingDetails: e.target.value }))} 
                    />
                  </div>

                  <div style={{ borderTop: '1px dashed var(--border)', margin: '10px 0' }}></div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>Site Delivery Address:</span>
                    <textarea 
                      className="form-control" 
                      rows={2} 
                      placeholder="Street name, City, Zip Code"
                      value={overviewForm.deliveryAddress} 
                      onChange={(e) => setOverviewForm(prev => ({ ...prev, deliveryAddress: e.target.value }))} 
                    />
                  </div>
                </div>
              </div>

              {/* 4. Project Directory & Finance Contacts Card */}
              <div className="card" style={{ margin: 0, border: '1px solid var(--border)' }}>
                <div className="card-head" style={{ padding: '12px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)' }}>
                  <div className="card-title" style={{ fontSize: '13px', color: 'var(--text-info)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Users size={16} /> Project Directory & Finance Contacts
                  </div>
                </div>
                <div className="card-body" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {(() => {
                    const matchedClient = (contacts || []).find(
                      c => c && ((c.name || '').toLowerCase() === (overviewForm.client || p.client || '').toLowerCase() || (c.company || '').toLowerCase() === (overviewForm.client || p.client || '').toLowerCase())
                    );
                    const pmName = overviewForm.pm || p.pm || 'Dani';
                    const matchedPm = (projectManagers || []).find(pm => (pm.name || '').toLowerCase() === pmName.toLowerCase());
                    const defaultDirectory = [
                      ...(overviewForm.client || p.client ? [{
                        category: 'Project Contact',
                        name: overviewForm.client || p.client || '',
                        company: overviewForm.clientCompany || p.clientCompany || matchedClient?.company || '',
                        role: 'Client Contact',
                        email: overviewForm.clientEmail || p.clientEmail || matchedClient?.email || '',
                        phone: overviewForm.clientPhone || p.clientPhone || matchedClient?.phone || ''
                      }] : []),
                      {
                        category: 'Project Contact',
                        name: pmName,
                        company: '1-to-1 Lighting',
                        role: 'Project Manager',
                        email: matchedPm?.email || `${pmName.toLowerCase().split(' ')[0]}@1-to-1.world`,
                        phone: matchedPm?.phone || ''
                      }
                    ];
                    const directory = Array.isArray(overviewForm.contactsList)
                      ? overviewForm.contactsList
                      : (Array.isArray(p.contactsList) && p.contactsList.length > 0 ? p.contactsList : defaultDirectory);

                    return (
                      <>
                        <div style={{ overflowX: 'auto' }}>
                          <table className="table" style={{ margin: 0, fontSize: '12px', width: '100%' }}>
                            <thead>
                              <tr style={{ textAlign: 'left' }}>
                                <th>Category</th>
                                <th>Name</th>
                                <th>Company</th>
                                <th>Role</th>
                                <th>Email</th>
                                <th>Mobile</th>
                                <th>Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {directory.map((c, idx) => (
                                <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                                  <td>
                                    <span className={`badge ${c.category === 'Payment/Finance' ? 'b-success' : 'b-info'}`} style={{ fontSize: '9.5px', padding: '2px 6px' }}>
                                      {c.category}
                                    </span>
                                  </td>
                                  <td>
                                    <input 
                                      type="text" 
                                      className="form-control form-control-sm" 
                                      style={{ padding: '4px 8px', fontSize: '12px' }}
                                      value={c.name} 
                                      onChange={(e) => {
                                        const updated = directory.map((item, i) => i === idx ? { ...item, name: e.target.value } : item);
                                        setOverviewForm(prev => ({ ...prev, contactsList: updated }));
                                      }}
                                    />
                                  </td>
                                  <td>
                                    <input 
                                      type="text" 
                                      className="form-control form-control-sm" 
                                      style={{ padding: '4px 8px', fontSize: '12px' }}
                                      value={c.company} 
                                      onChange={(e) => {
                                        const updated = directory.map((item, i) => i === idx ? { ...item, company: e.target.value } : item);
                                        setOverviewForm(prev => ({ ...prev, contactsList: updated }));
                                      }}
                                    />
                                  </td>
                                  <td>
                                    <input 
                                      type="text" 
                                      className="form-control form-control-sm" 
                                      style={{ padding: '4px 8px', fontSize: '12px' }}
                                      value={c.role} 
                                      onChange={(e) => {
                                        const updated = directory.map((item, i) => i === idx ? { ...item, role: e.target.value } : item);
                                        setOverviewForm(prev => ({ ...prev, contactsList: updated }));
                                      }}
                                    />
                                  </td>
                                  <td>
                                    <input 
                                      type="text" 
                                      className="form-control form-control-sm" 
                                      style={{ padding: '4px 8px', fontSize: '12px' }}
                                      value={c.email} 
                                      onChange={(e) => {
                                        const updated = directory.map((item, i) => i === idx ? { ...item, email: e.target.value } : item);
                                        setOverviewForm(prev => ({ ...prev, contactsList: updated }));
                                      }}
                                    />
                                  </td>
                                  <td>
                                    <input 
                                      type="text" 
                                      className="form-control form-control-sm" 
                                      style={{ padding: '4px 8px', fontSize: '12px' }}
                                      value={c.phone} 
                                      onChange={(e) => {
                                        const updated = directory.map((item, i) => i === idx ? { ...item, phone: e.target.value } : item);
                                        setOverviewForm(prev => ({ ...prev, contactsList: updated }));
                                      }}
                                    />
                                  </td>
                                  <td>
                                    <button 
                                      type="button"
                                      className="btn btn-ghost btn-sm"
                                      style={{ color: 'var(--text-danger)', padding: '2px 6px', fontSize: '12px' }}
                                      onClick={() => {
                                        const updated = directory.filter((_, cIdx) => cIdx !== idx);
                                        setOverviewForm(prev => ({ ...prev, contactsList: updated }));
                                      }}
                                    >
                                      Remove
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div style={{ display: 'flex', gap: '12px' }}>
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            style={{ border: '1.5px dashed var(--border)', justifyContent: 'center', flex: 1, padding: '8px', fontSize: '12.5px' }}
                            onClick={() => {
                              const updated = [
                                ...directory,
                                { category: 'Project Contact', name: '', company: '', role: '', email: '', phone: '' }
                              ];
                              setOverviewForm(prev => ({ ...prev, contactsList: updated }));
                            }}
                          >
                            + Add Project Contact
                          </button>

                          <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            style={{ border: '1.5px dashed var(--border)', justifyContent: 'center', flex: 1, padding: '8px', fontSize: '12.5px' }}
                            onClick={() => {
                              const updated = [
                                ...directory,
                                { category: 'Payment/Finance', name: '', company: '', role: '', email: '', phone: '' }
                              ];
                              setOverviewForm(prev => ({ ...prev, contactsList: updated }));
                            }}
                          >
                            + Add Payment / Finance Contact
                          </button>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>

              <button 
                type="button"
                className={`btn ${saveStatus === 'saved' ? 'btn-success' : 'btn-primary'}`}
                onClick={handleSaveOverview}
                disabled={saveStatus === 'saving' || isSavingDraft}
                style={{ 
                  width: '100%', 
                  justifyContent: 'center', 
                  padding: '12px', 
                  fontSize: '14px', 
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
                }}
              >
                <Save size={16} />
                <span>
                  {saveStatus === 'saving' || isSavingDraft 
                    ? (p.isDraft || id.startsWith('new-project') ? 'Creating Project in Database...' : 'Saving to Database...') 
                    : saveStatus === 'saved' 
                    ? 'Changes Saved to Database ✓' 
                    : (p.isDraft || id.startsWith('new-project') ? 'Save & Create Project' : 'Save Project Details')}
                </span>
              </button>
              
              <button 
                type="button"
                className="btn"
                onClick={handleDeleteProject}
                style={{ 
                  width: '100%', 
                  justifyContent: 'center', 
                  padding: '10px', 
                  fontSize: '13px', 
                  fontWeight: 600,
                  color: 'var(--text-danger)',
                  border: '1px solid rgba(239, 68, 68, 0.2)',
                  background: 'rgba(239, 68, 68, 0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Trash2 size={14} /> Delete Project {isLockedForDeletion && <Lock size={12} style={{ opacity: 0.6 }} />}
              </button>

              {/* Integrated Plaque & Health Console Below */}
              {!p.isDraft && (
                <div style={{ marginTop: '24px' }}>
                  {/* Project Health Score Card */}
                  <div className="card" style={{ margin: 0, border: '1px solid var(--border)', padding: '16px 20px' }}>
                    <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px', display: 'block' }}>Project Health Scoring</span>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                      <div>
                        <div style={{ display: 'flex', justifyItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', marginBottom: '4px' }}>
                          <span>Deadline Risk Index</span>
                          <span style={{ fontWeight: 600, color: (!p.start || p.start === '—' || p.start === '') ? 'var(--text-secondary)' : (p.status === 'Off track' ? 'var(--text-danger)' : 'var(--text-success)') }}>
                            {(!p.start || p.start === '—' || p.start === '') ? 'No data' : (p.status === 'Off track' ? 'Critical' : 'Stable')}
                          </span>
                        </div>
                        <div style={{ width: '100%', height: '5px', background: 'var(--bg-secondary)', borderRadius: '2.5px' }}>
                          <div style={{ width: (!p.start || p.start === '—' || p.start === '') ? '0%' : (p.status === 'Off track' ? '90%' : '15%'), height: '100%', background: (!p.start || p.start === '—' || p.start === '') ? 'var(--border)' : (p.status === 'Off track' ? 'var(--text-danger)' : 'var(--text-success)'), borderRadius: '2.5px' }} />
                        </div>
                      </div>

                      <div>
                        <div style={{ display: 'flex', justifyItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', marginBottom: '4px' }}>
                          <span>Blended Margin Index</span>
                          <span style={{ fontWeight: 600, color: grandContractValue === 0 ? 'var(--text-secondary)' : blendedMargin < (p.targetMargin || 39) ? 'var(--text-danger)' : 'var(--text-success)' }}>
                            {grandContractValue === 0 ? 'No data' : (blendedMargin < (p.targetMargin || 39) ? 'Under Target' : 'Optimal')}
                          </span>
                        </div>
                        <div style={{ width: '100%', height: '5px', background: 'var(--bg-secondary)', borderRadius: '2.5px' }}>
                          <div style={{ width: grandContractValue === 0 ? '0%' : (blendedMargin < (p.targetMargin || 39) ? '80%' : '100%'), height: '100%', background: grandContractValue === 0 ? 'var(--border)' : (blendedMargin < (p.targetMargin || 39) ? 'var(--text-danger)' : 'var(--text-success)'), borderRadius: '2.5px' }} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
  );
}
