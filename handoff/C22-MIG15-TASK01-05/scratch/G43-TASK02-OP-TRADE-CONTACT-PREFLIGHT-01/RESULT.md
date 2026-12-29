# RESULT — C22/MIG15/TASK02/G43/OP/TRADE-CONTACT-PREFLIGHT/01

Verdict: `BLOCK — the public UI cannot reliably distinguish all three requested states`. P8 HOLD; workflow STOP.

## Findings

The pinned source exposes the hot-seat trade open gate outcomes internally as `stale-sender`, `bad-seat-pair`, and `not-contacted`, but those are not public UI state fields. `main.ts` shows a generic visible hint only after the trade-open callback is invoked; observing that hint requires an action, which is outside this task. The interhuman HUD renders the trade-open control whenever its callback exists, so its presence does not identify discovery or formal contact.

The audience's `getState` returns `null` when the recipient is not in the current discovered-contact set. A missing audience therefore does not identify a particular undiscovered civilization. When the audience is already visible, the renderer exposes the formal status as visible text (`Stan: BRAK KONTAKTU` or another status), so that state can be observed in that limited context. However, the audience cannot show an undiscovered recipient through this path, and the visible status does not establish a stale active seat. Existing captured host evidence only shows the interhuman HUD, `TURA 1`, and no baskets; it contains no active-seat identity marker or gate outcome.

Consequently, a read-only DOM adapter cannot reliably separate (1) a specific second civilization that is undiscovered, (2) a discovered partner lacking formal diplomatic contact, and (3) a stale/inconsistent active seat across the requested states. No adapter or synthetic condition tests are supplied: inventing visible markers would only test a fabricated fixture, not the pinned candidate's public UI contract. The source and result review itself has no page effect; no browser, host, game, click, basket, offer, or private global was used.

## Input pins

The exact candidate is `scratch/host-13871-b/gra/dist/index.html` (21,659,280 bytes; SHA-256 `914ae4662b9858a8b31fe9da1c567d4bec8c64f586fcf749926603cf627ea89a`). Source review used only the candidate bundle and the pinned source contract: `main.ts`, `ui/interHumanDiplomacyHud.ts`, `ui/diplomacyAudience.ts`, and `game/hotseatTradeGate.ts`. Prior OP/EVAL manifests and results were consulted for the previously verified candidate/source bindings and the no-basket host observation. All files are individually pinned in `manifest.json`.

## Next safe observation

If these distinctions are still needed, a future authorized host observation should be read-only and use an explicitly visible, stable seat/contact indicator already rendered by the product. If none exists for the active seat and undiscovered recipient, the product would need public UI markers added and reviewed before an adapter can classify those states. This task did not perform that observation or propose an interaction.
