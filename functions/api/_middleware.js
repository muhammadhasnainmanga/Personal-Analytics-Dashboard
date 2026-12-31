import cloudflareAccessPlugin from '@cloudflare/pages-plugin-cloudflare-access';

export const onRequest = context => {
  const { CF_ACCESS_DOMAIN: domain, CF_ACCESS_AUD: aud } = context.env;
  if (!domain || !aud) return Response.json({ error: 'Access is not configured' }, { status: 503 });
  return cloudflareAccessPlugin({ domain, aud })(context);
};
