# R-WEB-BATTLE-SUMMARY-MENU-SAVE-MEASURE-Q1 — raport Evaluatora (Claude, runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-BATTLE-SUMMARY-MENU-SAVE-MEASURE-Q1
GOAL: niezależna ocena kandydata 213a834a1573624ba2ec7a8fd9f0bbe05ab8f46b (baza dc4149b70) — pomiar zapisu przy otwartym podsumowaniu bitwy.
ZMIANY/COMMIT: ocena tylko; ten raport. Kandydat zmienia 6 plików: 10-operator-claude.md, evidence (4 pliki), gra/tools/battle-summary-save-measure.cjs. Allowlista OK (zero gra/src, gra/data, WERSJE.md).
TESTY (odtworzone przeze mnie): npm ci --ignore-scripts; bundle esbuild poza repo (test-hook-setcitylimit-live-bundle.cjs); uruchomienie battle-summary-save-measure.cjs: outcome MEASURED, pageErrors []. S4 Ctrl+S "Szybki zapis (tura 23)" zapis TAK; S1 summaryOpen=true "Zapis niedostępny w trakcie bitwy" zapis NIE; S2 hint pusty, zapis NIE; S3 summaryOpen=false "Szybki zapis (tura 23)" zapis TAK. Zgodne z raportem Operatora. tsc i bramki referencyjne: nie dotyczy (zero zmian w gra/src; diff to narzędzie i dowody) — NIE URUCHOMIONO. Mutacja: brak testów dowodowych (to pomiar), nie dotyczy; w kodzie main.ts l. 43277-43281 potwierdzono predykat isSaveBlockedByBattle = isBattleSceneOpen() || isPostBattleSummaryOpen() i dosłowny tekst.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control; orkiestrator decyduje o pytaniu ABC (#284) z uwzględnieniem zarzutów 1-4.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

1. Werdykt S1 "MYLĄCY" opiera się na tekście w DOM, nie na tym, co widzi gracz. Na zrzucie S1 (evidence/S1-summary-open-ctrl-s.png, 700 ms po Ctrl+S; toast trwa 3000 ms, z-index 320) dymka NIE widać. Czy gracz widzi komunikat nad pełnoekranowym podsumowaniem — NIE ZMIERZONO, a mimo to wydano werdykt MYLĄCY. Kryterium wymagało zrzutu z komunikatem.
2. S2 (Menu→Zapisz) bez zrzutu, wbrew kryterium. Wynik "Menu zasłonięte" oparty tylko na elementFromPoint; podsumowanie jest pełnoekranowe, więc Menu jest nieosiągalne z założenia — raport powinien to ująć jako jednoznaczny wniosek, nie "NIE ZMIERZONO".
3. S3 nie jest kontrolą "po Kontynuuj": podsumowanie zamknął Escape z S2, a klik KONTYNUUJ trafił w zamknięty ekran (przyznane w raporcie). Ścieżka Kontynuuj niezmierzona.
4. S4 nie jest kontrolą okna ataku AI (nie zmierzono aiTurnAwaitingBattle/aiCmdResume); zapis przeszedł. Komunikat "Zapis niedostępny w trakcie ataku — zapisz po rozstrzygnięciu bitwy" nie wystąpił w żadnym scenariuszu, a dispatch żądał S4 jako kontroli.

Uwagi bez zarzutu: numery linii w tabeli blokad zgodne z kodem; przyjęty poziom maksymalny uzasadniony; zero zmian w grze; allowlista zachowana.

## Podsumowanie
Wynik pomiaru (blokada Ctrl+S przy podsumowaniu, zapis NIE; po zamknięciu TAK) jest odtwarzalny i zgodny z kodem. Słabości dotyczą kompletności: brak dowodu widoczności komunikatu dla gracza, brak zrzutu S2, S3/S4 nie są czystymi kontrolami. Werdykt końcowy należy do Final Control.
