---
name: waeyuk-audio-studio
description: Studio Voice Mastering, AI Denoising (DeepFilterNet 3), and Waeyuk Audio Library Sound Design (189 assets). Enforces the strict rule that speech is always denoised and mastered to studio quality before layering any SFX, whooshes, UI ticks, or background beds. Use when processing voice, adding sound effects, mastering podcast or video audio, or working with Waeyuk's audio assets.
---

# waeyuk-audio-studio

Provides comprehensive knowledge of Waeyuk's 189-item Audio Library and enforces studio-grade broadcast audio mastering.

## 🏛️ The Sacred Law of Audio Order (ترتيب معالجة الصوت الإلزامي)

1. **Pass 1 — Speech Denoising & Broadcast Mastering (أولاً دائماً وأبداً):**
   - The raw speech MUST first pass through `studio-voice.sh` or `tools/audio_mastering/studio_voice.py`.
   - AI Speech Enhancement runs via **DeepFilterNet 3** (local Apple Silicon CPU/MPS) to eradicate background hiss, fan noise, room echo, and boxy acoustics.
   - The 5-stage broadcast vocal chain is applied:
     * Highpass 80 Hz (sub-bass / rumble elimination)
     * Mud cut 320 Hz, Q=1.4, -3.2 dB (cleans boxy phone sound)
     * Warmth & Body 200 Hz, Q=1.2, +1.8 dB (SM7B-style close proximity warmth)
     * Presence & Clarity 3.6 kHz & 11 kHz highshelf (vocal articulation)
     * Smart De-esser 6.8 kHz (tames sharp sibilance)
     * Studio Optical Compressor (ratio 2.8:1, 15ms attack, 120ms release)
     * Brickwall True Peak Limiter (-1.5 dBTP) & EBU R128 loudness normalization (-14.0 LUFS for video, -16.0 LUFS for podcast).
   - **RULE:** Never mix, degrade, or layer any SFX/music on top of unmastered speech.

2. **Pass 2 — Waeyuk Audio Library Sound Design (فقط بعد اكتمال التنقية والماسترينج):**
   - Sound design is layered using `tools/audio_mastering/sound_designer.py`.
   - The agent accesses the 189 assets from Waeyuk's official API (`https://waeyuk.com/api/audio-studio-audio-assets` via authenticated bearer token):
     * **WHOOSH (44 assets):** Fast transitions, slide-ins, and card morphs (`-22 dB` below speech).
     * **UI (14 assets):** Button clicks, digital typewriter, notifications, camera shutter (`-20 dB` below speech).
     * **IMPACT (33 assets):** Hard cinematic hits, low-end synth impacts for alert banners and key revelations (`-18 dB` below speech).
     * **RISER (10 assets):** Orchestral and synth build-ups before the hook or turning point.
     * **NASHEED (32 assets) & AMBIENCE (4 assets):** Respectful, dignified vocal/ambient beds with **Dynamic Sidechain Ducking** (-26 dB under speech, automatically dipping -12 dB during speech and swelling smoothly during pauses).
     * **FOLEY (21 assets), GAME (15 assets), LOGO (8 assets).**

## 🛠️ CLI Tools & Commands

```bash
# 1. Clean & master voice to external sound card quality:
./studio-voice.sh input.wav -o clean_voice.wav

# 2. Browse or search Waeyuk Audio Library:
./tools/audio_mastering/waeyuk_audio_library.py list -c whoosh
./tools/audio_mastering/waeyuk_audio_library.py download "WhatsApp Send Voice"

# 3. Layer SFX and ducked background bed onto clean voice:
./tools/audio_mastering/sound_designer.py clean_voice.wav -s storyboard.md --bg nasheed -o final_mix.wav

# 4. Full Autonomous Director Pipeline (Transcribe -> Cut -> Master -> Theme -> Storyboard -> SFX -> QA):
./director.sh raw_footage.mp4 --out output_folder/
```
