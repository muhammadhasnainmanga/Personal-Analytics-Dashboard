const redirectBase = 'https://go.hasnainmanga.dev';

function unavailable() {
  return Response.json({ error: 'Links are not configured' }, { status: 503 });
}

async function counts(env, days) {
  if (!env.AZURE_DASHBOARD_API_URL || !env.DASHBOARD_API_PASSWORD) throw new Error('Proxy is not configured');
  const response = await fetch(`${env.AZURE_DASHBOARD_API_URL.replace(/\/$/, '')}/api/link-counts?days=${days}`, {
    headers: { Authorization: `Basic ${btoa(`dashboard:${env.DASHBOARD_API_PASSWORD}`)}` },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('Counts unavailable');
  return (await response.json()).counts || {};
}

export async function onRequestGet({ request, env }) {
  if (!env.LINKS_KV) return unavailable();
  const days = new URL(request.url).searchParams.get('days') ?? '7';
  if (!['0', '1', '7', '28'].includes(days)) return Response.json({ error: 'Invalid range' }, { status: 400 });
  try {
    const links = [];
    let cursor;
    do {
      const page = await env.LINKS_KV.list({ prefix: 'link:', limit: 1000, ...(cursor ? { cursor } : {}) });
      const values = await Promise.all(page.keys.map(key => env.LINKS_KV.get(key.name, 'json')));
      links.push(...values.filter(Boolean));
      cursor = page.list_complete ? null : page.cursor;
    } while (cursor && links.length < 1000);
    const totals = await counts(env, days);
    return Response.json({ links: links.map(link => ({ ...link, trackedUrl: `${redirectBase}/${link.id}`, clicks: totals[link.id] || 0 })).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), counts: totals }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Links list failed', error);
    return Response.json({ error: 'Links unavailable' }, { status: 503 });
  }
}

export async function onRequestPost({ request, env }) {
  if (!env.LINKS_KV) return unavailable();
  if (Number(request.headers.get('content-length') || 0) > 3000) return Response.json({ error: 'Request too large' }, { status: 413 });
  let input;
  try { input = await request.json(); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }
  const title = typeof input?.title === 'string' ? input.title.trim() : '';
  const target = typeof input?.url === 'string' ? input.url.trim() : '';
  if (title.length > 100 || target.length > 2000) return Response.json({ error: 'Title or URL is too long' }, { status: 400 });
  let url;
  try { url = new URL(target); } catch { return Response.json({ error: 'Enter a valid URL' }, { status: 400 }); }
  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password || url.hostname === 'go.hasnainmanga.dev') return Response.json({ error: 'Enter a valid public website URL' }, { status: 400 });
  const id = crypto.randomUUID().replaceAll('-', '').slice(0, 16);
  const link = { id, title, url: url.href, createdAt: new Date().toISOString() };
  try {
    await env.LINKS_KV.put(`link:${id}`, JSON.stringify(link));
    return Response.json({ link: { ...link, trackedUrl: `${redirectBase}/${id}`, clicks: 0 } }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Link save failed', error);
    return Response.json({ error: 'Could not save link' }, { status: 503 });
  }
}

export async function onRequestDelete({ request, env }) {
  if (!env.LINKS_KV) return unavailable();
  const id = new URL(request.url).searchParams.get('id');
  if (!/^[a-f0-9]{16}$/.test(id || '')) return Response.json({ error: 'Invalid link' }, { status: 400 });
  try {
    await env.LINKS_KV.delete(`link:${id}`);
    return Response.json({ deleted: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Link delete failed', error);
    return Response.json({ error: 'Could not delete link' }, { status: 503 });
  }
}
