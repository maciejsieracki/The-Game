# C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-01

## Scope

This probe reads only rendered public DOM. It does not access application globals, test hooks, hidden game state, or direct state mutation. The host run changes active city only by using the visible `Miasta` control and the public city-list buttons.

The probe checks rendered recruitment queue positions (`.qitem[data-recruit-idx]`) and selected leader buttons (`[data-erp="gen"][aria-pressed]`). Every queue row and every leader choice must have a nonempty, unique visible label. `data-recruit-idx` is position only; `data-gen` is retained as public DOM metadata and cannot rescue a missing visible leader label. The active city must be uniquely visible as an exact panel heading.

It switches A→B→A and validates against an explicit host fixture: expected city heading, exact ordered visible queue labels, and selected visible leader label for each city. The queue label sequences for A and B must differ, so swapping expected city/queue data cannot pass by self-comparison.

## Static source finding

The pinned build exposes these rendered elements in its HTML: city list items with `role="button"` and city names; recruitment queue rows with `data-recruit-idx`; selected general buttons with `data-erp="gen"`, `data-gen`, and `aria-pressed`. These are visible UI elements. No global observer or injected observer is used.

## Checks

`node probe.cjs --contract-check` verifies all four frozen build pins and confirms that the public DOM tokens used by the probe exist in the exact build. It does not open a browser.

`node probe.cjs --callback-test` serializes and executes the exact `page.evaluate` callback in a fresh Node VM realm with only a minimal DOM. It checks valid A/B panels and rejects empty queue labels, repeated queue labels, ambiguous or missing leader identities, missing active-city identity, swapped city expectations, swapped queue order, and swapped leader expectations. This is a callback serialization/validator regression check only; it is not product-runtime evidence.

`node probe.cjs --host-run` requires the shared host lock, approved existing Chrome CDP endpoint, exact four-file build, and these host fixture variables, populated from the actual approved fixture:

- `C22_CITY_A_CITY_LABEL`, `C22_CITY_A_LEADER_LABEL`, `C22_CITY_A_QUEUE_LABELS_JSON`
- `C22_CITY_B_CITY_LABEL`, `C22_CITY_B_LEADER_LABEL`, `C22_CITY_B_QUEUE_LABELS_JSON`

The queue variables must be JSON arrays of exact visible row labels in queue order. It connects to host Chrome, opens the exact frozen build over loopback, and uses the visible city-list UI. It never launches Chrome. Missing/ambiguous visible labels, wrong city heading, wrong queue order, or wrong leader identity record BLOCK. A readback that matches a different city expectation is explicitly rejected as a negative swap control.

Example host variables (values must come from the approved fixture):

```powershell
$env:CFBE_HOST_FLOCK_HELD = '1'
$env:CFBE_CDP_ENDPOINT = 'http://127.0.0.1:9222'
$env:C22_CITY_A_CITY_LABEL = '<fixture city A heading>'
$env:C22_CITY_A_LEADER_LABEL = '<visible selected leader in A>'
$env:C22_CITY_A_QUEUE_LABELS_JSON = '["<visible queue item 1>","<visible queue item 2>"]'
$env:C22_CITY_B_CITY_LABEL = '<fixture city B heading>'
$env:C22_CITY_B_LEADER_LABEL = '<visible selected leader in B>'
$env:C22_CITY_B_QUEUE_LABELS_JSON = '["<different visible queue item 1>","<different visible queue item 2>"]'
node scratch\G30-TASK05-OP-PROBE-DEFENSE-01\probe.cjs --host-run
```

## Limitations

The static source check establishes that selectors exist in the pinned HTML. No approved Chrome/CDP endpoint or fixture labels were available to this run, so no public DOM, active-city transition, queue contents, or selected leader were observed here. Do not treat the VM fixtures as game evidence. If actual DOM has no stable public row/leader labels or no exact active-city heading, the host run must BLOCK and record that field.
