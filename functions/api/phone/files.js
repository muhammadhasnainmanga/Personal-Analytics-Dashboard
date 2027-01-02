export async function onRequestPost({ env, request }) {
  if (!env.AZURE_DASHBOARD_API_URL || !env.DASHBOARD_API_PASSWORD) {
    return Response.json({ error: { code: 'PROXY_NOT_CONFIGURED', message: 'Phone file proxy is not configured.' } }, { status: 503 });
  }
  try {
    const response = await fetch(`${env.AZURE_DASHBOARD_API_URL.replace(/\/$/, '')}/api/phone/files`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`dashboard:${env.DASHBOARD_API_PASSWORD}`)}`,
        'Content-Type': request.headers.get('content-type') || 'application/octet-stream',
      },
      body: request.body,
      cache: 'no-store',
    });
    return new Response(response.body, {
      status: response.status,
      headers: { 'Content-Type': response.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store' },
    });
  } catch {
    return Response.json({ error: { code: 'AZURE_UNREACHABLE', message: 'Could not reach phone file service.' } }, { status: 502 });
  }
}
