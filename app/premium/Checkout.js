'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

// Fake checkout: no payment fields, no network calls.
const methods = [
  { id: 'card', label: 'Test card', detail: '4242 4242 4242 4242' },
  { id: 'upi', label: 'Test UPI', detail: 'demo@testupi' },
];

export default function Checkout({ plan, onClose, onSuccess }) {
  const dialog = useRef(null);
  const [method, setMethod] = useState(methods[0]);
  const [step, setStep] = useState('review');
  const [reference, setReference] = useState('');

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
  }, []);

  useEffect(() => {
    if (step !== 'processing') return;
    const timer = setTimeout(() => {
      const ref = 'DEMO-' + Math.random().toString(36).slice(2, 8).toUpperCase();
      window.localStorage.setItem('musevis_premium', 'true');
      window.localStorage.setItem(
        'musevis_premium_plan',
        JSON.stringify({
          id: plan.id,
          name: plan.name,
          line: plan.line,
          amount: plan.today,
          method: method.label,
          reference: ref,
        })
      );
      if (onSuccess) onSuccess();
      setReference(ref);
      setStep('done');
    }, 1800);
    return () => clearTimeout(timer);
  }, [step, plan, method, onSuccess]);

  return (
    <dialog ref={dialog} className="checkout" onClose={onClose} aria-labelledby="checkout-title">
      <button className="close" aria-label="Close" onClick={() => dialog.current.close()}>✕</button>
      <span className="demo-flag">DEMO — NO MONEY IS CHARGED</span>

      {step === 'review' && (
        <>
          <h2 id="checkout-title">Premium {plan.name}</h2>
          <div className="summary"><span>{plan.line}<small>{plan.then}</small></span><b>₹{plan.today}</b></div>
          <fieldset>
            <legend>Payment method (sample data)</legend>
            {methods.map((m) => (
              <label key={m.id}>
                <input type="radio" name="method" checked={method.id === m.id} onChange={() => setMethod(m)} />
                <span>{m.label}<small>{m.detail}</small></span>
              </label>
            ))}
          </fieldset>
          <button className="pill solid wide" onClick={() => setStep('processing')}>Simulate payment of ₹{plan.today}</button>
        </>
      )}

      {step === 'processing' && (
        <div className="result" role="status">
          <div className="spinner" />
          <h2 id="checkout-title">Processing test payment…</h2>
        </div>
      )}

      {step === 'done' && (
        <div className="result" role="status">
          <div className="tick">✓</div>
          <h2 id="checkout-title">Test payment successful</h2>
          <p>Premium {plan.name} · ₹{plan.today} · {method.label}<br />Reference {reference}</p>
          <p><small>Live Visualizer unlocked. Nothing was charged.</small></p>
          <Link href="/" className="pill solid wide">Back to player</Link>
        </div>
      )}
    </dialog>
  );
}
