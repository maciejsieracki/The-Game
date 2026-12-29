# C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-05

## Visibility logic

The callback queries the actual page DOM for `.civ-cs-drawer[role="dialog"] span#cname` and requires exactly one matching node before checking its visibility or reading queue/leader data. It requires a layout box intersecting the viewport and intersects that box with every ancestor scroll/overflow clip. It also checks `aria-hidden`, `display`, `visibility`, and opacity from the element through every ancestor. A title clipped fully by any ancestor, outside the viewport, or hidden by a zero-opacity parent blocks before measurements. Partial visible area passes.

The static contract does not search for a `span#cname` bundle literal. It cannot prove the pinned build emits that element. `--host-run` must inspect the actual rendered DOM on the pinned build; without that observation, pinned-build visibility remains BLOCK.

## Checks

```powershell
node --check scratch\G30-TASK05-OP-PROBE-DEFENSE-05\probe.cjs
node scratch\G30-TASK05-OP-PROBE-DEFENSE-05\probe.cjs --contract-check
node scratch\G30-TASK05-OP-PROBE-DEFENSE-05\probe.cjs --callback-test
```

`--callback-test` is the closure-free VM callback regression set. It preserves city/queue/leader identity negatives. It is not browser layout evidence.

## Executable browser DOM test for the host

```powershell
node scratch\G30-TASK05-OP-PROBE-DEFENSE-05\probe.cjs --visibility-host-test
```

This test attaches to the existing approved host Chrome through CDP and uses the real browser layout engine on isolated DOM fixtures. It does not launch Chrome or access product state. It checks a visible title, a fully hidden parent, an off-viewport title, opacity-zero parent, full overflow clipping, partial clipping, nested scroll partial visibility, nested scrolling into view, and full nested clipping. Every rejected title must block before queue and leader selectors are called. It records a new `visibility-dom-result.json` per run.

The test requires `CFBE_HOST_FLOCK_HELD=1`, `CFBE_CDP_ENDPOINT`, and the host `playwright-core` 1.56.1 package. The default package path is `scratch/G30-host-pw1561/node_modules/playwright-core`; set `CFBE_PLAYWRIGHT_CORE_DIR` only if the approved host package is stored elsewhere. It verifies all four build pins before connecting.

## Pinned-build DOM command

```powershell
node scratch\G30-TASK05-OP-PROBE-DEFENSE-05\probe.cjs --host-run
```

This uses the approved existing host Chrome to serve and inspect the exact pinned build with real A/B fixture values:

- `C22_CITY_A_CITY_LABEL`, `C22_CITY_A_LEADER_LABEL`, `C22_CITY_A_QUEUE_LABELS_JSON`
- `C22_CITY_B_CITY_LABEL`, `C22_CITY_B_LEADER_LABEL`, `C22_CITY_B_QUEUE_LABELS_JSON`

It requires the shared host lock, CDP endpoint, exact four-file build, and the fixture values. This task did not run either host command because Chrome/WSL/product execution was prohibited and the host lock, endpoint, and fixtures were absent. Runtime DOM result remains BLOCK.
