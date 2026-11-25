# Kanghomil

A simple link page for Kanghomil on Bandcamp and @ipumpkafka on YouTube, with a public guestbook. The guestbook saves notes in Netlify Database and displays the three latest notes with timestamps in the visitor’s local time.

## Development

Use Node.js 24 and run `npm ci`. Netlify publishes `public/` without a frontend build step and routes `/api/notes` to the Netlify Server. The guestbook needs that server and a Netlify Database with the migration applied; use a Netlify deploy preview to test it end to end. Netlify applies migrations during deploys.
