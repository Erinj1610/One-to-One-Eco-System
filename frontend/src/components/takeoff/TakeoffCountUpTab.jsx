import React from 'react';
import { CheckCircle, ChevronDown, ChevronRight, Compass, Copy, Download, Eye, FileSpreadsheet, FileText, Layers, List, Plus, Printer, RefreshCw, RotateCcw, Search, Trash2 } from 'lucide-react';

export default function TakeoffCountUpTab({
  collapsedRooms, countUpRows, countUpSearch, countUpStatusFilter, countUpStatusFilterStats, countUpViewMode, dynamicFloorSuggestions, dynamicRoomSuggestions, dynamicTagSuggestions, filteredCountUpRows, floorFilter, groupedRoomsData, handleAddMultipleRows, handleAddRow, handleBatchDelete, handleBatchUpdate, handleClearAllRows, handleCreateNewRoom, handleDeleteRow, handleDownloadCountUpPdf, handleDuplicateRow, handleExportCountUpExcel, handleInitiateRowSwap, handleInspectItem, handleKeyDown, handlePrintCountUpPdf, handleQtyChange, handleUnlinkCountUpRow, handleUpdateRow, handleUpdateSupplyStatus, isExportingExcel, isExportingPdf, newRowTagInputRef, selectedRowIds, setActiveTab, setCountUpSearch, setCountUpStatusFilter, setCountUpViewMode, setFloorFilter, setSelectedRowIds, setShowCadModal, setShowPasteModal, specifications, toggleRoomCollapse, toggleSelectAllFiltered, toggleSelectRow, uniqueFloors,
}) {
  return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>

          {/* TOOLBAR TIER 1: QUICK ACTIONS */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <button
                className="btn btn-primary btn-xs"
                onClick={() => handleAddRow()}
                style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}
              >
                <Plus size={13} /> Add Row
              </button>
              <button className="btn btn-secondary btn-xs" onClick={() => handleAddMultipleRows(5)}>
                + Add 5 Rows
              </button>
              <button
                className="btn btn-secondary btn-xs"
                onClick={() => setShowPasteModal(true)}
                style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                <FileText size={12} /> Paste from Excel / CSV
              </button>
              <button
                className="btn btn-secondary btn-xs"
                onClick={() => setShowCadModal(true)}
                style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(59, 130, 246, 0.08)', borderColor: 'rgba(59, 130, 246, 0.3)', color: 'var(--text-info)' }}
                title="Import and count fittings from AutoCAD .dwg file"
              >
                <Compass size={12} /> Import CAD Plan (.dwg)
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={handleDownloadCountUpPdf}
                disabled={isExportingPdf || countUpRows.length === 0}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontWeight: 600,
                  color: '#dc2626',
                  borderColor: 'rgba(220, 38, 38, 0.35)',
                  background: 'rgba(220, 38, 38, 0.06)'
                }}
                title="Download official Room-by-Room Count-Up PDF"
              >
                {isExportingPdf ? <RefreshCw size={12} className="animate-spin" /> : <Download size={12} />}
                <span>{isExportingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={handlePrintCountUpPdf}
                disabled={countUpRows.length === 0}
                style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                title="Open A4 Print Layout / Save as PDF in browser"
              >
                <Printer size={12} />
                <span>Print</span>
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={handleExportCountUpExcel}
                disabled={isExportingExcel || countUpRows.length === 0}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontWeight: 600,
                  color: '#16a34a',
                  borderColor: 'rgba(220, 38, 38, 0.35)',
                  background: 'rgba(22, 163, 74, 0.06)'
                }}
                title="Export Room-by-Room Count-Up and Room/Tag summaries to Excel (.xlsx)"
              >
                <FileSpreadsheet size={12} />
                <span>{isExportingExcel ? 'Exporting...' : 'Export Excel'}</span>
              </button>

              {countUpRows.length > 0 && (
                <button className="btn btn-ghost btn-xs" onClick={handleClearAllRows} style={{ color: 'var(--text-danger)' }}>
                  Clear All
                </button>
              )}
            </div>

            {/* VIEW MODE TOGGLE & SEARCH */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ display: 'inline-flex', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '6px', padding: '2px' }}>
                <button
                  type="button"
                  className={`btn btn-xs ${countUpViewMode === 'flat' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setCountUpViewMode('flat')}
                  style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', padding: '3px 8px' }}
                >
                  <List size={12} /> Flat Table
                </button>
                <button
                  type="button"
                  className={`btn btn-xs ${countUpViewMode === 'room_grouped' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setCountUpViewMode('room_grouped')}
                  style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', padding: '3px 8px' }}
                >
                  <Layers size={12} /> By Room ({groupedRoomsData.length})
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '6px', padding: '3px 8px' }}>
                <Search size={12} style={{ color: 'var(--text-secondary)', marginRight: '6px' }} />
                <input
                  type="text"
                  placeholder="Filter tag or room..."
                  value={countUpSearch}
                  onChange={e => setCountUpSearch(e.target.value)}
                  style={{ background: 'transparent', border: 'none', outline: 'none', fontSize: '11px', color: 'var(--text-primary)', width: '130px' }}
                />
              </div>

              {uniqueFloors.length > 0 && (
                <select
                  className="select select-xs"
                  value={floorFilter}
                  onChange={e => setFloorFilter(e.target.value)}
                  style={{ fontSize: '11px', height: '26px' }}
                >
                  <option value="All">All Floors ({countUpRows.length})</option>
                  {uniqueFloors.map(fl => (
                    <option key={fl} value={fl}>{fl}</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* TOOLBAR TIER 2: STATUS TRIAGE FILTER PILLS */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', padding: '6px 10px', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <span style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.04em', marginRight: '4px' }}>
              Filter:
            </span>
            <button
              type="button"
              className={`btn btn-xs ${countUpStatusFilter === 'ALL' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setCountUpStatusFilter('ALL')}
              style={{ borderRadius: '14px', fontSize: '11px', fontWeight: 600, padding: '2px 9px' }}
            >
              All ({countUpStatusFilterStats.total})
            </button>
            <button
              type="button"
              className="btn btn-xs"
              onClick={() => setCountUpStatusFilter('PENDING')}
              style={{
                borderRadius: '14px',
                fontSize: '11px',
                fontWeight: 600,
                padding: '2px 9px',
                background: countUpStatusFilter === 'PENDING' ? '#f59e0b' : 'rgba(245, 158, 11, 0.1)',
                color: countUpStatusFilter === 'PENDING' ? '#ffffff' : '#d97706',
                border: '1px solid rgba(245, 158, 11, 0.35)'
              }}
            >
              ⚠️ Pending Mapping ({countUpStatusFilterStats.pending})
            </button>
            <button
              type="button"
              className="btn btn-xs"
              onClick={() => setCountUpStatusFilter('MAPPED')}
              style={{
                borderRadius: '14px',
                fontSize: '11px',
                fontWeight: 600,
                padding: '2px 9px',
                background: countUpStatusFilter === 'MAPPED' ? '#10b981' : 'rgba(16, 185, 129, 0.1)',
                color: countUpStatusFilter === 'MAPPED' ? '#ffffff' : '#059669',
                border: '1px solid rgba(16, 185, 129, 0.35)'
              }}
            >
              ✓ Mapped ({countUpStatusFilterStats.mapped})
            </button>
            <button
              type="button"
              className={`btn btn-xs ${countUpStatusFilter === 'LED' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setCountUpStatusFilter('LED')}
              style={{ borderRadius: '14px', fontSize: '11px', fontWeight: 600, padding: '2px 9px' }}
            >
              Linear LEDs ({countUpStatusFilterStats.leds})
            </button>
            <button
              type="button"
              className={`btn btn-xs ${countUpStatusFilter === 'TRACK' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setCountUpStatusFilter('TRACK')}
              style={{ borderRadius: '14px', fontSize: '11px', fontWeight: 600, padding: '2px 9px' }}
            >
              Tracks ({countUpStatusFilterStats.tracks})
            </button>
            <button
              type="button"
              className="btn btn-xs"
              onClick={() => setCountUpStatusFilter('FIRST_FIX')}
              style={{
                borderRadius: '14px',
                fontSize: '11px',
                fontWeight: 600,
                padding: '2px 9px',
                background: countUpStatusFilter === 'FIRST_FIX' ? '#f59e0b' : 'rgba(245, 158, 11, 0.1)',
                color: countUpStatusFilter === 'FIRST_FIX' ? '#ffffff' : '#d97706',
                border: '1px solid rgba(245, 158, 11, 0.35)'
              }}
            >
              First Fix ({countUpStatusFilterStats.firstFix})
            </button>
          </div>

          {/* BULK ACTIONS BAR (Visible when rows are selected) */}
          {selectedRowIds.size > 0 && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 12px',
              background: 'rgba(59, 130, 246, 0.08)',
              border: '1px solid rgba(59, 130, 246, 0.25)',
              borderRadius: '8px',
              gap: '10px',
              flexWrap: 'wrap'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="badge b-primary" style={{ fontWeight: 700, fontSize: '11px', padding: '3px 8px' }}>
                  {selectedRowIds.size} row{selectedRowIds.size > 1 ? 's' : ''} selected
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => setSelectedRowIds(new Set())}
                  style={{ fontSize: '11px', color: 'var(--text-secondary)' }}
                >
                  Deselect All
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {/* Batch Change Floor */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Floor:</span>
                  <select
                    className="select select-xs"
                    onChange={e => {
                      if (!e.target.value) return;
                      handleBatchUpdate('floor', e.target.value);
                      e.target.value = '';
                    }}
                    style={{ fontSize: '11px', height: '26px' }}
                  >
                    <option value="">Move to Floor...</option>
                    {dynamicFloorSuggestions.map(fl => <option key={fl} value={fl}>{fl}</option>)}
                  </select>
                </div>

                {/* Batch Change Room */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Room:</span>
                  <input
                    type="text"
                    placeholder="Move to Room..."
                    list="common-rooms-list"
                    onKeyDown={e => {
                      if (e.key === 'Enter' && e.target.value.trim()) {
                        handleBatchUpdate('area', e.target.value.trim());
                        e.target.value = '';
                      }
                    }}
                    style={{
                      fontSize: '11px',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      border: '1px solid var(--border)',
                      background: 'var(--bg-primary)',
                      color: 'var(--text-primary)',
                      width: '130px'
                    }}
                  />
                </div>

                {/* Batch Set First Fix */}
                <button
                  type="button"
                  className="btn btn-secondary btn-xs"
                  onClick={() => handleBatchUpdate('firstFix', 'Yes')}
                  style={{ color: '#d97706', borderColor: 'rgba(217, 119, 6, 0.35)', background: 'rgba(217, 119, 6, 0.08)', fontWeight: 600 }}
                >
                  Set First Fix: Yes
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-xs"
                  onClick={() => handleBatchUpdate('firstFix', 'No')}
                >
                  Set First Fix: No
                </button>

                {/* Batch Delete */}
                <button
                  type="button"
                  className="btn btn-secondary btn-xs"
                  onClick={handleBatchDelete}
                  style={{ color: 'var(--text-danger)', borderColor: 'rgba(239, 68, 68, 0.3)', background: 'rgba(239, 68, 68, 0.06)' }}
                >
                  <Trash2 size={12} /> Delete ({selectedRowIds.size})
                </button>
              </div>
            </div>
          )}

          <datalist id="plan-tags-list">
            {dynamicTagSuggestions.map(t => <option key={t} value={t} />)}
          </datalist>
          <datalist id="common-rooms-list">
            {dynamicRoomSuggestions.map(r => <option key={r} value={r} />)}
          </datalist>
          <datalist id="floor-levels-list">
            {dynamicFloorSuggestions.map(f => <option key={f} value={f} />)}
          </datalist>

          {/* ------------------------------------------------------------- */}
          {/* VIEW 1: FLAT SPREADSHEET TABLE (NATURAL ARCHITECTURAL ORDER)  */}
          {/* ------------------------------------------------------------- */}
          {countUpViewMode === 'flat' ? (
            <div style={{
              border: '1px solid var(--border)',
              borderRadius: '8px',
              overflowX: 'auto',
              background: 'var(--bg-primary)',
              boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
            }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', textAlign: 'left', tableLayout: 'auto' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-secondary)', borderBottom: '1.5px solid var(--border)', color: 'var(--text-secondary)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                    <th style={{ padding: '8px 10px', width: '48px', textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={filteredCountUpRows.length > 0 && filteredCountUpRows.every(r => selectedRowIds.has(r.id))}
                        onChange={() => toggleSelectAllFiltered(filteredCountUpRows)}
                        title="Select All / Deselect All Filtered Rows"
                        style={{ cursor: 'pointer' }}
                      />
                    </th>
                    <th style={{ padding: '8px 10px', width: '130px' }}>Floor Level</th>
                    <th style={{ padding: '8px 10px', width: '190px' }}>Room / Area</th>
                    <th style={{ padding: '8px 10px', width: '110px' }}>Plan Tag</th>
                    <th style={{ padding: '8px 10px', width: '100px' }}>Type</th>
                    <th style={{ padding: '8px 10px', width: '90px', textAlign: 'center' }}>First Fix</th>
                    <th style={{ padding: '8px 10px', width: '135px' }}>Supply Status</th>
                    <th style={{ padding: '8px 10px', width: '110px', textAlign: 'center' }}>Qty / Length</th>
                    <th style={{ padding: '8px 10px' }}>Mounting & Notes</th>
                    <th style={{ padding: '8px 10px', width: '170px' }}>Catalog Mapping</th>
                    <th style={{ padding: '8px 10px', width: '70px', textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCountUpRows.length === 0 ? (
                    <tr>
                      <td colSpan={11} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                        No count-up lines match active filters. Click <strong>+ Add Row</strong> or adjust search.
                      </td>
                    </tr>
                  ) : (
                    filteredCountUpRows.map((row, index) => {
                      const tag = (row.tag || '').trim().toUpperCase();
                      const spec = specifications[tag];
                      const isConfigured = Boolean(
                        spec?.product ||
                        spec?.ledConfig?.profileProduct ||
                        spec?.trackConfig?.railProduct ||
                        (Array.isArray(spec?.trackConfig?.rails) && spec.trackConfig.rails.length > 0) ||
                        (spec?.supplyStatus && spec.supplyStatus !== '1TO1')
                      );
                      const currentType = spec?.itemType || row.itemType || 'fixture';

                      return (
                        <tr
                          key={row.id}
                          style={{
                            borderBottom: '1px solid var(--border)',
                            transition: 'background 0.1s ease'
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-secondary)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          {/* 1. CHECKBOX & INDEX */}
                          <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
                              <input
                                type="checkbox"
                                checked={selectedRowIds.has(row.id)}
                                onChange={() => toggleSelectRow(row.id)}
                                style={{ cursor: 'pointer' }}
                              />
                              <span style={{ color: 'var(--text-tertiary)', fontSize: '10.5px' }}>{index + 1}</span>
                            </div>
                          </td>

                          {/* 2. FLOOR INPUT */}
                          <td style={{ padding: '4px 8px' }}>
                            <input
                              type="text"
                              data-row-index={index}
                              data-field="floor"
                              value={row.floor || ''}
                              placeholder="Ground"
                              list="floor-levels-list"
                              onChange={e => handleUpdateRow(row.id, 'floor', e.target.value)}
                              onKeyDown={e => handleKeyDown(e, index, 'floor')}
                              style={{
                                width: '100%',
                                background: 'transparent',
                                border: '1px solid transparent',
                                borderRadius: '4px',
                                padding: '4px 6px',
                                outline: 'none',
                                fontSize: '12px',
                                color: 'var(--text-primary)'
                              }}
                              onFocus={e => e.target.style.border = '1px solid var(--border-strong, #888)'}
                              onBlur={e => e.target.style.border = '1px solid transparent'}
                            />
                          </td>

                          {/* 3. ROOM / AREA INPUT */}
                          <td style={{ padding: '4px 8px' }}>
                            <input
                              type="text"
                              data-row-index={index}
                              data-field="area"
                              value={row.area || ''}
                              placeholder="e.g. Kitchen, Master Bedroom"
                              list="common-rooms-list"
                              onChange={e => handleUpdateRow(row.id, 'area', e.target.value)}
                              onKeyDown={e => handleKeyDown(e, index, 'area')}
                              style={{
                                width: '100%',
                                background: 'transparent',
                                border: '1px solid transparent',
                                borderRadius: '4px',
                                padding: '4px 6px',
                                outline: 'none',
                                fontSize: '12px',
                                color: 'var(--text-primary)',
                                fontWeight: 500
                              }}
                              onFocus={e => e.target.style.border = '1px solid var(--border-strong, #888)'}
                              onBlur={e => e.target.style.border = '1px solid transparent'}
                            />
                          </td>

                          {/* 4. PLAN TAG INPUT */}
                          <td style={{ padding: '4px 8px' }}>
                            <input
                              ref={index === filteredCountUpRows.length - 1 ? newRowTagInputRef : null}
                              type="text"
                              data-row-index={index}
                              data-field="tag"
                              value={row.tag || ''}
                              placeholder="e.g. DL1"
                              list="plan-tags-list"
                              onChange={e => handleUpdateRow(row.id, 'tag', e.target.value)}
                              onKeyDown={e => handleKeyDown(e, index, 'tag')}
                              style={{
                                width: '100%',
                                fontWeight: 700,
                                fontFamily: 'monospace',
                                color: 'var(--text-info)',
                                textTransform: 'uppercase',
                                background: 'transparent',
                                border: '1px solid transparent',
                                borderRadius: '4px',
                                padding: '4px 6px',
                                outline: 'none',
                                fontSize: '12px'
                              }}
                              onFocus={e => e.target.style.border = '1px solid var(--text-info)'}
                              onBlur={e => e.target.style.border = '1px solid transparent'}
                            />
                            {row.linkedToTag && (
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '2px', background: 'rgba(139, 92, 246, 0.14)', color: '#7c3aed', border: '1px solid rgba(139, 92, 246, 0.35)', borderRadius: '4px', padding: '1px 5px', fontSize: '9.5px', fontWeight: 700 }}>
                                <span>🔗 Linked to {row.linkedToTag}</span>
                                <button
                                  type="button"
                                  onClick={() => handleUnlinkCountUpRow(row.id)}
                                  title={`Unlink from ${row.linkedToTag}`}
                                  style={{ background: 'none', border: 'none', color: '#7c3aed', cursor: 'pointer', padding: 0, fontWeight: 800, lineHeight: 1 }}
                                >
                                  ×
                                </button>
                              </div>
                            )}
                          </td>

                          {/* 5. TYPE SELECTOR */}
                          <td style={{ padding: '4px 6px' }}>
                            <select
                              value={currentType}
                              onChange={e => handleUpdateRow(row.id, 'itemType', e.target.value)}
                              style={{
                                width: '100%',
                                fontSize: '11px',
                                fontWeight: 600,
                                padding: '3px 6px',
                                borderRadius: '4px',
                                border: '1px solid var(--border)',
                                background: currentType === 'linear_led'
                                  ? 'rgba(59, 130, 246, 0.12)'
                                  : currentType === 'track_system'
                                  ? 'rgba(168, 85, 247, 0.12)'
                                  : 'var(--bg-secondary)',
                                color: currentType === 'linear_led'
                                  ? 'var(--text-info)'
                                  : currentType === 'track_system'
                                  ? '#a855f7'
                                  : 'var(--text-primary)',
                                cursor: 'pointer',
                                outline: 'none'
                              }}
                            >
                              <option value="fixture">Fitting</option>
                              <option value="linear_led">Linear LED</option>
                              <option value="track_system">Track</option>
                            </select>
                          </td>

                          {/* 6. FIRST FIX SELECTOR */}
                          <td style={{ padding: '4px 6px', textAlign: 'center' }}>
                            <select
                              value={row.firstFix === 'Yes' ? 'Yes' : 'No'}
                              onChange={e => handleUpdateRow(row.id, 'firstFix', e.target.value)}
                              style={{
                                width: '100%',
                                fontSize: '11px',
                                fontWeight: 600,
                                padding: '3px 4px',
                                borderRadius: '4px',
                                border: '1px solid var(--border)',
                                background: row.firstFix === 'Yes' ? 'rgba(245, 158, 11, 0.15)' : 'var(--bg-secondary)',
                                color: row.firstFix === 'Yes' ? '#f59e0b' : 'var(--text-secondary)',
                                cursor: 'pointer',
                                outline: 'none'
                              }}
                              title="Specify whether this item is First Fix (rough-in / pre-install)"
                            >
                              <option value="No">No</option>
                              <option value="Yes">Yes (FF)</option>
                            </select>
                          </td>

                          {/* 6b. SUPPLY STATUS */}
                          <td style={{ padding: '4px 6px' }}>
                            {(() => {
                              const rowSupplyStatus = spec?.supplyStatus || '1TO1';
                              return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                  <select
                                    value={rowSupplyStatus}
                                    onChange={e => tag && handleUpdateSupplyStatus(tag, e.target.value, spec?.supplyNote || '')}
                                    disabled={!tag}
                                    title="Supply Status (TBC / By Others zeroes item price to R 0.00)"
                                    style={{
                                      width: '100%',
                                      fontSize: '11px',
                                      fontWeight: 700,
                                      padding: '4px 6px',
                                      borderRadius: '6px',
                                      border: rowSupplyStatus === 'TBC'
                                        ? '1px solid #f59e0b'
                                        : (rowSupplyStatus !== '1TO1' ? '1px solid #64748b' : '1px solid var(--border)'),
                                      background: rowSupplyStatus === 'TBC'
                                        ? 'rgba(245, 158, 11, 0.16)'
                                        : (rowSupplyStatus !== '1TO1' ? 'rgba(100, 116, 139, 0.14)' : 'var(--bg-secondary)'),
                                      color: rowSupplyStatus === 'TBC'
                                        ? '#b45309'
                                        : (rowSupplyStatus !== '1TO1' ? 'var(--text-primary)' : 'var(--text-secondary)'),
                                      cursor: tag ? 'pointer' : 'not-allowed',
                                      outline: 'none'
                                    }}
                                  >
                                    <option value="1TO1">1TO1</option>
                                    <option value="TBC">⚠️ TBC</option>
                                    <option value="BY_INTERIOR_DESIGNER">🏷️ By ID</option>
                                    <option value="BY_CLIENT">🏷️ By Client</option>
                                    <option value="BY_OTHERS">🏷️ By Others</option>
                                  </select>
                                  {rowSupplyStatus === 'BY_OTHERS' && tag && (
                                    <input
                                      type="text"
                                      placeholder="Provider..."
                                      value={spec?.supplyNote || ''}
                                      onChange={e => handleUpdateSupplyStatus(tag, 'BY_OTHERS', e.target.value)}
                                      style={{
                                        width: '100%',
                                        fontSize: '10.5px',
                                        padding: '2px 5px',
                                        borderRadius: '4px',
                                        border: '1px solid var(--border)',
                                        background: 'var(--bg-primary)',
                                        color: 'var(--text-primary)'
                                      }}
                                    />
                                  )}
                                </div>
                              );
                            })()}
                          </td>

                          {/* 7. QUANTITY / LENGTH INPUT (WITH MULTI-RUN MATH) */}
                          <td style={{ padding: '4px 8px', textAlign: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                              <input
                                type="text"
                                data-row-index={index}
                                data-field="qty"
                                value={row.qty !== undefined ? row.qty : ''}
                                placeholder={row.unit === 'm' ? "e.g. 2.5 + 3.2" : "1"}
                                onChange={e => handleQtyChange(row.id, e.target.value)}
                                onKeyDown={e => handleKeyDown(e, index, 'qty')}
                                title="Tip: You can enter additions like 6.62 + 2 for multi-run lengths"
                                style={{
                                  width: row.unit === 'm' ? '70px' : '100%',
                                  fontWeight: 700,
                                  textAlign: 'center',
                                  background: 'transparent',
                                  border: '1px solid transparent',
                                  borderRadius: '4px',
                                  padding: '4px 6px',
                                  outline: 'none',
                                  fontSize: '12.5px',
                                  color: 'var(--text-primary)'
                                }}
                                onFocus={e => e.target.style.border = '1px solid var(--text-info)'}
                                onBlur={e => e.target.style.border = '1px solid transparent'}
                              />
                              {row.unit === 'm' && (
                                <span style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--text-secondary)' }}>m</span>
                              )}
                            </div>
                          </td>

                          {/* 7. NOTES INPUT */}
                          <td style={{ padding: '4px 8px' }}>
                            <input
                              type="text"
                              data-row-index={index}
                              data-field="notes"
                              value={row.notes || ''}
                              placeholder="e.g. Recessed 2.7m ceiling, beam angle 38°"
                              onChange={e => handleUpdateRow(row.id, 'notes', e.target.value)}
                              onKeyDown={e => handleKeyDown(e, index, 'notes')}
                              style={{
                                width: '100%',
                                fontSize: '11.5px',
                                background: 'transparent',
                                border: '1px solid transparent',
                                borderRadius: '4px',
                                padding: '4px 6px',
                                outline: 'none',
                                color: 'var(--text-secondary)'
                              }}
                              onFocus={e => e.target.style.border = '1px solid var(--border-strong, #888)'}
                              onBlur={e => e.target.style.border = '1px solid transparent'}
                            />
                          </td>

                          {/* 8. CATALOG MAPPING STATUS */}
                          <td style={{ padding: '4px 8px' }}>
                            {isConfigured ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    color: 'var(--text-success)',
                                    fontSize: '11px',
                                    background: 'rgba(16, 185, 129, 0.1)',
                                    padding: '2px 8px',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    fontWeight: 600,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    maxWidth: '125px'
                                  }}
                                  onClick={() => setActiveTab('spec')}
                                  title="Mapped! Click to view/edit specification"
                                >
                                  <CheckCircle size={12} /> {spec?.product?.sku || spec?.ledConfig?.profileSku || spec?.trackConfig?.railSku || 'Mapped'}
                                </span>
                                {(spec?.product || spec?.ledConfig?.profileProduct || spec?.trackConfig?.railProduct) && (
                                  <>
                                    <button
                                      type="button"
                                      className="btn btn-ghost btn-xs"
                                      onClick={() => handleInspectItem(spec.product || spec.ledConfig?.profileProduct || spec.trackConfig?.railProduct)}
                                      title="View full specification sheet"
                                      style={{ padding: '2px 4px', color: 'var(--text-info)' }}
                                    >
                                      <Eye size={12} />
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-ghost btn-xs"
                                      onClick={() => handleInitiateRowSwap(row)}
                                      title="Swap / Replace fitting for this row or tag"
                                      style={{ padding: '2px 4px', color: '#f59e0b' }}
                                    >
                                      <RotateCcw size={12} />
                                    </button>
                                  </>
                                )}
                              </div>
                            ) : (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  color: '#f59e0b',
                                  fontSize: '11px',
                                  background: 'rgba(245, 158, 11, 0.1)',
                                  border: '1px dashed rgba(245, 158, 11, 0.4)',
                                  padding: '2px 8px',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  fontWeight: 600
                                }}
                                onClick={() => handleInitiateRowSwap(row)}
                                title="Click to assign catalog fixture directly"
                              >
                                + Assign Product
                              </span>
                            )}
                          </td>

                          {/* 9. ACTIONS */}
                          <td style={{ padding: '4px 6px', textAlign: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs"
                                onClick={() => handleInitiateRowSwap(row)}
                                title="Swap / Replace fitting for this row (or across all rooms)"
                                style={{ padding: '2px 4px', color: '#f59e0b' }}
                              >
                                <RotateCcw size={12} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs"
                                onClick={() => handleDuplicateRow(row.id)}
                                title="Duplicate row into same room"
                                style={{ padding: '2px 4px', color: 'var(--text-info)' }}
                              >
                                <Copy size={12} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-xs"
                                onClick={() => handleDeleteRow(row.id)}
                                title="Delete row"
                                style={{ padding: '2px 4px', color: 'var(--text-danger)' }}
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            /* ------------------------------------------------------------- */
            /* VIEW 2: GROUPED BY ROOM & FLOOR HIERARCHICAL VIEW             */
            /* ------------------------------------------------------------- */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* BY ROOM TOOLBAR: QUICK ADD ROOM PRESETS */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                gap: '8px',
                flexWrap: 'wrap'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                    Quick Add Room:
                  </span>
                  {['Kitchen', 'Living', 'Master Bedroom', 'Master Ensuite', 'Dining', 'Entrance', 'Covered Patio', 'Garage', 'Scullery', 'Passage'].map(preset => (
                    <button
                      key={preset}
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => handleCreateNewRoom(preset)}
                      style={{
                        fontSize: '11px',
                        background: 'var(--bg-primary)',
                        border: '1px solid var(--border)',
                        borderRadius: '4px',
                        padding: '2px 8px'
                      }}
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-xs"
                  onClick={async () => {
                    const customName = await window.otoPrompt("Enter Room / Area Name (e.g. Roof Terrace, Wine Cellar):", "");
                    if (customName && customName.trim()) {
                      handleCreateNewRoom(customName.trim());
                    }
                  }}
                  style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}
                >
                  <Plus size={12} /> Custom Room...
                </button>
              </div>

              {groupedRoomsData.length === 0 ? (
                <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-primary)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  No rooms match active filters. Click <strong>+ Add Row</strong> to begin takeoff.
                </div>
              ) : (
                groupedRoomsData.map((roomGroup) => {
                  const isCollapsed = collapsedRooms.has(roomGroup.key);
                  return (
                    <div
                      key={roomGroup.key}
                      className="card"
                      style={{
                        background: 'var(--bg-primary)',
                        border: '1px solid var(--border)',
                        borderRadius: '10px',
                        overflow: 'hidden',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
                      }}
                    >
                      {/* ROOM CARD HEADER */}
                      <div
                        style={{
                          padding: '10px 14px',
                          background: 'var(--bg-secondary)',
                          borderBottom: isCollapsed ? 'none' : '1px solid var(--border)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          cursor: 'pointer'
                        }}
                        onClick={() => toggleRoomCollapse(roomGroup.key)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            style={{ padding: '2px' }}
                            onClick={(e) => { e.stopPropagation(); toggleRoomCollapse(roomGroup.key); }}
                          >
                            {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                          </button>
                          <span className="badge b-primary" style={{ fontSize: '10px', fontWeight: 700, padding: '2px 6px', textTransform: 'uppercase' }}>
                            {roomGroup.floor}
                          </span>
                          <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                            {roomGroup.area}
                          </span>
                          <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                            ({roomGroup.rows.length} fittings {roomGroup.totalLength > 0 ? `• ${roomGroup.totalLength.toFixed(2)}m linear` : ''} {roomGroup.totalQty > 0 ? `• ${roomGroup.totalQty} units` : ''})
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }} onClick={e => e.stopPropagation()}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            onClick={() => toggleSelectAllFiltered(roomGroup.rows)}
                            style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}
                            title="Select / deselect all items in this room"
                          >
                            {roomGroup.rows.every(r => selectedRowIds.has(r.id)) ? 'Deselect Room' : 'Select Room'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-xs"
                            onClick={() => handleAddRow({ floor: roomGroup.floor, area: roomGroup.area })}
                            style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 600 }}
                          >
                            <Plus size={12} /> Add to {roomGroup.area}
                          </button>
                        </div>
                      </div>

                      {/* ROOM FITTINGS TABLE */}
                      {!isCollapsed && (
                        <div style={{ overflowX: 'auto' }}>
                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                            <thead>
                              <tr style={{ background: 'var(--bg-primary)', borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)', fontSize: '10.5px', textTransform: 'uppercase' }}>
                                <th style={{ padding: '6px 10px', width: '32px', textAlign: 'center' }}>#</th>
                                <th style={{ padding: '6px 10px', width: '120px' }}>Plan Tag</th>
                                <th style={{ padding: '6px 10px', width: '100px' }}>Type</th>
                                <th style={{ padding: '6px 10px', width: '85px', textAlign: 'center' }}>First Fix</th>
                                <th style={{ padding: '6px 10px', width: '110px', textAlign: 'center' }}>Qty / Length</th>
                                <th style={{ padding: '6px 10px' }}>Mounting & Notes</th>
                                <th style={{ padding: '6px 10px', width: '170px' }}>Catalog Mapping</th>
                                <th style={{ padding: '6px 10px', width: '70px', textAlign: 'center' }}>Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {roomGroup.rows.map((row, rIdx) => {
                                const tag = (row.tag || '').trim().toUpperCase();
                                const spec = specifications[tag];
                                const isConfigured = Boolean(
                        spec?.product ||
                        spec?.ledConfig?.profileProduct ||
                        spec?.trackConfig?.railProduct ||
                        (Array.isArray(spec?.trackConfig?.rails) && spec.trackConfig.rails.length > 0) ||
                        (spec?.supplyStatus && spec.supplyStatus !== '1TO1')
                      );
                                const currentType = spec?.itemType || row.itemType || 'fixture';

                                return (
                                  <tr
                                    key={row.id}
                                    style={{ borderBottom: '1px solid var(--border)' }}
                                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-secondary)'}
                                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                                  >
                                    <td style={{ padding: '4px 6px', textAlign: 'center' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                                        <input
                                          type="checkbox"
                                          checked={selectedRowIds.has(row.id)}
                                          onChange={() => toggleSelectRow(row.id)}
                                          style={{ cursor: 'pointer' }}
                                        />
                                        <span style={{ color: 'var(--text-tertiary)', fontSize: '10px' }}>{rIdx + 1}</span>
                                      </div>
                                    </td>
                                    <td style={{ padding: '4px 8px' }}>
                                      <input
                                        type="text"
                                        value={row.tag || ''}
                                        placeholder="e.g. DL1"
                                        list="plan-tags-list"
                                        onChange={e => handleUpdateRow(row.id, 'tag', e.target.value)}
                                        style={{
                                          width: '100%',
                                          fontWeight: 700,
                                          fontFamily: 'monospace',
                                          color: 'var(--text-info)',
                                          textTransform: 'uppercase',
                                          background: 'transparent',
                                          border: '1px solid transparent',
                                          borderRadius: '4px',
                                          padding: '3px 5px',
                                          outline: 'none',
                                          fontSize: '12px'
                                        }}
                                        onFocus={e => e.target.style.border = '1px solid var(--text-info)'}
                                        onBlur={e => e.target.style.border = '1px solid transparent'}
                                      />
                                    </td>
                                    <td style={{ padding: '4px 6px' }}>
                                      <select
                                        value={currentType}
                                        onChange={e => handleUpdateRow(row.id, 'itemType', e.target.value)}
                                        style={{
                                          width: '100%',
                                          fontSize: '11px',
                                          fontWeight: 600,
                                          padding: '2px 4px',
                                          borderRadius: '4px',
                                          border: '1px solid var(--border)',
                                          background: 'var(--bg-secondary)',
                                          color: 'var(--text-primary)',
                                          cursor: 'pointer'
                                        }}
                                      >
                                        <option value="fixture">Fitting</option>
                                        <option value="linear_led">Linear LED</option>
                                        <option value="track_system">Track</option>
                                      </select>
                                    </td>
                                    <td style={{ padding: '4px 6px', textAlign: 'center' }}>
                                      <select
                                        value={row.firstFix === 'Yes' ? 'Yes' : 'No'}
                                        onChange={e => handleUpdateRow(row.id, 'firstFix', e.target.value)}
                                        style={{
                                          width: '100%',
                                          fontSize: '11px',
                                          fontWeight: 600,
                                          padding: '2px 4px',
                                          borderRadius: '4px',
                                          border: '1px solid var(--border)',
                                          background: row.firstFix === 'Yes' ? 'rgba(245, 158, 11, 0.15)' : 'var(--bg-secondary)',
                                          color: row.firstFix === 'Yes' ? '#f59e0b' : 'var(--text-secondary)',
                                          cursor: 'pointer',
                                          outline: 'none'
                                        }}
                                        title="Specify whether this item is First Fix (rough-in / pre-install)"
                                      >
                                        <option value="No">No</option>
                                        <option value="Yes">Yes (FF)</option>
                                      </select>
                                    </td>
                                    <td style={{ padding: '4px 8px', textAlign: 'center' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>
                                        <input
                                          type="text"
                                          value={row.qty !== undefined ? row.qty : ''}
                                          placeholder={row.unit === 'm' ? "2.5 + 3" : "1"}
                                          onChange={e => handleQtyChange(row.id, e.target.value)}
                                          style={{
                                            width: row.unit === 'm' ? '65px' : '100%',
                                            fontWeight: 700,
                                            textAlign: 'center',
                                            background: 'transparent',
                                            border: '1px solid transparent',
                                            borderRadius: '4px',
                                            padding: '3px 4px',
                                            outline: 'none',
                                            fontSize: '12px',
                                            color: 'var(--text-primary)'
                                          }}
                                          onFocus={e => e.target.style.border = '1px solid var(--text-info)'}
                                          onBlur={e => e.target.style.border = '1px solid transparent'}
                                        />
                                        {row.unit === 'm' && (
                                          <span style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-secondary)' }}>m</span>
                                        )}
                                      </div>
                                    </td>
                                    <td style={{ padding: '4px 8px' }}>
                                      <input
                                        type="text"
                                        value={row.notes || ''}
                                        placeholder="Notes..."
                                        onChange={e => handleUpdateRow(row.id, 'notes', e.target.value)}
                                        style={{
                                          width: '100%',
                                          fontSize: '11px',
                                          background: 'transparent',
                                          border: '1px solid transparent',
                                          borderRadius: '4px',
                                          padding: '3px 5px',
                                          outline: 'none',
                                          color: 'var(--text-secondary)'
                                        }}
                                        onFocus={e => e.target.style.border = '1px solid var(--border-strong, #888)'}
                                        onBlur={e => e.target.style.border = '1px solid transparent'}
                                      />
                                    </td>
                                    <td style={{ padding: '4px 8px' }}>
                                      {isConfigured ? (
                                        <span
                                          style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '4px',
                                            color: 'var(--text-success)',
                                            fontSize: '11px',
                                            background: 'rgba(16, 185, 129, 0.1)',
                                            padding: '2px 8px',
                                            borderRadius: '4px',
                                            cursor: 'pointer',
                                            fontWeight: 600
                                          }}
                                          onClick={() => setActiveTab('spec')}
                                        >
                                          <CheckCircle size={11} /> {spec?.product?.sku || spec?.ledConfig?.profileSku || spec?.trackConfig?.railSku || 'Mapped'}
                                        </span>
                                      ) : (
                                        <span
                                          style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '4px',
                                            color: '#f59e0b',
                                            fontSize: '11px',
                                            background: 'rgba(245, 158, 11, 0.1)',
                                            border: '1px dashed rgba(245, 158, 11, 0.4)',
                                            padding: '2px 8px',
                                            borderRadius: '4px',
                                            cursor: 'pointer',
                                            fontWeight: 600
                                          }}
                                          onClick={() => handleInitiateRowSwap(row)}
                                        >
                                          + Assign Product
                                        </span>
                                      )}
                                    </td>
                                    <td style={{ padding: '4px 6px', textAlign: 'center' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                                        <button
                                          type="button"
                                          className="btn btn-ghost btn-xs"
                                          onClick={() => handleInitiateRowSwap(row)}
                                          title="Swap / Replace fitting"
                                          style={{ padding: '2px', color: '#f59e0b' }}
                                        >
                                          <RotateCcw size={11} />
                                        </button>
                                        <button
                                          type="button"
                                          className="btn btn-ghost btn-xs"
                                          onClick={() => handleDuplicateRow(row.id)}
                                          title="Duplicate"
                                          style={{ padding: '2px', color: 'var(--text-info)' }}
                                        >
                                          <Copy size={11} />
                                        </button>
                                        <button
                                          type="button"
                                          className="btn btn-ghost btn-xs"
                                          onClick={() => handleDeleteRow(row.id)}
                                          title="Delete"
                                          style={{ padding: '2px', color: 'var(--text-danger)' }}
                                        >
                                          <Trash2 size={11} />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TABLE FOOTER */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
            <button
              className="btn btn-ghost btn-xs"
              onClick={() => handleAddRow()}
              style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-info)', fontWeight: 600 }}
            >
              <Plus size={12} /> Add next row (Press Enter in last cell)
            </button>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              Showing <strong>{filteredCountUpRows.length}</strong> of <strong>{countUpRows.length}</strong> total rows ({groupedRoomsData.length} unique rooms)
            </span>
          </div>
        </div>
  );
}
