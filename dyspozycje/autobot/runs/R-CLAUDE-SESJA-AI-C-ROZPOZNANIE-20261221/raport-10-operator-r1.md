STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-SESJA-AI-C-ROZPOZNANIE-20261221
GOAL: plan implementacji SESJA-AI-C (AI i miasta-państwa jako gracze w state.players jak web), pomiar UnknownOwner w advance_turn, podział A/B.
ZMIANY/COMMIT: b49a3f644666c9b113b8a910ff1de0bb7fd2efbc (gałąź lokalna wip/op-sesja-ai-c-rozpoznanie-20261221, potomek a5c606524); jedyny plik: dyspozycje/autobot/runs/R-CLAUDE-SESJA-AI-C-ROZPOZNANIE-20261221/10-rozpoznanie.md. Kod testowy usunięty, git status czysty, gra/ nietknięte.
TESTY: tymczasowe testy cargo (nie commitowane). PRZED: po found_first_city advance_turn = Err(WarTurn("war inputs: wlasciciel 2 bez wpisu w players")), tura=1, dla ziaren 11/7/42 (Normalny/Łatwy/Trudny), players=[1]; przed założeniem miasta Ok. PO dopisaniu 34 AI (civ_id realne) do players: 35 graczy, 5×advance_turn Ok, ~15-21 ms/turę (debug), ziarna 11 i 42.
KLUCZOWE USTALENIA: (1) web NIE ma rekordów graczy AI/PM (rejestry map per ownerId: aiOwnerCivMap, ownerDisplayName, isAiOwner) — AI w players to decyzja techniczna portu, nie parytet; (2) canFoundCity z limitami już jest w porcie (state.rs:3066, render_frame.rs:1242-1320), first_city::check_can_found to okrojona kopia; (3) Zwiadowca już działa (Warrior+type_id), bez zmian; (4) migracja sejwu = sync graczy z start_plan.ai_owners przy wczytaniu, bez zmiany PLAYABLE_STATE_VERSION.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; potem A (silnik: players+migracja) i B (DTO nazwy, canFoundCity przez wspólny punkt, front) po integracji MAPGEN-D1-B i KATALOG-PAYLOAD-A. NIE_ZMIERZONO: koszt render/city_view przy 35 graczach, skarbiec AI bez wpisu, wersja release.
DEPLOY/PUSH: NIE WYKONANO
