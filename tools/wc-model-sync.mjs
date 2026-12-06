#!/usr/bin/env node
/**
 * wc-model-sync.mjs — free-model health checker + load balancer + config writer.
 *
 * Usage:
 *   node wc-model-sync.mjs                 # probe stale models, rebalance agents, write config if changed
 *   node wc-model-sync.mjs --probe         # force probe all pool models
 *   node wc-model-sync.mjs --dry-run       # show plan, do not write
 *   node wc-model-sync.mjs --apply         # merge wc-providers-extra.json into config then sync
 *   node wc-model-sync.mjs --rotate <a>    # switch one agent to least-used healthy sibling
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const HOME = os.homedir();
const DIR = path.join(HOME, ".config/opencode");
const CFG = path.join(DIR, "opencode.jsonc");
const STATE = path.join(DIR, "wc-model-state.json");
const EXTRA = path.join(DIR, "wc-providers-extra.json");
const LOGDIR = path.join(DIR, "wc-logs");
fs.mkdirSync(LOGDIR, { recursive: true });

const argv = process.argv.slice(2);
const FORCE = argv.includes("--probe");
const DRY = argv.includes("--dry-run");
const APPLY = argv.includes("--apply");
const ROTATE = (() => { const i = argv.indexOf("--rotate"); return i >= 0 ? argv[i + 1] : null; })();

const readJSON = (p, d = null) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };
const cfg = readJSON(CFG);
if (!cfg) { console.error("FATAL: config is not valid JSON:", CFG); process.exit(2); }
const state = readJSON(STATE, { health: {}, assignments: {}, updatedAt: 0 });
const now = Date.now();
const TTL = 30 * 60 * 1000;

/* ------------------------------------------------------------------ pool */
// category: reasoning | coding | fast | fixed
// A model is a healthy candidate only if it exists in config.provider[provider].models
// (or is whitelisted for built-in providers).
const POOL = [
  { p: "openrouter",  m: "nvidia/nemotron-3-ultra-550b-a55b:free", c: "reasoning" },
  { p: "or2",         m: "nvidia/nemotron-3-ultra-550b-a55b:free", c: "reasoning" },
  { p: "or3",         m: "nvidia/nemotron-3-ultra-550b-a55b:free", c: "reasoning" },
  { p: "or4",         m: "nvidia/nemotron-3-ultra-550b-a55b:free", c: "reasoning" },
  { p: "or5",         m: "nvidia/nemotron-3-ultra-550b-a55b:free", c: "reasoning" },
  { p: "or6",         m: "nvidia/nemotron-3-ultra-550b-a55b:free", c: "reasoning" },
  { p: "or7",         m: "nvidia/nemotron-3-ultra-550b-a55b:free", c: "reasoning" },

  { p: "tokenrouter", m: "deepseek/deepseek-v4.1-flash-1017-free",  c: "coding" },
  { p: "agentrouter", m: "deepseek-v4.1-flash",                     c: "coding" },
  { p: "cloudflare-workers-ai", m: "@cf/openai/gpt-oss-120b",       c: "coding" },
  { p: "cloudflare-acc2",       m: "@cf/openai/gpt-oss-120b",       c: "coding" },
  { p: "ollama-local", m: "qwen2.5-coder:14b",                      c: "coding" },

  // Groq free tier caps at 8K TPM — any real agent prompt (~16-32K) is rejected,
  // so Groq stays available in config for manual short-prompt use but is NOT
  // part of automatic agent distribution.
  { p: "google", m: "gemini-flash-lite-latest",                     c: "fast" },
  { p: "tokenrouter", m: "deepseek/deepseek-v4.1-flash-1017-free",  c: "fast" },
  { p: "agentrouter", m: "deepseek-v4.1-flash",                     c: "fast" },
  { p: "cloudflare-workers-ai", m: "@cf/openai/gpt-oss-120b",       c: "fast" },
  { p: "cloudflare-acc2",       m: "@cf/openai/gpt-oss-120b",       c: "fast" },

  { p: "cf-vision", m: "llama-3.2-11b-vision", c: "fixed" },
  { p: "ollama-local", m: "red-agent", c: "fixed" },
  { p: "ollama-local", m: "blue-agent", c: "fixed" },
];

// agent -> category (only agents managed by this script; specialists excluded = fixed)
const BINDINGS = {
  build: "coding", backend: "coding", frontend: "coding", implementer: "coding",
  "clean-code": "coding", tester: "coding", devops: "coding",
  "blender-director": "coding", "blender-world-architect": "coding", "blender-artist": "coding",
  "swarm-worker": "coding", "media-fetcher": "coding",
  architect: "reasoning", "spec-architect": "reasoning", critic: "reasoning",
  database: "reasoning", orchestrator: "reasoning", performance: "reasoning",
  security: "reasoning", "bug-hunt": "reasoning", maestro: "reasoning", scout: "reasoning",
  designer: "fast", "legal-egypt": "fast", nour: "fast", "vision-lite": "fast",
  "image-gen": "fast", "video-director": "fast", "provider-hunter": "fast",
  sentinel: "coding",
  vision: "fixed", red: "fixed", blue: "fixed", freebuff: "fixed",
};
const FIXED = {
  vision: "cf-vision/llama-3.2-11b-vision",
  // vision-lite is a light UI-QA eye: it must stay on a vision-capable model.
  "vision-lite": "cf-vision/llama-3.2-11b-vision",
  red: "ollama-local/red-agent",
  blue: "ollama-local/blue-agent",
  freebuff: "ollama-local/qwen2.5-coder:7b",
};

/* --------------------------------------------------------------- probing */
function endpoint(p) {
  const o = cfg.provider?.[p]?.options || {};
  if (o.baseURL) return o.baseURL.replace(/\/$/, "");
  const map = {
    groq: "https://api.groq.com/openai/v1",
    google: "https://generativelanguage.googleapis.com/v1beta/openai",
    nvidia: "https://integrate.api.nvidia.com/v1",
    openrouter: "https://openrouter.ai/api/v1",
  };
  return map[p] ? map[p].replace(/\/$/, "") : null;
}
function apiKey(p) {
  return cfg.provider?.[p]?.options?.apiKey || cfg.provider?.[p]?.apiKey || "";
}
function modelExists(p, m) {
  const prov = cfg.provider?.[p];
  if (!prov) return false;
  if (prov.models && Object.prototype.hasOwnProperty.call(prov.models, m)) {
    return prov.models[m].disabled !== true;
  }
  if (Array.isArray(prov.whitelist)) return prov.whitelist.includes(m);
  return true; // built-in provider: assume exists until probe says otherwise
}
async function probe(p, m) {
  const base = endpoint(p);
  if (!base) return { status: "unsupported", detail: "no endpoint" };
  const key = apiKey(p);
  if (!key && !p.startsWith("ollama")) return { status: "auth", detail: "no key" };
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 30000);
  try {
    const r = await fetch(`${base}/chat/completions`, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: m,
        messages: [{ role: "user", content: "Say OK" }],
        max_tokens: 8,
        stream: false,
      }),
    });
    const txt = (await r.text()).slice(0, 500);
    clearTimeout(t);
    if (r.ok) return { status: "ok", detail: `HTTP ${r.status}` };
    if (r.status === 401 || r.status === 403) {
      if (/quota|insufficient|balance|credit/i.test(txt)) return { status: "quota", detail: txt.slice(0, 180) };
      return { status: "auth", detail: txt.slice(0, 180) };
    }
    if (r.status === 404) return { status: "missing", detail: txt.slice(0, 180) };
    if (r.status === 429) return { status: "rate_limited", detail: txt.slice(0, 180) };
    return { status: "error", detail: `HTTP ${r.status} ${txt.slice(0, 120)}` };
  } catch (e) {
    clearTimeout(t);
    return { status: "down", detail: String(e.message || e).slice(0, 160) };
  }
}

/* ------------------------------------------------------------ balancing */
function pickModel(cat, except = null) {
  const candidates = POOL.filter((x) => x.c === cat && modelExists(x.p, x.m));
  const healthy = candidates.filter((x) => {
    const h = state.health[`${x.p}/${x.m}`];
    if (!h) return true; // unknown counts, probe will settle it
    if (h.status === "ok") return true;
    if (h.status === "rate_limited" && now - h.checkedAt < 10 * 60 * 1000) return false;
    if (["quota", "auth", "missing"].includes(h.status)) return false;
    return now - h.checkedAt > 60 * 60 * 1000; // transient errors retried hourly
  });
  const pool = (healthy.length ? healthy : candidates).filter((x) => `${x.p}/${x.m}` !== except);
  if (!pool.length) return null;
  const useCount = {};
  for (const a of Object.values(state.assignments || {})) useCount[a] = (useCount[a] || 0) + 1;
  pool.sort((a, b) => (useCount[`${a.p}/${a.m}`] || 0) - (useCount[`${b.p}/${b.m}`] || 0));
  return pool[0];
}

/* ---------------------------------------------------------------- merge */
if (APPLY && fs.existsSync(EXTRA)) {
  const extra = readJSON(EXTRA, {});
  let added = 0;
  for (const [p, def] of Object.entries(extra.providers || extra)) {
    if (!def || typeof def !== "object") continue;
    if (!cfg.provider[p]) { cfg.provider[p] = def; added++; continue; }
    if (def.models) {
      cfg.provider[p].models = cfg.provider[p].models || {};
      for (const [m, md] of Object.entries(def.models)) {
        if (!cfg.provider[p].models[m]) { cfg.provider[p].models[m] = md; added++; }
        if (Array.isArray(cfg.provider[p].whitelist) && !cfg.provider[p].whitelist.includes(m)) cfg.provider[p].whitelist.push(m);
      }
    }
    cfg.provider[p].options ||= {};
    if (def.options?.apiKey && !cfg.provider[p].options.apiKey) cfg.provider[p].options.apiKey = def.options.apiKey;
    if (def.options?.baseURL && !cfg.provider[p].options.baseURL) cfg.provider[p].options.baseURL = def.options.baseURL;
  }
  if (added && !DRY) {
    const bak = `${CFG}.bak-${new Date().toISOString().replace(/[:.]/g, "-")}-pre-merge`;
    fs.copyFileSync(CFG, bak);
    fs.writeFileSync(CFG, JSON.stringify(cfg, null, 2) + "\n");
    console.log(`merged ${added} provider/model entries from wc-providers-extra.json (backup: ${path.basename(bak)})`);
  }
}

/* ---------------------------------------------------------------- probe */
const toProbe = [];
for (const x of POOL) {
  if (!modelExists(x.p, x.m)) continue;
  const key = `${x.p}/${x.m}`;
  const h = state.health[key];
  if (FORCE || !h || now - h.checkedAt > TTL) toProbe.push(x);
}
if (toProbe.length) {
  console.log(`probing ${toProbe.length} free models...`);
  const results = await Promise.allSettled(toProbe.map((x) => probe(x.p, x.m)));
  results.forEach((r, i) => {
    const x = toProbe[i];
    const key = `${x.p}/${x.m}`;
    const prev = state.health[key] || { fails: 0 };
    const res = r.status === "fulfilled" ? r.value : { status: "down", detail: String(r.reason).slice(0, 160) };
    state.health[key] = {
      ...res,
      checkedAt: now,
      fails: res.status === "ok" ? 0 : (prev.fails || 0) + 1,
    };
    console.log(`  ${res.status === "ok" ? "✓" : "✗"} ${key}  ${res.status}${res.detail ? ` — ${res.detail}` : ""}`);
  });
}

/* -------------------------------------------------------------- assign */
let changed = 0;
function assignAll() {
  state.assignments = state.assignments || {};
  for (const [agent, cat] of Object.entries(BINDINGS)) {
    if (FIXED[agent]) { state.assignments[agent] = FIXED[agent]; continue; }
    if (state.assignments[agent] && !ROTATE) {
      // keep stable assignment unless its health is bad
      const [p, ...rest] = state.assignments[agent].split("/");
      const m = rest.join("/");
      const h = state.health[`${p}/${m}`];
      if (!h || h.status === "ok") continue;
      if (!["quota", "auth", "missing", "down", "error", "rate_limited"].includes(h.status)) continue;
    }
    if (ROTATE && agent !== ROTATE) continue;
    const pick = pickModel(cat, ROTATE ? state.assignments[agent] : null);
    if (!pick) continue;
    state.assignments[agent] = `${pick.p}/${pick.m}`;
    changed++;
  }
}
assignAll();
state.updatedAt = now;

if (!DRY) {
  fs.writeFileSync(STATE, JSON.stringify(state, null, 2) + "\n");
  const before = JSON.stringify(cfg.agent || {});
  for (const [agent, model] of Object.entries(state.assignments)) {
    if (FIXED[agent]) continue;
    cfg.agent ||= {};
    cfg.agent[agent] ||= {};
    if (cfg.agent[agent].model !== model) cfg.agent[agent].model = model;
  }
  if (JSON.stringify(cfg.agent) !== before) {
    const bak = `${CFG}.bak-${new Date().toISOString().replace(/[:.]/g, "-")}-models`;
    fs.copyFileSync(CFG, bak);
    fs.writeFileSync(CFG, JSON.stringify(cfg, null, 2) + "\n");
    console.log(`config updated (${changed} assignments) — backup: ${path.basename(bak)}`);
  }
}

/* -------------------------------------------------------------- report */
const rows = Object.entries(state.assignments).sort().map(([a, m]) => {
  const [p, ...r] = m.split("/"); const h = state.health[`${p}/${r.join("/")}`];
  return `| ${a} | ${m} | ${h ? h.status : "unknown"} |`;
});
const ok = POOL.filter((x) => state.health[`${x.p}/${x.m}`]?.status === "ok").length;
const report = `# Model Sync — ${new Date().toISOString()}\n\nHealthy pool models: **${ok}/${POOL.length}**\n\n| Agent | Model | Health |\n|---|---|---|\n${rows.join("\n")}\n`;
const rf = path.join(LOGDIR, `models-${new Date().toISOString().slice(0, 10)}.md`);
if (!DRY) fs.writeFileSync(rf, report);
console.log(report);
console.log(`state: ${STATE}\nreport: ${rf}`);
