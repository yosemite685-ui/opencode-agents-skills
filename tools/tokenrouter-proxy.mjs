import http from 'node:http';
import https from 'node:https';

/**
 * tokenrouter-proxy.mjs — OpenAI-compatible bridge to TokenRouter through a
 * fixed-IP SSH tunnel.
 *
 *   opencode  ->  http://127.0.0.1:18889/v1   (this proxy, plain HTTP)
 *             ->  https://api.tokenrouter.com (TLS over 127.0.0.1:18890)
 *             ->  SSH tunnel -> waeyuk-hetzner (136.243.112.214) -> TokenRouter
 *
 * Why: TokenRouter rejects the key from any IP that is not on its allowlist
 * (`IP_NOT_ALLOWED`, HTTP 403). The home ISP rotates its IP, so the tunnel
 * keeps one fixed egress (the Hetzner server) that is allowlisted once.
 */

const PORT = Number(process.env.WC_TR_PROXY_PORT || 18887);
const TUNNEL_HOST = '127.0.0.1';
const TUNNEL_PORT = Number(process.env.WC_TR_TUNNEL_PORT || 18890);
const UPSTREAM = 'api.tokenrouter.com';

const HOP_BY_HOP = new Set([
  'host', 'connection', 'keep-alive', 'proxy-connection',
  'transfer-encoding', 'upgrade', 'te', 'trailer',
]);

function forward(req, res, body) {
  const headers = {};
  for (const [k, v] of Object.entries(req.headers)) {
    if (HOP_BY_HOP.has(k)) continue;
    headers[k] = v;
  }
  headers.host = UPSTREAM;
  if (body.length) headers['content-length'] = body.length;

  const up = https.request(
    {
      host: TUNNEL_HOST,
      port: TUNNEL_PORT,
      method: req.method,
      path: req.url,
      servername: UPSTREAM,
      headers,
    },
    (upRes) => {
      const out = {};
      for (const [k, v] of Object.entries(upRes.headers)) {
        if (['connection', 'keep-alive', 'transfer-encoding'].includes(k)) continue;
        out[k] = v;
      }
      res.writeHead(upRes.statusCode || 502, out);
      upRes.pipe(res);
      upRes.on('error', () => res.destroy());
    },
  );

  up.on('error', (err) => {
    if (res.headersSent) { res.destroy(); return; }
    const hint = err.code === 'ECONNREFUSED'
      ? 'tunnel 127.0.0.1:' + TUNNEL_PORT + ' is down (start bin/tokenrouter-tunnel.sh)'
      : err.message;
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: { type: 'proxy_error', message: `TokenRouter tunnel: ${hint}` } }));
  });

  // LLM streams can stay open for minutes: no client-side socket timeout.
  up.setTimeout(0);
  req.on('aborted', () => up.destroy());
  if (body.length) up.write(body);
  up.end();
}

const server = http.createServer((req, res) => {
  if (req.url === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, tunnel: `${TUNNEL_HOST}:${TUNNEL_PORT}`, upstream: UPSTREAM }));
    return;
  }

  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => forward(req, res, Buffer.concat(chunks)));
  req.on('error', () => res.destroy());
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[tokenrouter-proxy] http://127.0.0.1:${PORT}/v1 -> https://${UPSTREAM} via 127.0.0.1:${TUNNEL_PORT}`);
});
