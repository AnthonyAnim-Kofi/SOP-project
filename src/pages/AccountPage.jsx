import { useState, useEffect } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { FiShield, FiKey, FiMail, FiUser, FiCalendar, FiClock } from 'react-icons/fi';

export default function AccountPage() {
  const { user, login } = useAuth();
  const [sales, setSales] = useState([]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ fullName: user?.fullName || '', username: user?.username || '' });
  const [pwModal, setPwModal] = useState(false);
  const [pwForm, setPwForm] = useState({ current: '', new1: '', new2: '' });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get('/sales').then(all => {
      setSales(all.filter(s => s.userId === user?.id));
    }).catch(() => {});
  }, [user]);

  const todaySales = sales.filter(s => new Date(s.date).toDateString() === new Date().toDateString());
  const totalRevenue = sales.reduce((sum, s) => sum + s.total, 0);

  const handleUpdateProfile = async () => {
    if (!form.fullName.trim()) return;
    try {
      await api.put(`/users/${user.id}`, { fullName: form.fullName, username: form.username });
      // Re-validate session to get updated user data
      const updatedUser = await api.me();
      localStorage.setItem('pos_user', JSON.stringify(updatedUser));
      // Reload the page to reflect changes
      window.location.reload();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleChangePassword = async () => {
    if (pwForm.new1 !== pwForm.new2) { setMsg('Passwords do not match'); return; }
    if (pwForm.new1.length < 4) { setMsg('Password must be at least 4 characters'); return; }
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
        {msg && (
          <div style={{
            padding: '10px 16px', borderRadius: 'var(--radius-sm)', marginBottom: 20, fontSize: '0.85rem', fontWeight: 600, textAlign: 'center',
            background: msg.includes('incorrect') || msg.includes('match') || msg.includes('must') ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)',
            border: `1px solid ${msg.includes('incorrect') || msg.includes('match') || msg.includes('must') ? 'rgba(239,68,68,0.3)' : 'rgba(16,185,129,0.3)'}`,
            color: msg.includes('incorrect') || msg.includes('match') || msg.includes('must') ? 'var(--accent-danger)' : 'var(--accent-success)',
          }}>{msg}</div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 24 }}>
          {/* Profile Card */}
          <div className="card">
            <div style={{ textAlign: 'center', padding: '8px 0 16px' }}>
              <div style={{
                width: 80, height: 80, borderRadius: 'var(--radius-full)', margin: '0 auto 16px',
                background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
                display: 'grid', placeItems: 'center', fontSize: '2rem', fontWeight: 800, color: 'white',
              }}>
                {user?.fullName?.[0] || 'U'}
              </div>
              {editing ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                  <input className="form-input" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} placeholder="Full Name" style={{ textAlign: 'center' }} />
                  <input className="form-input" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} placeholder="Username" style={{ textAlign: 'center' }} />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => setEditing(false)} style={{ flex: 1 }}>Cancel</button>
                    <button className="btn btn-primary btn-sm" onClick={handleUpdateProfile} style={{ flex: 1 }}>Save</button>
                  </div>
                </div>
              ) : (
                <>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{user?.fullName}</h3>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 8 }}>@{user?.username}</p>
                  <span className={`badge ${roleColors[user?.role] || 'badge-info'}`} style={{ textTransform: 'capitalize' }}>{user?.role}</span>
                </>
              )}
            </div>
            <div style={{ borderTop: '1px solid var(--border-subtle)', padding: '16px 0 0' }}>
              <div style={{ display: 'flex', gap: 8 }}>
                {!editing && <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)} style={{ flex: 1 }}><FiUser /> Edit Profile</button>}
                <button className="btn btn-ghost btn-sm" onClick={() => setPwModal(true)} style={{ flex: 1 }}><FiKey /> Change Password</button>
              </div>
            </div>
          </div>

          {/* Activity & Stats */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div className="stat-cards" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              <div className="stat-card">
                <div className="stat-icon blue"><FiClock /></div>
                <div>
                  <div className="stat-value">{todaySales.length}</div>
                  <div className="stat-label">Today's Transactions</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon green"><FiCalendar /></div>
                <div>
                  <div className="stat-value">{sales.length}</div>
                  <div className="stat-label">Total Transactions</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon cyan"><span>GH₵</span></div>
                <div>
                  <div className="stat-value">GH₵{totalRevenue.toFixed(2)}</div>
                  <div className="stat-label">Total Revenue</div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title"><FiShield style={{ marginRight: 8, verticalAlign: 'middle' }} /> Account Details</div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div style={{ padding: '12px 16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Full Name</div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{user?.fullName}</div>
                </div>
                <div style={{ padding: '12px 16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Username</div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>@{user?.username}</div>
                </div>
                <div style={{ padding: '12px 16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Role</div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)', textTransform: 'capitalize' }}>{user?.role}</div>
                </div>
                <div style={{ padding: '12px 16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>User ID</div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>#{user?.id}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Change Password Modal */}
      {pwModal && (
        <div className="modal-overlay" onClick={() => setPwModal(false)}>
          <div className="modal animate-in" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Change Password</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setPwModal(false)}>✕</button>
            </div>
            {msg && <div style={{
              padding: '10px 14px', borderRadius: 'var(--radius-sm)', marginBottom: 16, fontSize: '0.82rem', textAlign: 'center',
              background: msg.includes('updated') ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
              border: `1px solid ${msg.includes('updated') ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
              color: msg.includes('updated') ? 'var(--accent-success)' : 'var(--accent-danger)',
            }}>{msg}</div>}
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
