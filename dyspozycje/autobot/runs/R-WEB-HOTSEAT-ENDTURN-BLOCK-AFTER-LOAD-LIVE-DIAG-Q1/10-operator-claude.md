STATUS: BLOCK
DOMAIN: GAME (pomiar na żywo + diagnoza; zero zmian w gra/)
TEMAT: R-WEB-HOTSEAT-ENDTURN-BLOCK-AFTER-LOAD-LIVE-DIAG-Q1
GOAL: (1) ustalić, dlaczego po wczytaniu zapisu w hot-seat „Zakończ turę” bywa zablokowane; (2) potwierdzić na żywo K-HS2 (zapis w połowie rundy → wczytanie nie powtarza tury fotela 1).
ZMIANY/COMMIT: brak zmian kodu gry; ten raport (allowlista: dyspozycje/autobot/runs/R-WEB-HOTSEAT-ENDTURN-BLOCK-AFTER-LOAD-LIVE-DIAG-Q1/**). Baza: 760d52ecb6b0fb22075595fd6e8c538dc8bbc455 (origin/main, FALA 982).
TESTY: pomiar na żywo NIE WYKONANO w tej rundzie. Przygotowano: `npm ci --ignore-scripts` w gra/ (OK), `vite build` do /tmp/hsdiag-dist (OK, 35 s), Chromium /usr/bin/google-chrome (wykryty przez tools/_chrome-path.cjs). Nie napisano skryptu zapisu/wczytania ani pętli przejść tur (wzorzec: gra/tools/R-HOTSEAT-FOTEL2-CYWILIZACJA-BLEDNA-live-test.cjs, kreator + hooki __hotSeatTestDebug / __cityStateStartUnitsTestDebug). Brak zrzutów, brak tabeli przebiegów (0 z 6 wymaganych).
BLOKADY: (a) brak czasu i rund na ≥6 przebiegów na żywo (każdy przebieg = generowanie świata 150–300 s + tury); (b) K-HS2 nie zweryfikowane na żywo. Poniższe ustalenia to ANALIZA STATYCZNA, nie pomiar.
RUNDY: 1/5
NASTĘPNY KROK: osobny temat pomiarowy (HSDIAG-LIVE) z pełnym harnessem: 6+ przebiegów, zapis (a) po granicy rundy i (b) w połowie rundy po zakończeniu tury fotela 1, wczytanie, przejścia tur do T6, zrzut endTurnBlockers / okien / aktywnego fotela przy każdej blokadzie, plus kontrola bez zapisu/wczytania.
DEPLOY/PUSH: NIE WYKONANO

## Analiza statyczna (kod 760d52ecb)

Blokady „Zakończ turę” są sprawdzane w jednej bramce w gra/src/main.ts (ok. l. 44150–44195), w kolejności:
1. `endTurnInProgress`, `aiTurnAwaitingBattle || aiCmdResume`.
2. `hasBlockingAiTradeOfferForPlayer()` — oferta handlowa AI→gracz w `negotiationTable` z `awaitingOwnerId` = gracz (l. ~43967, ~44166).
3. `nnsGateForPlayer().blokada` — bramka skarbca/spichlerza (l. ~44064, ~44171).
4. `pendingForcedPeaceTreaties` po `prunePendingForcedPeace()`.
5. Otwarte okno audiencji / karta odkrycia technologii / panel łączenia armii.

Ustalenia istotne dla pytania „po wczytaniu”:
- `_nnsHumanForecast` (prognoza źródłowa dla `nnsGateForPlayer`) jest przeliczana w `refreshLiveEmpireRatesUnsafe` (l. ~23940–24080) i jest bramkowana „dirty” (komentarz przy `nnsGateForPlayer`: salda czytane na żywo, z cache zostaje tylko delta prognozy). Prognoza zawiera pole `turn` i jest liczona dla `ME()` w chwili obliczenia. W przeglądzie nie znaleziono resetu `_nnsHumanForecast` przy wczytaniu zapisu; zerowanie jest tylko przy braku miast gracza (l. ~23952) i przy wyjątku (l. ~24078). HIPOTEZA NIEZWERYFIKOWANA NA ŻYWO: po wczytaniu w połowie rundy, przy aktywnym fotelu 2, prognoza może pochodzić z przeliczenia lub cache sprzed wczytania. Wymaga zrzutu `_nnsHumanForecast.turn`, `ME()` i sald przed i po wczytaniu.
- `nnsEndTurnBlockAttemptTurn` (l. ~20122) jest zmienną domknięcia i NIE jest zapisywana w zapisie gry. Wpływa tylko na widoczność karty „Nie można zakończyć tury” (`endTurnBlockEventOf`, `ui/sidePanelEventFilter.ts` l. ~150: pokazuje ją tylko gdy `attemptTurn === turn`). Nie jest przyczyną blokady.
- `negotiationTable` jest czyszczona i odtwarzana przy wczytaniu (l. ~11946, meta.negotiationTable). Blokada ofertą AI może wynikać z danych zapisu (oferta czekająca na gracza zapisana w połowie rundy). Jest to zachowanie zamierzone, z podpowiedzią w `hintEndTurnBlocked` (l. ~44200).
- `pendingForcedPeaceTreaties` — zapis i odtwarzanie nie zostały sprawdzone w tej analizie; wymaga pomiaru.
- Każda znaleziona blokada ma podpowiedź w `hintEndTurnBlocked`. Nie znaleziono blokady bez komunikatu w statycznym przeglądzie; brak komunikatu przy równoległej blokadzie NNS i ofertą wymaga weryfikacji live.

Wniosek wstępny (NIE ZMIERZONO): przyczyna nieustalona. Zidentyfikowano jednego kandydata bez resetu po wczytaniu (`_nnsHumanForecast`, dirty-gated, bez wartości per fotel) i jednego kandydata danych zapisu (oferta handlowa AI w `negotiationTable`). Oba wymagają pomiaru na żywo. K-HS2 (aktywny fotel i numer tury po wczytaniu) NIE potwierdzone ani obalone na żywo w tej rundzie.

UWAGI-DLA-ORKIESTRATORA: brak. Pomiar live został świadomie odłożony do osobnego tematu (patrz NASTĘPNY KROK); to decyzja zakresu, nie zgoda na zmianę kodu gry.
