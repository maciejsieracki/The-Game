C22/MIG15/TASK03/G43/OP/TURN-SNAPSHOT-GUARD/01

# Offline turn snapshot guard

This directory contains a separate copy of the full-state public reader and a fail-closed turn guard. The reader scans all visible `Tura N` markers from `document.body.innerText` before creating the reduced public snapshot. It returns `BLOCK` when there is no marker or more than one distinct turn. Repeated copies of the same turn number remain unambiguous and are recorded as `observedTurnMarkers`.

The page reader is self-contained for Playwright function serialization. It only reads visible DOM text and attributes. It does not open a browser, click, wait, navigate, mutate state, or read hidden game state.

## Offline run

From this directory:

```powershell
node .\test-turn-snapshot-guard.cjs
```

The suite includes contradictory turn and missing-turn negative cases, serialization, exact frozen-template contract checks, the T-1/T/T+1 expiry boundary, and war-return classification regression checks. Tests use DOM-shaped fixtures; the frozen source contract is checked against the pinned `diplomacyAudience.ts` copy.

## Later read-only host use

No host or runtime call was made for this task. If a separate authorized host phase needs a public read from an already-open page, the reader function can be passed to `existingPage.evaluate(reader.readPublicState)`. `BLOCK` is an observation failure. `READY` remains public observation only and does not establish backend state or product qualification.
