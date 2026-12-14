import React from 'react';
import { Activity, Clock, Edit3, Target } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

export default function CrmOverviewTab({
  client2025Spend, clientLtv, clientYtd, currentContact, dateStartedDisplay, lastContactDisplay, navigate, projects, renderHealthBadge, setIsEditingClient, velocityRhythm,
}) {
  return (
          <div className="crm-grid">
            <div>
              {/* YoY Comparative Spend visual Chart */}
              <div className="card" style={{ marginBottom: '20px' }}>
                <div className="card-head"><div className="card-title">Year-over-Year Comparative Spend</div></div>
                <div className="card-body" style={{ padding: '24px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                        <span>2025 Calendar Spend (Historical)</span>
                        <span>R {formatNum2(client2025Spend)}</span>
                      </div>
                      <div style={{ height: '24px', background: 'var(--bg-secondary)', borderRadius: '6px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${clientLtv > 0 ? (client2025Spend / clientLtv) * 100 : 0}%`, background: 'linear-gradient(90deg, var(--text-info) 0%, rgba(24,95,165,0.7) 100%)', borderRadius: '6px', transition: 'width 0.8s ease' }}></div>
                      </div>
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                        <span>2026 YTD Spend (Active)</span>
                        <span>R {formatNum2(clientYtd)}</span>
                      </div>
                      <div style={{ height: '24px', background: 'var(--bg-secondary)', borderRadius: '6px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${clientLtv > 0 ? (clientYtd / clientLtv) * 100 : 0}%`, background: 'linear-gradient(90deg, #22c55e 0%, rgba(34,197,94,0.7) 100%)', borderRadius: '6px', transition: 'width 0.8s ease' }}></div>
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '16px', textAlign: 'center', fontStyle: 'italic' }}>
                    Comparison graph calculated based on enriched lifetime database metrics.
                  </div>
                </div>
              </div>

              {/* Client Details block */}
              <div className="card">
                <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="card-title">Client Profile Details</div>
                  <button className="btn btn-sm btn-ghost" onClick={() => setIsEditingClient(true)} style={{ color: 'var(--text-info)' }}>
                    <Edit3 size={12} style={{ marginRight: '4px' }} /> Edit
                  </button>
                </div>
                <div className="card-body">
                  <div className="kv"><span className="kv-key">Full Name</span><span className="kv-val">{currentContact.name}</span></div>
                  <div className="kv"><span className="kv-key">Company</span><span className="kv-val">{currentContact.company || '—'}</span></div>
                  <div className="kv"><span className="kv-key">Client Category</span><span className="kv-val">{currentContact.type || '—'}</span></div>
                  <div className="kv"><span className="kv-key">Key Business Areas</span><span className="kv-val">{currentContact.keyBusinessAreas || '—'}</span></div>
                  <div className="kv"><span className="kv-key">Date Started as Client</span><span className="kv-val">{dateStartedDisplay}</span></div>
                  <div className="kv"><span className="kv-key">Client Satisfaction (NPS)</span><span className="kv-val" style={{ fontWeight: 700, color: currentContact.nps ? (currentContact.nps >= 8 ? '#22c55e' : currentContact.nps >= 6 ? '#eab308' : '#ef4444') : 'var(--text-secondary)' }}>{currentContact.nps ? `${currentContact.nps}/10 CSAT` : 'No rating yet'}</span></div>
                </div>
              </div>
            </div>

            <div>
              {/* Performance Block */}
              <div className="crm-sidebar-section">
                <div className="section-label">Performance Indicators</div>
                <div className="card">
                  <div className="card-body" style={{ padding: '16px' }}>
                    <div className="kv"><span className="kv-key">YTD Spend</span><span className="kv-val" style={{ fontWeight: 700, color: '#22c55e' }}>R {formatNum2(clientYtd)}</span></div>
                    <div className="kv"><span className="kv-key">All-Time Spend</span><span className="kv-val" style={{ fontWeight: 700 }}>R {formatNum2(clientLtv)}</span></div>
                    <div className="kv"><span className="kv-key">Velocity Rhythm</span><span className="kv-val">{velocityRhythm}</span></div>
                    <div className="kv">
                      <span className="kv-key">Last Completed Project</span>
                      <span 
                        className="kv-val" 
                        onClick={() => {
                          if (currentContact.lastCompletedProjectName && currentContact.lastCompletedProjectName !== '—') {
                            const proj = Object.values(projects).find(pr => pr.name === currentContact.lastCompletedProjectName);
                            if (proj) navigate(`/projects/${proj.key || proj.id || proj.name.toLowerCase().replace(/\s+/g, '-')}`);
                          }
                        }}
                        style={{ 
                          fontWeight: 600, 
                          color: currentContact.lastCompletedProjectName && currentContact.lastCompletedProjectName !== '—' && Object.values(projects).some(pr => pr.name === currentContact.lastCompletedProjectName) ? 'var(--text-info)' : 'inherit',
                          cursor: currentContact.lastCompletedProjectName && currentContact.lastCompletedProjectName !== '—' && Object.values(projects).some(pr => pr.name === currentContact.lastCompletedProjectName) ? 'pointer' : 'default'
                        }}
                      >
                        {currentContact.lastCompletedProjectName || '—'}
                      </span>
                    </div>
                    <div className="kv"><span className="kv-key">Relationship Status</span><span>{renderHealthBadge(currentContact.health)}</span></div>
                  </div>
                </div>
              </div>

              {/* Milestones & Activity */}
              <div className="crm-sidebar-section" style={{ marginTop: '20px' }}>
                <div className="section-label">Upcoming Milestones & Activities</div>
                <div className="card">
                  <div className="card-body" style={{ padding: '16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <Clock size={16} color="var(--text-info)" style={{ flexShrink: 0 }} />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '12px' }}>Stated Long-Term Objective</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>"{currentContact.statedGoal || 'No goal registered'}"</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', borderTop: '0.5px solid var(--border)', paddingTop: '8px' }}>
                        <Target size={16} color="#eab308" style={{ flexShrink: 0 }} />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '12px' }}>Active Project Status</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{currentContact.activeProjectName !== '—' ? currentContact.activeProjectName : 'No active project'}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', borderTop: '0.5px solid var(--border)', paddingTop: '8px' }}>
                        <Activity size={16} color="var(--text-tertiary)" style={{ flexShrink: 0 }} />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '12px' }}>Last Human Contact touchpoint</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{lastContactDisplay}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
  );
}
