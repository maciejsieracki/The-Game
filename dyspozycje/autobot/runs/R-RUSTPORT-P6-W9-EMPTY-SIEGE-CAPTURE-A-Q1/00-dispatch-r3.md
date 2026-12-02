# W9 A · Wznowienie bramek na zachowanym kandydacie

TEMAT: R-RUSTPORT-P6-W9-EMPTY-SIEGE-CAPTURE-A-Q1
RUNDA: 3/5
DATA: 2026-12-02
DOMAIN: GAME
ŚCIEŻKA: B (odrębne role Codex)
MODEL + EFFORT podstawowych ról: Operator, Evaluator, Final Control gpt-6-luna high.

## WYZWALACZ

Próba 1 zakończyła się przerwą środowiska `32374753`. Próba 2 pozostawiła kandydata `eb038e48ca78d9882454f73165bdce1ac6c2f2ea`, zielony celowany most i czerwoną mutację. Poprzedni wykonawca przestał odpowiadać przed odczytem końca pełnego Cargo i Clippy. Odtworzono toolchain 1.97.0 z pięciu archiwów zgodnych z SHA-256 manifestu; `rustc 2d8144b78`, `cargo c980f4866`. Stary proces ani pliki wyniku nie są osiągalne z obecnego środowiska. Zdalny odczyt kandydata i `parity-v2` zgodny, bez nowszego raportu. Dwie rozpoczęte próby pozostają w liczniku. Jedyny slot 3D i Cargo wracają do W9 A.

## GOAL

Na starcie produkcyjnego oblężenia bez obrońców zakwalifikować tak jak pin możliwość przejęcia miasta, gdy machina jest gotowa lub już w rosterze atakujących. Wznowienie potwierdza istniejący kod na zachowanym SHA.

## BRAMKI

Warunki funkcjonalne i scenariusze z `00-dispatch.md`. Odczytać repo i porównać obydwa bloby z `eb038e48ca`. W odtworzonym czystym sparse worktree wykonać `fmt --all -- --check`, celowany test mostu, cały `test --offline --locked --all-targets --no-fail-fast` i `clippy --offline --locked --all-targets -- -D warnings`. Fetch i wygenerowanie jednego roboczego locka przed trybem offline, jeżeli upstream tego locka nie śledzi. Zapisać wersje, wygenerowany SHA-256 locka oraz komendy, kody wyjść i SHA-256 pełnych logów. Sprawdzić również dowód czerwonego testu, mutacji i sondy WEB z zapieczętowanego kandydata. Błąd środowiska udokumentować niezależnie od GAME; rozstrzygnąć błąd brakujących ścieżek jako preflight i ponowić wyłącznie w tej samej roli. Nie zaliczać fragmentu logu jako pełnej bramki.

## ALLOWLISTA I IZOLACJA

Dokładny kandydat `eb038e48ca78d9882454f73165bdce1ac6c2f2ea`, bez edycji źródeł i bez aktualizacji starego kandydata. Oddzielny detached worktree `run-w9-a-r3-20261202` i jego osobne Cargo home, target, logi w scratch. Przed startem przestrzeń engine ≥8 GB, potwierdzenie refa, czystego drzewa i brak innego wykonawcy. Wersjonowane pliki po tej próbie wyłącznie raport i logi w katalogu runu. Lokalnego `Cargo.lock`, jeśli niewersjonowany, nie commitować. Operacje Cargo sekwencyjne, jeden proces na wolumenie. W7 i pozostałe kroki Cargo po zwolnieniu slotu.

## REGUŁA PRZECIW SAMOOSZUKIWANIU

Zachowana czerwień/zieleń i ponowiona sonda WEB nie zastępują końcowego kodu pełnego przebiegu ani Clippy. W9 A to kwalifikacja, nie przejęcie miasta. Konflikt z zamrożonym #422 trzeba sprawdzić ponownie przed integracją, bez automatycznego rozwiązywania.

## PROCEDURA NAPRAWCZA I OBIEG

Mierzalne braki i rozróżnienie INFRA/GAME. Ten sam ID, max 5 rund. Operator → niezależny Evaluator → warunkowa Obrona → niezależny Final Control → dopiero wtedy kwalifikacja do integracji. #422 i Z1 pozostają odrębnymi bramkami, produkcyjne wydanie i P11 bez zmian.
