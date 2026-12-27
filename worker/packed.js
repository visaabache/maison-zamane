// Stands in for Cloudflare's ASSETS binding when the files are packed in the Worker (see tools/pack.mjs).
export const serve = (files, headers) => ({
  async fetch(input) {
    const request = input instanceof Request ? input : new Request(input), url = new URL(request.url), p = url.pathname;
    if (!['GET', 'HEAD'].includes(request.method)) return new Response('Use GET.', { status: 405 });
    const clean = p.replace(/(^|\/)index(\.html)?$/, '$1').replace(/\.html$/, '');
    if (clean !== p && files.has(clean)) return Response.redirect(url.origin + clean + url.search, 307);
    const f = files.get(p), h = new Headers(headers);
    if (!f) { h.set('content-type', 'text/plain'); return new Response('Not found', { status: 404, headers: h }); }
    h.set('content-type', f.type); h.set('etag', f.etag); h.set('cache-control', 'public, max-age=0, must-revalidate');
    if ((request.headers.get('if-none-match') || '').includes(f.etag)) return new Response(null, { status: 304, headers: h });
    return new Response(request.method === 'HEAD' ? null : f.body, { headers: h });
  },
});
