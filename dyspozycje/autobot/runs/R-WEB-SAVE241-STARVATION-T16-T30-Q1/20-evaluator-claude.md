# R-WEB-SAVE241-STARVATION-T16-T30-Q1 — raport Evaluatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE241-STARVATION-T16-T30-Q1
GOAL: niezależna weryfikacja pomiaru zapisu/wczytania (T16/20/25/30) przy głodującym państwie.
KANDYDAT: a1fd9281192b1d774a493d0e70e186cccada099e (baza d6752ee5cb59b3f9742c5d161e695f50378ca169)

## Allowlista i zakres
`git diff --name-only d6752ee5c..a1fd92811`: 6 plików — gra/tools/save241-starvation-t16-t30.cjs (nowy) oraz runs/R-WEB-SAVE241-STARVATION-T16-T30-Q1/{10-operator-claude.md, loaded-T16.png, loaded-T25.png, result-army40-pass.json, save-T30.png}. Zero zmian w gra/src, gra/data, WERSJE.md, gra-robocza, rust-port. Allowlista spełniona. Brak osłabionych testów (żaden istniejący test nie zmieniony).

## Bramki odtworzone SAMODZIELNIE (gra/, npm ci --ignore-scripts, TS 5.9.3)
- tsc --noEmit: 0 błędów (puste wyjście).
- logic-test 213/213; tech-tree 20/20; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0. Wszystkie exit 0, zgodne z punktami odniesienia.
- Runner tematu: build vite do /tmp (nie npm run build), CHROME_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome, SBQ_ARMY=40: outcome PASS, 4/4 loadedEqual, pageErrors 0, unexpected404 0. Wynik identyczny co Operatora (deterministyczny): savedAt T16 {granary 15, treasury 27, humanUnits 42}, T20 {0, 1419, 42}, T25 {0, 183, 42}, T30 {0, 1798, 3}; 7 odblokowań grantPlayerGold; komunikat „Brak żywności…” od tury 17; 0 blokad zasob=spichlerz (48 wpisów konsoli o NNS to ogólny komunikat, patrz uwaga 2).
- Moja mutacja (nietautologiczność): tymczasowo w gra/src/main.ts po wczytaniu zapisu dodałem +7 do zapasu żywności i +5 do skarbca (build do /tmp, zmiana cofnięta `git checkout`, nic nie zacommitowane). Runner natychmiast pokazał T16: savedAt granary 15/treasury 27 vs loadedState granary 22/treasury 32, loadedEqual=false. Test realnie wykrywa rozjazd zapasu i skarbca.
- Obejrzany zrzut loaded-T25.png: widoczne „Wczytano: «Q242 tura 25» (tura 25)”, HUD Spichlerz 0, +16/−640, Skarbiec 183, panel „Głód wojska: ~10% max HP u 41 jednostek”. Zgodne z raportem.
- Poziom maksymalny: Trudny, koszty jednostek Wysoki, kultura/dyplomacja trudne odczytane zwrotnie (getSettings); barbarzyńcy/civTypes/rzeki wg raportu Operatora (nie odczytane zwrotnie).

## Zarzuty
1. Kryterium binarne dispatchu wymaga równości „ludność miast, zdrowie/liczba jednostek”. Runner porównuje tylko turn, cities, units, playerCities, awaitingFirstCity, granary, treasury, humanUnits. Ludność miasta gracza i zdrowie jednostek NIE są porównywane (Operator uczciwie zgłosił NIE_ZMIERZONO; hak odczytu nie istnieje w __nnsMeasureDebug — miejsce: save241-starvation-t16-t30.cjs gameState(), l.50-59). Pokrycie kryterium częściowe.
2. Punkt kontrolny T16 nie jest stanem głodu: granary=15 (>0), komunikat głodu pojawia się dopiero od T17 (hungerTexts). Głód (zapas 0, bilans −640..−656) dotyczy realnie T20/T25/T30; T16 to stan tuż przed głodem. Kryterium „przy głodującym państwie” dla T16 niespełnione w sensie ścisłym.
3. Przekroczona granica haka „tylko odczyt”: 7× grantPlayerGold(2000) (zapis skarbca) oraz setPlayerGranary(0) i spawnAiUnits(0,40) w inscenizacji. Operator zgłosił to jawnie; skarbiec po grantach (np. 1419 w T20) jest sztuczny, więc równość „skarbiec przed/po” dotyczy stanu zmodyfikowanego hakiem. Decyzja o akceptacji należy do orkiestratora.
4. Scenariusz „armia +40 jednostek” jest sztuczny; wariant naturalnego głodu (0 jednostek dodatkowych) NIE ZMIERZONO. W T28 armia gracza spada 42→27→3 (bitwy barbarzyńców), więc T30 mierzy głód przy 3 jednostkach — inny reżim niż T16–T25.
5. Drobne: SHA index.html mojego builda (859f8046…) różni się od podanego przez Operatora (d90d4d1a…) mimo identycznego gra/src; wyniki runnera identyczne, więc nie wpływa na dowód (prawdopodobnie niedeterministyczny bundle/timestamp; NIE ZMIERZONO przyczyny). Maksymalna liczba miast-państw i rywali oraz mapowanie „rivers=9” nie zmaksymalizowane (NIE ZMIERZONO, zgodnie z raportem Operatora).

## Ocena uwag Operatora (do orkiestratora)
- UWAGA 1 (okno bitwy barbarzyńskiej nad otwartym Menu przysłania Zapisz) — nie weryfikowałem osobno; kod runnera przed otwarciem Menu rozstrzyga bitwę przez AUTO, co potwierdza obejście. Kandydat BŁĄD-UI niezbadany (NIE ZMIERZONO).
- UWAGA 2: komunikat „[EndTurn] blocked: prognoza skarbca/spichlerza < 0 (NNS)” — w moim przebiegu 48 wpisów, wszystkie z zasob=skarbiec w krokach GOLD; potwierdzone, że bramka żywności jest wyłączona (main.ts:43841 ignorujZywnosc: true). Komunikat kosmetycznie mylący.
- Nie znalazłem błędu gry: zapis i wczytanie zachowują stan w 4/4 punktach, koniec tury nie jest blokowany żywnością.

## Werdykt roboczy
PASS-WITH-NOTES (nie jest to werdykt końcowy; zarzuty 1–5 do rozstrzygnięcia przez FC/orkiestratora).

ZMIANY/COMMIT: tylko ten plik raportu.
TESTY: jak wyżej (surowe wyjścia z mojego przebiegu).
BLOKADY: brak.
RUNDY: 1/5 (Evaluator)
NASTĘPNY KROK: Final Control (SONNET); orkiestrator decyduje o zarzutach 1–4.
DEPLOY/PUSH: NIE WYKONANO
