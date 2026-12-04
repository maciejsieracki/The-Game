# R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 — raport Operatora (runda 2/5)

STATUS: BLOCK (werdykt nierozstrzygnięty; pomiar częściowy; zero zmian kodu gry)
DOMAIN: GAME (diagnoza)
TEMAT: R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1
BAZA/KANDYDAT: af5a259028940fe63dfd60af5dbef1820ae5428a (potomek dc4149b70, origin/main FALA 958)
GOAL: rozstrzygnąć ZMIERZENIEM, czy AI przestaje atakować po T3 mimo wojny (błąd AI), czy to artefakt scenografii.

## ZMIANY/COMMIT

- `gra/tools/ai-war-noattack-diag-live.cjs` (zmiana harnessu, poza grą):
  - doładowanie skarbca gracza do 300 przed każdym endTurn (`__ledgerRealPathDebug.setTreasury`, licznik `topups`);
  - zbieranie ostrzeżeń `[EndTurn] blocked: ...` z konsoli (`stallEndTurnWarn`) przy zawieszeniu;
  - w snapshotach: właściciel stolicy (`capOwner`) i liczba miast gracza (`meCities`);
  - w zrzucie zawieszenia: `capOwner`, `meCities`.
- `gra/tools/ai-war-noattack-patch-bundle.cjs`, `gra/tools/ai-war-noattack-diag-live.cjs`: bundle budowany skryptem z repo (`test-hook-setcitylimit-live-bundle.cjs`, esbuild do katalogu poza repo) + patch. Zero `npm run build`/`dev`.
- `runs/.../data/r2-*.json`: surowe wyniki przebiegów rundy 2.
- Zero zmian w `gra/src/**`, `gra/data/**`, `WERSJE.md`, `gra-robocza/`, `rust-port/`. Bramki tsc/logic/tech-tree/research/unit-replace/combat/unit-power/ai-test NIE URUCHAMIANE: brak zmian kodu gry (kryterium: zero zmian w grze).

## ODKRYCIE: zatrzymanie tury w T6 (scen 777) i T12 (ctrl 4242) NIE jest zawieszeniem silnika

- Scen 777, zrzut zawieszenia: `capOwner=1` (stolica przejęta przez AI), `meCities=0`. Konsola: `[EndTurn] blocked: gameOver` (main.ts ~43962, strażnik `gameOver`). Porażka po utracie jedynego miasta (`sprawdzPrzegranaPoUtracieMiasta`, main.ts ~39360) ustawia `gameOver=true`; tury nie ruszają. Doładowanie skarbca (topups=2) NIE usuwa tej przyczyny.
- Ctrl 4242, zrzut w T12: `[EndTurn] blocked: oferta handlowa AI czeka na decyzję gracza` (`hasBlockingAiTradeOfferForPlayer`). Blokada decyzji gracza, którą harness nie obsługuje (brak auto-odpowiedzi).
- Wniosek: przyczyna z r1 („zawieszenie bez przyczyny”) rozstrzygnięta: dwie różne reguły gry, obie poprawne. Hipoteza „ujemna prognoza skarbca” z r1 dla tych przebiegów nieaktualna (topups nie zmieniły wyniku).

## TABELA TUR — scenariusz sztuczny (setWar AI#1 od T3 + 2× Wojownik AI przy stolicy)

Dane: `data/r2-scen-777-t12-prev.json` (ziarno 777, zatrzymanie T6), `data/r2-scen-4242-t10.json` (ziarno 4242, T1–T10, bez zatrzymania).

| Tura | Ziarno 777: wojna / stolica / me / ataki AI na gracza | Ziarno 4242: wojna / stolica (właściciel) / me / ataki AI na gracza |
|---|---|---|
| 3 | setup (0 jedn. AI przy stolicy) | setup (0 jedn. AI przy stolicy) |
| 4 | wojna; 2 jedn. AI przy stolicy; 2 ataki AI (oba na jednostkę gracza) | wojna; 2 jedn. AI przy stolicy; 1 atak AI (zabija pierwszą jednostkę gracza przy stolicy) |
| 5 | wojna; AI na polu stolicy (83,18); **stolica przejęta** (capOwner=1, meCities=0); me=0 | wojna; stolica nadal gracza (capOwner=0), me=0; jedn. AI (hp12) STOI na polu stolicy (60,38), bez zmiany właściciela; 0 ataków |
| 6 | stan porażki: `gameOver`, tura stoi (zatrzymanie) | stolica gracza; AI w promieniu 3 (2 jedn.); 0 ataków (brak celu, miasto puste) |
| 7 | — | stolica gracza; AI w promieniu 3 (2 jedn.); 0 ataków |
| 8 | — | stolica gracza; AI w promieniu 3 (1 jedn.); 0 ataków |
| 9–10 | — | stolica gracza; brak jednostek AI w promieniu 3; 0 ataków |

Rozkazy AI (`__dbgCmdLog`): ziarno 777 T5: obie jednostki `move` na pole stolicy 83,18 (ruch wejścia do miasta w tym samym endTurn, po którym właściciel się zmienia). Ziarno 4242 T5–T8: jednostki `move` wokół stolicy (59,38 ↔ 59,36 ↔ 58,33...), bez `attack`, bez wejścia na pole stolicy.

## TABELA KONTROLI NATURALNEJ (bez setWar i addUnit)

| Ziarno | Zakres | Wojna gracz↔AI | Ataki AI na gracza | Uwagi |
|---|---|---|---|---|
| 777 | T1–T21 (`data/r2-ctrl-777-t21.json`) | BRAK w każdej turze | 0 | ataki AI w T18–T20 (do 5 w T20) cele inne niż gracz (atakNaMeNear=0), hpDrops tylko u AI/gracza bez kontaktu z wojną |
| 4242 | T1–T12 (`data/r2-ctrl-4242-t12-stall.json`) | BRAK w T1–T12 | 0 | zatrzymanie w T12 przez ofertę handlową AI (harness nie odpowiada na decyzję gracza); T13–T21 NIE ZMIERZONO |

Wniosek dla kontroli ≥20 tur: na ziarnach 777 i 4242 (Trudny, maksimum harnessu) wojna z graczem NIE powstaje naturalnie w pierwszych 12–21 turach. Kontrola „≥20 tur naturalnej wojny” jest niewykonalna w tym oknie bez zmiany scenariusza (nie przyjęto zmiany scenografii).

## WERDYKT (częściowy)

1. Hipoteza „AI przestaje atakować po T3 mimo wojny” NIE potwierdza się jako defekt AI w zmierzonym oknie:
   - ziarno 777: AI atakuje w T4 (2 ataki), w T5 przejmuje stolicę; dalsze tury są zatrzymane przez porażkę (`gameOver`). Brak ataków po T5 to skutek końca gry, nie zaniechania AI.
   - ziarno 4242: AI atakuje w T4 (zabija obrońców), potem nie ma już celu (miasto puste, nie ma żadnych jednostek gracza). Brak ataku w T5–T10 jest wyjaśniony brakiem celu, ALE jednostka AI stała na polu stolicy w T5 bez przejęcia miasta.
2. KANDYDAT BŁĘDU GRY (NIE ROZSTRZYGNIĘTY, do osobnego zgłoszenia): pusta stolica gracza z jednostką AI na jej polu (ziarno 4242, T5) nie zmienia właściciela, a jednostka po chwili odchodzi. W ziarnie 777 przejęcie następuje przy ruchu wejścia w tym samym endTurn. Mechanizm (przejęcie po ataku-wejściu vs po rozkazie `move`) NIE ZMIERZONO; punkty do sprawdzenia: `applyCityCaptureToMap` (main.ts ~41680), `applyCityCaptureAfterBattle` (post-battle-map.ts:755), `canCaptureCityWithoutBattle` (siegeDefenders).
3. Werdykt końcowy „błąd AI vs artefakt” NIE ZAPADA: wymaga (a) dokończenia kontroli 4242 po obsłudze oferty handlowej w harnessie, (b) zmierzenia mechanizmu przejęcia pustego miasta. Nie wnioskuję naprawy bez dowodu.

## TESTY

- Bramki kodu gry: NIE URUCHAMIANO (zero zmian w `gra/src`, `gra/data`).
- Poziom maksymalny: `MAX_PARAMS` harnessu (Trudny, koszty jednostek Wysoki, dyplomacja trudna, kultura trudna, barbarzyńcy trudni, rzeki Dużo, civTypesCount 14, mapa Mała, 9 rywali). Helper `gra/tools/generals-max-level.cjs` (refs/keep/GENTESTDEBT-fc) NIE ZMIERZONO — nie potwierdzono, że to najwyższe poziomy.
- Czasy przebiegów: ~1,5–3 min na 6–21 tur (w granicach 590 s).

## BLOKADY

- Brak werdyktu (patrz wyżej): pomiar przejęcia pustej stolicy i kontrola 4242 T13–T21 niewykonane.
- Oferta handlowa AI blokuje koniec tury w harnessie (ctrl 4242, T12): wymaga auto-odpowiedzi w harnessie (kolejna runda).
- Brak naturalnej wojny w ctrl 777 (T1–T21) i 4242 (T1–T12): kontrola ≥20 tur z wojną niewykonalna bez zmiany scenariusza.
- Nie odtworzono ziarna 4242 kontroli z tym samym harnessem w T13+.

## RUNDY

2/5 (ta runda). Werdykt nieosiągnięty; limit rund nie przekroczony.

## NASTĘPNY KROK

Runda 3/5 (ten sam ID): (a) harness: auto-odpowiedź na `oferta handlowa AI czeka na decyzję gracza` (odrzucenie) i dokończenie ctrl 4242 do T21; (b) zmierzyć mechanizm przejęcia pustej stolicy: czy `move` na pole miasta bez obrońców przejmuje miasto, a wejście po ataku nie (diag z `applyCityCaptureToMap` w kopii bundla poza repo); (c) tabela T3–T12 obu ziaren z kolumną mechanizmu przejęcia. Po werdykcie: jeśli błąd gry — naprawa minimalna z testem czerwony→zielony.

## UWAGI-DLA-ORKIESTRATORA

- Przyczyna zatrzymania tury w r1 (ctrl T17 i scen T6) — rozstrzygnięta: scen = porażka (`gameOver`), ctrl = oferta handlowa AI. Poprawka topups nie była potrzebna dla tych dwóch przypadków, ale zostaje (zabezpieczenie).
- Kandydat osobnego tematu (BŁĘD GRY, po werdykcie): przejęcie pustego miasta po wejściu jednostki AI w wyniku ataku.
- Znaleziska poza zakresem: brak; ofert handlowych AI nie diagnozowano.
- Zero pytań ABC w tym temacie (decyzje inżynierskie).

DEPLOY/PUSH: NIE WYKONANO
