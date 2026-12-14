import React from 'react';
import { Check, FileSpreadsheet, X } from 'lucide-react';

export default function TakeoffGenerateBoqModal({
  countUpRows, generateMode, groupingMode, handleConfirmGenerateBOQ, includeRoomSpacers, setGenerateMode, setGroupingMode, setIncludeRoomSpacers, setShowGenerateModal, stats,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1100
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '500px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '10px', overflow: 'hidden' }}>
            
            <div className="card-head" style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-primary)' }}>
              <div className="card-title" style={{ fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)' }}>
                <FileSpreadsheet size={16} style={{ color: 'var(--text-success)' }} /> Compile into BOQ Spreadsheet
              </div>
              <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setShowGenerateModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                This will expand your <strong>{countUpRows.length} count-up entries</strong> into room-by-room items and accessories with your customized pricing, then populate them into the BOQ Spreadsheet.
              </p>

              {/* GROUPING FORMAT SELECTION */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '12px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>
                  Grouping & Organization
                </div>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 500, color: 'var(--text-primary)' }}>
                  <input 
                    type="radio" 
                    name="groupingMode" 
                    value="plan_code" 
                    checked={groupingMode === 'plan_code'} 
                    onChange={() => setGroupingMode('plan_code')}
                    style={{ marginTop: '2px' }}
                  />
                  <div>
                    <div><strong>Group by Plan Code / Tag</strong></div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 'normal', marginTop: '2px' }}>
                      Groups all room locations per fixture code, with total accessories summarized at the bottom (LED & Tracks itemized per run).
                    </div>
                  </div>
                </label>

                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 500, color: 'var(--text-primary)', marginTop: '4px' }}>
                  <input 
                    type="radio" 
                    name="groupingMode" 
                    value="area" 
                    checked={groupingMode === 'area'} 
                    onChange={() => setGroupingMode('area')}
                    style={{ marginTop: '2px' }}
                  />
                  <div>
                    <div><strong>Group by Area / Room</strong></div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 'normal', marginTop: '2px' }}>
                      Itemizes every fixture and its accessories room-by-room (standard installer view).
                    </div>
                  </div>
                </label>
              </div>

              {/* GENERATION MODE SELECTION */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '12px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-secondary)', marginBottom: '2px' }}>
                  Destination Mode
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 500, color: 'var(--text-primary)' }}>
                  <input 
                    type="radio" 
                    name="genMode" 
                    value="sync" 
                    checked={generateMode === 'sync'} 
                    onChange={() => setGenerateMode('sync')}
                  />
                  <span><strong>Smart Sync (Recommended)</strong> — Updates quantities in place, adds new rooms/tags, and preserves custom rows and PO links.</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 500, color: 'var(--text-primary)' }}>
                  <input 
                    type="radio" 
                    name="genMode" 
                    value="append" 
                    checked={generateMode === 'append'} 
                    onChange={() => setGenerateMode('append')}
                  />
                  <span><strong>Append to Current BOQ</strong> (Keeps existing manual rows & appends new items)</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 500, color: 'var(--text-primary)' }}>
                  <input 
                    type="radio" 
                    name="genMode" 
                    value="replace" 
                    checked={generateMode === 'replace'} 
                    onChange={() => setGenerateMode('replace')}
                  />
                  <span style={{ color: 'var(--text-danger)' }}><strong>Replace Current BOQ</strong> (Clears current spreadsheet and generates fresh from takeoff)</span>
                </label>
              </div>

              {/* ROOM SPACERS TOGGLE */}
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', color: 'var(--text-primary)' }}>
                <input 
                  type="checkbox" 
                  checked={includeRoomSpacers} 
                  onChange={e => setIncludeRoomSpacers(e.target.checked)}
                />
                <span>Automatically insert blank spacer rows between {groupingMode === 'plan_code' ? 'Plan Codes' : 'Rooms'}</span>
              </label>

              {stats.pendingTags > 0 && (
                <div style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '6px', padding: '10px 12px', fontSize: '11.5px', color: 'var(--text-warning)' }}>
                  ⚠️ You have <strong>{stats.pendingTags} unassigned plan tag(s)</strong>. They will be generated as placeholder rows with their plan tag so no counts are lost.
                </div>
              )}
            </div>

            <div style={{ padding: '12px 18px', borderTop: '1px solid var(--border)', background: 'var(--bg-secondary)', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowGenerateModal(false)}>
                Cancel
              </button>
              <button 
                className="btn btn-primary btn-sm" 
                onClick={handleConfirmGenerateBOQ}
                style={{ 
                  background: 'linear-gradient(135deg, #10b981, #059669)', 
                  borderColor: '#059669', 
                  color: '#fff',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Check size={14} /> Generate & Open BOQ
              </button>
            </div>
          </div>
        </div>
  );
}
