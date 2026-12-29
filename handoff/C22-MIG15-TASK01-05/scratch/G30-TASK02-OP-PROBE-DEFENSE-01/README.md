# TASK02 public probe — defense 01

This isolated copy addresses the EVAL 7661 objections against seq7642. It leaves `scratch/G30-TASK02-OP-PUBLIC-PROBE/` unchanged.

## Enforced assertions

`validateTransaction()` takes public snapshots before acceptance, after acceptance, and after the supported UI readback. It requires the exact expected city and exactly one owner label at each point, requires the post-accept and readback owner to equal the fixture's explicit expected owner, checks the observed balance delta against a nonzero expected delta, and requires the balance after readback to equal the balance immediately after acceptance. For compact HUD values it accepts only a public `Dokładnie:` accessible label; it blocks on an abbreviated value without exact public text.

The owner selector is narrowed to the owner badge's direct `b.gold` child. The city owner renderer labels values `Gracz` or `AI` in this source; it may not identify a specific civilization. The host fixture must supply an expected owner string that the public panel can actually distinguish.

## Checks

- `node --check scratch/G30-TASK02-OP-PROBE-DEFENSE-01/probe.cjs` — syntax PASS.
- `node scratch/G30-TASK02-OP-PROBE-DEFENSE-01/probe.cjs --self-test` — PASS for the valid case and expected rejection for: wrong owner, two owner readings, unchanged balance on a paid offer, and a second debit after readback. A source-only callback serialization check also passed for a closure-free function and rejected a closure-dependent function.
- Product runtime — BLOCK / NOT RUN. This self-test uses explicit synthetic snapshots only. No Chrome, product fixture, CDP session, or real public balance/owner transition was used, and this work did not connect to WSL Chrome.

A future runtime adapter must feed real public snapshots into the validator and retain the same expected city/owner/delta fixture. The code here proves the contract gates and their negative cases, not UI wiring or production settlement.
