# C22/MIG15/TASK02/G30/EVAL/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-01

- Evaluation UTC: 2026-12-28 19:02:33 UTC.
- Input: `scratch/G30-TASK02-OP-PROBE-DEFENSE-01/`; the assignment identifies it as seq7680.
- Verdict: `BLOCK` for product/UI qualification. The four validator negatives pass on synthetic snapshots; live DOM wiring is absent.

## Independent checks

- `node --check probe.cjs`: PASS.
- `node probe.cjs --self-test`: PASS for the synthetic positive transaction and all four expected rejections: wrong owner, two owner readings, no balance debit, and a second debit between acceptance and readback. The closure-free callback reconstructs and runs; the closure-dependent callback is rejected.
- `node scratch/G30-TASK02-OP-SELECTOR-CONFIG/selector-config.test.cjs` (the configuration artifact identified as 7660): PASS, explicitly reports `Synthetic DOM only.` It tests the config's broad `#cs-miasto .mbadge` owner selector and fake balance/owner texts. It does not import or call this defense validator.
- Integration with 7660: NOT PRESENT. `probe.cjs` defines a separate owner selector `#cs-miasto .mbadge:has(> b.gold)` and validator input snapshots, but never loads `selectors.json`, invokes `readUniqueVisible`, attaches to Chrome, or reads a rendered element. The two artifacts are separate synthetic contract checks, not an integrated adapter.
- Real public owner semantics at pinned source HEAD `0168941e3d084207402bd8fc4c21457764b3f703`: `cityPanel.ts` renders the owner badge from `isMeCity(city.ownerId) ? 'Gracz' : 'AI'`. Those public labels distinguish player-controlled from AI-owned, not one AI civilization from another. A fixture expectation of `Gracz` can test player ownership; an `AI` expectation cannot identify which AI owns the city.
- Owner badge selector: the narrowed selector targets a direct `<b class="gold">` child, matching the source owner badge shape. Its actual uniqueness/visibility against a rendered panel is unverified. The source does not establish that a synthetic `ownerTexts` array came from that selector.
- Real balance semantics: `hud.ts` supplies `formatCompactNumber(s.bogactwo)` as the visible chip value and `exactCompactNote(...)` as the chip's exact note. `hudChip6c.ts` places compact value in `.civ-hud-chip-val`, but puts the exact note on the outer actionable chip's title/aria-label. The defense's selector points only to the inner value span and its validator accepts a scalar string; there is no code to read/merge the outer public exact label. Thus its compact-value handling is not wired to the actual DOM path.
- Negative semantics: the tests prove comparisons over caller-provided values only. The no-debit case rejects an observed delta of zero against synthetic `-20`; the second-debit case rejects synthetic readback balance `60` after acceptance balance `80`. There is no second product submission or timing/ledger evidence, and no check that an expected delta was independently sourced from the offer fixture.
- Runtime: BLOCK / NOT RUN. No Chrome, CDP session, WSL Chrome, or product fixture was used. No public balance/owner transition was observed.

## Byte pins

| Evaluated input | Bytes | SHA-256 |
|---|---:|---|
| `probe.cjs` | 6317 | `665244BBE6CD61A888899F4435BEF5CF456F75C86213D3E0A719B2EDFADC8AD0` |
| `package.json` | 191 | `C33C5D2DC1B63FB4050FB0B5899E2B6A20EDE7646AB6988AE45A79C253836B9A` |
| `README.md` | 2000 | `81F84898061C6AFDCC46E9AAD7B01613F229EF564EE23E06DDEBE12A5D53FAA8` |
| `RESULT.md` (current input bytes) | 1837 | `32ED3F9C38906ABE5AA2DD8E899BE37FC9F1A04DB2475609D2D6A492B9A55819` |
| config 7660 `selectors.json` | 1340 | `6BFD255D4CFCB89747CAD5C4A6F5C6BEA95BF954ADEE8385C074B4FAB441A432` |
| config 7660 `selector-config.test.cjs` | 3110 | `6241F1669AF31D14DA5CEEF7E8592198B1587FFCF0D76A0017916B7B6A48C52C` |

Limitations: the assignment supplies the seq7680 label; the defense folder has no sequence provenance manifest. All self-test snapshots are fabricated in `fakeSnapshot`; passing them proves assertion behavior only. Configuration test fixtures are synthetic too.

## Keyed result

`C22/MIG15/TASK02/G30/EVAL/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-01 RESULT/BLOCK 2026-12-28 19:02:33 UTC; input bytes/SHA-256 listed above; tests: syntax PASS, four synthetic negative cases PASS, callback reconstruction PASS, 7660 config test PASS (synthetic only); integration with config 7660 absent, owner semantics generic Gracz/AI, compact exact balance selector/wiring mismatch, runtime BLOCK; limits: no Chrome/host/CDP/product observation or sequence provenance.`
