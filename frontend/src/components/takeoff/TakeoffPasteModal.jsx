import React from 'react';
import { Copy, FileText, X } from 'lucide-react';

export default function TakeoffPasteModal({
  Area, First, Floor, Ground, Room, a, bg, handleProcessPaste, info, itemType, margin, parsePasteRows, pasteColumnOrder, pasteRawText, setPasteColumnOrder, setPasteRawText, setShowPasteModal, text, value,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1100
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '580px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '10px' }}>
            <div className="card-head" style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-primary)' }}>
              <div className="card-title" style={{ fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={16} style={{ color: 'var(--text-info)' }} /> Paste Count-Up from Excel / CSV
              </div>
              <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setShowPasteModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Copy columns from Excel / CSV and paste below (include a header row or pick your column order):
                </p>
                <select
                  className="form-control"
                  value={pasteColumnOrder}
                  onChange={e => setPasteColumnOrder(e.target.value)}
                  style={{ height: '28px', fontSize: '11px', padding: '2px 8px', width: 'auto', background: 'var(--bg-primary)' }}
                >
                  <option value="auto">Column Order: Auto-Detect</option>
                  <option value="natural">Floor → Room → Tag → Type → First Fix → Qty → Notes</option>
                  <option value="tag_first">Tag → Floor → Room → Qty → Notes → Type</option>
                </select>
              </div>
              <div style={{ background: 'var(--bg-primary)', padding: '6px 10px', borderRadius: '4px', fontSize: '11px', fontFamily: 'monospace', color: 'var(--text-info)' }}>
                {pasteColumnOrder === 'natural'
                  ? '[Floor] <tab> [Room] <tab> [Tag] <tab> [Type] <tab> [FirstFix] <tab> [Qty] <tab> [Notes]'
                  : '[Tag] <tab> [Floor] <tab> [Room] <tab> [Qty] <tab> [Notes]'}
              </div>
              <textarea 
                rows={6}
                value={pasteRawText}
                onChange={e => setPasteRawText(e.target.value)}
                placeholder={pasteColumnOrder === 'natural'
                  ? "Ground\tGym\tDL1\tFixture\tYes\t6\tRecessed\nGround\tLiving\tSP1\tFixture\tNo\t4\tSpotlight"
                  : "DL1\tGround\tGym\t6\tRecessed\nSP1\tGround\tLiving\t4\tSpotlight"}
                style={{ width: '100%', padding: '10px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-primary)', fontSize: '11.5px', fontFamily: 'monospace', outline: 'none' }}
              />
              {pasteRawText.trim() && (() => {
                const preview = parsePasteRows(pasteRawText, pasteColumnOrder);
                return (
                  <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '6px', padding: '8px 10px' }}>
                    <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      Live Preview ({preview.length} row{preview.length === 1 ? '' : 's'} detected — showing first 5):
                    </div>
                    <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-tertiary)', textAlign: 'left' }}>
                          <th style={{ padding: '3px 6px' }}>Floor</th>
                          <th style={{ padding: '3px 6px' }}>Area / Room</th>
                          <th style={{ padding: '3px 6px' }}>Tag</th>
                          <th style={{ padding: '3px 6px' }}>Type</th>
                          <th style={{ padding: '3px 6px', textAlign: 'right' }}>Qty</th>
                        </tr>
                      </thead>
                      <tbody>
                        {preview.slice(0, 5).map((r, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid rgba(148,163,184,0.12)' }}>
                            <td style={{ padding: '3px 6px' }}>{r.floor}</td>
                            <td style={{ padding: '3px 6px' }}>{r.area}</td>
                            <td style={{ padding: '3px 6px', fontWeight: 700, color: 'var(--text-info)' }}>{r.tag}</td>
                            <td style={{ padding: '3px 6px' }}>{r.itemType}</td>
                            <td style={{ padding: '3px 6px', textAlign: 'right', fontFamily: 'monospace' }}>{r.qty}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>

            <div style={{ padding: '12px 18px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowPasteModal(false)}>Cancel</button>
              <button className="btn btn-primary btn-sm" onClick={handleProcessPaste} style={{ fontWeight: 600 }}>Import Rows</button>
            </div>
          </div>
        </div>
  );
}
