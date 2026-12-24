# DISPATCH R-CLAUDE-R3D-D1-PODSWIETLENIE-ZASIEGU-HIGH-20261224 (dział D1 RENDERER, poz. 15 i 39; wznowienie z węższym zakresem)
## WYZWALACZ
Warunek wznowienia spełniony: D1-8, D1-5 i SCENA-STREFY są na wip. Poprzedni run (R-CLAUDE-R3D-D1-PODSWIETLENIE-ZASIEGU-HIGH-20261223) zatrzymał orkiestrator działu w rundzie 1, bo scena culture_religion_range powstała równolegle i baza była stara.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Web = pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75. Poz. 15: dyski zasięgu ruchu i celów ataku (render/units.ts, setHighlight i pokrewne) nie mają własnych ROI w web_compare. Zasięg kultury i religii ma już scenę culture_religion_range: nie powtarzaj jej. Podpięcie nakładek w oknie to równoległy temat D1-40, podświetlenie budowy to poz. 32.
Poz. 39: na płaskim lądzie pierścień zaznaczenia i trasa rysują się w porcie w odwrotnej kolejności niż w three (11 px medium, 13 px high, w progach). Wskazana przyczyna: pozycja sortowania w f32 zamiast f64 w MeshBatch (src/gpu/draw.rs, checkDrawOrder w tools/web_compare/entry.ts).
Materiał pomocniczy: /tmp/claude-0/s/218333677448/scratchpad/zasieg-czesc.patch, nieskończona i niezweryfikowana zmiana z poprzedniego runu na innej bazie (m.in. pozycje sortowania f64). Możesz z niej korzystać, ale każdą linię sprawdź; nie jest dowodem.
## NAJPIERW
Stan PRZED: (a) jak web rysuje dyski ruchu i ataku (materiał, krycie, renderOrder, wysokość na płaskim i na wzgórzu, plik:linia), a jak port; (b) ROI sceny selection w obu jakościach; (c) wynik checkDrawOrder dla pary pierścień/trasa.
## GOAL
Dyski zasięgu ruchu i ataku mają w web_compare dowód zgodności z webem na poziomie ROI w medium i high, a pierścień zaznaczenia i trasa rysują się w kolejności three.
## KRYTERIA KOŃCA
1. Scena web_compare z dyskami ruchu i ataku, na heksie płaskim i na wzgórzu, ROI liczone z geometrii, w obu jakościach PASS; web rysuje swoimi funkcjami z pinu. Jeśli wystarczy rozszerzyć ROI istniejącej sceny selection, nie twórz nowej; nowa scena trafia na KONIEC list.
2. Negatywy: brak dysków ruchu, brak dysków ataku i zamienione kolory dają FAIL z ROI w obu jakościach, przy referencji PASS. Podaj liczbę pikseli weba, które zmienia nakładka w każdym ROI, i zapas do progu.
3. Różnica ponad próg: wada portu naprawiona u źródła; różnica rasteryzatora tylko z dowodem pomiarowym.
4. Poz. 39: checkDrawOrder nie zgłasza pary pierścień/trasa ani jako odwróconej, ani jako wyjątku; jest test jednostkowy, który czerwienieje po powrocie do poprzedniej precyzji.
5. Klatki istniejących scen identyczne bajtowo z bazą poza skutkiem poz. 39 (wypisz które i ile px, i że zmiana jest w stronę weba). Czas składania listy partii bez zauważalnego wzrostu (pomiar w raporcie).
6. README, komentarze yml i liczby scen zgodne ze stanem.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zielona scena nic nie znaczy, jeśli nakładki w ROI prawie nie widać: pokaż piksele i zapas. „Funkcja istnieje w porcie” to nie „nakładka jest w klatce”.
## ALLOWLISTA
rust-port/renderer/src/** (tylko nakładki zaznaczenia i zasięgu oraz pozycja sortowania partii), rust-port/renderer/tests/**, rust-port/renderer/tools/web_compare/**, .github/workflows/rust-renderer.yml (lista high, liczby i komentarze web_compare), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-PODSWIETLENIE-ZASIEGU-HIGH-20261224/. W src-tauri tylko dostosowanie do zmienionego typu pola, jeśli bez tego się nie kompiluje.
Równolegle trwają D1-3+6 (view/**, terrain, decor, src-tauri scene.rs) i D1-40+30 (gpu/**, view/overlays.rs, sceny web_compare, src-tauri scene.rs): zmiany w plikach wspólnych ogranicz do minimum, istniejących wpisów nie przestawiaj.
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-zasieg-high-2, baza d329edf1c68d502d1fc0a4f44631b64a04f556f4 (wip + D1-9 + D1-28+31, 46 scen). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu (--test-threads=1), clippy -D warnings (oba), fmt --check; run.sh all medium i all high (rc=0); negatywy; check-reference.sh; actionlint; git diff --check; z src-tauri cargo test --locked --features gpu3d --lib.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi i kamery bez zmian; bez gra/ i engine; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Decyzja produktowa lub zmiana progu = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-zasieg2, nie zmieniaj cudzych katalogów ani procesów. Ustaw CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0; duże katalogi (target, node_modules, klatki) usuń po użyciu.
