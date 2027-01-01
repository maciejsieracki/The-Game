STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-TURA-EKONOMIA-20261231 (pozycja 104 D6), runda 2/10 raportu FC
GOAL: ocena stanu ca4d3ab1eb333a77476bdadce2012b25fc4773a3 (claude-wip/d6-tura-ekonomia) wobec kryteriów końca K1-K6, zarzutów 1-6 i allowlisty; bez poprawek kodu, bez commitów.
ZMIANY/COMMIT: brak zmian przez FC. Zakres bad21376af..ca4d3ab1eb (merge-base = bad21376af, zgodny z bazą dispatchu): 19 plików. Poza allowlistą dispatchu: brak. Dotknięte istniejące testy wymagające K5: rust-port/engine/tests/p6_r7k7c.rs, p6_ulepszenia_budowa_r2.rs, p6_unit_replace_l3_state.rs (zmiana oczekiwań bez linii webu). gra/ nietknięte (git diff --stat -- gra/ puste). Worktree FC: /tmp/claude-0/s/681008379446/scratchpad/fc-6-TURA-EKONOMIA-20261231-r2 (usunięty na końcu).

TESTY (pomiar FC na ca4d3ab1eb):
- cargo +1.100.1 fmt --check (rust-port/engine): exit 0.
- python3 rust-port/engine/tests/suites/generate.py --check: "OK: grupy i Cargo.toml zgodne z generatorem".
- git diff --check bad21376af..ca4d3ab1eb: exit 0, brak wyjścia (zarzut 6 nie odtwarza się).
- cargo +1.100.1 test --locked --test suite_g05: 388 passed, 0 failed (zawiera p6_ekonomia_session.rs).
- cargo +1.100.1 test --locked --test suite_g11: 604 passed, 0 failed (zawiera p6_unit_replace_l3_state.rs).
- cargo +1.100.1 test --locked --test suite_g12: exit 0.
- cargo +1.100.1 test --locked --test suite_g06: exit 0.
- cargo +1.100.1 test --locked --test suite_g08 (zawiera p6_r7k7c.rs, p6_ulepszenia_budowa_r2.rs): 397 passed, 3 FAILED, 2 ignored. Trzy porażki w p6_produkcja_nauka (live_state_matches_the_oracle_inputs; advance_turn_adds_the_web_science_to_the_human_pool_and_the_ai_pools, AI owner 23: 9 zamiast 8; city_science_equals_the_web_for_every_city_and_owner, owner 19: {25: 4} zamiast {25: 2}).
- To samo polecenie na bazie bad21376af (worktree fc-6-base-r2, --test suite_g08 p6_produkcja_nauka): te same 3 porażki. Wniosek: porażki są PRZED zmianami tematu, nie regresja D6-104; ale suite_g08 nie jest zielona na bazie i nie ma w raporcie ich udokumentowania jako znanych.
- NIE URUCHOMIONO przez FC (brak czasu/zakresu, do wykonania przez Operatora): pozostałe suity (suite_g01-g04, g07, g09, g10), pozostałe cele testowe, cargo test --locked w rust-port/client, clippy --all-targets -D warnings, node tools/bramki-przed-push.mjs --base bad21376af (w tym krok i18n-kod-en), generator K2.

BLOKADY:
- K2: brak tests/p6_ekonomia_vectors/ i brak generatora gen .mjs (ls tests | grep p6_ekonomia_vectors: 0 wyników; brak bloku w Cargo.toml).
- K5: zmiana oczekiwań bez linii webu w trzech istniejących testach (patrz pkt 7 niżej).
- Bramki etapu z dispatchu (zarzut 1) niewykonane w całości.

RUNDY: 2/10 (raport FC dla rundy 2 zgłoszonej przez Operatora/Obronę)
NASTĘPNY KROK: runda 3 Operatora (sonnet/medium wg dispatchu, rundy 6-10) — patrz ustalenia 1-8; po naprawie nowy FC z tym samym ID.
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów końca K1-K6 (pomiar na ca4d3ab1eb)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 Tabela web -> port z liniami webu i kolejnością faz | Tabela jest w raporcie, którego FC nie czyta (katalog raportów poza zakresem oceny). Z kodu zmierzono tylko linie cytowane w komentarzach: main.ts:38356 (advanceCityEconomy), main.ts:38897-38905, main.ts:38958-38978, main.ts:38710 (wycinki). Pełnej tabeli nie da się zweryfikować z repo bez raportu. | NIEMIERZALNE w tej rundzie (brak dostępu do treści tabeli przez zakaz czytania katalogu raportów); do dołączenia do paczki wraz z K6 |
| K2 Wektory z generatora .mjs (tests/p6_ekonomia_vectors/, bez ręcznej edycji) | ls rust-port/engine/tests | grep p6_ekonomia_vectors -> 0; brak gen-*.mjs dla ekonomii tury; Cargo.toml bez zmian | NIESPEŁNIONE |
| K3 Test przez advance_turn na nowej grze: ludność, skarbiec, kolejka budowy jak w wektorach | advance_turn_banks_the_city_economy_into_the_human_treasury (p6_ekonomia_session.rs) sprawdza skarbiec i stock miasta po JEDNEJ turze; oczekiwania liczone tym samym run_session_economy_tick (nie wektory). Brak ludności (B2) i brak kolejki budowy/produkcji (etap C). Test zielony w suite_g05. | NIESPEŁNIONE |
| K4 Sejw i dalsza tura dają ten sam stan co bez zapisu | saved_and_restored_session_takes_the_same_next_turn (p6_ekonomia_session.rs): zielony w suite_g05; zakres: jedna tura na nowej grze, nie tura w trakcie rozgrywki | SPEŁNIONE W WĄSKIM ZAKRESIE (do rozszerzenia) |
| K5 Istniejące testy zielone bez łagodzenia; zmiana oczekiwań tylko z linią webu | g05, g06, g11, g12 zielone; suite_g08 ma 3 porażki identyczne jak na bazie (pre-existing). Zmienione oczekiwania bez linii webu: p6_r7k7c.rs (56.0 -> 56.0+i1 itd.), p6_ulepszenia_budowa_r2.rs (economy_wood_credit dodany do oczekiwań), p6_unit_replace_l3_state.rs (asercje z run_session_economy_tick i usunięcie kluczy cityStock/treasury przed porównaniem). Komentarze same piszą "wiring check, not a pin vector". Pozostałe suity nie uruchomione. | NIESPEŁNIONE |
| K6 Lista luk wobec webu z plikiem i linią | Lista (L1-L11/L12) jest w raporcie, którego FC nie czyta. Z kodu: komentarze w turn_economy_loop.rs (run_session_economy_tick) i playable.rs (run_city_economy_phase) wymieniają luki, ale numeracja jest niespójna: L1-L11 w loop, L12 w playable.rs. | NIEMIERZALNE w tej rundzie (lista w raporcie); numeracja do ujednolicenia |

## Ustalenia FC (weryfikacja zarzutów punkt po punkcie)

Zarzut 1 (bramki niewykonane): POTWIERDZONY w części. FC zmierzył fmt, generate --check, diff --check, suity g05/g06/g11/g12 oraz g08. Niewykonane: pełny cargo test --locked --no-fail-fast, rust-port/client, clippy --all-targets -D warnings, bramki-przed-push --base bad21376af. Dodatkowo suite_g08 jest czerwona (3 testy p6_produkcja_nauka) także na bazie — Operator musi to jawnie zadokumentować jako pre-existing z dowodem (wynik na bad21376af) albo naprawić poza zakresem tematu zgodnie z allowlistą. Werdykt: NAPRAW.

Zarzut 2 (zakres poniżej planu, tylko A): TEZA FAŁSZYWA co do stanu kodu. playable.rs NIE jest nietknięty: run_city_economy_phase (playable.rs ok. 4147) i jego wywołanie w fazie Economy (playable.rs ok. 2941) realizują etap B1 (bankowanie skarbców i zapis city_stock). Prawdziwa luka: etap B z dispatchu (run_economy_tick_for_game(_with_food), żywność, wzrost ludności) jest tylko częściowo zrobiony (B2 w rejestrze luk), etap C nie jest zaczęty, K3 niespełnione (brak ludności, kolejki), K2 niezrobione. Werdykt: NAPRAW (poprawić opis zakresu w raporcie na B1 + B2 pending; domknąć B2 lub jawnie wpisać do następnej rundy z listą braków).

Zarzut 3 (zakazane pytanie floor/round): POTWIERDZONY MERYTORYCZNIE. Web rozstrzyga zaokrąglanie populacji na pinie 07d2fbd72:
- gra/src/game/economy.ts:1144: nowyMagazynZywnosci = magazynZywnosci + Math.floor(effectiveFlow) (przepływ żywności: floor);
- gra/src/game/economy.ts:1156: threshold = Math.max(1, Math.round(baseThreshold * wzrostThresholdMult)) (próg wzrostu: round);
- gra/src/game/economy.ts:1138-1169: ludność zmienia się o całkowite ±1 (nowaLudnosc = ludnosc ± 1), bez floor/round samej populacji.
Linia main.ts:38356 jest punktem wywołania advanceCityEconomy, nie miejscem reguły; dispatch wymaga podania linii, gdzie web to rozstrzyga, więc poprawna lista to economy.ts:1144/1156 wywoływane z main.ts:38356. Pytanie należy usunąć; wpis do K1 z tymi liniami. Nie czytam treści 14-operator-r2.md; werdykt dotyczy istnienia pytania w BLOKADACH, o które zarzut pyta. Werdykt: NAPRAW.

Zarzut 4 (mylący komentarz "take the web values of a new session"): CYTAT NIEPRAWDZIWY. Wyszukiwanie w rust-port/ nie znajduje tej frazy. Doc run_session_economy_tick (turn_economy_loop.rs, ok. 1409-1412) mówi: "No value is taken from a web new-game default for these inputs; they are left empty on purpose" i odsyła do luk L1-L11. Realny problem to niespójna numeracja luk (L1-L11 w loop, L12 w playable.rs). Trade routes: session_trade_route_cash (turn_economy_loop.rs ok. 1218-1220) zwraca (0.0, 0.0) i jest opisane jako luka, zgodnie z zarzutem co do treści. Werdykt: NAPRAW tylko w zakresie ujednolicenia numeracji luk (nit); zarzut jako sformułowany: ODDAL.

Zarzut 5 (tautologiczna asercja game.state() == &state w economy_tick_runs_on_founded_session_and_keeps_state): CYTOWANY TEST NIE ISTNIEJE w ca4d3ab (grep "keeps_state" i "&state, " w p6_ekonomia_session.rs: 0 wyników). Istnieje natomiast istota problemu: advance_turn_banks_the_city_economy_into_the_human_treasury oczekuje wartości z tego samego run_session_economy_tick, który testuje, bez wektora webu — to test wiringu, który nie wykryje błędnej formuły. Test economy_tick_runs_on_founded_session_and_is_pure sprawdza m.in. again == tick, co jest trywialne. Werdykt: NAPRAW (poprawka przez wektory K2 i asercje na ludności/kolejce w K3; nie przez cytowaną asercję).

Zarzut 6 (blank line at EOF w 00-dispatch.md): NIE ODTWARZA SIĘ. git diff --check bad21376af..ca4d3ab1eb: exit 0, brak wyjścia. Plik w ca4d3ab kończy się pojedynczym "\n". Werdykt: ODDAL (problem usunięty w zakresie tematu).

Ustalenia FC własne (poza zarzutami):
7. K5 — zmiana oczekiwań bez linii webu: p6_r7k7c.rs (oczekiwania skarbca AI 56/12 zmienione na 56+i1, 12+i1+i2, 12+i1+i2+i3), p6_ulepszenia_budowa_r2.rs (economy_wood_credit dodany do oczekiwań drewna w k3_*, k4_*, k7_*), p6_unit_replace_l3_state.rs (asercje skarbca/cityStock wyprowadzone z tego samego ticku, a klucze cityStock i treasury usuwane przed porównaniem z fixture). To jest łagodzenie testów wbrew K5. Naprawa: przywrócić oryginalne oczekiwania albo podać linię webu; dla pozycji bez linii webu zostawić test jako osobny test wiringu (nowy plik p6_ekonomia*.rs), nie zmieniając istniejących asercji. Werdykt: NAPRAW (defenseNeeded).
8. suite_g08 czerwona na bazie (p6_produkcja_nauka, 3 testy). Naprawa poza zakresem tego tematu nie jest wymagana, ale K5 wymaga zielonych testów: Operator dokumentuje to w raporcie jako pre-existing z dowodem bad21376af i zgłasza do właściwego tematu (p6_produkcja_nauka), bez maskowania.

## Werdykt

FAIL. Realne wady: K5 (łagodzenie trzech istniejących testów bez linii webu), K2 niezrobione, K3/K4 niepełne, bramki niewykonane, suite_g08 czerwona bez udokumentowania. Zarzuty 2, 4, 5, 6 zawierają fałszywe tezy (cytaty i premisy niezgodne z kodem). Zarzut 3 jest zasadny: web rozstrzyga zaokrąglanie.

defenseNeeded=true. Findings dla rundy 3: (1) pełne bramki i zdokumentowanie g08; (2) przywrócić oczekiwania K5 lub dodać linie webu; (3) K2 generator + vectors; (4) K3 z wektorami (ludność, skarbiec, kolejka); (5) usunąć pytanie floor/round i wpisać economy.ts:1144/1156; (6) ujednolicić numerację luk L1-L12; (7) poprawić opis zakresu (B1 zrobione, B2 i C pending).
