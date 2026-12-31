import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { timingSafeEqual } from 'node:crypto';
import { and, count, eq, gte, max } from 'drizzle-orm';
import { db } from './db.js';
import { control, emptySummary, events } from './model.js';

const port = Number(process.env.PORT || 4321);
const password = process.env.DASHBOARD_PASSWORD;
if (!password) throw new Error('DASHBOARD_PASSWORD is required');
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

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

function json(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(data));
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

http.createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/health') return json(response, 200, { status: 'ok' });
  if (!authorized(request)) {
    response.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Tracker Dashboard"', 'Cache-Control': 'no-store' });
    return response.end('Sign in required');
  }
  const url = new URL(request.url, `http://localhost:${port}`);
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
    if (request.method !== 'GET' || url.pathname.startsWith('/api/')) return json(response, 404, { error: 'Not found' });
    const requested = path.resolve(dist, `.${url.pathname}`);
    const file = requested.startsWith(`${dist}${path.sep}`) && path.extname(requested) ? requested : path.join(dist, 'index.html');
    const content = await readFile(file);
    response.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': file.endsWith('index.html') ? 'no-store' : 'public, max-age=31536000, immutable' });
    return response.end(content);
  } catch (error) {
    console.error('Dashboard error', error);
    return json(response, 503, { error: 'Dashboard data unavailable' });
  }
}).listen(port, () => console.log(`Dashboard listening on ${port}`));
