import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);

  // Fetch data periodically for notifications
  const fetchData = useCallback(() => {
    api.get('/products').then(setProducts).catch(() => {});
    api.get('/sales').then(setSales).catch(() => {});
  }, []);

  useEffect(() => {
    // Only fetch if user is logged in (has a token)
    if (!localStorage.getItem('pos_token')) return;
    fetchData();
    const interval = setInterval(fetchData, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, [fetchData]);

  // Generate notifications based on system events
  useEffect(() => {
    const notifs = [];
    const now = new Date();

    // Low stock alerts (admin, manager)
    products.forEach(p => {
      if (p.quantity === 0) {
        notifs.push({
          id: `stock-out-${p.id}`,
          type: 'danger',
          title: 'Out of Stock',
          message: `${p.name} is completely out of stock. Restock needed immediately!`,
          time: now,
          roles: ['admin', 'manager'],
          icon: '🚨',
        });
      } else if (p.quantity > 0 && p.quantity <= 10) {
        notifs.push({
          id: `stock-low-${p.id}`,
          type: 'warning',
          title: 'Low Stock Alert',
          message: `${p.name} has only ${p.quantity} units left. Consider restocking.`,
          time: now,
          roles: ['admin', 'manager'],
          icon: '⚠️',
        });
      }
    });

    // Recent sales notifications (all roles)
    const todaySales = sales.filter(s => {
      const saleDate = new Date(s.date);
      return saleDate.toDateString() === now.toDateString();
    });

    if (todaySales.length > 0) {
      const totalRevenue = todaySales.reduce((sum, s) => sum + (s.total || 0), 0);
      notifs.push({
        id: `sales-today-${now.toDateString()}`,
        type: 'success',
        title: "Today's Sales",
        message: `${todaySales.length} transactions completed today — GH₵${totalRevenue.toFixed(2)} revenue.`,
        time: now,
        roles: ['admin', 'manager', 'cashier'],
        icon: '💰',
      });
    }

    // High value sale alert (admin, manager)
    const highValueSales = todaySales.filter(s => s.total >= 100);
    if (highValueSales.length > 0) {
      notifs.push({
        id: `high-value-${now.toDateString()}`,
        type: 'info',
        title: 'High Value Sales',
        message: `${highValueSales.length} sale(s) over GH₵100.00 today.`,
        time: now,
        roles: ['admin', 'manager'],
        icon: '📈',
      });
    }

    setNotifications(notifs);
    // Count unread based on previously seen
    const seen = JSON.parse(localStorage.getItem('pos_seen_notifs') || '[]');
    setUnreadCount(notifs.filter(n => !seen.includes(n.id)).length);
  }, [products, sales]);

  const markAllRead = useCallback(() => {
    const ids = notifications.map(n => n.id);
    localStorage.setItem('pos_seen_notifs', JSON.stringify(ids));
    setUnreadCount(0);
  }, [notifications]);

  const getForRole = useCallback((role) => {
    return notifications.filter(n => n.roles.includes(role));
  }, [notifications]);

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, markAllRead, getForRole }}>
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);
