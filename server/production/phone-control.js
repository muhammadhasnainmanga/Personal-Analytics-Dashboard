import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { WebSocketServer } from 'ws';
import Busboy from 'busboy';

const AUDIO_EXTENSIONS = new Set(['.mp3', '.m4a', '.wav', '.flac', '.ogg', '.opus']);
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_UPLOAD_REQUEST_BYTES = MAX_FILE_BYTES + 64 * 1024;
const MAX_SCREENSHOT_BYTES = 8 * 1024 * 1024;
const SUPPORTED_ACTIONS = new Set([
  'set_bluetooth', 'set_torch', 'set_wifi', 'set_volume', 'toggle_mute', 'set_brightness',
  'restore_auto_brightness', 'vibrate', 'set_dnd', 'set_dark_mode',
  'set_rotation_lock', 'media_control', 'find_phone',
]);

function json(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(value));
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

function cleanName(input) {
  if (typeof input !== 'string' || !input || /[\\/]|\.\.|[\u0000-\u001f\u007f]/.test(input) || /^[a-z]:/i.test(input)) return null;
  const name = input.normalize('NFKC').replace(/[^a-zA-Z0-9._ -]/g, '_').trim();
  if (!name || name === '.' || name === '..' || name.length > 140 || !AUDIO_EXTENSIONS.has(name.slice(name.lastIndexOf('.')).toLowerCase())) return null;
  return name;
}

function validAction(action, params) {
  if (!SUPPORTED_ACTIONS.has(action) || !params || typeof params !== 'object' || Array.isArray(params)) return false;
  const keys = Object.keys(params);
  const only = (...allowed) => keys.every(key => allowed.includes(key));
  if (action === 'set_bluetooth' || action === 'set_torch' || action === 'set_wifi' || action === 'set_dnd' || action === 'set_dark_mode' || action === 'set_rotation_lock') return only('enabled') && typeof params.enabled === 'boolean';
  if (action === 'set_volume') return only('value') && Number.isInteger(params.value) && params.value >= 0 && params.value <= 100;
  if (action === 'set_brightness') return only('value') && Number.isInteger(params.value) && params.value >= 0 && params.value <= 255;
  if (action === 'toggle_mute' || action === 'restore_auto_brightness' || action === 'find_phone') return keys.length === 0;
  if (action === 'vibrate') return only('durationMs') && [200, 500, 2000, 10000].includes(params.durationMs);
  if (action === 'media_control') return only('control') && ['play_pause', 'next', 'previous'].includes(params.control);
  return false;
}

export function createPhoneControl({ server, token, deviceId = 'hasnain-laptop' }) {
  if (typeof token !== 'string' || token.length < 40) throw new Error('PHONE_AGENT_TOKEN is required and must be a long random value');

  const state = {
    socket: null,
    lastSeenAt: null,
    busy: false,
    pending: new Map(),
    commandIds: new Map(),
    audit: [],
    phone: {
      state: 'unknown', reason: 'Waiting for the laptop agent.', checkedAt: null,
      battery: null, bluetooth: null, torch: null, wifi: null, dnd: null,
      darkMode: null, rotationLocked: null, volume: null, brightness: null,
    },
    rate: { started: Date.now(), count: 0 },
  };
  const sockets = new WebSocketServer({ noServer: true, perMessageDeflate: false, maxPayload: 96 * 1024 });

  function online() {
    return state.socket?.readyState === 1 && state.lastSeenAt && Date.now() - Date.parse(state.lastSeenAt) < 45000;
  }

  function audit(action, status, message = '') {
    state.audit.unshift({ at: new Date().toISOString(), action, status, message: String(message).slice(0, 160) });
    if (state.audit.length > 200) state.audit.length = 200;
  }

  function status() {
    const agentOnline = online();
    return {
      agentOnline,
      agentLastSeenAt: state.lastSeenAt,
      busy: state.busy,
      phoneState: agentOnline ? state.phone.state : 'unknown',
      phoneReason: agentOnline ? state.phone.reason : 'Laptop agent is offline.',
      battery: agentOnline ? state.phone.battery : null,
      bluetooth: agentOnline ? state.phone.bluetooth : null,
      torch: agentOnline ? state.phone.torch : null,
      wifi: agentOnline ? state.phone.wifi : null,
      dnd: agentOnline ? state.phone.dnd : null,
      darkMode: agentOnline ? state.phone.darkMode : null,
      rotationLocked: agentOnline ? state.phone.rotationLocked : null,
      volume: agentOnline ? state.phone.volume : null,
      brightness: agentOnline ? state.phone.brightness : null,
      phoneCheckedAt: state.phone.checkedAt,
      lastCommand: state.audit[0] || null,
      audit: state.audit,
      supportedActions: [...SUPPORTED_ACTIONS],
    };
  }

  function send(message) {
    if (!online()) throw Object.assign(new Error('Laptop agent is offline.'), { code: 'AGENT_OFFLINE' });
    state.socket.send(JSON.stringify(message));
  }

  function waitFor(commandId, predicate, timeoutMs = 10000, onTimeoutMessage = 'Command timed out.') {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        state.pending.delete(commandId);
        reject(Object.assign(new Error(onTimeoutMessage), { code: 'COMMAND_TIMEOUT' }));
      }, timeoutMs);
      state.pending.set(commandId, { predicate, resolve, reject, timer });
    });
  }

  function settle(message) {
    if (typeof message.commandId !== 'string') return;
    const pending = state.pending.get(message.commandId);
    if (!pending) return;
    try { if (!pending.predicate(message)) return; }
    catch (error) {
      clearTimeout(pending.timer);
      state.pending.delete(message.commandId);
      pending.reject(error);
      return;
    }
    clearTimeout(pending.timer);
    state.pending.delete(message.commandId);
    pending.resolve(message);
  }

  function failAll(error) {
    for (const pending of state.pending.values()) {
      clearTimeout(pending.timer);
      pending.reject(Object.assign(new Error('Laptop agent disconnected.'), { code: 'AGENT_OFFLINE' }));
    }
    state.pending.clear();
    state.busy = false;
  }

  function rateAllowed() {
    const now = Date.now();
    if (now - state.rate.started >= 60000) state.rate = { started: now, count: 0 };
    state.rate.count += 1;
    return state.rate.count <= 24;
  }

  async function performAction(action, params) {
    if (!validAction(action, params)) throw Object.assign(new Error('Invalid action or parameters.'), { code: 'INVALID_ACTION' });
    if (!online()) throw Object.assign(new Error('Laptop agent is offline.'), { code: 'AGENT_OFFLINE' });
    if (state.phone.state !== 'connected') throw Object.assign(new Error(state.phone.reason || 'Phone is not reachable over ADB.'), { code: state.phone.state === 'unauthorized' ? 'PHONE_UNAUTHORIZED' : 'PHONE_OFFLINE' });
    if (state.busy) throw Object.assign(new Error('Another phone operation is running.'), { code: 'BUSY' });
    if (!rateAllowed()) throw Object.assign(new Error('Phone action rate limit reached. Wait one minute and retry.'), { code: 'RATE_LIMITED' });

    state.busy = true;
    const commandId = randomUUID();
    const expiresAt = Date.now() + 15000;
    state.commandIds.set(commandId, expiresAt);
    const timer = setTimeout(() => state.commandIds.delete(commandId), 60000);
    timer.unref?.();
    audit(action, 'sent');
    try {
      const resultPromise = waitFor(commandId, message => message.type === 'command_result', 10000);
      send({ type: 'command', commandId, action, params, issuedAt: new Date().toISOString(), expiresAt: new Date(expiresAt).toISOString() });
      const message = await resultPromise;
      const result = { commandId, action, status: message.status, result: message.result || null, error: message.error || null, completedAt: new Date().toISOString() };
      if (message.status === 'completed' && message.result?.verified === true) {
        const checkedAt = new Date().toISOString();
        if (action === 'set_bluetooth' && typeof message.result.state === 'boolean') state.phone.bluetooth = message.result.state;
        if (action === 'set_volume' && Number.isFinite(message.result.value) && state.phone.volume) state.phone.volume = { ...state.phone.volume, value: Math.max(0, Math.min(100, Math.round(message.result.value))) };
        if (action === 'set_brightness' && Number.isInteger(message.result.value) && state.phone.brightness) state.phone.brightness = { ...state.phone.brightness, value: Math.max(0, Math.min(255, message.result.value)), auto: false };
        state.phone.checkedAt = checkedAt;
      }
      audit(action, message.status, message.result?.message || message.error?.message || '');
      return result;
    } finally { state.busy = false; }
  }

  function updatePhone(message) {
    const battery = message.battery && Number.isInteger(message.battery.level) && message.battery.level >= 0 && message.battery.level <= 100
      ? { level: message.battery.level, charging: message.battery.charging === true, temperatureC: Number.isFinite(message.battery.temperatureC) ? message.battery.temperatureC : null }
      : null;
    state.phone = {
      state: ['connected', 'offline', 'unauthorized', 'unknown'].includes(message.state) ? message.state : 'unknown',
      reason: typeof message.reason === 'string' ? message.reason.slice(0, 180) : 'Phone state is unknown.',
      checkedAt: new Date().toISOString(),
      battery,
      bluetooth: typeof message.bluetooth === 'boolean' ? message.bluetooth : null,
      torch: typeof message.torch === 'boolean' ? message.torch : null,
      wifi: typeof message.wifi === 'boolean' ? message.wifi : null,
      dnd: typeof message.dnd === 'boolean' ? message.dnd : null,
      darkMode: typeof message.darkMode === 'boolean' ? message.darkMode : null,
      rotationLocked: typeof message.rotationLocked === 'boolean' ? message.rotationLocked : null,
      volume: message.volume && Number.isInteger(message.volume.value) && message.volume.value >= 0 && message.volume.value <= 100
        ? { value: message.volume.value, muted: message.volume.muted === true } : null,
      brightness: message.brightness && Number.isInteger(message.brightness.value) && message.brightness.value >= 0 && message.brightness.value <= 255
        ? { value: message.brightness.value, auto: message.brightness.auto === true } : null,
    };
  }

  function handleMessage(ws, message) {
    if (!message || typeof message !== 'object' || Array.isArray(message)) return;
    state.lastSeenAt = new Date().toISOString();
    if (message.type === 'hello') {
      if (message.deviceId !== deviceId || message.agentVersion !== '0.2.0') return ws.close(1008, 'Device identity mismatch');
      return;
    }
    if (message.type === 'heartbeat') return;
    if (message.type === 'phone_status') { updatePhone(message); return; }
    settle(message);
  }

  server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname !== '/api/phone-agent/ws') return;
    const supplied = (request.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!safeEqual(supplied, token)) {
      console.warn('Rejected unauthenticated phone agent WebSocket request.');
      socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }
    sockets.handleUpgrade(request, socket, head, ws => sockets.emit('connection', ws));
  });

  sockets.on('connection', ws => {
    if (state.socket && state.socket !== ws) state.socket.close(4001, 'Replaced by a newer agent connection');
    state.socket = ws;
    state.lastSeenAt = new Date().toISOString();
    state.phone = { ...state.phone, state: 'unknown', reason: 'Checking phone over ADB.' };
    console.info(`Phone agent connected (${deviceId}).`);
    ws.on('message', raw => {
      let message;
      try { message = JSON.parse(raw.toString()); } catch { ws.close(1008, 'Invalid JSON'); return; }
      handleMessage(ws, message);
    });
    ws.on('error', error => console.warn(`Phone agent socket error: ${error.message}`));
    ws.on('close', () => {
      if (state.socket !== ws) return;
      state.socket = null;
      failAll();
      console.info(`Phone agent disconnected (${deviceId}).`);
    });
  });

  async function actionRoute(request, response) {
    let body = '';
    for await (const chunk of request) {
      body += chunk;
      if (Buffer.byteLength(body) > 2048) return json(response, 413, { error: { code: 'BODY_TOO_LARGE', message: 'Action request is too large.' } });
    }
    let input;
    try { input = JSON.parse(body); } catch { return json(response, 400, { error: { code: 'INVALID_JSON', message: 'Invalid request body.' } }); }
    if (typeof input?.action !== 'string' || !validAction(input.action, input.params || {})) return json(response, 400, { error: { code: 'INVALID_ACTION', message: 'Action or parameters are not allowed.' } });
    try {
      const result = await performAction(input.action, input.params || {});
      return json(response, result.status === 'completed' ? 200 : 502, result);
    } catch (error) {
      const code = error.code || 'PHONE_ACTION_FAILED';
      audit(input.action, 'failed', error.message);
      return json(response, code === 'RATE_LIMITED' ? 429 : code === 'BUSY' ? 409 : code === 'AGENT_OFFLINE' || code.startsWith('PHONE_') ? 503 : 502, { error: { code, message: error.message } });
    }
  }

  async function screenshotRoute(response) {
    if (!online()) return json(response, 503, { error: { code: 'AGENT_OFFLINE', message: 'Laptop agent is offline.' } });
    if (state.phone.state !== 'connected') return json(response, 503, { error: { code: state.phone.state === 'unauthorized' ? 'PHONE_UNAUTHORIZED' : 'PHONE_OFFLINE', message: state.phone.reason || 'Phone is not reachable over ADB.' } });
    if (state.busy) return json(response, 409, { error: { code: 'BUSY', message: 'Another phone operation is running.' } });
    if (!rateAllowed()) return json(response, 429, { error: { code: 'RATE_LIMITED', message: 'Phone action rate limit reached. Wait one minute and retry.' } });
    state.busy = true;
    const commandId = randomUUID();
    const pending = { response, expectedBytes: null, receivedBytes: 0, nextSeq: 0 };
    try {
      const resultPromise = new Promise((resolve, reject) => {
        const timer = setTimeout(() => { state.pending.delete(commandId); reject(Object.assign(new Error('Screenshot timed out.'), { code: 'SCREENSHOT_TIMEOUT' })); }, 20000);
        state.pending.set(commandId, {
          resolve: value => { clearTimeout(timer); resolve(value); },
          reject: error => { clearTimeout(timer); reject(error); },
          predicate: message => {
            if (message.type === 'screenshot_start') {
              if (!Number.isInteger(message.byteLength) || message.byteLength < 1 || message.byteLength > MAX_SCREENSHOT_BYTES) throw Object.assign(new Error('Screenshot exceeds the size limit.'), { code: 'SCREENSHOT_TOO_LARGE' });
              pending.expectedBytes = message.byteLength;
              response.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store, max-age=0', 'X-Content-Type-Options': 'nosniff' });
              return false;
            }
            if (message.type === 'screenshot_chunk') {
              if (!Number.isInteger(message.seq) || message.seq !== pending.nextSeq || typeof message.data !== 'string') throw Object.assign(new Error('Invalid screenshot chunk.'), { code: 'SCREENSHOT_INVALID' });
              const bytes = Buffer.from(message.data, 'base64');
              pending.receivedBytes += bytes.length;
              if (pending.receivedBytes > MAX_SCREENSHOT_BYTES || pending.receivedBytes > pending.expectedBytes) throw Object.assign(new Error('Screenshot data exceeds the declared size.'), { code: 'SCREENSHOT_INVALID' });
              pending.nextSeq += 1;
              response.write(bytes, () => { if (state.socket === wsRef) wsRef.send(JSON.stringify({ type: 'screenshot_ack', commandId, seq: message.seq })); });
              return false;
            }
            if (message.type === 'screenshot_end') {
              if (pending.expectedBytes == null || pending.receivedBytes !== pending.expectedBytes) throw Object.assign(new Error('Screenshot was incomplete.'), { code: 'SCREENSHOT_INCOMPLETE' });
              response.end();
              return true;
            }
            if (message.type === 'command_result' && message.status === 'failed') throw Object.assign(new Error(message.error?.message || 'Screenshot failed.'), { code: message.error?.code || 'SCREENSHOT_FAILED' });
            return false;
          },
        });
      });
      const wsRef = state.socket;
      const expiresAt = new Date(Date.now() + 15000).toISOString();
      send({ type: 'command', commandId, action: 'screenshot', params: {}, issuedAt: new Date().toISOString(), expiresAt });
      await resultPromise;
      audit('screenshot', 'completed', 'Temporary image streamed to dashboard.');
    } catch (error) {
      state.pending.delete(commandId);
      if (!response.headersSent) json(response, error.code === 'AGENT_OFFLINE' ? 503 : 502, { error: { code: error.code || 'SCREENSHOT_FAILED', message: error.message } });
      else response.destroy(error);
      audit('screenshot', 'failed', error.message);
    } finally { state.busy = false; }
  }

  async function fileUploadRoute(request, response) {
    const length = Number(request.headers['content-length'] || 0);
    if (length > MAX_UPLOAD_REQUEST_BYTES) return json(response, 413, { error: { code: 'FILE_TOO_LARGE', message: `Choose one audio file up to ${Math.round(MAX_FILE_BYTES / 1024 / 1024)} MB.` } });
    if (!online()) return json(response, 503, { error: { code: 'AGENT_OFFLINE', message: 'Laptop agent is offline.' } });
    if (state.phone.state !== 'connected') return json(response, 503, { error: { code: state.phone.state === 'unauthorized' ? 'PHONE_UNAUTHORIZED' : 'PHONE_OFFLINE', message: state.phone.reason || 'Phone is not reachable over ADB.' } });
    if (state.busy) return json(response, 409, { error: { code: 'BUSY', message: 'Another phone operation is running.' } });
    if (!rateAllowed()) return json(response, 429, { error: { code: 'RATE_LIMITED', message: 'Phone action rate limit reached. Wait one minute and retry.' } });
    state.busy = true;
    let result;
    let parseError;
    let task;
    try {
      const parser = Busboy({ headers: request.headers, limits: { files: 1, fields: 0, fileSize: MAX_FILE_BYTES } });
      const completed = new Promise(resolve => {
        parser.on('file', (field, stream, info) => {
          if (field !== 'file' || task) { parseError = 'Upload must contain exactly one audio file.'; stream.resume(); return; }
          const fileName = cleanName(info.filename);
          if (!fileName) { parseError = 'Use an audio file with a safe filename and one of: mp3, m4a, wav, flac, ogg, opus.'; stream.resume(); return; }
          const commandId = randomUUID();
          state.commandIds.set(commandId, Date.now() + 60000);
          audit('send_audio_file', 'sending');
          task = (async () => {
            let seq = 0;
            let byteLength = 0;
            const ready = waitFor(commandId, message => message.type === 'file_ready' || (message.type === 'command_result' && message.status === 'failed'), 10000, 'Phone agent did not start the file transfer.');
            send({ type: 'file_start', commandId, fileName, maxBytes: MAX_FILE_BYTES, expiresAt: new Date(Date.now() + 15000).toISOString() });
            const readyMessage = await ready;
            if (readyMessage.type !== 'file_ready') throw Object.assign(new Error(readyMessage.error?.message || 'Phone agent rejected the file.'), { code: readyMessage.error?.code || 'FILE_START_FAILED' });
            for await (const chunk of stream) {
              byteLength += chunk.length;
              if (byteLength > MAX_FILE_BYTES) throw Object.assign(new Error('Audio file is over the 25 MB limit.'), { code: 'FILE_TOO_LARGE' });
              const ack = waitFor(commandId, message => message.type === 'file_ack' && message.seq === seq, 15000, 'File transfer stalled.');
              send({ type: 'file_chunk', commandId, seq, data: chunk.toString('base64') });
              await ack;
              seq += 1;
            }
            if (stream.truncated) throw Object.assign(new Error('Audio file was cut off at the upload limit.'), { code: 'FILE_TOO_LARGE' });
            if (byteLength === 0) throw Object.assign(new Error('The selected file is empty.'), { code: 'EMPTY_FILE' });
            const finish = waitFor(commandId, message => message.type === 'file_result', 30000, 'Phone did not finish writing the file.');
            send({ type: 'file_end', commandId, byteLength });
            const message = await finish;
            const fileResult = { fileName, byteLength, status: message.status, result: message.result || null, error: message.error || null };
            audit('send_audio_file', message.status, message.status === 'completed' ? 'Audio file verified in Music folder.' : message.error?.message || 'File transfer failed.');
            return fileResult;
          })();
          task.catch(error => { parseError = error.message; });
        });
        parser.on('filesLimit', () => { parseError = 'Send one file per request.'; });
        parser.on('error', error => { parseError = error.message; });
        parser.on('close', resolve);
      });
      request.pipe(parser);
      await completed;
      if (task) result = await task;
      if (parseError) return json(response, parseError.includes('25 MB') || parseError.includes('cut off') ? 413 : 400, { error: { code: 'UPLOAD_INVALID', message: parseError } });
      if (!result) return json(response, 400, { error: { code: 'NO_FILE', message: 'Choose one audio file to send.' } });
      return json(response, result.status === 'completed' ? 200 : 502, result);
    } catch (error) {
      if (task) { try { await task; } catch { /* Keep the original failure. */ } }
      audit('send_audio_file', 'failed', error.message);
      return json(response, error.code === 'AGENT_OFFLINE' ? 503 : error.code === 'FILE_TOO_LARGE' ? 413 : 502, { error: { code: error.code || 'FILE_TRANSFER_FAILED', message: error.message } });
    } finally { state.busy = false; }
  }

  async function handle(request, response, url) {
    if (url.pathname === '/api/phone/status' && request.method === 'GET') return json(response, 200, status());
    if (url.pathname === '/api/phone/actions' && request.method === 'POST') return actionRoute(request, response);
    if (url.pathname === '/api/phone/screenshot' && request.method === 'POST') return screenshotRoute(response);
    if (url.pathname === '/api/phone/files' && request.method === 'POST') return fileUploadRoute(request, response);
    return false;
  }

  return { handle };
}
