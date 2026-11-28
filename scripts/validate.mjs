#!/usr/bin/env node
// Validate a render job before handing it to Muse.
// Usage: node scripts/validate.mjs jobs/<job-id>

import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, basename, resolve } from "node:path";

const REQUIRED = ["brief.md", "script.md", "shots.json", "manifest.json"];
const TRANSITIONS = new Set(["cut", "dissolve", "fade", "fade to black", "whip", "match cut", "none"]);
const ASPECTS = new Set(["16:9", "9:16", "1:1", "4:5", "4:3", "21:9"]);
const RESOLUTIONS = new Set(["720p", "1080p", "1440p", "4k"]);
// Short ad lines sit below conversational pace on purpose; only flag the truly sparse.
const WPM_MIN = 70;
const WPM_MAX = 200;
const EPS = 0.05;

const errors = [];
const warnings = [];
const fail = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

const arg = process.argv[2];
if (!arg) {
  console.error("usage: node scripts/validate.mjs jobs/<job-id>");
  process.exit(2);
}

const dir = resolve(arg);
if (!existsSync(dir)) {
  console.error(`no such job folder: ${arg}`);
  process.exit(2);
}

// --- required files -------------------------------------------------------
for (const f of REQUIRED) {
  if (!existsSync(join(dir, f))) fail(`missing ${f}`);
}

const readJson = (f) => {
  const p = join(dir, f);
  if (!existsSync(p)) return null;
  try {
    return JSON.parse(readFileSync(p, "utf8"));
  } catch (e) {
    fail(`${f} is not valid JSON — ${e.message}`);
    return null;
  }
};

const shots = readJson("shots.json");
const manifest = readJson("manifest.json");

if (errors.length) {
  report();
  process.exit(1);
}

// --- identity -------------------------------------------------------------
const folderId = basename(dir);
if (shots.job_id !== folderId) fail(`shots.json job_id "${shots.job_id}" != folder "${folderId}"`);
if (manifest.job_id !== folderId) fail(`manifest.json job_id "${manifest.job_id}" != folder "${folderId}"`);

// --- shots ----------------------------------------------------------------
if (!Array.isArray(shots.shots) || shots.shots.length === 0) {
  fail("shots.json has no shots array");
} else {
  const seen = new Set();
  let cursor = 0;
  let totalWords = 0;
  let totalVoSeconds = 0;

  shots.shots.forEach((s, i) => {
    const at = `shots[${i}]${s.id ? ` (${s.id})` : ""}`;

    if (!s.id) fail(`${at}: missing id`);
    else if (seen.has(s.id)) fail(`${at}: duplicate id`);
    else seen.add(s.id);

    if (typeof s.in !== "number" || typeof s.out !== "number") {
      fail(`${at}: in/out must be numbers`);
      return;
    }
    if (s.out <= s.in) fail(`${at}: out (${s.out}) must be greater than in (${s.in})`);
    if (Math.abs(s.in - cursor) > EPS) {
      fail(`${at}: starts at ${s.in}s but previous shot ended at ${cursor}s (gap or overlap)`);
    }
    cursor = s.out;

    if (!s.visual || String(s.visual).trim().length < 8) fail(`${at}: visual description too short`);
    if (!s.vo || String(s.vo).trim().length === 0) warn(`${at}: no voice-over line`);
    if (s.transition && !TRANSITIONS.has(s.transition)) {
      fail(`${at}: unknown transition "${s.transition}" (allowed: ${[...TRANSITIONS].join(", ")})`);
    }
    if (s.transition === undefined) warn(`${at}: no transition set`);

    // speech density
    if (s.vo) {
      const words = String(s.vo).trim().split(/\s+/).length;
      const secs = s.out - s.in;
      const wpm = (words / secs) * 60;
      totalWords += words;
      totalVoSeconds += secs;
      if (wpm > WPM_MAX) fail(`${at}: ${wpm.toFixed(0)} wpm — too fast for ${secs}s, cut words or extend the shot`);
      if (wpm < WPM_MIN) warn(`${at}: ${wpm.toFixed(0)} wpm — slow, leaves dead air`);
    }
  });

  const declared = Number(shots.total_s);
  if (!Number.isFinite(declared)) fail("shots.json missing numeric total_s");
  else if (Math.abs(cursor - declared) > EPS) {
    fail(`shots run to ${cursor}s but total_s says ${declared}s`);
  }

  if (manifest.duration_target_s !== undefined && Math.abs(Number(manifest.duration_target_s) - cursor) > EPS) {
    fail(`manifest duration_target_s (${manifest.duration_target_s}s) != shots total (${cursor}s)`);
  }

  // --- manifest -----------------------------------------------------------
  if (!ASPECTS.has(manifest.aspect)) fail(`manifest aspect "${manifest.aspect}" not one of ${[...ASPECTS].join(", ")}`);
  if (!RESOLUTIONS.has(manifest.resolution)) fail(`manifest resolution "${manifest.resolution}" not one of ${[...RESOLUTIONS].join(", ")}`);
  if (!Number.isFinite(Number(manifest.fps)) || Number(manifest.fps) < 12 || Number(manifest.fps) > 60) {
    fail(`manifest fps "${manifest.fps}" must be between 12 and 60`);
  }
  if (!Array.isArray(manifest.deliverables) || manifest.deliverables.length === 0) {
    fail("manifest deliverables must list at least one output");
  }
  if (manifest.preview_first === true && !(Number(manifest.preview_seconds) > 0)) {
    warn("preview_first is true but preview_seconds is not set");
  }
  if (manifest.script_rev === "HEAD" || manifest.script_rev === undefined) {
    warn("manifest script_rev is not a commit SHA — outputs won't be traceable to a script version");
  }

  // --- summary ------------------------------------------------------------
  const overallWpm = (totalWords / totalVoSeconds) * 60;
  console.log(`job      ${folderId}`);
  console.log(`shots    ${shots.shots.length} over ${cursor}s`);
  console.log(`words    ${totalWords} (${overallWpm.toFixed(0)} wpm average)`);
  console.log(`format   ${manifest.aspect} ${manifest.resolution} @ ${manifest.fps}fps`);
  console.log(`outputs  ${(manifest.deliverables || []).join(", ")}`);
}

report();

function report() {
  for (const w of warnings) console.log(`warn  ${w}`);
  for (const e of errors) console.log(`FAIL  ${e}`);
  if (errors.length) {
    console.log(`\n${errors.length} error(s) — fix before handing to Muse.`);
    process.exitCode = 1;
  } else {
    console.log(`\nOK${warnings.length ? ` (${warnings.length} warning(s))` : ""} — safe to hand to Muse.`);
  }
}
