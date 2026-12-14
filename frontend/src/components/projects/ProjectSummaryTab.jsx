import React from 'react';
import { Wallet } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

export default function ProjectSummaryTab({
  blendedMargin, designFees, grandContractValue, grandOutstandingValue, grandPaidValue, id, navigate, orders, p, totalDesignPaid, totalDesignVal, totalOrderPaid, totalOrderVal,
}) {
  return (
              <div className="animation-fade-in">
                <div style={{ background: 'var(--bg-info)', borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: '20px', fontSize: '12.5px', color: 'var(--text-info)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Wallet size={14} />
                  <span><strong>Statement Overview:</strong> Consolidated summary showing sub-contract items, payments made, and outstanding supplier pipelines.</span>
                </div>

                {/* Grid Financial Cards (FLUID PROPORTIONAL) */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '12px', marginBottom: '24px' }}>
                  <div className="stat-card" style={{ padding: '12px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 600 }}>Orders Pipeline</span>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-info)', marginTop: '4px' }}>
                      Billed: R {formatNum2(totalOrderVal)}<br />
                      <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-success)' }}>Paid: R {formatNum2(totalOrderPaid)}</span>
                    </div>
                  </div>
                  <div className="stat-card" style={{ padding: '12px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 600 }}>Design Portfolio</span>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-info)', marginTop: '4px' }}>
                      Billed: R {formatNum2(totalDesignVal)}<br />
                      <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-success)' }}>Paid: R {formatNum2(totalDesignPaid)}</span>
                    </div>
                  </div>
                  <div className="stat-card" style={{ padding: '12px 14px', background: 'rgba(16,185,129,0.02)', border: '1px solid rgba(16,185,129,0.2)' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-success)', textTransform: 'uppercase', fontWeight: 600 }}>Grand Total Paid</span>
                    <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-success)', marginTop: '8px' }}>R {formatNum2(grandPaidValue)}</div>
                  </div>
                  <div className="stat-card" style={{ padding: '12px 14px', background: 'rgba(245,158,11,0.02)', border: '1px solid rgba(245,158,11,0.2)' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-warning)', textTransform: 'uppercase', fontWeight: 600 }}>Outstanding ZAR</span>
                    <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-warning)', marginTop: '8px' }}>R {formatNum2(grandOutstandingValue)}</div>
                  </div>
                  <div className="stat-card" style={{ padding: '12px 14px', background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 600 }}>Product Orders Margin</span>
                    <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '8px' }}>{orders.length === 0 ? '—' : `${blendedMargin}%`}</div>
                  </div>
                </div>

                {/* Sub-ledgers list */}
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px' }}>
                  
                  {/* Orders Statement */}
                  <div>
                    <div className="section-label" style={{ marginBottom: '10px' }}>Orders pipeline</div>
                    <div className="card" style={{ padding: '10px' }}>
                      <table className="table" style={{ margin: 0, fontSize: '12px' }}>
                        <thead>
                          <tr>
                            <th>Order ID</th>
                            <th>Order Name</th>
                            <th>Supplier</th>
                            <th>Order Value</th>
                            <th>Margin</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {orders.map(o => {
                             const cost = o.costValue || 0;
                             const retail = o.value || 0;
                             const orderMargin = retail > 0 ? Math.round(((retail - cost) / retail) * 100) : 0;
                             return (
                               <tr key={o.id} className="clickable hover-row" onClick={() => navigate('/orders', { state: { projectKey: p.key || id, openOrderId: o.id } })}>
                                 <td style={{ fontFamily: 'monospace', color: 'var(--text-info)', textDecoration: 'underline', fontWeight: 600 }}>{o.id}</td>
                                 <td style={{ fontWeight: 600 }}>{o.quote_name || 'General Spec'}</td>
                                 <td style={{ fontWeight: 500 }}>{o.supplier}</td>
                                 <td style={{ fontWeight: 600 }}>R {formatNum2((o.value || 0))}</td>
                                 <td style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{orderMargin}%</td>
                                 <td>
                                   <span className={`badge ${o.status === 'Complete' ? 'b-success' : o.status === 'Ongoing' ? 'b-info' : o.status === 'Pending' ? 'b-warning' : 'b-default'}`}>{o.status}</span>
                                 </td>
                               </tr>
                             );
                           })}
                          {orders.length === 0 && (
                            <tr>
                              <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-tertiary)' }}>No product orders pipeline.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Design Sub-contracts Statement */}
                  <div>
                    <div className="section-label" style={{ marginBottom: '10px' }}>Design fees statement</div>
                    <div className="card" style={{ padding: '10px' }}>
                      <table className="table" style={{ margin: 0, fontSize: '12px' }}>
                        <thead>
                          <tr>
                            <th>Sub-fee Proposal</th>
                            <th>Fee Value</th>
                            <th>Paid</th>
                            <th>Margin</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {designFees.map(df => (
                             <tr key={df.id}>
                               <td style={{ fontWeight: 600, color: 'var(--text-info)' }}>{df.name}</td>
                               <td style={{ fontWeight: 600 }}>R {formatNum2((df.feeValue || 0))}</td>
                               <td style={{ color: 'var(--text-success)' }}>R {formatNum2((df.paid || 0))}</td>
                               <td style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{df.margin || 18}%</td>
                               <td>
                                 <span className={`badge ${df.status === 'Approved' ? 'b-success' : 'b-default'}`}>{df.status}</span>
                               </td>
                             </tr>
                           ))}
                          {designFees.length === 0 && (
                            <tr>
                              <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-tertiary)' }}>No design sub-contracts.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                </div>

                {/* Sun Tzu Advisory Banner & Project Health scoring grid */}
                <div style={{ marginTop: '24px' }}>
                  {/* Vitals Console */}
                  <div className="card" style={{ margin: 0, border: '1px solid var(--border)', padding: '16px 20px' }}>
                    <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px', display: 'block' }}>Project Health Scoring</span>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                      <div>
                        <div style={{ display: 'flex', justifyItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', marginBottom: '4px' }}>
                          <span>Deadline Risk Index</span>
                          <span style={{ fontWeight: 600, color: (!p.start || p.start === '—' || p.start === '') ? 'var(--text-secondary)' : (p.status === 'Off track' ? 'var(--text-danger)' : 'var(--text-success)') }}>
                            {(!p.start || p.start === '—' || p.start === '') ? 'No data' : (p.status === 'Off track' ? 'Critical' : 'Stable')}
                          </span>
                        </div>
                        <div style={{ width: '100%', height: '5px', background: 'var(--bg-secondary)', borderRadius: '2.5px' }}>
                          <div style={{ width: (!p.start || p.start === '—' || p.start === '') ? '0%' : (p.status === 'Off track' ? '90%' : '15%'), height: '100%', background: (!p.start || p.start === '—' || p.start === '') ? 'var(--border)' : (p.status === 'Off track' ? 'var(--text-danger)' : 'var(--text-success)'), borderRadius: '2.5px' }} />
                        </div>
                      </div>

                      <div>
                        <div style={{ display: 'flex', justifyItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', marginBottom: '4px' }}>
                          <span>Blended Margin Index</span>
                          <span style={{ fontWeight: 600, color: grandContractValue === 0 ? 'var(--text-secondary)' : blendedMargin < (p.targetMargin || 39) ? 'var(--text-danger)' : 'var(--text-success)' }}>
                            {grandContractValue === 0 ? 'No data' : (blendedMargin < (p.targetMargin || 39) ? 'Under Target' : 'Optimal')}
                          </span>
                        </div>
                        <div style={{ width: '100%', height: '5px', background: 'var(--bg-secondary)', borderRadius: '2.5px' }}>
                          <div style={{ width: grandContractValue === 0 ? '0%' : (blendedMargin < (p.targetMargin || 39) ? '80%' : '100%'), height: '100%', background: grandContractValue === 0 ? 'var(--border)' : (blendedMargin < (p.targetMargin || 39) ? 'var(--text-danger)' : 'var(--text-success)'), borderRadius: '2.5px' }} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
  );
}
