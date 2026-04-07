import { useState, useEffect } from 'react';
import api from '../api';
import { FiFileText, FiPrinter, FiEye } from 'react-icons/fi';

const METHOD_LABELS = {
  cash: '💵 Cash',
  mobile_money: '📱 Mobile Money',
  card: '💳 Card',
  paystack_card: '💳 Card (Paystack)',
  paystack_mtn: '📱 MTN MoMo',
  paystack_airteltigo: '📱 AirtelTigo',
  paystack_telecel: '📱 Telecel Cash',
};
const getMethodLabel = (m) => METHOD_LABELS[m] || m;

export default function ReceiptsPage() {
  const [sales, setSales] = useState([]);
  const [saleItems, setSaleItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [viewSale, setViewSale] = useState(null);

  useEffect(() => {
    api.get('/sales').then(setSales).catch(() => {});
    api.get('/sales/data/items').then(setSaleItems).catch(() => {});
    api.get('/sales/data/payments').then(setPayments).catch(() => {});
    api.get('/products').then(setProducts).catch(() => {});
    api.get('/users').then(setUsers).catch(() => {});
    api.get('/customers').then(setCustomers).catch(() => {});
  }, []);

  const getProductName = (id) => products.find(p => p.id === id)?.name || 'Unknown';
  const getCashierName = (id) => users.find(u => u.id === id)?.fullName || 'Unknown';
  const getCustomerName = (id) => customers.find(c => c.id === id)?.name || 'Walk-in';

  const getSaleItems = (saleId) => saleItems.filter(si => si.saleId === saleId);
  const getSalePayments = (saleId) => payments.filter(p => p.saleId === saleId);

  const handlePrint = () => {
    const el = document.getElementById('receipt-printable');
    if (!el) return;
    const w = window.open('', '_blank', 'width=400,height=600');
    w.document.write(`<html><head><title>Receipt</title><style>
      body { font-family: 'Courier New', monospace; font-size: 12px; padding: 20px; max-width: 300px; margin: 0 auto; }
      h3 { text-align: center; margin: 0; } p { margin: 2px 0; text-align: center; color: #666; font-size: 10px; }
      .items, .totals, .payments { border-top: 1px dashed #999; border-bottom: 1px dashed #999; padding: 8px 0; margin: 8px 0; }
      .row { display: flex; justify-content: space-between; padding: 2px 0; }
      .bold { font-weight: bold; } .center { text-align: center; }
    </style></head><body>`);
    w.document.write(el.innerHTML);
    w.document.write('</body></html>');
    w.document.close();
    w.print();
  };

  const getPaymentBadge = (sale) => {
    const salePayments = getSalePayments(sale.id);
    const methods = sale.paymentMethod?.split('+') || [];
    if (salePayments.length > 1 || methods.length > 1) {
      return <span className="badge badge-purple">Split ({salePayments.length || methods.length})</span>;
    }
    const m = methods[0] || 'cash';
    const badgeClass = m === 'cash' ? 'badge-success' : m.includes('mobile') || m.includes('mtn') || m.includes('airteltigo') || m.includes('telecel') ? 'badge-info' : 'badge-purple';
    return <span className={`badge ${badgeClass}`}>{getMethodLabel(m)}</span>;
  };

  return (
    <>
      <div className="page-body animate-in">
        <div className="card">
          <div className="card-header">
            <div className="card-title"><FiFileText style={{ marginRight: 8, verticalAlign: 'middle' }} /> Transaction History</div>
          </div>
          <div className="table-container">
            <table>
              <thead>
                <tr><th>Sale #</th><th>Date</th><th>Cashier</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Action</th></tr>
              </thead>
              <tbody>
                {sales.length === 0 ? (
                  <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No sales recorded yet</td></tr>
                ) : sales.map(s => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 600 }}>#{s.id}</td>
                    <td>{new Date(s.date).toLocaleString()}</td>
                    <td>{getCashierName(s.userId)}</td>
                    <td>{getCustomerName(s.customerId)}</td>
                    <td>{getSaleItems(s.id).length} items</td>
                    <td style={{ fontWeight: 600, color: 'var(--accent-success)' }}>GH₵{s.total.toFixed(2)}</td>
                    <td>{getPaymentBadge(s)}</td>
                    <td>
                      <button className="btn btn-ghost btn-sm" onClick={() => setViewSale(s)}><FiEye /> View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {viewSale && (
        <div className="modal-overlay" onClick={() => setViewSale(null)}>
          <div className="modal animate-in" onClick={e => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <h3>Receipt Preview</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-ghost btn-sm" onClick={handlePrint}><FiPrinter /> Print</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setViewSale(null)}>✕</button>
              </div>
            </div>
            <div id="receipt-printable" className="receipt-preview">
              <div className="receipt-header">
                <h3>QuickPOS Store</h3>
                <p>123 Market Street, City</p>
                <p>Tel: +233 595284738</p>
              </div>
              <div style={{ textAlign: 'center', marginBottom: 8, fontSize: '0.72rem' }}>
                <p>Receipt #{viewSale.id}</p>
                <p>{new Date(viewSale.date).toLocaleString()}</p>
                <p>Cashier: {getCashierName(viewSale.userId)}</p>
                {viewSale.customerId && <p>Customer: {getCustomerName(viewSale.customerId)}</p>}
              </div>
              <div className="receipt-items">
                {getSaleItems(viewSale.id).map(item => (
                  <div key={item.id} className="receipt-item">
                    <span>{getProductName(item.productId)} x{item.quantity}</span>
                    <span>GH₵{item.subtotal.toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="receipt-totals">
                <div className="receipt-total-row"><span>Subtotal</span><span>GH₵{viewSale.subtotal?.toFixed(2) || '0.00'}</span></div>
                <div className="receipt-total-row"><span>Tax (16%)</span><span>GH₵{viewSale.tax?.toFixed(2) || '0.00'}</span></div>
                {viewSale.discount > 0 && (
                  <div className="receipt-total-row"><span>Discount</span><span>-GH₵{viewSale.discount.toFixed(2)}</span></div>
                )}
                <div className="receipt-total-row grand-total"><span>TOTAL</span><span>GH₵{viewSale.total.toFixed(2)}</span></div>
              </div>

              {/* ── Payment Breakdown ── */}
              <div className="receipt-payments">
                <div style={{ textAlign: 'center', fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--text-muted)', marginBottom: 8 }}>
                  Payment Details
                </div>
                {(() => {
                  const salePayments = getSalePayments(viewSale.id);
                  const totalChange = salePayments.reduce((sum, p) => sum + (p.change || 0), 0);

                  return salePayments.length > 0 ? (
                    <>
                      {salePayments.map((p, i) => (
                        <div key={i} className="receipt-total-row" style={{ fontSize: '0.78rem' }}>
                          <span>{getMethodLabel(p.method)}</span>
                          <span style={{ fontWeight: 600 }}>GH₵{(p.amount || 0).toFixed(2)}</span>
                        </div>
                      ))}
                      {totalChange > 0 && (
                        <div className="receipt-total-row" style={{ fontSize: '0.78rem', color: 'var(--accent-warning)', marginTop: 4 }}>
                          <span>💰 Change Given</span>
                          <span style={{ fontWeight: 700 }}>GH₵{totalChange.toFixed(2)}</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="receipt-total-row" style={{ fontSize: '0.78rem' }}>
                      <span>{viewSale.paymentMethod?.split('+').map(m => getMethodLabel(m)).join(' + ') || 'Cash'}</span>
                      <span style={{ fontWeight: 600 }}>GH₵{viewSale.total.toFixed(2)}</span>
                    </div>
                  );
                })()}
              </div>

              <div className="receipt-footer">
                <p>Thank you for shopping with us!</p>
                <p>Visit again soon</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
