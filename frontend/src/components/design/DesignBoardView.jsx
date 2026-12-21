import React, { useState } from 'react';
import { formatZAR } from '../../utils/currency';
import { Calendar, CheckCircle2, GripVertical, User } from 'lucide-react';

export default function DesignBoardView({
  fees = [],
  stages = [],
  onOpenFee,
  onMoveStage,
}) {
  const [draggingFeeId, setDraggingFeeId] = useState(null);
  const [dragOverStageId, setDragOverStageId] = useState(null);
  const defaultStageId = stages[0]?.id || 'brief_concept';

  const getFeeStageId = (fee) => {
    const fj = fee?.fee_json || fee?.feeJson || {};
    const dp = fj?.design_progress || {};
    if (dp.current_stage && stages.some((s) => s.id === dp.current_stage)) {
      return dp.current_stage;
    }
    return defaultStageId;
  };

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: `repeat(${Math.max(1, stages.length)}, minmax(245px, 1fr))`,
      gap: '12px',
      overflowX: 'auto',
      paddingBottom: '8px',
      alignItems: 'start',
    }}>
      {stages.map((st) => {
        const colFees = fees.filter((f) => getFeeStageId(f) === st.id);
        const colValue = colFees.reduce((s, f) => s + (Number(f.fee_value || f.feeValue || 0) || 0), 0);

        return (
          <div
            key={st.id}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverStageId !== st.id) setDragOverStageId(st.id);
            }}
            onDragLeave={() => {
              if (dragOverStageId === st.id) setDragOverStageId(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setDragOverStageId(null);
              const feeKey = e.dataTransfer.getData('text/plain');
              const draggedFee = fees.find((f) => String(f.id || f.fee_ref) === String(feeKey));
              setDraggingFeeId(null);
              if (draggedFee && getFeeStageId(draggedFee) !== st.id && onMoveStage) {
                onMoveStage(draggedFee, st.id);
              }
            }}
            style={{
              background: dragOverStageId === st.id ? '#eff6ff' : '#f8fafc',
              border: dragOverStageId === st.id ? '2px dashed #3b82f6' : '1px solid #e2e8f0',
              borderRadius: '10px',
              padding: '10px',
              minHeight: '360px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              transition: 'background 0.15s, border-color 0.15s',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '6px', borderBottom: '1px solid #e2e8f0' }}>
              <div>
                <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a' }}>{st.label}</div>
                <div style={{ fontSize: '11px', color: '#64748b' }}>
                  {colFees.length} {colFees.length === 1 ? 'design' : 'designs'} · {formatZAR(colValue)}
                </div>
              </div>
              <span style={{
                fontSize: '10.5px', fontWeight: 700, padding: '2px 7px', borderRadius: '999px',
                background: '#e2e8f0', color: '#334155',
              }}>
                {st.owner || 'Design'}
              </span>
            </div>

            {colFees.length === 0 ? (
              <div style={{ fontSize: '12px', color: '#94a3b8', textAlign: 'center', padding: '24px 8px' }}>
                No designs in this stage
              </div>
            ) : (
              colFees.map((f) => {
                const dp = (f.fee_json || f.feeJson || {}).design_progress || {};
                const totalDeliv = (st.deliverables || []).length;
                const doneDeliv = (dp.completed_deliverables || []).filter((d) => (st.deliverables || []).includes(d)).length;
                const val = Number(f.fee_value || f.feeValue || 0);
                const paid = Number(f.paid || 0);

                return (
                  <div
                    key={f.id || f.fee_ref}
                    draggable
                    onDragStart={(e) => {
                      const key = String(f.id || f.fee_ref);
                      setDraggingFeeId(key);
                      e.dataTransfer.setData('text/plain', key);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragEnd={() => {
                      setDraggingFeeId(null);
                      setDragOverStageId(null);
                    }}
                    onClick={() => onOpenFee && onOpenFee(f)}
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      padding: '10px 12px',
                      cursor: 'grab',
                      opacity: draggingFeeId === String(f.id || f.fee_ref) ? 0.5 : 1,
                      boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontFamily: 'monospace', fontSize: '11px', fontWeight: 700, color: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        <GripVertical size={11} color="#94a3b8" />
                        {f.fee_ref || f.feeRef || f.id}
                      </span>
                      <span className={`badge ${f.status === 'Complete' ? 'b-success' : f.status === 'Ongoing' ? 'b-info' : f.status === 'Pending' ? 'b-warning' : 'b-default'}`} style={{ fontSize: '10px' }}>
                        {f.status || 'Draft'}
                      </span>
                    </div>

                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', lineHeight: 1.3 }}>
                      {f.name || 'Design Fee'}
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                      {f.projectName || '—'} · {f.projectClient || f.client || '—'}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px', paddingTop: '4px', borderTop: '1px dashed #f1f5f9' }}>
                      <span style={{ fontWeight: 700, fontFamily: 'monospace', color: '#0f172a' }}>{formatZAR(val)}</span>
                      <span style={{ color: paid > 0 ? '#059669' : '#94a3b8', fontSize: '11px', fontWeight: 600 }}>
                        Paid: {formatZAR(paid)}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: '#64748b', flexWrap: 'wrap', gap: '4px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        <User size={11} /> {dp.designer_name || f.projectPm || 'Unassigned'}
                      </span>
                      {totalDeliv > 0 && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: doneDeliv === totalDeliv ? '#059669' : '#475569', fontWeight: 600 }}>
                          <CheckCircle2 size={11} /> {doneDeliv}/{totalDeliv}
                        </span>
                      )}
                      {dp.target_date && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          <Calendar size={11} /> {dp.target_date}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        );
      })}
    </div>
  );
}
