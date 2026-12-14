import React from 'react';
import { Calendar, Download, FolderOpen, ShieldCheck, X } from 'lucide-react';

export default function ReportsDrilldownModal({
  drilldownModal, formatZar, handleDrilldownSort, handleExportDrilldownToExcel, renderDrilldownSortIcon, setDrilldownModal, sortedDrilldownItems,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(8px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center',
          zIndex: 9999, padding: '24px', boxSizing: 'border-box'
        }}>
          <div style={{
            background: '#ffffff', // Solid high-contrast white background
            border: '2px solid #e2e8f0',
            borderRadius: '16px', width: '100%', maxWidth: '750px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4)', display: 'flex', 
            flexDirection: 'column', overflow: 'hidden', animation: 'modalEntry 0.2s ease-out',
            maxHeight: '85vh'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '20px 24px', borderBottom: '1px solid #e2e8f0',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              background: '#f8fafc' // Solid light gray header background
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', fontWeight: 700, color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <ShieldCheck size={14} /> KPI Metric Source Drill-down
                </div>
                <h3 style={{ margin: '4px 0 0 0', fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>
                  {drilldownModal.title}
                </h3>
                <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px', fontWeight: 600 }}>
                  Team Division: {drilldownModal.subtitle}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {sortedDrilldownItems.length > 0 && (
                  <button
                    onClick={handleExportDrilldownToExcel}
                    style={{
                      background: '#059669',
                      border: '1px solid #047857',
                      color: '#ffffff',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 14px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontWeight: 700,
                      boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={(e) => { e.currentTarget.style.background = '#047857'; }}
                    onMouseOut={(e) => { e.currentTarget.style.background = '#059669'; }}
                    title="Export to Excel (.xlsx)"
                  >
                    <Download size={14} /> Export Excel
                  </button>
                )}
                <button 
                  onClick={() => setDrilldownModal({ isOpen: false, title: '', subtitle: '', items: [] })}
                  style={{ 
                    background: '#ffffff', border: '1px solid #e2e8f0', 
                    color: '#475569', cursor: 'pointer', display: 'flex', 
                    alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', 
                    borderRadius: '50%', transition: 'all 0.2s' 
                  }}
                  onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'; e.currentTarget.style.color = '#ef4444'; }}
                  onMouseOut={(e) => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.color = '#475569'; }}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div style={{ padding: '24px', overflowY: 'auto', flex: 1, background: '#ffffff' }}>
              {drilldownModal.items.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#64748b', fontSize: '13px', padding: '40px 20px' }}>
                  <FolderOpen size={36} style={{ margin: '0 auto 12px auto', color: '#94a3b8' }} />
                  No database project orders found contributing to this calculation.
                </div>
              ) : (                <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '2px solid #cbd5e1', color: '#475569', background: '#f1f5f9' }}>
                      <th 
                        onClick={() => handleDrilldownSort('projectName')}
                        style={{ padding: '12px', fontWeight: 700, cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                          PROJECT NAME {renderDrilldownSortIcon('projectName')}
                        </div>
                      </th>
                      <th 
                        onClick={() => handleDrilldownSort('division')}
                        style={{ padding: '12px', fontWeight: 700, cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                          DIVISION {renderDrilldownSortIcon('division')}
                        </div>
                      </th>
                      <th 
                        onClick={() => handleDrilldownSort('invoiceNo')}
                        style={{ padding: '12px', fontWeight: 700, cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                          INVOICE / CN # {renderDrilldownSortIcon('invoiceNo')}
                        </div>
                      </th>
                      <th 
                        onClick={() => handleDrilldownSort('orderId')}
                        style={{ padding: '12px', fontWeight: 700, cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                          QUOTE ID {renderDrilldownSortIcon('orderId')}
                        </div>
                      </th>
                      <th 
                        onClick={() => handleDrilldownSort('quote_name')}
                        style={{ padding: '12px', fontWeight: 700, cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                          QUOTE NAME {renderDrilldownSortIcon('quote_name')}
                        </div>
                      </th>
                      <th 
                        onClick={() => handleDrilldownSort('date')}
                        style={{ padding: '12px', fontWeight: 700, cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center' }}>
                          DATE {renderDrilldownSortIcon('date')}
                        </div>
                      </th>
                      <th 
                        onClick={() => handleDrilldownSort('value')}
                        style={{ padding: '12px', fontWeight: 700, textAlign: 'right', cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', width: '100%' }}>
                          VALUE {renderDrilldownSortIcon('value')}
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedDrilldownItems.map((item, idx) => {
                      const isCred = item.isCredit || item.value < 0;
                      const invCode = item.invoiceNo || (item.orderId && item.orderId.match(/\((IN-[0-9]+|CN-[0-9]+|CR-[0-9]+)\)/i)?.[1]) || '';
                      return (
                        <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0', transition: 'background 0.2s', background: isCred ? 'rgba(239, 68, 68, 0.03)' : 'transparent' }} onMouseOver={(e) => e.currentTarget.style.background = isCred ? 'rgba(239, 68, 68, 0.08)' : '#f8fafc'} onMouseOut={(e) => e.currentTarget.style.background = isCred ? 'rgba(239, 68, 68, 0.03)' : 'transparent'}>
                          <td style={{ padding: '12px', fontWeight: 800, color: '#0f172a' }}>{item.projectName}</td>
                          <td style={{ padding: '12px', color: '#475569', fontWeight: 600, fontSize: '11.5px' }}>{item.division || 'Unassigned'}</td>
                          <td style={{ padding: '12px', fontFamily: 'monospace', color: isCred ? '#dc2626' : '#1e40af', fontWeight: 700 }}>
                            {invCode ? (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                {invCode}
                                {isCred && (
                                  <span style={{
                                    background: 'rgba(239, 68, 68, 0.12)',
                                    color: '#dc2626',
                                    border: '1px solid rgba(239, 68, 68, 0.3)',
                                    padding: '1px 5px',
                                    borderRadius: '4px',
                                    fontSize: '9.5px',
                                    fontWeight: 800
                                  }}>
                                    CREDIT
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span style={{ color: '#94a3b8', fontWeight: 400 }}>—</span>
                            )}
                          </td>
                          <td style={{ padding: '12px', fontFamily: 'monospace', color: '#475569', fontSize: '11.5px' }}>
                            {item.orderId}
                          </td>
                          <td style={{ padding: '12px', fontWeight: 600, color: '#0f172a' }}>{item.quote_name || 'General Spec'}</td>
                          <td style={{ padding: '12px', color: '#475569', fontWeight: 500 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Calendar size={12} style={{ color: '#64748b' }} /> {item.date ? String(item.date).split('T')[0] : '—'}
                            </div>
                          </td>
                          <td style={{ padding: '12px', textAlign: 'right', fontWeight: 800, fontSize: '13px', color: isCred ? '#dc2626' : '#059669' }}>
                            {isCred ? `- ${formatZar(Math.abs(item.value))}` : formatZar(item.value)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr style={{ background: '#f8fafc', borderTop: '2px solid #cbd5e1' }}>
                      <td colSpan={6} style={{ padding: '12px', fontWeight: 800, color: '#334155', textAlign: 'right' }}>
                        TOTAL NET VALUE:
                      </td>
                      <td style={{ padding: '12px', textAlign: 'right', fontWeight: 900, fontSize: '14px', color: (sortedDrilldownItems.reduce((s, it) => s + (Number(it.value) || 0), 0)) < 0 ? '#dc2626' : '#059669' }}>
                        {formatZar(sortedDrilldownItems.reduce((s, it) => s + (Number(it.value) || 0), 0))}
                      </td>
                    </tr>
                  </tfoot>
                </table>

              )}
            </div>

            {/* Modal Footer */}
            <div style={{
              padding: '16px 24px', borderTop: '1px solid #e2e8f0',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc'
            }}>
              <div>
                {sortedDrilldownItems.length > 0 && (
                  <button 
                    onClick={handleExportDrilldownToExcel}
                    style={{
                      background: '#10b981',
                      border: '1px solid #059669',
                      color: '#ffffff',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 18px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 700,
                      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={(e) => { e.currentTarget.style.background = '#059669'; }}
                    onMouseOut={(e) => { e.currentTarget.style.background = '#10b981'; }}
                  >
                    <Download size={15} /> Export to Excel (.xlsx)
                  </button>
                )}
              </div>
              <button 
                className="btn btn-secondary" 
                onClick={() => setDrilldownModal({ isOpen: false, title: '', subtitle: '', items: [] })}
                style={{ fontSize: '13px', padding: '8px 20px', cursor: 'pointer', borderRadius: '8px', fontWeight: 700, background: '#ffffff', border: '1px solid #cbd5e1', color: '#0f172a' }}
              >
                Close View
              </button>
            </div>
          </div>
        </div>
  );
}
