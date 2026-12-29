# C22/MIG15/TASK02/G30/EVAL/PUBLIC-BALANCE-OWNER-PROBE/01

- Evaluation UTC: 2026-12-28 18:53:06 UTC.
- Input: `scratch/G30-TASK02-OP-PUBLIC-PROBE/`; the assignment identifies `probe.cjs` as seq7642.
- Verdict: `BLOCK` for product/runtime. Static callback and contract checks pass, with selector and expected-owner gaps described below.

## Independent checks

- `node --check probe.cjs`: PASS.
- `node probe.cjs --contract-check`: PASS (`OFFLINE_CONTRACT_OK`). Pinned four build files matched. Closure-free `callbackText` reconstructed and ran; a callback requiring an outer closure was rejected. This is a local serialization check, not a Playwright or product test.
- Public balance source: `hud.ts` creates the `skarbiec` chip from public HUD data; `hudChip6c.ts` renders the `.civ-hud-chip-val` value. The probe selector is consistent with those source anchors.
- Public owner source: `cityPanel.ts` renders the city owner as text `Właściciel: <b class="gold">${owner}</b>` inside an `.mbadge`. The broad selector `#cs-miasto .mbadge` is not owner-specific; source also renders other `.mbadge` elements. The adapter requires this selector to match exactly one element, so it can BLOCK before capturing the owner on a normal city panel. The contract check does not validate selector uniqueness against a rendered panel.
- Wrong-owner negative: NOT PROVEN. After acceptance, the probe only requires `ownerText !== ownerBefore`. It does not compare the result to the expected player owner. A transition to some other wrong owner could pass; readback only checks that the same public values persist.
- No-balance negative: implementation checks for exactly one visible insufficient-balance offer, one visible “Akceptuj/Przyjmij” button, a disabled control, and a matching `title` reason; it deliberately does not invoke that action. These branches were not exercised in this evaluation because no runtime fixture exists. The reason is read from the title attribute, not separately checked as rendered visible text.
- Balance acceptance: pre/post balance strings are recorded but the code does not assert an expected debit or expected balance transition. It can only compare after-accept and after-readback values.
- Runtime: BLOCK. No approved host Chrome/CDP endpoint, disposable cession fixture, reviewed offer/accept/readback selectors, or no-balance fixture was provided or used. No product action or owner/balance transition was observed.

## Byte pins

| Evaluated input | Bytes | SHA-256 |
|---|---:|---|
| `probe.cjs` | 10267 | `473e6ca396ba28dc464b087df5a2569f3cb8d00bf6c2dab0a18676b9df6be6e8` |
| `package.json` | 219 | `4afed59ed5e5ab3c6be457b5202a7e6da4d4fa24735116a3b5928d2d7228e7b4` |
| `README.md` | 2476 | `41664559be2d0152b5085e77a034e07d29619dbd2239d3bc442442c70d8c0536` |
| `RESULT.md` (current input bytes) | 2330 | `882399ab0fa3e88afe69b368b794c69965db01dbcddd4f2e3e4ff82fc0cbda2d` |

Limitations: the assignment supplies the seq7642 label; the inspected probe directory contains no sequence provenance manifest. Source anchors were checked at local `The-Game` HEAD `0168941e3d084207402bd8fc4c21457764b3f703`; source presence does not establish that a host runtime is on those exact bytes.

## Keyed result

`C22/MIG15/TASK02/G30/EVAL/PUBLIC-BALANCE-OWNER-PROBE/01 RESULT/BLOCK 2026-12-28 18:53:06 UTC; input bytes/SHA-256 listed above; tests: syntax PASS, offline contract/callback check PASS; no-balance negative logic present but unrun, wrong-owner negative not enforced, owner selector potentially ambiguous, runtime BLOCK; limits: no Chrome/host/CDP/product fixture or observation, no sequence provenance in input bytes.`
