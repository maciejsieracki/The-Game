# C22/MIG15/TASK01/G41/OP/ACTION-BOUND-CLICK/01

**Verdict: OFFLINE IMPLEMENTATION PASS; live host qualification not run.** First, `red-baseline.cjs` failed as expected: original wrapper returned `CLICKED` for a substituted valid `.decline` selector. The new implementation binds `accept`/`decline` to fixed selectors and the exact offer/player/details snapshot; it requires one visible enabled control inside the unique matched diplomacy row and revalidates the pair and control immediately before clicking.

`node --check action-bound-click.cjs` passed. `node negative-tests.cjs` passed: accept and decline each click once; 15 negative cases produced zero additional clicks through a fresh VM `Page.evaluate` callback and structured argument clone. Coverage includes both selector substitution directions, stale player, altered/duplicate IDs, altered details, duplicate controls, wrong container, hidden/disabled controls, and tampered intent. Host call contract is in `HOST-INSTRUCTIONS.md`.

No Chrome, host, or game was used. Tests use a controlled DOM double and establish only offline wrapper behavior; they do not prove live DOM behavior or game completion.

## Artifact pins

| File | Bytes | SHA-256 |
|---|---:|---|
| `action-bound-click.cjs` | 5,458 | `c255677f0b14a0e56fe1eb0f3e810f1ed14dd60245ea58c04d4b3fd76500acff` |
| `baseline-source.cjs` | 8,118 | `39be266affbe275350f1a42d5c1933c194a68241dd3a0309794cf36aa50df844` |
| `negative-tests.cjs` | 5,318 | `986597c1dfe0a95b4621777f4544739b377c005208376cc94cbb74a1325a8dcf` |
| `red-baseline.cjs` | 1,660 | `2b2e1017efa9cacf9a46791ff81ffc8ee206f42ba56af29cb0c0aade9013161c` |
| `index.html` (frozen `cfbe3ae0` build) | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `HOST-INSTRUCTIONS.md` | 1,569 | `53b48a0b1335eafdf85479f1dfec9a2b90608cb5fbf63a829225e21064c08917` |
| `red-baseline-output.txt` | 866 | `9238e3ca98b58f981127c5ce57f92d6a845dea97cfc43f0099aba28fa07e221a` |
| `offline-test-output.txt` | 400 | `b15c49807569e2b27f8f3334c35433c2c32cb1881fa8746faaf2e72493cc26f6` |

The red baseline output and this report are included in the directory. Hashes above are for deliverable source and pinned inputs; `RESULT.md` is not self-hashed.
