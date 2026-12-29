# C22/MIG15/TASK01/G34/EVAL/TURN-CONTINUITY/01 — RESULT

## Verdict

**PASS_OFFLINE_CONTRACT_WITH_NOTES; BLOCK for host runtime and real UI14 continuity.** This is an independent review of the corrected G33 seq8199 artifact pins. No operator files or prior reports were changed.

## Exact input pins

| Path | Bytes | SHA-256 |
|---|---:|---|
| `scratch/G33-TASK01-OP-TURN-CONTINUITY-01/launcher.cjs` | 8,632 | `1e201711478cc15db994b7228e79f1b701c10684bd6dc0dbc834bd25e8a04ae5` |
| `scratch/G33-TASK01-OP-TURN-CONTINUITY-01/ui14-driver.cjs` | 1,988 | `9c45f9576c27c2026abebe632b1c4668895c65732110c2b456dece246682ccbf` |
| `scratch/G33-TASK01-OP-TURN-CONTINUITY-01/launcher.test.cjs` | 2,692 | `3859581aa18c5ff0c579f8a6f2ce6b4325d7d103ce51953999d3d3d16c1c4bcc` |
| `scratch/G32-TASK01-OP-CDP-BUFFER-01/launcher.cjs` | 12,641 | `387b472d37aaf01b436527f241a4f645a14ec9f1aa39081ccc32b3ee605840c1` |
| `The-Game/gra/src/ui/newGameFlow.ts` | 147,183 | `35d11e280cffaf02c076750fe72b8c29b309a03da0ce13131e8fa2a5619a0f3a` |
| `The-Game/gra/src/ui/mainMenu.ts` | 24,398 | `7cca955eef4cd12443de48e23c8d5a36543093ae27c5b2fe33a16ac118f86750` |
| `The-Game/gra/src/ui/buildModeHud.ts` | 62,160 | `4178d428ae9c4b67d44283498a521b00b78493e80dc17000f2502a205fed578d` |

The G32 adapter's four declared build inputs were locally hashed and matched its declarations:

| File | Bytes | SHA-256 |
|---|---:|---|
| `scratch/host-task14-cfbe3ae0-02/index.html` | 21,656,369 | `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` |
| `scratch/host-task14-cfbe3ae0-02/audio-pack-1.js` | 39,803,262 | `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d` |
| `scratch/host-task14-cfbe3ae0-02/audio-pack-2.js` | 39,999,512 | `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0` |
| `scratch/host-task14-cfbe3ae0-02/audio-pack-3.js` | 11,556,324 | `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb` |

## Findings

- `identityFromFrameTree` requires frame and loader IDs, and `continuityVerdict` blocks changed target/frame/loader identities plus observed main-frame `Page.frameNavigated` events with a different nonempty loader ID. A changed loader remains blocked even if the final frame identity returns to baseline.
- The target comparison has a limit: both identity records receive the same `targetId` argument. It does not independently reread target identity. The attached CDP session is created for the uniquely mapped blank page and then retained, so this is a static contract limitation rather than an observed mismatch.
- UI14 selector strings correspond to source-built elements: main menu `Rozpocznij grę` (`mainMenu.ts:425`); `.cta-hero` and `.nb.next` are emitted by `newGameFlow.ts`; `.civ-grid .card:not(.disabled)` matches the player-two grid which explicitly disables player one's civ; `.seat2-dist-opt` buttons contain `Blisko`; the resulting first-turn prompt text is emitted by `buildModeHud.ts:625`. This is static source correspondence only; no browser selector was executed.
- The launcher pins the UI14 driver and G32 adapter bytes before use and validates the G32 four-file build pins. Playwright is still resolved at runtime using `require.resolve('playwright-core')` unless the host supplies `C22_PLAYWRIGHT_MODULE`; offline resolution from this candidate directory returned `MODULE_NOT_FOUND`. Thus host dependency location and runtime remain unqualified.
- `PASS_OFFLINE_CONTRACT` is returned for same mocked IDs and no navigation events. That establishes only that the gate accepts that state; it does not prove the driver reached the intended screen or that Chrome delivered every navigation event. The focused test records this boundary explicitly.

## Offline checks

- `node --check` passed for candidate launcher, UI14 driver, and this EVAL test.
- `node --test scratch/G33-TASK01-OP-TURN-CONTINUITY-01/launcher.test.cjs scratch/G34-TASK01-EVAL-TURN-CONTINUITY-01/continuity-eval.test.cjs`: **10 passed, 0 failed**.
- Added focused checks for loader replacement, main-frame navigation with a returned final identity, subframe navigation, mocked same-state acceptance, and the target-ID comparison boundary.
- No Chrome, WSL, Codex CLI, or host/runtime execution was used.

## Limits / follow-up

This result qualifies only the offline contract and static selector/source correspondence for these pinned bytes. Actual UI14 transition, CDP event coverage, response retention in Chrome, and host Playwright resolution still require the authorized host environment. No claim is made for runtime continuity or P7.

