# C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-05 — RESULT / BLOCK

UTC: 2026-12-28 20:05:20 UTC

## Result

**BLOCK for game/build qualification; synthetic adapter tests PASS.** This new copy adds guards for opacity-zero targets/ancestors, `aria-hidden` ancestors, and an occluded button center. Only after the guard passes does the host adapter make an ordinary Playwright `button.click()` on the visible public Miasto tab. It never removes hidden attributes or changes style to expose the owner panel.

## Tests

- `node --check scratch/G30-TASK02-OP-PROBE-DEFENSE-05/probe.cjs` — PASS.
- `node scratch/G30-TASK02-OP-PROBE-DEFENSE-05/probe.cjs --self-test` — PASS on structural synthetic DOM/locator fixtures. Targeted rejects: opacity 0 on button; opacity 0 on dialog ancestor; `aria-hidden` on dialog ancestor; obscured button point; hidden/ambiguous tab button; hidden/zero-opacity owner; `aria-hidden` owner-tab ancestor. Owner/balance validator call succeeds on the normal public-click fixture.
- The actual DOM command was supplied for the host, not run here. No Chrome, WSL, product, or Codex process was used.

## Host actual-DOM test

`probe.cjs --host-run` attaches to the existing host CDP endpoint only. It requires the shared flock, expected visible city name, and pinned Playwright Core 1.56.1. It checks the real tab/owner DOM for visibility and hit testing, clicks Miasto normally, then records public city/owner/treasury text. It reports `PUBLIC_DOM_OBSERVED`, never a game PASS. The command is in `README.md`.

## Limits and identity

The synthetic self-test is not browser visibility evidence. The exact relationship between source HEAD `0168941e3d084207402bd8fc4c21457764b3f703`, the pinned `index.html`, and the host runtime remains unproven; product qualification is BLOCK. No transaction acceptance or save/readback was performed.

Operator session ID: `UNKNOWN`. Product session ID: `UNKNOWN`. Product turn ID: `UNKNOWN`.

## New artifacts

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `probe.cjs` | 33249 | `1f8adfb4e16d0f98272fb1bb18ed46ac6239e2d1b393cf088e3acb3a06004df6` |
| `README.md` | 2803 | `74b83218d6be0ccddb2dc0d2c9018d91f6f94723ccda867cc439d10505da1743` |

## Pins

- Config 7660 `selectors.json`: 1340 bytes, SHA-256 `6bfd255d4cfcb89747cad5c4a6f5c6bea95bf954adee8385c074b4fab441a432`.
- Config reader 7660 `selector-config.test.cjs`: 3110 bytes, SHA-256 `6241f1669af31d14da5ceef7e8592198b1587ffcf0d76a0017916b7b6a48c52c`.
- Validator 7680 `probe.cjs`: 6317 bytes, SHA-256 `665244bbe6cd61a888899f4435bef5cf456f75c86213d3e0a719b2edfadc8ad0`.
- `cityPanel.ts`: 649023 bytes, SHA-256 `1d7aea797ed80ad4746db20e5715f40478fbf4b4223a2d671b8cef6d02878e2f`.
- `hud.ts`: 120452 bytes, SHA-256 `d541de0edf60b6ba06ec700928ea00dccb729a94246dcc56829c5a7a862feb77`.
- `hudChip6c.ts`: 6177 bytes, SHA-256 `696869709ea3f064dd6e09e4edc9350942c21de944fe35b3eebd9fff3c7fdbdd`.
- Pinned `index.html`: 21656369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`.
- Host Playwright package manifest: 1454 bytes, SHA-256 `428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27`.

C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-05 RESULT/BLOCK 2026-12-28 20:05:20 UTC; operatorSession=UNKNOWN; productSession=UNKNOWN; productTurn=UNKNOWN; artifacts: probe.cjs 33249 bytes SHA-256 1f8adfb4e16d0f98272fb1bb18ed46ac6239e2d1b393cf088e3acb3a06004df6, README.md 2803 bytes SHA-256 74b83218d6be0ccddb2dc0d2c9018d91f6f94723ccda867cc439d10505da1743; tests: syntax PASS, targeted synthetic visibility negatives PASS, actual host DOM command prepared and NOT RUN; limits: source-build/runtime relation unproven, no Chrome/WSL/product execution.

