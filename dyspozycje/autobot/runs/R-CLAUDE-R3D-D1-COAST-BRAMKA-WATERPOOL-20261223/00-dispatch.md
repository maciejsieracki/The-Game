# DISPATCH R-CLAUDE-R3D-D1-COAST-BRAMKA-WATERPOOL-20261223 (dział D1 RENDERER, poz. 24)
## WYZWALACZ
Zwolnione miejsce po D1-25+36 (FC PASS-WITH-NOTES). Dziś zniknięcie warstwy waterPool wykrywa tylko test CPU; bramka obrazu tego nie widzi (uwaga z wcześniejszego FC).
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
waterPool to płaska tafla wody nad heksem PlytkieMorze niebędącym deltą (rust-port/renderer/src/terrain/coast.rs, CoastLayerKind::WaterPool; web: getCoastSharedGeometries i collectRobloxCoastWaterInst w gra/src/render/scene.ts, pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75). Scena coast w tests/gpu_web_compare.rs kadruje 3 heksy lądu przy wodzie (ROI = pudełko graniastosłupa heksu lądu), więc brak tafli na sąsiednim heksie wody mieści się w progach. Negatyw coast (WEB_COMPARE_DROP_OBJECT=1) zalewa pierwszy heks lądu i waterPool nie dotyka.
## NAJPIERW
Stan PRZED: usuń warstwę waterPool z klatki Rusta (mutacja tymczasowa) i zmierz scenę coast w medium i high: MAE / BAD% / SSIM kadru i ROI. Zmierz też, ile pikseli kadru zmienia ta mutacja i gdzie leżą. Jeśli tafli w ogóle nie widać (zasłania ją inna warstwa) także w web, opisz to z dowodem obrazowym i liczbami, zanim zaprojektujesz ROI.
## GOAL
Bramka obrazu web_compare sceny coast daje FAIL, gdy z klatki Rusta zniknie warstwa waterPool, w medium i w high, bez zmiany progów i bez zmiany istniejących klatek.
## KRYTERIA KOŃCA
1. Scena coast ma ROI obejmujące widoczną taflę waterPool na heksach PlytkieMorze niebędących deltą; położenie ROI liczone z geometrii i mapy, nie wpisane ręcznie. Dotychczasowe ROI coast@q,r zostają.
2. Negatyw usuwający waterPool z klatki Rusta (włączany zmienną środowiska, wzorem istniejących WEB_COMPARE_WRONG_* / DROP_*) daje FAIL w medium i w high, a FAIL pochodzi z nowych ROI; referencja web ma PASS. Dotychczasowy negatyw coast nadal daje FAIL.
3. Bez mutacji scena coast przechodzi w medium i high; liczby nowych ROI w raporcie i README.
4. Sprawdź tą samą mutacją pozostałe warstwy brzegu (waterEdge, waterLagoon, waterTongue, landSand): tabela, które bramka obrazu wykrywa, a które nie. Warstwę objętą tym samym rodzajem ROI dołącz, jeśli nie wymaga nowej sceny ani nowej kamery; resztę opisz jako lukę z powodem.
5. Progi, kamery, lista scen i klatki wszystkich scen bez zmian (web.png i rust.png coast PRZED i PO identyczne bajtowo); run.sh all medium rc=0.
Jeśli kryterium 2 jest niewykonalne przy tych progach i tej kamerze (tafla zasłonięta albo zbyt podobna do tła), nie naciągaj ROI: podaj pomiar i zwróć DECISION_REQUIRED z propozycją (nowa kamera lub nowa scena).
## REGUŁA PRZECIW SAMOOSZUKIWANIU
FAIL negatywu nie jest dowodem, jeśli mutacja usuwa coś więcej niż waterPool albo gdy ROI jest tak małe, że padłoby od każdej różnicy. Pokaż, że mutacja zmienia wyłącznie piksele tafli, podaj rozmiar ROI w pikselach i zapas do progów w stanie poprawnym.
## ALLOWLISTA
rust-port/renderer/tests/gpu_web_compare.rs, rust-port/renderer/tests/support/** (tylko gdy konieczne), rust-port/renderer/tools/web_compare/** , dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-COAST-BRAMKA-WATERPOOL-20261223/. Kod w rust-port/renderer/src/** bez zmian; jeśli pomiar ujawni błąd renderera, opisz go i zwróć w uwagach.
Równoległe tematy (D1-5, D1-7, D1-8, D1-9, D1-28) zmieniają gpu_web_compare.rs, run.sh i README: istniejących wpisów nie przestawiaj, zmiany ogranicz do minimum.
## IZOLACJA
Jeden worktree tematu, baza 2ac06375f3d4bbe46ac31e19c23ec93760a5f67c (wip). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu (--test-threads=1), clippy -D warnings (oba), fmt --check; run.sh all medium; coast w high z negatywami; check-reference.sh; git diff --check. run.sh all w high pada na bazie wyłącznie na clouds_low i clouds_medium (naprawione w D1-36, jeszcze nie na wip): to nie jest regresja.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/, src-tauri i engine; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji.
## ŚRODOWISKO
Równolegle działają inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-coast, nie zmieniaj cudzych katalogów ani procesów. Duże katalogi (target, node_modules, klatki) usuń po użyciu.
