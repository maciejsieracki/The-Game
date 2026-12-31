# 13 — Final Control r1 — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231
GOAL: Poz. 141 — komunikaty i błędy silnika widoczne dla gracza → klucze Fluent (Q76). Final Control ocenia zarzuty Evaluatora i odpowiedzi Obrony (12-obrona-r1.md) na stanie 016fd066eaac77e26e3d6ee9e4b87c9c3831ad1f (gałąź claude-wip/d5-teksty).
RUNDA: 1/10

## STAN REPO I IZOLACJA

- Stan: `git rev-parse 016fd066eaac77e26e3d6ee9e4b87c9c3831ad1f` = HEAD gałęzi claude-wip/d5-teksty; commit `016fd066ea D5 teksty silnik (poz. 141) runda 1: obrona, odpowiedzi na zarzuty 1-5 i listy plik:linia`.
- Baza operatora: `1b2bf03006` (commit `1b2bf03006 D5 teksty silnik (poz. 141) runda 1: pomiar kanałów tekstu silnika`), ancestor e8a3b6a290 potwierdzony (`git merge-base --is-ancestor`).
- Zakres r1 vs e8a3b6a290: 3 pliki, wszystkie w katalogu runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md; 321 wstawień). Zero zmian w `rust-port/engine/**`, `src-tauri/frontend-v2/**`, `gra/**`. Allowlista zachowana.
- Worktree tymczasowy (`git worktree add --detach .../fc-N-TEKSTY-SILNIK-20261231-r1`) usunięty; `git worktree list` po usunięciu nie zawiera wpisu.
- Nie uruchamiano Tauri, `npm run build/dev` w `gra/`, cargo (brak zmian kodu, brak potrzeby bramek; CARGO_TARGET_DIR nie tworzono).

## KRYTERIA KOŃCA (dispatch K1–K3, bez dopisków rund; 00-dispatch.md ma 25 linii, jedna runda)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: lista pozostałych tekstów silnika widocznych dla gracza (plik:linia) i które przeniesiono | `rg -n "state\.status\s*=" rust-port/engine/src/domain` = 13 (zgodne z 12-obrona §3). `rg -n "(reject\|accept)\(" .../diplomacy.rs \| grep -v "fn "` = 66. `rg -n "reason: Some\(" rust-port/engine/src` = 39 (zgodne). Stałe PL: `rg "^\s*(pub )?const ... = \".*[PL]"` = 11, z tego 2 to klucze, nie tekst (KEY_PROG_WZROSTU, ZDROWIE_AI_PARAM_KEY). Literały w wywołaniach błędów kanału 5 — NIE wyliczone (sam raport: "NIEDOMKNIĘTE"). Widoczność dla gracza nieustalona dla kanału 2 (effects.notify) i dla literałów kanału 5. Przeniesienia: 0 (brak zmian kodu). | niespełnione |
| K2: tekst PL bez zmian znak w znak, EN dodany | `git diff --name-only e8a3b6a290 016fd066ea` filtrowane po rust-port/engine, src-tauri/frontend-v2, gra: 0 plików. Warunek trywialnie prawdziwy (nic nie zmieniono). | nie dotyczy (0 zmian) |
| K3: testy silnika, frontend node tests, check, clippy/fmt 1.100.1, git diff --check, check-new-code-en | `git diff --check e8a3b6a290 016fd066ea` = exit 0 (zmierzone). Pozostałe (cargo check/clippy/fmt, node tests, check-new-code-en) NIE uruchomione: brak zmian kodu w zakresie tematu, nie dają się zmierzyć wobec tego commita. | częściowo: diff-check spełniony; reszta nie dotyczy, z powodu jak wyżej |

Kryteria, których nie dało się zmierzyć: cargo check/clippy/fmt, node tests, check-new-code-en (powód: brak zmian w kodzie r1; nie są wymagane dla raportu pomiarowego, ale nie zostały zmierzone).

## OCENA ZARZUTÓW (numer = numer zarzutu)

1. K1 niespełnione — NAPRAW. Obrona przyjęła, że lista kanału 5 (literały w wywołaniach błędów) jest niedomknięta, a kanał 2 nie ma ustalonego konsumenta. Kryterium K1 wymaga pełnej listy plik:linia z oznaczeniem widoczności. Samo przyznanie braku nie spełnia K1.

2. Ścieżki bridge → viewmodel → UI — NAPRAW (częściowo zweryfikowane). Potwierdzone przeze mnie:
   - Kanał 1: `rg "\b(st|state|s|snap|playable|game)\??\.status\b" src-tauri/frontend-v2/src` bez trafień; `src-tauri/frontend-v2/src/viewmodel/types.ts` nie deklaruje pola `status: string`. Jedyny odczyt Rust: `src-tauri/src/gpu3d/map_click.rs:290` → `Hint::of_march_stop` (`hint.rs:107-111`) zwraca klucz `mh-march-*`. Wniosek zgodny z obroną.
   - Kanał 3: `.propose(` w `rust-port/engine/src` poza testami = 0; `evaluate_proposal_with_params` wołane z `diplomacy_truce_flow.rs:167`; `previewNegotiation` przypisywany tylko w `src-tauri/frontend-v2/tools/dom-harness/run-cycles.mjs:1087` i `run-repin-ui2e-cycles.mjs:1144` (narzędzia testowe), nie w `src/`; `showDiplomacyAudience` (`diplomacyAudience.ts:2473`) bez wywołania w `src/` poza testem `cameraFocus.test.mjs:234`. Wniosek: uzasadnienia dyplomacji nie dochodzą do gracza w obecnym buildzie — zgodne z obroną.
   - Kanał 4: obrona podaje brak konsumenta; nie zweryfikowałem pełnego przeszukania view-model przez nazwy pól; przyjęte jako wiarygodne, ale do domknięcia w r2.
   - Kanał 2 (`effects.notify`, `general_quick_follow.rs:137,146,150`): konsument NIEUSTALONY — niespełnia K1.
   - Kanał 5: ścieżka ogólna (`refusal`/`showHintMessage`) wskazana, konkretne stałe nie przypisane do konsumenta — niedomknięte.

3. Liczba 11 → 13 dla state.status — NAPRAW (poprawka wykonana w 12-obrona §3). Zmierzone ponownie: 13 przypisań (`rg -n "state\.status\s*=" rust-port/engine/src/domain`), z tego 8 jednoliniowych z polskim tekstem (first_city.rs:149; playable_movement.rs:656,753,893; playable.rs:2418,2438,3049,3243) i 5 wieloliniowych `format!` (playable_movement.rs:516,689,711,749; playable.rs:2184). Jednoliniowych z polskimi diakrytykami: `rg "state\.status = .*[ąćęłńóśźż]"` = 4 — zgodnie z obroną. Uwaga: w 10-operator-r1.md liczba "11" nadal stoi (wpis historyczny, do skorygowania w r2 w sekcji KANAŁ 1).

4. SHA w dispatchu — ODDAL. Premisa nie potwierdza się: `git show claude-wip/d5-teksty:.../00-dispatch.md` nie zawiera ciągu `1b2bf03006a1b0a2f9e5d5e3c3f3d2a1e0b9c8d7` (grep: 0 trafień w 00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md w wersji z gałęzi — poza wpisami poprawnego SHA w obronie). `git cat-file -t 1b2bf03006a1b0a2f9e5d5e3c3f3d2a1e0b9c8d7` = błąd (obiekt nie istnieje). Poprawny pełny SHA `1b2bf03006a8aa28d5bc4f6d3a30fbbd724786aa` = commit (potwierdzone). Dispatch w branchu podaje BAZA e8a3b6a290, nie SHA. Jeśli błędny SHA pochodzi z innego dokumentu orkiestratora, korekta po jego stronie.

5. Podział poz. 141 na 141a–141d — DO DECYZJI CZŁOWIEKA. Zmiana zakresu tematu należy do orkiestratora/właściciela, nie do Final Control. Zauważenie do decyzji: propozycja 141b wymaga rozszerzenia allowlisty o `src-tauri/src/gpu3d/hint.rs` i `map_click.rs`, co jest poza allowlistą dispatchu (`rust-port/engine/{src,tests}/**`, `rust-port/i18n/**`, `locales/**`, `src-tauri/frontend-v2/{src,tools}/**`, katalog runu). Decyzja poza zakresem tej oceny.

## USTALENIA DO NAPRAWY W KOLEJNEJ RUNDZIE (r2, Operator)

1. K1 kanał 5: wyliczyć pełną listę plik:linia literałów błędów/hintów/message w `rust-port/engine/src` (nie tylko 11 stałych) i przy każdej pozycji oznaczyć, czy dochodzi do gracza (ścieżka bridge → UI), z dowodem.
2. K1 kanał 2: ustalić konsumenta `effects.notify` (`general_quick_follow.rs:137,146,150`) — implementację traitu `effects` i ścieżkę do UI.
3. Korekta 12-obrona-r1.md, kanał 5: z "11 stałych z polskim literałem" odjąć 2 pozycje będące kluczami, nie tekstem (`economy_city_params.rs:48` KEY_PROG_WZROSTU; `diplomacy_war_peace_profile.rs:55` ZDROWIE_AI_PARAM_KEY). Oznaczyć duplikat `FIRST_CITY_START_REVEAL_DENIED` (`start_reveal.rs:36` i `player.rs:91`).
4. Korekta 12-obrona-r1.md, kanał 1 (zarzut 2): wskazanie `gpu3d/state_event.rs:167` jako "pełnego stanu JSON" jest błędne — linia należy do testu (`texts[0] = serde_json::to_string(&state)`). Dowód serializacji produkcyjnej `status` trzeba wskazać osobno, albo oznaczyć jako nieustalony.
5. Korekta liczby plików z polskimi znakami: operator podał 183, obrona ~186. Zmierzone tu: `rg -l "[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]" rust-port/engine/src` = 183. Ujednolicić do 183 albo podać źródło dla 186.
6. Korekta 10-operator-r1.md: liczba "11 przypisań" dla state.status (KANAŁ 1) do zastąpienia przez 13 z listą plik:linia (jak w §3 obrony).
7. Pozycja 141 (zakres): orkiestrator decyduje o podziale 141a–141d i o rozszerzeniu allowlisty dla gpu3d (zarzut 5). Do czasu decyzji nie wprowadzać zmian kodu.

## BLOKADY

1. K1 niespełnione (kanał 5 literały, kanał 2 konsument, widoczność nieustalona dla części pozycji).
2. Rozszerzenie allowlisty (gpu3d) i podział zakresu wymagają decyzji orkiestratora/właściciela.
3. F1/F2 z D5-43 (armyListHud, wykluczenia) pozostają otwarte — poza zakresem tej oceny.

## WERDYKT

FAIL — K1 nie jest spełnione (własne przyznanie Obrony i brak pełnej listy plik:linia dla kanału 5 i konsumenta kanału 2). Wady dowodowe z zarzutów 2 i 3 zostały w większości potwierdzone lub skorygowane; korekty z ustaleń 3–5 są niewielkie, ale do wykonania w r2.

## RUNDY

1/10 (limit nie wyczerpany).

## NASTĘPNY KROK

Operator r2 (ten sam ID, ta sama gałąź claude-wip/d5-teksty): domknąć K1 (ustalenia 1–2), wykonać korekty 3–6 w dokumentach runu, nie zmieniać kodu bez decyzji z zarzutu 5. Orkiestrator: decyzja o podziale 141a–d i allowlistcie gpu3d; korekta SHA w dispatchu, jeśli błędny SHA pochodzi z jego dokumentu.

## DEPLOY/PUSH: NIE WYKONANO

Brak push, merge, PR, zmian w `gra/`, `WERSJE.md` i deployu. Raport zapisany lokalnie w katalogu runu (nie commitowany).
