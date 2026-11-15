---
name: podcast-visual-motion
description: "Convert audio podcasts / voiceovers + timestamped transcripts into professional code-driven motion-graphic videos with zero stock imagery. Use when the user asks to make a visual podcast, audiogram, animated podcast episode, or video from an episode page (e.g. waeyuk.com/watch/<id>). Stack: Remotion + Lottie (LottieFiles public GraphQL API asset library) + kinetic Arabic typography + audio-reactive stage. Covers: scene planning from transcript, asset curation via API, HTML/video preview, vision QA of sampled frames, full MP4 render."
---

# Podcast Visual Motion Generator (v3 — Remotion + Lottie)

Turn an audio podcast + timestamped transcript into a **professional** motion-graphic MP4.
**Hard rule: no stock photography, no human footage — every visual is code or vector animation.**

## Toolchain (installed & production-proven 2026-09-28)

| Piece | Location |
|---|---|
| Remotion project (working v3) | `/var/www2/waeyuk.com/storage/podcast_visual/remotion/` |
| Scene plan generator | `remotion/scripts/prepare-data.py` → `src/data/plan.json` |
| Lottie library (30 curated, QA'd) | `storage/podcast_visual/lottie-library/` + `remotion/public/lottie/` |
| Lottie curators | `lottie_curator.py`, `lottie_recure.py` (LottieFiles GraphQL, no key) |
| Vision QA (direct Gemini) | `storage/podcast_visual/vision_qa.py` |
| Official Remotion AI skills | installed as `remotion-*` in all 3 skill dirs |
| Arabic fonts | `/root/var/fonts/` + `remotion/public/fonts/` (Tajawal) |
| PIL fallback engine (v2) | `storage/podcast_visual/render_v2.py` |

## Core principles (owner directive)

1. **Timestamp & rhythm sync** — visuals keyed to transcript times; kinetic captions highlight the currently-spoken word; audio spectrum bars from the real PCM.
2. **Continuous morphing / no dead cuts** — chapters enter/exit with springs + fades; gap chapter cards during music interludes.
3. **Contextual graphic intelligence** — every chapter gets a *topically appropriate* rich Lottie hero (curated via API + visual pickoff), comparison scenes get sliding claim/truth cards, quotes get full-screen takeovers.
4. **Layout** — full-screen overlays for chapters/quotes/end card; lower-third captions; pill + progress chrome.

## Workflow

1. **Input**: audio file + transcript JSON `segments:[{start,end,text}]`. Waeyuk watch pages: `window.__PREVIEW_CONTENT__.file_path` under `public/`; transcribe via Groq/whisper if no transcript.
2. **Scene plan**: adapt `scripts/prepare-data.py` (chapters, gap cards, compare windows, quotes, keyword pops with ≥2.6s spacing) → `plan.json`.
3. **Assets**: if a theme lacks a good hero, run `lottie_recure.py` with alternate search terms → render `AssetGridCands` still → vision-pick the winner. NEVER ship an unviewed asset.
4. **Preview QA loop**: render 1-2 chapter ranges (`--frames=A-B`), contact-sheet, `vision_qa.py`, fix Must-Fix, repeat. Then a `remotion still` at pop/quote/card frames.
5. **Full render**: `npx remotion render <Comp> out.mp4 --concurrency=6 --crf=20` (1080p ≈ 5.7fps on this 6-core box → 10-min episode ≈ 55 min). Then a CRF24 `-web.mp4` derivative. Cut chapter clips from the master with ffmpeg for the HTML preview page.

## Hard-won rules (do not relearn)

- **Background**: Waeyuk Night Black `#08080a` with *neutral white* ambient glows only. Accent colors live in ELEMENTS (hero halo max ~8% alpha, ring, pill, bars, active word). Any blue-tinted wash reads as navy and is a FAIL (owner rule).
- **Lottie**: `<Lottie loop>` — default is play-once-then-disappear. Verify each asset visually; many top-downloaded files are minimal line art or off-theme.
- **Arabic**: system has NO Arabic fonts — install Tajawal/Cairo first. Browser-side: `@font-face`/`FontFace` + `delayRender`. Keyword pops: enforce ≥2.6s spacing or same-chapter pops overlap into unreadable piles.
- **`visualizeAudio`**: `numberOfSamples` must be a power of two.
- **Long processes**: `setsid nohup ... </dev/null &` or the tool-session timeout kills the render.
- **Vision subagent gateway** was broken (thought_signature 400) — use `vision_qa.py` (Gemini flash-lite, key from `/root/.hermes/.env`) as the QA loop.
- **Deliverables additive**: never overwrite source audio or earlier versions (`-v2`, `-v3`…).
