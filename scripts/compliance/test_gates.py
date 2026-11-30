#!/usr/bin/env python3
"""Self-test for the compliance gates (stdlib ``unittest``; no network, no install).

    python3 scripts/compliance/test_gates.py            # or: python3 -m unittest discover scripts/compliance

A gate that reports zero errors on the real tree proves nothing unless the same
gate fails on a planted defect.  Each test copies the repository's generated
artifacts into a temporary root, plants one defect and asserts the specific
rule fires at error level -- and that the unplanted copy stays clean.

Nothing is written inside the repository.  Secret-shaped fixtures are assembled
at run time from fragments so this file never contains a credential-shaped
literal (it is itself scanned by check_secrets.py).
"""
from __future__ import annotations

import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
sys.path.insert(0, str(HERE))

import check_forbidden_claims as claims  # noqa: E402
import check_numbers as numbers  # noqa: E402
import check_private_marks as marks  # noqa: E402
import check_provenance as provenance  # noqa: E402
import check_secrets as secrets  # noqa: E402
import check_single_engine as single  # noqa: E402
import run_all  # noqa: E402
from common import Allowlist, apply_suppressions  # noqa: E402

COPY = ["public/data", "engine", "contracts", "LICENSE", "PROVENANCE.md", "README.md", "package.json", ".gitignore",
        "scripts/export_static_data.py"]
HAVE_ARTIFACTS = (REPO / "public" / "data" / "presets.json").is_file()


def make_root(tmp: Path) -> Path:
    root = tmp / "root"
    for item in COPY:
        src = REPO / item
        dst = root / item
        if src.is_dir():
            shutil.copytree(src, dst, ignore=shutil.ignore_patterns("__pycache__"))
        elif src.is_file():
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
    (root / "src" / "app").mkdir(parents=True, exist_ok=True)
    return root


def errors(findings, prefix=""):
    return sorted({f.rule for f in findings if f.severity == "error" and f.rule.startswith(prefix)})


def rules(findings, severity):
    return sorted({f.rule for f in findings if f.severity == severity})


class TempRoot(unittest.TestCase):
    def setUp(self):
        if not HAVE_ARTIFACTS:
            self.skipTest("public/data artifacts not present")
        self._tmp = tempfile.TemporaryDirectory(prefix="somi-compliance-")
        self.root = make_root(Path(self._tmp.name))

    def tearDown(self):
        if hasattr(self, "_tmp"):
            self._tmp.cleanup()

    def write(self, relpath: str, text: str) -> Path:
        p = self.root / relpath
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text, encoding="utf-8")
        return p


class CleanCopy(TempRoot):
    def test_unplanted_copy_has_no_errors(self):
        for mod in (secrets, marks, claims, numbers, single, provenance):
            findings, _ = mod.run(self.root, {})
            self.assertEqual(errors(findings), [], f"{mod.GATE} reports errors on an unplanted copy")


class Secrets(TempRoot):
    def test_planted_credentials(self):
        body = "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8"
        self.write("src/app/k.ts",
                   f'const a = "{"gh" + "p_" + body}";\n'
                   f'const password = "{"hV7x9QpL" + "2mZr8TfK4wYd"}";\n'
                   f'fetch("https://user:{"hunter2" + "secret"}@db.internal.test/x")\n'
                   f'const h = "Bearer {"Zx9" + body}";\n')
        self.write(".env.local", "OPENAI_API_KEY=" + "sk-" + "proj-" + body + "abcd\n")
        self.write("deploy/id_rsa", "-----BEGIN " + "RSA PRIVATE KEY-----\nAAAA\n")
        findings, _ = secrets.run(self.root)
        got = errors(findings)
        for rule in ("secret.github-token", "secret.keyword-assignment", "secret.url-credentials", "secret.bearer-token",
                     "secret.dotenv-file", "secret.openai-key", "secret.private-key-block"):
            self.assertIn(rule, got)
        for f in findings:                                   # the value itself is never echoed
            self.assertNotIn(body, f.excerpt)
            self.assertNotIn(body, f.message)

    def test_non_secrets_are_quiet(self):
        self.write("src/app/ok.ts",
                   'const token = process.env.API_TOKEN;\n'
                   'const apiKey = "${secret:org:GITHUB_TOKEN}";\n'
                   'const sha256 = "870872834a241eb9966548ef4688920a158609f7c8b7e3f4d44b24318a1b0c64";\n'
                   'const authHeader = "Authorization";\n')
        self.write(".env.example", "API_TOKEN=\n")
        findings, _ = secrets.run(self.root)
        self.assertEqual(errors(findings), [])


class PrivateMarks(TempRoot):
    def test_planted_identity_and_marks(self):
        self.write("src/app/page.tsx", "<p>Parceria Avenza.</p>\n<p>CNPJ 11.222.333/0001-81</p>\n")
        self.write("public/data/leak.json", json.dumps({"split": "test_frozen", "task_id": "test_frozen-001"}))
        findings, _ = marks.run(self.root)
        got = errors(findings)
        self.assertIn("private.mark.avenza", rules(findings, "warning"))
        self.assertIn("identity.cnpj-outside-synthetic-block", got)
        self.assertIn("private.heldout-split", got)
        for f in findings:
            if f.rule.startswith("identity."):               # identifiers are masked in their own findings
                self.assertNotIn("222.333", f.excerpt)

    def test_warnings(self):
        self.write("docs/x.md", "Contato: joao.silva@gmail.com, CPF 529.982.247-25, arquivo em /home/alice/work.\n")
        findings, _ = marks.run(self.root)
        got = rules(findings, "warning")
        for rule in ("identity.email", "identity.cpf", "private.absolute-path"):
            self.assertIn(rule, got)

    def test_negated_policy_mention_is_info(self):
        self.write("docs/policy.md", "No client invoices, private tax data or Avenza marks.\n")
        findings, _ = marks.run(self.root)
        self.assertNotIn("private.mark.avenza", errors(findings))

    def test_check_digits(self):
        self.assertTrue(marks.cnpj_valid("11222333000181"))
        self.assertFalse(marks.cnpj_valid("11222333000182"))
        self.assertTrue(marks.cpf_valid("52998224725"))
        self.assertFalse(marks.cpf_valid("52998224726"))


@unittest.skipUnless(HAVE_ARTIFACTS, "presets.json needed for reference rates")
class ForbiddenClaims(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.ref = claims.reference_rate_pcts(REPO)
        # Build rate sentences from the artifact, so no future rate is typed in this file.
        by_name = {v: k for k, v in cls.ref.items()}
        cls.cbs_pct = str(by_name["cbs_reference_rate"]).replace(".", ",")

    def sev(self, text):
        return {(rule, sev) for rule, sev, *_ in claims.scan_text(text, self.ref)}

    BAD = {
        "claim.split-payment-countdown": [
            "O split payment começa em 1º de janeiro de 2027 para todas as empresas.",
            "Faltam 32 dias para o split payment.",
            "Split payment countdown: 32 days left.",
            "Split payment becomes mandatory on January 1, 2027.",
            "Split payment obrigatório em 2027.",
            "Split payment starts in 2027 for everyone.",
        ],
        "claim.interception-as-fact": [
            "Seu Pix será interceptado e o imposto retido automaticamente.",
            "Every Pix, card and boleto payment is intercepted by the bank.",
            "O banco retém o imposto de cada boleto.",
            "O banco vai reter o imposto de cada venda no cartão.",
            "A partir de 2027, o imposto é descontado automaticamente no Pix.",
        ],
        "claim.penalty-75-per-invoice": [
            "Multa de 75% por nota fiscal emitida errada.",
            "You risk a 75% penalty on every invoice.",
            "75% fine per invoice",
            "Multa de 75% sobre cada nota.",
        ],
        "claim.future-rate-as-settled": [
            "Alíquotas definitivas de 2029 já carregadas.",
            "Final CBS rates are loaded.",
        ],
        "claim.every-centavo": [
            "Every centavo verified by Receita Federal.",
            "Cada centavo verificado.",
            "100% accurate tax calculations.",
        ],
        "claim.rfb-endorsement": [
            "Homologado pela Receita Federal.",
            "Approved by the Receita Federal.",
        ],
    }
    OK = [
        "No universal Jan 1 split-payment countdown.",
        "Cenário hipotético: se o split payment retivesse parte do Pix, o caixa mudaria.",
        "A multa de ofício de 75% (Lei 9.430/1996, art. 44) incide sobre o tributo lançado de ofício.",
        "Replay gravado; não é ao vivo.",
        "Nunca dizemos que cada centavo foi verificado.",
        "O Somi não é homologado pela Receita Federal.",
    ]

    def test_bad_shapes_are_errors(self):
        for rule, sentences in self.BAD.items():
            for s in sentences:
                with self.subTest(rule=rule, s=s):
                    self.assertIn((rule, "error"), self.sev(s))

    def test_allowed_shapes_are_not_errors(self):
        for s in self.OK:
            with self.subTest(s=s):
                self.assertEqual([r for r, sv in self.sev(s) if sv == "error"], [])

    def test_reference_rate_needs_a_hedge(self):
        bare = f"Em 2033 a alíquota de CBS será {self.cbs_pct}%."
        hedged = f"Alíquota de referência estimada de CBS: {self.cbs_pct}%."
        self.assertIn(("claim.future-rate-as-settled", "error"), self.sev(bare))
        self.assertIn(("claim.future-rate-as-settled", "info"), self.sev(hedged))

    def test_live_model_wording_is_a_warning(self):
        self.assertIn(("claim.live-model-run", "warning"), self.sev("Duelo de IA ao vivo."))

    def test_location_caps(self):
        cfg = json.loads((HERE / "config.json").read_text(encoding="utf-8"))
        self.assertEqual(claims.tier_of("src/app/page.tsx", cfg), "product")
        self.assertEqual(claims.tier_of("README.md", cfg), "product")
        self.assertEqual(claims.tier_of("submission/x.md", cfg), "product")
        self.assertEqual(claims.tier_of("docs/legal/claim-matrix.md", cfg), "policy")
        self.assertEqual(claims.tier_of("swarm/wiki/x.md", cfg), "discussion")
        self.assertEqual(claims.cap("error", "policy"), "warning")
        self.assertEqual(claims.cap("error", "discussion"), "info")


class ForbiddenClaimsTree(TempRoot):
    def test_product_copy_fails_and_policy_doc_does_not(self):
        bad = "Multa de 75% por nota fiscal emitida errada."
        self.write("src/app/page.tsx", f"export default () => <p>{bad}</p>;\n")
        self.write("docs/legal/matrix.md", f"Forbidden: \"{bad}\"\n")
        findings, _ = claims.run(self.root)
        by_path = {f.path: f.severity for f in findings if f.rule == "claim.penalty-75-per-invoice"}
        self.assertEqual(by_path.get("src/app/page.tsx"), "error")
        self.assertEqual(by_path.get("docs/legal/matrix.md"), "info")


class Numbers(TempRoot):
    def test_handwritten_metric_is_an_error_and_artifact_value_is_traced(self):
        ev = json.loads((self.root / "public/data/evidence.json").read_text(encoding="utf-8"))
        n_compared = ev["rfb_receipt"]["n_compared"]
        self.write("src/app/page.tsx",
                   "export default () => <div>\n"
                   "<p>Nosso modelo acerta 97,31% dos casos.</p>\n"
                   f"<p>Comparamos {n_compared} vetores com a calculadora.</p>\n"
                   "<p>O percentual fictício é de 43,21% (Lei 9.430/1996, art. 44).</p>\n"
                   "</div>;\n")
        findings, stats = numbers.run(self.root)
        bad = [f for f in findings if f.rule == "number.untraced" and f.severity == "error"]
        self.assertEqual([f.line for f in bad], [2])
        self.assertGreaterEqual(stats["traced"], 1)
        self.assertIn("number.statutory-cited", rules(findings, "info"))

    def test_docs_are_capped_at_warning(self):
        self.write("docs/x.md", "Latência média de 123,45 ms no nosso teste.\n")
        findings, _ = numbers.run(self.root)
        self.assertEqual(errors(findings), [])
        self.assertIn("number.untraced", rules(findings, "warning"))

    def test_readings(self):
        vals = {v for v, _ in numbers.readings("12.345,67")}
        self.assertEqual({str(v) for v in vals}, {"12345.67"})
        self.assertIn("9897", {str(v) for v, _ in numbers.readings("9.897")})


class SingleEngine(TempRoot):
    def test_rate_literal_and_tax_arithmetic(self):
        rate = sorted(single.engine_rates(self.root))[0]
        self.write("src/app/calc.ts",
                   f"export const cbsRate = {rate};\n"
                   "export const ibsDue = base * ibsRate;\n"
                   "export const label = 'CBS/IBS/IS';\n")
        self.write("src/app/label.tsx", "export default () => <p>A CBS substitui PIS/Cofins. Escopo CBS/IBS/IS</p>;\n")
        findings, _ = single.run(self.root)
        self.assertEqual([(f.path, f.line) for f in findings if f.rule == "engine.rate-literal" and f.severity == "error"],
                         [("src/app/calc.ts", 1)])
        self.assertEqual([(f.path, f.line) for f in findings if f.rule == "engine.tax-arithmetic"],
                         [("src/app/calc.ts", 2)])


class Provenance(TempRoot):
    def test_tampered_artifact_and_vendored_engine(self):
        with (self.root / "public/data/evidence.json").open("a", encoding="utf-8") as fh:
            fh.write("\n")
        with (self.root / "engine/contabench_vendored/rules/transition.py").open("a", encoding="utf-8") as fh:
            fh.write("x = 1\n")
        self.write("public/data/extra.json", "{}")
        (self.root / "LICENSE").unlink()
        findings, _ = provenance.run(self.root, {})
        got = errors(findings)
        for rule in ("artifact.hash-mismatch", "vendored.hash-mismatch", "artifact.unlisted", "license.missing"):
            self.assertIn(rule, got)

    def test_release_mode_promotes_gaps(self):
        dev, _ = provenance.run(self.root, {})
        rel, _ = provenance.run(self.root, {"release": True})
        soft = {f.rule for f in dev if f.severity == "warning" and f.rule.startswith("provenance.")}
        if not soft:
            self.skipTest("PROVENANCE.md already complete")
        self.assertTrue(soft & set(errors(rel, "provenance.")))

    def test_generated_section_closes_the_document_gaps(self):
        import gen_provenance
        section = gen_provenance.build(self.root)
        self.assertEqual(section, gen_provenance.build(self.root))          # deterministic
        prov = self.root / "PROVENANCE.md"
        kept = [ln for ln in prov.read_text(encoding="utf-8").splitlines()
                if not provenance.PLACEHOLDER_RE.search(ln)]
        prov.write_text("\n".join(kept) + "\n\n" + section + "\n", encoding="utf-8")
        findings, _ = provenance.run(self.root, {"release": True})
        left = [f.rule for f in findings if f.severity == "error" and f.path == "PROVENANCE.md"]
        self.assertEqual(left, [])


class Suppression(TempRoot):
    def test_pragma_and_allowlist_downgrade_but_stay_visible(self):
        self.write("src/app/page.tsx",
                   "export default () => <div>\n"
                   "{/* compliance-allow: number.untraced derived in test */}\n"
                   "<p>Nosso modelo acerta 97,31% dos casos.</p>\n"
                   "<p>Outro número: 88,12% dos casos.</p>\n"
                   "</div>;\n")
        findings, _ = numbers.run(self.root)
        al = self.write("allow.json", json.dumps({"entries": [
            {"rule": "number.*", "path": "src/app/*", "match": "88,12", "reason": "unit test"},
            {"rule": "number.*", "path": "src/app/*", "match": "97,31"}]}))          # no reason -> ignored
        out = apply_suppressions(findings, self.root, Allowlist(al))
        by_line = {f.line: f for f in out if f.rule == "number.untraced"}
        self.assertEqual(by_line[3].suppressed_by, "inline pragma")
        self.assertTrue(by_line[4].suppressed_by.startswith("allowlist.json"))
        self.assertEqual({f.severity for f in by_line.values()}, {"info"})
        self.assertEqual(len(Allowlist(al).entries), 1)


class Runner(TempRoot):
    def test_exit_codes(self):
        out = self.root.parent / "report.json"
        self.assertEqual(run_all.main(["--root", str(self.root), "--json", "--out", str(out), "--only", "secrets"]), 0)
        self.write(".env", "X=1\n")
        self.assertEqual(run_all.main(["--root", str(self.root), "--json", "--out", str(out), "--only", "secrets"]), 1)
        rep = json.loads(out.read_text(encoding="utf-8"))
        self.assertEqual(rep["status"], "fail")
        self.assertEqual(len(rep["gate_source_sha256"]), 64)


class RealTree(unittest.TestCase):
    """The shipped allowlist must stay empty-by-default honest: every entry carries a reason."""

    def test_allowlist_entries_have_reasons(self):
        data = json.loads((HERE / "allowlist.json").read_text(encoding="utf-8"))
        for e in data.get("entries", []):
            self.assertTrue(e.get("reason") and e.get("rule") and e.get("path"), e)

    def test_contract_claims_are_all_mapped(self):
        contract = REPO / "contracts" / "release-contract.json"
        if not contract.is_file():
            self.skipTest("release contract not present")
        listed = json.loads(contract.read_text(encoding="utf-8")).get("forbidden_claims")
        if not isinstance(listed, list):
            self.skipTest("release contract has no forbidden_claims list")
        doc = claims.__doc__
        for name in listed:
            self.assertIn(str(name), doc, f"contract forbidden claim `{name}` has no gate rule")


if __name__ == "__main__":
    import io
    buf = io.StringIO()                       # run_all prints JSON in Runner tests; keep the test log readable
    real = sys.stdout
    sys.stdout = buf
    try:
        prog = unittest.main(exit=False, verbosity=1)
    finally:
        sys.stdout = real
    raise SystemExit(0 if prog.result.wasSuccessful() else 1)
