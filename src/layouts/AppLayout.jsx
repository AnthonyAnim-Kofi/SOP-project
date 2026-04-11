import { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNotifications } from '../context/NotificationContext';
import {
  FiGrid, FiShoppingCart, FiPackage, FiLayers,
  FiUsers, FiFileText, FiBarChart2,
  FiLogOut, FiSettings, FiDatabase, FiSun, FiMoon,
  FiBell, FiChevronDown, FiUser, FiMenu, FiX
} from 'react-icons/fi';

const PAGE_TITLES = {
  '/': { title: 'Dashboard', sub: 'Store overview at a glance' },
  '/sales': { title: 'Point of Sale', sub: 'Scan, search, or click to sell' },
  '/receipts': { title: 'Receipts', sub: 'View and print past transactions' },
  '/customers': { title: 'Customers', sub: 'Manage your customer base' },
  '/products': { title: 'Products', sub: 'Manage product catalog' },
  '/inventory': { title: 'Inventory', sub: 'Stock levels and adjustments' },
  '/reports': { title: 'Reports', sub: 'Sales analytics and insights' },
  '/backup': { title: 'Backup', sub: 'Database backup and restore' },
  '/settings': { title: 'Settings', sub: 'System configuration' },
  '/account': { title: 'My Account', sub: 'Profile and security' },
};

export default function AppLayout() {
  const { user, logout, hasRole } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { unreadCount, getForRole, markAllRead } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window === 'undefined') return false;
    const saved = localStorage.getItem('sidebar_collapsed');
    if (saved !== null) return saved === 'true';
    return window.innerWidth < 768;
  });

  const toggleSidebar = () => {
    setSidebarCollapsed((c) => {
      const next = !c;
      localStorage.setItem('sidebar_collapsed', String(next));
      return next;
    });
  };

  const pageInfo = PAGE_TITLES[location.pathname] || { title: 'QuickPOS', sub: '' };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.innerWidth < 768) {
      setSidebarCollapsed(true);
      localStorage.setItem('sidebar_collapsed', 'true');
    }
  }, [location.pathname]);

  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifs(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setShowProfile(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    setShowNotifs(false);
    setShowProfile(false);
    void logout();
  };
  const roleNotifs = user ? getForRole(user.role) : [];

  const navItems = [
    { to: '/', icon: <FiGrid />, label: 'Dashboard', roles: ['admin', 'manager', 'cashier'] },
    { to: '/sales', icon: <FiShoppingCart />, label: 'Point of Sale', roles: ['admin', 'manager', 'cashier'] },
    { to: '/receipts', icon: <FiFileText />, label: 'Receipts', roles: ['admin', 'manager', 'cashier'] },
    { to: '/customers', icon: <FiUsers />, label: 'Customers', roles: ['admin', 'manager', 'cashier'] },
    { section: 'Management', roles: ['admin', 'manager'] },
    { to: '/products', icon: <FiPackage />, label: 'Products', roles: ['admin', 'manager'] },
    { to: '/inventory', icon: <FiLayers />, label: 'Inventory', roles: ['admin', 'manager'] },
    { to: '/reports', icon: <FiBarChart2 />, label: 'Reports', roles: ['admin', 'manager'] },
    { section: 'System', roles: ['admin'] },
    { to: '/backup', icon: <FiDatabase />, label: 'Backup', roles: ['admin'] },
    { to: '/settings', icon: <FiSettings />, label: 'Settings', roles: ['admin'] },
  ];

  return (
    <div className={`app-layout ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <button
        type="button"
        className="sidebar-backdrop"
        aria-label="Close navigation menu"
        tabIndex={-1}
        onClick={() => setSidebarCollapsed(true)}
      />
      {/* ── Top Header Bar ── */}
      <header className="top-header">
        <div className="header-left">
          <button
            type="button"
            className="header-sidebar-toggle"
            onClick={toggleSidebar}
            title={sidebarCollapsed ? 'Show menu' : 'Hide menu'}
            aria-expanded={!sidebarCollapsed}
            aria-label={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
          >
            {sidebarCollapsed ? <FiMenu /> : <FiX />}
          </button>
          <div className="header-logo">
            <img src="/logo.png" alt="QuickPOS" className="logo-img" />
            <div className="logo-text">
              <span className="logo-name">QuickPOS</span>
              <span className="logo-sub">Point of Sale</span>
            </div>
          </div>
          <div className="header-divider" />
          <div className="header-page-title">
            <h2>{pageInfo.title}</h2>
            {pageInfo.sub && <p>{pageInfo.sub}</p>}
          </div>
        </div>
        <div className="header-right">
          <button className="header-action-btn" onClick={toggleTheme}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
            {theme === 'dark' ? <FiSun /> : <FiMoon />}
          </button>

          <div className="header-dropdown" ref={notifRef}>
            <button className="header-action-btn"
              onClick={() => { setShowNotifs(!showNotifs); setShowProfile(false); if (!showNotifs) markAllRead(); }}>
              <FiBell />
              {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
            </button>
            {showNotifs && (
              <div className="dropdown-panel notif-panel">
                <div className="dropdown-header">
                  <h4>Notifications</h4>
                  <span className="badge badge-info">{roleNotifs.length}</span>
                </div>
                <div className="dropdown-body">
                  {roleNotifs.length === 0 ? (
                    <div className="dropdown-empty">No notifications</div>
                  ) : roleNotifs.map(n => (
                    <div key={n.id} className={`notif-item notif-${n.type}`}>
                      <span className="notif-icon">{n.icon}</span>
                      <div className="notif-content">
                        <div className="notif-title">{n.title}</div>
                        <div className="notif-msg">{n.message}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="header-dropdown" ref={profileRef}>
            <button className="header-profile-btn"
              onClick={() => { setShowProfile(!showProfile); setShowNotifs(false); }}>
              <div className="avatar-sm">{user?.fullName?.[0] || 'U'}</div>
              <div className="profile-info">
                <span className="profile-name">{user?.fullName || 'User'}</span>
                <span className="profile-role">{user?.role || 'guest'}</span>
              </div>
              <FiChevronDown className="chevron" />
            </button>
            {showProfile && (
              <div className="dropdown-panel profile-panel">
                <div className="profile-card">
                  <div className="avatar-lg">{user?.fullName?.[0] || 'U'}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{user?.fullName}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{user?.role}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>@{user?.username}</div>
                  </div>
                </div>
                <div className="dropdown-divider" />
                <button className="dropdown-action" onClick={() => { setShowProfile(false); navigate('/account'); }}>
                  <FiUser /> My Account
                </button>
                {hasRole('admin') && (
                  <button className="dropdown-action" onClick={() => { setShowProfile(false); navigate('/settings'); }}>
                    <FiSettings /> Settings
                  </button>
                )}
                <div className="dropdown-divider" />
                <button className="dropdown-action danger" onClick={handleLogout}>
                  <FiLogOut /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <aside className="sidebar">
        <nav className="sidebar-nav">
          {navItems.map((item, idx) => {
            if (item.section) {
              if (!hasRole(...item.roles)) return null;
              return <div key={idx} className="nav-section-title">{item.section}</div>;
            }
            if (!hasRole(...item.roles)) return null;
            return (
              <NavLink key={item.to} to={item.to} end={item.to === '/'}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                {item.icon}<span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <button className="nav-link" onClick={handleLogout}><FiLogOut /><span>Logout</span></button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
