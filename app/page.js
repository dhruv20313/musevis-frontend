'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { songs, moods } from './songs';
import { currentUser, logOut } from './auth/users';

const time = (n) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
const bars = (count, base, step, range) =>
  Array.from({ length: count }, (_, i) => <i key={i} style={{ '--h': `${base + ((i * step) % range)}px` }} />);

export default function Home() {
  const [player, setPlayer] = useState({ current: 0, elapsed: 0 });
  const [playing, setPlaying] = useState(false);
  const [favs, setFavs] = useState(() => new Set());
  const [query, setQuery] = useState('');
  const [mood, setMood] = useState('All');
  const [toast, setToast] = useState({ text: '', show: false });
  const toastTimer = useRef(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    setUser(currentUser());
  }, []);

  function logout() {
    logOut();
    setUser(null);
  }

  const { current, elapsed } = player;
  const song = songs[current];
  const playIcon = playing ? 'Ⅱ' : '▶';

  useEffect(() => {
    if (!playing) return;
    const tick = setInterval(() => {
      setPlayer((p) =>
        p.elapsed + 1 >= songs[p.current].duration
          ? { current: (p.current + 1) % songs.length, elapsed: 0 }
          : { ...p, elapsed: p.elapsed + 1 }
      );
    }, 1000);
    return () => clearInterval(tick);
  }, [playing]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  function selectTrack(i) {
    setPlayer({ current: (i + songs.length) % songs.length, elapsed: 0 });
    setPlaying(true);
  }

  function toggleFav(i) {
    setFavs((old) => {
      const next = new Set(old);
      if (!next.delete(i)) next.add(i);
      return next;
    });
  }

  function toggleFeatureFav() {
    const text = favs.has(current) ? 'Removed from favourites' : 'Added to favourites';
    toggleFav(current);
    setToast({ text, show: true });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast({ text, show: false }), 1800);
  }

  function seek(e) {
    const r = e.currentTarget.getBoundingClientRect();
    setPlayer({ current, elapsed: Math.round(((e.clientX - r.left) / r.width) * song.duration) });
  }

  const q = query.toLowerCase();
  const visible = songs
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => (mood === 'All' || s.mood === mood) && `${s.title} ${s.artist} ${s.album}`.toLowerCase().includes(q));

  return (
    <>
      <div className="app">
        <header className="top">
          <div className="brand">muse<span>vis</span><small>FEEL THE FREQUENCY</small></div>
          <div className="topright">
            <Link href="/premium" className="chip" style={{ textDecoration: 'none' }}>Premium</Link>
            {user ? (
              <>
                <div className="userinfo"><b>{user.name}</b><small>{user.email}</small></div>
                <div className="avatar" aria-hidden="true">{user.name[0]}</div>
                <button className="chip logout" onClick={logout}>Log out</button>
              </>
            ) : (
              <>
                <span>Listening space</span>
                <Link href="/login" className="chip" style={{ textDecoration: 'none' }}>Log in</Link>
                <div className="avatar">M</div>
              </>
            )}
          </div>
        </header>
        <div className="headline">
          <span className="eyebrow">{user ? `WELCOME BACK, ${user.name.toUpperCase()}` : 'YOUR PERSONAL SOUNDSPACE'}</span>
          <h1>Find your frequency.</h1>
          <p>Sound, colour and feeling — all in sync.</p>
        </div>

        <div className="layout">
          <main>
            <section className="feature">
              <div className="art">{song.icon}</div>
              <div>
                <span className="eyebrow">NOW IN THE SPOTLIGHT</span>
                <h2>{song.title}</h2>
                <div className="artist">{song.artist} · {song.album}</div>
                <div className="chips">
                  <span className="chip">{song.mood}</span>
                  <span className="chip">108 BPM</span>
                  <span className="chip">Stereo</span>
                </div>
                <div className="actions">
                  <button className="play" aria-label="Play" onClick={() => setPlaying(!playing)}>{playIcon}</button>
                  <button className="heart" aria-label="Favorite" onClick={toggleFeatureFav}>{favs.has(current) ? '♥' : '♡'}</button>
                  <span className="muted" style={{ color: '#9694ac', fontSize: 12 }}>Curated for your mood</span>
                </div>
                <div className="bars">{bars(22, 8, 13, 27)}</div>
              </div>
            </section>

            <section className="section">
              <div className="sectionhead">
                <div><h2>Your sound library</h2><small>Demo tracks · tap any track to play</small></div>
                <input className="search" placeholder="Search tracks…" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <div className="tracks">
                {visible.map(({ s, i }) => (
                  <div key={i} className={`track ${i === current ? 'active' : ''}`} onClick={() => selectTrack(i)}>
                    <div className={`cover ${s.cover}`}>{s.icon}</div>
                    <div className="trackinfo"><b>{s.title}</b><small>{s.artist} · {s.album}</small></div>
                    <span className="duration">{time(s.duration)}</span>
                    <button aria-label="Favorite" onClick={(e) => { e.stopPropagation(); toggleFav(i); }}>
                      {favs.has(i) ? '♥' : '♡'}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </main>

          <aside className="right">
            <section className="sidecard">
              <h3>Choose your mood</h3>
              <div className="moodgrid">
                {moods.map((m) => (
                  <button key={m.name} className={`mood ${mood === m.name ? 'selected' : ''}`} onClick={() => setMood(m.name)}>
                    <span>{m.icon}</span>{m.label}<small>{m.hint}</small>
                  </button>
                ))}
              </div>
            </section>
            <section className="sidecard">
              <h3>Live visualizer</h3>
              <div className={`visual ${playing ? 'playing' : ''}`}>{bars(28, 12, 17, 30)}</div>
              <p>{playing ? `Visualizing ${song.mood.toLowerCase()} frequencies…` : 'Press play to bring the soundscape to life.'}</p>
            </section>
          </aside>
        </div>

        <footer className="player">
          <div className="now">
            <div className={`cover ${song.cover}`}>{song.icon}</div>
            <div style={{ minWidth: 0 }}><b>{song.title}</b><small>{song.artist}</small></div>
          </div>
          <div className="controls">
            <div className="controlbuttons">
              <button aria-label="Previous" onClick={() => selectTrack(current - 1)}>↶</button>
              <button className="play" aria-label="Play or pause" onClick={() => setPlaying(!playing)}>{playIcon}</button>
              <button aria-label="Next" onClick={() => selectTrack(current + 1)}>↷</button>
            </div>
            <div className="seek">
              <span>{time(elapsed)}</span>
              <div className="range" onClick={seek}><i style={{ width: `${(elapsed / song.duration) * 100}%` }} /></div>
              <span>{time(song.duration)}</span>
            </div>
          </div>
          <div className="volume">◖ <input type="range" min="0" max="100" defaultValue="70" aria-label="Volume" /></div>
        </footer>
        <div className="note">FRONTEND-ONLY EXPERIENCE · ALL TRACKS AND PLAYBACK STATES ARE SIMULATED DEMO DATA · NO SPOTIFY OR FIREBASE CONNECTION</div>
      </div>
      <div className={`toast ${toast.show ? 'show' : ''}`}>{toast.text}</div>
    </>
  );
}
