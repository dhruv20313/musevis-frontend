'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Checkout from './Checkout';
import './premium.css';

const plans = [
  {
    id: 'standard',
    name: 'Standard',
    badge: '₹99 for 3 months',
    today: 99,
    line: '₹99 for 3 months',
    then: '₹129/month after',
    accent: '#a78bfa',
    perks: ['1 Standard account', 'Offline listening', 'Very high audio quality', 'Cancel anytime'],
  },
  {
    id: 'platinum',
    name: 'Platinum',
    badge: 'Most features',
    today: 249,
    line: '₹249 / month',
    then: 'Billed monthly',
    accent: '#54d6c7',
    perks: ['Up to 3 accounts', 'Lossless audio quality', 'Personal DJ and smart playlists', 'Mix your playlists', 'Cancel anytime'],
  },
  {
    id: 'student',
    name: 'Student',
    badge: 'Savings available',
    today: 59,
    line: '₹59 / month',
    then: 'For eligible students',
    accent: '#f4bd77',
    perks: ['1 verified student account', 'Offline listening', 'Very high audio quality', 'Cancel anytime'],
  },
];

const compare = [
  ['Ad-free music listening', false],
  ['Offline listening', false],
  ['Play songs in any order', false],
  ['Very high audio quality', false],
  ['Live visualizer', true],
];

export default function Pricing() {
  const [selected, setSelected] = useState(null);
  const [theme, setTheme] = useState('dark');
  const [hasPremium, setHasPremium] = useState(false);
  const [activePlan, setActivePlan] = useState(null);
  const [refundNotice, setRefundNotice] = useState('');

  function syncPremiumState() {
    const isPrem = window.localStorage.getItem('musevis_premium') === 'true';
    setHasPremium(isPrem);
    if (!isPrem) {
      setActivePlan(null);
      return;
    }
    try {
      const parsed = JSON.parse(window.localStorage.getItem('musevis_premium_plan') || 'null');
      setActivePlan(parsed);
    } catch {
      setActivePlan(null);
    }
  }

  useEffect(() => {
    const saved = window.localStorage.getItem('musevis_theme');
    if (saved === 'light' || saved === 'dark') {
      setTheme(saved);
    }
    syncPremiumState();
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('musevis_theme', theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  function handleRefund() {
    window.localStorage.setItem('musevis_premium', 'false');
    window.localStorage.removeItem('musevis_premium_plan');
    setHasPremium(false);
    setActivePlan(null);
    setRefundNotice('Demo refund processed — Premium removed and Live Visualizer locked.');
  }

  return (
    <div className="app premium">
      <header className="top">
        <Link href="/" className="brand">muse<span>vis</span><small>FEEL THE FREQUENCY</small></Link>
        <nav className="premium-nav">
          <button
            type="button"
            className="chip theme-switch"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? '☀ Light' : '☾ Dark'}
          </button>
          <Link href="/" className="chip">Back to player</Link>
          <Link href="/login" className="chip">Log in</Link>
        </nav>
      </header>

      <section className="hero" data-theme={theme}>
        <span className="eyebrow">MUSEVIS PREMIUM</span>
        <h1>Hear every colour of your music.</h1>
        <p>Try 3 months of Standard for ₹99, then ₹129/month. Cancel anytime.</p>
        <div>
          <button type="button" className="pill solid" onClick={() => setSelected(plans[0])}>Try 3 months for ₹99</button>
          <a className="pill" href="#plans">View all plans</a>
        </div>
        <small>Demo pricing. No real offer, charge or subscription.</small>
      </section>

      {hasPremium && (
        <section className="section">
          <div className="sidecard">
            <span className="eyebrow">CURRENT PLAN</span>
            <h3>Premium {activePlan?.name || 'Active'}</h3>
            <p>
              {activePlan?.line ? `${activePlan.line} · ` : ''}
              {activePlan?.reference ? `Ref ${activePlan.reference} · ` : ''}
              Live Visualizer is unlocked.
            </p>
            <div style={{ marginTop: 12, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="chip" onClick={handleRefund}>
                Refund &amp; cancel Premium
              </button>
              <Link href="/" className="chip theme-switch" style={{ textDecoration: 'none' }}>
                Open visualizer on player
              </Link>
            </div>
          </div>
        </section>
      )}

      {refundNotice && (
        <section className="section">
          <div className="sidecard">
            <p>{refundNotice}</p>
          </div>
        </section>
      )}

      <section className="compare">
        <h2>Experience the difference</h2>
        <table>
          <thead>
            <tr>
              <th>What you get</th>
              <th>Free</th>
              <th>Premium</th>
            </tr>
          </thead>
          <tbody>
            {compare.map(([label, free]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td aria-label={free ? 'Included' : 'Not included'}>{free ? '✓' : '—'}</td>
                <td aria-label="Included" className="yes">✓</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section id="plans">
        <h2>There’s a plan for everyone</h2>
        <div className="plans">
          {plans.map((p) => {
            const isCurrent = hasPremium && activePlan?.id === p.id;
            return (
              <article key={p.id} className="plan" style={{ '--accent': p.accent }}>
                <span className="badge">{isCurrent ? 'Current plan' : p.badge}</span>
                <span className="eyebrow">PREMIUM</span>
                <h3>{p.name}</h3>
                <strong>{p.line}</strong>
                <small>{p.then}</small>
                <ul>{p.perks.map((perk) => <li key={perk}>{perk}</li>)}</ul>
                <button type="button" onClick={() => setSelected(p)}>
                  {isCurrent ? `Current plan (${p.name})` : `Get Premium ${p.name}`}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <div className="note">DEMO ONLY · PLANS, PRICES AND PAYMENTS ARE SIMULATED</div>

      {selected && (
        <Checkout
          plan={selected}
          onClose={() => setSelected(null)}
          onSuccess={() => {
            setRefundNotice('');
            syncPremiumState();
          }}
        />
      )}
    </div>
  );
}
