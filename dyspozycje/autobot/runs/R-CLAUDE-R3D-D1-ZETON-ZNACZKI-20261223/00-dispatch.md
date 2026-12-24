# DISPATCH R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223 (dział D1 RENDERER, poz. 28, z poz. 31 SCENA-GENERAL-PIERSCIEN)
## WYZWALACZ
Odblokowana zależność: D1-11 ETYKIETY-SKALA-ZOOM (FC PASS-WITH-NOTES r3), którego Obrona wykazała brak tych znaków w porcie; przydział orkiestratora 2026-12-23.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Web (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75): gra/src/render/unitVeteranBadges.ts (gwiazdki weterana, gwiazda dowódcy), unitUpgradeBadges.ts (odznaki Koszar i Kuźni), unitStatPlate.ts (ownerIconMaterial, ikona właściciela, miejsce rządka odznak), generalHexRing.ts (obwódka generała), wywołania w units.ts. Port: map_units/general_ring.rs i map_units/mod.rs liczą obwódkę, ale nic jej nie rysuje; gpu/label_sprites.rs, gpu/plates.rs i gpu/part_lod.rs to istniejące ścieżki rysowania plakietki i etykiet.
## NAJPIERW
Stan PRZED: tabela znak po znaku: reguła weba (plik:linia, warunek pojawienia się, geometria, kolor, położenie, krycie, renderOrder, zachowanie przy zoomie i mgle), co port już liczy, co rysuje, skąd w DTO sesji pochodzą dane (poziom weterana, dowódca, poziomy ulepszeń, właściciel, generał).
## GOAL
Port rysuje gwiazdki weterana i dowódcy, odznaki Koszar i Kuźni, ikonę właściciela na plakietce i obwódkę generała tak jak web.
## KRYTERIA KOŃCA
1. Każdy z pięciu znaków jest rysowany przez partie w renderer/src/gpu z istniejącego stanu MapUnitRenderer; test liczbowy porównuje geometrię, kolor, położenie i warunki z wartościami z kodu weba i czerwienieje po mutacji.
2. Warunki brzegowe jak w webie: poziom 0 bez znaku, liczba gwiazdek na poziom, jednostka obca i własna, generał z sąsiadami, zmiana szerokości obwódki z zoomem, mgła.
3. Sceny web_compare: znaki żetonu (różne poziomy na kilku jednostkach) i generał z obwódką wśród sąsiednich jednostek, z ROI na każdy znak; PASS w medium i high przy niezmienionych progach; przechodzące na liście high CI.
4. Negatywy: brak każdego znaku z osobna i zły poziom czerwienią ROI, z marginesami; czego obraz nie wykrywa, pilnuje test liczbowy, a raport mówi to wprost.
5. Dotychczasowe sceny: różnica dozwolona tylko tam, gdzie web te znaki rysuje, i wtedy bliżej weba; pozostałe klatki identyczne bajtowo.
6. Raport wymienia, co trzeba podpiąć w oknie (src-tauri) i których danych brakuje w DTO; tego nie zmieniaj (poz. 27 i dział D3).
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie wnioskuj o wyglądzie z nazw ani komentarzy; wartości weź z kodu pinu, a stan jednostek w scenie web ustaw jego własnymi funkcjami. Ustawienie stanu w porcie nie jest dowodem rysowania.
## ALLOWLISTA
rust-port/renderer/src/** z wyjątkiem src/view/** i src/improvements/** (równoległy temat OKNO-DEKOR-CUDA), rust-port/renderer/tests/**, rust-port/renderer/tools/web_compare/**, .github/workflows/rust-renderer.yml (lista high, liczby i komentarze web_compare), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223/.
Równoległe tematy dopisują własne sceny: nowe wpisy dodawaj na KOŃCU list, istniejących nie przestawiaj.
## IZOLACJA
Jeden worktree tematu, baza f58b4707b82e7c32e5bb35c2b10d6d46eb2d1400 (wip b25625455 scalony z -fc D1-11). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu, clippy -D warnings (oba), fmt --check; run.sh all medium (rc=0); high dla całej listy z rust-renderer.yml (rc=0; clouds_low i clouds_medium odrzuca kontrola referencji, znany stan, poz. 36); negatywy; check-reference.sh; actionlint; git diff --check.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/, src-tauri i engine; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Decyzja produktowa lub zmiana progu = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają dwa inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-zeton, nie zmieniaj cudzych katalogów ani procesów. Duże katalogi (target, node_modules, klatki) usuń po użyciu.

## RUNDA 2 (kontrolna po scaleniu), dopisana 2026-12-24
Wyzwalacz: kolej na ten temat w kolejce scaleń scen. Scalenie 9a61c77d216502cf71d0fcac2eff4284156df3c3 zawiera D1-7 (small_objects), D1-5, D1-8 (checkDrawOrder, sortowanie po clip z), D1-24, D1-25+36, SCENA-STREFY, D3-1 i D1-23. Konflikty rozwiązane przez zachowanie obu stron; trzy sceny tematu są na końcu list. Baza rundy: 9a61c77d216502cf71d0fcac2eff4284156df3c3.
Kryteria rundy 2 (kryteria rundy 1 obowiązują nadal):
R2-1. token_signs, general_ring i general_ring_far przechodzą w medium i high razem z checkDrawOrder: webOnly 0 i wrong 0, a obiekty o niejednoznacznym punkcie sortowania są policzone i opisane. Znaki, medalion i obwódka mają punkty sortowania jak w three; różnicę kolejności napraw u źródła, bez zwalniania kontroli.
R2-2. Negatywy trzech scen dają FAIL z ROI w obu jakościach. Negatyw, który usuwa obiekt portu, działa z webOnlyAllowed (CHANGED_OBJECTS_ENV); negatyw, który nie usuwa, zostawia pełną kontrolę kolejności.
R2-3. README, komentarze yml, nagłówki testu i run.sh zgodne ze stanem: 46 scen w obu jakościach.
R2-4. Bez regresji: run.sh all medium i all high rc=0 (po 46 scen), check-reference.sh, komplet bramek z rundy 1 oraz src-tauri --features gpu3d --lib (zmienione API renderera).
Allowlista jak w rundzie 1. Oszczędzaj dysk: ustaw CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0, usuwaj target po każdym etapie; brak miejsca na dysku przerwał już testy innym tematom (rc=101 bez błędu testu).
