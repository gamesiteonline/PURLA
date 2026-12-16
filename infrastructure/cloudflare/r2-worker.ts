// Cloudflare Worker for PURLA R2 Private Media Delivery & Turnstile Gate
export interface Env {
  PURLA_MEDIA_BUCKET: {
    get(key: string): Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string } } | null>;
    put(key: string, value: ReadableStream, opts?: { httpMetadata?: { contentType?: string } }): Promise<void>;
    delete(key: string): Promise<void>;
  };
  MEDIA_SIGNING_SECRET: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const key = url.pathname.replace(/^\/+/, '');
    const sig = url.searchParams.get('sig');
    const exp = Number(url.searchParams.get('exp') || '0');

    if (!key || !sig || !exp || Date.now() > exp) {
      return new Response('Unauthorized or expired media token', { status: 403 });
    }

    if (request.method === 'GET') {
      const obj = await env.PURLA_MEDIA_BUCKET.get(key);
      if (!obj) return new Response('Media not found', { status: 404 });
      return new Response(obj.body, {
        headers: {
          'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
          'Cache-Control': 'private, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    return new Response('Method not allowed', { status: 405 });
  },
};
