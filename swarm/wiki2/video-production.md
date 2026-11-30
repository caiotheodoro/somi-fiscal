# video-production

Lane: implementation. Writable scope used: `docs/video/final-assets/**`, `/home/ubuntu/somi-video2/**`, this file.
No commits, no deploys, no uploads, no edits outside scope.

## Outcome

A narrated, captioned pt-BR screen video of the frozen production app now exists. It closes the
"no narrated video" gap in `swarm/wiki2/regrade-baseline.md` (P1 item 7) with a synthetic voice, and it
shows the pre-rebrand production UI. It has not been watched or listened to end to end by a human.

| Deliverable (`docs/video/final-assets/media/`, mirrored in `/home/ubuntu/somi-video2/out/`) | Bytes | sha256 |
|---|---|---|
| `somi-fiscal-demo-pt-BR.narrated.mp4` (main; soft pt-BR subtitle track) | 29,202,662 | `53cec7ca98b6ef9ccdbc2733787c21d40aa8f069efa816789b12f29562e70466` |
| `somi-fiscal-demo-pt-BR.narrated.captions-burned.mp4` | 29,781,874 | `a6aee1e8db4c43c1ab353579ea68b3d52cdecaf66443762c0a1157d06cb45539` |
| `somi-fiscal-demo-pt-BR.silent.mp4` (for human re-voice) | 26,016,758 | `16f326be71198e3084f64aad993ff6ce08251c02851c8a668b43176078ecb208` |
| `somi-fiscal-demo-pt-BR.narration.wav` | 17,214,510 | `817cba099978d50835a496481592b43baa280f9afd6f389f3f3ec9e6f86e2df4` |
| `../somi-fiscal-demo-pt-BR.srt` / `.vtt` (35 cues) | 3,520 / 3,432 | `5d24d881…59c11b` / `a014f854…a429b` |

The four media files are git-ignored by `docs/video/final-assets/media/.gitignore`. Text assets, pipeline
sources and evidence are untracked-but-trackable. Full hash list: `docs/video/final-assets/MANIFEST.sha256`.

Other files written: `README.md`, `narration.pt-BR.md`, `shot-list.md`, `claims-and-sources.md`,
`pipeline/{script.json,01_tts.py,02_record.cjs,03_mux.sh}`,
`evidence/{record-log.json,timeline.json,contact-sheet.jpg,exported-from-recording.csv,piper-pt_BR-faber-medium.MODEL_CARD.txt}`.

## Measurements (ffprobe / ffmpeg on the final files)

- Duration 179.334 s (2:59.3). Video H.264 High, 1920×1080, yuv420p, 30/1 fps CFR, 5,380 frames timeline.
- Audio AAC-LC 48 kHz stereo (dual mono), integrated loudness −16.0 LUFS, LRA 4.7 LU, sample peak −4.4 dBFS.
- Narrated MP4 streams: video, audio (`por`), `mov_text` subtitles (`por`). Burned variant: video + audio.
- Narration: 25 beats, 154.92 s of speech, 24.4 s of pause.
- Recorder: 5,380 timeline frames, 1,430 distinct screenshots, about 4 min wall time; mux about 2 min.
- `blackdetect` (d ≥ 0.5 s) on the previous take: 0 black segments. Not re-run on the final take.

## Verified facts

1. Recording target: `https://somi-fiscal.vercel.app/`, HTTP 200, HTML sha256 `f9d9f56d…d2c99`, deployment id in
   HTML `dpl_2SDyvqbT4C1SuVoRiTFPCwGhhGP7` (the one named in `submission/FREEZE.md`). 0 page errors, 0 responses ≥ 400
   (`docs/video/final-assets/evidence/record-log.json`).
2. The six `/data/*.json` artifacts fetched in the same browser context at record time hash to the FREEZE values
   (artifact-manifest `21a0a433…`, presets `82d9d7c6…`, evidence `a7e1240e…`, eval-scorecard `ac719566…`,
   duel-replay `ac18257d…`, scenario-vectors `b6c820e9…`).
3. The "Exportar CSV" click in the video is real: the download was captured, 5,350 bytes, sha256
   `55c3c5fd34a9fc7c5373bb61a84621982eb77e84ab55b00be8989787daea9725`, 9 data rows. It contains 47483,71 (2025, 2026),
   30751,22 (2027), 26500,00 (2033), matching the narration.
4. Duel figures (1.968,34; 939,30; 22.004,17; 24.454,69), receipt figures (10.000 / 9.897 / 11 of 986) and scorecard
   values (`exact_accuracy` 0.5182 vs `centavo_accuracy` 0.4636; 0.8818 vs 0.7545) are present in the production
   artifacts. The R$ 0,05 tolerance is `contabench/src/contabench/eval/loss.py:375`.
5. Frame samples of all 25 beats (`evidence/contact-sheet.jpg`, plus full-size checks of b16, b20, b24, b25 and a
   burned-caption frame) show the intended section and state for each line.
6. Automatic transcription of the final audio track reproduced every sentence and every figure. Four word-level
   differences from the script: "Somi" → "some", "operação" → "alteração", "CSV" → "CS5", "legado" → "ligado" (b12).
   Whether these are synthesis slurs or transcription errors is not established; captions carry the exact text.
7. No TTS engine was on the VM. `piper-tts` 1.8.0 (pip metadata: GPL-3.0-or-later) was installed into the scratch
   venv `/home/ubuntu/somi-video2/venv`, with voice `pt_BR-faber-medium.onnx` (sha256 `75e913eb…52b8ffc`) from
   `huggingface.co/rhasspy/piper-voices`. Nothing was installed into the repo; `npm install` was not run.
8. `scripts/compliance/run_all.py` (dev mode) reports no ERROR in `docs/video/final-assets/**`; it reports
   `number.untraced` warnings there (durations, "R$ 13.102,20" read from the production screen, model-card numbers).
   The run as a whole fails on other lanes' files (203 errors at the time, e.g. `public/data/prompt-materials.json` unlisted).

## Inferences and choices

- Target length under 3:00 is my choice; no hackathon length limit was found in the repo.
- Duel examples were chosen to show one success and one failure of the statute-text condition (`dev_T6_0006`,
  `dev_T6_0000`), both without the art. 47 credit premise.
- Beat b22 (contestable credit hypothesis; no run dates) rests on `swarm/wiki2/artifact-eval-upgrade.md`, not on
  my own check.
- Beat b23's legal wording rests on `validation/legal-credit-review.md` (machine review).
- Frame-by-frame capture was chosen over real-time capture for sharp text and exact sync; transitions are not real time.

## Dead ends

- Local TTS: none present (no espeak, festival, say, or Python TTS) before the scratch install.
- Runtime interception of `/data/*.json`: the page does not request them (data is in the static build), so the log
  was empty; replaced by an explicit fetch in the same context.
- First narration drafts ran 222.9 s, 193.6 s and 182.6 s; cut to 179.3 s by dropping two beats and tightening pauses.
- Piper spells "CSV" and reads "Somi" imperfectly; respellings tried ("Sômi", "C S V") helped only partly.
- A first take framed b20 and b24 badly (coverage list half off-screen, lab warning cut); fixed by new scroll
  targets and re-recorded. A second take had awkward wording in four beats per the transcription; reworded and re-recorded.

## Integration risks

1. **The video shows the old look.** Production is still the dark-green build with 12 duel examples. Once the
   Avenza rebrand and the regenerated artifacts (16 examples, centavo primary metric) are deployed, this video no
   longer matches the product, and beats b16, b17 and b21 may be false for the new data. Re-record with
   `SOMI_BASE_URL=… node pipeline/02_record.cjs`; selectors and strings in `pipeline/script.json` will need updating
   (the recorder fails loudly on a missing target).
2. **Synthetic voice, unreviewed by a human.** If the submission needs a human voice, use the silent master and
   `narration.pt-BR.md`; steps are in `docs/video/final-assets/README.md`.
3. **Not uploaded.** No public URL exists. `submission/OPERATOR-CHECKLIST.md` O7 remains the operator's.
4. **Files owned by others are now stale:** `submission/submission-draft.md` (Video section still cites the 57 s
   silent proof video), `submission/OPERATOR-CHECKLIST.md` I9, and `docs/video/final-demo-script.md` (superseded by
   `docs/video/final-assets/narration.pt-BR.md`). I did not edit them.
5. **98 MB of media sits in the repo directory, git-ignored.** Tracking it needs a decision (plain git, LFS, or host
   externally and keep hashes only).
6. Recorder defaults to Playwright from the repo's `node_modules` (1.65.1 at the time); if the dependency lane
   changes it, set `PLAYWRIGHT_MODULE`.
7. The pipeline sources in the repo differ from the ones that produced the final take by path-default lines only
   (home-relative instead of absolute). After that edit, `01_tts.py --no-tts` reproduced identical timeline and
   caption hashes and the recorder passed a 4-second smoke run; the full take was not re-recorded.
8. `record-log.json` timestamps come from the VM clock, which `swarm/wiki2/submission-completion.md` flags as unreliable.
9. Voice model licence beyond the model card's "dataset licence CC0" line is unverified.
