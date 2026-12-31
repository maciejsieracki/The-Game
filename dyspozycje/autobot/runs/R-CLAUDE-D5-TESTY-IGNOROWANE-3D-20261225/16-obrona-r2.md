# 16-obrona-r2 — R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręcznie uruchamiany przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera, a strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary.
ZMIANY/COMMIT: kod i workflow w commicie `57b592d35a` (baza rundy 2: `18c846a038`). Pliki: `tools/ignorowane-testy.mjs`, `tools/ignorowane-testy.test.mjs`, `tools/ignorowane-testy-lista.json` (+14 linii pola `linia`, tylko te linie), `.github/workflows/tauri-gpu3d.yml` (tylko dwa komentarze w jobie `ignorowane`). Commit tego raportu jest kolejny (pole `commit` w odpowiedzi strukturalnej). Bez zmian w kodzie Rust, `Cargo.toml`, `Cargo.lock`, `gra/`. `git add` konkretnych plików, bez `git add -A`. Pliki `11-evaluator-r1.md`, `13-final-control-r1.md`, `15-evaluator-r2.md` są nieśledzone i nie zostały dodane do commitu (cudze wytwory).

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — `--tylko` z nieznanym id kończy się rc 2 przed jakąkolwiek budową. Funkcja `wybierzTesty(lista, args)` w `tools/ignorowane-testy.mjs` (wiersz 328) i wywołanie w `main()` (`if (wybor.blad) … return 2`). Dowód: `node tools/ignorowane-testy.mjs --uruchom --tylko T99` → stderr `ignorowane-testy: --tylko T99: nie ma takiego id na liscie (dostepne: T01, …, T14)`, rc 2 (przed poprawką: rc 0, „0 z 0 zielone”). Naprawiono też przypadek pokrewny: `--tylko` bez wartości (albo z kolejną flagą jak `--root`) dawał pusty filtr i uruchamiał wszystkie testy; teraz rc 2. Testy: `wybierzTesty: an unknown or missing --tylko id…` i `main: --uruchom --tylko with an unknown id exits 2 before any build` w `tools/ignorowane-testy.test.mjs`.

2. PRZYJMUJĘ — sekcja każdego testu jest dopisywana do `$GITHUB_STEP_SUMMARY` po jego zakończeniu (hook `naWynik` w `uruchomWszystkie`, `emit` w `main()`), a przed startem testu dopisywana jest linia `W toku: Txx …` (hook `przed`). Przerwany job pokazuje ukończone testy i test, który był w toku. Dowód z przebiegu: (a) fałszywy crate z dwoma testami `#[ignore]` i jednym integracyjnym, rc 1, w sumarycznym pliku kolejno: `W toku: T01 …`, `### T01 … OK`, `W toku: T02 …`, `### T02 … FAIL`, `W toku: T03 …`, `### T03 … OK`, potem `Wynik: 2 z 3 zielone.`; (b) prawdziwy test T04 przez runner (sekcja w `$GITHUB_STEP_SUMMARY`, patrz zarzut 3). Test kolejności: `uruchomWszystkie: the hooks run before each test and after each result, in order`. Komentarze w `tauri-gpu3d.yml` (wiersze 273–289) opisują nowe zachowanie; sama zmiana komentarza nie była jedyną zmianą.

3. PRZYJMUJĘ — binarka testu jest brana z `cargo test --no-run --message-format=json` (`wybierzBinarke`, dokładnie jeden artefakt z `profile.test === true`; zero lub dwa daje błąd grupy), a każdy test uruchamiany jest bezpośrednio: `time timeout --kill-after=30 <limit> <binarka> --ignored --exact <nazwa> --nocapture --test-threads=1`, bez cargo w mierzonym kroku. Dowód: (a) prawdziwy `cargo test --locked --features gpu3d --lib --no-run --message-format=json` w worktree zwrócił rc 0 i dokładnie jeden artefakt testowy: `civ_desktop_lib-6da92527821b2243` (kind `staticlib, cdylib, rlib`); (b) prawdziwy przebieg `--uruchom --tylko T04` (test bez GPU, `map_ui_cost_168x120`): wynik OK, real 35.9 s, user 35.6 s, a cały wywołany proces runnera 51 s (kompilacja i sprawdzenie cargo poza mierzonym czasem). Wynik T04 zapisany w sumarycznym pliku pod sekcją `### T04`. Testy kodu z listy nie czytają zmiennych `CARGO_*` w czasie działania (`env!("CARGO_MANIFEST_DIR")` w `siege_tests.rs:1580` jest czasu kompilacji), więc bezpośredni start binarki nie zmienia ich środowiska. Pomiary T01–T14 z `14-operator-r2.md` (m.in. T01 85.2/128.4) były zmierzone starą metodą i są nieważne; patrz BLOKADY.

4. PRZYJMUJĘ — każdy wpis listy ma pole `linia` (liczba całkowita ≥ 1, sprawdzana w `sprawdzListe`) i `porownaj()` porównuje je z linią `#[ignore]` z kodu. Wartości wyznaczył parser strażnika, nie ręcznie: T01 2577, T02 3159, T03 648, T04 622, T05 4287, T06 4829, T07 5204, T08 1139, T09 1832, T10 2606, T11 111, T12 252, T13 193, T14 240. Wszystkie 14 wartości zgadza się z liniami podanymi w zarzucie 4 (np. T03 `resize_leak_tests.rs:648`). Dowód: `node tools/ignorowane-testy.mjs --straznik` → rc 0 („14 #[ignore] w zrodle, 14 wpisow na liscie, wszystkie z powodem”). Mutacja M3 (pusta linia nad T08 w kopii `siege_tests.rs`) → rc 1 z komunikatami `T08 … linia na liscie 1139, w kodzie 1140 (zaktualizuj pole linia)`, `T09`, `T10`. Koszt, który przyjmuję świadomie: każda edycja nad `#[ignore]` w tych plikach czerwieni strażnika do czasu zaktualizowania pola `linia`. Komunikat wskazuje wpis i nową linię.

5. PRZYJMUJĘ — `znajdzIgnorowane` rozbija atrybuty na początku linii (`czytajAtrybuty`, dopasowanie nawiasów z uwzględnieniem literałów), więc `#[test] #[ignore = "x"]` i `#[ignore = "x"] fn f() {}` są wykrywane. `#[cfg_attr(…, ignore)]` jest wykrywany i daje czerwień `#[cfg_attr(..., ignore)] nie jest obslugiwany, uzyj #[ignore = "..."]`, bo jego powodu nie da się sprawdzić. Literał `"#[ignore]"` w tekście nie jest wykrywany (test `znajdzIgnorowane` z `let s = "#[ignore]";`). Mutacje na kopii prawdziwych źródeł: M1 (`#[test] #[ignore = "mut"]` na nowej funkcji w `scene.rs`) → rc 1 `#[ignore] spoza listy`; M2 (`#[cfg_attr(feature = "gpu3d", ignore = "mut")]`) → rc 1. Aktualnie w repo nie ma żadnego takiego przypadku (strażnik: 14/14).

6. PRZYJMUJĘ (korekta raportu) — G3 jest spełnione wariantem z istniejącym plikiem: `.github/workflows/tauri-gpu3d.yml` ma już `workflow_dispatch` z wejściem `testy_ignorowane` (wiersze 111–113), a job `ignorowane` działa tylko dla `github.event_name == 'workflow_dispatch' && inputs.testy_ignorowane` (wiersz 278). Nie ma w tym DECISION_REQUIRED i nie ma podstaw do „prawdopodobnie 404”, zgodnie z dopiskiem działu w `00-dispatch.md` (runda 2) i z odczytem API podanym przez Evaluatora (sukcesy `tauri-windows.yml` na gałęziach spoza main). Polecenie uruchomienia, do wykonania przez dział po wypchnięciu gałęzi `-fc`: `gh api -X POST repos/maciejsieracki/The-Game/actions/workflows/tauri-gpu3d.yml/dispatches -f ref=<nazwa wypchniętej gałęzi -fc> -F 'inputs[testy_ignorowane]=true'`. Tej komendy nie uruchamiałem (bez push, zgodnie z granicami). Nie sprawdzałem ponownie odczytu API; powołuję się na odczyt Evaluatora.

7. PRZYJMUJĘ (korekta raportu) — stub `src-tauri/frontend-v2/dist/index.html` nie jest wymagany. Dowód: w worktree (bez katalogu `src-tauri/frontend-v2/dist`, `ls` → brak) `cargo test --locked --features gpu3d --lib --no-run` przeszedł z rc 0 („Finished `test` profile [unoptimized] target(s) in 6m 13s”). `src-tauri/build.rs` to `tauri_build::build()` i nie odwołuje się do `dist`. Wpis o stubie w `14-operator-r2.md` (sekcja ZMIANY) jest błędny i nie powinien być traktowany jako wymóg.

8. PRZYJMUJĘ (wynik brakującego merge-tree) — `git merge-tree --write-tree 18c846a038 a0912113f` (baza rundy) → rc 0, drzewo `483c60f3…` (wynik Evaluatora, potwierdzony). `git merge-base --is-ancestor a0912113f e5fad4d3f` → przodek (poz. 74 już jest na wip). Po poprawce, na commicie kodu: `git merge-tree --write-tree 57b592d35a a0912113f` → rc 0, drzewo `47b0d01063209c155fe693cfbc5aa04a0cf994e0`.

9. PRZYJMUJĘ (korekta opisu) — `tools/i18n/check-new-code-en.mjs --mode error --base 38e8e9e92670a0f6cf8d06c431334b120f4475d9` na commicie kodu: rc 0, `0 hit(s); 24 warning(s)`. Wszystkie 24 ostrzeżenia są w nowych plikach tego tematu: 14 w `tools/ignorowane-testy.mjs`, 10 w `tools/ignorowane-testy.test.mjs`. Słowa: `sprawdz` ×10, `brak` ×10, `wczytaj` ×3, `usun` ×1 (polskie identyfikatory i literały komunikatów). Nieblokujące. Komentarze w kodzie są po angielsku. Nie zmieniałem nazw identyfikatorów w tej rundzie (nit).

## KOREKTY DO 14-operator-r2.md (wiążące zamiast tamtego tekstu)

- STATUS i BLOKADY pkt 1: G3 nie jest DECISION_REQUIRED; spełnione wariantem z zarzutu 6.
- ZMIANY: stub `frontend-v2/dist` nie jest wymagany (zarzut 7).
- merge-tree z poz. 74: wynik w zarzucie 8.
- KOD-EN: 24 ostrzeżenia w nowych plikach tematu, nie w starszych liniach (zarzut 9).
- Pomiary T01–T14: nieważne metodycznie (kompilacja w mierzonym czasie, zarzut 3).

## NOWE USTALENIA (poza dziewięcioma zarzutami, naprawione w tej rundzie)

A. `--tylko` bez wartości uruchamiał wszystkie testy z rc 0 (naprawione w zarzucie 1).

B. Pomiary w tej samej linii co prefiks libtest były gubione. Z `--nocapture` libtest pisze `test <nazwa> ... ` przed własnym `println!`, a stary filtr usuwał całą linię. Surowe wyjście (`cat -A`): `test tests::perf_fake ... median 1.5 ms` i potem `ok`. Naprawiono: `liniePomiaru` zachowuje tekst po prefiksie i odrzuca samo `ok`/`FAILED`/`ignored` oraz linie statusu. Dowód: przed poprawką w sekcji T01 nie było `median 1.5 ms`, po poprawce jest. Testy: `liniePomiaru: keeps a measurement…` i `sekcjaTestu: a measurement printed on the test-name line…`.

C. Strażnik pracuje na zawartości plików, nie na gałęzi. Wszystkie 14 wpisów sprawdzono na kopii prawdziwych źródeł (mutacje M1–M4, patrz zarzuty 4–5).

## TESTY (wyniki w tej rundzie)

- `node --test tools/ignorowane-testy.test.mjs`: 33 z 33 zielone.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 516 z 516 zielone, rc 0 (w tym testy bramek i mapy K2).
- `node tools/ignorowane-testy.mjs --straznik`: rc 0, 14 wpisów, wszystkie z powodem i zgodną linią.
- `--uruchom --tylko T99`: rc 2.
- Mutacje na kopii prawdziwych źródeł: M1 rc 1, M2 rc 1, M3 rc 1 (T08, T09, T10 — przesunięcie linii), M4 (usunięty atrybut T11) rc 1 „wpis z listy bez #[ignore]”; po przywróceniu rc 0.
- Fałszywy crate z testami (lib OK, lib FAIL, integracyjny OK): rc 1, sekcje i linie „W toku” jak w zarzucie 2; pomiar `median 1.5 ms` obecny.
- Prawdziwy `cargo test --locked --features gpu3d --lib --no-run --message-format=json` (src-tauri): rc 0, jeden artefakt testowy (zarzut 3), bez katalogu `dist` (zarzut 7).
- Prawdziwy `--uruchom --tylko T04`: rc 0, real 35.9 s, user 35.6 s, sekcja w `$GITHUB_STEP_SUMMARY`.
- `actionlint .github/workflows/tauri-gpu3d.yml`: rc 0.
- `git diff --check`: czysto.
- KOD-EN na commicie kodu: rc 0, 0 hit, 24 nieblokujące ostrzeżenia (zarzut 9).
- `git merge-tree` z poz. 74 na commicie kodu: rc 0, czysto (zarzut 8).
- Usunięto katalog `.target` po bramkach (nie zostawiono `src-tauri/target`). Usunięto też tymczasowe kopie w scratchpadzie.

## BLOKADY

- Pełny przebieg wszystkich 14 testów na lavapipe nie został wykonany w tej rundzie (czas i koszt CPU na 4 współdzielonych rdzeniach; w tej rundzie zmierzony jest tylko T04 jako dowód ścieżki). Pomiary G2 z `14-operator-r2.md` są nieważne metodycznie i trzeba je powtórzyć nową metodą przed READY_FOR_DEPLOY. Testy GPU (T01, T02, T03, T09) nie były uruchamiane w tej rundzie.
- Ręczne uruchomienie joba na GitHubie (zarzut 6) wykona dział po wypchnięciu gałęzi; nie wykonano.

RUNDY: 2/5
NASTĘPNY KROK: Evaluator, runda 3: sprawdzić zarzuty 1–9 na commicie `57b592d35a` i commicie raportu; ocenić, czy powtórka pełnego przebiegu G2 jest wymagana przed Final Control.
DEPLOY/PUSH: NIE WYKONANO
