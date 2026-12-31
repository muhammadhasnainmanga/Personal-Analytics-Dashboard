export async function onRequestGet({ request, env }) {
  const params = new URL(request.url).searchParams;
  const days = params.get('days') || '7';
  const site = params.get('site') || 'pastpaper';
  if (!['0', '1', '7', '28'].includes(days)) return Response.json({ error: 'Invalid range' }, { status: 400 });
  if (!['pastpaper', 'portfolio', 'barber', 'youtube', 'youtube2'].includes(site)) return Response.json({ error: 'Invalid site' }, { status: 400 });
  if (!env.AZURE_DASHBOARD_API_URL || !env.DASHBOARD_API_PASSWORD) return Response.json({ error: 'Proxy is not configured' }, { status: 503 });
  const target = `${env.AZURE_DASHBOARD_API_URL.replace(/\/$/, '')}/api/summary?days=${days}&site=${site}`;
  const response = await fetch(target, { headers: { Authorization: `Basic ${btoa(`dashboard:${env.DASHBOARD_API_PASSWORD}`)}` }, cache: 'no-store' });
  return new Response(response.body, { status: response.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
