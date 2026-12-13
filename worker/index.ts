/**
 * Cloudflare Worker entrypoint (ADR-001, ADR-010, workers-best-practices, Modern Web Guidance: security).
 * - Sirve activos estáticos SPA vía binding `ASSETS`
 * - Aplica CSP estricto, COOP, CORP, HSTS (en HTTPS), X-Frame-Options, Permissions-Policy y Referrer-Policy
 * - Aísla `/api/*` con validación de método HTTP, Fetch Metadata y JSON 404 determinista
 * - Enriquece Open Graph y Twitter Cards con HTMLRewriter para `?pet=<slug>` y `?ref=<aliado>` con URLs absolutas
 */

interface OgPetPreview {
  name: string;
  zone: string;
  photoPath: string;
  blurb: string;
}

const OG_PET_CATALOG: Record<string, OgPetPreview> = {
  'canela-tehuacan': {
    name: 'Canela',
    zone: 'Tehuacán Centro',
    photoPath: '/pets/canela.jpg',
    blurb: 'Perrita adulta esterilizada, noble y acostumbrada a pasear con correa en Tehuacán.',
  },
  'noche-companero': {
    name: 'Noche',
    zone: 'San Lorenzo Teotipilco',
    photoPath: '/pets/noche.jpg',
    blurb: 'Perro adulto obediente, tranquilo en departamento y listo para llegar a casa.',
  },
  'sol-y-milo-juntos': {
    name: 'Sol y Milo',
    zone: 'La Purísima',
    photoPath: '/pets/sol-y-milo.jpg',
    blurb: 'Pareja inseparable esterilizada y vacunada que busca un hogar unido en Tehuacán.',
  },
  'don-tito-sillon': {
    name: 'Don Tito',
    zone: 'Tehuacán Norte',
    photoPath: '/pets/don-tito.jpg',
    blurb: 'Compañero senior sereno y cariñoso, ideal para tardes tranquilas y paseos cortos.',
  },
  'luna-atigrada': {
    name: 'Luna',
    zone: 'Col. El Carmen',
    photoPath: '/pets/luna.jpg',
    blurb: 'Gatita adulta esterilizada, silenciosa y perfecta para vivir en interior.',
  },
  'naranjito-gatito': {
    name: 'Naranjito',
    zone: 'El Riego',
    photoPath: '/pets/naranjito.jpg',
    blurb: 'Gatito curioso y sociable buscando familia responsable en Tehuacán.',
  },
};

export function buildContentSecurityPolicy(options: { isHttps: boolean; isLocalDev: boolean }): string {
  const scriptSrc = options.isLocalDev
    ? "script-src 'self' 'wasm-unsafe-eval' 'unsafe-inline'"
    : "script-src 'self' 'wasm-unsafe-eval'";
  const connectSrc = options.isLocalDev
    ? "connect-src 'self' ws: http://localhost:* https://tiles.openfreemap.org"
    : "connect-src 'self' https://tiles.openfreemap.org";

  const directives = [
    "default-src 'self'",
    scriptSrc,
    "worker-src 'self' blob:",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://tiles.openfreemap.org",
    "font-src 'self' data: https://tiles.openfreemap.org",
    connectSrc,
    "object-src 'none'",
    "frame-src 'none'",
    "media-src 'none'",
    "manifest-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ];
  if (options.isHttps) {
    directives.push('upgrade-insecure-requests');
  }
  return directives.join('; ');
}

export function applySecurityHeaders(
  response: Response,
  options: { isHtml: boolean; isHttps: boolean; isLocalDev: boolean },
): Response {
  const headers = new Headers(response.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
  );
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');

  if (options.isHttps) {
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  if (options.isHtml) {
    headers.set(
      'Content-Security-Policy',
      buildContentSecurityPolicy({ isHttps: options.isHttps, isLocalDev: options.isLocalDev }),
    );
    headers.set('X-Frame-Options', 'DENY');
    headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    headers.set('Cache-Control', 'no-cache');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function sanitizeRefHandle(raw: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9._-]/g, '')
    .replace(/^[._-]+|[._-]+$/g, '')
    .slice(0, 32);
  return cleaned.length >= 2 ? cleaned : null;
}

export function sanitizePetSlug(raw: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 48);
  return cleaned && Object.hasOwn(OG_PET_CATALOG, cleaned) ? cleaned : null;
}

function jsonError(status: number, error: string, extraHeaders?: Record<string, string>): Response {
  return Response.json(
    { ok: false, error },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Cross-Origin-Resource-Policy': 'same-origin',
        ...extraHeaders,
      },
    },
  );
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      const url = new URL(request.url);
      const isHttps = url.protocol === 'https:';
      const isLocalDev = !isHttps && (url.hostname === 'localhost' || url.hostname === '127.0.0.1');

      if (url.pathname.startsWith('/api/')) {
        const fetchSite = request.headers.get('Sec-Fetch-Site');
        const varyHeaders = { Vary: 'Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site' };

        if (url.pathname === '/api/health') {
          if (request.method !== 'GET' && request.method !== 'HEAD') {
            return jsonError(405, 'method_not_allowed', {
              Allow: 'GET, HEAD',
              ...varyHeaders,
            });
          }

          console.log(
            JSON.stringify({
              message: 'health_check',
              method: request.method,
              path: url.pathname,
              mode: 'phase0_demo',
            }),
          );

          const body =
            request.method === 'HEAD'
              ? null
              : JSON.stringify({
                  ok: true,
                  service: 'adopta-tehuacan',
                  phase: 'phase0_demo',
                  timestamp: new Date().toISOString(),
                });

          return new Response(body, {
            status: 200,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'no-store',
              'X-Content-Type-Options': 'nosniff',
              'Referrer-Policy': 'strict-origin-when-cross-origin',
              'Cross-Origin-Resource-Policy': 'same-origin',
              ...(isHttps ? { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' } : {}),
              ...varyHeaders,
            },
          });
        }

        // Bloquea solicitudes cross-site no autorizadas en futuros endpoints /api/*
        if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
          return jsonError(403, 'forbidden_cross_site_request', varyHeaders);
        }

        return jsonError(404, 'not_found', varyHeaders);
      }

      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return jsonError(405, 'method_not_allowed', { Allow: 'GET, HEAD' });
      }

      const assetResponse = await env.ASSETS.fetch(request);
      const contentType = assetResponse.headers.get('content-type') ?? '';
      const isHtml = contentType.includes('text/html');

      if (!isHtml) {
        return applySecurityHeaders(assetResponse, { isHtml: false, isHttps, isLocalDev });
      }

      const refHandle = sanitizeRefHandle(url.searchParams.get('ref'));
      const petSlug = sanitizePetSlug(url.searchParams.get('pet'));
      const matchedPet = petSlug ? OG_PET_CATALOG[petSlug] : null;

      const ogTitle = matchedPet
        ? `Adopta a ${matchedPet.name} (${matchedPet.zone}) · Tehuacán`
        : 'Adopta una Mascotita · Tehuacán';

      const ogDescription = matchedPet
        ? refHandle
          ? `Difundido por @${refHandle} · ${matchedPet.blurb}`
          : `${matchedPet.blurb} Sin costo de adopción, coordinado en Tehuacán.`
        : refHandle
          ? `Difundido por @${refHandle} en Tehuacán · Adopta por rutina, consulta campañas en el mapa y apoya con vales directos.`
          : 'No necesitas adoptar para cambiar una vida. Explora adopciones en Tehuacán, campañas gratuitas en el mapa y red comunitaria.';

      const ogImageUrl = `${url.origin}${matchedPet ? matchedPet.photoPath : '/pets/canela.jpg'}`;
      const canonicalUrl = `${url.origin}${url.pathname}${petSlug ? `?pet=${petSlug}` : ''}`;

      if (typeof HTMLRewriter === 'undefined') {
        return applySecurityHeaders(assetResponse, { isHtml: true, isHttps, isLocalDev });
      }

      // Enriquecimiento Open Graph y Twitter Cards con URLs absolutas vía HTMLRewriter
      const rewritten = new HTMLRewriter()
        .on('meta[property="og:title"], meta[name="twitter:title"]', {
          element(el) {
            el.setAttribute('content', ogTitle);
          },
        })
        .on('meta[property="og:description"], meta[name="twitter:description"]', {
          element(el) {
            el.setAttribute('content', ogDescription);
          },
        })
        .on('meta[property="og:image"], meta[name="twitter:image"]', {
          element(el) {
            el.setAttribute('content', ogImageUrl);
          },
        })
        .on('meta[property="og:url"]', {
          element(el) {
            el.setAttribute('content', canonicalUrl);
          },
        })
        .transform(assetResponse);

      return applySecurityHeaders(rewritten, { isHtml: true, isHttps, isLocalDev });
    } catch (err) {
      console.error(
        JSON.stringify({
          message: 'worker_unhandled_error',
          error: err instanceof Error ? err.message : 'unknown_error',
        }),
      );
      return jsonError(500, 'internal_error');
    }
  },
} satisfies ExportedHandler<Env>;
