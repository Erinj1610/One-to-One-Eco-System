import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Sparkles, Eye, Code2, Sliders, History, RefreshCw, Save, CheckCircle2,
  RotateCcw, Columns2, FileText, AlertTriangle, Copy, LayoutGrid, Wand2, Image as ImageIcon
} from 'lucide-react';
import { API_BASE } from '../../api_config';
import { auth } from '../../firebase';
import LayoutBuilderPane from './LayoutBuilderPane';

const STUDIO_DOC_TYPES = [
  { id: 'QUOTATION', label: 'Summarized Quotation' },
  { id: 'BOQ', label: 'Bill of Quantity (BOQ)' },
  { id: 'DEPOSIT_INVOICE', label: 'Deposit Invoice' },
  { id: 'BALANCE_INVOICE', label: 'Balance Invoice' },
  { id: 'TAX_INVOICE', label: 'Tax Invoice (Full)' },
  { id: 'PROFORMA', label: 'Pro-Forma Invoice' },
  { id: 'SCHEDULE', label: 'Lighting Schedule' },
  { id: 'PROGRESS_STATEMENT', label: 'Progress Statement' },
  { id: 'PACKING_LIST', label: 'Packing List' },
  { id: 'DELIVERY_NOTE', label: 'Delivery Note' },
];

const QUICK_VARIABLES = [
  '{{ OrderName }}',
  '{{ ProjectName }}',
  '{{ ReportDate }}',
  '{{ DocumentNumber }}',
  '{{ OneOneRep }}',
  '{{ PmPhone }}',
  '{{ PmEmail }}',
  '{{ ClientCompany }}',
  '{{ Subtotal }}',
  '{{ DiscountAmount }}',
  '{{ VatAmount }}',
  '{{ TotalRetail }}',
  '{{ DepositAmount }}',
  '{{ BalanceOutstanding }}',
];

async function authFetch(url, options = {}) {
  const user = auth.currentUser;
  const token = user ? await user.getIdToken() : null;
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(url, { ...options, headers });
}

export default function TemplateStudio({ initialDocType = 'QUOTATION' }) {
  const [docType, setDocType] = useState(initialDocType);
  const [engine, setEngine] = useState('jasper');
  const [htmlCode, setHtmlCode] = useState('');
  const [starterHtml, setStarterHtml] = useState('');
  const [layoutSpec, setLayoutSpec] = useState(null);
  const [defaultLayoutSpec, setDefaultLayoutSpec] = useState(null);
  const [useRawHtml, setUseRawHtml] = useState(false);
  const [settings, setSettings] = useState({});
  const [versions, setVersions] = useState([]);

  const [sampleOrders, setSampleOrders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState('');

  const [editorTab, setEditorTab] = useState('layout'); // 'layout' | 'visual' | 'code' | 'history'
  const [previewMode, setPreviewMode] = useState('weasy'); // 'weasy' | 'compare' | 'html'

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiImageB64, setAiImageB64] = useState('');
  const [aiImageMime, setAiImageMime] = useState('image/png');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [weasyPdfUrl, setWeasyPdfUrl] = useState('');
  const [jasperPdfUrl, setJasperPdfUrl] = useState('');
  const [renderedHtml, setRenderedHtml] = useState('');
  const [publishNote, setPublishNote] = useState('');

  const weasyUrlRef = useRef('');
  const jasperUrlRef = useRef('');
  const codeRef = useRef(null);

  const revokeUrls = () => {
    if (weasyUrlRef.current) {
      URL.revokeObjectURL(weasyUrlRef.current);
      weasyUrlRef.current = '';
    }
    if (jasperUrlRef.current) {
      URL.revokeObjectURL(jasperUrlRef.current);
      jasperUrlRef.current = '';
    }
  };

  useEffect(() => () => revokeUrls(), []);

  useEffect(() => {
    authFetch(`${API_BASE}/admin/studio/orders/sample-list?limit=30`)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => setSampleOrders(Array.isArray(rows) ? rows : []))
      .catch(() => setSampleOrders([]));
  }, []);

  const loadTemplate = useCallback(async (targetDoc) => {
    setLoading(true);
    setPreviewError('');
    try {
      const res = await authFetch(`${API_BASE}/admin/studio/${encodeURIComponent(targetDoc)}`);
      if (!res.ok) throw new Error(`Failed to load template (${res.status})`);
      const data = await res.json();
      setEngine(data.engine || 'jasper');
      setHtmlCode(data.draft_html || data.published_html || data.starter_html || '');
      setStarterHtml(data.starter_html || '');
      setLayoutSpec(data.layout_spec || data.default_layout_spec || null);
      setDefaultLayoutSpec(data.default_layout_spec || null);
      setUseRawHtml(false);
      setSettings(data.studio_settings || {});
      setVersions(Array.isArray(data.versions) ? data.versions : []);
    } catch (err) {
      setPreviewError(err.message || 'Failed to load studio template');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTemplate(docType);
  }, [docType, loadTemplate]);

  const runPreview = useCallback(async (overrideMode) => {
    const mode = overrideMode || previewMode;
    setPreviewLoading(true);
    setPreviewError('');
    try {
      const orderNum = selectedOrderId ? Number(selectedOrderId) : null;

      if (mode === 'html') {
        const res = await authFetch(`${API_BASE}/admin/studio/${encodeURIComponent(docType)}/preview`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            order_id: orderNum,
            engine: 'html_preview',
            html: useRawHtml ? htmlCode : undefined,
            layout_spec: !useRawHtml ? layoutSpec : undefined,
            studio_settings: settings,
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || `Preview failed (${res.status})`);
        }
        const json = await res.json();
        setRenderedHtml(json.html || '');
        return;
      }

      const fetchPdfBlob = async (eng) => {
        const res = await authFetch(`${API_BASE}/admin/studio/${encodeURIComponent(docType)}/preview`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            order_id: orderNum,
            engine: eng,
            html: useRawHtml ? htmlCode : undefined,
            layout_spec: !useRawHtml ? layoutSpec : undefined,
            studio_settings: settings,
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || `${eng} preview failed (${res.status})`);
        }
        const blob = await res.blob();
        return URL.createObjectURL(blob);
      };

      const nextWeasy = await fetchPdfBlob('weasyprint');
      if (weasyUrlRef.current) URL.revokeObjectURL(weasyUrlRef.current);
      weasyUrlRef.current = nextWeasy;
      setWeasyPdfUrl(nextWeasy);

      if (mode === 'compare') {
        try {
          const nextJasper = await fetchPdfBlob('jasper');
          if (jasperUrlRef.current) URL.revokeObjectURL(jasperUrlRef.current);
          jasperUrlRef.current = nextJasper;
          setJasperPdfUrl(nextJasper);
        } catch (jErr) {
          setJasperPdfUrl('');
          setPreviewError(`WeasyPrint rendered OK, Jasper compare note: ${jErr.message}`);
        }
      }
    } catch (err) {
      setPreviewError(err.message || 'Preview failed');
    } finally {
      setPreviewLoading(false);
    }
  }, [docType, htmlCode, layoutSpec, previewMode, selectedOrderId, settings, useRawHtml]);

  useEffect(() => {
    if (!loading && htmlCode) {
      const t = setTimeout(() => runPreview(), 350);
      return () => clearTimeout(t);
    }
  }, [loading, docType, selectedOrderId, previewMode]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = async (action) => {
    setSaving(true);
    try {
      const res = await authFetch(`${API_BASE}/admin/studio/${encodeURIComponent(docType)}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          html: useRawHtml ? htmlCode : undefined,
          layout_spec: !useRawHtml ? layoutSpec : undefined,
          studio_settings: settings,
          action,
          note: publishNote || (action === 'publish' ? 'Published from Studio' : 'Draft'),
        }),
      });
      if (!res.ok) throw new Error('Save failed');
      const json = await res.json();
      if (Array.isArray(json.versions)) setVersions(json.versions);
      if (action === 'publish') setPublishNote('');
      if (window.otoToast) {
        window.otoToast(
          action === 'publish' ? `${docType} template published!` : `${docType} draft saved.`,
          'success'
        );
      }
    } catch (err) {
      if (window.otoToast) window.otoToast(err.message || 'Failed to save', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEngineToggle = async (nextEngine) => {
    try {
      const res = await authFetch(`${API_BASE}/admin/studio/${encodeURIComponent(docType)}/engine`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ engine: nextEngine }),
      });
      if (!res.ok) throw new Error('Failed to switch engine');
      setEngine(nextEngine);
      if (window.otoToast) {
        window.otoToast(
          nextEngine === 'weasyprint'
            ? `${docType} now uses WeasyPrint HTML Studio for live PDFs.`
            : `${docType} reverted to Jasper (Default).`,
          'success'
        );
      }
    } catch (err) {
      if (window.otoToast) window.otoToast(err.message, 'error');
    }
  };

  const handleRollback = async (versionId) => {
    try {
      const res = await authFetch(`${API_BASE}/admin/studio/${encodeURIComponent(docType)}/rollback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version_id: versionId, publish: true }),
      });
      if (!res.ok) throw new Error('Rollback failed');
      const json = await res.json();
      setHtmlCode(json.html || '');
      if (json.layout_spec) {
        setLayoutSpec(json.layout_spec);
        setUseRawHtml(false);
      }
      if (json.studio_settings) setSettings(json.studio_settings);
      if (window.otoToast) window.otoToast('Restored snapshot and published.', 'success');
      runPreview();
    } catch (err) {
      if (window.otoToast) window.otoToast(err.message, 'error');
    }
  };

  const handleLayoutChange = (nextSpec) => {
    setLayoutSpec(nextSpec);
    setUseRawHtml(false);
  };

  const handleSyncCodeFromLayout = async () => {
    if (!layoutSpec) return;
    try {
      const res = await authFetch(`${API_BASE}/admin/studio/${encodeURIComponent(docType)}/compile-layout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ layout_spec: layoutSpec }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.html) setHtmlCode(json.html);
      }
    } catch {
      // ignore sync error
    }
  };

  const handleAiImagePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setAiImageMime(file.type || 'image/png');
      setAiImageB64(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleAiAssist = async (e) => {
    e?.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiMessage('');
    setPreviewError('');
    try {
      const mode = editorTab === 'code' && useRawHtml ? 'html' : 'layout';
      const res = await authFetch(`${API_BASE}/admin/studio/${encodeURIComponent(docType)}/ai-assist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction: aiPrompt.trim(),
          mode,
          layout_spec: layoutSpec,
          html: htmlCode,
          image_base64: aiImageB64 || undefined,
          image_mime: aiImageMime,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.detail || `AI Assistant error (${res.status})`);
      if (json.layout_spec) {
        setLayoutSpec(json.layout_spec);
        setUseRawHtml(false);
      }
      if (json.html) setHtmlCode(json.html);
      setAiMessage(json.explanation || 'Layout updated.');
      setAiPrompt('');
      setAiImageB64('');
      setTimeout(() => runPreview(), 150);
    } catch (err) {
      setPreviewError(err.message || 'AI Layout Assistant failed');
    } finally {
      setAiLoading(false);
    }
  };

  const updateSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const insertTokenAtCursor = (token) => {
    const el = codeRef.current;
    if (!el) {
      setHtmlCode((prev) => `${prev}\n${token}`);
      return;
    }
    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const next = htmlCode.slice(0, start) + token + htmlCode.slice(end);
    setHtmlCode(next);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Top Studio Control Bar */}
      <div
        className="card"
        style={{
          padding: '14px 18px',
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: '#0f172a', fontSize: '14px' }}>
            <Sparkles size={16} color="#2563eb" />
            Template Studio
          </div>

          <select
            className="input"
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            style={{ width: '210px', height: '34px', fontSize: '12.5px', fontWeight: 600 }}
          >
            {STUDIO_DOC_TYPES.map((d) => (
              <option key={d.id} value={d.id}>{d.label}</option>
            ))}
          </select>

          <select
            className="input"
            value={selectedOrderId}
            onChange={(e) => setSelectedOrderId(e.target.value)}
            style={{ width: '260px', height: '34px', fontSize: '12.5px' }}
          >
            <option value="">Sample Multi-Floor Order (Demo Data)</option>
            {sampleOrders.map((o) => (
              <option key={o.id} value={String(o.id)}>
                {o.po_number} — {o.quote_name}
              </option>
            ))}
          </select>
        </div>

        {/* Live Engine Toggle + Save / Publish */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              background: '#f1f5f9',
              padding: '3px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              fontSize: '11.5px',
            }}
          >
            <button
              type="button"
              onClick={() => handleEngineToggle('jasper')}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: engine === 'jasper' ? 700 : 500,
                background: engine === 'jasper' ? '#0f172a' : 'transparent',
                color: engine === 'jasper' ? '#ffffff' : '#475569',
              }}
            >
              Jasper (Default)
            </button>
            <button
              type="button"
              onClick={() => handleEngineToggle('weasyprint')}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: engine === 'weasyprint' ? 700 : 500,
                background: engine === 'weasyprint' ? '#2563eb' : 'transparent',
                color: engine === 'weasyprint' ? '#ffffff' : '#475569',
              }}
            >
              HTML Studio Live
            </button>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={saving}
            onClick={() => handleSave('draft')}
          >
            <Save size={14} /> Save Draft
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={saving}
            onClick={() => handleSave('publish')}
          >
            <CheckCircle2 size={14} /> Publish
          </button>
        </div>
      </div>

      {/* Split-Screen Editor + Preview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(360px, 44%) 1fr', gap: '14px', alignItems: 'stretch' }}>
        {/* Left Pane: Controls / Code / Versions */}
        <div
          className="card"
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            display: 'flex',
            flexDirection: 'column',
            minHeight: '680px',
            overflow: 'hidden',
          }}
        >
          {/* AI Layout Assistant Bar */}
          <form
            onSubmit={handleAiAssist}
            style={{
              padding: '10px 12px',
              borderBottom: '1px solid #e2e8f0',
              background: 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <Wand2 size={14} color="#2563eb" style={{ flexShrink: 0 }} />
              <input
                className="input"
                placeholder="AI Layout Copilot: e.g. 'Move logo top-left, put Client & Quote side-by-side, add Signature box'"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                style={{ flex: 1, minWidth: 0, height: '30px', fontSize: '12px', background: '#ffffff' }}
              />
              <label
                title="Attach reference layout screenshot (optional)"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '30px',
                  height: '30px',
                  borderRadius: '6px',
                  border: aiImageB64 ? '1px solid #2563eb' : '1px solid #cbd5e1',
                  background: aiImageB64 ? '#dbeafe' : '#ffffff',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <ImageIcon size={13} color={aiImageB64 ? '#1d4ed8' : '#475569'} />
                <input type="file" accept="image/*" onChange={handleAiImagePick} style={{ display: 'none' }} />
              </label>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={aiLoading || !aiPrompt.trim()}
                style={{ height: '30px', padding: '0 10px', fontSize: '11.5px', flexShrink: 0 }}
              >
                {aiLoading ? 'Designing...' : 'Apply'}
              </button>
            </div>
            {aiMessage && (
              <div style={{ fontSize: '11px', color: '#1e40af', fontWeight: 500 }}>
                AI: {aiMessage}
              </div>
            )}
          </form>

          <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', background: '#f8fafc', padding: '0 8px', overflowX: 'auto' }}>
            {[
              { id: 'layout', label: 'Layout Grid', icon: LayoutGrid },
              { id: 'visual', label: 'Style & Text', icon: Sliders },
              { id: 'code', label: 'HTML / CSS', icon: Code2 },
              { id: 'history', label: `History (${versions.length})`, icon: History },
            ].map((t) => {
              const Icon = t.icon;
              const active = editorTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    if (t.id === 'code' && !useRawHtml) handleSyncCodeFromLayout();
                    setEditorTab(t.id);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '9px 10px',
                    border: 'none',
                    borderBottom: active ? '2px solid #2563eb' : '2px solid transparent',
                    background: 'transparent',
                    color: active ? '#2563eb' : '#64748b',
                    fontWeight: active ? 700 : 500,
                    fontSize: '12px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Icon size={13} /> {t.label}
                </button>
              );
            })}
          </div>

          <div style={{ padding: '14px 16px', overflowY: 'auto', maxHeight: '610px', flex: 1 }}>
            {loading ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
                Loading template...
              </div>
            ) : editorTab === 'layout' ? (
              <LayoutBuilderPane
                layoutSpec={layoutSpec}
                onChange={handleLayoutChange}
                onResetLayout={() => {
                  if (defaultLayoutSpec) {
                    setLayoutSpec(defaultLayoutSpec);
                    setUseRawHtml(false);
                  }
                }}
              />
            ) : editorTab === 'visual' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '12.5px' }}>
                {/* Brand & Typography */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Accent Color</label>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <input
                        type="color"
                        value={settings.accent_color || '#0f172a'}
                        onChange={(e) => updateSetting('accent_color', e.target.value)}
                        style={{ width: '36px', height: '30px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                      />
                      <input
                        className="input"
                        value={settings.accent_color || '#0f172a'}
                        onChange={(e) => updateSetting('accent_color', e.target.value)}
                        style={{ height: '30px', fontSize: '12px', fontFamily: 'monospace' }}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Highlight / Alert Color</label>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <input
                        type="color"
                        value={settings.highlight_color || '#dc2626'}
                        onChange={(e) => updateSetting('highlight_color', e.target.value)}
                        style={{ width: '36px', height: '30px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                      />
                      <input
                        className="input"
                        value={settings.highlight_color || '#dc2626'}
                        onChange={(e) => updateSetting('highlight_color', e.target.value)}
                        style={{ height: '30px', fontSize: '12px', fontFamily: 'monospace' }}
                      />
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Font Size (pt)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="7"
                      max="13"
                      className="input"
                      value={settings.font_size_pt ?? 9.5}
                      onChange={(e) => updateSetting('font_size_pt', Number(e.target.value))}
                      style={{ height: '32px', fontSize: '12px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Margin (mm)</label>
                    <input
                      type="number"
                      min="6"
                      max="25"
                      className="input"
                      value={settings.page_margin_mm ?? 12}
                      onChange={(e) => updateSetting('page_margin_mm', Number(e.target.value))}
                      style={{ height: '32px', fontSize: '12px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Footer Prefix</label>
                    <input
                      className="input"
                      value={settings.footer_prefix ?? 'ONE:ONE'}
                      onChange={(e) => updateSetting('footer_prefix', e.target.value)}
                      style={{ height: '32px', fontSize: '12px' }}
                    />
                  </div>
                </div>

                {/* Section Visibility Toggles */}
                <div style={{ padding: '10px 12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '8px', fontSize: '12px' }}>Visible Sections</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {[
                      ['show_logo', 'Company Logo'],
                      ['show_rep_bar', 'Rep / Mobile / Email Bar'],
                      ['show_client_block', 'Client Info Strip'],
                      ['show_discount_row', 'Discount Row'],
                      ['show_vat_breakdown', 'VAT Breakdown'],
                      ['show_deposit_row', 'Deposit Row'],
                      ['show_banking_details', 'Banking & Address Footer'],
                      ['show_tbc_badges', 'TBC / By-Others Badges'],
                    ].map(([key, label]) => (
                      <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: '#334155' }}>
                        <input
                          type="checkbox"
                          checked={settings[key] !== false}
                          onChange={(e) => updateSetting(key, e.target.checked)}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Editable Standard Clauses */}
                {[
                  ['terms_notice', 'Terms Box Text'],
                  ['delivery_note_red', 'Delivery Note (Red)'],
                  ['led_note_red', 'LED Assembly Note (Red)'],
                  ['banking_line', 'Banking Details Line'],
                  ['eta_note', 'Stock & ETA Note'],
                  ['address_line', 'Showroom Address Line'],
                  ['vat_reg_line', 'VAT / Reg / Tel Line'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label style={{ fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>{label}</label>
                    <input
                      className="input"
                      value={settings[key] ?? ''}
                      onChange={(e) => updateSetting(key, e.target.value)}
                      style={{ height: '32px', fontSize: '12px' }}
                    />
                  </div>
                ))}

                <div>
                  <label style={{ fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Publish Note (optional)</label>
                  <input
                    className="input"
                    placeholder="e.g. Updated banking details and margin spacing"
                    value={publishNote}
                    onChange={(e) => setPublishNote(e.target.value)}
                    style={{ height: '32px', fontSize: '12px' }}
                  />
                </div>
              </div>
            ) : editorTab === 'code' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', height: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                  <span style={{ fontSize: '11.5px', color: '#64748b' }}>
                    Jinja2 HTML + CSS <code>@page</code> (click a variable to insert):
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setHtmlCode(starterHtml)}
                    title="Reset HTML back to the luxury starter template"
                  >
                    <RotateCcw size={12} /> Reset to Starter
                  </button>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                  {QUICK_VARIABLES.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => insertTokenAtCursor(v)}
                      style={{
                        fontSize: '10.5px',
                        fontFamily: 'monospace',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        border: '1px solid #cbd5e1',
                        background: '#f8fafc',
                        color: '#0f172a',
                        cursor: 'pointer',
                      }}
                    >
                      <Copy size={9} style={{ marginRight: '3px', verticalAlign: 'middle' }} />
                      {v}
                    </button>
                  ))}
                </div>

                <textarea
                  ref={codeRef}
                  value={htmlCode}
                  onChange={(e) => {
                    setHtmlCode(e.target.value);
                    setUseRawHtml(true);
                  }}
                  spellCheck={false}
                  style={{
                    width: '100%',
                    minHeight: '490px',
                    flex: 1,
                    fontFamily: 'Consolas, Monaco, monospace',
                    fontSize: '11.5px',
                    lineHeight: 1.45,
                    padding: '10px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#0f172a',
                    color: '#e2e8f0',
                    resize: 'vertical',
                  }}
                />
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {versions.length === 0 ? (
                  <div style={{ padding: '32px', textAlign: 'center', color: '#64748b', fontSize: '12.5px' }}>
                    No published snapshots yet. Click <strong>Publish</strong> to create your first version snapshot.
                  </div>
                ) : (
                  versions.map((v) => (
                    <div
                      key={v.id}
                      style={{
                        padding: '10px 12px',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '12.5px', color: '#0f172a' }}>{v.note || 'Published snapshot'}</div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          {v.timestamp ? new Date(v.timestamp).toLocaleString() : ''} • ID: {v.id}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleRollback(v.id)}
                      >
                        <RotateCcw size={13} /> Restore
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Pane: Live PDF Preview / Side-by-Side Jasper Compare */}
        <div
          className="card"
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            display: 'flex',
            flexDirection: 'column',
            minHeight: '680px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '8px 14px',
              borderBottom: '1px solid #e2e8f0',
              background: '#f8fafc',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', gap: '6px' }}>
              {[
                { id: 'weasy', label: 'WeasyPrint PDF', icon: FileText },
                { id: 'compare', label: 'Side-by-Side vs Jasper', icon: Columns2 },
                { id: 'html', label: 'HTML View', icon: Eye },
              ].map((m) => {
                const Icon = m.icon;
                const active = previewMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPreviewMode(m.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '5px 10px',
                      borderRadius: '6px',
                      border: active ? '1px solid #2563eb' : '1px solid #cbd5e1',
                      background: active ? '#eff6ff' : '#ffffff',
                      color: active ? '#1d4ed8' : '#475569',
                      fontWeight: active ? 700 : 500,
                      fontSize: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    <Icon size={13} /> {m.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={previewLoading}
              onClick={() => runPreview()}
            >
              <RefreshCw size={13} className={previewLoading ? 'spin' : ''} />
              {previewLoading ? 'Rendering...' : 'Render Preview'}
            </button>
          </div>

          {previewError && (
            <div
              style={{
                padding: '8px 14px',
                background: '#fef2f2',
                borderBottom: '1px solid #fecaca',
                color: '#991b1b',
                fontSize: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <AlertTriangle size={14} /> {previewError}
            </div>
          )}

          <div style={{ flex: 1, background: '#e2e8f0', display: 'flex', minHeight: '610px' }}>
            {previewMode === 'html' ? (
              <iframe
                title="HTML Preview"
                srcDoc={renderedHtml}
                style={{ width: '100%', height: '100%', minHeight: '610px', border: 'none', background: '#ffffff' }}
              />
            ) : previewMode === 'compare' ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', width: '100%', padding: '8px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', background: '#ffffff', borderRadius: '8px', overflow: 'hidden' }}>
                  <div style={{ padding: '6px 10px', fontSize: '11.5px', fontWeight: 700, background: '#eff6ff', color: '#1d4ed8', borderBottom: '1px solid #bfdbfe' }}>
                    NEW: HTML Studio (WeasyPrint)
                  </div>
                  {weasyPdfUrl ? (
                    <iframe title="WeasyPrint PDF" src={weasyPdfUrl} style={{ width: '100%', flex: 1, border: 'none' }} />
                  ) : (
                    <div style={{ padding: '30px', textAlign: 'center', color: '#64748b', fontSize: '12px' }}>Click Render Preview</div>
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', background: '#ffffff', borderRadius: '8px', overflow: 'hidden' }}>
                  <div style={{ padding: '6px 10px', fontSize: '11.5px', fontWeight: 700, background: '#f8fafc', color: '#334155', borderBottom: '1px solid #e2e8f0' }}>
                    CURRENT: JasperReports (.jrxml)
                  </div>
                  {jasperPdfUrl ? (
                    <iframe title="Jasper PDF" src={jasperPdfUrl} style={{ width: '100%', flex: 1, border: 'none' }} />
                  ) : (
                    <div style={{ padding: '30px', textAlign: 'center', color: '#64748b', fontSize: '12px' }}>No Jasper PDF loaded</div>
                  )}
                </div>
              </div>
            ) : weasyPdfUrl ? (
              <iframe
                title="WeasyPrint PDF Preview"
                src={weasyPdfUrl}
                style={{ width: '100%', height: '100%', minHeight: '610px', border: 'none' }}
              />
            ) : (
              <div style={{ margin: 'auto', textAlign: 'center', color: '#475569', fontSize: '13px' }}>
                {previewLoading ? 'Rendering PDF...' : 'Click "Render Preview" to generate the live PDF.'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
