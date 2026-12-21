import React from 'react';
import { BookOpen, CheckSquare, ClipboardList, DollarSign, Download, FileSpreadsheet, FileText, Layers, Printer, RefreshCw, Square, TrendingUp, Zap } from 'lucide-react';
import ClientVariationDocument from './ClientVariationDocument';
import { formatNum2 } from '../../utils/currency';

export default function OrderDocsTab({
  activeDocType, activeOrderItems, checkedDocTypes, clientCompany, currentOrderObj, docViewMode, erpCreditedItems, exportingXlsx, handleDownloadExcelFile, handleExportXlsxTemplate, liveHtmlPreview, livePreviewUrl, loadingLivePreview, orderDiscount, orderVatPercent, previewPage, selectedDocType, selectedOrderId, setCheckedDocTypes, setDocViewMode, setIsTechPackModalOpen, setPreviewPage, setSelectedDocType, setWorkspaceSubTab, triggerLivePreviewCompile,
}) {
  const totalRetailGross = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0)), 0);
  const totalCreditedRetail = (erpCreditedItems || []).reduce((s, item) => s + Math.abs(Number(item.totalRetail || 0)), 0);
  const totalRetail = Math.max(0, totalRetailGross - totalCreditedRetail);
  const discountedRetail = Math.max(0, totalRetail * (1 - (Number(orderDiscount) || 0) / 100));
  const effectiveVatPercent = orderVatPercent !== null && orderVatPercent !== undefined ? Number(orderVatPercent) : 15;
  const vatAmount = discountedRetail * (effectiveVatPercent / 100);
  const finalTotalInclVat = discountedRetail + vatAmount;

  const docCategories = [
    {
      category: 'Commercial & Invoicing',
      badge: 'Client Facing',
      docs: [
        { id: 'quote', name: 'Quotation (Summarized)', icon: <FileText size={14} /> },
        { id: 'deposit_invoice', name: 'Deposit Invoice (70%)', icon: <DollarSign size={14} /> },
        { id: 'balance_invoice', name: 'Balance Invoice', icon: <DollarSign size={14} /> },
        { id: 'tax_invoice', name: 'Tax Invoice (Full)', icon: <DollarSign size={14} /> },
        { id: 'statement', name: 'Progress Statement', icon: <TrendingUp size={14} /> }
      ]
    },
    {
      category: 'Site Execution & Specs',
      badge: 'Contractor Safe',
      docs: [
        { id: 'schedule', name: 'Lighting Schedule', icon: <ClipboardList size={14} /> },
        { id: 'boq_doc', name: 'Detailed BOQ Breakdown', icon: <Layers size={14} /> },
        { id: 'technical_pack', name: 'Technical Pack Studio', icon: <BookOpen size={14} /> }
      ]
    },
    {
      category: 'Audit & Variations',
      badge: 'Internal',
      docs: [
        { id: 'revision_audit', name: 'Client Variation / Revision Audit', icon: <FileText size={14} /> }
      ]
    }
  ];

  const allDocIds = ['quote', 'deposit_invoice', 'balance_invoice', 'tax_invoice', 'statement', 'schedule', 'boq_doc', 'technical_pack'];

  const getDocTitle = (id) => {
    for (const cat of docCategories) {
      const found = cat.docs.find(d => d.id === id);
      if (found) return found.name;
    }
    return (id || '').toUpperCase();
  };

  return (
    <div className="animation-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
      {/* 1. TOP PUBLISHING STUDIO COMMAND BAR */}
      <div className="card no-print" style={{
        background: 'var(--bg-primary)',
        border: '1px solid var(--border)',
        borderRadius: '10px',
        padding: '14px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
      }}>
        {/* Left: Active doc title & order metadata */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '8px',
            background: 'rgba(23, 100, 230, 0.12)',
            color: '#1764e6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <FileText size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {getDocTitle(selectedDocType)}
              </h3>
              <span style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '2px 8px',
                borderRadius: '12px',
                background: 'var(--bg-secondary)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border)'
              }}>
                {selectedOrderId}
              </span>
            </div>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              {clientCompany || 'Client'} • {activeOrderItems.length} active fittings • R {formatNum2(finalTotalInclVat)} Incl VAT
            </span>
          </div>
        </div>

        {/* Middle: Instant Template Studio View vs Paginated PDF */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          background: 'var(--bg-secondary)',
          padding: '3px',
          borderRadius: '8px',
          border: '1px solid var(--border)'
        }}>
          <button
            type="button"
            className="btn btn-xs"
            style={{
              background: docViewMode !== 'pdf' ? 'var(--bg-primary)' : 'transparent',
              color: docViewMode !== 'pdf' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: docViewMode !== 'pdf' ? 700 : 500,
              border: docViewMode !== 'pdf' ? '1px solid var(--border)' : 'none',
              borderRadius: '6px',
              padding: '6px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              boxShadow: docViewMode !== 'pdf' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
            }}
            onClick={() => setDocViewMode('html')}
          >
            <Zap size={13} color="#2563eb" /> Instant Preview
          </button>
          <button
            type="button"
            className="btn btn-xs"
            style={{
              background: docViewMode === 'pdf' ? 'var(--bg-primary)' : 'transparent',
              color: docViewMode === 'pdf' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: docViewMode === 'pdf' ? 700 : 500,
              border: docViewMode === 'pdf' ? '1px solid var(--border)' : 'none',
              borderRadius: '6px',
              padding: '6px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              boxShadow: docViewMode === 'pdf' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
            }}
            onClick={() => setDocViewMode('pdf')}
          >
            <Printer size={13} /> Paginated PDF
          </button>
        </div>

        {/* Right: Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
            onClick={handleDownloadExcelFile}
            disabled={exportingXlsx}
            title="Download Excel (.xlsx)"
          >
            <FileSpreadsheet size={14} color="#107c41" /> Export Excel (.xlsx)
          </button>
          <button
            type="button"
            className="btn btn-sm btn-success"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12.5px',
              fontWeight: 700,
              background: 'linear-gradient(135deg, #1f9a55 0%, #156b3b 100%)',
              color: '#ffffff',
              border: 'none',
              boxShadow: '0 2px 6px rgba(21, 107, 59, 0.25)'
            }}
            onClick={handleExportXlsxTemplate}
            disabled={exportingXlsx || checkedDocTypes.length === 0}
          >
            <Download size={14} />
            {exportingXlsx
              ? 'Generating PDF...'
              : checkedDocTypes.length > 1
              ? `Download Batch (${checkedDocTypes.length}) PDFs 📄`
              : `Download ${getDocTitle(activeDocType).split(' ')[0]} PDF`}
          </button>
        </div>
      </div>

      {/* 2. CATEGORIZED DOCUMENT SELECTOR & BATCH CHECKLIST */}
      <div className="card no-print" style={{
        background: 'var(--bg-primary)',
        border: '1px solid var(--border)',
        borderRadius: '10px',
        padding: '14px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
              Document Catalog &amp; Multi-Document Publisher
            </span>
            <span style={{
              fontSize: '11px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: '10px',
              background: checkedDocTypes.length > 0 ? 'rgba(16, 185, 129, 0.12)' : 'var(--bg-secondary)',
              color: checkedDocTypes.length > 0 ? '#10b981' : 'var(--text-secondary)'
            }}>
              {checkedDocTypes.length} Selected for Batch Export
            </span>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-xs"
            style={{ fontSize: '11px', color: 'var(--text-info)', padding: '2px 8px' }}
            onClick={() => {
              if (checkedDocTypes.length === allDocIds.length) {
                setCheckedDocTypes(['quote']);
              } else {
                setCheckedDocTypes(allDocIds);
              }
            }}
          >
            {checkedDocTypes.length === allDocIds.length ? 'Reset Batch to Quotation' : 'Select All Documents'}
          </button>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: '14px'
        }}>
          {docCategories.map((cat) => (
            <div
              key={cat.category}
              style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                padding: '10px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '4px', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  {cat.category}
                </span>
                <span style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-secondary)', background: 'var(--bg-primary)', padding: '1px 6px', borderRadius: '4px' }}>
                  {cat.badge}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                {cat.docs.map(doc => {
                  const isSelected = selectedDocType === doc.id;
                  const isChecked = checkedDocTypes.includes(doc.id);
                  return (
                    <div
                      key={doc.id}
                      onClick={() => setSelectedDocType(doc.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '6px 10px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        background: isSelected ? 'rgba(59, 130, 246, 0.12)' : 'var(--bg-primary)',
                        border: '1px solid',
                        borderColor: isSelected ? 'var(--border-info, #3b82f6)' : 'var(--border)',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                        <span style={{ color: isSelected ? 'var(--color-primary, #3b82f6)' : 'var(--text-secondary)' }}>
                          {doc.icon}
                        </span>
                        <span style={{ fontSize: '12px', fontWeight: isSelected ? 700 : 500, color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                          {doc.name}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isChecked) {
                            setCheckedDocTypes(prev => prev.filter(id => id !== doc.id));
                          } else {
                            setCheckedDocTypes(prev => [...prev, doc.id]);
                          }
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          padding: '2px',
                          display: 'flex',
                          alignItems: 'center',
                          cursor: 'pointer',
                          color: isChecked ? '#10b981' : 'var(--text-secondary)',
                          opacity: isChecked ? 1 : 0.6
                        }}
                        title={isChecked ? "Included in Batch PDF export" : "Click to include in Batch PDF export"}
                      >
                        {isChecked ? <CheckSquare size={15} /> : <Square size={15} />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. TEMPLATE STUDIO DOCUMENT VIEWER */}
      {selectedDocType === 'revision_audit' ? (
        <ClientVariationDocument
          poNumber={selectedOrderId}
          order={currentOrderObj}
          onBackToWorkspace={() => setWorkspaceSubTab('boq')}
        />
      ) : selectedDocType === 'technical_pack' ? (
        <div style={{
          background: 'var(--bg-primary)',
          color: 'var(--text-primary)',
          padding: '48px 32px',
          borderRadius: '10px',
          border: '1px solid var(--border)',
          boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
          maxWidth: '880px',
          margin: '0 auto',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '42px', marginBottom: '12px' }}>📘</div>
          <h3 style={{ margin: '0 0 8px 0', fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
            One to One Architectural Technical Pack Studio
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px', maxWidth: '580px', margin: '0 auto 24px auto', lineHeight: 1.6 }}>
            Compile high-resolution, standardized PDF Technical Packs containing complete photometric specs, wiring diagrams, cutouts, and installation guidelines for <strong>{selectedOrderId}</strong> ({activeOrderItems.length} active fittings).
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
            <button
              className="btn btn-primary"
              onClick={() => setIsTechPackModalOpen(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 26px', fontSize: '13.5px', fontWeight: 700 }}
            >
              <BookOpen size={16} /> Launch Technical Pack Studio
            </button>
          </div>
        </div>
      ) : (
        <div id="print-document-canvas-container" style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          alignItems: 'center',
          overflowX: 'auto',
          padding: '20px 12px 40px 12px',
          background: 'var(--bg-secondary)',
          borderRadius: '10px',
          border: '1px solid var(--border)'
        }}>
          {loadingLivePreview ? (
            <div style={{
              width: '100%',
              maxWidth: '960px',
              height: '560px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--bg-primary)',
              border: '1px dashed var(--border)',
              borderRadius: '8px',
              color: 'var(--text-secondary)',
            }}>
              <div style={{
                width: '36px',
                height: '36px',
                border: '3px solid rgba(59,130,246,0.15)',
                borderTopColor: '#2563eb',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
                marginBottom: '14px'
              }} />
              <span style={{ fontSize: '14px', fontWeight: 600 }}>
                {docViewMode === 'pdf' ? 'Compiling Paginated PDF...' : 'Loading Template Preview...'}
              </span>
            </div>
          ) : docViewMode === 'pdf' ? (
            livePreviewUrl ? (
              <div className="no-print" style={{ width: '100%', maxWidth: '960px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '15px',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border)',
                  borderRadius: '20px',
                  padding: '6px 16px',
                }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    disabled={previewPage <= 1}
                    onClick={() => setPreviewPage(p => Math.max(1, p - 1))}
                    style={{ fontSize: '14px', padding: '0 8px', minWidth: '32px' }}
                  >
                    ◀
                  </button>
                  <span style={{ fontSize: '13px', fontWeight: 600, minWidth: '90px', textAlign: 'center' }}>
                    Page {previewPage}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => setPreviewPage(p => p + 1)}
                    style={{ fontSize: '14px', padding: '0 8px', minWidth: '32px' }}
                  >
                    ▶
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => triggerLivePreviewCompile(selectedDocType, previewPage, 'pdf')}
                    style={{ fontSize: '12px', padding: '0 8px', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-info)' }}
                  >
                    <RefreshCw size={12} /> Refresh
                  </button>
                </div>
                <iframe
                  src={`${livePreviewUrl}#page=${previewPage}&toolbar=0&navpanes=0`}
                  style={{
                    width: '100%',
                    height: '1000px',
                    border: 'none',
                    borderRadius: '8px',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
                    background: 'white'
                  }}
                  title="Paginated PDF Preview"
                />
              </div>
            ) : (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                Click Refresh to compile PDF.
              </div>
            )
          ) : liveHtmlPreview ? (
            <div style={{ width: '100%', maxWidth: '960px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                <span>Live Template Studio Preview (exact layout &amp; data; click Download PDF for paginated file)</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => triggerLivePreviewCompile(selectedDocType, 1, 'html')}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                >
                  <RefreshCw size={12} /> Refresh
                </button>
              </div>
              <iframe
                title="Instant Template Studio Preview"
                srcDoc={liveHtmlPreview}
                style={{
                  width: '100%',
                  minHeight: '920px',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  background: '#ffffff',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.12)',
                }}
              />
            </div>
          ) : (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
              Select a document above to preview.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
