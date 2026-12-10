STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-ALLIANCES-PLAYER-CHANNELS-AND-SHARED-ENEMY-UI-Q1
GOAL: KROK 5 (dowód UI na żywo w Chromium 1920x1080 dpr2) dla kanałów gracza wspólnej wojny i UI wspólnego wroga; kod gry zmieniany tylko, gdy zrzuty ujawnią błąd
ZMIERZONO NA: kandydat c468c040b (runda 4/5, Operator Sonnet 5.5 — wyjątek od zasady modeli, uzasadnienie w dispatchu: 2 rundy Haiku FAIL)

## WYNIK W SKRÓCIE
Zrzuty na żywo ujawniły TRZY realne błędy UI, niewidoczne dla testów logiki i AST (r3 miał wszystkie bramki zielone):
1. Karta oferty „wspólna wojna” AI→gracz miała etykietę „Traktat handlowy” (brak wpisu `wspolna_wojna` w CYW_ACTION_TO_UI_ID → fallback '5').
2. Przycisk „Przyjmij” przy tej ofercie był ZABLOKOWANY („Nieznana akcja dyplomatyczna”, bilans 0 PW) — podgląd oferty szedł do evaluateProposal, który nie zna tej akcji. Gracz nie mógł przyjąć oferty z kroku 1.
3. Komunikat „⚔ Wspólna wojna: wypowiedziałeś wojnę X razem z A” był natychmiast zasłaniany podpowiedzią „A też walczy z X…” — o samym partnerze tej wojny (podpowiedź ma dotyczyć INNYCH komputerów).
Wszystkie trzy naprawione minimalnie w gra/src/main.ts (+ test z 6 mutacjami), potem zrzuty powtórzone na przebudowanym bundlu.

## ZMIANY/COMMIT
- 64eeed0a2 (nad c468c040b): gra/src/main.ts (3 miejsca: etykieta karty w buildPendingNegotiationRows; gałąź `wspolna_wojna` w previewNegotiationEntryImpl używająca sharedWarOfferStillActual; maybeShowSharedEnemyHint(player,x,exceptY) wołane z akceptacji z wyjątkiem partnera), gra/tools/diplo-shared-war-ui-live-fixes-test.cjs (nowy), gra/tools/diplo-shared-war-player-request-wiring-test.cjs (kotwica mutacji M zaktualizowana do nowej sygnatury), harness pomiarowy dyspozycje/.../pomiary/ (lib.cjs, scenario.cjs, perf.cjs, advance-probe.cjs).
- Commit z zrzutami i raportem: patrz pole sha końcowe.
- Pozostały kod i wiki bez zmian względem c468c040b. save.ts niezmieniony w tej rundzie.

## METODA (bez nowych hooków w gra/)
Build: `vite build --outDir /home/user/allyui-dist` (poza repo i /tmp); Chromium (/opt/pw-browsers/chromium) przez Playwright; sandbox `?playtest=mapa&civTest=1`; istniejące hooki: __audienceRelTestDebug.setupThirdParties/openAudience, __respektMilTest.setPokoj, __civTest.setWar, __truceTestDebug.suppressVictoryForTest, __aiTradeWiringTestDebug (koniec tury/stan). Prawdziwe 38 tur zagranych przez harness (R1 „od 40. tury” NIE obchodzone w przebiegu dowodowym; wersja z R1=1 użyta wyłącznie do eksploracji selektorów, nie do dowodu). Poziom ustawień: sandbox ma stały zestaw; pomiar wydajności na maksimum kreatora (civTypes 15 → 14 AI, Epoka Żelaza, trudność Trudny; rozmiar mapy Standardowy, NIE największy — NIE ZMIERZONO dla Dużego/Ogromnego z powodu kosztu generowania, nie dla samej reguły).
Scenariusz (gra: Rzymianie=gracz, A=Grecy(1), X=Chińczycy(2), Zulusi(4), Egipt(5); 1 w wojnie z 2/4/5 ustawione hookiem setWar — wojny AI↔AI sztucznie wymuszone, bo bez tego w sandboxie nie występują; to ogranicza wniosek o częstości, nie o UI).
Surowe wyjście: pomiary/scenario-wynik.json.

## ZRZUTY (runs/<ID>/zrzuty/, PNG 8-bit 96 kolorów, 3840x2160)
- c-okno-dyplomacji-przycisk-wspolna-wojna.png — okno audiencji Greków: sekcja „Wspólna wojna: ten rozmówca walczy z wrogiem, z którym Ty jeszcze nie walczysz.” + 3 przyciski „Zaproponuj wspólną wojnę przeciw Chińczycy/Zulusi/Egipt”. Tekst poprawny po polsku (nazwy cywilizacji w mianowniku „przeciw Chińczycy” — nazwa własna z danych, nie zmieniana).
- d1-odmowa-przed-40-tura.png — tura 38, klik przycisku: komunikat „Wspólna wojna jest możliwa dopiero od 40. tury.”; wojna z Zulusi NIE wypowiedziana (status „neutralni”). Czytelny powód odmowy: TAK.
- a-karta-oferty-ai-gracz-wspolna-wojna.png — tura 42 (oferta powstała w t40 naturalną ścieżką fazy AI), stół negocjacji: kolumna „Oni oferują” z kartą „Wspólna wojna przeciw Chińczycy”, panel „Spełnia warunki — możesz przyjąć (Przyjmij aktywne)”, przyciski Przyjmij (aktywny) i Odrzuć. (Przed poprawką: etykieta „Traktat handlowy”, Przyjmij zablokowany — zrzut z eksploracji, nie w repo.) Uwaga: kolumna „My oferujemy” pokazuje lustrzaną kartę z tym samym tytułem i przyciskiem Usuń — zachowanie wspólnego stołu, nie zmieniane.
- b1-po-przyjeciu-komunikat.png — po Przyjmij: zielone potwierdzenie „Przyjęto — Wspólna wojna”; stan gracz–Chińczycy = wojna. Uwaga: pasek „⚔ Wspólna wojna: wypowiedziałeś wojnę Chińczycy razem z Grecy” (#civ-hint-toast) jest w DOM i odczytany hookiem (b_toast_natychmiast), ale na zrzucie nie widać go ponad audiencją — NIE ZMIERZONO, czy jest widoczny pod otwartą audiencją (z-index 320).
- b2-po-przyjeciu-rozbicie-relacji.png — rozbicie relacji: „Wspólna wojna z tym samym wrogiem (sojusz bez wymogu Relacji na czas wojny) +90”, Zaufanie 91/100.
- c2-okno-dyplomacji-przycisk-po-przyjeciu.png — po przyjęciu zniknął przycisk dla Chińczyków; zostały Zulusi i Egipt.
- d2-komunikat-po-akceptacji-gracz-ai.png — akceptacja gracz→AI (Zulusi) w t42: komunikat „⚔ Wspólna wojna: wypowiedziałeś wojnę Zulusi razem z Grecy”; wojna z Zulusi = wojna; drugi wiersz „Wspólna wojna … +9.3” (drugi epizod, premia przycięta do 100). Odmowa z powodem (AI odmawia przy twardej przeszkodzie) NIE ZMIERZONO w żywo poza przypadkiem r1_tura (d1); pozostałe powody pokryte testami logiki.
- e-wiersz-wspolny-wrog-w-rozbiciu-relacji.png — po 4 turach wspólnej wojny (t46): wiersz „Wspólny wróg (niższy próg sojuszu) +9” po stronie „Za co Cię lubią”.
- f-podpowiedz-wspolna-wojna-ulatwia-sojusz.png — zwykłe wypowiedzenie wojny Egiptowi (audiencja → Wypowiedz wojnę), z którym Grecy już walczą: „Grecy też walczy z Egipt — wspólna wojna ułatwia sojusz.” Uwaga językowa: forma „Grecy … walczy” (nazwa cywilizacji jako rzeczownik w liczbie mnogiej + „walczy”) i „z Egipt” — brzmi niepoprawnie po polsku; tekst zgodny z wiki i dispatchem, NIE zmieniany (decyzja o brzmieniu to sprawa tekstów, nie błędu wiringu). Podpowiedź znika po ~5 s (f_toast_po_czasie = null).

## WYDAJNOŚĆ (pkt 3), pomiary/perf-wynik-Standardowy*.json
Nowa gra, civTypes 15 → 14 AI, Epoka Żelaza, trudność Trudny, mapa Standardowy, tura 1; A=AI[0] w wojnie ze wszystkimi 13 pozostałymi AI, gracz zna wszystkich; 12 otwarć audiencji (REALNE openDiplomacyAudience, performance.now wokół wywołania):
- 13 przycisków wspólnej wojny: mediana 22,3 ms, max 98,7 ms (wartości: 50,5; 22,3; 20,3; 17,5; 85,4; 98,7; 18,7; 23,3; 18,1; 17,5; 17,9; 26,4).
- kontrola bez wojen (0 przycisków): mediana 19,0 ms, max 52,6 ms.
Wniosek: koszt sharedWarRequestTargetsFor przy 13 celach ≈ +3 ms mediany (w szumie); pojedyncze skoki >50 ms występują także bez przycisków (52,6) — nie przypisywane tej funkcji. Cały czas renderu audiencji w typowym przypadku <30 ms. NIE ZMIERZONO: mapy Duży/Ogromny, urządzenia słabsze niż środowisko (swiftshader).

## LOG KONSOLI
console.error/pageerror: 0 w scenariuszu dowodowym (bledy_konsoli [] w scenario-wynik.json) i w obu przebiegach perf.

## TESTY (gra/, własny przebieg po poprawkach)
tsc: tylko znany błąd eventViewport.ts:38. diplo-shared-war-ui-live-fixes-test 17/0 (6 mutantów wykrytych); request-wiring 23/0 (mutacje 11/11); player-wiring-ast 13/0 (10/10); offer-wiring 10/0; player-channels 106/0; engine-r4 43/0; diplomacy-test 149/0; ai-test 297/0; wiki-rules-text-guard 18/0. NIE uruchomiono ponownie w tej rundzie: 5 bramek referencyjnych (logic/tech-tree/research/unit-replace/combat/unit-power — zielone w FC r3 na c468c040b; zmiany tej rundy dotykają tylko trzech miejsc w main.ts diplomacji), city-state-alliance, era-war-ally, alliance-*, zero-trust, tick-brake.

## BLOKADY
Brak. Uwagi: (1) „Przyjęto” (zielony toast stołu) zastępuje na zrzucie b1 pasek ⚔ — widoczność paska pod audiencją NIE ZMIERZONO; (2) wojny AI↔AI w scenariuszu wymuszone hookiem; (3) mapa Standardowy w pomiarze wydajności; (4) /home/user/allyui-dist i allyui-dist-x usunięte po pracy.

## RUNDY
4/5.

## NASTĘPNY KROK
Evaluator → Final Control (kod: c468c040b + 64eeed0a2 + commit zrzutów). Kod bramek zielony; dowód UI na żywo dostarczony.

## UWAGI-DLA-ORKIESTRATORA
- Poprawki 1–3 to realne błędy gry (oferta AI→gracz była nieprzyjmowalna) wykryte dopiero dzięki zrzutom — warto utrzymać barierę dowodu UI dla tematów wizualnych.
- Brzmienie podpowiedzi („Grecy też walczy z Egipt”) wymaga decyzji tekstowej (odmiana nazw cywilizacji) — poza zakresem tej rundy.

DEPLOY/PUSH: NIE WYKONANO
