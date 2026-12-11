import React from 'react';

export default function SalesTrackerImportProgressModal({
  importProgress,
}) {
  return (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1400
        }}>
          <div style={{ width: '100%', maxWidth: '450px', padding: '30px', textAlign: 'center', color: '#fff' }}>
            <span style={{ fontSize: '40px', display: 'block', animation: 'spin 4s linear infinite', marginBottom: '20px' }}>⏳</span>
            <h3 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 10px 0' }}>Syncing Database Records</h3>
            <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', margin: '0 0 20px 0' }}>
              {importProgress.statusText}
            </p>

            <div style={{ height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden', marginBottom: '10px' }}>
              <div 
                style={{ 
                  height: '100%', 
                  width: `${importProgress.percent}%`, 
                  background: 'var(--primary-color, #3b82f6)', 
                  transition: 'width 0.3s ease',
                  boxShadow: '0 0 10px rgba(59, 130, 246, 0.5)'
                }} 
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'rgba(255,255,255,0.5)', marginBottom: '20px' }}>
              <span>Please do not close this browser tab</span>
              <span>{importProgress.percent}% Complete</span>
            </div>

            <button
              type="button"
              className="btn btn-sm"
              style={{ background: 'rgba(239, 68, 68, 0.2)', border: '1px solid rgba(239, 68, 68, 0.4)', color: 'var(--text-danger)', padding: '6px 16px', fontSize: '12px' }}
              onClick={() => {
                if (window.currentImportAbortController) {
                  window.currentImportAbortController();
                }
              }}
            >
              🛑 Stop / Cancel Import
            </button>
          </div>
        </div>
  );
}
