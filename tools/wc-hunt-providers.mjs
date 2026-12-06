#!/usr/bin/env node
/**
 * wc-hunt-providers.mjs — find unused API keys on this machine + discover free models.
 *
 *   node wc-hunt-providers.mjs scan            # scan env + config files, probe, write candidates
 *   node wc-hunt-providers.mjs scan --no-probe # discovery only (fast)
 *
 * Outputs:
 *   ~/.config/opencode/wc-provider-candidates.json   (chmod 600, full keys)
 *   ~/.config/opencode/wc-logs/hunt-YYYYMMDD.md      (redacted report)
 *
 * Apply with: node wc-model-sync.mjs --apply
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const HOME = os.homedir();
const DIR = path.join(HOME, ".config/opencode");
const CFG = path.join(DIR, "opencode.jsonc");
const OUT = path.join(DIR, "wc-provider-candidates.json");
const EXTRA = path.join(DIR, "wc-providers-extra.json");
const LOGDIR = path.join(DIR, "wc-logs");
fs.mkdirSync(LOGDIR, { recursive: true });
const NO_PROBE = process.argv.includes("--no-probe");
const readJSON = (p, d = null) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };

const cfg = readJSON(CFG, {});
const knownKeys = new Set();
for (const p of Object.values(cfg.provider || {})) {
  if (p?.options?.apiKey) knownKeys.add(p.options.apiKey);
  if (p?.apiKey) knownKeys.add(p.apiKey);
}

/* ------------------------------------------------------ known providers */
const CATALOG = {
  openrouter:  { env: ["OPENROUTER_API_KEY"],   base: "https://openrouter.ai/api/v1", npm: "@ai-sdk/openai-compatible" },
  groq:        { env: ["GROQ_API_KEY"],         base: "https://api.groq.com/openai/v1", npm: "@ai-sdk/openai-compatible" },
  google:      { env: ["GEMINI_API_KEY", "GOOGLE_API_KEY", "GOOGLE_GENERATIVE_AI_API_KEY"], base: "https://generativelanguage.googleapis.com/v1beta/openai", npm: "@ai-sdk/openai-compatible" },
  cerebras:    { env: ["CEREBRAS_API_KEY"],     base: "https://api.cerebras.ai/v1", npm: "@ai-sdk/openai-compatible" },
  mistral:     { env: ["MISTRAL_API_KEY"],      base: "https://api.mistral.ai/v1", npm: "@ai-sdk/openai-compatible" },
  together:    { env: ["TOGETHER_API_KEY"],     base: "https://api.together.xyz/v1", npm: "@ai-sdk/openai-compatible" },
  deepseek:    { env: ["DEEPSEEK_API_KEY"],     base: "https://api.deepseek.com/v1", npm: "@ai-sdk/openai-compatible" },
  nvidia:      { env: ["NVIDIA_API_KEY", "NVIDIA_NIM_API_KEY"], base: "https://integrate.api.nvidia.com/v1", npm: "@ai-sdk/openai-compatible" },
  xai:         { env: ["XAI_API_KEY"],          base: "https://api.x.ai/v1", npm: "@ai-sdk/openai-compatible" },
  sambanova:   { env: ["SAMBANOVA_API_KEY"],    base: "https://api.sambanova.ai/v1", npm: "@ai-sdk/openai-compatible" },
  hyperbolic:  { env: ["HYPERBOLIC_API_KEY"],   base: "https://api.hyperbolic.xyz/v1", npm: "@ai-sdk/openai-compatible" },
  novita:      { env: ["NOVITA_API_KEY"],       base: "https://api.novita.ai/v3/openai", npm: "@ai-sdk/openai-compatible" },
  fireworks:   { env: ["FIREWORKS_API_KEY"],    base: "https://api.fireworks.ai/inference/v1", npm: "@ai-sdk/openai-compatible" },
};

/* ---------------------------------------------------------------- scan */
const found = new Map(); // provider -> {key, source}
for (const [p, def] of Object.entries(CATALOG)) {
  for (const e of def.env) {
    if (process.env[e] && process.env[e].length > 12) found.set(p, { key: process.env[e], source: `env:${e}` });
  }
}

const KEY_RE = /(sk-[A-Za-z0-9_\-]{20,}|gsk_[A-Za-z0-9]{20,}|nvapi-[A-Za-z0-9_\-]{20,}|AIza[0-9A-Za-z_\-]{30,}|xai-[A-Za-z0-9]{20,}|cfat_[A-Za-z0-9]{20,})/g;
const SCAN_DIRS = [
  path.join(HOME, ".config/opencode"), path.join(HOME, ".claude"), path.join(HOME, ".gemini"),
  path.join(HOME, ".cursor"), path.join(HOME, ".codex"), path.join(HOME, ".continue"),
  path.join(HOME, ".aider.conf.yml"), path.join(HOME, ".zshrc"), path.join(HOME, ".bashrc"),
  path.join(HOME, "Library/Application Support/Claude"),
];
function walk(p, depth = 0) {
  if (depth > 4) return;
  let st; try { st = fs.statSync(p); } catch { return; }
  if (st.isFile()) {
    if (st.size > 2_000_000) return;
    let txt; try { txt = fs.readFileSync(p, "utf8"); } catch { return; }
    for (const m of txt.matchAll(KEY_RE)) {
      const key = m[1];
      if (knownKeys.has(key)) continue;
      // guess provider from prefix
      let pv = key.startsWith("gsk_") ? "groq" : key.startsWith("nvapi-") ? "nvidia"
        : key.startsWith("AIza") ? "google" : key.startsWith("xai-") ? "xai"
        : key.startsWith("sk-or-") ? "openrouter" : key.startsWith("sk-") ? "unknown" : null;
      if (pv && !found.has(pv)) found.set(pv, { key, source: p.replace(HOME, "~") });
    }
    return;
  }
  if (!st.isDirectory()) return;
  for (const name of fs.readdirSync(p)) {
    if (["node_modules", ".git", "Cache", "CachedData", "logs", "wc-provider-candidates.json", "wc-providers-extra.json"].includes(name)) continue;
    if (p === DIR && name.startsWith("wc-")) continue;
    walk(path.join(p, name), depth + 1);
  }
}
for (const d of SCAN_DIRS) walk(d);

/* --------------------------------------------------------------- probe */
const redact = (k) => k.length <= 14 ? "***" : `${k.slice(0, 7)}…${k.slice(-4)}`;
async function getModels(base, key) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 20000);
  try {
    const r = await fetch(`${base}/models`, { headers: { authorization: `Bearer ${key}` }, signal: c.signal });
    clearTimeout(t);
    if (!r.ok) return { error: `HTTP ${r.status}` };
    const j = await r.json();
    return { models: (j.data || j.models || []).map((x) => x.id || x.name).filter(Boolean) };
  } catch (e) { clearTimeout(t); return { error: String(e.message || e).slice(0, 120) }; }
}
async function probeModel(base, key, model) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 30000);
  try {
    const r = await fetch(`${base}/chat/completions`, {
      method: "POST", signal: c.signal,
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({ model, messages: [{ role: "user", content: "Say OK" }], max_tokens: 8, stream: false }),
    });
    const txt = (await r.text()).slice(0, 200); clearTimeout(t);
    return r.ok ? "ok" : r.status === 429 ? "rate_limited" : r.status === 401 || r.status === 403 ? "auth_or_quota" : `HTTP ${r.status} ${txt.slice(0, 80)}`;
  } catch (e) { clearTimeout(t); return "down: " + String(e.message || e).slice(0, 80); }
}

const candidates = { generatedAt: new Date().toISOString(), providers: {}, findings: [] };
for (const [p, info] of found) {
  const def = CATALOG[p];
  if (!def) { candidates.findings.push({ provider: "unknown", status: "unrecognized key prefix", source: info.source, key: redact(info.key) }); continue; }
  const { models, error } = await getModels(def.base, info.key);
  if (error) { candidates.findings.push({ provider: p, source: info.source, key: redact(info.key), status: error }); continue; }
  const picked = models.filter((m) => /coder|code|instruct|chat|oss|qwen|deepseek|llama|mistral|nemotron|gemini|starcoder/i.test(m)).slice(0, 6);
  const usable = [];
  if (!NO_PROBE) {
    for (const m of picked) {
      const s = await probeModel(def.base, info.key, m);
      if (s === "ok") usable.push(m);
    }
  } else usable.push(...picked.slice(0, 3));
  if (!usable.length) {
    candidates.findings.push({ provider: p, source: info.source, key: redact(info.key), status: `no usable free model (${models.length} listed)`, seen: models.length });
    continue;
  }
  candidates.providers[p] = {
    npm: def.npm, name: `${p} (auto-discovered)`,
    options: { apiKey: info.key, baseURL: def.base },
    models: Object.fromEntries(usable.map((m) => [m, {
      name: `${m} (${p})`, tool_call: true, reasoning: false, attachment: false,
      limit: { context: 128000, output: 16000 },
    }])),
  };
  candidates.findings.push({ provider: p, source: info.source, key: redact(info.key), status: "ok", models: usable });
}

fs.writeFileSync(OUT, JSON.stringify(candidates, null, 2) + "\n", { mode: 0o600 });
const extra = readJSON(EXTRA, { providers: {} });
extra.providers = { ...(extra.providers || {}), ...candidates.providers };
fs.writeFileSync(EXTRA, JSON.stringify(extra, null, 2) + "\n", { mode: 0o600 });

const report = `# Provider Hunt — ${new Date().toISOString()}

${candidates.findings.map((f) => `- **${f.provider}** — ${f.status}${f.models ? ` → ${f.models.join(", ")}` : ""}${f.source ? ` (${f.source})` : ""} — \`${f.key || ""}\``).join("\n")}

Discovered providers: **${Object.keys(candidates.providers).length}**
Next: \`node ~/.config/opencode/bin/wc-model-sync.mjs --apply\`
`;
fs.writeFileSync(path.join(LOGDIR, `hunt-${new Date().toISOString().slice(0, 10)}.md`), report);
console.log(report);
console.log(`candidates: ${OUT}\nextra: ${EXTRA}`);
