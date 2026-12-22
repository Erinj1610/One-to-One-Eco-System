import React from 'react';
import { ArrowLeft, Clock, Send, Trash2, X, ZoomIn } from 'lucide-react';

export default function TicketDetailModal({
  PRIORITIES, STATUS_COLUMNS, ROOT_CAUSES = [], LIABILITIES = [], detailAssignedTo, detailCostImpact, detailDueDate, detailResolutionNotes, detailScheduleDelay, detailStatus, detailRootCause = '', detailLiability = '', detailAfterImages = [], setDetailRootCause, setDetailLiability, setDetailAfterImages, onExportPdf, handleAddComment, handleDeleteTicket, handleSaveDetail, isSavingDetail, newComment, selectedTicket, setActiveZoomImage, setDetailAssignedTo, setDetailCostImpact, setDetailDueDate, setDetailResolutionNotes, setDetailScheduleDelay, setDetailStatus, setNewComment, setSelectedTicket, staffOptions,
}) {
  const handleAfterImageUpload = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      if (file.type.startsWith('image/') && setDetailAfterImages) {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (reader.result) setDetailAfterImages((prev) => [...prev, reader.result]);
        };
        reader.readAsDataURL(file);
      }
    });
  };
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
          {/* Fixed Sticky Header */}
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
                className="btn btn-ghost" 
                onClick={() => setSelectedTicket(null)}
                style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}
              >
                <ArrowLeft size={16} /> Back to Tickets
              </button>
              <div style={{ height: '24px', width: '1px', background: 'var(--border)' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  color: 'var(--text-info)',
                  background: 'var(--bg-info)',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '13px'
                }}>
                  {selectedTicket.ticket_number}
                </span>
                <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700 }}>{selectedTicket.title}</h2>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {onExportPdf && (
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={onExportPdf}
                  style={{ border: '1px solid var(--border)', fontSize: '12px', fontWeight: 600 }}
                >
                  Fault Report PDF
                </button>
              )}
              <button 
                onClick={() => setSelectedTicket(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)', padding: '6px' }}
                title="Close"
              >
                <X size={22} />
              </button>
            </div>
          </div>

          {/* Full Screen Scrollable Content Body */}
          <div style={{ padding: '24px 32px', flex: 1, overflowY: 'auto' }}>
            <div style={{
              maxWidth: '1440px',
              margin: '0 auto',
              display: 'grid',
              gridTemplateColumns: 'minmax(480px, 1.4fr) minmax(360px, 1fr)',
              gap: '24px',
              alignItems: 'start'
            }}>
              
              {/* Left Column: Meta, Description, Photos, Discussion */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                
                {/* Meta Attributes Panel */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))',
                  gap: '14px',
                  padding: '18px',
                  background: 'var(--bg-primary)',
                  borderRadius: '12px',
                  border: '1px solid var(--border)',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                }}>
                  <div>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', fontWeight: 700 }}>PROJECT</span>
                    <strong style={{ fontSize: '13px' }}>{selectedTicket.project_name || 'General'}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', fontWeight: 700 }}>ASSIGNED USER</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                      <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: selectedTicket.assigned_to ? 'rgba(59, 130, 246, 0.2)' : 'var(--bg-secondary)', color: selectedTicket.assigned_to ? 'var(--text-info)' : 'var(--text-tertiary)', fontSize: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                        {(selectedTicket.assigned_to || selectedTicket.pm_name || '?')[0].toUpperCase()}
                      </div>
                      <strong style={{ fontSize: '13px', color: selectedTicket.assigned_to ? 'var(--text-primary)' : 'var(--text-tertiary)' }}>
                        {selectedTicket.assigned_to || 'Unassigned'}
                      </strong>
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', fontWeight: 700 }}>ASSIGNED PM</span>
                    <strong style={{ fontSize: '13px' }}>{selectedTicket.pm_name || 'Unassigned'}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', fontWeight: 700 }}>PROJECT STAGE</span>
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{selectedTicket.stage}</span>
                  </div>
                  <div>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', fontWeight: 700 }}>TICKET TYPE</span>
                    <span className="badge b-default" style={{ marginTop: '3px', display: 'inline-block', fontSize: '11px' }}>
                      {selectedTicket.ticket_type}
                    </span>
                  </div>
                  {selectedTicket.order_id && (
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', fontWeight: 700 }}>LINKED ORDER</span>
                      <strong style={{ fontSize: '13px', fontFamily: 'monospace', color: '#2563eb' }}>{selectedTicket.order_id}</strong>
                    </div>
                  )}
                  {(selectedTicket.root_cause || detailRootCause) && (
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', fontWeight: 700 }}>ROOT CAUSE</span>
                      <strong style={{ fontSize: '12.5px' }}>{detailRootCause || selectedTicket.root_cause}</strong>
                    </div>
                  )}
                  {(selectedTicket.liability || detailLiability) && (
                    <div>
                      <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', fontWeight: 700 }}>LIABILITY</span>
                      <strong style={{ fontSize: '12.5px' }}>{detailLiability || selectedTicket.liability}</strong>
                    </div>
                  )}
                  <div>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', fontWeight: 700 }}>PRIORITY</span>
                    <span className={`badge ${PRIORITIES.find(p => p.value === selectedTicket.priority)?.badge || 'b-default'}`} style={{ marginTop: '3px', display: 'inline-block', fontSize: '11px' }}>
                      {selectedTicket.priority}
                    </span>
                  </div>
                  <div>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', fontWeight: 700 }}>STATUS</span>
                    <span className={`badge ${STATUS_COLUMNS.find(c => c.id === selectedTicket.status)?.badge || 'b-default'}`} style={{ marginTop: '3px', display: 'inline-block', fontSize: '11px' }}>
                      {selectedTicket.status}
                    </span>
                  </div>
                  <div>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', display: 'block', fontWeight: 700 }}>RAISED BY</span>
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{selectedTicket.raised_by || 'Staff'}</span>
                  </div>
                </div>

                {/* Location & Fitting Reference */}
                {(selectedTicket.location_area || selectedTicket.fitting_code) && (
                  <div style={{ display: 'flex', gap: '16px', padding: '12px 18px', background: 'var(--bg-primary)', borderRadius: '10px', border: '1px solid var(--border)', fontSize: '13px' }}>
                    {selectedTicket.location_area && (
                      <div><strong>Location:</strong> {selectedTicket.location_area}</div>
                    )}
                    {selectedTicket.fitting_code && (
                      <div><strong>Fitting Code:</strong> <span style={{ fontFamily: 'monospace' }}>{selectedTicket.fitting_code}</span></div>
                    )}
                  </div>
                )}

                {/* Description */}
                <div style={{ background: 'var(--bg-primary)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                  <h4 style={{ margin: '0 0 10px 0', fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 700 }}>
                    Description & Site Details
                  </h4>
                  <div style={{
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    padding: '16px 18px',
                    fontSize: '13px',
                    lineHeight: 1.6,
                    whiteSpace: 'pre-wrap'
                  }}>
                    {selectedTicket.description || 'No additional details logged.'}
                  </div>
                </div>

                {/* Photos & Markups Gallery */}
                {((selectedTicket.attachments && selectedTicket.attachments.length > 0) || (selectedTicket.images && selectedTicket.images.length > 0)) && (
                  <div style={{ background: 'var(--bg-primary)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                    <h4 style={{ margin: '0 0 12px 0', fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 700 }}>
                      Site Photos & Attachments ({((selectedTicket.attachments || selectedTicket.images)).length})
                    </h4>
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                      {(selectedTicket.attachments || selectedTicket.images).map((imgUrl, i) => (
                        <div 
                          key={i} 
                          style={{ position: 'relative', cursor: 'pointer' }}
                          onClick={() => setActiveZoomImage(imgUrl)}
                        >
                          <img
                            src={imgUrl}
                            alt={`site-photo-${i}`}
                            style={{
                              width: '140px',
                              height: '105px',
                              objectFit: 'cover',
                              borderRadius: '8px',
                              border: '1px solid var(--border)'
                            }}
                          />
                          <div style={{
                            position: 'absolute',
                            bottom: '6px',
                            right: '6px',
                            background: 'rgba(0,0,0,0.65)',
                            borderRadius: '4px',
                            padding: '3px 6px',
                            color: '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '11px'
                          }}>
                            <ZoomIn size={12} /> View
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Discussion / Site Updates Timeline */}
                <div style={{ background: 'var(--bg-primary)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                  <h4 style={{ margin: '0 0 12px 0', fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 700 }}>
                    Discussion & Site Updates ({(selectedTicket.comments || []).length})
                  </h4>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '14px', maxHeight: '260px', overflowY: 'auto' }}>
                    {(selectedTicket.comments || []).map((comm, idx) => (
                      <div key={idx} style={{ padding: '12px 16px', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
                          <strong style={{ color: 'var(--text-primary)' }}>{comm.sender}</strong>
                          <span>{comm.date}</span>
                        </div>
                        <div style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{comm.text}</div>
                      </div>
                    ))}

                    {(selectedTicket.comments || []).length === 0 && (
                      <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', fontStyle: 'italic', padding: '8px 0' }}>
                        No discussion notes logged yet.
                      </div>
                    )}
                  </div>

                  <form onSubmit={handleAddComment} style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      placeholder="Add an update or site comment..."
                      className="form-control"
                      value={newComment}
                      onChange={e => setNewComment(e.target.value)}
                      style={{ borderRadius: '8px', fontSize: '13px', padding: '9px 12px' }}
                    />
                    <button type="submit" className="btn btn-primary" disabled={!newComment.trim()} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 18px', fontWeight: 600 }}>
                      <Send size={14} /> Send
                    </button>
                  </form>
                </div>
              </div>

              {/* Right Column: Resolution Actions & Impact */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                
                {/* Resolution Workflow Box */}
                <div style={{
                  padding: '20px',
                  background: 'var(--bg-primary)',
                  borderRadius: '12px',
                  border: '1px solid var(--border)',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                }}>
                  <h4 style={{ margin: '0 0 14px 0', fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Clock size={18} color="var(--text-info)" />
                    Resolution Workflow
                  </h4>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
                    <div>
                      <label className="form-label" style={{ fontSize: '11.5px', fontWeight: 600 }}>Root Cause</label>
                      <select
                        className="form-control"
                        value={detailRootCause}
                        onChange={e => setDetailRootCause && setDetailRootCause(e.target.value)}
                        style={{ fontSize: '12.5px', borderRadius: '8px', padding: '7px 10px' }}
                      >
                        <option value="">Unclassified</option>
                        {ROOT_CAUSES.map(rc => <option key={rc} value={rc}>{rc}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: '11.5px', fontWeight: 600 }}>Liability</label>
                      <select
                        className="form-control"
                        value={detailLiability}
                        onChange={e => setDetailLiability && setDetailLiability(e.target.value)}
                        style={{ fontSize: '12.5px', borderRadius: '8px', padding: '7px 10px' }}
                      >
                        <option value="">TBD</option>
                        {LIABILITIES.map(lb => <option key={lb} value={lb}>{lb}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="form-row" style={{ marginBottom: '14px' }}>
                    <label className="form-label" style={{ fontSize: '11.5px', fontWeight: 600 }}>After / Verification Photos ({detailAfterImages.length})</label>
                    <input type="file" accept="image/*" multiple onChange={handleAfterImageUpload} style={{ fontSize: '11.5px' }} />
                    {detailAfterImages.length > 0 && (
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
                        {detailAfterImages.map((imgUrl, idx) => (
                          <img
                            key={idx}
                            src={imgUrl}
                            alt={`after-${idx}`}
                            onClick={() => setActiveZoomImage(imgUrl)}
                            style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border)', cursor: 'pointer' }}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="form-row" style={{ marginBottom: '14px' }}>
                    <label className="form-label" style={{ fontSize: '12px', fontWeight: 600 }}>Workflow Status</label>
                    <select
                      className="form-control"
                      value={detailStatus}
                      onChange={e => setDetailStatus(e.target.value)}
                      style={{ fontSize: '13px', borderRadius: '8px', padding: '8px 10px' }}
                    >
                      <option value="Open">Open / Reported</option>
                      <option value="In progress">In Progress</option>
                      <option value="Awaiting Sign-off">Awaiting Sign-off</option>
                      <option value="Resolved">Resolved / Closed</option>
                    </select>
                  </div>

                  {/* Assigned Staff User Selector */}
                  <div className="form-row" style={{ marginBottom: '14px' }}>
                    <label className="form-label" style={{ fontSize: '12px', fontWeight: 600 }}>Assigned Staff User</label>
                    <select
                      className="form-control"
                      value={detailAssignedTo}
                      onChange={e => setDetailAssignedTo(e.target.value)}
                      style={{ fontSize: '13px', borderRadius: '8px', padding: '8px 10px' }}
                    >
                      <option value="">-- Unassigned --</option>
                      {staffOptions.map(s => (
                        <option key={s.name} value={s.name}>
                          {s.name} {s.role ? `(${s.role})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-row" style={{ marginBottom: '14px' }}>
                    <label className="form-label" style={{ fontSize: '12px', fontWeight: 600 }}>Target Due Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={detailDueDate}
                      onChange={e => setDetailDueDate(e.target.value)}
                      style={{ fontSize: '13px', borderRadius: '8px', padding: '8px 10px' }}
                    />
                  </div>

                  <div className="form-row" style={{ marginBottom: '14px' }}>
                    <label className="form-label" style={{ fontSize: '12px', fontWeight: 600 }}>Cost Variation (ZAR)</label>
                    <input
                      type="number"
                      step="50"
                      className="form-control"
                      value={detailCostImpact}
                      onChange={e => setDetailCostImpact(e.target.value)}
                      style={{ fontSize: '13px', borderRadius: '8px', padding: '8px 10px' }}
                    />
                  </div>

                  <div className="form-row" style={{ marginBottom: '14px' }}>
                    <label className="form-label" style={{ fontSize: '12px', fontWeight: 600 }}>Schedule Delay (Days)</label>
                    <input
                      type="number"
                      className="form-control"
                      value={detailScheduleDelay}
                      onChange={e => setDetailScheduleDelay(e.target.value)}
                      style={{ fontSize: '13px', borderRadius: '8px', padding: '8px 10px' }}
                    />
                  </div>

                  <div className="form-row" style={{ marginBottom: '14px' }}>
                    <label className="form-label" style={{ fontSize: '12px', fontWeight: 600 }}>Resolution Actions Taken</label>
                    <textarea
                      rows={4}
                      placeholder="Describe what remedial action was taken or contractor sign-off details..."
                      className="form-control"
                      value={detailResolutionNotes}
                      onChange={e => setDetailResolutionNotes(e.target.value)}
                      style={{ fontSize: '13px', borderRadius: '8px', resize: 'vertical', padding: '10px 12px' }}
                    />
                  </div>

                  <button
                    className="btn btn-primary"
                    onClick={handleSaveDetail}
                    disabled={isSavingDetail}
                    style={{ width: '100%', fontSize: '13px', fontWeight: 600, padding: '10px 14px' }}
                  >
                    {isSavingDetail ? 'Saving...' : 'Save Resolution Updates'}
                  </button>
                </div>

                {/* Delete Ticket Button */}
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: '14px', display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDeleteTicket(selectedTicket.id)}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '6px 12px' }}
                  >
                    <Trash2 size={13} /> Delete Ticket
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
  );
}
