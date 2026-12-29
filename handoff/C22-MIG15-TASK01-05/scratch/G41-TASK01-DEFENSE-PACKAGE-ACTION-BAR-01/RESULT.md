# C22/MIG15/TASK01/G41/DEFENSE/PACKAGE-ACTION-BAR/01

**Verdict: OFFLINE DEFENSE PASS; live qualification not run.** The pinned frozen template uses a package-wide actionbar outside offer rows, with `.acc[data-negot-act="accept-package"]` and `.rej[data-negot-act="reject-package"]`. The prior wrapper searched for `.approve`/`.decline` inside an offer row, so it could not reach those public controls.

The defense binds the unique visible package actionbar to the trusted offer only when the visible active player matches, inbox and diplomacy records uniquely match the ID and details, and exactly one visible incoming package row is that offer. It requires one visible enabled intended button and rechecks the player, pair, incoming row, actionbar, and control immediately before clicking.

`node --check package-action-bound-click.cjs` and `node --check package-actionbar-defense.test.cjs` passed. `node package-actionbar-defense.test.cjs` passed through a fresh VM context and structured-cloned argument for every `Page.evaluate`: accept and reject each clicked exactly once; 14 substituted, stale, wrong-player/offer, duplicate/ambiguous, hidden/disabled and intent-tampering cases added zero clicks. The checks also pinned and inspected the exact frozen build bytes. No Chrome, host/runtime, or product files were used or changed.

**Limit:** because the build actionbar is package-wide and has no offer ID, this wrapper blocks if more than one visible incoming package row exists. It does not infer a mapping for a multi-offer package. This is offline wrapper evidence only; it does not prove live UI behavior or game completion.

## Artifact pins

| File | Bytes | SHA-256 |
|---|---:|---|
| `package-action-bound-click.cjs` | 6,962 | `9a842464142c958035554cddc7ec4c30acc7848f801a878c07f5ba09aca4547b` |
| `package-actionbar-defense.test.cjs` | 6,436 | `881ddf5bf69370b9758641892cbbada9c228153061f4a03bac330e2c717339d5` |
| `HOST-INSTRUCTIONS.md` | 1,296 | `3ca37211c0e7aafb431d33709628ca40ff8332f4b1b2f65da30ab5bd82bd0641` |
| `offline-defense-output.txt` | 444 | `15d96acec71858d03b152803544143af2a5a2c3ab07b0da6987912c39f2d8e43` |
| `baseline-source.cjs` | 8,118 | `39be266affbe275350f1a42d5c1933c194a68241dd3a0309794cf36aa50df844` |
| `index.html` (frozen `cfbe3ae0` build) | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `EVAL-RESULT.md` (seq8691) | 2,711 | `46c3466c6253f4e1a1c44afd265ce9545a3fc119d202a5dd2daa4254e5d149b6` |
| `independent-action-bound-check.cjs` | 7,406 | `8e5ceb03aefb6bb90d24a3332d73e8ca2f4e2c3ae4f16e5044bf772ac1309ce4` |
| `eval-offline-test-output.json` | 2,137 | `f285d115364e896f8b0eddf0ca8c06d50ab6620371b692032baf13564af8fd2d` |

`RESULT.md` is not self-hashed.
