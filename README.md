```markdown
# MuseVis

A music discovery and visualizer demo built with Next.js (App Router, frontend-only with no backend).

## Running it

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

To make a production build, run `npm run build` followed by `npm run start`.

## What's in it

- Track library (`app/songs.js`) with search, mood filters, and online preview loading
- Audio playback via HTML5 `Audio` elements (`new Audio()`) on `/` and `/favourites` (with a simulated timer fallback for demo tracks without `audioUrl`)
- Favourites list at `/favourites` backed by `localStorage` (`musevis_favs`, `musevis_known_tracks`, `musevis_last_tracks`)
- Premium-gated Live Visualizer on `/` (`musevis_premium`) with pricing and simulated checkout at `/premium`
- Login and signup at `/login` and `/signup`

## APIs Used

- **iTunes Search API (`https://itunes.apple.com/search`)**: Fetches dynamic music tracks and `previewUrl` audio streams when clicking **Load online** (or pressing `Enter` in the search box) on `/`.
  - Defined in `app/songs.js` inside `fetchOnlineSongs(query = 'lofi chill')` (called from `handleFetchOnline()` in `app/page.js`).
- **Browser Web Audio / HTML5 `Audio` & `localStorage` APIs**: Plays preview streams via `new Audio()` (`app/page.js`, `app/favourites/page.js`) and persists UI/user state in `window.localStorage`.

## Where Data Is Stored & Which Code Handles It

All state is stored client-side in `window.localStorage` (no database or backend server):

- **Favourited track keys (`musevis_favs`)**:
  - Written in `app/page.js` (`window.localStorage.setItem('musevis_favs', JSON.stringify(Array.from(favs)))`) and read on mount in both `app/page.js` and `app/favourites/page.js` (`JSON.parse(window.localStorage.getItem('musevis_favs') || '[]')`).
  - Removed from `app/favourites/page.js` inside `removeFav()` (`window.localStorage.setItem('musevis_favs', JSON.stringify(next.map(trackKey)))`).
- **Known & last online tracks (`musevis_known_tracks`, `musevis_last_tracks`)**:
  - Merged into `musevis_known_tracks` in `app/page.js` inside the `[trackList]` `useEffect` (`window.localStorage.setItem('musevis_known_tracks', ...)`), and read in `app/favourites/page.js` so saved online tracks still resolve after new searches.
- **Theme (`musevis_theme`)**:
  - Saved and applied to `document.documentElement` (`data-theme`) in `app/page.js`, `app/favourites/page.js`, and `app/premium/pricing.js` (`window.localStorage.setItem('musevis_theme', theme)`).
- **Premium status & active plan (`musevis_premium`, `musevis_premium_plan`)**:
  - Enabled in `app/premium/Checkout.js` inside the `'processing'` `useEffect` (`window.localStorage.setItem('musevis_premium', 'true')` and `window.localStorage.setItem('musevis_premium_plan', ...)`).
  - Checked in `app/page.js` (`setHasPremium(window.localStorage.getItem('musevis_premium') === 'true')`) and `app/premium/pricing.js` (`syncPremiumState()`).
  - Cleared on refund in `app/premium/pricing.js` inside `handleRefund()` (`window.localStorage.setItem('musevis_premium', 'false')` and `window.localStorage.removeItem('musevis_premium_plan')`).
- **Accounts / session (`app/auth/users.js`, `app/auth/demoUser.js`)**:
  - Stored in browser `localStorage` via `currentUser()` and `logOut()` (`app/page.js`). Not secure—do not use real passwords.

## Payments & Premium Flow

- **Simulated checkout only**: `app/premium/Checkout.js` (`// Fake checkout: no payment fields, no network calls.`) uses sample methods (`4242 4242 4242 4242` and `demo@testupi`), waits `1800ms` on `'processing'`, and generates a `DEMO-...` reference—no real money is charged.
- **Unlocking the visualizer**: Completing simulated payment sets `musevis_premium` to `'true'` in `localStorage`, which unlocks the **Live visualizer** card on `/` (`visualizerActive = hasPremium && playing`) and marks the chosen plan as `Current plan` on `/premium`.
- **Refunding / cancelling**: Clicking **Refund & cancel Premium** on `/premium` (`handleRefund()`) sets `musevis_premium` to `'false'`, removes `musevis_premium_plan`, and locks the visualizer again.
```