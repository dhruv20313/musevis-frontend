# MuseVis

A small music discovery and visualizer demo, built with Next.js.

## Running it

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

To make a production build, run `npm run build` followed by `npm run start`.

## What's in it

- Track library with search and mood filters
- Playback controls, favourites and a visualizer
- Login and signup at `/login` and `/signup`
- Pricing page with a test checkout at `/premium`

## Good to know

This is frontend only. The tracks are sample data and no audio plays.

Accounts are saved in your browser's localStorage, and there's a test login in `app/auth/demoUser.js`. Neither is secure, so don't use a real password.

The checkout is fake. It doesn't ask for payment details or charge anything.
