# DISPATCH R-CLAUDE-R3D-D1-SCENY-NAKLADKI-20261224 (dział D1 RENDERER, poz. 29 SCENA-OBLEZENIE i 32 SCENA-BUILD-HIGHLIGHT w jednej paczce)
## WYZWALACZ
Wolne miejsce po D1-3+6 (FC PASS-WITH-NOTES r2). Obie pozycje to luki 1 i 8 raportu R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223: znaki na mapie, których żadna scena web_compare nie rysuje. D1-9 zostawił oblężenie sprawdzone tylko flagami cienia, bez obrazu.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Web = pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, katalog gra/src/render: siegeMarker.ts:71 (SiegeMarkerRenderer), siegeCampModels.ts:124 (buildSiegeCampGroup), buildHighlight.ts:7, rangeOverlay.ts:475-477 (MINE_ELIGIBLE_TINT_*), oraz ich wywołania w main.ts. Numery linii pochodzą z raportu, sprawdź je. Port: rust-port/renderer/src/models/misc/siege.rs, src/overlays.rs, src/view/overlays.rs (mine_eligible_group), src/map_units/overlays.rs i eksport w src/gpu. Okno (src-tauri/src/gpu3d) rysuje oblężenie i podświetlenie budowy: sprawdź, jakimi funkcjami, i użyj w scenie tych samych. Wzór scen i reguły: rust-port/renderer/tools/web_compare/README.md.
## NAJPIERW
Stan PRZED dla każdego znaku: warunek pojawienia się w webie (plik:linia), geometria, materiał, krycie, renderOrder, wysokość na płaskim i na wzgórzu, reguła zoomu i mgły; co robi port i co podaje okno.
## GOAL
Znacznik i obóz oblężenia oraz podświetlenie heksów do budowy (w tym heksy pod kopalnię i duch budowli, jeśli web go rysuje na mapie) mają w web_compare dowód zgodności z webem na poziomie ROI w medium i high.
## KRYTERIA KOŃCA
1. Dwie nowe sceny na KOŃCU list: siege (oblegane miasto, znacznik, obóz; w high także ROI cienia obozu warstwą cienia z D1-9) i build_highlight (heksy płaskie i wzgórza, dozwolone i niedozwolone, jeśli web je rozróżnia). Web rysuje swoimi funkcjami z pinu, nie kopią.
2. ROI z geometrii na każdy znak; PASS w medium i high przy niezmienionych progach; checkDrawOrder bez wrong i webOnly; wpis na liście high CI.
3. Negatywy w obu jakościach: brak każdego rodzaju znaku z osobna, zły kolor podświetlenia, a dla obozu także brak cienia w high dają FAIL z ROI. Czego obraz nie wykrywa, wypisz wprost i przypilnuj testem liczbowym.
4. Skala znaku oblężenia przy najbliższym i najdalszym zoomie zgodna z webem (test liczbowy albo scena); D1-11 tego nie zmierzył.
5. Różnica ponad próg: wada portu naprawiona u źródła, z testem, który czerwienieje po mutacji; różnica rasteryzatora tylko z dowodem pomiarowym.
6. Klatki dotychczasowych scen identyczne bajtowo z bazą; jeśli naprawa portu je zmienia, wypisz które i pokaż, że bliżej weba. README, komentarze yml i liczby scen zgodne ze stanem.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Funkcja w porcie nie jest dowodem rysowania, a zielona scena nic nie znaczy, jeśli znaku w ROI prawie nie widać: podaj liczbę pikseli weba, które zmienia każdy znak, i zapas negatywu do progu. Znak, którego web nie rysuje na mapie, opisz jako „nie dotyczy”, bez kodu.
## ALLOWLISTA
rust-port/renderer/tests/**, rust-port/renderer/tools/web_compare/**, rust-port/renderer/src/** (tylko naprawa wady wykrytej przez nową scenę i flagi cienia), .github/workflows/rust-renderer.yml (lista high, liczby i komentarze web_compare), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-SCENY-NAKLADKI-20261224/.
Równolegle trwają D1-4+33+34+35 (sceny z modelami: miasto na wzgórzu, galera, świnie i oaza, drogi) i D1-40+30 (nakładki okna, scena trade_routes): istniejących wpisów nie przestawiaj, zmiany w plikach wspólnych ogranicz do minimum. Podpięcie w oknie zostaje bez zmian; brak zgłoś w raporcie.
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-sceny-nakladki, baza e1283ead8a419b55a23717733508424a931ad23d (wip + D1-15+39 + D1-3+6, 47 scen). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu (--test-threads=1), clippy -D warnings (oba), fmt --check; run.sh all medium i all high (rc=0); negatywy; check-reference.sh; actionlint; git diff --check. Kod musi się kompilować na Rust 1.88 (cargo +1.88 jest zainstalowane; rust-version i job MSRV w CI). Przy zmianie publicznego API renderera także src-tauri cargo test --locked --features gpu3d --lib.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi i kamery istniejących scen bez zmian; bez gra/, src-tauri i engine; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Decyzja produktowa lub zmiana progu = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-oblez, nie zmieniaj cudzych katalogów ani procesów. Ustaw CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0; duże katalogi (target, node_modules, klatki) usuń po użyciu.
