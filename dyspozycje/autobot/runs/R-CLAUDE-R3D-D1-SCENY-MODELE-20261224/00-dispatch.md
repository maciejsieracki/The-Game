# DISPATCH R-CLAUDE-R3D-D1-SCENY-MODELE-20261224 (dział D1 RENDERER, poz. 4, 33, 34 i 35 w jednej paczce)
## WYZWALACZ
Wolne miejsce po D1-15+39 (FC PASS-WITH-NOTES). Poz. 4 jest pierwsza w kolejce; 33, 34 i 35 to ten sam rodzaj pracy: modele, których żadna scena web_compare nie rysuje (raport R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223, luki 9, 10, 11, 13).
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Web = pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, katalog gra/src/render: hideDecorAtHex (scene.ts:3172-3216), galera-model.ts:63, swinia-trzoda.ts:171, oaza-pustynia.ts:201 i 241-247, droga-6-ramion.ts:153. Numery linii pochodzą z raportów, sprawdź je. Port: rust-port/renderer/src (view/decor_hide.rs, models/unit_core/galera.rs, models/improvements/zwierzeta.rs i droga.rs, decor/placement/desert.rs). Wzór scen: rust-port/renderer/tests/gpu_web_compare.rs i tools/web_compare (README opisuje reguły ROI, negatywów i kolejności rysowania). Baza ma 47 scen; asercja flag cienia zatrzyma scenę z oświetloną rodziną partii bez wiersza w WEB_SHADOW_FLAGS: dopisz wtedy flagi według weba.
## NAJPIERW
Stan PRZED dla każdego elementu: jak i kiedy web go rysuje (plik:linia, warunek), jak robi to port, i czy istniejąca scena go pokazuje.
## GOAL
Miasto i cud na wzgórzu i górze, galera na wodzie, trzoda świń, oaza z wydmami oraz sieć dróg z rozgałęzieniami mają w web_compare dowód zgodności z webem na poziomie ROI w medium i high.
## KRYTERIA KOŃCA
1. Sceny (najwyżej cztery nowe, na KOŃCU list): miasto i cud na wzgórzu i na górze (bryła, las i brzeg pod nimi ukryte jak w webie); galera przy brzegu; świnie i oaza z wydmą; drogi: odcinek prosty, zakręt, rozgałęzienie i skrzyżowanie. Web rysuje swoimi funkcjami z pinu, nie kopią.
2. ROI z geometrii na każdy obiekt; PASS w medium i high przy niezmienionych progach; checkDrawOrder bez wrong i webOnly; wpis na liście high CI.
3. Negatywy w obu jakościach: brak każdego obiektu z osobna daje FAIL z jego ROI; dla miasta i cudu także bryła wzgórza pozostawiona pod modelem; dla dróg brak jednego połączenia. Czego obraz nie wykrywa, wypisz wprost i przypilnuj testem liczbowym.
4. Różnica ponad próg: wada portu naprawiona u źródła, z testem, który czerwienieje po mutacji; różnica rasteryzatora tylko z dowodem pomiarowym.
5. Klatki dotychczasowych 47 scen identyczne bajtowo z bazą; jeśli naprawa portu je zmienia, wypisz które i pokaż, że bliżej weba.
6. README, komentarze yml i liczby scen zgodne ze stanem.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zielona scena nic nie znaczy, jeśli obiektu w ROI prawie nie widać: podaj liczbę pikseli weba, które zmienia każdy obiekt, i zapas negatywu do progu. Nie dobieraj kamery tak, żeby ukryć różnicę; jeśli wynik zależy od kadru, pokaż to.
## ALLOWLISTA
rust-port/renderer/tests/**, rust-port/renderer/tools/web_compare/**, rust-port/renderer/src/** (tylko naprawa wady wykrytej przez nową scenę i flagi cienia; bez src/view/decor_hide.rs, src/view/frame.rs i src/session_map/**, które zmienia D1-3+6), .github/workflows/rust-renderer.yml (lista high, liczby i komentarze web_compare), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-SCENY-MODELE-20261224/.
Równolegle trwają D1-3+6 (trwały zbiór ukrytych heksów) i D1-40+30 (nakładki okna, scena trade_routes): istniejących wpisów nie przestawiaj, zmiany w plikach wspólnych ogranicz do minimum. Poza zakresem: budowa ulepszeń (poz. 32), oblężenie (poz. 29), komplet złóż i ulepszeń (poz. 43, 44).
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-sceny-modele, baza 18a26511545dbd497c5d528d9e4577eb4b5bfd9f (wip + D1-15+39). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu (--test-threads=1), clippy -D warnings (oba), fmt --check; run.sh all medium i all high (rc=0); negatywy; check-reference.sh; actionlint; git diff --check. Przy zmianie publicznego API renderera także src-tauri cargo test --locked --features gpu3d --lib.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi i kamery istniejących scen bez zmian; bez gra/, src-tauri i engine; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Decyzja produktowa lub zmiana progu = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-modele, nie zmieniaj cudzych katalogów ani procesów. Ustaw CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0; duże katalogi (target, node_modules, klatki) usuń po użyciu.
