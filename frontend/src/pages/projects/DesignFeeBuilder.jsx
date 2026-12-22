import React, { useState, useEffect, useMemo } from 'react';
import { roundCents, formatNum2, formatZAR } from '../../utils/currency';
import { useStore } from '../../context/StoreContext';
import { API_BASE } from '../../api_config';

function buildTokens({
  feeName, projectName, companyName, contactPerson, proposalType, quoteBy,
  sigConsult, conceptDesign, schematicDesign, finalDesign,
  archFittings, siteSupport, commissioning,
  livingArea, landscapeArea,
  sqExpLiving, sqSecLiving, sqNonExpLiving, sqExpLand, sqSecLand,
  ConceptCost, SchematicCost, FinalCost,
  rawDesignSubtotal, unifiedDiscountValue, designNet,
  depositValue, archSubtotalRaw, siteSupportCost, commissioningCost,
  absoluteProjectBudget, usdConv,
}) {
  const fmt = (v) => (v !== undefined && v !== null && !isNaN(v)) ? `R ${formatNum2(Number(v))}` : '—';
  const fmtUSD = (v) => (v !== undefined && v !== null && !isNaN(v)) ? `$ ${(Number(v) / usdConv).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—';
  const today = new Date().toLocaleDateString('en-ZA', { year: 'numeric', month: 'long', day: 'numeric' });
  const proposalNum = `DFP-${Date.now().toString().slice(-6)}`;

  const totalSqm = (Number(livingArea) || 0) + (Number(landscapeArea) || 0);

  // Subtotal (Signature / Standard Design Fees before VAT)
  const designExclVat = rawDesignSubtotal;
  const vatAmount = designExclVat * 0.15;
  const designInclVat = designExclVat * 1.15;

  // Activation / Deposit (Concept Cost + 15% VAT)
  const activationFeeInclVat = ConceptCost * 1.15;

  // Option 2 Discount & Payable
  const discountExclVat = unifiedDiscountValue;
  const discountInclVat = discountExclVat * 1.15;
  const netPayableInclVat = (designExclVat - discountExclVat) * 1.15;

  return {
    // Header & Meta
    DOC_TYPE: 'DESIGN_FEE',
    FEE_NAME: feeName || 'Design Fee Proposal',
    FEE_REF: proposalNum,
    DESIGN_NAME: feeName || 'Design Fee Proposal',
    PROJECT_NAME: projectName || 'Project',
    PROJECT_NAME_LOCATION: projectName || 'Project',
    CLIENT_NAME: companyName || contactPerson || 'Client Name',
    COMPANY_NAME: companyName || contactPerson || 'Client Name',
    CONTACT_PERSON: contactPerson || companyName || 'Client Name',
    QUOTE_BY: quoteBy || '',
    DATE: today,
    PROPOSAL_NUMBER: proposalNum,
    Proposal_Type: proposalType || 'Signature',
    PROPOSAL_TYPE: proposalType || 'Signature',

    // Meterages
    LIVING_AREA: livingArea.toString(),
    LIVING_SQM: livingArea.toString(),
    LANDSCAPE_AREA: landscapeArea.toString(),
    LANDSCAPE_SQM: landscapeArea.toString(),
    TOTAL_SQM: totalSqm.toString(),
    EXP_LIVING_SQM: sqExpLiving.toFixed(1),
    SEC_LIVING_SQM: sqSecLiving.toFixed(1),
    NONEXP_LIVING_SQM: sqNonExpLiving.toFixed(1),
    EXP_LAND_SQM: sqExpLand.toFixed(1),
    SEC_LAND_SQM: sqSecLand.toFixed(1),

    // Option 1 Design Fees
    CONCEPT_COST: fmt(ConceptCost),
    CONCEPT_LIGHTING_FEE: fmt(ConceptCost),
    SCHEMATIC_COST: fmt(SchematicCost),
    SCHEMATIC_DESIGN_FEE: fmt(SchematicCost),
    FINAL_COST: fmt(FinalCost),
    FINAL_DESIGN_FEE: fmt(FinalCost),

    SIGNATURE_LIGHTING_DESIGN_EXCL_VAT: fmt(designExclVat),
    DESIGN_RAW_SUBTOTAL: fmt(designExclVat),
    VAT_AMOUNT: fmt(vatAmount),
    TOTAL_DESIGN_FEE_INCL_VAT: fmt(designInclVat),
    DESIGN_FEE_TOTAL_INCL_VAT: fmt(designInclVat),
    ACTIVATION_FEE_INCL_VAT: fmt(activationFeeInclVat),
    DEPOSIT_REQUIRED: fmt(activationFeeInclVat),

    // Option 2 Design & Supply
    DISCOUNT_AMOUNT: fmt(unifiedDiscountValue),
    SUPPLY_DISCOUNT_EXCL_VAT: fmt(discountExclVat),
    SUPPLY_DISCOUNT_INCL_VAT: fmt(discountInclVat),
    DESIGN_NET: fmt(designNet),
    NET_TOTAL_PAYABLE_INCL_VAT: fmt(netPayableInclVat),

    // Page 2 Services Support & Rates
    ARCH_COST: fmt(archSubtotalRaw),
    SITE_SUPPORT_COST: fmt(siteSupportCost),
    SITE_SUPPORT_CAP: fmt(siteSupportCost),
    COMMISSIONING_COST: fmt(commissioningCost),
    COMMISSIONING_CAP: fmt(commissioningCost),
    HOURLY_DESIGN_DIRECTOR: "R 4,000.00/hr",
    HOURLY_PROJECT_DESIGNER: "R 3,200.00/hr",
    HOURLY_ASSISTANT_DESIGNER: "R 2,400.00/hr",
    HOURLY_TECHNICIAN: "R 1,600.00/hr",

    // Overall Totals
    GRAND_TOTAL: fmt(absoluteProjectBudget),
    GRAND_TOTAL_ZAR: fmt(absoluteProjectBudget),
    GRAND_TOTAL_USD: fmtUSD(absoluteProjectBudget),
    USD_RATE: usdConv.toFixed(2),
  };
}

// ─── MODAL COMPONENT ──────────────────────────────────────────────────────────
const PREVIEW_TEMPLATES = [
  { id: 'DESIGN_FEE_PROPOSAL', label: 'Design Fee Proposal' },
  { id: 'DEPOSIT_INVOICE', label: 'Deposit Invoice' },
  { id: 'TAX_INVOICE', label: 'Tax Invoice' },
  { id: 'STATEMENT', label: 'Account Statement' },
];

function PreviewModal({
  isOpen,
  docType,
  onChangeDocType,
  viewMode,
  onChangeViewMode,
  html,
  pdfUrl,
  page,
  onChangePage,
  loading,
  onRefresh,
  onDownloadPdf,
  onSaveToDrive,
  savingDrive,
  feeRef,
  reviewNote,
  onChangeReviewNote,
  onSubmitReview,
  reviewSaving,
  reviewMsg,
  onClose,
}) {
  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(15, 23, 42, 0.72)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 10000, padding: '1.25rem'
    }}>
      <div style={{
        width: '100%', maxWidth: '1120px', height: '92vh',
        background: '#ffffff', borderRadius: '12px',
        border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column',
        overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)'
      }}>
        {/* Top Publishing & Template Bar */}
        <div style={{ padding: '12px 18px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', background: '#f8fafc' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', marginRight: '4px' }}>Template Preview</span>
            {PREVIEW_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onChangeDocType(tpl.id)}
                style={{
                  padding: '5px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                  border: '1px solid #cbd5e1',
                  background: docType === tpl.id ? '#0f172a' : '#ffffff',
                  color: docType === tpl.id ? '#ffffff' : '#475569',
                }}
              >
                {tpl.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {/* Instant Preview vs Paginated PDF Toggle (Matches Order Module) */}
            <div style={{ display: 'inline-flex', background: '#e2e8f0', padding: '2px', borderRadius: '6px' }}>
              <button
                type="button"
                onClick={() => onChangeViewMode('html')}
                style={{
                  padding: '4px 10px', borderRadius: '5px', border: 'none', fontSize: '11.5px', fontWeight: 600, cursor: 'pointer',
                  background: viewMode !== 'pdf' ? '#ffffff' : 'transparent',
                  color: viewMode !== 'pdf' ? '#0f172a' : '#475569',
                }}
              >
                ⚡ Instant Preview
              </button>
              <button
                type="button"
                onClick={() => onChangeViewMode('pdf')}
                style={{
                  padding: '4px 10px', borderRadius: '5px', border: 'none', fontSize: '11.5px', fontWeight: 600, cursor: 'pointer',
                  background: viewMode === 'pdf' ? '#ffffff' : 'transparent',
                  color: viewMode === 'pdf' ? '#0f172a' : '#475569',
                }}
              >
                🖨️ Paginated PDF
              </button>
            </div>

            {viewMode === 'pdf' && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px' }}>
                <button type="button" onClick={() => onChangePage(Math.max(1, page - 1))} disabled={page <= 1} className="btn btn-sm btn-ghost" style={{ padding: '3px 8px', border: '1px solid #cbd5e1' }}>Prev</button>
                <span style={{ fontWeight: 600, color: '#334155', padding: '0 4px' }}>Page {page}</span>
                <button type="button" onClick={() => onChangePage(page + 1)} className="btn btn-sm btn-ghost" style={{ padding: '3px 8px', border: '1px solid #cbd5e1' }}>Next</button>
              </div>
            )}

            <button type="button" onClick={onRefresh} disabled={loading} className="btn btn-sm btn-ghost" style={{ border: '1px solid #cbd5e1', fontSize: '12px' }}>
              Refresh
            </button>
            <button type="button" onClick={onDownloadPdf} className="btn btn-sm btn-primary" style={{ background: '#059669', border: 'none', fontSize: '12px' }}>
              Download PDF
            </button>
            <button type="button" onClick={onSaveToDrive} disabled={savingDrive} className="btn btn-sm btn-primary" style={{ fontSize: '12px' }}>
              {savingDrive ? 'Saving...' : 'Save to Drive'}
            </button>
            <button type="button" onClick={onClose} className="btn btn-sm btn-ghost" style={{ border: '1px solid #cbd5e1', fontSize: '12px' }}>
              Close
            </button>
          </div>
        </div>

        {/* Review Option Bar */}
        <div style={{ padding: '8px 18px', borderBottom: '1px solid #e2e8f0', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '260px' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Review</span>
            <input
              type="text"
              value={reviewNote}
              onChange={(e) => onChangeReviewNote(e.target.value)}
              placeholder="Optional review / revision note for this proposal..."
              style={{ flex: 1, maxWidth: '460px', height: '30px', padding: '4px 10px', fontSize: '12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {reviewMsg && (
              <span style={{ fontSize: '12px', fontWeight: 600, color: reviewMsg.startsWith('✓') ? '#059669' : '#dc2626' }}>
                {reviewMsg}
              </span>
            )}
            <button
              type="button"
              disabled={!feeRef || reviewSaving}
              onClick={() => onSubmitReview('In Review')}
              style={{ padding: '5px 12px', borderRadius: '6px', border: '1px solid #f59e0b', background: '#fffbeb', color: '#b45309', fontSize: '12px', fontWeight: 600, cursor: feeRef ? 'pointer' : 'not-allowed' }}
              title={feeRef ? 'Mark proposal as In Review' : 'Save fee first to enable review'}
            >
              {reviewSaving ? 'Saving...' : 'Mark In Review'}
            </button>
            <button
              type="button"
              disabled={!feeRef || reviewSaving}
              onClick={() => onSubmitReview('Approved')}
              style={{ padding: '5px 12px', borderRadius: '6px', border: '1px solid #10b981', background: '#ecfdf5', color: '#047857', fontSize: '12px', fontWeight: 600, cursor: feeRef ? 'pointer' : 'not-allowed' }}
              title={feeRef ? 'Approve this proposal' : 'Save fee first to enable approval'}
            >
              Approve Proposal
            </button>
          </div>
        </div>

        {/* Document Canvas */}
        <div style={{ flex: 1, position: 'relative', background: '#f1f5f9', overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: '48px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
              Rendering Template Studio preview...
            </div>
          ) : viewMode === 'pdf' ? (
            <iframe src={pdfUrl} style={{ width: '100%', height: '100%', border: 'none' }} title="Paginated PDF Preview" />
          ) : (
            <iframe srcDoc={html} style={{ width: '100%', height: '100%', border: 'none', background: '#fff' }} title="Template Preview" />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
function DesignFeeBuilder({ isLocked, updateFee, initialLivingArea = 995, initialLandscapeArea = 0, projectId, initialRatesSnapshot, initialFeeSnapshot, isLeadDraft = false }) {
  // --- Section 1: Scope & Meterage ---
  const [livingArea, setLivingArea] = useState(initialFeeSnapshot?.sqm || initialLivingArea);
  const [landscapeArea, setLandscapeArea] = useState(initialFeeSnapshot?.landscapeSqm || initialLandscapeArea);

  const DEFAULT_RATES = {
    currency_rates: { usdConv: 20.00 },
    phase_multipliers: { schematicPercent: 0.80, finalPercent: 0.65, siteSupportPercent: 0.2272, commissioningPercent: 0.1070 },
    area_rates: {
      experiential_living: { archFitting: 1050.00, conceptLighting: 180.00 },
      secondary_living: { archFitting: 750.00, conceptLighting: 105.00 },
      non_experiential_living: { archFitting: 300.00, conceptLighting: 30.00 },
      experiential_landscape: { archFitting: 825.00, conceptLighting: 140.00 },
      secondary_landscape: { archFitting: 525.00, conceptLighting: 55.00 }
    },
    default_discounts: { designDiscountRate: 0.20, archDiscountRate: 0.04 },
    signature_consultant_flat: { siteSupport: 4000.00, commissioning: 4000.00 }
  };

  const [activeRates, setActiveRates] = useState(initialRatesSnapshot || DEFAULT_RATES);
  const [rateActionMessage, setRateActionMessage] = useState(null);
  const [loadingRatesAction, setLoadingRatesAction] = useState(false);

  useEffect(() => {
    if (initialRatesSnapshot) {
      setActiveRates(initialRatesSnapshot);
    }
  }, [initialRatesSnapshot]);

  const handleResyncRates = async () => {
    if (!projectId) return;
    setLoadingRatesAction(true);
    try {
      const res = await fetch(`${API_BASE}/projects/${projectId}/resync-design-rates`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setActiveRates(data.rates);
        setRateActionMessage("Resynced to latest global Settings rates!");
        setTimeout(() => setRateActionMessage(null), 3000);
      }
    } catch (err) {
      alert("Failed to resync rates");
    } finally {
      setLoadingRatesAction(false);
    }
  };

  const handleRevertRates = async () => {
    if (!projectId) return;
    setLoadingRatesAction(true);
    try {
      const res = await fetch(`${API_BASE}/projects/${projectId}/revert-design-rates`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setActiveRates(data.rates);
        setRateActionMessage("Reverted to project creation rates!");
        setTimeout(() => setRateActionMessage(null), 3000);
      }
    } catch (err) {
      alert("Failed to revert rates");
    } finally {
      setLoadingRatesAction(false);
    }
  };
  
  const [expLiving, setExpLiving] = useState(initialFeeSnapshot?.expLiving ?? 30);
  const [secLiving, setSecLiving] = useState(initialFeeSnapshot?.secLiving ?? 60);
  const nonExpLiving = Math.max(0, 100 - expLiving - secLiving);

  const [expLand, setExpLand] = useState(initialFeeSnapshot?.expLand ?? 0); 
  const secLand = Math.max(0, 100 - expLand);

  // --- Proposal Toggles ---
  const [sigConsult, setSigConsult] = useState(initialFeeSnapshot?.sigConsult ?? false);
  const [conceptDesign, setConceptDesign] = useState(initialFeeSnapshot?.conceptDesign ?? true);
  const [schematicDesign, setSchematicDesign] = useState(initialFeeSnapshot?.schematicDesign ?? true);
  const [finalDesign, setFinalDesign] = useState(initialFeeSnapshot?.finalDesign ?? true); 
  const [archFittings, setArchFittings] = useState(initialFeeSnapshot?.archFittings ?? true);
  const [siteSupport, setSiteSupport] = useState(initialFeeSnapshot?.siteSupport ?? true);
  const [siteSupportQty, setSiteSupportQty] = useState(initialFeeSnapshot?.siteSupportQty ?? 1);
  const [commissioning, setCommissioning] = useState(initialFeeSnapshot?.commissioning ?? true);
  const [commissioningQty, setCommissioningQty] = useState(initialFeeSnapshot?.commissioningQty ?? 1);
  
  const usdConv = activeRates.currency_rates?.usdConv || 20.00;
  const designDiscountRate = activeRates.default_discounts?.designDiscountRate || 0.20; 
  const archDiscountRate = activeRates.default_discounts?.archDiscountRate || 0.04;

  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewDocType, setPreviewDocType] = useState('DESIGN_FEE_PROPOSAL');
  const [previewViewMode, setPreviewViewMode] = useState('html');
  const [previewPage, setPreviewPage] = useState(1);
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewPdfUrl, setPreviewPdfUrl] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');

  const [isSavingVault, setIsSavingVault] = useState(false);

  // --- Handlers ---
  const handleSigConsultChange = (checked) => {
    setSigConsult(checked);
    if (checked) setArchFittings(false);
  };
  const handleStandardToggle = () => { if (sigConsult) setSigConsult(false); };

  // --- CALCULATIONS ---
  const sqExpLiving = livingArea * (expLiving / 100);
  const sqSecLiving = livingArea * (secLiving / 100);
  const sqNonExpLiving = livingArea * (nonExpLiving / 100);
  const sqExpLand = landscapeArea * (expLand / 100);
  const sqSecLand = landscapeArea * (secLand / 100);

  const areaRates = activeRates.area_rates || DEFAULT_RATES.area_rates;

  // Concept lighting rates in sheet are Excl. VAT (e.g. 180, 105, 30, 140, 55)
  const rExpLiving = areaRates.experiential_living?.conceptLighting || 180.00;
  const rSecLiving = areaRates.secondary_living?.conceptLighting || 105.00;
  const rNonExpLiving = areaRates.non_experiential_living?.conceptLighting || 30.00;
  const rExpLand = areaRates.experiential_landscape?.conceptLighting || 140.00;
  const rSecLand = areaRates.secondary_landscape?.conceptLighting || 55.00;

  const conceptTotalRaw = 
      (sqExpLiving * rExpLiving) + (sqSecLiving * rSecLiving) +
      (sqNonExpLiving * rNonExpLiving) + (sqExpLand * rExpLand) + (sqSecLand * rSecLand);

  const schematicMult = activeRates.phase_multipliers?.schematicPercent || 0.80;
  const finalMult = activeRates.phase_multipliers?.finalPercent || 0.65;
  const siteSupportMult = activeRates.phase_multipliers?.siteSupportPercent || 0.2272;
  const commissioningMult = activeRates.phase_multipliers?.commissioningPercent || 0.1070;

  const sigSiteFlat = activeRates.signature_consultant_flat?.siteSupport || 4000;
  const sigCommFlat = activeRates.signature_consultant_flat?.commissioning || 4000;

  let ConceptCost = 0, SchematicCost = 0, FinalCost = 0;
  if (sigConsult) {
      ConceptCost = conceptTotalRaw;
  } else {
      ConceptCost = conceptDesign ? conceptTotalRaw : 0;
      SchematicCost = schematicDesign ? (conceptTotalRaw * schematicMult) : 0; 
      FinalCost = finalDesign ? (conceptTotalRaw * finalMult) : 0;         
  }

  const rawDesignSubtotal = ConceptCost + SchematicCost + FinalCost;

  let siteSupportCost = siteSupport
    ? (sigConsult ? sigSiteFlat * siteSupportQty : rawDesignSubtotal * siteSupportMult * siteSupportQty)
    : 0;
  let commissioningCost = commissioning
    ? (sigConsult ? sigCommFlat * commissioningQty : rawDesignSubtotal * commissioningMult * commissioningQty)
    : 0;

  const archExpLiving = areaRates.experiential_living?.archFitting || 1050;
  const archSecLiving = areaRates.secondary_living?.archFitting || 750;
  const archNonExpLiving = areaRates.non_experiential_living?.archFitting || 300;
  const archExpLand = areaRates.experiential_landscape?.archFitting || 825;
  const archSecLand = areaRates.secondary_landscape?.archFitting || 525;

  const archSubtotalRaw = archFittings ? (
      (sqExpLiving * archExpLiving) + (sqSecLiving * archSecLiving) + (sqNonExpLiving * archNonExpLiving) +
      (sqExpLand * archExpLand) + (sqSecLand * archSecLand)
  ) : 0;

  let unifiedDiscountValue = 0;
  if (!sigConsult && archFittings) {
      unifiedDiscountValue = (rawDesignSubtotal * designDiscountRate) + (archSubtotalRaw * archDiscountRate);
  }

  const designNet = rawDesignSubtotal - unifiedDiscountValue;
  const depositValue = ConceptCost;
  const absoluteProjectBudget = designNet + archSubtotalRaw + siteSupportCost + commissioningCost;

  const formatZAR = (val) => `R${formatNum2(val)}`;
  const formatUSD = (val) => `$${(val / usdConv).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;

  // --- TEMPLATE STUDIO LIVE HTML PREVIEW ---
  const buildCurrentProposalTokens = () => buildTokens({
    feeName, projectName, companyName, contactPerson, proposalType, quoteBy,
    sigConsult, conceptDesign, schematicDesign, finalDesign,
    archFittings, siteSupport, commissioning,
    livingArea, landscapeArea,
    sqExpLiving, sqSecLiving, sqNonExpLiving, sqExpLand, sqSecLand,
    ConceptCost, SchematicCost, FinalCost,
    rawDesignSubtotal, unifiedDiscountValue, designNet,
    depositValue, archSubtotalRaw, siteSupportCost, commissioningCost,
    absoluteProjectBudget, usdConv,
  });

  const loadTemplatePreview = async (docType = previewDocType, mode = previewViewMode, page = previewPage) => {
    setLoadingPreview(true);
    try {
      const tokens = buildCurrentProposalTokens();
      if (mode === 'pdf') {
        const res = await fetch(`${API_BASE}/admin/generate/${docType}?page=${page}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(tokens),
        });
        if (!res.ok) throw new Error('Could not load paginated PDF preview.');
        const blob = await res.blob();
        if (previewPdfUrl) URL.revokeObjectURL(previewPdfUrl);
        setPreviewPdfUrl(URL.createObjectURL(blob));
      } else {
        const res = await fetch(`${API_BASE}/admin/generate/${docType}?format=html`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(tokens),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({ detail: 'Server Error' }));
          throw new Error(err.detail || 'Could not load Template Studio preview.');
        }
        const data = await res.json();
        setPreviewHtml(data.html || '');
      }
    } catch (e) {
      console.error(e);
      alert(`Error loading proposal preview: ${e.message}`);
    }
    setLoadingPreview(false);
  };

  const handlePreview = async () => {
    setPreviewOpen(true);
    setReviewMsg('');
    await loadTemplatePreview(previewDocType, previewViewMode, previewPage);
  };

  const handleDownloadPreviewPdf = async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/generate/${previewDocType}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildCurrentProposalTokens()),
      });
      if (!res.ok) throw new Error('PDF generation failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${previewDocType}_${new Date().toISOString().split('T')[0]}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSavePreviewToDrive = async () => {
    setIsSavingVault(true);
    try {
      const res = await fetch(`${API_BASE}/admin/generate/${previewDocType}?is_save_action=true`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildCurrentProposalTokens()),
      });
      if (!res.ok) throw new Error('Drive save failed');
      setReviewMsg('✓ Saved to Google Drive');
    } catch (err) {
      setReviewMsg(`Error: ${err.message}`);
    } finally {
      setIsSavingVault(false);
    }
  };

  const handleSubmitReview = async (newStatus) => {
    const feeRef = initialFeeSnapshot?.fee_ref || initialFeeSnapshot?.id;
    if (!feeRef) return;
    setReviewSaving(true);
    setReviewMsg('');
    try {
      const res = await fetch(`${API_BASE}/api/design-workflow/fee/${encodeURIComponent(feeRef)}/progress`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, notes: reviewNote || undefined }),
      });
      if (!res.ok) throw new Error('Review update failed');
      setReviewMsg(`✓ Status updated to ${newStatus}`);
    } catch (err) {
      setReviewMsg(`Error: ${err.message}`);
    } finally {
      setReviewSaving(false);
    }
  };

  const OutputRow = ({ label, value, isNegative, isHeader, isTotal, color, smallLabel }) => (
    <div style={{ 
        display: 'flex', justifyContent: 'space-between', 
        marginBottom: isTotal ? '0' : '0.4rem', 
        fontSize: isTotal ? '1.2rem' : '0.85rem',
        fontWeight: isHeader || isTotal ? 'bold' : 'normal',
        color: color || (isTotal ? '#10b981' : (isNegative ? '#f87171' : 'var(--text-secondary)')),
        paddingTop: isTotal ? '0.5rem' : '0',
        marginTop: isTotal ? '0.5rem' : '0',
    }}>
      <span style={{ display: 'flex', flexDirection: 'column' }}>
        <span>{label}</span>
        {smallLabel && <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.3)', marginTop: '0.2rem' }}>{smallLabel}</span>}
      </span>
      <span>{isNegative && value > 0 ? '-' : ''}{formatZAR(Math.abs(value))}</span>
    </div>
  );

  const { projects = {}, contacts = [], projectManagers = [] } = useStore ? (useStore() || {}) : {};
  const defaultPMs = [
    { id: 'pm-1', name: 'Dani' },
    { id: 'pm-2', name: 'Martin' },
    { id: 'pm-3', name: 'Alex' },
    { id: 'pm-4', name: 'Merlyn' }
  ];

  const projectList = Object.entries(projects).map(([key, p]) => ({ key, name: p.name || key, client: p.client, pm: p.pm || p.projectManager }));
  
  // Clean deduplicated contact list
  const contactList = useMemo(() => {
    const seen = new Set();
    const list = [];
    (contacts || []).forEach(c => {
      if (!c || !c.name) return;
      const key = c.name.trim().toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(c);
      }
    });
    return list;
  }, [contacts]);

  const [feeName, setFeeName] = useState(initialFeeSnapshot?.name || 'Master Design Fee Proposal');
  const [selectedProjKey, setSelectedProjKey] = useState(projectId || '');
  const [selectedContactId, setSelectedContactId] = useState(initialFeeSnapshot?.selectedContactId || '');

  const [projectName, setProjectName] = useState('Waterfall Estate');
  const [quoteBy, setQuoteBy] = useState(initialFeeSnapshot?.quoteBy || 'Dani');
  const [companyName, setCompanyName] = useState(initialFeeSnapshot?.companyName || '');
  const [contactPerson, setContactPerson] = useState(initialFeeSnapshot?.contactPerson || '');
  const [billingDetails, setBillingDetails] = useState(initialFeeSnapshot?.billingDetails || '');

  // Hydrate fee state whenever initialFeeSnapshot changes
  useEffect(() => {
    if (initialFeeSnapshot) {
      if (initialFeeSnapshot.name) setFeeName(initialFeeSnapshot.name);
      if (initialFeeSnapshot.quoteBy) setQuoteBy(initialFeeSnapshot.quoteBy);
      if (initialFeeSnapshot.contactPerson) setContactPerson(initialFeeSnapshot.contactPerson);
      if (initialFeeSnapshot.companyName) setCompanyName(initialFeeSnapshot.companyName);
      if (initialFeeSnapshot.billingDetails) setBillingDetails(initialFeeSnapshot.billingDetails);
      if (initialFeeSnapshot.selectedContactId) setSelectedContactId(initialFeeSnapshot.selectedContactId);
      if (initialFeeSnapshot.sqm) setLivingArea(initialFeeSnapshot.sqm);
      if (initialFeeSnapshot.landscapeSqm) setLandscapeArea(initialFeeSnapshot.landscapeSqm);
      if (initialFeeSnapshot.proposalType) setProposalType(initialFeeSnapshot.proposalType);
      if (initialFeeSnapshot.expLiving !== undefined) setExpLiving(initialFeeSnapshot.expLiving);
      if (initialFeeSnapshot.secLiving !== undefined) setSecLiving(initialFeeSnapshot.secLiving);
      if (initialFeeSnapshot.expLand !== undefined) setExpLand(initialFeeSnapshot.expLand);
      if (initialFeeSnapshot.sigConsult !== undefined) setSigConsult(initialFeeSnapshot.sigConsult);
      if (initialFeeSnapshot.conceptDesign !== undefined) setConceptDesign(initialFeeSnapshot.conceptDesign);
      if (initialFeeSnapshot.schematicDesign !== undefined) setSchematicDesign(initialFeeSnapshot.schematicDesign);
      if (initialFeeSnapshot.finalDesign !== undefined) setFinalDesign(initialFeeSnapshot.finalDesign);
      if (initialFeeSnapshot.archFittings !== undefined) setArchFittings(initialFeeSnapshot.archFittings);
      if (initialFeeSnapshot.siteSupport !== undefined) setSiteSupport(initialFeeSnapshot.siteSupport);
      if (initialFeeSnapshot.siteSupportQty !== undefined) setSiteSupportQty(initialFeeSnapshot.siteSupportQty);
      if (initialFeeSnapshot.commissioning !== undefined) setCommissioning(initialFeeSnapshot.commissioning);
      if (initialFeeSnapshot.commissioningQty !== undefined) setCommissioningQty(initialFeeSnapshot.commissioningQty);
      if (initialFeeSnapshot.sigDepositPercent !== undefined) setSigDepositPercent(initialFeeSnapshot.sigDepositPercent);
      if (initialFeeSnapshot.designIncreasePercent !== undefined) setDesignIncreasePercent(initialFeeSnapshot.designIncreasePercent);
      if (initialFeeSnapshot.productIncreasePercent !== undefined) setProductIncreasePercent(initialFeeSnapshot.productIncreasePercent);
    }
  }, [initialFeeSnapshot]);

  // Pre-fill when projectId prop changes or on mount
  useEffect(() => {
    if (projectId && projects[projectId]) {
      const proj = projects[projectId];
      setSelectedProjKey(projectId);
      setProjectName(proj.name || projectId);
      if (!initialFeeSnapshot?.quoteBy && (proj.pm || proj.projectManager)) {
        setQuoteBy(proj.pm || proj.projectManager);
      }

      // Attempt matching client contact
      if (proj.client && !initialFeeSnapshot?.contactPerson) {
        setContactPerson(proj.client);
        const matchedContact = contactList.find(c => c.name?.toLowerCase() === proj.client.toLowerCase() || c.company?.toLowerCase() === proj.client.toLowerCase());
        if (matchedContact) {
          setSelectedContactId(matchedContact.id);
          if (matchedContact.company) setCompanyName(matchedContact.company);
          if (matchedContact.billingAddress || matchedContact.address) {
            setBillingDetails(matchedContact.billingAddress || matchedContact.address);
          }
        }
      }
    }
  }, [projectId, projects, initialFeeSnapshot]);

  const handleSelectProject = (projKey) => {
    setSelectedProjKey(projKey);
    if (!projKey) return;
    const proj = projects[projKey];
    if (proj) {
      setProjectName(proj.name || projKey);
      if (proj.pm || proj.projectManager) setQuoteBy(proj.pm || proj.projectManager);
      if (proj.client) {
        setContactPerson(proj.client);
        const matchedContact = contactList.find(c => c.name?.toLowerCase() === proj.client.toLowerCase() || c.company?.toLowerCase() === proj.client.toLowerCase());
        if (matchedContact) {
          setSelectedContactId(matchedContact.id);
          if (matchedContact.company) setCompanyName(matchedContact.company);
          if (matchedContact.billingAddress || matchedContact.address) {
            setBillingDetails(matchedContact.billingAddress || matchedContact.address);
          }
        }
      }
    }
  };

  const handleSelectContact = (contactId) => {
    setSelectedContactId(contactId);
    if (!contactId) return;
    const contact = contactList.find(c => String(c.id) === String(contactId));
    if (contact) {
      setContactPerson(contact.name || '');
      if (contact.company) setCompanyName(contact.company);
      if (contact.billingAddress || contact.address) {
        setBillingDetails(contact.billingAddress || contact.address);
      }
    }
  };

  const [proposalType, setProposalType] = useState('Signature');
  const [sigDepositPercent, setSigDepositPercent] = useState(50);
  const [designIncreasePercent, setDesignIncreasePercent] = useState(0);
  const [productIncreasePercent, setProductIncreasePercent] = useState(0);
  const [sigConsultDiscount, setSigConsultDiscount] = useState(50);
  const [sigConsultExtra, setSigConsultExtra] = useState(0);

  const inputModernStyle = {
    background: '#ffffff',
    color: '#0f172a',
    fontWeight: '500',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '0.45rem 0.75rem',
    fontSize: '0.84rem',
    width: '100%',
    boxSizing: 'border-box',
    outline: 'none'
  };

  return (
    <>
      <div style={{ background: '#ffffff', borderRadius: '10px', border: '1px solid #e2e8f0', padding: '18px 20px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
          <div>
            <h3 style={{ margin: 0, color: '#0f172a', fontSize: '15px', fontWeight: 700 }}>Fee Calculator & Milestones</h3>
            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ padding: '2px 8px', borderRadius: '999px', background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#334155', fontWeight: 600, fontSize: '11px' }}>
                Scope & Rates locked to project snapshot
              </span>
              {rateActionMessage && (
                <span style={{ color: '#059669', fontWeight: 600 }}>
                  {rateActionMessage}
                </span>
              )}
            </div>
          </div>

          {projectId && (
            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                onClick={handleResyncRates} 
                disabled={loadingRatesAction}
                className="btn btn-sm btn-ghost" 
                style={{ fontSize: '12px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155' }}
                title="Update this project's rates to match the latest global Settings rates"
              >
                Re-apply Latest Rates
              </button>
              <button 
                onClick={handleRevertRates} 
                disabled={loadingRatesAction}
                className="btn btn-sm btn-ghost" 
                style={{ fontSize: '12px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155' }}
                title="Restore this project's rates back to its initial creation rates"
              >
                Revert to Original Rates
              </button>
            </div>
          )}
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(380px, 1.25fr) minmax(340px, 0.95fr)', gap: '20px', alignItems: 'start' }}>
          
          {/* LEFT COLUMN: Clean Portal Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            
            {/* STEP 1: Fee & Project Linkage Details */}
            <div style={{ background: '#f8fafc', padding: '14px 16px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                <h4 style={{ margin: 0, color: '#0f172a', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>1. Fee & Project Linkage</h4>
              </div>
              
              <div style={{ marginBottom: '0.8rem' }}>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#4b5563', marginBottom: '0.25rem', fontWeight: 600 }}>Design Fee Name / Title</label>
                <input type="text" value={feeName} onChange={e => setFeeName(e.target.value)} placeholder="e.g. Master Design Fee Proposal - Upper Primrose" style={inputModernStyle} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem', marginBottom: '0.8rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#4b5563', marginBottom: '0.25rem', fontWeight: 600 }}>1-to-1 Rep / Project Manager</label>
                  <select value={quoteBy} onChange={e => setQuoteBy(e.target.value)} style={{ ...inputModernStyle, height: '38px' }}>
                    <option value="">Select Project Manager / Rep...</option>
                    {(projectManagers && projectManagers.length > 0 ? projectManagers : defaultPMs).map(pm => (
                      <option key={pm.id || pm.name} value={pm.name}>{pm.name} ({pm.email || '1-to-1'})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#4b5563', marginBottom: '0.25rem', fontWeight: 600 }}>Linked Project</label>
                  <select 
                    value={selectedProjKey} 
                    onChange={e => handleSelectProject(e.target.value)} 
                    style={{ ...inputModernStyle, height: '38px', fontWeight: 700, color: '#1d4ed8' }}
                  >
                    <option value="">Select Project...</option>
                    {projectList.map(p => (
                      <option key={p.key} value={p.key}>{p.name} ({p.client || 'No Client'})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem', marginBottom: '0.8rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#4b5563', marginBottom: '0.25rem', fontWeight: 600 }}>Linked Client Contact</label>
                  <select 
                    value={selectedContactId} 
                    onChange={e => handleSelectContact(e.target.value)} 
                    style={{ ...inputModernStyle, height: '38px' }}
                  >
                    <option value="">Select Client Contact...</option>
                    {contactList.map(c => (
                      <option key={c.id} value={c.id}>{c.name} {c.company ? `(${c.company})` : ''}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#4b5563', marginBottom: '0.25rem', fontWeight: 600 }}>Company Name</label>
                  <input type="text" value={companyName} onChange={e => setCompanyName(e.target.value)} placeholder="Client Company Name..." style={inputModernStyle} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#4b5563', marginBottom: '0.25rem', fontWeight: 600 }}>Billing & Tax Details</label>
                <input type="text" value={billingDetails} onChange={e => setBillingDetails(e.target.value)} placeholder="Billing Address / VAT Reg No..." style={inputModernStyle} />
              </div>
            </div>

            {/* STEP 2: Site Meterage (m²) & Area Splits */}
            <div style={{ background: '#f8fafc', padding: '14px 16px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                <h4 style={{ margin: 0, color: '#0f172a', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>2. Site Meterage (m²) & Area Splits</h4>
              </div>
              
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#4b5563', marginBottom: '0.3rem', fontWeight: 600 }}>Living Area (m²)</label>
                  <input type="number" value={livingArea} onChange={e => setLivingArea(Number(e.target.value))} style={{ ...inputModernStyle, fontSize: '1rem', fontWeight: 'bold', color: '#1d4ed8', borderColor: '#93c5fd' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: '#4b5563', marginBottom: '0.3rem', fontWeight: 600 }}>Landscape Area (m²)</label>
                  <input type="number" value={landscapeArea} onChange={e => setLandscapeArea(Number(e.target.value))} style={{ ...inputModernStyle, fontSize: '1rem', fontWeight: 'bold', color: '#6d28d9', borderColor: '#c4b5fd' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem', marginBottom: '1.25rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', color: '#4b5563', marginBottom: '0.2rem', fontWeight: 600 }}>Proposal Type</label>
                  <select value={proposalType} onChange={e => setProposalType(e.target.value)} style={{ ...inputModernStyle, height: '38px', padding: '0.2rem 0.5rem' }}>
                    <option value="Signature">Signature</option>
                    <option value="Standard">Standard</option>
                    <option value="Custom">Custom</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', color: '#4b5563', marginBottom: '0.2rem', fontWeight: 600 }}>USD Conv. Rate</label>
                  <div style={{ ...inputModernStyle, textAlign: 'center', background: '#f3f4f6', color: '#1d4ed8', height: '38px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>R{(1 / usdConv).toFixed(3)}</div>
                </div>
              </div>

              <h5 style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.6rem', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 700 }}>Living Area Splits (%)</h5>
              
              <div style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', background: '#f9fafb', padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #f3f4f6' }}>
                <span style={{ fontSize: '0.8rem', color: '#1f2937', flex: 1, fontWeight: 600 }}>Experiential Living</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                  <input type="number" min="0" max="100" value={expLiving} onChange={e => setExpLiving(Number(e.target.value))} style={{ width: '55px', padding: '0.2rem 0.4rem', borderRadius: '4px', background: '#ffffff', border: '1.5px solid #0284c7', color: '#0284c7', textAlign: 'center', fontWeight: 'bold' }} />
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0284c7' }}>%</span>
                </div>
                <span style={{ fontSize: '0.75rem', color: '#4b5563', width: '65px', textAlign: 'right', fontWeight: 600 }}>{sqExpLiving.toFixed(0)} m²</span>
              </div>

              <div style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', background: '#f9fafb', padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #f3f4f6' }}>
                <span style={{ fontSize: '0.8rem', color: '#1f2937', flex: 1, fontWeight: 600 }}>Secondary Living</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                  <input type="number" min="0" max="100" value={secLiving} onChange={e => setSecLiving(Number(e.target.value))} style={{ width: '55px', padding: '0.2rem 0.4rem', borderRadius: '4px', background: '#ffffff', border: '1.5px solid #9333ea', color: '#9333ea', textAlign: 'center', fontWeight: 'bold' }} />
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#9333ea' }}>%</span>
                </div>
                <span style={{ fontSize: '0.75rem', color: '#4b5563', width: '65px', textAlign: 'right', fontWeight: 600 }}>{sqSecLiving.toFixed(0)} m²</span>
              </div>

              <div style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem', background: '#f3f4f6', padding: '0.4rem 0.6rem', borderRadius: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: '#6b7280', flex: 1, fontWeight: 500 }}>Non-Experiential Living (Bal.)</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                  <input type="number" value={nonExpLiving} readOnly style={{ width: '55px', padding: '0.2rem 0.4rem', borderRadius: '4px', background: '#e5e7eb', border: '1px solid #d1d5db', color: '#4b5563', textAlign: 'center' }} />
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#6b7280' }}>%</span>
                </div>
                <span style={{ fontSize: '0.75rem', color: '#6b7280', width: '65px', textAlign: 'right' }}>{sqNonExpLiving.toFixed(0)} m²</span>
              </div>

              <h5 style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.6rem', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 700 }}>Landscape Area Splits (%)</h5>
              
              <div style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', background: '#f9fafb', padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #f3f4f6' }}>
                <span style={{ fontSize: '0.8rem', color: '#1f2937', flex: 1, fontWeight: 600 }}>Experiential Landscape</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                  <input type="number" min="0" max="100" value={expLand} onChange={e => setExpLand(Number(e.target.value))} style={{ width: '55px', padding: '0.2rem 0.4rem', borderRadius: '4px', background: '#ffffff', border: '1.5px solid #0284c7', color: '#0284c7', textAlign: 'center', fontWeight: 'bold' }} />
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0284c7' }}>%</span>
                </div>
                <span style={{ fontSize: '0.75rem', color: '#4b5563', width: '65px', textAlign: 'right', fontWeight: 600 }}>{sqExpLand.toFixed(0)} m²</span>
              </div>

              <div style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', background: '#f3f4f6', padding: '0.4rem 0.6rem', borderRadius: '6px' }}>
                <span style={{ fontSize: '0.8rem', color: '#6b7280', flex: 1, fontWeight: 500 }}>Secondary Landscape (Bal.)</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                  <input type="number" value={secLand} readOnly style={{ width: '55px', padding: '0.2rem 0.4rem', borderRadius: '4px', background: '#e5e7eb', border: '1px solid #d1d5db', color: '#4b5563', textAlign: 'center' }} />
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#6b7280' }}>%</span>
                </div>
                <span style={{ fontSize: '0.75rem', color: '#6b7280', width: '65px', textAlign: 'right' }}>{sqSecLand.toFixed(0)} m²</span>
              </div>
            </div>

            {/* STEP 3: Design Options */}
            <div style={{ background: '#f8fafc', padding: '14px 16px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                <h4 style={{ margin: 0, color: '#0f172a', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>3. Design Phases & Supply</h4>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', padding: '0.6rem', background: sigConsult ? '#eff6ff' : '#f9fafb', border: sigConsult ? '1.5px solid #2563eb' : '1px solid #e5e7eb', borderRadius: '8px' }}>
                  <input type="checkbox" checked={sigConsult} onChange={e => handleSigConsultChange(e.target.checked)} />
                  <div style={{ flex: 1 }}>
                    <span style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', color: sigConsult ? '#2563eb' : '#111827' }}>Signature Consult</span>
                    <span style={{ display: 'block', fontSize: '0.72rem', color: '#6b7280' }}>Standalone concept design consult with flat service fee structure.</span>
                  </div>
                </label>
              </div>

              {!sigConsult && (
                <div style={{ marginBottom: '1rem', padding: '0.75rem', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                  <h5 style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.6rem', textTransform: 'uppercase', fontWeight: 700 }}>Standard Design Phases Included</h5>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', cursor: 'pointer', color: '#374151', fontWeight: 500 }}>
                    <input type="checkbox" checked={conceptDesign} onChange={e => { setConceptDesign(e.target.checked); handleStandardToggle(); }} />
                    <span style={{ fontSize: '0.82rem' }}>Concept Lighting Design</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', cursor: 'pointer', color: '#374151', fontWeight: 500 }}>
                    <input type="checkbox" checked={schematicDesign} onChange={e => { setSchematicDesign(e.target.checked); handleStandardToggle(); }} />
                    <span style={{ fontSize: '0.82rem' }}>Schematic Design Development</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', color: '#374151', fontWeight: 500 }}>
                    <input type="checkbox" checked={finalDesign} onChange={e => { setFinalDesign(e.target.checked); handleStandardToggle(); }} />
                    <span style={{ fontSize: '0.82rem' }}>Final Design Deliverables</span>
                  </label>
                </div>
              )}

              {!sigConsult && (
                <div style={{ padding: '0.75rem', background: '#ecfdf5', borderRadius: '8px', border: '1px solid #a7f3d0' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={archFittings} onChange={e => { setArchFittings(e.target.checked); handleStandardToggle(); }} />
                    <div style={{ flex: 1 }}>
                      <span style={{ display: 'block', fontSize: '0.85rem', color: '#047857', fontWeight: 700 }}>Architectural Fittings (15% Supply Incentive)</span>
                      <span style={{ display: 'block', fontSize: '0.72rem', color: '#065f46' }}>Includes architectural fitting budget estimate with combined supply discount.</span>
                    </div>
                  </label>
                </div>
              )}
            </div>

            {/* STEP 4: Extras & Optional Services */}
            <div style={{ background: '#f8fafc', padding: '14px 16px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                <h4 style={{ margin: 0, color: '#0f172a', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>4. On-Site Support & Commissioning</h4>
              </div>

              <div style={{ padding: '0.75rem', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                <h5 style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: '0.6rem', textTransform: 'uppercase', fontWeight: 700 }}>On-Site Support & Commissioning Caps</h5>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.6rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', flex: 1, color: '#374151', fontWeight: 500 }}>
                    <input type="checkbox" checked={siteSupport} onChange={e => setSiteSupport(e.target.checked)} />
                    <span style={{ fontSize: '0.82rem' }}>Site Support Visits</span>
                  </label>
                  {siteSupport && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: '#ffffff', padding: '0.15rem 0.4rem', borderRadius: '4px', border: '1px solid #d1d5db' }}>
                      <span style={{ fontSize: '0.72rem', color: '#6b7280' }}>Qty:</span>
                      <input type="number" min="1" value={siteSupportQty} onChange={e => setSiteSupportQty(Number(e.target.value))} style={{ width: '40px', padding: '0.1rem', borderRadius: '4px', background: 'transparent', border: 'none', color: '#111827', fontSize: '0.8rem', textAlign: 'center', fontWeight: 'bold' }} />
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', flex: 1, color: '#374151', fontWeight: 500 }}>
                    <input type="checkbox" checked={commissioning} onChange={e => setCommissioning(e.target.checked)} />
                    <span style={{ fontSize: '0.82rem' }}>Commissioning Cap</span>
                  </label>
                  {commissioning && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: '#ffffff', padding: '0.15rem 0.4rem', borderRadius: '4px', border: '1px solid #d1d5db' }}>
                      <span style={{ fontSize: '0.72rem', color: '#6b7280' }}>Qty:</span>
                      <input type="number" min="1" value={commissioningQty} onChange={e => setCommissioningQty(Number(e.target.value))} style={{ width: '40px', padding: '0.1rem', borderRadius: '4px', background: 'transparent', border: 'none', color: '#111827', fontSize: '0.8rem', textAlign: 'center', fontWeight: 'bold' }} />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* STEP 5: Rate Modifiers (%) */}
            <div style={{ background: '#f8fafc', padding: '14px 16px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                <h4 style={{ margin: 0, color: '#0f172a', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>5. Rate Modifiers (%)</h4>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.8rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', color: '#4b5563', marginBottom: '0.3rem', textAlign: 'center', fontWeight: 600 }}>Sig Deposit %</label>
                  <input type="number" value={sigDepositPercent} onChange={e => setSigDepositPercent(Number(e.target.value))} style={{ ...inputModernStyle, textAlign: 'center', padding: '0.4rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', color: '#4b5563', marginBottom: '0.3rem', textAlign: 'center', fontWeight: 600 }}>Design Inc. %</label>
                  <input type="number" value={designIncreasePercent} onChange={e => setDesignIncreasePercent(Number(e.target.value))} style={{ ...inputModernStyle, textAlign: 'center', padding: '0.4rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', color: '#4b5563', marginBottom: '0.3rem', textAlign: 'center', fontWeight: 600 }}>Product Inc. %</label>
                  <input type="number" value={productIncreasePercent} onChange={e => setProductIncreasePercent(Number(e.target.value))} style={{ ...inputModernStyle, textAlign: 'center', padding: '0.4rem' }} />
                </div>
              </div>
            </div>
          </div>


          {/* RIGHT COLUMN: Proposal Summary & Milestones */}
          <div style={{ 
            position: 'sticky', 
            top: '1.5rem', 
            background: '#ffffff', 
            padding: '20px 22px', 
            borderRadius: '10px', 
            border: '1px solid #e2e8f0', 
            boxShadow: '0 4px 14px rgba(15, 23, 42, 0.06)',
            display: 'flex', 
            flexDirection: 'column'
          }}>
            <h4 style={{ margin: '0 0 14px 0', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px', fontSize: '14px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Proposal Summary & Milestones</h4>
            
            {sigConsult
              ? <OutputRow label="Signature Consult (Concept Value)" value={ConceptCost} color="#111827" />
              : <>
                  <OutputRow label="Concept Lighting Design" value={ConceptCost} color="#111827" />
                  {schematicDesign && <OutputRow label="Schematic Design" value={SchematicCost} color="#111827" />}
                  {finalDesign && <OutputRow label="Final Design" value={FinalCost} color="#111827" />}
                </>
            }

            <div style={{ margin: '1rem 0', borderBottom: '1px dashed #d1d5db' }} />

            <OutputRow label="Design Total" value={rawDesignSubtotal} isHeader color="#111827" />

            {unifiedDiscountValue > 0 && !sigConsult && (
              <OutputRow label="Combined Supply Discount" value={unifiedDiscountValue} isNegative color="#dc2626" smallLabel="Applied to design phases & fittings only" />
            )}

            <div style={{ margin: '1rem 0', borderBottom: '2px solid #059669' }} />

            <OutputRow label="Total For Design" value={designNet} isTotal color="#059669" />

            <div style={{ marginTop: '1rem', padding: '0.75rem 1rem', background: '#eff6ff', borderRadius: '8px', border: '1px dashed #2563eb' }}>
              <OutputRow label="Deposit Required" value={depositValue} color="#1d4ed8" smallLabel="Equivalent to Concept Lighting base value" />
            </div>

            {!sigConsult && archSubtotalRaw > 0 && (
              <div style={{ marginTop: '1.5rem' }}>
                <span style={{ display: 'block', fontSize: '0.85rem', color: '#4b5563', marginBottom: '0.5rem', fontWeight: 700 }}>Architectural Fittings Estimate</span>
                <OutputRow label="Total Fittings Budget" value={archSubtotalRaw} isHeader color="#111827" />
              </div>
            )}

            {(siteSupportCost > 0 || commissioningCost > 0) && (
              <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px dashed #d1d5db' }}>
                <span style={{ display: 'block', fontSize: '0.82rem', color: '#4b5563', marginBottom: '0.5rem', fontWeight: 700 }}>Optional On-Site & Commissioning Services</span>
                {siteSupportCost > 0 && (
                  <OutputRow 
                    label={`Site Support (${siteSupportQty} visit${siteSupportQty > 1 ? 's' : ''})`} 
                    value={siteSupportCost} 
                    color="#374151" 
                    smallLabel={sigConsult ? `Flat ZAR rate: ${formatZAR(sigSiteFlat)} / visit` : `Calculated based on design subtotal multiplier (${(siteSupportMult * 100).toFixed(2)}%)`} 
                  />
                )}
                {commissioningCost > 0 && (
                  <OutputRow 
                    label={`Commissioning Cap (${commissioningQty} session${commissioningQty > 1 ? 's' : ''})`} 
                    value={commissioningCost} 
                    color="#374151" 
                    smallLabel={sigConsult ? `Flat ZAR rate: ${formatZAR(sigCommFlat)} / session` : `Calculated based on design subtotal multiplier (${(commissioningMult * 100).toFixed(2)}%)`} 
                  />
                )}
              </div>
            )}

            <div style={{ marginTop: '1.5rem', background: '#111827', color: '#ffffff', padding: '1.25rem', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 800, color: '#ffffff', fontSize: '0.95rem' }}>GRAND TOTAL</span>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontWeight: 900, color: '#ffffff', fontSize: '1.3rem', display: 'block' }}>{formatZAR(absoluteProjectBudget)}</span>
                <span style={{ color: '#9ca3af', fontSize: '0.8rem', fontWeight: 600 }}>{formatUSD(absoluteProjectBudget)} USD</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                className="btn btn-primary"
                style={{ width: '100%', padding: '10px 14px', fontSize: '13px', fontWeight: 700, borderRadius: '8px', background: '#0f172a', border: 'none', color: '#ffffff', cursor: 'pointer' }}
                onClick={handlePreview}
                disabled={loadingPreview}
              >
                {loadingPreview ? 'Loading Template Preview...' : '📄 Preview Template & Review'}
              </button>
              <button
                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', background: '#ecfdf5', border: '1.5px solid #059669', color: '#059669', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 700 }}
                disabled={isSavingVault}
                onClick={async () => {
                  setIsSavingVault(true);
                  if (updateFee) {
                    updateFee({
                      feeName,
                      quoteBy,
                      projectKey: selectedProjKey,
                      projectName,
                      selectedContactId,
                      contactPerson,
                      companyName,
                      billingDetails,
                      proposalType,
                      livingArea,
                      landscapeArea,
                      expLiving,
                      secLiving,
                      nonExpLiving,
                      expLand,
                      secLand,
                      sigConsult,
                      conceptDesign,
                      schematicDesign,
                      finalDesign,
                      archFittings,
                      siteSupport,
                      siteSupportQty,
                      commissioning,
                      commissioningQty,
                      sigDepositPercent,
                      designIncreasePercent,
                      productIncreasePercent,
                      feeValue: absoluteProjectBudget,
                      deposit: depositValue,
                      fittings: archSubtotalRaw
                    });
                  }
                  // Trigger Drive vault save & revision creation (skipped for Lead drafts until conversion)
                  if (!isLeadDraft) {
                  try {
                    const tokens = buildTokens({
                      feeName, projectName, companyName, contactPerson, proposalType, quoteBy,
                      sigConsult, conceptDesign, schematicDesign, finalDesign,
                      archFittings, siteSupport, commissioning,
                      livingArea, landscapeArea,
                      sqExpLiving, sqSecLiving, sqNonExpLiving, sqExpLand, sqSecLand,
                      ConceptCost, SchematicCost, FinalCost,
                      rawDesignSubtotal, unifiedDiscountValue, designNet,
                      depositValue, archSubtotalRaw, siteSupportCost, commissioningCost,
                      absoluteProjectBudget, usdConv,
                    });
                    const res = await fetch(`${API_BASE}/admin/generate/DESIGN_FEE_PROPOSAL?is_save_action=true`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(tokens)
                    });
                    if (res.ok) {
                      alert(`🚀 Design Fee Proposal saved successfully to Google Drive!\n\nFolder Path: ${companyName || contactPerson || 'Client'} > ${projectName || 'Project'} > Designs > 04 - Proposals & Contracts`);
                    } else {
                      const errData = await res.json().catch(() => ({}));
                      alert(`Notice: Saved project financials locally, but Drive Vault notice: ${errData.detail || res.statusText}`);
                    }
                  } catch (err) {
                    console.warn('Drive Vault Save preparation warning:', err);
                    alert(`Project financials synced locally! Vault note: ${err.message}`);
                  }
                  } // end !isLeadDraft
                  setIsSavingVault(false);
                }}
              >
                {isSavingVault ? '⏳ Saving & Archiving to Drive...' : '💾 Save & Sync Project Financials'}
              </button>
            </div>
          </div>

        </div>
      </div>
      
      {/* Internal Template Studio Preview & Review Modal */}
      <PreviewModal
        isOpen={previewOpen}
        docType={previewDocType}
        onChangeDocType={(dt) => {
          setPreviewDocType(dt);
          setPreviewPage(1);
          loadTemplatePreview(dt, previewViewMode, 1);
        }}
        viewMode={previewViewMode}
        onChangeViewMode={(m) => {
          setPreviewViewMode(m);
          loadTemplatePreview(previewDocType, m, previewPage);
        }}
        html={previewHtml}
        pdfUrl={previewPdfUrl}
        page={previewPage}
        onChangePage={(p) => {
          setPreviewPage(p);
          loadTemplatePreview(previewDocType, previewViewMode, p);
        }}
        loading={loadingPreview}
        onRefresh={() => loadTemplatePreview(previewDocType, previewViewMode, previewPage)}
        onDownloadPdf={handleDownloadPreviewPdf}
        onSaveToDrive={handleSavePreviewToDrive}
        savingDrive={isSavingVault}
        feeRef={initialFeeSnapshot?.fee_ref || initialFeeSnapshot?.id}
        reviewNote={reviewNote}
        onChangeReviewNote={setReviewNote}
        onSubmitReview={handleSubmitReview}
        reviewSaving={reviewSaving}
        reviewMsg={reviewMsg}
        onClose={() => {
          if (previewPdfUrl) URL.revokeObjectURL(previewPdfUrl);
          setPreviewPdfUrl('');
          setPreviewOpen(false);
        }}
      />
    </>
  );
}

export default DesignFeeBuilder;
