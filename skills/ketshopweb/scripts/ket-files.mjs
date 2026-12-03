#!/usr/bin/env node
// ket-files — pull / push a Ketshopweb shop folder (Agent Files) with one short command.
//
//   node ket-files.mjs pull  <url> [dir]     download into dir (new folder, or update the one you have)
//   node ket-files.mjs since [dir]           print the snapshotId to pass to files_pull({ since })
//   node ket-files.mjs push  <url> [dir]     send dir (dry run or real — decided by the link you asked for)
//
// <url> is the link returned by the MCP tools files_pull / files_push. It carries a short-lived
// token: this script never prints it and never writes it to a file. Instead of an argument you
// can pass "-" (read the link from stdin) or set KET_URL.
// dir defaults to ./my-shop. Needs Node 18+ and the `tar` command (macOS, Linux, Windows 10+).
// No dependencies. Exit code: 0 = done · 1 = the server refused (problems listed) · 2 = usage / local error.

import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'

const KET_ROOTS = ['pages', 'components', 'site']
const MAX_ARCHIVE = 64 * 1024 * 1024

const say = (s = '') => process.stdout.write(`${s}\n`)
const fail = (msg, code = 2) => {
  process.stderr.write(`ket-files: ${msg}\n`)
  process.exit(code)
}

function usage() {
  say(`usage:
  ket-files pull  <url> [dir] [--force]   link from files_pull()  (inside an existing folder: files_pull({ since }))
  ket-files since [dir]                   snapshotId of the folder, for files_pull({ since })
  ket-files push  <url> [dir]             link from files_push({ dryRun: true }) or files_push()
<url>: the link, "-" to read it from stdin, or leave it out and set KET_URL.  dir: default ./my-shop`)
}

async function readStdin() {
  let s = ''
  for await (const c of process.stdin) s += c
  return s.trim()
}

/** link + folder from the arguments · the link is checked but never echoed */
async function linkAndDir(args, kind) {
  const rest = args.filter((a) => !a.startsWith('--'))
  const given = rest[0] === '-' || /^https?:\/\//i.test(rest[0] ?? '')
  const raw = rest[0] === '-' ? await readStdin() : given ? rest[0] : process.env.KET_URL
  const dir = resolve((given ? rest[1] : rest[0]) ?? 'my-shop')
  if (!raw) fail(`no link — call the MCP tool files_${kind} first and pass its "url"`)
  let url
  try {
    url = new URL(raw)
  } catch {
    fail('the link is not a URL — pass the "url" value from the tool answer unchanged')
  }
  const local = url.hostname === 'localhost' || url.hostname.endsWith('.localhost') || url.hostname === '127.0.0.1'
  if (url.protocol !== 'https:' && !local) fail('the link must be https')
  if (!url.pathname.endsWith(`/files/${kind}`)) {
    const other = kind === 'pull' ? 'push' : 'pull'
    fail(
      url.pathname.endsWith(`/files/${other}`)
        ? `this is a ${other} link — ${kind} needs the link from files_${kind}`
        : `this does not look like a files_${kind} link`,
    )
  }
  return { url, dir }
}

const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}
const snapshotOf = (dir) => readJson(join(dir, '.ket', 'state.json'))?.snapshotId ?? null

/** a server error body without leaking anything of ours */
async function bodyText(res) {
  const t = (await res.text()).slice(0, 2000)
  try {
    const j = JSON.parse(t)
    return j.error ?? j.message ?? t
  } catch {
    return t
  }
}

function tar(args, opts = {}) {
  return new Promise((done, bad) => {
    const p = spawn('tar', args, { stdio: [opts.input ? 'pipe' : 'ignore', opts.capture ? 'pipe' : 'inherit', 'inherit'] })
    const out = []
    if (opts.capture) p.stdout.on('data', (c) => out.push(c))
    p.on('error', () => bad(new Error('the `tar` command was not found')))
    p.on('close', (code) => (code === 0 ? done(Buffer.concat(out)) : bad(new Error(`tar exited with ${code}`))))
    if (opts.input) p.stdin.end(opts.input)
  })
}

/** files of the Ket part of the folder (ket.json + pages / components / site), "/"-separated */
function ketFiles(dir) {
  const out = []
  const walk = (rel) => {
    for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
      const r = `${rel}/${e.name}`
      if (e.isDirectory()) walk(r)
      else out.push(r)
    }
  }
  for (const root of KET_ROOTS) if (existsSync(join(dir, root))) walk(root)
  if (existsSync(join(dir, 'ket.json'))) out.push('ket.json')
  return out
}

/** delete local Ket files that the server no longer has (.ket/files.txt) — never .git or your own files */
function cleanup(dir) {
  const manifest = join(dir, '.ket', 'files.txt')
  if (!existsSync(manifest)) return 0
  const keep = new Set(readFileSync(manifest, 'utf8').split('\n').filter(Boolean))
  let removed = 0
  for (const f of ketFiles(dir)) {
    if (keep.has(f) || /\.remote\.[^/]+$/.test(f)) continue
    rmSync(join(dir, f), { force: true })
    removed++
  }
  const prune = (rel) => {
    const abs = join(dir, rel)
    if (!existsSync(abs) || !statSync(abs).isDirectory()) return
    for (const e of readdirSync(abs, { withFileTypes: true })) if (e.isDirectory()) prune(`${rel}/${e.name}`)
    if (readdirSync(abs).length === 0 && rel.includes('/')) rmdirSync(abs)
  }
  for (const root of KET_ROOTS) prune(root)
  return removed
}

/** uncommitted edits under git — an update would overwrite them */
function dirtyFiles(dir) {
  if (!existsSync(join(dir, '.git'))) return null
  const r = spawnSync('git', ['-C', dir, 'status', '--porcelain', '--', ...KET_ROOTS, 'ket.json'], { encoding: 'utf8' })
  if (r.status !== 0) return null
  return r.stdout.split('\n').filter(Boolean)
}

async function pull(args) {
  const { url, dir } = await linkAndDir(args, 'pull')
  const update = existsSync(join(dir, '.ket', 'state.json'))
  if (update && !args.includes('--force')) {
    const dirty = dirtyFiles(dir)
    if (dirty?.length)
      fail(
        `${dirty.length} uncommitted change(s) in ${dir} — a pull overwrites the files it sends. Commit or push first, or repeat with --force.\n` +
          dirty.slice(0, 10).join('\n'),
      )
  }
  const res = await fetch(url, { redirect: 'error' }).catch(() => fail('cannot reach the server'))
  if (!res.ok) fail(`the server answered ${res.status}: ${await bodyText(res)} — links live 10 minutes; ask files_pull for a new one`, 1)
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length > MAX_ARCHIVE) fail('the archive is larger than expected — nothing was written')
  mkdirSync(dir, { recursive: true })
  await tar(['-xzf', '-', '-C', dir], { input: buf }).catch((e) => fail(e.message))
  const removed = cleanup(dir)
  const info = readJson(join(dir, '.ket', 'pull.json')) ?? {}
  say(`pulled into ${dir}`)
  say(`  mode: ${info.mode ?? (update ? 'update' : 'full')} · files received: ${info.sent ?? '?'} of ${info.total ?? '?'}${removed ? ` · deleted locally (gone on the server): ${removed}` : ''}`)
  say(`  snapshotId: ${snapshotOf(dir) ?? '(missing)'}`)
  if (update && info.mode === 'full') say('  note: this was a full pull (no "since" given, or the server no longer keeps that snapshot — 7 days)')
  say(update ? '  next: review the changes (git diff), then keep editing' : '  next: read AGENTS.md in the folder before editing')
}

function since(args) {
  const dir = resolve(args.find((a) => !a.startsWith('--')) ?? 'my-shop')
  const id = snapshotOf(dir)
  if (!id) fail(`${dir} has no .ket/state.json — pull first`)
  say(id)
}

const at = (p) => `${p.path}${p.line ? `:${p.line}${p.col ? `:${p.col}` : ''}` : ''}`

async function push(args) {
  const { url, dir } = await linkAndDir(args, 'push')
  if (!snapshotOf(dir)) fail(`${dir} has no .ket/state.json — it is not a pulled folder`)
  const body = await tar(['-czf', '-', '-C', dir, '--exclude', '.git', '--exclude', '*.remote.*', '.'], { capture: true }).catch((e) =>
    fail(e.message),
  )
  const res = await fetch(url, { method: 'POST', body, redirect: 'error', headers: { 'content-type': 'application/gzip' } }).catch(() =>
    fail('cannot reach the server'),
  )
  const text = await res.text()
  let r
  try {
    r = JSON.parse(text)
  } catch {
    fail(`the server answered ${res.status}: ${text.slice(0, 500)} — a push link works once and lives 10 minutes; ask files_push for a new one`, 1)
  }
  if (r.ok === false || !res.ok) {
    const problems = Array.isArray(r.problems) ? r.problems : []
    say(`REFUSED — nothing was saved (${problems.length} problem${problems.length === 1 ? '' : 's'})`)
    for (const p of problems) {
      say(`  ${at(p)}  [${p.rule}]  ${p.message}`)
      if (p.remote?.path && typeof p.remote.content === 'string' && safeRel(p.remote.path)) {
        writeFile(dir, p.remote.path, p.remote.content)
        say(`    server version written to ${p.remote.path} — merge it into your file, pull, push again`)
      }
    }
    if (!problems.length) say(`  ${r.error ?? r.message ?? `status ${res.status}`}`)
    say('  next: fix every problem, ask files_push for a NEW link (this one is used up), run push again')
    process.exit(1)
  }
  if (r.dryRun) {
    say('DRY RUN OK — nothing was saved')
    summary(r)
    say('  next: call files_push() (no dryRun) and run push again with the new link')
    return
  }
  let wrote = 0
  for (const [path, content] of Object.entries(r.refresh ?? {})) {
    if (!safeRel(path) || typeof content !== 'string') continue
    writeFile(dir, path, content)
    wrote++
  }
  say('SAVED AS DRAFT — the live site has not changed (publishing is a separate step)')
  summary(r)
  if (wrote) say(`  folder refreshed: ${wrote} file(s) · snapshotId: ${r.snapshotId ?? snapshotOf(dir)}`)
  else say('  the server could not prepare the next snapshot — pull again before the next push')
}

/** what changed, in the shape of the tool answer — unknown keys are printed as JSON so nothing is hidden */
function summary(r) {
  for (const p of r.changed ?? []) say(`  page ${p.pageKey} · ${p.ops} change(s)${p.previewUrl ? `\n    preview: ${p.previewUrl}` : ''}`)
  const rest = { ...r }
  for (const k of ['ok', 'dryRun', 'changed', 'refresh', 'snapshotId', 'note']) delete rest[k]
  if (Object.keys(rest).length) say(`  ${JSON.stringify(rest)}`)
  if (!(r.changed ?? []).length && !Object.keys(rest).length) say('  no differences from the server')
}

/** a relative path that stays inside the folder */
const safeRel = (p) => typeof p === 'string' && p !== '' && !p.startsWith('/') && !/^[A-Za-z]:/.test(p) && !p.split(/[\\/]/).includes('..')

function writeFile(dir, rel, content) {
  const abs = join(dir, ...rel.split('/'))
  if (!abs.startsWith(dir + sep)) return
  mkdirSync(dirname(abs), { recursive: true })
  writeFileSync(abs, content)
}

const [cmd, ...args] = process.argv.slice(2)
if (cmd === 'pull') await pull(args)
else if (cmd === 'push') await push(args)
else if (cmd === 'since') since(args)
else {
  usage()
  process.exit(cmd === undefined || cmd === 'help' || cmd === '--help' ? 0 : 2)
}
