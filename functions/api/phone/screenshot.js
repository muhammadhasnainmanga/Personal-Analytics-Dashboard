export async function onRequestPost({ env }) {
  if (!env.AZURE_DASHBOARD_API_URL || !env.DASHBOARD_API_PASSWORD) {
    return Response.json({ error: { code: 'PROXY_NOT_CONFIGURED', message: 'Phone screenshot proxy is not configured.' } }, { status: 503 });
  }
  try {
    const response = await fetch(`${env.AZURE_DASHBOARD_API_URL.replace(/\/$/, '')}/api/phone/screenshot`, {
      method: 'POST',
      headers: { Authorization: `Basic ${btoa(`dashboard:${env.DASHBOARD_API_PASSWORD}`)}` },
      cache: 'no-store',
    });
    return new Response(response.body, {
      status: response.status,
      headers: { 'Content-Type': response.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store, max-age=0', 'X-Content-Type-Options': 'nosniff' },
    });
  } catch {
    return Response.json({ error: { code: 'AZURE_UNREACHABLE', message: 'Could not reach phone screenshot service.' } }, { status: 502 });
  }
}
