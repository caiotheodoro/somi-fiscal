# Provenance

Status: living document during hackathon execution; final freeze required before submission.

## Origin

Somi Fiscal is a post-event-origin hackathon submission created in public repository `caiotheodoro/somi-fiscal` on 2026-11-30.

## Engine and evidence provenance

The tax engine source of truth is `caiotheodoro/contabench`, currently private by default. This submission vendors only the narrow deterministic transition-engine source files, generated static artifacts, scorecard summaries, receipts, and provenance metadata needed to run and audit the product. The full benchmark harness, contamination-sensitive benchmark development data, and unrelated research infrastructure remain outside this submission unless the operator chooses to make `contabench` public.

## Data policy

Synthetic data only. No client invoices, private tax data, Avenza marks, or private runtime dependencies.

## Claim policy

Numbers shown in the product or documentation must come from generated files in `public/data/` or committed evidence artifacts. Handwritten numbers are defects unless they are statutory rates/dates directly quoted with a legal citation.

## Verification status

This file must be updated with final source hashes, deployment SHA, exact measured evidence, and copied-file inventory before freeze.
