import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { integrations } from './model.js';

const channels = { youtube: { handle: 'Top3_Horror', title: 'Top3 Horror' }, youtube2: { handle: 'IslamicAudios23', title: 'Islamic Audios 23' } };
const scope = 'https://www.googleapis.com/auth/yt-analytics.readonly https://www.googleapis.com/auth/youtube.readonly';
const expectedHandle = 'Top3_Horror';
const stateLifetimeMs = 10 * 60 * 1000;
let accessCache = { encrypted: null, token: null, expiresAt: 0, pending: null };

function config() {
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret, GOOGLE_REDIRECT_URI: redirectUri, YOUTUBE_TOKEN_KEY: encodedKey } = process.env;
  const key = encodedKey ? Buffer.from(encodedKey, 'base64') : null;
  if (!clientId || !clientSecret || !redirectUri || key?.length !== 32) throw new Error('YouTube OAuth settings are incomplete');
  const redirect = new URL(redirectUri);
  if (redirect.protocol !== 'https:' || redirect.pathname !== '/auth/google/callback') throw new Error('Google redirect URI is invalid');
  return { clientId, clientSecret, redirectUri, key };
}

function signState(value, key) {
  return createHmac('sha256', key).update('youtube-oauth-state:').update(value).digest('base64url');
}

function verifyState(state, key) {
  const [value, signature, extra] = state.split('.');
  if (!value || !signature || extra) return false;
  const supplied = Buffer.from(signature, 'base64url');
  const expected = Buffer.from(signState(value, key), 'base64url');
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return false;
  try {
    const data = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
    const age = Date.now() - data.time;
    return Number.isSafeInteger(data.time) && typeof data.nonce === 'string' && age >= 0 && age <= stateLifetimeMs;
  } catch { return false; }
}

function encryptToken(token, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
}

function decryptToken(value, key) {
  const data = Buffer.from(value, 'base64url');
  if (data.length < 29) throw new Error('Stored YouTube token is invalid');
  const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12));
  decipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8');
}

async function googleToken(body, request = fetch) {
  const response = await request('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body), signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    let detail = '';
    try {
      const result = await response.json();
      detail = result.error_description || result.error?.message || result.error || '';
    } catch { /* Keep the HTTP status when Google does not return JSON. */ }
    throw new Error(`Google token exchange returned ${response.status}${detail ? `: ${String(detail).slice(0, 180)}` : ''}`);
  }
  return response.json();
}

async function googleChannel(params, accessToken, request = fetch) {
  const url = new URL('https://www.googleapis.com/youtube/v3/channels');
  url.searchParams.set('part', 'id');
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const response = await request(url, { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000) });
  if (!response.ok) {
    let detail = '';
    try {
      const result = await response.json();
      detail = result.error?.message || result.error?.errors?.[0]?.reason || '';
    } catch { /* Keep the HTTP status when YouTube does not return JSON. */ }
    throw new Error(`YouTube channel check returned ${response.status}${detail ? `: ${String(detail).slice(0, 180)}` : ''}`);
  }
  return (await response.json()).items || [];
}

export async function getYoutubeIntegration(db, provider = 'youtube') {
  const [row] = await db.select().from(integrations).where(eq(integrations.provider, provider)).limit(1);
  return row || null;
}

export async function startGoogleOAuth(db, provider = 'youtube') {
  if (!channels[provider]) throw new Error('Unknown YouTube channel');
  const { clientId, redirectUri, key } = config();
  await db.select({ provider: integrations.provider }).from(integrations).limit(1);
  const value = Buffer.from(JSON.stringify({ time: Date.now(), nonce: randomBytes(16).toString('hex'), provider })).toString('base64url');
  const state = `${value}.${signState(value, key)}`;
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  for (const [name, value] of Object.entries({
    client_id: clientId, redirect_uri: redirectUri, response_type: 'code', scope,
    access_type: 'offline', prompt: 'consent select_account', state,
  })) url.searchParams.set(name, value);
  return url.href;
}

export async function finishGoogleOAuth(db, code, state, request = fetch) {
  const { clientId, clientSecret, redirectUri, key } = config();
  if (typeof state !== 'string' || !verifyState(state, key) || typeof code !== 'string' || code.length > 2048) {
    throw new Error('Google authorization state is invalid or expired');
  }
  const stateData = JSON.parse(Buffer.from(state.split('.')[0], 'base64url').toString('utf8'));
  const provider = stateData.provider;
  if (!channels[provider]) throw new Error('OAuth state has an unknown channel');
  const token = await googleToken({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: 'authorization_code' }, request);
  if (!token.access_token || !token.refresh_token) throw new Error('Google did not return offline access');
  const granted = new Set(String(token.scope || '').split(' '));
  if (!scope.split(' ').every(item => granted.has(item))) throw new Error('Required YouTube read-only access was not granted');
  const [owned, target] = await Promise.all([
    googleChannel({ mine: 'true' }, token.access_token, request),
    googleChannel({ forHandle: channels[provider].handle }, token.access_token, request),
  ]);
  const channelId = target[0]?.id;
  if (!channelId || !owned.some(item => item.id === channelId)) throw new Error(`The selected Google account does not own ${channels[provider].title}`);
  const now = new Date();
  const refreshTokenEncrypted = encryptToken(token.refresh_token, key);
  await db.insert(integrations).values({
    provider, refreshTokenEncrypted, channelId, connectedAt: now,
  }).onConflictDoUpdate({
    target: integrations.provider,
    set: { refreshTokenEncrypted, channelId, connectedAt: now },
  });
  accessCache = { encrypted: null, token: null, expiresAt: 0, pending: null };
  return provider;
}

export async function getGoogleAccessToken(integration, request = fetch) {
  const { clientId, clientSecret, key } = config();
  if (accessCache.encrypted === integration.refreshTokenEncrypted && accessCache.token && Date.now() < accessCache.expiresAt) return accessCache.token;
  if (accessCache.encrypted === integration.refreshTokenEncrypted && accessCache.pending) return accessCache.pending;
  const encrypted = integration.refreshTokenEncrypted;
  const pending = googleToken({
    client_id: clientId, client_secret: clientSecret,
    refresh_token: decryptToken(encrypted, key), grant_type: 'refresh_token',
  }, request).then(result => {
    if (!result.access_token) throw new Error('Google access token is unavailable');
    accessCache.token = result.access_token;
    accessCache.expiresAt = Date.now() + Math.max(0, Number(result.expires_in || 3600) - 120) * 1000;
    return result.access_token;
  }).finally(() => { if (accessCache.pending === pending) accessCache.pending = null; });
  accessCache = { encrypted, token: null, expiresAt: 0, pending };
  return pending;
}
