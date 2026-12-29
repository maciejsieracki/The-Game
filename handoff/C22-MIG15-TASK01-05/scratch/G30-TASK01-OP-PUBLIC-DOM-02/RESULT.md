# C22/MIG15/TASK01/G30/OP/PUBLIC-OFFER-DOM-PROBE/02 RESULT/BLOCK

Result UTC: 2026-12-28T18:51:17Z  
Runtime verdict: **BLOCK / not run**. This subagent has no approved host Chrome CDP endpoint, host flock confirmation, or disposable fixture ID. No browser was started or attached. The generated runner is ready for the host command below.

## Runtime probe prepared

`probe.cjs --host-run` checks exact visible row identity from `.civ-ihd-item[data-id]` and `.sp-event[data-id]`. The ID supplied from the disposable fixture must appear exactly once in both. It records visible `.sp-act-btn[data-sp-act]` legacy buttons only as excluded data and never clicks them. It uses no private API, global observer, or injected data.

## Offline checks

- `node --check scratch/G30-TASK01-OP-PUBLIC-DOM-02/probe.cjs`: PASS.
- `node scratch/G30-TASK01-OP-PUBLIC-DOM-02/probe.cjs --contract-check`: PASS; four cases: unique matching ID, duplicate offer rejection, missing event rejection, and old button cannot replace a missing event. No Chrome launch.
- Pinned v37 build files verified by the offline contract check: `index.html` 21,656,369 bytes, SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26`; `audio-pack-1.js` 39,803,262 bytes, SHA-256 `98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d`; `audio-pack-2.js` 39,999,512 bytes, SHA-256 `9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0`; `audio-pack-3.js` 11,556,324 bytes, SHA-256 `68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb`.

Public selector source anchors were checked in `gra/src/ui/interHumanDiplomacyHud.ts` (14,541 bytes, SHA-256 `f48b6d382c00118ee3d7fc3180ab765627e4b49d297af50878f9b15f1f28d32d`) and `gra/src/ui/sidePanelHud.ts` (69,721 bytes, SHA-256 `7f12489d7c82090ee0f0d792e6c7057305949094102e8e062214ca64f481c93f`). The first renders `.civ-ihd-item[data-id]`; the second renders `.sp-event[data-id]` and `.sp-act-btn[data-sp-act]`.

## Files and SHA-256

| File | Bytes | SHA-256 |
|---|---:|---|
| `probe.cjs` | 7,639 | `fa64840f6b87c19a4de0e9c60f6487b0f1e21d94ed05e3a76cda455b4a29427a` |
| `README.md` | 1,788 | `600265628d369f95a997f3b8e6d75c8348c814fa62e27d63683e660b8b391f23` |
| `package.json` | 227 | `4b56dd9d9ce79946f2f2fee2b9c4d34e67fc4dd3e26b79a9ba3eb4eb945c63c0` |

## Host command

With the shared C22 flock held, existing host Chrome running and disposable fixture open:

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
$env:C22_EXPECTED_OFFER_ID = '<fixture-recorded-id>'
node .\scratch\G30-TASK01-OP-PUBLIC-DOM-02\probe.cjs --host-run
```

Runtime limitations: this probe checks visible DOM identity only; it cannot establish acceptance, persistence, or resolution. A PASS requires an exact fixture ID supplied by the host and one matching visible row in each selector. Runtime remains BLOCK until host execution.
