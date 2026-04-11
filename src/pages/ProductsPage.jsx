import { useState, useRef, useEffect, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { safeStopHtml5Qrcode } from '../lib/html5qrcodeSafe';
import api from '../api';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiPackage, FiCamera, FiX, FiSmartphone } from 'react-icons/fi';

/* ── Inline Barcode Scanner ── */
function BarcodeScanner({ onScan, onClose }) {
  const scannerRef = useRef(null);
  const readerRef = useRef(null);
  const [error, setError] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const startScanner = async () => {
      await new Promise(r => setTimeout(r, 150));
      if (cancelled || !readerRef.current) return;
      try {
        const scanner = new Html5Qrcode('product-barcode-reader', {
          formatsToSupport: [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16],
          experimentalFeatures: { useBarCodeDetectorIfSupported: true },
        });
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 15, qrbox: { width: 280, height: 150 }, disableFlip: false },
          (decodedText) => {
            const s = scanner;
            scannerRef.current = null;
            void safeStopHtml5Qrcode(s).finally(() => onScan(decodedText));
          },
          () => {}
        );
        if (!cancelled) setScanning(true);
      } catch (err) {
        if (!cancelled) setError(typeof err === 'string' ? err : 'Could not start camera. Check permissions.');
      }
    };
    startScanner();
    return () => {
      cancelled = true;
      const s = scannerRef.current;
      scannerRef.current = null;
      void safeStopHtml5Qrcode(s);
    };
  }, [onScan]);

  const handleClose = () => {
    const s = scannerRef.current;
    scannerRef.current = null;
    void safeStopHtml5Qrcode(s).finally(() => onClose());
  };

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) handleClose(); }}>
      <div className="modal animate-in" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
        <div className="modal-header"><h3>📷 Scan Barcode</h3><button className="btn btn-ghost btn-sm" onClick={handleClose}>✕</button></div>
        <div
          id="product-barcode-reader"
          ref={readerRef}
          style={{
            width: '100%', minHeight: 280, borderRadius: 'var(--radius-md)',
            overflow: 'hidden', marginBottom: 16, background: '#000', position: 'relative',
          }}
        />
        <style>{`
          #product-barcode-reader video { width: 100% !important; height: auto !important; object-fit: cover !important; display: block !important; }
          #product-barcode-reader img[alt="Info icon"] { display: none !important; }
          #product-barcode-reader > div { max-width: 100% !important; }
        `}</style>
        {scanning && <div style={{ textAlign: 'center', padding: '6px 12px', marginBottom: 12, borderRadius: 'var(--radius-sm)', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', color: 'var(--accent-success)', fontSize: '0.78rem', fontWeight: 600 }}>🔍 Scanning… point camera at a barcode</div>}
        {error && <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', marginBottom: 12, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: 'var(--accent-danger)', fontSize: '0.78rem' }}>{error}</div>}
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.78rem', margin: '0 0 12px' }}>Or enter barcode manually</p>
        <div style={{ display: 'flex', gap: 8 }}>
          <input className="form-input" placeholder="Type barcode…" value={manualCode} onChange={e => setManualCode(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && manualCode.trim()) { handleClose(); onScan(manualCode.trim()); } }} style={{ flex: 1 }} />
          <button className="btn btn-primary" disabled={!manualCode.trim()} onClick={() => { handleClose(); onScan(manualCode.trim()); }}>Add</button>
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [modal, setModal] = useState(null);
  const [showScanner, setShowScanner] = useState(false);

  const loadProducts = () => { api.get('/products').then(setProducts).catch(() => {}); };
  useEffect(loadProducts, []);

  const categories = ['All', ...new Set(products.map(p => p.category).filter(Boolean))];
  const filtered = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.barcode?.includes(search);
    const matchCat = catFilter === 'All' || p.category === catFilter;
    return matchSearch && matchCat;
  });

  const [form, setForm] = useState({ name: '', category: '', barcode: '', price: '', quantity: '', supplier: '', image: '' });

  const openAdd = () => { setForm({ name: '', category: '', barcode: '', price: '', quantity: '', supplier: '', image: '' }); setModal('add'); };
  const openEdit = (p) => { setForm({ ...p, price: String(p.price), quantity: String(p.quantity) }); setModal(p); };

  const handleSave = async () => {
    const data = { ...form, price: parseFloat(form.price), quantity: parseInt(form.quantity) };
    try {
      if (modal === 'add') {
        await api.post('/products', data);
      } else {
        await api.put(`/products/${modal.id}`, data);
      }
      setModal(null);
      loadProducts();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (confirm('Delete this product?')) {
      await api.delete(`/products/${id}`);
      loadProducts();
    }
  };

  const handleBarcodeScan = useCallback((code) => {
    setForm(prev => ({ ...prev, barcode: code }));
    setShowScanner(false);
  }, []);

  /* ── Remote Scanner Polling ── */
  const [remoteScannerActive, setRemoteScannerActive] = useState(false);
  const lastPollTimeRef = useRef(Date.now());

  useEffect(() => {
    if (!modal) return;

    let interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/scan?since=${lastPollTimeRef.current}`);
        if (res.ok) {
          const data = await res.json();
          setRemoteScannerActive(true);
          if (data.scans && data.scans.length > 0) {
            data.scans.forEach(scan => {
              if (scan.time > lastPollTimeRef.current) {
                lastPollTimeRef.current = scan.time;
                handleBarcodeScan(scan.barcode);
              }
            });
          }
        }
      } catch (err) {
        setRemoteScannerActive(false);
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [modal, handleBarcodeScan]);

  return (
    <>
      <div className="page-body animate-in">
        <div className="toolbar">
          <div className="search-bar" style={{ flex: 1 }}>
            <FiSearch className="search-icon" />
            <input className="form-input" placeholder="Search by name or barcode…" value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 40 }} />
          </div>
          <select className="form-select" value={catFilter} onChange={e => setCatFilter(e.target.value)} style={{ width: 180 }}>
            {categories.map(c => <option key={c}>{c}</option>)}
          </select>
          <button className="btn btn-primary" onClick={openAdd}><FiPlus /> Add Product</button>
        </div>

        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th><th>Name</th><th>Category</th><th>Barcode</th>
                  <th>Price</th><th>Stock</th><th>Supplier</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No products found</td></tr>
                ) : filtered.map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>#{p.id}</td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</td>
                    <td><span className="badge badge-purple">{p.category}</span></td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{p.barcode}</td>
                    <td style={{ fontWeight: 600, color: 'var(--accent-success)' }}>GH₵{p.price?.toFixed(2)}</td>
                    <td>
                      <span className={`badge ${p.quantity <= 5 ? 'badge-danger' : p.quantity <= 10 ? 'badge-warning' : 'badge-success'}`}>
                        {p.quantity}
                      </span>
                    </td>
                    <td>{p.supplier}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(p)}><FiEdit2 /></button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id)}><FiTrash2 /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal animate-in" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{modal === 'add' ? 'Add Product' : 'Edit Product'}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="input-row">
              <div className="form-group">
                <label>Product Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Coca-Cola 500ml" />
              </div>
              <div className="form-group">
                <label>Category</label>
                <input className="form-input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="e.g. Beverages" />
              </div>
            </div>
            <div className="input-row">
              <div className="form-group">
                <label>Barcode</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="form-input"
                    value={form.barcode}
                    onChange={e => setForm({ ...form, barcode: e.target.value })}
                    placeholder="e.g. 5449000000996"
                    style={{ flex: 1, fontFamily: 'monospace' }}
                  />
                  {remoteScannerActive && (
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 4, padding: '0 8px',
                      borderRadius: 'var(--radius-sm)', background: 'rgba(16,185,129,0.1)',
                      border: '1px solid rgba(16,185,129,0.3)', color: 'var(--accent-success)',
                      fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap'
                    }}>
                      <FiSmartphone /> Phone
                    </div>
                  )}
                  <button
                    className="btn btn-ghost btn-sm"
                    type="button"
                    onClick={() => setShowScanner(true)}
                    title="Scan barcode with camera"
                    style={{
                      display: 'flex', alignItems: 'center', gap: 4,
                      background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)',
                      color: 'var(--accent-primary)', fontWeight: 600, fontSize: '0.75rem',
                      padding: '6px 12px', borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <FiCamera style={{ fontSize: '1rem' }} /> Scan
                  </button>
                </div>
                {form.barcode && (
                  <div style={{ marginTop: 4, fontSize: '0.7rem', color: 'var(--accent-success)', fontWeight: 600 }}>
                    ✅ Barcode: {form.barcode}
                  </div>
                )}
              </div>
              <div className="form-group">
                <label>Supplier</label>
                <input className="form-input" value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })} placeholder="e.g. Coca-Cola Co." />
              </div>
            </div>
            <div className="input-row">
              <div className="form-group">
                <label>Price (GH₵)</label>
                <input className="form-input" type="number" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="0.00" />
              </div>
              <div className="form-group">
                <label>Stock Quantity</label>
                <input className="form-input" type="number" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} placeholder="0" />
              </div>
            </div>
            <div className="form-group" style={{ marginTop: 4 }}>
              <label>Image URL (optional)</label>
              <input className="form-input" value={form.image || ''} onChange={e => setForm({ ...form, image: e.target.value })} placeholder="https://example.com/image.jpg" />
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={!form.name || !form.price}>
                {modal === 'add' ? 'Add Product' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showScanner && (
        <BarcodeScanner
          onScan={handleBarcodeScan}
          onClose={() => setShowScanner(false)}
        />
      )}
    </>
  );
}
