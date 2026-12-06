import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const AGENTROUTER_BASE = 'https://agentrouter.org/v1';
const API_KEY = '<API_KEY>';
const PORT = 18888;

const HEADERS = {
  'Authorization': `Bearer ${API_KEY}`,
  'Originator': 'codex_cli_rs',
  'User-Agent': 'codex_cli_rs/0.101.0 (Mac OS; arm64)',
  'Version': '0.101.0',
};

/* ------------------------------------------------------------------ *
 * Arabic -> English input normalizer
 *
 * AgentRouter's upstream rejects Arabic content with `content-blocked`
 * (verified: an Arabic chat request returns 400 content-blocked, the same
 * request in English returns 200). So before forwarding we translate any
 * Arabic text in the payload to English. The model then answers in English
 * (which is what the owner wants).
 *
 * Primary translator: MyMemory (keyless, ~5k words/day).
 * Fallback (on error/quota): Gemini Flash Lite free tier.
 * If both fail the text is forwarded unchanged (upstream may block it).
 * ------------------------------------------------------------------ */
const DIR = path.join(os.homedir(), '.config/opencode');
const CACHE_FILE = path.join(DIR, 'wc-translate-cache.json');
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const SKIP_KEYS = new Set(['arguments', 'code', 'command', 'script', 'call_id', 'tool_call_id', 'id', 'name', 'model', 'role', 'type', 'url', 'image_url', 'file_id']);

let cache = {};
try { cache = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')); } catch {}
let cacheDirty = false;
const persist = () => {
  if (!cacheDirty) return;
  try { fs.writeFileSync(CACHE_FILE, JSON.stringify(cache)); cacheDirty = false; } catch {}
};
process.on('exit', persist);
setInterval(persist, 30000).unref();

function geminiKey() {
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(DIR, 'opencode.jsonc'), 'utf8'));
    return cfg?.provider?.google?.options?.apiKey || '';
  } catch { return ''; }
}

async function myMemory(text) {
  const url = 'https://api.mymemory.translated.net/get?langpair=ar|en&q=' + encodeURIComponent(text);
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 9000);
  try {
    const r = await fetch(url, { signal: ac.signal });
    if (!r.ok) throw new Error('mymemory ' + r.status);
    const j = await r.json();
    const out = j?.responseData?.translatedText;
    if (typeof out !== 'string' || !out.trim()) throw new Error('mymemory empty');
    return out;
  } finally { clearTimeout(t); }
}

async function geminiTranslate(text) {
  const key = geminiKey();
  if (!key) throw new Error('no gemini key');
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 15000);
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=' + key, {
      method: 'POST',
      signal: ac.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Translate the following text to English. Output only the translation, preserve code, paths and formatting exactly:\n\n' + text }] }],
        generationConfig: { temperature: 0, maxOutputTokens: 2048 },
      }),
    });
    if (!r.ok) throw new Error('gemini ' + r.status);
    const j = await r.json();
    const out = j?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('');
    if (!out || !out.trim()) throw new Error('gemini empty');
    return out.trim();
  } finally { clearTimeout(t); }
}

// MyMemory caps each request around 500 chars, so split on sentence lines.
function chunks(text, max = 450) {
  if (text.length <= max) return [text];
  const parts = [];
  let buf = '';
  for (const piece of text.split(/(?<=[.!?؛\n])\s+/)) {
    if ((buf + ' ' + piece).length > max && buf) { parts.push(buf); buf = piece; }
    else buf = buf ? buf + ' ' + piece : piece;
  }
  if (buf) parts.push(buf);
  return parts;
}

async function toEnglish(text) {
  if (typeof text !== 'string' || !ARABIC.test(text)) return text;
  const key = text.slice(0, 200);
  if (cache[key]) return cache[key];
  const pieces = chunks(text);
  const out = [];
  for (const piece of pieces) {
    if (!ARABIC.test(piece)) { out.push(piece); continue; }
    const ck = piece.slice(0, 200);
    if (cache[ck]) { out.push(cache[ck]); continue; }
    let translated = null;
    try { translated = await myMemory(piece); }
    catch (e) {
      try { translated = await geminiTranslate(piece); }
      catch (e2) {
        console.warn('[agentrouter-proxy] translate failed:', e.message, '/', e2.message);
      }
    }
    if (translated) {
      cache[ck] = translated; cacheDirty = true;
      out.push(translated);
    } else out.push(piece);
  }
  const result = out.join('\n');
  cache[key] = result; cacheDirty = true;
  if (Object.keys(cache).length > 4000) cache = Object.fromEntries(Object.entries(cache).slice(-3000));
  return result;
}

async function translatePayload(node, parentKey = '') {
  if (Array.isArray(node)) {
    let any = false;
    for (let i = 0; i < node.length; i++) {
      if (typeof node[i] === 'string') {
        const t = await translateLeaf(node[i], parentKey);
        if (t !== node[i]) { node[i] = t; any = true; }
      } else {
        any = (await translatePayload(node[i], parentKey)) || any;
      }
    }
    return any;
  }
  if (node && typeof node === 'object') {
    let any = false;
    for (const k of Object.keys(node)) {
      if (typeof node[k] === 'string') {
        const t = await translateLeaf(node[k], k);
        if (t !== node[k]) { node[k] = t; any = true; }
      } else {
        any = (await translatePayload(node[k], k)) || any;
      }
    }
    return any;
  }
  return false;
}

async function translateLeaf(value, key) {
  if (!['text', 'content', 'instructions', 'prompt', 'input'].includes(key)) return value;
  if (SKIP_KEYS.has(key)) return value;
  return toEnglish(value);
}

function sanitizeResponsesPayload(body) {
  if (!body || typeof body !== 'object') return body;

  // 1. Never send cross-resource previous_response_id
  body.previous_response_id = null;

  // 2. Clean input items
  if (Array.isArray(body.input)) {
    const cleaned = [];
    for (const item of body.input) {
      if (!item || typeof item !== 'object') {
        cleaned.push(item);
        continue;
      }

      // If it's a reasoning item
      if (item.type === 'reasoning') {
        // Strip Azure item IDs that trigger "created under different resource"
        delete item.id;
        delete item.itemId;

        // If it only has an encrypted token without summary/text, skip it completely
        if (!item.summary && !item.text && !item.content) {
          continue;
        }
      }

      // If message item, remove server-assigned IDs
      if (item.type === 'message') {
        delete item.id;
        delete item.itemId;
      }

      // If function_call item, keep call_id but remove Azure item IDs
      if (item.type === 'function_call' || item.type === 'function_call_output') {
        delete item.id;
        delete item.itemId;
      }

      cleaned.push(item);
    }
    body.input = cleaned;
  }

  return body;
}

async function forwardRequest(req, res, path, bodyBuffer) {
  let targetUrl = `${AGENTROUTER_BASE}${path}`;
  let headers = {
    ...HEADERS,
    'Content-Type': req.headers['content-type'] || 'application/json',
  };

  if (req.headers['accept']) {
    headers['Accept'] = req.headers['accept'];
  }

  let body = bodyBuffer;
  if (bodyBuffer.length > 0 && req.method === 'POST') {
    try {
      let parsed = JSON.parse(bodyBuffer.toString());
      let changed = false;
      if (path === '/responses') {
        parsed = sanitizeResponsesPayload(parsed);
        changed = true;
      }
      if (path === '/responses' || path === '/chat/completions') {
        changed = (await translatePayload(parsed)) || changed;
      }
      if (changed) body = Buffer.from(JSON.stringify(parsed));
    } catch (e) {
      console.error('[agentrouter-proxy] Failed to parse/sanitize/translate body:', e.message);
    }
  }

  const maxRetries = 3;
  let attempt = 0;

  while (attempt < maxRetries) {
    attempt++;
    try {
      const upstreamRes = await fetch(targetUrl, {
        method: req.method,
        headers,
        body: ['GET', 'HEAD'].includes(req.method) ? undefined : body,
      });

      // Check if AgentRouter returned burst content-blocked or 429
      if (upstreamRes.status === 400 || upstreamRes.status === 429 || upstreamRes.status >= 502) {
        const text = await upstreamRes.text();
        const isContentBlocked = text.includes('content-blocked') || text.includes('rate_limit') || text.includes('busy');
        const isServerErr = upstreamRes.status >= 502;

        if ((isContentBlocked || isServerErr) && attempt < maxRetries) {
          console.warn(`[agentrouter-proxy] Retry ${attempt}/${maxRetries} after error: ${upstreamRes.status} (waiting 1500ms)...`);
          await new Promise((r) => setTimeout(r, 1500 * attempt));
          continue;
        }

        // Return error to client
        res.writeHead(upstreamRes.status, {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        });
        res.end(text);
        return;
      }

      // Success or normal response
      const responseHeaders = {};
      upstreamRes.headers.forEach((val, key) => {
        // Do not copy hop-by-hop headers
        if (!['content-encoding', 'transfer-encoding', 'connection'].includes(key.toLowerCase())) {
          responseHeaders[key] = val;
        }
      });
      responseHeaders['Access-Control-Allow-Origin'] = '*';

      res.writeHead(upstreamRes.status, responseHeaders);

      if (upstreamRes.body) {
        const reader = upstreamRes.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(value);
        }
        res.end();
      } else {
        res.end();
      }
      return;
    } catch (err) {
      console.error(`[agentrouter-proxy] Fetch error attempt ${attempt}:`, err);
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 1000 * attempt));
      } else {
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { message: `Gateway proxy error: ${err.message}` } }));
        return;
      }
    }
  }
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': '*',
    });
    res.end();
    return;
  }

  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  let path = url.pathname;
  if (path.startsWith('/v1')) {
    path = path.slice(3);
  }

  const chunks = [];
  req.on('data', (chunk) => chunks.push(chunk));
  req.on('end', async () => {
    const bodyBuffer = Buffer.concat(chunks);
    await forwardRequest(req, res, path, bodyBuffer);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[agentrouter-proxy] Listening on http://127.0.0.1:${PORT}/v1`);
});
