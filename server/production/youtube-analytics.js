import { getYoutubeSummary as getPublicSummary } from './youtube.js';
import { getGoogleAccessToken, getYoutubeIntegration } from './youtube-oauth.js';

const analyticsTtlMs = 15 * 60 * 1000;
let reportCache = { channelId: null, through: null, value: null, expiresAt: 0, pending: null };

function processedThrough() {
  return new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10);
}

async function publicFallback(status, request) {
  try {
    const publicStats = await getPublicSummary({ request });
    return { ...publicStats, analyticsConnected: false, analyticsStatus: status, source: 'public' };
  } catch {
    return {
      subscribers: null, totalViews: null, totalComments: null,
      subscriberCountRounded: false, analyticsConnected: false,
      analyticsStatus: status, source: 'none', fetchedAt: new Date().toISOString(),
    };
  }
}

export async function getYoutubeAnalyticsMetrics(accessToken, channelId, request = fetch) {
  const through = processedThrough();
  if (reportCache.channelId === channelId && reportCache.through === through && reportCache.value && Date.now() < reportCache.expiresAt) {
    return { ...reportCache.value, through };
  }
  if (reportCache.channelId === channelId && reportCache.through === through && reportCache.pending) return reportCache.pending;
  const pending = (async () => {
    const reportUrl = new URL('https://youtubeanalytics.googleapis.com/v2/reports');
    for (const [key, value] of Object.entries({
      ids: 'channel==MINE', startDate: '2005-01-01', endDate: through, metrics: 'views,comments',
    })) reportUrl.searchParams.set(key, value);
    const response = await request(reportUrl, {
      headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`YouTube Analytics returned ${response.status}`);
    const report = await response.json();
    const headers = (report.columnHeaders || []).map(column => column.name);
    const row = report.rows?.[0] || [];
    const read = name => {
      const index = headers.indexOf(name);
      if (index < 0) throw new Error(`YouTube Analytics omitted ${name}`);
      const value = Number(row[index] ?? 0);
      if (!Number.isSafeInteger(value) || value < 0) throw new Error(`YouTube Analytics ${name} is invalid`);
      return value;
    };
    const value = { totalViews: read('views'), totalComments: read('comments') };
    reportCache.value = value;
    reportCache.expiresAt = Date.now() + analyticsTtlMs;
    return { ...value, through };
  })().finally(() => { if (reportCache.pending === pending) reportCache.pending = null; });
  reportCache = { channelId, through, value: null, expiresAt: 0, pending };
  return pending;
}

async function currentSubscribers(accessToken, channelId, request) {
  const url = new URL('https://www.googleapis.com/youtube/v3/channels');
  url.searchParams.set('part', 'statistics');
  url.searchParams.set('id', channelId);
  const response = await request(url, {
    headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`YouTube channel statistics returned ${response.status}`);
  const count = (await response.json()).items?.[0]?.statistics?.subscriberCount;
  if (count == null) return null;
  const subscribers = Number(count);
  if (!Number.isSafeInteger(subscribers) || subscribers < 0) throw new Error('YouTube subscriber count is invalid');
  return subscribers;
}

export async function getYoutubeDashboardSummary(db, request = fetch) {
  let integration;
  try { integration = await getYoutubeIntegration(db); }
  catch (error) {
    console.error('YouTube integration lookup failed', error);
    return publicFallback('setup_required', request);
  }
  if (!integration) return publicFallback('connect_required', request);
  try {
    const accessToken = await getGoogleAccessToken(integration, request);
    const [analytics, subscribers] = await Promise.all([
      getYoutubeAnalyticsMetrics(accessToken, integration.channelId, request),
      currentSubscribers(accessToken, integration.channelId, request),
    ]);
    return {
      subscribers, totalViews: analytics.totalViews, totalComments: analytics.totalComments,
      analyticsThrough: analytics.through, analyticsConnected: true, analyticsStatus: 'connected',
      source: 'analytics', subscriberCountRounded: subscribers !== null && subscribers >= 1000,
      fetchedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('YouTube Analytics unavailable', error);
    const status = /Google token exchange returned (400|401)/.test(error.message) ? 'reconnect_required' : 'unavailable';
    const fallback = await publicFallback(status, request);
    return { ...fallback, analyticsConnected: status === 'unavailable' };
  }
}
