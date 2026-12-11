import React from 'react';
import { BookOpen, CheckSquare, ClipboardList, DollarSign, Download, FileSpreadsheet, FileText, Layers, Printer, RefreshCw, Square, TrendingUp } from 'lucide-react';
import ClientVariationDocument from './ClientVariationDocument';
import { formatNum2 } from '../../utils/currency';

export default function OrderDocsTab({
  activeDocType, activeOrderItems, billingDetails, checkedDocTypes, clientCompany, clientContact, clientEmail, clientPhone, contractor, contractorPhone, currentOrderObj, customTerms, deliveryAddress, docViewMode, electrician, electricianPhone, erpCreditedItems, exportingXlsx, handleDownloadExcelFile, handleExportXlsxTemplate, interiorDesigner, interiorDesignerPhone, livePreviewUrl, loadingLivePreview, oneOneRep, orderDate, orderDepositPercent, orderDiscount, orderPaidAmount, orderPayments, orderVatPercent, pmName, previewPage, projectFullName, projectSize, projectTier, selectedDocType, selectedOrderId, setCheckedDocTypes, setDocViewMode, setIsTechPackModalOpen, setPreviewPage, setSelectedDocType, setWorkspaceSubTab, size, triggerLivePreviewCompile,
}) {
              const totalCost = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitCost || item.unit_cost) || 0)), 0);
              const totalRetailGross = activeOrderItems.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitRetail || item.unit_retail) || 0)), 0);
              const totalCreditedRetail = (erpCreditedItems || []).reduce((s, item) => s + Math.abs(Number(item.totalRetail || 0)), 0);
              const totalRetail = Math.max(0, totalRetailGross - totalCreditedRetail);
              const discountedRetail = Math.max(0, totalRetail * (1 - (Number(orderDiscount) || 0) / 100));
              const effectiveVatPercent = orderVatPercent !== null && orderVatPercent !== undefined ? Number(orderVatPercent) : 15;
              const vatAmount = discountedRetail * (effectiveVatPercent / 100);
              const finalTotalInclVat = discountedRetail + vatAmount;
              const balanceOutstanding = Math.max(0, finalTotalInclVat - Number(orderPaidAmount));

              const groupedItems = {};
              activeOrderItems.forEach(item => {
                const areaName = item.area || 'General Spaces';
                if (!groupedItems[areaName]) groupedItems[areaName] = [];
                groupedItems[areaName].push(item);
              });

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

                    {/* Middle: Canvas View vs Compiled PDF View toggle */}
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
                          background: docViewMode === 'sheet' ? 'var(--bg-primary)' : 'transparent',
                          color: docViewMode === 'sheet' ? 'var(--text-primary)' : 'var(--text-secondary)',
                          fontWeight: docViewMode === 'sheet' ? 700 : 500,
                          border: docViewMode === 'sheet' ? '1px solid var(--border)' : 'none',
                          borderRadius: '6px',
                          padding: '6px 14px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                          boxShadow: docViewMode === 'sheet' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                        }}
                        onClick={() => setDocViewMode('sheet')}
                      >
                        <FileText size={13} /> Presentation Sheet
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
                        onClick={() => {
                          setDocViewMode('pdf');
                          if (!livePreviewUrl) {
                            triggerLivePreviewCompile(selectedDocType, previewPage);
                          }
                        }}
                      >
                        <Printer size={13} /> PDF Template File
                      </button>
                    </div>

                    {/* Right: Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
                        onClick={() => window.print()}
                        title="Print Presentation Canvas"
                      >
                        <Printer size={14} /> Print Preview
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
                        onClick={handleDownloadExcelFile}
                        disabled={exportingXlsx}
                        title="Download Master Excel Spreadsheet (.xlsx)"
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
                          ? 'Compiling PDF Batch...'
                          : checkedDocTypes.length > 1
                          ? `Download Batch (${checkedDocTypes.length}) PDFs 📄`
                          : 'Download Official PDF 📄'}
                      </button>
                    </div>
                  </div>

                  {/* 2. HORIZONTAL CATEGORIZED DOCUMENT SHELF */}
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
                          Document Catalog & Multi-Document Publisher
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
                        {checkedDocTypes.length === allDocIds.length ? 'Reset Batch to Quotation' : 'Select All 9 Documents'}
                      </button>
                    </div>

                    {/* Three Category Blocks */}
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

                                  {/* Batch Export Checkbox Button */}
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

                  {/* 3. DOCUMENT PRESENTATION ARTBOARD / VIEWER */}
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
                      padding: '24px 12px 48px 12px',
                      background: 'var(--bg-secondary)',
                      borderRadius: '10px',
                      border: '1px solid var(--border)'
                    }}>
                      {/* IF IN PDF MODE: SHOW PDF IFRAME */}
                      {docViewMode === 'pdf' && (
                        loadingLivePreview ? (
                          <div style={{
                            width: '100%',
                            maxWidth: '880px',
                            height: '600px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: 'var(--bg-primary)',
                            border: '1px dashed var(--border)',
                            borderRadius: '8px',
                            color: 'var(--text-secondary)',
                            marginBottom: '20px'
                          }}>
                            <div style={{
                              width: '40px',
                              height: '40px',
                              border: '3px solid rgba(255,255,255,0.1)',
                              borderTopColor: 'var(--primary, #1764e6)',
                              borderRadius: '50%',
                              animation: 'spin 1s linear infinite',
                              marginBottom: '16px'
                            }}></div>
                            <span style={{ fontSize: '14px', fontWeight: 600 }}>Compiling Document Preview...</span>
                            <span style={{ fontSize: '11px', opacity: 0.7, marginTop: '4px' }}>Generating from Master Excel template</span>
                          </div>
                        ) : livePreviewUrl ? (
                          <div className="no-print" style={{ width: '100%', maxWidth: '880px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '15px',
                              background: 'var(--bg-primary)',
                              border: '1px solid var(--border)',
                              borderRadius: '20px',
                              padding: '6px 16px',
                              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                            }}>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs"
                                disabled={previewPage <= 1}
                                onClick={() => setPreviewPage(p => Math.max(1, p - 1))}
                                style={{ fontSize: '14px', padding: '0 8px', minWidth: '32px', color: 'var(--text-primary)' }}
                              >
                                ◀
                              </button>
                              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', minWidth: '90px', textAlign: 'center' }}>
                                Page {previewPage}
                              </span>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs"
                                onClick={() => setPreviewPage(p => p + 1)}
                                style={{ fontSize: '14px', padding: '0 8px', minWidth: '32px', color: 'var(--text-primary)' }}
                              >
                                ▶
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs"
                                onClick={() => triggerLivePreviewCompile(selectedDocType, previewPage)}
                                style={{ fontSize: '12px', padding: '0 8px', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-info)' }}
                                title="Refresh Preview"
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
                              title="Live Document Preview"
                            />
                          </div>
                        ) : (
                          <div style={{
                            width: '100%',
                            maxWidth: '880px',
                            padding: '40px',
                            background: 'var(--bg-primary)',
                            border: '1px dashed var(--border)',
                            borderRadius: '8px',
                            textAlign: 'center',
                            marginBottom: '20px'
                          }}>
                            <Printer size={32} style={{ color: 'var(--text-secondary)', marginBottom: '12px' }} />
                            <h4 style={{ margin: '0 0 6px 0', fontSize: '15px', fontWeight: 700 }}>Compile Official PDF File</h4>
                            <p style={{ margin: '0 0 16px 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                              Click below to render the official binary PDF template from Cloud Run.
                            </p>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => triggerLivePreviewCompile(selectedDocType, previewPage)}
                            >
                              Compile PDF Preview
                            </button>
                          </div>
                        )
                      )}

                      {/* THE PRISTINE PRESENTATION ARTBOARD SHEET */}
                      <div 
                        id="print-document-canvas" 
                        className={docViewMode === 'pdf' ? "print-only-canvas" : ""}
                        style={{ 
                          width: '100%', 
                          maxWidth: '880px', 
                          background: '#ffffff', 
                          color: '#1e293b', 
                          padding: '48px 54px', 
                          borderRadius: '8px', 
                          boxShadow: '0 14px 44px rgba(0,0,0,0.14), 0 3px 8px rgba(0,0,0,0.06)',
                          fontFamily: 'system-ui, -apple-system, sans-serif'
                        }}
                      >
{/* Dynamic Document Header Letterhead */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2.5px solid #0f172a', paddingBottom: '20px', marginBottom: '24px' }}>
                          <div>
                            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: '#0f172a', letterSpacing: '0.5px' }}>
                              ONE TO ONE LIGHTING DESIGN
                            </h2>
                            <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '2px' }}>
                              Ecosystem Portal Output Engine • Premium Architectural Fixtures
                            </span>
                            <span style={{ fontSize: '10.5px', color: '#64748b', display: 'block' }}>
                              VAT Reg No: 4590312965 • Reg No: 2022/863083/07
                            </span>
                          </div>

                          <div style={{ textAlign: 'right' }}>
                            <span style={{ 
                              fontSize: '11px', 
                              textTransform: 'uppercase', 
                              letterSpacing: '1px', 
                              background: '#f1f5f9', 
                              color: '#0f172a', 
                              padding: '4px 10px', 
                              borderRadius: '4px', 
                              fontWeight: 700 
                            }}>
                              {activeDocType === 'quote' && 'BOQ Client Quotation'}
                              {activeDocType === 'deposit_invoice' && 'Deposit Invoice'}
                              {activeDocType === 'balance_invoice' && 'Balance Invoice'}
                              {activeDocType === 'tax_invoice' && 'Tax Invoice (Full)'}
                              {activeDocType === 'invoice' && 'Tax Invoice'}
                              {activeDocType === 'schedule' && 'Lighting Schedule'}
                              {activeDocType === 'delivery' && 'Warehouse Delivery Note'}
                              {activeDocType === 'statement' && 'Quotation Progress Statement'}
                            </span>
                            <h3 style={{ margin: '8px 0 0 0', fontSize: '18px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                              {selectedOrderId}
                            </h3>
                            <span style={{ fontSize: '11px', color: '#64748b', display: 'block' }}>Date: {orderDate}</span>
                            <span style={{ fontSize: '10px', color: '#64748b', display: 'block', fontStyle: 'italic' }}>Rep: {oneOneRep} | PM: {pmName}</span>
                          </div>
                        </div>

                        {/* RECIPIENT & CLIENT DETAILS METADATA BLOCK */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', fontSize: '11px', color: '#334155', marginBottom: '24px', background: '#f8fafc', padding: '16px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                          <div>
                            <span style={{ fontSize: '8.5px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block', marginBottom: '4px' }}>Client & Customer Details</span>
                            <strong style={{ fontSize: '12px', color: '#0f172a', display: 'block' }}>{clientCompany || 'Private Client'}</strong>
                            <span style={{ display: 'block', fontWeight: 500 }}>Attn: {clientContact || 'Erin Jones'}</span>
                            <span style={{ display: 'block' }}>Phone: {clientPhone || '—'}</span>
                            <span style={{ display: 'block' }}>Email: {clientEmail || '—'}</span>

                            <span style={{ fontSize: '8.5px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block', marginTop: '10px', marginBottom: '4px' }}>Project Vitals</span>
                            <strong style={{ fontSize: '12px', color: '#0f172a', display: 'block' }}>{projectFullName || 'Upper Primrose'}</strong>
                            <span style={{ display: 'block' }}>Tier: {projectTier || 'Signature'} | Size: {projectSize || '—'}</span>
                            <span style={{ display: 'block', fontSize: '10px', marginTop: '4px', fontStyle: 'italic' }}>
                              Electrician: {electrician} ({electricianPhone})
                            </span>
                            <span style={{ display: 'block', fontSize: '10px', fontStyle: 'italic' }}>
                              Contractor: {contractor} ({contractorPhone})
                            </span>
                            <span style={{ display: 'block', fontSize: '10px', fontStyle: 'italic' }}>
                              Designer: {interiorDesigner} ({interiorDesignerPhone})
                            </span>
                          </div>
                          
                          <div>
                            <span style={{ fontSize: '8.5px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block', marginBottom: '4px' }}>Delivery Address</span>
                            <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.4', background: 'white', padding: '8px', borderRadius: '4px', border: '1px solid #e2e8f0', minHeight: '50px' }}>
                              {deliveryAddress || '7 Ravenscraig Road, Woodstock, Cape Town, 7941'}
                            </div>

                            <span style={{ fontSize: '8.5px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block', marginTop: '10px', marginBottom: '4px' }}>Billing Details & Terms</span>
                            <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.4', background: 'white', padding: '8px', borderRadius: '4px', border: '1px solid #e2e8f0', minHeight: '70px', fontFamily: 'monospace', fontSize: '10px' }}>
                              {billingDetails || 'Standard Billing Details'}
                            </div>
                          </div>
                        </div>

                        {/* RENDER DYNAMIC TABLES BASED ON SELECTED DOCUMENT TYPE */}

                        {/* 1. CLIENT QUOTATION OUTFLOW */}
                        {activeDocType === 'quote' && (
                          <div>
                            <h4 style={{ margin: '0 0 12px 0', fontSize: '12.5px', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                              Itemized Bill of Quantity (BOQ) by Area
                            </h4>

                            {Object.entries(groupedItems).map(([areaName, items]) => {
                              const areaSum = items.reduce((s, item) => s + ((Number(item.qty) || 0) * (Number(item.unitRetail) || 0)), 0);
                              return (
                                <div key={areaName} style={{ marginBottom: '18px' }}>
                                  <div style={{ background: '#f1f5f9', padding: '6px 10px', fontSize: '11.5px', fontWeight: 700, color: '#0f172a', borderRadius: '4px', display: 'flex', justifyContent: 'space-between' }}>
                                    <span>Area: {areaName}</span>
                                    <span>Area Sub-total: R {formatNum2(areaSum)}</span>
                                  </div>

                                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginTop: '6px' }}>
                                    <thead>
                                      <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', textAlign: 'left' }}>
                                        <th style={{ padding: '6px', width: '40px', textAlign: 'center' }}>Qty</th>
                                        <th style={{ padding: '6px', width: '80px' }}>Type</th>
                                        <th style={{ padding: '6px' }}>Description</th>
                                        <th style={{ padding: '6px', width: '90px' }}>Brand</th>
                                        <th style={{ padding: '6px', width: '100px' }}>Supplier</th>
                                        <th style={{ padding: '6px', width: '100px', textAlign: 'right' }}>Unit Retail</th>
                                        <th style={{ padding: '6px', width: '100px', textAlign: 'right' }}>Total Retail</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {items.map(item => (
                                        <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                          <td style={{ padding: '6px', textAlign: 'center', fontWeight: 600 }}>{item.qty}</td>
                                          <td style={{ padding: '6px', fontFamily: 'monospace' }}>{item.type}</td>
                                          <td style={{ padding: '6px' }}>{item.description}</td>
                                          <td style={{ padding: '6px' }}>{item.brand}</td>
                                          <td style={{ padding: '6px' }}>{item.supplier || '—'}</td>
                                          <td style={{ padding: '6px', textAlign: 'right' }}>R {formatNum2(Number(item.unitRetail) || 0)}</td>
                                          <td style={{ padding: '6px', textAlign: 'right', fontWeight: 600 }}>
                                            R {formatNum2((Number(item.qty) || 0) * (Number(item.unitRetail) || 0))}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              );
                            })}

                            {/* VAT CALCULATIONS & FINAL BALANCES */}
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
                              <div style={{ width: '280px', fontSize: '11.5px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                  <span>BOQ Retail Subtotal:</span>
                                  <span>R {formatNum2(totalRetail)}</span>
                                </div>
                                {orderDiscount > 0 && (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-danger)' }}>
                                    <span>Volume Discount ({orderDiscount}%):</span>
                                    <span>- R {formatNum2(totalRetail * (orderDiscount/100))}</span>
                                  </div>
                                )}
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 600, borderTop: '1px solid #e2e8f0', paddingTop: '6px' }}>
                                  <span>Total Net Excl VAT:</span>
                                  <span>R {formatNum2(discountedRetail)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                  <span>VAT (15%):</span>
                                  <span>R {formatNum2(vatAmount)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 800, fontSize: '13.5px', borderTop: '2px solid #0f172a', paddingTop: '6px', background: '#f8fafc', padding: '6px', borderRadius: '4px' }}>
                                  <span>Total Billed Incl VAT:</span>
                                  <span>R {formatNum2(finalTotalInclVat)}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 1.5 DETAIL BOQ DOCUMENT OUTFLOW */}
                        {activeDocType === 'boq_doc' && (
                          <div>
                            <h4 style={{ margin: '0 0 12px 0', fontSize: '12.5px', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                              Detailed Bill of Quantity (BOQ) Breakdown
                            </h4>

                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginTop: '6px' }}>
                              <thead>
                                <tr style={{ borderBottom: '2px solid #0f172a', color: '#0f172a', textAlign: 'left', fontWeight: 700 }}>
                                  <th style={{ padding: '6px', width: '40px', textAlign: 'center' }}>#</th>
                                  <th style={{ padding: '6px', width: '120px' }}>Location (Floor/Area)</th>
                                  <th style={{ padding: '6px', width: '90px' }}>Code</th>
                                  <th style={{ padding: '6px' }}>Description</th>
                                  <th style={{ padding: '6px', width: '80px' }}>Dimming</th>
                                  <th style={{ padding: '6px', width: '80px' }}>ETA</th>
                                  <th style={{ padding: '6px', width: '40px', textAlign: 'center' }}>Qty</th>
                                  <th style={{ padding: '6px', width: '90px', textAlign: 'right' }}>Unit Retail</th>
                                  <th style={{ padding: '6px', width: '90px', textAlign: 'right' }}>Total Retail</th>
                                </tr>
                              </thead>
                              <tbody>
                                {[...activeOrderItems]
                                  .sort((a, b) => {
                                    const floorA = (a.floor || '').toLowerCase();
                                    const floorB = (b.floor || '').toLowerCase();
                                    if (floorA !== floorB) return floorA.localeCompare(floorB);
                                    return (a.area || '').toLowerCase().localeCompare((b.area || '').toLowerCase());
                                  })
                                  .map((item, idx) => (
                                    <tr key={item.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                      <td style={{ padding: '6px', textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                                      <td style={{ padding: '6px', fontWeight: 500 }}>
                                        {item.floor ? `${item.floor} - ` : ''}{item.area || '—'}
                                      </td>
                                      <td style={{ padding: '6px', fontFamily: 'monospace', color: '#0284c7' }}>{item.code || '—'}</td>
                                      <td style={{ padding: '6px' }}>
                                        <strong>{item.brand ? `[${item.brand}] ` : ''}</strong>
                                        {item.description}
                                      </td>
                                      <td style={{ padding: '6px' }}>
                                        <span style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontSize: '10px' }}>
                                          {item.dimming || 'Non-dim'}
                                        </span>
                                      </td>
                                      <td style={{ padding: '6px', whiteSpace: 'nowrap' }}>{item.eta || '4 weeks'}</td>
                                      <td style={{ padding: '6px', textAlign: 'center', fontWeight: 600 }}>{item.qty}</td>
                                      <td style={{ padding: '6px', textAlign: 'right' }}>R {formatNum2(Number(item.unitRetail) || 0)}</td>
                                      <td style={{ padding: '6px', textAlign: 'right', fontWeight: 600 }}>
                                        R {formatNum2((Number(item.qty) || 0) * (Number(item.unitRetail) || 0))}
                                      </td>
                                    </tr>
                                  ))}
                              </tbody>
                            </table>

                            {/* VAT CALCULATIONS & FINAL BALANCES */}
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
                              <div style={{ width: '280px', fontSize: '11.5px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                  <span>BOQ Retail Subtotal:</span>
                                  <span>R {formatNum2(totalRetail)}</span>
                                </div>
                                {orderDiscount > 0 && (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-danger)' }}>
                                    <span>Volume Discount ({orderDiscount}%):</span>
                                    <span>- R {formatNum2(totalRetail * (orderDiscount/100))}</span>
                                  </div>
                                )}
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 600, borderTop: '1px solid #e2e8f0', paddingTop: '6px' }}>
                                  <span>Total Net Excl VAT:</span>
                                  <span>R {formatNum2(discountedRetail)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                  <span>VAT (15%):</span>
                                  <span>R {formatNum2(vatAmount)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 800, fontSize: '13.5px', borderTop: '2px solid #0f172a', paddingTop: '6px', background: '#f8fafc', padding: '6px', borderRadius: '4px' }}>
                                  <span>Total Billed Incl VAT:</span>
                                  <span>R {formatNum2(finalTotalInclVat)}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 2. TAX INVOICE OUTFLOW */}
                        {(activeDocType === 'invoice' || activeDocType === 'deposit_invoice' || activeDocType === 'balance_invoice' || activeDocType === 'tax_invoice') && (() => {
                          const defaultDepositRate = (finalTotalInclVat < 10000 && finalTotalInclVat > 0) ? 100 : 70;
                          const effectiveDepositPercent = orderDepositPercent !== null && orderDepositPercent !== undefined 
                            ? Number(orderDepositPercent) 
                            : defaultDepositRate;
                          const calculatedDepositVal = finalTotalInclVat * (effectiveDepositPercent / 100);
                          const calculatedBalanceVal = Math.max(0, finalTotalInclVat - calculatedDepositVal);

                          return (
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                              <h4 style={{ margin: 0, fontSize: '12.5px', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px', flex: 1 }}>
                                {activeDocType === 'deposit_invoice' && `Official Billing Deposit Invoice (${effectiveDepositPercent}% Due)`}
                                {activeDocType === 'balance_invoice' && 'Official Billing Remaining Balance Invoice'}
                                {activeDocType === 'tax_invoice' && 'Official Tax Billing Invoice (Full Value)'}
                                {activeDocType === 'invoice' && 'Official Tax Billing Invoice'}
                              </h4>
                              
                              {/* Large Diagonal Style Paid Badge */}
                              <div style={{ 
                                border: `2.5px solid ${balanceOutstanding === 0 ? '#10b981' : '#f59e0b'}`, 
                                color: balanceOutstanding === 0 ? '#10b981' : '#f59e0b', 
                                textTransform: 'uppercase', 
                                padding: '4px 12px', 
                                borderRadius: '6px', 
                                fontSize: '12px', 
                                fontWeight: 900,
                                transform: 'rotate(-5deg)',
                                marginLeft: '15px'
                              }}>
                                {activeDocType === 'deposit_invoice' ? (
                                  orderPaidAmount >= calculatedDepositVal ? 'DEPOSIT PAID ✓' : 'DEPOSIT PENDING'
                                ) : balanceOutstanding === 0 ? 'PAID IN FULL ✓' : 'BALANCE OUTSTANDING'}
                              </div>
                            </div>

                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginBottom: '20px' }}>
                              <thead>
                                <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', textAlign: 'left' }}>
                                  <th style={{ padding: '8px', width: '50px', textAlign: 'center' }}>Qty</th>
                                  <th style={{ padding: '8px' }}>Description</th>
                                  <th style={{ padding: '8px', width: '120px' }}>Area Space</th>
                                  <th style={{ padding: '8px', width: '100px', textAlign: 'right' }}>Unit Price (Ex VAT)</th>
                                  <th style={{ padding: '8px', width: '100px', textAlign: 'right' }}>Total (Ex VAT)</th>
                                </tr>
                              </thead>
                              <tbody>
                                {activeOrderItems.map(item => (
                                  <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                    <td style={{ padding: '8px', textAlign: 'center', fontWeight: 600 }}>{item.qty}</td>
                                    <td style={{ padding: '8px' }}>
                                      <strong>{item.brand}</strong> - {item.description}
                                    </td>
                                    <td style={{ padding: '8px', color: '#64748b' }}>{item.area} ({item.floor})</td>
                                    <td style={{ padding: '8px', textAlign: 'right' }}>R {formatNum2(Number(item.unitRetail) * (1 - orderDiscount/100))}</td>
                                    <td style={{ padding: '8px', textAlign: 'right', fontWeight: 600 }}>
                                      R {formatNum2((Number(item.qty) || 0) * (Number(item.unitRetail) || 0) * (1 - orderDiscount/100))}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>

                            {/* TAX BREAKDOWN TABLE */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '20px', marginTop: '20px' }}>
                              <div style={{ fontSize: '10.5px', color: '#64748b', background: '#f8fafc', padding: '12px', borderRadius: '6px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div>
                                  <strong>Standard Payment Bank Details:</strong><br />
                                  First National Bank (FNB)<br />
                                  Account Number: 6289012345<br />
                                  Branch Code: 250655<br />
                                  Reference: Quote ID <strong>{selectedOrderId}</strong><br />
                                  Send POP to finance@1to1lighting.com
                                </div>
                                {orderPayments && orderPayments.length > 0 && (
                                  <div style={{ borderTop: '1px solid #cbd5e1', paddingTop: '8px', marginTop: '4px' }}>
                                    <strong>Payments Received:</strong>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
                                      {orderPayments.map((p, idx) => (
                                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e2e8f0', paddingBottom: '2px' }}>
                                          <span>{p.date} - {p.reference || 'EFT'}</span>
                                          <strong style={{ color: '#10b981' }}>R {formatNum2(Number(p.amount))}</strong>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div style={{ fontSize: '11.5px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                {activeDocType === 'deposit_invoice' ? (
                                  <>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                      <span>Total Project Value (Incl VAT):</span>
                                      <span>R {formatNum2(finalTotalInclVat)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                      <span>Deposit Percentage Required:</span>
                                      <span>{effectiveDepositPercent}%</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 800, fontSize: '13px', borderTop: '2px solid #0f172a', paddingTop: '6px', background: '#f8fafc', padding: '6px', borderRadius: '4px' }}>
                                      <span>DEPOSIT AMOUNT DUE:</span>
                                      <span>R {formatNum2(calculatedDepositVal)}</span>
                                    </div>
                                  </>
                                ) : activeDocType === 'balance_invoice' ? (
                                  <>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                      <span>Total Project Value (Incl VAT):</span>
                                      <span>R {formatNum2(finalTotalInclVat)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#10b981', fontWeight: 600 }}>
                                      <span>Less: Deposit Paid ({effectiveDepositPercent}%):</span>
                                      <span>R {formatNum2(calculatedDepositVal)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 800, fontSize: '13px', borderTop: '2px solid #0f172a', paddingTop: '6px', background: '#f8fafc', padding: '6px', borderRadius: '4px' }}>
                                      <span>BALANCE OUTSTANDING:</span>
                                      <span>R {formatNum2(calculatedBalanceVal)}</span>
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                      <span>Total Net Invoice EX VAT:</span>
                                      <span>R {formatNum2(discountedRetail)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                      <span>VAT (15%):</span>
                                      <span>R {formatNum2(vatAmount)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 700, borderTop: '1px solid #e2e8f0', paddingTop: '6px' }}>
                                      <span>Gross Value (Incl VAT):</span>
                                      <span>R {formatNum2(finalTotalInclVat)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#10b981', fontWeight: 600 }}>
                                      <span>Amount Paid Received:</span>
                                      <span>R {formatNum2(Number(orderPaidAmount))}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#f59e0b', fontWeight: 800, borderTop: '2px solid #0f172a', paddingTop: '6px', background: '#f8fafc', padding: '6px', borderRadius: '4px' }}>
                                      <span>Balance Outstanding:</span>
                                      <span>R {formatNum2(balanceOutstanding)}</span>
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                          );
                        })()}

                        {/* 3. TECHNICAL LIGHTING SCHEDULE OUTFLOW (PRICES COMPLETELY HIDDEN) */}
                        {activeDocType === 'schedule' && (
                          <div>
                            <div style={{ background: '#f8fafc', border: '1.5px solid #cbd5e1', borderRadius: '6px', padding: '12px', marginBottom: '18px', fontSize: '11px', color: '#475569' }}>
                              <strong>TECHNICAL INSTALLATION DIRECTIVE:</strong> This lighting schedule contains exclusively installation and product specification details for site execution. **All pricing structures are hidden** to maintain clean logistics focus on site.
                            </div>

                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
                              <thead>
                                <tr style={{ borderBottom: '2px solid #0f172a', color: '#0f172a', textAlign: 'left', fontWeight: 700 }}>
                                  <th style={{ padding: '8px', width: '40px', textAlign: 'center' }}>Qty</th>
                                  <th style={{ padding: '8px', width: '90px' }}>1:1 Code</th>
                                  <th style={{ padding: '8px', width: '70px' }}>Type</th>
                                  <th style={{ padding: '8px', width: '110px' }}>Item Code</th>
                                  <th style={{ padding: '8px' }}>Internal Technical Specification</th>
                                  <th style={{ padding: '8px', width: '90px' }}>Floor</th>
                                  <th style={{ padding: '8px', width: '100px' }}>Area Space</th>
                                  <th style={{ padding: '8px', width: '80px' }}>Dimming</th>
                                  <th style={{ padding: '8px', width: '90px' }}>Brand</th>
                                  <th style={{ padding: '8px', width: '100px' }}>Supplier</th>
                                </tr>
                              </thead>
                              <tbody>
                                {activeOrderItems.map(item => (
                                  <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                                    <td style={{ padding: '8px', textAlign: 'center', fontWeight: 700 }}>{item.qty}</td>
                                    <td style={{ padding: '8px', fontFamily: 'monospace' }}>{item.oneOneCode || '—'}</td>
                                    <td style={{ padding: '8px', fontFamily: 'monospace', fontWeight: 600 }}>{item.type}</td>
                                    <td style={{ padding: '8px', fontFamily: 'monospace', color: '#0284c7' }}>{item.code || '—'}</td>
                                    <td style={{ padding: '8px' }}>{item.description}</td>
                                    <td style={{ padding: '8px' }}>{item.floor}</td>
                                    <td style={{ padding: '8px', fontWeight: 500 }}>{item.area}</td>
                                    <td style={{ padding: '8px' }}>
                                      <span style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontSize: '10px' }}>
                                        {item.dimming || 'Non-dim'}
                                      </span>
                                    </td>
                                    <td style={{ padding: '8px' }}>{item.brand}</td>
                                    <td style={{ padding: '8px' }}>{item.supplier || '—'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}



                        {/* 5. QUOTATION PROGRESS STATEMENT */}
                        {activeDocType === 'statement' && (
                          <div>
                            <h4 style={{ margin: '0 0 16px 0', fontSize: '13px', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                              Quotation Balance Statement & Delivery Status
                            </h4>

                            {/* Ledger Statement Card */}
                            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px', marginBottom: '24px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
                              <div>
                                <span style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block' }}>Total Quotation (EX VAT)</span>
                                <span style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a', display: 'block', marginTop: '4px' }}>R {formatNum2(discountedRetail)}</span>
                              </div>
                              <div>
                                <span style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block' }}>Total Paid (Received)</span>
                                <span style={{ fontSize: '18px', fontWeight: 800, color: '#10b981', display: 'block', marginTop: '4px' }}>R {formatNum2(Number(orderPaidAmount))}</span>
                              </div>
                              <div>
                                <span style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block' }}>Outstanding Balance</span>
                                <span style={{ fontSize: '18px', fontWeight: 800, color: balanceOutstanding > 0 ? '#f59e0b' : '#64748b', display: 'block', marginTop: '4px' }}>R {formatNum2(balanceOutstanding)}</span>
                              </div>
                            </div>

                            {/* Progress Bar Indicators */}
                            <div style={{ marginBottom: '30px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#475569', marginBottom: '6px' }}>
                                <span>Quotation Payment Cleared:</span>
                                <strong>{finalTotalInclVat > 0 ? Math.min(100, Math.round((Number(orderPaidAmount) / finalTotalInclVat) * 100)) : 0}%</strong>
                              </div>
                              <div style={{ background: '#f1f5f9', height: '10px', borderRadius: '5px', overflow: 'hidden' }}>
                                <div style={{ 
                                  background: '#10b981', 
                                  height: '100%', 
                                  width: `${finalTotalInclVat > 0 ? Math.min(100, Math.round((Number(orderPaidAmount) / finalTotalInclVat) * 100)) : 0}%` 
                                }}></div>
                              </div>
                            </div>
                            
                            {/* Spacing areas delivery summary */}
                            <h5 style={{ margin: '0 0 8px 0', fontSize: '11.5px', color: '#0f172a' }}>Site Area Delivery Summaries</h5>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              {Object.entries(groupedItems).map(([areaName, items]) => {
                                const inStockCount = items.filter(item => 
                                  item.stockStatus === 'In Stock' || 
                                  (item.itemType || item.item_type) === 'Service'
                                ).length;
                                const percentDelivered = items.length > 0 ? Math.round((inStockCount / items.length) * 100) : 0;
                                
                                return (
                                  <div key={areaName} style={{ border: '1px solid #e2e8f0', borderRadius: '6px', padding: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px' }}>
                                    <div>
                                      <strong>{areaName}</strong>
                                      <span style={{ display: 'block', fontSize: '10px', color: '#64748b', marginTop: '2px' }}>
                                        {inStockCount} of {items.length} fixtures in stock/delivered on site
                                      </span>
                                    </div>
                                    
                                    <div style={{ textAlign: 'right' }}>
                                      <span style={{ 
                                        background: percentDelivered === 100 ? '#d1fae5' : '#fef3c7', 
                                        color: percentDelivered === 100 ? '#065f46' : '#92400e', 
                                        padding: '2px 8px', 
                                        borderRadius: '4px', 
                                        fontSize: '10px',
                                        fontWeight: 600
                                      }}>
                                        {percentDelivered === 100 ? 'Fully Delivered' : `${percentDelivered}% Completed`}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* CUSTOM DYNAMIC DOCUMENT OUTFLOW FALLBACK */}
                        {!['quote', 'boq_doc', 'schedule', 'deposit_invoice', 'balance_invoice', 'tax_invoice', 'statement'].includes(activeDocType) && (
                          <div>
                            <h4 style={{ margin: '0 0 12px 0', fontSize: '12.5px', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px', textTransform: 'capitalize' }}>
                              {activeDocType.replace(/_/g, ' ')} Document Preview
                            </h4>

                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', marginTop: '6px' }}>
                              <thead>
                                <tr style={{ borderBottom: '2px solid #0f172a', color: '#0f172a', textAlign: 'left', fontWeight: 700 }}>
                                  <th style={{ padding: '6px', width: '40px', textAlign: 'center' }}>#</th>
                                  <th style={{ padding: '6px', width: '120px' }}>Location</th>
                                  <th style={{ padding: '6px', width: '90px' }}>Code</th>
                                  <th style={{ padding: '6px' }}>Description</th>
                                  <th style={{ padding: '6px', width: '40px', textAlign: 'center' }}>Qty</th>
                                  <th style={{ padding: '6px', width: '90px', textAlign: 'right' }}>Unit Retail</th>
                                  <th style={{ padding: '6px', width: '90px', textAlign: 'right' }}>Total Retail</th>
                                </tr>
                              </thead>
                              <tbody>
                                {activeOrderItems.map((item, idx) => (
                                  <tr key={item.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                    <td style={{ padding: '6px', textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                                    <td style={{ padding: '6px', fontWeight: 500 }}>{item.area || 'General'}</td>
                                    <td style={{ padding: '6px', fontFamily: 'monospace', color: '#0284c7' }}>{item.code || '—'}</td>
                                    <td style={{ padding: '6px' }}>{item.description}</td>
                                    <td style={{ padding: '6px', textAlign: 'center', fontWeight: 600 }}>{item.qty}</td>
                                    <td style={{ padding: '6px', textAlign: 'right' }}>R {formatNum2(Number(item.unitRetail) || 0)}</td>
                                    <td style={{ padding: '6px', textAlign: 'right', fontWeight: 600 }}>
                                      R {formatNum2((Number(item.qty) || 0) * (Number(item.unitRetail) || 0))}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
                              <div style={{ width: '280px', fontSize: '11.5px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 600, borderTop: '1px solid #e2e8f0', paddingTop: '6px' }}>
                                  <span>Subtotal Excl VAT:</span>
                                  <span>R {formatNum2(discountedRetail)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                                  <span>VAT (15%):</span>
                                  <span>R {formatNum2(vatAmount)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0f172a', fontWeight: 800, fontSize: '13.5px', borderTop: '2px solid #0f172a', paddingTop: '6px', background: '#f8fafc', padding: '6px', borderRadius: '4px' }}>
                                  <span>Total Billed Incl VAT:</span>
                                  <span>R {formatNum2(finalTotalInclVat)}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* CUSTOM TERMS AND NOTES BLOCK */}
                        <div style={{ marginTop: '36px', borderTop: '1px solid #cbd5e1', paddingTop: '16px', fontSize: '10.5px', color: '#475569', lineHeight: '1.5' }}>
                          <span style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', display: 'block', marginBottom: '4px' }}>Notes & Contractual Terms</span>
                          {customTerms}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
}
