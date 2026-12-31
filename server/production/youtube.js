const channelHandle = 'Top3_Horror';

export async function getYoutubeSummary({ apiKey = process.env.YOUTUBE_API_KEY, request = fetch } = {}) {
  if (!apiKey) throw new Error('YOUTUBE_API_KEY is not configured');
  const url = new URL('https://www.googleapis.com/youtube/v3/channels');
  url.searchParams.set('part', 'statistics');
  url.searchParams.set('forHandle', channelHandle);
  url.searchParams.set('key', apiKey);

  const response = await request(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`YouTube API returned ${response.status}`);
  const statistics = (await response.json()).items?.[0]?.statistics;
  const totalViews = statistics?.viewCount == null ? null : Number(statistics.viewCount);
  const subscribers = statistics?.subscriberCount == null ? null : Number(statistics.subscriberCount);
  if (!statistics || !Number.isSafeInteger(totalViews) || (subscribers !== null && !Number.isSafeInteger(subscribers))) {
    throw new Error('YouTube channel statistics are unavailable');
  }
  return {
    subscribers,
    totalViews,
    subscriberCountRounded: subscribers !== null && subscribers >= 1000,
    fetchedAt: new Date().toISOString(),
  };
}
