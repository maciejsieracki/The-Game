# R-WEB-AI-EMPTY-CITY-CAPTURE-DURING-GATHERING-FIX-Q1 — Operator (Haiku), runda 1/5

STATUS: PASS-WITH-NOTES (kod i testy zielone; pomiar w zwykłych partiach NIE ZMIERZONO — patrz BLOKADY)
DOMAIN: GAME
TEMAT: R-WEB-AI-EMPTY-CITY-CAPTURE-DURING-GATHERING-FIX-Q1
GOAL: decyzja właściciela Q57=C — komputer przejmuje PUSTE miasto wroga, obok którego stoi jego jednostka w zbiórce kampanii generała, od razu w tej turze (zamiast marszu do wodza).
BAZA: dc4149b7037d5f6e1d639f82aeb4b228c5def46c (origin/main, FALA 958)

## ZMIANY/COMMIT
- `gra/src/game/ai.ts`:
  - import `canAiEnterEmptyEnemyCity` z `./city-hex-movement` (ta sama reguła, której używa egzekutor ruchu AI).
  - nowa funkcja `findAdjacentEmptyEnemyCityForCampaign`: pierwsze widoczne, sąsiednie (dystans 1), wrogie miasto w stanie wojny (`aiCanEngageOwner`), na którym nie stoi żadna jednostka, bez muru/palisady/fortu (`maMur` + `opts.cityBuildings`), nie cywil; nie wybiera miasta już przydzielonego innej jednostce w tej turze.
  - w `appendAiGeneralCampaignOrders`, gałąź `recruiting`/`gathering`: jednostka spełniająca warunek wydaje `move` z `targetCityId` (ten sam kształt rozkazu co gałąź 4b) zamiast ruchu ku wodzowi. Pozostałe jednostki, liczniki zbiórki, skład armii i `endTurn` bez zmian.
  - Nie zmieniono reguł walki, warunków wojny, progów ani `gra/data`.
- `gra/tools/ai-gathering-empty-city-capture-test.cjs` (nowy): scenariusz z FAKTY + kontrole (miasto z obrońcą, miasto z murem, jednostka dwa heksy dalej, brak wojny, limit jednej jednostki na miasto).
- Raport: ten plik.
- Commit: patrz sekcja DEPLOY/PUSH (SHA w polu `sha` wyniku).

## TESTY (surowe wyniki, zmierzone w tym worktree)
- Czerwony przed zmianą: `node tools/ai-gathering-empty-city-capture-test.cjs` na `ai.ts` z bazy → `6 passed, 2 failed` (FAIL: „unit adjacent to EMPTY enemy city captures it this turn”; FAIL: „capture order does not put the capturing unit on the general march”).
- Zielony po zmianie: `ai-gathering-empty-city-capture: 8 passed, 0 failed`.
- `tsc --noEmit`: exit 0 (przed zmianą też 0; pierwsza wersja zmiany dała błąd typu `budynki` — poprawione na `opts.cityBuildings?.[c.id]`).
- `ai-test.cjs`: 297 passed, 0 failed (zgodnie z bazą: 297/0).
- `ai-general-war-campaign-test.cjs`: 52 passed, 0 failed.
- `logic-test.cjs`: LOGIC OK (213/213).
- `combat-test.cjs`: All sanity checks passed (6/6).
- `unit-replace-test.cjs`: 21/21.
- `tech-tree-test.cjs`: 20 pass, 0 fail.
- `research-test.cjs`: ALL GREEN (33).
- `diplo-war-declare-zero-trust-test.cjs`: 45 OK, 0 FAIL.
- `diplomacy-zero-trust-unit-test.cjs`: PASS=44 FAIL=0.
- NIE ZMIERZONO w tej rundzie: `unit-power-test` (nie uruchomiony), `ai-general-war-campaign-live-test.cjs` (wymaga Chromium/harnessu live; w bazie 60/9 — nie porównywano przed/po), bramki `ai-test` pozostałe.

## POMIAR SKUTKU (c) — NIE ZMIERZONO
- Dwie zwykłe partie (ziarna 4242, 1337; 60 tur; bez wymuszonej wojny) z liczbą miast gracza utraconych przez przejęcie puste-miasto — przed i po zmianie: NIE ZMIERZONO. Powód: pomiar wymaga harnessu live (Chromium, długie przebiegi >590 s); w tej rundzie nie uruchomiono go. Z FAKTY wynika, że naturalna wojna AI↔gracz nie wystąpiła w zmierzonych przebiegach do T17–21, więc oczekiwany skutek w zwykłych partiach jest mały, ale niezmierzony.
- Scenariusz FAKTY (ziarno 4242, wymuszona wojna, generał t5) po zmianie: NIE ZMIERZONO na żywo. Zamiast tego zweryfikowano na poziomie `decideAITurn` (test scenariusza: jednostka obok pustej stolicy w zbiórce wydaje `move` z `targetCityId` do miasta wroga w tej samej turze).
- Maksimum ustawień dla pomiaru (Trudny, koszty Wysokie ×4, 14 typów cywilizacji): NIE dotyczy tej rundy — nic nie zmierzono na żywo.

## OBSERWACJE (informacyjnie, nie błędy)
- W fixture bez kampanii generała jednostka obok pustego miasta nie przejmuje (wychodzi ku (15,4) przez wcześniejszy etap koncentracji/garnizonu). To nie jest objęte tą zmianą (jest poza zbiórką) i nie zostało zbadane; kontrola została usunięta z testu, bo nie była wiarygodna w tym fixture. Kandydat do osobnej diagnozy, jeśli właściciel chce spójności poza zbiórką.
- Zmiana celowo zwiększa agresywność AI wobec pustych miast w zbiórce (decyzja Q57=C) — wpływ na balans nieznany bez pomiaru z BLOKADY.

## BLOKADY
- Pomiar skutku w zwykłych partiach (c) i scenariusz FAKTY na żywo: NIE ZMIERZONO (wymaga live harnessu; poza czasem tej rundy).
- Brak innych blokad.

## RUNDY
1/5 (ostatni werdykt: brak; decyzja wymagana: brak).

## NASTĘPNY KROK
Evaluator (Sonnet): sprawdzić allowlistę i diff `gra/src/game/ai.ts` (45 linii), test czerwony→zielony oraz to, że pomiar live (c) jest jawnie NIE ZMIERZONO. Jeśli orkiestrator wymaga (c) przed FALĄ — osobny przebieg live na ziarnach 4242/1337 (60 tur), przed/po.

## DEPLOY/PUSH
NIE WYKONANO (operator nie integruje, nie pushuje na main).
