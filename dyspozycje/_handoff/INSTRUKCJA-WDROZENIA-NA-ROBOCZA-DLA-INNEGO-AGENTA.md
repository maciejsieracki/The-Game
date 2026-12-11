# Instrukcja: jak bezpiecznie dać swoją pracę do ROBOCZEJ (dla innego agenta)
Stan na 2026-12-11: ROBOCZA = FALA 994, `main` 346cb657f, MD5 a8810b31. Źródłem prawdy jest GIT (`origin/main`), nie lokalny katalog.

## 0. Najważniejsze
1. Nie bierz za punkt wyjścia lokalnej kopii Roboczej (u Ciebie to stara FALA 950). Zacznij od `git fetch origin main` i pracuj od `origin/main`.
2. Wdrożenie na ROBOCZĄ robi jedna osoba/agent (orkiestrator) skryptami spoza repo: scalenie → `npm ci` → tsc → testy → vite → `finalize.sh` (aktualizuje gra-robocza/, ROBOCZA-MANIFEST.json, WERSJE.md, push na main, odczyt GitHub Raw + MD5). Skrypty NIE są w repo, więc nie próbuj ich odtwarzać ręcznie. Twoje zadanie: dostarczyć GOTOWY, SPRAWDZONY kandydat jako gałąź + SHA.
3. Deploy wyłącznie na ROBOCZĄ (nigdy KANON/FINALNA). Zgoda właściciela na każdą falę; fala z bitwami wymaga osobnej zgody.

## 1. Przed pracą
- `git fetch origin main`; zapisz `git rev-parse origin/main` (dziś 346cb657f) jako BAZĘ. Pracuj na gałęzi od tej bazy.
- Zapisz punkt cofnięcia: bieżąca ROBOCZA = main 346cb657f / MD5 a8810b31 (wcześniejsze: FALA 993 = 0acb3061b/679baf3a, FALA 992 = 118dbc683/ba2dbb20, FALA 991 = 1a571aee1/4467421f). Wycofanie = powrót na wskazany commit `main`.

## 2. Czego NIE wolno
- Nie uruchamiaj `npm run build`, `npm run dev`, `npm run export-data` w gra/ (nadpisują dane JSON). Wolno: `npm ci --ignore-scripts`, `node ./node_modules/typescript/bin/tsc --noEmit`, `node tools/*-test.cjs`, `vite build --outDir <katalog POZA repo i POZA /tmp>`.
- Nie edytuj ręcznie: `gra-robocza/**`, `ROBOCZA-MANIFEST.json`, `dyspozycje/WERSJE.md` (robi je deploy), `gra/src/data/wikiBundle.json` (tylko `cd gra && node tools/bundle-wiki-for-game.cjs`).
- Nie pushuj na `main`, nie rób force-push, nie `--no-gpg-sign`, nie `git add -A`/`git add .` (dodawaj pliki jawnie).
- Nie usuwaj plików środowiska (np. /tmp/code-sign) ani cudzych katalogów.

## 3. Bramki przed oddaniem (zapisz DOKŁADNE wyniki)
- `tsc --noEmit` = 0 błędów; `logic-test` 213/213; `tech-tree-test` 20/0; `research-test` 33/33; `unit-replace-test` 21/21; `combat-test` 6/6.
- Testy swojego tematu + sprawdzenie, że czerwienieją bez Twojej zmiany (mutacja/baza).
- Zmiana map/generatora: `map-gen-hash-identity-test` (wzorce odświeżaj `--capture` TYLKO z tabelą „co się zmieniło” heks po heksie), `map-lakes-end-test`, `river-*`. Zmiana bitew: pełny zestaw `battle-*-test`.
- `vite build` poza repo, exit 0.
- Znane przedistniejące czerwone opisz, nie naprawiaj: world-density-test 30/1 (rzeki sum), ids-leak-audit, entity-card-contract.
- Pisz wprost „NIE ZMIERZONO” tam, gdzie nie zmierzono.

## 4. Oddanie do wdrożenia
1. Scal aktualny `origin/main` do swojej gałęzi (bez przepisywania historii); konflikt w kodzie → nie rozstrzygaj na ślepo, zgłoś listę plików.
2. Wypchnij gałąź (nie main), np. `git push origin <twoja-galaz>`; podaj: pełny SHA kandydata, BAZĘ, listę zmienionych plików, wyniki bramek, co NIE zmierzono, czy zmiana dotyka bitew/map/AI (to decyduje o zgodzie na falę).
3. Po wdrożeniu (robi orkiestrator) sprawdź: `main` ma nowy commit „FALA <n>”, MD5 ROBOCZEJ z GitHub Raw = lokalny, MD5 audio-pack-1/2/3 zgodne.

## 5. Lokalna kopia Roboczej u Macieja
- Nie nadpisuj jej bez jego zgody. Najpierw zrób kopię zapasową katalogu i zapisz jego ścieżkę (poproś Macieja o ścieżkę i o sposób synchronizacji).
- Po wdrożeniu zsynchronizuj z Git (stan docelowy = bieżący `main`), potem porównaj MD5 `index` i trzech paczek audio z GitHub Raw.
- Jeśli kopia lokalna jest na starej FALI (950), to opóźnienie synchronizacji — nie powód do cofania Gita.
