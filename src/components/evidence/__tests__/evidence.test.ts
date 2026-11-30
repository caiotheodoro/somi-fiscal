import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { duelReplay, evalScorecard, evidenceData, presetsData, scenarioVectors } from "../../../lib/data";
import {
  ArtifactDetails,
  ArtifactHash,
  BaselineCardCaveat,
  CoverageBadge,
  CoverageLegend,
  CoverageSummary,
  PilotEvalCaveat,
  ReferenceRateCaveat,
  ReplayCaveat,
  RfbReceiptCard,
  ScenarioCaveat,
  coverageTone,
  formatInt,
  githubCommitUrl,
  isSha256,
  receiptVerdict,
  shortHash,
} from "../index";

const receipt = evidenceData.rfb_receipt;
const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");

describe("coverageTone", () => {
  it("maps the engine-exported labels", () => {
    expect(coverageTone("Método comparado com Receita")).toBe("rfb_checked");
    expect(coverageTone("Alíquota estatutária")).toBe("statutory");
    expect(coverageTone("Alíquota estimada")).toBe("estimated");
    expect(coverageTone("Modelo próprio")).toBe("own_model");
    expect(coverageTone("  ALIQUOTA  ESTIMADA ")).toBe("estimated");
  });

  it("never promotes an unrecognised label", () => {
    for (const l of ["", "Verificado", "Conferido", "Método comparado com Receita (parcial)", "não conferido com receita"]) {
      expect(coverageTone(l)).toBe("unknown");
    }
    expect(coverageTone(undefined)).toBe("unknown");
  });

  it("recognises every label present in presets.json", () => {
    for (const p of presetsData.presets) {
      for (const r of p.rows) {
        expect(coverageTone(r.coverage.cbs_ibs_is_arithmetic)).not.toBe("unknown");
        expect(coverageTone(r.coverage.legacy_tax_arithmetic)).not.toBe("unknown");
        expect(coverageTone(r.coverage.post_2026_reference_rates)).not.toBe("unknown");
      }
    }
  });
});

describe("format helpers", () => {
  it("validates and shortens hashes", () => {
    expect(isSha256(receipt.sha256)).toBe(true);
    expect(isSha256(receipt.sha256.slice(1))).toBe(false);
    expect(isSha256(receipt.sha256.toUpperCase())).toBe(false);
    expect(shortHash(receipt.sha256)).toBe(`${receipt.sha256.slice(0, 8)}…${receipt.sha256.slice(-6)}`);
    expect(shortHash("abc")).toBe("abc");
    expect(formatInt(9897)).toBe("9.897");
  });

  it("only a live, non-empty, zero-discrepancy receipt agrees", () => {
    expect(receiptVerdict(receipt)).toBe("agrees");
    expect(receiptVerdict({ ...receipt, mode: "offline" })).toBe("not_live");
    expect(receiptVerdict({ ...receipt, n_compared: 0 })).toBe("empty");
    expect(receiptVerdict({ ...receipt, n_discrepancies: 1 })).toBe("discrepancies");
  });

  it("builds commit URLs only from well-formed inputs", () => {
    expect(githubCommitUrl(receipt.rfb_repo, receipt.rfb_commit_sha)).toBe(
      `https://github.com/${receipt.rfb_repo}/commit/${receipt.rfb_commit_sha}`,
    );
    expect(githubCommitUrl("javascript:alert(1)", receipt.rfb_commit_sha)).toBeUndefined();
    expect(githubCommitUrl(receipt.rfb_repo, "not-a-sha")).toBeUndefined();
  });
});

describe("rendering", () => {
  it("CoverageBadge exposes tone, glyph and label", () => {
    const html = renderToStaticMarkup(h(CoverageBadge, { label: "Alíquota estimada", dimension: "Alíquotas" }));
    expect(html).toContain('data-coverage-tone="estimated"');
    expect(text(html)).toContain("≈Alíquotas:Alíquota estimada");
  });

  it("CoverageSummary renders three badges and the scope note", () => {
    const cov = presetsData.presets[0].rows[0].coverage;
    const html = renderToStaticMarkup(h(CoverageSummary, { coverage: cov }));
    expect(html.match(/data-coverage-tone=/g)).toHaveLength(3);
    expect(text(html)).toContain(cov.scope_note);
    expect(renderToStaticMarkup(h(CoverageLegend, {})).match(/data-coverage-tone=/g)).toHaveLength(4);
  });

  it("ArtifactHash keeps the full value and flags malformed input", () => {
    const ok = renderToStaticMarkup(h(ArtifactHash, { value: receipt.sha256 }));
    expect(ok).toContain(`data-full-hash="${receipt.sha256}"`);
    expect(ok).toContain('data-hash-valid="true"');
    const bad = renderToStaticMarkup(h(ArtifactHash, { value: "TBD" }));
    expect(bad).toContain('data-hash-valid="false"');
    expect(text(bad)).toContain("formato inesperado");
  });

  it("ArtifactDetails shows path, hash and commit link", () => {
    const html = renderToStaticMarkup(
      h(ArtifactDetails, {
        title: "evidence.json",
        path: "public/data/evidence.json",
        sha256: receipt.sha256,
        repo: receipt.rfb_repo,
        commit: receipt.rfb_commit_sha,
      }),
    );
    expect(html).toContain("public/data/evidence.json");
    expect(html).toContain(`/commit/${receipt.rfb_commit_sha}`);
    expect(text(renderToStaticMarkup(h(ArtifactDetails, { title: "x" })))).toContain("sem hash registrado");
  });

  it("RfbReceiptCard renders the artifact's numbers and its exclusions", () => {
    const html = renderToStaticMarkup(h(RfbReceiptCard, { receipt }));
    const t = text(html);
    expect(html).toContain('data-receipt-verdict="agrees"');
    expect(t).toContain(formatInt(receipt.n_compared));
    expect(t).toContain(formatInt(receipt.n_vectors));
    expect(t).toContain(formatInt(receipt.n_vectors - receipt.n_compared));
    for (const f of receipt.fields_compared) expect(t).toContain(f);
    for (const n of receipt.not_covered) expect(t).toContain(n);
    expect(html).toContain(`data-full-hash="${receipt.sha256}"`);
    expect(html).toContain('data-testid="rfb-negative-control"');
    expect(t).not.toMatch(/certificad[oa] pela Receita|100%/i);
  });

  it("RfbReceiptCard does not present offline or failing receipts as agreement", () => {
    const off = renderToStaticMarkup(h(RfbReceiptCard, { receipt: { ...receipt, mode: "offline" } }));
    expect(off).toContain('data-receipt-verdict="not_live"');
    expect(text(off)).not.toContain("Sem divergências");
    const bad = renderToStaticMarkup(h(RfbReceiptCard, { receipt: { ...receipt, n_discrepancies: 3 } }));
    expect(bad).toContain('data-receipt-verdict="discrepancies"');
    expect(text(bad)).toContain("Divergências encontradas");
  });

  it("caveat cards quote artifact status and warnings verbatim", () => {
    const pilot = text(renderToStaticMarkup(h(PilotEvalCaveat, { scorecard: evalScorecard })));
    expect(pilot).toContain(evalScorecard.status);
    expect(pilot).toContain(evalScorecard.warning);
    expect(pilot).toContain(`${evalScorecard.rows.length} execuções`);
    const replay = text(renderToStaticMarkup(h(ReplayCaveat, { replay: duelReplay })));
    expect(replay).toContain(duelReplay.status);
    expect(replay).toContain(duelReplay.model_id);
    const rate = text(renderToStaticMarkup(h(ReferenceRateCaveat, { rateSchedule: presetsData.rate_schedule })));
    expect(rate).toContain(String(presetsData.rate_schedule.schedule_id));
    expect(rate).not.toMatch(/\d+[.,]\d+\s*%/);
    const scen = text(renderToStaticMarkup(h(ScenarioCaveat, { warning: scenarioVectors.warning })));
    expect(scen).toContain("não afirma que o split payment esteja em vigor");
    const base = renderToStaticMarkup(h(BaselineCardCaveat, { card: evidenceData.baseline_measurement_card }));
    expect(base).toContain(evidenceData.baseline_measurement_card.sha256);
  });
});
