import { useState, useEffect } from 'react';
import api from '../api';
import { FiSearch, FiAlertTriangle, FiPlus, FiMinus } from 'react-icons/fi';

export default function InventoryPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustType, setAdjustType] = useState('add');

  const loadProducts = () => { api.get('/products').then(setProducts).catch(() => {}); };
  useEffect(loadProducts, []);

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const totalValue = products.reduce((sum, p) => sum + p.price * p.quantity, 0);
  const lowStock = products.filter(p => p.quantity <= 10);
  const outOfStock = products.filter(p => p.quantity <= 0);

  const handleAdjust = async () => {
    if (!modal || !adjustQty) return;
    const qty = parseInt(adjustQty);
    const adjustment = adjustType === 'add' ? qty : -qty;
    try {
      await api.post('/inventory/adjust', {
        productId: modal.id,
        adjustment,
        reason: adjustReason || 'Manual adjustment',
      });
      setModal(null);
      setAdjustQty('');
      setAdjustReason('');
      loadProducts();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <>
      <div className="page-body animate-in">
        <div className="stat-cards">
          <div className="stat-card">
            <div className="stat-icon blue"><FiPlus /></div>
            <div>
              <div className="stat-value">{products.length}</div>
              <div className="stat-label">Total Products</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><span>GH₵</span></div>
            <div>
              <div className="stat-value">GH₵{totalValue.toFixed(0)}</div>
              <div className="stat-label">Inventory Value</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon orange"><FiAlertTriangle /></div>
            <div>
              <div className="stat-value">{lowStock.length}</div>
              <div className="stat-label">Low Stock Items</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon red"><FiMinus /></div>
            <div>
              <div className="stat-value">{outOfStock.length}</div>
              <div className="stat-label">Out of Stock</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Inventory Status</div>
            <div className="search-bar" style={{ width: 280 }}>
              <FiSearch className="search-icon" />
              <input className="form-input" placeholder="Search products…" value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 40 }} />
            </div>
          </div>
          <div className="table-container">
            <table>
              <thead>
                <tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Value</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</td>
                    <td>{p.category}</td>
                    <td>GH₵{p.price.toFixed(2)}</td>
                    <td style={{ fontWeight: 600 }}>{p.quantity}</td>
                    <td>GH₵{(p.price * p.quantity).toFixed(2)}</td>
                    <td>
                      <span className={`badge ${p.quantity <= 0 ? 'badge-danger' : p.quantity <= 10 ? 'badge-warning' : 'badge-success'}`}>
                        {p.quantity <= 0 ? 'Out of Stock' : p.quantity <= 10 ? 'Low Stock' : 'In Stock'}
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-ghost btn-sm" onClick={() => setModal(p)}>Adjust</button>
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
              <h3>Adjust Stock — {modal.name}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}>✕</button>
            </div>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>Current stock: <strong>{modal.quantity}</strong></p>
            <div className="form-group">
              <label>Adjustment Type</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className={`btn ${adjustType === 'add' ? 'btn-success' : 'btn-ghost'}`} style={{ flex: 1, justifyContent: 'center' }} onClick={() => setAdjustType('add')}>
                  <FiPlus /> Add Stock
                </button>
                <button className={`btn ${adjustType === 'subtract' ? 'btn-danger' : 'btn-ghost'}`} style={{ flex: 1, justifyContent: 'center' }} onClick={() => setAdjustType('subtract')}>
                  <FiMinus /> Remove Stock
                </button>
              </div>
            </div>
            <div className="form-group">
              <label>Quantity</label>
              <input className="form-input" type="number" min="1" value={adjustQty} onChange={e => setAdjustQty(e.target.value)} placeholder="Enter quantity" />
            </div>
            <div className="form-group">
              <label>Reason</label>
              <input className="form-input" value={adjustReason} onChange={e => setAdjustReason(e.target.value)} placeholder="e.g. Supplier restock, damaged goods" />
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdjust} disabled={!adjustQty}>Apply Adjustment</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
