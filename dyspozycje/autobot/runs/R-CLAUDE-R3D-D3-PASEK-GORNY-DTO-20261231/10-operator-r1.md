STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PASEK-GORNY-DTO-20261231 (D3-70)
GOAL: Most podaje stan paska nad mapą (tura, epoka, skarb, żywność, nauka, praca, kultura, wojny) liczony przez silnik jak web (pin 07d2fbd72: gra/src/main.ts ok. 22222, gra/src/ui/hud.ts ok. 91). Tylko dane i komenda; bez UI (D2).

ZMIANY/COMMIT: commit 5f7e70362018ae71f174a843b847d7084bcc8c1e (gałąź claude-wip/d3-pasek-gorny, worktree /tmp/claude-0/s/895838939024/scratchpad/wt-pasek, baza 7b3ae882e3). Allowlista zachowana, gra/ i WERSJE.md nietknięte, bez push/merge/PR.
Pliki:
- rust-port/view-model/src/top_bar.rs (nowy): DTO TopBarDto, 15 nazwanych luk KNOWN_TOP_BAR_GAPS, validate_top_bar
- rust-port/view-model/src/lib.rs (eksporty)
- rust-port/view-model/tests/top_bar_dto.rs (nowy): 7 testów kształtu i walidacji
- rust-port/engine/src/domain/top_bar_view.rs (nowy): reguły odczytu z web buildHudStateRaw
- rust-port/engine/src/domain/mod.rs (moduł)
- rust-port/engine/src/bridge.rs: EngineCommand::GetTopBar (kind "get_top_bar"), pole BridgeResponse.top_bar (topBar), metoda adaptera, gałąź dispatch (read-only, bez StateChanged), 3 testy
- rust-port/engine/tests/bridge_contract.rs: COMMAND_KINDS 40 -> 41 (nowy wpis na końcu, bez przesuwania indeksów)
- src-tauri/frontend-v2/src/controller/topBar.ts (nowy): dekoder decodeTopBarResponse, luki, hasTopBarGap
- src-tauri/frontend-v2/src/controller/topBar.test.mjs (nowy): 10 testów
- src-tauri/frontend-v2/src/controller/bridgeTypes.ts, commands.ts, bridgeTypes.typetest.ts: typ komendy, getTopBar(), TopBarBridgeDto, pole topBar, próbki typetestu

ZAKRES I UCZCIWOŚĆ WYNIKU: DTO niesie pola, które silnik ma w stanie: tura, zloto (tylko fotel ludzki: economy.treasury, id 1; dla innego fotela pole POMINIĘTE z luką zlotoFotelObcy, nigdy zero), ludnosc, osiedla, osiedlaMax (stała 99 z web). Wszystkie pozostałe pola HudState są nazwanymi lukami (tabela K1 niżej), nie zerami. Pełnego paska web (wartości epoki, nauki, pracy, żywności, kultury, religii, armii, mocy, surowców, dyplomacji) silnik nie liczy w tej rundzie; to świadoma luka, nie błąd.

TABELA K1 — pole HudState → linia weba (main.ts, buildHudStateRaw od 22225, pin 07d2fbd72) → źródło w silniku → stan:
| Pole HudState | Linia weba | Źródło w silniku | Stan |
|---|---|---|---|
| tura | 22457 (turn) | PlayableState.turn | JEST (DTO.tura) |
| zloto | 22408 floor(ps.skarbiec) | economy.treasury (fotel ludzki) | JEST dla fotela ludzkiego; fotel obcy: luka zlotoFotelObcy |
| zlotoRate, bogactwo*, bogactwoWplywyBrutto, bogactwoHandel, bogactwoUtrzymanie* | 22409, bogactwo* | brak | LUKA skarbiecPrzyrost |
| ludnosc | 22436 (pop) | cities[owner].population | JEST |
| ludnoscRate, ludnoscAbsLabel | ludnosc* | brak | LUKA ludnoscPrzyrost |
| osiedla, osiedlaMax | 22455-22456 (pc.length; 99) | cities[owner]; stała web | JEST |
| epoka, playerEra | 22458 gameEpochHudLabel(ps.era) | brak era w stanie gracza | LUKA epoka |
| eraGateSummary | tooltip .p-epoch | brak | LUKA epokaBramka |
| epokaPostep, researchProgress, badana, nauka, naukaRate | 22237, 22422 | brak żywej puli nauki i badanej tech. | LUKA nauka |
| praca, pracaRate, pracaPrognoza, pracaUpkeep, pracaAutoUlepszeniaKoszt, pracaCudaKoszt | 22415 | brak | LUKA praca |
| zywnoscLabel, zywnoscMax, zywnoscRate, zywnoscWplywMiast, zywnoscKosztWojska, glodWojska, zywnoscKarencjaZaTur, zywnoscMiastNiedokarmionych | 22400-22420 | brak (getEmpireFoodReserve) | LUKA zywnosc |
| kultura, kulturaRate | 22424 | brak | LUKA kultura |
| religionStock, religionRate, stateReligion | 22305 | brak | LUKA religia |
| rekruci, rekruciLabel, rekrutEkw, kosztJednostki | 22441 | brak | LUKA rekruci |
| armyUnitsOnMap, rekruciRegenPerTurn | chip Armia | brak | LUKA armia |
| power | 22246 | brak | LUKA moc |
| zadowolenie, nacja, civIconId, civKolorHex | medalion | brak | LUKA tozsamoscCywilizacji |
| surowceSummary, surowceAlert, surowceNiedoborLabels, surowceBrutto, surowceNetto, surowceBilans | 22300-22330 | brak (buildEmpireResourceRows) | LUKA surowce |
| handelIncome, handelRouteCount | chip Handel | brak | LUKA handel |
| sojusze, pakty, wojny | 22237 collectDiploChipCounts | brak | LUKA dyplomacjaChipy |
| uchwalaSolAktywna, uchwalaSolSpichlerzIICount | 22300-22330 | brak | LUKA uchwalaSol |
| wplyw | oznaczone @deprecated w hud.ts | — | pominięte bez luki (web: nie renderować) |

Uwagi do tabeli: id fotela w silniku to HUMAN_PLAYER_ID = 1 (web: HUMAN_OWNER_PRIMARY = 0); port używa id silnika tak jak GetDiploList, bez przeliczenia. Dla fotela innego niż ludzki skarbiec nie jest w stanie (economy.treasury dotyczy tylko fotela ludzkiego), więc to luka, a nie zero. Doprecyzowanie (odpowiedź na zarzut Evaluatora r2 nr 2): silnik trzyma skarbce AI w `economy.ai_treasury_by_owner` (`rust-port/engine/src/domain/playable.rs`, pole `PlayableReplaceEconomy`; web `aiSkarbiecByOwner`, `main.ts:10260`). Web HUD czyta `zloto` z `ps.skarbiec` (`main.ts:22408`, `ps = playerStateByHuman.get(ownerId)`), a nie z `aiSkarbiecByOwner`, więc mapy AI nie używa się jako źródła `zloto`; dla fotela obcego pole jest pomijane z luką `zlotoFotelObcy`.

TESTY (wynik dokładny):
- rust-port/view-model: cargo test (pełny) — wszystkie zielone; top_bar_dto 7/7.
- rust-port/engine: cargo test --lib — 281 passed, 0 failed (po zmianach z luk).
- rust-port/engine: cargo test --test bridge_contract — 69 passed, 0 failed (w tym get_top_bar_wire_shape, handle_answers_the_top_bar_read_only, top_bar_of_a_foreign_seat_has_no_treasury).
- cargo +1.100.1 fmt --check (engine, view-model): czysto.
- cargo +1.100.1 clippy --all-targets -- -D warnings (engine, view-model): czysto.
- cargo +1.88.0 check --locked (engine, view-model): czysto (tylko cele domyślne; wariant --all-targets to CI msrv.yml, nie uruchomiony lokalnie).
- Front: node --test src/controller/topBar.test.mjs — 10/10 zielone (po ostatniej zmianie nazw i luk). Wcześniej, przed tłumaczeniem komentarzy, topBar + turnEvents dawały 26/26.
- npm run typecheck:harness, check, harness:i18n, harness:i18n:mutate — zielone.
- MUTACJA (K3): w top_bar.rs wyłączono regułę "osiedla == 0 && ludnosc > 0" (sed na `if false &&`) → czerwień: city_counts_are_checked FAILED (6 passed, 1 failed). Kopia z git przywrócona, `git diff --quiet` potwierdza identyczność z commitem, ponownie 7/7 zielone.
- git diff --check: czysto.
- node tools/i18n/check-new-code-en.mjs --base 7b3ae882e3: 0 trafień blokujących; 11 ostrzeżeń nieblokujących (słowa polskie bez diakrytyków w identyfikatorach i literałach: GAP_ARMIA, GAP_USTAWA_SOL, 'armia', 'moc' itp.).
- node tools/bramki-przed-push.mjs --base 7b3ae882e3: ZIELONE: git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-grupy-testy, view-model-testy, engine-inputs-clippy. CZERWONA: frontend-v2-szybkie — patrz BLOKADY. NIE URUCHOMIONO (długie, tylko z --pelne lub CI): gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, engine-clippy, engine-testy, client-testy, view-model-clippy, client-clippy, renderer-clippy, renderer-testy, src-tauri-clippy; części tylko CI: bridge-contract.yml, frontend-v2.yml, rust-engine.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml. Odpowiedniki clippy i testów silnika/view-model uruchomione ręcznie powyżej.
- Nie uruchamiano natywnej aplikacji Tauri (zgodnie z dispatchem); src-tauri Rust nie był zmieniany.

BLOKADY:
1. [DECISION_REQUIRED] Bramka frontend-v2-szybkie (npm run typecheck) jest CZERWONA już na bazie 7b3ae882e3: src-tauri/frontend-v2/src/main.ts importuje showHintMessage dwa razy (linie 20 i 32; błąd TS2300). Sprawdzone: baza ma 2 wystąpienia importu, historia wprowadza to w ec4d466e2e / ee5f69789d. Plik src-tauri/frontend-v2/src/main.ts NIE jest w allowliście tematu, więc go nie zmieniłem. Potrzebna decyzja: zgoda na usunięcie jednego z dwóch identycznych importów (jednolinijkowa zmiana), albo naprawa na bazie poza tym tematem. Po tym typecheck i pozostałe kroki bramki są zielone.
2. Bramki długie i tylko-CI wymienione wyżej nie były uruchomione lokalnie (ich odpowiedniki ręczne są zielone, poza tym nie sprawdzono gpu3d ani Windows).
3. Pola bez osobnej nazwy luki: tylko wplyw (deprecated), pominięty świadomie.

RUNDY: 1/10 (runda 1, zużyte 1 z 10; brak ponownego obiegu, bo wynik zależy od decyzji o main.ts).
NASTĘPNY KROK: decyzja właściciela/orkiestratora w sprawie linii duplikatu w src-tauri/frontend-v2/src/main.ts (blokada 1); po niej ponowne uruchomienie bramki frontend-v2-szybkie i Evaluator/Final Control dla commita 5f7e70362018ae71f174a843b847d7084bcc8c1e.
DEPLOY/PUSH: NIE WYKONANO
