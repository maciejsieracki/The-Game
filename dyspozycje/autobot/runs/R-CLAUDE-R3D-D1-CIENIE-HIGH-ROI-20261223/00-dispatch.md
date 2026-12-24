# DISPATCH R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223 (dział D1 RENDERER, poz. 9)
## WYZWALACZ
Zwolnione miejsce po D1-28 z D1-31 (FC PASS-WITH-NOTES). Poz. 3 i 6 czekają na scalenie D3-1 i D1-23, sceny 4 i 29-35 na kolejkę scaleń scen.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Referencją high jest llvmpipe z MSAA 4x (R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223). Trzy otwarte sprawy:
(A) cienie modeli miast i jednostek w high nie mają własnego ROI, więc ich brak lub przesunięcie nie jest wykrywane osobno;
(B) znalezisko D1-21: port rysuje w high ciemne ukośne pasy na platformach cudów roquepertuse i osada_aschaffenburg, których web nie rysuje;
(C) wąski margines sceny borders w medium: ROI border0@11,8>11,9, SSIM 0,9028 przy progu 0,90.
## NAJPIERW
Stan PRZED na bazie tematu: (A) w istniejących scenach cities, units, cities-size, units_era: piksele zmienione przez cień w webie (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75; klatka z cieniami i bez) oraz w porcie, maska cienia obu stron, MAE / BAD% / SSIM; (B) klatki web i Rust obu cudów w high, położenie, kierunek i jasność pasów, porównanie parametrów cienia (bias, normalBias, rozmiar i zakres mapy cieni, filtr PCF, near/far, kto rzuca i przyjmuje cień) z webem; (C) mapa różnic ROI: które piksele i dlaczego.
## GOAL
Cienie miast i jednostek w high są porównane z webem na poziomie ROI, ciemne pasy na cudach mają dowiedzioną przyczynę i znikają, a wąski margines borders ma dowiedzioną przyczynę.
## KRYTERIA KOŃCA
1. ROI cieni dla miast i jednostek w istniejących scenach, liczone z rzutu geometrii na płaszczyznę odbioru wzdłuż kierunku światła, nie z obrazu; wynik w high w README. Bez nowej sceny w liście SCENES.
2. Negatyw: port bez cieni i port z cieniem przesuniętym czerwienią te ROI w high przy niezmienionych progach, z podanymi marginesami pozytywu i negatywu. Jeśli bez zmiany progów się nie da: DECISION_REQUIRED z tabelą liczb.
3. (B) przyczyna pasów wykazana pomiarem i poprawiona u źródła zgodnie z webem; pasów nie ma na obu cudach w high, liczby PRZED i PO; sprawdzone, czy ta sama wada nie dotyczy innych modeli. Jeśli przyczyną jest rasteryzator, dowód pomiarem, nie założenie.
4. (C) przyczyna z liczbami. Wada portu poprawiona; różnica rasteryzatora opisana. Progu i ROI nie luzuj.
5. Zmiana w rendererze, jeśli jest, ma test czerwieniejący po jej cofnięciu. Pozostałe sceny i negatywy bez regresji; każda zmieniona klatka wymieniona z metryką PRZED i PO wobec weba.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie dobieraj bias ani innych parametrów cienia tak, żeby pasy znikły: wartości mają wynikać z weba. Lepszy wynik jednej sceny kosztem innej nie jest naprawą. ROI, w którym cień nie zmienia pikseli weba, nie jest dowodem.
## ALLOWLISTA
rust-port/renderer/tests/** , rust-port/renderer/tools/web_compare/** , rust-port/renderer/src/gpu.rs i rust-port/renderer/src/gpu/** oraz rust-port/renderer/src/models/** tylko przy dowiedzionej wadzie portu, .github/workflows/rust-renderer.yml (liczby i komentarze web_compare), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223/.
Równoległe tematy (D1-5, D1-7, D1-8, D1-25, D1-28) zmieniają gpu_web_compare.rs, run.sh, README i listy scen, a D1-28 także gpu/plates.rs, gpu/effects.rs i gpu/draw.rs: istniejących wpisów nie przestawiaj, zmiany w tych plikach ogranicz do minimum.
## IZOLACJA
Jeden worktree tematu, baza 1f3686a840a3276a5772524fba3db9e8aeff5a8a (wip). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu, clippy -D warnings (oba), fmt --check; run.sh all medium (rc=0); high dla całej listy z rust-renderer.yml (rc=0; clouds_low i clouds_medium odrzuca kontrola referencji, znany stan, poz. 36); negatywy zmienionych scen; check-reference.sh; actionlint; git diff --check. Przy zmianie w src/gpu także z src-tauri: cargo test --features gpu3d --lib bez filtra nazwy.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/, src-tauri i engine; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji.
## ŚRODOWISKO
Równolegle działają dwa inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-cienie, nie zmieniaj cudzych katalogów ani procesów. Duże katalogi (target, node_modules, klatki) usuń po użyciu.

## RUNDA 2 (kontrolna po scaleniu z wip), dopisana 2026-12-23
Wyzwalacz: wip zmienił te same pliki (konflikty w 5) i dodał sceny, których runda 1 nie widziała. Scalenie 32fc0a70ca65f106310be227ae27ee0b1d7e6d38 zawiera D1-8 (checkDrawOrder, sortowanie po clip z), D1-24 (ROI warstw brzegu), D1-25+36 (referencja bez MSAA dla clouds_low i clouds_medium, 38 scen w high), SCENA-STREFY i D3-1. Konflikty rozwiązane przez zachowanie obu stron. Baza rundy: 32fc0a70ca65f106310be227ae27ee0b1d7e6d38.
Kryteria rundy 2 (kryteria rundy 1 obowiązują nadal):
R2-1. ROI warstwy cienia i checkDrawOrder działają razem: dodatkowe klatki (bez cieni, światło 0) nie zmieniają klatki głównej web.png ani listy drawOrder. Negatywy WEB_COMPARE_SHADOW (off, shift, units) dają FAIL z ROI, nie z kolejności rysowania.
R2-2. Flagi cienia nowych na tej gałęzi partii (sceny culture_religion_range, city_okolica, worker_fields, shore) są zgodne z webem; tabela w teście flag obejmuje ich etykiety albo test uzasadnia, dlaczego nie musi.
R2-3. README, komentarze yml i liczby scen zgodne ze stanem po scaleniu.
R2-4. Bez regresji: run.sh all medium i all high rc=0 (po 38 scen), check-reference.sh, komplet bramek z rundy 1 wraz z src-tauri --features gpu3d --lib. Klatki medium portu identyczne bajtowo z wip.
Allowlista jak w rundzie 1. Jeśli kod po scaleniu spełnia kryteria, dodaj tylko brakujące testy, opisy i pomiary.
