import { useState, useRef, useEffect, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

const API_URL = '/api/scan';

export default function MobileScanPage() {
  const scannerRef = useRef(null);
  const readerRef = useRef(null);
  const isInitializingRef = useRef(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [lastScan, setLastScan] = useState(null);
  const [scanHistory, setScanHistory] = useState([]);
  const [manualCode, setManualCode] = useState('');
  const [sending, setSending] = useState(false);

  const sendBarcode = useCallback(async (barcode) => {
    setSending(true);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ barcode, source: 'phone' }),
      });
      if (res.ok) {
        setLastScan({ barcode, time: new Date(), status: 'sent' });
        setScanHistory(prev => [{ barcode, time: new Date(), status: 'sent' }, ...prev].slice(0, 20));
      } else {
        setLastScan({ barcode, time: new Date(), status: 'error' });
      }
    } catch {
      setLastScan({ barcode, time: new Date(), status: 'error' });
    }
    setSending(false);
  }, []);

  const onScanSuccess = useCallback((decodedText) => {
    // Vibrate for feedback
    if (navigator.vibrate) navigator.vibrate(200);
    sendBarcode(decodedText);
    // Restart scanner after a short delay so they can scan the next item
    setTimeout(() => {
      startScannerInstance();
    }, 1500);
  }, [sendBarcode]);

  const startScannerInstance = async () => {
    if (isInitializingRef.current) return;
    isInitializingRef.current = true;

    if (scannerRef.current) {
      try { await scannerRef.current.stop(); } catch {}
      scannerRef.current = null;
    }
    await new Promise(r => setTimeout(r, 200));
    if (!document.getElementById('mobile-reader')) {
      isInitializingRef.current = false;
      return;
    }
    try {
      const scanner = new Html5Qrcode('mobile-reader', {
        formatsToSupport: [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16],
        experimentalFeatures: { useBarCodeDetectorIfSupported: true },
      });
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 15, qrbox: { width: 280, height: 150 }, disableFlip: false },
        (text) => {
          scanner.stop().catch(() => {});
          scannerRef.current = null;
          onScanSuccess(text);
        },
        () => {}
      );
      setScanning(true);
      setError('');
    } catch (err) {
      setError(typeof err === 'string' ? err : 'Could not start camera. Allow camera permissions and try again.');
    } finally {
      isInitializingRef.current = false;
    }
  };

  useEffect(() => {
    startScannerInstance();
    return () => {
      if (scannerRef.current) { scannerRef.current.stop().catch(() => {}); scannerRef.current = null; }
    };
  }, []);

  const handleManualSend = () => {
    if (manualCode.trim()) {
      sendBarcode(manualCode.trim());
      setManualCode('');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #16213e 100%)',
      color: '#e2e8f0',
      fontFamily: "'Inter', -apple-system, sans-serif",
      padding: '0',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 20px',
        background: 'rgba(255,255,255,0.03)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, letterSpacing: '-0.02em' }}>📱 QuickPOS Scanner</div>
          <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: 2 }}>Remote barcode scanner</div>
        </div>
        <div style={{
          padding: '4px 12px',
          borderRadius: 20,
          fontSize: '0.68rem',
          fontWeight: 700,
          background: scanning ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
          color: scanning ? '#10b981' : '#ef4444',
          border: `1px solid ${scanning ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
        }}>
          {scanning ? '● Connected' : '○ Offline'}
        </div>
      </div>

      {/* Scanner View */}
      <div style={{ padding: '16px 16px 0' }}>
        <div
          id="mobile-reader"
          ref={readerRef}
          style={{
            width: '100%',
            minHeight: 300,
            borderRadius: 16,
            overflow: 'hidden',
            background: '#000',
            position: 'relative',
          }}
        />
        <style>{`
          #mobile-reader video { width: 100% !important; height: auto !important; object-fit: cover !important; display: block !important; }
          #mobile-reader img[alt="Info icon"] { display: none !important; }
          #mobile-reader > div { max-width: 100% !important; }
        `}</style>
      </div>

      {/* Status */}
      <div style={{ padding: '12px 16px' }}>
        {error && (
          <div style={{
            padding: '12px 16px', borderRadius: 12, marginBottom: 12,
            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
            color: '#ef4444', fontSize: '0.8rem',
          }}>{error}</div>
        )}

        {lastScan && (
          <div style={{
            padding: '14px 16px', borderRadius: 12, marginBottom: 12,
            background: lastScan.status === 'sent' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
            border: `1px solid ${lastScan.status === 'sent' ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`,
          }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: lastScan.status === 'sent' ? '#10b981' : '#ef4444', marginBottom: 4 }}>
              {lastScan.status === 'sent' ? '✅ Sent to POS' : '❌ Failed to send'}
            </div>
            <div style={{ fontFamily: 'monospace', fontSize: '1.3rem', fontWeight: 700, letterSpacing: 2 }}>
              {lastScan.barcode}
            </div>
            {sending && <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: 4 }}>Sending…</div>}
          </div>
        )}

        {scanning && !lastScan && (
          <div style={{
            textAlign: 'center', padding: '14px', borderRadius: 12,
            background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.15)',
            color: '#818cf8', fontSize: '0.82rem', fontWeight: 600,
          }}>
            🔍 Point camera at a barcode to scan
          </div>
        )}
      </div>

      {/* Manual Entry */}
      <div style={{ padding: '0 16px 16px' }}>
        <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginBottom: 8, fontWeight: 600 }}>Or type barcode manually:</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            value={manualCode}
            onChange={e => setManualCode(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleManualSend(); }}
            placeholder="Enter barcode number…"
            style={{
              flex: 1, padding: '12px 16px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.1)',
              background: 'rgba(255,255,255,0.04)', color: '#e2e8f0', fontSize: '1rem',
              fontFamily: 'monospace', outline: 'none',
            }}
          />
          <button
            onClick={handleManualSend}
            disabled={!manualCode.trim() || sending}
            style={{
              padding: '12px 20px', borderRadius: 12, border: 'none',
              background: manualCode.trim() ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'rgba(255,255,255,0.05)',
              color: 'white', fontWeight: 700, fontSize: '0.85rem', cursor: manualCode.trim() ? 'pointer' : 'default',
              opacity: manualCode.trim() ? 1 : 0.4,
            }}
          >
            Send
          </button>
        </div>
      </div>

      {/* Scan History */}
      {scanHistory.length > 0 && (
        <div style={{ padding: '0 16px 24px', flex: 1 }}>
          <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginBottom: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>
            Scan History
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {scanHistory.map((scan, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 14px', borderRadius: 10,
                background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)',
              }}>
                <span style={{ fontFamily: 'monospace', fontSize: '0.85rem', fontWeight: 600 }}>{scan.barcode}</span>
                <span style={{ fontSize: '0.65rem', color: '#64748b' }}>
                  {scan.time.toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer */}
      <div style={{
        padding: '12px 16px',
        textAlign: 'center',
        color: '#475569',
        fontSize: '0.68rem',
        borderTop: '1px solid rgba(255,255,255,0.04)',
        marginTop: 'auto',
      }}>
        QuickPOS Remote Scanner • Scans are sent to the POS system instantly
      </div>
    </div>
  );
}
