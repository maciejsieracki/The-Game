# Final Control — R-BITWA-DEAD-UNIT-DISAPPEARS-Q2

STATUS: PASS-WITH-NOTES (kontrola artefaktów i zakresu); zgłoszony duch: BLOCK / NIE_ODTWORZONO — brak danych do odtworzenia od właściciela.
DOMAIN: GAME
BASE: `b6e86da1d` (`origin/main`, po integracji FALA 620 `95f075d24`; obrona `70da7e6ee`).
SCOPE: niezależny Final Control commitów 70da7e6ee i 95f075d24, wraz z aktualnym stanem `origin/main` po świeżym `git fetch origin --prune`.

## Weryfikacje wykonane w tej rundzie

- `git fetch origin --prune`: OK; branch czysty na `b6e86da1d`.
- Składnia skryptów testowych: OK — oba pliki pobrane bezpośrednio z `70da7e6ee` (`gra/tools/battle-dead-unit-e2e-browser-test.cjs`, `gra/tools/battle-dead-unit-disappearance-browser-test.cjs`) i sprawdzone przez `node --check`.
- `git diff --check 70da7e6ee^ 70da7e6ee` oraz `git diff --check 95f075d24^1 95f075d24`: OK.
- Integralność dowodów: Python `json.loads` poprawnie sparsował `browser-audit.json`, `e2e-ghost-audit.json`, `e2e-mutation.json`, `e2e-weak.json` i `e2e-weak-modes.json` z commitu 95f075d24.
- Niezależny odczyt wyników zapisanych w tych JSON-ach: pole AUTO/SKIP oraz kruche AUTO/SKIP, `manualskip`, `midskip` i oblężenie SKIP zakończyły się z 0 naruszeń; mutacja `_removeUnitFromScene = no-op` wykryła 60 naruszeń. `auto:siege` zakończył się timeoutem po 200.4 s, bez zabójstw — wynik NIE_ZMIERZONO, nie zaliczam go jako PASS.

## Ograniczenia

Nie uruchomiono ponownie harnessów w przeglądarce ani typechecku: bieżący worktree jest sparse checkout bez `gra/src` i `gra/node_modules`; dostępne miejsce to 3.0 GB. Zgodnie z ograniczeniem operatora nie uruchamiano Chromium. Weryfikacja w tej rundzie potwierdza składnię, integralność JSON-ów i spójność zapisanych rezultatów, nie jest świeżym dowodem runtime ani odtworzeniem zgłoszenia.

Nie znaleziono zapisu ani kroków pozwalających odtworzyć wizualny błąd właściciela. Wyniki testów dotyczą wyłącznie badanych trybów i inwariantu grafu sceny. Niezbadane pozostają między innymi `auto:siege`, `_skipInstantFallback` w przeglądarce, etykiety DOM, duch szyku oraz ręczna bitwa bez `skip`; wpis z obrony opisuje te luki.

## Warunek wznowienia / zamknięcia

- Wznowić diagnozę zgłoszonego buga po dostarczeniu przez właściciela zapisu albo dokładnych kroków reprodukcji obejmujących mapę/bitwę, tryb (AUTO/ręczny/skip), moment i widoczny pozostały obiekt (model, pasek HP, pierścień, etykieta/roster lub zajęte pole). Wtedy uruchomić test na pełnym checkoutcie z zależnościami i aktualnym limitem zasobów.
- Jeśli właściciel nie ma zapisu ani kroków reprodukcji, zamknąć symptom jako `NIE_ODTWORZONO`, bez poprawki produkcyjnej; zachować istniejącą bramkę regresji i jawnie pozostawić `auto:siege` jako niezmierzone.

DEPLOY/PUSH: NIE WYKONANO.
