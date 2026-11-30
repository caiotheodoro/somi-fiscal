# Somi Fiscal — final video assets

Narrated, captioned pt-BR screen video of the frozen production app, plus everything needed to re-voice
it with a human narrator or re-record it against a new deployment.

## What is here

| File | What it is |
|---|---|
| `media/somi-fiscal-demo-pt-BR.narrated.mp4` | Main deliverable. 2:59.3, 1920×1080, 30 fps, H.264 + AAC, selectable pt-BR subtitle track |
| `media/somi-fiscal-demo-pt-BR.narrated.captions-burned.mp4` | Same, captions burned into the picture, for hosts that ignore subtitle tracks |
| `media/somi-fiscal-demo-pt-BR.silent.mp4` | Picture only, for a human re-voice |
| `media/somi-fiscal-demo-pt-BR.narration.wav` | Narration only, 48 kHz mono, −16 LUFS |
| `somi-fiscal-demo-pt-BR.srt`, `.vtt` | Captions (35 cues) |
| `narration.pt-BR.md` | Narration text with timings; caption form and spoken form |
| `shot-list.md` | Scene-by-scene shot list with the exact on-screen actions |
| `claims-and-sources.md` | Each narrated claim and its source |
| `pipeline/` | `script.json` (source of truth), `01_tts.py`, `02_record.cjs`, `03_mux.sh` |
| `evidence/` | `record-log.json`, `timeline.json`, `contact-sheet.jpg`, the CSV exported during the recording, voice model card |
| `MANIFEST.sha256` | Hashes of every file above |

`media/*.mp4` and `media/*.wav` are git-ignored by `media/.gitignore` (about 98 MB). The same files are in
`~/somi-video2/out/` on the build VM. Whoever integrates decides whether to track or host them.

## What the video is, plainly

- One continuous take of `https://somi-fiscal.vercel.app/` (deployment `dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7`), no login, no cuts, no zoom, no music, no title cards.
- It shows the app as deployed at record time: the earlier dark-green interface, 12 duel examples, and the
  "acerto piloto" column that uses a R$ 0,05 tolerance. It does not show the Avenza rebrand or the regenerated
  artifacts in the working tree, because those are not deployed.
- The voice is synthetic (Piper `pt_BR-faber-medium`). The last line of the narration says so.
- Clicks and scrolls are real browser events driven by a script. Two things are injected into the page for the
  recording only: a pointer image, because headless Chrome draws none, and a style that turns off smooth
  scrolling so the script controls scroll speed.
- The picture is assembled from screenshots at a virtual 30 fps, not captured in real time. Interface
  transitions shorter than a frame step look instantaneous.
- No human has watched the video end to end or listened to the narration. Checks were frame samples and an
  automatic transcription (see `swarm/wiki2/video-production.md`).

## Re-voice with a human narrator

1. Read the **Legenda** column of `narration.pt-BR.md`, one WAV per beat, named `b01.wav` … `b27.wav`
   (there is no b13 or b15).
2. Put them in `$SOMI_VIDEO_ROOT/build/tts/`.
3. `python3 pipeline/01_tts.py --no-tts` rebuilds the timeline and captions from the real clip lengths.
4. `node pipeline/02_record.cjs`, then `bash pipeline/03_mux.sh`.
5. Change or drop beat b27 ("Esta narração usa voz sintética") in `pipeline/script.json`.

Shortcut if the narrator can match the existing timing: lay a single take over `media/…silent.mp4` in any editor
and keep the `.srt`.

## Re-record against another deployment

```bash
export SOMI_VIDEO_ROOT=~/somi-video2      # needs venv/ (piper-tts), voices/, build/, out/
python3 pipeline/01_tts.py                           # narration, timeline, captions
SOMI_BASE_URL=https://<deployment>/ node pipeline/02_record.cjs   # about 4 min
bash pipeline/03_mux.sh                              # about 2 min
```

The recorder stops with an error if a target is missing. Selectors and visible strings in
`pipeline/script.json` match the current production DOM ("Proof-DAG citável", "Scorecard real de pilotos",
`dev_T6_0006`, `[data-testid=scenario-lab-toggle]`, section ids). After the rebrand is deployed, expect to
update some of them, and re-check beats b16, b17 and b21 against the new artifacts: the duel figures and the
"tolerates five centavos" sentence are only true for the current production data.

Requirements used: Node with Playwright 1.65.1 (loaded from the repo's `node_modules`; override with
`PLAYWRIGHT_MODULE`), Chrome for Testing 156 (`CHROME_PATH`), ffmpeg 4.4.2, Python 3 with `piper-tts` 1.8.0
and the voice file `pt_BR-faber-medium.onnx` (sha256 `75e913eb…52b8ffc`).

## Licences

- `piper-tts` 1.8.0 reports licence GPL-3.0-or-later; it is used as a tool and is not shipped.
- Voice `pt_BR-faber-medium`: model card in `evidence/`; it states the dataset licence as CC0. The licence of
  the trained model file itself was not checked beyond that card.
