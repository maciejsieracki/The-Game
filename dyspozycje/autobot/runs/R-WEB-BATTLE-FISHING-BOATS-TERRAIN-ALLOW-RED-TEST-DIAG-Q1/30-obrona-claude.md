# R-WEB-BATTLE-FISHING-BOATS-TERRAIN-ALLOW-RED-TEST-DIAG-Q1 — obrona Operatora, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w grze)
TEMAT: R-WEB-BATTLE-FISHING-BOATS-TERRAIN-ALLOW-RED-TEST-DIAG-Q1
GOAL: obrona kandydata 054c7f199 po zarzutach Evaluatora (97b706dfe); werdykt WADA TESTU bez zmian.

## Odpowiedź na zarzuty

1. PRZYJMUJĘ. Kolumna "dane" w gra/tools/fishing-boats-terrain-allow-diag-q1.cjs była wpisana na sztywno. Poprawka: `inData` wyprowadzane z tokenów pola `teren` w gra/data/terrain-improvements.json (`Wybrzeże, Morze (ryby)` -> tokeny Wybrzeże, Morze, ryby). Jedyne założenie to mapowanie nazw enum na etykietę (PlytkieMorze -> Wybrzeże, Morze -> Morze). Wynik: `DANE lodzie_rybackie.teren = "Wybrzeże, Morze (ryby)" tokeny = ["Wybrzeże","Morze","ryby"]`; kolumna dane: plytkie_morze true, morze true, reszta false. ROZJAZD silnik vs dane nadal [], teraz porównany z danymi, nie z własnym wpisem.
2. PRZYJMUJĘ. Etykieta poprawiona na `TEST warunek /Wybrzeze/ na zbiorze TERRAIN_ALLOW NADAL wymaga tokenu Wybrzeze = true`.
3. PRZYJMUJĘ i mierzę. Skrypt ma sekcję mutacji (tylko odczyt tekstu TERRAIN_ALLOW, nic nie zapisywane). Wynik surowy:
   ```
   MUTACJA r2-A /PlytkieMorze/ && /Morze/: zbior {PlytkieMorze,Morze} -> PASS | zbior {PlytkieMorze} (brak Morza) -> PASS (przepuszcza bledna zmiane) | zbior {Morze} (brak PlytkieMorze) -> FAIL (wykrywa)
   MUTACJA r2-B /PlytkieMorze/ && /TerenBazowy\.Morze\b/: zbior {PlytkieMorze,Morze} -> PASS | zbior {PlytkieMorze} (brak Morza) -> FAIL (wykrywa) | zbior {Morze} (brak PlytkieMorze) -> FAIL (wykrywa)
   ```
   Potwierdzone: r2-A przepuszcza zbiór bez Morza, bo /Morze/ pasuje do podciągu "PlytkieMorze". Rekomendacja na r2: r2-B. Samego r2 nie wykonywałem (r1 bez zmian w teście).
4. PRZYJMUJĘ jako informację, z własnym grepem (gra/src/map/improvement-build.ts):
   - 687: deklaracja `TERRAIN_ALLOW`
   - 698: `lodzie_rybackie: new Set([TerenBazowy.PlytkieMorze, TerenBazowy.Morze])` (jedyny zapis wpisu)
   - 1153: odczyt `TERRAIN_ALLOW.lama`
   - 1281: odczyt dynamiczny `TERRAIN_ALLOW[key]` w gałęzi `default` tego samego switcha; `case 'lodzie_rybackie'` (1277) przechwytuje klucz, więc wpis 698 nie jest czytany dla łodzi
   - 1344: odczyt `TERRAIN_ALLOW.lama`
   Nie ma odczytu `TERRAIN_ALLOW.lodzie_rybackie` poza linią 698. Teza "wpis martwy dla łodzi" potwierdzona.
5. PRZYJMUJĘ jako granicę pomiaru. Skutek dla gracza zmierzony wyłącznie na poziomie kwalifikacji terenu (isWaterTerrain z bundla silnika), nie w computeImprovementBuildImpact ani w grze.

## Wynik bramek (surowe wyjście, ta runda)

- `npm ci --ignore-scripts` w gra/: exit 0.
- `node gra/tools/fishing-boats-terrain-allow-diag-q1.cjs`: ROZJAZD silnik vs dane: []; ROZJAZD TERRAIN_ALLOW vs silnik: [].
- `node tools/oboz-lowiecki-las-znika-render-test.cjs` (cwd gra/): `===== 26 PASS / 1 FAIL =====`; FAIL nadal ten sam: TERRAIN_ALLOW.lodzie_rybackie (wada testu, linia 594). Zero zmian w teście.

## Zmiany (commit)

- gra/tools/fishing-boats-terrain-allow-diag-q1.cjs (poprawki 1–3)
- dyspozycje/autobot/runs/R-WEB-BATTLE-FISHING-BOATS-TERRAIN-ALLOW-RED-TEST-DIAG-Q1/30-obrona-claude.md (ten raport)

Zero zmian w gra/src, gra/data, testach, progach, WERSJE.md.

## Werdykt (bez zmian względem r1)

WADA TESTU. Test szuka tokenu `Wybrzeze` (gra/tools/oboz-lowiecki-las-znika-render-test.cjs:594), którego już nie ma w kodzie: wartość enum została zmieniona na PlytkieMorze/'plytkie_morze' (hex.ts:18–19). Dane, TERRAIN_ALLOW (improvement-build.ts:698) i silnik (isWaterTerrain) zgadzają się co do zbioru {PlytkieMorze, Morze}.

## BLOKADY

Brak. node_modules w gra/ do usunięcia po commicie. Build vite nie był uruchamiany.

## RUNDY

1/5 (obrona w tej samej rundzie). Decyzja wymagana: brak.

## NASTĘPNY KROK

Orkiestrator decyduje o r2: zmiana w teście na wariant r2-B (`/PlytkieMorze/` i `/TerenBazowy\.Morze\b/`), oczekiwany wynik 27 PASS / 0 FAIL (NIE ZMIERZONO — r2 nie wykonana). Nie dotyczy gry.

## DEPLOY/PUSH: NIE WYKONANO
