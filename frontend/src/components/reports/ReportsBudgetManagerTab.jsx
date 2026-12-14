import React from 'react';
import { ChevronDown, ChevronUp, Layers, Plus, Save, Trash2, Users } from 'lucide-react';

export default function ReportsBudgetManagerTab({
  addTeamDivision, budgetsConfig, deleteTeamDivision, expandedDivisions, formatZar, getFyMonthLabels, getMonthlyBudgets, handleApplyFlatMonthly, handleDistributeAnnual, handleMonthlyBudgetChange, mgmtFy, mgmtFyConfig, newDivisionName, saveBudgetsConfig, setBudgetsConfig, setMgmtFy, setNewDivisionName, toggleDivisionExpand,
}) {
  return (
        <div style={{ padding: '24px', border: '1px solid #e2e8f0', background: '#ffffff', borderRadius: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          {/* TOP BAR */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Users size={18} style={{ color: '#0f172a' }} />
              </div>
              <div>
                <h2 style={{ fontSize: '16px', fontWeight: 800, margin: 0, color: '#0f172a' }}>Configure Budgets & Team Divisions</h2>
                <div style={{ fontSize: '12.5px', color: '#64748b' }}>Set 12-month budget schedules per division with automatic cascading shortfall recovery</div>
              </div>
              <select 
                value={mgmtFy} 
                onChange={(e) => setMgmtFy(e.target.value)} 
                style={{ width: '140px', height: '36px', padding: '0 10px', fontSize: '13px', fontWeight: 600, background: '#f8fafc', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: '8px', marginLeft: '8px' }}
              >
                <option value="2024-2025">FY 2024-2025</option>
                <option value="2025-2026">FY 2025-2026</option>
                <option value="2026-2027">FY 2026-2027</option>
                <option value="2027-2028">FY 2027-2028</option>
                <option value="2028-2029">FY 2028-2029</option>
              </select>
            </div>
            
            <button 
              onClick={() => saveBudgetsConfig(budgetsConfig)}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700, padding: '9px 20px', borderRadius: '8px', background: '#0f172a', color: '#ffffff', border: 'none', cursor: 'pointer', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}
            >
              <Save size={15} /> Save All Budget Configs
            </button>
          </div>

          {/* CASCADING ARCHITECTURE INFO CALLOUT */}
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px 20px', marginBottom: '20px', fontSize: '12.5px', lineHeight: '1.6' }}>
            <div style={{ fontWeight: 800, color: '#0f172a', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Layers size={16} style={{ color: '#64748b' }} /> Cascading Shortfall & Dynamic Budget Architecture
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
              <div style={{ background: '#ffffff', padding: '12px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <strong style={{ color: '#0f172a' }}>KPI 1 (Sales Invoiced):</strong> Sets monthly target. YTD budget sums elapsed months starting March.
              </div>
              <div style={{ background: '#ffffff', padding: '12px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <strong style={{ color: '#0f172a' }}>KPI 2 (To Be Invoiced):</strong> Target = Shortfall of KPI 1 YTD (<code>max(0, -KPI1 YTD Variance)</code>).
              </div>
              <div style={{ background: '#ffffff', padding: '12px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <strong style={{ color: '#0f172a' }}>KPI 3 (Sales Pipeline):</strong> Target = Deficit remaining after KPI 2 (<code>max(0, -KPI2 Variance)</code>).
              </div>
              <div style={{ background: '#ffffff', padding: '12px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <strong style={{ color: '#0f172a' }}>KPI 4 (Annual Limit):</strong> Calculated as the complete 12-month sum of KPI 1 budgets.
              </div>
            </div>
          </div>

          {/* ADD DIVISION FORM */}
          <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <input 
              type="text" 
              placeholder="Add New Division Name (e.g. MODUS SIGNATURE ( Thando ))" 
              value={newDivisionName}
              onChange={(e) => setNewDivisionName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTeamDivision()}
              style={{ flex: 1, height: '40px', padding: '0 14px', fontSize: '13px', background: '#ffffff', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none' }}
            />
            <button 
              onClick={addTeamDivision}
              style={{ height: '40px', fontSize: '13px', fontWeight: 700, padding: '0 18px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '6px', background: '#ffffff', border: '1px solid #cbd5e1', color: '#0f172a', cursor: 'pointer' }}
            >
              <Plus size={16} /> Add Team / Division
            </button>
          </div>

          {/* DIVISION CARDS WITH 12-MONTH ACCORDIONS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {mgmtFyConfig.divisions.length === 0 ? (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-primary)', borderRadius: '8px' }}>
                No divisions defined for this Financial Year yet. Add one above!
              </div>
            ) : (
              mgmtFyConfig.divisions.map(div => {
                const monthlyArr = getMonthlyBudgets(mgmtFyConfig, div);
                const annualSum = monthlyArr.reduce((s, b) => s + (Number(b) || 0), 0);
                const monthlyAvg = annualSum / 12;
                const isExpanded = !!expandedDivisions[div];
                const fyLabels = getFyMonthLabels(mgmtFy);
                const kpi5Target = (mgmtFyConfig.targetsKPI5 && mgmtFyConfig.targetsKPI5[div]) || 0;

                return (
                  <div key={div} style={{ border: '1px solid var(--border)', borderRadius: '8px', background: 'var(--bg-primary)', overflow: 'hidden' }}>
                    {/* DIVISION HEADER BAR */}
                    <div 
                      style={{ 
                        padding: '14px 18px', 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center', 
                        flexWrap: 'wrap', 
                        gap: '12px',
                        background: isExpanded ? 'rgba(59, 130, 246, 0.05)' : 'var(--bg-card)',
                        borderBottom: isExpanded ? '1px solid var(--border)' : 'none',
                        cursor: 'pointer'
                      }}
                      onClick={() => toggleDivisionExpand(div)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ color: isExpanded ? '#3b82f6' : 'var(--text-secondary)' }}>
                          {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                        </span>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '14px', color: isExpanded ? '#3b82f6' : 'inherit' }}>{div}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            {isExpanded ? 'Click header to collapse 12-month schedule' : 'Click header to edit 12 monthly budgets'}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
                        {/* ANNUAL BUDGET BADGE */}
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 600 }}>Annual KPI 1 Total</div>
                          <div style={{ fontSize: '14px', fontWeight: 700, color: '#10b981' }}>{formatZar(annualSum)}</div>
                        </div>

                        {/* MONTHLY AVERAGE BADGE */}
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 600 }}>Monthly Average</div>
                          <div style={{ fontSize: '13px', fontWeight: 600 }}>{formatZar(monthlyAvg)} / mo</div>
                        </div>

                        {/* TOGGLE BUTTON */}
                        <button
                          onClick={() => toggleDivisionExpand(div)}
                          className="btn btn-secondary"
                          style={{ fontSize: '12px', padding: '6px 12px', height: '32px', display: 'flex', alignItems: 'center', gap: '4px' }}
                        >
                          {isExpanded ? 'Collapse' : 'Edit Schedule'}
                        </button>

                        {/* DELETE BUTTON */}
                        <button 
                          onClick={() => deleteTeamDivision(div)}
                          title={`Delete ${div}`}
                          style={{ background: 'transparent', border: 'none', color: '#f43f5e', cursor: 'pointer', padding: '6px', borderRadius: '4px' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    {/* EXPANDED 12-MONTH SCHEDULE PANEL */}
                    {isExpanded && (
                      <div style={{ padding: '20px', background: 'var(--bg-card)' }}>
                        {/* QUICK SPREAD TOOLBAR */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '18px', padding: '12px 16px', background: 'var(--bg-primary)', borderRadius: '6px', border: '1px solid var(--border)' }}>
                          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>Quick Distribution Tools:</span>
                          
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <input
                              type="number"
                              placeholder="Monthly Amount"
                              id={`quick_m_${div}`}
                              style={{ width: '130px', height: '30px', padding: '0 8px', fontSize: '12px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '4px', color: 'inherit' }}
                            />
                            <button
                              className="btn btn-secondary"
                              style={{ height: '30px', fontSize: '11px', padding: '0 10px', borderRadius: '4px' }}
                              onClick={() => {
                                const el = document.getElementById(`quick_m_${div}`);
                                if (el && el.value) handleApplyFlatMonthly(div, el.value);
                              }}
                            >
                              Apply to All 12 Mos
                            </button>
                          </div>

                          <div style={{ height: '16px', width: '1px', background: 'var(--border)' }} />

                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <input
                              type="number"
                              placeholder="Annual Total Amount"
                              id={`quick_a_${div}`}
                              style={{ width: '140px', height: '30px', padding: '0 8px', fontSize: '12px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '4px', color: 'inherit' }}
                            />
                            <button
                              className="btn btn-secondary"
                              style={{ height: '30px', fontSize: '11px', padding: '0 10px', borderRadius: '4px' }}
                              onClick={() => {
                                const el = document.getElementById(`quick_a_${div}`);
                                if (el && el.value) handleDistributeAnnual(div, el.value);
                              }}
                            >
                              Distribute Evenly (÷12)
                            </button>
                          </div>

                          <button
                            className="btn btn-secondary"
                            style={{ height: '30px', fontSize: '11px', padding: '0 10px', borderRadius: '4px', marginLeft: 'auto', color: '#f43f5e' }}
                            onClick={() => handleApplyFlatMonthly(div, 0)}
                          >
                            Clear All Months
                          </button>
                        </div>

                        {/* 12-MONTH INPUTS GRID (March to February) */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '12px' }}>
                          {fyLabels.map(m => {
                            const val = monthlyArr[m.idx] || 0;
                            const pct = annualSum > 0 ? ((val / annualSum) * 100).toFixed(1) : '0.0';
                            return (
                              <div 
                                key={m.idx} 
                                style={{ 
                                  background: 'var(--bg-primary)', 
                                  border: '1px solid var(--border)', 
                                  borderRadius: '6px', 
                                  padding: '10px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '6px'
                                }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontWeight: 700, fontSize: '12px' }}>{m.label}</span>
                                  <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>{pct}%</span>
                                </div>
                                <input
                                  type="number"
                                  value={val}
                                  onChange={(e) => handleMonthlyBudgetChange(div, m.idx, e.target.value)}
                                  style={{ 
                                    width: '100%', 
                                    padding: '6px 8px', 
                                    fontSize: '12px', 
                                    background: 'var(--bg-card)', 
                                    border: '1px solid var(--border)', 
                                    borderRadius: '4px', 
                                    color: 'inherit',
                                    fontWeight: 600,
                                    boxSizing: 'border-box'
                                  }}
                                />
                                <div style={{ fontSize: '10px', color: 'var(--text-secondary)', textAlign: 'right' }}>
                                  {formatZar(val)}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* KPI 5 TARGET ROW */}
                        <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                          <div style={{ fontSize: '12px' }}>
                            <strong>KPI 5: Delivered Orders Target [ZAR]</strong> (Optional baseline)
                          </div>
                          <input
                            type="number"
                            value={kpi5Target}
                            onChange={(e) => {
                              const num = parseFloat(e.target.value) || 0;
                              const configCopy = { ...budgetsConfig };
                              if (!configCopy[mgmtFy]) configCopy[mgmtFy] = { divisions: [], budgetsKPI1: {} };
                              if (!configCopy[mgmtFy].targetsKPI5) configCopy[mgmtFy].targetsKPI5 = {};
                              configCopy[mgmtFy].targetsKPI5[div] = num;
                              setBudgetsConfig(configCopy);
                            }}
                            style={{ width: '180px', padding: '6px 8px', fontSize: '12px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '4px', color: 'inherit' }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* TOTAL COMPANY SUMMARY CARD */}
          {mgmtFyConfig.divisions.length > 0 && (
            <div style={{ marginTop: '24px', padding: '16px 20px', background: 'var(--bg-primary)', borderRadius: '8px', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '14px' }}>Total Company Budget (All {mgmtFyConfig.divisions.length} Divisions)</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Full Financial Year {mgmtFy} Annual Target</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '18px', fontWeight: 800, color: '#10b981' }}>
                  {formatZar(
                    mgmtFyConfig.divisions.reduce((tot, div) => {
                      const mArr = getMonthlyBudgets(mgmtFyConfig, div);
                      return tot + mArr.reduce((s, b) => s + (Number(b) || 0), 0);
                    }, 0)
                  )}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                  Average {formatZar(
                    mgmtFyConfig.divisions.reduce((tot, div) => {
                      const mArr = getMonthlyBudgets(mgmtFyConfig, div);
                      return tot + mArr.reduce((s, b) => s + (Number(b) || 0), 0);
                    }, 0) / 12
                  )} / month
                </div>
              </div>
            </div>
          )}
        </div>
  );
}
