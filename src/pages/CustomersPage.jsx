import { useState, useEffect } from 'react';
import api from '../api';
import { FiSearch, FiPlus, FiEdit2, FiTrash2, FiUsers, FiAward } from 'react-icons/fi';

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [sales, setSales] = useState([]);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', loyaltyPoints: 0 });

  const loadData = () => {
    api.get('/customers').then(setCustomers).catch(() => {});
    api.get('/sales').then(setSales).catch(() => {});
  };
  useEffect(loadData, []);

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) || c.phone?.includes(search) || c.email?.toLowerCase().includes(search.toLowerCase())
  );

  const getCustomerSales = (customerId) => sales.filter(s => s.customerId === customerId);
  const getCustomerTotal = (customerId) => getCustomerSales(customerId).reduce((sum, s) => sum + s.total, 0);

  const openAdd = () => { setForm({ name: '', phone: '', email: '', address: '', loyaltyPoints: 0 }); setModal('add'); };
  const openEdit = (c) => { setForm({ ...c }); setModal(c); };

  const handleSave = async () => {
    try {
      if (modal === 'add') {
        await api.post('/customers', { ...form, loyaltyPoints: parseInt(form.loyaltyPoints) || 0 });
      } else {
        await api.put(`/customers/${modal.id}`, { ...form, loyaltyPoints: parseInt(form.loyaltyPoints) || 0 });
      }
      setModal(null);
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (confirm('Delete this customer?')) {
      await api.delete(`/customers/${id}`);
      loadData();
    }
  };

  return (
    <>
      <div className="page-body animate-in">
        <div className="stat-cards">
          <div className="stat-card">
            <div className="stat-icon cyan"><FiUsers /></div>
            <div>
              <div className="stat-value">{customers.length}</div>
              <div className="stat-label">Total Customers</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><FiAward /></div>
            <div>
              <div className="stat-value">{customers.reduce((sum, c) => sum + (c.loyaltyPoints || 0), 0)}</div>
              <div className="stat-label">Total Loyalty Points</div>
            </div>
          </div>
        </div>

        <div className="toolbar">
          <div className="search-bar" style={{ flex: 1 }}>
            <FiSearch className="search-icon" />
            <input className="form-input" placeholder="Search customers…" value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 40 }} />
          </div>
          <button className="btn btn-primary" onClick={openAdd}><FiPlus /> Add Customer</button>
        </div>

        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr><th>ID</th><th>Name</th><th>Phone</th><th>Email</th><th>Purchases</th><th>Total Spent</th><th>Loyalty Pts</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No customers found</td></tr>
                ) : filtered.map(c => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>#{c.id}</td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{c.name}</td>
                    <td>{c.phone || '—'}</td>
                    <td>{c.email || '—'}</td>
                    <td>{getCustomerSales(c.id).length}</td>
                    <td style={{ fontWeight: 600, color: 'var(--accent-success)' }}>GH₵{getCustomerTotal(c.id).toFixed(2)}</td>
                    <td><span className="badge badge-purple">{c.loyaltyPoints || 0}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(c)}><FiEdit2 /></button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)}><FiTrash2 /></button>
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
              <h3>{modal === 'add' ? 'Add Customer' : 'Edit Customer'}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="input-row">
              <div className="form-group">
                <label>Full Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="John Doe" />
              </div>
              <div className="form-group">
                <label>Phone Number</label>
                <input className="form-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+1 234 567 890" />
              </div>
            </div>
            <div className="input-row">
              <div className="form-group">
                <label>Email</label>
                <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="john@email.com" />
              </div>
              <div className="form-group">
                <label>Loyalty Points</label>
                <input className="form-input" type="number" value={form.loyaltyPoints} onChange={e => setForm({ ...form, loyaltyPoints: e.target.value })} placeholder="0" />
              </div>
            </div>
            <div className="form-group">
              <label>Address</label>
              <input className="form-input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="123 Main St" />
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={!form.name}>{modal === 'add' ? 'Add Customer' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
