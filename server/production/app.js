import 'dotenv/config';
import http from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { and, count, eq, gte, max } from 'drizzle-orm';
import { db } from './db.js';
import { control, emptySummary, events, validateEvent } from './model.js';

const port = Number(process.env.PORT || 4320);
const password = process.env.DASHBOARD_PASSWORD;
const allowedOrigins = new Set((process.env.TRACKER_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean));
const eventLimit = 240;
let eventWindowStarted = Date.now();
let eventWindowCount = 0;

if (!password) throw new Error('DASHBOARD_PASSWORD is required');
if (!allowedOrigins.size) throw new Error('TRACKER_ORIGINS is required');

function json(response, status, body, origin) {
  response.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    ...(allowedOrigins.has(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}),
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

function tooManyEvents() {
  const now = Date.now();
  if (now - eventWindowStarted >= 60000) {
    eventWindowStarted = now;
    eventWindowCount = 0;
  }
  eventWindowCount += 1;
  return eventWindowCount > eventLimit;
}

async function getSummary(days) {
  const result = emptySummary();
  const [settings] = await db.select().from(control).where(eq(control.site, 'pastpaper')).limit(1);
  const start = new Date(Math.max(Date.now() - days * 86400000, settings?.resetAt?.getTime() || 0));
  const rows = await db.select({ type: events.type, page: events.page, resourceType: events.resourceType, profile: events.profile, total: count() })
    .from(events).where(and(eq(events.site, 'pastpaper'), gte(events.at, start)))
    .groupBy(events.type, events.page, events.resourceType, events.profile);
  for (const row of rows) {
    const n = Number(row.total);
    if (row.type === 'page_view' && row.page in result.pages) { result.totalVisits += n; result.pages[row.page] += n; }
    else if ((row.type === 'resource_open' || row.type === 'resource_download') && row.resourceType in result.resources) {
      result.totalActions += n;
      const resource = result.resources[row.resourceType];
      resource.total += n;
      resource[row.type === 'resource_open' ? 'opens' : 'downloads'] += n;
    } else if (row.type === 'quiz_start') { result.totalActions += n; result.quizStarts += n; }
    else if (row.type === 'group_click') { result.totalActions += n; result.groupClicks += n; }
    else if (row.type === 'profile_click' && row.profile in result.profiles) { result.totalActions += n; result.profiles[row.profile] += n; }
  }
  const [last] = await db.select({ at: max(events.at) }).from(events).where(and(eq(events.site, 'pastpaper'), gte(events.at, start)));
  result.updatedAt = last?.at || null;
  return result;
}

async function saveEvent(request, response, origin) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (Buffer.byteLength(body) > 2048) return json(response, 413, { error: 'Event too large' }, origin);
  }
  let input;
  try { input = JSON.parse(body); } catch { return json(response, 400, { error: 'Invalid JSON' }, origin); }
  const event = validateEvent(input);
  if (!event) return json(response, 400, { error: 'Invalid event' }, origin);
  await db.insert(events).values(event);
  return json(response, 202, { saved: true }, origin);
}

http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://localhost:${port}`);
  if (request.method === 'GET' && url.pathname === '/health') return json(response, 200, { status: 'ok' });

  const origin = request.headers.origin;
  if (url.pathname === '/api/events' && request.method === 'POST') {
    if (!allowedOrigins.has(origin)) return json(response, 403, { error: 'Origin not allowed' });
    if (tooManyEvents()) return json(response, 429, { error: 'Too many events' }, origin);
    try { return await saveEvent(request, response, origin); }
    catch (error) { console.error('Event save failed', error); return json(response, 503, { error: 'Event unavailable' }, origin); }
  }

  if (!authorized(request)) return json(response, 401, { error: 'Unauthorized' });
  try {
    if (url.pathname === '/api/summary' && request.method === 'GET') {
      const days = Number(url.searchParams.get('days') || 7);
      return [7, 30, 90].includes(days) ? json(response, 200, await getSummary(days)) : json(response, 400, { error: 'Invalid range' });
    }
    if (url.pathname === '/api/events' && request.method === 'DELETE') {
      const now = new Date();
      await db.insert(control).values({ site: 'pastpaper', resetAt: now }).onConflictDoUpdate({ target: control.site, set: { resetAt: now } });
      return json(response, 200, { reset: true });
    }
    return json(response, 404, { error: 'Not found' });
  } catch (error) {
    console.error('Dashboard API failed', error);
    return json(response, 503, { error: 'Dashboard data unavailable' });
  }
}).listen(port, () => console.log(`Tracker API listening on ${port}`));
