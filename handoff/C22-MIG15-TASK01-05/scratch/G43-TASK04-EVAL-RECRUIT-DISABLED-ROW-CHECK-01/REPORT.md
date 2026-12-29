# C22/MIG15/TASK04/G43/EVAL/RECRUIT-DISABLED-ROW-CHECK/01

Verdict: BLOCK for attributing the disabled row to a specific runtime gate. The host evidence supports only that the quantity input was disabled at preflight and no purchase was dispatched. This is not a PASS and does not authorize another purchase attempt.

## Byte pins checked

- Frozen source tree: `The-Game` object `cfbe3ae0d762634ad423cfb641ab46e4d3675f81` is a Git tree object (not a commit). The source was read from that tree with `git show`, not inferred from HEAD. Canonical tree records (`git ls-tree`) and blob IDs:
  - `gra/src/ui/cityPanel.ts` `5844689341280314320dae0867cf3e4056fd2cce`
  - `gra/src/ui/unitRecruitCard.ts` `5b1b9374acc8bbfa137a03a6a90ea3dbdd80530f`
  - `gra/src/game/production.ts` `a21648e105e7efbf09dbb7d7faf3ae04c1fa7f23`
  - `gra/data/units.json` `546134036a9afc8886da83b80be06ee87cc7a992`
- Frozen build record: `scratch/host-task14-cfbe3ae0-02/build.log` says `TYPECHECK_OK cfbe3ae0d762634ad423cfb641ab46e4d3675f81`; its `dist/index.html` SHA-256 is recorded as `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`. The staged `index.html` has the same SHA-256.
- `scratch/host-14157-seed/result.json`: 78 bytes, SHA-256 `676693dadc41507be7c8b5e33c00fb7715656a591e801267c474d222497f754a`; parsed content reports timeout false, 10986 ms, 2 cities, owned `city0`, and no errors.
- `scratch/host-14157-purchase/result-12.json`: 2264 bytes, SHA-256 `2df9f6309289c3e58b773aab0564e42564bf4346478f846ea95d3946a801c7e4`.
- `scratch/host-14157-purchase/result-42.json`: 3104 bytes, SHA-256 `cee5f3fe90e0435eeabd046135df73cbe79993a7fcfa9eaf946e91567239415b`.

The 12- and 42-row artifacts both report `BLOCK_HOST_ADAPTER_EXCEPTION`, phase `preflight`, `dispatchCount: 0`, `userSaveCalls: 0`, and a disabled `input[type=number][data-erp=qty]` whose accessible label names Łucznik. They record 12/42 city IDs and `manpowerBudget: 6000`, but leave `visibleState`, manpower before/after, gold, per-city changes, and actual dispatch diagnostics null. The timeout is the automation symptom, not the reason the game disabled the control.

## Source findings from the pinned tree

- `production.ts` `availableProduction` applies epoch, civilization, replacement, technology, barracks (epoch 2+), naval-water, and some special-unit gates before a unit reaches `purchasableUnits`; wooden stock is intentionally allowed through for the panel when `showStockGatedUnits: true`.
- `cityPanel.ts` `recruitPanelPurchasableUnits` uses that panel option. `appendUnitRecruitCompactRow` then disables purchase for a besieged city, an over-Manpower state, insufficient available Manpower, missing one-time unit stock, or a missing callback; `unitRecruitCard.ts` additionally requires enough treasury for the unit cost. The quantity input is disabled whenever the combined `canBuy` is false.
- The Łucznik data row in `units.json` has Stone epoch, technology Łucznictwo, money cost 3, 2000 manpower cost (as reported by the harness), and a one-time 13 Wood stock cost. The supplied host result establishes that the row was found, so some availability gates passed on that rendered path; it does not establish current state for the purchase gates.
- A stale panel is possible in principle if the host setup changed resources without remounting/re-rendering. The two artifacts do not record render timing, current DOM classes/labels, source resource snapshots, or a before/after DOM comparison. No source evidence alone proves stale render or rules it out.

## Non-mutating discriminating probe

For one already-authorized host observation (no fills, clicks, dispatch, save, or turn change), capture the exact rendered Łucznik card and corresponding read-only source snapshot together, before and after the existing resource setup/remount boundary:

1. Resolve the row by exact `data-unit`/unit ID and exact accessible label; record row `is-disabled`, quantity input `disabled`, submit button `disabled`/title, `data-recruit-quantity-max`, manpower status text, stock-missing chips, and displayed treasury cost. Do not select by `nth()`.
2. From the existing rendered game state/read-only diagnostic seam, capture city siege status, `getEmpireRekruciTotal` and over-limit state, owner treasury, owner resource pool (wood), current epoch/unlocked techs, and the bound unit definition. Do not call purchase callbacks or mutate those values.
3. Compare the rendered card to those same values immediately after the authorized resource setup and panel remount. If resource data satisfies all gates but the card stays disabled until remount, stale render is supported. If any snapshot fails a gate, name that gate. If snapshots or DOM binding are unavailable, retain BLOCK.

This evaluation does not run the proposed probe because children are offline and host/browser work is explicitly disallowed. `workflow STOP` and `P8 HOLD` remain in force.
