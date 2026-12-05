/* Private station summary API (Cloudflare Pages Function).

   Every request needs "Authorization: Bearer <key>". Only the key's
   SHA-256 is stored (signals_keys table), never the key itself. Nothing
   here is public and nothing is cached.

   POST /api/signals         Replace the station summary (one JSON document).
   GET  /api/signals?brief   The newest daily brief, or null.

   Binding: PLANEDEX_DB = the D1 database "planedex".
   Tables: signals_keys (name, sha256, created_at), signals_snapshot (a
   single row: id 1, json, updated_at) and signals_brief (day, text,
   created_at): one brief per day, written by a scheduled task straight
   into D1.

   Privacy backstop: the sender already strips device addresses and
   positions; this refuses any payload that still carries them. */

const MAX_BYTES = 400_000;
const ADDRESS = /(?:[0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}/;
const FORBIDDEN = /"(lat(itude)?|lon(gitude)?|position|mac|addr(ess)?|hex)"\s*:/i;
const HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'x-robots-tag': 'noindex, nofollow',
};

function reply(status, body, extra = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...HEADERS, ...extra } });
}

async function sha256hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// The key's name, or a ready error response.
async function checkKey(request, env) {
  const m = (request.headers.get('authorization') || '').match(/^Bearer\s+([A-Za-z0-9_-]{20,200})$/);
  if (!m) return { error: reply(401, { error: 'Missing key.' }, { 'www-authenticate': 'Bearer' }) };
  let row = null;
  try {
    row = await env.PLANEDEX_DB
      .prepare('SELECT name FROM signals_keys WHERE sha256 = ?1')
      .bind(await sha256hex(m[1]))
      .first();
  } catch {
    return { error: reply(503, { error: 'Not set up yet.' }) };
  }
  return row ? { name: row.name } : { error: reply(403, { error: 'Unknown key.' }) };
}

async function latestBrief(env) {
  try {
    const r = await env.PLANEDEX_DB
      .prepare('SELECT day, text, created_at FROM signals_brief ORDER BY day DESC LIMIT 1')
      .first();
    return r ? { day: r.day, text: r.text, at: r.created_at } : null;
  } catch {
    return null;
  }
}

async function write(request, env, name) {
  if (Number(request.headers.get('content-length') || 0) > MAX_BYTES) return reply(413, { error: 'Too big.' });
  const text = await request.text();
  if (text.length > MAX_BYTES) return reply(413, { error: 'Too big.' });
  if (ADDRESS.test(text) || FORBIDDEN.test(text)) {
    return reply(422, { error: 'Refused: the data carries address or location fields.' });
  }
  let data;
  try { data = JSON.parse(text); } catch { return reply(400, { error: 'Not valid JSON.' }); }
  if (!data || data.v !== 1 || !Array.isArray(data.devices) || !data.totals) {
    return reply(400, { error: 'Unexpected format.' });
  }
  const at = new Date().toISOString();
  await env.PLANEDEX_DB
    .prepare('INSERT INTO signals_snapshot (id, json, updated_at) VALUES (1, ?1, ?2) '
      + 'ON CONFLICT(id) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at')
    .bind(text, at)
    .run();
  return reply(200, { ok: true, from: name, bytes: text.length, at });
}

export async function onRequest({ request, env }) {
  if (!env.PLANEDEX_DB) return reply(503, { error: 'The PLANEDEX_DB binding is missing.' });
  if (request.method !== 'GET' && request.method !== 'POST') {
    return reply(405, { error: 'Use GET or POST.' }, { allow: 'GET, POST' });
  }
  const key = await checkKey(request, env);
  if (key.error) return key.error;
  if (request.method === 'POST') return write(request, env, key.name);
  return reply(200, { brief: await latestBrief(env) });
}
