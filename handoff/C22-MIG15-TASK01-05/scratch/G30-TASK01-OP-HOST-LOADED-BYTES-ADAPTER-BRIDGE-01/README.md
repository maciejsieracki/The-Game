# C22/MIG15/TASK01/G30/OP/HOST-LOADED-BYTES-ADAPTER-BRIDGE/01

## Purpose and boundary

This separate bridge wires the producer's **new live in-memory capture result** to adapter 7884's existing `compareServedBuild` and public handoff functions in one future host process and one attached Chrome/CDP browser session. It does not read prior producer run files, so it does not replay or qualify WIP 7956 or any UNKNOWN result. Producer and adapter source files remain unchanged and are SHA-pinned by the bridge.

Before clicking the public end-turn control, it requires the exact pinned objective, the same loopback URL and target ID from producer through adapter, equal producer/adapter disposable-copy IDs, and exactly four matching file byte counts and SHA-256 values accepted by both producer and adapter. Missing/mismatching files, URL/target/copy changes, or an objective substitution return BLOCK before `turnHandoffAttempted` becomes true. No alternate objective or target is inferred.

The host path reuses one existing Chrome connection; it never launches Chrome and never calls `browser.close()`. It captures the original responses using CDP `Network.getResponseBody`, without refetching, then passes those bytes' metadata in memory into the adapter gate. Only after the gate succeeds can the adapter handoff action proceed.

## Offline checks

```powershell
node --check .\scratch\G30-TASK01-OP-HOST-LOADED-BYTES-ADAPTER-BRIDGE-01\bridge.cjs
node --check .\scratch\G30-TASK01-OP-HOST-LOADED-BYTES-ADAPTER-BRIDGE-01\bridge.test.cjs
node --test .\scratch\G30-TASK01-OP-HOST-LOADED-BYTES-ADAPTER-BRIDGE-01\bridge.test.cjs
node .\scratch\G30-TASK01-OP-HOST-LOADED-BYTES-ADAPTER-BRIDGE-01\bridge.cjs --contract-check
```

These commands use no Chrome. The negative objective-substitution and target-substitution cases verify the pre-handoff stop gate.

## Future host invocation

Only with a separate disposable copy, a fresh `about:blank` page target already present in approved host Chrome, host flock held, and host-provided labels/IDs:

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_BRIDGE_OBJECTIVE = 'LIVE_LOADED_BYTES_THEN_EXISTING_7884_HANDOFF_TO_PUBLIC_INBOX'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
$env:C22_EXPECTED_TARGET_ID = '<exact CDP target id for the fresh blank page>'
$env:C22_PRODUCER_COPY_ID = '<opaque disposable copy id>'
$env:C22_ADAPTER_COPY_ID = '<same opaque disposable copy id>'
$env:C22_GAME_URL = 'http://127.0.0.1:<port>/index.html'
$env:C22_EXPECTED_PREVIOUS_LABEL = '<visible previous seat label>'
$env:C22_EXPECTED_RECIPIENT_LABEL = '<visible recipient label>'
$env:C22_PLAYWRIGHT_MODULE = '<host-installed Playwright Core 1.56.1 module path>'
node .\scratch\G30-TASK01-OP-HOST-LOADED-BYTES-ADAPTER-BRIDGE-01\bridge.cjs --host-run
```

No host invocation was performed for this preparation. A future host result is still required for any runtime claim.
