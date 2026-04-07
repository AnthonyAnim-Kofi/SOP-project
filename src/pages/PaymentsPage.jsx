import { useState, useEffect } from 'react';
import api from '../api';
import { FiDollarSign, FiCreditCard, FiSmartphone } from 'react-icons/fi';

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    api.get('/sales/data/payments').then(setPayments).catch(() => {});
  }, []);

  const totalPayments = payments.reduce((sum, p) => sum + p.amount, 0);
  const cashPayments = payments.filter(p => p.method === 'cash');
  const mobilePayments = payments.filter(p => p.method === 'mobile_money');
  const cardPayments = payments.filter(p => p.method === 'card');

  const getMethodIcon = (method) => {
    if (method === 'cash') return '💵';
    if (method === 'mobile_money') return '📱';
    return '💳';
  };

  const getMethodLabel = (method) => {
    if (method === 'cash') return 'Cash';
    if (method === 'mobile_money') return 'Mobile Money';
    return 'Card';
  };

  return (
    <>
      <div className="page-body animate-in">
        <div className="stat-cards">
          <div className="stat-card">
            <div className="stat-icon blue"><FiDollarSign /></div>
            <div>
              <div className="stat-value">GH₵{totalPayments.toFixed(2)}</div>
              <div className="stat-label">Total Payments</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><span>💵</span></div>
            <div>
              <div className="stat-value">{cashPayments.length}</div>
              <div className="stat-label">Cash Payments</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon cyan"><FiSmartphone /></div>
            <div>
              <div className="stat-value">{mobilePayments.length}</div>
              <div className="stat-label">Mobile Payments</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon orange"><FiCreditCard /></div>
            <div>
              <div className="stat-value">{cardPayments.length}</div>
              <div className="stat-label">Card Payments</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Payment History</div>
          </div>
          <div className="table-container">
            <table>
              <thead>
                <tr><th>ID</th><th>Sale #</th><th>Method</th><th>Amount</th><th>Change</th><th>Date</th></tr>
              </thead>
              <tbody>
                {payments.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No payments recorded yet</td></tr>
                ) : [...payments].reverse().map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>#{p.id}</td>
                    <td style={{ color: 'var(--accent-primary-hover)' }}>Sale #{p.saleId}</td>
                    <td>
                      <span className={`badge ${p.method === 'cash' ? 'badge-success' : p.method === 'mobile_money' ? 'badge-info' : 'badge-purple'}`}>
                        {getMethodIcon(p.method)} {getMethodLabel(p.method)}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>GH₵{p.amount.toFixed(2)}</td>
                    <td>{p.change > 0 ? `GH₵${p.change.toFixed(2)}` : '—'}</td>
                    <td>{new Date(p.date).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
