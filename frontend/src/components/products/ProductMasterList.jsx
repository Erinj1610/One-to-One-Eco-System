import React from 'react';
import { API_BASE } from '../../api_config';
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Download, Edit, Lock, Package, Percent, Plus, RefreshCw, Search, ShieldAlert, Unlock } from 'lucide-react';
import SearchableFilterDropdown from '../common/SearchableFilterDropdown';
import TableViewOptions from '../common/TableViewOptions';
import { formatNum2 } from '../../utils/currency';

export default function ProductMasterList({
  PAGE_SIZE, PRODUCTS_TABLE_COLUMNS, activeFilterTab, categoryFilter, currentPage, datePreset, endDate, fetchPage, filterOptions, filteredProducts, getModuleName, gridEdits, handleChangeDensity, handleDatePresetChange, handleExportTemplateExcel, handleSelectAll, handleSort, handleToggleColumn, handleToggleSelect, handleTriggerPalladiumSync, handleVerifyInPalladium, isAdmin, isBulkGridMode, isLoadingProducts, isSyncActive, kpis, palladiumStatus, products, renderSortIcon, searchQuery, selectedProductIds, setActiveFilterTab, setCategoryFilter, setCurrentPage, setDatePreset, setEndDate, setRemapNewSku, setRemapTargetProduct, setSearchQuery, setSelectedSku, setShowCreateModal, setShowRemapModal, setShowSupplierCost, setStartDate, setSupplierFilter, showSupplierCost, sortDirection, sortField, startDate, supplierFilter, tableDensity, totalCount, verifyingId, visibleColumns,
}) {
  return (
        <>
          {/* ========================================================= */}
          {/* SCREEN 1: PRODUCT MASTER DATABASE (LIST VIEW)              */}
          {/* ========================================================= */}
          <div style={{ 
            background: '#ffffff', 
            border: '1px solid #e2e8f0', 
            borderRadius: '14px', 
            padding: '20px 24px', 
            marginBottom: '20px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '10px', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.08em', color: '#64748b' }}>
                    {getModuleName('products', 'Products')} SUITE
                  </span>
                  <span style={{ color: '#cbd5e1' }}>•</span>
                  <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 500 }}>
                    Dual Feed: Palladium ERP & Master Google Sheets
                  </span>
                  {isSyncActive ? (
                    <span style={{ fontSize: '11px', color: '#0f172a', display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#f1f5f9', border: '1px solid #e2e8f0', padding: '3px 10px', borderRadius: '6px', fontWeight: 600 }}>
                      <RefreshCw size={11} className="animate-spin" color="#0f172a" />
                      <span>{palladiumStatus?.current_step || 'Syncing ERP & Google Sheets...'}</span>
                    </span>
                  ) : (
                    palladiumStatus?.last_synced_at && (
                      <span style={{ fontSize: '11px', color: '#059669', display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '2px 8px', borderRadius: '6px', fontWeight: 600 }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }}></span>
                        Auto-Sync Active • Last Synced: {(() => {
                          const d = palladiumStatus.last_synced_at;
                          const str = String(d);
                          const dateObj = !str.endsWith('Z') && !str.includes('+') ? new Date(str + 'Z') : new Date(str);
                          return isNaN(dateObj.getTime()) ? 'Live' : dateObj.toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
                        })()}
                      </span>
                    )
                  )}
                </div>
                <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em' }}>
                  {getModuleName('products', 'Products')} Catalog Hub
                </h1>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={handleTriggerPalladiumSync}
                  disabled={isSyncActive}
                  title="Unified Sync from Palladium ERP and Master Google Sheet"
                  style={{ 
                    border: '1px solid #cbd5e1', 
                    color: '#0f172a', 
                    background: '#f8fafc', 
                    display: 'inline-flex', 
                    alignItems: 'center', 
                    gap: '6px', 
                    fontSize: '12.5px', 
                    height: '36px',
                    padding: '0 14px',
                    borderRadius: '8px',
                    fontWeight: 600,
                    cursor: isSyncActive ? 'not-allowed' : 'pointer',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
                  }}
                >
                  <RefreshCw size={14} className={isSyncActive ? 'animate-spin' : ''} />
                  <span>
                    {isSyncActive 
                      ? (palladiumStatus?.current_step || 'Syncing in Progress...') 
                      : '⚡ Sync Master (ERP + Google Sheets)'}
                  </span>
                </button>

                <button 
                  onClick={handleExportTemplateExcel} 
                  style={{ 
                    border: '1px solid #cbd5e1', 
                    color: '#0f172a', 
                    background: '#ffffff', 
                    display: 'inline-flex', 
                    alignItems: 'center', 
                    gap: '6px', 
                    fontSize: '12.5px', 
                    height: '36px', 
                    padding: '0 14px',
                    borderRadius: '8px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
                  }}
                >
                  <Download size={14} /> Export Database
                </button>

                <button 
                  onClick={() => setShowCreateModal(true)} 
                  style={{ 
                    display: 'inline-flex', 
                    alignItems: 'center', 
                    gap: '6px', 
                    fontSize: '12.5px', 
                    height: '36px', 
                    padding: '0 16px',
                    borderRadius: '8px',
                    fontWeight: 700, 
                    background: '#0f172a', 
                    color: '#ffffff', 
                    border: 'none', 
                    cursor: 'pointer',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                  }}
                >
                  <Plus size={14} /> + New Product
                </button>
              </div>
            </div>
          </div>

          {/* DATE RANGE FILTER ROW */}
          <div style={{ 
            display: 'flex', 
            flexWrap: 'wrap', 
            gap: '12px', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            background: '#ffffff', 
            border: '1px solid #e2e8f0', 
            borderRadius: '12px', 
            padding: '12px 20px', 
            marginBottom: '20px',
            boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a' }}>Date Filter:</span>
              <div style={{ display: 'flex', gap: '4px', background: '#f8fafc', padding: '3px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                {['All Time', 'Today', 'Last Week', 'This Month', 'Last 30 Days'].map(preset => {
                  const isAct = datePreset === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleDatePresetChange(preset)}
                      style={{ 
                        padding: '4px 10px', 
                        height: 'auto', 
                        fontSize: '11.5px', 
                        borderRadius: '6px',
                        border: 'none',
                        background: isAct ? '#0f172a' : 'transparent',
                        color: isAct ? '#ffffff' : '#64748b',
                        fontWeight: isAct ? 700 : 500,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>Custom:</span>
              <input
                type="date"
                style={{ width: '130px', height: '30px', padding: '2px 8px', fontSize: '11.5px', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '6px', color: '#0f172a' }}
                value={startDate}
                onChange={e => { setStartDate(e.target.value); setDatePreset('Custom'); }}
              />
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>to</span>
              <input
                type="date"
                style={{ width: '130px', height: '30px', padding: '2px 8px', fontSize: '11.5px', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '6px', color: '#0f172a' }}
                value={endDate}
                onChange={e => { setEndDate(e.target.value); setDatePreset('Custom'); }}
              />
            </div>
          </div>

          {/* 5-KPI SUMMARY CARD GRID */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '20px' }}>
            {/* Card 1: Total SKUs */}
            <div 
              className="clickable"
              onClick={() => { setActiveFilterTab('all'); setCurrentPage(1); }}
              style={{ 
                background: '#ffffff', 
                border: activeFilterTab === 'all' ? '1.5px solid #0f172a' : '1px solid #e2e8f0', 
                borderRadius: '12px', 
                padding: '16px 18px', 
                cursor: 'pointer', 
                transition: 'all 0.15s ease',
                boxShadow: activeFilterTab === 'all' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
                  TOTAL CATALOG SKUS
                </span>
                <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Package size={14} color="#0f172a" />
                </div>
              </div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                {kpis.totalSku.toLocaleString()} <span style={{ fontSize: '12px', fontWeight: 500, color: '#94a3b8' }}>SKUs</span>
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                R {formatNum2(kpis.totalVal)} inventory value · {kpis.totalUnits.toLocaleString()} units
              </div>
            </div>

            {/* Card 2: Pending ERP */}
            <div 
              className="clickable"
              onClick={() => { setActiveFilterTab('pending_palladium'); setCurrentPage(1); }}
              style={{ 
                background: '#ffffff', 
                border: activeFilterTab === 'pending_palladium' ? '1.5px solid #0f172a' : '1px solid #e2e8f0', 
                borderRadius: '12px', 
                padding: '16px 18px', 
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                boxShadow: activeFilterTab === 'pending_palladium' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
                  ERP VERIFICATION
                </span>
                <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ShieldAlert size={14} color={kpis.pendingPalladium > 0 ? '#dc2626' : '#16a34a'} />
                </div>
              </div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: kpis.pendingPalladium > 0 ? '#dc2626' : '#0f172a', fontFamily: 'monospace' }}>
                {kpis.pendingPalladium.toLocaleString()} <span style={{ fontSize: '12px', fontWeight: 500, color: '#94a3b8' }}>Items</span>
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                {kpis.pendingPalladium > 0 ? 'Pending ERP mapping verification' : 'All items verified in ERP'}
              </div>
            </div>

            {/* Card 3: Low Stock */}
            <div
              className="clickable"
              onClick={() => { setActiveFilterTab(activeFilterTab === 'low_stock' ? 'all' : 'low_stock'); setCurrentPage(1); }}
              style={{
                background: '#ffffff',
                border: activeFilterTab === 'low_stock' ? '1.5px solid #0f172a' : '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '16px 18px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                boxShadow: activeFilterTab === 'low_stock' ? '0 2px 6px rgba(15,23,42,0.08)' : '0 1px 3px rgba(0,0,0,0.02)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
                  LOW STOCK ITEMS
                </span>
                <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AlertTriangle size={14} color="#d97706" />
                </div>
              </div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                {kpis.lowStock.toLocaleString()} <span style={{ fontSize: '12px', fontWeight: 500, color: '#94a3b8' }}>SKUs</span>
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                Inventory below reorder threshold
              </div>
            </div>

            {/* Card 4: Profit Margin */}
            <div style={{ 
              background: '#ffffff', 
              border: '1px solid #e2e8f0', 
              borderRadius: '12px', 
              padding: '16px 18px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
                  AVERAGE CATALOG MARGIN
                </span>
                <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Percent size={14} color="#16a34a" />
                </div>
              </div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: '#16a34a', fontFamily: 'monospace' }}>
                {kpis.avgMargin}%
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                R {formatNum2(kpis.totalMargin)} total gross profit potential
              </div>
            </div>
          </div>

          {/* INTEGRATED PRODUCTS CATALOG CARD */}
          <div style={{ border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden', background: '#ffffff', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
            
            {/* TIER 1: VIEW TABS & FILTER CONTROL BAR */}
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', background: '#ffffff', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            
            {/* VIEW TABS (All vs Pending Palladium vs Low Stock vs Out of Stock) */}
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '14px', marginBottom: '14px', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={() => { setActiveFilterTab('all'); setCurrentPage(1); }}
                  className={`btn btn-sm ${activeFilterTab === 'all' ? 'btn-primary' : 'btn-ghost'}`}
                  style={{ borderRadius: '8px', fontSize: '12.5px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px', height: '32px' }}
                >
                  <Package size={14} /> All Catalog Products ({kpis.totalSku.toLocaleString()})
                </button>

                <button
                  onClick={() => { setActiveFilterTab('pending_palladium'); setCurrentPage(1); }}
                  className={`btn btn-sm ${activeFilterTab === 'pending_palladium' ? 'btn-danger' : 'btn-ghost'}`}
                  style={{ 
                    borderRadius: '8px', 
                    fontSize: '12.5px', 
                    fontWeight: 600, 
                    display: 'inline-flex', 
                    alignItems: 'center', 
                    gap: '6px', 
                    height: '32px',
                    background: activeFilterTab === 'pending_palladium' ? '#ef4444' : undefined,
                    color: activeFilterTab === 'pending_palladium' ? '#fff' : (kpis.pendingPalladium > 0 ? '#ef4444' : undefined),
                    border: kpis.pendingPalladium > 0 ? '1px solid rgba(239, 68, 68, 0.4)' : undefined
                  }}
                >
                  <ShieldAlert size={14} /> 🔴 Pending Palladium Verification
                  {kpis.pendingPalladium > 0 && (
                    <span style={{ background: activeFilterTab === 'pending_palladium' ? '#fff' : '#ef4444', color: activeFilterTab === 'pending_palladium' ? '#ef4444' : '#fff', borderRadius: '10px', padding: '1px 7px', fontSize: '11px', fontWeight: 700 }}>
                      {kpis.pendingPalladium}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => { setActiveFilterTab('low_stock'); setCurrentPage(1); }}
                  className={`btn btn-sm ${activeFilterTab === 'low_stock' ? 'btn-primary' : 'btn-ghost'}`}
                  style={{
                    borderRadius: '8px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    height: '32px',
                    background: activeFilterTab === 'low_stock' ? '#f59e0b' : undefined,
                    color: activeFilterTab === 'low_stock' ? '#fff' : undefined
                  }}
                >
                  <AlertTriangle size={14} /> Low Stock ({kpis.lowStock.toLocaleString()})
                </button>

                <button
                  onClick={() => { setActiveFilterTab('out_of_stock'); setCurrentPage(1); }}
                  className={`btn btn-sm ${activeFilterTab === 'out_of_stock' ? 'btn-danger' : 'btn-ghost'}`}
                  style={{
                    borderRadius: '8px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    height: '32px',
                    background: activeFilterTab === 'out_of_stock' ? '#ef4444' : undefined,
                    color: activeFilterTab === 'out_of_stock' ? '#fff' : undefined
                  }}
                >
                  <AlertTriangle size={14} /> Out of Stock ({kpis.outStock.toLocaleString()})
                </button>
              </div>

              {/* Admin / Procurement Confidential Cost Toggle */}
              {isAdmin && (
                <button
                  onClick={() => setShowSupplierCost(!showSupplierCost)}
                  className="btn btn-sm"
                  style={{
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    height: '32px',
                    background: showSupplierCost ? 'rgba(239, 68, 68, 0.1)' : 'var(--bg-secondary)',
                    color: showSupplierCost ? '#ef4444' : 'var(--text-secondary)',
                    border: showSupplierCost ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid var(--border)',
                    cursor: 'pointer'
                  }}
                  title={showSupplierCost ? "Hide true supplier factory costs" : "Reveal true supplier factory costs (Admin only)"}
                >
                  {showSupplierCost ? <Unlock size={14} color="#ef4444" /> : <Lock size={14} />}
                  <span>{showSupplierCost ? 'Hide Supplier Cost' : '🔒 Show Supplier Cost'}</span>
                </button>
              )}
            </div>

            {/* SEARCH & DROPDOWN FILTERS */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ display: 'flex', gap: '10px', flex: 1, minWidth: '320px', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: 1, minWidth: '220px', maxWidth: '380px' }}>
                  <Search size={14} style={{ position: 'absolute', left: '12px', top: '10px', color: 'var(--text-tertiary)' }} />
                  <input 
                    type="text"
                    placeholder="Search by SKU, family, or supplier..."
                    className="form-control"
                    style={{ paddingLeft: '34px', height: '34px', fontSize: '12.5px' }}
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                  />
                </div>

                <SearchableFilterDropdown
                  value={categoryFilter}
                  onChange={val => {
                    setCategoryFilter(val);
                    setCurrentPage(1);
                  }}
                  options={filterOptions.categories}
                  allLabel="All Categories"
                  width="180px"
                />

                <SearchableFilterDropdown
                  value={supplierFilter}
                  onChange={val => {
                    setSupplierFilter(val);
                    setCurrentPage(1);
                  }}
                  options={filterOptions.suppliers}
                  allLabel="All Suppliers"
                  width="180px"
                />

                <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {isLoadingProducts ? (
                    <span>Loading products...</span>
                  ) : (
                    <span>
                      Showing <strong>{totalCount > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0}</strong>–<strong>{Math.min(currentPage * PAGE_SIZE, totalCount)}</strong> of <strong>{totalCount}</strong> products
                    </span>
                  )}
                  <TableViewOptions 
                    storageKey="products"
                    columns={PRODUCTS_TABLE_COLUMNS}
                    visibleColumns={visibleColumns}
                    onToggleColumn={handleToggleColumn}
                    density={tableDensity}
                    onChangeDensity={handleChangeDensity}
                  />
                </div>
              </div>
            </div>

            </div>

            {/* TIER 2: PRODUCT LEDGER FULL-BLEED TABLE */}
            <div style={{ overflowX: 'auto', maxHeight: '68vh', position: 'relative' }}>
              <table className={`table ${tableDensity === 'compact' ? 'density-compact' : ''}`} style={{ margin: 0, fontSize: tableDensity === 'compact' ? '11.5px' : '12.5px', width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>
                    <th style={{ width: '38px', textAlign: 'center' }}>
                      <input 
                        type="checkbox" 
                        onChange={handleSelectAll} 
                        checked={products.length > 0 && selectedProductIds.length === products.length} 
                      />
                    </th>
                    {visibleColumns.image !== false && (
                      <th 
                        onClick={() => handleSort('image')} 
                        style={{ width: '56px', textAlign: 'center', cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>
                          IMAGE {renderSortIcon('image')}
                        </div>
                      </th>
                    )}
                    <th 
                      onClick={() => handleSort('sku')} 
                      style={{ width: '140px', cursor: 'pointer', userSelect: 'none' }}
                    >
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        SKU {renderSortIcon('sku')}
                      </div>
                    </th>
                    <th 
                      onClick={() => handleSort('name')} 
                      style={{ cursor: 'pointer', userSelect: 'none' }}
                    >
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        DESCRIPTION / PRODUCT {renderSortIcon('name')}
                      </div>
                    </th>
                    {visibleColumns.category !== false && (
                      <th 
                        onClick={() => handleSort('category')} 
                        style={{ width: '120px', cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          CATEGORY {renderSortIcon('category')}
                        </div>
                      </th>
                    )}
                    {visibleColumns.family !== false && (
                      <th 
                        onClick={() => handleSort('family')} 
                        style={{ width: '120px', cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          FAMILY {renderSortIcon('family')}
                        </div>
                      </th>
                    )}
                    {visibleColumns.brand !== false && (
                      <th 
                        onClick={() => handleSort('brand')} 
                        style={{ width: '110px', cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          BRAND {renderSortIcon('brand')}
                        </div>
                      </th>
                    )}
                    {visibleColumns.supplier !== false && (
                      <th 
                        onClick={() => handleSort('supplier')} 
                        style={{ width: '120px', cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          SUPPLIER {renderSortIcon('supplier')}
                        </div>
                      </th>
                    )}
                    {isAdmin && showSupplierCost && (
                      <th 
                        onClick={() => handleSort('supplier_cost')} 
                        style={{ textAlign: 'right', width: '120px', cursor: 'pointer', userSelect: 'none', background: 'rgba(239, 68, 68, 0.08)', color: '#ef4444' }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px', width: '100%' }}>
                          🔒 FACTORY COST {renderSortIcon('supplier_cost')}
                        </div>
                      </th>
                    )}
                    {visibleColumns.cost !== false && (
                      <th 
                        onClick={() => handleSort('unit_cost')} 
                        style={{ textAlign: 'right', width: '110px', cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px', width: '100%' }}>
                          COST {renderSortIcon('unit_cost')}
                        </div>
                      </th>
                    )}
                    {visibleColumns.retail !== false && (
                      <th 
                        onClick={() => handleSort('retail_price')} 
                        style={{ textAlign: 'right', width: '110px', cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px', width: '100%' }}>
                          RRP PRICE {renderSortIcon('retail_price')}
                        </div>
                      </th>
                    )}
                    {visibleColumns.stock !== false && (
                      <th 
                        onClick={() => handleSort('stock')} 
                        style={{ textAlign: 'center', width: '95px', cursor: 'pointer', userSelect: 'none' }}
                      >
                        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px', width: '100%' }}>
                          STOCK QTY {renderSortIcon('stock')}
                        </div>
                      </th>
                    )}
                    {activeFilterTab === 'pending_palladium' && (
                      <th style={{ textAlign: 'center', width: '220px' }}>
                        PALLADIUM VERIFICATION
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map(p => (
                    <tr 
                      key={p.id} 
                      className="clickable" 
                      style={{ 
                        cursor: 'pointer',
                        background: p.palladium_status === 'PENDING_PALLADIUM' ? 'rgba(239, 68, 68, 0.03)' : (gridEdits[p.id] ? 'rgba(245, 158, 11, 0.06)' : undefined),
                        borderLeft: p.palladium_status === 'PENDING_PALLADIUM' ? '3px solid #ef4444' : (gridEdits[p.id] ? '3px solid #f59e0b' : undefined)
                      }} 
                      onClick={() => !isBulkGridMode && setSelectedSku(p.sku)}
                    >
                      <td style={{ verticalAlign: 'middle', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                        <input 
                          type="checkbox" 
                          checked={selectedProductIds.includes(p.id)} 
                          onChange={e => handleToggleSelect(p.id, e)} 
                        />
                      </td>
                      {visibleColumns.image !== false && (
                        <td style={{ verticalAlign: 'middle', padding: '6px', textAlign: 'center' }}>
                          {p.image_url ? (
                            <div style={{ width: '40px', height: '40px', position: 'relative', margin: '0 auto', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <img
                                src={p.image_url.startsWith('http') ? p.image_url : `${API_BASE}${p.image_url}`}
                                alt={p.name}
                                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                                onError={e => { e.target.style.display = 'none'; }}
                              />
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-tertiary)', fontSize: '13px' }}>—</span>
                          )}
                        </td>
                      )}
                      <td style={{ verticalAlign: 'middle', fontFamily: 'monospace', fontWeight: 600 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                          <span>{p.sku}</span>
                          {p.palladium_status === 'PENDING_PALLADIUM' && (
                            <span className="badge b-warning" style={{ fontSize: '9px', padding: '1px 5px', width: 'fit-content' }}>
                              🟡 Pending ERP
                            </span>
                          )}
                        </div>
                      </td>
                      
                      {/* DESCRIPTION / NAME */}
                      <td style={{ verticalAlign: 'middle', fontWeight: 500 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <span>{p.name}</span>
                          {p.created_by_name && (
                            <span style={{ fontSize: '10.5px', color: 'var(--text-tertiary)' }}>
                              Added by: {p.created_by_name}
                            </span>
                          )}
                          {p.source_reference && (
                            <div style={{ marginTop: '2px' }}>
                              <span 
                                className="badge b-primary" 
                                style={{ fontSize: '10px', padding: '1px 6px', fontWeight: 600, background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', border: '1px solid rgba(59, 130, 246, 0.25)', borderRadius: '4px' }}
                              >
                                📋 {p.source_reference}
                              </span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* CATEGORY */}
                      {visibleColumns.category !== false && (
                        <td style={{ verticalAlign: 'middle' }}>
                          {p.category ? (
                            <span className="badge b-secondary" style={{ fontSize: '11px', padding: '2px 8px', fontWeight: 600 }}>
                              {p.category}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-tertiary)' }}>—</span>
                          )}
                        </td>
                      )}

                      {visibleColumns.family !== false && (
                        <td style={{ verticalAlign: 'middle' }}>{p.family || '—'}</td>
                      )}
                      {visibleColumns.brand !== false && (
                        <td style={{ verticalAlign: 'middle' }}>{p.brand || '—'}</td>
                      )}
                      {visibleColumns.supplier !== false && (
                        <td style={{ verticalAlign: 'middle' }}>{p.supplier_name || p.supplier || '—'}</td>
                      )}
                      
                      {/* CONFIDENTIAL FACTORY COST (ADMIN ONLY) */}
                      {isAdmin && showSupplierCost && (
                        <td style={{ verticalAlign: 'middle', textAlign: 'right', fontWeight: 600, background: 'rgba(239, 68, 68, 0.04)', color: '#ef4444' }}>
                          {`R ${formatNum2((p.supplierCost ?? p.supplier_cost ?? p.cost_price ?? 0))}`}
                        </td>
                      )}

                      {/* PM COST PRICE (INTERNAL COST) */}
                      {visibleColumns.cost !== false && (
                        <td style={{ verticalAlign: 'middle', textAlign: 'right', fontWeight: 600 }}>
                          {`R ${formatNum2((p.unitCost || p.cost_price || 0))}`}
                        </td>
                      )}

                      {/* RRP RETAIL PRICE */}
                      {visibleColumns.retail !== false && (
                        <td style={{ verticalAlign: 'middle', textAlign: 'right', fontWeight: 600 }}>
                          {`R ${formatNum2((p.retailPrice || p.retail_price || p.recommended_retail_price || 0))}`}
                        </td>
                      )}

                      {/* STOCK LEVEL (CLEAN NUMERIC DISPLAY) */}
                      {visibleColumns.stock !== false && (
                        <td style={{ verticalAlign: 'middle', textAlign: 'center', fontWeight: 600 }}>
                          <span className={`badge ${(p.stock || p.stock_level || 0) > 0 ? 'b-success' : 'b-secondary'}`} style={{ fontSize: '11px', padding: '2px 8px' }}>
                            {p.stock || p.stock_level || 0}
                          </span>
                        </td>
                      )}

                      {/* PALLADIUM VERIFICATION ACTIONS */}
                      {activeFilterTab === 'pending_palladium' && (
                        <td style={{ verticalAlign: 'middle', textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                          <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                            <button
                              onClick={() => handleVerifyInPalladium(p.id, p.sku)}
                              disabled={verifyingId === p.id}
                              className="btn btn-sm btn-success"
                              style={{ fontSize: '11px', padding: '3px 8px', height: '28px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              title="Check if SKU now exists in Palladium (Read-only)"
                            >
                              {verifyingId === p.id ? <RefreshCw size={11} className="animate-spin" /> : <Check size={11} />}
                              Verify
                            </button>
                            <button
                              onClick={() => {
                                setRemapTargetProduct(p);
                                setRemapNewSku(p.sku);
                                setShowRemapModal(true);
                              }}
                              className="btn btn-sm btn-secondary"
                              style={{ fontSize: '11px', padding: '3px 8px', height: '28px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              title="Remap to official Palladium SKU and update orders/quotes"
                            >
                              <Edit size={11} /> Remap
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                  {filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan={activeFilterTab === 'pending_palladium' ? 12 : 11} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-tertiary)' }}>
                        {isLoadingProducts ? 'Loading page products...' : (activeFilterTab === 'pending_palladium' ? '🎉 All products have been verified in Palladium ERP! No pending items.' : 'No products found matching the search and filter criteria.')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* TIER 3: INTEGRATED PAGINATION FOOTER */}
            {totalCount > PAGE_SIZE && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 20px', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border)' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Page <strong>{currentPage}</strong> of <strong>{Math.ceil(totalCount / PAGE_SIZE)}</strong>
                </span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    className="btn btn-ghost btn-sm"
                    disabled={currentPage === 1 || isLoadingProducts}
                    onClick={() => {
                      const nextP = currentPage - 1;
                      setCurrentPage(nextP);
                      fetchPage({ page: nextP, q: searchQuery, cat: categoryFilter, sup: supplierFilter, sort_by: sortField, sort_dir: sortDirection, palladium_status: activeFilterTab === 'pending_palladium' ? 'PENDING_PALLADIUM' : undefined });
                    }}
                    style={{ padding: '4px 8px', fontSize: '11.5px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <ChevronLeft size={13} /> Prev
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    disabled={currentPage >= Math.ceil(totalCount / PAGE_SIZE) || isLoadingProducts}
                    onClick={() => {
                      const nextP = currentPage + 1;
                      setCurrentPage(nextP);
                      fetchPage({ page: nextP, q: searchQuery, cat: categoryFilter, sup: supplierFilter, sort_by: sortField, sort_dir: sortDirection, palladium_status: activeFilterTab === 'pending_palladium' ? 'PENDING_PALLADIUM' : undefined });
                    }}
                    style={{ padding: '4px 8px', fontSize: '11.5px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    Next <ChevronRight size={13} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
  );
}
