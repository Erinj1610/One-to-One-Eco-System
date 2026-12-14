import React from 'react';
import { Briefcase, Calendar, FolderGit, Plus, ShoppingBag } from 'lucide-react';

export default function CrmProjectsTab({
  addProject, clientProjects, handleProjSort, navigate, projDatePreset, projEndDate, projStartDate, renderProjSortIcon, selectedClient, setProjDatePreset, setProjEndDate, setProjStartDate,
}) {
  return (
          <div className="card">
            <div className="card-head" style={{ background: 'none', borderBottom: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="card-title">Projects for the client</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-secondary)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  <button 
                    onClick={() => { setProjDatePreset('all'); setProjStartDate(''); setProjEndDate(''); }} 
                    style={{ background: projDatePreset === 'all' ? 'var(--text-info)' : 'none', color: projDatePreset === 'all' ? '#fff' : 'var(--text-primary)', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
                  >
                    All Time
                  </button>
                  <button 
                    onClick={() => { setProjDatePreset('week'); setProjStartDate(''); setProjEndDate(''); }} 
                    style={{ background: projDatePreset === 'week' ? 'var(--text-info)' : 'none', color: projDatePreset === 'week' ? '#fff' : 'var(--text-primary)', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
                  >
                    Last Week
                  </button>
                  <button 
                    onClick={() => { setProjDatePreset('month'); setProjStartDate(''); setProjEndDate(''); }} 
                    style={{ background: projDatePreset === 'month' ? 'var(--text-info)' : 'none', color: projDatePreset === 'month' ? '#fff' : 'var(--text-primary)', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
                  >
                    Last 30 Days
                  </button>
                  <button 
                    onClick={() => { setProjDatePreset('fy'); setProjStartDate(''); setProjEndDate(''); }} 
                    style={{ background: projDatePreset === 'fy' ? 'var(--text-info)' : 'none', color: projDatePreset === 'fy' ? '#fff' : 'var(--text-primary)', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
                  >
                    Financial Year
                  </button>
                </div>

                <div style={{ height: '20px', width: '1px', background: 'var(--border)' }}></div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '12px' }}>
                  <Calendar size={14} />
                  <input 
                    type="date" 
                    value={projStartDate}
                    onChange={(e) => { setProjStartDate(e.target.value); setProjDatePreset('custom'); }}
                    style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '6px', padding: '4px 8px', fontSize: '11px', color: 'var(--text-primary)', outline: 'none' }}
                  />
                  <span>to</span>
                  <input 
                    type="date" 
                    value={projEndDate}
                    onChange={(e) => { setProjEndDate(e.target.value); setProjDatePreset('custom'); }}
                    style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '6px', padding: '4px 8px', fontSize: '11px', color: 'var(--text-primary)', outline: 'none' }}
                  />
                </div>

                <button 
                  className="btn btn-primary" 
                  onClick={async () => {
                    const newKey = await addProject({
                      name: '',
                      client: selectedClient.name,
                      projectType: 'Design & Orders',
                      offering: 'Signature',
                      sqm: '',
                      pm: 'Dani',
                      targetMargin: 39,
                      actualMargin: 39,
                      designFees: [],
                      orders: [],
                      isDraft: true,
                      stage: '—',
                      status: 'Draft',
                      start: '—',
                      deadline: '—'
                    });
                    if (newKey) {
                      navigate(`/projects/${newKey}`);
                    }
                  }}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <Plus size={16} /> New Project
                </button>
              </div>
            </div>
            <table className="table" style={{ margin: 0 }}>
               <colgroup>
                 <col style={{ width: '13%' }} />
                 <col style={{ width: '12%' }} />
                 <col style={{ width: '11%' }} />
                 <col style={{ width: '10%' }} />
                 <col style={{ width: '7%' }} />
                 <col style={{ width: '6%' }} />
                 <col style={{ width: '8%' }} />
                 <col style={{ width: '8%' }} />
                 <col style={{ width: '8%' }} />
                 <col style={{ width: '9%' }} />
                 <col style={{ width: '8%' }} />
                 <col style={{ width: '10%' }} />
               </colgroup>
               <thead>
                 <tr>
                   <th onClick={() => handleProjSort('name')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                     <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Project {renderProjSortIcon('name')}</div>
                   </th>
                   <th onClick={() => handleProjSort('client')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                     <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Client {renderProjSortIcon('client')}</div>
                   </th>
                   <th onClick={() => handleProjSort('pm')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                     <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Project Manager {renderProjSortIcon('pm')}</div>
                   </th>
                   <th onClick={() => handleProjSort('projectType')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                     <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Project Type {renderProjSortIcon('projectType')}</div>
                   </th>
                   <th onClick={() => handleProjSort('designFees')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                     <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Design Fees {renderProjSortIcon('designFees')}</div>
                   </th>
                   <th onClick={() => handleProjSort('orders')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                     <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Orders {renderProjSortIcon('orders')}</div>
                   </th>
                   <th onClick={() => handleProjSort('margin')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                     <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Order Margin {renderProjSortIcon('margin')}</div>
                   </th>
                   <th onClick={() => handleProjSort('value')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                     <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Value {renderProjSortIcon('value')}</div>
                   </th>
                   <th onClick={() => handleProjSort('paid')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                     <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Paid {renderProjSortIcon('paid')}</div>
                   </th>
                   <th onClick={() => handleProjSort('outstanding')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                     <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Outstanding {renderProjSortIcon('outstanding')}</div>
                   </th>
                   <th onClick={() => handleProjSort('status')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                     <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Status {renderProjSortIcon('status')}</div>
                   </th>
                   <th onClick={() => handleProjSort('stage')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                     <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Stage {renderProjSortIcon('stage')}</div>
                   </th>
                 </tr>
               </thead>
               <tbody>
                 {clientProjects.map(p => {
                   const stagesList = ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5', 'Snags', 'Complete'];
                   const currentStageIdx = stagesList.indexOf(p.stage);
                   const progressPct = currentStageIdx === -1 ? 0 : Math.round(((currentStageIdx + 1) / stagesList.length) * 100);
                   
                   let totalValue = 0;
                   let totalPaid = 0;
                   let totalOutstanding = 0;
                   let actualMargin = p.actualMargin || 18;

                   const pMasterOrders = (p.scopedOrders || []).filter(o => !o.is_sub_order && !o.isSubOrder && !/-\d{3,}-\d{1,2}$/.test(String(o.id || '')));
                   const pOrdsToSum = pMasterOrders.length > 0 ? pMasterOrders : (p.scopedOrders || []);

                   if (pOrdsToSum && pOrdsToSum.length > 0) {
                      const totalOrderVal = pOrdsToSum.reduce((sum, o) => sum + (o.value || 0), 0);
                      if (totalOrderVal > 0) {
                        const orderCost = pOrdsToSum.reduce((sum, o) => {
                          return sum + (o.costValue !== undefined ? o.costValue : (o.value * 0.8));
                        }, 0);
                        actualMargin = Math.round(((totalOrderVal - orderCost) / totalOrderVal) * 100);
                      } else {
                        actualMargin = p.targetMargin || 18;
                      }
                    } else {
                      actualMargin = p.targetMargin || 18;
                    }

                   if (p.scopedDesignFees || p.scopedOrders) {
                     const dfVal = (p.scopedDesignFees || []).reduce((sum, d) => sum + (d.feeValue || 0), 0);
                     const dfPaid = (p.scopedDesignFees || []).reduce((sum, d) => sum + (d.paid || 0), 0);
                     const poVal = pOrdsToSum.reduce((sum, o) => sum + (o.value || 0), 0);
                     const poPaid = pOrdsToSum.reduce((sum, o) => sum + (o.paid || 0), 0);

                     totalValue = dfVal + poVal;
                     totalPaid = dfPaid + poPaid;
                     totalOutstanding = Math.max(0, totalValue - totalPaid);
                   }

                   const isUnderTarget = actualMargin < (p.targetMargin || 18);

                   const typeColors = {
                     'Design & Orders': 'b-info',
                     'Design-Only': 'b-warning',
                     'Orders-Only': 'b-success'
                   };

                   return (
                     <tr 
                       key={p.key || p.id || p.name} 
                       className="clickable hover-row" 
                       onClick={() => navigate(`/projects/${p.key || p.id || p.name.toLowerCase().replace(/\s+/g, '-')}`)}
                       style={{ borderBottom: '1px solid var(--border)', cursor: 'pointer' }}
                     >
                       <td>
                         <div style={{ fontWeight: 600, color: 'var(--text-info)' }}>{p.name}</div>
                       </td>
                       <td>
                         <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{p.client}</div>
                       </td>
                       <td>
                         <div style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>{p.pm || p.projectManager || '—'}</div>
                       </td>
                       <td>
                         <span className={`badge ${typeColors[p.projectType || 'Design & Orders']}`} style={{ fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                           {p.projectType === 'Orders-Only' ? <ShoppingBag size={10} /> : p.projectType === 'Design-Only' ? <FolderGit size={10} /> : <Briefcase size={10} />}
                           {p.projectType || 'Design & Orders'}
                         </span>
                       </td>
                       <td style={{ fontWeight: 500 }}>
                         {p.scopedDesignFees?.length || 0} <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>fees</span>
                       </td>
                       <td style={{ fontWeight: 500 }}>
                         {p.scopedOrders?.length || 0} <span style={{ fontSize: '10px', color: 'var(--text-tertiary)' }}>POs</span>
                       </td>
                       <td>
                         <div style={{ display: 'flex', flexDirection: 'column' }}>
                           <span style={{ fontWeight: 600, color: isUnderTarget ? 'var(--text-danger)' : 'var(--text-success)' }}>
                             {actualMargin}%
                           </span>
                           <span style={{ fontSize: '9px', color: 'var(--text-tertiary)' }}>Target: {p.targetMargin || 18}%</span>
                         </div>
                       </td>
                       <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                         R {totalValue.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                       </td>
                       <td style={{ fontWeight: 600, color: 'var(--text-success)' }}>
                         R {totalPaid.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                       </td>
                       <td style={{ color: totalOutstanding > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)', fontWeight: 600 }}>
                         R {totalOutstanding.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                       </td>
                       <td>
                         <span className={`badge ${p.status === 'Complete' ? 'b-success' : p.status === 'Ongoing' ? 'b-info' : p.status === 'Pending' ? 'b-warning' : 'b-default'}`} style={{ fontSize: '11px' }}>
                           {p.status || 'Draft'}
                         </span>
                       </td>
                       <td>
                         <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                           <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 500 }}>
                             <span>{p.stage}</span>
                             <span style={{ color: 'var(--text-tertiary)' }}>{progressPct}%</span>
                           </div>
                           <div style={{ width: '100%', height: '4px', background: 'var(--bg-secondary)', borderRadius: '2px', overflow: 'hidden' }}>
                             <div 
                               style={{ 
                                 width: `${progressPct}%`, 
                                 height: '100%', 
                                 background: p.status === 'Complete' ? 'var(--text-success)' : p.status === 'Ongoing' ? 'var(--text-info)' : p.status === 'Pending' ? 'var(--text-warning)' : 'var(--text-muted)',
                                 borderRadius: '2px',
                                 transition: 'width 0.4s ease'
                               }} 
                             />
                           </div>
                         </div>
                       </td>
                     </tr>
                   );
                 })}
                 {clientProjects.length === 0 && (
                   <tr>
                     <td colSpan={12} style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '20px' }}>
                       No projects linked to this client.
                     </td>
                   </tr>
                 )}
               </tbody>
             </table>
           </div>
  );
}
