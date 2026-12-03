#!/usr/bin/env node
// Builds Snoogle's data from content/*.md.
//
//   node tools/build.mjs                 verify every snippet with snailc, then write public/
//   node tools/build.mjs --only <file>   verify one content file and report; writes nothing
//   node tools/build.mjs --fresh         ignore cached snippet results
//   node tools/build.mjs --no-run        reuse cached results only (fails on a cache miss)
//   node tools/build.mjs --snailc <exe>  use this snailc instead of the one on PATH (or SNOOGLE_SNAILC)
//   --snailc-label "snailc 0.1.3+abc"    the name the site gives that compiler (or SNOOGLE_SNAILC_LABEL)
//
// Every snail block is compiled and run (or checked) by the real compiler, and its output is stored
// with the entry, so the site only ever shows code that works and output that is real.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { loadContent, loadContentPath, renderInline, inlineText, entryLinks, ContentError, parseFenceInfo } from "./content.mjs";
import { loadReference, loadExamples } from "./reference.mjs";
import { writePages } from "./pages.mjs";
import { previewBlock, previewShape } from "../public/js/render.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT = path.join(ROOT, "content");
const PUBLIC = path.join(ROOT, "public");
const CACHE = path.join(ROOT, ".cache", "snippets");
const WORK = path.join(os.tmpdir(), "snoogle-snippets");

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const option = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};
const only = option("--only");
const draft = flag("--draft"); // skip failing entries and warn on broken links, for previews
const fresh = flag("--fresh");
const noRun = flag("--no-run");
const jobsWanted = Number(option("--jobs")) || Math.max(2, Math.min(8, os.cpus().length - 2));
const SNAILC = option("--snailc") ?? process.env.SNOOGLE_SNAILC ?? "snailc";
const SNAILC_LABEL = option("--snailc-label") ?? process.env.SNOOGLE_SNAILC_LABEL;

const red = (s) => `\x1b[31m${s}\x1b[0m`;
const green = (s) => `\x1b[32m${s}\x1b[0m`;
const yellow = (s) => `\x1b[33m${s}\x1b[0m`;
const dim = (s) => `\x1b[2m${s}\x1b[0m`;

function snailcVersion() {
  try {
    return execFileSync(SNAILC, ["version"], { encoding: "utf8" }).trim();
  } catch {
    return null;
  }
}

// Part of every cache key: two builds of one version (a release and a later source build) can
// accept different programs, so an explicit compiler adds its size and time to the version, and its
// place, as the libraries it mounts by name are the ones beside it.
function snailcIdentity(version) {
  if (SNAILC === "snailc") return version;
  try {
    const st = fs.statSync(SNAILC);
    return `${version} ${st.size} ${st.mtimeMs} ${path.resolve(SNAILC).toLowerCase()}`;
  } catch {
    return version;
  }
}

// ---- Output cleanup -------------------------------------------------------------------------

const userName = os.userInfo().username;

// Removes machine-specific paths so outputs read the same everywhere and never leak a local
// folder: the snippet's work folder, and snailc's build cache (where arg(0) points).
function cleanOutput(text, workDir) {
  let t = text.replace(/\r\n/g, "\n");
  const variants = new Set([workDir, workDir.replaceAll("\\", "/")]);
  for (const v of variants) {
    const re = new RegExp(v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[\\\\/]?", "gi");
    t = t.replace(re, "");
  }
  t = t.replace(/[A-Za-z]:[\\/][^\s"'<>|]*?[\\/]snailc[\\/]builds[\\/][^\\/\s]+[\\/]/gi, "");
  t = t.replace(/\/[^\s"'<>|]*?\/snailc\/builds\/[^/\s]+\//g, "");
  return t.replace(/\s+$/, "");
}

// snailc test reports its steps on stderr. Keep the test results and the summary line, without
// the build steps or the times, which differ on every run.
function cleanTestOutput(text) {
  const lines = text
    .split("\n")
    .filter((l) => l.trim() && !/^\s*(Checking|Compiling|Testing|Fresh|Linking|Running|Built)\s/.test(l))
    .map((l) => l.replace(/\s{2,}[\d.]+ (ms|s)$/, ""));
  const indent = Math.min(...lines.map((l) => l.match(/^ */)[0].length));
  return lines.map((l) => l.slice(indent)).join("\n");
}

function leaksLocalPath(text) {
  return /[A-Za-z]:\\Users\\/i.test(text) || (userName && text.toLowerCase().includes(userName.toLowerCase()) && userName.length > 2) || /AppData/i.test(text);
}

// ---- Jobs -------------------------------------------------------------------------------------

// One job per program to verify: a single snail block, or all file= blocks of an entry together.
function collectJobs(entries) {
  const jobs = [];
  for (const entry of entries) {
    const projectBlocks = entry.blocks.filter((b) => b.type === "code" && b.file);
    for (const block of entry.blocks) {
      if (block.type !== "code" || block.lang !== "snail" || block.file || block.mode === "norun") continue;
      jobs.push({
        entry,
        attach: block,
        files: { "main.snail": block.code },
        mode: block.mode,
        args: block.args || [],
        stdin: block.stdin,
        lib: block.lib,
        exit: block.exit,
        where: `${entry.file}:${block.line}`,
      });
    }
    if (projectBlocks.length) {
      const files = {};
      let mode = "run";
      let args = [];
      let stdin;
      let lib;
      let exit;
      for (const b of projectBlocks) {
        if (files[b.file] !== undefined) throw new ContentError(entry.file, b.line, `file ${b.file} appears twice in entry ${entry.id}`);
        files[b.file] = b.code;
        if (b.mode) mode = b.mode;
        if (b.args) args = b.args;
        if (b.stdin !== undefined) stdin = b.stdin;
        if (b.lib) lib = b.lib;
        if (b.exit !== undefined) exit = b.exit;
      }
      if (!files["snail.toml"] && !files["main.snail"])
        throw new ContentError(entry.file, projectBlocks[0].line, `entry ${entry.id}: a project needs main.snail or snail.toml`);
      if (mode !== "norun")
        jobs.push({ entry, attach: projectBlocks[projectBlocks.length - 1], files, mode, args, stdin, lib, exit, project: true, where: `${entry.file}:${projectBlocks[0].line}` });
    }
  }
  return jobs;
}

// One job per builtin example (content/reference/examples.md).
function exampleJobs(examples) {
  return examples.map((x) => ({
    entry: { id: `builtin ${x.names.join(", ")}`, file: x.file },
    attach: x,
    files: { "main.snail": x.code },
    mode: x.mode,
    args: x.args || [],
    stdin: x.stdin,
    lib: x.lib,
    exit: x.exit,
    where: `${x.file}:${x.codeLine}`,
  }));
}

function jobKey(job, version) {
  const h = crypto.createHash("sha256");
  h.update(JSON.stringify({ files: job.files, mode: job.mode, args: job.args, stdin: job.stdin ?? null, lib: job.lib ?? null, version }));
  return h.digest("hex").slice(0, 24);
}

function runProcess(cmd, args, { cwd, input, timeoutMs }) {
  return new Promise((resolve) => {
    // A lib/game program runs 30 frames without a screen or speakers, then returns from its loop.
    const child = spawn(cmd, args, { cwd, windowsHide: true, env: { ...process.env, SNAIL_GAME_FRAMES: "30" } });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ code: -1, stdout, stderr: stderr + String(e), timedOut });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr, timedOut });
    });
    if (input !== undefined) child.stdin.end(input.endsWith("\n") ? input : input + "\n");
    else child.stdin.end();
  });
}

async function runJob(job, key) {
  const dir = path.join(WORK, key);
  fs.rmSync(dir, { recursive: true, force: true });
  for (const [name, code] of Object.entries(job.files)) {
    const file = path.join(dir, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, code.endsWith("\n") ? code : code + "\n");
  }
  const target = job.files["snail.toml"] !== undefined ? "." : "main.snail";
  // lib=base,math mounts several libraries.
  const libArgs = job.lib ? job.lib.split(",").flatMap((l) => ["--lib", l.trim()]) : [];
  let cmdArgs;
  // -q keeps snailc's build steps off stderr, which a program's own output must not share.
  if (job.mode === "check" || job.mode === "error") cmdArgs = ["check", "-q", ...libArgs, target];
  else if (job.mode === "test") cmdArgs = ["test", ...libArgs, target];
  else cmdArgs = ["run", "-q", ...libArgs, target, ...(job.args.length ? ["--", ...job.args] : [])];
  const r = await runProcess(SNAILC, cmdArgs, { cwd: dir, input: job.stdin, timeoutMs: 180000 });
  const stdout = cleanOutput(r.stdout, dir);
  // SDL's note when a game runs without a screen is not the program's output.
  let stderr = cleanOutput(r.stderr.replace(/^Installed Vulkan doesn't implement the VK_EXT_headless_surface extension\r?\n/m, ""), dir);
  if (job.mode === "test") stderr = cleanTestOutput(stderr);
  return { code: r.code, stdout, stderr, timedOut: r.timedOut };
}

// Decides whether a result is what the block promised, and what the site shows.
function judge(job, r) {
  const combined = [r.stdout, r.stderr].filter(Boolean).join("\n");
  const compileError = /:\d+:\d+: error:/.test(combined) || /^error:/m.test(combined);
  if (r.timedOut) return { ok: false, why: "timed out" };
  switch (job.mode) {
    case "run": {
      const want = job.exit ?? 0;
      if (compileError) return { ok: false, why: "did not compile" };
      if (r.code !== want) return { ok: false, why: `exited with ${r.code}, expected ${want}` };
      if (r.stderr && want === 0) return { ok: false, why: "wrote to stderr" };
      return { ok: true, show: { kind: "output", text: combined, exit: r.code } };
    }
    case "panics":
      if (compileError) return { ok: false, why: "did not compile" };
      if (r.code === 0 || !/panic/.test(r.stderr)) return { ok: false, why: "expected a panic" };
      return { ok: true, show: { kind: "panic", text: combined, exit: r.code } };
    case "error":
      if (!compileError) return { ok: false, why: "expected a compile error, but it compiled" };
      return { ok: true, show: { kind: "error", text: combined } };
    case "check":
      if (r.code !== 0 || compileError) return { ok: false, why: "snailc check failed" };
      return { ok: true, show: { kind: "check", text: "" } };
    case "test": {
      // exit=1 marks a block whose tests fail on purpose, to show what a failure looks like.
      const want = job.exit ?? 0;
      if (compileError) return { ok: false, why: "did not compile" };
      if (r.code !== want) return { ok: false, why: `snailc test exited with ${r.code}, expected ${want}` };
      if (!/\b(Tested|Failed)\b/.test(r.stderr)) return { ok: false, why: "snailc test printed no summary" };
      return { ok: true, show: { kind: "test", text: combined, exit: r.code } };
    }
    default:
      return { ok: false, why: `unknown mode ${job.mode}` };
  }
}

async function verify(jobs, version) {
  fs.mkdirSync(CACHE, { recursive: true });
  let ran = 0;
  let cached = 0;
  const failures = [];
  let next = 0;
  const total = jobs.length;
  const worker = async () => {
    while (next < jobs.length) {
      const job = jobs[next++];
      const key = jobKey(job, version);
      const cacheFile = path.join(CACHE, key + ".json");
      let r = null;
      if (!fresh && fs.existsSync(cacheFile)) {
        r = JSON.parse(fs.readFileSync(cacheFile, "utf8"));
        cached++;
      } else if (noRun) {
        failures.push({ job, why: "not in cache (--no-run)" });
        continue;
      } else {
        r = await runJob(job, key);
        ran++;
        if (!r.timedOut) fs.writeFileSync(cacheFile, JSON.stringify(r));
        process.stdout.write(dim(`  ran ${ran + cached}/${total}  ${job.where}\n`));
      }
      const verdict = judge(job, r);
      if (!verdict.ok) {
        failures.push({ job, why: verdict.why, r });
        fs.rmSync(cacheFile, { force: true });
        continue;
      }
      if (verdict.show.text && leaksLocalPath(verdict.show.text)) {
        failures.push({ job, why: "output contains a local path; change the snippet so it does not print one", r });
        continue;
      }
      job.attach.result = verdict.show;
      if (job.project) job.attach.project = Object.keys(job.files);
    }
  };
  await Promise.all(Array.from({ length: Math.min(jobsWanted, jobs.length || 1) }, worker));
  return { ran, cached, failures };
}

// ---- Assembly ---------------------------------------------------------------------------------

function codeIdentifiers(code) {
  const ids = new Set();
  const noComments = code.replace(/#.*$/gm, " ");
  for (const m of noComments.replace(/"(?:\\.|[^"\\])*"/g, " ").matchAll(/@?[A-Za-z_][A-Za-z0-9_]*/g)) ids.add(m[0]);
  return [...ids];
}

// An entry in its two published parts: the record in the search index, and the body that is
// fetched when the entry is shown.
function toPublicEntry(entry, categories) {
  const blocks = entry.blocks.map((b) => {
    if (b.type === "p") return { type: "p", html: renderInline(b.md) };
    if (b.type === "h") return { type: "h", html: renderInline(b.md), id: b.id };
    if (b.type === "note") return { type: "note", kind: b.kind, html: renderInline(b.md) };
    if (b.type === "list") return { type: "list", items: b.items.map((m) => renderInline(m)) };
    if (b.type === "table") return { type: "table", head: b.head.map((m) => renderInline(m)), rows: b.rows.map((r) => r.map((m) => renderInline(m))) };
    const out = { type: "code", lang: b.lang, code: b.code };
    if (b.file) out.file = b.file;
    if (b.title) out.title = b.title;
    if (b.mode && b.lang === "snail") out.mode = b.mode;
    if (b.args?.length) out.args = b.args;
    if (b.stdin !== undefined) out.stdin = b.stdin;
    if (b.lib) out.lib = b.lib;
    if (b.result) out.result = b.result;
    if (b.project) out.project = b.project;
    return out;
  });
  const prose = entry.blocks
    .filter((b) => b.type === "p" || b.type === "h" || b.type === "note" || b.type === "list")
    .map((b) => (b.type === "list" ? b.items.map(inlineText).join(" ") : inlineText(b.md)))
    .join(" ");
  const code = entry.blocks.filter((b) => b.type === "code").map((b) => b.code).join("\n");
  const summaryBlock = entry.blocks.find((b) => b.type === "p");
  const body = { id: entry.id, blocks };
  const bodyJson = JSON.stringify(body);
  const preview = previewBlock(blocks);
  const more = blocks.filter((b) => b.type === "code").length - (preview ? 1 : 0);
  const gotcha = blocks.find((b) => b.type === "note" && b.kind === "gotcha");
  const record = {
    id: entry.id,
    title: entry.title,
    category: entry.category,
    categoryLabel: categories.get(entry.category).label,
    level: entry.level,
    ...(entry.since ? { since: entry.since } : {}),
    ask: entry.ask,
    tags: entry.tags,
    see: entry.see,
    summary: renderInline(summaryBlock.md),
    summaryText: inlineText(summaryBlock.md),
    text: prose,
    idents: codeIdentifiers(code),
    ...(preview ? { preview: previewShape(preview) } : {}),
    ...(more > 0 ? { more } : {}),
    ...(gotcha ? { gotcha: gotcha.html } : {}),
    // The body's version, so a browser never pairs a new index with an old body from its cache.
    v: crypto.createHash("sha256").update(bodyJson).digest("hex").slice(0, 10),
  };
  return { record, body, bodyJson, preview };
}

function validateLinks(entries, reference) {
  const ids = new Set(entries.map((e) => e.id));
  const problems = [];
  for (const e of entries) {
    for (const s of e.see) if (!ids.has(s)) problems.push(`${e.file}:${e.line}: see: unknown entry '${s}' (in ${e.id})`);
    for (const b of e.blocks) {
      const mds = b.type === "list" ? b.items : b.md ? [b.md] : [];
      for (const md of mds) for (const id of entryLinks(md)) if (!ids.has(id)) problems.push(`${e.file}:${e.line}: link to unknown entry '#${id}' (in ${e.id})`);
    }
  }
  for (const r of reference) if (r.entry && !ids.has(r.entry)) problems.push(`reference ${r.name}: unknown entry '${r.entry}'`);
  return problems;
}

function report(failures) {
  for (const f of failures) {
    console.log(red(`\n✗ ${f.job.where}  [${f.job.entry.id}]  ${f.why}`));
    if (f.r) {
      const text = [f.r.stdout, f.r.stderr].filter(Boolean).join("\n");
      console.log(text.split("\n").slice(0, 25).map((l) => "    " + l).join("\n"));
    }
  }
}

async function main() {
  const found = snailcVersion();
  if (!found && !noRun) {
    console.error(red(`${SNAILC === "snailc" ? "snailc was not found on PATH" : `${SNAILC} did not run`}. Install Snail, or use --no-run with a filled cache.`));
    process.exit(2);
  }
  const version = SNAILC_LABEL ?? found;

  // --only content/reference/examples.md verifies the builtin examples alone.
  const examplesFile = path.join(CONTENT, "reference", "examples.md");
  const onlyExamples = only && path.resolve(only) === examplesFile;
  let parsed;
  let examples;
  try {
    parsed = onlyExamples ? [] : only ? [loadContentPath(only)] : loadContent(CONTENT);
    examples = only && !onlyExamples ? [] : loadExamples(examplesFile, parseFenceInfo);
  } catch (e) {
    if (e instanceof ContentError || e.file) {
      console.error(red(e.message));
      process.exit(1);
    }
    throw e;
  }

  const categories = new Map();
  const entries = [];
  for (const { category, entries: es } of parsed) {
    if (categories.has(category.id)) {
      console.error(red(`category id '${category.id}' is used by ${categories.get(category.id).file} and ${category.file}`));
      process.exit(1);
    }
    categories.set(category.id, category);
    entries.push(...es);
  }
  const seen = new Map();
  for (const e of entries) {
    if (seen.has(e.id)) {
      console.error(red(`${e.file}:${e.line}: duplicate id '${e.id}' (first in ${seen.get(e.id)})`));
      process.exit(1);
    }
    seen.set(e.id, `${e.file}:${e.line}`);
  }

  let jobs;
  try {
    jobs = collectJobs(entries);
  } catch (e) {
    if (e instanceof ContentError) {
      console.error(red(e.message));
      process.exit(1);
    }
    throw e;
  }
  jobs.push(...exampleJobs(examples));
  console.log(`${entries.length} entries in ${categories.size} categories and ${examples.length} builtin examples, ${jobs.length} programs to verify (${version ?? "no snailc"})`);
  const { ran, cached, failures } = await verify(jobs, snailcIdentity(found));
  report(failures);

  const reference = only ? [] : loadReference(path.join(CONTENT, "reference"));
  // Each builtin's example, by name; a card knows it has one, and the examples load on demand.
  const exampleByName = new Map();
  for (const x of examples) {
    if (!x.result) continue;
    const ex = { code: x.code, result: x.result, ...(x.lib ? { lib: x.lib } : {}), ...(x.args ? { args: x.args } : {}), ...(x.stdin !== undefined ? { stdin: x.stdin } : {}), ...(x.noteHtml ? { note: x.noteHtml } : {}) };
    for (const n of x.names) {
      if (exampleByName.has(n)) console.log(yellow(`! ${x.file}:${x.line}: a second example for ${n}`));
      exampleByName.set(n, ex);
    }
  }
  if (!only) {
    for (const c of reference) if (exampleByName.has(c.name)) c.ex = 1;
    const without = [...new Set(reference.filter((c) => c.kind === "builtin" && !c.ex).map((c) => c.name))];
    if (without.length) console.log(yellow(`! ${without.length} builtins have no example in content/reference/examples.md: ${without.join(" ")}`));
    const unknown = [...exampleByName.keys()].filter((n) => !reference.some((c) => c.name === n));
    if (unknown.length) console.log(yellow(`! examples for names with no card: ${unknown.join(" ")}`));
  }
  const linkProblems = only ? [] : validateLinks(entries, reference);
  for (const p of linkProblems) console.log(yellow(`! ${p}`));
  if (only) {
    // A single file cannot see other files' ids, so report its unknown links as hints only.
    const ids = new Set(entries.map((e) => e.id));
    const external = new Set();
    for (const e of entries) for (const s of e.see) if (!ids.has(s)) external.add(s);
    if (external.size) console.log(dim(`  links to other files (checked by the full build): ${[...external].join(", ")}`));
  }

  if (flag("--show")) {
    for (const job of jobs) {
      if (!job.attach.result) continue;
      console.log(dim(`\n── ${job.entry.id}  ${job.where}  [${job.mode}]`));
      console.log(job.attach.result.text || dim("(no output)"));
    }
  }

  const summary = `${jobs.length - failures.length}/${jobs.length} programs verified (${ran} ran, ${cached} cached)`;
  if (failures.length && !draft) {
    console.log(red(`\n${summary}; ${failures.length} failed`));
    process.exit(1);
  }
  console.log(failures.length ? yellow(`${summary}; draft: leaving out ${failures.length} failing`) : green(summary));
  if (only) return;
  if (linkProblems.length && !draft) {
    console.log(red(`${linkProblems.length} broken links`));
    process.exit(1);
  }

  const dropped = new Set(failures.map((f) => f.job.entry.id));
  const kept = entries.filter((e) => !dropped.has(e.id));
  if (draft) {
    const ids = new Set(kept.map((e) => e.id));
    for (const e of kept) e.see = e.see.filter((s) => ids.has(s));
  }
  const cats = [...categories.values()].sort((a, b) => a.order - b.order).map(({ id, label, blurb, icon }) => ({ id, label, blurb, icon, count: kept.filter((e) => e.category === id).length }));
  const ordered = [...cats].flatMap((c) => kept.filter((e) => e.category === c.id));
  const published = ordered.map((e) => toPublicEntry(e, categories));
  const data = {
    name: "Snoogle",
    language: "Snail",
    snailc: version,
    built: new Date().toISOString().slice(0, 10),
    categories: cats,
    entries: published.map((p) => p.record),
    reference,
  };
  const dataDir = path.join(PUBLIC, "data");
  fs.rmSync(path.join(dataDir, "e"), { recursive: true, force: true });
  fs.mkdirSync(path.join(dataDir, "e"), { recursive: true });
  fs.rmSync(path.join(dataDir, "snoogle.json"), { force: true }); // the single file it used to be
  const json = JSON.stringify(data);
  fs.writeFileSync(path.join(dataDir, "index.json"), json);
  let bodyBytes = 0;
  for (const p of published) {
    fs.writeFileSync(path.join(dataDir, "e", `${p.record.id}.json`), p.bodyJson);
    bodyBytes += p.bodyJson.length;
  }
  // The program every search result shows, in one file the site loads beside the index, so results
  // draw whole as you type instead of waiting on one body per result. Each carries its body's
  // version: the two files are fetched together, and a browser holding an older copy of this one
  // must not pair it with a newer index.
  const previews = Object.fromEntries(published.filter((p) => p.preview).map((p) => [p.record.id, { v: p.record.v, block: p.preview }]));
  const previewJson = JSON.stringify(previews);
  fs.writeFileSync(path.join(dataDir, "previews.json"), previewJson);
  const exampleJson = JSON.stringify(Object.fromEntries(exampleByName));
  fs.writeFileSync(path.join(dataDir, "builtins.json"), exampleJson);
  const bodies = new Map(published.map((p) => [p.record.id, p.body]));
  const pages = writePages(PUBLIC, data, bodies, Object.fromEntries(exampleByName));
  const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
  console.log(green(`wrote public/data/index.json (${kb(json.length)}), previews.json (${kb(previewJson.length)}), ${published.length} entry bodies (${kb(bodyBytes)}), ${exampleByName.size} builtin examples (${kb(exampleJson.length)}) and ${pages} pages`));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
