C22/MIG15/TASK03/G43/OP/EXPIRY-HOST-ENTRY/01

# TASK03 expiry host entry (read-only)

`runner.cjs` uses the pinned TASK03 `turn-snapshot-guard.cjs` reader and checks exact public offer identity against the visible page. It supports the separately named `refusal`, `expiry`, and `war-return` observation paths. This adapter does not click, send, change turns, navigate, mutate the product, or call hidden game functions. `OBSERVED_ONLY` means one public read matched the requested ID; it is not a host pass and does not establish a transition.

## Offline negative checks

From the repository root:

```powershell
node .\scratch\G43-TASK03-OP-EXPIRY-HOST-ENTRY-01\runner.cjs --contract-check
```

This checks the frozen build pins, TASK02 runner/package availability, the exact guarded reader pin, the pinned EVAL report's availability, and negative cases for unavailable reader, missing ID, absent/mismatched ID, and duplicate ID. Synthetic cases never claim host evidence.

## Host entry

Only the approved host may run this with an existing Chrome page and shared flock. The adapter will not start Chrome. The exact offer ID must come from the authentic host fixture; do not infer or invent it.

```powershell
$env:CFBE_HOST_FLOCK_HELD = '1'
$env:CFBE_CDP_ENDPOINT = 'http://127.0.0.1:9222'
node .\scratch\G43-TASK03-OP-EXPIRY-HOST-ENTRY-01\runner.cjs --host-run refusal '<exact-offer-id>'
node .\scratch\G43-TASK03-OP-EXPIRY-HOST-ENTRY-01\runner.cjs --host-run expiry '<exact-offer-id>'
node .\scratch\G43-TASK03-OP-EXPIRY-HOST-ENTRY-01\runner.cjs --host-run war-return '<exact-offer-id>'
```

Each invocation makes a single read through the TASK03 public reader. Missing browser/page, reader result, turn, or exact offer returns BLOCK and attempts to save `runs/<unique>/diagnostic.png` when a page is attached. It writes the JSON receipt under the same run directory. Refusal, expiry, and war-return transitions require separate host observation at the relevant point in the flow; this utility intentionally does not trigger those transitions.

## Pinned inputs

Frozen build: the four `scratch/host-task14-cfbe3ae0-02` files pinned by TASK02. TASK02 runner and package are checked for presence and the package's `playwright-core` 1.56.1 pin. Guard reader is pinned to 4,316 bytes / `ec4c05bb082dbef2817df5c88acb58149aebea6c2103c9fcf3c8299dc85eaba0`; the existing EVAL report is only read and checked for presence. Existing EVAL artifacts are preserved unmodified.
