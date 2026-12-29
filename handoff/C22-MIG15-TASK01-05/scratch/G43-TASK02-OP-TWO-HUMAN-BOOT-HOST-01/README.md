# C22/MIG15/TASK02/G43/OP/TWO-HUMAN-BOOT-HOST/01

## Scope and evidence boundary

This is an offline operator package for the authorized host transport 8892. It builds a separate loopback-only browser session from the frozen build and automates the public UI from the initial menu through a two-person hot-seat setup (Grecy, then Rzymianie) to the first visible map screen. This worker did not launch a browser, contact a host, or touch a product.

The runner captures a separate initial-screen readiness check, a seat 1 selection screenshot, a seat 2 screenshot showing the first civilization disabled and Rzymianie selected, and a first-map-screen screenshot. Its JSON report records visible labels, selected-seat evidence, first map canvas dimensions and the visible turn control. On BLOCK it captures a PNG, visible labels, current URL, console errors, and the first unavailable or ambiguous control.

The script does not click the map canvas, end-turn button, or any send/commit action. It records those negative checks in its result. The host-run creates its own disposable Chrome process and serves only the four pinned assets over a dynamic `127.0.0.1` port; it rejects an externally provided CDP endpoint and aborts requests outside that origin.

## Frozen source and previous input

- Frozen source is tree `cfbe3ae0` in `The-Game`; Git identifies it as a tree object, not a commit. Its `gra/src` subtree is `fa48f4cad9ee345819df5bf6f790a10f09df7502`.
- The wizard selectors are derived from `gra/src/ui/newGameFlow.ts` in that tree: `.cta-hero`, `.nb.next`, `.civ-grid > .card > .cn`, `.seat2-toggle-btn`, `.seat2-dist-opt`, and the `Rozpocznij grę` action. The start selector is matched against visible button labels with accent and mojibake normalization.
- First-map-screen selectors are derived from `gra/src/ui/hud.ts` in the same tree: `button.end[data-act="end"]`; the map screen is also required to expose a visible canvas after the wizard is hidden.
- The exact previous input `scratch/host-ready42-a/result.json` BLOCKed on a selector requiring exactly one `.civ-newgame .civ-grid .card:not(.disabled)` although eight cards were visible. This runner resolves a single named card (`Grecy` or `Rzymianie`) within the visible civilization grid and refuses duplicates or disabled cards.
- The prior transport artifact `scratch/host-8892-a.json` shows isolated local Chrome on the 8892 host run and BLOCKs at the menu start because its mojibake string selector matched zero controls. This runner uses an independent normalized-label start check before any wizard navigation. It does not replay the older `CIV-CHOICE` artifact as a separate test; civilization choices are part of this single startup-to-map flow.
- Build directory defaults to `scratch/host-task14-cfbe3ae0-02`. `entry.cjs` and `launcher.cjs` verify the exact four file sizes and SHA-256 values before a host run.

## Offline checks

Run from this directory:

```powershell
node flow.test.cjs
node launcher.cjs --offline-check
```

These commands verify the four build pins and exercise the start readiness check, missing/duplicate/hidden/disabled control refusal, and map/end-turn action guards. They do not bind a socket, use transport 8892, launch Chrome, or contact the product.

## Authorized host invocation

The host may invoke this only through existing transport 8892, inside its already-held flock and against a new disposable copy of the exact pinned build. It must set:

- `C22_HOST_FLOCK_HELD=1` after acquiring its flock;
- `C22_DISPOSABLE_COPY_ID` to the actual new disposable copy ID;
- `C22_PLAYWRIGHT_MODULE` to an absolute path for the host's `playwright-core` module;
- optionally `C22_BUILD_DIR` if the pinned build is at a different path.

Do not set `C22_CDP_ENDPOINT`. Then run:

```powershell
node launcher.cjs --host-run
```

`--host-run` is host-only and has not been run by this worker. A local `PASS_OFFLINE_NEGATIVE_TESTS` result establishes test and pin behavior only; it is not evidence that the game UI started or that the first map appeared.

STOP workflow and P8 HOLD remain in force.
