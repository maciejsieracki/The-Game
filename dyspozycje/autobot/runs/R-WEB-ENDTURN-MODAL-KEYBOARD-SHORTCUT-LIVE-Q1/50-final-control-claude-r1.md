STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ENDTURN-MODAL-KEYBOARD-SHORTCUT-LIVE-Q1
GOAL: ustalić na żywo, czy skrót N, klik myszą lub funkcja końca tury przy otwartej karcie technologii, audiencji i panelu armii kończy turę.
ZMIANY/COMMIT: kandydat b7ab95e26f7d405741ebb529f051e071c6301df8 (baza b5c152d45ee13c435d98f8f69d9b922b947ba069). merge-base --is-ancestor: OK. git diff --stat: 33 plików, +1329, wyłącznie runs/<ID>/** (10-operator, 30-obrona, evidence/*, evidence/r2/*) i 3 nowe gra/tools/endturn-modal-live-*.cjs. Zero zmian gra/src i gra/data (diff pusty). Allowlista zachowana.
TESTY: tsc i 5 bramek referencyjnych NIE URUCHOMIONE (w worktree brak node_modules; gra/src i gra/data bajtowo identyczne z bazą, więc wynik bramek = wynik bazy; powód pominięcia, nie wynik). Zamiast tego własna kontrola surowych logów evidence/r2 (12 plików JSON), odczyty tury po dwóch odczytach (turnRead1/turnRead2):
- kontrola bez modala: N 1->2/2, klik 1->2/2, hak 1->2/2 (przycisk = BUTTON).
- audiencja: N i hak 1->2/2 (okno nadal otwarte); klik 1->1/1 (przycisk zasłonięty przez OVERLAY:DIV).
- karta technologii: N i hak 1->2/2 (karta nadal otwarta); klik 1->1/1, karta zamknięta (po kliku btnHit=BUTTON).
- panel armii: N i hak 1->2/2 (panel otwarty); klik 1->1/1, panel zamknięty.
- linii "blocked" w 12 logach r2: 0.
Kod (b5c152d45, main.ts:43962-44040): canPlayerInitiateEndTurn() nie sprawdza isDiplomacyAudienceOpen/isArmyMergePanelOpen/isTechDiscoveryNoticeOpen; hintEndTurnBlocked (~44049-44057) ma te gałęzie, lecz działa po zablokowaniu. Zgodne z wynikami.
OCENA ZARZUTÓW (bez etykiet ról):
1. karta technologii niezmierzona: ODDAL/NAPRAWIONE pomiarem r2 (hak openTechDiscovery). Zastrzeżenie: otwarcie sztuczne, droga naturalna NIE ZMIERZONA; wynik mechanizmu (gate nie widzi karty) potwierdza kod, więc nie zmienia werdyktu.
2. panel armii niezmierzony: NAPRAWIONE (bundle pomiarowy, showArmyMergePanel); otwarcie sztuczne, uwaga jak wyżej.
3. skutek kliku niezmierzony: NAPRAWIONE (page.mouse.click + dwa odczyty tury, logi potwierdzają).
4. brak układu wejście x modal i próby hakiem: NAPRAWIONE (macierz 3x4).
5. dwa "blocked: preBattleOpen": odpowiedź obrony przyjęta; probe r1 w turnOf() woła h.canEnd() (linia 18), co loguje warn także w kontroli bez modala; w r2 0 takich linii. Zarzut oddalony.
6. skutek dla gracza częściowy: ODDAL (uwaga). Zmierzone: okno zostaje w turze 2. NIE ZMIERZONO: wpływ na oferty/negocjacje, utrata odkrycia technologii, stan jednostek po turze, zachowanie AI.
7. drobne (linie przybliżone, brak SHA): ODDAL; SHA podane w nagłówku, numery linii w obronie sprawdzone grepem. Drobna niespójność: obrona wymienia kandydat 2501542d8 jako bazę pomiaru zamiast b5c152d45 (gra/src identyczne), bez wpływu na wynik.
WERDYKT: kandydat dostarcza pomiar zgodny z kryterium binarnym (tabela wejście x 3 modale + kontrola, werdykt BŁĄD-GRY z dowodem). PASS-WITH-NOTES: klawisz N i funkcja końca tury omijają wszystkie trzy modale (BŁĄD-GRY), klik myszą nie kończy tury.
BLOKADY: brak. NIE ZMIERZONO: droga naturalna otwarcia karty/panelu, wpływ na oferty/negocjacje, stan po turze.
RUNDY: 2/5 (ostatni werdykt: obrona PASS-WITH-NOTES)
NASTĘPNY KROK: orkiestrator: pytanie ABC do właściciela (blokować N/hak przy otwartym oknie czy zamykać okno automatycznie; po decyzji temat poprawki canPlayerInitiateEndTurn + test); kandydat jest tylko pomiarowy (tools+raporty), integracja opcjonalna.
UWAGI-DLA-ORKIESTRATORA: sugerowany osobny pomiar naturalnej drogi otwarcia (emitOrDeferNotice, ruch jednostki do panelu armii) i skutków dla ofert dyplomatycznych.
DEPLOY/PUSH: NIE WYKONANO
