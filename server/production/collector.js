import 'dotenv/config';
import http from 'node:http';
import { validateEvent } from './model.js';
import { queue } from './queue.js';
import { startWorker } from './worker.js';

const port = Number(process.env.PORT || 4320);
const allowedOrigins = new Set((process.env.TRACKER_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean));
if (!allowedOrigins.size) throw new Error('TRACKER_ORIGINS is required');

function answer(response, status, body, origin) {
  response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...(allowedOrigins.has(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}) });
  response.end(JSON.stringify(body));
}

http.createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/health') return answer(response, 200, { status: 'ok' });
  const origin = request.headers.origin;
  if (!allowedOrigins.has(origin)) return answer(response, 403, { error: 'Origin not allowed' }, origin);
  if (request.method === 'OPTIONS') {
    response.writeHead(204, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' });
    return response.end();
  }
  if (request.method !== 'POST' || request.url !== '/api/events') return answer(response, 404, { error: 'Not found' }, origin);
  try {
    let body = '';
    for await (const chunk of request) {
      body += chunk;
      if (body.length > 2048) return answer(response, 413, { error: 'Event too large' }, origin);
    }
    const event = validateEvent(JSON.parse(body));
    if (!event) return answer(response, 400, { error: 'Invalid event' }, origin);
    await queue.sendMessage(JSON.stringify(event));
    return answer(response, 202, { queued: true }, origin);
  } catch (error) {
    console.error('Collector error', error);
    return answer(response, 503, { error: 'Collector unavailable' }, origin);
  }
}).listen(port, () => console.log(`Collector listening on ${port}`));
startWorker();
