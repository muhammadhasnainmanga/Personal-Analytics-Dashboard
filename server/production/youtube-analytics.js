import { getYoutubeSummary as getPublicSummary } from './youtube.js';
import { getGoogleAccessToken, getYoutubeIntegration } from './youtube-oauth.js';

const analyticsTtlMs = 15 * 60 * 1000;
let reportCache = { channelId: null, through: null, value: null, expiresAt: 0, pending: null };

async function apiErrorDetail(response) {
  try {
    const body = await response.json();
    const detail = body.error?.message || body.error?.errors?.[0]?.reason || body.error_description || body.error || '';
    return String(detail).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 220);
  } catch { return ''; }
}

function apiError(label, response, detail) {
  return new Error(`${label} returned ${response.status}${detail ? `: ${detail}` : ''}`);
}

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
      ids: 'channel==MINE', startDate: '2005-01-01', endDate: through, metrics: 'views,comments,estimatedMinutesWatched',
    })) reportUrl.searchParams.set(key, value);
    const response = await request(reportUrl, {
      headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw apiError('YouTube Analytics', response, await apiErrorDetail(response));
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
    const value = { totalViews: read('views'), totalComments: read('comments'), lifetimeWatchHours: read('estimatedMinutesWatched') / 60 };
    reportCache.value = value;
    reportCache.expiresAt = Date.now() + analyticsTtlMs;
    return { ...value, through };
  })().finally(() => { if (reportCache.pending === pending) reportCache.pending = null; });
  reportCache = { channelId, through, value: null, expiresAt: 0, pending };
  return pending;
}

let videosCache = { channelId: null, value: null, expiresAt: 0, pending: null };
async function youtubeJson(url, accessToken, request) {
  const response = await request(url, { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw apiError('YouTube video report', response, await apiErrorDetail(response));
  return response.json();
}
export async function getYoutubeVideos(accessToken, channelId, request = fetch) {
  if (videosCache.channelId === channelId && videosCache.value && Date.now() < videosCache.expiresAt) return videosCache.value;
  if (videosCache.channelId === channelId && videosCache.pending) return videosCache.pending;
  const pending = (async () => {
    const channelUrl = new URL('https://www.googleapis.com/youtube/v3/channels');
    channelUrl.searchParams.set('part', 'contentDetails'); channelUrl.searchParams.set('id', channelId);
    const channel = await youtubeJson(channelUrl, accessToken, request);
    const uploadsId = channel.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (!uploadsId) throw new Error('Uploads playlist unavailable');
    const ids = [];
    let pageToken = '';
    do {
      const url = new URL('https://www.googleapis.com/youtube/v3/playlistItems');
      url.searchParams.set('part', 'contentDetails'); url.searchParams.set('playlistId', uploadsId); url.searchParams.set('maxResults', '50');
      if (pageToken) url.searchParams.set('pageToken', pageToken);
      const page = await youtubeJson(url, accessToken, request);
      ids.push(...(page.items || []).map(item => item.contentDetails?.videoId).filter(Boolean));
      pageToken = page.nextPageToken || '';
    } while (pageToken);
    const details = new Map();
    for (let i = 0; i < ids.length; i += 50) {
      const url = new URL('https://www.googleapis.com/youtube/v3/videos');
      url.searchParams.set('part', 'snippet,statistics,contentDetails'); url.searchParams.set('id', ids.slice(i, i + 50).join(','));
      for (const video of (await youtubeJson(url, accessToken, request)).items || []) details.set(video.id, video);
    }
    const metrics = new Map();
    for (let i = 0; i < ids.length; i += 200) {
      const url = new URL('https://youtubeanalytics.googleapis.com/v2/reports');
      for (const [key, value] of Object.entries({ ids: 'channel==MINE', startDate: '2005-01-01', endDate: processedThrough(), dimensions: 'video', filters: `video==${ids.slice(i, i + 200).join(',')}`, metrics: 'views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,likes,comments,subscribersGained', maxResults: '200' })) url.searchParams.set(key, value);
      const report = await youtubeJson(url, accessToken, request);
      const headers = (report.columnHeaders || []).map(col => col.name);
      for (const row of report.rows || []) metrics.set(row[headers.indexOf('video')], Object.fromEntries(headers.map((h, n) => [h, row[n]])));
    }
    return ids.map(id => {
      const video = details.get(id); const m = metrics.get(id) || {};
      const duration = video?.contentDetails?.duration || '';
      const parts = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
      const durationSeconds = parts ? Number(parts[1] || 0) * 3600 + Number(parts[2] || 0) * 60 + Number(parts[3] || 0) : 0;
      return video && { id, title: video.snippet?.title || 'Untitled video', thumbnail: video.snippet?.thumbnails?.medium?.url || video.snippet?.thumbnails?.default?.url || '', publishedAt: video.snippet?.publishedAt, durationSeconds, views: Number(m.views ?? video.statistics?.viewCount ?? 0), watchHours: Number(m.estimatedMinutesWatched ?? 0) / 60, averageViewDuration: Number(m.averageViewDuration ?? 0), averageViewPercentage: Number(m.averageViewPercentage ?? 0), likes: Number(m.likes ?? video.statistics?.likeCount ?? 0), comments: Number(m.comments ?? video.statistics?.commentCount ?? 0), subscribersGained: Number(m.subscribersGained ?? 0) };
    }).filter(Boolean);
  })().finally(() => { if (videosCache.pending === pending) videosCache.pending = null; });
  videosCache = { channelId, value: null, expiresAt: 0, pending };
  const value = await pending;
  videosCache = { channelId, value, expiresAt: Date.now() + analyticsTtlMs, pending: null };
  return value;
}

async function currentSubscribers(accessToken, channelId, request) {
  const url = new URL('https://www.googleapis.com/youtube/v3/channels');
  url.searchParams.set('part', 'statistics');
  url.searchParams.set('id', channelId);
  const response = await request(url, {
    headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw apiError('YouTube channel statistics', response, await apiErrorDetail(response));
  const count = (await response.json()).items?.[0]?.statistics?.subscriberCount;
  if (count == null) return null;
  const subscribers = Number(count);
  if (!Number.isSafeInteger(subscribers) || subscribers < 0) throw new Error('YouTube subscriber count is invalid');
  return subscribers;
}

export async function getYoutubeDashboardSummary(db, provider = 'youtube', request = fetch) {
  let integration;
  try { integration = await getYoutubeIntegration(db, provider); }
  catch (error) {
    console.error('YouTube integration lookup failed', error);
    return provider === 'youtube' ? publicFallback('setup_required', request) : { analyticsConnected: false, analyticsStatus: 'setup_required', source: 'none' };
  }
  if (!integration) return provider === 'youtube' ? publicFallback('connect_required', request) : { analyticsConnected: false, analyticsStatus: 'connect_required', source: 'none' };
  try {
    const accessToken = await getGoogleAccessToken(integration, request);
    const [analytics, subscribers] = await Promise.all([
      getYoutubeAnalyticsMetrics(accessToken, integration.channelId, request),
      currentSubscribers(accessToken, integration.channelId, request),
    ]);
    let videos = [];
    let videosUnavailable = false;
    let videosError = '';
    try { videos = await getYoutubeVideos(accessToken, integration.channelId, request); }
    catch (error) { console.error('YouTube video analytics unavailable', error); videosUnavailable = true; videosError = error instanceof Error ? error.message : 'Unknown video analytics error'; }
    return {
      subscribers, totalViews: analytics.totalViews, totalComments: analytics.totalComments, lifetimeWatchHours: analytics.lifetimeWatchHours, videos, videosUnavailable, videosError,
      analyticsThrough: analytics.through, analyticsConnected: true, analyticsStatus: 'connected',
      source: 'analytics', subscriberCountRounded: subscribers !== null && subscribers >= 1000,
      fetchedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('YouTube Analytics unavailable', error);
    const status = /Google token exchange returned (400|401)/.test(error.message) ? 'reconnect_required' : 'unavailable';
    const analyticsError = error instanceof Error ? error.message : 'Unknown YouTube Analytics error';
    if (provider !== 'youtube') return { analyticsConnected: false, analyticsStatus: status, analyticsError, source: 'none', videos: [], videosUnavailable: false };
    const fallback = await publicFallback(status, request);
    return { ...fallback, analyticsConnected: status === 'unavailable', analyticsError };
  }
}
