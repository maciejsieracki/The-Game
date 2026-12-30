# `frontend-v2` desktop run path

The Tauri desktop shell uses this Vite app in development and packages its
production build. Run commands from the repository root unless a command says
otherwise.

## Requirements

- Node.js 22 (the lockfile requires `^20.19.0 || ^22.12.0 || >=24.0.0`; CI uses 22) and npm
- Rust (the CLI's declared `rust-version` is 1.77.2 per crates.io metadata) plus the Tauri v2 system prerequisites for your platform
- Tauri CLI 2.11.5 installed as the Cargo subcommand (`cargo install tauri-cli --version 2.11.5 --locked`).
  It matches the locked crates (`tauri =2.11.5`, `tauri-build =2.6.3`, `tauri-utils 2.9.3` in `src-tauri/Cargo.lock`):
  `tauri-cli 2.11.5` requires `tauri-utils ^2.9.3` and `tauri-bundler ^2.9.4` (crates.io dependency metadata).
  The same version is pinned in `.github/workflows/tauri-windows.yml`. Running the CLI end to end was NOT MEASURED here.

Install frontend dependencies once:

```sh
npm --prefix src-tauri/frontend-v2 ci
```

## Run in development

```sh
npm --prefix src-tauri/frontend-v2 run tauri:dev
```

Equivalent direct CLI command from the repository root:

```sh
cd src-tauri && cargo tauri dev
```

Tauri detects `src-tauri/frontend-v2` as the frontend directory. Its hook
working directory is set explicitly to `frontend-v2`; tauri-cli 2.11.5 changes its own
working directory to `src-tauri` before running hooks (`src/build.rs:158`, `src/dev.rs:148`)
and runs the hook with `current_dir(cwd)` (`src/helpers/mod.rs:83-97`), so the relative `cwd` resolves against `src-tauri`
and the command runs there as `npm run dev` without repeating the directory
prefix. Vite binds to `127.0.0.1:1420`; that address and port are fixed so
Tauri's `devUrl` always matches it.

For frontend-only development without the native shell:

```sh
npm --prefix src-tauri/frontend-v2 run dev
```

## Build the frontend and desktop bundle

Build only the frontend:

```sh
npm --prefix src-tauri/frontend-v2 run build
```

Build the Tauri desktop bundle:

```sh
npm --prefix src-tauri/frontend-v2 run tauri:build
```

Equivalent direct CLI command from the repository root:

```sh
cd src-tauri && cargo tauri build
```

Tauri runs the frontend build first and packages `src-tauri/frontend-v2/dist`.
The Vite `base: './'` setting makes generated asset URLs relative to the
packaged entry page. Generated files in `dist` are build output and should not
be edited by hand.

## Bare `cargo build` (no Tauri CLI)

`cargo build` does NOT run the `beforeDevCommand`/`beforeBuildCommand` hooks (only the Tauri CLI does).
`frontend-v2/dist` is git-ignored and is embedded into the binary at compile time
(`tauri::generate_context!()`), so it must exist before Rust compiles. Order:

```sh
cd src-tauri/frontend-v2 && npm ci   # dependencies from package-lock.json
npx vite build                       # -> src-tauri/frontend-v2/dist
cd .. && cargo build --locked        # Rust build (dist must already exist)
```

Without `dist` the build panics (`tauri-codegen-2.6.3/src/context.rs:182-192`):

```
The `frontendDist` configuration is set to `"frontend-v2/dist"` but this path doesn't exist
```

The hooks do not run `npm ci` (so a shared or symlinked `node_modules` is not touched); install
dependencies once with `npm ci`. `.github/workflows/tauri-windows.yml` installs Node 22 and runs `npm ci` in
`src-tauri/frontend-v2` before `cargo tauri build`.

## Native "New game" harness

`tools/native-harness/` drives one "New game" attempt in a built Tauri binary through
Xvfb + `tauri-driver` + `WebKitWebDriver`: `NATIVE_APP=<binary> npm run harness:native`.
The binary MUST embed the frontend, otherwise a debug build loads `devUrl` 127.0.0.1:1420 ("Could not connect"):
`npx vite build` here, then in `src-tauri`: `cargo build --locked --features tauri/custom-protocol`
(or `cargo tauri build`); binary: `<target>/debug/civ-desktop`.
Requirements, the PASS criterion and known limitations: `tools/native-harness/README.md`.
It is not part of `npm run check` and needs the owner's consent to run against the real app.

## DOM/Chromium harnesses (`tools/dom-harness/`)

`npm run harness:newgame` compares the new-game wizard `src/ui/newGameFlow.ts` with the CURRENT web pin
`86d510c66` (REPIN UI-2-F) via `run-repin-ui2f.mjs` (Chromium + Playwright from `/opt/node-tools`), with no manual
arguments: the web tree is extracted with `git archive 86d510c66 gra/src gra/data` into `<tmp>/civ-newgame-pin-86d510c66`
(cached; override with `--web-dir <dir>` or env `NEWGAME_PIN`), the browser is auto-detected. Extra flags are passed
through (`--no-png`, `--only <scenario>`, `--out <file>`, `--dump-diffs <file>`).

Expected-differences baseline (R-CLAUDE-HARNESS-NEWGAME-B): the run is classified against
`tools/dom-harness/expected-newgame-diffs.json` (`--raw` = old behaviour, raw comparison without baseline). Every difference is a
structured record (scenario, kind LOG/DOM/PIX, part, `id` = SHA-256 of the full web+port content of that single hunk), matched
STRICTLY — no wildcard per scenario, any change of content or a new viewport is a new difference. Categories (see `categories` in
the JSON, each with description and reference): `NOT_IMPLEMENTED_DISABLED` (settings the port shows as `disabled`),
`RUST_START_STEP` was retired by R-CLAUDE-R3D-D2-GEN-STATUS-EKRAN: the port's generation step is the web one and starts the game at once
(no "Utwórz sesję w Rust" step, no button), so no entry of that category is left in the baseline; `PORT_ONLY_FIELD` (`autoBuildEnabled`), `ASYNC_QUERY_DEFAULT` (land fraction default applied after the
async Rust snapshot), `PIX_DERIVED` (PNG differs only where the DOM differs) and `KNOWN_BUG_Q27` (probable port bug: default
`city_states_count`/`civ_types_count` 0 vs 1/2 — listed separately, tracked by task Q27). Exit: 0 = only expected differences
(KNOWN_BUG are printed in their own section and do not fail the run; `--fail-on-known-bug` makes them exit 3), 1 = at least one
UNEXPECTED difference or a stale baseline entry (a listed difference that no longer occurs — delete it), 2 = harness error.
Deleting a baseline entry makes the run fail; fixing a known bug makes its entry stale (remove it). Refreshing the baseline after a
deliberate port change: `npm run harness:newgame -- --raw --dump-diffs <file>`, review each new record, then add it with a category.
`npm run harness:newgame:mutate` runs the mutation test (`mutate-repin-ui2f.mjs`); with the baseline a mutation counts as detected
only when it produces an UNEXPECTED difference (not merely a difference from web).

Screenshot stability (R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC): before every PNG capture (all scenarios, both sides) the harness
calls `forceFullRepaint` (`capture-settle.mjs`): `documentElement.style.display = 'none'`, two animation frames, restore the previous
value (and drop an empty `style` attribute), two animation frames. Scroll positions (elements and window) and focus/selection are
saved before and restored after, so the compared state is unchanged. The DOM is serialized before the repaint. `settleForCapture`
only waits for `document.fonts.ready`.

Cause, as measured in CI (not reproduced locally): the mismatch is in the top bar (bbox x 35–733, y 1–73) of k2-epoka at 1280×720,
4014 px, two stable images (6cf80d2a, 2a25d472) on both sides. Measured effect: on the diag branch `rust-port-wip/claude-d5-newgame-stab-diag`
(SHA 44b0f593a, run 51401537708, 100 tries per arm for k2-epoka), the arm without repaint failed 43/100, the arm with a full repaint
before the capture failed 0/100. That repaint arm did not save and restore scroll or focus and serialized the DOM after the repaint.
The mechanism (Chromium keeps a render result from earlier drawing steps in that area) is a hypothesis consistent with this measurement,
not a confirmed cause. The DOM element that produces the difference is not identified yet; it is to be filled in from the CI artifact
(K4, `newgame-diag/`). The code in this commit (`forceFullRepaint` with state save and restore, all scenarios) has NOT been measured
under failure conditions; it needs a CI measurement on the exact SHA after push by the team (K7).

There are no fixed sleeps and no pixel tolerance; the comparison stays byte-exact
(threshold 0). When an UNEXPECTED PIX difference occurs, the harness writes evidence to `newgame-diag/` (or `--diag-dir <dir>` /
env `NEWGAME_DIAG_DIR`): `<scenario>-<WxH>-web.png`, `-port.png`, `-diff.png` (web dimmed, differing pixels red) and `-diff.json`
(bbox, 64 px cell grid, settle and repaint stats). The CI workflow uploads that directory as an artifact only when the harness step
fails (retention 7 days). `newgame-diag/` is git-ignored. `--cpu-throttle <N>` sets CDP CPU throttling for reproduction experiments
(off by default). Unit tests of the helpers: `node --test tools/dom-harness/capture-settle.test.mjs tools/dom-harness/png-diff-map.test.mjs`.

Chromium detection (`tools/dom-harness/chromium-path.mjs`, used by `run-newgame-current.mjs` and all `run-repin-ui*.mjs`):
`--chromium <path>` > env `CHROMIUM_PATH` > newest `chromium-<rev>/chrome-linux64/chrome` (or `chrome-linux/chrome`) under
`PLAYWRIGHT_BROWSERS_PATH` / `/opt/pw-browsers` > `chromium_headless_shell-<rev>`. The old hard-coded `chromium-1194` path is gone.

`npm run harness:newgame:edb8fb56` (and `:mutate`) is the HISTORICAL jsdom harness against the old pin `edb8fb56`
(`--pin-dir <dir>` required). After REPIN UI-2-F it reports every case as different (1194/1194) — a stale-pin artefact,
not a set of regressions; keep it only to reproduce the P5.7 r2 result.
