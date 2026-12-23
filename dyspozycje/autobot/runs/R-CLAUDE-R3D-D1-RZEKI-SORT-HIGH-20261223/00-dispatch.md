# DISPATCH R-CLAUDE-R3D-D1-RZEKI-SORT-HIGH-20261223 (dział D1 RENDERER, poz. 8)
## WYZWALACZ
Zwolnione miejsce po D1-7 (FC PASS-WITH-NOTES). Poz. 3 czeka na D3-1, poz. 4 i sceny 29-35 na kolejkę scaleń scen, poz. 6 dotyka plików trwającego D1-23.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
R-CLAUDE-R3D-SORT-PRZEZROCZYSTE-20261223 zmienił sort_center przezroczystych (rzeki, tabliczki, sprite'y, instancje) na zgodny z three r169; w 13 scenach nie zmienił pikseli, a porównania ROI rzek nie było. README web_compare podaje, że pominięcie rzek (WEB_COMPARE_NO_RIVERS=1) w scenie rivers nie jest wykrywane progami całej klatki, a scena nie ma ROI rzek. Tabliczki jednostek mają ROI w units i labels_*.
## NAJPIERW
Stan PRZED na bazie tematu, medium i high: (a) klatka rivers z rzekami i bez nich: MAE, BAD%, SSIM całej klatki oraz liczba pikseli zmienionych przez rzeki w webie (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75) i w porcie; (b) ROI tabliczek w units i labels_* z istniejących scen; (c) kolejność rysowania przezroczystych (renderOrder, z, id) w miejscach, gdzie rzeka lub tabliczka nakłada się na inny przezroczysty obiekt, w webie i w porcie.
## GOAL
Rzeki i tabliczki w high są porównane z webem na poziomie ROI, każda różnica ponad próg ma dowiedzioną przyczynę, a bramka wykrywa brak rzek bez zmiany progów.
## KRYTERIA KOŃCA
1. Scena rivers ma ROI rzek liczone z rzutu geometrii wstęg; wynik MAE / BAD% / SSIM per ROI w medium i high podany w README. Bez nowej sceny w liście SCENES.
2. WEB_COMPARE_NO_RIVERS=1 czerwieni scenę rivers w medium i high, z podanymi marginesami pozytywu i negatywu. Jeśli bez zmiany progów się nie da: DECISION_REQUIRED z tabelą liczb.
3. Tabliczki w high: tabela ROI z istniejących scen; każda wartość ponad próg ma przyczynę.
4. Kolejność przezroczystych rzeka/tabliczka wobec nakładających się obiektów (woda, brzeg, granice, podświetlenie, mgła, etykiety: te, które web rzeczywiście rysuje razem) zgodna z three r169, wykazana testem czerwieniejącym po odwróceniu kolejności albo wykazany brak takich nakładań.
5. Różnica ponad próg będąca wadą portu jest naprawiona u źródła; różnica rasteryzatora jest dowiedziona pomiarem, nie założona.
6. Pozostałe sceny i negatywy bez regresji.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie dobieraj ROI tak, żeby negatyw wyszedł czerwony kosztem pozytywu na granicy; podaj oba marginesy, także dla najsłabszego ROI. ROI z rzutu geometrii, nie ręcznie z obrazu. ROI, w którym rzeka nie zmienia pikseli weba, nie jest dowodem.
## ALLOWLISTA
rust-port/renderer/tests/** , rust-port/renderer/tools/web_compare/** , .github/workflows/rust-renderer.yml (liczby i komentarze web_compare), rust-port/renderer/src/gpu.rs i rust-port/renderer/src/gpu/** tylko przy dowiedzionej wadzie portu, dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-RZEKI-SORT-HIGH-20261223/.
Równoległe tematy (D1-5, D1-7, D1-28) dopisują sceny na końcu list i własne funkcje ROI w gpu_web_compare.rs: istniejących wpisów nie przestawiaj, zmiany wspólnych funkcji ROI ogranicz do minimum, inne sceny mają zachować wyniki.
## IZOLACJA
Jeden worktree tematu, baza 5f9cd9b6453d19af746a20321a25d6c7ffe88506 (wip). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu, clippy -D warnings (oba), fmt --check; run.sh all medium (rc=0); high dla całej listy z rust-renderer.yml (rc=0; clouds_low i clouds_medium odrzuca kontrola referencji, znany stan, poz. 36); negatywy zmienionych scen; check-reference.sh; actionlint; git diff --check.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/, src-tauri i engine; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji.
## ŚRODOWISKO
Równolegle działają dwa inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-rzeki, nie zmieniaj cudzych katalogów ani procesów. Duże katalogi (target, node_modules, klatki) usuń po użyciu.
