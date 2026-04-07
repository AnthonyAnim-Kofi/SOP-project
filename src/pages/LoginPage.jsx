import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { FiLock, FiUser, FiShield, FiBarChart2, FiPackage, FiUsers } from 'react-icons/fi';

export default function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.');
    }
    setLoading(false);
  };

  const features = [
    { icon: <FiBarChart2 />, title: 'Real-Time Analytics', desc: 'Track sales, revenue, and performance at a glance' },
    { icon: <FiPackage />, title: 'Smart Inventory', desc: 'Auto stock updates and low-stock alerts' },
    { icon: <FiUsers />, title: 'Customer Loyalty', desc: 'Track purchases and reward loyal customers' },
    { icon: <FiShield />, title: 'Secure & Reliable', desc: 'Role-based access with encrypted passwords' },
  ];

  return (
    <div className="login-page">
      {/* Left — Brand showcase */}
      <div className="login-brand">
        <div className="login-brand-content">
          <img src="/logo.png" alt="QuickPOS" className="login-brand-logo" />
          <h1 className="login-brand-name">QuickPOS</h1>
          <p className="login-brand-tagline">Premium Point of Sale Solutions</p>
          <div className="login-brand-divider" />
          <div className="login-features">
            {features.map((f, i) => (
              <div key={i} className="login-feature">
                <div className="login-feature-icon">{f.icon}</div>
                <div>
                  <div className="login-feature-title">{f.title}</div>
                  <div className="login-feature-desc">{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
          <p className="login-brand-footer">Trusted by businesses across Ghana 🇬🇭</p>
        </div>
      </div>

      {/* Right — Auth form */}
      <div className="login-form-side">
        <div className="login-card animate-in">
          <div className="login-card-logo">
            <img src="/logo.png" alt="QuickPOS" />
          </div>
          <h2>Welcome Back</h2>
          <p className="login-card-sub">Sign in to your QuickPOS dashboard</p>
          {error && <div className="error-msg">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label><FiUser style={{marginRight:4, verticalAlign:'middle'}} /> Username</label>
              <input className="form-input" type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder="Enter your username" required autoFocus />
            </div>
            <div className="form-group">
              <label><FiLock style={{marginRight:4, verticalAlign:'middle'}} /> Password</label>
              <input className="form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" required />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
          <p className="login-card-note">
            Manage your store • Track inventory • Generate reports
          </p>
        </div>
      </div>
    </div>
  );
}
