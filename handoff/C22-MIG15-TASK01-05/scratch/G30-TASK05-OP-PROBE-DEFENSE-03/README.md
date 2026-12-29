# C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-03

## Runtime city gate

The host callback reads the rendered city drawer title from `.civ-cs-drawer[role="dialog"] span#cname`. It requires exactly one visible title and checks its text against the expected city before querying queue rows or leader buttons. A missing, hidden, ambiguous, or foreign title blocks before queue/leader measurement.

The current source `The-Game/gra/src/ui/cityPanel.ts` emits `<span id="cname">${cityPanelTitle(city)}</span>` within the city drawer. The check does not use a bundle string search to conclude whether the title exists in runtime DOM. The host callback must inspect the actual rendered DOM.

## Offline commands

```powershell
node --check scratch\G30-TASK05-OP-PROBE-DEFENSE-03\probe.cjs
node scratch\G30-TASK05-OP-PROBE-DEFENSE-03\probe.cjs --contract-check
node scratch\G30-TASK05-OP-PROBE-DEFENSE-03\probe.cjs --callback-test
```

`--contract-check` verifies the four frozen build file pins, public queue/leader/city-list tokens, and current source title shape. It does not open a browser and does not search the bundle for `span#cname`.

`--callback-test` serializes the exact `page.evaluate` function into a fresh VM realm. Its DOM fixture models `div.civ-cs-drawer[role=dialog] > div#hdr > span#cname`. It rejects missing, foreign, hidden, CSS-hidden, and ambiguous title cases, and verifies these failures happen before queue and leader selectors are read. It also retains queue/leader identity, wrong-city, and swapped city/order/leader negatives. These are local callback checks, not product runtime evidence.

## Host command

The host-only command is:

```powershell
node scratch\G30-TASK05-OP-PROBE-DEFENSE-03\probe.cjs --host-run
```

It requires the approved existing Chrome CDP endpoint, host lock, exact pinned build, and these fixture variables populated from the real fixture:

- `C22_CITY_A_CITY_LABEL`, `C22_CITY_A_LEADER_LABEL`, `C22_CITY_A_QUEUE_LABELS_JSON`
- `C22_CITY_B_CITY_LABEL`, `C22_CITY_B_LEADER_LABEL`, `C22_CITY_B_QUEUE_LABELS_JSON`

Each `*_QUEUE_LABELS_JSON` value is a JSON array of exact visible row labels in queue order. It attaches to host Chrome and reads public DOM only; it does not launch Chrome or access game globals. This task did not run the host command. Runtime result is BLOCK/NOT RUN, so no active-city transition or queue/leader measurement is claimed.

## Limits

The static source and VM checks verify code and callback behavior, not a live rendered page. The host callback records BLOCK if the actual page lacks one visible matching city title or if the expected city text differs. It never uses a missing bundle literal as evidence that the DOM title is absent.
