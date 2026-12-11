import React, { useState, useMemo, useEffect } from 'react';
import { formatNum2, formatZAR } from '../../utils/currency';
import {
  Scissors,
  X,
  CheckSquare,
  Square,
  Layers,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { API_BASE } from '../../api_config';

export default function SplitOrderModal({
  isOpen,
  onClose,
  sourceOrder,
  items = [],
  onOrderSplit
}) {
  const [quoteName, setQuoteName] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedSplits, setSelectedSplits] = useState({}); // { [item_id]: qty_to_split }
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setQuoteName('');
      setNotes('');
      setSelectedSplits({});
      setErrorMsg('');
    }
  }, [isOpen, sourceOrder?.po_number]);

  const eligibleItems = useMemo(() => {
    return (items || []).filter(it =>
      !it.isSpacer &&
      it.type !== 'SPACER' &&
      !it.is_credit &&
      !it.isCredit &&
      it.revision_status !== 'Swapped' &&
      it.revision_status !== 'SwappedCredit' &&
      Number(it.qty || 0) > 0
    );
  }, [items]);

  const itemsByRoom = useMemo(() => {
    const groups = {};
    eligibleItems.forEach(it => {
      const room = it.area || 'General Scope';
      if (!groups[room]) groups[room] = [];
      groups[room].push(it);
    });
    return groups;
  }, [eligibleItems]);

  const hasItemActivity = (it) => (
    Boolean((it?.po_ref || it?.poRef || '').trim()) ||
    Number(it?.po_qty_ordered || it?.poQtyOrdered || 0) > 0 ||
    Number(it?.received_qty || it?.receivedQty || 0) > 0 ||
    Number(it?.invoice_qty || it?.invoiceQty || 0) > 0 ||
    Boolean((it?.invoice_ref || it?.invoiceRef || '').trim()) ||
    Number(it?.delivery_qty || it?.deliveryQty || 0) > 0
  );

  const getLinkedChildren = (parentItem) => {
    if (!parentItem?.id) return [];
    return eligibleItems.filter(it => (it.parent_item_id || it.parentItemId) === parentItem.id);
  };

  const { totalQty, totalRetail, selectedLineCount, stayQty, stayRetail, stayLineCount } = useMemo(() => {
    let q = 0;
    let r = 0;
    let lines = 0;
    let sq = 0;
    let sr = 0;
    let slines = 0;
    eligibleItems.forEach(it => {
      const origQ = Number(it.qty) || 0;
      const unitR = Number(it.unitRetail || it.unit_retail) || 0;
      const splitQty = Math.min(origQ, Number(selectedSplits[it.id]) || 0);
      if (splitQty > 0) {
        q += splitQty;
        r += splitQty * unitR;
        lines += 1;
      }
      const remQ = Math.max(0, origQ - splitQty);
      if (remQ > 0.0001) {
        sq += remQ;
        sr += remQ * unitR;
        slines += 1;
      }
    });
    return { totalQty: q, totalRetail: r, selectedLineCount: lines, stayQty: sq, stayRetail: sr, stayLineCount: slines };
  }, [eligibleItems, selectedSplits]);

  if (!isOpen || !sourceOrder) return null;

  const srcStatus = String(sourceOrder.status || 'Draft').trim().toLowerCase();
  const isOrderLocked = srcStatus === 'ongoing' || srcStatus === 'complete' || srcStatus === 'completed';

  const handleToggleRoom = (roomName) => {
    const roomItems = (itemsByRoom[roomName] || []).filter(it => !hasItemActivity(it));
    if (roomItems.length === 0) return;
    const allSelected = roomItems.every(it => (selectedSplits[it.id] || 0) === Number(it.qty || 1));

    setSelectedSplits(prev => {
      const next = { ...prev };
      roomItems.forEach(it => {
        const children = getLinkedChildren(it).filter(ch => !hasItemActivity(ch));
        if (allSelected) {
          delete next[it.id];
          children.forEach(ch => delete next[ch.id]);
        } else {
          next[it.id] = Number(it.qty || 1);
          children.forEach(ch => {
            next[ch.id] = Number(ch.qty || 1);
          });
        }
      });
      return next;
    });
  };

  const handleToggleItem = (it) => {
    if (hasItemActivity(it)) return;
    const maxQty = Number(it.qty || 1);
    const children = getLinkedChildren(it).filter(ch => !hasItemActivity(ch));
    setSelectedSplits(prev => {
      const next = { ...prev };
      if (next[it.id]) {
        delete next[it.id];
        children.forEach(ch => delete next[ch.id]);
      } else {
        next[it.id] = maxQty;
        children.forEach(ch => {
          next[ch.id] = Number(ch.qty || 1);
        });
      }
      return next;
    });
  };

  const handleQtyChange = (it, val) => {
    if (hasItemActivity(it)) return;
    const maxQty = Number(it.qty || 1);
    let num = parseFloat(val);
    if (isNaN(num) || num <= 0) {
      setSelectedSplits(prev => {
        const next = { ...prev };
        delete next[it.id];
        return next;
      });
      return;
    }
    if (num > maxQty) num = maxQty;
    const ratio = maxQty > 0 ? num / maxQty : 1;
    const children = getLinkedChildren(it).filter(ch => !hasItemActivity(ch));
    setSelectedSplits(prev => {
      const next = { ...prev, [it.id]: num };
      children.forEach(ch => {
        const chScaled = Math.min(Number(ch.qty || 1), Math.round(Number(ch.qty || 1) * ratio * 100) / 100);
        if (chScaled > 0) next[ch.id] = chScaled;
      });
      return next;
    });
  };

  const handleSelectAll = () => {
    const selectable = eligibleItems.filter(it => !hasItemActivity(it));
    if (selectable.length === 0) return;
    const allSelected = selectable.every(it => (selectedSplits[it.id] || 0) === Number(it.qty || 1));
    if (allSelected) {
      setSelectedSplits({});
    } else {
      const next = {};
      selectable.forEach(it => {
        next[it.id] = Number(it.qty || 1);
      });
      setSelectedSplits(next);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isOrderLocked) {
      setErrorMsg(`Cannot split an ${sourceOrder.status} order. Only Draft or Pending orders can be split.`);
      return;
    }
    if (!quoteName.trim()) {
      setErrorMsg('Please enter a new Quote Name for the split order.');
      return;
    }
    const itemsPayload = Object.entries(selectedSplits)
      .filter(([, q]) => Number(q) > 0)
      .map(([item_id, qty]) => ({ item_id, qty: Number(qty) }));

    if (itemsPayload.length === 0) {
      setErrorMsg('Please select at least one item to move to the new order.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const poIdentifier = sourceOrder.po_number || sourceOrder.poNumber || sourceOrder.id;
      const res = await fetch(`${API_BASE}/api/orders/${encodeURIComponent(poIdentifier)}/split`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quote_name: quoteName.trim(),
          items: itemsPayload,
          notes: notes.trim() || undefined,
          created_by: 'User'
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || 'Failed to split order');
      }
      if (onOrderSplit) await onOrderSplit(data);
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Unexpected error splitting order');
    } finally {
      setLoading(false);
    }
  };

  const sourcePo = sourceOrder.po_number || sourceOrder.poNumber || sourceOrder.id;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '20px'
    }}>
      <div style={{
        background: 'var(--bg-primary, #fff)',
        border: '1px solid var(--border, #e2e8f0)',
        borderRadius: '12px',
        width: '100%',
        maxWidth: '900px',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 24px 48px rgba(0, 0, 0, 0.2)',
        overflow: 'hidden'
      }}>
        {/* HEADER */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--border, #e2e8f0)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--bg-secondary, #f8fafc)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '34px', height: '34px', borderRadius: '8px',
              background: '#0f172a', color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Scissors size={17} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Split Order — {sourcePo}
              </h3>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Moves selected items into a brand-new standalone <strong>Draft</strong> order with its own sequential order number &amp; PF.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: '4px' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* BODY */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1 }}>
            {isOrderLocked && (
              <div style={{
                padding: '10px 14px', marginBottom: '14px', borderRadius: '8px',
                background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b',
                fontSize: '12.5px', display: 'flex', alignItems: 'center', gap: '8px'
              }}>
                <AlertCircle size={16} />
                <span>
                  This order is <strong>{sourceOrder.status}</strong>. Ongoing or Complete orders cannot be split; payments stay on the original order.
                </span>
              </div>
            )}

            {errorMsg && (
              <div style={{
                padding: '10px 14px', marginBottom: '14px', borderRadius: '8px',
                background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b',
                fontSize: '12.5px', display: 'flex', alignItems: 'center', gap: '8px'
              }}>
                <AlertCircle size={16} />
                <span>{errorMsg}</span>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '5px', color: 'var(--text-secondary)' }}>
                  New Quote Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter new Quote Name (e.g. Exterior & Pool Lighting)..."
                  value={quoteName}
                  onChange={e => setQuoteName(e.target.value)}
                  disabled={isOrderLocked}
                  style={{
                    width: '100%', padding: '8px 10px', fontSize: '13px',
                    borderRadius: '6px', border: '1px solid var(--border, #cbd5e1)',
                    background: 'var(--bg-primary, #fff)', color: 'var(--text-primary)'
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 700, marginBottom: '5px', color: 'var(--text-secondary)' }}>
                  Split Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder={`Split from ${sourcePo}`}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  disabled={isOrderLocked}
                  style={{
                    width: '100%', padding: '8px 10px', fontSize: '13px',
                    borderRadius: '6px', border: '1px solid var(--border, #cbd5e1)',
                    background: 'var(--bg-primary, #fff)', color: 'var(--text-primary)'
                  }}
                />
              </div>
            </div>

            {/* TOOLBAR */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Layers size={14} /> Select Items / Quantities to Move ({eligibleItems.length} lines available)
              </div>
              <button
                type="button"
                className="btn btn-xs btn-ghost"
                onClick={handleSelectAll}
                disabled={isOrderLocked}
                style={{ fontSize: '11.5px', border: '1px solid var(--border)' }}
              >
                Toggle All Eligible
              </button>
            </div>

            {/* ROOM GROUPS */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {Object.entries(itemsByRoom).map(([roomName, roomItems]) => {
                const selectableRoom = roomItems.filter(it => !hasItemActivity(it));
                const allRoomSelected = selectableRoom.length > 0 && selectableRoom.every(it => (selectedSplits[it.id] || 0) === Number(it.qty || 1));

                return (
                  <div key={roomName} style={{ border: '1px solid var(--border, #e2e8f0)', borderRadius: '8px', overflow: 'hidden' }}>
                    <div
                      onClick={() => !isOrderLocked && handleToggleRoom(roomName)}
                      style={{
                        padding: '8px 12px',
                        background: 'var(--bg-secondary, #f8fafc)',
                        borderBottom: '1px solid var(--border, #e2e8f0)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: isOrderLocked ? 'not-allowed' : 'pointer'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '12.5px' }}>
                        {allRoomSelected ? <CheckSquare size={15} color="#0f172a" /> : <Square size={15} color="#94a3b8" />}
                        <span>{roomName}</span>
                        <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-secondary)' }}>({roomItems.length} items)</span>
                      </div>
                    </div>

                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                      <tbody>
                        {roomItems.map(it => {
                          const locked = isOrderLocked || hasItemActivity(it);
                          const selectedQty = selectedSplits[it.id] || 0;
                          const isChecked = selectedQty > 0;
                          const unitRetail = Number(it.unitRetail || it.unit_retail || 0);

                          return (
                            <tr
                              key={it.id}
                              style={{
                                borderBottom: '1px solid var(--border, #f1f5f9)',
                                background: isChecked ? 'rgba(15, 23, 42, 0.04)' : 'transparent',
                                opacity: locked ? 0.55 : 1
                              }}
                            >
                              <td style={{ width: '36px', padding: '7px 10px', textAlign: 'center' }}>
                                <button
                                  type="button"
                                  disabled={locked}
                                  onClick={() => handleToggleItem(it)}
                                  style={{ background: 'none', border: 'none', cursor: locked ? 'not-allowed' : 'pointer', padding: 0, display: 'flex' }}
                                >
                                  {isChecked ? <CheckSquare size={15} color="#0f172a" /> : <Square size={15} color="#94a3b8" />}
                                </button>
                              </td>
                              <td style={{ width: '95px', padding: '7px 6px', fontWeight: 600, fontFamily: 'monospace' }}>
                                {it.oneOneCode || it.one_one_code || it.code || '—'}
                              </td>
                              <td style={{ padding: '7px 6px' }}>
                                <div>{it.description || '—'}</div>
                                {hasItemActivity(it) && (
                                  <div style={{ fontSize: '10.5px', color: '#dc2626', fontWeight: 600 }}>
                                    Locked: already has PO / GRN / Invoice / Delivery activity
                                  </div>
                                )}
                              </td>
                              <td style={{ width: '90px', padding: '7px 6px', textAlign: 'right', fontFamily: 'monospace' }}>
                                {formatZAR(unitRetail)}
                              </td>
                              <td style={{ width: '130px', padding: '7px 10px', textAlign: 'right' }}>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                  <input
                                    type="number"
                                    min="0"
                                    max={it.qty}
                                    step="any"
                                    disabled={locked}
                                    value={selectedSplits[it.id] ?? ''}
                                    placeholder="0"
                                    onChange={e => handleQtyChange(it, e.target.value)}
                                    style={{
                                      width: '56px', padding: '3px 6px', fontSize: '12px', textAlign: 'right',
                                      borderRadius: '4px', border: '1px solid var(--border, #cbd5e1)'
                                    }}
                                  />
                                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>/ {formatNum2(it.qty)}</span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </div>
          </div>

          {/* FOOTER */}
          <div style={{
            padding: '12px 20px',
            borderTop: '1px solid var(--border, #e2e8f0)',
            background: 'var(--bg-secondary, #f8fafc)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{
                padding: '6px 10px', borderRadius: '6px', fontSize: '11.5px',
                background: 'var(--bg-primary, #fff)', border: '1px solid var(--border, #e2e8f0)',
                color: 'var(--text-secondary)'
              }}>
                Staying on <strong>{sourcePo}</strong>: <strong>{stayLineCount}</strong> lines ({formatNum2(stayQty)} units) ·{' '}
                <strong style={{ color: 'var(--text-primary)' }}>{formatZAR(stayRetail)}</strong>
              </div>
              <div style={{
                padding: '6px 10px', borderRadius: '6px', fontSize: '11.5px',
                background: 'rgba(15, 23, 42, 0.06)', border: '1px solid rgba(15, 23, 42, 0.2)',
                color: 'var(--text-secondary)'
              }}>
                Moving to <strong>{quoteName.trim() || 'New Order'}</strong>: <strong>{selectedLineCount}</strong> lines ({formatNum2(totalQty)} units) ·{' '}
                <strong style={{ color: 'var(--text-primary)' }}>{formatZAR(totalRetail)}</strong>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', marginLeft: 'auto' }}>
              <button type="button" className="btn btn-sm btn-ghost" onClick={onClose} disabled={loading}>
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-sm btn-primary"
                disabled={loading || isOrderLocked || selectedLineCount === 0 || !quoteName.trim()}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                {loading ? <Loader2 size={14} className="spin" /> : <Scissors size={14} />}
                {loading ? 'Splitting Order...' : 'Split into New Order'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
