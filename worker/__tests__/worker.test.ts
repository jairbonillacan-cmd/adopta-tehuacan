import { describe, expect, it } from 'vitest';
import worker, { sanitizePetSlug, sanitizeRefHandle } from '../index';

describe('Cloudflare Worker Hardening & API Boundaries', () => {
  const mockEnv = {
    ASSETS: {
      fetch: async () =>
        new Response(
          '<!doctype html><html><head><meta property="og:title" content="base" /><meta property="og:description" content="base" /><meta property="og:image" content="/pets/canela.jpg" /><meta property="og:url" content="/" /></head><body>ok</body></html>',
          { headers: { 'content-type': 'text/html; charset=utf-8' } },
        ),
    },
  } as unknown as Env;

  it('restricts /api/health to GET/HEAD and returns 405 on POST', async () => {
    const getRes = await worker.fetch(new Request('https://adopta.example/api/health'), mockEnv);
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(getRes.headers.get('Cross-Origin-Resource-Policy')).toBe('same-origin');
    expect(getRes.headers.get('Strict-Transport-Security')).toContain('max-age=31536000');

    const headRes = await worker.fetch(
      new Request('https://adopta.example/api/health', { method: 'HEAD' }),
      mockEnv,
    );
    expect(headRes.status).toBe(200);

    const postRes = await worker.fetch(
      new Request('https://adopta.example/api/health', { method: 'POST' }),
      mockEnv,
    );
    expect(postRes.status).toBe(405);
    expect(postRes.headers.get('Allow')).toBe('GET, HEAD');
  });

  it('rejects cross-site requests to unknown /api/* with 403 and returns 404 JSON on same-origin', async () => {
    const crossSite = await worker.fetch(
      new Request('https://adopta.example/api/secret', {
        headers: { 'Sec-Fetch-Site': 'cross-site' },
      }),
      mockEnv,
    );
    expect(crossSite.status).toBe(403);

    const sameOrigin = await worker.fetch(
      new Request('https://adopta.example/api/unknown', {
        headers: { 'Sec-Fetch-Site': 'same-origin' },
      }),
      mockEnv,
    );
    expect(sameOrigin.status).toBe(404);
  });

  it('blocks non-GET/HEAD methods on static SPA routes with 405', async () => {
    const postHome = await worker.fetch(
      new Request('https://adopta.example/', { method: 'POST' }),
      mockEnv,
    );
    expect(postHome.status).toBe(405);
  });

  it('sanitizes Worker ref handles and pet slugs strictly against allowlist', () => {
    expect(sanitizeRefHandle('@@bad..handle!!')).toBe('bad..handle');
    expect(sanitizeRefHandle('...')).toBeNull();
    expect(sanitizePetSlug('don-tito-sillon')).toBe('don-tito-sillon');
    expect(sanitizePetSlug('../../etc/passwd')).toBeNull();
  });

  it('never emits unsafe-inline in script-src on HTTPS production responses', async () => {
    const prodRes = await worker.fetch(new Request('https://adopta.example/'), {
      ASSETS: {
        fetch: async () =>
          new Response('<!doctype html><html><head></head><body>ok</body></html>', {
            headers: { 'content-type': 'text/html; charset=utf-8' },
          }),
      },
    } as unknown as Env);
    const csp = prodRes.headers.get('Content-Security-Policy') ?? '';
    expect(csp).toContain("script-src 'self' 'wasm-unsafe-eval';");
    expect(csp).not.toContain("script-src 'self' 'wasm-unsafe-eval' 'unsafe-inline'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain('upgrade-insecure-requests');
    expect(prodRes.headers.get('X-Frame-Options')).toBe('DENY');
    expect(prodRes.headers.get('Cross-Origin-Opener-Policy')).toBe('same-origin-allow-popups');
  });
});
