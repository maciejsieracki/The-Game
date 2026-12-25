# FINAL CONTROL, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-OBLEZENIE-BUDOWA-20261224
GOAL: Okno map3d pokazuje pulsujące znaczniki oblężenia oraz podświetlenie i duchy trybu budowy tak jak web, gdy dostanie tryb i heks pod kursorem.
ZMIANY/COMMIT: 80c12ddbbc1a1fa2ed4c0343672e18fd097c1a84. Merge-base z bazą = 356e5aeca3e5c6a8535886ea53f236130a96d074 (zgodna z dispatchem). Zmienione: build_ghost.rs (nowy), mod.rs, runtime.rs i scene.rs w src-tauri/src/gpu3d/ oraz 00-dispatch.md. Wszystko w allowliście; gra/ bez zmian.

## Zarzuty
Brak zarzutów, więc nie ma czego orzekać. Własna kontrola nie znalazła wady do naprawy.

## Kryteria końca
Pomiary na świeżym worktree 80c12ddbb. „Testy tematu” = `gpu3d::build_ghost::tests`, uruchomione w pełnym `cargo +1.100.1 test --features gpu3d --lib`.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Puls oblężenia | `siege_marker_pulses_with_the_loop_clock` porównuje chwile 1,4 s i 2,0 s z wzorem 0,78+0,22·sin(3,2t) i 0,82+0,18·sin(2,4t); wzór zgodny z pinem (siegeMarker.ts:232-239, czas w sekundach main.ts:44059). Zielony. Mutacja „brak pulsu”: 2 testy czerwone. Bez oblężenia plan klatki to `Present` (`no_pulse_without_a_siege_or_under_a_battle`); mutacja „klatki zawsze”: 3 czerwone. Dane znacznika przebudowane 1 raz mimo wielu klatek | spełnione |
| 2. Tryb + heks według tabeli z weba | Testy miasta, ulepszenia, cudu, kopalni i drogi zielone. Wartości porównane z pinem: main.ts:15712-15725 (0,52 / 0,32, 0x224422 / 0x552222), 15816-15915, 16351-16396. Mutacje „miasto zawsze zielone”, „kopalnia bez warstwy”, „duch poza mapą” czerwone. Droga: duch równy modelowi z maską `compute_road_mask` i różny od maski 0 | spełnione |
| 3. Znikanie i liczniki | `marks_end_with_the_mode_and_are_built_only_on_a_change`, `mode_belongs_to_one_game` i porównanie klatek bitwy zielone. Mutacje „duch po zamknięciu” (3 czerwone) i „duch przy każdym ruchu” (1 czerwony). Ruch kursora nie zwiększa licznika klatek silnika. Zmiana wyboru: heksy zmieniają się od razu, duch przy następnym ruchu, tak samo jak w webie (main.ts:26733-26741 nie woła `removeBuildGhosts`) | spełnione |
| 4. Dowód obrazowy | 13 klatek z `World::render` (`CIV_GPU3D_BUILD_DIR`), 8 obejrzanych: warstwa kopalni, duch kopalni, duch farmy, oba duchy miasta, oblężenie 1,4 s i 2,5 s (pierścień wyraźnie większy). Bez wejścia: własny test, ta sama klatka 1280x800 na e705acca7 i 80c12ddbb, start gry i gra z miastem, sumy pikseli identyczne (3643c63ce8fa0919, 671ac84e925eb4e0). Mutacja „render bez trybu” czerwona | spełnione |
| 5. Opis dla D2 | `grep "dla D2"` w 10-operator-r1.md: sekcja jest; komunikat `buildMode`, pola, wartości trybu i chwile wysłania zgodne z `FromMain` i testem `messages_of_main` | spełnione |
| 6. web_compare bez zmian | `git rev-parse <sha>:rust-port` dla bazy i stanu końcowego: to samo drzewo 7c53e0a919b8. Renderer bez zmian, więc warunek pełnej listy scen nie zachodzi; scen nie uruchamiałem | spełnione |

Kryteria niemierzalne: brak. Dopisków kolejnych rund w dispatchu nie ma.

## TESTY
- fmt --check, clippy `--all-targets -D warnings` (1.100.1, gpu3d), `cargo +1.88 check --locked --all-targets`: zielone.
- test --lib z gpu3d: 283 zielone, 0 czerwonych, 7 pominiętych; żaden test nie zgłosił braku GPU.
- 9 własnych mutacji: wszystkie czerwone. Oprócz wymienionych: „plan bez przerysowania” (2 czerwone).
- bramki-przed-push, szybkie: zielone; git diff --check czysty.
- NIE URUCHOMIONO: testy rust-port/client i renderer (drzewo rust-port identyczne z bazą), bridge-contract-cjs i bramki tylko-CI.

## Uwagi bez poprawki
1. Gracz zobaczy puls oblężenia od razu. Trybu budowy nie zobaczy, dopóki `main` (D2) nie wyśle `buildMode`.
2. Duch kopalni jest na klatce dowodowej prawie niewidoczny: 183 zmienione piksele, zasłania go jednostka i zbocze. Model i położenie liczy niezmieniony kod renderera.
3. Wywołanie `pulse_plan` w `thread_main` pilnuje tylko sprawdzenie tekstu źródła, bo pętla wymaga powierzchni okna. Sama funkcja jest testowana.
4. Przebieg kontroli: szukając opisu dla D2 (kryterium 5), wyświetliłem też dalszą część raportu Operatora (uwagi i testy), choć katalogu raportów miałem nie czytać. Wyniki w tabeli pochodzą z moich własnych pomiarów; część mutacji pokrywa się z listą Operatora.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
