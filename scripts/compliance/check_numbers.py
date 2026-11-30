#!/usr/bin/env python3
"""Gate: no handwritten numbers in product copy.

PROVENANCE.md claim policy: "Numbers shown in the product or documentation must
come from generated files in public/data/ or committed evidence artifacts.
Handwritten numbers are defects unless they are statutory rates/dates directly
quoted with a legal citation."

Method
------
1. Build the *artifact number universe*: every JSON number, numeric string and
   array length under config ``artifact_dirs`` (default public/data, validation),
   remembering one JSON path per value as the trace.
2. Extract *copy*: prose of ``.md/.mdx/.txt/.html`` files (fenced code and
   inline code spans removed) and, for ``.ts/.tsx/.js/.jsx``, string literals
   that read like sentences plus JSX text nodes.  Test files are skipped.
3. Remove spans that are identifiers rather than quantities: legal citations
   (art. 31-35, LC 214/2025, § 2º ...), dates and years, hashes, versions,
   URLs/paths, CNPJs, heading/list numbering.
4. Each remaining numeric token is *traced* if any reading of it (pt-BR or en
   separators; as a percentage of a fraction; rounded to the printed precision)
   equals a universe value.
5. Untraced tokens: metric-shaped ones (%, p.p., bps, ms/s, R$, US$, x, or any
   decimal) are errors; bare integers >= 100 are warnings; smaller bare integers
   are ignored.  A token whose sentence carries a legal citation is treated as a
   cited statutory figure -> info.  Severity is capped at warning outside
   product roots (docs/, PROVENANCE.md).

Limits (stated, not hidden): tracing is by value, so a coincidental match with
any artifact number passes; numeric literals in code expressions are the
single-engine gate's job; derived figures (differences, ratios) are flagged
and need an inline ``compliance-allow: number.untraced <why>`` or regeneration.
"""
from __future__ import annotations

import re
import sys
from decimal import ROUND_HALF_EVEN, ROUND_HALF_UP, Decimal, InvalidOperation
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (HERE, Finding, base_parser, clip, finish, iter_files, line_of, load_json,  # noqa: E402
                    read_text, rel, sentence_window)

GATE = "numbers"
PROSE_EXT = {".md", ".mdx", ".txt", ".html"}
CODE_EXT = {".ts", ".tsx", ".js", ".jsx", ".mjs"}
TEST_RE = re.compile(r"\.(?:test|spec)\.|(?:^|/)__tests__/|(?:^|/)tests?/")
I = re.IGNORECASE

LEGAL_KW = (r"(?:arts?\.?|artigos?|articles?|§+|par[áa]grafo|incisos?|al[íi]neas?|anexos?|annex|item|itens|cap[íi]tulo|se[cç][ãa]o|section|"
            r"LC|Lei(?:\s+Complementar)?|EC|Emenda(?:\s+Constitucional)?|Decreto(?:-Lei)?|DL|NT|Nota\s+T[ée]cnica|IN|MP|PLP|PEC|CF|CTN|"
            r"Res(?:olu[cç][ãa]o)?\.?|Portaria|Ato|Conv[êe]nio|S[úu]mula|Law|Act|ISO|RFC)")
NUMREF = r"[\d]+(?:\.\d{3})*(?:[.\-–]?[A-Z]\b)?[ºª°o]?(?:[/.]\d+)*"
LEGAL_CITE = re.compile(
    rf"\b{LEGAL_KW}\s*(?:n[ºo°.]*\s*)?{NUMREF}(?:\s*(?:,|;|e|and|a|to|ao?s?|–|-|/)\s*(?:§+\s*)?{NUMREF})*", I)
HAS_CITATION = re.compile(rf"\b{LEGAL_KW}\s*(?:n[ºo°.]*\s*)?\d", I)

STRIP_PATTERNS = [
    re.compile(r"https?://\S+"),
    re.compile(r"\b[0-9a-f]{7,64}\b"),                                    # git shas / digests (hex)
    re.compile(r"\b\d{2}\.\d{3}\.\d{3}/\d{4}-\d{2}\b"),                    # CNPJ
    re.compile(r"\b\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2})?(?:Z|[+\-]\d{2}:?\d{2})?)?\b"),
    re.compile(r"\b\d{1,2}/\d{1,2}/\d{2,4}\b"),
    re.compile(r"\b\d{1,2}:\d{2}(?::\d{2})?\b"),                           # clock / timestamps
    re.compile(r"\b\d{1,2}[ºo°]?\s+de\s+(?:janeiro|fevereiro|mar[cç]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b", I),
    re.compile(r"\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:st|nd|rd|th)?\b", I),
    re.compile(r"\b\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\b", I),
    re.compile(r"\bv?\d+\.\d+\.\d+(?:[.\-]\w+)*\b"),                       # semver
    re.compile(r"(?m)^\s{0,3}#{1,6}\s*\d+(?:\.\d+)*\.?\s"),                # heading numbering
    re.compile(r"(?m)^\s*\d+[.)]\s"),                                      # ordered list markers
    re.compile(r"\b(?:layer|camada|fase|phase|step|passo|etapa|tier|arm|braço|seed|semente|port|porta|node|python|next(?:\.js)?|react|"
               r"typescript|http|status|utf|sha|base|ecmascript|es|wcag)[\s\-]?\d+(?:\.\d+)?\b", I),
    re.compile(r"\b\d+[ºª°]"),                                             # ordinals
    re.compile(r"(?<![\w.,])\d+(?:[.,]\d+)?\s?(?:px|rem|em|pt|vh|vw|dpi|fps|Hz|[kKMG]i?B|bytes?|chars?|caracteres|bits?)\b"),  # layout / sizes
    re.compile(r"(?<![\w.,])\d+(?:[.,]\d+)?\s?[×x]\s?\d+(?:[.,]\d+)?\b"),                    # dimensions 1280×720
]

NUM = re.compile(
    r"(?<![\w.,/\-−–#@:_\\])"                       # not glued to an identifier, path or range tail
    r"(?P<cur>(?:R\$|US\$|\$|€)\s?)?"
    r"(?P<num>\d{1,3}(?:[.,\s]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?)"
    r"(?P<unit>\s?(?:%|‰|p\.?p\.?\b|pp\b|bps\b|pb\b|ms\b|x\b|×|k\b|mil\b|milh(?:ão|ões)\b|bilh(?:ão|ões)\b|"
    r"(?:USD|BRL|reais|centavos?|d[óo]lares)\b)|\s(?:s|seg|segundos?|seconds?|secs?)\b)?"
    r"(?![\w/\\]|[.,\-–−]\d|:\d)"
)
METRIC_UNITS = {"%", "‰", "pp", "bps", "pb", "ms", "x", "×", "s", "seg", "segundo", "segundos", "second", "seconds", "sec", "secs",
                "usd", "brl", "reais", "centavo", "centavos", "dólares", "dolares", "k", "mil", "milhão", "milhões", "bilhão", "bilhões"}
PCT_UNITS = {"%", "pp"}
SCALE = {"k": 1000, "mil": 1000, "milhão": 10**6, "milhões": 10**6, "bilhão": 10**9, "bilhões": 10**9}
CSS_VALUE = re.compile(r"^[\w\-\s(),.%#/:]*\b\d+(?:\.\d+)?(?:m?s|px|rem|em|vh|vw|fr|deg)\b[\w\-\s(),.%#/]*$")
ATTR_BEFORE = re.compile(
    r"(?:\b(?:className|class|id|key|href|src|rel|target|type|role|name|htmlFor|viewBox|d|fill|stroke|points|transform|style|"
    r"width|height|x|y|cx|cy|r|rx|ry|sizes|media|lang|method|charSet|as|variant|size|color|testId|slot|"
    r"data-[\w\-]+|aria-(?!label|description|valuetext)[\w\-]+)\s*=\s*\{?\s*|\b(?:from|import|require\s*\(|typeof)\s*\(?\s*)$")


# ---------------------------------------------------------------- universe
def _dec(x) -> Decimal | None:
    try:
        d = Decimal(str(x))
        return d if d.is_finite() else None
    except (InvalidOperation, ValueError):
        return None


NUMERIC_STR = re.compile(r"^-?\d+(?:\.\d+)?$")


def build_universe(root: Path, artifact_dirs) -> tuple[dict[Decimal, str], list[str]]:
    uni: dict[Decimal, str] = {}
    files: list[str] = []

    def add(v, path):
        d = _dec(v)
        if d is not None:
            uni.setdefault(abs(d).normalize(), path)

    def walk(x, path):
        if isinstance(x, bool) or x is None:
            return
        if isinstance(x, (int, float)):
            add(repr(x) if isinstance(x, float) else x, path)
        elif isinstance(x, str):
            if NUMERIC_STR.match(x.strip()):
                add(x.strip(), path)
        elif isinstance(x, list):
            add(len(x), path + ".length")
            for i, v in enumerate(x):
                walk(v, f"{path}[{i}]")
        elif isinstance(x, dict):
            for k, v in x.items():
                walk(v, f"{path}.{k}")

    for p in iter_files(root, include_dirs=artifact_dirs):
        if p.suffix != ".json":
            continue
        try:
            data = load_json(p)
        except Exception:
            continue
        r = rel(root, p)
        files.append(r)
        walk(data, r + ":$")
    return uni, files


class Tracer:
    """Value lookup at printed precision; ``plain`` for direct values, ``pct`` for fraction×100."""

    def __init__(self, uni: dict[Decimal, str]):
        self.plain: dict[tuple[int, Decimal], str] = {}
        self.pct: dict[tuple[int, Decimal], str] = {}
        for v, path in uni.items():
            for table, scale, tag in ((self.plain, Decimal(1), ""), (self.pct, Decimal(100), " ×100")):
                w = v * scale
                for d in range(0, 5):
                    q = Decimal(1).scaleb(-d)
                    for mode in (ROUND_HALF_EVEN, ROUND_HALF_UP):
                        try:
                            rq = w.quantize(q, rounding=mode)
                        except InvalidOperation:
                            continue
                        note = "" if rq == w else f" (rounded to {d} dp)"
                        key = (d, rq.normalize())
                        if key not in table or (not note and "rounded" in table[key]):
                            table[key] = path + tag + note

    def trace(self, candidates: list[tuple[Decimal, int]], pct: bool) -> str:
        for val, dp in candidates:
            key = (min(dp, 4), val.normalize())
            hit = self.plain.get(key) or (self.pct.get(key) if pct else None)
            if hit:
                return hit
        return ""


def readings(tok: str) -> list[tuple[Decimal, int]]:
    """All plausible (value, decimals) readings of a printed number."""
    t = tok.replace(" ", "").replace("\u00a0", "")
    out: list[tuple[Decimal, int]] = []

    def push(intpart: str, frac: str):
        d = _dec(intpart + ("." + frac if frac else ""))
        if d is not None and (d, len(frac)) not in out:
            out.append((d, len(frac)))

    seps = [c for c in t if c in ".,"]
    if not seps:
        push(t, "")
        return out
    last = max(t.rfind("."), t.rfind(","))
    head, tail = t[:last], t[last + 1:]
    head_digits = re.sub(r"[.,]", "", head)
    if len(set(seps)) == 2:                       # 12.345,67 or 12,345.67 -> last separator is decimal
        push(head_digits, tail)
    else:
        if len(seps) > 1:                         # 1.234.567 -> thousands only
            push(head_digits + tail, "")
        else:
            push(head_digits, tail)               # decimal reading
            if len(tail) == 3 and 1 <= len(head) <= 3 and head != "0":
                push(head_digits + tail, "")      # thousands reading (9.897 / 9,897)
    return out


# ---------------------------------------------------------------- copy extraction
def blank(text: str, rx: re.Pattern) -> str:
    return rx.sub(lambda m: re.sub(r"[^\n]", " ", m.group(0)), text)


FENCE = re.compile(r"(?ms)^[ \t]*(```|~~~).*?^[ \t]*\1[ \t]*$")
INLINE_CODE = re.compile(r"`[^`\n]*`")
HTML_TAG = re.compile(r"<(?:script|style)\b.*?</(?:script|style)>|<[^>\n]+>", re.S | I)


def prose_segments(text: str) -> list[tuple[int, str]]:
    t = blank(text, FENCE)
    t = blank(t, INLINE_CODE)
    t = blank(t, HTML_TAG)
    return [(0, t)]


def code_segments(text: str) -> list[tuple[int, str]]:
    """String literals that read like sentences + JSX text nodes, with offsets."""
    segs: list[tuple[int, str]] = []
    out = list(text)
    i, n = 0, len(text)
    while i < n:
        c = text[i]
        nxt = text[i + 1] if i + 1 < n else ""
        if c == "/" and nxt == "/":
            j = text.find("\n", i)
            j = n if j == -1 else j
            out[i:j] = " " * (j - i)
            i = j
        elif c == "/" and nxt == "*":
            j = text.find("*/", i + 2)
            j = n if j == -1 else j + 2
            out[i:j] = [ch if ch == "\n" else " " for ch in text[i:j]]
            i = j
        elif c in "\"'`":
            j = i + 1
            while j < n and text[j] != c:
                if text[j] == "\\":
                    j += 1
                elif text[j] == "\n" and c != "`":
                    break
                j += 1
            if j < n and text[j] == c:
                body = text[i + 1:j]
                if c == "`":
                    body = re.sub(r"\$\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}", lambda m: " " * len(m.group(0)), body)
                if not ATTR_BEFORE.search(text[max(0, i - 80):i]) and looks_like_copy(body):
                    segs.append((i + 1, body))
                out[i:j + 1] = [ch if ch == "\n" else " " for ch in text[i:j + 1]]
                i = j + 1
            else:                                   # apostrophe in JSX text etc.
                i += 1
        else:
            i += 1
    stripped = "".join(out)
    for m in re.finditer(r">([^<>{}]*)(?=[<{])", stripped):
        body = m.group(1)
        if re.search(r"[A-Za-zÀ-ÿ]{3,}", body) and not re.search(r"&&|\|\||=>|[=;\[\]]|\?\s|\w\(|\)\s*[.,:]\s*\w+\(", body):
            segs.append((m.start(1), body))
    return segs


SVG_TRANSFORM = re.compile(r"^(?:matrix|translate|scale|rotate|skew[XY])\([^)]*\)(?:\s+(?:matrix|translate|scale|rotate|skew[XY])\([^)]*\))*$")

def looks_like_copy(s: str) -> bool:
    if len(s) < 4 or CSS_VALUE.match(s.strip()) or SVG_TRANSFORM.match(s.strip()):
        return False
    words = re.findall(r"[A-Za-zÀ-ÿ]{3,}", s)
    if not words:
        return False
    if " " not in s.strip():
        return bool(re.search(r"\d\s?(?:%|ms\b)", s))          # bare "26,5%" literal still counts
    toks = s.split()
    classy = sum(1 for t in toks if re.fullmatch(r"!?[a-z0-9:\-\[\]/.%#()_,]+", t) and ("-" in t or ":" in t or len(toks) > 3))
    return classy < len(toks) * 0.6


# ---------------------------------------------------------------- scan
def scan_segment(seg: str, tracer: Tracer):
    """Yield (offset, token, kind, trace) with kind in traced|cited|metric|integer."""
    cleaned = seg
    cite_spans = [(m.start(), m.end()) for m in LEGAL_CITE.finditer(seg)]
    cleaned = blank(cleaned, LEGAL_CITE)
    for rx in STRIP_PATTERNS:
        cleaned = blank(cleaned, rx)
    for m in NUM.finditer(cleaned):
        raw = m.group("num")
        unit = (m.group("unit") or "").strip().lower().replace(".", "")
        cur = (m.group("cur") or "").strip()
        cands = readings(raw)
        if not cands:
            continue
        if unit in SCALE:
            cands = cands + [(v * SCALE[unit], 0) for v, _ in cands]
        is_decimal = any(dp > 0 for _, dp in cands[:1]) and len(cands) == 1 or ("," in raw or "." in raw)
        metric = bool(cur) or unit in METRIC_UNITS or is_decimal
        main = cands[0][0]
        if not metric:
            if main == main.to_integral_value() and (main < 100 or 1900 <= main <= 2100):
                continue                                    # small counts, years
        tok = clip((m.group("cur") or "") + raw + (m.group("unit") or ""), 40)
        tr = tracer.trace(cands, unit in PCT_UNITS)
        if tr:
            yield m.start(), tok, "traced", tr
            continue
        _, sent = sentence_window(seg, m.start(), m.end(), radius=200)
        if HAS_CITATION.search(sent) or cite_spans and any(abs(s - m.start()) < 200 for s, _ in cite_spans):
            yield m.start(), tok, "cited", ""
        else:
            yield m.start(), tok, "metric" if metric else "integer", ""


def run(root: Path, opts=None):
    cfg = load_json(HERE / "config.json")
    uni, art_files = build_universe(root, cfg["artifact_dirs"])
    tracer = Tracer(uni)
    policy_roots = tuple(cfg["policy_doc_roots"])
    findings: list[Finding] = []
    stats = {"artifact_files": len(art_files), "universe_values": len(uni), "files_scanned": 0,
             "tokens_checked": 0, "traced": 0, "cited_statutory": 0, "untraced": 0}
    for p in iter_files(root, include_dirs=cfg["numbers_roots"], exclude_prefixes=("scripts/compliance",)):
        r = rel(root, p)
        ext = p.suffix.lower()
        if ext not in PROSE_EXT | CODE_EXT or TEST_RE.search(r):
            continue
        text = read_text(p)
        if text is None:
            continue
        stats["files_scanned"] += 1
        segs = prose_segments(text) if ext in PROSE_EXT else code_segments(text)
        product = not any(r == x or r.startswith(x.rstrip("/") + "/") for x in policy_roots)
        if ext in PROSE_EXT and re.match(r"(?:src|app|components|pages)/", r):
            product = False                                  # developer notes living next to code, not rendered copy
        seen: set[tuple[int, str]] = set()
        for off, seg in segs:
            for pos, tok, kind, tr in scan_segment(seg, tracer):
                stats["tokens_checked"] += 1
                ln = line_of(text, off + pos)
                _, sent = sentence_window(text, off + pos, off + pos + len(tok), radius=90)
                if kind == "traced":
                    stats["traced"] += 1
                    continue
                if (ln, tok) in seen:
                    continue
                seen.add((ln, tok))
                if kind == "cited":
                    stats["cited_statutory"] += 1
                    findings.append(Finding(GATE, "number.statutory-cited", "info", r, ln,
                                            f"`{tok}` not in artifacts but its sentence carries a legal citation", clip(sent)))
                    continue
                stats["untraced"] += 1
                sev = "error" if kind == "metric" else "warning"
                if not product and sev == "error":
                    sev = "warning"
                findings.append(Finding(GATE, "number.untraced", sev, r, ln,
                                        f"`{tok}` ({'metric-shaped' if kind == 'metric' else 'bare integer'}) matches no value in "
                                        f"{', '.join(cfg['artifact_dirs'])} and has no legal citation", clip(sent)))
    if not uni:
        findings.append(Finding(GATE, "number.no-artifacts", "error", cfg["artifact_dirs"][0], 0,
                                "no artifact JSON found; nothing to trace numbers against"))
    return findings, stats


def main(argv=None) -> int:
    args = base_parser(__doc__).parse_args(argv)
    findings, extra = run(args.root)
    return finish(GATE, findings, args, extra)


if __name__ == "__main__":
    raise SystemExit(main())
