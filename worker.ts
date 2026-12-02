/**
 * Cloudflare Worker Entry-Point (`worker.ts`)
 * -----------------------------------------
 * Serves the Vite-built React app from Cloudflare Static Assets (`env.ASSETS`)
 * and handles global real-time letter storage at `/api/letter` via Cloudflare KV (`LETTER_KV`).
 *
 * Setup in Cloudflare Dashboard (Workers & Pages -> Your Worker -> Settings -> Bindings):
 *   1. Add KV Namespace Binding named `LETTER_KV`
 *   2. Optional Environment Variable: `OWNER_PASSWORD` (defaults to "lloyd2026")
 */

interface KVNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

interface AssetsFetcherLike {
  fetch(request: Request): Promise<Response>;
}

interface Env {
  ASSETS: AssetsFetcherLike;
  LETTER_KV?: KVNamespaceLike;
  OWNER_PASSWORD?: string;
}

const KV_KEY = 'digital_letter_state_v1';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Owner-Password, Authorization',
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
    },
  });
}

async function handleLetterApi(request: Request, env: Env): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (request.method === 'GET') {
    if (!env.LETTER_KV) {
      return jsonResponse({ initialized: false, kvConfigured: false });
    }

    const raw = await env.LETTER_KV.get(KV_KEY);
    if (!raw) {
      return jsonResponse({ initialized: false, kvConfigured: true });
    }

    try {
      return jsonResponse(JSON.parse(raw));
    } catch {
      return jsonResponse({ initialized: false, kvConfigured: true });
    }
  }

  if (request.method === 'PUT' || request.method === 'POST') {
    const expectedPassword = env.OWNER_PASSWORD || 'lloyd2026';
    const headerPassword =
      request.headers.get('X-Owner-Password') ||
      (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');

    if (headerPassword !== expectedPassword) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    if (!env.LETTER_KV) {
      return jsonResponse(
        {
          error:
            'LETTER_KV binding is not configured in Cloudflare Worker Settings -> Bindings.',
          kvConfigured: false,
        },
        503
      );
    }

    let payload: Record<string, unknown>;
    try {
      payload = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ error: 'Invalid JSON body' }, 400);
    }

    const sanitized = {
      envelopeTitle:
        typeof payload.envelopeTitle === 'string'
          ? payload.envelopeTitle
          : 'For Your Eyes Only',
      envelopeSubtitle:
        typeof payload.envelopeSubtitle === 'string'
          ? payload.envelopeSubtitle
          : '',
      letterDate:
        typeof payload.letterDate === 'string' ? payload.letterDate : '',
      letterGreeting:
        typeof payload.letterGreeting === 'string'
          ? payload.letterGreeting
          : '',
      letterText:
        typeof payload.letterText === 'string' ? payload.letterText : '',
      mediaUrl: typeof payload.mediaUrl === 'string' ? payload.mediaUrl : '',
      imageUrls: Array.isArray(payload.imageUrls)
        ? payload.imageUrls.filter((u): u is string => typeof u === 'string')
        : [],
      lastUpdated: new Date().toISOString(),
      isEditing: Boolean(payload.isEditing),
    };

    await env.LETTER_KV.put(KV_KEY, JSON.stringify(sanitized));
    return jsonResponse({ ...sanitized, kvConfigured: true });
  }

  return jsonResponse({ error: 'Method not allowed' }, 405);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/letter') {
      return handleLetterApi(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};
