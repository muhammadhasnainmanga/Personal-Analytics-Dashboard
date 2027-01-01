import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile as execFileCallback } from 'node:child_process';
import { promisify } from 'node:util';
import WebSocket from 'ws';

const execFile = promisify(execFileCallback);
const agentDirectory = path.dirname(fileURLToPath(import.meta.url));
process.loadEnvFile?.(path.join(agentDirectory, '.env'));

const azureUrl = process.env.AZURE_AGENT_WS_URL;
const deviceId = process.env.AGENT_DEVICE_ID || 'hasnain-laptop';
const deviceToken = process.env.AGENT_DEVICE_TOKEN;
const adbPath = process.env.ADB_PATH || 'C:\\platform-tools\\adb.exe';
const phoneEndpoint = process.env.PHONE_ADB_ENDPOINT;
const heartbeatMs = 15000;
const statusMs = 30000;
const actions = new Set(['volume_up']);
const agentVersion = '0.1.0';

if (!azureUrl || !azureUrl.startsWith('wss://')) throw new Error('AZURE_AGENT_WS_URL must be a wss:// URL');
if (!deviceToken || deviceToken.length < 40) throw new Error('AGENT_DEVICE_TOKEN is missing or too short');
if (!phoneEndpoint || !/^\d{1,3}(?:\.\d{1,3}){3}:\d{2,5}$/.test(phoneEndpoint)) throw new Error('PHONE_ADB_ENDPOINT must look like 192.168.1.178:5555');

let socket;
let reconnectTimer;
let heartbeatTimer;
let statusTimer;
let reconnectAttempt = 0;
let commandBusy = false;
let shouldStop = false;

function send(message) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

async function runAdb(args, timeout = 5000) {
  const { stdout } = await execFile(adbPath, ['-s', phoneEndpoint, ...args], { timeout, windowsHide: true, maxBuffer: 256 * 1024 });
  return stdout.trim();
}

async function readPhoneStatus() {
  try {
    const state = await runAdb(['get-state']);
    if (state !== 'device') return { state: 'offline', endpoint: phoneEndpoint, battery: null };
    const dump = await runAdb(['shell', 'dumpsys', 'battery']);
    const level = Number(dump.match(/^\s*level:\s*(\d+)/m)?.[1]);
    const status = Number(dump.match(/^\s*status:\s*(\d+)/m)?.[1]);
    const temperature = Number(dump.match(/^\s*temperature:\s*(-?\d+)/m)?.[1]);
    return {
      state: 'connected',
      endpoint: phoneEndpoint,
      battery: Number.isInteger(level) ? {
        level: Math.max(0, Math.min(100, level)),
        charging: status === 2 || status === 5,
        temperatureC: Number.isFinite(temperature) ? temperature / 10 : null,
      } : null,
    };
  } catch (error) {
    const message = String(error.stderr || error.message || '').toLowerCase();
    const state = message.includes('unauthorized') ? 'unauthorized' : 'offline';
    return { state, endpoint: phoneEndpoint, battery: null };
  }
}

async function reportPhoneStatus() {
  const phone = await readPhoneStatus();
  send({ type: 'phone_status', ...phone });
}

async function runCommand(message) {
  const now = Date.now();
  if (!message || typeof message.commandId !== 'string' || message.commandId.length > 80) return;
  if (message.type !== 'command' || !actions.has(message.action)) {
    send({ type: 'command_result', commandId: message.commandId, status: 'failed', error: { code: 'ACTION_NOT_ALLOWED', message: 'That action is not available.' } });
    return;
  }
  const expires = Date.parse(message.expiresAt);
  if (!Number.isFinite(expires) || expires <= now || expires > now + 30000) {
    send({ type: 'command_result', commandId: message.commandId, status: 'failed', error: { code: 'COMMAND_EXPIRED', message: 'Command expired before it reached the laptop.' } });
    return;
  }
  if (commandBusy) {
    send({ type: 'command_result', commandId: message.commandId, status: 'failed', error: { code: 'AGENT_BUSY', message: 'Another phone command is running.' } });
    return;
  }
  commandBusy = true;
  try {
    const phone = await readPhoneStatus();
    if (phone.state !== 'connected') throw Object.assign(new Error('Phone is not reachable over ADB.'), { code: phone.state === 'unauthorized' ? 'ADB_UNAUTHORIZED' : 'PHONE_OFFLINE' });
    if (Date.now() > expires) throw Object.assign(new Error('Command expired before it could run.'), { code: 'COMMAND_EXPIRED' });
    await runAdb(['shell', 'input', 'keyevent', '24'], 5000);
    send({ type: 'command_result', commandId: message.commandId, status: 'completed', result: { message: 'Volume increased' } });
    await reportPhoneStatus();
  } catch (error) {
    send({ type: 'command_result', commandId: message.commandId, status: 'failed', error: { code: error.code || 'PHONE_ACTION_FAILED', message: String(error.message || 'Phone action failed').slice(0, 180) } });
  } finally {
    commandBusy = false;
  }
}

function clearTimers() {
  clearInterval(heartbeatTimer);
  clearInterval(statusTimer);
  heartbeatTimer = undefined;
  statusTimer = undefined;
}

function connect() {
  if (shouldStop) return;
  socket = new WebSocket(azureUrl, {
    headers: { Authorization: `Bearer ${deviceToken}` },
    perMessageDeflate: false,
    maxPayload: 16 * 1024,
    handshakeTimeout: 10000,
  });

  socket.on('open', async () => {
    reconnectAttempt = 0;
    send({ type: 'hello', deviceId, agentVersion, supportedActions: [...actions] });
    heartbeatTimer = setInterval(() => send({ type: 'heartbeat', sentAt: new Date().toISOString() }), heartbeatMs);
    statusTimer = setInterval(() => { void reportPhoneStatus(); }, statusMs);
    await reportPhoneStatus();
    console.log(`Phone agent connected to Azure for ${deviceId}.`);
  });

  socket.on('message', raw => {
    let message;
    try { message = JSON.parse(raw.toString()); } catch { return; }
    if (message.type === 'command') void runCommand(message);
  });

  socket.on('close', (code, reason) => {
    clearTimers();
    if (shouldStop) return;
    reconnectAttempt += 1;
    const delay = Math.min(30000, 1000 * (2 ** Math.min(reconnectAttempt, 5))) + Math.floor(Math.random() * 750);
    console.warn(`Azure connection closed (${code}${reason.length ? `: ${reason}` : ''}); reconnecting in ${Math.ceil(delay / 1000)}s.`);
    reconnectTimer = setTimeout(connect, delay);
  });

  socket.on('error', error => console.warn(`Azure connection error: ${error.message}`));
}

process.on('SIGINT', () => {
  shouldStop = true;
  clearTimers();
  clearTimeout(reconnectTimer);
  socket?.close(1000, 'Agent stopped');
  console.log('Phone agent stopped.');
  process.exit(0);
});

console.log(`Starting phone agent for ${deviceId}; ADB target ${phoneEndpoint}.`);
connect();
