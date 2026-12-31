export async function onRequestDelete({ env }) {
  if (!env.AZURE_DASHBOARD_API_URL || !env.DASHBOARD_API_PASSWORD) return Response.json({ error: 'Proxy is not configured' }, { status: 503 });
  const target = `${env.AZURE_DASHBOARD_API_URL.replace(/\/$/, '')}/api/events`;
  const response = await fetch(target, { method: 'DELETE', headers: { Authorization: `Basic ${btoa(`dashboard:${env.DASHBOARD_API_PASSWORD}`)}` }, cache: 'no-store' });
  return new Response(response.body, { status: response.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
