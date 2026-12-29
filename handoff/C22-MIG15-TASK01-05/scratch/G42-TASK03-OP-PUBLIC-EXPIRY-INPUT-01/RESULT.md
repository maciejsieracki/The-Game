# G42 TASK03 OP — public expiry input

**Verdict: OFFLINE IMPLEMENTATION PASS. Host/runtime and product qualification: not run.** Implemented a read-only reader for the public deadline labels emitted by the frozen `cfbe3ae0` UI source. No product files were changed and no browser was used.

The reader parses only the rendered forms `wygasa w tej turze`, `wygasa za 1 turę`, and `wygasa za N tur`, optionally prefixed by `runda R/M · `. It binds the parsed remaining-turn count to a unique public `Tura N` marker. The returned absolute turn is derived from the exact frozen source arithmetic and row-validity filter documented in `PUBLIC-CONTRACT.md`; unsupported or contradictory inputs return `BLOCK`.

## Checks

- `node --check public-expiry-input.cjs` — passed.
- `node public-expiry-input.cjs --offline-test` — `OFFLINE_PASS`, 9 parser, boundary, and contradiction cases.
- `node test-public-expiry-input.cjs` — `PUBLIC_EXPIRY_INPUT_TESTS_PASS`, 6 checks against a serialized page function and public DOM-shaped fixture.
- Boundary checks: one turn before expiry resolves to the same deadline; the due-turn label resolves to that deadline; the following source state has no row.
- Negative checks: wrong unit, repeated expiry statements, unsupported old absolute wording, conflicting public turns, duplicate IDs, and conflicting DOM labels block.

## Artifacts

- `public-expiry-input.cjs` — parser and self-contained read-only page function.
- `test-public-expiry-input.cjs` — DOM-shaped integration and negative tests.
- `PUBLIC-CONTRACT.md` — frozen-source evidence and semantics.
- `HOST.md` — offline and optional read-only host instructions.
- `offline-output.json` and `test-output.txt` — captured check outputs.
- `RESULT.md` — this report.

Exact sizes and SHA-256 values are in `SHA256SUMS.txt`.
