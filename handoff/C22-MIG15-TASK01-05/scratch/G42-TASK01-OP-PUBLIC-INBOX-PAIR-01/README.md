# TASK01 public inbox pair observer

Key: `C22/MIG15/TASK01/G42/OP/PUBLIC-INBOX-PAIR/01`.

This child adds a read-only public DOM snapshot and conservative classifier. It reports actual visible `[data-inbox-id]`, `.da-negot[data-negot-id]`, package action bars, text, open-button IDs, and the visible active-player label. It never clicks, dispatches events, invokes a game callback, modifies state, navigates, or opens a browser. It does not create `.sp-event` or any other synthetic linkage row.

## Exact input

Only `scratch/host-task14-cfbe3ae0-02/index.html`, the frozen index pinned at 21,656,369 bytes and SHA-256 `6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26` (event 8907). No event 8906 artifact or report was used. The pinned Playwright package is used only for the optional read-only host attachment; offline checks do not connect to it.

## Offline checks

From the migration root:

```powershell
node --check scratch\G42-TASK01-OP-PUBLIC-INBOX-PAIR-01\observer.cjs
node --check scratch\G42-TASK01-OP-PUBLIC-INBOX-PAIR-01\runner.cjs
node scratch\G42-TASK01-OP-PUBLIC-INBOX-PAIR-01\runner.cjs --contract-check
```

The contract check verifies the frozen file size/hash and source markers, then runs source-shaped snapshot substitutions: distinct IDs, same IDs without a player key, duplicated inbox IDs, missing/ambiguous active player, and a faithful-template-shaped same-ID case. All classify BLOCK. No synthetic event row, callbacks, clicks, or browser are involved.

## Frozen-template findings

- `$Tt(n)` renders `data-inbox-id` and `data-inbox-open` from `pendingInboxOffers` entries (`id`), with visible `civName` and `detail` text.
- `qTt(n)` renders diplomacy `data-negot-id` from `pendingNegotiations` entries (`id`), with its own negotiation content.
- `_Tt(n)` derives the single `da-negot-actionbar--package` from `pendingNegotiations` and exposes only `data-negot-act="accept-package"` / `reject-package`; the bar has no offer ID. It does not take or reference a `pendingInboxOffers` identity.
- The shared `evt(n)` places both row types in the same visual column, but this is co-location, not an identity join. No public row attribute links an inbox ID to a negotiation ID or associates either row with an explicit active-player identifier. A visible “you” player label by itself does not create that linkage.

Thus equal IDs, equal or similar text, a single row, or co-location alone are not sufficient to bind an inbox entry to the negotiation or the global package action. The classifier reports pair ID/content comparisons and public player label while keeping the result BLOCK absent an explicit public player link and offer-specific bar binding.

## Approved-host instruction (not run here)

The host operator must use the existing approved Chrome only through the approved host wrapper, keep the shared host lock, and identify exactly one already-open frozen-build page URL. Do not open/navigate a tab. The block below is the inner PowerShell command the approved wrapper must run; set `CFBE_TARGET_PAGE_URL` to the exact already-open URL:

```powershell
$env:CFBE_HOST_FLOCK_HELD='1'
$env:CFBE_HOST_HEADLESS='1'
$env:CFBE_HOST_SANDBOX='1'
$env:CFBE_HOST_MUTE='1'
$env:CFBE_CDP_ENDPOINT='http://127.0.0.1:9222'
$env:CFBE_TARGET_PAGE_URL='<exact URL of the already-open frozen-build page>'
node scratch\G42-TASK01-OP-PUBLIC-INBOX-PAIR-01\runner.cjs --host-run
```

Do not invoke that command outside the approved host wrapper. The runner attaches over loopback CDP, selects the exact existing page, snapshots public DOM only, disconnects, and writes a timestamped `runs/*/result.json`. If the page is absent, duplicated, stale, or lacks fields, the run is BLOCK. Host page identity is selected by URL and operator setup; this runner does not attest server provenance from DOM content.

Approved-wrapper shape used by prior host tasks (replace the target placeholder with the operator-confirmed already-open page URL):

```powershell
wsl.exe -d Ubuntu --exec flock -n /workspace/scratch/c22-heavy.lock powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "Set-Location -LiteralPath 'C:\Users\Maciej Sieracki\C22-Recovery\migration-C22'; `$env:CFBE_HOST_FLOCK_HELD='1'; `$env:CFBE_HOST_HEADLESS='1'; `$env:CFBE_HOST_SANDBOX='1'; `$env:CFBE_HOST_MUTE='1'; `$env:CFBE_CDP_ENDPOINT='http://127.0.0.1:9222'; `$env:CFBE_TARGET_PAGE_URL='<exact already-open URL>'; & node '.\scratch\G42-TASK01-OP-PUBLIC-INBOX-PAIR-01\runner.cjs' --host-run; exit `$LASTEXITCODE"
```

## Scope and gate

No Chrome/WSL/host/product action was performed in this child. The report is offline/static and fixture-classifier evidence only. Host runtime remains NOT RUN. Product identity/linkage is BLOCK; STOP and P8 HOLD remain in force.
