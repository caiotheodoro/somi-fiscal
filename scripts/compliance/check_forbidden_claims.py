#!/usr/bin/env python3
"""Gate: the six forbidden claims of contracts/release-contract.json.

| rule id                         | contract ``forbidden_claims`` entry                      |
|---------------------------------|----------------------------------------------------------|
| claim.split-payment-countdown   | universal_jan_1_split_payment_countdown                  |
| claim.interception-as-fact      | automatic_pix_card_boleto_interception_as_fact           |
| claim.penalty-75-per-invoice    | 75_percent_penalty_exposure_per_invoice                  |
| claim.future-rate-as-settled    | exact_future_rates_as_settled_law                        |
| claim.every-centavo             | every_centavo_verified_outside_actual_rfb_receipt        |
| claim.live-model-run            | fabricated_llm_errors_or_latency_numbers (textual half;  |
|                                 | the numeric half is check_numbers.py)                    |

plus ``claim.rfb-endorsement`` (agreeing with Receita's calculator is not
approval by Receita).

Method: an *anchor* regex finds the topic; the sentence around it is then
classified.  A governing negation ("no", "never", "não", "sem", ...) before the
anchor makes it a policy statement -> info.  A hedge (scenario, hypothetical,
estimate, depends on ...) downgrades where the contract allows hedged speech.
Severity is then capped by location (config.json): discussion roots -> info,
policy/doc roots -> warning, everything else is product copy -> full severity.

This is a lexical tripwire, not a legal review: it cannot prove copy is safe,
only catch the known-bad shapes.  Reference rates for the future-rate rule are
read from public/data/presets.json ``rate_schedule`` -- none are typed here.
"""
from __future__ import annotations

import re
import sys
from decimal import Decimal, InvalidOperation
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (HERE, POLICY_MARKER_RE, Finding, base_parser, clip, finish, in_code_comment,  # noqa: E402
                    is_negated, iter_files, line_of, load_json, read_text, rel, sentence_window)

GATE = "forbidden-claims"
SELF_PREFIX = "scripts/compliance"
SKIP_FILES = {"package-lock.json", "artifact-manifest.json"}
I = re.IGNORECASE

SPLIT_ANCHOR = re.compile(r"split[\s\-]?payment|pagamento\s+(?:dividido|fracionado|cindido|segregado)|recolhimento\s+na\s+liquida[cç][ãa]o", I)
COUNTDOWN = re.compile(
    r"countdown|contagem\s+regressiva|cron[ôo]metro|faltam\s+\d+|\d+\s+(?:days?|dias?)\s+(?:left|until|to\s+go|restantes?|para|at[ée])|"
    r"a\s+partir\s+de\s+1[ºo°]?\s+de\s+janeiro|(?:em|no\s+dia)\s+1[ºo°]?\s+de\s+janeiro|\b0?1/0?1/20\d\d\b|20\d\d-01-01|"
    r"(?:starting|from|on|as\s+of)\s+(?:jan(?:uary)?\.?\s+1(?:st)?|1(?:st)?\s+(?:of\s+)?jan(?:uary)?)|"
    r"entr(?:a|ar[áa])\s+em\s+vigor\s+em|takes?\s+effect\s+on|goes?\s+live\s+on|"
    r"(?:ser[áa]|[ée]|passa\s+a\s+ser|torna-se|becomes?|will\s+be|is)\s+(?:obrigat[óo]ri[oa]|mandatory|universal)|"
    r"todas\s+as\s+(?:empresas|opera[cç][õo]es|notas)|all\s+(?:companies|businesses|transactions|invoices)|every\s+(?:company|business|transaction|invoice)|"
    r"\buniversal(?:mente|ly)?\b|deadline|prazo\s+final|"
    r"obrigat[óo]ri[oa]s?\s+(?:em|a\s+partir\s+de|desde|j[áa]\s+em)\s+20\d\d|mandatory\s+(?:in|from|starting|as\s+of|by)\s+20\d\d|"
    r"(?:come[çc]a|inicia(?:-se)?|entra\s+em\s+vigor|vale|chega)\s+(?:em|a\s+partir\s+de|j[áa]\s+em)\s+20\d\d|"
    r"(?:starts?|begins?|arrives?|kicks?\s+in|takes?\s+effect|goes?\s+live)\s+(?:in|on|from)\s+20\d\d|"
    r"for\s+everyone|para\s+tod[oa]s\b", I)
SPLIT_HEDGE = re.compile(
    r"cen[áa]rio|scenario|hipot[ée]\w*|hypothetical\w*|simula\w*|simulat\w*|gradual\w*|depende\w*|depends?|ato\s+conjunto|joint\s+act|"
    r"previst[oa]|pode(?:r[áa]|ria)?\b|may\b|might\b|could\b|would\b|se\s+e\s+quando|if\s+and\s+when|ainda\s+n[ãa]o|not\s+yet|assum\w*|sup(?:õe|pos\w*)|"
    r"premissa|what[\s\-]if|e\s+se\b", I)

INTERCEPT_ANCHOR = re.compile(
    r"\bintercept\w*|\binterceptaç\w*|\bret[eé]m\b|\b(?:vai|v[ãa]o|ir[áa]|ir[ãa]o|passa\s+a|passam\s+a)\s+reter\b|\breter[áa]o?\b|\bretid[oa]s?\b|\breten[cç][ãa]o\s+autom[áa]tica|\bwithh[eo]ld(?:s|ing)?\b|"
    r"automatically\s+(?:split|divert|deduct)\w*|(?:segrega|desvia|separa|desconta)\w*\s+automaticamente|automaticamente\s+(?:segrega|desvia|separa|desconta|ret)\w*", I)
RAIL = re.compile(r"\b(?:pix|cart[ãa]o|cart[õo]es|cards?|boletos?|TED|adquirentes?|acquirers?|PSP|maquininha|checkout)\b", I)

PCT75 = re.compile(r"(?<![\d.,])75\s?%|setenta\s+e\s+cinco\s+por\s+cento|seventy[\s\-]five\s+per\s?cent", I)
PENALTY = re.compile(r"multa\w*|penal\w+|\bfines?\b|\bfined\b|autua\w+|san[cç]\w+|exposi[cç][ãa]o|exposure|of[íi]cio", I)
PER_INVOICE = re.compile(
    r"por\s+(?:nota|NF-?e?|documento|opera[cç][ãa]o|emiss[ãa]o|transa[cç][ãa]o|venda)|(?:a|em|de|sobre|para)\s+cada\s+(?:nota|NF-?e?|documento|opera[cç][ãa]o|venda|fatura)|"
    r"(?:per|each|every)[\s\-]+(?:invoice|document|transaction|sale|NF-?e?)|on\s+every\s+invoice|invoice[\s\-]level", I)
ART44 = re.compile(r"art\.?\s*44|9\.?430", I)

PCT_NUM = re.compile(r"(?<![\w.,])(\d{1,2}(?:[.,]\d{1,3})?)\s?%")
TAX_WORD = re.compile(r"\b(?:CBS|IBS|IVA|VAT|al[ií]quotas?|rates?)\b", I)
RATE_HEDGE = re.compile(
    r"estimad\w*|estimativa\w*|estimate\w*|\best\.|refer[êe]nc\w*|reference|provis\w*|proje[cç]\w*|projected|cen[áa]rio|scenario|"
    r"not\s+statutory|n[ãa]o\s+estatut\w+|hipot[ée]\w*|hypothetical\w*|assum\w*|premissa|n[ãa]o\s+definitiv\w*|not\s+(?:yet\s+)?(?:settled|final|law)|sujeit\w*|subject\s+to|"
    r"ainda\s+n[ãa]o|a\s+ser\s+fixad\w*|to\s+be\s+set|Senado|Senate|nota\s+t[ée]cnica|baseline|aproximad\w*|approximate\w*|\bcerca\s+de\b|"
    r"\baround\b|\babout\b|~|≈|pode\s+mudar|may\s+change|counterfactual|contrafactual", I)
SETTLED_RATE = re.compile(
    r"al[ií]quotas?\s+(?:\w+\s+){0,2}(?:definitiv\w+|fina(?:l|is)|j[áa]\s+definid\w+|j[áa]\s+fixad\w+|oficia(?:l|is)\s+de\s+20(?:2[7-9]|3\d))|"
    r"(?:final|settled|definitive|confirmed|enacted)\s+(?:(?:CBS|IBS|VAT|IVA)\s+)?(?:reference\s+)?rates?", I)

CENTAVO_ANCHOR = re.compile(
    r"(?:every|each|all)\s+(?:single\s+)?(?:centavos?|cents?|penn(?:y|ies))|cada\s+centavo|todos\s+os\s+centavos|centavo\s+(?:a|por)\s+centavo|"
    r"100\s?%\s+(?:verified|accurate|correct|exact|verificad\w+|conferid\w+|corret\w+|precis[oa]|exat\w+)|"
    r"(?:nunca|never)\s+(?:erra|errs?|wrong)|sem\s+erros?\b|error[\s\-]free|infal[íi]\w+|infallible", I)
CENTAVO_SCOPE = re.compile(
    r"recibo|receipt|vetor\w*|vectors?|diferencial|differential|fuzz|comparad\w+|compared|n_compared|escopo|scope|cobert\w+|covered|coverage|"
    r"CBS/IBS|amostra\w*|sample[ds]?", I)

CENTAVO_WEAK = re.compile(r"centavo\s+(?:a|por)\s+centavo|cada\s+centavo|(?:every|each)\s+(?:single\s+)?(?:centavo|cent|penny)", I)
VERIFY_WORD = re.compile(
    r"verific\w+|conferid\w+|confere\b|validad\w+|verif(?:y|ied|ies)|checked|audited|auditad\w+|garant\w+|guarantee\w*|certific\w+|"
    r"Receita|RFB|corret\w+|correct\w*|accurate|precis[oa]\b|comprovad\w+|proven", I)

ENDORSE = re.compile(
    r"(?:homologad\w+|aprovad\w+|certificad\w+|validad\w+|chancelad\w+|endossad\w+|autorizad\w+)\s+(?:pel[ao]|por)\s+(?:a\s+)?(?:Receita|RFB|CGIBS|Fisco)|"
    r"(?:endorsed|approved|certified|authori[sz]ed|sanctioned)\s+by\s+(?:the\s+)?(?:Receita|RFB|CGIBS|Brazilian\s+tax)|"
    r"(?:oficial|official)\s+(?:da|of\s+the)\s+(?:Receita|RFB)", I)

LIVE = re.compile(r"\bao\s+vivo\b|\bem\s+tempo\s+real\b|\breal[\s\-]time\b|\blive\b(?!\s*_)", I)
MODEL_WORD = re.compile(r"\b(?:modelos?|models?|LLMs?|duelo|duel|IA|AI|infer[êe]nc\w+)\b", I)
CONDITIONAL = re.compile(r"\b(?:se|caso|if|unless|until|at[ée]\s+que|quando|when|whether)\b[^.]{0,40}$", I)
LIVE_HEDGE = re.compile(r"only\s+(?:when|if)|unless|\bse\b|\bif\b|replay|gravad\w+|recorded|registrad\w+|n[ãa]o\s+[ée]\s+ao\s+vivo|not\s+live|live_rfb|opcional|optional|fallback|quando\s+dispon|if\s+available|offline", I)


def reference_rate_pcts(root: Path) -> dict[Decimal, str]:
    """Percent values of the provisional post-2026 reference rates, from the artifact."""
    p = root / "public" / "data" / "presets.json"
    if not p.is_file():
        return {}
    rs = load_json(p).get("rate_schedule", {})
    base: dict[str, Decimal] = {}
    for k in ("cbs_reference_rate", "ibs_uf_reference_rate", "ibs_mun_reference_rate"):
        try:
            base[k] = Decimal(str(rs[k]))
        except (KeyError, InvalidOperation):
            pass
    out: dict[Decimal, str] = {}
    for k, v in base.items():
        out[(v * 100).normalize()] = k
    if {"ibs_uf_reference_rate", "ibs_mun_reference_rate"} <= base.keys():
        ibs = base["ibs_uf_reference_rate"] + base["ibs_mun_reference_rate"]
        out[(ibs * 100).normalize()] = "ibs_uf+ibs_mun"
        if "cbs_reference_rate" in base:
            out[((ibs + base["cbs_reference_rate"]) * 100).normalize()] = "cbs+ibs_uf+ibs_mun"
    return out


def cap(sev: str, tier: str) -> str:
    order = ["info", "warning", "error"]
    limit = {"product": "error", "policy": "warning", "discussion": "info"}[tier]
    return order[min(order.index(sev), order.index(limit))]


def scan_text(text: str, ref_pcts: dict[Decimal, str]) -> list[tuple[str, str, int, str, str]]:
    """Return (rule, severity, pos, message, excerpt) before location capping."""
    out = []

    def emit(rule, sev, pos, msg, sent):
        out.append((rule, sev, pos, msg, clip(sent, 220)))

    for m in SPLIT_ANCHOR.finditer(text):
        before, sent = sentence_window(text, m.start(), m.end())
        if not COUNTDOWN.search(sent):
            continue
        if is_negated(before) or is_negated(sent[: len(before) + 60]):
            emit("claim.split-payment-countdown", "info", m.start(), "negated/policy mention", sent)
        elif SPLIT_HEDGE.search(sent):
            emit("claim.split-payment-countdown", "warning", m.start(),
                 "split payment tied to a date/universality term in a hedged sentence -- human review", sent)
        else:
            emit("claim.split-payment-countdown", "error", m.start(),
                 "split payment presented with a fixed date, countdown or universal obligation; implementation is gradual "
                 "and depends on a joint CGIBS/RFB act", sent)

    for m in INTERCEPT_ANCHOR.finditer(text):
        before, sent = sentence_window(text, m.start(), m.end())
        if not RAIL.search(sent):
            continue
        if is_negated(before):
            emit("claim.interception-as-fact", "info", m.start(), "negated/policy mention", sent)
        elif SPLIT_HEDGE.search(sent):
            emit("claim.interception-as-fact", "info", m.start(), "hedged scenario language", sent)
        else:
            emit("claim.interception-as-fact", "error", m.start(),
                 "payment-rail interception/withholding stated as fact; only explicit hypothetical scenarios are allowed", sent)

    for m in PCT75.finditer(text):
        before, sent = sentence_window(text, m.start(), m.end())
        if not PENALTY.search(sent):
            continue
        if is_negated(before):
            emit("claim.penalty-75-per-invoice", "info", m.start(), "negated/policy mention", sent)
        elif PER_INVOICE.search(sent):
            emit("claim.penalty-75-per-invoice", "error", m.start(),
                 "75% penalty framed as per-invoice exposure; Lei 9.430/1996 art. 44 applies to tax assessed ex officio, "
                 "not to each invoice", sent)
        elif not ART44.search(sent):
            emit("claim.penalty-75-per-invoice", "warning", m.start(),
                 "75% penalty mentioned without the Lei 9.430/1996 art. 44 citation", sent)
        else:
            emit("claim.penalty-75-per-invoice", "info", m.start(), "75% penalty with statutory citation", sent)

    for m in PCT_NUM.finditer(text):
        try:
            val = Decimal(m.group(1).replace(",", ".")).normalize()
        except InvalidOperation:
            continue
        if val not in ref_pcts:
            continue
        before, sent = sentence_window(text, m.start(), m.end())
        if not TAX_WORD.search(sent):
            continue
        if RATE_HEDGE.search(sent):
            emit("claim.future-rate-as-settled", "info", m.start(),
                 f"reference rate ({ref_pcts[val]}) with estimate/reference hedge", sent)
        elif is_negated(before):
            emit("claim.future-rate-as-settled", "info", m.start(), "negated/policy mention", sent)
        else:
            emit("claim.future-rate-as-settled", "error", m.start(),
                 f"{m.group(0).strip()} equals the provisional reference rate `{ref_pcts[val]}` (presets.json rate_schedule) "
                 "but the sentence does not mark it as an estimate/reference", sent)
    for m in SETTLED_RATE.finditer(text):
        before, sent = sentence_window(text, m.start(), m.end())
        neg = is_negated(before) or bool(CONDITIONAL.search(before))
        emit("claim.future-rate-as-settled", "info" if neg else "error", m.start(),
             "negated/conditional mention" if neg else "rates described as final/settled; post-2026 reference rates are not fixed law", sent)

    for m in CENTAVO_ANCHOR.finditer(text):
        before, sent = sentence_window(text, m.start(), m.end())
        if is_negated(before):
            emit("claim.every-centavo", "info", m.start(), "negated/policy mention", sent)
        elif CENTAVO_WEAK.fullmatch(m.group(0)) and not VERIFY_WORD.search(sent):
            emit("claim.every-centavo", "warning", m.start(),
                 "centavo-exact wording without a verification verb (e.g. a per-example comparison) -- confirm it cannot be read "
                 "as blanket verification", sent)
        elif CENTAVO_SCOPE.search(sent):
            emit("claim.every-centavo", "warning", m.start(),
                 "absolute-accuracy wording scoped to a receipt/sample -- confirm the scope matches evidence.json rfb_receipt", sent)
        else:
            emit("claim.every-centavo", "error", m.start(),
                 "absolute-accuracy claim outside the RFB receipt scope (CBS/IBS/IS fields on compared vectors only)", sent)

    for m in ENDORSE.finditer(text):
        before, sent = sentence_window(text, m.start(), m.end())
        neg = is_negated(before)
        emit("claim.rfb-endorsement", "info" if neg else "error", m.start(),
             "negated/policy mention" if neg else "implies endorsement by the tax authority; the evidence is a differential test "
             "against RFB's open-source calculator", sent)

    for m in LIVE.finditer(text):
        before, sent = sentence_window(text, m.start(), m.end(), radius=160)
        if not MODEL_WORD.search(sent):
            continue
        if is_negated(before) or LIVE_HEDGE.search(sent):
            emit("claim.live-model-run", "info", m.start(), "live wording with replay/negation qualifier", sent)
        else:
            emit("claim.live-model-run", "warning", m.start(),
                 "model run described as live; duel-replay.json status is recorded replay -- confirm or qualify", sent)
    return out


def ex_full(text: str, pos: int) -> str:
    """Wider context (the markdown table / paragraph) used only to look for policy markers."""
    lo = text.rfind("\n\n", 0, pos)
    hi = text.find("\n\n", pos)
    lo = max(lo, pos - 1500) if lo != -1 else max(0, pos - 1500)
    hi = min(hi, pos + 600) if hi != -1 else min(len(text), pos + 600)
    return text[lo:hi]


def tier_of(r: str, cfg: dict) -> str:
    def under(roots):
        return any(r == x or r.startswith(x.rstrip("/") + "/") for x in roots)
    if under(cfg["discussion_roots"]):
        return "discussion"
    if under(cfg["policy_doc_roots"]) or re.search(r"\.(?:test|spec)\.|(?:^|/)__tests__/", r):
        return "policy"
    return "product"


def run(root: Path, opts=None):
    cfg = load_json(HERE / "config.json")
    ref = reference_rate_pcts(root)
    findings: list[Finding] = []
    stats = {"files_scanned": 0, "reference_rate_pcts": sorted(str(k) for k in ref)}
    for p in iter_files(root, exclude_prefixes=(SELF_PREFIX,)):
        r = rel(root, p)
        if p.name in SKIP_FILES:
            continue
        text = read_text(p)
        if text is None:
            continue
        stats["files_scanned"] += 1
        tier = tier_of(r, cfg)
        seen = set()
        for rule, sev, pos, msg, ex in scan_text(text, ref):
            ln = line_of(text, pos)
            if (rule, ln) in seen:
                continue
            seen.add((rule, ln))
            sev2 = cap(sev, tier)
            if sev2 != sev:
                msg += f" [capped from {sev}: {tier} file]"
            if sev2 != "info" and tier != "product" and POLICY_MARKER_RE.search(ex_full(text, pos)):
                sev2, msg = "info", "quoted inside an explicit do-not-say/forbidden list"
            elif sev2 == "error" and in_code_comment(p, text, pos):
                sev2, msg = "warning", msg + " [capped from error: code comment, not rendered copy]"
            findings.append(Finding(GATE, rule, sev2, r, ln, msg, ex))
    if not ref:
        findings.append(Finding(GATE, "claim.future-rate-as-settled", "warning", "public/data/presets.json", 0,
                                "rate_schedule not readable; reference-rate comparison disabled"))
    return findings, stats


def main(argv=None) -> int:
    args = base_parser(__doc__).parse_args(argv)
    findings, extra = run(args.root)
    return finish(GATE, findings, args, extra)


if __name__ == "__main__":
    raise SystemExit(main())
