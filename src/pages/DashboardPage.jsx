import { useState, useEffect } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { FiShoppingCart, FiDollarSign, FiPackage, FiUsers, FiTrendingUp, FiAlertTriangle } from 'react-icons/fi';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  ArcElement, Tooltip, Legend
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

export default function DashboardPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [customers, setCustomers] = useState([]);

  useEffect(() => {
    api.get('/products').then(setProducts).catch(() => {});
    api.get('/sales').then(setSales).catch(() => {});
    api.get('/customers').then(setCustomers).catch(() => {});
  }, []);

  const todaySales = sales.filter(s => {
    const d = new Date(s.date);
    const now = new Date();
    return d.toDateString() === now.toDateString();
  });

  const todayRevenue = todaySales.reduce((sum, s) => sum + s.total, 0);
  const totalProducts = products.length;
  const lowStockProducts = products.filter(p => p.quantity <= 10);
  const totalCustomers = customers.length;

  // Category breakdown
  const categories = {};
  products.forEach(p => {
    categories[p.category] = (categories[p.category] || 0) + 1;
  });

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: '#94a3b8', font: { size: 11 } } },
    },
    scales: {
      x: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.04)' } },
      y: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.04)' } },
    },
  };

  const doughnutData = {
    labels: Object.keys(categories),
    datasets: [{
      data: Object.values(categories),
      backgroundColor: [
        '#6366f1', '#06b6d4', '#10b981', '#f59e0b',
        '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6',
      ],
      borderWidth: 2,
      borderColor: 'var(--bg-card, #1e293b)',
      hoverOffset: 6,
    }],
  };

  const doughnutOptions = {
    ...chartOptions,
    scales: undefined,
    cutout: '70%',
    plugins: {
      ...chartOptions.plugins,
      legend: {
        position: 'right',
        labels: { color: '#94a3b8', font: { size: 12, family: 'inherit' }, usePointStyle: true, pointStyle: 'circle', padding: 20 },
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        titleFont: { size: 13, family: 'inherit' },
        bodyFont: { size: 14, family: 'inherit', weight: 'bold' },
        padding: 16,
        cornerRadius: 8,
        displayColors: true,
        boxPadding: 6,
        borderColor: 'rgba(255,255,255,0.1)',
        borderWidth: 1,
      }
    }
  };

  // Weekly sales (last 7 days)
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

  const weeklyData = {
    labels: last7.map(d => d.toLocaleDateString('en', { weekday: 'short' })),
    datasets: [{
      label: 'Revenue (GH₵)',
      data: last7.map(day =>
        sales
          .filter(s => new Date(s.date).toDateString() === day.toDateString())
          .reduce((sum, s) => sum + s.total, 0)
      ),
      backgroundColor: 'rgba(201, 165, 76, 0.6)',
      borderRadius: 6,
    }],
  };

  return (
    <>
      <div className="page-body animate-in">
        <div className="stat-cards">
          <div className="stat-card">
            <div className="stat-icon blue"><span>GH₵</span></div>
            <div>
              <div className="stat-value">GH₵{todayRevenue.toFixed(2)}</div>
              <div className="stat-label">Today's Revenue</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><FiShoppingCart /></div>
            <div>
              <div className="stat-value">{todaySales.length}</div>
              <div className="stat-label">Today's Sales</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon cyan"><FiPackage /></div>
            <div>
              <div className="stat-value">{totalProducts}</div>
              <div className="stat-label">Total Products</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon orange"><FiUsers /></div>
            <div>
              <div className="stat-value">{totalCustomers}</div>
              <div className="stat-label">Customers</div>
            </div>
          </div>
        </div>

        {lowStockProducts.length > 0 && (
          <div className="card" style={{ marginBottom: 24, borderColor: 'rgba(245, 158, 11, 0.3)' }}>
            <div className="card-header">
              <div className="card-title" style={{ color: 'var(--accent-warning)' }}>
                <FiAlertTriangle style={{ marginRight: 8, verticalAlign: 'middle' }} />
                Low Stock Alerts ({lowStockProducts.length})
              </div>
            </div>
            <div className="table-container">
              <table>
                <thead>
                  <tr><th>Product</th><th>Category</th><th>Remaining</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {lowStockProducts.map(p => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</td>
                      <td>{p.category}</td>
                      <td>{p.quantity}</td>
                      <td>
                        <span className={`badge ${p.quantity <= 5 ? 'badge-danger' : 'badge-warning'}`}>
                          {p.quantity <= 5 ? 'Critical' : 'Low'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          <div className="card">
            <div className="card-header">
              <div className="card-title">Weekly Revenue</div>
            </div>
            <div className="chart-container">
              <Bar data={weeklyData} options={chartOptions} />
            </div>
          </div>
          <div className="card">
            <div className="card-header">
              <div className="card-title">Products by Category</div>
            </div>
            <div className="chart-container">
              <Doughnut data={doughnutData} options={doughnutOptions} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
