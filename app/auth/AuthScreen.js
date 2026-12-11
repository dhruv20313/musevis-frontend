'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import './auth.css';
import { logIn, signUp } from './users';

// No backend yet, so signups stay in this browser.
export default function AuthScreen({ mode }) {
  const signup = mode === 'signup';
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setError('');
    setDone(false);
    if (signup && data.get('password') !== data.get('confirm')) {
      setError('Passwords do not match.');
      return;
    }
    try {
      if (!signup) {
        if (await logIn(data.get('email'), data.get('password'))) router.push('/');
        else setError('Invalid email or password.');
        return;
      }
      const problem = await signUp(data.get('name'), data.get('email'), data.get('password'));
      if (problem) {
        setError(problem);
        return;
      }
      form.reset();
      setDone(true);
    } catch {
      setError('Could not use browser storage. Open the app on localhost or HTTPS.');
    }
  }

  const field = (name, label, props) => (
    <label className="field">
      <span>{label}</span>
      <input name={name} required {...props} />
    </label>
  );

  return (
    <div className="auth">
      <section className="auth-card">
        <div className="auth-showcase">
          <Link href="/" className="brand">muse<span>vis</span><small>FEEL THE FREQUENCY</small></Link>
          <div className="auth-orb" aria-hidden="true">✦</div>
          <div>
            <span className="eyebrow">YOUR PERSONAL SOUNDSPACE</span>
            <h2>Find your frequency.</h2>
            <p>Sound, colour and feeling — all in sync.</p>
            <div className="auth-wave" aria-hidden="true">
              {Array.from({ length: 36 }, (_, i) => (
                <i key={i} style={{ '--h': `${10 + ((i * 17) % 34)}px`, animationDelay: `${(i % 7) * -0.17}s` }} />
              ))}
            </div>
          </div>
        </div>

        <main className="auth-panel">
          <nav className="auth-tabs" aria-label="Authentication">
            <Link href="/login" aria-current={signup ? undefined : 'page'}>Log in</Link>
            <Link href="/signup" aria-current={signup ? 'page' : undefined}>Sign up</Link>
          </nav>

          <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="auth-sub">{signup ? 'Start building your soundscape.' : 'Log in to return to your soundscape.'}</p>

          <form onSubmit={submit} onChange={() => { setError(''); setDone(false); }}>
            {signup && field('name', 'Name', { autoComplete: 'name', placeholder: 'Your name' })}
            {field('email', 'Email', { type: 'email', autoComplete: 'email', placeholder: 'you@example.com' })}
            <div className="password">
              {field('password', 'Password', {
                type: show ? 'text' : 'password',
                autoComplete: signup ? 'new-password' : 'current-password',
                minLength: signup ? 8 : undefined,
                placeholder: signup ? 'At least 8 characters' : 'Your password',
              })}
              <button type="button" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
            </div>
            {signup && field('confirm', 'Confirm password', {
              type: show ? 'text' : 'password',
              autoComplete: 'new-password',
              placeholder: 'Repeat your password',
            })}
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="auth-submit">{signup ? 'Create account' : 'Log in'}</button>
            {done && <p className="auth-ok" role="status">Account saved in this browser. <Link href="/login">Log in →</Link></p>}
          </form>

          <p className="auth-switch">
            {signup ? 'Already have an account? ' : 'New to MuseVis? '}
            <Link href={signup ? '/login' : '/signup'}>{signup ? 'Log in' : 'Create an account'}</Link>
          </p>
          <Link href="/" className="auth-guest">Continue as guest</Link>
          <p className="auth-note">Demo screen. Please don’t enter a real password.</p>
        </main>
      </section>
    </div>
  );
}
