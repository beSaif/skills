# Style reference

These are the numbers behind the look, with the reasons. Where a rule came from the original user's feedback, it says so. Those rules matter most.

## Contents
1. Frame and layout
2. Typography and colour
3. Cuts, camera and transitions
4. Filming
5. Narration (writing it)
6. Voice and audio
7. Subtitles (.srt only)
8. End card
9. Export
10. The produced variant

## 1. Frame and layout

- Canvas: 1920×1080, 30 fps.
- Background: the app's own paper or background colour. The original used `#f4f2ec`, a warm off-white.
- Screen box (16:9, so the footage scales cleanly):
  - One role: x 64, y 36, w 1792, h 1008. It fills the frame.
  - Several roles: x 128, y 20, w 1664, h 936, leaving a strip below for the role tag at the left edge of the box, `top = box bottom + 20`.
  - 10 px radius.
  - Shadow: `0 0 0 1px rgba(27,27,31,.10), 0 10px 30px rgba(27,27,31,.10)`, which gives a hairline edge plus a soft lift.
- Nothing is drawn over the UI. Subtitles over it once forced zooms to get content out from under them; the user called the result "unnecessarily zoomed in and looks blurry".

## 2. Typography and colour

- UI text: IBM Plex Sans (400/500/600). Tags and the credit line: IBM Plex Mono. End card: Instrument Serif. Swap these for the product's own fonts when it has a clear identity.
- Role tag:
  - Mono, 20 px, letter-spacing 1.6, uppercase, white text.
  - Padding 8×16, radius 8, shadow `0 8px 24px rgba(27,27,31,.22)`.
  - One colour per role. The original used rust `#a8321f` for the trainer/admin and navy `#2f4b6e` for the trainee/end user. Pick two from the product's palette that are clearly different.

## 3. Cuts, camera and transitions

- **Between windows or roles: hard cuts.** No dissolves or wipes. The tag changes with the cut and is the only cue for whose screen it is.
- **Tag animation:** fades in over 0.45 s while rising 14 px. Fades out over the last 0.35 s.
- **Camera easing:** cubic-bezier `(0.45, 0, 0.2, 1)`. Scale is interpolated in log space so zooms feel linear.
- **Zoom rules** (user feedback):
  - Stay wide by default.
  - Zoom only when the narration is about text that can't be read otherwise.
  - 1.25× at most. The footage is 1440 px wide, so more than that goes soft.
  - Never zoom so the element being clicked leaves the frame. The first version hid the Publish button at the moment it was clicked.
  - The original had 2 zooms in 90 s of footage.
- **Zoom shape:**
  - *In:* a hard jump on a cut (two keyframes at the same time). It reads as a new shot, not a camera move.
  - *Out:* either a 0.9 s ease while the clip continues, or a hard jump on the next cut.
  - A zoom inside one clip (no cut) eases in and out over 0.8 s each.
- **The ending:**
  - The last frame of the footage is held as a still under the closing narration (about 13 s in the original). It works because the closing line is about what's on screen, such as the final result or report.
  - Then the end card fades in.

## 4. Filming

- Viewport 1440×810, filmed at device scale 1.5 so text stays crisp after scaling to the 1728 px box. Use the screenshot-loop recorder in `film.ts`, not `recordVideo`.
- Cursor: black arrow with a white 1.6 px outline, 22×30. It scales to 0.85 on mousedown and is hidden until the first move.
- Mouse: 8–28 steps depending on distance (about 1 step per 25 px). ±3 px jitter on the target. 120 ms before mousedown, 70 ms held down, 250 ms settle after.
- Before each click, scroll the element to the centre with smooth behaviour, then wait 300 ms.
- Typing: the first ~10–20 characters at up to 18 chars/s, then the field's speed:

  | Field | Speed |
  |---|---|
  | Names | ~14 chars/s |
  | Titles | ~26 chars/s |
  | Chat messages | 90–110 chars/s |
  | Notes | ~150 chars/s |
  | Long prose | 400+ chars/s |

- Scrolling: in-page ease-in-out quad, about 1.2 s.
- Speed: 1×. Cut out waits rather than speeding up. A ×1.46 speed-up looked rushed; even ×1.18 was noticeable.
- Hold 500–1000 ms at the start of each clip and before key clicks, so the eye catches up.
- Seed data: a fresh database, realistic named people and content, other items in lists so it looks lived-in. Never wait on camera for nondeterministic text such as a specific model reply.

## 5. Narration (writing it)

The tone the user wanted: **a person showing a colleague their screen.** Casual, concrete, first and second person. It describes what's happening as it happens, using the names in the seed data.

Do:
- Start mid-thought: "So this is where a trainer starts."
- Use "you" for the person using the product, and name the people on screen: "Amira opens with the tea and a bit of small talk, which is exactly right here."
- Signal what you're about to do: "Now let's make it harder. I'll have him ask to inspect the trucks."
- Point at what's on screen: "You can see the dials moving."
- Use `...` for a natural beat. v3 pauses on it, and the subtitles turn it into "…": "and right on cue, he wants the manifest."
- Explain the one non-obvious thing plainly: "The convoy didn't get through, but she still gets eighty… because it scores her on the things you asked for, not on whether the trucks made it."
- Give a metric or evaluation screen 2–3 beats, one clip each: what the test is ("Suva gave us their lists… Briefcase ranked every ruling without seeing them"), then the numbers, said while the cursor is on them, then how to check them yourself. A single line over the numbers left the user asking for more explanation.
- Check every number against its source (the report, the data) and round honestly: "about two thirds" for 20/28 and 19/31.
- Finish on a practical fact, said plainly: "All of this ran on Apertus, hosted by Swisscom. We've also made it easy to switch providers, right from here."

Don't:
- Use product-pitch or AI-sounding lines. Vetoed examples: "Win-win turns it into a structure", "seamlessly", "powerful", "revolutionize", "unlock".
- Be coy or condescending. Vetoed: "Oh, and… you can also run it on your own server."
- Narrate UI mechanics click by click ("Now I click the button"). Say what it means instead.
- Use a marketing tagline as the closing line. The end card carries the tagline.

Sizing:
- About 2.5 words per second.
- 5–17 s per line, about 10 lines in a 2-minute video.
- One line per clip or beat.
- Leave 0.3–3 s of silence between lines.

## 6. Voice and audio

- ElevenLabs `eleven_v3`, premade voice **Jessica** (`cgSgspJ2msm6clMCkdW9`), `mp3_44100_128`, stability 0.5 (v3's "Natural"). The previous version used `eleven_multilingual_v2` with Lily (`pFZP5JQG7iQjIQuC4Bku`): stability 0.55, similarity 0.8, style 0.15.
- One clip per line, placed at an absolute time, starting 0.2–0.4 s after the cut it describes. The first line starts at 0.5 s.
- **No music.** The user asked for it to be removed: the voice carries it.
- No sound effects.

## 7. Subtitles (.srt only)

- Generated from the narration text.
- Split at sentence ends, then at commas or `...` if a piece is over 64 characters.
- Each piece gets a share of the line's duration (minus 0.15 s) in proportion to its character count.
- Shipped only as `out/walkthrough.srt`, next to the video. Never burned in: the user wants the picture clean and the subtitles optional.

## 8. End card

- Background fades in over 0.7 s: paper, or white when the logo was made for a white page.
- Text block, offset 80 px above centre (40 px with a logo): fades in and rises 16 px between 0.3 s and 1.1 s.
  - The product's own logo when it has one (a user asked for "our briefcase as the logo"), at most 720×540. Otherwise the title: serif, 112 px, ink colour.
  - Transparent 3D renders often carry an alpha haze that shows as a faint box on any background. Flatten them onto white and lift near-white to pure white, then use a white card: `ffmpeg -f lavfi -i color=white:s=WxH -i logo.png -filter_complex "[0][1]overlay=format=auto,colorlevels=rimax=0.96:gimax=0.96:bimax=0.96,format=rgb24" -frames:v 1 public/brand/logo.png`.
  - Tagline: serif, 48 px, body colour, 22 px below. One plain sentence about what the product is for. The original: "Practise the conversation before the checkpoint."
  - Credit: mono, 22 px, muted, letter-spacing 1.2, 44 px below. For example "Geneva Hackathon ’26 · ICRC challenge".
- Held about 4.5 s. The card starts about 1.5 s after the last line ends.
- **Tight preset**, when the user asks for the video to be fast: the card starts 0.8 s after the last line and holds 3 s (`CARD_AT`/`TOTAL` in `data.ts`), and every clip is padded only to its line (`fill`). This one came out at 1:48 for ten lines and the user called it really good.

## 9. Export

- H.264, CRF 20 (CRF 18 if size doesn't matter).
- The original came out at 2:02 and stayed under the 25 MB email limit.
- Ship the `.srt` next to the video.
- Check the length against any submission limit (hackathons often cap it at 2 minutes).

## 10. The produced variant (only if asked)

The first take, before the user simplified it:
- **Scenes:** each scene lasts as long as its voice line plus 0.7 s, but never less than the time its visuals need. If the total passes the cap, the slack is trimmed in proportion.
- **Transitions:** 12-frame (0.4 s) cross-dissolve: the next scene fades in over the tail of the previous one. A final 0.6 s fade to paper.
- **Voice timing:** starts 0.35 s into each scene (0.8 s in the first).
- **Music:** a calm CC BY track (Kevin MacLeod, "Meditation Impromptu 01"). Volume 0.28 over the open and close, ducked to 0.13 under the voice, 2.5 s fade-in, 1.2 s fade-out. Credit the licence.
- Captions stay in the `.srt` here too; nothing is burned in.
- **Highlight rings:** 3 px accent outline plus a 6 px glow at 13% opacity, radius 10. They pop in from 1.06× over 0.35 s. Optional mono uppercase label above.
- **Headlines:** serif 84 px with a mono uppercase eyebrow in the accent colour.
- **Illustrations:** flat SVG illustrations of the setting in warm, low-saturation colours for the open and close.
- **Screenshots** instead of video, with camera pans between them.
