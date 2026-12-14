import React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export default function ReportsSalesKpiTab({
  activeDivisionsList, collapsedTables, currentFinancialYear, dynamicAnnual, dynamicAwaiting, dynamicDelivered, dynamicInvoiced, dynamicPipeline, formatZar, getVarianceColor, navigate, prevMonthName, rollingMonths, selectedMonthName, selectedSeqIndex, selectedYear, sumAnnualTotal, sumAwaitingStockTotal, sumPipelineTotal, toggleCollapse, triggerDrilldown,
}) {
  return (
        <>
          {/* KPI TOP LEVEL SUMMARY CARDS */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', 
            gap: '16px', 
            marginBottom: '24px' 
          }}>
            <div style={{ 
              background: '#ffffff', 
              padding: '18px 20px', 
              borderRadius: '12px', 
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
            }}>
              <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Invoiced ({selectedMonthName} {selectedYear})
              </div>
              <div style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', marginTop: '6px', letterSpacing: '-0.02em', fontFamily: 'monospace' }}>
                {formatZar(Object.values(dynamicInvoiced).reduce((s, r) => s + r.actual, 0))}
              </div>
              <div style={{ fontSize: '11.5px', color: '#10b981', fontWeight: 600, marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span>●</span> KPI 1 Closed Revenue
              </div>
            </div>

            <div style={{ 
              background: '#ffffff', 
              padding: '18px 20px', 
              borderRadius: '12px', 
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
            }}>
              <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Awaiting Stock ({rollingMonths[0].label})
              </div>
              <div style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', marginTop: '6px', letterSpacing: '-0.02em', fontFamily: 'monospace' }}>
                {formatZar(Object.values(dynamicAwaiting).reduce((s, r) => s + r.col0, 0))}
              </div>
              <div style={{ fontSize: '11.5px', color: '#3b82f6', fontWeight: 600, marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span>●</span> KPI 2 Pending Delivery
              </div>
            </div>

            <div style={{ 
              background: '#ffffff', 
              padding: '18px 20px', 
              borderRadius: '12px', 
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
            }}>
              <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Pipeline Target ({rollingMonths[0].label})
              </div>
              <div style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', marginTop: '6px', letterSpacing: '-0.02em', fontFamily: 'monospace' }}>
                {formatZar(Object.values(dynamicPipeline).reduce((s, r) => s + r.col0, 0))}
              </div>
              <div style={{ fontSize: '11.5px', color: '#f59e0b', fontWeight: 600, marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span>●</span> KPI 3 Probability Stage
              </div>
            </div>

            <div style={{ 
              background: '#ffffff', 
              padding: '18px 20px', 
              borderRadius: '12px', 
              border: '1px solid #e2e8f0',
              boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
            }}>
              <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Total Projected YTD
              </div>
              <div style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', marginTop: '6px', letterSpacing: '-0.02em', fontFamily: 'monospace' }}>
                {formatZar(Object.values(dynamicAnnual).reduce((s, r) => s + sumAnnualTotal(r), 0))}
              </div>
              <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600, marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span>●</span> KPI 4 Combined Forecast
              </div>
            </div>
          </div>

          {/* KPI 1: SALES INVOICED */}
          <div style={{ marginBottom: '24px', border: '1px solid #e2e8f0', background: '#ffffff', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
            <div 
              onClick={() => toggleCollapse('kpi1')}
              style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', userSelect: 'none', background: '#ffffff' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ color: '#64748b' }}>{collapsedTables.kpi1 ? <ChevronDown size={16} /> : <ChevronUp size={16} />}</span>
                <div>
                  <span style={{ fontWeight: 800, fontSize: '13.5px', color: '#0f172a', letterSpacing: '-0.01em' }}>
                    KPI 1: Sales Invoiced ({selectedMonthName} {selectedYear})
                  </span>
                  <span style={{ fontSize: '11.5px', color: '#64748b', marginLeft: '10px', fontWeight: 500 }}>
                    Closed tax invoices & credits aligned to FY {currentFinancialYear}
                  </span>
                </div>
              </div>
              <span style={{ fontSize: '11px', background: '#f1f5f9', color: '#475569', padding: '3px 9px', borderRadius: '6px', fontWeight: 700, border: '1px solid #e2e8f0' }}>FY: {currentFinancialYear}</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Division / Team Manager</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Actual Invoiced</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Budget</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Variance</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>YTD Actual (from March)</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>YTD Budget ({selectedSeqIndex + 1} mos)</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>YTD Variance</th>
                  </tr>
                </thead>
                <tbody>
                  {!collapsedTables.kpi1 && activeDivisionsList.map((div) => {
                    const row = dynamicInvoiced[div] || { actual: 0, budget: 0, ytdActual: 0, ytdBudget: 0 };
                    const variance = row.actual - row.budget;
                    const ytdVariance = row.ytdActual - row.ytdBudget;
                    return (
                      <tr key={div} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '12px 18px', fontWeight: 700, color: '#0f172a' }}>{div}</td>
                        <td 
                          onClick={() => row.actual > 0 && triggerDrilldown('Actual Invoiced', div, 'invoiced')}
                          style={{ padding: '12px 16px', cursor: row.actual > 0 ? 'pointer' : 'default', textDecoration: row.actual > 0 ? 'underline' : 'none', color: row.actual > 0 ? '#3b82f6' : 'inherit' }}
                        >
                          {formatZar(row.actual)}
                        </td>
                        <td style={{ padding: '12px 16px' }}>{formatZar(row.budget)}</td>
                        <td style={{ padding: '12px 16px', fontWeight: 600, color: getVarianceColor(variance) }}>{formatZar(variance)}</td>
                        <td 
                          onClick={() => row.ytdActual > 0 && triggerDrilldown('YTD Actual Invoiced', div, 'invoiced', 'ytd')}
                          style={{ padding: '12px 16px', cursor: row.ytdActual > 0 ? 'pointer' : 'default', textDecoration: row.ytdActual > 0 ? 'underline' : 'none', color: row.ytdActual > 0 ? '#3b82f6' : 'inherit' }}
                        >
                          {formatZar(row.ytdActual)}
                        </td>
                        <td style={{ padding: '12px 16px' }}>{formatZar(row.ytdBudget)}</td>
                        <td style={{ padding: '12px 16px', fontWeight: 600, color: getVarianceColor(ytdVariance) }}>{formatZar(ytdVariance)}</td>
                      </tr>
                    );
                  })}
                  {/* TOTAL ROW */}
                  <tr style={{ background: '#f8fafc', fontWeight: 800, borderTop: '2px solid #e2e8f0' }}>
                    <td style={{ padding: '14px 18px', color: '#0f172a' }}>TOTAL</td>
                    <td 
                      onClick={() => {
                        const tot = Object.values(dynamicInvoiced).reduce((s, r) => s + r.actual, 0);
                        if (tot !== 0) triggerDrilldown('Actual Invoiced (Total)', 'ALL', 'invoiced');
                      }}
                      style={{ 
                        padding: '14px 18px', 
                        cursor: Object.values(dynamicInvoiced).reduce((s, r) => s + r.actual, 0) !== 0 ? 'pointer' : 'default', 
                        textDecoration: Object.values(dynamicInvoiced).reduce((s, r) => s + r.actual, 0) !== 0 ? 'underline' : 'none', 
                        color: Object.values(dynamicInvoiced).reduce((s, r) => s + r.actual, 0) !== 0 ? '#0f172a' : 'inherit',
                        fontFamily: 'monospace'
                      }}
                    >
                      {formatZar(Object.values(dynamicInvoiced).reduce((s, r) => s + r.actual, 0))}
                    </td>
                    <td style={{ padding: '14px 18px', fontFamily: 'monospace', color: '#475569' }}>{formatZar(Object.values(dynamicInvoiced).reduce((s, r) => s + r.budget, 0))}</td>
                    <td style={{ padding: '14px 18px', fontFamily: 'monospace', color: getVarianceColor(Object.values(dynamicInvoiced).reduce((s, r) => s + r.actual, 0) - Object.values(dynamicInvoiced).reduce((s, r) => s + r.budget, 0)) }}>
                      {formatZar(Object.values(dynamicInvoiced).reduce((s, r) => s + r.actual, 0) - Object.values(dynamicInvoiced).reduce((s, r) => s + r.budget, 0))}
                    </td>
                    <td 
                      onClick={() => {
                        const tot = Object.values(dynamicInvoiced).reduce((s, r) => s + r.ytdActual, 0);
                        if (tot !== 0) triggerDrilldown('YTD Actual Invoiced (Total)', 'ALL', 'invoiced', 'ytd');
                      }}
                      style={{ 
                        padding: '14px 18px', 
                        cursor: Object.values(dynamicInvoiced).reduce((s, r) => s + r.ytdActual, 0) !== 0 ? 'pointer' : 'default', 
                        textDecoration: Object.values(dynamicInvoiced).reduce((s, r) => s + r.ytdActual, 0) !== 0 ? 'underline' : 'none', 
                        color: Object.values(dynamicInvoiced).reduce((s, r) => s + r.ytdActual, 0) !== 0 ? '#0f172a' : 'inherit',
                        fontFamily: 'monospace'
                      }}
                    >
                      {formatZar(Object.values(dynamicInvoiced).reduce((s, r) => s + r.ytdActual, 0))}
                    </td>
                    <td style={{ padding: '14px 18px', fontFamily: 'monospace', color: '#475569' }}>{formatZar(Object.values(dynamicInvoiced).reduce((s, r) => s + r.ytdBudget, 0))}</td>
                    <td style={{ padding: '14px 18px', fontFamily: 'monospace', color: getVarianceColor(Object.values(dynamicInvoiced).reduce((s, r) => s + r.ytdActual, 0) - Object.values(dynamicInvoiced).reduce((s, r) => s + r.ytdBudget, 0)) }}>
                      {formatZar(Object.values(dynamicInvoiced).reduce((s, r) => s + r.ytdActual, 0) - Object.values(dynamicInvoiced).reduce((s, r) => s + r.ytdBudget, 0))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* KPI 2: TO BE INVOICED */}
          <div style={{ marginBottom: '24px', border: '1px solid #e2e8f0', background: '#ffffff', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
            <div 
              onClick={() => toggleCollapse('kpi2')}
              style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', userSelect: 'none', background: '#ffffff' }}
            >
              <span style={{ color: '#64748b' }}>{collapsedTables.kpi2 ? <ChevronDown size={16} /> : <ChevronUp size={16} />}</span>
              <div>
                <span style={{ fontWeight: 800, fontSize: '13.5px', color: '#0f172a', letterSpacing: '-0.01em' }}>
                  KPI 2: To Be Invoiced (Awaiting Stock)
                </span>
                <span style={{ fontSize: '11.5px', color: '#64748b', marginLeft: '10px', fontWeight: 500 }}>
                  Confirmed production orders awaiting stock arrival before billing
                </span>
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Division / Team Manager</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{rollingMonths[0].label}</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{rollingMonths[1].label}</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{rollingMonths[2].label}</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{rollingMonths[3].label}</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Pipeline</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Target</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Variance</th>
                  </tr>
                </thead>
                <tbody>
                  {!collapsedTables.kpi2 && activeDivisionsList.map((div) => {
                    const row = dynamicAwaiting[div] || { col0: 0, col1: 0, col2: 0, col3: 0, target: 0 };
                    const total = sumAwaitingStockTotal(row);
                    const variance = total - row.target;
                    return (
                      <tr key={div} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '12px 18px', fontWeight: 700, color: '#0f172a' }}>{div}</td>
                        <td 
                          onClick={() => row.col0 > 0 && triggerDrilldown(rollingMonths[0].label, div, 'awaiting', 0)}
                          style={{ padding: '12px 16px', cursor: row.col0 > 0 ? 'pointer' : 'default', textDecoration: row.col0 > 0 ? 'underline' : 'none', color: row.col0 > 0 ? '#3b82f6' : 'inherit' }}
                        >
                          {formatZar(row.col0)}
                        </td>
                        <td 
                          onClick={() => row.col1 > 0 && triggerDrilldown(rollingMonths[1].label, div, 'awaiting', 1)}
                          style={{ padding: '12px 16px', cursor: row.col1 > 0 ? 'pointer' : 'default', textDecoration: row.col1 > 0 ? 'underline' : 'none', color: row.col1 > 0 ? '#3b82f6' : 'inherit' }}
                        >
                          {formatZar(row.col1)}
                        </td>
                        <td 
                          onClick={() => row.col2 > 0 && triggerDrilldown(rollingMonths[2].label, div, 'awaiting', 2)}
                          style={{ padding: '12px 16px', cursor: row.col2 > 0 ? 'pointer' : 'default', textDecoration: row.col2 > 0 ? 'underline' : 'none', color: row.col2 > 0 ? '#3b82f6' : 'inherit' }}
                        >
                          {formatZar(row.col2)}
                        </td>
                        <td 
                          onClick={() => row.col3 > 0 && triggerDrilldown(rollingMonths[3].label, div, 'awaiting', 3)}
                          style={{ padding: '12px 16px', cursor: row.col3 > 0 ? 'pointer' : 'default', textDecoration: row.col3 > 0 ? 'underline' : 'none', color: row.col3 > 0 ? '#3b82f6' : 'inherit' }}
                        >
                          {formatZar(row.col3)}
                        </td>
                        <td 
                          onClick={() => total > 0 && triggerDrilldown('Total Awaiting Stock', div, 'awaiting')}
                          style={{ padding: '12px 16px', fontWeight: 600, cursor: total > 0 ? 'pointer' : 'default', textDecoration: total > 0 ? 'underline' : 'none', color: total > 0 ? '#3b82f6' : 'inherit' }}
                        >
                          {formatZar(total)}
                        </td>
                        <td style={{ padding: '12px 16px' }}>{formatZar(row.target)}</td>
                        <td style={{ padding: '12px 16px', fontWeight: 600, color: getVarianceColor(variance) }}>{formatZar(variance)}</td>
                      </tr>
                    );
                  })}
                  {/* TOTAL ROW */}
                  <tr style={{ background: '#f8fafc', fontWeight: 800, borderTop: '2px solid #e2e8f0' }}>
                    <td style={{ padding: '14px 18px', color: '#0f172a' }}>TOTAL</td>
                    <td 
                      onClick={() => {
                        const tot = Object.values(dynamicAwaiting).reduce((s, r) => s + r.col0, 0);
                        if (tot > 0) triggerDrilldown(`${rollingMonths[0].label} Awaiting Stock (Total)`, 'ALL', 'awaiting', 0);
                      }}
                      style={{ 
                        padding: '12px 16px', 
                        cursor: Object.values(dynamicAwaiting).reduce((s, r) => s + r.col0, 0) > 0 ? 'pointer' : 'default', 
                        textDecoration: Object.values(dynamicAwaiting).reduce((s, r) => s + r.col0, 0) > 0 ? 'underline' : 'none', 
                        color: Object.values(dynamicAwaiting).reduce((s, r) => s + r.col0, 0) > 0 ? '#3b82f6' : 'inherit' 
                      }}
                    >
                      {formatZar(Object.values(dynamicAwaiting).reduce((s, r) => s + r.col0, 0))}
                    </td>
                    <td 
                      onClick={() => {
                        const tot = Object.values(dynamicAwaiting).reduce((s, r) => s + r.col1, 0);
                        if (tot > 0) triggerDrilldown(`${rollingMonths[1].label} Awaiting Stock (Total)`, 'ALL', 'awaiting', 1);
                      }}
                      style={{ 
                        padding: '12px 16px', 
                        cursor: Object.values(dynamicAwaiting).reduce((s, r) => s + r.col1, 0) > 0 ? 'pointer' : 'default', 
                        textDecoration: Object.values(dynamicAwaiting).reduce((s, r) => s + r.col1, 0) > 0 ? 'underline' : 'none', 
                        color: Object.values(dynamicAwaiting).reduce((s, r) => s + r.col1, 0) > 0 ? '#3b82f6' : 'inherit' 
                      }}
                    >
                      {formatZar(Object.values(dynamicAwaiting).reduce((s, r) => s + r.col1, 0))}
                    </td>
                    <td 
                      onClick={() => {
                        const tot = Object.values(dynamicAwaiting).reduce((s, r) => s + r.col2, 0);
                        if (tot > 0) triggerDrilldown(`${rollingMonths[2].label} Awaiting Stock (Total)`, 'ALL', 'awaiting', 2);
                      }}
                      style={{ 
                        padding: '12px 16px', 
                        cursor: Object.values(dynamicAwaiting).reduce((s, r) => s + r.col2, 0) > 0 ? 'pointer' : 'default', 
                        textDecoration: Object.values(dynamicAwaiting).reduce((s, r) => s + r.col2, 0) > 0 ? 'underline' : 'none', 
                        color: Object.values(dynamicAwaiting).reduce((s, r) => s + r.col2, 0) > 0 ? '#3b82f6' : 'inherit' 
                      }}
                    >
                      {formatZar(Object.values(dynamicAwaiting).reduce((s, r) => s + r.col2, 0))}
                    </td>
                    <td 
                      onClick={() => {
                        const tot = Object.values(dynamicAwaiting).reduce((s, r) => s + r.col3, 0);
                        if (tot > 0) triggerDrilldown(`${rollingMonths[3].label} Awaiting Stock (Total)`, 'ALL', 'awaiting', 3);
                      }}
                      style={{ 
                        padding: '12px 16px', 
                        cursor: Object.values(dynamicAwaiting).reduce((s, r) => s + r.col3, 0) > 0 ? 'pointer' : 'default', 
                        textDecoration: Object.values(dynamicAwaiting).reduce((s, r) => s + r.col3, 0) > 0 ? 'underline' : 'none', 
                        color: Object.values(dynamicAwaiting).reduce((s, r) => s + r.col3, 0) > 0 ? '#3b82f6' : 'inherit' 
                      }}
                    >
                      {formatZar(Object.values(dynamicAwaiting).reduce((s, r) => s + r.col3, 0))}
                    </td>
                    <td 
                      onClick={() => {
                        const tot = Object.values(dynamicAwaiting).reduce((s, r) => s + sumAwaitingStockTotal(r), 0);
                        if (tot > 0) triggerDrilldown('Total Awaiting Stock (All Divisions)', 'ALL', 'awaiting');
                      }}
                      style={{ 
                        padding: '12px 16px', 
                        fontWeight: 600,
                        cursor: Object.values(dynamicAwaiting).reduce((s, r) => s + sumAwaitingStockTotal(r), 0) > 0 ? 'pointer' : 'default', 
                        textDecoration: Object.values(dynamicAwaiting).reduce((s, r) => s + sumAwaitingStockTotal(r), 0) > 0 ? 'underline' : 'none', 
                        color: Object.values(dynamicAwaiting).reduce((s, r) => s + sumAwaitingStockTotal(r), 0) > 0 ? '#3b82f6' : 'inherit' 
                      }}
                    >
                      {formatZar(Object.values(dynamicAwaiting).reduce((s, r) => s + sumAwaitingStockTotal(r), 0))}
                    </td>
                    <td style={{ padding: '12px 16px' }}>{formatZar(Object.values(dynamicAwaiting).reduce((s, r) => s + r.target, 0))}</td>
                    <td style={{ padding: '12px 16px', color: getVarianceColor(Object.values(dynamicAwaiting).reduce((s, r) => s + sumAwaitingStockTotal(r), 0) - Object.values(dynamicAwaiting).reduce((s, r) => s + r.target, 0)) }}>
                      {formatZar(Object.values(dynamicAwaiting).reduce((s, r) => s + sumAwaitingStockTotal(r), 0) - Object.values(dynamicAwaiting).reduce((s, r) => s + r.target, 0))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* KPI 3: PIPELINE */}
          <div style={{ marginBottom: '24px', border: '1px solid #e2e8f0', background: '#ffffff', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
            <div 
              style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', background: '#ffffff' }}
            >
              <div 
                onClick={() => toggleCollapse('kpi3')}
                style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', userSelect: 'none' }}
              >
                <span style={{ color: '#64748b' }}>{collapsedTables.kpi3 ? <ChevronDown size={16} /> : <ChevronUp size={16} />}</span>
                <div>
                  <span style={{ fontWeight: 800, fontSize: '13.5px', color: '#0f172a', letterSpacing: '-0.01em' }}>
                    KPI 3: Sales Pipeline Projections (Expected Deposits Ex-VAT)
                  </span>
                  <span style={{ fontSize: '11.5px', color: '#64748b', marginLeft: '10px', fontWeight: 500 }}>
                    Scheduled deposit forecasts ex-VAT (TBC dates excluded)
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => navigate('/sales-tracker', { state: { view: 'pipeline' } })}
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 600,
                    padding: '5px 12px',
                    height: '30px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    borderRadius: '8px',
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    color: '#0f172a',
                    cursor: 'pointer'
                  }}
                >
                  <span>⚡ Manage Expected Dates in SalesTracker</span>
                </button>
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Division / Team Manager</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{rollingMonths[0].label}</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{rollingMonths[1].label}</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{rollingMonths[2].label}</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{rollingMonths[3].label}</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Pipeline</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Target</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Variance</th>
                  </tr>
                </thead>
                <tbody>
                  {!collapsedTables.kpi3 && activeDivisionsList.map((div) => {
                    const row = dynamicPipeline[div] || { col0: 0, col1: 0, col2: 0, col3: 0, target: 0 };
                    const total = sumPipelineTotal(row);
                    const variance = total - row.target;
                    return (
                      <tr key={div} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '12px 18px', fontWeight: 700, color: '#0f172a' }}>{div}</td>
                        <td 
                          onClick={() => row.col0 > 0 && triggerDrilldown(rollingMonths[0].label, div, 'pipeline', 0)}
                          style={{ padding: '12px 16px', cursor: row.col0 > 0 ? 'pointer' : 'default', textDecoration: row.col0 > 0 ? 'underline' : 'none', color: row.col0 > 0 ? '#3b82f6' : 'inherit' }}
                        >
                          {formatZar(row.col0)}
                        </td>
                        <td 
                          onClick={() => row.col1 > 0 && triggerDrilldown(rollingMonths[1].label, div, 'pipeline', 1)}
                          style={{ padding: '12px 16px', cursor: row.col1 > 0 ? 'pointer' : 'default', textDecoration: row.col1 > 0 ? 'underline' : 'none', color: row.col1 > 0 ? '#3b82f6' : 'inherit' }}
                        >
                          {formatZar(row.col1)}
                        </td>
                        <td 
                          onClick={() => row.col2 > 0 && triggerDrilldown(rollingMonths[2].label, div, 'pipeline', 2)}
                          style={{ padding: '12px 16px', cursor: row.col2 > 0 ? 'pointer' : 'default', textDecoration: row.col2 > 0 ? 'underline' : 'none', color: row.col2 > 0 ? '#3b82f6' : 'inherit' }}
                        >
                          {formatZar(row.col2)}
                        </td>
                        <td 
                          onClick={() => row.col3 > 0 && triggerDrilldown(rollingMonths[3].label, div, 'pipeline', 3)}
                          style={{ padding: '12px 16px', cursor: row.col3 > 0 ? 'pointer' : 'default', textDecoration: row.col3 > 0 ? 'underline' : 'none', color: row.col3 > 0 ? '#3b82f6' : 'inherit' }}
                        >
                          {formatZar(row.col3)}
                        </td>
                        <td 
                          onClick={() => total > 0 && triggerDrilldown('Total Pipeline Projections', div, 'pipeline')}
                          style={{ padding: '12px 16px', fontWeight: 600, cursor: total > 0 ? 'pointer' : 'default', textDecoration: total > 0 ? 'underline' : 'none', color: total > 0 ? '#3b82f6' : 'inherit' }}
                        >
                          {formatZar(total)}
                        </td>
                        <td style={{ padding: '12px 16px' }}>{formatZar(row.target)}</td>
                        <td style={{ padding: '12px 16px', fontWeight: 600, color: getVarianceColor(variance) }}>{formatZar(variance)}</td>
                      </tr>
                    );
                  })}
                  {/* TOTAL ROW */}
                  <tr style={{ background: 'rgba(0,0,0,0.08)', fontWeight: 700 }}>
                    <td style={{ padding: '12px 16px' }}>TOTAL</td>
                    <td 
                      onClick={() => {
                        const tot = Object.values(dynamicPipeline).reduce((s, r) => s + r.col0, 0);
                        if (tot > 0) triggerDrilldown(`${rollingMonths[0].label} Pipeline (Total)`, 'ALL', 'pipeline', 0);
                      }}
                      style={{ 
                        padding: '12px 16px', 
                        cursor: Object.values(dynamicPipeline).reduce((s, r) => s + r.col0, 0) > 0 ? 'pointer' : 'default', 
                        textDecoration: Object.values(dynamicPipeline).reduce((s, r) => s + r.col0, 0) > 0 ? 'underline' : 'none', 
                        color: Object.values(dynamicPipeline).reduce((s, r) => s + r.col0, 0) > 0 ? '#3b82f6' : 'inherit' 
                      }}
                    >
                      {formatZar(Object.values(dynamicPipeline).reduce((s, r) => s + r.col0, 0))}
                    </td>
                    <td 
                      onClick={() => {
                        const tot = Object.values(dynamicPipeline).reduce((s, r) => s + r.col1, 0);
                        if (tot > 0) triggerDrilldown(`${rollingMonths[1].label} Pipeline (Total)`, 'ALL', 'pipeline', 1);
                      }}
                      style={{ 
                        padding: '12px 16px', 
                        cursor: Object.values(dynamicPipeline).reduce((s, r) => s + r.col1, 0) > 0 ? 'pointer' : 'default', 
                        textDecoration: Object.values(dynamicPipeline).reduce((s, r) => s + r.col1, 0) > 0 ? 'underline' : 'none', 
                        color: Object.values(dynamicPipeline).reduce((s, r) => s + r.col1, 0) > 0 ? '#3b82f6' : 'inherit' 
                      }}
                    >
                      {formatZar(Object.values(dynamicPipeline).reduce((s, r) => s + r.col1, 0))}
                    </td>
                    <td 
                      onClick={() => {
                        const tot = Object.values(dynamicPipeline).reduce((s, r) => s + r.col2, 0);
                        if (tot > 0) triggerDrilldown(`${rollingMonths[2].label} Pipeline (Total)`, 'ALL', 'pipeline', 2);
                      }}
                      style={{ 
                        padding: '12px 16px', 
                        cursor: Object.values(dynamicPipeline).reduce((s, r) => s + r.col2, 0) > 0 ? 'pointer' : 'default', 
                        textDecoration: Object.values(dynamicPipeline).reduce((s, r) => s + r.col2, 0) > 0 ? 'underline' : 'none', 
                        color: Object.values(dynamicPipeline).reduce((s, r) => s + r.col2, 0) > 0 ? '#3b82f6' : 'inherit' 
                      }}
                    >
                      {formatZar(Object.values(dynamicPipeline).reduce((s, r) => s + r.col2, 0))}
                    </td>
                    <td 
                      onClick={() => {
                        const tot = Object.values(dynamicPipeline).reduce((s, r) => s + r.col3, 0);
                        if (tot > 0) triggerDrilldown(`${rollingMonths[3].label} Pipeline (Total)`, 'ALL', 'pipeline', 3);
                      }}
                      style={{ 
                        padding: '12px 16px', 
                        cursor: Object.values(dynamicPipeline).reduce((s, r) => s + r.col3, 0) > 0 ? 'pointer' : 'default', 
                        textDecoration: Object.values(dynamicPipeline).reduce((s, r) => s + r.col3, 0) > 0 ? 'underline' : 'none', 
                        color: Object.values(dynamicPipeline).reduce((s, r) => s + r.col3, 0) > 0 ? '#3b82f6' : 'inherit' 
                      }}
                    >
                      {formatZar(Object.values(dynamicPipeline).reduce((s, r) => s + r.col3, 0))}
                    </td>
                    <td 
                      onClick={() => {
                        const tot = Object.values(dynamicPipeline).reduce((s, r) => s + sumPipelineTotal(r), 0);
                        if (tot > 0) triggerDrilldown('Total Pipeline Projections (All Divisions)', 'ALL', 'pipeline');
                      }}
                      style={{ 
                        padding: '12px 16px', 
                        fontWeight: 600,
                        cursor: Object.values(dynamicPipeline).reduce((s, r) => s + sumPipelineTotal(r), 0) > 0 ? 'pointer' : 'default', 
                        textDecoration: Object.values(dynamicPipeline).reduce((s, r) => s + sumPipelineTotal(r), 0) > 0 ? 'underline' : 'none', 
                        color: Object.values(dynamicPipeline).reduce((s, r) => s + sumPipelineTotal(r), 0) > 0 ? '#3b82f6' : 'inherit' 
                      }}
                    >
                      {formatZar(Object.values(dynamicPipeline).reduce((s, r) => s + sumPipelineTotal(r), 0))}
                    </td>
                    <td style={{ padding: '12px 16px' }}>{formatZar(Object.values(dynamicPipeline).reduce((s, r) => s + r.target, 0))}</td>
                    <td style={{ padding: '12px 16px', color: getVarianceColor(Object.values(dynamicPipeline).reduce((s, r) => s + sumPipelineTotal(r), 0) - Object.values(dynamicPipeline).reduce((s, r) => s + r.target, 0)) }}>
                      {formatZar(Object.values(dynamicPipeline).reduce((s, r) => s + sumPipelineTotal(r), 0) - Object.values(dynamicPipeline).reduce((s, r) => s + r.target, 0))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* KPI 4: ANNUAL TOTALS */}
          <div style={{ marginBottom: '24px', border: '1px solid #e2e8f0', background: '#ffffff', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
            <div 
              onClick={() => toggleCollapse('kpi4')}
              style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', userSelect: 'none', background: '#ffffff' }}
            >
              <span style={{ color: '#64748b' }}>{collapsedTables.kpi4 ? <ChevronDown size={16} /> : <ChevronUp size={16} />}</span>
              <div>
                <span style={{ fontWeight: 800, fontSize: '13.5px', color: '#0f172a', letterSpacing: '-0.01em' }}>
                  KPI 4: Annual Totals Combination (YTD)
                </span>
                <span style={{ fontSize: '11.5px', color: '#64748b', marginLeft: '10px', fontWeight: 500 }}>
                  Consolidated forecast: Invoiced YTD + To Be Invoiced + Pipeline + TBC vs Annual Limit
                </span>
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Division / Team Manager</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Invoiced (YTD)</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>To Be Invoiced</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Pipeline</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Blank / TBC</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Projected</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Budget Limit</th>
                    <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Annual Variance</th>
                  </tr>
                </thead>
                <tbody>
                  {!collapsedTables.kpi4 && activeDivisionsList.map((div) => {
                    const row = dynamicAnnual[div] || { invoiced: 0, toInvoice: 0, pipeline: 0, tbc: 0, budget: 0 };
                    const total = sumAnnualTotal(row);
                    const variance = total - row.budget;
                    return (
                      <tr key={div} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '12px 18px', fontWeight: 700, color: '#0f172a' }}>{div}</td>
                        <td 
                          onClick={() => row.invoiced > 0 && triggerDrilldown('Annual Billed Actual', div, 'annual', 'invoiced')}
                          style={{ padding: '12px 16px', cursor: row.invoiced > 0 ? 'pointer' : 'default', textDecoration: row.invoiced > 0 ? 'underline' : 'none', color: row.invoiced > 0 ? '#3b82f6' : 'inherit' }}
                        >
                          {formatZar(row.invoiced)}
                        </td>
                        <td 
                          onClick={() => row.toInvoice > 0 && triggerDrilldown('Annual Awaiting Invoice', div, 'annual', 'toInvoice')}
                          style={{ padding: '12px 16px', cursor: row.toInvoice > 0 ? 'pointer' : 'default', textDecoration: row.toInvoice > 0 ? 'underline' : 'none', color: row.toInvoice > 0 ? '#3b82f6' : 'inherit' }}
                        >
                          {formatZar(row.toInvoice)}
                        </td>
                        <td 
                          onClick={() => row.pipeline > 0 && triggerDrilldown('Annual Pipeline Target', div, 'annual', 'pipeline')}
                          style={{ padding: '12px 16px', cursor: row.pipeline > 0 ? 'pointer' : 'default', textDecoration: row.pipeline > 0 ? 'underline' : 'none', color: row.pipeline > 0 ? '#3b82f6' : 'inherit' }}
                        >
                          {formatZar(row.pipeline)}
                        </td>
                        <td 
                          onClick={() => row.tbc > 0 && triggerDrilldown('Annual TBC Pipeline (Unscheduled)', div, 'annual', 'tbc')}
                          style={{ padding: '12px 16px', cursor: row.tbc > 0 ? 'pointer' : 'default', textDecoration: row.tbc > 0 ? 'underline' : 'none', color: row.tbc > 0 ? '#3b82f6' : 'inherit' }}
                        >
                          {formatZar(row.tbc)}
                        </td>
                        <td style={{ padding: '12px 16px', fontWeight: 600 }}>{formatZar(total)}</td>
                        <td style={{ padding: '12px 16px' }}>{formatZar(row.budget)}</td>
                        <td style={{ padding: '12px 16px', fontWeight: 600, color: getVarianceColor(variance) }}>{formatZar(variance)}</td>
                      </tr>
                    );
                  })}
                  {/* TOTAL ROW */}
                  <tr style={{ background: 'rgba(0,0,0,0.08)', fontWeight: 700 }}>
                    <td style={{ padding: '12px 16px' }}>TOTAL</td>
                    <td 
                      onClick={() => {
                        const tot = Object.values(dynamicAnnual).reduce((s, r) => s + r.invoiced, 0);
                        if (tot > 0) triggerDrilldown('Annual Billed Actual (Total)', 'ALL', 'annual', 'invoiced');
                      }}
                      style={{ 
                        padding: '12px 16px', 
                        cursor: Object.values(dynamicAnnual).reduce((s, r) => s + r.invoiced, 0) > 0 ? 'pointer' : 'default', 
                        textDecoration: Object.values(dynamicAnnual).reduce((s, r) => s + r.invoiced, 0) > 0 ? 'underline' : 'none', 
                        color: Object.values(dynamicAnnual).reduce((s, r) => s + r.invoiced, 0) > 0 ? '#3b82f6' : 'inherit' 
                      }}
                    >
                      {formatZar(Object.values(dynamicAnnual).reduce((s, r) => s + r.invoiced, 0))}
                    </td>
                    <td 
                      onClick={() => {
                        const tot = Object.values(dynamicAnnual).reduce((s, r) => s + r.toInvoice, 0);
                        if (tot > 0) triggerDrilldown('Annual Awaiting Invoice (Total)', 'ALL', 'annual', 'toInvoice');
                      }}
                      style={{ 
                        padding: '12px 16px', 
                        cursor: Object.values(dynamicAnnual).reduce((s, r) => s + r.toInvoice, 0) > 0 ? 'pointer' : 'default', 
                        textDecoration: Object.values(dynamicAnnual).reduce((s, r) => s + r.toInvoice, 0) > 0 ? 'underline' : 'none', 
                        color: Object.values(dynamicAnnual).reduce((s, r) => s + r.toInvoice, 0) > 0 ? '#3b82f6' : 'inherit' 
                      }}
                    >
                      {formatZar(Object.values(dynamicAnnual).reduce((s, r) => s + r.toInvoice, 0))}
                    </td>
                    <td 
                      onClick={() => {
                        const tot = Object.values(dynamicAnnual).reduce((s, r) => s + r.pipeline, 0);
                        if (tot > 0) triggerDrilldown('Annual Pipeline Target (Total)', 'ALL', 'annual', 'pipeline');
                      }}
                      style={{ 
                        padding: '12px 16px', 
                        cursor: Object.values(dynamicAnnual).reduce((s, r) => s + r.pipeline, 0) > 0 ? 'pointer' : 'default', 
                        textDecoration: Object.values(dynamicAnnual).reduce((s, r) => s + r.pipeline, 0) > 0 ? 'underline' : 'none', 
                        color: Object.values(dynamicAnnual).reduce((s, r) => s + r.pipeline, 0) > 0 ? '#3b82f6' : 'inherit' 
                      }}
                    >
                      {formatZar(Object.values(dynamicAnnual).reduce((s, r) => s + r.pipeline, 0))}
                    </td>
                    <td 
                      onClick={() => {
                        const tot = Object.values(dynamicAnnual).reduce((s, r) => s + r.tbc, 0);
                        if (tot > 0) triggerDrilldown('Annual TBC Pipeline (Total)', 'ALL', 'annual', 'tbc');
                      }}
                      style={{ 
                        padding: '12px 16px', 
                        cursor: Object.values(dynamicAnnual).reduce((s, r) => s + r.tbc, 0) > 0 ? 'pointer' : 'default', 
                        textDecoration: Object.values(dynamicAnnual).reduce((s, r) => s + r.tbc, 0) > 0 ? 'underline' : 'none', 
                        color: Object.values(dynamicAnnual).reduce((s, r) => s + r.tbc, 0) > 0 ? '#3b82f6' : 'inherit' 
                      }}
                    >
                      {formatZar(Object.values(dynamicAnnual).reduce((s, r) => s + r.tbc, 0))}
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>{formatZar(Object.values(dynamicAnnual).reduce((s, r) => s + sumAnnualTotal(r), 0))}</td>
                    <td style={{ padding: '12px 16px' }}>{formatZar(Object.values(dynamicAnnual).reduce((s, r) => s + r.budget, 0))}</td>
                    <td style={{ padding: '12px 16px', color: getVarianceColor(Object.values(dynamicAnnual).reduce((s, r) => s + sumAnnualTotal(r), 0) - Object.values(dynamicAnnual).reduce((s, r) => s + r.budget, 0)) }}>
                      {formatZar(Object.values(dynamicAnnual).reduce((s, r) => s + sumAnnualTotal(r), 0) - Object.values(dynamicAnnual).reduce((s, r) => s + r.budget, 0))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* KPI 5: ORDERS DELIVERED */}
          <div style={{ marginBottom: '24px', border: '1px solid #e2e8f0', background: '#ffffff', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
            <div 
              onClick={() => toggleCollapse('kpi5')}
              style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', userSelect: 'none', background: '#ffffff' }}
            >
              <span style={{ color: '#64748b' }}>{collapsedTables.kpi5 ? <ChevronDown size={16} /> : <ChevronUp size={16} />}</span>
              <div>
                <span style={{ fontWeight: 800, fontSize: '13.5px', color: '#0f172a', letterSpacing: '-0.01em' }}>
                  KPI 5: Orders Delivered
                </span>
                <span style={{ fontSize: '11.5px', color: '#64748b', marginLeft: '10px', fontWeight: 500 }}>
                  Quantities and values of goods physically dispatched vs targets
                </span>
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', color: '#475569', textAlign: 'center', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '10px 16px', textAlign: 'left', borderRight: '1px solid #e2e8f0', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Metrics</th>
                    <th colSpan={2} style={{ padding: '10px 16px', borderRight: '1px solid #e2e8f0', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{prevMonthName}</th>
                    <th colSpan={2} style={{ padding: '10px 16px', borderRight: '1px solid #e2e8f0', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{selectedMonthName}</th>
                    <th colSpan={4} style={{ padding: '10px 16px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Year to Date</th>
                  </tr>
                  <tr style={{ background: '#ffffff', textAlign: 'right', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '10px 16px', textAlign: 'left' }}>Orders Delivered</th>
                    <th style={{ padding: '10px 16px' }}>Order Qty</th>
                    <th style={{ padding: '10px 16px', borderRight: '1px solid var(--border)' }}>Order Value</th>
                    <th style={{ padding: '10px 16px' }}>Order Qty</th>
                    <th style={{ padding: '10px 16px', borderRight: '1px solid var(--border)' }}>Order Value</th>
                    <th style={{ padding: '10px 16px' }}>Order Qty</th>
                    <th style={{ padding: '10px 16px' }}>Order Value</th>
                    <th style={{ padding: '10px 16px' }}>Target Value</th>
                    <th style={{ padding: '10px 16px' }}>Variance</th>
                  </tr>
                </thead>
                <tbody>
                  {!collapsedTables.kpi5 && activeDivisionsList.map((div) => {
                    const row = dynamicDelivered[div] || { prevQty: 0, prevValue: 0, selectedQty: 0, selectedValue: 0, ytdQty: 0, ytdValue: 0, target: 0 };
                    const variance = row.ytdValue - row.target;
                    return (
                      <tr key={div} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '12px 18px', fontWeight: 700, color: '#0f172a' }}>{div}</td>
                        <td style={{ padding: '12px 16px', textAlign: 'right' }}>{row.prevQty.toFixed(2)}</td>
                        <td style={{ padding: '12px 16px', textAlign: 'right', borderRight: '1px solid var(--border)' }}>{formatZar(row.prevValue)}</td>
                        <td style={{ padding: '12px 16px', textAlign: 'right' }}>{row.selectedQty.toFixed(2)}</td>
                        <td style={{ padding: '12px 16px', textAlign: 'right', borderRight: '1px solid var(--border)' }}>{formatZar(row.selectedValue)}</td>
                        <td style={{ padding: '12px 16px', textAlign: 'right' }}>{row.ytdQty.toFixed(2)}</td>
                        <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600 }}>{formatZar(row.ytdValue)}</td>
                        <td style={{ padding: '12px 16px', textAlign: 'right' }}>{formatZar(row.target)}</td>
                        <td style={{ 
                          padding: '12px 16px', textAlign: 'right', fontWeight: 700, 
                          color: variance < 0 ? '#ef4444' : '#10b981',
                          background: variance < 0 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)'
                        }}>
                          {formatZar(variance)}
                        </td>
                      </tr>
                    );
                  })}
                  {/* TOTAL ROW */}
                  <tr style={{ background: 'rgba(0,0,0,0.08)', fontWeight: 700 }}>
                    <td style={{ padding: '12px 16px' }}>TOTAL</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>{Object.values(dynamicDelivered).reduce((s, r) => s + r.prevQty, 0).toFixed(2)}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', borderRight: '1px solid var(--border)' }}>{formatZar(Object.values(dynamicDelivered).reduce((s, r) => s + r.prevValue, 0))}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>{Object.values(dynamicDelivered).reduce((s, r) => s + r.selectedQty, 0).toFixed(2)}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', borderRight: '1px solid var(--border)' }}>{formatZar(Object.values(dynamicDelivered).reduce((s, r) => s + r.selectedValue, 0))}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>{Object.values(dynamicDelivered).reduce((s, r) => s + r.ytdQty, 0).toFixed(2)}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>{formatZar(Object.values(dynamicDelivered).reduce((s, r) => s + r.ytdValue, 0))}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>{formatZar(Object.values(dynamicDelivered).reduce((s, r) => s + r.target, 0))}</td>
                    <td style={{ 
                      padding: '12px 16px', textAlign: 'right',
                      color: (Object.values(dynamicDelivered).reduce((s, r) => s + r.ytdValue, 0) - Object.values(dynamicDelivered).reduce((s, r) => s + r.target, 0)) < 0 ? '#ef4444' : '#10b981',
                      background: (Object.values(dynamicDelivered).reduce((s, r) => s + r.ytdValue, 0) - Object.values(dynamicDelivered).reduce((s, r) => s + r.target, 0)) < 0 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)'
                    }}>
                      {formatZar(Object.values(dynamicDelivered).reduce((s, r) => s + r.ytdValue, 0) - Object.values(dynamicDelivered).reduce((s, r) => s + r.target, 0))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
  );
}
