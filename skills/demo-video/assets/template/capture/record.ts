/**
 * The story, filmed. Replace the example below with the shot list, then run `pnpm make`: it films only
 * the clips that changed or are missing. By hand: `pnpm record`, or `ONLY=result,share pnpm record`.
 *
 * Each roll(page, name, who) starts a clip; narration lines in voice/lines.json point at these names.
 * Voice first: fill(name) pads each clip to its voiced line (voice/manifest.json), so lines never overlap
 * and nothing waits longer than it needs. End every clip with fill(name) after its last action.
 * Everything between cut() and the next roll() is off camera: wait for slow things (model calls, builds) there.
 */
import 'dotenv/config'
import { readFileSync } from 'node:fs'
import { chromium, type Page } from 'playwright'
import { startApp } from './app'
import { DPR, SIZE, StopEarly, click, cut, drain, fillTo, finish, hold, moveTo, point, prepare, roll, type } from './film'

const BASE = process.env.DEMO_BASE ?? 'http://127.0.0.1:3000'

// --- how long each clip has to last: its narration (+ offset), plus a short breath ------------------
type Line = { id: string; clip: string; offset?: number; after?: string; text: string }
const LINES: Line[] = JSON.parse(readFileSync(new URL('../voice/lines.json', import.meta.url), 'utf8'))
const VOICE: Record<string, { seconds: number }> = JSON.parse(readFileSync(new URL('../voice/manifest.json', import.meta.url), 'utf8'))
const TAIL = 0.35
/** Seconds the clip must run so its lines finish on it (lines chained with `after` play over the held last frame). */
function need(clip: string) {
  return LINES.filter((l) => l.clip === clip && !l.after).reduce((a, l) => {
    const s = VOICE[l.id]?.seconds ?? l.text.split(/\s+/).length / 2.5
    return Math.max(a, (l.offset ?? 0.3) + s + TAIL)
  }, 0)
}
/** Hold until the clip covers its narration; `reserve` leaves seconds for actions still to come. */
const fill = (clip: string, reserve = 0) => fillTo(need(clip), reserve)

async function settle(page: Page) {
  await page.waitForLoadState('networkidle')
  await page.evaluate('document.fonts.ready')
}

async function main() {
  const stopApp = await startApp()
  const browser = await chromium.launch()
  try {
    const ctx = await browser.newContext({ viewport: SIZE, deviceScaleFactor: DPR })
    await prepare(ctx)
    const page = await ctx.newPage()
    page.on('dialog', (d) => d.accept())

    // load off camera, park the cursor somewhere neutral
    await page.goto(`${BASE}/`)
    await settle(page)
    await moveTo(page, 720, 380)

    // 1. start ---------------------------------------------------------------------------------
    await roll(page, 'start', 'Admin')
    await hold(800)
    await click(page, page.getByRole('link', { name: 'New' }))
    await type(page, page.getByLabel('Title'), 'Medical convoy at Checkpoint 7', { cps: 26, lead: 8 })
    await type(page, page.locator('textarea').first(), 'A long paragraph of plain-language description…', { cps: 420, lead: 20 })
    await fill('start', 1.2) // keep ~1 s for the click below
    await click(page, page.getByRole('button', { name: 'Generate' }))
    await fill('start') // a reserve alone can come up short: always end on fill()
    await cut()

    // the slow part happens off camera; retry here if it is flaky
    await page.getByText('Ready').waitFor({ timeout: 180_000 })

    // 2. result --------------------------------------------------------------------------------
    await roll(page, 'result', 'Admin')
    await hold(1200)
    // ... point at things the narration talks about, scroll, edit ...
    await fill('result')
    await cut()

    // 3. the other side (a second context = a second user) --------------------------------------
    const other = await browser.newContext({ viewport: SIZE, deviceScaleFactor: DPR })
    await prepare(other)
    const p2 = await other.newPage()
    await p2.goto(`${BASE}/shared`)
    await settle(p2)
    await roll(p2, 'share', 'User')
    await point(p2, p2.locator('main'))
    await fill('share')
    await cut()

    await finish()
  } catch (e) {
    if (e instanceof StopEarly) await finish() // every remaining clip keeps its file
    else {
      await drain() // keep the clips already filmed, so the next run resumes after them
      throw e
    }
  } finally {
    await browser.close()
    stopApp()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
