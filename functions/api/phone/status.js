export async function onRequestGet({ env }) {
  if (!env.AZURE_DASHBOARD_API_URL || !env.DASHBOARD_API_PASSWORD) {
    return Response.json({ error: 'Phone API proxy is not configured' }, { status: 503 });
  }
  try {
    const response = await fetch(`${env.AZURE_DASHBOARD_API_URL.replace(/\/$/, '')}/api/phone/status`, {
      headers: { Authorization: `Basic ${btoa(`dashboard:${env.DASHBOARD_API_PASSWORD}`)}` },
      cache: 'no-store',
    });
    return new Response(await response.text(), {
      status: response.status,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  } catch {
    return Response.json({ error: 'Could not reach phone control API' }, { status: 502 });
  }
}
