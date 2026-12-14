import React from 'react';
import { Layers, Plus } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

export default function ProjectDesignTab({
  designFees, designWidths, isAdmin, navigate, onDesignResizeStart, p, setLinkClient, setLinkModalItem, setLinkProjectKey, setShowCreateDfModal,
}) {
  return (
              <div className="animation-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* PROJECT DESIGN FEES SUMMARY CARD */}
                <div className="card" style={{ border: '1.5px solid var(--border)' }}>
                   <div className="card-body" style={{ padding: '20px' }}>
                     <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                       <h3 style={{ margin: 0, fontSize: '15px', color: 'white', fontWeight: 600 }}>
                         Active Design Fees & Proposals for {p.name}
                       </h3>
                       <div style={{ display: 'flex', gap: '8px' }}>
                         <button className="btn btn-primary btn-sm" onClick={() => setShowCreateDfModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                           <Plus size={14} /> Add Design Fee Sub-project
                         </button>
                       </div>
                     </div>
 
                     {designFees.length === 0 ? (
                       <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-tertiary)' }}>
                         No design sub-fees or proposals have been created for this project yet. Click above to get started.
                       </div>
                     ) : (
                       <div style={{ overflowX: 'auto' }}>
                         <table className="table" style={{ margin: 0, tableLayout: 'fixed', width: '100%', fontSize: '12.5px' }}>
                           <thead>
                             <tr>
                               <th style={{ width: designWidths.ref, position: 'relative' }}>
                                 Fee Ref
                                 <div className="resize-handle" onMouseDown={e => onDesignResizeStart('ref', e)} />
                               </th>
                               <th style={{ width: designWidths.title, position: 'relative' }}>
                                 Fee Title
                                 <div className="resize-handle" onMouseDown={e => onDesignResizeStart('title', e)} />
                               </th>
                               <th style={{ width: designWidths.sqm, position: 'relative' }}>
                                 Scope Size
                                 <div className="resize-handle" onMouseDown={e => onDesignResizeStart('sqm', e)} />
                               </th>
                               <th style={{ width: designWidths.value, position: 'relative' }}>
                                 Fee Value (EX VAT)
                                 <div className="resize-handle" onMouseDown={e => onDesignResizeStart('value', e)} />
                               </th>
                               <th style={{ width: designWidths.paid, position: 'relative' }}>
                                 Amount Paid
                                 <div className="resize-handle" onMouseDown={e => onDesignResizeStart('paid', e)} />
                               </th>
                               <th style={{ width: designWidths.outstanding, position: 'relative' }}>
                                 Balance Outstanding
                                 <div className="resize-handle" onMouseDown={e => onDesignResizeStart('outstanding', e)} />
                               </th>
                               <th style={{ width: designWidths.margin, position: 'relative' }}>
                                 Design Margin
                                 <div className="resize-handle" onMouseDown={e => onDesignResizeStart('margin', e)} />
                               </th>
                               <th style={{ width: designWidths.status, position: 'relative' }}>
                                 Status
                               </th>
                             </tr>
                           </thead>
                           <tbody>
                             {designFees.map(f => (
                               <tr key={f.id}>
                                 <td style={{ fontFamily: 'monospace', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                                   <button 
                                     className="btn-link"
                                     style={{ 
                                       background: 'none', 
                                       border: 'none', 
                                       padding: 0, 
                                       fontFamily: 'inherit', 
                                       fontWeight: 'inherit', 
                                       color: 'var(--text-info)', 
                                       cursor: 'pointer',
                                       textDecoration: 'underline'
                                     }}
                                     onClick={() => navigate('/design', { state: { projectKey: p.key, openFeeId: f.id } })}
                                   >
                                     {f.id}
                                   </button>
                                   {isAdmin && (
                                     <button
                                       className="btn btn-ghost btn-sm"
                                       style={{ padding: '2px 4px', height: '20px', border: '1px solid var(--border)', fontSize: '9px', display: 'inline-flex', alignItems: 'center', gap: '2px', background: 'var(--bg-secondary)' }}
                                       title="Link / Shift Project or Client"
                                       onClick={(e) => {
                                         e.stopPropagation();
                                         setLinkModalItem(f);
                                         setLinkClient(f.projectClient || '');
                                         setLinkProjectKey(f.projectKey || '');
                                       }}
                                     >
                                       <Layers size={10} /> Link
                                     </button>
                                   )}
                                 </td>
                                 <td style={{ fontWeight: 500 }}>{f.name}</td>
                                 <td>{f.sqm} m²</td>
                                 <td style={{ fontWeight: 600, color: 'white' }}>R {formatNum2(f.feeValue)}</td>
                                 <td style={{ color: 'var(--text-success)' }}>R {formatNum2((f.paid || 0))}</td>
                                 <td style={{ fontWeight: 600, color: (f.outstanding || 0) > 0 ? 'var(--text-warning)' : 'var(--text-tertiary)' }}>
                                   R {formatNum2((f.outstanding || 0))}
                                 </td>
                                 <td style={{ fontWeight: 700, color: 'var(--text-success)' }}>{f.margin || 18}%</td>
                                 <td>
                                   <span className={`badge ${f.status === 'Approved' ? 'b-success' : f.status === 'In Review' ? 'b-warning' : 'b-default'}`}>
                                     {f.status}
                                   </span>
                                 </td>
                               </tr>
                             ))}
                           </tbody>
                         </table>
                       </div>
                     )}
                   </div>
                 </div>
               </div>
  );
}
