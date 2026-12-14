import React from 'react';
import { AlertCircle, ArrowRightLeft, Calendar, Clock, Download, FileText, Paperclip, Send, Target } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

export default function PipelineLeadDetailModal({
  activeModalTab, contacts, convertToProject, editForm, getDaysBetween, getDaysSinceLastActivity, getLeadRank, getStageSittingDays, getWeightedValue, handleAddNote, handleCompleteNextActionClick, handleQuickMove, handleSaveEdit, handleUploadDoc, isEditing, isStagnant, needsNudge, newNoteText, selected, selectedMockFile, setActiveModalTab, setEditForm, setIsEditing, setNewNoteText, setSelected, setSelectedMockFile, stageColors, stages, targetDurations, todayStr, triggerToast,
}) {
  return (
        <div className="modal-bg active" onClick={() => setSelected(null)}>
          <div 
            className="modal animation-fade-in" 
            onClick={e => e.stopPropagation()} 
            style={{ 
              maxWidth: '750px', 
              width: '90%', 
              maxHeight: '90vh',
              overflow: 'hidden',
              display: 'flex', 
              flexDirection: 'column',
              boxShadow: '0 10px 40px rgba(0,0,0,0.18)', 
              border: '0.5px solid var(--border)' 
            }}
          >
            {/* Modal Head Banner */}
            <div className="modal-head" style={{ padding: '16px 20px', background: 'var(--bg-secondary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span className={`badge ${stageColors[selected.stage]}`} style={{ padding: '4px 10px', fontWeight: 600 }}>{selected.stage}</span>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div className="modal-title" style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {selected.lead.title}
                  </div>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Client: <strong>{selected.lead.client}</strong></span>
                </div>
              </div>
              <button className="modal-close" onClick={() => setSelected(null)}>✕</button>
            </div>

            {/* A. Mandatory Top-Level Fields Banner */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: '1px', background: 'var(--border)', borderBottom: '1px solid var(--border)' }}>
              
              {/* Dynamic Score Grade */}
              <div style={{ background: 'var(--bg-primary)', padding: '10px 14px', textAlign: 'center' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-tertiary)', marginBottom: '3px' }}>Lead Score (Grade)</div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                  <span className={`badge ${getLeadRank(selected.lead.probability, selected.lead.priority).color}`} style={{ fontWeight: 700, fontSize: '12px', padding: '3px 8px' }}>
                    Rank {getLeadRank(selected.lead.probability, selected.lead.priority).grade}
                  </span>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>{selected.lead.probability}%</span>
                </div>
              </div>

              {/* Deal Velocity Metrics */}
              <div style={{ background: 'var(--bg-primary)', padding: '10px 14px', textAlign: 'center' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-tertiary)', marginBottom: '3px' }}>Deal Velocity</div>
                <div style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  Total: {getDaysBetween(selected.lead.createdDate, todayStr)}d | In Stage: {getStageSittingDays(selected.lead, selected.stage)}d
                </div>
              </div>

              {/* Estimate Approval Date */}
              <div style={{ background: 'var(--bg-primary)', padding: '10px 14px', textAlign: 'center' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-tertiary)', marginBottom: '3px' }}>Est. Decision Date</div>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-info)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                  <Calendar size={13} /> {selected.lead.estimateApprovalDate || 'TBD'}
                </div>
              </div>

              {/* Lead Owner */}
              <div style={{ background: 'var(--bg-primary)', padding: '10px 14px', textAlign: 'center' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-tertiary)', marginBottom: '3px' }}>Lead Owner (PM)</div>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  👤 {selected.lead.owner}
                </div>
              </div>

            </div>

            {/* B. Split Values Cards (Mandatory split display) */}
            <div style={{ background: 'var(--bg-secondary)', padding: '10px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '9px', textTransform: 'uppercase', color: 'var(--text-tertiary)' }}>Design Value</span>
                  <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-info)' }}>R {formatNum2(selected.lead.designValue)}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', borderLeft: '1px solid var(--border)', paddingLeft: '16px' }}>
                  <span style={{ fontSize: '9px', textTransform: 'uppercase', color: 'var(--text-tertiary)' }}>Potential Product Value</span>
                  <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-success)' }}>R {formatNum2(selected.lead.productValue)}</span>
                </div>
              </div>
              
              {/* Foreground displays raw & weighted projection (Section 1) */}
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                  <span style={{ fontSize: '9px', textTransform: 'uppercase', color: 'var(--text-info)', fontWeight: 600 }}>Weighted Forecast</span>
                  <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-info)' }}>R {formatNum2(getWeightedValue(selected.lead))}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', borderLeft: '1px solid var(--border)', paddingLeft: '16px' }}>
                  <span style={{ fontSize: '9px', textTransform: 'uppercase', color: 'var(--text-tertiary)' }}>Raw Value</span>
                  <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>R {formatNum2(selected.lead.value)}</span>
                </div>
              </div>
            </div>

            {/* Tabbed Content */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              
              <div className="tabs" style={{ background: 'var(--bg-primary)', borderBottom: '0.5px solid var(--border)', padding: '0 10px' }}>
                {[
                  { id: 'profile', label: 'Profile & Actions' },
                  { id: 'details', label: 'Details / Edit' },
                  { id: 'activity', label: `Activity Feed (${selected.lead.activities?.length || 0})` },
                  { id: 'notes', label: `Team Notes (${selected.lead.notes?.length || 0})` },
                  { id: 'docs', label: `Documents (${selected.lead.documents?.length || 0})` }
                ].map(tab => (
                  <button 
                    key={tab.id}
                    className={`tab-btn ${activeModalTab === tab.id ? 'active' : ''}`}
                    onClick={() => { setActiveModalTab(tab.id); setIsEditing(false); }}
                    style={{ fontSize: '12px', padding: '10px 14px' }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Scrollable Tab Body */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
                
                {/* 1. Profile Tab (Merged next actions fields, Section 3) */}
                {activeModalTab === 'profile' && (
                  <div className="animation-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    
                    {/* Coach activity nudge alert */}
                    {needsNudge(selected.lead) && selected.stage !== 'Signed' && selected.stage !== 'Lost' && (
                      <div className="card" style={{ margin: 0, padding: '12px', background: '#fffbeb', border: '1.5px solid var(--border-warning)', borderRadius: '6px' }}>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#b45309', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <AlertCircle size={15} /> <span>💡 Coach Nudge: Project Manager Inactivity Alert</span>
                        </div>
                        <div style={{ fontSize: '11px', color: '#78350f', marginTop: '4px' }}>
                          This deal has logged zero activities for the last <strong>{getDaysSinceLastActivity(selected.lead)} days</strong>. Please engage <strong>{selected.lead.client}</strong> immediately to prevent the deal from cooling down.
                        </div>
                      </div>
                    )}

                    {/* Stagnant decay warn block */}
                    {isStagnant(selected.lead, selected.stage) && (
                      <div className="card" style={{ margin: 0, padding: '12px', background: '#fee2e2', border: '1.5px solid #fca5a5', borderRadius: '6px' }}>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-danger)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Clock size={15} /> <span>⚠️ Pipeline bottleneck Decay Alert</span>
                        </div>
                        <div style={{ fontSize: '11px', color: '#991b1b', marginTop: '4px' }}>
                          This lead has been stuck in the <strong>{selected.stage}</strong> column for <strong>{getStageSittingDays(selected.lead, selected.stage)} days</strong>, which exceeds your maximum allowed target duration of <strong>{targetDurations[selected.stage]} days</strong>.
                        </div>
                      </div>
                    )}

                    {/* Interactive Next Action Driver box */}
                    <div className="card" style={{ padding: '14px', margin: 0, background: '#f8fafc', border: '1px solid var(--border-info)' }}>
                      <div className="section-label" style={{ marginBottom: '6px', color: 'var(--text-info)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Target size={14} /> 🎯 COACH ACTION GATER (MANDATORY PM STEPS)
                      </div>
                      
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', marginTop: '8px' }}>
                        <input 
                          type="checkbox" 
                          style={{ transform: 'scale(1.2)', marginTop: '4px', cursor: 'pointer' }}
                          onChange={() => handleCompleteNextActionClick(selected.lead, selected.stage)}
                        />
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                            "{selected.lead.nextAction}"
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            Due Date: <strong style={{ color: selected.lead.nextActionDate <= todayStr ? 'var(--text-danger)' : 'inherit' }}>{selected.lead.nextActionDate}</strong> 
                            {selected.lead.nextActionDate <= todayStr && ' (OVERDUE)'}
                          </div>
                          <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginTop: '6px' }}>
                            💡 Click the checkbox to mark this task complete and define your next step. Leads cannot exist in pipeline without scheduled next steps.
                          </div>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div className="card" style={{ padding: '12px', margin: 0 }}>
                        <div className="section-label" style={{ marginBottom: '6px' }}>Client Profile Details</div>
                        <div className="kv"><span className="kv-key">Full Name</span><span className="kv-val">{selected.lead.client}</span></div>
                        <div className="kv"><span className="kv-key">Offering Tier</span><span className="kv-val"><span className="badge b-info">{selected.lead.offering}</span></span></div>
                        <div className="kv"><span className="kv-key">Created Date</span><span className="kv-val">{selected.lead.createdDate}</span></div>
                        {selected.lead.lossReason && (
                          <div className="kv" style={{ background: '#fef2f2', padding: '4px', borderRadius: '4px' }}>
                            <span className="kv-key" style={{ color: 'var(--text-danger)' }}>Loss Reason</span>
                            <span className="kv-val" style={{ fontWeight: 600, color: 'var(--text-danger)' }}>{selected.lead.lossReason}</span>
                          </div>
                        )}
                      </div>
                      
                      <div className="card" style={{ padding: '12px', margin: 0 }}>
                        <div className="section-label" style={{ marginBottom: '6px' }}>Client Contact Info</div>
                        {contacts.find(c => c.name === selected.lead.client) ? (
                          <>
                            <div className="kv"><span className="kv-key">Company</span><span className="kv-val">{contacts.find(c => c.name === selected.lead.client).company}</span></div>
                            <div className="kv"><span className="kv-key">Email</span><span className="kv-val">{contacts.find(c => c.name === selected.lead.client).email || 'N/A'}</span></div>
                            <div className="kv"><span className="kv-key">Phone</span><span className="kv-val">{contacts.find(c => c.name === selected.lead.client).phone || 'N/A'}</span></div>
                          </>
                        ) : (
                          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', textAlign: 'center', padding: '16px' }}>
                            No linked contact directory entry found.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Method B: Modal Button Cluster stage mover */}
                    <div className="card" style={{ padding: '14px', margin: 0, background: 'var(--bg-secondary)', border: '0.5px solid var(--border)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 600 }}>
                        <ArrowRightLeft size={14} /> <span>Quick-Move Button Cluster</span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {stages.map(s => (
                          <button 
                            key={s} 
                            className={`btn btn-sm ${selected.stage === s ? 'btn-primary' : 'btn-ghost'}`}
                            style={{ 
                              background: selected.stage === s ? 'var(--text-info)' : 'white',
                              color: selected.stage === s ? 'white' : 'var(--text-secondary)'
                            }}
                            onClick={() => handleQuickMove(selected.lead, selected.stage, s)}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>

                    {selected.stage === 'Signed' && (
                      <div style={{ marginTop: '10px' }}>
                        <button 
                          className="btn btn-primary" 
                          style={{ width: '100%', padding: '12px', fontSize: '13px', fontWeight: 600, display: 'flex', justifyContent: 'center', gap: '8px' }} 
                          onClick={() => convertToProject(selected.lead)}
                        >
                          🚀 Convert to Active Project Portfolio
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. Details & Editing Tab */}
                {activeModalTab === 'details' && (
                  <div className="animation-fade-in">
                    {!isEditing ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div className="kv"><span className="kv-key">Project Title</span><span className="kv-val">{selected.lead.title}</span></div>
                        <div className="kv"><span className="kv-key">Client / Contact</span><span className="kv-val">{selected.lead.client}</span></div>
                        <div className="kv"><span className="kv-key">Design Fee Value</span><span className="kv-val">R {formatNum2(selected.lead.designValue)}</span></div>
                        <div className="kv"><span className="kv-key">Potential Product Value</span><span className="kv-val">R {formatNum2(selected.lead.productValue)}</span></div>
                        <div className="kv"><span className="kv-key">Total Estimated Deal Value</span><span className="kv-val" style={{ fontWeight: 700 }}>R {formatNum2(selected.lead.value)}</span></div>
                        <div className="kv"><span className="kv-key">Weighted Projections Value</span><span className="kv-val" style={{ fontWeight: 700, color: 'var(--text-info)' }}>R {formatNum2(getWeightedValue(selected.lead))}</span></div>
                        <div className="kv"><span className="kv-key">Offering Offering</span><span className="kv-val">{selected.lead.offering}</span></div>
                        <div className="kv"><span className="kv-key">Project Manager (Owner)</span><span className="kv-val">{selected.lead.owner}</span></div>
                        <div className="kv"><span className="kv-key">Probability (Chance of project)</span><span className="kv-val">{selected.lead.probability}%</span></div>
                        <div className="kv"><span className="kv-key">Project Importance (Priority)</span><span className="kv-val"><span className={`badge ${selected.lead.priority === 'High' ? 'b-danger' : 'b-default'}`}>{selected.lead.priority}</span></span></div>
                        <div className="kv"><span className="kv-key">Expected Decision Date</span><span className="kv-val">{selected.lead.estimateApprovalDate}</span></div>

                        <button 
                          className="btn btn-primary" 
                          style={{ marginTop: '16px', display: 'flex', justifyContent: 'center' }}
                          onClick={() => { setIsEditing(true); setEditForm({ ...selected.lead }); }}
                        >
                          Edit Lead Fields
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        
                        <div className="row-2">
                          <div className="form-row">
                            <label className="form-label">Project Title *</label>
                            <input 
                              className="form-control" 
                              value={editForm.title || ''} 
                              onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))}
                            />
                          </div>
                          <div className="form-row">
                            <label className="form-label">Offering Offering</label>
                            <select 
                              className="form-control"
                              value={editForm.offering || 'Signature'}
                              onChange={e => setEditForm(f => ({ ...f, offering: e.target.value }))}
                            >
                              <option>Signature</option>
                              <option>Modus</option>
                              <option>Professional</option>
                            </select>
                          </div>
                        </div>

                        <div className="row-2">
                          <div className="form-row">
                            <label className="form-label">Design Fee Value (Rand)</label>
                            <input 
                              className="form-control" 
                              type="number"
                              value={editForm.designValue || ''} 
                              onChange={e => setEditForm(f => ({ ...f, designValue: e.target.value }))}
                            />
                          </div>
                          <div className="form-row">
                            <label className="form-label">Potential Product Value (Rand)</label>
                            <input 
                              className="form-control" 
                              type="number"
                              value={editForm.productValue || ''} 
                              onChange={e => setEditForm(f => ({ ...f, productValue: e.target.value }))}
                            />
                          </div>
                        </div>

                        <div className="row-2">
                          <div className="form-row">
                            <label className="form-label">Lead Owner (Project Manager)</label>
                            <select 
                              className="form-control"
                              value={editForm.owner || 'Dani'}
                              onChange={e => setEditForm(f => ({ ...f, owner: e.target.value }))}
                            >
                              <option>Dani</option>
                              <option>Martin</option>
                              <option>Alex</option>
                              <option>Sarah</option>
                            </select>
                          </div>
                          <div className="form-row">
                            <label className="form-label">Estimate Decision Date</label>
                            <input 
                              type="date"
                              className="form-control" 
                              value={editForm.estimateApprovalDate || ''} 
                              onChange={e => setEditForm(f => ({ ...f, estimateApprovalDate: e.target.value }))}
                            />
                          </div>
                        </div>

                        <div className="row-2">
                          <div className="form-row">
                            <label className="form-label">Probability (Chance of project): {editForm.probability}%</label>
                            <input 
                              type="range"
                              min="0"
                              max="100"
                              className="form-control" 
                              value={editForm.probability || 50} 
                              onChange={e => setEditForm(f => ({ ...f, probability: e.target.value }))}
                            />
                          </div>
                          <div className="form-row">
                            <label className="form-label">Priority Importance</label>
                            <select 
                              className="form-control"
                              value={editForm.priority || 'High'}
                              onChange={e => setEditForm(f => ({ ...f, priority: e.target.value }))}
                            >
                              <option>High</option>
                              <option>Low</option>
                            </select>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '10px' }}>
                          <button className="btn btn-ghost" onClick={() => setIsEditing(false)}>Cancel</button>
                          <button className="btn btn-primary" onClick={handleSaveEdit}>Save Changes</button>
                        </div>

                      </div>
                    )}
                  </div>
                )}

                {/* 3. Activity Feed Timeline Tab */}
                {activeModalTab === 'activity' && (
                  <div className="animation-fade-in">
                    <div className="section-label" style={{ marginBottom: '14px' }}>Lead Activity Timeline Log</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative', paddingLeft: '18px', borderLeft: '1px solid var(--border)' }}>
                      {(selected.lead.activities || []).map((act, index) => (
                        <div key={act.id || index} style={{ position: 'relative' }}>
                          <div style={{ position: 'absolute', left: '-23.5px', top: '3px', width: '10px', height: '10px', borderRadius: '50%', background: 'var(--text-info)', border: '2px solid white' }} />
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontSize: '12px', color: 'var(--text-primary)', fontWeight: 500 }}>{act.text}</span>
                            <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginTop: '2px' }}><Clock size={10} inline="true" /> {act.date}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 4. Notes Tab */}
                {activeModalTab === 'notes' && (
                  <div className="animation-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                      <textarea 
                        className="form-control" 
                        placeholder="Write free-text internal note for the team..." 
                        style={{ height: '60px', flex: 1, resize: 'none' }}
                        value={newNoteText}
                        onChange={e => setNewNoteText(e.target.value)}
                      />
                      <button className="btn btn-primary" style={{ height: '60px', display: 'flex', alignItems: 'center' }} onClick={handleAddNote}>
                        <Send size={14} /> Log Note
                      </button>
                    </div>

                    <div>
                      <div className="section-label" style={{ marginBottom: '8px' }}>Internal Team Comments</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {(selected.lead.notes || []).map((note, index) => (
                          <div key={note.id || index} style={{ background: 'var(--bg-secondary)', border: '0.5px solid var(--border)', borderRadius: '6px', padding: '10px 12px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
                              <span>PM: <strong>{note.author}</strong></span>
                              <span>{note.date}</span>
                            </div>
                            <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                              "{note.text}"
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                )}

                {/* 5. Documents Tab */}
                {activeModalTab === 'docs' && (
                  <div className="animation-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    
                    <div style={{ border: '2px dashed var(--border-strong)', borderRadius: '8px', padding: '20px', textAlign: 'center', background: 'var(--bg-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                      <FileText size={32} color="var(--text-tertiary)" />
                      <div>
                        <div style={{ fontSize: '12px', fontWeight: 600 }}>Upload New Deal Document</div>
                        <div style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>Upload Briefs, Proposals, or Signed SLA Contracts</div>
                      </div>
                      
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '6px' }}>
                        <select 
                          className="form-control" 
                          style={{ width: '220px', padding: '4px 8px', fontSize: '11px' }}
                          value={selectedMockFile}
                          onChange={e => setSelectedMockFile(e.target.value)}
                        >
                          <option value="Client_Brief_V2.pdf">Client_Brief_V2.pdf</option>
                          <option value="Steyn_SLA_Draft.docx">Steyn_SLA_Draft.docx</option>
                          <option value="Signed_Contract_UP.pdf">Signed_Contract_UP.pdf</option>
                          <option value="Proposed_Lighting_Layout.dwg">Proposed_Lighting_Layout.dwg</option>
                        </select>
                        
                        <button className="btn btn-primary btn-sm" onClick={handleUploadDoc}>
                          <Paperclip size={12} /> Upload File
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="section-label" style={{ marginBottom: '8px' }}>Hosted Deal Attachments</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {(selected.lead.documents || []).map((doc, index) => (
                          <div key={doc.id || index} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-primary)', border: '0.5px solid var(--border)', borderRadius: '6px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <FileText size={16} color="var(--text-info)" />
                              <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontSize: '11.5px', fontWeight: 500, color: 'var(--text-primary)' }}>{doc.name}</span>
                                <span style={{ fontSize: '9.5px', color: 'var(--text-tertiary)' }}>{doc.size} • Uploaded {doc.date}</span>
                              </div>
                            </div>
                            <button 
                              className="btn btn-sm btn-ghost" 
                              style={{ padding: '4px' }}
                              onClick={() => triggerToast(`📥 Downloading file: ${doc.name} in high fidelity...`)}
                            >
                              <Download size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                )}

              </div>
            </div>
          </div>
        </div>
  );
}
