# DISPATCH R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223
TEMAT: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223 (pozycja 21 D6, PILNE)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME
ŚCIEŻKA: A (Workflow, zgoda właściciela w sesji D6)
MODEL + EFFORT: wszystkie role haiku/high

## WYZWALACZ
Pilny przydział orkiestratora 2026-12-23: brak tej mechaniki blokuje D3 poz. 2 i dalej okno 3D.

## GOAL
Gracz buduje i cofa ulepszenia terenu oraz prowadzi wieloturową wycinkę lasu komendami silnika dostępnymi w moście, a skutki w mapie, puli Pracy, turze i sejwie są takie jak w webie (pin 07d2fbd72).

## KONTEKST (sprawdź, zanim zaczniesz)
Ustalenia działu D3: dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-ULEPSZENIA-BUDOWA-DTO-20261223/10-operator-r1.md, 11 i 12.
Web, gra/src/main.ts na pinie:
- 16548-16593 cofnięcie w tej samej turze; 16637-16825 applyBuildRequest / commitBuildRequest (zwykłe ulepszenie powstaje od razu; gałąź wycinki od 16651);
- 15957 hexClearingStates {turnsLeft, pracaPerTurn, ownerId}; 38710-38755 tick w turze (drewno); 17008-17017 finalizeHexClearing (las znika);
- 16172-16173 i 16199-16200 wcześniejszy koniec przez założenie miasta i usunięcie lasu pod miastem;
- 38207 koniec tury zatwierdza pendingImprovementsTurn; 37447-37448 zapis, 47314-47318 odczyt.
Reguły kwalifikacji: gra/src/map/improvement-build.ts, gra/src/game/improvement-tech.ts, terrain-improvements.ts, city-hex-clear.ts.
Rust, gotowe klocki do podłączenia, nie do pisania od nowa: domain/improvement_build.rs (kwalifikacja, zastępowanie warstw, koszt), domain/improvements.rs (PendingImprovementsTurn 1203-1290, migracja kluczy), dane wyrab.wycinka w data/terrain_map.rs:87, pula Pracy w playable.rs:627, wejścia clearing_hex_keys i pending_undo_keys w render_frame.rs:1083-1084, 1534-1535. EngineCommand: engine/src/bridge.rs:47 i dalej.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
K1. Komendy budowy i cofnięcia w EngineCommand, z walidacją jak web (właściciel, terytorium, technologia, teren, warstwy zastępowane, koszt Pracy); odmowa nie zmienia stanu. Test na każdą przyczynę odmowy.
K2. Budowa zapisuje warstwy w map.improvements i pobiera Pracę jak web; cofnięcie w tej samej turze przywraca warstwy i Pracę, po końcu tury jest niemożliwe.
K3. Wycinka: start pobiera koszt, drewno wpływa co turę przez 3 tury przez advance_turn, na końcu las znika z mapy razem z ulepszeniami zależnymi od lasu; cofnięcie jak web; założenie miasta na heksie i usunięcie lasu pod miastem kończą ją wcześniej. Las stoi do końca wycinki.
K4. Oba stany (budowa z bieżącej tury i wycinka) są w sejwie; zapis i odczyt w środku wycinki daje ten sam dalszy przebieg; sejw bez tych pól wczytuje się jako pusty.
K5. Kontrakt mostu: komendy i pola odpowiedzi w bridge_contract oraz w typach komend frontu wymaganych przez ten test; istniejące komendy bez zmian.
K6. Wejścia clearing_hex_keys i pending_undo_keys w silniku dostają prawdziwe dane ze stanu. Nowego pola w DTO render_session nie dodawaj: to D3 poz. 2.
K7. Test przebiegu porównany z webem: wektor wygenerowany generatorem .mjs z kodu pinu tam, gdzie reguła jest w osobnym module; dla logiki wyłącznie z main.ts tabela asercji z numerami linii web.
K8. AI: web usuwa las AI od razu i nie używa stanu wycinki (ok. 42925). Jeśli Rust nie ma jeszcze budowy ulepszeń przez AI, zapisz to jako kandydata, nie dodawaj.

## ALLOWLISTA
rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/** poza mapgen/** (z render_frame.rs tylko wejścia z K6), rust-port/engine/tests/**: nowe testy p6_ulepszenia_budowa*.rs z wektorami i generatorem, bridge_contract tylko dla nowych komend; rust-port/client/src/** i src-tauri (rejestracja komend) oraz typy komend w src-tauri/frontend-v2 wyłącznie w zakresie K5; dyspozycje/autobot/runs/R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223/**.
Zakaz: src-tauri/src/gpu3d/** (D2), rust-port/renderer/** (D1), nowe pola DTO render_session (D3), mapgen (D4), UI i przyciski we froncie, gra/.
Równolegle trwają R-CLAUDE-D6-WOJNA-HAMULEC (dyplomacja, wojna), R-CLAUDE-D6-USTAW-ADV-A (ustawienia i zwycięstwo w playable.rs) i WORK-TAX-ZERO (work_tax.rs): w playable.rs zmieniaj tylko własne fragmenty.

## IZOLACJA
Worktree /tmp/claude-0/s/681008379446/scratchpad/d6-ulep, gałąź claude-wip/d6-ulepszenia, baza 6d6d7485743d16701cb88b53fea37b710ec0b33d.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test ma wydawać komendy silnika i przechodzić przez advance_turn; wpisanie wycinki albo warstwy wprost do stanu niczego nie dowodzi. Nie opieraj się na komentarzu lasy-modele.ts:72-74 (instrukcja, nie działający kod).

## PROCEDURA NAPRAWCZA PRZY FAIL
Zarzut wskazuje miejsce, linię web i oczekiwaną poprawkę; kolejna runda na tym samym ID i gałęzi. Po 5 rundach LIMIT-5-EXCEEDED. Numer linii przesunięty o kilka wierszy albo styl to uwaga, nie zarzut.

## GRANICE
R-PROC-AUTOBOT §9; bez merge do wip, PR, parity-v2, deployu.

## BRAMKI
Pełny cargo test engine (--no-fail-fast) porównany z bazą, bridge_contract, view-model i client jeśli dotknięte, clippy --all-targets -D warnings, fmt --check, git diff --check; front jeśli dotknięty: w src-tauri/frontend-v2 `node --test $(find src tools -name '*.test.mjs')`. Toolchainy: 1.97.0 (domyślny) i 1.100.1 (z CI). Maszyna ma 4 rdzenie i kilka tematów naraz: CARGO_BUILD_JOBS=2, pełny zestaw raz na etap. Znany stan zastany bazy na 1.100.1: edge_tax_for_work_amount_bitexact.

## DOPISEK, RUNDA 2/5 (2026-12-23, dział D6)
Punkty zgłoszone jako DECISION_REQUIRED rozstrzygnięte bez właściciela, bo obowiązuje web na pinie:
1. Liczby wycinki: obowiązują dane pinu (gra/data/terrain-improvements.json, wyrab: koszt 2.5 Pracy, 1 tura, 50 Drewna). „3 tury” w K3 było błędem tego dispatchu, przepisanym z nieaktualnego napisu main.ts:16683. K3 czytaj: tyle tur i drewna, ile podają dane.
2. Zarzut 5: odmowa przed mutacją zostaje, ścieżka webu jest nieosiągalna.
3. Fort, posterunek i stadnina: wydzielone z tego tematu, zgłoszone jako kandydat na osobną pozycję. Jawna odmowa zostaje.
4. Potwierdzenie (needsConfirm) należy do frontu; silnik bez pola potwierdzenia.
5. pub(crate) na improvement_build_state: zgoda, należy do wejść K6.
6. K7: generator dla improvement-build.ts nie jest wymagany w tym temacie; wystarczają testy zachowania i tabela asercji. Zapisz to jako jawne ograniczenie.

Do zrobienia w rundzie 2:
A. Limit magazynu drewna: web przekazuje drewnoCap = ownerResourceCap(...) do creditOwnerResourceStock (main.ts ok. 38735-38747). Silnik ma owner_resource_cap_for (domain/turn_economy_advance.rs:193), a credit_wood podaje None. Podłącz limit z epoką właściciela i trudnością jak web, z testem przy pełnym i prawie pełnym magazynie. Jeśli brakuje wejścia w stanie, nazwij je dokładnie, nie przyjmuj zera ani braku limitu po cichu.
B. Brakujące testy odmów z K1: odmowa terenu lub lasu z compute_improvement_build_impact oraz heks innego państwa; każdy sprawdza niezmieniony stan. Jeśli gałąź jest nieosiągalna, dowód z kodu zamiast testu.
C. Test, że klucze wycinki i cofania docierają do ramki przez komendę renderera (bez wołania funkcji wewnętrznych).
D. Dołącz do commita raport 11-evaluator-r1.md.
Pełny zestaw testów raz, na 1.97.0; na 1.100.1 tylko testy tego tematu, bridge_contract, clippy i fmt.

## DOPISEK, RUNDA 5/5 (2026-12-24, dział D6): dołączenie wip
Final Control r4: PASS-WITH-NOTES na aae5d1ed3, bez poprawek obowiązkowych. Rozstrzygnięcia działu, bo decyduje web na pinie:
- Zawężenie K3 („założenie miasta” dowiedzione tylko testem z zapisem turns_left = 2) przyjęte: przy danych pinu (1 tura) ścieżka jest nieosiągalna komendami.
- Lustro RUST_COMMAND_KINDS w bridgeTypes.typetest.ts: poza tym tematem, zgłaszane orkiestratorowi. Nie zmieniaj frontu.
Do zrobienia, wyłącznie:
1. Dołącz świeży wip: git merge 826b1c77bec6136061b2fb327b53d048004bd45b (commit jest w klonie). Konflikty: domain/playable.rs, domain/render_frame.rs, tests/bridge_contract.rs. Zachowaj obie strony; żadna zmiana z wip nie może zniknąć. Scalenie nie usuwa ani nie osłabia testów żadnej strony.
2. Potem w rust-port/engine: python3 tests/suites/generate.py i zatwierdź wynik (tests/suites/** i blok w engine/Cargo.toml należą do allowlisty). Konfliktów w tests/suites nie rozwiązuj ręcznie.
3. MSRV: biblioteka silnika oraz test bridge_contract, src-tauri, client, view-model i i18n kompilują się na Rust 1.88.0 (cargo +1.88.0 check; czego nie da się zbudować w kontenerze, opisz z powodem).
4. Nit z FC r4: w tests/p6_ulepszenia_budowa_r2.rs ok. 936-940 zastąp „nie ma skutku w ramce” zdaniem „nie zmienia podświetlenia, jedynego wyjścia mierzonego w tym teście”.
5. Pełne bramki na stanie po scaleniu (sekcja BRAMKI). Czerwony test sprawdź na samym wip: czerwony także tam = błąd zastany, opisz i nie naprawiaj.
6. Raport etapu zapisz w katalogu runs tego tematu i zatwierdź w commicie.
