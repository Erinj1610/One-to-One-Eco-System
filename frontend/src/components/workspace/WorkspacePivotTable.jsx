import React, { useState, useMemo } from 'react';
import { ChevronDown, ChevronRight, FolderKanban, User } from 'lucide-react';
import { formatNum2 } from '../../utils/currency';

/**
 * Reusable Pivot Table for My Workspace queues.
 * Supports groupBy: 'flat' | 'project' | 'pm_project'
 */
export default function WorkspacePivotTable({
  rows = [],
  groupBy = 'pm_project',
  columns = [],
  valueField = 'value',
  emptyText = 'No items found.',
  onRowClick,
}) {
  const safeRows = Array.isArray(rows) ? rows : [];
  const safeCols = Array.isArray(columns) ? columns : [];
  const [expandedGroups, setExpandedGroups] = useState({});

  const toggleGroup = (key) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Default collapsed (not expanded)
  const isExpanded = (key) => expandedGroups[key] === true;

  const groupedByPm = useMemo(() => {
    const pms = {};
    for (const r of safeRows) {
      const pm = r.pm_name || 'Unassigned';
      const proj = r.project_name || r.project_key || 'Other';
      if (!pms[pm]) pms[pm] = { pm, totalVal: 0, count: 0, projects: {} };
      pms[pm].count += 1;
      pms[pm].totalVal += Number(r[valueField] || 0);
      if (!pms[pm].projects[proj]) pms[pm].projects[proj] = { proj, totalVal: 0, rows: [] };
      pms[pm].projects[proj].totalVal += Number(r[valueField] || 0);
      pms[pm].projects[proj].rows.push(r);
    }
    return Object.values(pms).sort((a, b) => b.count - a.count || a.pm.localeCompare(b.pm));
  }, [safeRows, valueField]);

  const groupedByProject = useMemo(() => {
    const projs = {};
    for (const r of safeRows) {
      const proj = r.project_name || r.project_key || 'Other';
      if (!projs[proj]) projs[proj] = { proj, pm: r.pm_name || 'Unassigned', totalVal: 0, rows: [] };
      projs[proj].totalVal += Number(r[valueField] || 0);
      projs[proj].rows.push(r);
    }
    return Object.values(projs).sort((a, b) => b.rows.length - a.rows.length || a.proj.localeCompare(b.proj));
  }, [safeRows, valueField]);

  const handleExpandAll = () => {
    const next = {};
    if (groupBy === 'project') {
      for (const grp of groupedByProject) next[`proj-${grp.proj}`] = true;
    } else if (groupBy === 'pm_project') {
      for (const pmGrp of groupedByPm) {
        const pmKey = `pm-${pmGrp.pm}`;
        next[pmKey] = true;
        for (const projName of Object.keys(pmGrp.projects)) {
          next[`${pmKey}::${projName}`] = true;
        }
      }
    }
    setExpandedGroups(next);
  };

  const handleCollapseAll = () => setExpandedGroups({});

  if (safeRows.length === 0) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
        {emptyText}
      </div>
    );
  }

  if (groupBy === 'flat') {
    return (
      <div style={{ overflowX: 'auto' }}>
        <table className="table" style={{ margin: 0 }}>
          <thead>
            <tr>
              {safeCols.map((c) => (
                <th key={c.key} style={{ textAlign: c.align || 'left' }}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {safeRows.map((r, idx) => (
              <tr
                key={r.po_number || r.id || r.document_number || idx}
                className={onRowClick ? 'clickable' : undefined}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
              >
                {safeCols.map((c) => (
                  <td key={c.key} style={{ textAlign: c.align || 'left' }}>
                    {c.render ? c.render(r) : (r[c.key] ?? '—')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const expandBar = (
    <div style={{ padding: '8px 16px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px', color: '#64748b' }}>
      <span>Click any group to expand, or click an order row to inspect line items</span>
      <div style={{ display: 'flex', gap: '6px' }}>
        <button type="button" className="btn btn-ghost btn-xs" onClick={handleExpandAll}>
          Expand All
        </button>
        <button type="button" className="btn btn-ghost btn-xs" onClick={handleCollapseAll}>
          Collapse All
        </button>
      </div>
    </div>
  );

  if (groupBy === 'project') {
    return (
      <div>
        {expandBar}
        <div style={{ overflowX: 'auto' }}>
          <table className="table" style={{ margin: 0 }}>
            <thead>
              <tr>
                {safeCols.map((c) => (
                  <th key={c.key} style={{ textAlign: c.align || 'left' }}>{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groupedByProject.map((grp) => {
                const gKey = `proj-${grp.proj}`;
                const open = isExpanded(gKey);
                return (
                  <React.Fragment key={gKey}>
                    <tr
                      className="clickable"
                      onClick={() => toggleGroup(gKey)}
                      style={{ background: '#f8fafc', fontWeight: 700 }}
                    >
                      <td colSpan={safeCols.length}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#0f172a' }}>
                            {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            <FolderKanban size={14} color="#2563eb" />
                            {grp.proj}
                            <span className="badge b-default" style={{ fontSize: '10.5px' }}>{grp.rows.length} items</span>
                            <span style={{ fontSize: '11px', fontWeight: 500, color: '#64748b' }}>PM: {grp.pm}</span>
                          </span>
                          <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#0f172a' }}>
                            R {formatNum2(grp.totalVal)}
                          </span>
                        </div>
                      </td>
                    </tr>
                    {open && grp.rows.map((r, idx) => (
                      <tr
                        key={r.po_number || r.id || r.document_number || idx}
                        className={onRowClick ? 'clickable' : undefined}
                        onClick={onRowClick ? () => onRowClick(r) : undefined}
                      >
                        {safeCols.map((c) => (
                          <td key={c.key} style={{ textAlign: c.align || 'left' }}>
                            {c.render ? c.render(r) : (r[c.key] ?? '—')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Default: 'pm_project' (PM -> Project -> Rows)
  return (
    <div>
      {expandBar}
      <div style={{ overflowX: 'auto' }}>
        <table className="table" style={{ margin: 0 }}>
          <thead>
            <tr>
              {safeCols.map((c) => (
                <th key={c.key} style={{ textAlign: c.align || 'left' }}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groupedByPm.map((pmGrp) => {
              const pmKey = `pm-${pmGrp.pm}`;
              const pmOpen = isExpanded(pmKey);
              const projList = Object.values(pmGrp.projects).sort((a, b) => b.rows.length - a.rows.length);
              return (
                <React.Fragment key={pmKey}>
                  <tr
                    className="clickable"
                    onClick={() => toggleGroup(pmKey)}
                    style={{ background: '#eff6ff', fontWeight: 800 }}
                  >
                    <td colSpan={safeCols.length}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#0f172a' }}>
                          {pmOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                          <User size={14} color="#2563eb" />
                          {pmGrp.pm}
                          <span className="badge b-info" style={{ fontSize: '10.5px' }}>
                            {projList.length} project{projList.length === 1 ? '' : 's'} • {pmGrp.count} items
                          </span>
                        </span>
                        <span style={{ fontFamily: 'monospace', fontSize: '12.5px', color: '#0f172a' }}>
                          R {formatNum2(pmGrp.totalVal)}
                        </span>
                      </div>
                    </td>
                  </tr>
                  {pmOpen && projList.map((projGrp) => {
                    const pKey = `${pmKey}::${projGrp.proj}`;
                    const pOpen = isExpanded(pKey);
                    return (
                      <React.Fragment key={pKey}>
                        <tr
                          className="clickable"
                          onClick={() => toggleGroup(pKey)}
                          style={{ background: '#f8fafc', fontWeight: 700 }}
                        >
                          <td colSpan={safeCols.length} style={{ paddingLeft: '28px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#334155', fontSize: '12.5px' }}>
                                {pOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                                <FolderKanban size={13} color="#64748b" />
                                {projGrp.proj}
                                <span className="badge b-default" style={{ fontSize: '10px' }}>{projGrp.rows.length}</span>
                              </span>
                              <span style={{ fontFamily: 'monospace', fontSize: '11.5px', color: '#334155' }}>
                                R {formatNum2(projGrp.totalVal)}
                              </span>
                            </div>
                          </td>
                        </tr>
                        {pOpen && projGrp.rows.map((r, idx) => (
                          <tr
                            key={r.po_number || r.id || r.document_number || idx}
                            className={onRowClick ? 'clickable' : undefined}
                            onClick={onRowClick ? () => onRowClick(r) : undefined}
                          >
                            {safeCols.map((c) => (
                              <td key={c.key} style={{ textAlign: c.align || 'left' }}>
                                {c.render ? c.render(r) : (r[c.key] ?? '—')}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </React.Fragment>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
