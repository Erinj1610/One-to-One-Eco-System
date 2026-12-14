import React from 'react';
import { formatNum2, roundCents } from '../../utils/currency';

export default function CrmFinancialsTab({
  clientProjects, finDatePreset, finEndDate, finStartDate, getToday, navigate, setFinDatePreset, setFinEndDate, setFinStartDate,
}) {
          // Helper to sum up financials using scopedDesignFees and scopedOrders
          const getFinSummary = (projectsList) => {
            let designVal = 0;
            let designPaid = 0;
            let designOut = 0;
            let orderVal = 0;
            let orderPaid = 0;
            let orderOut = 0;

            projectsList.forEach(p => {
              const fees = p.scopedDesignFees || p.designFees || [];
              fees.forEach(df => {
                const fv = Number(df.feeValue || 0);
                const fp = Number(df.paid || 0);
                const fo = df.outstanding !== undefined && df.outstanding !== null && Number(df.outstanding) > 0
                  ? Number(df.outstanding)
                  : Math.max(0, fv - fp);
                designVal += fv;
                designPaid += fp;
                designOut += fo;
              });
              const rawOrds = p.scopedOrders || p.orders || [];
              const masterOrds = rawOrds.filter(ord => !ord.is_sub_order && !ord.isSubOrder && !/-\d{3,}-\d{1,2}$/.test(String(ord.id || '')));
              const ords = masterOrds.length > 0 ? masterOrds : rawOrds;
              ords.forEach(ord => {
                const ov = Number(ord.value || 0);
                const op = Number(ord.paid || 0);
                const oo = ord.outstanding !== undefined && ord.outstanding !== null && Number(ord.outstanding) > 0
                  ? Number(ord.outstanding)
                  : Math.max(0, ov - op);
                orderVal += ov;
                orderPaid += op;
                orderOut += oo;
              });
            });

            return {
              designVal: roundCents(designVal),
              designPaid: roundCents(designPaid),
              designOut: Math.round(designOut),
              orderVal: roundCents(orderVal),
              orderPaid: roundCents(orderPaid),
              orderOut: Math.round(orderOut),
              totalVal: roundCents(designVal + orderVal),
              totalPaid: roundCents(designPaid + orderPaid),
              totalOut: roundCents(designOut + orderOut)
            };
          };

          const nowDate = getToday();
          const fyStartYr = nowDate.getMonth() >= 2 ? nowDate.getFullYear() : nowDate.getFullYear() - 1;
          const fyStart = new Date(fyStartYr, 2, 1);
          const fyEnd = new Date(fyStartYr + 1, 1, 28, 23, 59, 59);

          const allTimeSummary = getFinSummary(clientProjects);
          const ytdSummary = getFinSummary(clientProjects.filter(p => {
            const dStr = p.start && p.start !== '—' ? p.start : (p.scopedOrders?.[0]?.orderDate || p.scopedOrders?.[0]?.pfDate);
            if (!dStr || dStr === '—') return p.complete !== 'Complete';
            const d = new Date(dStr);
            if (isNaN(d.getTime())) return p.complete !== 'Complete';
            return d >= fyStart && d <= fyEnd;
          }));

          const finFilteredProjects = clientProjects.filter(p => {
            if (finDatePreset === 'All') return true;
            const dStr = p.start && p.start !== '—' ? p.start : (p.scopedOrders?.[0]?.orderDate || p.scopedOrders?.[0]?.pfDate);
            const pDate = dStr ? new Date(dStr) : null;
            if (!pDate || isNaN(pDate.getTime())) return true;
            const todayDate = getToday();
            if (finDatePreset === '30') {
              const diffTime = Math.abs(todayDate - pDate);
              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
              return diffDays <= 30;
            }
            if (finDatePreset === '90') {
              const diffTime = Math.abs(todayDate - pDate);
              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
              return diffDays <= 90;
            }
            if (finDatePreset === '365') {
              const diffTime = Math.abs(todayDate - pDate);
              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
              return diffDays <= 365;
            }
            if (finDatePreset === 'custom') {
              if (finStartDate && pDate < new Date(finStartDate)) return false;
              if (finEndDate && pDate > new Date(finEndDate + 'T23:59:59')) return false;
              return true;
            }
            return true;
          });

          const filteredSummary = getFinSummary(finFilteredProjects);

          return (
            <div className="animation-fade-in">
              {/* Controls bar */}
              <div className="card" style={{ padding: '12px 16px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-secondary)' }}>
                  Filter Financial Ledger
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <div className="btn-group" style={{ display: 'flex', border: '1px solid var(--border)', borderRadius: '6px', overflow: 'hidden' }}>
                    {[
                      { key: 'All', label: 'All Time' },
                      { key: '30', label: 'Last 30 Days' },
                      { key: '90', label: 'Last 90 Days' },
                      { key: '365', label: 'Last Year' },
                      { key: 'custom', label: 'Custom Range' }
                    ].map(p => (
                      <button 
                        key={p.key}
                        onClick={() => setFinDatePreset(p.key)}
                        style={{ 
                          padding: '6px 12px', 
                          fontSize: '11px', 
                          background: finDatePreset === p.key ? 'var(--text-info)' : 'transparent',
                          color: finDatePreset === p.key ? '#fff' : 'var(--text-secondary)',
                          border: 'none',
                          cursor: 'pointer',
                          fontWeight: finDatePreset === p.key ? 600 : 400
                        }}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  {finDatePreset === 'custom' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input 
                        type="date" 
                        className="form-control" 
                        style={{ width: '120px', padding: '3px 8px', fontSize: '11px' }} 
                        value={finStartDate} 
                        onChange={e => setFinStartDate(e.target.value)} 
                      />
                      <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>to</span>
                      <input 
                        type="date" 
                        className="form-control" 
                        style={{ width: '120px', padding: '3px 8px', fontSize: '11px' }} 
                        value={finEndDate} 
                        onChange={e => setFinEndDate(e.target.value)} 
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* KPI cards */}
              <div style={{ display: 'grid', gridTemplateColumns: finDatePreset !== 'All' ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)', gap: '12px', marginBottom: '20px' }}>
                {/* Card 1: ALL TIME */}
                <div className="card" style={{ padding: '16px', borderRadius: '12px', background: 'var(--bg-primary)' }}>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '8px' }}>ALL TIME SUMMARY</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: '4px' }}>
                      <span><strong>Design Fees:</strong></span>
                      <span>R {formatNum2(allTimeSummary.designVal)} <span style={{color:'var(--text-tertiary)'}}>(Paid: R {formatNum2(allTimeSummary.designPaid)})</span></span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: '4px' }}>
                      <span><strong>Product Orders:</strong></span>
                      <span>R {formatNum2(allTimeSummary.orderVal)} <span style={{color:'var(--text-tertiary)'}}>(Paid: R {formatNum2(allTimeSummary.orderPaid)})</span></span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: 'var(--text-info)', fontSize: '13px', paddingTop: '4px' }}>
                      <span>Total Value:</span>
                      <span>R {formatNum2(allTimeSummary.totalVal)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      <span>Total Paid: <strong style={{ color: 'var(--text-success)' }}>R {formatNum2(allTimeSummary.totalPaid)}</strong></span>
                      <span>Outstanding: <strong style={{color: allTimeSummary.totalOut > 0 ? 'var(--text-danger)' : 'var(--text-success)'}}>R {formatNum2(allTimeSummary.totalOut)}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Card 2: YEAR TO DATE */}
                <div className="card" style={{ padding: '16px', borderRadius: '12px', background: 'var(--bg-primary)' }}>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-success)', textTransform: 'uppercase', marginBottom: '8px' }}>YEAR TO DATE (YTD)</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: '4px' }}>
                      <span><strong>Design Fees:</strong></span>
                      <span>R {formatNum2(ytdSummary.designVal)} <span style={{color:'var(--text-tertiary)'}}>(Paid: R {formatNum2(ytdSummary.designPaid)})</span></span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: '4px' }}>
                      <span><strong>Product Orders:</strong></span>
                      <span>R {formatNum2(ytdSummary.orderVal)} <span style={{color:'var(--text-tertiary)'}}>(Paid: R {formatNum2(ytdSummary.orderPaid)})</span></span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: 'var(--text-success)', fontSize: '13px', paddingTop: '4px' }}>
                      <span>Total Value:</span>
                      <span>R {formatNum2(ytdSummary.totalVal)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      <span>Total Paid: <strong style={{ color: 'var(--text-success)' }}>R {formatNum2(ytdSummary.totalPaid)}</strong></span>
                      <span>Outstanding: <strong style={{color: ytdSummary.totalOut > 0 ? 'var(--text-danger)' : 'var(--text-success)'}}>R {formatNum2(ytdSummary.totalOut)}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Card 3: FILTERED PERIOD */}
                {finDatePreset !== 'All' && (
                  <div className="card" style={{ padding: '16px', borderRadius: '12px', background: 'var(--bg-primary)', border: '1px dashed var(--text-info)' }}>
                    <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-info)', textTransform: 'uppercase', marginBottom: '8px' }}>FILTERED PERIOD</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: '4px' }}>
                        <span><strong>Design Fees:</strong></span>
                        <span>R {formatNum2(filteredSummary.designVal)} <span style={{color:'var(--text-tertiary)'}}>(Paid: R {formatNum2(filteredSummary.designPaid)})</span></span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: '4px' }}>
                        <span><strong>Product Orders:</strong></span>
                        <span>R {formatNum2(filteredSummary.orderVal)} <span style={{color:'var(--text-tertiary)'}}>(Paid: R {formatNum2(filteredSummary.orderPaid)})</span></span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: 'var(--text-info)', fontSize: '13px', paddingTop: '4px' }}>
                        <span>Total Value:</span>
                        <span>R {formatNum2(filteredSummary.totalVal)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                        <span>Total Paid: <strong style={{ color: 'var(--text-success)' }}>R {formatNum2(filteredSummary.totalPaid)}</strong></span>
                        <span>Outstanding: <strong style={{color: filteredSummary.totalOut > 0 ? 'var(--text-danger)' : 'var(--text-success)'}}>R {formatNum2(filteredSummary.totalOut)}</strong></span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Project table */}
              <div className="card">
                <div className="card-head" style={{ background: 'none' }}>
                  <div className="card-title">Project-by-Project Financial Breakdown ({finFilteredProjects.length})</div>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="table" style={{ fontSize: '12px', minWidth: '850px' }}>
                    <thead>
                      <tr>
                        <th>Project Name</th>
                        <th>Date Started</th>
                        <th style={{ textAlign: 'right' }}>Design Value</th>
                        <th style={{ textAlign: 'right' }}>Design Paid</th>
                        <th style={{ textAlign: 'right' }}>Design Out</th>
                        <th style={{ textAlign: 'right' }}>Order Value</th>
                        <th style={{ textAlign: 'right' }}>Order Paid</th>
                        <th style={{ textAlign: 'right' }}>Order Out</th>
                        <th style={{ textAlign: 'right', fontWeight: 'bold' }}>Total Out</th>
                      </tr>
                    </thead>
                    <tbody>
                      {finFilteredProjects.map(p => {
                        const sums = getFinSummary([p]);
                        const pDateDisplay = p.start && p.start !== '—' ? p.start : (p.scopedOrders?.[0]?.orderDate || p.scopedOrders?.[0]?.pfDate || '—');
                        return (
                          <tr
                            key={p.key || p.id || p.name}
                            className="clickable hover-row"
                            style={{ cursor: 'pointer' }}
                            onClick={() => navigate(`/projects/${p.key || p.id || p.name.toLowerCase().replace(/\s+/g, '-')}`)}
                          >
                            <td style={{ fontWeight: 600, color: 'var(--text-info)' }}>{p.name}</td>
                            <td>{pDateDisplay}</td>
                            <td style={{ textAlign: 'right' }}>R {formatNum2(sums.designVal)}</td>
                            <td style={{ textAlign: 'right', color: 'var(--text-success)' }}>R {formatNum2(sums.designPaid)}</td>
                            <td style={{ textAlign: 'right', color: sums.designOut > 0 ? 'var(--text-danger)' : 'var(--text-secondary)' }}>R {formatNum2(sums.designOut)}</td>
                            <td style={{ textAlign: 'right' }}>R {formatNum2(sums.orderVal)}</td>
                            <td style={{ textAlign: 'right', color: 'var(--text-success)' }}>R {formatNum2(sums.orderPaid)}</td>
                            <td style={{ textAlign: 'right', color: sums.orderOut > 0 ? 'var(--text-danger)' : 'var(--text-secondary)' }}>R {formatNum2(sums.orderOut)}</td>
                            <td style={{ textAlign: 'right', fontWeight: 'bold', color: sums.totalOut > 0 ? 'var(--text-danger)' : 'var(--text-success)' }}>R {formatNum2(sums.totalOut)}</td>
                          </tr>
                        );
                      })}
                      {finFilteredProjects.length > 1 && (
                        <tr style={{ background: 'var(--bg-secondary)', fontWeight: 700, borderTop: '2px solid var(--border)' }}>
                          <td>TOTAL ({finFilteredProjects.length} Projects)</td>
                          <td>—</td>
                          <td style={{ textAlign: 'right' }}>R {formatNum2(filteredSummary.designVal)}</td>
                          <td style={{ textAlign: 'right', color: 'var(--text-success)' }}>R {formatNum2(filteredSummary.designPaid)}</td>
                          <td style={{ textAlign: 'right', color: filteredSummary.designOut > 0 ? 'var(--text-danger)' : 'var(--text-secondary)' }}>R {formatNum2(filteredSummary.designOut)}</td>
                          <td style={{ textAlign: 'right' }}>R {formatNum2(filteredSummary.orderVal)}</td>
                          <td style={{ textAlign: 'right', color: 'var(--text-success)' }}>R {formatNum2(filteredSummary.orderPaid)}</td>
                          <td style={{ textAlign: 'right', color: filteredSummary.orderOut > 0 ? 'var(--text-danger)' : 'var(--text-secondary)' }}>R {formatNum2(filteredSummary.orderOut)}</td>
                          <td style={{ textAlign: 'right', color: filteredSummary.totalOut > 0 ? 'var(--text-danger)' : 'var(--text-success)' }}>R {formatNum2(filteredSummary.totalOut)}</td>
                        </tr>
                      )}
                      {finFilteredProjects.length === 0 && (
                        <tr>
                          <td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '24px' }}>
                            No projects found matching the filter criteria.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          );
}
