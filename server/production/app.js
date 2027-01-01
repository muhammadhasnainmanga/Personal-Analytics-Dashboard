import 'dotenv/config';
import http from 'node:http';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { and, count, countDistinct, eq, gte, isNotNull, max, min } from 'drizzle-orm';
import { WebSocketServer } from 'ws';
import { db } from './db.js';
import { control, emptySummary, events, validateEvent } from './model.js';
import { getYoutubeDashboardSummary } from './youtube-analytics.js';
import { finishGoogleOAuth, startGoogleOAuth } from './youtube-oauth.js';

const port = Number(process.env.PORT || 4320);
const password = process.env.DASHBOARD_PASSWORD;
const siteByOrigin = new Map([
  ['https://pastpaper.hasnainmanga.dev', 'pastpaper'],
  ['https://hasnainmanga.dev', 'portfolio'],
  ['https://baberappointment.hasnainmanga.dev', 'barber'],
  ['https://go.hasnainmanga.dev', 'links'],
]);
const eventLimit = 240;
const eventWindows = new Map();
let audienceSchemaWarned = false;

const phoneDeviceId = process.env.PHONE_AGENT_DEVICE_ID || 'hasnain-laptop';
const phoneAgentTokenHash = process.env.PHONE_AGENT_TOKEN_SHA256 || '';
const phoneSupportedActions = ['volume_up'];
const phoneState = {
  socket: null,
  lastSeenAt: null,
  phone: { state: 'unknown', endpoint: null, battery: null, checkedAt: null },
  pending: new Map(),
  runningCommand: false,
  lastCommand: null,
};

if (!password) throw new Error('DASHBOARD_PASSWORD is required');

function json(response, status, body, origin) {
  response.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    ...(siteByOrigin.has(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}),
  });
  response.end(JSON.stringify(body));
}

function authorized(request) {
  const header = request.headers.authorization || '';
  if (!header.startsWith('Basic ')) return false;
  try {
    const supplied = Buffer.from(header.slice(6), 'base64').toString('utf8').split(':').slice(1).join(':');
    const a = Buffer.from(supplied);
    const b = Buffer.from(password);
    return a.length === b.length && timingSafeEqual(a, b);
  } catch { return false; }
}

function tooManyEvents(origin) {
  const now = Date.now();
  const window = eventWindows.get(origin);
  const next = !window || now - window.started >= 60000 ? { started: now, count: 1 } : { ...window, count: window.count + 1 };
  eventWindows.set(origin, next);
  return next.count > eventLimit;
}

async function getSummary(site, days) {
  const result = emptySummary(site);
  const [settings] = await db.select().from(control).where(eq(control.site, site)).limit(1);
  const start = new Date(Math.max(days === 0 ? 0 : Date.now() - days * 86400000, settings?.resetAt?.getTime() || 0));
  const dimensions = site === 'portfolio'
    ? { type: events.type, page: events.page, resourceType: events.resourceType, resourceId: events.resourceId, profile: events.profile }
    : { type: events.type, page: events.page, resourceType: events.resourceType, resourceId: events.resourceId, profile: events.profile };
  const rows = await db.select({ ...dimensions, total: count() })
    .from(events).where(and(eq(events.site, site), gte(events.at, start)))
    .groupBy(...Object.values(dimensions));
  for (const row of rows) {
    const n = Number(row.total);
    if (site === 'portfolio') {
      if (row.type === 'page_view') result.totalVisits += n;
      else if (row.type === 'contact_click' && row.profile in result.contacts) { result.totalActions += n; result.contacts[row.profile] += n; }
      else if (row.type === 'profile_click' && row.profile in result.profileClicks) { result.totalActions += n; result.profileClicks[row.profile] += n; }
      else if (row.resourceType === 'project' && row.resourceId in result.projects) {
        result.totalActions += n;
        result.projects[row.resourceId] += n;
        const category = ({ project_expand: 'expanded', project_live_click: 'live', project_repo_click: 'source', project_explore_click: 'explored', project_select: 'selected' })[row.type] || 'other';
        result.projectBreakdown[row.resourceId][category] += n;
      } else if (row.type === 'section_view' && row.resourceId in result.sections) result.sections[row.resourceId] += n;
      else if (row.type === 'section_open') { result.totalActions += n; result.sectionOpens += n; }
      else if (row.type === 'view_switch' && row.resourceId in result.viewModes) { result.totalActions += n; result.viewModes[row.resourceId] += n; }
      else if (row.type === 'certificate_open') { result.totalActions += n; result.certificateOpens += n; }
      else if (row.type === 'load_failure') result.loadFailures[row.resourceId] = (result.loadFailures[row.resourceId] || 0) + n;
      continue;
    }
    if (site === 'barber') {
      if (row.type === 'page_view' && row.page in result.pages) { result.totalVisits += n; result.pages[row.page] += n; }
      continue;
    }
    if (row.type === 'page_view' && row.page in result.pages) { result.totalVisits += n; result.pages[row.page] += n; }
    else if ((row.type === 'resource_open' || row.type === 'resource_download') && row.resourceType in result.resources) {
      result.totalActions += n;
      const resource = result.resources[row.resourceType];
      resource.total += n;
      resource[row.type === 'resource_open' ? 'opens' : 'downloads'] += n;
    } else if (row.type === 'quiz_start') { result.totalActions += n; result.quizStarts += n; }
    else if (row.type === 'quiz_complete') { result.totalActions += n; result.quizCompletions += n; if (row.resourceId in result.quizModes) result.quizModes[row.resourceId] += n; }
    else if (row.type === 'group_click') { result.totalActions += n; result.groupClicks += n; }
    else if (row.type === 'profile_click' && row.profile in result.profiles) { result.totalActions += n; result.profiles[row.profile] += n; }
    else if (row.type === 'load_failure') {
      const key = `${row.resourceType}:${row.resourceId}`;
      result.loadFailures[key] = (result.loadFailures[key] || 0) + n;
    }
  }
  if (site === 'pastpaper' || site === 'portfolio') {
    try {
      const visitorRows = await db.select({ visitorId: events.visitorId, firstSeen: min(events.at), lastSeen: max(events.at) })
        .from(events).where(and(eq(events.site, site), isNotNull(events.visitorId))).groupBy(events.visitorId);
      for (const visitor of visitorRows) {
        if (!visitor.lastSeen || new Date(visitor.lastSeen) < start) continue;
        result.audience.uniqueVisitors += 1;
        if (visitor.firstSeen && new Date(visitor.firstSeen) >= start) result.audience.newVisitors += 1;
        else result.audience.returningVisitors += 1;
      }
      const [sessionRow] = await db.select({ total: countDistinct(events.sessionId) })
        .from(events).where(and(eq(events.site, site), gte(events.at, start), isNotNull(events.sessionId)));
      result.audience.sessions = Number(sessionRow?.total || 0);
      const deviceRows = await db.select({ device: events.deviceType, visitors: countDistinct(events.visitorId) })
        .from(events).where(and(eq(events.site, site), gte(events.at, start), isNotNull(events.visitorId), isNotNull(events.deviceType)))
        .groupBy(events.deviceType);
      for (const row of deviceRows) if (row.device in result.audience.devices) result.audience.devices[row.device] = Number(row.visitors);
      result.audience.available = true;
    } catch (error) {
      if (error?.code !== '42703') throw error;
      if (!audienceSchemaWarned) {
        console.warn('Visitor and device metrics are waiting for the tracker_events audience columns migration.');
        audienceSchemaWarned = true;
      }
    }
  }
  const [last] = await db.select({ at: max(events.at) }).from(events).where(and(eq(events.site, site), gte(events.at, start)));
  result.updatedAt = last?.at || null;
  return result;
}

async function saveEvent(request, response, origin, site) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (Buffer.byteLength(body) > 2048) return json(response, 413, { error: 'Event too large' }, origin);
  }
  let input;
  try { input = JSON.parse(body); } catch { return json(response, 400, { error: 'Invalid JSON' }, origin); }
  const event = validateEvent(input, site);
  if (!event) return json(response, 400, { error: 'Invalid event' }, origin);
  try { await db.insert(events).values(event); }
  catch (error) {
    if (error?.code !== '42703') throw error;
    const { visitorId, sessionId, deviceType, ...legacyEvent } = event;
    await db.insert(events).values(legacyEvent);
    if (!audienceSchemaWarned) {
      console.warn('Visitor and device event fields are waiting for the tracker_events audience columns migration.');
      audienceSchemaWarned = true;
    }
  }
  return json(response, 202, { saved: true }, origin);
}

function requestBody(request, maxBytes = 2048) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', chunk => {
      body += chunk;
      if (Buffer.byteLength(body) > maxBytes) {
        reject(Object.assign(new Error('Request body too large'), { statusCode: 413 }));
        request.destroy();
      }
    });
    request.on('end', () => resolve(body));
    request.on('error', reject);
  });
}

function validAgentToken(token) {
  if (!phoneAgentTokenHash || typeof token !== 'string') return false;
  const supplied = createHash('sha256').update(token).digest();
  let expected;
  try { expected = Buffer.from(phoneAgentTokenHash, 'hex'); } catch { return false; }
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

function agentIsOnline() {
  return phoneState.socket?.readyState === 1 && phoneState.lastSeenAt && Date.now() - Date.parse(phoneState.lastSeenAt) < 45000;
}

function phoneStatus() {
  const online = agentIsOnline();
  const phone = online ? phoneState.phone : { state: 'unknown', endpoint: null, battery: null, checkedAt: phoneState.phone.checkedAt };
  return {
    agentOnline: online,
    agentLastSeenAt: phoneState.lastSeenAt,
    phoneState: online ? phone.state : 'unknown',
    phoneEndpoint: phone.endpoint,
    battery: phone.battery,
    phoneCheckedAt: phone.checkedAt,
    supportedActions: phoneSupportedActions,
    lastCommand: phoneState.lastCommand,
  };
}

function settlePending(status, errorCode) {
  for (const [commandId, command] of phoneState.pending) {
    clearTimeout(command.timer);
    command.resolve({ commandId, action: command.action, status, error: errorCode ? { code: errorCode } : undefined });
    phoneState.pending.delete(commandId);
  }
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://localhost:${port}`);
  if (request.method === 'GET' && url.pathname === '/health') return json(response, 200, { status: 'ok' });
  if (request.method === 'GET' && url.pathname === '/auth/google/callback') {
    let outcome = 'connected';
    let oauthError = '';
    try {
      if (url.searchParams.has('error')) {
        outcome = 'denied';
        oauthError = `Google authorization was denied (${url.searchParams.get('error')}). Grant the requested read-only YouTube permissions and reconnect.`;
      }
      else outcome = await finishGoogleOAuth(db, url.searchParams.get('code'), url.searchParams.get('state'));
    } catch (error) {
      console.error('Google OAuth callback failed', error);
      outcome = 'failed';
      oauthError = error instanceof Error ? error.message : 'Unknown Google OAuth callback error';
    }
    let site = outcome === 'youtube2' ? 'youtube2' : 'youtube';
    if (outcome === 'failed' || outcome === 'denied') {
      try {
        const stateValue = url.searchParams.get('state')?.split('.')[0];
        const requestedProvider = JSON.parse(Buffer.from(stateValue || '', 'base64url').toString('utf8')).provider;
        if (requestedProvider === 'youtube2') site = 'youtube2';
      } catch { /* Keep the default YouTube section for malformed state. */ }
    }
    const oauthStatus = outcome === 'youtube' || outcome === 'youtube2' ? 'connected' : outcome;
    const destination = new URL('https://dashboard.hasnainmanga.dev/');
    destination.searchParams.set('site', site);
    destination.searchParams.set('oauth', oauthStatus);
    if (oauthError) destination.searchParams.set('oauth_error', oauthError.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 240));
    response.writeHead(302, { Location: destination.href, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
    return response.end();
  }

  const origin = request.headers.origin;
  if (url.pathname === '/api/events' && request.method === 'POST') {
    const site = siteByOrigin.get(origin);
    if (!site) return json(response, 403, { error: 'Origin not allowed' });
    if (tooManyEvents(origin)) return json(response, 429, { error: 'Too many events' }, origin);
    try { return await saveEvent(request, response, origin, site); }
    catch (error) { console.error('Event save failed', error); return json(response, 503, { error: 'Event unavailable' }, origin); }
  }

  if (!authorized(request)) return json(response, 401, { error: 'Unauthorized' });
  try {
    if (url.pathname === '/api/phone/status' && request.method === 'GET') {
      return json(response, 200, phoneStatus());
    }
    if (url.pathname === '/api/phone/actions' && request.method === 'POST') {
      let input;
      try { input = JSON.parse(await requestBody(request)); }
      catch (error) { return json(response, error.statusCode || 400, { error: error.statusCode ? 'Request body too large' : 'Invalid JSON' }); }
      if (input?.action !== 'volume_up' || (input.params != null && (typeof input.params !== 'object' || Object.keys(input.params).length))) {
        return json(response, 400, { error: 'Unsupported phone action' });
      }
      if (!agentIsOnline()) return json(response, 503, { error: 'Laptop agent is offline', status: 'agent_offline' });
      if (phoneState.phone.state !== 'connected') return json(response, 503, { error: 'Phone is not connected over ADB', status: phoneState.phone.state || 'phone_offline' });
      if (phoneState.runningCommand) return json(response, 409, { error: 'A phone command is already running', status: 'busy' });

      const commandId = randomUUID();
      const issuedAt = new Date();
      const expiresAt = new Date(issuedAt.getTime() + 15000);
      phoneState.runningCommand = true;
      const resultPromise = new Promise(resolve => {
        const timer = setTimeout(() => {
          phoneState.pending.delete(commandId);
          resolve({ commandId, action: 'volume_up', status: 'expired', error: { code: 'COMMAND_TIMEOUT' } });
        }, 10000);
        phoneState.pending.set(commandId, { action: 'volume_up', timer, resolve });
      });
      phoneState.socket.send(JSON.stringify({ type: 'command', commandId, action: 'volume_up', params: {}, issuedAt: issuedAt.toISOString(), expiresAt: expiresAt.toISOString() }));
      const result = await resultPromise;
      phoneState.runningCommand = false;
      phoneState.lastCommand = { ...result, completedAt: new Date().toISOString() };
      return json(response, result.status === 'completed' ? 200 : result.status === 'failed' ? 502 : 504, result);
    }
    if (url.pathname === '/api/youtube/connect' && request.method === 'POST') {
      try { return json(response, 200, { authorizationUrl: await startGoogleOAuth(db, url.searchParams.get('channel') || 'youtube') }); }
      catch (error) {
        console.error('YouTube connection start failed', error);
        return json(response, 503, { error: 'Configure YouTube OAuth settings and the Neon integration table first' });
      }
    }
    const days = Number(url.searchParams.get('days') ?? '7');
    if (![0, 1, 7, 28].includes(days)) return json(response, 400, { error: 'Invalid range' });
    if (url.pathname === '/api/link-counts' && request.method === 'GET') {
      const filters = [eq(events.site, 'links'), eq(events.type, 'link_click')];
      if (days !== 0) filters.push(gte(events.at, new Date(Date.now() - days * 86400000)));
      const rows = await db.select({ id: events.resourceId, total: count() })
        .from(events).where(and(...filters))
        .groupBy(events.resourceId);
      return json(response, 200, { counts: Object.fromEntries(rows.map(row => [row.id, Number(row.total)])) });
    }
    const site = url.searchParams.get('site') || 'pastpaper';
    if (!['pastpaper', 'portfolio', 'barber', 'youtube', 'youtube2'].includes(site)) return json(response, 400, { error: 'Invalid site' });
    if (url.pathname === '/api/summary' && request.method === 'GET') {
      if (site === 'youtube' || site === 'youtube2') return json(response, 200, await getYoutubeDashboardSummary(db, site));
      return json(response, 200, await getSummary(site, days));
    }
    if (url.pathname === '/api/events' && request.method === 'DELETE') {
      if (site === 'youtube' || site === 'youtube2') return json(response, 400, { error: 'YouTube counts cannot be reset' });
      const now = new Date();
      await db.insert(control).values({ site, resetAt: now }).onConflictDoUpdate({ target: control.site, set: { resetAt: now } });
      return json(response, 200, { reset: true });
    }
    return json(response, 404, { error: 'Not found' });
  } catch (error) {
    console.error('Dashboard API failed', error);
    return json(response, 503, { error: 'Dashboard data unavailable' });
  }
});

const phoneAgentSockets = new WebSocketServer({ noServer: true, perMessageDeflate: false, maxPayload: 16 * 1024 });
server.on('upgrade', (request, socket, head) => {
  const url = new URL(request.url, `http://localhost:${port}`);
  if (url.pathname !== '/api/phone-agent/ws') {
    socket.write('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
    socket.destroy();
    return;
  }
  const authorization = request.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!validAgentToken(token)) {
    socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
    socket.destroy();
    return;
  }
  phoneAgentSockets.handleUpgrade(request, socket, head, ws => phoneAgentSockets.emit('connection', ws));
});

phoneAgentSockets.on('connection', ws => {
  if (phoneState.socket && phoneState.socket !== ws) phoneState.socket.close(4001, 'Replaced by a new agent connection');
  phoneState.socket = ws;
  phoneState.lastSeenAt = new Date().toISOString();
  phoneState.phone = { state: 'unknown', endpoint: null, battery: null, checkedAt: null };
  ws.on('message', raw => {
    let message;
    try { message = JSON.parse(raw.toString()); } catch { return ws.close(1008, 'Invalid JSON'); }
    if (message.type === 'hello') {
      if (message.deviceId !== phoneDeviceId || message.agentVersion !== '0.1.0') return ws.close(1008, 'Device identity mismatch');
      phoneState.lastSeenAt = new Date().toISOString();
      return;
    }
    if (message.type === 'heartbeat') {
      phoneState.lastSeenAt = new Date().toISOString();
      return;
    }
    if (message.type === 'phone_status') {
      if (!['connected', 'offline', 'unauthorized', 'unknown'].includes(message.state)) return;
      phoneState.lastSeenAt = new Date().toISOString();
      phoneState.phone = {
        state: message.state,
        endpoint: typeof message.endpoint === 'string' && message.endpoint.length <= 120 ? message.endpoint : null,
        battery: message.battery && Number.isInteger(message.battery.level) && message.battery.level >= 0 && message.battery.level <= 100
          ? { level: message.battery.level, charging: message.battery.charging === true, temperatureC: Number.isFinite(message.battery.temperatureC) ? message.battery.temperatureC : null }
          : null,
        checkedAt: new Date().toISOString(),
      };
      return;
    }
    if (message.type === 'command_result' && typeof message.commandId === 'string') {
      const command = phoneState.pending.get(message.commandId);
      if (!command) return;
      if (!['completed', 'failed'].includes(message.status)) return;
      clearTimeout(command.timer);
      phoneState.pending.delete(message.commandId);
      command.resolve({ commandId: message.commandId, action: command.action, status: message.status, ...(message.status === 'completed' ? { result: { message: 'Volume increased' } } : { error: { code: String(message.error?.code || 'PHONE_ACTION_FAILED').slice(0, 80), message: String(message.error?.message || 'Phone action failed').slice(0, 180) } }) });
    }
  });
  ws.on('close', () => {
    if (phoneState.socket === ws) {
      phoneState.socket = null;
      settlePending('agent_offline', 'AGENT_DISCONNECTED');
      phoneState.runningCommand = false;
    }
  });
  ws.on('error', error => console.warn('Phone agent socket error:', error.message));
});

server.listen(port, () => console.log(`Tracker API listening on ${port}`));
