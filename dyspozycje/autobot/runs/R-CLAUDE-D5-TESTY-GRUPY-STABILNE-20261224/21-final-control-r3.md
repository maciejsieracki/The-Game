> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 21-final-control-r3 — R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-GRUPY-STABILNE-20261224
GOAL: Dodanie, usunięcie lub zmiana nazwy pliku testu zmienia najwyżej jedną grupę; wolne testy biegną zawsze w CI, w osobnym kroku, bez pomijania czegokolwiek.
ZMIANY/COMMIT: Brak zmian w repo (Final Control niczego nie commituje i nie zmienia kodu). Ocenione: HEAD 7a77b73bf726ae6502b7c2dbbd1792b2df555a96 (claude-wip/d5-grupy-stabilne), baza af849cc061d421c0cd01d00b334900e7753f89fa (merge-base potwierdzony). Worktree przeglądu (detached 7a77b73) i worktree bazowy zostały usunięte; katalog target usunięty.
  Allowlista: 29 plików z własnych commitów tematu, wszystkie w allowliście (w tym tools/bramki-przed-push.map.json, dopisek działu). Merge 29d8b2d75 (wcielenie wip) wnosi 236 plików spoza allowlisty z innych działów; to przyjęte dopiskiem działu 2. Ręczne zmiany tematu w merge względem wip dotyczą wyłącznie plików generowanych (g01–g12.rs, slow.rs). Brak zmian w treści testów tematu (tests/*.rs poza rejestracją; 6 plików testów różni się przez wip, nie przez temat). Brak dodanych i usuniętych atrybutów #[ignore]. DZIALY.md i gra/ nietknięte.
  Katalog raportów (runs/) nie był czytany; tezy z raportów Operatora i Obrony nie są tu sprawdzane, tylko zarzuty, odpowiedzi i stan repo.
TESTY:
  Bramki pomiarowe wykonane na 7a77b73 (toolchain: cargo stable 1.97 do testów, 1.100.1 do clippy):
  - `cargo test --locked --all-targets --no-fail-fast` (krok główny): rc 0; 50 binariów; 5365 passed, 0 failed, 4 ignored; ok. 19 min wall na obciążonej maszynie (load 6–9).
  - `cargo test --locked --test suite_slow --test p6_d4_relief_seeds --no-fail-fast` (krok wolny): rc 0; suite_slow 224 passed (1204,93 s), p6_d4_relief_seeds 24 passed (175,33 s); 0 failed; ok. 23 min wall.
  - `cargo test --locked --test suite_guard`: 35 passed, 0 failed.
  - `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: rc 0. `cargo +1.100.1 clippy --locked --test suite_slow --test p6_d4_relief_seeds -- -D warnings`: rc 0.
  - `cargo fmt --check` (rust-port/engine): rc 0.
  - `python3 tests/suites/generate.py --check`: rc 0. `python3 -m unittest test_generate`: 14/14 OK.
  - `actionlint .github/workflows/rust-engine.yml`: rc 0.
  - `node tools/cargo-locked-check.mjs`: rc 0, naruszeń 0 (workflow=12, komend-cargo=53, Cargo.lock=8).
  - `node --test tools/bramki-przed-push.test.mjs`: 44/44 pass.
  - `node tools/i18n/check-new-code-en.mjs --base af849cc…`: rc 0 (mode=warn); 6 ostrzeżeń w nowym pliku slow.rs (patrz ustalenie N1).
  - `git diff --check` (ścieżki tematu): rc 0.
  Pełna lista testów przed/po (`--list`): nie zmierzona (patrz sekcja „Nie zmierzone”).

KRYTERIA KOŃCA (K1), pomiar na 7a77b73:

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| G1 | Probe na pełnej kopii rust-port/engine (bez target), 12 prób dodania, 12 usunięcia, 12 zmiany nazwy pliku głównego; `generate.py` i porównanie g*.rs, README, Cargo.toml. Dodanie: 1 plik g*.rs w 12/12, README 0, Cargo.toml 0. Usunięcie: 1 g*.rs w 12/12. Zmiana nazwy: 1 lub 2 g*.rs (2 gdy grupy różne), README 0, Cargo.toml 0. `--check` rc 0 we wszystkich próbach. | spełnione |
| G2 | Probe w repo tymczasowym: 12 par gałęzi, każda dodaje jeden różny test główny i uruchamia generator, potem `git merge`. Wynik: 10 czystych scaleń (`--check` rc 0), 2 konflikty, oba w tej samej grupie (g05, g10). Para wolnych testów w tej samej luce SLOW_TESTS: konflikt w generate.py i slow.rs. Para w różnych lukach: czysto, `--check` rc 0. Zielonego strażnika po scaleniu nie uruchamiano cargo; wniosek z `--check` (strażnik czyta te same artefakty). | Testy główne: spełnione (konflikt tylko w tej samej grupie, dopuszczalny według kryterium). Testy wolne: NIESPEŁNIONE literalnie, DO DECYZJI CZŁOWIEKA (zarzut 2). |
| G3 (przebieg) | Krok główny rc 0: 5365 passed, 0 failed, 4 ignored. Krok wolny rc 0: 248 passed (224 + 24), 0 failed. | spełnione |
| G3 (ignored bez zmian) | `git diff af849cc..HEAD -- rust-port/engine`: 0 dodanych i 0 usuniętych linii `#[ignore]` (jedyna wzmianka to komentarz w generate.py). | spełnione |
| G3 (lista przed = po, `--list`) | Nie wykonano; patrz „Nie zmierzone”. | kryterium częściowo niezmierzone |
| G4 | SLOW_TESTS w generate.py: 11 wpisów z czasem i powodem, próg 60 s (SLOW_THRESHOLD_S, wymuszany przez generator). rust-engine.yml: krok „Slow engine targets” z `if: always() && !cancelled()` w jobie linux (l. 91–93) i windows (l. 215–217). Krok główny nie uruchomił ani suite_slow, ani p6_d4_relief_seeds (0 linii Running w logu kroku głównego). Brak #[ignore] i zmian treści testów przez temat. | spełnione (CI nie mierzone, G8) |
| G5 | Strażnik 35/35 (w tym testy guard_rejects_* na mutantach w pamięci). Mutacje na prawdziwym rust-engine.yml, potem przywrócenie z kopii i `cmp` (identyczny, git diff pusty): A — `--all-targets` zwężone do `--lib` w kroku głównym: czerwono „job linux/windows: needs exactly one `cargo test --all-targets` … (found 0)”. B — usunięty krok wolny: czerwono „slow target … needs `cargo test --test …` in its own CI step … (found 0)” dla suite_slow i p6_d4_relief_seeds, na obu OS. C — `--test suite_slow` dopisany do kroku głównego: czerwono „slow target suite_slow in main step … slow targets run only in the slow step” oraz „(found 2)”. | spełnione |
| G6 (rozmiary grup) | g01 43, g02 44, g03 41, g04 48, g05 48, g06 54, g07 48, g08 48, g09 48, g10 55, g11 53, g12 45 (razem 575). max/min = 55/41 = 1,34 ≤ 1,6. | spełnione |
| G6 (suma kroków) | Brak pary przed/po w tej rundzie (zarzut 3). Ostatni pomiar CI z dispatchu (29d8b2d75, nie 7a77b73): NIESPEŁNIONE (+17–26% po korekcie szybkości maszyny). Lokalny czas kroków tutaj: suma `finished in` kroku głównego 1164 s, wolnego 1380 s, na obciążonej maszynie, bez pary, więc nie jest porównaniem. | NIEROZSTRZYGNIONE LOKALNIE (rozstrzyga CI po pushu, G8) |
| G7 | DZIALY.md i gra/ bez zmian (git diff pusty). Brzmienie dwóch zdań jest w raporcie tematu, którego ta ocena nie czyta. | częściowo: DZIALY.md spełnione; treść zdań niezmierzona |
| G8 | Push i CI po pushu poza zakresem tej oceny. | NIE WYKONANO (nie jest powodem DECISION_REQUIRED) |

Nie zmierzone (osobno, z powodem):
- G3, lista przed/po przez `cargo test -- --list`: wymaga buildu bazy af849cc, czyli 622 binariów testowych przed zgrupowaniem. Nie wykonano: koszt na współdzielonej maszynie (load 6–9, 4 rdzenie, ok. 26 GB wolnego miejsca, przy 1,8 GB na sam build tematu) i brak sensownej tańszej metody. Nie zastąpiono tego grepem (reguła z dispatchu). Liczby zaliczonych testów pochodzą z logów przebiegu.
- G6, suma czasów kroków przed/po: wymaga pary w tych samych warunkach (dispatch: co najmniej 3 pary) albo pomiaru CI po pushu. Nie wykonano; nie jest to podstawa do FAIL ani DECISION_REQUIRED (dopisek działu, runda 1, pkt 1).
- G7, treść dwóch zdań do DZIALY.md: w raporcie tematu, poza zakresem czytania.
- G8: po pushu.

ZARZUTY (rozstrzygnięcie per numer):
1. NAPRAW. Zweryfikowane: suite_guard.rs:284 (check) wymaga w każdym OS dokładnie jednej linii `cargo test --all-targets` w kroku niewolnym. Testy suite_guard.rs:868 i :916 (prawdziwe rust-engine.yml zwężone do --lib). Mutacja A na pliku reprodukuje czerwień na obu OS. README zgodny z generatorem (`--check` rc 0). Odpowiedź zgodna z kodem.
2. NAPRAW częściowo, DO DECYZJI CZŁOWIEKA w części merytorycznej. Wdrożone i zweryfikowane: sortowanie SLOW_TESTS (generate.py:82–97), instrukcja ręcznego rozwiązania konfliktu (generate.py:76–81, README sekcja „Wolne testy”), test test_slow_tests_keys_are_in_alphabetical_order (14/14). Potwierdzone w probe: (a) dwa wolne testy w tej samej luce alfabetycznej konfliktują w generate.py i slow.rs, więc literalne G2 dla wolnych testów nie zachodzi; sortowanie tego nie usuwa. (b) Rozwiązanie „ours” plus generator po cichu przenosi wolny test do g06 (test p6_d4_s1_bb trafił do g06.rs, usunięty z SLOW_TESTS i slow.rs), a `--check` rc 0. Strażnik tego nie wykryje: check() porównuje SLOW_TESTS z artefaktami zbudowanymi z tej samej listy (suite_guard.rs, porównanie slow_listed z slow_files). Decyzja orkiestratora, jedna z dwóch: (i) przyjąć ręczne rozwiązanie konfliktu z dokumentacją jako odstępstwo od literalnego G2 dla wolnych testów (bez zmian kodu); albo (ii) rozbić suite_slow na kilka binariów wybieranych skrótem nazwy (literalne G2, ale sprzeczne z prośbą rundy 3 o jeden suite_slow i z osobnym krokiem w workflow). Rekomendacja Final Control: (i), z jawnym zapisem w README jako przyjętego ryzyka.
3. NAPRAW (wariant wskazany w zarzucie). Para przed/po nie została wykonana; G6 w raporcie jako NIEROZSTRZYGNIONE LOKALNIE. Zgodne z dopiskiem działu, runda 1, pkt 1. Bez deklaracji pozytywnej.
4. NAPRAW (komentarz). rust-engine.yml:150–151 zapisuje, że limit 90 min nie zmieniono i czeka na pomiar CI (G8). Limit bez zmian; nic do poprawki przed integracją.
5. NAPRAW (komentarz). generate.py:86–88 podaje źródło 230,0 s (suma 24 przypadków, 1 wątek, raport R1). Źródła (10-operator-r1.md) nie czytano, bo katalog raportów jest poza zakresem. Lokalny przebieg tutaj: binarka p6_d4_relief_seeds 175,33 s wall przy 4 wątkach na obciążonej maszynie, co nie przeczy wartości solo 230 s.

USTALENIA NIEZALEŻNE (Final Control):
- N1 (nit, nie blokuje): nowy plik generowany tests/suites/slow.rs ma 6 polskich komentarzy (teksty w generate.py render_group, ok. l. 187–193). Dispatch wymaga komentarzy w nowym kodzie po angielsku; bramka check-new-code-en działa w trybie warn i zwraca rc 0. Poprawka: angielskie teksty w render_group i jednorazowe przegenerowanie (zmieni 13 plików raz, bez wpływu na G1 w stanie ustalonym).
- N2 (nit, niezweryfikowane): generate.py:75 podaje „the next one 54.4 s”. Ta liczba nie została zmierzona w tej rundzie.
- N3 (informacja): merge wip wniósł 236 plików spoza allowlisty. Przyjęte dopiskiem działu 2; nie jest to zmiana tematu.

RUNDY: 3/5 (limit 5 nieprzekroczony).
BLOKADY: Brak blokad technicznych. Jedyna blokada merytoryczna: decyzja orkiestratora w zarzucie 2 (pkt a–b), potrzebna przed uznaniem G2 za spełnione dla wolnych testów. Dla G6 suma kroków i G8 czekają na push i CI po pushu.
NASTĘPNY KROK: (1) Decyzja orkiestratora w zarzucie 2 (wariant i albo ii). (2) Po decyzji: integracja tylko po zgodzie właściciela. (3) Push przez dział i CI po pushu (G8): suma kroków „All engine targets” + „Slow engine targets” wobec punktu odniesienia z dopisku działu, runda 1; czas Windows wobec limitu 90 min.
DEPLOY/PUSH: NIE WYKONANO
