import { useState, useEffect, useMemo } from 'react';
import api from '../api';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, ArcElement, Tooltip, Legend, Filler
} from 'chart.js';
import { FiCalendar, FiTrendingUp, FiPieChart } from 'react-icons/fi';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Tooltip, Legend, Filler);

export default function ReportsPage() {
  const [sales, setSales] = useState([]);
  const [saleItems, setSaleItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [tab, setTab] = useState('sales');
  /** Days of daily history for Revenue + Transactions charts (inclusive of today) */
  const [chartDayRange, setChartDayRange] = useState(14);

  useEffect(() => {
    api.get('/sales').then(setSales).catch(() => {});
    api.get('/sales/data/items').then(setSaleItems).catch(() => {});
    api.get('/products').then(setProducts).catch(() => {});
    api.get('/users').then(setUsers).catch(() => {});
  }, []);

  const chartColors = {
    bg: 'rgba(201, 165, 76, 0.5)',
    border: '#c9a54c',
    grid: 'rgba(255,255,255,0.04)',
    text: '#64748b',
    labelText: '#94a3b8',
  };

  const baseOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: chartColors.labelText, font: { size: 11 } } } },
    scales: {
      x: { ticks: { color: chartColors.text }, grid: { color: chartColors.grid } },
      y: { ticks: { color: chartColors.text }, grid: { color: chartColors.grid } },
    },
  };

  const dayRangeOptions = [7, 14, 30, 60, 90];

  const chartDays = useMemo(() => {
    const n = chartDayRange;
    return Array.from({ length: n }, (_, i) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - (n - 1 - i));
      return d;
    });
  }, [chartDayRange]);

  const dailySalesData = {
    labels: chartDays.map(d => d.toLocaleDateString('en', { month: 'short', day: 'numeric' })),
    datasets: [{
      label: 'Revenue (GH₵)',
      data: chartDays.map(day => sales.filter(s => new Date(s.date).toDateString() === day.toDateString()).reduce((sum, s) => sum + s.total, 0)),
      backgroundColor: chartColors.bg,
      borderColor: chartColors.border,
      borderWidth: 2,
      borderRadius: 6,
      fill: true,
      tension: 0.4,
    }],
  };

  const dailyCountData = {
    labels: chartDays.map(d => d.toLocaleDateString('en', { month: 'short', day: 'numeric' })),
    datasets: [{
      label: 'Transactions',
      data: chartDays.map(day => sales.filter(s => new Date(s.date).toDateString() === day.toDateString()).length),
      backgroundColor: 'rgba(16, 185, 129, 0.5)',
      borderColor: '#10b981',
      borderWidth: 2,
      borderRadius: 6,
    }],
  };

  // Product performance
  const productSales = {};
  saleItems.forEach(si => {
    if (!productSales[si.productId]) productSales[si.productId] = { qty: 0, revenue: 0 };
    productSales[si.productId].qty += si.quantity;
    productSales[si.productId].revenue += si.subtotal;
  });

  const topProducts = Object.entries(productSales)
    .map(([id, data]) => ({ name: products.find(p => p.id === Number(id))?.name || `#${id}`, ...data }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8);

  const productChartData = {
    labels: topProducts.map(p => p.name),
    datasets: [{
      label: 'Revenue ($)',
      data: topProducts.map(p => p.revenue),
      backgroundColor: ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'],
      borderWidth: 0,
    }],
  };

  // Payment method breakdown
  const paymentMethods = {};
  sales.forEach(s => { paymentMethods[s.paymentMethod] = (paymentMethods[s.paymentMethod] || 0) + 1; });
  const payMethodData = {
    labels: Object.keys(paymentMethods).map(m => m === 'cash' ? 'Cash' : m === 'mobile_money' ? 'Mobile Money' : 'Card'),
    datasets: [{
      data: Object.values(paymentMethods),
      backgroundColor: ['#10b981', '#3b82f6', '#8b5cf6'],
      borderWidth: 2,
      borderColor: 'var(--bg-card, #1e293b)',
      hoverOffset: 6,
    }],
  };

  const payMethodOptions = {
    ...baseOptions,
    scales: undefined,
    cutout: '70%',
    plugins: {
      ...baseOptions.plugins,
      legend: {
        position: 'right',
        labels: { color: chartColors.labelText, font: { size: 12, family: 'inherit' }, usePointStyle: true, pointStyle: 'circle', padding: 20 },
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

  // Cashier performance
  const cashierPerf = {};
  sales.forEach(s => {
    if (!cashierPerf[s.userId]) cashierPerf[s.userId] = { count: 0, revenue: 0 };
    cashierPerf[s.userId].count++;
    cashierPerf[s.userId].revenue += s.total;
  });

  const tabs = [
    { key: 'sales', label: 'Sales Report', icon: <FiTrendingUp /> },
    { key: 'products', label: 'Product Performance', icon: <FiPieChart /> },
    { key: 'cashier', label: 'Cashier Performance', icon: <FiCalendar /> },
  ];

  return (
    <>
      <div className="page-body animate-in">
        <div className="reports-tab-row" style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          {tabs.map(t => (
            <button key={t.key} className={`btn ${tab === t.key ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab(t.key)}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {tab === 'sales' && (
          <>
            <div className="stat-cards">
              <div className="stat-card">
                <div className="stat-icon blue"><FiTrendingUp /></div>
                <div>
                  <div className="stat-value">GH₵{sales.reduce((s, sale) => s + sale.total, 0).toFixed(2)}</div>
                  <div className="stat-label">Total Revenue (All Time)</div>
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
                  <div className="stat-value">GH₵{sales.length > 0 ? (sales.reduce((s, sale) => s + sale.total, 0) / sales.length).toFixed(2) : '0.00'}</div>
                  <div className="stat-label">Avg Transaction</div>
                </div>
              </div>
            </div>
            <div style={{ marginBottom: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Daily charts — period:</span>
              <div className="category-pills" style={{ paddingBottom: 0 }}>
                {dayRangeOptions.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={`category-pill ${chartDayRange === d ? 'active' : ''}`}
                    onClick={() => setChartDayRange(d)}
                  >
                    {d} days
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 24 }}>
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Revenue (last {chartDayRange} days)</div>
                </div>
                <div className="chart-container"><Line data={dailySalesData} options={baseOptions} /></div>
              </div>
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Transactions (last {chartDayRange} days)</div>
                </div>
                <div className="chart-container"><Bar data={dailyCountData} options={baseOptions} /></div>
              </div>
            </div>
          </>
        )}

        {tab === 'products' && (
          <div className="reports-products-grid">
            <div className="card">
              <div className="card-header"><div className="card-title">Top Products by Revenue</div></div>
              <div className="chart-container"><Bar data={productChartData} options={baseOptions} /></div>
            </div>
            <div className="card">
              <div className="card-header"><div className="card-title">Payment Methods</div></div>
              <div className="chart-container"><Doughnut data={payMethodData} options={payMethodOptions} /></div>
            </div>
            <div className="card" style={{ gridColumn: '1 / -1' }}>
              <div className="card-header"><div className="card-title">Product Sales Breakdown</div></div>
              <div className="table-container">
                <table>
                  <thead><tr><th>Product</th><th>Qty Sold</th><th>Revenue</th></tr></thead>
                  <tbody>
                    {topProducts.map((p, i) => (
                      <tr key={i}>
                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</td>
                        <td>{p.qty}</td>
                        <td style={{ fontWeight: 600, color: 'var(--accent-success)' }}>GH₵{p.revenue.toFixed(2)}</td>
                      </tr>
                    ))}
                    {topProducts.length === 0 && <tr><td colSpan={3} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No sales data yet</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'cashier' && (
          <div className="card">
            <div className="card-header"><div className="card-title">Cashier Performance</div></div>
            <div className="table-container">
              <table>
                <thead><tr><th>Cashier</th><th>Transactions</th><th>Revenue</th><th>Avg Sale</th></tr></thead>
                <tbody>
                  {Object.entries(cashierPerf).map(([userId, data]) => (
                    <tr key={userId}>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {users.find(u => u.id === Number(userId))?.fullName || `User #${userId}`}
                      </td>
                      <td>{data.count}</td>
                      <td style={{ fontWeight: 600, color: 'var(--accent-success)' }}>GH₵{data.revenue.toFixed(2)}</td>
                      <td>GH₵{(data.revenue / data.count).toFixed(2)}</td>
                    </tr>
                  ))}
                  {Object.keys(cashierPerf).length === 0 && (
                    <tr><td colSpan={4} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No sales data yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
