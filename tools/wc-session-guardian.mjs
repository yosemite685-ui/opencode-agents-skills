#!/usr/bin/env node
/**
 * wc-session-guardian.mjs — silent supervisor for OpenCode sessions.
 *
 * Default: only managed sessions ([WC] title or listed in wc-managed-sessions.json).
 *   --all          also watch every top-level session (no subagents)
 *   --dry-run      report only
 *   --stall-min N  minutes without an unfinished assistant message before restart (default 12)
 *   --kill-zombies kill `opencode run` processes older than 6h
 */
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import os from "node:os";
import { execFileSync, spawn } from "node:child_process";

const HOME = os.homedir();
const DIR = path.join(HOME, ".config/opencode");
const CFG = path.join(DIR, "opencode.jsonc");
const DB = path.join(HOME, ".local/share/opencode/opencode.db");
const LOGDIR = path.join(DIR, "wc-logs");
const STATE = path.join(DIR, "wc-session-state.json");
const MANAGED = path.join(DIR, "wc-managed-sessions.json");
const LOCK = path.join(DIR, ".wc-guardian.lock");
fs.mkdirSync(LOGDIR, { recursive: true });

const argv = process.argv.slice(2);
const ALL = argv.includes("--all");
const DRY = argv.includes("--dry-run");
const KILLZ = argv.includes("--kill-zombies");
const si = argv.indexOf("--stall-min");
const STALL_MIN = si >= 0 ? Number(argv[si + 1]) : 12;
const COOLDOWN_MS = 15 * 60 * 1000;
const now = Date.now();
const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
const LOG = path.join(LOGDIR, `guardian-${today}.log`);
const INC = path.join(LOGDIR, "incidents.md");

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  fs.appendFileSync(LOG, line + "\n");
  if (!DRY) console.log(line);
}
function incident(msg) {
  log("INCIDENT " + msg);
  if (!DRY) fs.appendFileSync(INC, `- ${new Date().toISOString()} — ${msg}\n`);
}
const readJSON = (p, d = null) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };

/* ---------------------------------------------------------------- lock */
if (fs.existsSync(LOCK)) {
  const pid = Number(fs.readFileSync(LOCK, "utf8").trim());
  try { process.kill(pid, 0); console.log("another guardian is running:", pid); process.exit(0); } catch {}
}
if (!DRY) fs.writeFileSync(LOCK, String(process.pid));
const unlock = () => { try { if (!DRY) fs.unlinkSync(LOCK); } catch {} };
process.on("exit", unlock);
process.on("SIGINT", () => { unlock(); process.exit(130); });

/* --------------------------------------------------------- config self-heal */
function validCfg(p) { try { JSON.parse(fs.readFileSync(p, "utf8")); return true; } catch { return false; } }
if (!validCfg(CFG)) {
  const baks = fs.readdirSync(DIR).filter((f) => f.startsWith("opencode.jsonc.bak-")).sort();
  for (const b of baks.reverse()) {
    const p = path.join(DIR, b);
    if (validCfg(p)) {
      incident(`config invalid — restored ${b}`);
      if (!DRY) fs.copyFileSync(p, CFG);
      break;
    }
  }
  if (!validCfg(CFG)) incident("config invalid and no valid backup found — manual fix required");
}

/* ------------------------------------------------------------- sessions */
function sql(q) {
  try { return execFileSync("sqlite3", ["-json", DB, q], { encoding: "utf8", timeout: 20000 }); }
  catch (e) { return "[]"; }
}
const sessions = JSON.parse(sql(`
  select id, title, directory, parent_id, agent, model, time_created, time_updated
  from session
  where time_archived is null and time_updated > (strftime('%s','now')-86400)*1000
  order by time_updated desc limit 300;`) || "[]");

const managed = new Set(readJSON(MANAGED, { sessions: [] }).sessions || []);
const state = readJSON(STATE, { sessions: {} });
const candidates = sessions.filter((s) => {
  if (s.parent_id) return false; // never resume subagent sessions
  if (ALL) return true;
  return (s.title || "").startsWith("[WC]") || managed.has(s.id);
});

function lastAssistant(id) {
  const rows = JSON.parse(sql(`select data from message where session_id='${id.replace(/'/g, "''")}' order by time_created desc limit 5;`) || "[]");
  for (const r of rows) {
    try { const d = JSON.parse(r.data); if (d.role === "assistant") return d; } catch {}
  }
  return null;
}
function lastPartTime(id) {
  const rows = JSON.parse(sql(`select time_updated from part where session_id='${id.replace(/'/g, "''")}' order by time_updated desc limit 1;`) || "[]");
  return rows[0]?.time_updated || 0;
}
function isErrorish(id) {
  const rows = JSON.parse(sql(`select data from part where session_id='${id.replace(/'/g, "''")}' order by time_updated desc limit 8;`) || "[]");
  const blob = rows.map((r) => r.data).join(" ").toLowerCase();
  if (/rate.?limit|429|insufficient_user_quota|quota exceeded|no credit/.test(blob)) return "rate_limit";
  if (/config file .* not valid|invalid json|failed to load config/.test(blob)) return "config";
  if (/econnreset|etimedout|socket hang up|fetch failed|network error/.test(blob)) return "network";
  return null;
}

/* A `opencode run -s <id>` process is only "still thinking" while its session
   keeps producing parts. A free-model stream can die without closing, leaving a
   process parked in kevent forever — that is a ZOMBIE, not an active request.
   So we track pid per session and decide liveness from part freshness. */
function etimeMinutes(etime) {
  const d = /^(\d+)-(\d+):(\d+):(\d+)$/.exec(etime);
  if (d) return Number(d[1]) * 1440 + Number(d[2]) * 60 + Number(d[3]);
  const h = /^(\d+):(\d+):(\d+)$/.exec(etime);
  if (h) return Number(h[1]) * 60 + Number(h[2]);
  const m = /^(\d+):(\d+)$/.exec(etime);
  if (m) return Number(m[1]);
  return 0;
}
function runProcesses() {
  const map = new Map(); // sessionID -> { pid, etime, minutes }
  try {
    const ps = execFileSync("ps", ["-axo", "pid,etime,command"], { encoding: "utf8", timeout: 15000 });
    for (const line of ps.split("\n")) {
      const m = /^\s*(\d+)\s+(\S+)\s+opencode\s+run\s+-s\s+(ses_[A-Za-z0-9]+)/.exec(line);
      if (m) map.set(m[3], { pid: Number(m[1]), etime: m[2], minutes: etimeMinutes(m[2]) });
    }
  } catch {}
  return map;
}
function killRun(pid, why) {
  if (DRY) { log(`PLAN kill pid ${pid} (${why})`); return; }
  try { process.kill(pid, "SIGTERM"); } catch { return; }
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    try { process.kill(pid, 0); } catch { return; }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
  }
  try { process.kill(pid, "SIGKILL"); } catch {}
}
const RUNS = runProcesses();
const MAX_IDLE_RESTART_MIN = 12 * 60; // past this a stalled session is quarantine-only
/* A run process may legitimately be silent while a long tool call (build, test,
   sim) is executing, so give it a wider window than the session stall threshold
   before declaring the stream dead. */
const RUN_IDLE_MIN = Math.max(STALL_MIN * 2, 30);

let restarted = 0, healed = 0, killed = 0;
for (const s of candidates) {
  const st = state.sessions[s.id] ||= { attempts: 0, lastRestart: 0, quarantined: false };
  if (st.quarantined) continue;
  const last = lastAssistant(s.id);
  if (!last) continue;
  const completed = last?.time?.completed;
  const lastPart = lastPartTime(s.id);
  const lastActivity = Math.max(lastPart, s.time_updated || 0, last?.time?.created || 0);
  const ageMin = (now - lastActivity) / 60000;

  const run = RUNS.get(s.id);
  if (run && ageMin < RUN_IDLE_MIN) continue; // genuinely in flight (or long silent tool call)
  if (run) {
    // process alive but the session stopped producing parts → dead stream
    incident(`zombie run pid ${run.pid} for ${s.id} (${run.etime}, idle ${Math.round(ageMin)}m) — terminating`);
    killRun(run.pid, "idle stream");
    RUNS.delete(s.id);
    killed++;
  }

  if (completed) continue;              // finished normally
  if (ageMin < STALL_MIN) continue;      // still working / recently active

  const err = isErrorish(s.id);
  const reason = err ? `error:${err}` : `stalled ${Math.round(ageMin)}m`;
  if (now - st.lastRestart < COOLDOWN_MS) continue;

  if (ageMin >= MAX_IDLE_RESTART_MIN) {
    st.quarantined = true;
    incident(`session ${s.id} quarantined: no activity for ${Math.round(ageMin)}m (${reason}) — "${s.title}"`);
    continue;
  }

  if (st.attempts >= 3) {
    st.quarantined = true;
    incident(`session ${s.id} quarantined after ${st.attempts} restarts (${reason}) — "${s.title}"`);
    continue;
  }

  const prompt = err === "rate_limit"
    ? "المزود استنفد الحصة. اقرأ wc-logs/models-*.md، بدّل الموديل عبر wc-model-sync.mjs --rotate، ثم استأنف المهمة من حيث توقفت."
    : "استأنف من حيث توقفت بالضبط. اقرأ آخر تقرير/خطة في ~/.config/opencode/wc-logs وأكمل المهمة حتى النهاية. لا تسأل المالك.";
  const cmd = ["run", "-s", s.id, "--agent", "maestro", "--auto", prompt];

  log(`${DRY ? "PLAN" : "RESTART"} ${s.id} (${reason}) — "${s.title}" attempt ${st.attempts + 1}`);
  if (!DRY) {
    try {
      const child = spawn("opencode", cmd, {
        cwd: s.directory || HOME,
        detached: true,
        stdio: "ignore",
        env: { ...process.env, WC_GUARDIAN: "1" },
      });
      child.unref();
      st.attempts++; st.lastRestart = now; restarted++;
      fs.writeFileSync(STATE, JSON.stringify(state, null, 2));
    } catch (e) {
      incident(`failed to restart ${s.id}: ${e.message}`);
    }
  }
}

/* ------------------------------------------------------- local services */
async function portOK(url) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 2500);
  try { const r = await fetch(url, { signal: c.signal }); clearTimeout(t); return r.status < 500; }
  catch { clearTimeout(t); return false; }
}
function tcpOK(port) {
  return new Promise((resolve) => {
    const s = net.connect({ host: "127.0.0.1", port });
    const done = (ok) => { s.destroy(); resolve(ok); };
    s.setTimeout(2500, () => done(false));
    s.once("connect", () => done(true));
    s.once("error", () => done(false));
  });
}
const services = [
  ["AgentRouter", "http://127.0.0.1:18888/v1/models"],
  ["CF Vision shim", "http://127.0.0.1:8799/v1/models"],
  ["Ollama", "http://localhost:11434/api/tags"],
  // TokenRouter is IP-locked; its traffic egresses through the Hetzner box.
  // The tunnel wrapper self-restarts ssh, so we only need to respawn the wrapper.
  ["TokenRouter tunnel", "tcp://127.0.0.1:18890"],
  ["TokenRouter proxy", "http://127.0.0.1:18887/healthz"],
];
for (const [name, url] of services) {
  const ok = url.startsWith("tcp://")
    ? await tcpOK(Number(url.slice("tcp://127.0.0.1:".length)))
    : await portOK(url);
  if (!ok) {
    incident(`${name} is DOWN (${url})`);
    if (DRY) continue;
    try {
      if (name === "Ollama") {
        spawn("ollama", ["serve"], { detached: true, stdio: "ignore" }).unref();
        healed++; log("started ollama serve");
      } else if (name === "AgentRouter") {
        spawn(process.execPath, [path.join(DIR, "bin/agentrouter-proxy.mjs")], { detached: true, stdio: "ignore" }).unref();
        healed++; log("started agentrouter-proxy.mjs");
      } else if (name === "CF Vision shim") {
        spawn("python3", ["scripts/cf_vision_proxy.py"], {
          cwd: path.join(HOME, "waeyuk_blender_agent"), detached: true, stdio: "ignore",
        }).unref();
        healed++; log("started cf_vision_proxy.py");
      } else if (name === "TokenRouter tunnel") {
        spawn(path.join(DIR, "bin/tokenrouter-tunnel.sh"), [], { detached: true, stdio: "ignore" }).unref();
        healed++; log("started tokenrouter-tunnel.sh");
      } else if (name === "TokenRouter proxy") {
        spawn(process.execPath, [path.join(DIR, "bin/tokenrouter-proxy.mjs")], { detached: true, stdio: "ignore" }).unref();
        healed++; log("started tokenrouter-proxy.mjs");
      }
    } catch (e) { incident(`failed to heal ${name}: ${e.message}`); }
  }
}

/* ------------------------------------------------------------- zombies */
/* Any `opencode run` still alive after the session loop either (a) belongs to
   a session outside the 24h window, or (b) was spawned by an older guardian.
   Both are dead weight: reap them by wall-clock age. */
try {
  const ps = execFileSync("ps", ["-axo", "pid,etime,command"], { encoding: "utf8", timeout: 15000 });
  for (const line of ps.split("\n")) {
    const m = /^\s*(\d+)\s+(\S+)\s+opencode\s+run\s+-s\s+(ses_[A-Za-z0-9]+)/.exec(line);
    if (!m) continue;
    const pid = Number(m[1]);
    if (pid === process.pid) continue;
    const minutes = etimeMinutes(m[2]);
    const tracked = RUNS.get(m[3]) || [...RUNS.values()].find((r) => r.pid === pid);
    if (tracked) continue; // handled above (either active or freshly killed)
    const limit = KILLZ ? 360 : 720;
    if (minutes >= limit) {
      incident(`reaping orphan opencode run pid ${pid} (${m[2]}) session ${m[3]}`);
      killRun(pid, "orphan run");
      killed++;
    }
  }
} catch {}

/* The desktop/CLI v2 stack keeps sessions in `session_v2` with explicit
   busy/idle bookkeeping (time_busy, time_idle, idle_outcome) and does not
   write to `message`/`part`. We only OBSERVE those here: a session that went
   busy, never went idle and has not been touched for >15 min is suspicious.
   We never auto-restart v2 sessions — the app owns their lifecycle. */
let v2Stuck = 0;
try {
  const rows = JSON.parse(sql(`
    select count(*) as c from session_v2 v
    where v.time_archived is null
      and (v.parent_id is null or v.parent_id = '')
      and v.idle_outcome is null
      and v.time_idle is null
      and v.time_busy is not null
      and (strftime('%s','now')*1000 - v.time_updated) > 900000
      and v.time_updated > (strftime('%s','now')-86400)*1000;`) || "[]");
  v2Stuck = Number(rows[0]?.c || 0);
} catch {}
if (v2Stuck > 0) log(`WARN ${v2Stuck} v2 session(s) marked busy but no row update for >15m (observe-only)`);

fs.writeFileSync(STATE, JSON.stringify(state, null, 2));
log(`done: ${candidates.length} managed sessions, ${restarted} restarted, ${killed} zombie runs killed, ${healed} services healed, ${new Set(Object.keys(state.sessions)).size} tracked, ${v2Stuck} v2 suspicious`);
