// Cloudflare Static Assets currently ignore Range. Scope support to this small,
// public video only; keep checkout, CRM calls and all other assets untouched.
// Asset-binding responses can omit Content-Length internally even though the
// public response receives it. Keep this metadata tied to the checked asset.
export const VIDEO_PATH = '/gros/assets/azarbio-15s-natural.mp4';
export const VIDEO_SIZE = 2909758;
export const VIDEO_SHA256 = 'fb2041761845346a9677191c6c0aaf60c70dbb107cbdc4530c5e347605a5c863';
export async function videoAsset(request, env) {
  const pathname = new URL(request.url).pathname;
  const legacy = pathname === '/gros/assets/azarbio-15s-silent.mp4';
  if (pathname !== VIDEO_PATH && !legacy) return env.ASSETS.fetch(request);
  const headers = new Headers(request.headers);
  const range = headers.get('range');
  headers.delete('range');
  headers.delete('if-range');
  headers.set('accept-encoding', 'identity');
  const full = await env.ASSETS.fetch(new Request(request, {headers}));
  if (full.status !== 200 || !['GET', 'HEAD'].includes(request.method)) return full;
  const length = full.headers.get('content-length');
  const size = length === null ? (legacy ? 2596998 : VIDEO_SIZE) : Number(length);
  const encoding = full.headers.get('content-encoding');
  if (!Number.isSafeInteger(size) || size <= 0 || (encoding && encoding !== 'identity')) return full;
  const out = new Headers(full.headers);
  out.set('Accept-Ranges', 'bytes');
  const complete = () => new Response(full.body, {status: 200, headers: out});
  if (request.method !== 'GET' || !range) return complete();
  // Unsupported units/multiple or malformed ranges may be ignored (full 200).
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return complete();
  const validator = request.headers.get('if-range');
  if (validator) {
    const etag = full.headers.get('etag'), modified = Date.parse(full.headers.get('last-modified') || '');
    const date = Date.parse(validator);
    const matches = !validator.startsWith('W/') && (validator === etag || (Number.isFinite(date) && Number.isFinite(modified) && modified <= date));
    if (!matches) return complete();
  }
  let start, end;
  if (match[1]) {start = Number(match[1]); end = match[2] ? Number(match[2]) : size - 1;}
  else {const suffix = Number(match[2]); start = Math.max(0, size - suffix); end = size - 1;}
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= size || end < start) {
    await full.body?.cancel();
    out.set('Content-Range', 'bytes */' + size); out.set('Content-Length', '0');
    return new Response(null, {status: 416, headers: out});
  }
  end = Math.min(end, size - 1);
  out.set('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
  out.set('Content-Length', String(end - start + 1));
  const reader = full.body.getReader(); let offset = 0;
  const body = new ReadableStream({
    async pull(controller) {
      try {
        for (;;) {
          const {done, value} = await reader.read();
          if (done) throw new Error('Truncated video asset');
          const from = Math.max(0, start - offset), to = Math.min(value.byteLength, end + 1 - offset);
          offset += value.byteLength;
          if (to > from) controller.enqueue(value.subarray(from, to));
          if (offset > end) {await reader.cancel(); controller.close(); return;}
          if (to > from) return;
        }
      } catch (error) {controller.error(error); try {await reader.cancel();} catch {}}
    },
    cancel(reason) {return reader.cancel(reason);}
  });
  return new Response(body, {status: 206, headers: out});
}
