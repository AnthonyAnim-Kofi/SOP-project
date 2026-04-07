import { useState, useEffect } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { FiPlus, FiEdit2, FiTrash2, FiUsers, FiShield, FiKey, FiEye, FiEyeOff } from 'react-icons/fi';

export default function SettingsPage() {
  const { user, hasRole } = useAuth();
  const [users, setUsers] = useState([]);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({ username: '', fullName: '', role: 'cashier', password: '' });
  const [pwModal, setPwModal] = useState(false);
  const [pwForm, setPwForm] = useState({ current: '', new1: '', new2: '' });
  const [msg, setMsg] = useState('');
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const togglePassword = (id) => setVisiblePasswords(prev => ({ ...prev, [id]: !prev[id] }));

   /* ── Paystack settings ── */
  const envPaystackKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || '';
  const [paystackKey, setPaystackKey] = useState(localStorage.getItem('paystack_public_key') || '');
  const [showKey, setShowKey] = useState(false);
  const [paystackMsg, setPaystackMsg] = useState('');
  const activePaystackKey = envPaystackKey || paystackKey;

  const loadUsers = () => { api.get('/users').then(setUsers).catch(() => {}); };
  useEffect(loadUsers, []);

  const savePaystackKey = () => {
    localStorage.setItem('paystack_public_key', paystackKey.trim());
    setPaystackMsg('Paystack key saved successfully!');
    setTimeout(() => setPaystackMsg(''), 2500);
  };

  const openAdd = () => {
    setForm({ username: '', fullName: '', role: 'cashier', password: '' });
    setModal('add');
  };

  const openEdit = (u) => {
    setForm({ username: u.username, fullName: u.fullName, role: u.role, password: '' });
    setModal(u);
  };

  const handleSaveUser = async () => {
    try {
      if (modal === 'add') {
        if (!form.password) return;
        await api.post('/users', form);
      } else {
        const update = { username: form.username, fullName: form.fullName, role: form.role };
        if (form.password) update.password = form.password;
        await api.put(`/users/${modal.id}`, update);
      }
      setModal(null);
      loadUsers();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteUser = async (id) => {
    if (id === user.id) return alert('Cannot delete your own account!');
    if (confirm('Delete this user?')) {
      await api.delete(`/users/${id}`);
      loadUsers();
    }
  };

  const handleChangePassword = async () => {
    if (pwForm.new1 !== pwForm.new2) { setMsg('Passwords do not match'); return; }
    if (pwForm.new1.length < 4) { setMsg('Password too short'); return; }
    try {
      await api.put(`/users/${user.id}/password`, { currentPassword: pwForm.current, newPassword: pwForm.new1 });
      setMsg('Password updated!');
      setPwForm({ current: '', new1: '', new2: '' });
      setTimeout(() => { setPwModal(false); setMsg(''); }, 1500);
    } catch (err) {
      setMsg(err.message);
    }
  };

  const roleColors = { admin: 'badge-danger', manager: 'badge-warning', cashier: 'badge-info' };

  return (
    <>
      <div className="page-body animate-in">
        {/* My Account */}
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-header">
            <div className="card-title"><FiShield style={{ marginRight: 8, verticalAlign: 'middle' }} /> My Account</div>
            <button className="btn btn-ghost btn-sm" onClick={() => setPwModal(true)}><FiKey /> Change Password</button>
          </div>
          <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
            <div style={{ width: 64, height: 64, borderRadius: 'var(--radius-full)', background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))', display: 'grid', placeItems: 'center', fontSize: '1.5rem', fontWeight: 700, color: 'white' }}>
              {user?.fullName?.[0] || 'U'}
            </div>
            <div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>{user?.fullName}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>@{user?.username}</div>
              <span className={`badge ${roleColors[user?.role] || 'badge-info'}`} style={{ marginTop: 4 }}>{user?.role}</span>
            </div>
          </div>
        </div>

        {/* Payment Gateway */}
        {hasRole('admin') && (
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-header">
              <div className="card-title">🔒 Payment Gateway (Paystack)</div>
              {activePaystackKey && (
                <span className="badge badge-success" style={{ fontSize: '0.7rem' }}>
                  {activePaystackKey.startsWith('pk_live') ? '🟢 Live' : '🟡 Test'} — Active
                </span>
              )}
            </div>

            <div style={{
              padding: '12px 16px', borderRadius: 'var(--radius-sm)', marginBottom: 16,
              background: envPaystackKey ? 'rgba(16,185,129,0.08)' : 'rgba(245,158,11,0.08)',
              border: `1px solid ${envPaystackKey ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)'}`,
            }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: 4, color: envPaystackKey ? 'var(--accent-success)' : 'var(--accent-warning)' }}>
                {envPaystackKey ? '✅ Key loaded from .env file' : '⚠️ No key in .env file'}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                {envPaystackKey
                  ? <>Using <code style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: 4 }}>VITE_PAYSTACK_PUBLIC_KEY</code> from your <code style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: 4 }}>.env</code> file. The key below is an optional override.</>
                  : <>Add <code style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: 4 }}>VITE_PAYSTACK_PUBLIC_KEY=pk_live_xxx</code> to your <code style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: 4 }}>.env</code> file, or enter it manually below.</>
                }
              </div>
            </div>

            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 16, lineHeight: 1.6 }}>
              {envPaystackKey ? 'You can override the .env key by entering a different key below.' : 'Enter your Paystack public key to enable online card payments and mobile money — MTN MoMo, AirtelTigo Cash, and Telecel Cash.'}
              {' '}Get your key from <strong>dashboard.paystack.com</strong> → Settings → API Keys &amp; Webhooks.
            </p>

            <div className="form-group" style={{ marginBottom: 12 }}>
              <label>{envPaystackKey ? 'Manual Override Key (optional)' : 'Paystack Public Key'}</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="form-input"
                  type={showKey ? 'text' : 'password'}
                  value={paystackKey}
                  onChange={e => setPaystackKey(e.target.value)}
                  placeholder="pk_live_xxxx… or pk_test_xxxx…"
                  style={{ flex: 1, fontFamily: 'monospace', fontSize: '0.82rem' }}
                />
                <button className="btn btn-ghost btn-sm" title={showKey ? 'Hide' : 'Show'} onClick={() => setShowKey(!showKey)}>
                  {showKey ? '🙈' : '👁'}
                </button>
              </div>
              {paystackKey && (
                <div style={{ marginTop: 6, fontSize: '0.75rem', fontWeight: 600, color: paystackKey.startsWith('pk_live') ? 'var(--accent-success)' : 'var(--accent-warning)' }}>
                  {paystackKey.startsWith('pk_live') ? '🟢 Live Mode' : '🟡 Test Mode (use pk_live_ for production)'}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button className="btn btn-primary btn-sm" onClick={savePaystackKey} disabled={!paystackKey.trim()}>Save Key</button>
              {localStorage.getItem('paystack_public_key') && (
                <button className="btn btn-danger btn-sm" onClick={() => { localStorage.removeItem('paystack_public_key'); setPaystackKey(''); setPaystackMsg('Key removed.'); }}>Remove</button>
              )}
              {paystackMsg && <span style={{ fontSize: '0.82rem', color: 'var(--accent-success)', fontWeight: 600 }}>{paystackMsg}</span>}
            </div>
          </div>
        )}

        {/* User Management */}
        {hasRole('admin') && (
          <div className="card">
            <div className="card-header">
              <div className="card-title"><FiUsers style={{ marginRight: 8, verticalAlign: 'middle' }} /> User Management</div>
              <button className="btn btn-primary btn-sm" onClick={openAdd}><FiPlus /> Add User</button>
            </div>
            <div className="table-container">
              <table>
                <thead><tr><th>ID</th><th>Username</th><th>Full Name</th><th>Password</th><th>Role</th><th>Created</th><th>Actions</th></tr></thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600 }}>#{u.id}</td>
                      <td style={{ fontFamily: 'monospace' }}>{u.username}</td>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{u.fullName}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontFamily: 'monospace', fontSize: '0.82rem', color: visiblePasswords[u.id] ? 'var(--accent-primary)' : 'var(--text-muted)', minWidth: 70 }}>
                            {visiblePasswords[u.id]
                              ? (u.plainPassword || '—')
                              : '••••••••'}
                          </span>
                          <button
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '2px 5px', fontSize: '0.72rem' }}
                            onClick={() => togglePassword(u.id)}
                            title={visiblePasswords[u.id] ? 'Hide password' : 'Show password'}
                          >
                            {visiblePasswords[u.id] ? <FiEyeOff /> : <FiEye />}
                          </button>
                        </div>
                        {visiblePasswords[u.id] && !u.plainPassword && (
                          <div style={{ fontSize: '0.68rem', color: 'var(--accent-warning)', marginTop: 2 }}>Password was set before tracking — reset to view</div>
                        )}
                      </td>
                      <td><span className={`badge ${roleColors[u.role] || 'badge-info'}`}>{u.role}</span></td>
                      <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(u)}><FiEdit2 /></button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDeleteUser(u.id)} disabled={u.id === user.id}><FiTrash2 /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit User Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal animate-in" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{modal === 'add' ? 'Add User' : 'Edit User'}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="input-row">
              <div className="form-group">
                <label>Username</label>
                <input className="form-input" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} placeholder="username" />
              </div>
              <div className="form-group">
                <label>Full Name</label>
                <input className="form-input" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} placeholder="John Doe" />
              </div>
            </div>
            <div className="input-row">
              <div className="form-group">
                <label>Role</label>
                <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                  <option value="admin">Admin</option>
                  <option value="manager">Manager</option>
                  <option value="cashier">Cashier</option>
                </select>
              </div>
              <div className="form-group">
                <label>{modal === 'add' ? 'Password' : 'New Password (optional)'}</label>
                <input className="form-input" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder={modal === 'add' ? 'Required' : 'Leave blank to keep'} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveUser} disabled={!form.username || !form.fullName || (modal === 'add' && !form.password)}>
                {modal === 'add' ? 'Create User' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {pwModal && (
        <div className="modal-overlay" onClick={() => setPwModal(false)}>
          <div className="modal animate-in" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Change Password</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setPwModal(false)}>✕</button>
            </div>
            {msg && <div className={`error-msg`} style={{ background: msg.includes('updated') ? 'rgba(16,185,129,0.1)' : undefined, borderColor: msg.includes('updated') ? 'rgba(16,185,129,0.3)' : undefined, color: msg.includes('updated') ? 'var(--accent-success)' : 'var(--accent-danger)', marginBottom: 16, padding: '10px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid', fontSize: '0.82rem', textAlign: 'center' }}>{msg}</div>}
            <div className="form-group">
              <label>Current Password</label>
              <input className="form-input" type="password" value={pwForm.current} onChange={e => setPwForm({ ...pwForm, current: e.target.value })} />
            </div>
            <div className="form-group">
              <label>New Password</label>
              <input className="form-input" type="password" value={pwForm.new1} onChange={e => setPwForm({ ...pwForm, new1: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Confirm New Password</label>
              <input className="form-input" type="password" value={pwForm.new2} onChange={e => setPwForm({ ...pwForm, new2: e.target.value })} />
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setPwModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleChangePassword} disabled={!pwForm.current || !pwForm.new1 || !pwForm.new2}>Update Password</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
