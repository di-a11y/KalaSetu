import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import QRCode from 'qrcode';

/* ─────────────────────────────────────────────
   UPI payment window
   Opens at checkout when the customer chooses an online payment. The order is only placed
   once the payment succeeds; if the customer cancels here, nothing is placed and their bag
   stays as it was.

   - Shows a real UPI QR code. Any UPI app (Google Pay, PhonePe, Paytm, BHIM...) that scans
     it opens with the payee and the exact amount already filled in.
   - Optionally asks the customer's UPI app to approve a payment request ("Pay with UPI ID").
   - Checks with the server every few seconds whether the payment arrived. The browser never
     decides that a payment succeeded; only the server's answer counts.
───────────────────────────────────────────── */

const QUIET_ZONE = 4;   // blank border, in QR "squares". The UPI QR spec asks for 4.

/* The QR code, drawn as one SVG path (crisp at any size, nothing injected as HTML) */
export const UpiQr = ({ value, size = 224 }) => {
  const drawing = useMemo(() => {
    try {
      const qr = QRCode.create(value, { errorCorrectionLevel: 'M' });
      const n = qr.modules.size;
      const data = qr.modules.data;
      let d = '';
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          if (data[y * n + x]) d += `M${x + QUIET_ZONE} ${y + QUIET_ZONE}h1v1h-1z`;
        }
      }
      return { n, d };
    } catch {
      return null;
    }
  }, [value]);

  if (!drawing) {
    return <p className="text-sm text-red-600">We couldn’t draw the QR code. Please use “Open UPI app”.</p>;
  }

  const total = drawing.n + QUIET_ZONE * 2;
  return (
    <svg
      role="img"
      aria-label="UPI payment QR code"
      viewBox={`0 0 ${total} ${total}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      style={{ display: 'block' }}
    >
      <rect width={total} height={total} fill="#fff" />
      <path d={drawing.d} fill="#000" />
    </svg>
  );
};

const secondsLeft = (expiresAt) => Math.max(0, Math.ceil(((expiresAt || 0) - Date.now()) / 1000));

const formatClock = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

const isPhone = () => typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

// Only ever use a link our server built for UPI as a QR / button target
const isUpiLink = (link) => typeof link === 'string' && link.startsWith('upi://pay?');

const METHOD_TITLES = { upi: 'Pay with UPI', card: 'Pay by card', netbanking: 'Pay with net banking', wallet: 'Pay with wallet', paylater: 'Pay Later' };
const METHOD_NAMES = { upi: 'UPI', card: 'card', netbanking: 'net banking', wallet: 'wallet', paylater: 'Pay Later' };

const Spinner = () => (
  <span className="inline-block w-3.5 h-3.5 border-2 border-gray-300 border-t-black rounded-full animate-spin" aria-hidden="true" />
);

const UpiPayment = ({
  orderId,
  token,
  backendUrl,
  currency = '₹',
  payment: initialPayment = null,   // given right after checkout; when missing it is fetched
  mode = 'qr',                      // 'qr' | 'vpa'
  vpa = '',
  onClose,
  pollMs = 3000,
}) => {
  const [payment, setPayment] = useState(initialPayment);
  const [phase, setPhase] = useState(initialPayment ? 'waiting' : 'loading');   // loading | waiting | paid | failed | expired | error
  const [activeMode, setActiveMode] = useState(mode);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [remaining, setRemaining] = useState(initialPayment ? secondsLeft(initialPayment.expiresAt) : 0);
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const api = useCallback(
    (path, body = {}) =>
      axios.post(`${backendUrl}/api/order/upi/${path}`, { orderId, ...body }, { headers: { token } }),
    [backendUrl, orderId, token]
  );

  // "Pay with UPI ID": ask the server to send the payment request
  const requestCollect = useCallback(
    async (address) => {
      const res = await api('collect', { vpa: address });
      if (!alive.current) return;
      if (res.data.paid) { setPhase('paid'); return; }
      if (res.data.success) { setNotice(''); return; }
      // couldn't send the request: fall back to the QR code
      setActiveMode('qr');
      setNotice(res.data.message || 'We couldn’t send the request. Please scan the QR code instead.');
    },
    [api]
  );

  // (Re)open the payment window
  const open = useCallback(
    async (firstPayment) => {
      try {
        let current = firstPayment;
        if (!current) {
          const res = await api('pay-link');
          if (!alive.current) return;
          if (res.data.paid) { setPhase('paid'); return; }
          if (!res.data.success) {
            setMessage(res.data.message || 'We couldn’t start the payment.');
            setPhase('error');
            return;
          }
          current = res.data.payment;
        }
        setPayment(current);
        setRemaining(secondsLeft(current.expiresAt));
        setPhase('waiting');
        if (activeMode === 'vpa' && vpa) await requestCollect(vpa);
      } catch (error) {
        console.log(error);
        if (!alive.current) return;
        setMessage('We couldn’t reach the server. Please check your connection and try again.');
        setPhase('error');
      }
    },
    [api, activeMode, vpa, requestCollect]
  );

  // First open
  useEffect(() => {
    if (initialPayment) {
      if (activeMode === 'vpa' && vpa) requestCollect(vpa).catch(console.log);
    } else {
      open(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ask the server every few seconds whether the payment arrived.
  // (Also while "expired": a payment made just before the timer ran out can still arrive.)
  useEffect(() => {
    if (phase !== 'waiting' && phase !== 'expired') return;
    const timer = setInterval(async () => {
      try {
        const res = await api('status');
        if (!alive.current || !res.data.success) return;
        if (res.data.paymentStatus === 'paid') setPhase('paid');
        else if (res.data.paymentStatus === 'failed') setPhase('failed');
        else if (res.data.paymentStatus === 'cancelled') setPhase('cancelled');
        else if (res.data.expired) setPhase('expired');
      } catch {
        /* a hiccup: try again on the next tick */
      }
    }, pollMs);
    return () => clearInterval(timer);
  }, [phase, api, pollMs]);

  // Countdown
  useEffect(() => {
    if (phase !== 'waiting' || !payment) return;
    const tick = () => {
      const left = secondsLeft(payment.expiresAt);
      setRemaining(left);
      if (left <= 0) setPhase('expired');
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [phase, payment]);

  // After a successful payment: carry on to the order page
  const finish = useCallback(() => {
    if (onClose) onClose('paid');
  }, [onClose]);

  // Leave without paying. The server drops the order (it never counted as placed) and the bag stays.
  // (There is deliberately no Esc / click-outside shortcut: a payment may be in progress in the UPI app.)
  const cancelPayment = async () => {
    setBusy(true);
    try {
      const res = await api('cancel');
      if (!alive.current) return;
      if (res.data.paid) {          // it went through at the last moment
        setBusy(false);
        setPhase('paid');
        return;
      }
    } catch (error) {
      console.log(error);           // the order stays hidden on the server either way
    }
    if (alive.current) setBusy(false);
    if (onClose) onClose('cancelled');
  };

  const renew = async () => {
    setNotice('');
    setPhase('loading');
    await open(null);
  };

  const demoConfirm = async (outcome) => {
    setBusy(true);
    try {
      const res = await api('demo-confirm', { outcome });
      if (!alive.current) return;
      if (!res.data.success) { setNotice(res.data.message || 'Not available'); return; }
      setPhase(res.data.paymentStatus === 'paid' ? 'paid' : 'failed');
    } catch (error) {
      console.log(error);
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const method = payment?.method || 'upi';
  const isUpi = method === 'upi';
  const methodName = METHOD_NAMES[method] || 'online';
  const amountText = payment ? `${currency}${Number(payment.amount).toLocaleString('en-IN')}` : '';
  const link = payment && isUpiLink(payment.link) ? payment.link : '';

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 px-4 py-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upi-title"
    >
      <div className="relative w-full max-w-md bg-white p-6 sm:p-8 shadow-2xl">

        {/* Header */}
        <div className="text-center mb-5">
          <p id="upi-title" className="text-xs font-bold uppercase tracking-widest text-gray-500">{METHOD_TITLES[method] || 'Pay online'}</p>
          {payment && <p className="text-3xl font-black mt-1">{amountText}</p>}
          {payment && <p className="text-xs text-gray-500 mt-1">to {payment.payeeName}</p>}
        </div>

        {notice && (
          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 px-3 py-2 mb-4">{notice}</p>
        )}

        {/* ── Loading ── */}
        {phase === 'loading' && (
          <p className="text-center text-sm text-gray-500 py-10"><Spinner /> Preparing your payment…</p>
        )}

        {/* ── Error ── */}
        {phase === 'error' && (
          <div className="text-center py-6">
            <p className="text-sm text-red-600 mb-4">{message}</p>
            <button onClick={renew} className="px-6 py-3 bg-black text-white text-sm font-bold uppercase hover:bg-gray-800 transition-colors">
              Try again
            </button>
          </div>
        )}

        {/* ── Waiting: scan the QR code ── */}
        {phase === 'waiting' && payment && isUpi && activeMode === 'qr' && (
          <div className="flex flex-col items-center">
            <div className="border border-gray-200 p-2">
              {link ? <UpiQr value={link} /> : <p className="text-sm text-red-600 p-6">Payment link unavailable.</p>}
            </div>
            <p className="text-sm font-semibold mt-4 text-center">Scan with any UPI app</p>
            <p className="text-xs text-gray-500 mt-1 text-center">
              Google Pay, PhonePe, Paytm, BHIM… The amount {amountText} fills in automatically.
            </p>

            {link && isPhone() && (
              <a
                href={link}
                className="mt-4 w-full text-center px-6 py-3 bg-black text-white text-sm font-bold uppercase hover:bg-gray-800 transition-colors"
              >
                Open UPI app
              </a>
            )}

            <p className="mt-4 text-xs text-gray-500">
              QR valid for <span className="font-mono font-semibold text-black">{formatClock(remaining)}</span>
            </p>

            {payment.collectEnabled && (
              <button
                type="button"
                onClick={() => { setActiveMode('vpa'); setNotice(''); }}
                className="mt-3 text-xs underline text-gray-600 hover:text-black"
              >
                Pay with UPI ID instead
              </button>
            )}
          </div>
        )}

        {/* ── Waiting: payment request sent to the customer's UPI ID ── */}
        {phase === 'waiting' && payment && isUpi && activeMode === 'vpa' && (
          <div className="flex flex-col items-center text-center">
            <p className="text-sm font-semibold">Payment request sent</p>
            <p className="text-sm text-gray-600 mt-2">
              Open your UPI app and approve <strong>{amountText}</strong>{vpa ? <> for <strong>{vpa}</strong></> : null}.
            </p>
            <p className="mt-4 text-xs text-gray-500">
              Request valid for <span className="font-mono font-semibold text-black">{formatClock(remaining)}</span>
            </p>
            <button
              type="button"
              onClick={() => { setActiveMode('qr'); setNotice(''); }}
              className="mt-3 text-xs underline text-gray-600 hover:text-black"
            >
              Show QR code instead
            </button>
          </div>
        )}

        {/* ── Waiting: card / net banking / wallet / pay later (no QR code) ── */}
        {phase === 'waiting' && payment && !isUpi && (
          <div className="flex flex-col items-center text-center">
            <p className="text-sm font-semibold">Complete your {methodName} payment</p>
            {payment.demo && (
              <p className="text-xs text-gray-500 mt-2">
                Secure {methodName} payments will be connected soon. For now this is a demo screen.
              </p>
            )}
            <p className="mt-4 text-xs text-gray-500">
              Valid for <span className="font-mono font-semibold text-black">{formatClock(remaining)}</span>
            </p>
          </div>
        )}

        {phase === 'waiting' && payment && (
          <p className="flex items-center justify-center gap-2 mt-5 text-xs text-gray-600" role="status">
            <Spinner /> Waiting for payment…
          </p>
        )}

        {/* ── Paid ── */}
        {phase === 'paid' && (
          <div className="text-center py-4">
            <div className="mx-auto w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mb-3">
              <svg className="w-7 h-7 text-green-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-lg font-bold" role="status">Payment received</p>
            <p className="text-sm text-gray-500 mt-1">Thank you! Your order is placed.</p>
            <button onClick={finish} className="mt-5 w-full px-6 py-3 bg-black text-white text-sm font-bold uppercase hover:bg-gray-800 transition-colors">
              View my orders
            </button>
          </div>
        )}

        {/* ── Failed ── */}
        {phase === 'failed' && (
          <div className="text-center py-4">
            <p className="text-lg font-bold">Payment didn’t go through</p>
            <p className="text-sm text-gray-500 mt-1">No money was taken for this order. You can try again.</p>
            <button onClick={renew} className="mt-5 w-full px-6 py-3 bg-black text-white text-sm font-bold uppercase hover:bg-gray-800 transition-colors">
              Try again
            </button>
          </div>
        )}

        {/* ── Expired ── */}
        {phase === 'expired' && (
          <div className="text-center py-4">
            <p className="text-lg font-bold">This {!isUpi ? 'payment window' : activeMode === 'vpa' ? 'request' : 'QR code'} has expired</p>
            <p className="text-sm text-gray-500 mt-1">For your safety it only works for a few minutes. Get a fresh one to continue.</p>
            <button onClick={renew} className="mt-5 w-full px-6 py-3 bg-black text-white text-sm font-bold uppercase hover:bg-gray-800 transition-colors">
              {!isUpi ? 'Start again' : activeMode === 'vpa' ? 'Send a new request' : 'Get a new QR code'}
            </button>
          </div>
        )}

        {/* ── Cancelled somewhere else ── */}
        {phase === 'cancelled' && (
          <div className="text-center py-4">
            <p className="text-lg font-bold">This payment was cancelled</p>
            <p className="text-sm text-gray-500 mt-1">Nothing was charged and your bag is unchanged.</p>
            <button onClick={() => onClose && onClose('cancelled')} className="mt-5 w-full px-6 py-3 bg-black text-white text-sm font-bold uppercase hover:bg-gray-800 transition-colors">
              Back to checkout
            </button>
          </div>
        )}

        {/* ── Demo panel: only when the server is in demo mode ── */}
        {payment?.demo && phase !== 'paid' && phase !== 'loading' && phase !== 'cancelled' && (
          <div className="mt-6 border border-dashed border-amber-400 bg-amber-50 p-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-amber-900">Demo mode · no real money moves</p>
            <p className="text-xs text-amber-900/80 mt-1">Pretend the customer finished paying in their UPI app:</p>
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => demoConfirm('success')}
                disabled={busy}
                className="flex-1 px-3 py-2 text-xs font-bold bg-green-700 text-white hover:bg-green-800 disabled:opacity-60"
              >
                Simulate successful payment
              </button>
              <button
                onClick={() => demoConfirm('failure')}
                disabled={busy}
                className="flex-1 px-3 py-2 text-xs font-bold border border-gray-400 bg-white hover:bg-gray-50 disabled:opacity-60"
              >
                Simulate failed payment
              </button>
            </div>
          </div>
        )}

        {/* ── Cancel ── */}
        {phase !== 'paid' && phase !== 'cancelled' && (
          <div className="text-center mt-5">
            <button
              onClick={cancelPayment}
              disabled={busy}
              className="text-xs underline text-gray-500 hover:text-black disabled:opacity-60"
            >
              Cancel payment
            </button>
            <p className="text-[11px] text-gray-400 mt-1">
              Your order is placed only after the payment is complete. If you cancel, nothing is charged and your bag stays as it is.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default UpiPayment;
