import React from 'react';
import { ArrowLeft, Ticket, Upload, X } from 'lucide-react';

export default function TicketCreateModal({
  PRIORITIES, PROJECT_STAGES, TICKET_TYPES, ROOT_CAUSES = [], LIABILITIES = [], projects = {}, form, formImages, handleCreateTicket, handleFileChange, handlePasteImage, handleProjectSelect, handleRemoveImage, isSubmitting, projectList, setForm, setShowCreateModal, staffOptions,
}) {
  const selectedProjObj = Object.values(projects || {}).find(
    (p) => p && (String(p.id) === String(form.project_id) || String(p.key) === String(form.project_id) || (p.name && p.name === form.project_name))
  );
  const projectOrders = Array.isArray(selectedProjObj?.orders) ? selectedProjObj.orders : [];
  const selectedOrderObj = projectOrders.find((o) => String(o.id) === String(form.order_id));
  const orderItems = Array.isArray(selectedOrderObj?.items) ? selectedOrderObj.items : [];
  const areaSuggestions = Array.from(new Set(orderItems.map((it) => it.area || it.location || it.floor).filter(Boolean)));
  const fittingSuggestions = Array.from(new Set(orderItems.map((it) => [it.code || it.oneOneCode, it.description].filter(Boolean).join(' — ')).filter(Boolean)));
  return (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: '100vw',
          height: '100vh',
          background: 'var(--bg-secondary)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 9999,
          overflow: 'hidden'
        }}>
          {/* Top Sticky Header */}
          <div style={{
            padding: '14px 28px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'var(--bg-primary)',
            flexShrink: 0
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <button 
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="btn btn-ghost"
                style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}
              >
                <ArrowLeft size={16} /> Back to Tickets
              </button>
              <div style={{ height: '24px', width: '1px', background: 'var(--border)' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'var(--bg-info)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Ticket size={20} color="var(--text-info)" />
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)' }}>Log Project Management Ticket</h2>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Record site snags, design revisions, RFIs, or procurement hold-ups</div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button 
                type="button" 
                className="btn btn-ghost" 
                onClick={() => setShowCreateModal(false)}
                style={{ padding: '8px 16px', fontSize: '13px' }}
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={handleCreateTicket}
                className="btn btn-primary" 
                disabled={isSubmitting || !form.title.trim()}
                style={{ padding: '8px 22px', fontWeight: 600, fontSize: '13px' }}
              >
                {isSubmitting ? 'Logging Ticket...' : 'Log Project Ticket'}
              </button>
              <button 
                onClick={() => setShowCreateModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)', padding: '6px', marginLeft: '6px' }}
                title="Close"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Full Screen Scrollable Form Body */}
          <form onSubmit={handleCreateTicket} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', margin: 0 }}>
            <div style={{ padding: '24px 32px', flex: 1, overflowY: 'auto' }}>
              <div style={{
                maxWidth: '1440px',
                margin: '0 auto',
                display: 'grid',
                gridTemplateColumns: 'minmax(440px, 1.25fr) minmax(380px, 1fr)',
                gap: '24px',
                alignItems: 'start'
              }}>
                
                {/* Left Card: Scope & Identification */}
                <div style={{
                  background: 'var(--bg-primary)',
                  borderRadius: '12px',
                  border: '1px solid var(--border)',
                  padding: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '18px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                }}>
                  <h3 style={{ margin: 0, fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-secondary)' }}>
                    Ticket Scope & Identification
                  </h3>

                  {/* Project & Stage Row */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                    <div className="form-row">
                      <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Project *</label>
                      <select
                        className="form-control"
                        required
                        value={form.project_id || form.project_name}
                        onChange={e => handleProjectSelect(e.target.value)}
                        style={{ borderRadius: '8px', padding: '9px 12px', fontSize: '13px' }}
                      >
                        <option value="">Select Target Project...</option>
                        {projectList.map(p => (
                          <option key={p._optKey} value={p.id || p._optKey || p.name || p.projectName}>
                            {p.name || p.projectName} ({p.client || 'Client'})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-row">
                      <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Project Stage</label>
                      <select
                        className="form-control"
                        value={form.stage}
                        onChange={e => setForm(f => ({ ...f, stage: e.target.value }))}
                        style={{ borderRadius: '8px', padding: '9px 12px', fontSize: '13px' }}
                      >
                        {PROJECT_STAGES.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Title */}
                  <div className="form-row">
                    <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Ticket Title / Summary *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Master suite en-suite ceiling cutout misalignment 50mm off..."
                      className="form-control"
                      value={form.title}
                      onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                      style={{ borderRadius: '8px', padding: '10px 14px', fontSize: '13px' }}
                    />
                  </div>

                  {/* Type, Priority, and Status */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '14px' }}>
                    <div className="form-row">
                      <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Ticket Type</label>
                      <select
                        className="form-control"
                        value={form.ticket_type}
                        onChange={e => setForm(f => ({ ...f, ticket_type: e.target.value }))}
                        style={{ borderRadius: '8px', padding: '9px 12px', fontSize: '13px' }}
                      >
                        {TICKET_TYPES.map(t => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-row">
                      <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Priority</label>
                      <select
                        className="form-control"
                        value={form.priority}
                        onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
                        style={{ borderRadius: '8px', padding: '9px 12px', fontSize: '13px' }}
                      >
                        {PRIORITIES.map(p => (
                          <option key={p.value} value={p.value}>{p.label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-row">
                      <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Initial Status</label>
                      <select
                        className="form-control"
                        value={form.status}
                        onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                        style={{ borderRadius: '8px', padding: '9px 12px', fontSize: '13px' }}
                      >
                        <option value="Open">Open / Reported</option>
                        <option value="In progress">In Progress</option>
                        <option value="Awaiting Sign-off">Awaiting Sign-off</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </div>
                  </div>

                  {/* Linked Order, Root Cause & Liability */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
                    <div className="form-row">
                      <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Linked Order (Optional)</label>
                      <select
                        className="form-control"
                        value={form.order_id || ''}
                        onChange={e => setForm(f => ({ ...f, order_id: e.target.value }))}
                        style={{ borderRadius: '8px', padding: '9px 12px', fontSize: '13px' }}
                      >
                        <option value="">General Site / No Specific Order</option>
                        {projectOrders.map(o => (
                          <option key={o.id} value={o.id}>{o.id} — {o.name || 'Order'}</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-row">
                      <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Root Cause</label>
                      <select
                        className="form-control"
                        value={form.root_cause || ''}
                        onChange={e => setForm(f => ({ ...f, root_cause: e.target.value }))}
                        style={{ borderRadius: '8px', padding: '9px 12px', fontSize: '13px' }}
                      >
                        <option value="">Unclassified / Investigating</option>
                        {ROOT_CAUSES.map(rc => (
                          <option key={rc} value={rc}>{rc}</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-row">
                      <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Liability</label>
                      <select
                        className="form-control"
                        value={form.liability || ''}
                        onChange={e => setForm(f => ({ ...f, liability: e.target.value }))}
                        style={{ borderRadius: '8px', padding: '9px 12px', fontSize: '13px' }}
                      >
                        <option value="">TBD</option>
                        {LIABILITIES.map(lb => (
                          <option key={lb} value={lb}>{lb}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Location & Fitting Reference (with Order BOQ Suggestions) */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                    <div className="form-row">
                      <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Location / Room Area</label>
                      <input
                        type="text"
                        list="fault-area-options"
                        placeholder="e.g. Master Bedroom Ensuite - Zone 2"
                        className="form-control"
                        value={form.location_area}
                        onChange={e => setForm(f => ({ ...f, location_area: e.target.value }))}
                        style={{ borderRadius: '8px', padding: '9px 12px', fontSize: '13px' }}
                      />
                      <datalist id="fault-area-options">
                        {areaSuggestions.map((a, idx) => <option key={idx} value={a} />)}
                      </datalist>
                    </div>

                    <div className="form-row">
                      <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Fitting / Luminaire Code</label>
                      <input
                        type="text"
                        list="fault-fitting-options"
                        placeholder="e.g. DL-01 Downlight or TR-04 Track"
                        className="form-control"
                        value={form.fitting_code}
                        onChange={e => setForm(f => ({ ...f, fitting_code: e.target.value }))}
                        style={{ borderRadius: '8px', padding: '9px 12px', fontSize: '13px' }}
                      />
                      <datalist id="fault-fitting-options">
                        {fittingSuggestions.map((ft, idx) => <option key={idx} value={ft} />)}
                      </datalist>
                    </div>
                  </div>

                  {/* Impact: Cost (R) & Schedule Delay (Days) & Target Due Date */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
                    <div className="form-row">
                      <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Cost Variation (ZAR)</label>
                      <input
                        type="number"
                        min="0"
                        step="50"
                        placeholder="0.00"
                        className="form-control"
                        value={form.cost_impact}
                        onChange={e => setForm(f => ({ ...f, cost_impact: e.target.value }))}
                        style={{ borderRadius: '8px', padding: '9px 12px', fontSize: '13px' }}
                      />
                    </div>

                    <div className="form-row">
                      <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Schedule Delay (Days)</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        className="form-control"
                        value={form.schedule_impact_days}
                        onChange={e => setForm(f => ({ ...f, schedule_impact_days: e.target.value }))}
                        style={{ borderRadius: '8px', padding: '9px 12px', fontSize: '13px' }}
                      />
                    </div>

                    <div className="form-row">
                      <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Target Due Date</label>
                      <input
                        type="date"
                        className="form-control"
                        value={form.due_date}
                        onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))}
                        style={{ borderRadius: '8px', padding: '9px 12px', fontSize: '13px' }}
                      />
                    </div>
                  </div>

                  {/* Assigned Staff User & Raised By */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                    <div className="form-row">
                      <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Assigned Staff User</label>
                      <select
                        className="form-control"
                        value={form.assigned_to}
                        onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))}
                        style={{ borderRadius: '8px', padding: '9px 12px', fontSize: '13px' }}
                      >
                        <option value="">-- Select Assigned Staff User --</option>
                        {staffOptions.map(s => (
                          <option key={s.name} value={s.name}>
                            {s.name} {s.role ? `(${s.role})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-row">
                      <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Raised By</label>
                      <input
                        type="text"
                        placeholder="Your Name"
                        className="form-control"
                        value={form.raised_by}
                        onChange={e => setForm(f => ({ ...f, raised_by: e.target.value }))}
                        style={{ borderRadius: '8px', padding: '9px 12px', fontSize: '13px' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Right Card: Description, Site Notes & Attachments */}
                <div style={{
                  background: 'var(--bg-primary)',
                  borderRadius: '12px',
                  border: '1px solid var(--border)',
                  padding: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '18px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                }}>
                  <h3 style={{ margin: 0, fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-secondary)' }}>
                    Description & Visual Attachments
                  </h3>

                  {/* Description & Site Notes with Paste Support */}
                  <div className="form-row" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                    <label className="form-label" style={{ fontWeight: 600, fontSize: '12px', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Description & Site Notes *</span>
                      <span style={{ fontWeight: 400, color: 'var(--text-tertiary)' }}>Paste screenshots with Ctrl+V</span>
                    </label>
                    <textarea
                      rows={6}
                      required
                      placeholder="Describe the issue, defect, contractor query, or variation details in full depth..."
                      className="form-control"
                      value={form.description}
                      onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                      onPaste={handlePasteImage}
                      style={{ borderRadius: '8px', padding: '12px 14px', resize: 'vertical', fontFamily: 'inherit', fontSize: '13px', lineHeight: 1.6 }}
                    />
                  </div>

                  {/* Site Photos & Drawing Upload */}
                  <div className="form-row">
                    <label className="form-label" style={{ fontWeight: 600, fontSize: '12px' }}>Site Photos & Plan Markups</label>
                    <div
                      onPaste={handlePasteImage}
                      onClick={() => document.getElementById('project-ticket-file-input').click()}
                      style={{
                        border: '2px dashed var(--border-strong)',
                        borderRadius: '10px',
                        padding: '24px 20px',
                        textAlign: 'center',
                        background: 'var(--bg-secondary)',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease-in-out'
                      }}
                    >
                      <Upload size={28} color="var(--text-info)" style={{ marginBottom: '6px' }} />
                      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                        Click to upload photos or plan markups
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                        Or paste copied screenshots directly from your clipboard (<kbd style={{ background: 'var(--bg-tertiary)', padding: '2px 6px', borderRadius: '4px', border: '1px solid var(--border)' }}>Ctrl+V</kbd>)
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '3px' }}>
                        PNG, JPG, JPEG, WebP supported
                      </div>
                      <input
                        type="file"
                        id="project-ticket-file-input"
                        multiple
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={handleFileChange}
                      />
                    </div>

                    {formImages.length > 0 && (
                      <div style={{ marginTop: '12px' }}>
                        <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
                          Attached Images ({formImages.length})
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))', gap: '10px' }}>
                          {formImages.map((img, idx) => (
                            <div key={idx} style={{ position: 'relative', height: '80px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border)', boxShadow: '0 1px 2px rgba(0,0,0,0.1)' }}>
                              <img
                                src={img}
                                alt={`preview-${idx}`}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleRemoveImage(idx); }}
                                style={{
                                  position: 'absolute',
                                  top: '4px',
                                  right: '4px',
                                  width: '20px',
                                  height: '20px',
                                  borderRadius: '50%',
                                  background: 'rgba(239, 68, 68, 0.9)',
                                  color: '#fff',
                                  border: 'none',
                                  cursor: 'pointer',
                                  fontSize: '11px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
                                }}
                                title="Remove image"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                </div>

              </div>
            </div>

            {/* Fixed Sticky Footer */}
            <div style={{
              borderTop: '1px solid var(--border)',
              padding: '14px 32px',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px',
              background: 'var(--bg-primary)',
              flexShrink: 0
            }}>
              <button 
                type="button" 
                className="btn btn-ghost" 
                onClick={() => setShowCreateModal(false)}
                style={{ padding: '8px 18px', fontSize: '13px' }}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={isSubmitting || !form.title.trim()}
                style={{ padding: '8px 24px', fontWeight: 600, fontSize: '13px' }}
              >
                {isSubmitting ? 'Logging Ticket...' : 'Log Project Ticket'}
              </button>
            </div>
          </form>
        </div>
  );
}
