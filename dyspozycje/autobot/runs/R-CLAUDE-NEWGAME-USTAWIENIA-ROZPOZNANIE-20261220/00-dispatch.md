# Dispatch — R-CLAUDE-NEWGAME-USTAWIENIA-ROZPOZNANIE-20261220 · rozpoznanie TYLKO DO ODCZYTU (jednoczęściowe)
Polecenie właściciela 2026-12-20: czwarty temat równolegle, przez Workflow.
Kontekst: natywna próba „Nowa gra” (dowody `dyspozycje/autobot/runs/R-CLAUDE-CIV3-NOWA-GRA-20261220/attempt2-po-civ1/page.txt`) — Rust zwraca 15 ustawień kreatora jako NOT_IMPLEMENTED: rivals, difficulty, speed, worldType, typSwiata, mapQuality, renderQuality, mapDetailQuality, civTypesCount, cityStatesCount, worldDensity, landFractionPercent, advanced, selectedAiCivIds, villageRewardsEnabled. Zasady 9/11: parytet 1:1 z webem (pin 07d2fbd72, `gra/src/**`, tylko `git show`/`git grep`); pytamy właściciela tylko o odstępstwa lub zakres nierozstrzygnięty przez web.
Równolegle trwają: MAPGEN-A (podłączenie `generate_map` w `PlayableState::new`, wymiary/typ świata — `rust-port/engine/src/domain/playable.rs`), porządki A/B (frontend-v2 build/kontrakt/manifest). Ten temat NIC nie zmienia.
Modele: rozpoznanie = SONNET (Operator), weryfikacja = Evaluator/FC SONNET.
BAZA: rust-port/parity-v2 = c1038bf29.
GOAL: dla każdego z 15 ustawień — jak web je stosuje (plik:linia na pinie, efekt na stan gry), gdzie i dlaczego Rust zwraca NOT_IMPLEMENTED (plik:linia w `rust-port/engine/src/**`, kontrakt CreateSession w bridge.rs), co z logiki web jest już przeniesione do Rust (moduły/funkcje), oraz podział na tematy implementacyjne A/B z allowlistami, zależnościami i kolejnością (w tym, które pokrywa MAPGEN-A: worldType/typSwiata/landFractionPercent/worldDensity/mapQuality?).
Zakres:
1. Źródło NOT_IMPLEMENTED w Rust (grep `NOT_IMPLEMENTED`, `not_implemented`, CreateSession/StartParams) i co trafia do frontu.
2. Web: przepływ kreatora → start gry (main.ts, newGameFlow, startParams, mapGen, AI, difficulty/speed) — dla każdego ustawienia efekt w grze; oznacz ustawienia czysto prezentacyjne (renderQuality? mapDetailQuality?), które w natywnym porcie mogą nie dotyczyć silnika — to potencjalne pytania ABC (odstępstwo), opisz dokładnie.
3. Rust: co już istnieje (np. AI rywali, poziomy trudności, tempo, miasta-państwa, wioski) i luki.
4. Plan tematów (tabela): ID propozycji, ustawienia, pliki, zależność od MAPGEN-A, szacunek ryzyka, testy-bramki (cargo test -p civ-engine …), model (SONNET; Opus tylko dla rust-port/renderer).
5. Lista pytań ABC do właściciela (jeśli są) — przedmiot, opcje z zaletami/wadami, rekomendacja.
Zakaz: commitów w kodzie, push, zmian w `gra/`. Operator NIE commituje kodu — jedyny wynik to raport (commit w worktree tylko pliku raportu `dyspozycje/autobot/runs/R-CLAUDE-NEWGAME-USTAWIENIA-ROZPOZNANIE-20261220/10-rozpoznanie.md`, żeby Evaluator/FC mieli SHA).
Evaluator/FC: weryfikują losowo ≥5 ustawień (plik:linia web i Rust) i kompletność planu.
