# Final Control — R-WEB-MANUAL-ROAD-PREVIEW-DENIED-TOAST-Q1

**WERDYKT: PASS-WITH-NOTES — READY FOR INTEGRATION.** Nie stwierdzam blokady integracji kandydata `18ab0b7ea25a6f59404b40844c5bf172d66518be`. Nie wykonano push ani deploy.

**RUN:** `R-WEB-MANUAL-ROAD-PREVIEW-DENIED-TOAST-Q1`, runda 2

**KANDYDAT KODU:** `18ab0b7ea25a6f59404b40844c5bf172d66518be` (`R-WEB-MANUAL-ROAD-DRAG-TOOLTIP-Q1-op-r2`)

**DOWODY OPERATORA:** `38b075c312db592a826c545193aca27db3bec9e0`

**BAZA:** `b6e86da1de42c81195bbaddede6d403653ea1f42`
**OCENA UZUPEŁNIAJĄCA:** `02-independent-r2-evaluation.md` — PASS-WITH-NOTES.

## Kontrola zachowania na żywo

- **Poprawny drag własne miasto → własne miasto:** zrzut kandydata pokazuje podgląd całej trasy bez chipu „Niedozwolone”. Po zwolnieniu raportuje koszt 90 P za trzy odcinki. Porównawczy zrzut z bazy pokazuje mylący chip na podglądzie, więc zmiana usuwa wskazany problem.
- **Zwykły hover i klik niedozwolonego heksu:** tooltip walidacji nadal jest widoczny; Operator raportuje niezmienione saldo Pracy. Zrzuty `04-normal-hex-hover.png` i `05-normal-hex-click.png` są identyczne bajtowo, zatem same obrazy nie dowodzą, że zdarzenie kliknięcia doszło do skutku ani nie pokazują precyzyjnego salda. Raport Operatora podaje wynik pomiaru live; to ograniczenie dokumentacji zrzutami, nie wykazany błąd działania.
- **Obce miasto jako cel:** w trakcie gestu nie ma podglądu trasy; po zwolnieniu widoczny jest komunikat o obcym terytorium, a saldo pozostaje bez zmian.
- **Ruch 2 px przed progiem drag:** chip znika już po `mousedown` i 2 px ruchu, choć nie powstaje trasa wieloodcinkowa. Po zwolnieniu uruchamia się istniejąca ścieżka pojedynczego kliknięcia, która pobiera 30 P. Raport źródłowy wyjaśnia, że `roadDragStartCity` jest uzbrajane przed `DRAG_THRESHOLD`. To mierzalna krawędź UX: krótki ruch chowa chip, a gest kończy się zwykłym kosztem pojedynczego pola. Zmiana kandydata dotyczy widoczności UI i nie zmienia tej ścieżki kosztu/budowy. Warto osobno skierować krawędź do UX triage.

## Testy i diff

Uruchomiłem je na checkoutcie `/dev/shm/manual-road-tooltip-r2` wskazującym na dokładny commit dowodów `38b075c31` (kod kandydata `18ab0b7e`):

- `node tools/manual-road-city-drag-test.cjs` — PASS; łącznie wykonał mutację usuwającą chronione `display:none`, która poprawnie oblała asercję, po czym test bazowy przeszedł.
- `node tools/road-build-player-parity-test.cjs` — PASS, 17 OK / 0 FAIL.
- `node tools/roads-city-links-only-test.cjs` — PASS, 57 OK / 0 FAIL.
- `npm run typecheck -- --pretty false` — PASS.
- `git diff --check b6e86da1..HEAD` — PASS.

Commit `38b075c31` dodaje wyłącznie dispatch, raport i zrzuty; diff względem kandydata nie zawiera zmian kodu ani testów. Zakres zmian kodowych pozostaje w `gra/src/main.ts` i `gra/tools/manual-road-city-drag-test.cjs` między bazą a kandydatem.

## Blokady i decyzja

**Blokady: brak.** Kandydat spełnia bramki zachowania i regresji dla integracji. Uwagi do odnotowania: pomiar 2 px ujawnił istniejącą krawędź UX; zwykły klik jest opisany przez Operatora, lecz jego zrzut nie różni się od zrzutu hovera. Dowody potwierdzają lokalne Chromium na kandydacie, nie build wdrożony.

W przekazaniu wskazano kolejkę przy `9db15680`, lecz ten obiekt nie jest dostępny w bieżącym repozytorium (`git cat-file -t 9db15680` zwraca `Not a valid object name`). Kanoniczny dispatch R2 i dowody są jednak dostępne w commicie `38b075c3`; nierozwiązywalny skrót kolejki nie blokuje oceny kodu.
