# Personal Analytics Dashboard

Past Paper analytics dashboard and collector. Portfolio, Barber and YouTube remain future work.

## Production architecture

- `server/production/collector.js` accepts selected Past Paper events and enqueues them in Azure Queue Storage.
- The collector app runs `server/production/worker.js` alongside the HTTP endpoint. It drains up to 32 events per batch every 15 seconds and inserts them into Neon. Event IDs prevent retry duplicates.
- `server/production/dashboard.js` serves the React dashboard from Azure, reads aggregated counts from the same Neon database and protects the UI with HTTP Basic authentication.
- The dashboard fetches on opening, refreshes every 30 seconds while visible and has a manual Refresh now button.
- Reset sets a database cutoff timestamp. Older events are kept but excluded from visible counts, including events that were still queued when reset was pressed.

Create the Neon tables using the SQL supplied separately in chat. Put `DATABASE_URL`, `AZURE_STORAGE_CONNECTION_STRING`, `TRACKER_ORIGINS` and `DASHBOARD_PASSWORD` in the appropriate Azure app settings. Do not put these credentials in the frontend build or Git.

Deploy this repository as two Azure Node apps: collector startup command `npm run start:collector`, and dashboard build/start commands `npm run build` then `npm run start:dashboard`. Keep the collector app running continuously so its queue worker can flush events. Both apps use the same Neon database; only the collector needs Azure Storage Queue access.

The Past Paper Cloudflare build needs `VITE_TRACKER_ENDPOINT` set to the Azure collector's `/api/events` URL. Its browser tracking does not wait for the collector before navigating.

## Local pilot

The original local pilot remains available and does not need Neon or Azure.

## Run it

Use three terminals:

1. In `Tracker-Dashboard`: `npm install`, then `npm run dev:api`
2. In `Tracker-Dashboard`: `npm run dev`
3. In `PAST PAPER PROJECT/pastpaper/frontend`: `npm install`, then `npm run dev -- --host 127.0.0.1 --port 5174`

Open the Past Paper site at `http://127.0.0.1:5174/` and the dashboard at `http://127.0.0.1:5173/`. The dashboard refreshes every five seconds.

The API listens only on `127.0.0.1:4317`. Its event file is `data/events.jsonl`, which is ignored by Git. **Reset data** clears this local file after confirmation. It does not affect Past Paper's own database or GA4.

## Events

- One visit when a session loads or enters Home, Papers, Books, Notes, Quiz or Developer. Moving between subpages within the same section does not add another section visit.
- Paper and book open/download clicks use the existing resource hooks. Note PDF links use one delegated listener.
- Every Start Quiz action, WhatsApp group link click and profile link click is counted.
- Resource clicks indicate intent to open/download. They do not prove that a PDF finished loading or downloading.

The website sends events in the background. A deployed hostname sends them only when `VITE_TRACKER_ENDPOINT` is configured at build time.
