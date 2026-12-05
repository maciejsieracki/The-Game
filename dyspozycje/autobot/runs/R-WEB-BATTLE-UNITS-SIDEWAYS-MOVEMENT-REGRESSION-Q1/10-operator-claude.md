# R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1 — raport Operatora (runda 3/5, SONNET wg dispatchu)

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1
GOAL: odtworzyć i zmierzyć ruch boczny jednostek w bitwie, bisectem ustalić commit graniczny, wskazać przyczynę z plikiem:linią, naprawić minimalnie albo (gdy zachowanie jest zamierzone) zwrócić DECISION_REQUIRED.
BAZA: 9664cb17f (origin/main, kandydat r2). Kod gry (`gra/src/**`) NIE zmieniony. Zmienione tylko narzędzia pomiarowe `gra/tools/battle-sideways-*`.
ZMIANY/COMMIT: commity na tej bazie: 4c05fc9eb, a77d74b9b, f36bdeeba (narzędzia `gra/tools/battle-sideways-{entry.ts,probe.cjs,agg.cjs,bis-summary.cjs,entry.html}`) + ten raport (osobny commit, SHA w polu `sha` wyniku).
POZIOM TESTU (zasada „maksimum"): preset `bitwa_duza_pole` (największa bitwa polowa), trudność walki 1,05 po obu stronach (maksimum dostępne w harnessie), prędkość 9 (maks.), ziarno 1, 3 powtórzenia na punkt (powtórzenia są bit-w-bit identyczne: steps/rounds/alive równe — sprawdzone programowo), tryb AUTO oraz 1 scenariusz ręczny.

## 1. Poprawka metryki r2 (zmienia wnioski r2)

Dwa błędy metryki z r2 (wykryte w tej rundzie, stąd „od celu 57,7%" i „oscylacje 20,7%" z r2 NIE SĄ wynikiem):

1. Planer AUTO (`_snapshotAutoBatchIntents`, battleScene.ts:5974) wywołuje `_doMove` na pozycjach HIPOTETYCZNYCH (`_autoBatchPlanning` ustawione, battleScene.ts:9210–9231 — przesuwa ru.q/ru.r i potem przywraca). Sonda r2 liczyła te wywołania jako kroki: każdy krok liczony 2x (w bitwie wzorcowej: 2097 „kroków" = 1148 rzeczywistych + 949 planerskich), a „oscylacje A→B→A" to w dużej mierze artefakt (plan, powrót, realizacja). Poprawka: wywołania w trakcie planowania są pomijane (osobny licznik `planCalls`).
2. Jednostki ZŁAMANE (`routed`, uciekające) wchodziły do metryki jako „kroki od celu". W bitwie wzorcowej kroki jednostek złamanych to 395 z 1148 (34,4%) i są w 87–99% „od celu" — to ucieczka, nie bieganie na boki.

Wynik po poprawce, bitwa wzorcowa (`bitwa_duza_pole`, 1148 kroków rzeczywistych, 56 jednostek, 17 tur):

| rola / strona | stan | faza | kroki | do celu | w miejscu* | od celu | osc A→B→A |
|---|---|---|---|---|---|---|---|
| konnica/atk | złamana | przed kontaktem | 129 | 1,6% | 0,0% | 98,4% | 0,8% |
| konnica/atk | zwykła | przed kontaktem | 53 | 77,4% | 9,4% | 13,2% | 13,2% |
| konnica/def | zwykła | przed kontaktem | 158 | 65,8% | 8,2% | 25,9% | 11,4% |
| strzelcy(Hastati i łucznicy)/atk | zwykła | przed kontaktem | 108 | 75,9% | 13,0% | 11,1% | 0,9% |
| strzelcy/def | zwykła | przed kontaktem | 117 | 67,5% | 12,0% | 20,5% | 20,5% |
| piechota/def (Falanga) | zwykła | przed kontaktem | 207 | 86,0% | 4,3% | 9,7% | 10,6% |
| piechota/def | zwykła | w kontakcie (po ciosie) | 58 | 0,0% | 37,9% | 62,1% | 15,5% |
| konnica/def | zwykła | w kontakcie | 16 | 0,0% | 25,0% | 75,0% | 18,8% |
| RAZEM zwykłe, nie-strzelcy | | przed kontaktem | 418 | 77,3% | 6,5% | 16,3% | 11,2% |

*„w miejscu" = krok nie zmienia odległości manhattan do najbliższego żywego wroga (ruch boczny względem wroga). Atakujący w tym presecie nie ma jednostek klasy „piechota" wg sondy (rola = nie-konnica i nie-`ranged`): rola strzelec/atk liczy 20 jednostek = 10 Hastati + 10 łuczników (Hastati niosą flagę `ranged` — wniosek z liczby jednostek, flagi nie sprawdzano w danych), stąd brak wiersza piechota/atk — to ODPOWIADA na punkt (4) r2/r1 „piechota atakująca": w tym składzie piechotę atakującą reprezentują Hastati (wiersz „strzelcy/atk"): 75,9% do celu, 13,0% bokiem, 11,1% od celu, osc 0,9% — bez problemu ruchu bocznego przed kontaktem.

Wniosek (B): przed kontaktem zwykłe jednostki idą naprzód w 77% kroków; „od celu 16%" to głównie manewr konnicy (`_cavManeuverStep`, konnica/def 25,9%) i strzelców obrońców (kiting/zajmowanie pozycji), nie piechota. Uciekający (34% wszystkich kroków) NIE są wliczeni.

## 2. Bisect wstecz (A): tabela commit x metryka (bitwa_duza_pole, seed 1, 3 powt., zwykłe nie-strzelcy przed kontaktem; kolumna „kroki w kontakcie" = kroki zwykłych jednostek, gdy wróg jest sąsiadem)

Surowe dane: `scratchpad/r3/bis/<sha>/*.json` (poza repo), tabela wygenerowana narzędziem `gra/tools/battle-sideways-bis-summary.cjs`.

| commit | data | kroki rzecz. | n przed kontaktem | do celu % | w miejscu % | od celu % | osc % | kroki w kontakcie (udział) | mediana kroków do kontaktu |
|---|---|---|---|---|---|---|---|---|---|
| 502150906 | 2026-07-30 | 1044 | 386 | 58,3 | 29,3 | 12,4 | 19,4 | 52 (9,2%) | 2 |
| 284d81644 | 2026-08-21 | 859 | 433 | 59,6 | 23,8 | 16,6 | 21,5 | 32 (6,0%) | 9 |
| 4402a5418 | 2026-09-21 | 237 | 139 | 99,3 | 0,7 | 0,0 | 0,0 | 37 (15,6%) | 2 |
| 5d9534e0b | 2026-10-22 | 275 | 145 | 99,3 | 0,7 | 0,0 | 0,0 | 69 (25,1%) | 3 |
| 4f68d98c4 (= 91ccecc95) | 2026-10-31 / 11-04 | 290 | 151 | 47,7 | 43,7 | 8,6 | 51,7 | 72 (24,8%) | 3 |
| 3e5d54efe | 2026-11-09 | 333 | 159 | 54,1 | 37,7 | 8,2 | 54,1 | 106 (31,8%) | 3 |
| 2bf964154 | 2026-11-10 | 226 | 133 | 55,6 | 26,3 | 18,0 | 30,8 | 35 (15,5%) | 1 |
| 7f58632ed | 2026-11-11 | 1311 | 439 | 84,3 | 3,9 | 11,8 | 15,5 | 0 (0,0%) | 3 |
| 93980e2a4 | 2026-11-12 | 1171 | 345 | 81,4 | 4,6 | 13,9 | 18,3 | 0 (0,0%) | 3 |
| c3ebc5440 (= eb68e66d8 = 0fe506c53) | 2026-11-13…15 | 1008 | 257 | 79,8 | 5,1 | 15,2 | 23,0 | 1 (0,3%) | 3 |
| e72b98b73 | 2026-11-14 | 1469 | 419 | 87,1 | 4,5 | 8,4 | 11,5 | 1 (0,1%) | 3 |
| 80c31eb96 | 2026-11-15 | 1255 | 423 | 84,4 | 4,0 | 11,6 | 19,1 | 1 (0,2%) | 3 |
| a7382f5d8 (OSTATNI DOBRY dla kroków po ciosie) | 2026-11-15 | 1780 | 803 | 73,8 | 6,0 | 20,2 | 5,9 | 3 (0,3%) | 3 |
| 1c4d3b5e6 (PIERWSZY ZŁY) | 2026-11-15 | 1088 | 473 | 77,6 | 5,9 | 16,5 | 7,0 | 78 (9,8%) | 3 |
| cdea121d6 | 2026-11-15 | 1121 | 434 | 77,2 | 6,7 | 16,1 | 8,5 | 105 (14,1%) | 3 |
| 0c74bd52d = 009ffe559 = 7ac79dafb = 76e1c5cfe | 2026-11-15…16 | 1070 | 405 | 75,1 | 8,6 | 16,3 | 8,9 | 102 (14,6%) | 3 |
| 171df12b2 = 4c05fc9eb (HEAD) | 2026-11-19 / 12-04 | 1148 | 418 | 77,3 | 6,5 | 16,3 | 11,2 | 110 (14,6%) | 3 |

Nie zmierzono: 14649e7ee (2026-07-21; przebieg przekroczył 500 s — bitwa nie kończy się w limicie) i a4307ed70 (2026-07-05; sonda nie uruchamia się na tym kodzie, rc=1). Historia `battleScene.ts` zaczyna się 2026-06-26. Commity do 2026-11-10 mają inny model ruchu (znacznie mniej kroków: 226–333, albo inna długość bitwy), więc ich porównanie liczbowe z końcem listopada jest tylko orientacyjne.

Wnioski z bisectu:
- Ruch BOCZNY przed kontaktem (kolumna „w miejscu") NIE jest regresem: dziś 6,5%, w commitach 2026-10-31…11-10 było 26–44% (osc 31–54%), w 07-30/08-21 23–29%. Lepszy poziom (3,9–6,7%) jest od 2026-11-11 i trzyma się do dziś.
- JEDYNA zmiana zachowania, która pojawia się w historii w okresie zgłoszonym przez właściciela: kroki zwykłych jednostek W KONTAKCIE (po ciosie) — 3 kroki w a7382f5d8 vs 78 w 1c4d3b5e6 (R-WEB-BATTLE-FULL-MOVE-THEN-STRIKE-AT-END-Q1 r4, 2026-11-15, decyzja właściciela z 2026-11-15), potem 105–110 (≈10–15% wszystkich kroków zwykłych jednostek). Commity między a7382f5d8 a 1c4d3b5e6 (`git merge-base --is-ancestor` potwierdza, że a7382f5d8 jest przodkiem) to FALE 741 i merge'e; nie mierzone osobno.
- Starsze commity (07-30, 08-21, 10-22…11-10) też mają kroki w kontakcie (6–32%) — to inne mechanizmy (np. kroki „szarży"), a nie `_continueAfterStrike`, więc nie wolno mówić „przed 15.11 było 0". Ściśle: kroki po ciosie przez `_continueAfterStrike` (stos `stepOn`/`_continueAfterStrike`) zaczynają się w 1c4d3b5e6.

## 3. Przyczyna (C): kroki po ciosie — `_continueAfterStrike`

Dowód 1 (stos wywołań, `battle-sideways-entry.ts` `postStrike`, HEAD, bitwa wzorcowa): 167 kroków wykonanych przez `_continueAfterStrike` (14,5% wszystkich 1148 kroków): 132 (79%) oddalają jednostkę od wroga, którego właśnie uderzyła; 45 (27%) oddala ją także od następnego wroga, do którego miała iść; 122 zbliżają do następnego. Inne presety (3 powt.): `konnica` 241/3020 kroków (8,0%), oddalających od uderzonego 212 (88%); `rzym_grecja` 591/4644 (12,7%), 484 (82%).

Dowód 2 (trajektorie, `postStrike.samples`, bitwa wzorcowa, tura 2, linia kontra linia; wróg bezpośrednio z przodu jest uderzony, jednostka przesuwa się o 1 pole w bok w stronę sąsiedniego wroga, a jej cios w tej turze jest już zużyty):
- strzelec/atk #2: (34,73) uderza (35,73), krok → (34,74) przy następnym wrogu (35,74), pole (0,−1) zajęte przez sojusznika;
- strzelec/atk #4: (34,75) → (33,75) (krok W TYŁ, odległość do uderzonego (35,75) rośnie z 1 do 2), następny cel (35,74);
- konnica/atk #12: (33,82) uderza (34,82), krok → (33,83), następny cel (35,81);
- piechota/def #26 (chronologicznie): tura 2 (35,79) → (36,79) po ciosie (do tyłu od wroga (34,79)); tura 4 (38,80) → (37,80) marsz; tura 5 (36,81) → (36,80) marsz, potem (36,80) → (37,80) po ciosie (do tyłu od wroga (35,80)): wzorzec „uderz — cofnij się — wróć" = oscylacja A→B→A rozłożona na tury.

Dowód 3 (ślad oscylacji 3 jednostek piechoty — 31 zdarzeń A→B→A zwykłej piechoty, bitwa wzorcowa): 13 z 31 pochodzi ze stosu `stepOn`←`_continueAfterStrike` (kroki po ciosie), 18 z `_resolveAutoBatchMovement` (realizacja planu marszu następnej tury, który prowadzi z powrotem na pole, z którego jednostka zeszła po ciosie). Jednostki #26 (10 zdarzeń), #19 (7), #24 (5), pełne sekwencje w `scratchpad/r3/bis/4c05fc9eb/*.json` (`oscTrace`: pozycje, najbliższy wróg, stos, kierunki z zajętością i zmianą odległości).

Plik:linia (HEAD = baza): `gra/src/battle/battleScene.ts`
- `_doAttack` 9303–9325: po zatrzasku wzwarcia (`_fullMoveRuleActive` 9328) opakowuje `done` w `_continueAfterStrike` (9321); drugi punkt wejścia: 6205 (ścieżka realizacji planu AUTO).
- `_continueAfterStrike` 9349–9381: kandydaci = wrogowie POZA uderzonym (9359), posortowani po manhattan; 9365 pomija ruch tylko, gdy kandydat jest już w zasięgu ciosu; 9366 `_firstStepAlongPathToAttack(ru, nie-odwiedzone, c.e)` — pierwszy krok ścieżki do pozycji ciosu na KOLEJNYM wrogu; 9373 `_doMove`. Nie ma żadnego warunku „krok nie oddala od aktualnie walczonego wroga" ani „krok musi skrócić dystans do celu".
- Komentarz projektowy 9344–9347 („reszta ruchu prowadzi ku NASTĘPNEJ jednostce wroga … brak dokąd iść = reszta ruchu przepada, decyzja właściciela 2026-11-15, »I tyle!«") pokazuje, że sam ruch po ciosie jest ZAMIERZONY; niezamierzony (nie ustalono) jest skutek boczny: odsunięcie się od żywego, sąsiedniego wroga.

To nie jest regres w sensie błędu: jest to skutek ubocznie wynikający z reguły z dnia 2026-11-15 (przypisanej przez właściciela), a o jej zachowaniu rozstrzyga właściciel — stąd status DECISION_REQUIRED bez zmiany kodu (zgodnie z pkt (D) dispatchu).

## 4. Wariant doświadczalny (NIE w repo; tylko pomiar, kod przywrócony `git checkout`; `git status` czysty)

Zmierzone tymczasową edycją `_continueAfterStrike` (3 powt., ziarno 1, AUTO; powtórzenia identyczne):

| preset | wariant | kroki | kroki po ciosie | kroki zwykłych w kontakcie (udział) | przed kontaktem: do celu / w miejscu / od celu / osc | tury bitwy | żywi na końcu atk/def |
|---|---|---|---|---|---|---|---|
| bitwa_duza_pole | V0 (jak jest) | 1148 | 167 | 110 (14,6%) | 77,3 / 6,5 / 16,3 / 11,2% | 17 | 0 / 14 |
| bitwa_duza_pole | VA (po ciosie stoi) | 917 | 0 | 1 (0,2%) | 72,4 / 10,8 / 16,8 / 3,0% | 18 | 0 / 19 |
| bitwa_duza_pole | VB (idzie dalej tylko gdy trafiony padł albo się załamał) | 2126 | 146 | 192 (11,5%) | 59,0 / 3,6 / 37,4 / 8,7% | 33 | 14 / 0 |
| konnica | V0 | 3020 | 241 | 302 (12,8%) | 68,1 / 9,3 / 22,6 / 8,2% | 30 | 0 / 17 |
| konnica | VA | 2632 | 0 | 46 (2,3%) | 52,0 / 23,3 / 24,7 / 8,4% | 26 | 0 / 15 |
| konnica | VB | 3282 | 105 | 186 (7,1%) | 57,0 / 16,6 / 26,4 / 7,5% | 31 | 0 / 13 |
| rzym_grecja | V0 | 4644 | 591 | 349 (10,0%) | 82,2 / 5,1 / 12,7 / 7,4% | 28 | 0 / 53 |
| rzym_grecja | VA | 3997 | 0 | 3 (0,1%) | 87,9 / 2,0 / 10,1 / 1,2% | 26 | 0 / 77 |
| rzym_grecja | VB | 4775 | 305 | 172 (4,5%) | 81,8 / 4,5 / 13,7 / 5,3% | 30 | 0 / 71 |

Uwagi: VA = reszta ruchu po ciosie przepada (mutacja znacznika `/*CONT_MOVE*/` z testu `battle-full-move-strike-test.cjs`). VB = wyjście z `_continueAfterStrike`, dopóki uderzony wróg żyje i nie jest złamany. Metryki „przed kontaktem" w tabeli mają różne n (inna długość bitew), więc porównywać je należy ostrożnie. W VB w bitwie wzorcowej wygrała INNA strona niż w V0/VA (atk 14 żywych vs def 14) i bitwa trwała 33 tury zamiast 17 — zmiana wyniku jest w danych, ale z 1 ziarna i 3 identycznych powtórzeń NIE wolno z niej wnioskować o balansie (NIE ZMIERZONO na wielu ziarnach). Wariant VB i podobne przepisania kodu wymagają osobnej weryfikacji balansu — nie wprowadzone.

## 5. Tryb ręczny (E)

Sonda `?manual=1` zostawia tryb ręczny; strona gracza (atk) dostaje rozkaz `attackMove` na drugi koniec pola w swoim rzędzie i każdą turę uruchamia jak klawisz SPACJA (`_kickoffBattleTurn`). Preset `bitwa_duza_pole`, ziarno 1, 1 przebieg (53 s): 1280 kroków, 17 tur, 0 błędów. Zwykłe nie-strzelcy przed kontaktem: n=572, do celu 70,3%, w miejscu 7,9%, od celu 21,9%, osc 5,1% (konnica/def 25,4% „od celu", strzelcy/def 34,1%). Kroki po ciosie przez `_continueAfterStrike`: 111 (8,7% kroków), z czego 74 (67%) oddalają od uderzonego wroga — wykonują je jednostki sterowane przez AI/doktrynę (reguła wyłącza jednostki z rozkazem gracza, `_fullMoveRuleActive` 9331), więc w trybie ręcznym zjawisko dotyczy strony przeciwnika (i niewybranych własnych jednostek bez rozkazu). Rozkazy gracza `attackMove` (`_performPlayerOrder`): strzelcy/atk 151 kroków: 66,9% do celu, 15,9% w miejscu, 17,2% od celu. Tylko 1 przebieg; NIE zmierzono scenariusza z rozkazem „idź" na jednostki w kontakcie.

## 6. Ograniczenia i NIE ZMIERZONO

- Jedno ziarno (1); powtórzenia identyczne, więc 3 powtórzenia nie dają rozrzutu. Inne ziarna nie badane w tej rundzie (r2 miał ziarna 2–3 przy starej metryce).
- Presety `maly`, `duzy`, `oblezenie`, `maciej_playtest`, `oblezenie_duze`, zasadzki: NIE zmierzone.
- 14649e7ee i a4307ed70: NIE zmierzone (patrz wyżej). Stare commity (do 2026-11-10) mają inny model ruchu; ich porównanie tylko orientacyjne.
- Ucieczka (FLEEPURSUER): kroki jednostek złamanych są teraz liczone osobno i NIE wchodzą do metryk ruchu bocznego; sama szybkość ucieczki nie była celem tej rundy.
- Test czerwony→zielony: NIE WYKONANO (kod gry nie zmieniony, przyczyna wymaga decyzji o grze).
- Bramki (tsc, logic, tech-tree, research, unit-replace, combat, unit-power, ai-test, testy bitwy, vite build): NIE URUCHOMIONO — zmieniono wyłącznie narzędzia pomiarowe w `gra/tools/battle-sideways-*`, bez zmiany `gra/src`; nie jest to dowód zielonych bramek.

## DECISION_REQUIRED (do przekazania właścicielowi przez orkiestratora; jedno zdanie skutku per wariant, bez rekomendacji)

Sytuacja w grze: od 2026-11-15 jednostka po zadaniu ciosu, jeśli ma jeszcze ruch, idzie ku NASTĘPNEMU wrogowi; w linii bojowej oznacza to, że po każdym ciosie część jednostek (ok. 10–15% ich kroków w kontakcie) odsuwa się o jedno pole w bok albo do tyłu od wroga, z którym właśnie walczyła, a w następnej turze wraca (tak wygląda „bieganie na boki").

- A: po ciosie jednostka stoi i walczy dalej z tym samym wrogiem — linia przestaje się przesuwać bokiem (kroków po ciosie 0), ale niewykorzystany ruch po ciosie przepada i jednostka nie dochodzi do następnego wroga w tej samej turze; długość bitew w zmierzonych scenariuszach zbliżona (17→18, 30→26, 28→26 tur).
- B: po ciosie jednostka idzie dalej tylko wtedy, gdy jej wróg padł albo się załamał — linia nie rozsypuje się, dopóki trwa starcie, ale ruch dalej mają tylko ci, którzy zabili; zmierzone 105–305 kroków po ciosie zamiast 241–591 i w jednej bitwie zmienił się zwycięzca, więc wpływ na przebieg bitew wymaga osobnego pomiaru.
- C: zostawić jak jest (zasada z 2026-11-15 w całości) — jednostki dalej przemieszczają się po ciosie ku następnemu wrogowi, w tym bokiem i do tyłu; zmiany w grze zero.

## NASTĘPNY KROK

Odpowiedź właściciela literą (pytanie ABC wg zasad: turniej C-018 przed pokazaniem); po A/B — runda 4 z poprawką `_continueAfterStrike` (battleScene.ts:9349–9381), testem czerwony→zielony na prawdziwej scenie (kroki po ciosie, osc; progi z danych powyżej) i pełnymi bramkami; przy B dodatkowo pomiar wyniku bitew na ≥3 ziarnach.

## UWAGI-DLA-ORKIESTRATORA

- Sonda r2 liczyła kroki planera AUTO podwójnie i mieszała ucieczkę z marszem — wszystkie liczby „od celu 57,7%/osc 20,7%" z raportów r1/r2 są nieważne; zastąpić tabelami z tego raportu.
- Narzędzia: `gra/tools/battle-sideways-probe.cjs [scenariusz] [powt.]` (env: `SW_SEED`, `SW_MANUAL=1`, `SW_OUT`, `SW_MAX_MS`), `battle-sideways-agg.cjs` (tabela rola x stan x faza), `battle-sideways-bis-summary.cjs` (tabela bisectu). Przy checkoutach starszych commitów trzeba kopiować sondę i `_chrome-path.cjs` do `gra/tools` (skrypt w scratchpadzie).
- `gra/node_modules` w worktree = dowiązanie symboliczne do `wf_2d11926a-091-1/gra/node_modules` (nie commitowane).
- Zakaz zadań/sesji nie został złamany; nic nie wypchnięto.

DEPLOY/PUSH: NIE WYKONANO
RUNDY: 3/5 (ostatni werdykt: DECISION_REQUIRED — przyczyna ustalona w kodzie, rozstrzyga właściciel)
