# NF-e fixtures

Hand-written, fully synthetic documents. No real company, person, invoice or signature.

- CNPJs are in the reserved `99.xxx.xxx` block used by contabench/malha synthetic data and pass check-digit validation.
- The CPF `111.444.777-35` is the well-known documentation example.
- Signature/digest/certificate values are base64 of plain placeholder strings; the documents are **not** signed and were never transmitted to SEFAZ (`tpAmb` = 2).
- The `IBSCBS` / `IBSCBSTot` groups follow the element names of the tax-reform technical note as recalled by the author; they were **not** validated against the official XSD. Their amounts are placeholders, not engine output.
