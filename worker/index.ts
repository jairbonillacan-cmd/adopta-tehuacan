/**
 * Cloudflare Worker entrypoint (ADR-001, ADR-010, workers-best-practices).
 * - Sirve activos estáticos SPA vía binding `ASSETS`
 * - Aplica cabeceras de seguridad compatibles con MapLibre GL JS (OpenFreeMap) y Canvas PNG local
 * - Enriquece Open Graph con HTMLRewriter cuando el enlace incluye `?ref=<aliado>`
 * - Expone `/api/health` con trazabilidad JSON estructurada
 */

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://tiles.openfreemap.org",
  "font-src 'self' data: https://tiles.openfreemap.org",
  "connect-src 'self' https://tiles.openfreemap.org",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

function withSecurityHeaders(response: Response, isHtml: boolean): Response {
  const headers = new Headers(response.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (isHtml) {
    headers.set('Content-Security-Policy', CONTENT_SECURITY_POLICY);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function sanitizeRefHandle(raw: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 32);
  return cleaned || null;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      console.log(
        JSON.stringify({
          message: 'health_check',
          method: request.method,
          path: url.pathname,
          mode: 'phase0_demo',
        }),
      );
      return Response.json(
        {
          ok: true,
          service: 'adopta-tehuacan',
          phase: 'phase0_demo',
          timestamp: new Date().toISOString(),
        },
        {
          headers: {
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
          },
        },
      );
    }

    const assetResponse = await env.ASSETS.fetch(request);
    const contentType = assetResponse.headers.get('content-type') ?? '';
    const isHtml = contentType.includes('text/html');

    if (!isHtml) {
      return withSecurityHeaders(assetResponse, false);
    }

    const refHandle = sanitizeRefHandle(url.searchParams.get('ref'));
    if (!refHandle) {
      return withSecurityHeaders(assetResponse, true);
    }

    // Enriquecimiento Open Graph vía HTMLRewriter para enlaces difundidos por aliados locales
    const rewritten = new HTMLRewriter()
      .on('meta[property="og:description"]', {
        element(el) {
          el.setAttribute(
            'content',
            `Difundido por @${refHandle} en Tehuacán · Adopta por rutina, consulta campañas en el mapa y apoya con vales directos.`,
          );
        },
      })
      .transform(assetResponse);

    return withSecurityHeaders(rewritten, true);
  },
} satisfies ExportedHandler<Env>;
