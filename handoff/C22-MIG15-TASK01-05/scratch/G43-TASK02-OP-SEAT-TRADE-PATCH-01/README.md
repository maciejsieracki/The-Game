# G43 Task02 seat trade patch (offline)

Patch target: frozen Git tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81` (`gra/src`). The pristine `source-*` files are copied from that tree for comparison; `source-main.ts` SHA-256 is `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7`.

`seat-trade.patch` changes only `gra/src/main.ts`, adds `gra/src/game/hotseatTradeGate.ts`, and changes `gra/src/ui/interHumanDiplomacyHud.ts`. It wires the interhuman diplomacy HUD to the existing public diplomacy audience and existing trade basket path. It requires two distinct human seats, a current sender, and a contacted recipient. All proposal creation uses the active sender; counteroffers and edits retain the current author. Human-to-human acceptance revalidates the active responder, pair, basket author, supported action, city ownership, and current/per-turn gold funds before entering the existing synchronous outcome path. Repeated acceptance fails because an accepted entry is removed in that path. Solo and AI routing remain on their prior routes.

Verification performed offline:

- `node hotseatTradeGate.test.cjs` passes RED/GREEN checks against pristine and patched production source. Cases cover both sender directions, stale sender, one-human/solo regression, noncontact, unauthorized recipient, cession action and ownership, and current/per-turn gold funding.
- `git apply --check seat-trade.patch` passes in a dedicated Git fixture populated from the pristine frozen source files.
- No Chrome, host, browser, product tree, user save, commit, map action, or live UI was used. No full application typecheck/build was run.

Scope is an offline proposed source patch only. It is not integrated or UI-qualified. P8 remains HOLD and workflow remains STOP.
