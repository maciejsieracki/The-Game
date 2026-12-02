# #310 · Kontrakt wejść ekonomii po D1–D6

TEMAT: R-RUSTPORT-P6-310-KONTRAKT-WEJSC-EKONOMII-Q1
RUNDA: 1/5
DATA: 2026-12-02
DOMAIN: INFORMATIONAL
ŚCIEŻKA: B (odrębne role Codex)
MODEL + EFFORT per rola: Operator, Evaluator, Final Control gpt-6-luna high.

## WYZWALACZ

Zamknięcie ostatniego rozpoznania D4 przez niezależny Final Control w `424a31597` zamyka dowodowy zestaw D1–D6. Plan #310 pochodzi z bazy `55e00a164` i wprost zawiera hipotezy sprzeczne z nowymi próbami. Wymaga uzupełnienia przed wyborem pierwszej partii implementacyjnej. Priorytet 3D zachowuje W9 A. Ten węzeł nie używa Cargo, nie dotyka kodu W9 ani nie zajmuje slotu 3D.

## GOAL

Ustalić na bazie zatwierdzonych prób D1–D6 i bieżącego drzewa Rust faktyczny kontrakt danych potrzebnych do pierwszego wdrożenia #310, z zachowaniem bramki #304.

## KRYTERIA KOŃCA — binarne PRAWDA/FAŁSZ

Sprawdzić oryginalny plan `dyspozycje/rust-port/p6/EKONOMIA-STAN-PLAN.md` oraz po jednym terminalnym Final Control dla D1–D6, porównując z pinem WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75` i Rust `dc287e5411a1547a474e63bb9e00416fd304275d`. Dla każdego D zapisać zmierzone zachowanie, aktywnego producenta/konsumenta Rust lub statycznie potwierdzony jego brak, konsekwencję dla trwałości/wartości pochodnych lub danych statycznych i wymagany test przyszłego wdrożenia. Źródła z dokładnymi SHA i symbolami. Wskazać pierwszą bezkolizyjną partię etapu 0 lub dowód, że nie jest jeszcze kwalifikowalna. Zweryfikować to odczytem ścieżki zwykłej tury w Rust i kryteriów wejścia #304. Oddzielić fakty narzucone przez pin, nadal otwarte wybory implementacyjne i braki dowodowe. Bramki tego etapu to odczyt zakresu, spójność sześciu mapowań, zgodność planu testów oraz `git diff --check` w przypadku lokalnego zapisu. Brak bramki Cargo, bo wynik jest dokumentacją.

## ALLOWLISTA — nic poza tym

Tylko raporty i ewentualne krótkie dowody w tym katalogu przebiegu. Oryginalny plan i rejestr pozostają źródłami wejściowymi. Żadnego kodu, plików zapisów, zależności, workflow, `gra/`, pakowania ani publikacji.

## IZOLACJA

Dokumentacyjna baza `91b2e77030ec52fd2e4ef488c54ddd01e9419e59` na `codex/rust-port-queue`, następnie commit tego dispatchu. Odczyty przez `git show` lub API po SHA. Robocze artefakty w osobnych katalogach ról pod `run-310-kontrakt-20261202`; brak współdzielonego worktree zapisu, każdy członek zapisuje wyłącznie swój raport. Orkiestrator zapisuje przekazane raporty na gałęzi kolejki po weryfikacji zakresu i odczycie.

## REGUŁA PRZECIW SAMOOSZUKIWANIU

Znaleziony helper lub event `EconomyTick` nie jest dowodem produkcyjnego wykonania tyku. Wynik rozpoznania bez uruchomienia Rust nie staje się wynikiem testu Rust. Nie przenosić do planu pierwotnego założenia o odtwarzaniu tras wyłącznie z obecnego stanu, jeśli dowód pinu pokazuje trwały wpływ historii.

## PROCEDURA NAPRAWCZA PRZY FAIL

Evaluator wymienia braki i źródła. Obrona tego samego Operatora odpowiada per zarzut. Final Control niezależnie rozstrzyga. Kolejna runda wyłącznie na tym samym ID, maksymalnie 5; zażądany brakujący dowód ma być uzupełniony w odpowiadającym mu węźle.

## GRANICE I OBIEG

Zakres §9 normy procesu oraz pełny parytet wejść, także starszy zapis i właściciele inni niż gracz. Operator → Evaluator → warunkowa Obrona → niezależny Final Control → zapis dokumentacji na `codex/rust-port-queue` i odczyt. Wdrożenie #310 i podłączenie #304 są osobnymi tematami.
