const channelHandle = 'Top3_Horror';
const commentsTtlMs = 5 * 60 * 1000;
const failedRetryMs = 60 * 1000;
const commentsCache = { uploadsId: null, total: null, fetchedAt: null, expiresAt: 0, pending: null };

async function youtubeGet(path, params, apiKey, request) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${path}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  url.searchParams.set('key', apiKey);
  const response = await request(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`YouTube ${path} returned ${response.status}`);
  return response.json();
}

async function loadPublicComments(uploadsId, apiKey, request) {
  const videoIds = [];
  let pageToken;
  do {
    const page = await youtubeGet('playlistItems', {
      part: 'contentDetails', playlistId: uploadsId, maxResults: '50',
      ...(pageToken ? { pageToken } : {}),
    }, apiKey, request);
    for (const item of page.items || []) {
      if (item.contentDetails?.videoId) videoIds.push(item.contentDetails.videoId);
    }
    pageToken = page.nextPageToken;
  } while (pageToken);

  let total = 0;
  for (let start = 0; start < videoIds.length; start += 50) {
    const batch = await youtubeGet('videos', {
      part: 'statistics', id: videoIds.slice(start, start + 50).join(','),
    }, apiKey, request);
    for (const item of batch.items || []) {
      const count = item.statistics?.commentCount;
      if (count == null) continue;
      const value = Number(count);
      if (!Number.isSafeInteger(value) || value < 0 || !Number.isSafeInteger(total + value)) {
        throw new Error('YouTube comment count is invalid');
      }
      total += value;
    }
  }
  return total;
}

async function getPublicComments(uploadsId, apiKey, request) {
  if (commentsCache.uploadsId === uploadsId && Date.now() < commentsCache.expiresAt) {
    return { total: commentsCache.total, fetchedAt: commentsCache.fetchedAt };
  }
  if (commentsCache.uploadsId === uploadsId && commentsCache.pending) return commentsCache.pending;
  const previous = commentsCache.uploadsId === uploadsId
    ? { total: commentsCache.total, fetchedAt: commentsCache.fetchedAt }
    : { total: null, fetchedAt: null };
  commentsCache.uploadsId = uploadsId;
  commentsCache.pending = loadPublicComments(uploadsId, apiKey, request)
    .then(total => {
      commentsCache.total = total;
      commentsCache.fetchedAt = new Date().toISOString();
      commentsCache.expiresAt = Date.now() + commentsTtlMs;
      return { total, fetchedAt: commentsCache.fetchedAt };
    })
    .catch(error => {
      console.error('YouTube comments unavailable', error);
      commentsCache.total = previous.total;
      commentsCache.fetchedAt = previous.fetchedAt;
      commentsCache.expiresAt = Date.now() + failedRetryMs;
      return previous;
    })
    .finally(() => { commentsCache.pending = null; });
  return commentsCache.pending;
}

export async function getYoutubeSummary({ apiKey = process.env.YOUTUBE_API_KEY, request = fetch } = {}) {
  if (!apiKey) throw new Error('YOUTUBE_API_KEY is not configured');
  const channel = (await youtubeGet('channels', {
    part: 'statistics,contentDetails', forHandle: channelHandle,
  }, apiKey, request)).items?.[0];
  const statistics = channel?.statistics;
  const totalViews = statistics?.viewCount == null ? null : Number(statistics.viewCount);
  const subscribers = statistics?.subscriberCount == null ? null : Number(statistics.subscriberCount);
  if (!statistics || !Number.isSafeInteger(totalViews) || (subscribers !== null && !Number.isSafeInteger(subscribers))) {
    throw new Error('YouTube channel statistics are unavailable');
  }
  const uploadsId = channel.contentDetails?.relatedPlaylists?.uploads;
  const comments = uploadsId
    ? await getPublicComments(uploadsId, apiKey, request)
    : { total: null, fetchedAt: null };
  return {
    subscribers,
    totalViews,
    totalComments: comments.total,
    commentsFetchedAt: comments.fetchedAt,
    subscriberCountRounded: subscribers !== null && subscribers >= 1000,
    fetchedAt: new Date().toISOString(),
  };
}
