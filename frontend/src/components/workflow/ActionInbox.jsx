import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, RefreshCw } from 'lucide-react';
import { API_BASE } from '../../api_config';

export default function ActionInbox({ onOpenOrder }) {
  const [data, setData] = useState({ departments: [], dept_counts: {}, total_open: 0, items: [] });
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [loading, setLoading] = useState(false);
  const [resolvingId, setResolvingId] = useState(null);

  const loadInbox = useCallback(async () => {
    setLoading(true);
    try {
      const qs = selectedDept !== 'ALL' ? `?department=${encodeURIComponent(selectedDept)}` : '';
      const res = await fetch(`${API_BASE}/api/order-workflow/inbox${qs}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.warn('ActionInbox load error:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedDept]);

  useEffect(() => {
    loadInbox();
  }, [loadInbox]);

  const handleResolve = async (id) => {
    const note = window.prompt('Resolution note (optional):', 'Actioned.') ?? '';
    setResolvingId(id);
    try {
      const res = await fetch(`${API_BASE}/api/order-workflow/events/${id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resolved_by: 'User', resolution_note: note }),
      });
      if (res.ok) await loadInbox();
    } catch (err) {
      console.error('Resolve error:', err);
    } finally {
      setResolvingId(null);
    }
  };

  const items = data.items || [];
  const deptCounts = data.dept_counts || {};

  return (
    <div style={{
      background: 'var(--bg-primary, #fff)',
      border: '1px solid var(--border, #e2e8f0)',
      borderRadius: '10px',
      padding: '14px 16px',
      marginBottom: '16px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', marginBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertTriangle size={16} color={data.total_open > 0 ? '#d97706' : '#059669'} />
          <strong style={{ fontSize: '14px' }}>Department Action Inbox — Send-Backs &amp; Spec Changes</strong>
          <span className="badge" style={{
            background: data.total_open > 0 ? '#fef3c7' : '#d1fae5',
            color: data.total_open > 0 ? '#92400e' : '#065f46',
            fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '999px'
          }}>
            {data.total_open || 0} Open
          </span>
        </div>
        <button type="button" className="btn btn-xs btn-ghost" onClick={loadInbox} disabled={loading}>
          <RefreshCw size={12} className={loading ? 'spin' : ''} /> Refresh
        </button>
      </div>

      {/* Department Filter Pills */}
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
        <button
          type="button"
          className="btn btn-xs"
          onClick={() => setSelectedDept('ALL')}
          style={{
            background: selectedDept === 'ALL' ? '#0f172a' : 'var(--bg-secondary)',
            color: selectedDept === 'ALL' ? '#fff' : 'var(--text-secondary)',
            border: '1px solid var(--border)', fontSize: '11px',
          }}
        >
          All ({data.total_open || 0})
        </button>
        {(data.departments || []).map((dept) => (
          <button
            key={dept}
            type="button"
            className="btn btn-xs"
            onClick={() => setSelectedDept(dept)}
            style={{
              background: selectedDept === dept ? '#0f172a' : 'var(--bg-secondary)',
              color: selectedDept === dept ? '#fff' : 'var(--text-secondary)',
              border: '1px solid var(--border)', fontSize: '11px',
            }}
          >
            {dept} ({deptCounts[dept] || 0})
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', padding: '8px 0' }}>
          No open send-backs or spec-change alerts in this queue.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '260px', overflowY: 'auto' }}>
          {items.map((item) => (
            <div
              key={item.id}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap',
                padding: '8px 10px', borderRadius: '8px',
                background: item.event_type === 'SPEC_CHANGE_ALERT' ? '#fef2f2' : '#fffbeb',
                border: item.event_type === 'SPEC_CHANGE_ALERT' ? '1px solid #fecaca' : '1px solid #fde68a',
                fontSize: '12px',
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, color: '#0f172a' }}>
                  {item.order_po} {item.quote_name ? `· ${item.quote_name}` : ''}{' '}
                  <span style={{
                    marginLeft: '6px', fontSize: '10.5px', padding: '1px 6px', borderRadius: '4px',
                    background: '#fff', border: '1px solid var(--border)', color: '#b45309'
                  }}>
                    {item.target_department}
                  </span>
                </div>
                <div style={{ color: '#475569', marginTop: '2px' }}>
                  <strong>{item.reason}</strong>{item.note ? ` — ${item.note}` : ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                {onOpenOrder && (
                  <button
                    type="button"
                    className="btn btn-xs btn-ghost"
                    onClick={() => onOpenOrder(item.order_po)}
                    style={{ border: '1px solid var(--border)', background: '#fff', fontSize: '11px' }}
                  >
                    <ExternalLink size={11} /> Open
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-xs"
                  disabled={resolvingId === item.id}
                  onClick={() => handleResolve(item.id)}
                  style={{ background: '#059669', color: '#fff', border: 'none', fontSize: '11px', fontWeight: 700 }}
                >
                  <CheckCircle2 size={11} /> {resolvingId === item.id ? 'Resolving...' : 'Resolve'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
