# G42 TASK02 defense result

Key: `C22/MIG15/TASK02/G42/DEFENSE/PLAYWRIGHT-ENDPOINT/01`

Status: `DEFENSE_READY_OFFLINE`. This defense addresses the recorded blocker in `scratch/host-8806-a.json`, whose reason was `browser.wsEndpoint is not a function`. The launcher now passes the actual Browser returned by its own `pw.chromium.launch()` directly to the entry. Neither launcher nor entry uses an endpoint method or attaches to shared CDP. The entry validates the owned Browser shape using `contexts()` and retains the no-send boundary.

## Verification

`node --check` succeeded for `entry.cjs` and `launcher.cjs`. `launcher.cjs --offline-check` returned `PASS_OFFLINE`: the real local modules and frozen build pins were checked; an owned Browser strict double with no endpoint method reached the first missing selector (`main-menu-start`) and returned BLOCK with `sendClicked=false`. This is a contract diagnostic on the double, not a live UI observation. Negative checks cover invalid Browser, missing lock marker/disposable ID, preassigned endpoint, and missing/duplicate/hidden/disabled selectors.

No Chrome, WSL, shared browser, or host run was used. The result of the authorized live host UI remains `UNKNOWN`. The host command is documented in `README.md`; it launches its own sandboxed, muted, GPU-enabled Chrome on dynamic loopback, passes the Browser object, then stops before the offer commit/send control.

Frozen input build checks match the same four `host-task14-cfbe3ae0-02` asset pins. The prior BLOCK evidence is preserved at `scratch/host-8806-a.json`.

## Artifact pins

| File | Bytes | SHA-256 |
|---|---:|---|
| `entry.cjs` | 8312 | `8FC0064FAE654D920AB1F9B1D62FBEAC9F1B075D7E7F3681F14C8746641953FE` |
| `launcher.cjs` | 8663 | `ADFB2B92DDCC4231B003BBA01D7EA72C1CE8054E740061422ABAFD00058E7CD7` |
| `offline-check.json` | 1777 | `D46BD576D219B8B06A1D8FD1E21EFD08026D403C218BA4D2DC41247A0A11848D` |
| `README.md` | 2279 | `514823B77759EE9D440C882C520A1D11E608E0698DB3956A4C46BFF33413F653` |
