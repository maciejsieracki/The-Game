# C22/MIG15/TASK01/G42/EVAL/RENDERED-BAR-CHECK/01

## Verdict

**Fixture evaluation: PASS. Actual product/game rendered-bar qualification: BLOCK.** The pinned host report records a successful local Playwright fixture run. That result supports only the fixture assertions; it does not establish that the real inbox row is linked to the diplomacy package bar or that a game action works.

## Exact input and output pins

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| `scratch/host-task14-cfbe3ae0-02/index.html` frozen build | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| OP `runner.cjs` | 12,034 | `2496ea41c2f2233920be76685a9023aee09ab80697b147070a808bc2531ba986` |
| OP `package-action-bound-click.cjs` (seq8749) | 6,962 | `9a842464142c958035554cddc7ec4c30acc7848f801a878c07f5ba09aca4547b` |
| OP copied `baseline-source.cjs` | 8,118 | `39be266affbe275350f1a42d5c1933c194a68241dd3a0309794cf36aa50df844` |
| `playwright-core/package.json` | 1,454 | `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27` |
| Host run `result.json` | 2,921 | `7d7977dd36fa72cae1cca88514f52ed2ab73cb6fbb7300174d7fe5f6d82f0def` |

## Checks and reasoning

- Recomputed the listed byte counts and SHA-256 hashes from the exact files. All match the pins in the host runner/report.
- `node --check scratch/G42-TASK01-OP-RENDERED-BAR-HOST-01/runner.cjs` completed successfully.
- `node scratch/G42-TASK01-OP-RENDERED-BAR-HOST-01/runner.cjs --contract-check` returned `OFFLINE_CONTRACT_OK`, confirming the index/helper/dependency pins and source markers. This was an offline check only; no browser was rerun.
- Inspected the pinned host result: status `HOST_FIXTURE_OK`, `productClaim: false`. Positive control `button-accept` returned `CLICKED` with exactly `accept-package`; `button-decline` returned `CLICKED` with exactly `reject-package`.
- All four negative substitutions were reported blocked with zero safe events: `substitute-player` (changed player), `substitute-offer` (changed diplomacy offer ID), `substitute-action-selector` (accept intent paired with reject selector), and `substitute-two-offers` (second incoming row). The reported reasons respectively were stale/ambiguous player, non-unique offer pair, substituted selector, and non-unique actionbar-to-offer binding.

## Frozen template versus fixture identity linkage

The frozen build's `qTt(n)` renders the incoming diplomacy negotiation with `data-negot-id="...n.id..."`. Its `_Tt(n)` renders one package-wide actionbar from `pendingNegotiations`; the actionbar and its accept/reject buttons carry package/action attributes, but no offer ID. Thus the real template exposes an incoming offer row identity and a separate package-wide control, not a row-local action binding.

The fixture copies those diplomacy row and actionbar class/attribute shapes. However, it adds a separate synthetic `.sp-event[data-id="offerId"]` and binds that artificial element to the diplomacy row. In the frozen build, the distinct inbox renderer `$Tt(n)` uses `data-inbox-id="...n.id..."` for `pendingInboxOffers`; the pinned template does not show the fixture's `.sp-event[data-id]` linkage. The fixture therefore does not prove that the real inbox entry and diplomacy row are the same visible offer, nor that the aggregate actionbar is specifically bound to that offer. Requiring exactly one incoming row in the helper is a conservative fixture rule, but does not supply that missing product linkage evidence.

## Evidence still missing for actual in-game observation

There is no captured actual game UI state showing the same offer ID/content in the real inbox and diplomacy window alongside the package-wide bar, and no observation of the real game's click handler or resulting state transition. The report explicitly says it used a new blank tab populated only with static local HTML, whose handlers append fixture strings; it did not visit a game URL or exercise a game API. Consequently the game/product verdict remains BLOCK, with no game qualification.

No Chrome, WSL, Codex host, or product action was used in this evaluation. Historical TASK01 EVAL seq8790 was not used.
