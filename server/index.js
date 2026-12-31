import http from 'node:http';
import { mkdir, readFile, appendFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const port = Number(process.env.PORT || 4317);
const host = '127.0.0.1';
const dataFile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data/events.jsonl');
const allowedTypes = new Set(['page_view', 'resource_open', 'resource_download', 'quiz_start', 'quiz_complete', 'group_click', 'profile_click', 'load_failure']);
const allowedPages = new Set(['Home', 'Papers', 'Books', 'Notes', 'Quiz', 'Developer']);
const allowedResources = new Set(['paper', 'book', 'note']);
const allowedProfiles = new Set(['GitHub', 'LinkedIn', 'WhatsApp', 'Portfolio', 'LeetCode', 'Codeforces', 'HackerRank', 'Other']);
let writeQueue = Promise.resolve();

function isLocalOrigin(origin) {
  if (!origin) return true;
  try {
    const url = new URL(origin);
    return ['http:', 'https:'].includes(url.protocol) && ['localhost', '127.0.0.1'].includes(url.hostname);
  } catch { return false; }
}

function reply(response, status, body, origin) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}),
  });
  response.end(JSON.stringify(body));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', chunk => {
      body += chunk;
      if (body.length > 2048) { reject(new Error('Event too large')); request.destroy(); }
    });
    request.on('end', () => resolve(body));
    request.on('error', reject);
  });
}

function validEvent(input) {
  if (!input || typeof input !== 'object' || !allowedTypes.has(input.type)) return null;
  const event = { type: input.type, at: new Date().toISOString() };
  if (/^[a-f0-9-]{36}$/i.test(String(input.visitorId || ''))) event.visitorId = String(input.visitorId).toLowerCase();
  if (/^[a-f0-9-]{36}$/i.test(String(input.sessionId || ''))) event.sessionId = String(input.sessionId).toLowerCase();
  if (['mobile', 'tablet', 'desktop', 'unknown'].includes(input.deviceType)) event.deviceType = input.deviceType;
  if (input.type === 'page_view') {
    if (!allowedPages.has(input.page)) return null;
    event.page = input.page;
  } else if (input.type === 'resource_open' || input.type === 'resource_download') {
    if (!allowedResources.has(input.resourceType) || !/^[a-zA-Z0-9_-]{1,100}$/.test(String(input.resourceId || ''))) return null;
    event.resourceType = input.resourceType;
    event.resourceId = String(input.resourceId);
  } else if (input.type === 'profile_click') {
    if (!allowedProfiles.has(input.profile)) return null;
    event.profile = input.profile;
  } else if (input.type === 'quiz_complete') {
    if (!['friendly', 'exam'].includes(input.resourceId)) return null;
    event.resourceType = 'quiz';
    event.resourceId = input.resourceId;
  } else if (input.type === 'load_failure') {
    if (!['paper', 'book', 'note', 'quiz'].includes(input.resourceType) || !/^[a-z0-9_-]{1,80}$/i.test(String(input.resourceId || ''))) return null;
    event.resourceType = input.resourceType;
    event.resourceId = input.resourceId;
  }
  return event;
}

function emptySummary() {
  return {
    totalVisits: 0, totalActions: 0,
    pages: Object.fromEntries([...allowedPages].map(page => [page, 0])),
    resources: Object.fromEntries([...allowedResources].map(type => [type, { total: 0, opens: 0, downloads: 0 }])),
    audience: { available: true, uniqueVisitors: 0, newVisitors: 0, returningVisitors: 0, sessions: 0, devices: { mobile: 0, tablet: 0, desktop: 0, unknown: 0 } },
    quizStarts: 0, quizCompletions: 0, quizModes: { friendly: 0, exam: 0 }, groupClicks: 0, loadFailures: {},
    profiles: Object.fromEntries([...allowedProfiles].map(name => [name, 0])),
  };
}

async function summary(days) {
  const result = emptySummary();
  let content = '';
  try { content = await readFile(dataFile, 'utf8'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const from = days === 0 ? 0 : Date.now() - days * 86400000;
  const visitorHistory = new Map();
  const activeSessions = new Set();
  for (const line of content.split('\n')) {
    if (!line) continue;
    let event;
    try { event = JSON.parse(line); } catch { continue; }
    const eventTime = Date.parse(event.at);
    if (event.visitorId) {
      const previous = visitorHistory.get(event.visitorId);
      visitorHistory.set(event.visitorId, { firstSeen: Math.min(previous?.firstSeen ?? eventTime, eventTime), lastSeen: Math.max(previous?.lastSeen ?? eventTime, eventTime) });
    }
    if (eventTime < from) continue;
    if (event.sessionId) activeSessions.add(event.sessionId);
    if (event.visitorId) {
      const devices = result.audience.devices;
      result.audience.devices[event.deviceType in devices ? event.deviceType : 'unknown']++;
    }
    if (event.type === 'page_view' && event.page in result.pages) { result.totalVisits++; result.pages[event.page]++; }
    else if ((event.type === 'resource_open' || event.type === 'resource_download') && event.resourceType in result.resources) {
      result.totalActions++;
      const resource = result.resources[event.resourceType];
      resource.total++;
      resource[event.type === 'resource_open' ? 'opens' : 'downloads']++;
    } else if (event.type === 'quiz_start') { result.totalActions++; result.quizStarts++; }
    else if (event.type === 'quiz_complete') { result.totalActions++; result.quizCompletions++; result.quizModes[event.resourceId]++; }
    else if (event.type === 'load_failure') result.loadFailures[`${event.resourceType}:${event.resourceId}`] = (result.loadFailures[`${event.resourceType}:${event.resourceId}`] || 0) + 1;
    else if (event.type === 'group_click') { result.totalActions++; result.groupClicks++; }
    else if (event.type === 'profile_click' && event.profile in result.profiles) { result.totalActions++; result.profiles[event.profile]++; }
  }
  result.audience.sessions = activeSessions.size;
  for (const visitor of visitorHistory.values()) {
    if (visitor.lastSeen < from) continue;
    result.audience.uniqueVisitors++;
    if (visitor.firstSeen >= from) result.audience.newVisitors++;
    else result.audience.returningVisitors++;
  }
  return result;
}

await mkdir(path.dirname(dataFile), { recursive: true });
http.createServer(async (request, response) => {
  const origin = request.headers.origin;
  if (!isLocalOrigin(origin)) return reply(response, 403, { error: 'Local origins only' });
  if (request.method === 'OPTIONS') {
    response.writeHead(204, { 'Access-Control-Allow-Origin': origin || '*', 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' });
    return response.end();
  }
  const url = new URL(request.url, `http://${host}:${port}`);
  try {
    if (request.method === 'GET' && url.pathname === '/api/summary') {
      const days = Number(url.searchParams.get('days') ?? '7');
      if (![0, 1, 7, 28].includes(days)) return reply(response, 400, { error: 'Invalid range' }, origin);
      await writeQueue;
      return reply(response, 200, await summary(days), origin);
    }
    if (request.method === 'POST' && url.pathname === '/api/events') {
      const event = validEvent(JSON.parse(await readBody(request)));
      if (!event) return reply(response, 400, { error: 'Invalid event' }, origin);
      writeQueue = writeQueue.then(() => appendFile(dataFile, `${JSON.stringify(event)}\n`));
      await writeQueue;
      return reply(response, 202, { saved: true }, origin);
    }
    if (request.method === 'DELETE' && url.pathname === '/api/events') {
      writeQueue = writeQueue.then(() => writeFile(dataFile, ''));
      await writeQueue;
      return reply(response, 200, { reset: true }, origin);
    }
    return reply(response, 404, { error: 'Not found' }, origin);
  } catch (error) {
    console.error(error);
    return reply(response, 500, { error: 'Request failed' }, origin);
  }
}).listen(port, host, () => console.log(`Local tracker listening on http://${host}:${port}`));
