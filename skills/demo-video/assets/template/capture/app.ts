/**
 * Starts the app for filming from the same state every run, so a resumed or partial re-film behaves
 * like the first take (an "Approve" clicked last run is not already approved this run).
 *
 * The seeded database is built once and cached in demo/.cache/pristine; each run gets an APFS clone of it
 * (`cp -c`, instant) in demo/.cache/run, and the server is started against that clone. The developer's own
 * database is never touched. Adapt the three ADAPT lines; if filming changes no state, keep the file
 * and make startApp() just wait for an already-running server.
 *
 *   pnpm app    start it by hand on a fresh clone to look around
 */
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const DEMO = new URL('..', import.meta.url).pathname
const REPO = join(DEMO, '..')
const PRISTINE = join(DEMO, '.cache', 'pristine')
const RUN = join(DEMO, '.cache', 'run')

export const PORT = Number(new URL(process.env.DEMO_BASE ?? 'http://127.0.0.1:3000').port || 3000)

// ADAPT: build the seeded DB into `dir` (run once, then cached)
const SEED = (dir: string) => ({ cmd: 'pnpm', args: ['db:seed'], env: { DATABASE_URL: `file:${join(dir, 'app.db')}` } })
// ADAPT: start the server against the DB in `dir` on PORT
const SERVE = (dir: string) => ({ cmd: 'pnpm', args: ['start', '--port', String(PORT)], env: { DATABASE_URL: `file:${join(dir, 'app.db')}` } })
// ADAPT: URL that answers 200 once the app is ready
const READY = `http://127.0.0.1:${PORT}/`

function pristine() {
  if (existsSync(PRISTINE) && readdirSync(PRISTINE).length) return
  console.log('building the pristine demo database (once)…')
  rmSync(PRISTINE, { recursive: true, force: true })
  mkdirSync(PRISTINE, { recursive: true })
  const s = SEED(PRISTINE)
  execFileSync(s.cmd, s.args, { cwd: REPO, env: { ...process.env, ...s.env }, stdio: 'inherit' })
}

async function up(url: string, ms: number) {
  const until = Date.now() + ms
  while (Date.now() < until) {
    try {
      if ((await fetch(url)).ok) return
    } catch {}
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error(`the app did not come up at ${url}`)
}

/** Fresh DB clone + server; returns a stop function. */
export async function startApp(): Promise<() => void> {
  pristine()
  rmSync(RUN, { recursive: true, force: true })
  mkdirSync(RUN, { recursive: true })
  for (const f of readdirSync(PRISTINE)) execFileSync('cp', ['-c', '-R', join(PRISTINE, f), join(RUN, f)])
  // a server already on the port is someone else's (often the developer's own): pick another port instead
  try {
    execFileSync('lsof', ['-t', '-i', `:${PORT}`, '-sTCP:LISTEN'])
    throw new Error(`port ${PORT} is busy; set DEMO_BASE in demo/.env to a free port`)
  } catch (e) {
    if ((e as Error).message.startsWith('port')) throw e // lsof exits 1 when the port is free
  }
  const s = SERVE(RUN)
  const server = spawn(s.cmd, s.args, { cwd: REPO, env: { ...process.env, ...s.env }, stdio: ['ignore', 'ignore', 'inherit'] })
  const stop = () => {
    if (server.exitCode === null) server.kill('SIGTERM')
  }
  process.on('exit', stop)
  await up(READY, 60_000)
  return stop
}

if (process.argv[1]?.endsWith('app.ts')) {
  startApp().then(() => console.log(`app on http://127.0.0.1:${PORT}/ (fresh demo DB), Ctrl-C to stop`))
}
