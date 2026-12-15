'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { songs } from '../songs';

const time = (n) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
const trackKey = (s) => s?.audioUrl || `${s?.title || ''}__${s?.artist || ''}`;

export default function FavouritesPage() {
  const [favItems, setFavItems] = useState([]);
  const [theme, setTheme] = useState('dark');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [durations, setDurations] = useState({});
  const audioRef = useRef(null);
  const favsRef = useRef([]);

  useEffect(() => {
    favsRef.current = favItems;
  }, [favItems]);

  useEffect(() => {
    const audio = new Audio();
    audio.volume = 0.7;
    audioRef.current = audio;

    const onTimeUpdate = () => {
      if (!audio.src) return;
      setElapsed(Math.floor(audio.currentTime || 0));
    };

    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0 && audio._key) {
        const realDur = Math.max(1, Math.round(audio.duration));
        setDurations((prev) => ({ ...prev, [audio._key]: realDur }));
      }
    };

    const onEnded = () => {
      const len = favsRef.current.length;
      if (!len) {
        setPlaying(false);
        return;
      }
      setCurrentIdx((prev) => (prev + 1) % len);
      setElapsed(0);
      setPlaying(true);
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.pause();
      audio.removeAttribute('src');
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem('musevis_theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      setTheme(savedTheme);
    }

    let savedFavs = [];
    try {
      const parsed = JSON.parse(window.localStorage.getItem('musevis_favs') || '[]');
      if (Array.isArray(parsed)) savedFavs = parsed;
    } catch {
      savedFavs = [];
    }

    let cachedTracks = [];
    try {
      const known = JSON.parse(window.localStorage.getItem('musevis_known_tracks') || '[]');
      const last = JSON.parse(window.localStorage.getItem('musevis_last_tracks') || '[]');
      if (Array.isArray(known)) cachedTracks.push(...known);
      if (Array.isArray(last)) cachedTracks.push(...last);
    } catch {
      cachedTracks = [];
    }

    const pool = [...songs, ...cachedTracks];
    const seen = new Set();
    const matched = [];

    for (const key of savedFavs) {
      const found = pool.find((item) => trackKey(item) === key);
      if (found && !seen.has(key)) {
        seen.add(key);
        matched.push(found);
      }
    }

    setFavItems(matched);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('musevis_theme', theme);
  }, [theme]);

  const safeIdx = favItems.length ? currentIdx % favItems.length : 0;
  const activeSong = favItems[safeIdx] || null;
  const activeKey = activeSong ? trackKey(activeSong) : '';
  const totalDuration = activeSong ? (durations[activeKey] || activeSong.duration || 30) : 30;
  const playIcon = playing ? 'Ⅱ' : '▶';

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !activeSong) {
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
      }
      return;
    }

    audio._key = activeKey;

    if (!activeSong.audioUrl) {
      audio.pause();
      audio.removeAttribute('src');
      if (!playing) return;

      const tick = setInterval(() => {
        setElapsed((prev) => {
          if (prev + 1 >= totalDuration) {
            const len = favsRef.current.length || 1;
            setCurrentIdx((idx) => (idx + 1) % len);
            return 0;
          }
          return prev + 1;
        });
      }, 1000);

      return () => clearInterval(tick);
    }

    if (audio.src !== activeSong.audioUrl) {
      audio.src = activeSong.audioUrl;
      audio.currentTime = 0;
    }

    if (playing) {
      audio.play().catch(() => {
        setPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, [activeSong, activeKey, playing, totalDuration]);

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  function selectFavTrack(idx) {
    if (!favItems.length) return;
    const len = favItems.length;
    const nextIdx = ((idx % len) + len) % len;
    if (nextIdx === safeIdx) {
      setPlaying((prev) => !prev);
      return;
    }
    setCurrentIdx(nextIdx);
    setElapsed(0);
    setPlaying(true);
  }

  function seek(e) {
    if (!activeSong) return;
    const r = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const nextElapsed = Math.round(ratio * (totalDuration || 1));
    if (audioRef.current && activeSong.audioUrl) {
      audioRef.current.currentTime = nextElapsed;
    }
    setElapsed(nextElapsed);
  }

  function removeFav(item, idx) {
    const targetKey = trackKey(item);
    const wasActive = idx === safeIdx;

    setFavItems((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      window.localStorage.setItem('musevis_favs', JSON.stringify(next.map(trackKey)));
      if (!next.length) {
        setPlaying(false);
        setElapsed(0);
        setCurrentIdx(0);
      } else if (idx < safeIdx) {
        setCurrentIdx((c) => Math.max(0, c - 1));
      } else if (wasActive) {
        setCurrentIdx(0);
        setElapsed(0);
      }
      return next;
    });
  }

  const progressPct = totalDuration ? Math.min(100, Math.max(0, (elapsed / totalDuration) * 100)) : 0;

  return (
    <div className="app">
      <header className="top">
        <Link href="/" className="brand" style={{ textDecoration: 'none', color: 'inherit' }}>
          muse<span>vis</span><small>FEEL THE FREQUENCY</small>
        </Link>
        <div className="topright">
          <button
            type="button"
            className="chip theme-switch"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? '☀ Light' : '☾ Dark'}
          </button>
          <Link href="/" className="chip" style={{ textDecoration: 'none' }}>Back to player</Link>
          <Link href="/premium" className="chip" style={{ textDecoration: 'none' }}>Premium</Link>
        </div>
      </header>

      <div className="headline">
        <span className="eyebrow">SAVED COLLECTION</span>
        <h1>Your Favourites</h1>
        <p>
          {favItems.length
            ? `${favItems.length} saved track${favItems.length === 1 ? '' : 's'} · click a song to play`
            : 'No favourite tracks saved yet.'}
        </p>
      </div>

      <section className="section">
        {favItems.length === 0 ? (
          <div className="sidecard">
            <h3>Nothing in favourites yet</h3>
            <p>Tap the heart icon on any track in the main player to save it here.</p>
            <div style={{ marginTop: 14 }}>
              <Link href="/" className="chip" style={{ textDecoration: 'none' }}>Browse tracks</Link>
            </div>
          </div>
        ) : (
          <div className="tracks">
            {favItems.map((s, idx) => {
              const key = trackKey(s);
              const isCurrent = idx === safeIdx;
              const rowDur = durations[key] || s.duration || 30;
              return (
                <div
                  key={`${key}-${idx}`}
                  className={`track ${isCurrent ? 'active' : ''}`}
                  onClick={() => selectFavTrack(idx)}
                >
                  <div className={`cover ${s.cover || 'c1'}`}>{isCurrent && playing ? 'Ⅱ' : s.icon || '✦'}</div>
                  <div className="trackinfo">
                    <b>{s.title}</b>
                    <small>{s.artist} · {s.album}</small>
                  </div>
                  <span className="duration">{time(rowDur)}</span>
                  <button
                    type="button"
                    aria-label="Remove from favourites"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFav(s, idx);
                    }}
                  >
                    ♥
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {activeSong && (
        <footer className="player">
          <div className="now">
            <div className={`cover ${activeSong.cover || 'c1'}`}>{activeSong.icon || '✦'}</div>
            <div style={{ minWidth: 0 }}>
              <b>{activeSong.title}</b>
              <small>{activeSong.artist}</small>
            </div>
          </div>
          <div className="controls">
            <div className="controlbuttons">
              <button
                type="button"
                aria-label="Previous song"
                title="Previous song"
                onClick={() => {
                  const len = favItems.length;
                  setCurrentIdx((((safeIdx - 1) % len) + len) % len);
                  setElapsed(0);
                  setPlaying(true);
                }}
              >
                ↶
              </button>
              <button
                type="button"
                className="play"
                aria-label={playing ? 'Pause' : 'Play'}
                title={playing ? 'Pause' : 'Play'}
                onClick={() => setPlaying((prev) => !prev)}
              >
                {playIcon}
              </button>
              <button
                type="button"
                aria-label="Next song"
                title="Next song"
                onClick={() => {
                  setCurrentIdx((safeIdx + 1) % favItems.length);
                  setElapsed(0);
                  setPlaying(true);
                }}
              >
                ↷
              </button>
            </div>
            <div className="seek">
              <span>{time(elapsed)}</span>
              <div className="range" onClick={seek}>
                <i style={{ width: `${progressPct}%` }} />
              </div>
              <span>{time(totalDuration)}</span>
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
      )}
    </div>
  );
}
