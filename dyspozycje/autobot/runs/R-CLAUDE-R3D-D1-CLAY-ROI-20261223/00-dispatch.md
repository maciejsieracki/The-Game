# DISPATCH R-CLAUDE-R3D-D1-CLAY-ROI-20261223 (dział D1 RENDERER, poz. 7)
## WYZWALACZ
Zwolnione miejsce po D1-5 (FC PASS); kolejność zatwierdzona przez orkiestratora 2026-12-23, poz. 3 czeka na D3-1.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
W scenie resources brak samego złoża gliny nie czerwieni bramki: ROI SSIM 0,9018 medium / 0,9195 high przy progu 0,90 (README web_compare). Podobne znane luki: miedź w metals (0,9006 high), owce w animals (0,9881). Wzór analizy: runs/R-CLAUDE-R3D-PASKI-HIGH-20261223 i runs/R-CLAUDE-R3D-D1-MALE-OBIEKTY-20261223.
## NAJPIERW
Stan PRZED na bazie tematu: ROI gliny ze złożem i bez niego (MAE, BAD%, SSIM) w medium i high, rozmiar ROI, liczba pikseli i okien SSIM, które zmienia złoże, kontrast względem podłoża w webie (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75) i w porcie. Model gliny w porcie wobec weba: geometria i kolory.
## GOAL
Wiadomo z liczbami, dlaczego brak samego złoża gliny nie jest wykrywany, i bramka go wykrywa bez zmiany progów; jeśli to niemożliwe, gotowa jest decyzja o progu per obiekt z danymi.
## KRYTERIA KOŃCA
1. Przyczyna dowiedziona pomiarem: udział obiektu w ROI, kontrast, okna SSIM, maski; osobno wykluczona lub potwierdzona wada portu (model, kolor, położenie).
2. Jeśli da się bez zmiany progów i uczciwie wobec weba (na przykład ROI ciaśniej dopasowane do rzutu obiektu, kamera bliżej, osobna scena), brak samej gliny czerwieni bramkę w medium i high, z podanym marginesem, a scena poprawna przechodzi z marginesem nie gorszym niż przed zmianą.
3. To samo rozwiązanie sprawdzone dla miedzi w metals i owiec w animals: wykrywane albo liczby i powód, dlaczego nie.
4. Jeśli bez zmiany progów się nie da: STATUS DECISION_REQUIRED z tabelą wariantów progu per obiekt (wartość, margines pozytywu i negatywu, ryzyko fałszywych alarmów). Progu nie zmieniaj.
5. Dotychczasowe sceny i negatywy bez regresji.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie dobieraj ROI tak, żeby negatyw wyszedł czerwony kosztem pozytywu na granicy; podaj oba marginesy. ROI licz z rzutu geometrii obiektu, nie ręcznie z obrazu.
## ALLOWLISTA
rust-port/renderer/tests/** , rust-port/renderer/tools/web_compare/** , .github/workflows/rust-renderer.yml (lista high, liczby i komentarze web_compare), rust-port/renderer/src/models/** tylko przy dowiedzionej wadzie portu, dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-CLAY-ROI-20261223/.
Równoległe tematy (D1-11, D1-5) dopisują sceny labels_*, fog_objects, borders_multi, unit_moved i unit_march: nowe wpisy dodawaj na KOŃCU list, istniejących nie przestawiaj; wspólne funkcje ROI zmieniaj tak, żeby inne sceny zachowały wyniki.
## IZOLACJA
Jeden worktree tematu, baza 88fc9bce4f234641b8b0fe5f7f8ee560fa9ecbb6 (wip). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu, clippy -D warnings (oba), fmt --check; run.sh all medium (rc=0); high dla całej listy z rust-renderer.yml (rc=0; clouds_low i clouds_medium odrzuca kontrola referencji, znany stan, poz. 36); negatywy zmienionych scen; check-reference.sh; actionlint; git diff --check.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/, src-tauri i engine; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji.
## ŚRODOWISKO
Równolegle działają dwa inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-clay, nie zmieniaj cudzych katalogów ani procesów. Duże katalogi (target, node_modules, klatki) usuń po użyciu.

## RUNDA 2 (kontrolna po scaleniu), dopisana 2026-12-23
Wyzwalacz: kolej na ten temat w kolejce scaleń scen. Scalenie 306cc9b80d46707a761482776877b22849d860aa zawiera D1-5 (4 nowe sceny), D1-8 (checkDrawOrder), D1-24, D1-25+36, SCENA-STREFY. Konflikty rozwiązane przez zachowanie obu stron; small_objects jest na końcu list; powtórzona nazwa union_box rozdzielona (batches_box). Baza rundy: 306cc9b80d46707a761482776877b22849d860aa.
Kryteria rundy 2 (kryteria rundy 1 obowiązują nadal):
R2-1. small_objects przechodzi w medium i high razem z checkDrawOrder; każdy obiekt pominięty osobno (WEB_COMPARE_DROP_INDEX) daje FAIL z ROI. Jeśli DROP_INDEX wymaga webOnlyAllowed, dopisz go do CHANGED_OBJECTS_ENV; jeśli nie, uzasadnij pomiarem.
R2-2. README, komentarze yml, nagłówki testu i run.sh zgodne ze stanem: 43 sceny w obu jakościach. Zdanie README o różnicach przy odległości 0.6 doprecyzowane: 3 z 10 px leżą na obrysie miedzi (uwaga FC rundy 1).
R2-3. Bez regresji: run.sh all medium i all high rc=0 (po 43 sceny), check-reference.sh, komplet bramek z rundy 1.
Allowlista jak w rundzie 1.
