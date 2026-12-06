#!/usr/bin/env node
/**
 * wc-swarm.mjs — 3000-lane parallel agent grid.
 *
 *   node wc-swarm.mjs plan                 # (re)build 3000 lanes from roles × free models
 *   node wc-swarm.mjs enqueue --task "..." --lanes 6 [--dir /path]
 *   node wc-swarm.mjs run [--concurrency 4] [--limit 20] [--dry-run]
 *   node wc-swarm.mjs status
 *   node wc-swarm.mjs reset [--failed]
 *
 * Every executed lane is a real `opencode run --agent swarm-worker` session titled [WC],
 * so wc-session-guardian watches it and wc-model-sync keeps its model healthy.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";

const HOME = os.homedir();
const DIR = path.join(HOME, ".config/opencode");
const ROOT = path.join(DIR, "wc-swarm");
const SLOTS = path.join(ROOT, "slots");
const RES = path.join(ROOT, "results");
const REG = path.join(ROOT, "registry.json");
const LOGS = path.join(ROOT, "logs");
for (const d of [ROOT, SLOTS, RES, LOGS]) fs.mkdirSync(d, { recursive: true });

const argv = process.argv.slice(2);
const cmd = argv[0] || "status";
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const has = (k) => argv.includes(k);
const DRY = has("--dry-run");
const readJSON = (p, d = null) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };
const writeJSON = (p, v) => fs.writeFileSync(p, JSON.stringify(v, null, 2));

/* --------------------------------------------------------------- plan */
const ROLES = [
  "architect", "spec-architect", "backend", "frontend", "implementer", "clean-code",
  "tester", "database", "security", "bug-hunt", "performance", "devops", "critic",
  "designer", "orchestrator", "maestro", "scout", "sentinel", "provider-hunter",
  "blender-artist", "blender-director", "blender-world-architect", "media-fetcher",
  "image-gen", "video-director", "legal-egypt", "nour", "vision-lite", "freebuff",
];
function modelList() {
  const cfg = readJSON(path.join(DIR, "opencode.jsonc"), {});
  const st = readJSON(path.join(DIR, "wc-model-state.json"), { assignments: {} });
  const set = new Set(Object.values(st.assignments || {}));
  for (const a of Object.values(cfg.agent || {})) if (a.model) set.add(a.model);
  return [...set].filter((m) => !m.startsWith("cf-vision/") && !m.startsWith("ollama-local/red") && !m.startsWith("ollama-local/blue"));
}

function plan(total = 3000) {
  const models = modelList();
  if (!models.length) { console.error("no models — run wc-model-sync first"); process.exit(2); }
  const shards = Math.max(1, Math.ceil(total / (ROLES.length * models.length)));
  const slots = [];
  let n = 0;
  for (let s = 1; s <= shards && slots.length < total; s++) {
    for (const role of ROLES) {
      for (const model of models) {
        if (slots.length >= total) break;
        n++;
        slots.push({
          id: `wc-${String(n).padStart(4, "0")}`,
          role, model, shard: s,
          status: "idle", task: null, targetDir: null,
          createdAt: Date.now(), startedAt: null, finishedAt: null, exitCode: null,
        });
      }
    }
  }
  const reg = { createdAt: Date.now(), total: slots.length, roles: ROLES.length, models: models.length, shards, slots };
  writeJSON(REG, reg);
  console.log(`planned ${slots.length} lanes = ${ROLES.length} roles × ${models.length} models × ${shards} shards`);
}

/* ------------------------------------------------------------- enqueue */
function enqueue() {
  const task = arg("--task");
  const lanes = Number(arg("--lanes", "4"));
  const targetDir = arg("--dir", process.cwd());
  const reg = readJSON(REG);
  if (!reg) { console.error("no registry — run: wc-swarm.mjs plan"); process.exit(2); }
  if (!task) { console.error("--task is required"); process.exit(2); }
  const chosen = reg.slots.filter((s) => s.status === "idle").slice(0, lanes);
  if (!chosen.length) { console.error("no idle lanes"); process.exit(1); }
  for (const s of chosen) {
    s.status = "queued";
    s.task = task;
    s.targetDir = targetDir;
    const file = path.join(SLOTS, `${s.id}.json`);
    writeJSON(file, {
      id: s.id, role: s.role, model: s.model, shard: s.shard,
      goal: task, target_dir: targetDir,
      acceptance: "المهمة منفذة بالكامل، والتحقق مذكور في ملف النتيجة",
      output: path.join(RES, `${s.id}.md`),
    });
    s.slotFile = file;
  }
  writeJSON(REG, reg);
  console.log(`queued ${chosen.length} lanes: ${chosen.map((s) => s.id).join(", ")}`);
}

/* ----------------------------------------------------------------- run */
function run() {
  const conc = Number(arg("--concurrency", "4"));
  const limit = Number(arg("--limit", "1000"));
  const reg = readJSON(REG);
  if (!reg) { console.error("no registry"); process.exit(2); }
  const queued = reg.slots.filter((s) => s.status === "queued").slice(0, limit);
  if (!queued.length) { console.log("nothing queued"); return; }
  console.log(`running ${queued.length} lanes with concurrency ${conc}`);
  if (DRY) { queued.forEach((s) => console.log("would run", s.id, s.role, s.model)); return; }

  let i = 0, active = 0, done = 0;
  const save = () => writeJSON(REG, reg);
  return new Promise((resolve) => {
    const next = () => {
      if (i >= queued.length && active === 0) { save(); console.log(`done ${done}/${queued.length}`); return resolve(); }
      while (active < conc && i < queued.length) {
        const s = queued[i++]; active++;
        s.status = "running"; s.startedAt = Date.now(); save();
        const logFile = path.join(LOGS, `${s.id}.log`);
        const out = fs.openSync(logFile, "a");
        const prompt = `أنت عامل swarm. اقرأ ملف الـ slot: ${s.slotFile} ثم نفّذ المهمة بالكامل واكتب النتيجة في المسار المحدد فيها. لا تسأل أحدًا.`;
        const child = spawn("opencode", ["run", "--agent", "swarm-worker", "--model", s.model,
          "--title", `[WC] ${s.id} ${s.role}`, "--auto", prompt], {
          cwd: s.targetDir || process.cwd(), stdio: ["ignore", out, out],
          env: { ...process.env, WC_SLOT_ID: s.id, WC_SLOT_FILE: s.slotFile },
        });
        const timer = setTimeout(() => { try { child.kill("SIGTERM"); } catch {} }, 45 * 60 * 1000);
        child.on("exit", (code) => {
          clearTimeout(timer); fs.closeSync(out);
          s.exitCode = code; s.finishedAt = Date.now();
          s.status = code === 0 ? "done" : "failed";
          active--; done++; save();
          console.log(`${s.status === "done" ? "✓" : "✗"} ${s.id} (${s.role}) exit=${code}`);
          next();
        });
      }
    };
    next();
  });
}

/* -------------------------------------------------------------- status */
function status() {
  const reg = readJSON(REG);
  if (!reg) { console.log("no registry — run plan"); return; }
  const c = {};
  for (const s of reg.slots) c[s.status] = (c[s.status] || 0) + 1;
  console.log(`WC SWARM — ${reg.total} lanes | roles ${reg.roles} × models ${reg.models} × shards ${reg.shards}`);
  console.log(Object.entries(c).map(([k, v]) => `${k}: ${v}`).join("  |  "));
  const latest = reg.slots.filter((s) => s.finishedAt).sort((a, b) => b.finishedAt - a.finishedAt).slice(0, 5);
  for (const s of latest) console.log(`  ${s.status} ${s.id} ${s.role} — ${(s.task || "").slice(0, 60)}`);
}

function reset() {
  const reg = readJSON(REG);
  if (!reg) return;
  for (const s of reg.slots) {
    if (s.status === "failed" || (has("--all") && s.status !== "running")) {
      s.status = "idle"; s.task = null; s.targetDir = null;
      s.startedAt = null; s.finishedAt = null; s.exitCode = null;
    }
  }
  writeJSON(REG, reg);
  console.log("reset done");
}

switch (cmd) {
  case "plan": plan(Number(arg("--total", "3000"))); break;
  case "enqueue": enqueue(); break;
  case "run": await run(); break;
  case "status": status(); break;
  case "reset": reset(); break;
  default: console.log("commands: plan | enqueue --task .. --lanes N [--dir] | run [--concurrency N] | status | reset");
}
