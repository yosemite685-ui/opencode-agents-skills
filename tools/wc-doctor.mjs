#!/usr/bin/env node
/**
 * wc-doctor.mjs — one-shot health check for the whole Waeyuk OpenCode stack.
 * Exit 0 = healthy, 1 = warnings, 2 = fatal.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const HOME = os.homedir();
const DIR = path.join(HOME, ".config/opencode");
const CFG = path.join(DIR, "opencode.jsonc");
const LOGDIR = path.join(DIR, "wc-logs");
fs.mkdirSync(LOGDIR, { recursive: true });

const rows = [];
let fatal = 0, warn = 0;
const add = (level, name, detail) => { rows.push({ level, name, detail }); if (level === "FATAL") fatal++; if (level === "WARN") warn++; };

/* config */
let cfg = null;
try { cfg = JSON.parse(fs.readFileSync(CFG, "utf8")); add("OK", "config", "valid JSON"); }
catch (e) { add("FATAL", "config", e.message.slice(0, 160)); }

if (cfg) {
  const provs = Object.keys(cfg.provider || {});
  const agents = Object.keys(cfg.agent || {});
  add("OK", "providers", `${provs.length}: ${provs.join(", ")}`);
  add("OK", "agents(config)", `${agents.length}`);

  /* model references */
  const bad = [];
  for (const [a, def] of Object.entries(cfg.agent || {})) {
    if (!def.model) continue;
    const [p, ...r] = def.model.split("/");
    const m = r.join("/");
    if (!cfg.provider[p]) { bad.push(`${a} → unknown provider ${p}`); continue; }
    const pm = cfg.provider[p];
    if (pm.models && !pm.models[m]) bad.push(`${a} → ${p}/${m} not declared`);
    if (Array.isArray(pm.whitelist) && !pm.whitelist.includes(m) && !pm.models?.[m]) bad.push(`${a} → ${p}/${m} not whitelisted`);
    if (pm.models?.[m]?.disabled) bad.push(`${a} → ${p}/${m} is disabled`);
  }
  if (bad.length) bad.forEach((b) => add("FATAL", "agent-model", b));
  else add("OK", "agent-model", "all agent models resolve");

  /* markdown agents */
  const mdDir = path.join(DIR, "agent");
  const mds = fs.existsSync(mdDir) ? fs.readdirSync(mdDir).filter((f) => f.endsWith(".md") && !f.includes(".bak")) : [];
  add(mds.length >= 20 ? "OK" : "WARN", "agent-files", `${mds.length} markdown agents`);

  /* required scripts */
  for (const s of ["wc-model-sync.mjs", "wc-session-guardian.mjs", "wc-swarm.mjs", "wc-hunt-providers.mjs"]) {
    fs.existsSync(path.join(DIR, "bin", s)) ? add("OK", "script", s) : add("FATAL", "script", `${s} missing`);
  }
}

/* live endpoints */
async function ping(name, url, opts = {}) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 6000);
  try {
    const r = await fetch(url, { signal: c.signal, ...opts });
    clearTimeout(t);
    add(r.status < 400 ? "OK" : "WARN", `live:${name}`, `HTTP ${r.status}`);
  } catch (e) { clearTimeout(t); add("WARN", `live:${name}`, String(e.message || e).slice(0, 90)); }
}
if (cfg) {
  const p = cfg.provider || {};
  // Probe the configured baseURL: TokenRouter is IP-locked, so it egresses
  // through the local tunnel proxy (127.0.0.1:18887) rather than direct.
  if (p.tokenrouter?.options?.apiKey) {
    const base = (p.tokenrouter.options.baseURL || "https://api.tokenrouter.com/v1").replace(/\/$/, "");
    await ping("tokenrouter", `${base}/models`, { headers: { authorization: `Bearer ${p.tokenrouter.options.apiKey}` } });
  }
  if (p.openrouter?.options?.apiKey) await ping("openrouter", "https://openrouter.ai/api/v1/models", { headers: { authorization: `Bearer ${p.openrouter.options.apiKey}` } });
  await ping("agentrouter", "http://127.0.0.1:18888/v1/models");
  await ping("cf-vision", "http://127.0.0.1:8799/v1/models");
  await ping("ollama", "http://localhost:11434/api/tags");
}

/* state + swarm */
const st = (() => { try { return JSON.parse(fs.readFileSync(path.join(DIR, "wc-model-state.json"), "utf8")); } catch { return null; } })();
if (st) {
  const healthy = Object.values(st.health || {}).filter((h) => h.status === "ok").length;
  add(healthy ? "OK" : "WARN", "model-state", `${healthy} healthy pool models, updated ${new Date(st.updatedAt).toISOString()}`);
} else add("WARN", "model-state", "no wc-model-state.json — run wc-model-sync.mjs");

const reg = (() => { try { return JSON.parse(fs.readFileSync(path.join(DIR, "wc-swarm/registry.json"), "utf8")); } catch { return null; } })();
add(reg ? "OK" : "WARN", "swarm", reg ? `${reg.total} lanes` : "no registry — run wc-swarm.mjs plan");

/* xcodebuild wrapper — بند 12 في AGENTS.md:
 * بدون `-collect-test-diagnostics never` يعلّق `xcodebuild test` دقائق بعد
 * آخر سطر نتيجة لأنه يشغّل `simctl diagnose` + `log collect` على أي فشل. */
{
  const w = path.join(HOME, ".local/bin/xcodebuild");
  if (!fs.existsSync(w)) add("WARN", "xcode-wrapper", "~/.local/bin/xcodebuild missing — xcodebuild test may hang after failures");
  else if (!(fs.statSync(w).mode & 0o111)) add("FATAL", "xcode-wrapper", "not executable");
  else if (!fs.readFileSync(w, "utf8").includes("-collect-test-diagnostics never")) add("WARN", "xcode-wrapper", "does not inject the diagnostics flag");
  else add("OK", "xcode-wrapper", "injects -collect-test-diagnostics never for test verbs");
}

/* print */
const icon = { OK: "✓", WARN: "!", FATAL: "✗" };
for (const r of rows) console.log(`${icon[r.level]} [${r.level}] ${r.name}: ${r.detail}`);
const verdict = fatal ? "FATAL" : warn ? "WARN" : "HEALTHY";
console.log(`\nVERDICT: ${verdict} (${fatal} fatal, ${warn} warnings)`);
const rep = `# Doctor — ${new Date().toISOString()}\n\nVerdict: **${verdict}**\n\n${rows.map((r) => `- ${r.level} **${r.name}** — ${r.detail}`).join("\n")}\n`;
fs.writeFileSync(path.join(LOGDIR, `doctor-${new Date().toISOString().slice(0, 10)}.md`), rep);
process.exit(fatal ? 2 : warn ? 1 : 0);
