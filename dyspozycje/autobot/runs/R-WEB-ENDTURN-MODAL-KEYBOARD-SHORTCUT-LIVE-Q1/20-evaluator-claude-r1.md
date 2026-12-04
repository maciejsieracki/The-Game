STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-ENDTURN-MODAL-KEYBOARD-SHORTCUT-LIVE-Q1
GOAL: niezależna ocena kandydata 2501542d8c9785bb719a2a31228c67affc587513 (baza b5c152d45ee13c435d98f8f69d9b922b947ba069): czy gracz kończy turę skrótem przy otwartej karcie technologii / audiencji / panelu armii.
ZMIANY-COMMIT: tylko ten raport (Evaluator). Allowlista kandydata (git diff --name-only baza..kand): 10-operator-claude.md, evidence/{audience,control}-{log.json,after-N.png}, gra/tools/endturn-modal-live-probe.cjs — ZGODNA; zero zmian gra/src, gra/data, testów, WERSJE.md; żaden test nie osłabiony (brak zmian w testach). gra/src kandydata == baza.

TESTY (własne, surowe wyjście):
- Kod: canPlayerInitiateEndTurn (main.ts:43962-44040) NIE sprawdza isDiplomacyAudienceOpen/isArmyMergePanelOpen/isTechDiscoveryNoticeOpen; te trzy występują w hintEndTurnBlocked (:44049-44057), hakach preBattle (:36114, :51222) i healStuck (:44153). Klawisz N: main.ts:~50519-50529 -> advanceSeat() -> endActiveHumanTurn() -> gate. Tabela wejść operatora potwierdzona.
- Build z kandydata poza repo (npm ci --ignore-scripts; vite build --outDir /tmp/claude-0-evalq1/dist): BUILD_OK, index.html 15 070 604 B.
- Powtórka sondy (seed 4242, ?playtest=mapa&civTest=1): AUDIENCJA: openState audOpen=true btnHit=DIV (zasłonięty); afterKeyN turnBefore 1, turnAfter1 2, turnAfter2 2, audOpen=true => N KOŃCZY turę przy otwartej audiencji (odczyty po 3 s i 5 s). KONTROLA: turnBefore 1 -> 2/2, btnHit=BUTTON. Wynik operatora ODTWORZONY.
- tsc / 5 bramek referencyjnych / testy tematu: nie uruchamiane — kandydat nie zmienia gra/src ani testów (wynik tożsamy z bazą); NIE ZMIERZONO osobno.
- Mutacja własna: temat nie dodaje testów dowodowych (tylko sonda live), więc mutacja testu nie dotyczy; rolę kontroli pełni scenariusz control (ten sam N bez modala) — działa.

ZARZUTY:
1. KARTA TECHNOLOGII nie zmierzona na żywo (kryterium binarne: tabela x 3 modale). Operator przyznaje; nie użył ani haka, ani gra/tools/live-harness-endturn.cjs (dispatch pkt 2 każe odczytać, jak harness wykrywa techNotice), tylko jednej drogi prepareNonEraCompletion. Werdykt „przewidywany BŁĄD-GRY” bez dowodu live.
2. PANEL ŁĄCZENIA ARMII nie zmierzony na żywo (brak jakiejkolwiek próby; ruch jednostki na hex z własnymi jednostkami niewykonany). Kryterium niespełnione.
3. Raport 10-operator §2 stwierdza „klik zasłonięty ... tura pozostała 1” oraz w kontroli „klik trafia w BUTTON, tura 1->2”. Sonda (gra/tools/endturn-modal-live-probe.cjs) NIE wykonuje żadnego kliknięcia myszą (tylko elementFromPoint i zapis boundingBox jako „mouseBox”); w evidence brak odczytu tury po kliku. Skutek kliku nieudokumentowany (zasłonięcie DOM udowodnione, skutek kliku nie).
4. Wymagane (a)-(c) per modal niepełne: brak wywołania funkcji końca tury przez hak przy otwartym modalu (dispatch pkt 2c); tabela wejść (pkt 4) ma wpisy bez wyniku live (hak testowy, endActiveHumanTurn) i bez układu wejście x modal.
5. Niewyjaśnione logi: po „DONE tura 2” w obu scenariuszach dwa głośne „[EndTurn] blocked: preBattleOpen {pending: ...}” (audiencja pending:true, kontrola pending:false), nieskomentowane; wpływ na wniosek mały (tura minęła przed nimi), źródło nieomówione.
6. Skutek dla gracza (dispatch pkt 3) opisany częściowo: audiencja pozostaje widoczna w turze 2; nie zbadano wpływu na oferty/negocjacje ani czy karta technologii znika/gubi odkrycie (przyznane jako NIE ZMIERZONO).
7. Drobne: numery linii haków „~33xxx” przybliżone; brak SHA kandydata w treści raportu operatora.

Potwierdzone (poza zarzutami): wynik dla AUDIENCJI wiarygodny i powtarzalny (2 przebiegi operatora + mój trzeci); proponowana poprawka §4 trafna co do miejsca (canPlayerInitiateEndTurn), przy czym hintEndTurnBlocked ma już teksty dla tych modali; wybór „blokować vs zamykać okno” to decyzja o grze (ABC właściciela).

BLOKADY: brak (Chromium, build, npm ci działały).
RUNDY: 1/5 (ocena Evaluatora).
NASTĘPNY KROK: runda 2 Operatora tym samym ID: zmierzyć kartę technologii (harness live-harness-endturn / hak) i panel armii; dodać prawdziwy klik myszą z odczytem tury, wywołanie haka końca tury, tabelę wejść x 3 modale; skorygować zarzut 3 w raporcie.
DEPLOY/PUSH: NIE WYKONANO
