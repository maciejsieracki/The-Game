# Hotseat public trade route trace

Key: `C22/MIG15/TASK02/G43/OP/HOTSEAT-TRADE-ROUTE/01`

## Result

`BLOCK — no safe, bidirectional two-human route is wired from the hotseat HUD.` A separate public diplomacy-audience route opens a basket for a contacted `ownerId`, but it is not launched by the interhuman HUD and its proposal payload builder is hardcoded to proposer owner 0. Therefore it is only directionally valid for active owner 0; when the other seat is active, it cannot establish the correct payer/recipient pair. This is a source-only result. No adapter was written because the route cannot be proven owner-correct for both hotseat seats. No Chrome/host path was approved; no live claim is made. Workflow STOP; P8 HOLD.

## Frozen source and evidence

All four copied source files below are byte copies of Git blobs at frozen tree `cfbe3ae0d762634ad423cfb641ab46e4d3675f81`; raw `main.ts` SHA-256 independently matches `7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7`.

- `interHumanDiplomacyHud.ts:26-45` defines exactly four proposal kinds (peace, alliance, pact, audience) and fields for reason/alliance kind/turns/motive. `:215-218` renders `.ihd-new-type` and `.ihd-new-fields`; `:264-271` reads those fields and calls `onPropose`. There is no gold, basket, city, or resource form in this module.
- `main.ts:24954-24988` opens this HUD only in hotseat, binds the other owner as `nextHumanSeat(humanSeats)`, and its `onPropose` callback builds a command and calls `proposeToHuman`. `main.ts:24900-24920` maps the four kinds to four command types; none carries basket payload. `main.ts:24811-24826` stores that command in the interhuman inbox. The exact missing HUD/data seam is `interHumanDiplomacyHud.ts` kind/fields/render contract plus `main.ts` `interHumanCmdFromFields` and the `openInterHumanDiplomacyHud().onPropose` path.
- A separate public basket route exists in `diplomacyAudience.ts:2655-2670`: `.da-quickdeal` looks up audience action `id === '14'`, gets `cfg.getNegotiationContext('14')`, and calls `openQuickDealBasket`. The normal action handler at `:2590-2610` opens `showTradeBasketModal` for actions accepted by `actionUsesTradeBasket`. The audience is not launched from `openInterHumanDiplomacyHud`.
- Contact determines whether that generic audience path can target an owner: `main.ts:30260-30276` returns null unless the selected `ownerId` is in the active seat's `getDiplomaticContacts()` set. The diplomacy list iterates those contacts and excludes only the active `ME()` (`main.ts:9410-9438`); a different human may be listed if contacted. Thus action 14 can be reachable for a contacted second human, but the audience route is not unconditional and does not use `nextHumanSeat`.
- The generic basket's `getNegotiationContext` is built around the active `ME()` and selected `ownerId`; it supplies `playerSkarbiec` from the active player's treasury (`main.ts:30523`). However `buildProposalFromPayload` at `main.ts:29856-29921` hardcodes `proposerOwnerId: 0` (`:29919`). `handleNegotiatedProposal` uses that builder (`:29962+`). For active owner 0 and a contacted second human, the generic audience route may form a correctly directed proposal; for active seat 2 the proposal builder cannot represent the correct active payer/recipient pair.
- Trade basket UI has separate action gates: action 14 opens `trade` mode for gold and trade; city cession is allowed only on the give side for peace/wasalization (`diplomacyTradeBasket.ts:1550-1558`, action 10/12). The public cession controls are not available in the interhuman HUD.
- Hotseat peace also has its own restrictions: `humanPeaceRejectReason` (`main.ts:24799-24809`) requires an active war and the minimum full turns. No basket route should bypass that gate.

## Needed product change

Add a deliberate two-human proposal-basket route at `openInterHumanDiplomacyHud` / `showInterHumanDiplomacyHud` and its data boundary, and generalize `buildProposalFromPayload` to accept proposer owner ID. The route must expose explicit transfer direction and owner IDs, expose permissible give/receive entries (gold and trade under action 14; city cession only on the give side under peace/wasalization action 10/12), validate the active payer's owner-specific balance and contact/seat constraints, and preserve the complete basket payload through proposal inbox, counter, and accept resolution. Until those owner paths are implemented and qualified, no existing-page adapter can safely support both hotseat seats. A browser operator may be able to reach action 14/10 through the generic audience for a contacted second human, but that is not a proven hotseat path for active seat 2.

## Scope and provenance

Prerequisite package/result pins were supplied by the coordinator as seq9922–9926, with RESULT/FINAL/native complete seq9927–9929. This package is independent source evidence only and does not import or extend UI qualification. No host/browser, send, commit, map/turn change, private state, or product edits were performed.
