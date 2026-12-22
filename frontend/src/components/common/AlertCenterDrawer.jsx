import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle, Bell, CheckCircle2, Clock, ExternalLink,
  RefreshCw, ShieldAlert, X
} from 'lucide-react';
import { API_BASE } from '../../api_config';
import { useAuth } from '../../context/AuthContext';

export default function AlertCenterDrawer({ isOpen, onClose, onCountChange }) {
  const { user, userRole } = useAuth();
  const navigate = useNavigate();

  const isAdmin = ['admin', 'management', 'exco', 'superadmin'].includes((userRole || user?.role || '').toLowerCase());
  const [activeTab, setActiveTab] = useState('action'); // 'action' | 'passive'
  const [scope, setScope] = useState('all');
  const [loading, setLoading] = useState(false);
  const [actionAlerts, setActionAlerts] = useState([]);
  const [passiveAlerts, setPassiveAlerts] = useState([]);
  const [totalAllCounts, setTotalAllCounts] = useState({ action: 0, passive: 0 });
  const [resolvingKey, setResolvingKey] = useState(null);
  const [resolveNote, setResolveNote] = useState('');
  const [busyKey, setBusyKey] = useState(null);

  useEffect(() => {
    setScope(isAdmin ? 'all' : 'mine');
  }, [isAdmin]);

  const userName = user?.displayName || user?.name || (user?.email ? user.email.split('@')[0].replace('.', ' ') : '');
  const department = user?.department || '';

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        scope,
        user_name: userName,
        department,
      }).toString();
      const res = await fetch(`${API_BASE}/api/alerts?${qs}`);
      if (res.ok) {
        const data = await res.json();
        const act = Array.isArray(data.action_required) ? data.action_required : [];
        const pas = Array.isArray(data.passive_warnings) ? data.passive_warnings : [];
        setActionAlerts(act);
        setPassiveAlerts(pas);
        setTotalAllCounts({
          action: data.counts?.total_action_all ?? act.length,
          passive: data.counts?.total_passive_all ?? pas.length,
        });
        if (onCountChange) onCountChange(act.length);
      }
    } catch (err) {
      console.warn('AlertCenter fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [scope, userName, department, onCountChange]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  useEffect(() => {
    if (isOpen) fetchAlerts();
  }, [isOpen, fetchAlerts]);

  const handleSnooze = async (alertKey, hours) => {
    setBusyKey(alertKey);
    try {
      const res = await fetch(`${API_BASE}/api/alerts/snooze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alert_key: alertKey, hours, user_name: userName }),
      });
      if (res.ok) {
        await fetchAlerts();
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleResolve = async (item) => {
    setBusyKey(item.alert_key);
    try {
      const res = await fetch(`${API_BASE}/api/alerts/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alert_key: item.alert_key,
          user_name: userName,
          resolution_note: resolveNote,
          workflow_event_id: item.workflow_event_id || null,
        }),
      });
      if (res.ok) {
        setResolvingKey(null);
        setResolveNote('');
        await fetchAlerts();
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleOpenItem = (item) => {
    onClose();
    if (item.nav_path) {
      navigate(item.nav_path, { state: item.nav_state || {} });
    }
  };

  if (!isOpen) return null;

  const list = activeTab === 'action' ? actionAlerts : passiveAlerts;

  return createPortal(
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.45)',
        backdropFilter: 'blur(2px)', zIndex: 10050, display: 'flex', justifyContent: 'flex-end'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: '500px', height: '100vh', background: '#ffffff',
          borderLeft: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column',
          boxShadow: '-12px 0 32px rgba(15, 23, 42, 0.16)'
        }}
      >
        {/* Header */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Bell size={16} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>Alert Center</h3>
              <div style={{ fontSize: '11.5px', color: '#64748b' }}>Action blockers &amp; passive watchlist</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              onClick={fetchAlerts}
              disabled={loading}
              className="btn btn-sm btn-ghost"
              style={{ border: '1px solid #cbd5e1', padding: '5px 8px' }}
              title="Refresh alerts"
            >
              <RefreshCw size={13} className={loading ? 'spin' : ''} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn btn-sm btn-ghost"
              style={{ padding: '5px 8px' }}
              title="Close"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* 2-Tier Tabs + Scope Toggle */}
        <div style={{ padding: '12px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              onClick={() => setActiveTab('action')}
              style={{
                padding: '6px 12px', borderRadius: '7px', fontSize: '12px', fontWeight: 700, cursor: 'pointer',
                border: activeTab === 'action' ? '1px solid #dc2626' : '1px solid #e2e8f0',
                background: activeTab === 'action' ? '#fef2f2' : '#ffffff',
                color: activeTab === 'action' ? '#b91c1c' : '#475569',
                display: 'flex', alignItems: 'center', gap: '6px'
              }}
            >
              <ShieldAlert size={13} />
              Action Required
              <span style={{ background: '#dc2626', color: '#fff', borderRadius: '999px', padding: '1px 6px', fontSize: '10.5px' }}>
                {actionAlerts.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('passive')}
              style={{
                padding: '6px 12px', borderRadius: '7px', fontSize: '12px', fontWeight: 700, cursor: 'pointer',
                border: activeTab === 'passive' ? '1px solid #2563eb' : '1px solid #e2e8f0',
                background: activeTab === 'passive' ? '#eff6ff' : '#ffffff',
                color: activeTab === 'passive' ? '#1d4ed8' : '#475569',
                display: 'flex', alignItems: 'center', gap: '6px'
              }}
            >
              <AlertTriangle size={13} />
              Passive Warnings
              <span style={{ background: '#64748b', color: '#fff', borderRadius: '999px', padding: '1px 6px', fontSize: '10.5px' }}>
                {passiveAlerts.length}
              </span>
            </button>
          </div>

          <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: '2px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
            <button
              type="button"
              onClick={() => setScope('mine')}
              style={{
                padding: '3px 8px', borderRadius: '5px', border: 'none', fontSize: '11px', fontWeight: 600, cursor: 'pointer',
                background: scope === 'mine' ? '#ffffff' : 'transparent',
                color: scope === 'mine' ? '#0f172a' : '#64748b'
              }}
            >
              My Scope
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              style={{
                padding: '3px 8px', borderRadius: '5px', border: 'none', fontSize: '11px', fontWeight: 600, cursor: 'pointer',
                background: scope === 'all' ? '#ffffff' : 'transparent',
                color: scope === 'all' ? '#0f172a' : '#64748b'
              }}
            >
              All
            </button>
          </div>
        </div>

        {/* Alerts List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '14px 20px', display: 'flex', flexDirection: 'column', gap: '10px', background: '#f8fafc' }}>
          {loading && list.length === 0 && (
            <div style={{ padding: '32px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
              Loading alerts...
            </div>
          )}

          {!loading && list.length === 0 && (
            <div style={{ padding: '40px 20px', textAlign: 'center', background: '#ffffff', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
              <CheckCircle2 size={28} color="#10b981" style={{ marginBottom: '8px' }} />
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
                {activeTab === 'action' ? 'No active blockers' : 'No passive warnings'}
              </div>
              <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                {scope === 'mine' ? 'Your assigned queue is clear.' : 'Everything in this tier is resolved or snoozed.'}
              </div>
              {scope === 'mine' && (totalAllCounts.action > 0 || totalAllCounts.passive > 0) && (
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className="btn btn-sm btn-ghost"
                  style={{ marginTop: '10px', border: '1px solid #cbd5e1', fontSize: '12px', fontWeight: 600 }}
                >
                  View All Company Alerts ({totalAllCounts.action} Action · {totalAllCounts.passive} Passive)
                </button>
              )}
            </div>
          )}

          {list.map((item) => {
            const isCritical = item.severity === 'critical';
            const isResolving = resolvingKey === item.alert_key;
            return (
              <div
                key={item.alert_key}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderLeft: `4px solid ${activeTab === 'action' ? (isCritical ? '#dc2626' : '#f59e0b') : '#3b82f6'}`,
                  borderRadius: '8px',
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', lineHeight: 1.35 }}>
                    {item.title}
                  </div>
                  <span style={{
                    fontSize: '10px', fontWeight: 700, padding: '2px 7px', borderRadius: '999px', whiteSpace: 'nowrap',
                    background: '#f1f5f9', color: '#334155', border: '1px solid #e2e8f0'
                  }}>
                    {item.department || 'General'}
                  </span>
                </div>

                {item.description && (
                  <div style={{ fontSize: '12px', color: '#475569', lineHeight: 1.4 }}>
                    {item.description}
                  </div>
                )}

                {isResolving ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px', padding: '8px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                    <input
                      type="text"
                      value={resolveNote}
                      onChange={(e) => setResolveNote(e.target.value)}
                      placeholder="Optional resolution note..."
                      style={{ fontSize: '12px', padding: '5px 8px', borderRadius: '5px', border: '1px solid #cbd5e1' }}
                    />
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                      <button type="button" onClick={() => setResolvingKey(null)} className="btn btn-sm btn-ghost" style={{ fontSize: '11px' }}>Cancel</button>
                      <button
                        type="button"
                        disabled={busyKey === item.alert_key}
                        onClick={() => handleResolve(item)}
                        className="btn btn-sm btn-primary"
                        style={{ fontSize: '11px', background: '#059669', border: 'none' }}
                      >
                        Confirm Resolve
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginTop: '2px' }}>
                    <button
                      type="button"
                      onClick={() => handleOpenItem(item)}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', fontWeight: 600,
                        color: '#2563eb', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '5px',
                        padding: '3px 9px', cursor: 'pointer'
                      }}
                    >
                      <ExternalLink size={11} /> Open {item.context_label || ''}
                    </button>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button
                        type="button"
                        disabled={busyKey === item.alert_key}
                        onClick={() => handleSnooze(item.alert_key, 24)}
                        style={{ fontSize: '11px', padding: '3px 7px', borderRadius: '5px', border: '1px solid #cbd5e1', background: '#fff', color: '#475569', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                        title="Snooze 24 hours"
                      >
                        <Clock size={10} /> 24h
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === item.alert_key}
                        onClick={() => handleSnooze(item.alert_key, 72)}
                        style={{ fontSize: '11px', padding: '3px 7px', borderRadius: '5px', border: '1px solid #cbd5e1', background: '#fff', color: '#475569', cursor: 'pointer' }}
                        title="Snooze 3 days"
                      >
                        3d
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === item.alert_key}
                        onClick={() => setResolvingKey(item.alert_key)}
                        style={{ fontSize: '11px', fontWeight: 600, padding: '3px 8px', borderRadius: '5px', border: '1px solid #10b981', background: '#ecfdf5', color: '#047857', cursor: 'pointer' }}
                      >
                        Resolve
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>,
    document.body
  );
}
