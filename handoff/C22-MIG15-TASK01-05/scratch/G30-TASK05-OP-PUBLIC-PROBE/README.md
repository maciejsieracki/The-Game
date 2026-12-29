# C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/01

## Scope

This probe reads only rendered public DOM. It does not access application globals, test hooks, hidden game state, or direct state mutation. The host run changes active city only by using the visible `Miasta` control and the public city-list buttons.

The probe checks rendered recruitment queue positions (`.qitem[data-recruit-idx]`) and the selected leader indicator (`[data-erp="gen"][aria-pressed="true"]`). It switches A→B→A and compares the public queue/leader readback. The city labels must identify an existing host-prepared fixture with distinct nonempty recruitment queues and a selected general in each city.

## Static source finding

The pinned build exposes these rendered elements in its HTML: city list items with `role="button"` and city names; recruitment queue rows with `data-recruit-idx`; selected general buttons with `data-erp="gen"`, `data-gen`, and `aria-pressed`. These are visible UI elements. No global observer or injected observer is used.

## Checks

`node probe.cjs --contract-check` verifies all four frozen build pins and confirms that the public DOM tokens used by the probe exist in the exact build. It does not open a browser.

`node probe.cjs --callback-test` serializes and executes the exact `page.evaluate` callback in a fresh Node VM realm with only a minimal DOM. It checks queue positions, the selected general indicator, and heading extraction. This is a callback serialization regression check only; it is not product-runtime evidence.

`node probe.cjs --host-run` requires the shared host lock, approved existing Chrome CDP endpoint, exact four-file build, and the host fixture labels `C22_CITY_A_LABEL` and `C22_CITY_B_LABEL`. It connects to host Chrome, opens the exact frozen build over loopback, and uses the visible city-list UI. It never launches Chrome. If any public control or rendered readback is missing or ambiguous, the run records BLOCK.

Example host variables (values must come from the approved fixture):

```powershell
$env:CFBE_HOST_FLOCK_HELD = '1'
$env:CFBE_CDP_ENDPOINT = 'http://127.0.0.1:9222'
$env:C22_CITY_A_LABEL = '<fixture city A>'
$env:C22_CITY_B_LABEL = '<fixture city B>'
node scratch\G30-TASK05-OP-PUBLIC-PROBE\probe.cjs --host-run
```

## Limitations

The static source check establishes that the selectors exist in the pinned HTML. No approved Chrome/CDP endpoint or fixture labels were available to this run, so no public DOM, active-city transition, queue contents, or selected leader were observed here. Do not treat the VM fixture as game evidence.
