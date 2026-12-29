# C22/MIG15/TASK01/G30/OP/HOST-LOADED-BYTES-PRODUCER/01

This separate producer captures the four pinned files from their original CDP `Network` responses on a fresh isolated page. It arms `Network.responseReceived`/`loadingFinished` before the page's first navigation and obtains bytes with `Network.getResponseBody`; it does not issue a second HTTP request. The evidence is bound to the exact expected CDP page target id and one unique Playwright page mapped to `about:blank`.

The host run requires a disposable copy, the host flock, an already-running approved Chrome, and an existing Playwright Core install. It never launches Chrome and never calls `browser.close()`. It only navigates a fresh blank page to the supplied loopback URL. Duplicate responses for a pinned pathname, missing responses, wrong status/provenance, or mismatching bytes/hash block. Output is written beneath this directory's `runs/` folder.

## Host invocation

On the host only, first create a fresh blank page in the disposable copy and note that page's CDP target id. Keep exactly one blank page target available for this producer. Set the following values using host-known nonprivate identifiers:

```powershell
$env:C22_HOST_FLOCK_HELD = '1'
$env:C22_DISPOSABLE_COPY_ID = '<opaque disposable copy id>'
$env:C22_CDP_ENDPOINT = 'http://127.0.0.1:9222'
$env:C22_EXPECTED_TARGET_ID = '<exact CDP target id for the fresh blank page>'
$env:C22_GAME_URL = 'http://127.0.0.1:<port>/index.html'
$env:C22_PLAYWRIGHT_MODULE = '<host module path>'
node .\scratch\G30-TASK01-OP-HOST-LOADED-BYTES-PRODUCER-01\producer.cjs --host-run
```

The CDP observer is armed before the producer calls `page.goto`. `Network.getResponseBody` reads the response body held by Chrome for that request id; it does not refetch the URL. The report lists each name, byte count, SHA-256, status, URL, and request id.

## Offline checks

```powershell
node --check .\scratch\G30-TASK01-OP-HOST-LOADED-BYTES-PRODUCER-01\producer.cjs
node --check .\scratch\G30-TASK01-OP-HOST-LOADED-BYTES-PRODUCER-01\producer.test.cjs
node --test .\scratch\G30-TASK01-OP-HOST-LOADED-BYTES-PRODUCER-01\producer.test.cjs
node .\scratch\G30-TASK01-OP-HOST-LOADED-BYTES-PRODUCER-01\producer.cjs --contract-check
```

Offline tests cover a valid four-file observation, duplicate identical response, byte mismatch, missing response, service worker rejection, target-binding failures, and no-refetch/no-browser-close source conditions. They do not prove host runtime behavior or that a future page serves these bytes.
