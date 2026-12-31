// Public redirect Worker. LINKS_KV is shared with the dashboard Pages Functions.
// Keep this route outside the Cloudflare Access policy for dashboard.hasnainmanga.dev.
const tracker = 'https://tracker-h4dchebycjdhguf7.eastasia-01.azurewebsites.net/api/events';

addEventListener('fetch', event => {
  event.respondWith(handle(event));
});

async function handle(event) {
  const request = event.request;
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
  const slug = new URL(request.url).pathname.slice(1);
  if (!/^[a-f0-9]{16}$/.test(slug)) return new Response('Link not found', { status: 404 });
  let link;
  try { link = await LINKS_KV.get(`link:${slug}`, 'json'); }
  catch { return new Response('Link temporarily unavailable', { status: 503 }); }
  if (!link?.url || link.id !== slug) return new Response('Link not found', { status: 404 });
  if (request.method === 'GET') {
    event.waitUntil(fetch(tracker, {
      method: 'POST',
      headers: { Origin: 'https://go.hasnainmanga.dev', 'Content-Type': 'text/plain' },
      body: JSON.stringify({ type: 'link_click', resourceId: slug }),
    }).catch(error => console.error('Click tracking failed', error)));
  }
  return new Response(null, { status: 302, headers: { Location: link.url, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
}
