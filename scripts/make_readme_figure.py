#!/usr/bin/env python3
"""Draw the README hero and the scorecard figure from the published artifacts.

    python3 scripts/make_readme_figure.py

Python stdlib only. Reads two files and writes four SVGs into docs/assets/:

* public/data/presets.json       -> hero-light.svg, hero-dark.svg
* public/data/eval-scorecard.json -> fig-scorecard-light.svg, fig-scorecard-dark.svg

No value is typed here. The hero takes the transition schedule from the proof
steps of one preset: ten dots per year, lit once the new tax has taken that
tenth. The figure prints each accuracy with the digits the scorecard carries.
Rerunning on unchanged artifacts leaves the files byte-identical.
"""
from __future__ import annotations

import json
import math
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "public" / "data"
OUT = ROOT / "docs" / "assets"

# Tone ladder (docs/brand.md). Large fills take a quiet tone in both themes; the
# loud tone is kept for lines, words and small marks. "core" is the lit dot as a
# share of the full dot and "thin" scales strokes: light marks on a dark page
# look heavier, so the dark file draws them a little smaller.
THEMES = {
    "light": {"loud": "#111111", "mass": "#d9d8cb", "mid": "#b9b8ab", "muted": "#666660", "core": 0.70, "thin": 1.0},
    "dark": {"loud": "#fffff5", "mass": "#2f3742", "mid": "#4d5662", "muted": "#9a9a90", "core": 0.64, "thin": 0.9},
}
SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"


def num(v: float) -> str:
    return f"{v:.2f}".rstrip("0").rstrip(".")


# ------------------------------------------------------------------ hero
# The Somi dot and lean, from the mark (diameter 29.88 on a 36 pitch, each row
# 8.64 to the right of the row below), scaled to a 22 pitch. Test-year amounts
# (2026 to 2028) are smaller than one dot and are not drawn.
HERO_WIDTH = 880
PITCH = 22.0
RADIUS = PITCH * 14.94 / 36
LEAN = PITCH * 8.64 / 36
BLOCK_COLS, BLOCK_ROWS = 2, 5          # ten dots per year
STRIDE = 3.4 * PITCH                    # from one year to the next
LABEL_SIZE, LABEL_GAP, MARGIN = 28.0, 14.0, 20.0
PRESET_ID = "industria-moveis"
OLD_FEDERAL_STEP = "LEI10637_10833_PIS_COFINS_NC"
STEPDOWN_STEP = "EC132_ADCT128_STEPDOWN_2029_2032"
DUAL_STEP = "LC214_ART12_POR_FORA"
FULL_STEP = "EC132_2033_FULL_DUAL_VAT"
BANDS = ((1, "pis/cofins", "cbs"), (2, "icms/iss", "ibs"))      # schedule column, old taxes, new tax


def read_schedule() -> list[tuple[int, int, int]]:
    """(year, new dots in the upper band, new dots in the lower band), out of ten."""
    presets = json.loads((DATA / "presets.json").read_text(encoding="utf-8"))
    preset = next(p for p in presets["presets"] if p["id"] == PRESET_ID)
    dots = BLOCK_COLS * BLOCK_ROWS
    out = []
    for row in preset["rows"]:
        steps = {s["rule_id"]: s for s in row["proof_dag"]}
        upper = 0 if OLD_FEDERAL_STEP in steps else dots
        if FULL_STEP in steps:
            lower = dots
        elif DUAL_STEP in steps:
            lower = int(Decimal(steps[DUAL_STEP]["inputs"]["ibs_ramp"]) * dots)
            down = steps[STEPDOWN_STEP]
            kept = Decimal(down["inputs"]["base_rate"]) * (dots - lower) / dots
            if Decimal(down["output"]) != kept:
                raise SystemExit(f"{row['year']}: step-down and ramp no longer add up to ten dots")
        else:
            lower = 0
        out.append((int(row["year"]), upper, lower))
    return out


def label(text: str, x: float, y: float, fill: str, anchor: str = "start") -> str:
    """Outlined lowercase word; (x, y) is the left, right or centre of its baseline."""
    width, d = LABELS[text]
    k = LABEL_SIZE / 100.0
    if anchor == "end":
        x -= width * k
    elif anchor == "middle":
        x -= width * k / 2
    return f'<path fill="{fill}" transform="translate({num(x)} {num(y - 101 * k)}) scale({num(k)})" d="{d}"/>'


def dots(points: list[tuple[float, float]], radius: float) -> str:
    return "".join(f'<circle cx="{num(x)}" cy="{num(y)}" r="{num(radius)}"/>' for x, y in points)


def hero(theme: str, schedule: list[tuple[int, int, int]]) -> str:
    """Grid: old names | one leaning block per year | new names, and one baseline of years below."""
    c = THEMES[theme]
    k = LABEL_SIZE / 100.0
    old_width = max(LABELS[old][0] for _, old, _ in BANDS) * k
    new_width = max(LABELS[new][0] for _, _, new in BANDS) * k
    span = (len(schedule) - 1) * STRIDE + (BLOCK_COLS - 1) * PITCH + 2 * RADIUS + (BLOCK_ROWS - 1) * LEAN
    side = (HERO_WIDTH - (old_width + LABEL_GAP + span + LABEL_GAP + new_width)) / 2
    if side < MARGIN:
        raise SystemExit("hero: the year blocks no longer fit between the labels")
    left = side + old_width + LABEL_GAP                 # left edge of the lowest row of every band
    band_height = (BLOCK_ROWS - 1) * PITCH
    seats, lit, words = [], [], []
    for b, (col, old_name, new_name) in enumerate(BANDS):
        floor = MARGIN + RADIUS + band_height + b * (band_height + 2 * PITCH)     # centre line of the band's lowest row
        for i, entry in enumerate(schedule):
            for n in range(BLOCK_COLS * BLOCK_ROWS):
                r = n // BLOCK_COLS
                point = (left + RADIUS + i * STRIDE + (n % BLOCK_COLS) * PITCH + r * LEAN, floor - r * PITCH)
                seats.append(point)
                if n < entry[col]:
                    lit.append(point)
        mid = floor - band_height / 2 + LABEL_SIZE * 0.25
        words.append(label(old_name, left - LABEL_GAP, mid, c["muted"], "end"))
        words.append(label(new_name, left + span + LABEL_GAP, mid, c["loud"]))
    # Years that get a number: the first, the last, and the year each new tax first takes a dot.
    marked = {schedule[0][0], schedule[-1][0]}
    marked.update(next(e[0] for e in schedule if e[col]) for col, _, _ in BANDS)
    baseline = floor + RADIUS + 16 + LABEL_SIZE * 0.745
    for i, entry in enumerate(schedule):
        if entry[0] in marked:
            x = left + RADIUS + i * STRIDE + (BLOCK_COLS - 1) * PITCH / 2
            words.append(label(str(entry[0]), x, baseline, c["muted"], "middle"))
    height = math.ceil(baseline + MARGIN)
    years = sorted(marked)
    title = (f"Calendário de {years[0]} a {years[-1]} em pontos, dez por ano, conforme o cronograma do motor: "
             f"a CBS ocupa o lugar de PIS/Cofins a partir de {years[1]} e o IBS ocupa o de ICMS/ISS aos poucos, de {years[2]} a {years[-1]}.")
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {HERO_WIDTH} {height}" role="img">'
        f"<title>{title}</title>\n"
        f'<g fill="{c["mass"]}">{dots(seats, RADIUS)}</g>\n'
        f'<g fill="{c["loud"]}">{dots(lit, RADIUS * c["core"])}</g>\n'
        + "\n".join(words) + "\n</svg>\n"
    )


# ------------------------------------------------------------------ figure
ARMS = ("arm0_parametric", "arm1b_oracle_statute")      # without the law, with the full law text in the prompt
ARM_HEADS = ("sem lei", "com a lei")


def read_scorecard():
    card = json.loads((DATA / "eval-scorecard.json").read_text(encoding="utf-8"), parse_float=Decimal)
    metric = card["primary_metric"]
    pairs: dict[tuple[str, str], dict] = {}
    for row in card["rows"]:
        slot = pairs.setdefault((row["model_id"], row["split"]), {"main": {}, "other": {a: [] for a in ARMS}})
        if row["seed"] == 0 and row["prompt_variant"] == 0:
            slot["main"][row["arm"]] = row[metric]
        else:
            slot["other"][row["arm"]].append(row[metric])
    sizes = sorted({row["n_items"] for row in card["rows"]})
    return card["metric_definitions"][metric]["label_pt"], sizes, pairs


def percent(share: Decimal) -> str:
    """Share as a percentage with every digit the file carries, pt-BR comma, no rounding."""
    value = share * 100
    text = f"{value:.2f}"
    if Decimal(text) != value:
        raise SystemExit(f"{share} does not fit two decimals; widen the label instead of rounding")
    return text.replace(".", ",") + "%"


def figure(theme: str, metric_label: str, sizes: list[int], pairs: dict) -> str:
    """Columns: model and split | track from zero to the engine line | one right-aligned number column per arm."""
    c = THEMES[theme]
    width, x0, x1, top, step, fs = 760, 214, 520, 82, 60, 20
    cols = (634, width)                                 # right edge of each number column
    last = top + step * (len(pairs) - 1)
    height = last + 72
    w = num(2 * c["thin"])

    def x(share: Decimal) -> float:
        return x0 + float(share) * (x1 - x0)

    ring = f'r="6" fill="none" stroke="{c["muted"]}" stroke-width="{w}"'
    solid = f'r="7" fill="{c["loud"]}"'
    t = [f'<g font-family="{SANS}" font-size="{fs}" style="font-variant-numeric:tabular-nums">']
    t.append(f'<text x="{x1 - 12}" y="24" text-anchor="end" fill="{c["loud"]}">motor (referência)</text>'
             f'<path d="M{x1} 6V{last + 26}" stroke="{c["loud"]}" stroke-width="{w}"/>'
             f'<circle cx="{cols[0] - 80}" cy="17" {ring}/>'
             f'<text x="{cols[0]}" y="24" text-anchor="end" fill="{c["muted"]}">{ARM_HEADS[0]}</text>'
             f'<circle cx="{cols[1] - 102}" cy="17" {solid}/>'
             f'<text x="{cols[1]}" y="24" text-anchor="end" fill="{c["loud"]}">{ARM_HEADS[1]}</text>')
    for i, ((model, split), slot) in enumerate(pairs.items()):
        y = top + i * step
        a, b = (slot["main"][arm] for arm in ARMS)
        xa, xb = x(a), x(b)
        t.append(f'<text x="0" y="{y - 4}" fill="{c["loud"]}">{model.split("/")[-1]}</text>'
                 f'<text x="0" y="{y + 20}" fill="{c["muted"]}">{split}</text>')
        t.append(f'<path d="M{x0} {y}H{num(xa - 6)}M{num(xb)} {y}H{x1}" stroke="{c["mass"]}" stroke-width="{w}"/>'
                 f'<path d="M{num(xa + 6)} {y}H{num(xb)}" stroke="{c["mid"]}" stroke-width="{w}"/>'
                 f'<circle cx="{num(xa)}" cy="{y}" {ring}/>'
                 f'<circle cx="{num(xb)}" cy="{y}" {solid}/>')
        ticks = "".join(f"M{num(x(v))} {y + 12}v9" for arm in ARMS for v in slot["other"][arm])
        if ticks:
            t.append(f'<path d="{ticks}" stroke="{c["muted"]}" stroke-width="{w}"/>')
        t.append(f'<text x="{cols[0]}" y="{y + 7}" text-anchor="end" fill="{c["muted"]}">{percent(a)}</text>'
                 f'<text x="{cols[1]}" y="{y + 7}" text-anchor="end" fill="{c["loud"]}">{percent(b)}</text>')
    t.append(f'<path d="M{x0 + 1} {height - 22}v9" stroke="{c["muted"]}" stroke-width="{w}"/>'
             f'<text x="{x0 + 12}" y="{height - 10}" fill="{c["muted"]}">demais execuções</text>')
    t.append("</g>")
    per_run = " ou ".join(str(n) for n in sizes)
    title = (f"{metric_label} por execução gravada do piloto, sem lei e com a lei no prompt, "
             f"{per_run} itens por execução. A linha à direita é o motor, referência da métrica.")
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" role="img">'
            f"<title>{title}</title>\n" + "\n".join(t) + "\n</svg>\n")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    schedule = read_schedule()
    metric_label, sizes, pairs = read_scorecard()
    for theme in THEMES:
        (OUT / f"hero-{theme}.svg").write_text(hero(theme, schedule), encoding="utf-8")
        (OUT / f"fig-scorecard-{theme}.svg").write_text(figure(theme, metric_label, sizes, pairs), encoding="utf-8")
    print("wrote", ", ".join(sorted(p.name for p in OUT.glob("*.svg") if p.name[:4] in ("hero", "fig-"))))


# Hero words, outlined from Satoshi Medium at size 100 (tracking -0.04em): (advance width, path).
# The font is not in this repository; these outlines are the only copy needed.
LABELS = {
    "pis/cofins": (388.5, "M6.8 122.9V52.1H15.3L16 60.9Q18.4 55.8 23.1 53.3Q27.9 50.7 33.7 50.7Q40.7 50.7 45.8 54Q50.9 57.2 53.6 63Q56.4 68.7 56.4 76.2Q56.4 83.7 53.8 89.6Q51.1 95.5 46 98.9Q41 102.3 33.7 102.3Q27.8 102.3 23.2 99.9Q18.6 97.5 16.2 93V122.9ZM16.3 76.6Q16.3 81.5 18.1 85.5Q20 89.4 23.4 91.6Q26.9 93.8 31.7 93.8Q36.5 93.8 39.9 91.6Q43.3 89.3 45.1 85.4Q47 81.5 47 76.6Q47 71.5 45.1 67.6Q43.3 63.7 39.9 61.5Q36.5 59.3 31.7 59.3Q26.9 59.3 23.4 61.5Q20 63.7 18.1 67.6Q16.3 71.5 16.3 76.6ZM62.8 101V52.1H72.2V101ZM67.4 40.5Q64.9 40.5 63 38.6Q61.2 36.8 61.2 34.3Q61.2 31.7 63 29.9Q64.9 28.1 67.4 28.1Q70 28.1 71.8 29.9Q73.6 31.7 73.6 34.3Q73.6 36.8 71.8 38.6Q70 40.5 67.4 40.5ZM77.8 86.8H86.8Q86.8 90.5 89.5 92.7Q92.2 94.8 96.8 94.8Q101.8 94.8 104.5 92.9Q107.2 90.9 107.2 87.6Q107.2 85.2 105.8 83.6Q104.3 82 100.5 81L91.9 79Q85.4 77.4 82.2 74.1Q79.1 70.8 79.1 65.4Q79.1 60.9 81.4 57.6Q83.8 54.3 88 52.5Q92.1 50.7 97.5 50.7Q102.9 50.7 106.8 52.6Q110.8 54.5 113 57.9Q115.3 61.3 115.4 66H106.4Q106.3 62.2 103.9 60.1Q101.5 58 97.2 58Q92.8 58 90.4 59.9Q88 61.8 88 65.1Q88 70 95.2 71.8L103.8 73.8Q110 75.3 113.1 78.4Q116.2 81.6 116.2 87Q116.2 91.6 113.7 95.1Q111.2 98.5 106.8 100.4Q102.5 102.2 96.6 102.2Q88 102.2 82.9 98Q77.8 93.8 77.8 86.8ZM125.5 101H116.2L144.4 28.8H153.8ZM144.5 76.6Q144.5 68.9 147.6 63.1Q150.6 57.3 156 54Q161.4 50.7 168.5 50.7Q177.7 50.7 183.8 55.6Q189.9 60.5 191.1 68.6H181.7Q180.5 63.9 177 61.5Q173.5 59.1 168.8 59.1Q164.4 59.1 161 61.2Q157.6 63.4 155.7 67.3Q153.8 71.2 153.8 76.5Q153.8 81.8 155.6 85.7Q157.4 89.5 160.7 91.7Q164 93.8 168.4 93.8Q173.4 93.8 177 91.3Q180.6 88.8 181.8 84.5H191.2Q190.3 89.8 187.1 93.8Q184 97.7 179.1 100Q174.3 102.2 168.4 102.2Q161.2 102.2 155.8 99Q150.5 95.8 147.5 90.1Q144.5 84.3 144.5 76.6ZM193.9 76.5Q193.9 69 197.2 63.2Q200.5 57.4 206.3 54.1Q212.1 50.8 219.4 50.8Q226.8 50.8 232.5 54.1Q238.2 57.4 241.5 63.2Q244.8 69 244.8 76.5Q244.8 84 241.5 89.8Q238.2 95.6 232.5 98.9Q226.8 102.2 219.4 102.2Q212.1 102.2 206.3 98.9Q200.5 95.6 197.2 89.8Q193.9 84 193.9 76.5ZM203.4 76.5Q203.4 81.6 205.4 85.5Q207.5 89.4 211.1 91.6Q214.7 93.8 219.4 93.8Q224.1 93.8 227.7 91.6Q231.3 89.4 233.3 85.5Q235.3 81.6 235.3 76.5Q235.3 71.3 233.3 67.5Q231.3 63.6 227.7 61.4Q224.1 59.2 219.4 59.2Q214.7 59.2 211.1 61.4Q207.5 63.6 205.4 67.5Q203.4 71.3 203.4 76.5ZM245.7 52.1H273.9V60H245.7ZM274.2 27.8V35.9Q273.3 35.9 272.2 35.9Q271.2 35.9 270 35.9Q265.4 35.9 263.9 38.1Q262.3 40.3 262.3 44.3V101H252.9V44.3Q252.9 38.3 255 34.5Q257 30.8 260.5 29.1Q263.9 27.4 268.4 27.4Q269.8 27.4 271.3 27.5Q272.8 27.6 274.2 27.8ZM278.6 101V52.1H288V101ZM283.2 40.5Q280.7 40.5 278.8 38.6Q277 36.8 277 34.3Q277 31.7 278.8 29.9Q280.7 28.1 283.2 28.1Q285.8 28.1 287.6 29.9Q289.4 31.7 289.4 34.3Q289.4 36.8 287.6 38.6Q285.8 40.5 283.2 40.5ZM307 101H297.6V52.1H306.1L307.1 59.6Q309.4 55.4 313.8 53.1Q318.1 50.7 323.3 50.7Q332.9 50.7 337.5 56.2Q342.1 61.7 342.1 71V101H332.7V73.2Q332.7 65.8 329.5 62.5Q326.3 59.3 320.9 59.3Q314.3 59.3 310.6 63.6Q307 67.9 307 75.1ZM346.5 86.8H355.5Q355.6 90.5 358.2 92.7Q360.9 94.8 365.5 94.8Q370.5 94.8 373.2 92.9Q375.9 90.9 375.9 87.6Q375.9 85.2 374.5 83.6Q373 82 369.2 81L360.6 79Q354.1 77.4 350.9 74.1Q347.8 70.8 347.8 65.4Q347.8 60.9 350.1 57.6Q352.5 54.3 356.6 52.5Q360.8 50.7 366.2 50.7Q371.6 50.7 375.5 52.6Q379.5 54.5 381.8 57.9Q384 61.3 384.1 66H375.1Q375 62.2 372.6 60.1Q370.1 58 365.9 58Q361.5 58 359.1 59.9Q356.7 61.8 356.7 65.1Q356.7 70 363.9 71.8L372.5 73.8Q378.7 75.3 381.8 78.4Q384.9 81.6 384.9 87Q384.9 91.6 382.4 95.1Q379.9 98.5 375.5 100.4Q371.2 102.2 365.3 102.2Q356.7 102.2 351.6 98Q346.5 93.8 346.5 86.8Z"),
    "icms/iss": (329.4, "M6.8 101V52.1H16.2V101ZM11.4 40.5Q8.9 40.5 7 38.6Q5.2 36.8 5.2 34.3Q5.2 31.7 7 29.9Q8.9 28.1 11.4 28.1Q14 28.1 15.8 29.9Q17.6 31.7 17.6 34.3Q17.6 36.8 15.8 38.6Q14 40.5 11.4 40.5ZM22.6 76.6Q22.6 68.9 25.6 63.1Q28.7 57.3 34.1 54Q39.5 50.7 46.6 50.7Q55.8 50.7 61.9 55.6Q68 60.5 69.2 68.6H59.8Q58.6 63.9 55.1 61.5Q51.6 59.1 46.9 59.1Q42.5 59.1 39.1 61.2Q35.7 63.4 33.8 67.3Q31.9 71.2 31.9 76.5Q31.9 81.8 33.7 85.7Q35.5 89.5 38.8 91.7Q42.1 93.8 46.5 93.8Q51.5 93.8 55.1 91.3Q58.7 88.8 59.9 84.5H69.3Q68.4 89.8 65.2 93.8Q62.1 97.7 57.2 100Q52.4 102.2 46.5 102.2Q39.3 102.2 33.9 99Q28.6 95.8 25.6 90.1Q22.6 84.3 22.6 76.6ZM84.6 101H75.2V52.1H83.6L84.9 61.1L83.7 60.3Q85.2 56.2 89.2 53.5Q93.3 50.7 99.1 50.7Q105.7 50.7 109.9 54.2Q114.2 57.7 115.5 63.5H113.8Q114.8 57.7 119.3 54.2Q123.8 50.7 130.4 50.7Q138.8 50.7 143.6 55.6Q148.4 60.5 148.4 69V101H139.2V71.3Q139.2 65.5 136.2 62.4Q133.3 59.2 128.3 59.2Q124.8 59.2 122.2 60.8Q119.5 62.3 118 65.2Q116.5 68.1 116.5 72V101H107.2V71.2Q107.2 65.4 104.3 62.4Q101.4 59.3 96.4 59.3Q92.9 59.3 90.2 60.8Q87.5 62.4 86.1 65.2Q84.6 68.1 84.6 72ZM152.8 86.8H161.8Q161.8 90.5 164.5 92.7Q167.2 94.8 171.8 94.8Q176.8 94.8 179.5 92.9Q182.2 90.9 182.2 87.6Q182.2 85.2 180.8 83.6Q179.3 82 175.5 81L166.9 79Q160.4 77.4 157.2 74.1Q154.1 70.8 154.1 65.4Q154.1 60.9 156.4 57.6Q158.8 54.3 162.9 52.5Q167.1 50.7 172.5 50.7Q177.9 50.7 181.8 52.6Q185.8 54.5 188.1 57.9Q190.3 61.3 190.4 66H181.4Q181.3 62.2 178.9 60.1Q176.4 58 172.2 58Q167.8 58 165.4 59.9Q163 61.8 163 65.1Q163 70 170.2 71.8L178.8 73.8Q185 75.3 188.1 78.4Q191.2 81.6 191.2 87Q191.2 91.6 188.7 95.1Q186.2 98.5 181.8 100.4Q177.5 102.2 171.6 102.2Q163 102.2 157.9 98Q152.8 93.8 152.8 86.8ZM200.5 101H191.2L219.4 28.8H228.8ZM231.6 101V52.1H241V101ZM236.2 40.5Q233.7 40.5 231.8 38.6Q230 36.8 230 34.3Q230 31.7 231.8 29.9Q233.7 28.1 236.2 28.1Q238.8 28.1 240.6 29.9Q242.4 31.7 242.4 34.3Q242.4 36.8 240.6 38.6Q238.8 40.5 236.2 40.5ZM246.6 86.8H255.6Q255.7 90.5 258.3 92.7Q261 94.8 265.6 94.8Q270.6 94.8 273.3 92.9Q276 90.9 276 87.6Q276 85.2 274.6 83.6Q273.1 82 269.3 81L260.7 79Q254.2 77.4 251 74.1Q247.9 70.8 247.9 65.4Q247.9 60.9 250.2 57.6Q252.6 54.3 256.8 52.5Q260.9 50.7 266.3 50.7Q271.7 50.7 275.6 52.6Q279.6 54.5 281.9 57.9Q284.1 61.3 284.2 66H275.2Q275.1 62.2 272.7 60.1Q270.2 58 266 58Q261.6 58 259.2 59.9Q256.8 61.8 256.8 65.1Q256.8 70 264 71.8L272.6 73.8Q278.8 75.3 281.9 78.4Q284.9 81.6 284.9 87Q284.9 91.6 282.5 95.1Q280 98.5 275.6 100.4Q271.3 102.2 265.4 102.2Q256.8 102.2 251.7 98Q246.6 93.8 246.6 86.8ZM287.4 86.8H296.4Q296.4 90.5 299.1 92.7Q301.8 94.8 306.4 94.8Q311.4 94.8 314.1 92.9Q316.8 90.9 316.8 87.6Q316.8 85.2 315.4 83.6Q313.9 82 310.1 81L301.5 79Q295 77.4 291.8 74.1Q288.7 70.8 288.7 65.4Q288.7 60.9 291 57.6Q293.4 54.3 297.6 52.5Q301.7 50.7 307.1 50.7Q312.5 50.7 316.4 52.6Q320.4 54.5 322.6 57.9Q324.9 61.3 325 66H316Q315.9 62.2 313.5 60.1Q311.1 58 306.8 58Q302.4 58 300 59.9Q297.6 61.8 297.6 65.1Q297.6 70 304.8 71.8L313.4 73.8Q319.6 75.3 322.7 78.4Q325.8 81.6 325.8 87Q325.8 91.6 323.3 95.1Q320.8 98.5 316.4 100.4Q312.1 102.2 306.2 102.2Q297.6 102.2 292.5 98Q287.4 93.8 287.4 86.8Z"),
    "cbs": (150.2, "M3.6 76.6Q3.6 68.9 6.7 63.1Q9.7 57.3 15.1 54Q20.5 50.7 27.6 50.7Q36.8 50.7 42.9 55.6Q49 60.5 50.2 68.6H40.8Q39.6 63.9 36.1 61.5Q32.6 59.1 27.9 59.1Q23.5 59.1 20.1 61.2Q16.7 63.4 14.8 67.3Q12.9 71.2 12.9 76.5Q12.9 81.8 14.7 85.7Q16.5 89.5 19.8 91.7Q23.1 93.8 27.5 93.8Q32.5 93.8 36.1 91.3Q39.7 88.8 40.9 84.5H50.3Q49.4 89.8 46.2 93.8Q43.1 97.7 38.2 100Q33.4 102.2 27.5 102.2Q20.3 102.2 14.9 99Q9.6 95.8 6.6 90.1Q3.6 84.3 3.6 76.6ZM64.7 101H56.2V27.4H65.6V60.5Q68 55.7 72.7 53.2Q77.4 50.7 83.4 50.7Q90.4 50.7 95.4 54.1Q100.4 57.4 103.1 63.3Q105.8 69.2 105.8 76.8Q105.8 84.1 103 89.9Q100.2 95.7 95.1 99Q89.9 102.2 82.8 102.2Q77.1 102.2 72.4 99.7Q67.8 97 65.4 92.1ZM65.7 76.4Q65.7 81.5 67.5 85.4Q69.4 89.3 72.8 91.5Q76.3 93.7 81.1 93.7Q85.9 93.7 89.3 91.5Q92.7 89.3 94.5 85.4Q96.4 81.5 96.4 76.4Q96.4 71.4 94.5 67.5Q92.7 63.7 89.3 61.4Q85.9 59.2 81.1 59.2Q76.3 59.2 72.8 61.4Q69.4 63.6 67.5 67.5Q65.7 71.3 65.7 76.4ZM108.2 86.8H117.2Q117.2 90.5 119.9 92.7Q122.6 94.8 127.2 94.8Q132.2 94.8 134.9 92.9Q137.6 90.9 137.6 87.6Q137.6 85.2 136.2 83.6Q134.7 82 130.9 81L122.3 79Q115.8 77.4 112.6 74.1Q109.5 70.8 109.5 65.4Q109.5 60.9 111.8 57.6Q114.2 54.3 118.3 52.5Q122.5 50.7 127.9 50.7Q133.3 50.7 137.2 52.6Q141.2 54.5 143.4 57.9Q145.7 61.3 145.8 66H136.8Q136.7 62.2 134.3 60.1Q131.8 58 127.6 58Q123.2 58 120.8 59.9Q118.4 61.8 118.4 65.1Q118.4 70 125.6 71.8L134.2 73.8Q140.4 75.3 143.5 78.4Q146.6 81.6 146.6 87Q146.6 91.6 144.1 95.1Q141.6 98.5 137.2 100.4Q132.9 102.2 127 102.2Q118.4 102.2 113.3 98Q108.2 93.8 108.2 86.8Z"),
    "ibs": (119.8, "M6.8 101V52.1H16.2V101ZM11.4 40.5Q8.9 40.5 7 38.6Q5.2 36.8 5.2 34.3Q5.2 31.7 7 29.9Q8.9 28.1 11.4 28.1Q14 28.1 15.8 29.9Q17.6 31.7 17.6 34.3Q17.6 36.8 15.8 38.6Q14 40.5 11.4 40.5ZM34.3 101H25.8V27.4H35.2V60.5Q37.6 55.7 42.3 53.2Q47 50.7 53 50.7Q60 50.7 65 54.1Q70 57.4 72.7 63.3Q75.4 69.2 75.4 76.8Q75.4 84.1 72.6 89.9Q69.8 95.7 64.7 99Q59.5 102.2 52.4 102.2Q46.7 102.2 42 99.7Q37.4 97 35 92.1ZM35.3 76.4Q35.3 81.5 37.1 85.4Q39 89.3 42.5 91.5Q45.9 93.7 50.7 93.7Q55.5 93.7 58.9 91.5Q62.3 89.3 64.2 85.4Q66 81.5 66 76.4Q66 71.4 64.2 67.5Q62.3 63.7 58.9 61.4Q55.5 59.2 50.7 59.2Q45.9 59.2 42.5 61.4Q39 63.6 37.1 67.5Q35.3 71.3 35.3 76.4ZM77.8 86.8H86.8Q86.8 90.5 89.5 92.7Q92.2 94.8 96.8 94.8Q101.8 94.8 104.5 92.9Q107.2 90.9 107.2 87.6Q107.2 85.2 105.8 83.6Q104.3 82 100.5 81L91.9 79Q85.4 77.4 82.2 74.1Q79.1 70.8 79.1 65.4Q79.1 60.9 81.4 57.6Q83.8 54.3 88 52.5Q92.1 50.7 97.5 50.7Q102.9 50.7 106.8 52.6Q110.8 54.5 113 57.9Q115.3 61.3 115.4 66H106.4Q106.3 62.2 103.9 60.1Q101.5 58 97.2 58Q92.8 58 90.4 59.9Q88 61.8 88 65.1Q88 70 95.2 71.8L103.8 73.8Q110 75.3 113.1 78.4Q116.2 81.6 116.2 87Q116.2 91.6 113.7 95.1Q111.2 98.5 106.8 100.4Q102.5 102.2 96.6 102.2Q88 102.2 82.9 98Q77.8 93.8 77.8 86.8Z"),
    "2025": (230.7, "M53.4 100.9 4.6 101V93.5L27.9 73.4Q32.3 69.7 35.2 66.7Q38.1 63.7 39.8 61.2Q41.5 58.6 42.2 56.1Q42.9 53.6 42.9 50.7Q42.9 43.9 39.2 40.1Q35.6 36.2 29.1 36.2Q22.3 36.2 18.3 40.8Q14.2 45.3 14.1 53H4.3Q4.5 45.3 7.6 39.5Q10.7 33.7 16.2 30.6Q21.8 27.4 29.1 27.4Q36.4 27.4 41.7 30.2Q47 33 50 38Q52.9 43.1 52.9 50Q52.9 53.9 51.9 57.4Q50.9 60.8 48.8 64.2Q46.6 67.5 43.2 71Q39.8 74.6 35 78.8L16.1 95.2L12.8 91.8H53.4ZM58.4 64.9Q58.4 53.6 62.1 45.2Q65.7 36.8 72.4 32.1Q79.1 27.3 88.2 27.3Q97.3 27.3 104 32.1Q110.6 36.8 114.3 45.2Q117.9 53.6 117.9 64.9Q117.9 76.2 114.3 84.6Q110.8 93 104.2 97.6Q97.5 102.3 88.2 102.3Q78.8 102.3 72.2 97.6Q65.5 93 62 84.6Q58.4 76.2 58.4 64.9ZM68.1 64.9Q68.1 73.8 70.5 80.2Q72.9 86.7 77.3 90.1Q81.8 93.5 88.2 93.5Q94.5 93.5 99 90.1Q103.5 86.7 105.8 80.2Q108.2 73.8 108.2 64.9Q108.2 55.9 105.8 49.5Q103.5 43 99 39.6Q94.5 36.1 88.2 36.1Q81.8 36.1 77.3 39.6Q72.9 43 70.5 49.5Q68.1 55.9 68.1 64.9ZM172.2 100.9 123.4 101V93.5L146.7 73.4Q151.1 69.7 154 66.7Q156.9 63.7 158.6 61.2Q160.3 58.6 161 56.1Q161.7 53.6 161.7 50.7Q161.7 43.9 158.1 40.1Q154.4 36.2 147.8 36.2Q141.1 36.2 137.1 40.8Q133 45.3 132.9 53H123.1Q123.3 45.3 126.4 39.5Q129.5 33.7 135.1 30.6Q140.6 27.4 147.9 27.4Q155.2 27.4 160.5 30.2Q165.8 33 168.8 38Q171.7 43.1 171.7 50Q171.7 53.9 170.7 57.4Q169.7 60.8 167.6 64.2Q165.4 67.5 162 71Q158.6 74.6 153.8 78.8L134.9 95.2L131.6 91.8H172.2ZM200.8 102.2Q193.4 102.2 187.9 99.2Q182.4 96.3 179.4 91Q176.4 85.6 176.4 78.4H186.1Q186.1 85.4 190.1 89.4Q194.1 93.4 201 93.4Q205.9 93.4 209.5 91.4Q213.1 89.3 215.1 85.7Q217.1 82 217.1 77.1Q217.1 72.4 215.2 68.8Q213.3 65.1 209.8 63Q206.2 60.9 201.1 60.9Q196.6 60.9 192.6 62.8Q188.6 64.8 186.1 67.9L177.8 65.8L186.6 28.7H222.8V37.7H190.2L194.7 33.7L188 60.6L184.7 61.3Q187.5 57 192.3 54.8Q197.1 52.5 202.9 52.5Q210.3 52.5 215.7 55.6Q221.1 58.8 224.1 64.3Q227.1 69.8 227.1 76.7Q227.1 84.2 223.8 90Q220.4 95.7 214.6 99Q208.7 102.2 200.8 102.2Z"),
    "2027": (223.7, "M53.4 100.9 4.6 101V93.5L27.9 73.4Q32.3 69.7 35.2 66.7Q38.1 63.7 39.8 61.2Q41.5 58.6 42.2 56.1Q42.9 53.6 42.9 50.7Q42.9 43.9 39.2 40.1Q35.6 36.2 29.1 36.2Q22.3 36.2 18.3 40.8Q14.2 45.3 14.1 53H4.3Q4.5 45.3 7.6 39.5Q10.7 33.7 16.2 30.6Q21.8 27.4 29.1 27.4Q36.4 27.4 41.7 30.2Q47 33 50 38Q52.9 43.1 52.9 50Q52.9 53.9 51.9 57.4Q50.9 60.8 48.8 64.2Q46.6 67.5 43.2 71Q39.8 74.6 35 78.8L16.1 95.2L12.8 91.8H53.4ZM58.4 64.9Q58.4 53.6 62.1 45.2Q65.7 36.8 72.4 32.1Q79.1 27.3 88.2 27.3Q97.3 27.3 104 32.1Q110.6 36.8 114.3 45.2Q117.9 53.6 117.9 64.9Q117.9 76.2 114.3 84.6Q110.8 93 104.2 97.6Q97.5 102.3 88.2 102.3Q78.8 102.3 72.2 97.6Q65.5 93 62 84.6Q58.4 76.2 58.4 64.9ZM68.1 64.9Q68.1 73.8 70.5 80.2Q72.9 86.7 77.3 90.1Q81.8 93.5 88.2 93.5Q94.5 93.5 99 90.1Q103.5 86.7 105.8 80.2Q108.2 73.8 108.2 64.9Q108.2 55.9 105.8 49.5Q103.5 43 99 39.6Q94.5 36.1 88.2 36.1Q81.8 36.1 77.3 39.6Q72.9 43 70.5 49.5Q68.1 55.9 68.1 64.9ZM172.2 100.9 123.4 101V93.5L146.7 73.4Q151.1 69.7 154 66.7Q156.9 63.7 158.6 61.2Q160.3 58.6 161 56.1Q161.7 53.6 161.7 50.7Q161.7 43.9 158.1 40.1Q154.4 36.2 147.8 36.2Q141.1 36.2 137.1 40.8Q133 45.3 132.9 53H123.1Q123.3 45.3 126.4 39.5Q129.5 33.7 135.1 30.6Q140.6 27.4 147.9 27.4Q155.2 27.4 160.5 30.2Q165.8 33 168.8 38Q171.7 43.1 171.7 50Q171.7 53.9 170.7 57.4Q169.7 60.8 167.6 64.2Q165.4 67.5 162 71Q158.6 74.6 153.8 78.8L134.9 95.2L131.6 91.8H172.2ZM172.5 28.7H223V37.7H172.5ZM215.4 32.5 223 37.7 195.6 101H185.4Z"),
    "2029": (233.4, "M53.4 100.9 4.6 101V93.5L27.9 73.4Q32.3 69.7 35.2 66.7Q38.1 63.7 39.8 61.2Q41.5 58.6 42.2 56.1Q42.9 53.6 42.9 50.7Q42.9 43.9 39.2 40.1Q35.6 36.2 29.1 36.2Q22.3 36.2 18.3 40.8Q14.2 45.3 14.1 53H4.3Q4.5 45.3 7.6 39.5Q10.7 33.7 16.2 30.6Q21.8 27.4 29.1 27.4Q36.4 27.4 41.7 30.2Q47 33 50 38Q52.9 43.1 52.9 50Q52.9 53.9 51.9 57.4Q50.9 60.8 48.8 64.2Q46.6 67.5 43.2 71Q39.8 74.6 35 78.8L16.1 95.2L12.8 91.8H53.4ZM58.4 64.9Q58.4 53.6 62.1 45.2Q65.7 36.8 72.4 32.1Q79.1 27.3 88.2 27.3Q97.3 27.3 104 32.1Q110.6 36.8 114.3 45.2Q117.9 53.6 117.9 64.9Q117.9 76.2 114.3 84.6Q110.8 93 104.2 97.6Q97.5 102.3 88.2 102.3Q78.8 102.3 72.2 97.6Q65.5 93 62 84.6Q58.4 76.2 58.4 64.9ZM68.1 64.9Q68.1 73.8 70.5 80.2Q72.9 86.7 77.3 90.1Q81.8 93.5 88.2 93.5Q94.5 93.5 99 90.1Q103.5 86.7 105.8 80.2Q108.2 73.8 108.2 64.9Q108.2 55.9 105.8 49.5Q103.5 43 99 39.6Q94.5 36.1 88.2 36.1Q81.8 36.1 77.3 39.6Q72.9 43 70.5 49.5Q68.1 55.9 68.1 64.9ZM172.2 100.9 123.4 101V93.5L146.7 73.4Q151.1 69.7 154 66.7Q156.9 63.7 158.6 61.2Q160.3 58.6 161 56.1Q161.7 53.6 161.7 50.7Q161.7 43.9 158.1 40.1Q154.4 36.2 147.8 36.2Q141.1 36.2 137.1 40.8Q133 45.3 132.9 53H123.1Q123.3 45.3 126.4 39.5Q129.5 33.7 135.1 30.6Q140.6 27.4 147.9 27.4Q155.2 27.4 160.5 30.2Q165.8 33 168.8 38Q171.7 43.1 171.7 50Q171.7 53.9 170.7 57.4Q169.7 60.8 167.6 64.2Q165.4 67.5 162 71Q158.6 74.6 153.8 78.8L134.9 95.2L131.6 91.8H172.2ZM219.3 78.1 202.4 101H191L211.7 73.5L213.9 74.2Q211 76.3 207.8 77.4Q204.7 78.5 201.5 78.5Q194 78.5 188.3 75.2Q182.7 71.9 179.6 66.2Q176.4 60.5 176.4 53.4Q176.4 45.8 179.9 39.9Q183.3 34.1 189.3 30.8Q195.2 27.4 202.7 27.4Q210.2 27.4 216.2 30.9Q222.3 34.3 225.8 40.2Q229.3 46 229.3 53.4Q229.3 57.6 228.3 61.4Q227.4 65.1 225.2 69Q223 73 219.3 78.1ZM219.3 53.3Q219.3 48.3 217.2 44.5Q215.1 40.6 211.3 38.4Q207.6 36.2 202.7 36.2Q197.9 36.2 194.2 38.4Q190.5 40.6 188.4 44.5Q186.3 48.3 186.3 53.3Q186.3 58.2 188.4 62Q190.5 65.9 194.2 68Q197.9 70.2 202.7 70.2Q207.6 70.2 211.4 68Q215.1 65.9 217.2 62Q219.3 58.2 219.3 53.3Z"),
    "2033": (229.1, "M53.4 100.9 4.6 101V93.5L27.9 73.4Q32.3 69.7 35.2 66.7Q38.1 63.7 39.8 61.2Q41.5 58.6 42.2 56.1Q42.9 53.6 42.9 50.7Q42.9 43.9 39.2 40.1Q35.6 36.2 29.1 36.2Q22.3 36.2 18.3 40.8Q14.2 45.3 14.1 53H4.3Q4.5 45.3 7.6 39.5Q10.7 33.7 16.2 30.6Q21.8 27.4 29.1 27.4Q36.4 27.4 41.7 30.2Q47 33 50 38Q52.9 43.1 52.9 50Q52.9 53.9 51.9 57.4Q50.9 60.8 48.8 64.2Q46.6 67.5 43.2 71Q39.8 74.6 35 78.8L16.1 95.2L12.8 91.8H53.4ZM58.4 64.9Q58.4 53.6 62.1 45.2Q65.7 36.8 72.4 32.1Q79.1 27.3 88.2 27.3Q97.3 27.3 104 32.1Q110.6 36.8 114.3 45.2Q117.9 53.6 117.9 64.9Q117.9 76.2 114.3 84.6Q110.8 93 104.2 97.6Q97.5 102.3 88.2 102.3Q78.8 102.3 72.2 97.6Q65.5 93 62 84.6Q58.4 76.2 58.4 64.9ZM68.1 64.9Q68.1 73.8 70.5 80.2Q72.9 86.7 77.3 90.1Q81.8 93.5 88.2 93.5Q94.5 93.5 99 90.1Q103.5 86.7 105.8 80.2Q108.2 73.8 108.2 64.9Q108.2 55.9 105.8 49.5Q103.5 43 99 39.6Q94.5 36.1 88.2 36.1Q81.8 36.1 77.3 39.6Q72.9 43 70.5 49.5Q68.1 55.9 68.1 64.9ZM169.5 36.6 143 62 136.6 57.1 162.2 32.5 161.7 37.4H124.6V28.7H169.5ZM143.8 63.6H136.6V57.1Q138.3 56 140.9 55.6Q143.4 55.3 145.8 55.3Q151.1 55.3 155.7 56.8Q160.3 58.4 163.8 61.4Q167.4 64.4 169.3 68.7Q171.3 72.9 171.3 78.3Q171.3 85.6 167.9 91Q164.6 96.4 158.8 99.3Q152.9 102.2 145.6 102.2Q138.5 102.2 133 99.4Q127.5 96.6 124.3 91.3Q121.2 85.9 121.2 78.5H130.9Q130.9 85.5 134.9 89.5Q139 93.4 145.8 93.4Q152.8 93.4 157.1 89.2Q161.3 85 161.3 78.1Q161.3 71.6 156.9 67.6Q152.5 63.6 143.8 63.6ZM223.6 36.6 197.1 62 190.7 57.1 216.3 32.5 215.8 37.4H178.7V28.7H223.6ZM197.9 63.6H190.7V57.1Q192.4 56 195 55.6Q197.5 55.3 199.9 55.3Q205.2 55.3 209.8 56.8Q214.4 58.4 217.9 61.4Q221.5 64.4 223.4 68.7Q225.4 72.9 225.4 78.3Q225.4 85.6 222.1 91Q218.7 96.4 212.9 99.3Q207 102.2 199.7 102.2Q192.6 102.2 187.1 99.4Q181.6 96.6 178.4 91.3Q175.3 85.9 175.3 78.5H185Q185 85.5 189.1 89.5Q193.1 93.4 199.9 93.4Q206.9 93.4 211.2 89.2Q215.4 85 215.4 78.1Q215.4 71.6 211 67.6Q206.6 63.6 197.9 63.6Z"),
}


if __name__ == "__main__":
    main()
