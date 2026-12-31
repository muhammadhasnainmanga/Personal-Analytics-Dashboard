import test from 'node:test';
import assert from 'node:assert/strict';
import { getYoutubeAnalyticsMetrics } from './youtube-analytics.js';
import { startGoogleOAuth, finishGoogleOAuth } from './youtube-oauth.js';

test('reads lifetime views and comments from the Analytics report', async () => {
  const calls = [];
  const request = async (url, options) => {
    calls.push({ url: new URL(url), options });
    return Response.json({ columnHeaders: [{ name: 'views' }, { name: 'comments' }], rows: [[1234, 56]] });
  };
  const first = await getYoutubeAnalyticsMetrics('access-token', 'UC_test', request);
  const second = await getYoutubeAnalyticsMetrics('access-token', 'UC_test', request);
  assert.equal(first.totalViews, 1234);
  assert.equal(first.totalComments, 56);
  assert.match(first.through, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(second, first);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url.searchParams.get('ids'), 'channel==MINE');
  assert.equal(calls[0].url.searchParams.get('metrics'), 'views,comments');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer access-token');
});

test('OAuth requires the channel owner and stores only an encrypted refresh token', async () => {
  const previous = Object.fromEntries(['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REDIRECT_URI', 'YOUTUBE_TOKEN_KEY'].map(key => [key, process.env[key]]));
  Object.assign(process.env, {
    GOOGLE_CLIENT_ID: 'test-client', GOOGLE_CLIENT_SECRET: 'test-secret',
    GOOGLE_REDIRECT_URI: 'https://tracker.example/auth/google/callback',
    YOUTUBE_TOKEN_KEY: Buffer.alloc(32, 7).toString('base64'),
  });
  const stored = [];
  const db = {
    select: () => ({ from: () => ({ limit: async () => [] }) }),
    insert: () => ({ values: value => ({ onConflictDoUpdate: async () => { stored.push(value); } }) }),
  };
  const request = async (url) => {
    const parsed = new URL(url);
    if (parsed.hostname === 'oauth2.googleapis.com') return Response.json({ access_token: 'test-access', refresh_token: 'private-refresh', scope: 'https://www.googleapis.com/auth/yt-analytics.readonly https://www.googleapis.com/auth/youtube.readonly' });
    if (parsed.searchParams.has('mine')) return Response.json({ items: [{ id: 'UC_owner' }] });
    if (parsed.searchParams.has('forHandle')) return Response.json({ items: [{ id: 'UC_owner' }] });
    throw new Error('Unexpected request');
  };
  try {
    const authUrl = new URL(await startGoogleOAuth(db));
    assert.equal(authUrl.hostname, 'accounts.google.com');
    assert.equal(authUrl.searchParams.get('access_type'), 'offline');
    const state = authUrl.searchParams.get('state');
    await assert.rejects(finishGoogleOAuth(db, 'code', `${state}wrong`, request), /state/);
    assert.equal(stored.length, 0);
    assert.equal(await finishGoogleOAuth(db, 'code', state, request), 'UC_owner');
    assert.equal(stored.length, 1);
    assert.equal(stored[0].channelId, 'UC_owner');
    assert.ok(!JSON.stringify(stored[0]).includes('private-refresh'));
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
