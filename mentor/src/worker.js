/* AI-mentor voor Hacker HQ: een Cloudflare Worker tussen de dojo en de Claude API.
 *
 * Waarom een worker: de dojo draait in de browser (ook vanaf file://). Een API-sleutel hoort daar niet.
 * De worker bewaart de sleutel als secret, accepteert alleen de vaste mentortaken uit prompts.js,
 * controleert een toegangscode, de herkomst (CORS) en de grootte, en streamt het antwoord terug.
 *
 * Routes
 *   GET  /v1/ping     toegangscode testen; geeft het model terug, kost niets
 *   POST /v1/mentor   { task, input } -> text/event-stream met regels "data: {json}"
 *                     {t:'text', v} stukjes antwoord, {t:'done', stop, model, usage, fallback}, {t:'error', v}
 *
 * Secrets (wrangler secret put): ANTHROPIC_API_KEY, MENTOR_CODE
 * Vars (wrangler.toml):          ALLOWED_ORIGINS, MENTOR_MODEL (optioneel)
 * Binding (optioneel):           MENTOR_LIMIT, een rate limiter */

import Anthropic, { APIConnectionError, APIError, AuthenticationError, BadRequestError, PermissionDeniedError, RateLimitError } from '@anthropic-ai/sdk';
import { BadInput, buildPrompt, TASK_NAMES } from './prompts.js';

const MAX_BODY = 48 * 1024;
const DEFAULT_MODEL = 'claude-opus-5-5';
/* Modellen die de server-side fallback bij een weigering ondersteunen. */
const FALLBACK_MODELS = new Set(['claude-opus-5-5', 'claude-opus-5', 'claude-fable-5-2', 'claude-fable-5-1', 'claude-sonnet-5-5']);

export default {
  fetch(request, env, ctx) { return handle(request, env, ctx); },
};

/** deps.client: een eigen Anthropic-client (voor tests). */
export async function handle(request, env, ctx, deps = {}) {
  const url = new URL(request.url);
  const cors = corsHeaders(request.headers.get('Origin'), env);
  if (request.method === 'OPTIONS') return new Response(null, { status: cors ? 204 : 403, headers: cors || {} });
  if (!cors) return json({ error: 'Deze herkomst mag de mentor niet gebruiken. Zet hem in ALLOWED_ORIGINS.' }, 403);
  if (!env.ANTHROPIC_API_KEY || !env.MENTOR_CODE) return json({ error: 'De worker is nog niet ingesteld: ANTHROPIC_API_KEY en MENTOR_CODE ontbreken.' }, 500, cors);
  if (!sameSecret(request.headers.get('X-Mentor-Code') || '', env.MENTOR_CODE)) return json({ error: 'Toegangscode klopt niet.' }, 401, cors);

  const model = env.MENTOR_MODEL || DEFAULT_MODEL;
  if (url.pathname === '/v1/ping' && request.method === 'GET') return json({ ok: true, model, tasks: TASK_NAMES }, 200, cors);
  if (url.pathname !== '/v1/mentor') return json({ error: 'Onbekende route.' }, 404, cors);
  if (request.method !== 'POST') return json({ error: 'Gebruik POST.' }, 405, cors);

  const declared = Number(request.headers.get('Content-Length'));
  if (Number.isFinite(declared) && declared > MAX_BODY) return json({ error: 'Het verzoek is te groot.' }, 413, cors);
  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ error: 'Het verzoek is te groot.' }, 413, cors);
  let body;
  try { body = JSON.parse(raw); } catch (e) { return json({ error: 'Het verzoek is geen geldige JSON.' }, 400, cors); }
  let prompt;
  try { prompt = buildPrompt(body && body.task, body && body.input); } catch (e) {
    if (e instanceof BadInput) return json({ error: e.message }, 400, cors);
    throw e;
  }

  /* Pas na de controles: ongeldige verzoeken verbruiken de limiet niet. */
  if (env.MENTOR_LIMIT) {
    const { success } = await env.MENTOR_LIMIT.limit({ key: 'mentor' });
    if (!success) return json({ error: 'Even rustig aan: de limiet per minuut is bereikt.' }, 429, cors);
  }

  const client = deps.client || new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const params = {
    model,
    max_tokens: 16000,
    thinking: { type: 'adaptive' },
    output_config: { effort: prompt.effort },
    cache_control: { type: 'ephemeral' },
    system: prompt.system,
    messages: prompt.messages,
  };
  if (FALLBACK_MODELS.has(model)) { params.betas = ['server-side-fallback-2026-07-01']; params.fallbacks = 'default'; }

  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter();
  const enc = new TextEncoder();
  const send = (o) => writer.write(enc.encode('data: ' + JSON.stringify(o) + '\n\n'));
  const run = (async () => {
    try {
      const stream = client.beta.messages.stream(params);
      for await (const ev of stream) {
        if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') await send({ t: 'text', v: ev.delta.text });
      }
      const msg = await stream.finalMessage();
      const fallback = (msg.usage.iterations || []).some((it) => it.type === 'fallback_message');
      await send({ t: 'done', stop: msg.stop_reason, model: msg.model, fallback, usage: { in: msg.usage.input_tokens, out: msg.usage.output_tokens, cache: msg.usage.cache_read_input_tokens || 0 } });
    } catch (e) {
      await send({ t: 'error', v: explain(e) });
    } finally {
      await writer.close().catch(() => {});
    }
  })();
  if (ctx && ctx.waitUntil) ctx.waitUntil(run);
  return new Response(readable, { status: 200, headers: { ...cors, 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store' } });
}

/* Alleen herkomsten uit ALLOWED_ORIGINS (komma-gescheiden). "null" staat voor een pagina die via file:// is geopend. */
export function corsHeaders(origin, env) {
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!origin || !allowed.includes(origin)) return null;
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Mentor-Code',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

/* Vergelijk in vaste tijd, zodat de responstijd niets over de code verraadt. */
export function sameSecret(a, b) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

function explain(e) {
  if (e instanceof AuthenticationError) return 'De API-sleutel in de worker wordt geweigerd. Zet hem opnieuw met: wrangler secret put ANTHROPIC_API_KEY.';
  if (e instanceof PermissionDeniedError) return 'Deze API-sleutel mag dit model niet gebruiken.';
  if (e instanceof RateLimitError) return 'De Claude API is even te druk of je limiet is bereikt. Probeer het over een minuut opnieuw.';
  if (e instanceof BadRequestError) return 'De Claude API weigerde het verzoek: ' + (e.message || '').slice(0, 300);
  if (e instanceof APIConnectionError) return 'De worker kon de Claude API niet bereiken. Probeer het zo opnieuw.';
  if (e instanceof APIError) return 'Fout bij de Claude API (' + (e.status || '?') + '). Probeer het zo opnieuw.';
  return 'Er ging iets mis in de worker.';
}

function json(o, status, headers) {
  return new Response(JSON.stringify(o), { status, headers: { ...(headers || {}), 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
