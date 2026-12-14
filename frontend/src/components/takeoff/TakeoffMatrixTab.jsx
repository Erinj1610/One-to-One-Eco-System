import React from 'react';
import { Download, Search } from 'lucide-react';
import { formatNum2, roundCents } from '../../utils/currency';

export default function TakeoffMatrixTab({
  activeMatrixTags, categoryStats, filteredMatrixData, handleExportMatrixCSV, handleMatrixCellChange, hideEmptyRooms, linearLedTags, matrixFloorFilter, matrixSearch, pointFixtureTags, setHideEmptyRooms, setMatrixFloorFilter, setMatrixSearch, setSummarySubTab, specifications, stats, summarySubTab, trackSystemTags, uniqueFloors, uniqueTags,
}) {
  return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          
          {/* TAB 3 SUB-TABS: POINT FIXTURES / LINEAR LED / TRACK SYSTEMS / ALL */}
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            flexWrap: 'wrap', 
            gap: '10px',
            borderBottom: '1px solid var(--border)', 
            paddingBottom: '10px' 
          }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                className={`btn btn-sm ${summarySubTab === 'fixtures' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setSummarySubTab('fixtures')}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: summarySubTab === 'fixtures' ? 700 : 500 }}
              >
                💡 Point Fixtures ({pointFixtureTags.length})
              </button>
              <button
                className={`btn btn-sm ${summarySubTab === 'leds' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setSummarySubTab('leds')}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: summarySubTab === 'leds' ? 700 : 500 }}
              >
                〰️ Linear LED ({linearLedTags.length})
              </button>
              <button
                className={`btn btn-sm ${summarySubTab === 'tracks' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setSummarySubTab('tracks')}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: summarySubTab === 'tracks' ? 700 : 500 }}
              >
                🛤️ Track Systems ({trackSystemTags.length})
              </button>
              <button
                className={`btn btn-sm ${summarySubTab === 'all' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setSummarySubTab('all')}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: summarySubTab === 'all' ? 700 : 500 }}
              >
                📋 All Plan Tags ({uniqueTags.length})
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button 
                className="btn btn-secondary btn-xs"
                onClick={() => handleExportMatrixCSV(summarySubTab)}
                style={{ display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 600 }}
                title={`Export ${summarySubTab === 'fixtures' ? 'Point Fixtures' : summarySubTab === 'leds' ? 'Linear LED' : summarySubTab === 'tracks' ? 'Track Systems' : 'All Tags'} Matrix to CSV`}
              >
                <Download size={12} /> Export {summarySubTab === 'fixtures' ? 'Fixtures' : summarySubTab === 'leds' ? 'Linear LED' : summarySubTab === 'tracks' ? 'Track' : 'Matrix'} CSV
              </button>
            </div>
          </div>

          {/* FINANCIAL PREVIEW CARDS */}
          {(() => {
            const curStats = categoryStats[summarySubTab] || categoryStats.all;
            const isFixtures = summarySubTab === 'fixtures';
            const isLeds = summarySubTab === 'leds';
            const isTracks = summarySubTab === 'tracks';

            const qtyLabel = isFixtures ? 'Total Fixtures Counted' : isLeds ? 'Total Linear LED Run' : isTracks ? 'Total Track Run' : 'Total Items & Runs';
            const qtyVal = isFixtures ? `${curStats.totalQtyOrMeters} pcs` : isLeds ? `${curStats.totalQtyOrMeters} m` : isTracks ? `${curStats.totalQtyOrMeters} m` : curStats.totalQtyOrMeters;
            const subtitle = `${curStats.tagsCount} active tags across ${curStats.areasCount} areas`;

            return (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '12px' }}>
                <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>{qtyLabel}</span>
                  <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
                    {qtyVal}
                  </div>
                  <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>{subtitle}</span>
                </div>

                <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Est. Cost (EX VAT)</span>
                  <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
                    R {formatNum2(curStats.cost)}
                  </div>
                  <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>
                    {isFixtures ? 'Fittings + Accessories' : isLeds ? 'Profiles, Tape, Drivers, Acc' : isTracks ? 'Rails, Spots, Drivers, Acc' : 'All Components & Hardware'}
                  </span>
                </div>

                <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Est. Retail Total (EX VAT)</span>
                  <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-info)', marginTop: '2px' }}>
                    R {formatNum2(curStats.retail)}
                  </div>
                  <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>Before volume discount</span>
                </div>

                <div style={{ background: 'var(--bg-primary)', padding: '12px 14px', borderRadius: '8px', border: `1px solid ${curStats.margin < 39 ? 'var(--text-danger)' : 'var(--text-success)'}` }}>
                  <span style={{ fontSize: '10px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Estimated Margin</span>
                  <div style={{ fontSize: '18px', fontWeight: 800, color: curStats.margin < 39 ? 'var(--text-danger)' : 'var(--text-success)', marginTop: '2px' }}>
                    {curStats.margin}%
                  </div>
                  <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>Baseline target &gt;= 39%</span>
                </div>
              </div>
            );
          })()}

          {/* MATRIX TOOLBAR */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {summarySubTab === 'fixtures' && '💡 Point Fixtures Matrix (Rooms vs Fixture Tags)'}
                {summarySubTab === 'leds' && '〰️ Linear LED Matrix (Rooms vs Run Lengths in Meters)'}
                {summarySubTab === 'tracks' && '🛤️ Track Systems Matrix (Rooms vs Track Rail Meters)'}
                {summarySubTab === 'all' && '📋 Master Cross-Tabulation Matrix (All Plan Tags)'}
              </span>
              <span className="badge b-info" style={{ fontSize: '11px', padding: '2px 8px', fontWeight: 700 }}>
                {activeMatrixTags.length} {summarySubTab === 'fixtures' ? 'Fixtures' : summarySubTab === 'leds' ? 'LEDs' : summarySubTab === 'tracks' ? 'Tracks' : 'Tags'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {/* Search Area */}
              <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '6px', padding: '3px 8px', width: '180px' }}>
                <Search size={13} style={{ color: 'var(--text-secondary)', marginRight: '6px' }} />
                <input 
                  type="text" 
                  placeholder="Filter rooms / areas..." 
                  value={matrixSearch}
                  onChange={e => setMatrixSearch(e.target.value)}
                  style={{ width: '100%', background: 'transparent', border: 'none', outline: 'none', fontSize: '11.5px', color: 'var(--text-primary)' }}
                />
              </div>

              {/* Floor Filter */}
              {uniqueFloors.length > 1 && (
                <select 
                  className="select select-xs"
                  value={matrixFloorFilter}
                  onChange={e => setMatrixFloorFilter(e.target.value)}
                  style={{ fontSize: '11.5px', padding: '2px 6px' }}
                >
                  <option value="All">All Floors</option>
                  {uniqueFloors.map(fl => (
                    <option key={fl} value={fl}>{fl}</option>
                  ))}
                </select>
              )}

              {/* Hide Empty Rooms Toggle */}
              <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11.5px', color: 'var(--text-secondary)', cursor: 'pointer', userSelect: 'none' }}>
                <input 
                  type="checkbox" 
                  checked={hideEmptyRooms} 
                  onChange={e => setHideEmptyRooms(e.target.checked)} 
                  style={{ cursor: 'pointer' }}
                />
                Hide empty rooms
              </label>
            </div>
          </div>

          <div style={{ border: '1px solid var(--border)', borderRadius: '8px', overflowX: 'auto', background: 'var(--bg-primary)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '10px 12px', minWidth: '180px' }}>Floor & Room / Area</th>
                  {activeMatrixTags.map(ut => {
                    const isFixture = (specifications[ut.tag]?.itemType || ut.itemType) === 'fixture';
                    const isLed = (specifications[ut.tag]?.itemType || ut.itemType) === 'linear_led';
                    const tagColor = isFixture ? 'var(--text-info)' : isLed ? '#8b5cf6' : '#f59e0b';
                    return (
                      <th key={ut.tag} style={{ padding: '8px 10px', textAlign: 'center', minWidth: '80px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                          <span style={{ fontFamily: 'monospace', fontWeight: 700, color: tagColor, fontSize: '12px' }}>
                            {ut.tag}
                          </span>
                          <span style={{ fontSize: '9.5px', color: 'var(--text-tertiary)', fontWeight: 600 }}>
                            {isFixture ? 'pcs' : 'm'}
                          </span>
                        </div>
                      </th>
                    );
                  })}
                  <th style={{ padding: '10px 12px', textAlign: 'right', minWidth: '95px' }}>
                    {summarySubTab === 'fixtures' ? 'Room Total (pcs)' : summarySubTab === 'leds' ? 'Room Total (m)' : summarySubTab === 'tracks' ? 'Room Total (m)' : 'Room Total'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredMatrixData.length === 0 ? (
                  <tr>
                    <td colSpan={activeMatrixTags.length + 2} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                      {activeMatrixTags.length === 0 ? (
                        <div>
                          <div style={{ fontSize: '24px', marginBottom: '6px' }}>
                            {summarySubTab === 'fixtures' ? '💡' : summarySubTab === 'leds' ? '〰️' : summarySubTab === 'tracks' ? '🛤️' : '📋'}
                          </div>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                            No {summarySubTab === 'fixtures' ? 'Point Fixtures' : summarySubTab === 'leds' ? 'Linear LED Runs' : summarySubTab === 'tracks' ? 'Track Systems' : 'Plan Tags'} in this Project
                          </div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-tertiary)' }}>
                            Switch sub-tabs above or configure tags in Tab 2.
                          </div>
                        </div>
                      ) : (
                        'No matching rooms or areas found with current filters.'
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredMatrixData.map((row, idx) => {
                    let rowSum = 0;
                    return (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '8px 12px', fontWeight: 500, color: 'var(--text-primary)' }}>
                          <span style={{ color: 'var(--text-secondary)', fontSize: '11px', marginRight: '6px' }}>[{row.floor}]</span>
                          {row.area}
                        </td>
                        {activeMatrixTags.map(ut => {
                          const q = row.tags[ut.tag] || 0;
                          rowSum += q;
                          const isFixture = (specifications[ut.tag]?.itemType || ut.itemType) === 'fixture';
                          const isLed = (specifications[ut.tag]?.itemType || ut.itemType) === 'linear_led';
                          const displayVal = q > 0 ? (isFixture ? roundCents(q) : `${Math.round(q * 100) / 100}m`) : null;
                          return (
                            <td key={ut.tag} style={{ padding: '4px 6px', textAlign: 'center' }}>
                              <input
                                type="text"
                                defaultValue={q > 0 ? q : ''}
                                key={`${row.floor}__${row.area}__${ut.tag}__${q}`}
                                placeholder="—"
                                onKeyDown={e => {
                                  if (e.key === 'Enter') {
                                    e.target.blur();
                                  }
                                }}
                                onBlur={e => handleMatrixCellChange(row.floor, row.area, ut.tag, e.target.value)}
                                title={`Click to edit ${row.area} (${row.floor}) - Tag ${ut.tag}`}
                                style={{
                                  width: '56px',
                                  textAlign: 'center',
                                  fontSize: '12px',
                                  fontWeight: q > 0 ? 700 : 400,
                                  color: q > 0 ? (isFixture ? 'var(--text-primary)' : isLed ? '#7c3aed' : '#d97706') : 'var(--text-tertiary)',
                                  background: q > 0
                                    ? (isFixture ? 'rgba(59, 130, 246, 0.08)' : isLed ? 'rgba(124, 58, 237, 0.08)' : 'rgba(217, 119, 6, 0.08)')
                                    : 'transparent',
                                  border: '1px solid transparent',
                                  borderRadius: '4px',
                                  padding: '3px 4px',
                                  outline: 'none',
                                  transition: 'all 0.15s ease'
                                }}
                                onFocus={e => {
                                  e.target.style.border = '1px solid var(--text-info)';
                                  e.target.style.background = 'var(--bg-primary)';
                                  e.target.select();
                                }}
                                onMouseOver={e => {
                                  if (document.activeElement !== e.target) {
                                    e.target.style.border = '1px solid var(--border)';
                                  }
                                }}
                                onMouseOut={e => {
                                  if (document.activeElement !== e.target) {
                                    e.target.style.border = '1px solid transparent';
                                  }
                                }}
                              />
                            </td>
                          );
                        })}
                        <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 700, color: summarySubTab === 'fixtures' ? 'var(--text-info)' : summarySubTab === 'leds' ? '#7c3aed' : summarySubTab === 'tracks' ? '#d97706' : 'var(--text-info)' }}>
                          {summarySubTab === 'fixtures' ? Math.round(rowSum) : `${Math.round(rowSum * 100) / 100}${summarySubTab === 'all' ? '' : 'm'}`}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {filteredMatrixData.length > 0 && activeMatrixTags.length > 0 && (
                <tfoot>
                  <tr style={{ background: 'var(--bg-secondary)', fontWeight: 700, borderTop: '2px solid var(--border)' }}>
                    <td style={{ padding: '10px 12px' }}>Total by Tag</td>
                    {activeMatrixTags.map(ut => {
                      const isFixture = (specifications[ut.tag]?.itemType || ut.itemType) === 'fixture';
                      const isLed = (specifications[ut.tag]?.itemType || ut.itemType) === 'linear_led';
                      const tagTotal = isFixture 
                        ? Math.round(ut.totalQty) 
                        : `${Math.round((ut.totalMeters || ut.totalQty) * 100) / 100}m`;
                      return (
                        <td key={ut.tag} style={{ padding: '10px 10px', textAlign: 'center', color: isFixture ? 'var(--text-info)' : isLed ? '#7c3aed' : '#d97706' }}>
                          {tagTotal}
                        </td>
                      );
                    })}
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--text-success)', fontSize: '13px' }}>
                      {summarySubTab === 'fixtures' 
                        ? `${categoryStats.fixtures.totalQtyOrMeters} pcs`
                        : summarySubTab === 'leds'
                        ? `${categoryStats.leds.totalQtyOrMeters} m`
                        : summarySubTab === 'tracks'
                        ? `${categoryStats.tracks.totalQtyOrMeters} m`
                        : typeof stats.totalQty === 'number' ? Number(stats.totalQty.toFixed(2)) : stats.totalQty}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
  );
}
