export const songs = [
  { title: 'Midnight City Lights', artist: 'Nova Bloom', album: 'Afterglow', mood: 'Euphoric', bpm: 108, duration: 222, icon: '✦', cover: 'c1', audioUrl: '' },
  { title: 'Weightless', artist: 'Ari Sol', album: 'Quiet Forms', mood: 'Ethereal', bpm: 82, duration: 196, icon: '☾', cover: 'c2', audioUrl: '' },
  { title: 'Run the Horizon', artist: 'Kairo', album: 'Motion Theory', mood: 'Kinetic', bpm: 126, duration: 204, icon: '⚡', cover: 'c3', audioUrl: '' },
  { title: 'Letters in the Rain', artist: 'Mira Vale', album: 'Blue Hours', mood: 'Melancholic', bpm: 74, duration: 231, icon: '☂', cover: 'c4', audioUrl: '' },
  { title: 'Golden Hour', artist: 'The Daydreams', album: 'Sunroom', mood: 'Euphoric', bpm: 112, duration: 188, icon: '☀', cover: 'c2', audioUrl: '' },
  { title: 'Soft Focus', artist: 'Lumen', album: 'Slow Bloom', mood: 'Ethereal', bpm: 90, duration: 215, icon: '✧', cover: 'c1', audioUrl: '' },
];

export const moods = [
  { name: 'All', icon: '✧', label: 'All moods', hint: 'Explore everything' },
  { name: 'Ethereal', icon: '☾', label: 'Ethereal', hint: 'Float away' },
  { name: 'Kinetic', icon: '⚡', label: 'Kinetic', hint: 'Find your drive' },
  { name: 'Melancholic', icon: '☂', label: 'Melancholic', hint: 'Feel it deeply' },
  { name: 'Euphoric', icon: '☀', label: 'Euphoric', hint: 'Chase the glow' },
];

const moodCycle = ['Ethereal', 'Kinetic', 'Melancholic', 'Euphoric'];
const iconCycle = ['✦', '☾', '⚡', '☂', '☀', '✧'];
const coverCycle = ['c1', 'c2', 'c3', 'c4'];

export async function fetchOnlineSongs(query = 'lofi chill') {
  const term = String(query || '').trim() || 'lofi chill';
  const endpoint = `https://itunes.apple.com/search?media=music&entity=song&limit=15&term=${encodeURIComponent(term)}`;
  const res = await fetch(endpoint);

  if (!res.ok) {
    throw new Error(`iTunes lookup failed (${res.status})`);
  }

  const data = await res.json();
  const items = Array.isArray(data.results) ? data.results : [];

  return items
    .filter((track) => Boolean(track.previewUrl))
    .map((track, idx) => ({
      title: track.trackName || 'Untitled Track',
      artist: track.artistName || 'Unknown Artist',
      album: track.collectionName || 'Single',
      mood: moodCycle[idx % moodCycle.length],
      bpm: 92 + ((idx * 7) % 38),
      duration: Math.max(1, Math.round((track.trackTimeMillis || 30000) / 1000)),
      icon: iconCycle[idx % iconCycle.length],
      cover: coverCycle[idx % coverCycle.length],
      audioUrl: track.previewUrl,
      artwork: track.artworkUrl100 || '',
    }));
}
