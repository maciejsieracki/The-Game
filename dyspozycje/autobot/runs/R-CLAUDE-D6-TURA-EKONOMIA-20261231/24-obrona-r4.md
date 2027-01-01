STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-TURA-EKONOMIA-20261231 (pozycja 104 D6), runda 4/10, Obrona
GOAL: odpowiedzieć na zarzuty 1-8 Evaluatora rundy 4 (23-evaluator-r4.md) z dowodem z wytworu; poprawić to, co da się poprawić w tej rundzie bez łagodzenia testów; nie wykonywać pracy, której zakres wskazuje Evaluator na rundę 5.
ZMIANY/COMMIT: w tej rundzie brak zmian kodu i gra/ (zero); brak zmian w rust-port/. Commit obejmuje wyłącznie pliki w runs/R-CLAUDE-D6-TURA-EKONOMIA-20261231/**: 15-evaluator-r2.md, 17-final-control-r2.md, 19-evaluator-r3.md, 21-final-control-r3.md, 23-evaluator-r4.md (dotąd niezacommitowane, zarzut 8) oraz 24-obrona-r4.md. Baza: e35e5afc24d1a6f0e614f6f3f872b48ef8d675e6.
TESTY: nie uruchamiano cargo, clippy, bramek ani testów klienta, bo w tej rundzie nie zmieniono kodu. Sprawdzenia wykonane: `git cat-file -t e35e5afc24ce8e6b4ef09d2b7e4e89e3acdfb8a9` -> "bad object" (zarzut 1); `git cat-file -t 07d2fbd72` -> commit; odczyt linii pinu i portu (poniżej). Pełne bramki z zarzutu 7 zostają do rundy 5.
BLOKADY:
1. Zarzut 5 (9 czerwonych testów) i zarzut 6 (L12) wymagają decyzji właściciela/orkiestratora; nie zmieniano oczekiwań testów.
2. Zarzuty 2 i 3 (K2, K3) zostają otwarte: zakres (generator z kodu pinu, wektory, B2 i C podłączone w fazie Economy, test N tur) nie został wykonany w tej rundzie.
3. Zarzut 7 (pełne bramki) niewykonany: `cargo test` engine ok. 3 h, client ok. 12 min, bramki-przed-push wymagają npm ci w worktree; uruchomienie na kodzie bez zmian nie wnosi nowego dowodu.
4. Trailer commita: 00-dispatch wymaga `Co-Authored-By: Claude Sonnet 5.6`, a atrybucja sesji wskazuje Claude Haiku 5.5. Commit używa Haiku 5.5 zgodnie z atrybucją sesji; do rozstrzygnięcia przez orkiestratora (ta sama rozbieżność jak w rundach 3 i 4).
5. Zlecony identyfikator oceny w dispatchu nie istnieje w repo (zarzut 1); poprawka po stronie orkiestratora w zleceniu.
RUNDY: 4/10 (ta runda: Obrona). Ostatni werdykt Evaluatora: FAIL (23-evaluator-r4.md). Rundy zużyte: 4.
NASTĘPNY KROK: decyzja orkiestratora/człowieka w sprawie zarzutów 5 i 6 (wyjątek K5 z numerem tematu naprawczego albo naprawa); potem runda 5 wg zarzutów 2, 3, 4, 7 (generator i wektory z pinu 07d2fbd72, test N tur, pełne bramki na commicie kandydata).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Zlecony SHA e35e5afc24ce8e6b4ef09d2b7e4e89e3acdfb8a9 nie jest obiektem w repo: `git cat-file -t e35e5afc24ce8e6b4ef09d2b7e4e89e3acdfb8a9` zwraca "fatal: bad object". Tip gałęzi o tym skrócie to e35e5afc24d1a6f0e614f6f3f872b48ef8d675e6 ("D6-104 runda 4: raport Operatora 22-operator-r4.md ..."). Ten SHA podaję jako bazę tej rundy. Poprawka w zleceniu należy do orkiestratora (dispatch leży w gałęzi wip, nie w tym worktree).

2. PRZYJMUJĘ — NIE NAPRAWIONE w tej rundzie. Evaluator sam wskazał runda 5 jako miejsce na generator i wektory. Brak `rust-port/engine/tests/p6_ekonomia_vectors/` i `gen-ekonomia.mjs` potwierdzam (`ls` w worktree). Wzorzec: `rust-port/engine/tests/p6_produkcja_vectors/gen-nauka.mjs`. Świadomie nie tworzę generatora w tej rundzie: wektory mają być generowane z kodu pinu (`advanceCityEconomy`, `gra/src/game/turn-economy.ts`), a generator bez pełnego odczytu kształtu zwrotu `perCity` dałby półprodukt, który wyglądałby jak dowód.

3. PRZYJMUJĘ — NIE NAPRAWIONE w tej rundzie (zakres rundy 5). Potwierdzam stan kodu: `rust-port/engine/src/domain/playable.rs:2944` wywołuje `self.run_city_economy_phase()` w fazie Economy; `playable.rs:4159-4175` robi tylko banking skarbca i zapas miast (`run_session_economy_tick`). Komentarz w `playable.rs:4149-4158` sam mówi, że wzrost ludności, głód (B2) i produkcja (C) nie są zapisywane. Test `p6_ekonomia_session.rs:70-71` jest na jednej turze. Nie dopisuję testu N tur przed podłączeniem B2 i C, bo taki test byłby czerwony bez wartości diagnostycznej.

4. PRZYJMUJĘ — CZĘŚCIOWO UZUPEŁNIONE w tym raporcie (poniżej, sekcja "Tabela K1"). Pełne pokrycie wszystkich pól `GameEconomyContext` wymaga odczytu każdego argumentu wywołania na pinie; w tej rundzie zweryfikowałem tylko te, które są widoczne w `main.ts:38356-38362`. Reszta jest oznaczona jako nieustalona, bez wymyślonych linii.

5. DO DECYZJI CZŁOWIEKA. Zarzut dotyczy wyboru między naprawą a wyjątkiem, a dispatch (K5) zakazuje łagodzenia oczekiwań. Potwierdzam pomiar Evaluatora i FC r3 (21-final-control-r3.md: suite_g08 396/4, suite_g11 599/5). Nie zmieniam oczekiwań testów. Wyjątek musiałby mieć numer tematu naprawczego, którego jeszcze nie ma. Do decyzji orkiestratora/człowieka.

6. DO DECYZJI CZŁOWIEKA. Potwierdzam fakt z webu: `git show 07d2fbd72:gra/src/main.ts` linia 38958: `let aiSkarb = (aiSkarbiecByOwner.get(oid) ?? 0) + aiEcon.pieniadz;` (brak wpisu traktowany jako 0 i bankowany). Potwierdzam port: `playable.rs:4167` pomija właściciela bez wpisu w `ai_treasury_by_owner` (komentarz `playable.rs:4149-4158` nazywa to luką L12). Dispatch mówi, że web rozstrzyga, więc sama reguła banku ma być jak web. Konflikt dotyczy tego, czy oczekiwania `p6_kapitulacja` (właściciel 101) i `r3d_sejw_stan_3d` są pochodzeniem z webu czy z portu. Ich sprawdzenie wymaga osobnej analizy i decyzji o wyjątku, więc nie zmieniam kodu w tej rundzie.

7. PRZYJMUJĘ — NIE WYKONANO w tej rundzie. Pełne bramki (cargo test engine, rust-port/client, clippy --all-targets -D warnings, `node tools/bramki-przed-push.mjs --base bad21376af`) nie zostały uruchomione. Powód: brak zmian kodu od rundy 3, a koszt ok. 3 h engine plus npm ci w frontendzie. Wynik zostaje do podania w rundzie 5 na commicie kandydata.

8. PRZYJMUJĘ — NAPRAWIONE w tym commicie. Pliki 15-evaluator-r2.md, 17-final-control-r2.md, 19-evaluator-r3.md, 21-final-control-r3.md i 23-evaluator-r4.md są w allowliście (runs/**) i zostają dodane do commita konkretnymi ścieżkami (bez `git add -A`). Dowód: `git status --short` przed commitem pokazuje je jako `??`; po commicie zostaną śledzone.

## Tabela K1 (zarzut 4): pola GameEconomyContext -> źródło w webie

Port: `rust-port/engine/src/domain/turn_economy_wire.rs:180` (struct `GameEconomyContext`). Web: `gra/src/main.ts` na pinie 07d2fbd72, wywołanie `advanceCityEconomy` w linii 38356 (argumenty w liniach 38356-38362, odczytane).

| pole portu | źródło w webie | status |
|---|---|---|
| difficulty | `_menuDifficulty` (38357) | zweryfikowane |
| player_era | `player.era` (38359) | zweryfikowane |
| player_zbadane | `player.zbadane` (38359) | zweryfikowane |
| econ_params | `data.econParams` (komentarz w porcie) | zweryfikowane tylko przez komentarz portu |
| terrain | nieustalone w tej rundzie | do uzupełnienia |
| matrix | nieustalone w tej rundzie | do uzupełnienia |
| buildings | nieustalone w tej rundzie | do uzupełnienia |
| unit_rows | nieustalone w tej rundzie | do uzupełnienia |
| society_params | nieustalone w tej rundzie | do uzupełnienia |
| wonders | nieustalone w tej rundzie | do uzupełnienia |
| built_by_city | `cityBuilt` (38357) | zweryfikowane (nazwa; typ do sprawdzenia) |
| owner_civ_by_owner_id | `ownerCivMap` (38359) | zweryfikowane |
| order_mult_by_city | `orderMultMap` (38359) | zweryfikowane |
| owner_default_podzial_handlu_by_owner | nieustalone w tej rundzie | do uzupełnienia |
| owner_default_podzial_pracy_by_owner | nieustalone w tej rundzie | do uzupełnienia |
| trade_routes | `tradeRoutes` po `recomputeTradeRoutesNow` (komentarz portu) | nieustalone linią |
| placed_wonders | nieustalone w tej rundzie | do uzupełnienia |
| pending_manual_work_tax_by_owner | nieustalone w tej rundzie | do uzupełnienia |
| capital_city_id_by_owner | nieustalone w tej rundzie | do uzupełnienia |
| human_owner_ids | nieustalone w tej rundzie | do uzupełnienia |
| econ_units | `econUnits` (38357) | zweryfikowane |
| owner_era | `empireEpochForOwner` (38360) | zweryfikowane |
| owner_tech | `unlockedTechSetForOwner` (38360) | zweryfikowane |
| native_zloto_access | komentarz portu: `main.ts:5180-5184` | nieustalone w tej rundzie |
| empire_active_labels | nieustalone w tej rundzie | do uzupełnienia |

Argumenty wywołania `advanceCityEconomy` widoczne w 38356-38362, których port nie ma jako osobnego pola (do decyzji przy K1): `growthMultMap`, `ownerCivMap` (zweryfikowane powyżej), `player.wzrostLudnosciPace` (zob. B2), `tradeRouteBuildingBonusByCity`, `tradeIncomeByCity`, `cityRelig`.

## Tabela kolejności faz (zarzut 4, web -> port)

| krok | web (pin 07d2fbd72) | port | status |
|---|---|---|---|
| początek tury web | `runWorldEndTurn` `main.ts:38130` | `advance_turn` `playable.rs` (faza Economy przy wpisie) | zweryfikowane nazwą |
| ekonomia miast (advanceCityEconomy) | `main.ts:38356` | `run_city_economy_phase` `playable.rs:2944`, `:4159` | zweryfikowane; tylko banking skarbca i zapas (B1) |
| bankowanie AI | `main.ts:38958` | `playable.rs:4167` (pomija brak wpisu, L12) | zweryfikowane; do decyzji (zarzut 6) |
| wycinki | `main.ts:38710` (wg komentarza portu) | `tick_hex_clearing` `playable.rs` po B1 | komentarz portu |
| produkcja miast (advanceProduction) | `main.ts:39765` | niepodłączone (C) | zweryfikowane linią web; port brak |
| produkcja AI w pętli | `main.ts:22200` (advanceProduction, osobna ścieżka) | niepodłączone | zweryfikowane linią web |

## Uwaga do przyszłej rundy

Zarzut 4 zostaje częściowo otwarty: tabela ma pola nieustalone i brak pełnej kolejności faz z liniami dla B2. Uzupełnienie wymaga odczytu argumentów i kroków na pinie; zrobię to razem z generatorem K2, bo ta sama lista kroków tury jest potrzebna do wektorów.
