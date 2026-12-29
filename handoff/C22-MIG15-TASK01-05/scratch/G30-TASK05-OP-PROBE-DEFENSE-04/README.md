# C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-04

## Runtime gate

The host callback reads the actual rendered `.civ-cs-drawer[role="dialog"] span#cname` from the exact pinned build. It rejects zero or multiple matching DOM nodes before checking visibility, so even a hidden duplicate is ambiguous. It then requires the sole node to have a layout box intersecting the viewport, no `aria-hidden`, no hidden/display-none/zero-opacity state on itself or any parent, and a visible text value exactly matching the expected city. Only after this gate passes does it read queue rows and leader buttons.

The static contract does not search for `span#cname` in bundle text or infer that missing bundle text means missing DOM. An actual pinned-build browser DOM observation is required to establish that the element exists and is visible. Without that observation the result is BLOCK.

## Offline commands

```powershell
node --check scratch\G30-TASK05-OP-PROBE-DEFENSE-04\probe.cjs
node scratch\G30-TASK05-OP-PROBE-DEFENSE-04\probe.cjs --contract-check
node scratch\G30-TASK05-OP-PROBE-DEFENSE-04\probe.cjs --callback-test
```

`--contract-check` verifies four pinned build files and public queue/leader/city-list tokens. It does not claim that the city title is emitted in the rendered DOM.

`--callback-test` serializes and runs the exact page callback in a fresh VM realm. It exercises missing, foreign, hidden, CSS-hidden, off-viewport, opacity-zero element, opacity-zero parent, visible duplicate, hidden duplicate, and heading-only cases. For every invalid city element, it verifies that queue and leader selectors are not read first. It also retains queue/leader identity and swap safeguards. These checks are callback regression tests, not product runtime evidence.

## Host command

```powershell
node scratch\G30-TASK05-OP-PROBE-DEFENSE-04\probe.cjs --host-run
```

The host command requires the approved existing Chrome CDP endpoint, host lock, pinned build, and these fixture variables populated from the real fixture:

- `C22_CITY_A_CITY_LABEL`, `C22_CITY_A_LEADER_LABEL`, `C22_CITY_A_QUEUE_LABELS_JSON`
- `C22_CITY_B_CITY_LABEL`, `C22_CITY_B_LEADER_LABEL`, `C22_CITY_B_QUEUE_LABELS_JSON`

Each `*_QUEUE_LABELS_JSON` is a JSON array of visible queue labels in order. The command attaches to host Chrome and reads public DOM only; it does not launch Chrome or use game globals. This task did not run Chrome, WSL, Codex subprocesses, or product gameplay. There is no live DOM evidence in this result.
