# Personal Analytics Dashboard

Past Paper, Portfolio and Barber analytics dashboard and collector API, with channel statistics for Top3 Horror.

## Production architecture

- All three websites remain on their existing hosting. Their browsers send selected events without waiting for the analytics response.
- One separate Azure Node Web App runs `server/production/app.js`. `POST /api/events` identifies the site from its allowed browser origin, validates the event and writes it directly to Neon. `GET /api/summary?site=...` reads aggregated counts; `DELETE /api/events?site=...` resets that site's visible counts. The read and reset routes require HTTP Basic authentication.
- The React frontend is deployed to Cloudflare Pages. Its `/api/*` Pages Functions proxy to the Azure dashboard API using a Cloudflare secret. Protect the Pages application with Cloudflare Access before publishing the proxy.
- The dashboard fetches on opening, refreshes every 30 seconds while visible and has a manual Refresh now button.
- Past Paper, Portfolio, Barber and Tracked Links can show the last 24 hours, 7 days, 28 days or Lifetime. Lifetime respects any reset cutoff for the three websites. YouTube shows current channel totals without a date filter.
- Reset sets a database cutoff timestamp. Older events are kept but excluded from visible counts.
- On a Free F1 App Service plan, the backend can go idle. A cold start or a database outage may cause a tracking event to be missed; it must never hold up website navigation.

Use the existing Neon `tracker_events` and `tracker_control` tables; Portfolio and Barber need no schema change. Put `DATABASE_URL` and `DASHBOARD_PASSWORD` in the dashboard Azure Web App's Environment variables > App settings. `TRACKER_ORIGINS` is no longer used. Do not put these credentials in the frontend build or Git. The public event endpoint validates payloads, maps the three browser origins to their sites, and caps requests at 240 per minute per origin per app process. Browser origins are not proof that an event came from a real visitor.

Deploy this repository's root directory as the dashboard Azure Node app. Connect the `main` branch of `muhammadhasnainmanga/Personal-Analytics-Dashboard` in Deployment Center. Azure's startup command is `npm start` (or leave it empty when App Service detects the `start` script). The backend uses Azure's `PORT` environment variable. Do not select `dist`, `server`, or the Past Paper repository as the deployment directory. No Storage Account or Azure Queue is needed.

The Cloudflare Pages project `hasnainmanga-tracker` connects this repository's `main` branch with root directory `.`, build command `npm run build`, and output directory `dist`. It serves `dashboard.hasnainmanga.dev`, with `hasnainmanga-tracker.pages.dev` as the fallback. Both hostnames share one Cloudflare Access application allowing the account owner's email. Pages production variables include `AZURE_DASHBOARD_API_URL=https://tracker-h4dchebycjdhguf7.eastasia-01.azurewebsites.net`, `CF_ACCESS_DOMAIN`, and `CF_ACCESS_AUD`. Add `DASHBOARD_API_PASSWORD` as a Pages Function secret; it must match the Azure dashboard app's `DASHBOARD_PASSWORD`. The `/api/*` middleware validates the Cloudflare Access JWT before proxying. Preview deployments are disabled.

Each production frontend points to this Azure Web App's `/api/events` endpoint. The Past Paper frontend's `VITE_TRACKER_ENDPOINT` can override that URL at build time if the tracker app is moved. Browser tracking does not wait for the API before navigating. The Past Paper and Barber Azure APIs and databases remain separate from the tracker.

Portfolio tracks Home visits, Resume, Email and LinkedIn clicks, and clicks on the Past Paper, Barber Appointment and SafeKitchen project cards or links. Barber tracks only public Home and Appointment page visits; it does not track admin pages or booking details. The dashboard uses the same layout for each site and keeps reset counts separate per site.

The YouTube workspace connects the owner's `@Top3_Horror` channel with Google OAuth. The protected Connect YouTube action goes through Cloudflare Pages to Azure; Google returns to Azure's `/auth/google/callback`. Azure verifies that the signed-in account owns the channel and stores its encrypted refresh token in Neon. The dashboard never receives the token or client secret. YouTube Analytics supplies lifetime views and comments through the processed date shown on the cards. Its report is cached for 15 minutes. The YouTube Data API supplies the current subscriber count with the same OAuth access token; YouTube rounds counts above 1,000. The dashboard refreshes while visible or when manually requested. If OAuth is not connected or Analytics is unavailable, an existing `YOUTUBE_API_KEY` can still supply the older public statistics as a fallback. YouTube metrics are not saved as events and cannot be reset.

For OAuth, enable YouTube Analytics API and YouTube Data API v3 in the Google Cloud project. Add the channel owner's account as an OAuth test user if the consent screen is in Testing. The Web OAuth client must include the exact Azure callback URL above as an authorized redirect URI. In the tracker Azure Web App's App settings, set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, and `YOUTUBE_TOKEN_KEY` (a base64 encoded random 32-byte key), then restart. The OAuth client JSON belongs outside this repository. Create the `tracker_integrations` Neon table manually before connecting. Cloudflare Pages needs no new OAuth secret; it uses its existing Azure proxy settings. In Google OAuth External Testing, refresh tokens expire after seven days, so move the consent screen to Production for durable connection when Google permits it. Keep the encryption key stable: changing it requires reconnecting the channel.

## Tracked links

The Tracked Links workspace lets the owner enter a destination URL and an optional heading. It creates a public `https://go.hasnainmanga.dev/<id>` URL to use in posts, bios, or other websites. Only visits to that generated URL count; opening the original destination directly does not. Counts are all time redirect requests, not unique visitors, and can include bots or the owner's own tests.

Link definitions live in the Cloudflare Workers KV namespace `personal-analytics-links`, bound as `LINKS_KV` to both the Pages project's production Functions and the public `personal-analytics-redirect` Worker. The dashboard `/api/links` route is protected by its existing Cloudflare Access middleware. The redirect Worker is on `go.hasnainmanga.dev`, outside that Access policy. It looks up the destination at Cloudflare's edge and returns a 302 without waiting for Azure. It sends a `link_click` event in the background to Azure; a failed event can be missed, but does not delay the visitor. The Azure API saves these events in the existing Neon `tracker_events` table with `site = 'links'`, `event_type = 'link_click'`, and the link ID in `resource_id`. No new Neon table or SQL migration is required.

Workers KV can take a short time to show a newly created link in every location. The dashboard keeps new links in the current browser session until the KV list catches up. A redirect opened before KV propagation may briefly return 404 in another region.

Each link has a Delete action with a confirmation dialog. Deleting removes its destination from KV, so its tracked URL stops redirecting after edge propagation. The dashboard hides the link immediately and keeps it hidden during propagation. Historical click events remain in Neon but no longer appear in the links list or total.

The Pages production KV binding must be present when the next GitHub deployment builds. The Worker source is in `link-redirect/worker.js`; deploy it separately when changing that file. The dashboard React build continues to deploy from the repository root to Cloudflare Pages, and the Node API continues to deploy from the same root to Azure. Do not put the redirect hostname behind dashboard Access, because shared links must be public.

## Phone control pilot

The Phone workspace uses an outbound WebSocket from one Windows laptop to the Azure Node app. The local agent connects to the Android phone using Wi-Fi ADB and currently supports phone status plus one action, Volume Up. The agent accepts only the fixed action allowlist and invokes ADB with argument arrays; it does not open a laptop port or expose ADB to the internet. The dashboard's `/api/phone/*` Cloudflare Pages Functions proxy through the existing Azure URL and dashboard password. Cloudflare Access middleware continues to protect these routes.

Phone status and the most recent command are kept in backend memory for this pilot. They are not written to Neon, so no Neon table or SQL change is needed. Azure restarts clear the displayed last-command result; the laptop agent reconnects automatically. Only one agent connection and one command at a time are supported.

Generate a device token from the repository root with `npm run phone:token`. Put the printed `PHONE_AGENT_TOKEN_SHA256` and `PHONE_AGENT_DEVICE_ID=hasnain-laptop` in the Azure Web App's App settings. Keep the printed raw `AGENT_DEVICE_TOKEN` only in `phone-agent/.env` on the Windows laptop. Do not commit or send that file. Copy `phone-agent/.env.example` to `phone-agent/.env`, set `AZURE_AGENT_WS_URL` to the Azure app's `wss://<azure-host>/api/phone-agent/ws` URL, use the phone address shown by `adb devices` as `PHONE_ADB_ENDPOINT`, and confirm `ADB_PATH` points to `adb.exe`. Start it from the repository root with `npm run phone:agent`; stop it with Ctrl+C. Node 24 is supported. The Phone page reports offline when the agent or phone is unavailable.

Azure App Settings added for this pilot:

- `PHONE_AGENT_DEVICE_ID=hasnain-laptop`
- `PHONE_AGENT_TOKEN_SHA256=<64-character SHA-256 hex value from npm run phone:token>`

Do not add the raw agent token to Azure, Cloudflare Pages, Git, or the frontend. No new Cloudflare secret is needed. After the repository deploys, Cloudflare automatically includes the Phone Pages Functions. F1 Linux supports WebSockets with a five-connection limit; this pilot uses one. Reconnects handle app restarts, but actions cannot run while Azure or the laptop agent is offline.

## Local pilot

The original Past Paper local pilot remains available and does not need Neon or Azure. Portfolio and Barber summaries use the production API after deployment.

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
