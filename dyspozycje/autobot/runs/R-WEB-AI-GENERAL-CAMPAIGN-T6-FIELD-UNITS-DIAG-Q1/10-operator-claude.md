# R-WEB-AI-GENERAL-CAMPAIGN-T6-FIELD-UNITS-DIAG-Q1 — raport Operatora, runda 1/5

STATUS: BLOCK (werdykt błąd gry vs artefakt NIEROZSTRZYGNIĘTY w rundzie 1; brak zmian w grze; zob. NASTĘPNY KROK)
DOMAIN: GAME (diagnoza AI kampanii generała)
TEMAT: R-WEB-AI-GENERAL-CAMPAIGN-T6-FIELD-UNITS-DIAG-Q1
GOAL: ustalić, czy jednostki polowe AI w 6. turze ataku kampanii z generałem stoją z powodu błędu gry, czy artefaktu scenariusza testu.
BAZA: dc4149b70 (origin/main, ROBOCZA 7dfc6f7b, FALA 958). Worktree odłączony (detached) od tej bazy.

## ZMIANY/COMMIT

Brak zmian w kodzie gry i w testach. Commit tylko tego raportu (ścieżka podana wprost). Narzędzia pomocnicze utworzone w worktree (`gra/tools/_tmp-q1-probe.cjs`, ignorowany przez .gitignore, usunięty po pracy) oraz dowiązanie `/tmp/civ-ai-general-war-campaign-live-q1run` (usunięte po pracy).

## TESTY

### 1. Uruchomienie testu na main (dc4149b70)

Test `gra/tools/ai-general-war-campaign-live-test.cjs` uruchomiony bez zmian w kodzie. Konfiguracja: `gra/tools/ai-general-war-campaign-live.vite.config.ts`. Helper `generals-max-level.cjs` nie istnieje w tej bazie (plik nie występuje w `gra/tools/`), więc poziom maksymalny ustawień nie został zastosowany przez helper. Przebieg używa domyślnego ziarna fixture'a (981042).

Wynik surowy (z `scratchpad/q1-run3.txt`): **61 PASS / 7 FAIL** — zgodnie z dispatchem.

Pierwsza próba (bez zmian w środowisku) padła na `page.waitForFunction: Timeout 20000ms` przed uruchomieniem scenariusza. Przyczyna: artefakt harnessu, nie gra. Test buduje stronę do stałego katalogu `/tmp/civ-ai-general-war-campaign-live` (`build.outDir` w configu, linia 486), a serwuje katalog `os.tmpdir()/civ-ai-general-war-campaign-live-${TMPDIR_RUN_ID}` (`DIST` w teście). Nazwy się nie zgadzają, serwer zwraca 404. Obejście bez zmiany plików: `ln -s /tmp/civ-ai-general-war-campaign-live /tmp/civ-ai-general-war-campaign-live-q1run` oraz `TMPDIR_RUN_ID=q1run`. Kandydat na poprawkę harnessu (poza tym tematem): wyprowadzić outDir z `TMPDIR_RUN_ID` w configu albo użyć `DIST` jako `--outDir` w teście.

### 2. Asercje padające (wynik surowy)

| # | Asercja | Tura | Co pokazują dane |
|---|---|---|---|
| F1 | sixth real AI owner EOT orders all four units to the same selected city | 6 (live fixture, kampania) | rozkazy: stack-2, stack-3 i generał (`rec_2_city2_18lpuum`) → city0; **brak rozkazu dla `war-campaign-live-stack-1`** |
| F2 | sixth real end-turn executor accepts all four movement commands (4/4) | 6 | wykonane 3 ruchy, stack-1 nie ruszył |
| F3 | sixth full EOT moves the whole roster, including the physical General (3/4) | 6 | stack-2/3 i generał: (2,2)→(4,4); stack-1 zostaje (2,2) |
| F4 | actual world turn 5: trace includes every field-army member | 5 (scenariusz "actual world") | obserwowany zestaw = oczekiwane 5 jednostek **plus** `rec_12_city2_eyddxq` (nowy rekrut w (2,2), pełny ruch 6) |
| F5 | actual world turn 6: trace includes every field-army member | 6 | j.w.; `rec_12` stoi w (2,2) z ruchem 6 po turze, reszta armii w (4,3) z ruchem 0 |
| F6 | sixth organic production turn orders every field unit to the nearest reachable capital | 6 (scenariusz organiczny) | rozkaz tylko dla generała `rec_2_city2_1f4d3ps` → city0; **brak rozkazu dla `diffbonus_1_1_1ozht8q`** |
| F7 | sixth organic production turn executes movement and spends each legal full movement budget | 6 | generał: start (26,26) ruch 6 → koniec (29,29) ruch 0; jednostka polowa nie ruszyła |

Asercje z tur 1–5 (muster 1/5–5/5, brak ataku) przechodzą we wszystkich trzech scenariuszach.

### 3. Odtworzenie tur 1–8 (krok 2 dispatchu) — stan NIEKOMPLETNY

Pełnej tabeli tur 1–8 z przyczynami braku rozkazu nie wyprodukowano w tej rundzie. Zebrano dane tylko dla tur 1–6 scenariusza live fixture oraz tury 6 scenariusza organicznego. Tur 7–8 nie zmierzono. Przyczyn braku rozkazu nie potwierdzono kodem (`plans`, `eligible`, `warPlanDiagnostic` nie zostały zrzucone).

Stan z danych:

| Tura | Jednostki polowe AI | Rozkaz | Powód (ustalony / hipoteza) |
|---|---|---|---|
| 1–5 | wszystkie 4 (stack-1..3 + generał) | brak ataku (muster) | zgodnie z oczekiwaniem: `gathering` |
| 6 live | stack-2, stack-3, generał | tak → city0 | rozkaz z `applyWarAllInCapitalToCommands`, potem rozszerzenie stosu |
| 6 live | stack-1 | **nie** | NIEZNANY. Hipoteza: jednostka zaliczona do `marchKeepIds` (strażnik garnizonu/rezerwa), patrz §4 |
| 6 live | rec_12 (nowy rekrut, (2,2)) | nie (stoi) | hipoteza: garnizon miasta min. 1 jednostki (R-WEB-AI-CITY-GARRISON-MIN-ONE), patrz §4 |
| 6 organic | generał | tak → city0 | jak wyżej |
| 6 organic | diffbonus_1_1_1ozht8q | **nie** | NIEZNANY (jak stack-1) |

### 4. Analiza kodu (bez wniosku)

Ścieżka `campaign.stage === 'attacking'` w `gra/src/game/ai.ts` (ok. linie 5643–5737):

- `reserveGenerals` (wodzowie rezerwowi, np. rekrut z kolejnej tury) i `reserveIds` — jednostki w tym samym heksie co wodzowie mają `dBest == dMain == 0` i nie są rezerwowane.
- `marchKeepIds` = obrońcy domu przed barbarzyńcami ∪ `reserveIds`.
- Rozszerzenie stosu (`stackGroups` → `stackOrders`) dodaje rozkaz tylko jednostkom, które nie są w `marchKeepIds` i nie są w `campaignGarrisonIds` (`cityGarrisonPoolIds`, ai.ts ok. 2023). To jest jedyna ścieżka, w której jednostka stojąca w stosie z generałem może zostać bez rozkazu bez wyraźnego powodu.
- Hipoteza do zweryfikowania: w turze 6 pula garnizonu miasta (min 1) wybiera `stack-1` jako strażnika albo rekrut `rec_12` zmienia podział garnizonu, co wyklucza `stack-1` z marszu. Nie potwierdzone pomiarem.

Uwaga: rekrut `rec_12` pojawia się w scenariuszu "actual world" w turze 5 jako dodatkowy członek armii. Asercja F4/F5 zakłada zbiór 5 jednostek i liczy rekruta jako błąd, więc część F4/F5 może być artefaktem fixture'a (nieoczekiwany rekrut garnizonu), a nie błędem gry.

## BLOKADY

- Werdykt błąd gry vs artefakt nie został osiągnięty w rundzie 1. Brakuje zrzutu `__lastWarCampaignPlanDiagnostic` (plans/eligible/marchKeepIds/garrison pool) dla tury 6, czyli wiedzy, dlaczego stack-1 i diffbonus nie dostały rozkazu.
- Harness testu nie startuje bez obejścia ścieżki (§1); obejście wykonane tylko lokalnie.
- Helper `generals-max-level.cjs` nie istnieje w bazie dc4149b70 — poziom maksymalny ustawień nie został zastosowany (wynik dotyczy domyślnych ustawień fixture'a; trudność/koszty nie były zmieniane). Maksimum ustawień dla tego testu: nieustalone (wymaga helpera albo ręcznego ustawienia w `buildParams`).
- Wynik "identyczny na bazie 63eb95cce" nie był sprawdzany (poza zakresem tej rundy).

## RUNDY

1/5. Ostatni werdykt: BLOCK (werdykt niedokończony, nie błąd kodu).
Decyzja wymagana: nie (dotyczy wyłącznie inżynierii; nie wpływa na grę przed werdyktem).

## NASTĘPNY KROK

Runda 2/5: (a) w scenariuszu live fixture zrzucić `__lastWarCampaignPlanDiagnostic` i `marchKeepIds`/`campaignGarrisonIds` dla tury 6 oraz pozycje garnizonu dla city2 (potwierdzić lub odrzucić hipotezę §4); (b) odtworzyć tury 7–8; (c) wynik zapisać w tabeli §3 z przyczynami; (d) rozstrzygnąć: jeśli stack-1 wyklucza się przez garnizon wybrany poprawnie — artefakt fixture'a (F1–F3, F6–F7) i poprawka fixture'a; jeśli wykluczenie jest błędne (jednostka bez roli garnizonu) — błąd gry w `campaign attacking` (ai.ts stack expansion). Osobno: poprawka harnessu outDir/DIST (§1) jako kandydat poza tematem.

DEPLOY/PUSH: NIE WYKONANO
