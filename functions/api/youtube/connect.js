export async function onRequestPost({ env }) {
  if (!env.AZURE_DASHBOARD_API_URL || !env.DASHBOARD_API_PASSWORD) {
    return Response.json({ error: 'Dashboard proxy is not configured' }, { status: 503 });
  }
  try {
    const response = await fetch(`${env.AZURE_DASHBOARD_API_URL.replace(/\/$/, '')}/api/youtube/connect`, {
      method: 'POST',
      headers: { Authorization: `Basic ${btoa(`dashboard:${env.DASHBOARD_API_PASSWORD}`)}` },
      cache: 'no-store',
    });
    return new Response(response.body, {
      status: response.status,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  } catch {
    return Response.json({ error: 'YouTube connection is unavailable' }, { status: 503 });
  }
}
