# Storyboard and shot list — script variant C

Companion to `docs/video/script-c.md`. Beat ids (C1–C8) match the script.
Capture at 1920×1080, 30 fps, browser zoom 110%, light theme, cursor highlighted. Terminal: 18 pt mono, 100 columns, dark background.

## State of the product when this was written

`src/app/` was empty; only `src/lib/data.ts` and `src/lib/types.ts` existed. So every UI shot below is specified by the **data it must show** (artifact path + field), not by a route, selector or layout. Each UI shot has a **terminal fallback** that shows the same data from the committed JSON and can be recorded today. If a UI surface is missing or disagrees with the artifact at record time, use the fallback; do not mock a screen.

Before recording, run:

```bash
python3 docs/video/check_script_c_claims.py     # must print "0 failed"
sha256sum public/data/*.json                     # must match public/data/artifact-manifest.json
```

## Shot list

| Shot | Beat | Dur | Type | What must be visible | Data source | Motion / edit | Terminal fallback |
|---|---|---|---|---|---|---|---|
| S01 | C1 | 4 s | Title card | "Somi Fiscal" + "A IA explica; quem calcula é o motor." | `README.md` tagline | Static, fade in | Same card |
| S02 | C1 | 10 s | UI: replay card | Card `dev_T6_0006`, closed-book column only: `23972.51`, confidence `0.88`. Engine column blurred or collapsed. | `duel-replay.json` → `examples[task_id=dev_T6_0006].closed_book` | Slow push-in on the number | F1 |
| S03 | C2 | 9 s | UI: simulator | Preset "Indústria de móveis — venda B2B", net R$ 100.000,00, year control dragged 2025 → 2033 once, without stopping. Engine chip `contabench @ 9a708df`. | `presets.json` → `presets[0]`, `engine.commit` | Screen capture, real-time drag | F2 |
| S04 | C2 | 11 s | Terminal | Replay check: 45 rows recomputed, 0 mismatches, same digest twice. | Command in "Replay check" below | Type command, cut to output | — |
| S05 | C3 | 28 s | UI: proof panel | 2029 row selected. Three nodes highlighted one at a time, each with rule id, citation, inputs, output. Final sum line 19.331,74 + 8.800,00 + 1.770,00 = 29.901,74. | `presets.json` → `presets[id=industria-moveis].rows[year=2029].proof_dag` and `.answer` | One highlight per sentence of VO; hold 2 s on the sum | F3 |
| S06 | C4 | 16 s | UI: coverage + schedule | Three chips on the 2029 row: `Conferido com Receita`, `Modelo próprio`, `Alíquota estimada`. Then schedule id `mf_nota_tecnica_est_26_5`, label `official_baseline_est`. | `presets.json` → `rows[*].coverage`, `rate_schedule` | Circle the "estimada" chip | F4 |
| S07 | C5 | 20 s | UI: evidence card | `live_rfb`; repo `ReceitaFederal/calculadora-rtc-regime-regular`; commit `f1eebd7c`; DB `V0073`; seed 11; 10 000 → 9 897 → 0; tolerance `0.00`; fields vBC, vIS, vCBS, vIBS, pRedAliq; receipt sha `03c97650…`. | `evidence.json` → `rfb_receipt` | Count-up on the three numbers is fine as long as the final frame holds the real values for ≥ 2 s | F5 |
| S08 | C5 | 12 s | UI or lower-third | Negative control: mutation text verbatim, 1 000 → 986 → **11**. | `evidence.json` → `rfb_receipt.negative_control` | Red accent on 11; this is the only red in the evidence section | F5 |
| S09 | C6 | 14 s | UI: scope | Full `not_covered` list, five items, no truncation. Row scope note. | `evidence.json` → `rfb_receipt.not_covered`; `presets.json` → `coverage.scope_note` | Static; let it be read | F5 |
| S10 | C7 | 4 s | UI: banner | `real_recorded_replay_runs_not_live`; model id; split `dev`; seed 0. | `duel-replay.json` top-level | Static | F6 |
| S11 | C7 | 10 s | UI: replay card | `dev_T6_0006` (as_of 2026-06-15), three columns: engine `22004.17`; closed book `23972.51` (error `1968.34`); with statute `22004.17` (error `0.00`). | `duel-replay.json` → that example | Reveal columns left to right in VO order | F6 |
| S12 | C7 | 8 s | UI: replay card | `dev_T6_0000`: with statute `24454.69`, error `939.30`, confidence `0.95`. | same file | Hold on confidence next to error | F6 |
| S13 | C7 | 6 s | UI: replay card | `dev_T6_0008`: closed-book `parsed_ok: false`, no predicted value, marked wrong. | same file | Static | F6 |
| S14 | C7 | 4 s | Lower-third | "12 recorded cards · closed book exact 3 · with statute exact 10". | Count of `error_brl == "0.00"` per arm | Static | F6 |
| S15 | C8 | 8 s | UI: scorecard | Whole table, status `pilot_dev_val_only_not_test_frozen`, warning text. Must include the two weakest rows (`opencode-go/glm-5.3-flash`), unscrolled or scrolled into view. | `eval-scorecard.json` | Slow vertical scroll if needed | F7 |
| S16 | C8 | 6 s | End card | `public/data/artifact-manifest.json`: five file names with sha256 prefixes; engine commit. Repo URL. | `artifact-manifest.json` | Static, fade out | F8 |
| S17 | insert | 12 s | UI: Scenario Lab (optional) | Warning string verbatim above the inputs; one vector's inputs and outputs. No dates. | `scenario-vectors.json` → `warning`, `vectors[0]` | Static | F9 |

Total without insert: 170 s.

## Terminal fallbacks

All read-only; run from the repo root. `jq` is used for legibility; `python3 -m json.tool` works if `jq` is absent.

```bash
# F1 / F6 — replay cards
jq '.status, .model_id' public/data/duel-replay.json
jq '.examples[] | select(.task_id=="dev_T6_0006") | {as_of, engine: .ground_truth.primary_tax_brl,
     closed_book: (.closed_book | {predicted_tax_brl, error_brl, confidence}),
     with_statute: (.oracle_statute | {predicted_tax_brl, error_brl, confidence})}' public/data/duel-replay.json
jq '.examples[] | select(.task_id=="dev_T6_0000") | .oracle_statute | {predicted_tax_brl, error_brl, confidence}' public/data/duel-replay.json
jq '.examples[] | select(.task_id=="dev_T6_0008") | .closed_book | {parsed_ok, predicted_tax_brl}' public/data/duel-replay.json
jq '[.examples[] | .closed_book.error_brl == "0.00"] | map(select(.)) | length' public/data/duel-replay.json
jq '[.examples[] | .oracle_statute.error_brl == "0.00"] | map(select(.)) | length' public/data/duel-replay.json

# F2 — nine years of one preset
jq -r '.presets[0].rows[] | [.year, .answer.regime_era, .answer.legacy_tax_brl, .answer.cbs_highlighted_brl,
     .answer.ibs_highlighted_brl, .answer.highlighted_tax_brl] | @tsv' public/data/presets.json

# F3 — the 2029 proof graph
jq '.presets[0].rows[] | select(.year==2029) | .proof_dag' public/data/presets.json

# F4 — coverage labels and rate schedule
jq '.presets[0].rows[] | select(.year==2029) | .coverage' public/data/presets.json
jq '.rate_schedule | {schedule_id, label}' public/data/presets.json

# F5 — Receita receipt, negative control, scope
jq '.rfb_receipt | {mode, rfb_repo, rfb_commit_sha, rfb_db_version, seed, n_vectors, n_compared,
     n_discrepancies, tolerance_brl, fields_compared, sha256}' public/data/evidence.json
jq '.rfb_receipt.negative_control, .rfb_receipt.not_covered' public/data/evidence.json

# F7 — scorecard
jq -r '.status, .warning, (.rows[] | [.model_id, .arm, .split, .n_items, .exact_accuracy, .n_unparseable] | @tsv)' public/data/eval-scorecard.json

# F8 — manifest
jq '.artifacts, .vendored_engine.engine.commit' public/data/artifact-manifest.json

# F9 — scenario warning
jq '.warning, .vectors[0]' public/data/scenario-vectors.json
```

## Replay check (shot S04)

Needs the `contabench` checkout and its virtualenv next to this repo; it is not runnable from this repo alone (see the report: the vendored `transition.py` still imports from the `contabench` package). It writes nothing.

```bash
PYTHONDONTWRITEBYTECODE=1 ../contabench/.venv/bin/python -B - <<'PY'
import hashlib, json, sys
from datetime import date
from decimal import Decimal
sys.path.insert(0, "../contabench/src")
from contabench.rules.transition import evaluate_transition
from contabench.schema import OFFICIAL_BASELINE_SCHEDULE

def dec(o):
    if isinstance(o, Decimal): return str(o)
    if isinstance(o, date): return o.isoformat()
    if isinstance(o, dict): return {str(k): dec(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)): return [dec(v) for v in o]
    if hasattr(o, "model_dump"): return dec(o.model_dump())
    return o

committed = json.load(open("public/data/presets.json"))
rows = bad = 0
out = []
for p in committed["presets"]:
    for r in p["rows"]:
        answer, proof = evaluate_transition(p["facts"], date(r["year"], 6, 15), OFFICIAL_BASELINE_SCHEDULE)
        answer, proof = dec(answer), dec(proof)
        rows += 1
        bad += (answer != r["answer"]) or (proof != r["proof_dag"])
        out.append([answer, proof])
print("rows", rows, "mismatch", bad, "digest", hashlib.sha256(json.dumps(out, sort_keys=True).encode()).hexdigest())
PY
```

Observed on the orchestrator VM, two separate processes: `rows 45 mismatch 0 digest 8662277b918b7dce4d00fe2c476ebc402aa465cb9706fadfd9f8c21ed2a3bbf0`. If the machine used for recording has no `contabench` checkout, replace S04 with a 4-second lower-third "45 preset rows re-derived from the engine, 0 differences (docs/video/storyboard.md)" and give the remaining seconds to S05.

## Framing and edit rules

- Hold every frame that carries a number for at least 2 seconds after the VO finishes saying it.
- Amounts on screen use the product's formatting; VO reads them in English. Never round a value in a caption that is exact in the artifact.
- No stock footage of payment terminals, PIX, cards or bank apps. No calendar or countdown graphics.
- No tick or "verified" badge on anything outside the five fields of the Receita receipt. Legacy-tax rows carry `Modelo próprio`.
- Do not stop the year control on 2025 or 2026 for the `industria-moveis` preset while the proof panel is open: those rows have an IPI amount (13.102,20) in the total with no proof node. If the panel is open during the drag in S03, close it first.
- Do not put `dev_T6_0001`, `0002`, `0003`, `0005`, `0008` or `0009` proof graphs on screen: they contain the rule id `LC214_ART47_SPLIT_PAYMENT_CREDIT`. S13 shows only the answer columns of `dev_T6_0008`, not its proof graph.
- Hashes on screen: first 8 hex characters plus an ellipsis; the full values are in the manifest shot.
- Music, if any, under −24 LUFS relative to VO; none during S07–S09.

## Pre-record checklist

- [ ] `python3 docs/video/check_script_c_claims.py` prints `0 failed`.
- [ ] `sha256sum public/data/*.json` matches `public/data/artifact-manifest.json`.
- [ ] Each UI shot compared field-by-field with its terminal fallback output; any difference → use the fallback and file a defect.
- [ ] The words "countdown", "intercepta", "75%" and "todo centavo" appear nowhere in any captured frame.
- [ ] Every post-2026 amount in frame has `Alíquota estimada` in the same frame.
- [ ] Replay banner `real_recorded_replay_runs_not_live` is in frame for the first replay card.
- [ ] Operator has confirmed or cut the background sentence in C1 (see script ledger).
