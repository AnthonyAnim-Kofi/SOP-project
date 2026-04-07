import { useState, useRef, useEffect, useCallback } from 'react';
import api from '../api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Html5Qrcode } from 'html5-qrcode';
import { FiSearch, FiShoppingCart, FiTrash2, FiMinus, FiPlus, FiPercent, FiCamera, FiX, FiSmartphone } from 'react-icons/fi';

/* ── Camera Barcode Scanner ── */
function BarcodeScanner({ onScan, onClose }) {
  const scannerRef = useRef(null);
  const readerRef = useRef(null);
  const [error, setError] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const startScanner = async () => {
      /* Wait a tick so the DOM element is fully mounted */
      await new Promise(r => setTimeout(r, 150));
      if (cancelled || !readerRef.current) return;
      try {
        const scanner = new Html5Qrcode('barcode-reader', {
          formatsToSupport: [
            0,  // QR_CODE
            1,  // AZTEC
            2,  // CODABAR
            3,  // CODE_39
            4,  // CODE_93
            5,  // CODE_128
            6,  // DATA_MATRIX
            7,  // MAXICODE
            8,  // ITF
            9,  // EAN_13
            10, // EAN_8
            11, // PDF_417
            12, // RSS_14
            13, // RSS_EXPANDED
            14, // UPC_A
            15, // UPC_E
            16, // UPC_EAN_EXTENSION
          ],
          experimentalFeatures: { useBarCodeDetectorIfSupported: true },
        });
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 15,
            qrbox: { width: 280, height: 150 },
            disableFlip: false,
          },
          (decodedText) => { scanner.stop().catch(() => {}); scannerRef.current = null; onScan(decodedText); },
          () => {}
        );
        if (!cancelled) setScanning(true);
      } catch (err) {
        if (!cancelled) setError(typeof err === 'string' ? err : 'Could not start camera. Check permissions.');
      }
    };
    startScanner();
    return () => { cancelled = true; if (scannerRef.current) { scannerRef.current.stop().catch(() => {}); scannerRef.current = null; } };
  }, [onScan]);

  const handleClose = () => { if (scannerRef.current) { scannerRef.current.stop().catch(() => {}); scannerRef.current = null; } onClose(); };

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) handleClose(); }}>
      <div className="modal animate-in" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
        <div className="modal-header"><h3>📷 Scan Barcode</h3><button className="btn btn-ghost btn-sm" onClick={handleClose}>✕</button></div>
        <div
          id="barcode-reader"
          ref={readerRef}
          style={{
            width: '100%',
            minHeight: 280,
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            marginBottom: 16,
            background: '#000',
            position: 'relative',
          }}
        />
        {/* Force the library's injected video to fill the container */}
        <style>{`
          #barcode-reader video {
            width: 100% !important;
            height: auto !important;
            object-fit: cover !important;
            display: block !important;
          }
          #barcode-reader img[alt="Info icon"] { display: none !important; }
          #barcode-reader > div { max-width: 100% !important; }
        `}</style>
        {scanning && <div style={{ textAlign: 'center', padding: '6px 12px', marginBottom: 12, borderRadius: 'var(--radius-sm)', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', color: 'var(--accent-success)', fontSize: '0.78rem', fontWeight: 600 }}>🔍 Scanning… point camera at a barcode</div>}
        {error && <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', marginBottom: 12, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: 'var(--accent-danger)', fontSize: '0.78rem' }}>{error}</div>}
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.78rem', margin: '0 0 12px' }}>Or enter barcode manually</p>
        <div style={{ display: 'flex', gap: 8 }}>
          <input className="form-input" placeholder="Type barcode…" value={manualCode} onChange={e => setManualCode(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && manualCode.trim()) { handleClose(); onScan(manualCode.trim()); } }} style={{ flex: 1 }} />
          <button className="btn btn-primary" disabled={!manualCode.trim()} onClick={() => { handleClose(); onScan(manualCode.trim()); }}>Add</button>
        </div>
      </div>
    </div>
  );
}

const C = 'GH₵';

/* ── Paystack helpers ── */
const OFFLINE_METHODS = {
  cash: '💵 Cash',
  mobile_money: '📱 MoMo (manual)',
  card: '💳 Card (manual)',
};
const PAYSTACK_METHODS = {
  paystack_card: '💳 Card',
  paystack_mtn: '📱 MTN MoMo',
  paystack_airteltigo: '📱 AirtelTigo',
  paystack_telecel: '📱 Telecel Cash',
};
const MOMO_PROVIDERS = {
  paystack_mtn: 'mtn',
  paystack_airteltigo: 'airteltigo',
  paystack_telecel: 'vodafone',
};
const isPaystackMethod = (m) => m?.startsWith('paystack_');
const isMomoMethod = (m) => ['paystack_mtn', 'paystack_airteltigo', 'paystack_telecel'].includes(m);

/* ── Main POS Page ── */
export default function SalesPage() {
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const { user } = useAuth();

  const loadData = () => {
    api.get('/products').then(setProducts).catch(() => {});
    api.get('/customers').then(setCustomers).catch(() => {});
  };
  useEffect(loadData, []);
  const { items, addItem, removeItem, updateQuantity, subtotal, tax, discountAmount, total, discount, setDiscount, customer, setCustomer, clearCart } = useCart();
  const [search, setSearch] = useState('');
  const [showPayment, setShowPayment] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [scanFeedback, setScanFeedback] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const searchRef = useRef(null);

  const categories = ['All', ...new Set(products.map(p => p.category).filter(Boolean).sort())];

  /* ── Split payment state ── */
  const [splits, setSplits] = useState([{ method: 'cash', amount: '', paystackRef: null, phone: '' }]);
  const splitTotal = splits.reduce((sum, s) => sum + (parseFloat(s.amount) || 0), 0);
  const remaining = Math.max(0, total - splitTotal);
  const overpaid = Math.max(0, splitTotal - total);

  const paystackKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || localStorage.getItem('paystack_public_key') || '';

  const addSplit = () => setSplits([...splits, { method: 'cash', amount: '', paystackRef: null, phone: '' }]);
  const removeSplit = (i) => setSplits(splits.filter((_, idx) => idx !== i));
  const updateSplit = (i, field, value) => setSplits(splits.map((s, idx) => idx === i ? { ...s, [field]: value } : s));
  const changeSplitMethod = (i, method) => setSplits(splits.map((s, idx) => idx === i ? { ...s, method, paystackRef: null, phone: '' } : s));
  const fillRemaining = (i) => updateSplit(i, 'amount', remaining > 0 ? remaining.toFixed(2) : total.toFixed(2));

  const openPayment = () => { setSplits([{ method: 'cash', amount: '', paystackRef: null, phone: '' }]); setShowPayment(true); };
  const canCheckout = splitTotal >= total &&
    splits.every(s => parseFloat(s.amount) > 0) &&
    splits.every(s => !isPaystackMethod(s.method) || s.paystackRef);

  useEffect(() => { searchRef.current?.focus(); }, []);

  const showFeedback = useCallback((msg) => { setScanFeedback(msg); setTimeout(() => setScanFeedback(''), 3500); }, []);

  const handleBarcodeScan = useCallback((code) => {
    const p = products.find(p => p.barcode === code);
    if (p) {
      if (p.quantity <= 0) showFeedback(`⚠️ "${p.name}" is out of stock!`);
      else { addItem(p); showFeedback(`✅ Scanned: ${p.name} — ${C}${p.price.toFixed(2)}`); }
    } else showFeedback(`❌ No product with barcode: ${code}`);
    setShowScanner(false); setSearch(''); searchRef.current?.focus();
  }, [products, addItem, showFeedback]);

  /* ── Remote Scanner Polling ── */
  const [remoteScannerActive, setRemoteScannerActive] = useState(false);
  const lastPollTimeRef = useRef(Date.now());

  useEffect(() => {
    let interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/scan?since=${lastPollTimeRef.current}`);
        if (res.ok) {
          const data = await res.json();
          setRemoteScannerActive(true); 
          if (data.scans && data.scans.length > 0) {
            data.scans.forEach(scan => {
              if (scan.time > lastPollTimeRef.current) {
                lastPollTimeRef.current = scan.time;
                handleBarcodeScan(scan.barcode);
              }
            });
          }
        }
      } catch (err) {
        setRemoteScannerActive(false);
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [handleBarcodeScan]);

  const onSearchKey = (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const q = search.trim();
    if (!q) return;
    const byBarcode = products.find(p => p.barcode === q);
    if (byBarcode) { handleBarcodeScan(q); return; }
    const byName = products.filter(p => p.name.toLowerCase().includes(q.toLowerCase()));
    if (byName.length === 1 && byName[0].quantity > 0) {
      addItem(byName[0]); showFeedback(`✅ Added: ${byName[0].name}`); setSearch(''); searchRef.current?.focus();
    } else showFeedback(`❌ No exact match for "${q}"`);
  };

  const filtered = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.barcode?.includes(search);
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handlePaystackPay = (idx) => {
    const split = splits[idx];
    const amount = parseFloat(split.amount);
    if (!amount || amount <= 0) return alert('Enter an amount first.');
    if (!paystackKey) return alert('Paystack not configured. Go to Settings → Payment Gateway.');
    if (!window.PaystackPop) return alert('Paystack is not loaded. Please check your internet connection.');

    const email = customer?.email || `walkin${Date.now()}@quickpos.com`;
    const ref = `POS-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    const config = {
      key: paystackKey,
      email,
      amount: Math.round(amount * 100), // Convert GH₵ to pesewas
      currency: 'GHS',
      ref,
      callback: (response) => {
        setSplits(prev => prev.map((s, i) =>
          i === idx ? { ...s, paystackRef: response.reference } : s
        ));
      },
      onClose: () => {},
    };

    if (isMomoMethod(split.method)) {
      config.channels = ['mobile_money'];
      if (split.phone) {
        config.mobile_money = { phone: split.phone, provider: MOMO_PROVIDERS[split.method] };
      }
    } else {
      config.channels = ['card'];
    }

    window.PaystackPop.setup(config).openIframe();
  };

  const handleCheckout = async () => {
    if (items.length === 0 || !canCheckout) return;
    const methodsSummary = [...new Set(splits.map(s => s.method))].join('+');
    try {
      const sale = await api.post('/sales', {
        items: items.map(item => ({ productId: item.productId, quantity: item.quantity, price: item.price, subtotal: item.subtotal })),
        splits: splits.map(s => ({ method: s.method, amount: parseFloat(s.amount) || 0 })),
        customerId: customer?.id || null,
        subtotal,
        tax,
        discount: discountAmount,
        total,
        paymentMethod: methodsSummary,
      });
      clearCart(); setShowPayment(false);
      loadData(); // refresh products to get updated stock
      alert(`Sale #${sale.id} completed successfully!`); searchRef.current?.focus();
    } catch (err) {
      alert('Checkout failed: ' + err.message);
    }
  };

  return (
    <>
      <div className="page-body">
        <div className="pos-layout animate-in">
          {/* Products */}
          <div className="pos-products">
            <div className="toolbar" style={{ marginBottom: 12 }}>
              <div className="search-bar" style={{ flex: 1, position: 'relative' }}>
                <FiSearch className="search-icon" />
                <input ref={searchRef} className="form-input" placeholder="Search or scan barcode… (Enter to add)" value={search}
                  onChange={e => setSearch(e.target.value)} onKeyDown={onSearchKey} style={{ paddingLeft: 40, paddingRight: 36 }} autoFocus />
                {search && <button onClick={() => { setSearch(''); searchRef.current?.focus(); }} style={{ position:'absolute',right:10,top:'50%',transform:'translateY(-50%)',background:'none',border:'none',color:'var(--text-muted)',cursor:'pointer' }}><FiX /></button>}
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                {remoteScannerActive && (
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 4, padding: '0 10px', height: 40,
                    borderRadius: 'var(--radius-md)', background: 'rgba(16,185,129,0.1)',
                    border: '1px solid rgba(16,185,129,0.3)', color: 'var(--accent-success)',
                    fontSize: '0.8rem', fontWeight: 600, whiteSpace: 'nowrap'
                  }}>
                    <FiSmartphone /> Phone Connected
                  </div>
                )}
                <button className="btn btn-primary" onClick={() => setShowScanner(true)}><FiCamera /> Webcams</button>
              </div>
            </div>

            {/* Category filter pills */}
            <div className="category-pills">
              {categories.map(cat => (
                <button
                  key={cat}
                  className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                  {cat !== 'All' && <span className="pill-count">{products.filter(p => p.category === cat).length}</span>}
                </button>
              ))}
            </div>

            {scanFeedback && (
              <div style={{
                padding:'10px 16px',marginBottom:12,borderRadius:'var(--radius-sm)',fontWeight:600,fontSize:'0.85rem',
                animation:'slideUp 200ms ease',
                background: scanFeedback.startsWith('✅')?'rgba(16,185,129,0.1)':scanFeedback.startsWith('⚠️')?'rgba(245,158,11,0.1)':'rgba(239,68,68,0.1)',
                border:`1px solid ${scanFeedback.startsWith('✅')?'rgba(16,185,129,0.3)':scanFeedback.startsWith('⚠️')?'rgba(245,158,11,0.3)':'rgba(239,68,68,0.3)'}`,
                color: scanFeedback.startsWith('✅')?'var(--accent-success)':scanFeedback.startsWith('⚠️')?'var(--accent-warning)':'var(--accent-danger)',
              }}>{scanFeedback}</div>
            )}

            <div className="product-scroll">
              {selectedCategory === 'All' ? (
                /* ── Grouped by category ── */
                (() => {
                  const grouped = {};
                  filtered.forEach(p => {
                    if (!grouped[p.category]) grouped[p.category] = [];
                    grouped[p.category].push(p);
                  });
                  const categoryOrder = Object.keys(grouped).sort();
                  return categoryOrder.length > 0 ? categoryOrder.map(cat => (
                    <div key={cat} className="category-section">
                      <div className="category-section-header">
                        <h4>{cat}</h4>
                        <span className="category-section-count">{grouped[cat].length} items</span>
                      </div>
                      <div className="product-grid">
                        {grouped[cat].map(p => {
                          const inCart = items.find(i => i.productId === p.id);
                          return (
                            <div key={p.id} className={`product-tile ${p.quantity<=0?'out-of-stock':''}`} onClick={() => p.quantity>0 && addItem(p)}>
                              <div className="product-img">
                                {p.image ? <img src={p.image} alt={p.name} loading="lazy" /> : <span className="product-emoji">📦</span>}
                                {p.quantity <= 5 && p.quantity > 0 && <span className="stock-badge low">Low</span>}
                                {p.quantity <= 0 && <span className="stock-badge out">Sold Out</span>}
                                {inCart && <span className="cart-qty-badge">{inCart.quantity}</span>}
                              </div>
                              <div className="product-details">
                                <span className="product-category">{p.category}</span>
                                <div className="product-name">{p.name}</div>
                                <div className="product-bottom">
                                  <div className="product-price">{C}{p.price.toFixed(2)}</div>
                                  <div className="product-stock">{p.quantity > 0 ? `${p.quantity} in stock` : 'Out of stock'}</div>
                                </div>
                              </div>
                              {p.quantity > 0 && <div className="product-add-overlay"><FiPlus /></div>}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )) : (
                    <div style={{textAlign:'center',padding:'60px 20px',color:'var(--text-muted)',fontSize:'0.9rem'}}>No products match your search</div>
                  );
                })()
              ) : (
                /* ── Single category flat grid ── */
                <div className="product-grid">
                  {filtered.map(p => {
                    const inCart = items.find(i => i.productId === p.id);
                    return (
                      <div key={p.id} className={`product-tile ${p.quantity<=0?'out-of-stock':''}`} onClick={() => p.quantity>0 && addItem(p)}>
                        <div className="product-img">
                          {p.image ? <img src={p.image} alt={p.name} loading="lazy" /> : <span className="product-emoji">📦</span>}
                          {p.quantity <= 5 && p.quantity > 0 && <span className="stock-badge low">Low</span>}
                          {p.quantity <= 0 && <span className="stock-badge out">Sold Out</span>}
                          {inCart && <span className="cart-qty-badge">{inCart.quantity}</span>}
                        </div>
                        <div className="product-details">
                          <span className="product-category">{p.category}</span>
                          <div className="product-name">{p.name}</div>
                          <div className="product-bottom">
                            <div className="product-price">{C}{p.price.toFixed(2)}</div>
                            <div className="product-stock">{p.quantity > 0 ? `${p.quantity} in stock` : 'Out of stock'}</div>
                          </div>
                        </div>
                        {p.quantity > 0 && <div className="product-add-overlay"><FiPlus /></div>}
                      </div>
                    );
                  })}
                  {filtered.length===0 && <div style={{gridColumn:'1/-1',textAlign:'center',padding:'60px 20px',color:'var(--text-muted)',fontSize:'0.9rem'}}>No products match your search</div>}
                </div>
              )}
            </div>
          </div>

          {/* Cart */}
          <div className="pos-cart">
            <div className="cart-header">
              <h3><FiShoppingCart style={{marginRight:8,verticalAlign:'middle'}}/> Cart ({items.length})</h3>
              {items.length>0 && <button className="btn btn-ghost btn-sm" onClick={clearCart}>Clear</button>}
            </div>
            {items.length===0 ? (
              <div className="cart-empty"><FiShoppingCart /><p>Cart is empty<br/>Scan or click products</p></div>
            ) : (
              <div className="cart-items">
                {items.map(item => (
                  <div key={item.productId} className="cart-item">
                    <div className="item-info"><div className="item-name">{item.name}</div><div className="item-price">{C}{item.price.toFixed(2)} ea</div></div>
                    <div className="qty-control">
                      <button onClick={() => updateQuantity(item.productId,item.quantity-1)}><FiMinus/></button>
                      <span>{item.quantity}</span>
                      <button onClick={() => item.quantity<item.maxStock && updateQuantity(item.productId,item.quantity+1)}><FiPlus/></button>
                    </div>
                    <div className="item-subtotal">{C}{item.subtotal.toFixed(2)}</div>
                    <button className="btn btn-ghost btn-sm btn-icon" onClick={() => removeItem(item.productId)}><FiTrash2/></button>
                  </div>
                ))}
              </div>
            )}
            {items.length>0 && (
              <>
                <div className="cart-summary">
                  <div style={{display:'flex',gap:8,marginBottom:8}}>
                    <select className="form-select" style={{flex:1,padding:'6px 10px',fontSize:'0.78rem'}} value={customer?.id||''} onChange={e=>{const c=customers.find(c=>c.id===Number(e.target.value));setCustomer(c||null);}}>
                      <option value="">Walk-in Customer</option>
                      {customers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <div style={{display:'flex',alignItems:'center',gap:4,background:'var(--bg-input)',borderRadius:'var(--radius-sm)',padding:'0 10px',border:'1px solid var(--border-subtle)'}}>
                      <FiPercent style={{fontSize:'0.8rem',color:'var(--text-muted)'}}/><input type="number" style={{width:40,border:'none',background:'transparent',color:'var(--text-primary)',fontSize:'0.8rem',outline:'none'}} value={discount} onChange={e=>setDiscount(Math.min(100,Math.max(0,Number(e.target.value))))} placeholder="0"/>
                    </div>
                  </div>
                  <div className="summary-row"><span>Subtotal</span><span>{C}{subtotal.toFixed(2)}</span></div>
                  <div className="summary-row"><span>Tax (16% VAT)</span><span>{C}{tax.toFixed(2)}</span></div>
                  {discountAmount>0 && <div className="summary-row" style={{color:'var(--accent-success)'}}><span>Discount ({discount}%)</span><span>-{C}{discountAmount.toFixed(2)}</span></div>}
                  <div className="summary-row total"><span>Total</span><span>{C}{total.toFixed(2)}</span></div>
                </div>
                <div className="cart-actions"><button className="btn btn-success btn-lg" onClick={openPayment}>Pay {C}{total.toFixed(2)}</button></div>
              </>
            )}
          </div>
        </div>
      </div>

      {showScanner && <BarcodeScanner onScan={handleBarcodeScan} onClose={()=>setShowScanner(false)}/>}

      {/* ── Split Payment Modal ── */}
      {showPayment && (
        <div className="modal-overlay" onClick={()=>setShowPayment(false)}>
          <div className="modal animate-in" onClick={e=>e.stopPropagation()} style={{ maxWidth: 540 }}>
            <div className="modal-header"><h3>Process Payment</h3><button className="btn btn-ghost btn-sm" onClick={()=>setShowPayment(false)}>✕</button></div>
            <div style={{textAlign:'center',marginBottom:20}}>
              <div style={{fontSize:'0.7rem',color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:1}}>Total Amount</div>
              <div style={{fontSize:'2rem',fontWeight:800,color:'var(--accent-primary-hover)'}}>{C}{total.toFixed(2)}</div>
            </div>

            {/* Payment splits */}
            <div style={{display:'flex',flexDirection:'column',gap:12,marginBottom:16}}>
              {splits.map((split, i) => (
                <div key={i} style={{background:'var(--bg-input)',borderRadius:'var(--radius-md)',padding:14,border:'1px solid var(--border-subtle)'}}>
                  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
                    <span style={{fontSize:'0.75rem',fontWeight:700,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:0.5}}>Payment {i+1}</span>
                    {splits.length > 1 && !split.paystackRef && (
                      <button className="btn btn-ghost btn-sm" style={{padding:'2px 6px',fontSize:'0.7rem',color:'var(--accent-danger)'}} onClick={()=>removeSplit(i)}>✕ Remove</button>
                    )}
                  </div>

                  {/* Offline methods */}
                  <div style={{fontSize:'0.65rem',color:'var(--text-muted)',fontWeight:700,textTransform:'uppercase',letterSpacing:0.5,marginBottom:5}}>Offline</div>
                  <div style={{display:'flex',gap:6,marginBottom:paystackKey ? 8 : 10}}>
                    {Object.entries(OFFLINE_METHODS).map(([key, label]) => (
                      <button key={key} className={`btn ${split.method===key?'btn-primary':'btn-ghost'} btn-sm`}
                        style={{flex:1,justifyContent:'center',fontSize:'0.73rem'}}
                        onClick={()=>changeSplitMethod(i,key)}>{label}</button>
                    ))}
                  </div>

                  {/* Paystack methods — only shown when a key is configured */}
                  {paystackKey && (
                    <>
                      <div style={{fontSize:'0.65rem',color:'var(--text-muted)',fontWeight:700,textTransform:'uppercase',letterSpacing:0.5,marginBottom:5}}>🔒 Paystack</div>
                      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6,marginBottom:10}}>
                        {Object.entries(PAYSTACK_METHODS).map(([key, label]) => (
                          <button key={key} className={`btn ${split.method===key?'btn-primary':'btn-ghost'} btn-sm`}
                            style={{justifyContent:'center',fontSize:'0.73rem'}}
                            onClick={()=>changeSplitMethod(i,key)}>{label}</button>
                        ))}
                      </div>
                    </>
                  )}

                  {/* Phone number input — only for MoMo methods before payment */}
                  {isMomoMethod(split.method) && !split.paystackRef && (
                    <input className="form-input" placeholder="Phone number (e.g. 0241234567)"
                      value={split.phone} onChange={e=>updateSplit(i,'phone',e.target.value)}
                      style={{marginBottom:10,fontSize:'0.85rem'}} />
                  )}

                  {/* Amount row — show success badge if Paystack paid, else show input */}
                  {split.paystackRef ? (
                    <div style={{padding:'10px 14px',borderRadius:'var(--radius-sm)',background:'rgba(16,185,129,0.1)',border:'1px solid rgba(16,185,129,0.3)',color:'var(--accent-success)',fontSize:'0.82rem',fontWeight:600}}>
                      ✅ Paid {C}{parseFloat(split.amount).toFixed(2)} · Ref: …{split.paystackRef.slice(-10)}
                    </div>
                  ) : (
                    <div style={{display:'flex',gap:8,alignItems:'center'}}>
                      <div style={{flex:1,position:'relative'}}>
                        <span style={{position:'absolute',left:12,top:'50%',transform:'translateY(-50%)',color:'var(--text-muted)',fontWeight:600,fontSize:'0.85rem'}}>{C}</span>
                        <input className="form-input" type="number" step="0.01" value={split.amount}
                          onChange={e=>updateSplit(i,'amount',e.target.value)}
                          placeholder="0.00" style={{paddingLeft:38,fontSize:'1rem',textAlign:'right'}} />
                      </div>
                      <button className="btn btn-ghost btn-sm" style={{whiteSpace:'nowrap',fontSize:'0.72rem'}}
                        onClick={()=>fillRemaining(i)}>Fill {remaining > 0 ? 'Remaining' : 'Total'}</button>
                    </div>
                  )}

                  {/* Paystack pay button — shown when a Paystack method is selected and not yet paid */}
                  {isPaystackMethod(split.method) && !split.paystackRef && (
                    <button className="btn btn-primary" style={{width:'100%',marginTop:10,justifyContent:'center'}}
                      onClick={()=>handlePaystackPay(i)}
                      disabled={!(parseFloat(split.amount) > 0)}>
                      🔒 Pay {C}{(parseFloat(split.amount)||0).toFixed(2)} via Paystack
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Add split button */}
            <button className="btn btn-ghost" style={{width:'100%',justifyContent:'center',marginBottom:16,borderStyle:'dashed'}} onClick={addSplit}>
              + Add Another Payment Method
            </button>

            {/* Payment summary */}
            <div style={{background:'var(--bg-card)',borderRadius:'var(--radius-md)',padding:14,marginBottom:16,border:'1px solid var(--border-subtle)'}}>
              <div style={{display:'flex',justifyContent:'space-between',marginBottom:6,fontSize:'0.82rem'}}>
                <span style={{color:'var(--text-secondary)'}}>Paid so far</span>
                <span style={{fontWeight:700,color:'var(--text-primary)'}}>{C}{splitTotal.toFixed(2)}</span>
              </div>
              <div style={{display:'flex',justifyContent:'space-between',fontSize:'0.82rem'}}>
                <span style={{color:'var(--text-secondary)'}}>{remaining > 0 ? 'Remaining' : 'Change'}</span>
                <span style={{fontWeight:700,color: remaining > 0 ? 'var(--accent-danger)' : 'var(--accent-success)'}}>
                  {remaining > 0 ? `${C}${remaining.toFixed(2)}` : `${C}${overpaid.toFixed(2)}`}
                </span>
              </div>
              {/* Progress bar */}
              <div style={{marginTop:10,height:6,borderRadius:3,background:'var(--bg-input)',overflow:'hidden'}}>
                <div style={{height:'100%',borderRadius:3,width:`${Math.min(100,(splitTotal/total)*100)}%`,
                  background: splitTotal >= total ? 'var(--accent-success)' : 'var(--accent-warning)',
                  transition:'width 300ms ease'}} />
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={()=>setShowPayment(false)}>Cancel</button>
              <button className="btn btn-success btn-lg" onClick={handleCheckout} disabled={!canCheckout}>
                {splits.length > 1 ? `Complete Split Payment` : 'Complete Sale'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
