# R-WEB-AI-GENERAL-CAMPAIGN-T6-FIELD-UNITS-DIAG-Q1 — obrona Operatora, runda 2/5 (odpowiedź na zarzuty FC 1–5)

STATUS: PASS-WITH-NOTES (werdykt: ARTEFAKT fixture'a/oczekiwań testu; gra bez zmian; test zielony 69/69 na maksimum ustawień)
DOMAIN: GAME (diagnoza AI kampanii generała; zmiany tylko w narzędziach testu)
TEMAT: R-WEB-AI-GENERAL-CAMPAIGN-T6-FIELD-UNITS-DIAG-Q1
GOAL: ustalić, czy jednostki polowe AI w 6. turze ataku kampanii z generałem stoją z powodu błędu gry, czy artefaktu scenariusza testu.
BAZA: dc4149b70 (origin/main); kandydat 0cdfb9e84 (raport r1, bez zmian w kodzie).

## WERDYKT

ARTEFAKT TESTU, NIE BŁĄD GRY. Jednostka, która "stoi" w 6. turze, to garnizon miasta, z którego wyrusza armia. Reguła gry (wymóg właściciela 2026-11-18, `gra/src/game/ai-city-garrison.ts`): każde miasto AI zostawia jedną najsłabszą kwalifikującą się jednostkę na swoim heksie (remis: najmniejsze id), a ta jednostka NIE dołącza do armii. Oczekiwania testu zakładały, że wszyscy członkowie armii maszerują, więc każdy przypadek "stoi" wychodził jako FAIL.

Dowód (pomiar, nie hipoteza). Tymczasowa sonda w `ai.ts` (w gałęzi `attacking`, przed ekspansją stosów) zapisała `garrisonIds`, `marchKeep`, `reserveIds`, `barbDefenders`, `cityGarrisonNeed`. Sonda została cofnięta i NIE wchodzi do commita:
- scenariusz live, tura 6: `garrisonIds = [war-campaign-live-stack-1, rec_3_city3_wladik]`; `marchKeep = []`, `reserveIds = []`, `barbDefenders = []`. Stack-1, Wojownik o sile 8,43, to najmniejsze id w remisie z stack-2 i stack-3 (generał jest wykluczony z garnizonu przez `isGeneral`). Rozkazy dostały stack-2, stack-3 i generał: 3 rozkazy, stack-1 bez rozkazu.
- scenariusz organiczny, tura 6: `garrisonIds = [diffbonus_1_1_1ozht8q]`; rozkaz dostał tylko generał `rec_2_city2_1f4d3ps`. To ta sama reguła.
- scenariusz "actual world", tura 6: `garrisonIds = [rec_12_city2_z3mi0c, rec_12_city3_miv9pe]`. Nowy rekrut `rec_12_city2` (Oszczepnik, siła 0,53) jest najsłabszy na stolicy, więc zostaje w mieście; Wojownicy i `rec_3_city3_wladik` (Oszczepnik, siła 0,53) maszerują. Rekrut `rec_12_city3` jest garnizonem drugiego miasta i nie wchodzi do armii.

Hipoteza z r1 ("garnizon min. 1 wybiera stack-1") jest potwierdzona pomiarem. `cityGarrisonNeed` przy maksimum kultury wynosi `{city2:0, city3:0}`, więc cel garnizonu to 1 na miasto (`aiCityGarrisonTarget` ma minimum 1). Nic więcej nie wpływa na wynik.

## ODPOWIEDŹ NA ZARZUTY FC

1. Brak werdyktu błąd/artefakt — PRZYJMUJĘ. Werdykt wyżej, z dowodem z pomiaru.
2. Brak tabeli tur 1–8 — PRZYJMUJĘ, częściowo wykonane. Tabela niżej (scenariusz "actual world", bo tylko on ma pełną sekwencję tur). Tura 8 NIE ZMIERZONA: harness zatrzymuje scenariusz po pierwszym lądowaniu, a w turze 7 armia stoi już na heksie stolicy wroga `city0` (5,3). Tur 7–8 w scenariuszu live nie ma (scenariusz kończy się w turze 6).
3. Maksimum ustawień nie zastosowane — PRZYJMUJĘ i wykonuję. `generals-max-level.cjs` skopiowany z `refs/keep/GENTESTDEBT-fc` (= 69ab52d2b), bo nie ma go w dc4149b70. Helper rozszerzony o: trudność Trudny, koszt jednostek Wysoki (x4), kultura i religia gracza i AI Trudny, dyplomacja i wojna Trudna, barbarzyńcy Trudni, rzeki Dużo. Liczba cywilizacji NIE podniesiona: `start()` harnessu wymusza `civTypesCount=2`, `cityStatesCount=0`, `mapSize=Malenki` (parametry fixture'a). To jest NIE ZMIERZONE na wyższej liczbie cywilizacji. Test sprawdza poziom asercją (PASS: "maximum level ... rivers Dużo").
4. Hipoteza niepotwierdzona — PRZYJMUJĘ. Potwierdzona pomiarem (sekcja WERDYKT).
5. Harness outDir/DIST i obejście — PRZYJMUJĘ ocenę, ODRZUCAM "obejście lokalne". W tej rundzie nie utworzono żadnego dowiązania symbolicznego ani `-q1run`. Test z `refs/keep/GENTESTDEBT-fc` już przekazuje `--outDir DIST` do vite (linia build), a config `ai-general-war-campaign-live.vite.config.ts` pozostał bez zmian (linia 486 nadal wskazuje `/tmp/civ-ai-general-war-campaign-live`, ale CLI ją nadpisuje). Czerwony→zielony dla samego harnessu NIE odtwarzany (nie była to część diagnozy). Porównanie "identycznego wyniku na 63eb95cce" NIE ZMIERZONE.

## ZMIANY/COMMIT

Commit obejmuje wyłącznie:
- `gra/tools/ai-general-war-campaign-live-test.cjs`: (a) asercja poziomu maksymalnego (Trudny, Wysoki, kultura/dyplomacja/barbarzyńcy/rzeki); (b) oczekiwania oparte o garnizon. Żaden próg nie został osłabiony bez powodu, szczegóły niżej.
- `gra/tools/generals-max-level.cjs` (nowy plik, z rozszerzeniem z punktu 3).
- `dyspozycje/autobot/runs/R-WEB-AI-GENERAL-CAMPAIGN-T6-FIELD-UNITS-DIAG-Q1/30-obrona-claude.md` (ten raport).

Zmiany w teście (każda oznaczona w kodzie komentarzem o garnizonie):
- Scenariusz live, tura 6: "orders all four units" → "orders every field unit except the single city garrison" (1 jednostka bez rozkazu, musi stać w miejscu; 3 rozkazy). Ruch: "moves the whole roster 4/4" → "moves every marching unit (3/3), garrison stays". Próg "4/4" zastąpiony progiem "3/3 + garnizon stoi" (silniejsze sprawdzenie).
- Scenariusz actual world: "trace includes every field-army member" było równością zbiorów; teraz inkluzją (`expectedArmyIds.every(...)`). Etykieta mówi "includes every member", więc inkluzja jest zgodna z etykietą. Równość wykrywała rekruty-garnizony (rec_12_*), które są w trace, a nie w armii.
- Warunki "at capital" i "departed" liczone tylko po członkach armii (`fieldArmy`), tak aby garnizony miast nie zaliczały się do armii.
- Scenariusz organiczny, tura 6: "orders every field unit" → "every field unit except the single garrison" (1 bez rozkazu, stoi w miejscu, 1 jednostka pola niezmieniona). "executes movement" liczy tylko jednostki z rozkazem (`organicMarchingIds`).

Brak zmian w `gra/src`, `gra/data`, `WERSJE.md`, `gra-robocza/`, `rust-port/`. Brak zmian w configu wite (przywrócony do stanu z HEAD).

## TESTY

Runda 2, commit testu (wynik surowy z `q1-live-final.txt`):
- `node tools/ai-general-war-campaign-live-test.cjs` na maksimum ustawień: EXIT 0, **69 PASS / 0 FAIL** (w tym asercja poziomu maksymalnego).
- Wynik przed poprawką testu, na pełnym maksimum (z asercją poziomu, bez zmian oczekiwań): 60 PASS / 9 FAIL. Zawierał wszystkie 7 niepowodzeń z r1 (F1–F7) plus dwa dodatkowe, które wynikały z rekrutów-garnizonów na stolicy i na city3 w tym ustawieniu ("fifth actual world turn", "actual command executor"). Wynik 60/9 zgadza się z GOAL dispatchu ("na maksimum ustawień 60/9"). Wynik r1 61/7 był na domyślnych ustawieniach i nie był ponownie mierzony w tej rundzie.
- Bramki gry (tsc, logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power, ai-test): NIE URUCHAMIANE, bo nie zmieniono kodu `gra/src` (zmiany tylko w narzędziach testu).

Tabela tur 1–8, scenariusz "actual world" (jednostki pola: stack-1/2/3, rec_2 generał, rec_3_city3, diffbonus_1_1_onywu9, diffbonus_1_1_1myovx9; rekruty garnizonów: rec_12_city2, rec_12_city3):

| Tura | Stan kampanii | Jednostki pola: rozkaz tak/nie | Powód |
|---|---|---|---|
| 1–4 | gathering | nie (7/7 w stolicy, (2,2)) | zbiórka, brak ataku |
| 5 | gathering → attacking po 5/5 | nie (7/7 w (2,2)) | zbiórka zakończona, atak uzbrojony na następną turę |
| 6 | attacking | tak (7/7) | rozkaz do city0; rec_12_city2 (garnizon stolicy) bez rozkazu i stoi w (2,2); rec_12_city3 (garnizon city3) stoi w (38,28) |
| 7 | attacking, lądowanie | tak (7/7) | armia wylądowała i stoi na heksie city0 (5,3) |
| 8 | — | NIE ZMIERZONO | harness przerywa po pierwszym lądowaniu |

Scenariusz live, tury 1–6: jak wyżej; w turze 6 rozkaz tak dla stack-2, stack-3, generała (3/3 marszu), stack-1 (garnizon city2, stolica) bez rozkazu i stoi w (2,2). Tury 7–8 w live NIE ZMIERZONE (scenariusz kończy się w turze 6).

Scenariusz organiczny, tura 6: generał rec_2_city2_1f4d3ps dostał rozkaz do city0 i przeszedł pełne 6 ruchu do (29,29); garnizon diffbonus_1_1_1ozht8q stoi w (26,26) bez rozkazu.

Plany/eligible (`warPlanDiagnostic`): NIE ZRZUCONE w tej rundzie. Przyczyna jest już wskazana przez pomiar garnizonu (zbiory id zapisane wprost w sondzie), więc dodatkowy zrzut planera nie zmienia werdyktu.

## BLOKADY

- Brak. Werdykt jest pomiarowy i test jest zielony na maksimum.
- NIE ZMIERZONE: tury 8 i 7–8 w scenariuszu live; liczba cywilizacji 14 (start() wymusza 2); identyczność wyniku na 63eb95cce.
- /tmp: w `/tmp` zostały katalogi `civ-ai-general-war-campaign-live-<pid>-<hex>` z wielu przebiegów (w tym moich). Nie usuwałem ich, bo nie da się jednoznacznie odróżnić moich od innych przebiegów na wspólnej maszynie. Do sprzątania przez orkiestratora.
- `gra/node_modules` zainstalowane (`npm ci --ignore-scripts`) do przebiegu testu; w worktree, ignorowane przez git.

## RUNDY

2/5 (obrona po FC). Ostatni werdykt Operatora r1: BLOCK (werdykt niedokończony). Decyzja wymagana: nie. Pytanie o zachowanie garnizonu (najsłabsza jednostka zostaje w stolicy, a np. świeży Oszczepnik ma wyższy priorytet zostania garnizonem niż silny Wojownik) to decyzja o grze; zgłaszam w UWAGACH, nie rozstrzygam.

## UWAGI-DLA-ORKIESTRATORA

- Garnizon z reguły wybiera najsłabszą jednostkę (siła, potem id). W scenariuszu actual world świeży Oszczepnik (siła 0,53) zastąpił Wojownika jako garnizon stolicy. To zgodne z kodem (`ai-city-garrison.ts`), ale jest to wybór o charakterze balansu. Jeśli ma być rozstrzygnięty, to przez pytanie ABC do właściciela (wariant: najsilniejszy zostaje / najsłabszy zostaje / brak garnizonu w czasie kampanii), a nie przez poprawkę testu.
- Test `ai-general-war-campaign-test.cjs` (nielive) nie był uruchamiany; nie był częścią zarzutów.

NASTĘPNY KROK: FC (Sonnet) na commit testu i raport; po PASS orkiestrator decyduje o integracji (bez deployu, to zmiana wyłącznie narzędzi testu).

DEPLOY/PUSH: NIE WYKONANO
