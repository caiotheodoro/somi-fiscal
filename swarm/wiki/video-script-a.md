# video-script-a — lane report

Lane: implementation · Output: `docs/video/script-a.md` (359 lines, sha256 `fe46dd978d33c683ecac4021d4d924fa4d4bdc1ccf93b86b62aad5fe2356dcd2`)
Nothing else in the production repo was touched. No commits, no installs, no branch changes.

## What was delivered

Video script variant A ("tax-transition clarity"), Portuguese narration:

- Main cut, 2:58 (178 s), 11 segments S1–S12 with exact timestamps, screen directions, emphasis captions and narration; S9 (hypothetical split-payment scenario) is optional and gated.
- 45-second short cut.
- Six title cards (T1–T6) plus a warning card for S9.
- 22-cue SRT caption block, video description, three title options.
- Forbidden-phrase table mapped to `contracts/release-contract.json` `forbidden_claims`.
- Claim → evidence matrix (file, field, hash) for every number spoken or shown.
- Pre-recording checklist.

## Verified facts

Artifact hashes (`sha256sum`, all equal to `public/data/artifact-manifest.json`):

| File | sha256 |
|---|---|
| `public/data/presets.json` | `3fafe4eb28c22536257db71fa4180d5c1c0f55cc0a45cd027ddb9f1da521756a` |
| `public/data/evidence.json` | `870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64` |
| `public/data/eval-scorecard.json` | `ac719566263bd12015f6cd75be674462c59bee22833a5b52b8214e56b83a54ab` |
| `public/data/duel-replay.json` | `ac18257dc5fdc98dbbb5a19bbb0fd7ad271ded6770708f2dd7d1f3fd922a6e3e` |
| `public/data/scenario-vectors.json` | `b6c820e9139fbc1dd11ef99b229cea90e837e43ad64ec9e6cb5209658cf71e97` |

- Upstream `contabench` HEAD is `9a708df74f5916ffdaad70efc75fec8c1f17c503`. `data/manifests/rfb_diff_fuzz_receipt.json` hashes to `03c97650…0adc` and `MEASUREMENT_CARD.json` to `82e71949…a205`, both equal to the values recorded in `public/data/evidence.json`.
- RFB receipt (`evidence.json` → `rfb_receipt`, same in upstream): 10000 vectors, 9897 compared, 0 discrepancies, tolerance 0.00, fields vBC/vIS/vCBS/vIBS/pRedAliq, mode `live_rfb`, RFB commit `f1eebd7ce3157423b1a6aaca7dc1d6c3395452c4`.
- Preset `industria-moveis` (`presets.json`), highlighted tax by year: 2025 47483.71 · 2026 48483.71 (cash payable 47483.71) · 2027 and 2028 30751.22 · 2029 29901.74 · 2030 29162.43 · 2031 28526.48 · 2032 27987.62 · 2033 26500.00.
- Preset `servico-tecnologia`: 2025 13294.46 → 2033 21200.00 (highlighted tax rises; the furniture preset falls). Used in S7 to show the transition is not uniform.
- Rows for 2027+ carry `coverage.post_2026_reference_rates = "Alíquota estimada"`; rate schedule is `official_baseline_est` / `mf_nota_tecnica_est_26_5` (CBS reference 0.088). The script always calls these estimates.
- Duel case `dev_T6_0007` (`duel-replay.json`): ground truth 107303.47; closed-book 120630.08 (error 13326.61); with statute 107303.48 (error 0.01). File status is `real_recorded_replay_runs_not_live`.
- Scorecard (`eval-scorecard.json`), `opencode-go/deepseek-v4.1-flash`, split `dev`, n=110: `exact_accuracy` 0.5182 (arm0, sha `dda12edf…`) and 0.8818 (arm1b, sha `96168cea…`). File status is `pilot_dev_val_only_not_test_frozen`; the script labels it pilot on screen and in voice.
- Every BRL amount in the script was checked by script against the five artifacts: all found as exact string values. The only comma-decimal figure not in that form is "9,75" (the IPI percentage, stored as `legacy_ipi_rate "0.0975"`).

## Measurements

Words per segment, counted by script over the narration blockquotes (limit adopted: 2.6 words/s):

| Seg | s | words | w/s |
|---|---|---|---|
| S1 | 10 | 25 | 2.50 |
| S2 | 14 | 33 | 2.36 |
| S3 | 16 | 31 | 1.94 |
| S4 | 18 | 43 | 2.39 |
| S5 | 20 | 47 | 2.35 |
| S6 | 20 | 42 | 2.10 |
| S7 | 16 | 40 | 2.50 |
| S8 | 22 | 54 | 2.45 |
| S9 (optional) | 14 | 36 | 2.57 |
| S10 | 26 | 64 | 2.46 |
| S11 | 10 | 26 | 2.60 |
| S12 | 6 | 15 | 2.50 |
| Total without S9 | 178 | 420 | 2.36 |

Caveat: years, acronyms and "R$" count as one word each but take longer to say. No read-through was timed with a voice, so the timestamps are a plan, not a measured recording.

Measurement script (run from the repo root; prints the table and the untraceable-amount list):

```python
import re,json,sys
p='docs/video/script-a.md'; t=open(p,encoding='utf-8').read()
main=t.split('## 1. Roteiro principal')[1].split('## 2. Versão curta')[0]
rows=[]
for m in re.finditer(r'### (S\d+) · (\(opcional, \+0:(\d+)\)|(\d):(\d\d)–(\d):(\d\d)) · (.*?)\n(.*?)(?=\n### |\Z)',main,re.S):
    sid=m.group(1)
    dur=int(m.group(3)) if m.group(3) else (int(m.group(6))*60+int(m.group(7)))-(int(m.group(4))*60+int(m.group(5)))
    nar=m.group(9).split('**Narração:**')[1]
    words=len(re.findall(r"[\wÀ-ÿ]+",' '.join(l.lstrip(' >') for l in nar.splitlines() if l.strip().startswith('>'))))
    rows.append((sid,m.group(8),dur,words,words/dur))
out='| Seg. | Título | Duração (s) | Palavras | Palavras/s |\n|---|---|---|---|---|\n'
for r in rows: out+=f'| {r[0]} | {r[1]} | {r[2]} | {r[3]} | {r[4]:.2f} |\n'
core=[r for r in rows if r[0]!='S9']
out+=f'| **Total sem S9** | | **{sum(r[2] for r in core)}** | **{sum(r[3] for r in core)}** | **{sum(r[3] for r in core)/sum(r[2] for r in core):.2f}** |'
print(out)
if '--write' in sys.argv and 'MEASUREMENT_TABLE' in t:
    open(p,'w',encoding='utf-8').write(t.replace('MEASUREMENT_TABLE',out))
# number trace
blob=''.join(open(f'public/data/{f}.json').read() for f in ['presets','evidence','eval-scorecard','duel-replay','scenario-vectors'])
miss=set()
for a in set(re.findall(r'\d{1,3}(?:\.\d{3})*,\d{2}(?!\d)',t)):
    en=a.replace('.','').replace(',','.')
    if '"'+en+'"' not in blob: miss.add(a)
print('BRL amounts not found in artifacts:',sorted(miss))
```

## Integration risks (for the parent / other lanes)

- **R1 — No UI exists yet.** `src/app/` and all `src/modules/*` except `scenario-lab/scenarioMath.ts` were empty when this was written. Screen directions follow `layer0_required` in the contract and the data values; five labels are marked `[UI-TBD]` and must be replaced with real ones. Field display names ("Tributos atuais", "Valor a recolher") are my wording, not the UI's.
- **R2 — `evidence.json` drops one receipt exclusion.** Upstream `rfb_diff_fuzz_receipt.json` `not_covered` lists "art. 348 cash waiver"; `public/data/evidence.json` `rfb_receipt.not_covered` does not (it has "post-2026 reference-rate correctness" instead, which upstream states in README prose rather than the receipt). The 2026 waiver shown in S4 is therefore not RFB-checked, and the product's evidence panel will not say so unless the export is fixed. Owner: engine lane (`scripts/export_static_data.py`).
- **R3 — Coverage badge is broader than the receipt.** Every preset row, including 2025 rows with CBS/IBS of 0.00 and all export rows, carries `cbs_ibs_is_arithmetic: "Conferido com Receita"`. The receipt covers fuzz vectors, not these rows. The script words it as "the engine's CBS/IBS/IS arithmetic was compared on 9,897 vectors" and bans "validado pela Receita". UI copy should match.
- **R4 — IPI has no proof node.** In `industria-moveis` 2025, the three proof nodes output 24188.67 (ICMS) and 10192.84 (PIS/Cofins); the remaining 13102.20 of `legacy_tax_brl` 47483.71 is IPI (`engine/contabench_vendored/rules/transition.py:200-203`) with no node or citation. IPI drops to zero from 2027 (same lines) also without a node. S3 claims "each line carries its law"; a viewer who sums the panel will find a gap. The script avoids explaining the IPI drop in voice. Either add a node upstream or soften S3.
- **R5 — Duel uses a counterfactual rate table.** The `dev_T6_0007` prompt carries `cbs_referencia 0.082`, not the 0.088 schedule of the presets. The S10 caption says "tabela de alíquotas contrafactual do benchmark"; do not present duel amounts as real-world tax.
- **R6 — "Closed book" still receives the rate table.** Both arms get rates in `DADOS`; the arms differ by statute text. The script says "sem o texto da lei / com o texto da lei", not "sem informação".
- **R7 — Scenario Lab arithmetic uses binary floats** (`src/modules/scenario-lab/scenarioMath.ts`, `Math.round`), and the contract keeps Layer 1 hidden until independent verification passes. S9 is gated on that; recording it also requires cutting S7 to stay under three minutes (2:56 with the swap, 3:12 without).
- **R8 — `generated_at_utc` in the manifest and `rfb_db_version.date` are 2026-11 dates.** Not a script issue; the script shows no dates from these fields.

## Conjectures (not verified)

- Statutory statements in narration (2026 test rates of 0.9 % and 0.1 % with waiver under LC 214 art. 348; PIS/Cofins extinct and CBS in force from 2027; ICMS/ISS step-down 2029–2032; extinction in 2033; split payment in LC 214 arts. 31–35) are taken from the engine's `proof_dag[*].citation` strings and `README.md`. I did not read the statute text. A human legal review of the narration is still required.
- 2.4 words/s is a comfortable pace for pt-BR voiceover; this is a working assumption, not measured here.
- The production URL and the repo URL on card T6 are placeholders/unverified.

## Dead ends

- Looked for existing UI strings to quote in screen directions: none exist (`src/app/` empty), so labels stayed `[UI-TBD]`.
- Considered narrating the cross-model scorecard rows (glm, qwen): dropped. They exist only on `val_cal`, one seed each, with 51 and 26 unparseable outputs for glm; too easy to misread in a 3-minute video.
- Considered using `dev_T6_0000` as the duel example (both arms wrong; statute arm off by 939.30): kept `dev_T6_0007` for clarity, but the "Melhora, mas não fecha" line and the 0.8818 figure keep the unflattering side in. A director who wants the harsher case can swap it in using the same matrix row format.

## Recommendations

1. Fix R2 and R4 upstream before recording, or soften S3/S8 wording.
2. Replace `[UI-TBD]` labels once the UI lands, then re-run the measurement script.
3. Re-check `sha256sum public/data/*.json` against section 5 of the script on recording day; if any hash differs, re-verify every number.
4. Get human accounting/legal sign-off on the narration; this lane did not verify statute text.
