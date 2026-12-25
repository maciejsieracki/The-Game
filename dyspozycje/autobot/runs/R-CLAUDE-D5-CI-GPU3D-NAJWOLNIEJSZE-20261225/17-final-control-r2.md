STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-NAJWOLNIEJSZE-20261225
GOAL: Strona przebiegu gpu3d pokazuje 10 najwolniejszych testów z czasem i ostrzega, gdy test przekroczy próg, zanim job zbliży się do limitu (bez zmiany testów, zestawu i surowości).
ZMIANY/COMMIT: Final Control nie zmienia kodu. Badany stan: d6671751df7047c9130cb9dd9d14de3046797157 (gałąź claude-wip/d5-gpu3d-wolne), merge-base z bazą 9acda14d3 potwierdzony. Zakres tematu (allowlista rundy 2): .github/workflows/tauri-gpu3d.yml, tools/gpu3d-czasy.mjs (+test, 5 próbek), tools/rust-testy-po-lint.mjs (+test), katalog runu. Raport zapisany jako nieśledzony plik w worktree tematu, bez commitu.
RUNDY: 2/5
DEPLOY/PUSH: NIE WYKONANO

## Metoda

- Worktree FC: detached na d6671751df (usunięty po badaniu). Cargo nie uruchomiono (cargo-locked-check wykonuje tylko `cargo metadata`); brak katalogu celu do usunięcia.
- Zmierzone na prawdziwych logach CI: 5 próbek z tools/gpu3d-czasy-probki oraz 6 pełnych logów zielonych przebiegów z listy N3 (pobrane przez gh api; wszystkie `conclusion=success`).
- Dwie symulacje mutacyjne na kopiach plików poza repo (przywrócenie błędu P1, mutacje skryptu pomiaru).
- Symulacja scalenia: `git merge-tree --write-tree aef7678ded d6671751df` (rc=0, bez konfliktów).

## K1: kryteria końca i ich pomiar

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| N1a: test bez zmian (zestaw, `--test-threads=1`, `REQUIRE_GPU=1`, `pipefail`, ten sam kod wyjścia) | `git diff 9acda14d3 HEAD -- .github/workflows/tauri-gpu3d.yml`: jedyna zmiana w linii cargo to potok `\| node … zmierz … \| tee`; env i polecenie cargo bez zmian; `set -eo pipefail` obecne w bazie i w HEAD | spełnione |
| N1b: skrypt kopiuje linie bez zmian | `node tools/gpu3d-czasy.mjs zmierz --czasy T < próbka`, 5/5 próbek: stdout bit w bit równy wejściu (135, 27, 165, 70, 16 linii), 1 rekord czasu na linię, stderr pusty | spełnione |
| N1c: kod wyjścia cargo przechodzi przez potok | `bash -c 'set -eo pipefail; { echo "running 1 tests"; exit 101; } 2>&1 \| node zmierz … \| tee …'` → rc=101 | spełnione |
| N1d: awaria skryptu nie zamienia czerwonego w zielone (i nie ukrywa wyniku) | EPIPE (czytelnik zamknięty): `cat próbka \| node zmierz … \| head -1` → node rc=1, potok rc=1 z pipefail; wynik czerwony, nie zielony | spełnione |
| N1e: log dla strażnika czytelny dla obecnych wyrażeń | strażnik z workflow (linie 185–209, po zdjęciu znaczników czasu i ANSI oraz linii echa skryptu) na prawdziwych logach 159706850953 i 159883020702: rc=0 w obu, 2 linie `e2e: name=` | spełnione |
| N2: 10 najwolniejszych (nazwa, s, udział), suma, build, czas do limitu; ::warning:: na test ponad próg i przy zapasie <10 min | podsumuj na 5 próbkach: tabela TOP-10 z s i % udziału, „Sum of test times", „Build (cargo Finished)", „time left"; ostrzeżenia: ok-adapter 3, urwany 3, wolny-wycinek 1 (jedno na test). Testy `raport`/`budżet` w 22/22 | spełnione |
| N3: próg z ≥3 zielonych przebiegów, opis zmierzone/przewidywane | `gh api …/runs/<id>` dla 6 przebiegów z nagłówka: wszystkie `success`. Mediany z 6 logów: window_frames_reach_the_screen 156,7 s (nagłówek: 157 s), po predykcji ×0,376: 58,9 s (nagłówek: ~59 s). Testy >30 s po predykcji: 1 (zakres ×0,34–0,45: 1–2), zgodnie z nagłówkiem. Oznaczenia MEASURED/PREDICTED obecne | spełnione |
| N4: test przerwany, zawieszony lub czerwony oznaczony w tabeli; przekroczenie czasu nie gubi wyników | próbki failed (FAILED w tabeli) i urwany (`interrupted`, dolna granica `>=`) zachowują się zgodnie z opisem; TSV dopisywany linia po linii, krok z `if: always()` i `continue-on-error`. Zachowanie `always()` po przekroczeniu `timeout-minutes` niezmierzalne lokalnie (patrz sekcja „Niezmierzalne") | spełnione (część CI-only osobno) |
| N5: lista testów ponad progiem dla D2 w raporcie (nazwa, plik:linia, czas, co test robi) | Element raportu tematu; Final Control nie czyta katalogu raportów (zasada zadania). Pomocniczo z 6 logów sprzed zmiany: testy >30 s (mediana): 9 (lista w sekcji „Niezmierzalne") | niezmierzalne przez FC (osobno) |
| N6: testy skryptu na próbkach prawdziwego logu: zwykły, linia adaptera między nazwą a ok, FAILED, ignored, urwany, brak testów; mutacja | Próbki obecne (6 plików, prawdziwe logi GitHub). `node --test tools/gpu3d-czasy.test.mjs`: 22/22. Mutacja 1 (czas od startu sekcji zamiast od poprzedniego końca): 7 testów czerwonych. Mutacja 2 (wyłączona gałąź linii adaptera): 2 testy czerwone | spełnione |
| N7: actionlint, node --test tools/*.test.mjs tools/i18n/*.test.mjs, rust-testy-po-lint, cargo-locked-check, mapa bramek, KOD-EN --base, git diff --check | actionlint (cały repo): rc=0. node --test: 387 pass / 0 fail. rust-testy-po-lint: violations=0 (testy 29/29). cargo-locked-check: naruszeń=0. bramki-przed-push --plan --base 9acda14d3: rc=0. check-new-code-en --base 9acda14d3: 0 trafień, 951 linii w zakresie. git diff --check 9acda14d3 HEAD: rc=0 | spełnione |
| P1: zegar przed checkoutem z istniejącym katalogiem | tauri-gpu3d.yml:144–146 `working-directory: ${{ github.workspace }}`. Mutant bez tej linii: guard rc=1 („Job clock start … src-tauri"). HEAD: violations=0. Zegar uruchomiony w katalogu bez src-tauri: rc=0, GPU3D_JOB_START zapisany | spełnione |
| P2: podsumowanie `always()`, jedno zdanie zamiast drugiego błędu, continue-on-error | tauri-gpu3d.yml:221–223 (`always()`, `continue-on-error: true`), wyjścia 228–239. Symulacja: brak tools/ → jedno zdanie, exit 0; pusty TSV → jedno zdanie, exit 0; TSV z wynikami → tabela | spełnione |
| P3: kontrola w istniejącym strażniku tools/ z testem, przegląd wszystkich workflow | Trzecia reguła w tools/rust-testy-po-lint.mjs (funkcja checkWorkingDirectory) z testami (29/29). Skan 28 jobów wszystkich workflow: 0 naruszeń. Mutacja (usunięcie working-directory z zegara): czerwone | spełnione |
| P4: lokalne uruchomienie kroków zegara i podsumowania w katalogu bez src-tauri i z nim | Zegar bez src-tauri: rc=0. Podsumowanie bez tools/, bez TSV, z TSV: zgodnie z oczekiwaniem (patrz P2) | spełnione |
| Reguła przeciw samooszukiwaniu: suma czasów = „finished in" z tego samego logu | Sześć pełnych logów zielonych przebiegów (sekcje wyników libtest): 5/6 różnica 0,00 s (np. 159706850953: 1138,8 s = 1138,8 s; 159883020702: 841,4 s = 841,4 s); 1/6 (159891157041): −2,43 s, różnica wypisywana przez skrypt | spełnione (różnica opisana) |
| Allowlista (runda 1 i rozszerzenie rundy 2) | Scalenie d6671751df z aef7678ded (merge-tree): 17 plików zmienionych względem wip, wszystkie w allowliście: tauri-gpu3d.yml, tools/gpu3d-czasy.mjs/.test.mjs, 5 próbek, tools/rust-testy-po-lint.mjs/.test.mjs, 7 plików katalogu runu | spełnione |
| Granice (R-PROC-AUTOBOT §9, dispatch) | `git diff 9acda14d3 HEAD -- gra/ WERSJE.md`: 0 linii. Brak push, PR, merge, rerunu CI i npm. Pliki frontend-v2.yml i rust-engine.yml niezmienione względem bazy | spełnione |
| Teksty i komentarze po angielsku (nowy kod) | KOD-EN --base 9acda14d3: 0 trafień | spełnione |

## Niezmierzalne przez Final Control (osobno, z powodem)

1. N5 (lista testów ponad progiem dla D2 w raporcie): element raportu tematu, a Final Control nie czyta katalogu raportów. Pomocniczo, z 6 logów sprzed zmiany (mediany, s): window_frames_reach_the_screen_without_leaving_the_gpu 156,7; bars_of_every_drawn_frame_face_the_camera_like_the_web 67,6; render_payload_fog_tests::fog_payload_size_on_islands_easy_start 63,4; render_payload_fog_tests::fog_payload_size_on_continents_from_start_to_long_scouting 59,2; several_buttons_work_like_in_the_web 54,9 (4 przebiegi); resize_leak_tests::battle_window_changes_free_gpu_resources 44,8; moved_camera_changes_the_battle_picture 37,0; siege_tests::storm_with_a_catapult_runs_from_the_start_to_the_map 34,0; e2e_tests::new_game_move_end_turn_frames 33,3. Lista do porównania z raportem tematu.
2. N4, zachowanie `if: always()` po przekroczeniu `timeout-minutes` (GitHub anuluje job): tylko pierwszy przebieg CI.
3. Zarzut 6 (a) `$GITHUB_WORKSPACE` przed checkoutem, (b) `always()` po anulowaniu przez timeout, (c) `always()` po nieudanym checkoutie: wyłącznie CI. Zgodność nagłówka (wartości PREDICTED) z pierwszym pomiarem: wyłącznie CI.

## Ocena zarzutów

1. ODDAL (poza tematem, pre-existing, osobny temat). Fakt potwierdzony: .github/workflows/frontend-v2.yml:262–266 (nazwa w 262, run w 266; zarzut podaje 262–268) to krok `if: always()` bez working-directory, po checkoucie w linii 93; domyślny katalog `src-tauri/frontend-v2` ustawiony w linii 89. Plik nie zmieniony względem bazy. Proponowana poprawka `working-directory: .` jest błędna: tools/check-frontend-ci-paths.mjs nie istnieje w korzeniu repo (jest w src-tauri/frontend-v2/tools/), więc `node tools/check-frontend-ci-paths.mjs` kończy się brakiem modułu. Poprawny wariant wymaga zmiany ścieżki i sprawdzenia, skąd skrypt czyta pliki; to zmiana allowlisty, decyzja orkiestratora (nie wymaga decyzji właściciela gry). Ten temat nie może go wykonać bez wyjścia poza allowlistę. Etykieta „DO DECYZJI CZŁOWIEKA" z odpowiedzi może zostać, jeśli orkiestrator uzna to za decyzję procesową.
2. ODDAL (pre-existing, osobny temat). Fakty potwierdzone: rust-engine.yml:103, 107 (job linux, domyślny katalog rust-port/engine ustawiony w linii 38, checkout w 59), 149 (job i18n), 219, 223 (job windows, checkout w 175); rust-renderer.yml:337 i 354 (job web-compare, katalog rust-port/renderer, checkout w 200), `if: success() || failure()` w liniach 338 i 355 bez steps.rust.outcome. Oba pliki niezmienione przez ten temat względem bazy (rust-engine.yml: 0 linii różnicy; rust-renderer.yml: różnica tylko przez wip).
3. ODDAL (informacja dla integracji, bez zmiany tematu). Potwierdzone: względem e26650494 różni się tylko dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md (10+/10−). Względem aef7678ded różnią się tylko rust-renderer.yml (94 linie) i ZADANIA-DZIALOW.md (24 linie); pozostałe cztery pliki są identyczne. Symulacja scalenia z aef7678ded daje 17 plików i +1662/−2, bez konfliktów, bez zmian w rust-renderer.yml i ZADANIA. Wniosek dla integracji: scalać (merge), nie kopiować plików. Kopia pliku z tego brancha cofnęłaby zmiany wip w rust-renderer.yml. Osobno: gałąź zawiera też nie-scalające commity innych tematów (run-y MSRV i WEB-COMPARE-CHECKOUT, rejestry); po scaleniu z wip nie wnoszą zmian, bo są już w wip.
4. NAPRAW (zrobione w d6671751df). Reprodukcja EPIPE potwierdzona: rc=1. Komentarze tools/gpu3d-czasy.mjs:7–12 i .github/workflows/tauri-gpu3d.yml:170–173 opisują to poprawnie.
5. NAPRAW (zrobione w d6671751df). tauri-gpu3d.yml:233: „Timing summary skipped: node is not on PATH." Stary tekst nie występuje w tools/ ani w workflow.
6. ODDAL (tylko CI). Nie da się zamknąć lokalnie; kod bez zmian. Zob. sekcję „Niezmierzalne", punkt 3.

## Uwagi nie-blokujące (nie wymagają kolejnej rundy)

- .github/workflows/tauri-gpu3d.yml:218: „the workspace always exists" to twierdzenie niezweryfikowane (pkt 6a). Propozycja na przyszłość: „the workspace normally exists; confirmed on the first run". Nie blokuje.
- Brak bramki w tools/bramki-przed-push.map.json dla tools/gpu3d-czasy*.mjs: plan wypisuje je jako „Bez bramki (sprawdź ręcznie)". Pozycja D5-81 (BRAMKI-GPU3D-LOKALNIE) w rejestrze jest osobnym tematem, więc to zgodne z planem.
- Próg 30 s jest predykcją (współczynnik ×0,376 zmierzony lokalnie na 4 współdzielonych rdzeniach). Nagłówek to oznacza. Pierwszy przebieg CI powinien to zweryfikować.
- Czas do limitu liczy się od pierwszego kroku joba (GPU3D_JOB_START), bez czasu kolejki i konfiguracji runnera; zapas jest więc lekko zawyżony. Komentarz opisuje to pośrednio; nie blokuje.

## Werdykt

PASS-WITH-NOTES. defenseNeeded=false. Wszystkie kryteria K1 mierzalne lokalnie są spełnione. Zakres zmian mieści się w allowliście, a scalanie z aktualnym wip jest czyste. Punkty CI-only i N5 (raport) są wymienione osobno.

NASTĘPNY KROK: orkiestrator integruje d6671751df przez scalenie z wip (aef7678ded), nie przez kopię plików. Po pierwszym przebiegu CI odczytać punkty 6a–6c, zgodność nagłówka i zachowanie po timeoucie (N4). Osobne tematy: (i) krok reads w frontend-v2.yml po nieudanym checkoutie (zarzut 1), (ii) kroki success()||failure() w rust-engine.yml i rust-renderer.yml po checkoutie (zarzut 2), (iii) D5-81 bramka map dla gpu3d-czasy. Tego tematu nie dotyczy.

DEPLOY/PUSH: NIE WYKONANO
