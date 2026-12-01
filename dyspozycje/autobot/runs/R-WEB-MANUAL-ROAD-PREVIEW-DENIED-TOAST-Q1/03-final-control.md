# Final Control — R-WEB-MANUAL-ROAD-PREVIEW-DENIED-TOAST-Q1

**STATUS: FAIL — return to Operator for round 2.**
**DOMAIN:** GAME / UI
**MODEL + EFFORT:** Final Control Codex `gpt-6-luna` / `high`
**RUNDA:** 1
**CANDIDATE:** `R-WEB-MANUAL-ROAD-DRAG-TOOLTIP-Q1` at `4785296f7dd4bcb12ab027be42f733d3bea4b252`
**CODE COMMIT:** `3b5573a1ce0820aee2f9eb9918b7dae6adb2eb20`
**BASELINE:** `main` at `b6e86da1de42c81195bbaddede6d403653ea1f42`

## Zakres i pochodzenie

Diff kandydata względem wskazanego `main` dodaje w `gra/src/main.ts` warunek, który po aktualizacji podglądu trasy ukrywa jednopólkowy ghost/chip i kończy obsługę hovera, gdy aktywny jest drag drogi z własnego miasta. Zmienia też asercję w `gra/tools/manual-road-city-drag-test.cjs`. Pozostałe warunki wyznaczania trasy i wysyłania odcinków przez zwykły `createBuildRequest`/`applyBuildRequest` są poza zmianą.

Weryfikowałem bezpośrednio kandydaturę w checkoutcie, nie tylko raport Evaluatora. Zdalny odczyt przed pracą potwierdzał `origin/R-WEB-MANUAL-ROAD-DRAG-TOOLTIP-Q1` = `4785296f`; `main` = `b6e86da1`. Kanoniczny `00-dispatch.md` dla ID `R-WEB-MANUAL-ROAD-PREVIEW-DENIED-TOAST-Q1` nie istnieje ani na kandydacie, ani w aktualnym drzewie intake `codex/auto-infra-roads-frontier-intake` (`2a6cecd4`). Intake `KOLEJKA-PRZEJECIA-20261130.md` zawiera jednak opis tematu i wymagane przypadki. Bez dispatchu nie da się potwierdzić jego kanonicznego GOAL, allowlisty ani kryteriów binarnych.

## Niezależne kontrole

- `node gra/tools/manual-road-city-drag-test.cjs` — PASS: syntetyczna geometria trasy, brak trasy przez wodę/lukę terytorium, odrzucenie miasta źródłowego jako celu oraz obecność powiązań w kodzie.
- `node gra/tools/road-build-player-parity-test.cjs` — PASS, 17 OK / 0 FAIL.
- `node gra/tools/roads-city-links-only-test.cjs` — PASS, 57 OK / 0 FAIL.
- `node ./node_modules/typescript/bin/tsc --noEmit --pretty false` z katalogu `gra/` — PASS.
- `git diff --check b6e86da1..HEAD` — FAIL: zgłasza końcowe białe znaki w nagłówkach i wierszu obiekcji raportu `02-evaluator.md`.
- Niezależny przegląd: poprawna trasa do własnego miasta nadal ustawia podgląd przed ukryciem chipu; nieprawidłowy lub obcy cel czyści podgląd trasy; zwykła budowa po pojedynczym kliknięciu nadal dochodzi do istniejącej ścieżki kliknięcia. To są ustalenia z kodu, nie z odtworzonego gestu.

## Bramka testu UI i odporność testu

Wymagana przez proces kontrola nietautologiczności nie przechodzi: usunąłem tymczasowo z bloku kandydata instrukcję `ghostChip.style.display = 'none'` i ponownie uruchomiłem `node tools/manual-road-city-drag-test.cjs`. Test mimo mutacji nadal zwrócił PASS. Przywróciłem plik źródłowy bez zmian. Asercja regexowa jest zbyt szeroka i może dopasować ukrycie chipu poza blokiem badanego warunku, więc obecnie nie chroni poprawki przed regresją.

Nie uzyskałem zrzutu z żywego Chromium dla stanu przed ani po zmianie. Próba dostępu do CUA zakończyła się błędem środowiska `gaas-browser node_repl sandbox cannot be disabled`; w dostępnej przestrzeni nie było osobnej sesji gry. Raport Evaluatora także potwierdza brak nowego testu live na kandydacie. Wymagane przypadki: poprawna trasa, obcy/nieprawidłowy cel i zwykłe kliknięcie pozostają więc niepotwierdzone w przeglądarce. Nie zaliczam ich na podstawie testu źródłowego ani wcześniejszego zrzutu sprzed poprawki.

## Werdykty i dalszy krok

Evaluator nie zgłosił ponumerowanych obiekcji wymagających Obrony. Niezależna kontrola końcowa znalazła jednak bramki blokujące:

| # | Ustalenie Final Control | Werdykt | Wymagana czynność |
|---|---|---|---|
| 1 | Dispatch dla ID nieobecny na kandydacie i intake; GOAL/allowlista nie są odczytywalne w kanonicznym artefakcie. | NAPRAW | Orkiestrator odtwarza i zabezpiecza kanoniczny dispatch w runie, bez duplikowania ID. |
| 2 | Test przechodzi po usunięciu dokładnej instrukcji ukrycia chipu. | NAPRAW | Operator zawęża asercję do konkretnego bloku albo dodaje test zachowania, następnie pokazuje oczekiwany czerwony wynik mutacji. |
| 3 | Brak żywego Chromium i dowodu zrzutem ekranu przed/po; przypadki drag/click są jedynie przeglądane statycznie. | NAPRAW | Operator dostarcza screenshoty z Chromium dla poprawnej trasy, obcego/nieprawidłowego celu i zwykłego kliknięcia albo raportuje konkretną blokadę narzędziową do orkiestratora. |
| 4 | `git diff --check` wykrywa białe znaki w raporcie Evaluatora. | NAPRAW | Raport bez utraty treści przeformatować tak, by diff-check przechodził. |

Evaluator wskazał też, że `roadDragStartCity` jest uzbrajane już na `mousedown`, przed progiem ruchu. Chip może przez to zniknąć przy niewielkim ruchu w trakcie zwykłego kliknięcia. Nie potwierdziłem tego na żywo. Orkiestrator powinien zapisać ten UX edge case jako osobny temat albo jawnie włączyć go do kryteriów tej poprawki przed kolejną rundą.

## Agregat

Choć brak blokady semantycznej w samej zmianie kodu, co najmniej trzy wymagane bramki dowodowe nie są spełnione, a test mutacyjny wykazał, że nowa asercja nie chroni zmiany. Agregat: **FAIL**. Temat wraca do Operatora w rundzie 2. Brak `READY_FOR_DEPLOY`; Final Control nie integruje ani nie publikuje.
