import { useState, useEffect } from 'react';
import api from '../api';
import { FiDownload, FiUpload, FiDatabase, FiTrash2, FiCheck, FiAlertTriangle } from 'react-icons/fi';

function DatabaseStat({ tableName, count }) {
  return (
    <div style={{ background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', padding: '14px 16px', textAlign: 'center' }}>
      <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-primary)' }}>{count}</div>
      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{tableName}</div>
    </div>
  );
}

export default function BackupPage() {
  const [status, setStatus] = useState('');
  const [stats, setStats] = useState({});

  const loadStats = () => { api.get('/backup/stats').then(setStats).catch(() => {}); };
  useEffect(loadStats, []);

  const exportData = async () => {
    try {
      const data = await api.get('/backup/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pos-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatus('Backup exported successfully!');
    } catch (err) {
      setStatus('Export failed: ' + err.message);
    }
  };

  const importData = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (confirm('This will replace all existing data. Continue?')) {
        await api.post('/backup/import', data);
        setStatus('Data restored successfully!');
        loadStats();
      }
    } catch (err) {
      setStatus('Import failed: ' + err.message);
    }
    e.target.value = '';
  };

  const clearAll = async () => {
    if (confirm('WARNING: This will delete ALL data and re-seed defaults. This cannot be undone. Continue?')) {
      try {
        await api.post('/backup/reset');
        setStatus('All data cleared and re-seeded. Refresh the page.');
        loadStats();
      } catch (err) {
        setStatus('Reset failed: ' + err.message);
      }
    }
  };

  return (
    <>
      <div className="page-body animate-in">
        {status && (
          <div className="card" style={{ marginBottom: 24, borderColor: status.includes('failed') ? 'rgba(239,68,68,0.3)' : 'rgba(16,185,129,0.3)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {status.includes('failed') ? <FiAlertTriangle style={{ color: 'var(--accent-danger)' }} /> : <FiCheck style={{ color: 'var(--accent-success)' }} />}
              <span>{status}</span>
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24 }}>
          <div className="card" style={{ textAlign: 'center' }}>
            <div className="stat-icon blue" style={{ width: 64, height: 64, fontSize: '1.5rem', margin: '0 auto 16px', borderRadius: 'var(--radius-lg)' }}>
              <FiDownload />
            </div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 8 }}>Export Backup</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
              Download all POS data as a JSON file for safekeeping.
            </p>
            <button className="btn btn-primary" onClick={exportData} style={{ width: '100%', justifyContent: 'center' }}>
              <FiDownload /> Export Data
            </button>
          </div>

          <div className="card" style={{ textAlign: 'center' }}>
            <div className="stat-icon green" style={{ width: 64, height: 64, fontSize: '1.5rem', margin: '0 auto 16px', borderRadius: 'var(--radius-lg)' }}>
              <FiUpload />
            </div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 8 }}>Restore Backup</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
              Import a previously exported backup JSON file.
            </p>
            <label className="btn btn-success" style={{ width: '100%', justifyContent: 'center', cursor: 'pointer' }}>
              <FiUpload /> Import Data
              <input type="file" accept=".json" onChange={importData} style={{ display: 'none' }} />
            </label>
          </div>

          <div className="card" style={{ textAlign: 'center' }}>
            <div className="stat-icon red" style={{ width: 64, height: 64, fontSize: '1.5rem', margin: '0 auto 16px', borderRadius: 'var(--radius-lg)' }}>
              <FiTrash2 />
            </div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 8 }}>Reset Database</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
              Delete all data and start fresh. This cannot be undone.
            </p>
            <button className="btn btn-danger" onClick={clearAll} style={{ width: '100%', justifyContent: 'center' }}>
              <FiTrash2 /> Reset All Data
            </button>
          </div>
        </div>

        <div className="card" style={{ marginTop: 24 }}>
          <div className="card-header">
            <div className="card-title"><FiDatabase style={{ marginRight: 8, verticalAlign: 'middle' }} /> Database Information</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 16 }}>
            {['users', 'products', 'customers', 'sales', 'saleItems', 'inventory', 'payments'].map(table => (
              <DatabaseStat key={table} tableName={table} count={stats[table] || 0} />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
