# DISPATCH R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM-20261223 (dział D1 RENDERER, poz. 11)
## WYZWALACZ
Zwolnione miejsce po D1-2 (FC PASS-WITH-NOTES); orkiestrator wskazał poz. 11 jako następną rozłączną z trwającymi tematami (2026-12-23).
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## NAJPIERW
Web w pinie 07d2fbd72f758705f8e1d59cc4968027ffbafe75: jak zoom zmienia skalę, przezroczystość i widoczność etykiet i plakietek (plakietki jednostek unitStatPlate.ts, plakietki miast cityMapStatChip.ts, setBadgeZoomLod, zoomLod.ts, pozostałe etykiety mapy 3D) oraz jakie są granice zoomu kamery. Stan PRZED w porcie dla tych samych odległości.
## GOAL
Etykiety i plakietki na mapie 3D przy minimalnym i maksymalnym zoomie wyglądają w porcie jak w webie: rozmiar, położenie, widoczność i przezroczystość.
## KRYTERIA KOŃCA
1. Tabela reguł weba z plikami i liniami pinu oraz odpowiednikami w porcie; dla każdej reguły zgodne albo naprawione.
2. Test liczbowy skali i widoczności wobec wartości wypisanych z kodu weba dla minimum, maksimum i progów LOD (tuż poniżej i powyżej progu); test czerwienieje po mutacji reguły.
3. Sceny web_compare z kamerą przy min i max zoomie, z ROI etykiet: PASS w medium przy niezmienionych progach; w high wynik zmierzony i zapisany, na listę CI high dopisz tylko to, co przechodzi.
4. Negatywy: brak plakietki i błędna skala plakietki czerwienią bramkę obrazu.
5. Dotychczasowe sceny web_compare bez regresji.
Jeśli port już jest zgodny, dowód w testach i scenach bez zmian w src/.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Scena z kamerą w środku zakresu nie dowodzi niczego o skrajnych zoomach. Pokaż odległość kamery w obu silnikach i to, że etykieta jest w kadrze. Etykieta ukryta w obu nie jest dowodem zgodności rozmiaru.
## ALLOWLISTA
rust-port/renderer/src/** z wyjątkiem src/view/** (równoległy temat ULEPSZENIA-SESJA-OKNO), rust-port/renderer/tests/**, rust-port/renderer/tools/web_compare/{entry.ts,run.sh,README.md}, .github/workflows/rust-renderer.yml (tylko lista high), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM-20261223/.
Równoległe tematy też zmieniają gpu_web_compare.rs, run.sh i README: nowe sceny i sekcje dopisuj na KOŃCU list, istniejących wpisów nie przestawiaj. render-web.mjs i compare.mjs bez zmian.
## IZOLACJA
Jeden worktree tematu, baza c52d09bc247ec36b7cd7859a1d2b319f2a1afdaf (wip). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu, clippy -D warnings (oba), fmt --check; run.sh all medium (rc=0) i high (nie przechodzi wyłącznie znany artefakt animals); negatywy; actionlint przy zmianie workflow; git diff --check. Komendy jak w rust-renderer.yml.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/, src-tauri i engine; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Decyzja produktowa lub zmiana progu = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają dwa inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-etykiety, nie zmieniaj cudzych katalogów ani procesów. Duże katalogi (target, node_modules, klatki) usuń po użyciu.

## DOPISEK RUNDY 2 (po scaleniu z wip, 2026-12-23)
Runda 1: Final Control PASS-WITH-NOTES na 3d77d9ac2 (baza c52d09bc2). Do gałęzi scalono wip de31cf52d5dd76351ec540a0a787d092a29e8fed; to jest teraz baza do oceny diffu (git diff de31cf52d5dd76351ec540a0a787d092a29e8fed HEAD). Konflikty w gpu_web_compare.rs, run.sh i README rozwiązano przez zachowanie obu stron: sceny z wip, potem sceny labels_*.
Zadanie rundy: potwierdzić, że scalenie nie zgubiło żadnej sceny, ROI, negatywu ani sekcji żadnej ze stron (w tym presetów chmur i fog_edge), i zmierzyć pełne bramki dispatchu od nowa dla wszystkich scen, medium i high.
Poza zakresem, zgłoszone orkiestratorowi: podłączenie nowych etykiet i reguł zoomu w src-tauri; gwiazdki weterana i dowódcy, odznaki Koszar i Kuźni, ikona właściciela na plakietce, obwódka generała.

## DOPISEK RUNDY 3 (po scaleniu z wip, 2026-12-23)
Runda 2: Final Control PASS-WITH-NOTES na 89d446bbc. Scalono wip f732fafad96e6e2894f6de0688e4d631c691bf34; to jest teraz baza do oceny diffu. Na wip weszła D1-21: referencja high to Chromium na Mesa llvmpipe z MSAA 4x (reference.mjs, check-reference.sh), nie SwiftShader. Konflikty w rust-renderer.yml i entry.ts rozwiązano przez zachowanie obu stron (odczyt __GL z D1-21 i zoomInfo z tego tematu; lista high z wip plus 5 scen labels_*, liczba 29 w nazwie kroku jest tymczasowa).
Zadanie rundy: zmierzyć 6 scen labels_* w high na nowej referencji (labels_max według rundy 1 powinna przejść: 0,9401), dopisać przechodzące na końcu listy high, ustalić prawdziwą liczbę scen w nazwach kroków i komentarzach, poprawić liczby high i opis labels_max w README i komentarzach oraz powtórzyć pełne bramki. Okna labels_max (4K) i labels_max_icons (8K) muszą dać poprawny odczyt renderera i 4 próbek. Bramka „w high nie przechodzi wyłącznie animals" jest nieaktualna: w high mają przejść wszystkie sceny.
Sceny fog_edge, clouds_low i clouds_medium w high domyka równoległy temat D1-5 SCENY-4: zmierz je tylko dla regresji i nie dopisuj ich do listy ani README.

## DOPISEK RUNDY 3, część 2 (po commicie Operatora f6ce59407, 2026-12-23)
W trakcie rundy na wip weszła scena cities-size (MIASTA-ROZMIAR), dlatego przed Evaluatorem scalono wip 3232ad10904d68fff6d51da48120613318f92cf8; to jest teraz baza do oceny diffu. Konflikty list scen, rust-renderer.yml i importu warunku scen w gpu_web_compare.rs rozwiązano przez zachowanie obu stron: 34 sceny, 30 z ROI, 31 na liście high (25 z wip + 6 labels_*).
Evaluator i Final Control mierzą scalony stan od nowa: wszystkie sceny medium i high, w tym cities-size w high obok scen labels_*, zgodność liczby scen w README, nazwie kroku i komentarzach oraz pełne bramki.
clouds_low i clouds_medium w high odrzuca kontrola referencji (stały preset bez MSAA): to znany stan bazy, przydzielony jako D1-36, i nie jest wadą tego tematu. Nie ma ich na liście high.
