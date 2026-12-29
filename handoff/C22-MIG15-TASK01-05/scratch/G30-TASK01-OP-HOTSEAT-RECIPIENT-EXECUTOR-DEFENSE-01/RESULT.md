# C22/MIG15/TASK01/G30/OP/HOTSEAT-RECIPIENT-EXECUTOR/DEFENSE-01 RESULT/BLOCK

- UTC: 2026-12-28 19:48:58 UTC
- Session: `01a2bdf2-2795-72c2-97a2-abf612dbd63a`
- Turn: `01a2be16-9463-76a3-a94c-a341908bbe82`
- Scope: separate defense artifact against independent EVAL 7853 findings.

## Result

Offline defense checks pass, but host runtime and integration remain BLOCK. No Chrome session was attached and no game turn was changed. Predecessor 7769 is recorded as `BLOCK_NO_RUNTIME` and `integrated: false`; there is no real observation available to integrate.

The host adapter now requires unique visible public UI elements and rejects hidden or duplicate overlay/headings; it rechecks the inbox control before clicking. Negative tests cover duplicate/hidden overlays and headings, no seat change, missing control, wrong recipient, and served-byte mismatch. It does not call `browser.close()` on shared Chrome. The host command is documented in [README.md](./README.md).

## Verification

- `node --check adapter.cjs` — PASS
- `node --check adapter.test.cjs` — PASS
- `node --test adapter.test.cjs` — PASS, 11/11
- `node adapter.cjs --contract-check` — PASS, `servedBuildVerified: false`
- `--host-run` — NOT RUN; no Chrome, product, WSL, or replay used.

The offline contract check verifies local build files only. It does not establish which bytes an attached tab serves. The host path is coded to fetch and hash the four pinned files through the attached tab's loopback origin before acting, but that behavior has not been exercised here.

## Host invocation

On the approved host, using a separate disposable copy, with the shared host flock held and Playwright Core 1.56.1 already present:

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
$env:C22_GAME_URL = 'http://127.0.0.1:<port>/index.html'
$env:C22_DISPOSABLE_COPY_ID = '<opaque disposable copy id>'
$env:C22_EXPECTED_PREVIOUS_LABEL = '<visible previous seat label>'
$env:C22_EXPECTED_RECIPIENT_LABEL = '<visible expected recipient label>'
$env:C22_PLAYWRIGHT_MODULE = '<host module path>'
node .\scratch\G30-TASK01-OP-HOTSEAT-RECIPIENT-EXECUTOR-DEFENSE-01\adapter.cjs --host-run
```

## Artifact hashes

| File | Bytes | SHA-256 |
|---|---:|---|
| `adapter.cjs` | 18,889 | `8c7317372f3f5307524bc47851f428c3e90b29a1ca2c4ac6f7a53c9a3c719ba2` |
| `adapter.test.cjs` | 6,094 | `13a3df7cb6e8528a846644e65d195794719ac24dd71a98ce27b7c917ec00ae0c` |
| `package.json` | 237 | `5b7aa52df04105d84c87e2b406cc14d617e1055cac717c30a04dfd3820f91834` |
| `README.md` | 3,239 | `66b34ea80887b16103ab9f5681fbe720a2ee29be29d1500f01e29503d760767b` |

Source checkout and local build pins are listed by the offline contract check; these are not runtime evidence.
