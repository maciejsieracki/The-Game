> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo (dispatch, GOAL).
ZMIANY/COMMIT: Final Control nic nie commituje ani nie pushuje. Oceniany stan: ab4387a8ee783391f173ee952ae2c0ea42bd60fa (gałąź claude-wip/d5-en-przeglad-2), świeży worktree detached. Merge-base z bazą 772bb221774de88dd4a098aa1a9beb4f0e0cc8ba = baza. Zmiany względem bazy: 48 plików. Podział: runs/ (19: raporty 00–28 i tsv), locales/en/ (17), locales/pl/ui-empire.ftl (1, tylko P3), src/ui/empireDetailPanel.ts i src/rendering/visibleMapSvg.ts (2, tylko P3), testy i manifesty (9). Pliki poza allowlistą: 0. Brak zmian w gra/, rust-port/, workflow. git status czysty. git diff --check: rc 0.
TESTY: (na ab4387a8e, worktree FC, npm ci w src-tauri/frontend-v2)
- typecheck rc 0; typecheck:harness rc 0; check rc 0 (verify-repin-ui3-copies niezgodnych=0, verify-repin-r4-exclusions niezgodnych=0, verify-port-completeness bez_wpisu=0).
- test:i18n rc 0.
- harness:i18n WYNIK PASS (wall 2207 ms, CPU 2545 ms).
- harness:i18n:mutate: 32/32 CZERWONY (oczekiwane), 0 przeżyło.
- harness:newgame rc 0, nieoczekiwane=0.
- harness:repin-ui2c różnic=0 (752 wektory); harness:repin-ui3b różnic=0 (173 scen); harness:repin-ui3c różnic=0 (696 przypadków); harness:repin-ui3d różnic=0 (40/40 asercji). Web: git archive 9b019a7d8 gra/src gra/data do katalogu poza repo (ten sam pin dla czterech).
- node --test na 80 plikach *.test.mjs: 735 testów, 734 pass, 0 fail, 1 skipped (pomiar on demand).
- cargo +1.100.1 test --locked w rust-port/i18n: 6 passed, 0 failed. Katalog target usunięty po bramce.
- tools/i18n/check-new-code-en.mjs --mode error --base 772bb221: 0 trafień, 0 ostrzeżeń.
BLOKADY: Brak blokad wymagających poprawki przed integracją. Nie zmierzono (powód): zawartość raportu (tabela P1 na plik, słowniczek P5, lista 30 sztywnych z P2), bo zakaz czytania katalogu raportów; liczby na plik zweryfikowano z tsv. P7 (CI po pushu) poza zakresem FC; NIE WYKONANO zgodnie z dispatchem.
RUNDY: 5/5. To ostatnia dopuszczalna runda; brak kolejnej rundy na poprawki. Ustalenia wymagające zmiany poza allowlistą zapisano jako osobne tematy (ODDAL).
NASTĘPNY KROK: Orkiestrator: integracja (INTEGRATION_PENDING) tej gałęzi bez poprawek w tym temacie. Osobne tematy z zarzutów 3, 5, 6, 7 i uwag E1–E2 do założenia przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

K1 (kryteria końca, zmierzone ponownie na ab4387a8e):
| Kryterium | Pomiar | Wynik |
| P1 tsv ma wiersz dla każdego klucza locales/pl i data.ftl | PL 4698 kluczy, data.ftl 362; tsv 5060 wierszy, 0 brakujących, 0 zdublowanych, 9 kolumn | spełnione |
| P1 liczby na plik i ocena w raporcie | tsv: ui-city 654, ui-city3 576, ui-city2 564, ui-empire 524, ui-diplomacy 462, data 362; tabeli w raporcie nie sprawdzono (zakaz) | częściowo |
| P2 poprawione błędy sensu, urwane zdania, złe terminy | 62/62 wierszy z oceną błędu ma EN_przed != EN_po (+1 OTWARTE defekt weba zmieniony); wyjątek: grupa ttvw-* (Era Bronze vs Bronze Age), poza allowlistą | spełnione z wyjątkiem |
| P2 próba przeoczeń (reguła 100 kluczy) | 30 losowych wierszy „dobrze” (seed 20261225): brak błędu sensu | spełnione (próba) |
| P2 lista 30 sztywnych | w raporcie, nie zmierzona | nie zmierzono |
| P3 „+N handel” odmiana PL/EN | pl/ui-empire.ftl:55–61 selektor $handelNum; en/ui-empire.ftl:55–58 | spełnione |
| P3 „1 budynki” odmiana | edpl-budynki-licznik PL i EN; stary edpl-budynki usunięty, 0 odwołań | spełnione |
| P3 aria-label mapy przez t() | visibleMapSvg.ts:23 bez aria-label; main.ts:552 t('session-map-aria') | spełnione |
| P4 zmienne bez zmian (poza P3) | skrypt: zmiana zbioru zmiennych tylko edpl-handel-handel (P3); 157 innych wartości bez zmiany | spełnione |
| P4 testy parytetu zielone | node --test 734/735 pass | spełnione |
| P5 słowniczek w raporcie | w raporcie, nie zmierzony | nie zmierzono |
| P5 spójność terminów (spot) | give away 0 (baza 4); contentment 0 (baza 1); Assault EN 0, Storm 17; epoka Era Bronze vs Bronze Age nadal | częściowo (epoka: ODDAL) |
| P6 strażnik pisowni i testy i18n zielone | wszystkie bramki rc 0 (patrz TESTY) | spełnione |
| P7 CI po pushu | poza zakresem FC; NIE WYKONANO | nie zmierzono (zgodnie z dispatchem) |
| Granice allowlista, gra/, Rust, workflow | wszystkie pliki w allowliście; diff gra/ i rust-port/ pusty | spełnione |

ZARZUTY:
1. NAPRAW. locales/en/ui-misc3.ftl:22 `eohd-kultury = Culture pts`; render empireOverlayHud.ts:82 daje „Empire: 12 Culture pts · +3/t · 4 cities”.
2. NAPRAW. grep "give away" locales/en = 0 (baza 4). Zmienione: dtbt-brak-miast-do-oddania, dtbt-miasto-do-oddania, dtbt-wszystkie-miasta-do-oddania, dtbt-miasto-do-oddania-wycena.
3. ODDAL. Zarzut trafny. ttvw-epoka = Era (ui-cards.ftl:129), ttvw-brazu = Bronze (:131), składanie w techTreeView.ts:615 daje „Era Bronze”; locales mają „Bronze Age” (ui-cards.ftl:105, newgame.ftl:29). Baza miała „Age Bronze”, więc to nie regresja. Naprawa wymaga zmiany kodu poza allowlistą. Osobny temat.
4. NAPRAW. ui-city.ftl:379, ui-city3.ftl:476 → „Happiness bonus”; ui-empire.ftl:292 → „Happiness”. grep contentment locales/en = 0. Korekta słownika: wpis „contentment 0 zmian” w 24-obrona-r4 był błędny.
5. Część 1 ODDAL: locales/pl/newgame.ftl:213 „Latwy” vs web „Łatwy” (gra/data/ui-params.json:88 @07d2fbd72); klasyfikacja r4 „DO DECYZJI” była błędna. Część 2 ODDAL: „/ EN: …” w ng-city-limit-hint (pl/newgame.ftl:150) występuje też w webie (gra/src/ui/newGameFlow.ts:1808 @07d2fbd72). Osobny temat dla weba i PL.
6. ODDAL. Potwierdzone w bazie 772bb221: k05b-jednostki.ts:130, :131, :134; empireOverlayHud.ts:98. Poza allowlistą, pre-existing.
7. ODDAL (udokumentowany wyjątek). i18n-nazwy-z-kodu.exceptions.json ma wpis en:cac-garrison-units zgodny z cityAttackChoice.ts:183. Osobny temat tylko, jeśli właściciel chce „1 unit / 2 units”.
8. NAPRAW. git log --diff-filter=A: 13, 15, 17, 19, 23, 26, 27 w 8eb8ac04c; 28 w ab4387a8e; git status czysty; ls-tree zawiera 00–28 i tsv.
9. NAPRAW (część sprawdzalna). Liczby na plik zgodne z tsv; 5060 wierszy bez duplikatów. Obecność tabeli w raporcie 28 nie sprawdzona (zakaz czytania katalogu raportów).

USTALENIA DODATKOWE (FC):
E1 (nit, tsv): 5 wierszy data.ftl ma ocenę „DO DECYZJI CZŁOWIEKA” przy uwadze „zgodne z webem” (data-matrix-reason-*). Tekst zgodny z webem; reguła dispatchu: DECISION tylko gdy web nie rozstrzyga. Korekta oceny w tsv, nie blokuje.
E2 (pre-existing PL, osobny temat): locales/pl/ui-cards.ftl spr-nie-udalo-sie-odswiezyc bez diakrytyki.
E3: ocena „dobrze” dla ttvw-brazu/kamienia/zelaza nie uwzględnia składania w kodzie (przeoczenie objęte zarzutem 3).

PODSUMOWANIE: PASS-WITH-NOTES, defenseNeeded=false. Naprawy w allowliście potwierdzone pomiarem. Uwagi są realne, ale nie są regresją i ich naprawa wymaga zmian poza allowlistą. Kryterium P2 spełnione z wyjątkiem grupy ttvw-*; orkiestrator potwierdza tę część przy integracji.

Ścieżka raportu: /tmp/claude-0/s/978716030049/scratchpad/fc-N-EN-PRZEGLAD-2-20261224-r5/dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224/29-final-control-r5.md (worktree usunięty; kopia trwała: /tmp/claude-0/s/978716030049/scratchpad/fc5-29-final-control-r5.md).
