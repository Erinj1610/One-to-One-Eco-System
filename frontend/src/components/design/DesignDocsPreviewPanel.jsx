import React, { useState, useEffect, useCallback } from 'react';
import { Download, FolderCheck, Loader2, RefreshCw } from 'lucide-react';
import { API_BASE } from '../../api_config';

const DESIGN_DOC_TYPES = [
  { id: 'DESIGN_FEE_PROPOSAL', label: 'Design Fee Proposal' },
  { id: 'DEPOSIT_INVOICE', label: 'Design Deposit PF / Invoice' },
  { id: 'TAX_INVOICE', label: 'Tax Invoice' },
  { id: 'STATEMENT', label: 'Account Statement' },
];

export default function DesignDocsPreviewPanel({ fee, project, clientName }) {
  const [docType, setDocType] = useState('DESIGN_FEE_PROPOSAL');
  const [previewHtml, setPreviewHtml] = useState('');
  const [loadingHtml, setLoadingHtml] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [savingDrive, setSavingDrive] = useState(false);
  const [driveMsg, setDriveMsg] = useState('');

  const buildTokens = useCallback(() => {
    const val = Number(fee?.fee_value ?? fee?.feeValue ?? 0);
    const paid = Number(fee?.paid ?? 0);
    const vat = Math.round(val * 0.15 * 100) / 100;
    const total = Math.round((val + vat) * 100) / 100;
    const feeRef = fee?.fee_ref || fee?.feeRef || fee?.id || 'DF-101';
    const feeName = fee?.name || 'Lighting Design Fee';
    const projName = project?.name || fee?.projectName || 'Project';
    const cName = clientName || project?.client || fee?.projectClient || 'Client';

    return {
      FEE_REF: feeRef,
      DESIGN_REF: feeRef,
      DESIGN_NAME: feeName,
      ORDER_NUMBER: feeRef,
      DOCUMENT_NUMBER: feeRef,
      ORDER_NAME: feeName,
      QUOTE_NAME: feeName,
      PROJECT_NAME: projName,
      PROJECT_NAME_LOCATION: projName,
      CLIENT_NAME: cName,
      COMPANY_NAME: cName,
      DATE: new Date().toISOString().slice(0, 10),
      SUBTOTAL: val.toFixed(2),
      VAT_AMOUNT: vat.toFixed(2),
      TOTAL: total.toFixed(2),
      AMOUNT_PAID: paid.toFixed(2),
      OUTSTANDING: Math.max(0, total - paid).toFixed(2),
      SQM: String(fee?.sqm || 0),
      LANDSCAPE_SQM: String(fee?.landscape_sqm || fee?.landscapeSqm || 0),
      FEE_TYPE: fee?.fee_type || fee?.feeType || 'Signature',
      items: [
        {
          qty: 1,
          code: feeRef,
          description: `${feeName} (${fee?.fee_type || fee?.feeType || 'Signature'} · ${fee?.sqm || 0}m²)`,
          unit_retail: val,
          total_retail: val,
        },
      ],
    };
  }, [fee, project, clientName]);

  const loadHtmlPreview = useCallback(async () => {
    setLoadingHtml(true);
    setDriveMsg('');
    try {
      const res = await fetch(`${API_BASE}/admin/generate/${docType}?format=html`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildTokens()),
      });
      if (res.ok) {
        const json = await res.json();
        setPreviewHtml(json.html || '');
      } else {
        setPreviewHtml('<div style="padding:24px;font-family:sans-serif;color:#b91c1c;">Could not load template preview.</div>');
      }
    } catch (err) {
      setPreviewHtml(`<div style="padding:24px;font-family:sans-serif;color:#b91c1c;">Preview error: ${err.message}</div>`);
    } finally {
      setLoadingHtml(false);
    }
  }, [docType, buildTokens]);

  useEffect(() => {
    loadHtmlPreview();
  }, [loadHtmlPreview]);

  const handleDownloadOrSave = async (saveToDrive = false) => {
    if (saveToDrive) setSavingDrive(true);
    else setDownloading(true);
    setDriveMsg('');
    try {
      const qs = saveToDrive ? '?is_save_action=true' : '';
      const res = await fetch(`${API_BASE}/admin/generate/${docType}${qs}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildTokens()),
      });
      if (!res.ok) throw new Error('PDF generation failed');
      const blob = await res.blob();
      if (!saveToDrive) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fee?.fee_ref || fee?.id || 'Design'}_${docType}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        setDriveMsg('✓ Saved to Google Drive (Latest/ & History/)');
      }
    } catch (err) {
      setDriveMsg(`Error: ${err.message}`);
    } finally {
      setDownloading(false);
      setSavingDrive(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div className="card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {DESIGN_DOC_TYPES.map((dt) => (
            <button
              key={dt.id}
              type="button"
              onClick={() => setDocType(dt.id)}
              style={{
                padding: '6px 12px', borderRadius: '6px', border: '1px solid var(--border)', cursor: 'pointer',
                fontSize: '12px', fontWeight: 600,
                background: docType === dt.id ? '#0f172a' : '#f8fafc',
                color: docType === dt.id ? '#fff' : '#475569',
              }}
            >
              {dt.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {driveMsg && (
            <span style={{ fontSize: '12px', fontWeight: 600, color: driveMsg.startsWith('✓') ? '#059669' : '#dc2626' }}>
              {driveMsg}
            </span>
          )}
          <button type="button" className="btn btn-sm btn-ghost" onClick={loadHtmlPreview} disabled={loadingHtml} style={{ border: '1px solid var(--border)' }}>
            <RefreshCw size={13} className={loadingHtml ? 'spin' : ''} /> Refresh
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => handleDownloadOrSave(false)} disabled={downloading} style={{ border: '1px solid var(--border)' }}>
            {downloading ? <Loader2 size={13} className="spin" /> : <Download size={13} />}
            {downloading ? 'Downloading...' : 'Download PDF'}
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={() => handleDownloadOrSave(true)} disabled={savingDrive}>
            {savingDrive ? <Loader2 size={13} className="spin" /> : <FolderCheck size={13} />}
            {savingDrive ? 'Saving to Drive...' : 'Save to Drive'}
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden', minHeight: '620px', background: '#f1f5f9' }}>
        {loadingHtml ? (
          <div style={{ padding: '48px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
            Rendering live Template Studio preview...
          </div>
        ) : (
          <iframe
            title="Design Document Preview"
            srcDoc={previewHtml}
            style={{ width: '100%', height: '650px', border: 'none', background: '#fff' }}
          />
        )}
      </div>
    </div>
  );
}
