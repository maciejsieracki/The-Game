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

---

# RUNDA 2/5 — pomiar skutku na żywo (zero zmian w gra/src)

STATUS: PASS-WITH-NOTES (pomiar wykonany; kryterium (a)–(d) częściowo: scenariusz FAKTY i kontrola bez generała zmierzone na żywo; zwykłe partie 60 tur NIE zmierzone do końca — harness zatrzymał tury blokadą handlu/prognozy; live-test kampanii generała czerwony na obu buildach już na kroku gotowości)
DOMAIN: GAME (pomiar)
TEMAT: R-WEB-AI-EMPTY-CITY-CAPTURE-DURING-GATHERING-FIX-Q1
GOAL: zmierzyć skutek kandydata 12bf1e4e3 (przejęcie pustego miasta w zbiórce generała) względem bazy dc4149b70: w której turze AI zajmuje stolicę z generałem i bez; czy gracz przegrywa wcześniej; co dzieje się w zwykłych partiach.
BAZA (porównawcza): dc4149b7037d5f6e1d639f82aeb4b228c5def46c (origin/main, FALA 958). KANDYDAT: 12bf1e4e3acb4c4c382cfbff0b0303b07d4a4073.
ZMIANY/COMMIT: brak zmian w gra/src, gra/data, gra/tools. Dodane tylko: `runs/…/data-r2/` (surowe wyniki gzip + kopie harnessu i patcha hakowego jako .txt). Nie dotykałem gra/tools/ai-*.cjs (harness użyty z poza repo, z /tmp-scratchpad).

## Metoda
- Bundle żywej gry: `gra/tools/test-hook-setcitylimit-live-bundle.cjs` (esbuild, poza repo) z każdego commita; haki ODCZYTOWE (`__dbgUnits`, `__dbgCmdLog`) nałożone patchem na KOPII bundla (wzorzec z salvage gałęzi `claude/sprawdzenie-funkcjonalnosci-ek4ra0`, `ai-war-noattack-patch-bundle.cjs`).
- Harness: `ai-war-noattack-diag-live.cjs` (salvage r2, Chromium headless, swiftshader), poziom MAKSYMALNY wg harnessu: Trudny, koszty jednostek Wysoki, kultura/dyplomacja/barbarzyńcy trudni, rzeki Dużo, civTypesCount 14, mapa Mała, 9 rywali.
- Mapy NIE były hashowane. Zgodnie z SEED1ND (#288) ten sam seed może dać różną mapę w Chromium → porównania między przebiegami poniżej są porównywalne tylko jakościowo, tam gdzie to zaznaczono. Brak drugiego przebiegu na komórkę (czas).

## (1) Scenariusz FAKTY — ziarno 4242, wojna wymuszona w T3, 2 jednostki AI przy stolicy, bez garnizonu gracza

| Tura (snapshot na początku tury) | BAZA dc4149b70 | KANDYDAT 12bf1e4e3 |
|---|---|---|
| T4 | wojna; 2 jednostki AI obok stolicy (dist 1 i 2) | to samo |
| T4 AI | atak na obrońcę stolicy (zabity obrońca) | to samo |
| T5 AI | ruch ku wodzowi (cmd move bez targetCityId) — stolica PUSTA, nie zajęta | jednostka obok pustej stolicy dostaje przejęcie → **stolica zajęta w turze 5** |
| T6 | stolica nadal gracza; brak ataków; AI odchodzi na północ | **capOwner = AI, meCities = 0**; endTurn zawiesza się (koniec gry, jak w r3/r4) |
| T13 (koniec zapisu) | stolica gracza, gra trwa | — (gra skończona w T6) |

Wniosek mechaniczny: w zbiórce generała kandydat wykonuje to, czego baza nie robi (przejęcie od razu). W tym ziarnie gracz przegrywa w T6 zamiast trwać do co najmniej T13.

## (2) Kontrola — ziarno 777, scenariusz FAKTY, BEZ generała (camp=null)

- BAZA: T5 stolica zajęta (capOwner=1 w snapshotcie T6, meCities=0), koniec gry w T6.
- KANDYDAT: identyczny przebieg (T5 zajęcie, T6 koniec).
- Wniosek: poza kampanią generała zmiana NIE działa — zgodnie z projektem. Dane: `data-r2/out-base-scen777.json.gz`, `out-cand-scen777.json.gz`.

## (3) Zwykłe partie — 60 tur, BEZ wymuszonej wojny (ziarna 4242 i 1337)

- Wszystkie 4 przebiegi (base/cand × 4242/1337) przerwane przez harness, nie przez grę: `endTurn` blokowany komunikatem gry („oferta handlowa AI czeka na decyzję gracza” w 4242 po T12 obu buildów, w 1337 kandydat po T15; „prognoza skarbca/spichlerza < 0 (NNS)” w 1337 bazie po T19). Harness nie odpowiada na oferty handlowe ani na ostrzeżenie prognozy.
- Do ostatniej zmierzonej tury: 0 wojen AI↔gracz w każdym z 4 przebiegów (status „neutralni”), stolica gracza przy 1 mieście, **0 miast gracza utraconych**. Tura pierwszej utraty: NIE ZAOBSERWOWANO.
- Ponieważ w żadnym z przebiegów nie było wojny AI↔gracz, ścieżka zmiany (kampania generała w stanie wojny) nie była aktywna. Różnica zatrzymania 1337 (T19 baza vs T15 kandydat) to niedeterminizm/harness (brak hasha mapy), NIE skutek zmiany — zapisane jako NIEPORÓWNYWALNE.
- NIE ZMIERZONO: częstość takiej sytuacji w 60-turowej grze naturalnej (wymagałoby obsługi ofert handlowych w harnessie).

## (4) ai-general-war-campaign-live-test
- Baza dc4149b70: EXIT 1 — `page.waitForFunction: Timeout 20000ms` na `window.__generalRuntime?.ready` (krok 1, przed jakimkolwiek checkiem PASS/FAIL).
- Kandydat 12bf1e4e3: EXIT 1 — ten sam błąd na tym samym kroku.
- Wniosek: test kończy się na gotowości sondy (sonda `__generalRuntime` nie pojawia się w bundlu vite tego testu) na OBU buildach. Dispatchowe „60/9” NIE odtworzone; nie porównuję liczb. Różnica przed/po: brak (obie czerwone identycznie). Zapisy: `live-base.log`, `live-cand.log` w scratchpadzie (nie w repo).

## WNIOSEK (słowami gry)
- Zmiana Q57=C działa tak, jak zamówiono: gdy komputer prowadzi wojnę z generałem i jego oddział w zbiórce stoi przy pustej stolicy gracza, zajmuje ją od razu (w tej samej turze), zamiast odejść na zbiórkę. W reprodukowanym scenariuszu gracz traci jedyne miasto w turze 5 (koniec w turze 6), a baza ma je jeszcze w turze 13.
- Bez generała (ziarno 777) nic się nie zmienia: koniec w turze 6 w obu buildach.
- W zwykłej grze bez wojny nic się nie zmienia (ścieżka nieaktywna); częstość takich wojen i ich skutek w pełnej 60-turowej partii NIE ZMIERZONO.
- Zamierzony skutek (komputer groźniejszy wobec bezbronnych miast), nie błąd. Decyzja o pytaniu ABC — po stronie orkiestratora.

## UWAGI-DLA-ORKIESTRATORA
- Harness musi obsługiwać oferty handlowe AI i ostrzeżenie prognozy (NNS), inaczej 60-turowe partie się nie kończą. Naprawa harnessu to osobny temat (narzędzia testowe), nie zmiana gry.
- Live-test `ai-general-war-campaign-live-test.cjs` jest czerwony na bazie i kandydacie już na kroku gotowości sondy — dług testowy do osobnego tematu.
- Mapy nie są hashowane w harnessie; dla porównań partii należy dodać hash mapy (SEED1ND).

TESTY: `tsc`/bramki nie uruchamiane w r2 (zero zmian kodu gry). Pomiar: patrz data-r2/.
BLOKADY: brak blokad kodu; harness: blokady endTurn (oferta handlowa, prognoza NNS) jak wyżej.
RUNDY: 2/5
NASTĘPNY KROK: Evaluator/FC: ocena pomiaru scenariusza FAKTY (dane gzip) i decyzja orkiestratora o pytaniu ABC (Q57 wykonane jako C; efekt w tabeli wyżej).
DEPLOY/PUSH: NIE WYKONANO
