STATUS: DECISION_REQUIRED
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
GOAL: Pełny spis (etap 1, bez zmian kodu) tekstów po polsku na stałe w rendererze, kliencie i silniku Rust, widocznych w grze EN w 3D (D5 poz. 88), z K1-K4 z dispatchu. Runda 2: odpowiedź na zarzuty 1-5 Evaluatora r1.
ZMIANY/COMMIT: Commit w worktree tematu `claude-wip/d5-teksty-3d`: `2a12c1ed7048e62c19e3c70841a15c135a90f4dd` (SPIS.md, skan-teksty.py). Allowlista: wyłącznie katalog runu. Zero zmian w `gra/`, `rust-port/`, `src-tauri/`. Brak push, merge, PR, deployu. Raport (ten plik) dołączony osobnym commitem.
TESTY:
- `git diff --check`: czysto.
- `git diff --name-only dbfaf6865a..HEAD`: wyłącznie pliki katalogu runu (SPIS.md, skan-teksty.py, 00/10/11/12).
- Skan (z `rust-port/`, `python3 -I skan-teksty.py <katalog>`): renderer/src 43, client/src 1, engine/src 419 linii TEKST; `--logi`: engine 1 (playable.rs:2868, eprintln!).
- Porównanie engine z poprzednią tabelą B (414): różnice wyjaśnione — +6 nowych trafień z listy słów (Rzeka, Ład, Sąd: battle_setup_terrain.rs:389, city_capture_apply.rs:2214, economy_yield.rs:600, :840, siege_tactics_blow_env.rs:43, tile_yield_view.rs:174), −1 log (playable.rs:2868). Wcześniejsza błędna tabela miała też duplikat 248 (ai_turn_research.rs).
- Widoczność (grep, bez komentarzy, bez testów): renderer/client 44 wpisy = NIEWIDOCZNE OBECNIE 10, NIEROZSTRZYGNIĘTE 33, NIE TEKST GRY 1; engine 419 = NIEWIDOCZNE OBECNIE 51, NIEROZSTRZYGNIĘTE 356, NIE TEKST GRY 12.
- Parytet: web (gra/) występuje 274, nie 31, nieustalony 145; testy/fixtures 234 / 71 / 145; locales/pl 157 tak.
- Nie uruchamiano cargo ani natywnej aplikacji (etap bez kodu). `.target` nie powstał; nic do usunięcia. Worktree nie usuwano.

BLOKADY:
1. K1 częściowo: dla 389 wpisów (33 renderer/client + 356 engine) widoczność rozstrzygnięta na 1 skok (pierwsze odwołanie, plik:linia), nie do ekranu. Pełny łańcuch nie wykonany. Decyzja właściciela (patrz odpowiedź 1).
2. Dział: przydział per plik, ale dispatch wymienia D1/D2/D6, a ZADANIA-DZIALOW przydziela engine do D3/D4/D6. Client nie ma wprost przydziału (wstępnie D2). Wymaga potwierdzenia orkiestratora.
3. Ograniczenie metody K2 (opisane w SPIS): polskie słowa bez diakrytyki spoza listy nie są łapane; literały wielowierszowe i `concat!` nie są sprawdzane systematycznie.
4. Parytet: 145 wpisów bez ustalonego parytetu (placeholder `{}`, `\u{…}` lub krótki tekst).
5. Dispatch podaje `client/src/lib.rs:1310`; tekst jest w linii 1311 (SIEGE_WITHDRAW_REASON), SPIS podaje 1311.

ODPOWIEDZI NA ZARZUTY EVALUATORA r1:
1. DO DECYZJI CZŁOWIEKA — częściowo przyjęte. Renderer/client: wszystkie 44 wpisy mają rozstrzygnięcie widoczności z dowodem (SPIS tabela A: plik:linia, odwołania). Poprawiono 5 wpisów oznaczonych wcześniej jako widoczne (wiersze 4–6, 36–37) na NIEWIDOCZNE OBECNIE (`path_badge_label` i `deploy_click` bez wywołań runtime, `grep` w rust-port i src-tauri). Engine: każdy wpis ma mechaniczne rozstrzygnięcie 1-skokowe (funkcja otaczająca + pierwsze odwołanie, np. `engine/src/bridge.rs:1188` → `bridge.rs:2187`) albo NIEWIDOCZNE OBECNIE (0 odwołań). Pełny łańcuch do ekranu dla 389 wpisów nie został prześledzony. Pytanie do właściciela: czy etap 1 przyjmuje 1-skokowy dowód, czy wymaga pełnego śledzenia do ekranu (patrz SPIS §Pytanie do decyzji właściciela).
2. PRZYJMUJĘ — dział przypisany per plik (SPIS §Zakres): renderer → D1 (ZADANIA-DZIALOW.md:7), client → D2 wstępnie (do potwierdzenia), engine/mapgen → D4 (:265), engine/bridge.rs → D3 (:184), engine/domain i data → D6 (:419). Kolumna „dział” w obu tabelach wypełniona; „do ustalenia” usunięte. Uwaga: przydział engine jest inny niż w dispatchu (D1/D2/D6), patrz BLOKADA 2.
3. PRZYJMUJĘ — flaga parytetu per wpis: kolumny „web (gra/)”, „testy/fixtures”, „w locales/pl” w obu tabelach; metoda opisana w SPIS §Metoda. Dowód: przykładowo `renderer/src/labels/style.rs:90` ma web 2 pliki i fixtures `rust-port/renderer/tests/fixtures/labels/…`; `client/src/lib.rs:1311` ma web 1 plik i test w `rust-port/engine/tests/p4_1i6_dlugi.rs` (SPIS tabela A, wiersz 44).
4. PRZYJMUJĘ częściowo, ODRZUCAM w części. (a) Logi: `engine/src/domain/playable.rs:2868` (`eprintln!`) wykluczony z uzasadnieniem i zebrany w §Wykluczone logi; skan rozpoznaje makra logujące także w wieloliniowych wywołaniach (`--logi`). (b) ODRZUCAM wykluczenie `renderer/src/battle/siege_towers.rs:351` i `:490` jako logów: to nie są makra logujące, tylko `format!` zwracany jako `Option<String>` (`siege_towers.rs:348-351` `Some(format!("Wieza strzelnicza w wyłomie (rzad {wall_row}) zburzona."))`), wpinany w `renderer/src/battle/playback.rs:1073` i `renderer/src/battle/dynamics.rs:800`. Pozostają na liście jako NIEROZSTRZYGNIĘTE. (c) Metoda: lista słów rozszerzona (Rzeka, Ład, Sąd, Dwór, Trybunał, Wybrzeże, Strażnica, Zakończ, Porażka, Wieża, Oblężenie, Pałac, Spokój, Napięcie, Niepokój, Budynki); ograniczenie diakrytyki opisane wprost w SPIS.
5. PRZYJMUJĘ — wiersz 9 poprawiony. Dowód: `rust-port/renderer/tests/labels_layout.rs:230` (`civ_renderer::labels::style::R4_REASON_DROGA`), `rust-port/renderer/tests/labels_anchors.rs:267` (`R4_REASON_DROGA.to_owned()`), `:429` (`assert_eq!(get(&c, "r4_reason_droga"), R4_REASON_DROGA)`). Runtime bez użycia → NIEWIDOCZNE OBECNIE (tylko testy). Poprzednie zdanie „brak odwołań poza definicją” usunięte.

RUNDY: 2/10 (dispatch: runda 1/10 → ta odpowiedź = runda 2). Ostatni werdykt Evaluatora: FAIL (r1). Decyzja wymagana: patrz BLOKADA 1 i odpowiedź 1 (pełne śledzenie do ekranu dla 389 wpisów albo akceptacja 1-skokowego dowodu w etapie 1).
NASTĘPNY KROK: Evaluator r2 na commicie `2a12c1ed7048e62c19e3c70841a15c135a90f4dd` (lub na commicie raportu, jeśli dołączony) z tym samym ID; równolegle właściciel rozstrzyga pytanie z SPIS §Pytanie do decyzji właściciela (K1) oraz potwierdza przydział client → D2 i engine → D3/D4/D6.
DEPLOY/PUSH: NIE WYKONANO
