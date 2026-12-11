import React from 'react';
import { Sparkles } from 'lucide-react';

export default function OrderPrTab({
  isSubOrderWorkspace,
  setWorkspaceSubTab,
  pmName,
  setPmName,
  setOneOneRep,
  projectManagers,
  division,
  setDivision,
  pmPhone,
  setPmPhone,
  pmEmail,
  setPmEmail,
  orderDate,
  setOrderDate,
  combinedContacts,
  clientContact,
  setClientContact,
  clientCompany,
  setClientCompany,
  clientPhone,
  setClientPhone,
  clientEmail,
  setClientEmail,
  deliveryAddress,
  setDeliveryAddress,
  selectedProjectKey,
  setSelectedProjectKey,
  projects,
  contacts,
  projectFullName,
  setProjectFullName,
  projectTier,
  setProjectTier,
  projectSize,
  setProjectSize,
  billingDetails,
  setBillingDetails,
  quoteName,
  setQuoteName,
  pfNumber,
  setPfNumber,
  pfDate,
  setPfDate,
  projectClass,
  setProjectClass,
  quotationSentDate,
  setQuotationSentDate,
  fileSource,
  setFileSource,
  electrician,
  setElectrician,
  electricianPhone,
  setElectricianPhone,
  contractor,
  setContractor,
  contractorPhone,
  setContractorPhone,
  interiorDesigner,
  setInteriorDesigner,
  interiorDesignerPhone,
  setInteriorDesignerPhone,
}) {
  return (
    <div>
      <fieldset disabled={isSubOrderWorkspace} style={{ border: 'none', padding: 0, margin: 0, minWidth: 0 }}>
        {/* PROJECT REGISTRATION & METADATA VITALS */}
        <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '10px', marginBottom: '12px' }}>
            <h3 style={{ margin: 0, fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-info)' }}>
              📋 Project Registration Form & Metadata Vitals
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                className="btn btn-secondary btn-xs"
                onClick={() => setWorkspaceSubTab('takeoff')}
                style={{ padding: '2px 8px', fontSize: '11px', color: 'var(--text-info)', display: 'flex', alignItems: 'center', gap: '4px' }}
                title="Open Takeoff & Spec Engine to count fixtures and generate items"
              >
                <Sparkles size={11} /> ⚡ Populate from Takeoff & Spec
              </button>
              {isSubOrderWorkspace && (
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#b45309', background: '#fef3c7', border: '1px solid #fde68a', padding: '2px 8px', borderRadius: '6px' }}>
                  Read-Only (Inherited from Master Order)
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* TOP ROW: REP & PM VITALS */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', background: 'rgba(139, 92, 246, 0.05)', padding: '10px', borderRadius: '4px', border: '1px solid rgba(139, 92, 246, 0.15)' }}>
              <div>
                <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-secondary)', marginBottom: '3px', textTransform: 'uppercase' }}>PM Name</label>
                <select
                  className="form-control"
                  style={{ height: '26px', fontSize: '11.5px', padding: '2px 6px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
                  value={pmName}
                  onChange={e => {
                    const val = e.target.value;
                    setPmName(val);
                    setOneOneRep(val);
                    const found = (projectManagers || []).find(pm => pm.name === val);
                    if (found) {
                      setPmPhone(found.phone || '');
                      setPmEmail(found.email || '');
                    }
                    const n = val.toLowerCase();
                    if (n.includes('ryan')) setDivision('MODUS PROFESSIONAL ( Ryan )');
                    else if (n.includes('thando')) setDivision('MODUS SIGNATURE ( Thando )');
                    else if (n.includes('peer') || n.includes('jon') || n.includes('made')) setDivision('MADE ( Jon-Peer)');
                    else if (n.includes('luxe')) setDivision('LUXELINE');
                    else if (n.includes('dani') || n.includes('daniel')) setDivision('MODUS PROJECTS ( Dani )');
                  }}
                >
                  <option value="">Select Project Manager...</option>
                  {(projectManagers || []).map(pm => (
                    <option key={pm.id} value={pm.name}>{pm.name} {pm.active === false ? '(Inactive)' : ''}</option>
                  ))}
                  {pmName && !(projectManagers || []).some(pm => pm.name === pmName) && (
                    <option value={pmName}>{pmName}</option>
                  )}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-secondary)', marginBottom: '3px', textTransform: 'uppercase' }}>Division / Team</label>
                <select
                  className="form-control"
                  style={{ height: '26px', fontSize: '11.5px', padding: '2px 6px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
                  value={division}
                  onChange={e => setDivision(e.target.value)}
                >
                  <option value="">Auto-Detect (PM Name)</option>
                  <option value="MODUS PROFESSIONAL ( Ryan )">MODUS PROFESSIONAL ( Ryan )</option>
                  <option value="MOOD STORES">MOOD STORES</option>
                  <option value="MODUS PROJECTS ( Dani )">MODUS PROJECTS ( Dani )</option>
                  <option value="PROJECTS (Dani own)">PROJECTS (Dani own)</option>
                  <option value="MODUS SIGNATURE ( Thando )">MODUS SIGNATURE ( Thando )</option>
                  <option value="MADE ( Jon-Peer)">MADE ( Jon-Peer)</option>
                  <option value="LUXELINE">LUXELINE</option>
                  <option value="INTERNAL - Office">INTERNAL - Office</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-secondary)', marginBottom: '3px', textTransform: 'uppercase' }}>PM Mobile</label>
                <input
                  type="text"
                  className="form-control"
                  style={{ height: '26px', fontSize: '11.5px', padding: '2px 6px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
                  value={pmPhone}
                  onChange={e => setPmPhone(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-secondary)', marginBottom: '3px', textTransform: 'uppercase' }}>PM Email</label>
                <input
                  type="text"
                  className="form-control"
                  style={{ height: '26px', fontSize: '11.5px', padding: '2px 6px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
                  value={pmEmail}
                  onChange={e => setPmEmail(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '10px', color: 'var(--text-secondary)', marginBottom: '3px', textTransform: 'uppercase' }}>Date Registered</label>
                <input
                  type="text"
                  className="form-control"
                  style={{ height: '26px', fontSize: '11.5px', padding: '2px 6px', background: 'var(--bg-primary)', border: '1px solid var(--border-strong)', color: 'var(--text-primary)' }}
                  value={orderDate}
                  onChange={e => setOrderDate(e.target.value)}
                />
              </div>
            </div>

            {/* MIDDLE SECTION: CUSTOMER DETAILS vs DELIVERY ADDRESS */}
            <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: '15px' }}>
              <div style={{ background: 'rgba(0,0,0,0.1)', padding: '10px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                <span style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--text-info)', display: 'block', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Customer Details
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <div style={{ gridColumn: 'span 2', marginBottom: '2px' }}>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-info)', marginBottom: '2px', fontWeight: 600 }}>Linked Contact (Select to Auto-Fill)</label>
                    <select
                      className="form-control"
                      style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                      value={combinedContacts.find(c => c.name === clientContact)?.name || ''}
                      onChange={e => {
                        const contact = combinedContacts.find(c => c.name === e.target.value);
                        if (contact) {
                          setClientContact(contact.name);
                          setClientCompany(contact.company || '');
                          setClientPhone(contact.phone || '');
                          setClientEmail(contact.email || '');
                        }
                      }}
                    >
                      <option value="">-- Choose from Contacts CRM --</option>
                      {combinedContacts.map(c => (
                        <option key={c.id} value={c.name}>{c.name} ({c.company || 'Private'})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Company Name</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                      value={clientCompany}
                      onChange={e => setClientCompany(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Contact Person</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                      value={clientContact}
                      onChange={e => setClientContact(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Mobile Phone</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                      value={clientPhone}
                      onChange={e => setClientPhone(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Email Address</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                      value={clientEmail}
                      onChange={e => setClientEmail(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div style={{ background: 'rgba(0,0,0,0.1)', padding: '10px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                <span style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--text-info)', display: 'block', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Delivery Details
                </span>
                <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Delivery Address</label>
                <textarea
                  className="form-control"
                  rows={2}
                  style={{ fontSize: '11px', padding: '4px 6px', resize: 'vertical', minHeight: '52px', lineHeight: '1.4' }}
                  value={deliveryAddress}
                  onChange={e => setDeliveryAddress(e.target.value)}
                />
              </div>
            </div>

            {/* LOWER SECTION: PROJECT VITALS vs BILLING DETAILS */}
            <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: '15px' }}>
              <div style={{ background: 'rgba(0,0,0,0.1)', padding: '10px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                <span style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--text-info)', display: 'block', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Project Details
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '8px' }}>
                  <div style={{ gridColumn: 'span 3' }}>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-info)', marginBottom: '2px', fontWeight: 600 }}>Project Name</label>
                    <select
                      className="form-control"
                      style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                      value={selectedProjectKey || Object.keys(projects).find(k => projects[k].name === projectFullName) || ''}
                      onChange={e => {
                        const projKey = e.target.value;
                        setSelectedProjectKey(projKey);
                        const proj = projects[projKey];
                        if (proj) {
                          setProjectFullName(proj.name);
                          setProjectTier(proj.offering || 'Signature');
                          setProjectSize(proj.sqm || '—');
                          setPmName(proj.pm || '');
                          if (proj.deliveryAddress) setDeliveryAddress(proj.deliveryAddress);
                          if (proj.billingDetails) setBillingDetails(proj.billingDetails);
                          if (!clientContact && !clientCompany && proj.client) {
                            setClientContact(proj.client);
                            const contact = contacts.find(c => c.name === proj.client);
                            if (contact) {
                              setClientCompany(contact.company || '');
                              setClientPhone(contact.phone || '');
                              setClientEmail(contact.email || '');
                            }
                          }
                        } else {
                          setProjectFullName('');
                          setProjectTier('');
                          setProjectSize('—');
                          setPmName('');
                          setDeliveryAddress('');
                          setBillingDetails('');
                        }
                      }}
                    >
                      <option value="">-- Client Direct / No Project --</option>
                      {Object.values(projects).filter(p => p.projectType !== 'Client-Direct').map(p => (
                        <option key={p.key} value={p.key}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Project Tier</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                      value={projectTier}
                      onChange={e => setProjectTier(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Project Size (sqm)</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                      value={projectSize}
                      onChange={e => setProjectSize(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '8px' }}>
                  <div style={{ gridColumn: 'span 4' }}>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Quote Name</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                      value={quoteName}
                      onChange={e => setQuoteName(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginTop: '8px', marginBottom: '8px' }}>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>PF Number & Date</label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <input
                        type="text"
                        placeholder="PF Number"
                        className="form-control"
                        style={{ height: '24px', fontSize: '11px', flex: 1, padding: '2px 6px' }}
                        value={pfNumber}
                        onChange={e => setPfNumber(e.target.value)}
                      />
                      <input
                        type="date"
                        className="form-control"
                        style={{ height: '24px', fontSize: '11px', width: '95px', padding: '2px 4px', colorScheme: 'dark' }}
                        value={pfDate}
                        onChange={e => setPfDate(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Project Class</label>
                    <input
                      type="text"
                      className="form-control"
                      style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                      value={projectClass}
                      onChange={e => setProjectClass(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Quotation Sent</label>
                    <input
                      type="date"
                      className="form-control"
                      style={{ height: '24px', fontSize: '11px', padding: '2px 6px', colorScheme: 'dark' }}
                      value={quotationSentDate}
                      onChange={e => setQuotationSentDate(e.target.value)}
                    />
                  </div>
                  <div style={{ gridColumn: 'span 4' }}>
                    <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>
                      <span>File Source</span>
                      {fileSource && (
                        <a
                          href={fileSource.startsWith('http') ? fileSource : `https://${fileSource}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: 'var(--text-info)', textDecoration: 'underline', fontWeight: 600, fontSize: '9.5px' }}
                        >
                          🔗 Open Link
                        </a>
                      )}
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Paste link to file source here..."
                      style={{ height: '24px', fontSize: '11px', padding: '2px 6px' }}
                      value={fileSource}
                      onChange={e => setFileSource(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Electrician Name & Mobile</label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Name"
                        style={{ height: '24px', fontSize: '11px', padding: '2px 6px', flex: 1 }}
                        value={electrician}
                        onChange={e => setElectrician(e.target.value)}
                      />
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Mobile"
                        style={{ height: '24px', fontSize: '11px', padding: '2px 6px', width: '90px' }}
                        value={electricianPhone}
                        onChange={e => setElectricianPhone(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Contractor Name & Mobile</label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Name"
                        style={{ height: '24px', fontSize: '11px', padding: '2px 6px', flex: 1 }}
                        value={contractor}
                        onChange={e => setContractor(e.target.value)}
                      />
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Mobile"
                        style={{ height: '24px', fontSize: '11px', padding: '2px 6px', width: '90px' }}
                        value={contractorPhone}
                        onChange={e => setContractorPhone(e.target.value)}
                      />
                    </div>
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Interior Designer Name & Mobile</label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Designer Name"
                        style={{ height: '24px', fontSize: '11px', padding: '2px 6px', flex: 1 }}
                        value={interiorDesigner}
                        onChange={e => setInteriorDesigner(e.target.value)}
                      />
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Designer Mobile"
                        style={{ height: '24px', fontSize: '11px', padding: '2px 6px', width: '120px' }}
                        value={interiorDesignerPhone}
                        onChange={e => setInteriorDesignerPhone(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ background: 'rgba(0,0,0,0.1)', padding: '10px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                <span style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--text-info)', display: 'block', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Billing Details
                </span>
                <label style={{ display: 'block', fontSize: '9.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>Billing Address & Terms</label>
                <textarea
                  className="form-control"
                  rows={5}
                  style={{ fontSize: '11px', padding: '4px 6px', resize: 'vertical', minHeight: '114px', lineHeight: '1.4' }}
                  value={billingDetails}
                  onChange={e => setBillingDetails(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      </fieldset>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
        {!isSubOrderWorkspace && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setWorkspaceSubTab('takeoff')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            Continue to Takeoff & Spec →
          </button>
        )}
      </div>
    </div>
  );
}
