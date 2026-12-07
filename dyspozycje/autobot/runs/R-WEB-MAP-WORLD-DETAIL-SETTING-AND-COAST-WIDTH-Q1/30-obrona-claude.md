# Obrona Operatora — runda 3 (ten sam ID) — R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1
GOAL: ustawienie „Szczegółowość świata” (niska / średnia / wysoka) = pas płytkiej wody przy lądzie; średnia = świat jak dotąd. Zakres r3: testy kreatora/zapisu/grafiki, opis wiki, Q69 w przeglądarce, bramki. Obrona odpowiada na zarzuty 1–6 raportu Evaluatora (27c3960294b5eec75f2631b4451790257aca3c0b).
BAZA: d6a113d3d7c619a46e01ac410ab30fd0147b91f7 (origin/main tego tematu). KANDYDAT wejściowy: 0859ce22f7c9f96db69731dab801af1eaa4438d3.
ZMIANY-COMMIT: patrz sekcja „Commit” na końcu (SHA = czubek pracy obrony).

## Odpowiedź na zarzuty

1. (Test „grafika nie zmienia mapy” nie idzie przez preset/genOpts) — PRZYJĘTE, naprawione.
   - Dodano check „grafika przez preset kreatora”: etykieta Niska/Średnia/Wysoka → `qualityTierFromLabel` → `bundledMapQualityPreset` (funkcja, której używa main.ts `mapRenderOptionsFromParams`); asercja, że preset daje ten sam tier; generator z pakietem presetu podanym w opcjach nie zmienia hasha (wzorzec: hash medium).
   - Uwaga zgodna z kodem: w main.ts `genOpts` nowej gry i wczytania NIE niesie pól grafiki (pakiet idzie do `_currentRenderOptions`). Test sprawdza więc także, że to, co trafia do genOpts, nie zawiera pól grafiki (zarzut 1 i 5, patrz niżej).

2. (brak artefaktu mutacyjnego w repo; mutacje „domyślna=niska” i „zła normalizacja” nieudokumentowane) — PRZYJĘTE, naprawione.
   - Nowy plik `gra/tools/world-detail-mutation-check.cjs`: dla każdej mutacji kopiuje gra/{src,data,tools} do katalogu tymczasowego (node_modules dowiązane), podmienia jeden fragment, uruchamia `world-detail-save-wizard-test.cjs`; mutacja WYKRYTA = exit != 0. Linia BASE = kopia bez zmian (musi przejść).
   - Wyniki (zmierzone, surowe linie „WYNIK”):
     - BASE: 17 OK / 0 FAIL (exit 0).
     - MA domyślny kreatora = Niska: WYKRYTA (16/1; FAIL „domyślny nie wskazuje Średniej”).
     - MB zapis: worldDetail czytany zawsze jako medium: WYKRYTA (16/1; FAIL round-trip low).
     - MC generator czyta mapQuality==high i zmienia pas: WYKRYTA (15/2 — po ręcznym powtórzeniu; FAIL grafika przez preset i grafika surowa).
     - MD normalizacja: nieznana/pusta -> low: WYKRYTA (16/1; FAIL qualityTierFromLabel).
     - ME wczytanie zapisu bez pola -> low (main.ts): WYKRYTA (16/1; FAIL statyczny check main.ts).
     - MF genOpts nowej gry niesie mapQuality: WYKRYTA (16/1; FAIL statyczny check genOpts).
     - MG kreator: worldDetail z ustawienia map_quality zamiast world_detail: WYKRYTA (16/1; FAIL newGameFlow).
     - MW Worker gubi worldDetail: WYKRYTA (16/1; FAIL wynik workera ≠ wątek główny).
     - MH (dodana w tej rundzie) budowniczy zapisu gubi worldDetail w main.ts (brak pola w zapisie): WYKRYTA (16/1; FAIL „brak worldDetail w zapisie”). Uwaga: przed zaostrzeniem regexu ta mutacja przeszłaby — statyczny check akceptował worldDetail z bloku genOpts. Regex zawężono do budowniczego zapisu (`mapDetailQuality: …, worldDetail: _menuWorldDetail`).
     - PODSUMOWANIE (MA–MW, MH): wszystkie wykryte; BASE zielony.
   - Uczciwie: mutacje MA–MW uruchomiono na wersji testu PRZED zawężeniem regexu w MH (zmiana nie osłabia żadnego checku; BASE nadal 17/0). MH uruchomiono na wersji końcowej.
   - Naprawa narzędzia: po przebiegu poprawiono parser wyniku (linie `[civ]` bez znaku końca linii mogły zasłonić `WYNIK`); MC sprawdzono ponownie ręcznie (wynik 15 OK / 2 FAIL, exit 1).

3. (pkt 4: Q69 w żywej przeglądarce niewykonane; newgame-prefs-notice-reset-test pada na launchBrowser) — PRZYJĘTE, wykonane.
   - Przyczyna padania: test nie dostawał ścieżki do Chrome (brak PLAYWRIGHT_CHROMIUM_EXECUTABLE). Z `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome` istniejący `newgame-prefs-notice-reset-test.cjs` na kandydacie przechodzi: **38 OK / 0 FAIL** (sceny 1–5: reset, zapis zgodny ze standardem, napis na żywo).
   - Nowy test `gra/tools/world-detail-wizard-live-test.cjs` (Chromium z systemu, bundle kreatora zbudowany w katalogu tymczasowym, bez `npm run build`): **14 OK / 0 FAIL**:
     - [1] świeża instalacja: „Szczegółowość świata” = Średnia; brak oznaczeń; brak napisu „Ustawienia z ostatniej gry”;
     - [2] zmiana na Wysoka: oznaczenie „inne niż standard · standard: Średnia”; pamięć v4 zapisuje `settingLabels.world_detail = Wysoka`;
     - [3] ponowne otwarcie w tym samym kontekście: wartość Wysoka;
     - [4] „Przywróć domyślne”: wraca Średnia; brak oznaczeń;
     - [5] pamięć v4 z Niska: napis „Ustawienia z ostatniej gry” widoczny, wartość Niska.
   - Zrzuty kreatora (pozycja w oknie „Zaawansowane”, stan po zmianie i po resecie): `$scratchpad/wd-evidence/wd-wysoka-kreator.png` i `wd-po-resecie-kreator.png` (katalog tymczasowy, NIE w repo).
   - Ograniczenie: test nie czyta genOpts w czasie działania (to pokrywa pkt 5 — patrz niżej).

4. (brak porównania baza vs kandydat dla czerwonych testów kreatora) — PRZYJĘTE, wykonane.
   - Oba drzewa wyeksportowane z `git archive` (baza d6a113d3d, kandydat 0859ce22f) do katalogów tymczasowych; 8 testów `gra/tools/newgame-*-test.cjs` uruchomione na obu (bez Chrome env, jak w dispatchu).
   - Wynik: kod wyjścia identyczny dla każdego testu; znormalizowane linie OK/FAIL identyczne (diff = 0 linii):
     - adv-apply-btn: exit 1 / 1 (przed i po: launch, 0/0 zliczonych);
     - adv-tooltip: 29 OK / 1 FAIL, exit 1 (oba);
     - bottom-navigation: 265 OK / 5 FAIL, exit 1 (oba);
     - defaults: 62 OK / 0 FAIL, exit 0 (oba);
     - menu-reorder: 2 OK / 0 FAIL, exit 1 (oba; launch);
     - prefs-notice-reset: exit 1 (oba; launch bez Chrome env — patrz pkt 3);
     - sett-grid-layout: 6 OK / 8 FAIL, exit 1 (oba);
     - settings-layout-reposition: exit 0 (oba).
   - Wniosek: 6 czerwonych testów kreatora (adv-tooltip 1, bottom-navigation 5, sett-grid 8, oraz launch-fail: adv-apply-btn, menu-reorder, prefs) jest przedistniejących i identycznych na bazie i kandydacie. Kandydat różni się od bazy tylko testami, docs i `wikiBundle.json`.

5. (wiązanie kreator → genOpts → zapis jest tylko statyczne regexami; brak testu wykonawczego, w tym ścieżki Worker) — CZĘŚCIOWO PRZYJĘTE.
   - Dodano wykonawczy test Workera: `genWorker.ts` bundlowany osobno, `self.onmessage` wywoływany z żądaniem `generate` z `genOpts` (worldDetail low/medium/high i brak pola). Wynik workera = wynik wątku głównego (hash) dla każdego przypadku — PASS. Mutacja MW (Worker gubi pole) wykryta.
   - Statyczne zostają jako uzupełnienie i są zaostrzone: genOpts nowej gry i wczytania (blok `generujSwiatAsync(...)`) musi mieć worldDetail i nie może mieć pól grafiki; budowniczy zapisu musi mieć worldDetail obok mapDetailQuality (MH); mapGenAsync przekazuje genOpts do żądania workera.
   - Nie zamknięte w pełni: wiązanie UI kreatora → wartość genOpts w czasie działania (funkcja `main.ts` w pełnej ścieżce) nie ma wykonawczego testu; pokrywa je tylko statyczny check newGameFlow.ts (MG wykryta) i żywy test UI/pamięci (pkt 3). Pozostaje do osobnego tematu WIZLIVE-genOpts, jeśli FC uzna za wymagane.

6. (obserwacja niskiego priorytetu: liczby 2155 < 2641 < 3137 z raportu nie porównane 1:1) — NIE WYMAGA ZMIANY W KODZIE.
   - Evaluator sam nie traktuje tego jako wady. W tej rundzie world-detail-test NIE uruchamiano ponownie — liczby z raportu operatora r3 pozostają NIE ZMIERZONE w tej obronie. Pomiar czasu i ≥6 ziaren to osobny temat WORLDDETAIL-TIME (zgodnie z dispatchem r3, poza zakresem).

## Bramki i pomiary tej rundy (surowe wyniki)

- `node tools/world-detail-save-wizard-test.cjs` (wersja końcowa): WYNIK 17 OK / 0 FAIL (exit 0), ok. 4,5 min.
- `node tools/world-detail-mutation-check.cjs`: BASE OK; MA, MB, MC, MD, ME, MF, MG, MW, MH — WYKRYTA (szczegóły pkt 2).
- `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome node tools/newgame-prefs-notice-reset-test.cjs` na kandydacie+zmianach: WYNIK 38 OK / 0 FAIL.
- `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome node tools/world-detail-wizard-live-test.cjs`: WYNIK 14 OK / 0 FAIL.
- Porównanie baza vs kandydat, 8 testów newgame-*: identyczne (pkt 4).
- NIE ZMIERZONO w tej rundzie: tsc --noEmit, logic/tech-tree/research/unit-replace/combat, wiki-rules-text-guard-test (ponownie), map-gen-hash-identity-test (ponownie), world-detail-test, testy wybrzeża/rzek 1 i 3 pasów. Bramki te były zmierzone w r3 operatora (raport 10-operator-claude.md); ta obrona ich nie zmienia (zmiany tej rundy to wyłącznie pliki `gra/tools/`). Źródła gry (`gra/src`) bez zmian względem kandydata.

## Zmiany w tej rundzie (pliki)

- `gra/tools/world-detail-save-wizard-test.cjs` — D: check preset-kreatora; E: check wykonawczy Worker; statyczne zaostrzone (zapis: budowniczy SaveGame; genOpts bez pól grafiki). Liczba checków bez zmian (17).
- `gra/tools/world-detail-mutation-check.cjs` — NOWY: artefakt mutacyjny (MA–MH, BASE).
- `gra/tools/world-detail-wizard-live-test.cjs` — NOWY: test przeglądarkowy Q69 (14 checków).
- `dyspozycje/autobot/runs/R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1/30-obrona-claude.md` — ten raport.
- Brak zmian w `gra/src`, `gra/data`, `docs`, `wikiBundle.json`.

## Zastrzeżenia dla Final Control

- Pkt 5 tylko częściowo (patrz wyżej): wykonawczo sprawdzone są generator, Worker i zapis/odczyt; statycznie — wiązanie UI→genOpts w main.ts.
- Test przeglądarkowy wymaga Chrome (PLAYWRIGHT_CHROMIUM_EXECUTABLE) i trwa kilka minut; nie jest częścią `npm test` (zgodnie z istniejącymi testami newgame-*).
- Czas mutacji: ok. 4,5 min na każdą mutację (9 przebiegów ≈ 40 min) — uruchamiać przez nohup.
- Pliki tymczasowe porównania baza/kandydat (git archive) były w katalogu scratchpad i nie są częścią commita.

## Commit

Commit obejmuje wyłącznie: `gra/tools/world-detail-save-wizard-test.cjs`, `gra/tools/world-detail-mutation-check.cjs`, `gra/tools/world-detail-wizard-live-test.cjs` i ten raport. SHA czubka: patrz pole `sha` w wyniku.

RUNDY: 3/5 (ta obrona = runda 3, zarzuty FC r3 obsłużone; ostatni werdykt Evaluatora r3: PASS-WITH-NOTES, zarzuty 1–6)
NASTĘPNY KROK: Final Control r3 na czubku tej obrony (sprawdzić: allowlistę, `git diff --check`, wynik world-detail-save-wizard-test 17/0, wynik mutation-check, wynik live testu 14/0). Temat WORLDDETAIL-TIME (pomiar czasu ≥6 ziaren, testy wybrzeża/rzek dla 1 i 3 pasów) pozostaje poza tą rundą.
DEPLOY/PUSH: NIE WYKONANO
