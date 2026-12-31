# Personal Analytics Dashboard

Past Paper analytics dashboard and collector. Portfolio, Barber and YouTube remain future work.

## Production architecture

- The Past Paper site remains on its existing hosting. Its browser sends selected events without waiting for the analytics response.
- One separate Azure Node Web App runs `server/production/app.js`. `POST /api/events` validates an event and writes it directly to Neon. `GET /api/summary` reads aggregated counts; `DELETE /api/events` resets the visible counts. The read and reset routes require HTTP Basic authentication.
- The React frontend is deployed to Cloudflare Pages. Its `/api/*` Pages Functions proxy to the Azure dashboard API using a Cloudflare secret. Protect the Pages application with Cloudflare Access before publishing the proxy.
- The dashboard fetches on opening, refreshes every 30 seconds while visible and has a manual Refresh now button.
- Reset sets a database cutoff timestamp. Older events are kept but excluded from visible counts.
- On a Free F1 App Service plan, the backend can go idle. A cold start or a database outage may cause a tracking event to be missed; it must never hold up Past Paper navigation.

Create the Neon tables using the SQL supplied separately in chat. Put `DATABASE_URL`, `TRACKER_ORIGINS` and `DASHBOARD_PASSWORD` in the dashboard Azure Web App's Environment variables > App settings. Do not put these credentials in the frontend build or Git. The public event endpoint validates payloads, allows only configured browser origins, and caps requests at 240 per minute per app process. Browser origins are not proof that an event came from a real visitor.

Deploy this repository's root directory as the dashboard Azure Node app. Connect the `main` branch of `muhammadhasnainmanga/Personal-Analytics-Dashboard` in Deployment Center. Azure's startup command is `npm start` (or leave it empty when App Service detects the `start` script). The backend uses Azure's `PORT` environment variable. Do not select `dist`, `server`, or the Past Paper repository as the deployment directory. No Storage Account or Azure Queue is needed.

In Cloudflare Pages set the build command to `npm run build` and output directory to `dist`. Configure `AZURE_DASHBOARD_API_URL`, `CF_ACCESS_DOMAIN`, and `CF_ACCESS_AUD` as Pages Function variables and `DASHBOARD_API_PASSWORD` as a Pages Function secret. The secret must match the Azure dashboard app's `DASHBOARD_PASSWORD`. The `/api/*` middleware validates the Cloudflare Access JWT before proxying, including on Pages preview hostnames. Also protect the Pages hostname with Cloudflare Access so the UI itself stays private.

The Past Paper production build needs `VITE_TRACKER_ENDPOINT` set to this Azure Web App's `https://<app-name>.azurewebsites.net/api/events` URL. Its browser tracking does not wait for the API before navigating. No Past Paper deployment is needed until the backend and dashboard are verified.

## Local pilot

The original local pilot remains available and does not need Neon or Azure.

## Run it

Use three terminals:

1. In `Tracker-Dashboard`: `npm install`, then `npm run dev:api`
2. In `Tracker-Dashboard`: `npm run dev`
3. In `PAST PAPER PROJECT/pastpaper/frontend`: `npm install`, then `npm run dev -- --host 127.0.0.1 --port 5174`

Open the Past Paper site at `http://127.0.0.1:5174/` and the dashboard at `http://127.0.0.1:5173/`.

The API listens only on `127.0.0.1:4317`. Its event file is `data/events.jsonl`, which is ignored by Git. **Reset data** clears this local file after confirmation. It does not affect Past Paper's own database or GA4.

## Events

- One visit when a session loads or enters Home, Papers, Books, Notes, Quiz or Developer. Moving between subpages within the same section does not add another section visit.
- Paper and book open/download clicks use the existing resource hooks. Note PDF links use one delegated listener.
- Every Start Quiz action, WhatsApp group link click and profile link click is counted.
- Resource clicks indicate intent to open/download. They do not prove that a PDF finished loading or downloading.

The website sends events in the background. A deployed hostname sends them only when `VITE_TRACKER_ENDPOINT` is configured at build time.
