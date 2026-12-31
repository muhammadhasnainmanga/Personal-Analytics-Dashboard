import test from 'node:test';
import assert from 'node:assert/strict';
import { getYoutubeSummary } from './youtube.js';

test('sums comment counts across upload pages and reuses the cached total', async () => {
  const calls = [];
  const request = async url => {
    const path = url.pathname.split('/').at(-1);
    calls.push(`${path}:${url.searchParams.get('pageToken') || ''}`);
    if (path === 'channels') return Response.json({ items: [{
      statistics: { subscriberCount: '123', viewCount: '4567' },
      contentDetails: { relatedPlaylists: { uploads: 'uploads-test-1' } },
    }] });
    if (path === 'playlistItems' && !url.searchParams.has('pageToken')) {
      return Response.json({ items: [{ contentDetails: { videoId: 'one' } }], nextPageToken: 'next' });
    }
    if (path === 'playlistItems') return Response.json({ items: [{ contentDetails: { videoId: 'two' } }] });
    if (path === 'videos') {
      assert.equal(url.searchParams.get('id'), 'one,two');
      return Response.json({ items: [
        { statistics: { commentCount: '8' } },
        { statistics: { commentCount: '13' } },
      ] });
    }
    throw new Error(`Unexpected YouTube path ${path}`);
  };

  const first = await getYoutubeSummary({ apiKey: 'test-key', request });
  const second = await getYoutubeSummary({ apiKey: 'test-key', request });
  assert.equal(first.totalComments, 21);
  assert.equal(first.subscribers, 123);
  assert.equal(first.totalViews, 4567);
  assert.equal(second.totalComments, 21);
  assert.deepEqual(calls, ['channels:', 'playlistItems:', 'playlistItems:next', 'videos:', 'channels:']);
});

test('requests video statistics in batches of at most 50', async () => {
  const batchSizes = [];
  const request = async url => {
    const path = url.pathname.split('/').at(-1);
    if (path === 'channels') return Response.json({ items: [{
      statistics: { subscriberCount: '10', viewCount: '100' },
      contentDetails: { relatedPlaylists: { uploads: 'uploads-test-2' } },
    }] });
    if (path === 'playlistItems') {
      const secondPage = url.searchParams.has('pageToken');
      return Response.json({
        items: Array.from({ length: secondPage ? 1 : 50 }, (_, index) => ({ contentDetails: { videoId: `video-${index + (secondPage ? 50 : 0)}` } })),
        ...(secondPage ? {} : { nextPageToken: 'next' }),
      });
    }
    if (path === 'videos') {
      const ids = url.searchParams.get('id').split(',');
      batchSizes.push(ids.length);
      return Response.json({ items: ids.map(() => ({ statistics: { commentCount: '1' } })) });
    }
    throw new Error(`Unexpected YouTube path ${path}`);
  };
  const result = await getYoutubeSummary({ apiKey: 'test-key', request });
  assert.equal(result.totalComments, 51);
  assert.deepEqual(batchSizes, [50, 1]);
});

test('keeps subscribers and views when comment data is unavailable', async () => {
  const request = async url => url.pathname.endsWith('/channels')
    ? Response.json({ items: [{
      statistics: { subscriberCount: '20', viewCount: '200' },
      contentDetails: { relatedPlaylists: { uploads: 'uploads-test-3' } },
    }] })
    : Response.json({ error: 'unavailable' }, { status: 503 });
  const previousError = console.error;
  console.error = () => {};
  try {
    const result = await getYoutubeSummary({ apiKey: 'test-key', request });
    assert.equal(result.subscribers, 20);
    assert.equal(result.totalViews, 200);
    assert.equal(result.totalComments, null);
  } finally {
    console.error = previousError;
  }
});
