# R-WEB-MAPGEN-WORKER-VS-MAIN-WORLD-DIFF-Q1 — Final Control

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAPGEN-WORKER-VS-MAIN-WORLD-DIFF-Q1
GOAL: rozbicie różnicy worker vs wątek główny na warstwy, mechanizm, ścieżka dla gracza, Q59 (zawężone).
ZMIANY/COMMIT: kandydat efbb5e2f7; `git merge-base --is-ancestor 227ffc9e1 efbb5e2f7` = TAK. `git diff --stat`: 6 plików, +959 (2 raporty, dowod-kopia-przed-poprawka-sort.diff, instrumentacja-wvm-dump.diff, warstwy-pomiar-r2.json, gra/tools/worker-vs-main-layers.cjs). Zero zmian w gra/src (diff 227ffc9e1..efbb5e2f7 dla gra/src pusty). Allowlista (runs/<ID>/ + gra/tools/worker-vs-main-*.cjs) zachowana.
TESTY: własne: `node --check` narzędzia OK; JSON wyników spójny z raportem obrony (kopia przed poprawką 123: rzeka 5296, nakladka 1005, zloze 2020, terenBazowy 80, firstDiff 10,11 rzeka; kandydat: perFieldDiffCount puste, firstDiff null). grep `sort(...rand` w gra/src: brak trafień (poprawka sort obecna). tsc i 5 bramek referencyjnych NIE URUCHAMIANE: kandydat nie zmienia gra/src względem bazy 227ffc9e1, więc wynik bramek jest identyczny z bazą (uzasadnienie, nie pomiar). Własnego pomiaru przeglądarkowego (Chromium, ziarna) NIE WYKONANO; opieram się na artefaktach w commicie (JSON, patch instrumentacji, narzędzie) — odtwarzalne, ale niezreplikowane przeze mnie.

OCENA ZARZUTÓW:
1 (warstwy) ODDAL, zasadne: warstwy rzeka/teren/nakładka+złoża/starty wykazane polem po polu; kolejność przyczynowa NIE ZMIERZONO (uczciwie zapisane).
2 (niezacommitowane) NAPRAWIONE: narzędzie, patch i wyniki w commicie. Notka: md5 świata z r1 nieodtworzone w nowym harnessie; porównania tylko wewnątrz harnessu — akceptowalne.
3 (hashe r4) ODDAL: nieistotne dla wniosku worker==main na tym samym kodzie.
4 (JIT, 16 vs 17) ODDAL: zdegradowane do hipotezy; mechanizm poparty dowodem kopii (rand() w komparatorze), nie JIT. MAX zmierzony dla 123 i 42 (zgodne).
5 (zakres Q59) ODDAL: odpowiedź poprawnie zawężona.

WERDYKT: PASS-WITH-NOTES. Q59 = TAK wyłącznie dla ziaren 123, 42, 777, jednej maszyny, headless Chromium; bez innych przeglądarek/ziaren, zapisu/wczytania. Poprawka 845d60b86 obejmuje tylko sort z rand(); inne źródła niedeterminizmu niewykluczone.
BLOKADY: brak.
RUNDY: FC po rundzie 2/5.
UWAGI-DLA-ORKIESTRATORA: (a) odpowiedź Q59 przekazać właścicielowi z zastrzeżeniem zakresu; (b) FC nie powtórzył pomiaru live; niezależny dowód = osobny temat; (c) temat nie zmienia gra/src, deploy gry niepotrzebny.
NASTĘPNY KROK: integracja orkiestratora (dokumentacja + narzędzie), bez deployu gry.
DEPLOY/PUSH: NIE WYKONANO
