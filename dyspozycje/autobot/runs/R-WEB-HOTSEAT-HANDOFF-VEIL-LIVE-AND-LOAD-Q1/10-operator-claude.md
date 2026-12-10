STATUS: PASS-WITH-NOTES
DOMAIN: GAME (hot-seat)
TEMAT: R-WEB-HOTSEAT-HANDOFF-VEIL-LIVE-AND-LOAD-Q1 (runda 2/5, Operator HAIKU)
GOAL: zasłona przekazania fotela w całym cyklu hot-seat na żywo (12 przejść), zasłona po wczytaniu zapisu, wyjaśnienie blokady „Zakończ turę” w T4.2.
ZMIANY/COMMIT: baza 4044c6fc9 (K3 z r1/obrony, wcześniejszy commit). Ta runda: gra/tools/hotseat-handoff-veil-production-test.cjs (asercja liczby wystąpień showHotSeatVeilOnSeatChange: 3 → 4, bo K3 dodał wywołanie w loadGameFromSlot; 16/0 PASS). Ten raport. Kodu gry (gra/src) nie zmieniono w tej rundzie.

WYNIKI PO KROKACH:
- K3 (zasłona po wczytaniu, test behawioralny): test źródłowy gra/tools/hotseat-veil-load-test.cjs nie wykonuje gry w Node (main.ts ma ~53k linii, brak harnessu jednostkowego dla loadGameFromSlot). Zastosowano wariant z dyspozycji: mutacje po stronie źródła. Mutanty main.ts (kopie w /tmp/claude-0/hsveil2-mut/): baseline 3/0 PASS; M1 usunięte wywołanie showHotSeatVeilOnSeatChange → 2/1 FAIL; M2 if (false && ...) → 2/1 FAIL; M3 bez guardu !gameOver → 2/1 FAIL; M4 bez porównania fotela → 2/1 FAIL; M5 zapamiętanie aktywnego fotela po prepareSessionForLoad() → 2/1 FAIL. Wszystkie 5 mutantów wykryte. Test nadal czyta źródło (regex po kodzie bez komentarzy), więc nie zastępuje testu uruchomieniowego; zasłona w runtime (po wczytaniu) potwierdzona tylko wyżej wymienionym scenariuszem ścieżki hot-seat, nie scenariuszem wczytania.
- K1 (live, harness gra/tools/hotseat-drugi-fotel-tura-test.cjs): PRZEBIEG OK z HOTSEAT_CHROME_PATH=/usr/bin/google-chrome (domyślny /opt/pw-browsers/chromium nie działa w tej sesji; wcześniejszy BLOCK z r1 wynikał z tego i z braku sondy startu). Wynik: scenariusz główny (a)-(g) PASS, regresja jednoosobowa PASS, oba scenariusze Evaluatora PASS, ruch ręczny fotela 2 PASS; „hotseat-drugi-fotel-tura-test: PASS”. Zasłona „Kliknij aby kontynuować” klikana przed każdym przejściem fotela (w scenariuszu: 2 przejścia). NIE ZMIERZONO: pełne 12 przejść (6 rund), zrzuty zasłony (pomiary/ nie zapisano), pomiar 60 tur.
- K1 (live, sonda startu): sonda startu na /usr/bin/google-chrome: świat gotowy w ok. 13 s (hooki, menu, brak overlayu „Tworzenie świata”). Wcześniejsza porażka pollUntil(world-generated) wynikała z przeglądarki, nie z gry.
- K2 (przyczyna canEnd=false w T4.2, endTurnBlockers): NIE ZMIERZONO. Instrumentacja nie została dodana w tej rundzie.
- K3 live (zasłona po wczytaniu zapisu w połowie rundy): NIE ZMIERZONO na żywo.
- K4 bramki (gra/, plik|rc; limit 120 s na plik, sekwencyjnie; logi /tmp/claude-0/hsveil2-mut/log-*.txt):
  tsc --noEmit: 1 błąd = znany src/ui/eventViewport.ts(38,24) TS2488 (jedyny).
  logic-test 0; tech-tree-test 0; research-test 0; unit-replace-test 0; combat-test 0; save-zero-trust-roundtrip-test 0.
  save-load-roundtrip-state-drift-test 1 (wymaga argumentu --dist; uruchomienie bez argumentów, nie regresja K3).
  hotseat-handoff-veil-production-test 1 → PO POPRAWCE testu 0 (16/0).
  hotseat-veil-load-test 0 (3/0).
  rc 0: hotseat-etap1-ownerid, etap3-akcesory, etap6c-economy-noop, etap6d-diplomacy-engine, etap6d-podetap-a-live, etap6d-podetap-a, etap6d-podetap-b-exec, etap6d-podetap-c-migracja, etap6d-podetap-e-source, etap6f-part2-data, etap6f-start-migracja, etap7-saveload, human-owners, peace-counter-ui, peace-protection, save-midround-seats.
  rc 1 (przedistniejące, nie K3): hotseat-etap6d-podetap-d-exec (42 vs 46 wystąpień ME(), znane z r1); hotseat-etap6d-podetap-e-exec (ReferenceError nnsEndTurnTreasuryWarningEvent; przy r1 rc 0 — flaky/NIE ZMIERZONO przyczyna).
  rc 124 (limit 120 s, NIE ZMIERZONO czy to długość, czy zawieszenie): drugi-fotel-tura (przeszedł OK bezpośrednio, patrz K1), dyplo-kontakt-per-fotel, etap4-noop, etap5-no-leak, etap6a-input-noop, etap6b-ui-noop, etap6c-lastpraca-per-fotel, etap6d-podetap-b-live, etap6d-podetap-c-live-saveload, etap6d-podetap-e-live, etap6e-render-noop, etap6f-part2-ui, etap8-dyplomacja-dane, etap8-dyplomacja-ui, ustawienia-kopiowane.
  NIE WYKONANO: pełne bramki hotseat z dłuższym limitem; tech-*, unit-replace-* (pozostałe warianty), save-roundtrip z --dist.

BLOKADY:
1. K1 pełne (12 przejść + zrzuty) i K2 (endTurnBlockers, T4.2) NIE ZMIERZONO w tej rundzie.
2. 15 testów hotseat przekracza limit 120 s bez diagnozy (część to przebiegi live, które wymagają dłuższego limitu).
3. K3 live po wczytaniu nie zmierzony; test K3 jest źródłowy (mutacje).

RUNDY: 2/5 (Operator). Werdykt Evaluatora: nieznany.
NASTĘPNY KROK: osobny przebieg live 12 przejść z limitem czasu i zrzutami (gra/tools/hotseat-drugi-fotel-tura-test.cjs z HOTSEAT_CHROME_PATH=/usr/bin/google-chrome działa); instrumentacja endTurnBlockers dla T4.2; live test zasłony po wczytaniu w połowie rundy.
UWAGI-DLA-ORKIESTRATORA: harness live nadal zapisuje bundle do os.tmpdir() (katalog /tmp/civ-hotseat-drugi-fotel-tura-*, usuwany przy wyjściu). Domyślna ścieżka Chromium w harnessie (/opt/pw-browsers/chromium) nie działa w tej sesji; działa /usr/bin/google-chrome przez HOTSEAT_CHROME_PATH. Sprzątanie własne: /home/user/vb-hsveil2 i /tmp/claude-0/hsveil2-mut (logi). gra/node_modules tego worktree do usunięcia po zakończeniu.
DEPLOY/PUSH: NIE WYKONANO
