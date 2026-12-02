---
name: demo-video
description: 'Make a narrated product demo video of a web app in a calm "showing a colleague my screen" style. Playwright films the real app with a visible cursor and human-paced typing, Remotion lays the footage on a paper background with whose-screen tags, a few gentle zooms, a held last frame and a fade-in end card, and ElevenLabs reads a casual narration. Subtitles ship as a separate .srt, never burned in. No music by default. The pipeline is resumable: a break never forces a full reshoot. Use this whenever the user wants a demo video, product walkthrough, screen recording with voice-over, hackathon submission video, pitch or launch video, or explainer for a web project, even if they don''t name Remotion, Playwright or ElevenLabs. It also covers re-cutting, re-voicing or restyling an existing demo made this way.'
---

# Demo video

This skill reproduces a demo style that was built for a hackathon project and sent to a client. It has two parts:
- the look and sound, described here and in `references/style.md`
- a starter project in `assets/template/` that already implements that look and a resumable pipeline

Copy the template into the target repo as `demo/`, adapt it, and spend your effort on the story, the seed data and the narration. The rendering is already solved.

## What the result looks like

- 1920×1080, 30 fps, about 2 minutes. H.264 at CRF 20, which keeps a 2-minute video under ~25 MB so it can go by email.
- The real app, filmed at 1× speed. The slow parts (model calls, page loads) are cut out instead of sped up, because speed-ups looked rushed.
- The footage fills an inset box with rounded corners on a warm paper background taken from the app's own palette. Nothing covers the UI.
  - With more than one role, a slim strip below the box holds a small uppercase mono tag ("TRAINER VIEW" / "TRAINEE VIEW").
- Subtitles go only in `out/walkthrough.srt`, next to the video. They are never burned in.
- Hard cuts between windows. The camera stays wide, with at most a couple of eased 1.25× zooms, and only where the narration is about text too small to read.
- The last frame holds under the closing narration. Then an end card fades in: the product's logo (or a big serif title), one plain tagline, small mono credit line.
- Voice: ElevenLabs `eleven_v3`, premade voice Jessica. The tone is casual, like walking a colleague through it. No music.

Read `references/style.md` before writing the narration or touching layout, timing or zoom. It has every number, plus the reasoning behind the choices the original users made (several came from their direct feedback).

## The pipeline: `pnpm make`

`pnpm make` (in `demo/`) is the whole loop: **voice → film → render → srt**, each stage skipped when nothing it reads has changed (stamps in `.cache/stamps.json`).

- **voice**: only lines whose text changed are re-voiced.
- **film**: only clips that are stale or missing. A clip's fingerprint covers its own block of `record.ts`, its narration lines and their voiced lengths, `film.ts`, `app.ts`, and the app's UI files (`APP_UI` in `make.ts`). A crash leaves the unfinished clip missing and keeps the finished ones, and filming stops early once no later clip needs re-shooting.
- **render**: only when `src/`, the footage, the voice or the lines changed.

When anything breaks, fix it and run `pnpm make` again: it resumes. Force a stage with `pnpm make --film=cite,french` or `pnpm make --render`. Never re-shoot the whole video to fix one clip.

When running it in the background, run `pnpm make` unfiltered with `NODE_OPTIONS=--no-deprecation` and watch its output file; piping it through `grep` buffers every line until it exits.

## Workflow

### 1. Pin down the story (short)

Work out what you can from the repo:
- what the app does
- who the user roles are
- the one flow that shows the value
- the brand colours, fonts and logo assets
- any submission rules: a hackathon README often caps the video length (2 min is common)

Film what the real app does. A pitch script or a design prototype may show features the shipped app doesn't have; check the code before putting a moment in the story.

Ask the user only for what you can't infer: the audience, anything that must or must not appear, the end card text, and whether there's an ElevenLabs key (often reused from another project's `.env`; copy only the key line). Defaults: 16:9, about 2 min, English, no music, the casual voice.

Then write a **shot list**: a table with clip name, whose screen, what happens on screen, and the narration line. Show it to the user before you film. Re-filming is the expensive step, and the narration is what users push back on most.

Check the length before showing it. Every later step grows with it, so this is the cheapest place to save time:
- About 2.5 words per second, so a 2-minute video is about 300 words in about 10 lines.
- If the story needs more than about 4 minutes, cut it to one flow, or propose separate chapter videos (each its own `demo/` render) instead of one long one. Don't narrate every screen or step of a pipeline.

Write the narration straight into `voice/lines.json` format when you scaffold, so voicing can start the moment the user approves it.

### 2. Scaffold

```bash
cp -R ~/.claude/skills/demo-video/assets/template <project>/demo
cd <project>/demo && mv gitignore .gitignore
pnpm install && pnpm exec playwright install chromium
cp .env.example .env   # ELEVENLABS_API_KEY=..., DEMO_BASE=...
```

Adapt `src/theme.ts` to the product's palette and fonts. Read them from the app's CSS variables or Tailwind config, so the video and the product look like one thing. Fonts load through `@remotion/google-fonts` in `src/fonts.ts`. Set `APP_UI` in `make.ts` to the app's UI source folders.

Keep the composition id (`Walkthrough`) different from every folder name in `demo/`. On macOS, `remotion render Recording` once resolved to a folder called `recording/`.

### 3. Seed data and the app launcher: `capture/app.ts`

Film against a throwaway database with realistic, specific seed data: named people, plausible content, and a list page that looks lived-in. Concrete names are what make the narration feel like a real walkthrough ("Amira opens with the tea…").

`record.ts` starts the app itself through `capture/app.ts`: the seeded DB is built once into `.cache/pristine`, and every run gets a fresh APFS clone of it. Every take, and every resumed take, then starts from the same state; an action like "Approve" stops being repeatable the moment the DB keeps it. Adapt its three `ADAPT` lines. The developer's own database is never touched. `pnpm app` starts it by hand to look around.

If the port in `DEMO_BASE` is busy, it's usually the developer's own server: pick another port.

If the app calls an LLM or anything else slow or flaky, plan on doing retries *off camera* (see step 5).

### 4. Voice first: `voice/lines.json`

Each line looks like `{ "id", "clip", "offset", "text" }`. The line starts `offset` seconds (default 0.3) after its clip starts, so the picture changes first and the voice follows. A line with `"after": "<id>"` (and an optional `"gap"`, default 0.5 s) starts that long after another line ends instead: use it for the closing line over the held last frame.

Voice before filming: `pnpm make` does it first, and filming then pads each clip to the real length of its line (`fill(clip)` in `record.ts`), so lines never overlap and nothing waits longer than it needs. It calls ElevenLabs 3 lines at a time (`TTS_CONCURRENCY`; it backs off on 429) and saves `voice/manifest.json` after every line.

`pnpm voice --dry` prints the estimated length of each line and the total, without calling the API. It flags lines outside 5–17 s and totals over 4 min.

If the API key lacks the `voices_read` permission, voice names can't be looked up. That's why the script uses a premade voice ID (`ELEVENLABS_VOICE_ID`).

Before writing lines, read the narration section of `references/style.md`. Say the lines out loud in your head: about 2.5 words per second, 5–17 s per line.

### 5. Film: `capture/record.ts`

Before writing it, read the markup of every component you'll touch and take selectors from the code, not from a screenshot: a guessed class name costs a run. Steer clear of views that show warnings or flags on camera (a false-positive check, an error banner); pick the variant that's clean, such as another language tab.

`capture/film.ts` holds the helpers:
- a visible cursor that dips on click
- eased mouse moves, `point`, `click`, plus `type` with a slow start that then speeds up
- `smoothScroll`, `hold`
- `roll(page, clipName, who)` / `cut()`
- `fillTo(seconds, reserve)`, which `record.ts` wraps as `fill(clip, reserve)`

Between `roll` and `cut`, the page is filmed as high-DPR screenshots (1.5×). Anything after `cut()` is not on camera, so wait for slow work there and `roll` again once the result is on screen. Use this instead of Playwright's `recordVideo`, which records VP8 at about 0.5 Mbps and looks soft once scaled to 1080p.

Pacing a clip: do the actions, `fill(clip, reserve)` to wait out most of the line while keeping `reserve` seconds for a final click, then the click, then `fill(clip)` again. Always end on `fill(clip)`; a reserve alone came up short.

Pacing tips:
- `hold(600–1000)` before an important click, so the viewer can see where the cursor is going.
- Short fields at 14–30 chars/s. Long prose at 300+ chars/s, so it looks pasted-ish rather than painfully typed.

Before filming:
- `git status` in the app: teammates editing the UI change the footage, and any UI change re-films every clip.
- `uptime`: each clip prints its capture fps, and a busy machine (a Blender render took it from 25–30 to 13–17) makes scrolls look steppy. Aim for 20 or more. If load is high, film anyway and re-shoot the low clips later with `pnpm make --film=...`, or drop `DPR` to 1.25 or the JPEG quality to 80.

Check each clip from its contact sheet, `out/clips/<name>.jpg`: one image of 20 frames spread across the clip. Read the sheets rather than pulling frames one at a time. Use `ffmpeg -ss <t> -frames:v 1` only to inspect a specific moment closely, such as the first frame of a clip (it inherits the previous clip's scroll position).

Under tsx, `page.evaluate` with a named inner function fails with `__name is not defined`. Pass the body as a string, as `smoothScroll` does.

### 6. Tune `src/data.ts`

- End card text (`TITLE`, `TAGLINE`, `CREDIT`), `LOGO` (the product's own logo asset in `public/`), `CARD_BG`, and `ROLE_COLORS`. With only one role, leave `who` empty in `roll()`: no tags show and the box fills the frame.
- Zooms: `CAMERA` uses `zoom(from, point, until, ease)`. Points are in 1920×1080 pixels of the footage.
  - Start a zoom on a cut, so it's a hard jump that reads as a new shot.
  - End it either on a cut (`ease = 0`) or with a 0.9 s ease back out.
  - 1.25× at most, and never frame out the thing being clicked.
- `data.ts` warns in the console when two lines overlap or a line points at a missing clip. Fix overlaps by adjusting offsets, padding the clip with `fill`, or tightening the text, not by speeding up the voice.

### 7. Preview, render, check

```bash
pnpm still card     # one frame in ~3 s: `card`, a time in seconds, or a clip name
pnpm make           # → out/walkthrough.mp4 + out/walkthrough.srt + out/sheet-NN.jpg (a frame every 4 s)
```

A full render takes about as long as the video itself, while a still takes 3 s. Check the moments that matter with `pnpm still` and fix things *before* rendering, then render once. After the render, read the `out/sheet-*.jpg` contact sheets to scan the whole video. Only use `pnpm studio` when the user wants to scrub through it themselves.

Before handing it over:
- Look at the contact sheets, plus stills of anything they don't make clear.
- Check the file size and the length against any submission limit.
- Tell the user the length, the size, which clips were captured at low fps, and anything you weren't sure about.

## When the user wants it more produced

There's an earlier, more polished variant: 0.4 s cross-dissolves between scenes, a quiet music bed ducked under the voice, serif lower-third captions, highlight rings and illustrated open/close scenes. Its numbers are at the end of `references/style.md`. The original user moved away from it toward the plain version, so offer it, but don't default to it.
