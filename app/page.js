'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { songs, moods, fetchOnlineSongs } from './songs';
import { currentUser, logOut } from './auth/users';

const time = (n) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
const bars = (count, base, step, range) =>
  Array.from({ length: count }, (_, i) => <i key={i} style={{ '--h': `${base + ((i * step) % range)}px` }} />);
const trackKey = (s) => s?.audioUrl || `${s?.title || ''}__${s?.artist || ''}`;

export default function Home() {
  const router = useRouter();
  const [trackList, setTrackList] = useState(songs);
  const [player, setPlayer] = useState({ current: 0, elapsed: 0 });
  const [playing, setPlaying] = useState(false);
  const [favs, setFavs] = useState(() => new Set());
  const [query, setQuery] = useState('');
  const [mood, setMood] = useState('All');
  const [toast, setToast] = useState({ text: '', show: false });
  const [theme, setTheme] = useState('dark');
  const [hasPremium, setHasPremium] = useState(false);
  const [loadingOnline, setLoadingOnline] = useState(false);
  const toastTimer = useRef(null);
  const audioRef = useRef(null);
  const tracksRef = useRef(songs);
  const [user, setUser] = useState(null);

  useEffect(() => {
    tracksRef.current = trackList;
  }, [trackList]);

  useEffect(() => {
    setUser(currentUser());

    const savedTheme = window.localStorage.getItem('musevis_theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      setTheme(savedTheme);
    }

    setHasPremium(window.localStorage.getItem('musevis_premium') === 'true');

    try {
      const savedFavs = JSON.parse(window.localStorage.getItem('musevis_favs') || '[]');
      if (Array.isArray(savedFavs)) {
        setFavs(new Set(savedFavs));
      }
    } catch {
      // Ignore malformed storage data
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('musevis_theme', theme);
  }, [theme]);

  useEffect(() => {
    window.localStorage.setItem('musevis_favs', JSON.stringify(Array.from(favs)));
  }, [favs]);

    useEffect(() => {
    const syncPremium = () => {
      setHasPremium(window.localStorage.getItem('musevis_premium') === 'true');
    };
    window.addEventListener('focus', syncPremium);
    return () => window.removeEventListener('focus', syncPremium);
  }, []);


  useEffect(() => {
    try {
      const existing = JSON.parse(window.localStorage.getItem('musevis_known_tracks') || '[]');
      const byKey = new Map();
      if (Array.isArray(existing)) {
        for (const item of existing) {
          const k = trackKey(item);
          if (k) byKey.set(k, item);
        }
      }
      for (const item of [...songs, ...trackList]) {
        const k = trackKey(item);
        if (k) byKey.set(k, item);
      }
      window.localStorage.setItem('musevis_known_tracks', JSON.stringify(Array.from(byKey.values())));
    } catch {
      // Ignore storage errors
    }
  }, [trackList]);

  useEffect(() => {
    const audio = new Audio();
    audio.volume = 0.7;
    audioRef.current = audio;

    const onTimeUpdate = () => {
      if (!audio.src) return;
      setPlayer((p) => ({ ...p, elapsed: Math.floor(audio.currentTime || 0) }));
    };

    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        const realDur = Math.max(1, Math.round(audio.duration));
        setTrackList((prev) =>
          prev.map((item, idx) => (idx === audio._idx ? { ...item, duration: realDur } : item))
        );
      }
    };

    const onEnded = () => {
      const len = tracksRef.current.length || 1;
      setPlayer((p) => ({
        current: (p.current + 1) % len,
        elapsed: 0,
      }));
      setPlaying(true);
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  function showToast(text) {
    setToast({ text, show: true });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast({ text, show: false }), 1800);
  }

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  function logout() {
    logOut();
    setUser(null);
  }

  const list = trackList.length ? trackList : songs;
  const safeIndex = player.current % list.length;
  const elapsed = player.elapsed;
  const song = list[safeIndex];
  const currentKey = trackKey(song);
  const playIcon = playing ? 'Ⅱ' : '▶';

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !song) return;

    audio._idx = safeIndex;

    if (!song.audioUrl) {
      audio.pause();
      audio.removeAttribute('src');
      if (!playing) return;
      const tick = setInterval(() => {
        setPlayer((p) => {
          const currentList = tracksRef.current.length ? tracksRef.current : songs;
          const idx = p.current % currentList.length;
          const dur = currentList[idx]?.duration || 180;
          return p.elapsed + 1 >= dur
            ? { current: (idx + 1) % currentList.length, elapsed: 0 }
            : { ...p, elapsed: p.elapsed + 1 };
        });
      }, 1000);
      return () => clearInterval(tick);
    }

    if (audio.src !== song.audioUrl) {
      audio.src = song.audioUrl;
      audio.currentTime = 0;
    }

    if (playing) {
      audio.play().catch(() => {
        setPlaying(false);
        showToast('Playback blocked or stream unavailable');
      });
    } else {
      audio.pause();
    }
  }, [safeIndex, playing, song]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  async function handleFetchOnline() {
    setLoadingOnline(true);
    try {
      const online = await fetchOnlineSongs(query || 'synthwave');
      if (!online.length) {
        showToast('No playable tracks found');
        return;
      }
      setTrackList(online);
      setMood('All');
      setQuery('');
      setPlayer({ current: 0, elapsed: 0 });
      setPlaying(true);
      showToast(`Loaded ${online.length} online previews`);
    } catch {
      showToast('Could not fetch online tracks');
    } finally {
      setLoadingOnline(false);
    }
  }

  function selectTrack(i) {
    const len = list.length;
    const nextIdx = ((i % len) + len) % len;
    setPlayer({ current: nextIdx, elapsed: 0 });
    setPlaying(true);
  }

  function toggleFavByTrack(item) {
    const key = trackKey(item);
    setFavs((old) => {
      const next = new Set(old);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }

  function toggleFeatureFav() {
    const isFav = favs.has(currentKey);
    const text = isFav ? 'Removed from favourites' : 'Added to favourites';
    toggleFavByTrack(song);
    showToast(text);
  }

  function handleVisualizerClick() {
    if (!hasPremium) {
      router.push('/premium');
    }
  }

  function seek(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const nextElapsed = Math.round(ratio * (song.duration || 1));
    if (audioRef.current && song.audioUrl) {
      audioRef.current.currentTime = nextElapsed;
    }
    setPlayer({ current: safeIndex, elapsed: nextElapsed });
  }

  const q = query.trim().toLowerCase();
  const visible = list
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => {
      const moodMatch = mood === 'All' || s.mood === mood;
      const hay = `${s.title || ''} ${s.artist || ''} ${s.album || ''}`.toLowerCase();
      return moodMatch && (!q || hay.includes(q));
    });

  const progressPct = song.duration ? Math.min(100, Math.max(0, (elapsed / song.duration) * 100)) : 0;
  const visualizerActive = hasPremium && playing;

  return (
    <>
      <div className="app">
        <header className="top">
          <div className="brand">muse<span>vis</span><small>FEEL THE FREQUENCY</small></div>
          <div className="topright">
            <button
              type="button"
              className="chip theme-switch"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? '☀ Light' : '☾ Dark'}
            </button>
            <Link href="/favourites" className="chip" style={{ textDecoration: 'none' }}>
              Favourites ({favs.size})
            </Link>
            <Link href="/premium" className="chip" style={{ textDecoration: 'none' }}>Premium</Link>
            {user ? (
              <>
                <div className="userinfo"><b>{user.name}</b><small>{user.email}</small></div>
                <div className="avatar" aria-hidden="true">{user.name[0]}</div>
                <button type="button" className="chip logout" onClick={logout}>Log out</button>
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
                  <span className="chip">{song.bpm || 108} BPM</span>
                  <span className="chip">{song.audioUrl ? 'Online Preview' : 'Demo Timer'}</span>
                </div>
                <div className="actions">
                  <button type="button" className="play" aria-label="Play" onClick={() => setPlaying(!playing)}>{playIcon}</button>
                  <button type="button" className="heart" aria-label="Favorite" onClick={toggleFeatureFav}>
                    {favs.has(currentKey) ? '♥' : '♡'}
                  </button>
                  <span className="muted" style={{ color: 'var(--muted)', fontSize: 12 }}>Curated for your mood</span>
                </div>
                <div className="bars">{bars(22, 8, 13, 27)}</div>
              </div>
            </section>

            <section className="section">
              <div className="sectionhead">
                <div>
                  <h2>Your sound library</h2>
                  <small>{song.audioUrl ? 'Online preview tracks' : 'Demo tracks · tap any track or load online'}</small>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input
                    className="search"
                    placeholder="Search or type artist/song…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleFetchOnline();
                    }}
                  />
                  <button type="button" className="chip theme-switch" onClick={handleFetchOnline} disabled={loadingOnline}>
                    {loadingOnline ? 'Loading…' : 'Load online'}
                  </button>
                </div>
              </div>

              <div className="tracks">
                {visible.length === 0 ? (
                  <div className="sidecard">
                    <h3>No matching tracks</h3>
                    <p>Try clearing your filter or clicking Load online.</p>
                    <div style={{ marginTop: 12 }}>
                      <button
                        type="button"
                        className="chip"
                        onClick={() => {
                          setQuery('');
                          setMood('All');
                        }}
                      >
                        Reset filters
                      </button>
                    </div>
                  </div>
                ) : (
                  visible.map(({ s, i }) => {
                    const isFav = favs.has(trackKey(s));
                    return (
                      <div
                        key={`${trackKey(s)}-${i}`}
                        className={`track ${i === safeIndex ? 'active' : ''}`}
                        onClick={() => selectTrack(i)}
                      >
                        <div className={`cover ${s.cover}`}>{s.icon}</div>
                        <div className="trackinfo"><b>{s.title}</b><small>{s.artist} · {s.album}</small></div>
                        <span className="duration">{time(s.duration || 30)}</span>
                        <button
                          type="button"
                          aria-label="Favorite"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavByTrack(s);
                          }}
                        >
                          {isFav ? '♥' : '♡'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </main>

          <aside className="right">
            <section className="sidecard">
              <h3>Choose your mood</h3>
              <div className="moodgrid">
                {moods.map((m) => (
                  <button
                    type="button"
                    key={m.name}
                    className={`mood ${mood === m.name ? 'selected' : ''}`}
                    onClick={() => setMood(m.name)}
                  >
                    <span>{m.icon}</span>{m.label}<small>{m.hint}</small>
                  </button>
                ))}
              </div>
            </section>

            <section
              className="sidecard"
              onClick={handleVisualizerClick}
              role={!hasPremium ? 'button' : undefined}
              tabIndex={!hasPremium ? 0 : undefined}
              onKeyDown={(e) => {
                if (!hasPremium && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  router.push('/premium');
                }
              }}
              style={{ cursor: hasPremium ? 'default' : 'pointer' }}
              aria-label={!hasPremium ? 'Live visualizer locked — click to view Premium plans' : 'Live visualizer'}
            >
              <h3>Live visualizer {!hasPremium ? '🔒' : ''}</h3>
              <div className={`visual ${visualizerActive ? 'playing' : ''}`}>{bars(28, 12, 17, 30)}</div>
              <p>
                {!hasPremium
                  ? 'Premium required — click to unlock Live Visualizer.'
                  : playing
                    ? `Visualizing ${song.mood.toLowerCase()} frequencies…`
                    : 'Press play to bring the soundscape to life.'}
              </p>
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
              <button type="button" aria-label="Previous" onClick={() => selectTrack(safeIndex - 1)}>↶</button>
              <button type="button" className="play" aria-label="Play or pause" onClick={() => setPlaying(!playing)}>{playIcon}</button>
              <button type="button" aria-label="Next" onClick={() => selectTrack(safeIndex + 1)}>↷</button>
            </div>
            <div className="seek">
              <span>{time(elapsed)}</span>
              <div className="range" onClick={seek}><i style={{ width: `${progressPct}%` }} /></div>
              <span>{time(song.duration || 30)}</span>
            </div>
          </div>
          <div className="volume">
            ◖{' '}
            <input
              type="range"
              min="0"
              max="100"
              defaultValue="70"
              aria-label="Volume"
              onChange={(e) => {
                if (audioRef.current) {
                  audioRef.current.volume = Number(e.target.value) / 100;
                }
              }}
            />
          </div>
        </footer>
        <div className="note">CLIENT DEMO · ONLINE PREVIEWS VIA ITUNES SEARCH API · NO BACKEND OR HOSTING REQUIRED</div>
      </div>
      <div className={`toast ${toast.show ? 'show' : ''}`}>{toast.text}</div>
    </>
  );
}
