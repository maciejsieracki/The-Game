# R-WEB-GENERALS-TESTDEBT-AFTER-F957-Q1 — Operator, obrona (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL (zmiany wyłącznie w testach; gra/src i gra/data nietknięte)
TEMAT: R-WEB-GENERALS-TESTDEBT-AFTER-F957-Q1
GOAL: każdy z punktów (1)–(6) ma werdykt: naprawiony test (zielony, nie osłabiony) albo uzasadnione „przedistniejąca / poza zakresem” z dowodem na bazie 63eb95cce (sprzed FALI 957).
BAZA: 63eb95cce (dowód przedistniejący) względem kandydata 5a47ca51b; zmierzone na obu SHA.
ZMIANY-COMMIT: patrz sekcja „Commit” na końcu.

## Odpowiedzi na zarzuty Evaluatora (8c487e2d5)

1. (pkt 1a, FAIL „deferred flush assigned every march”) — ODRZUCAM Z DOWODEM: ten sam FAIL na bazie 63eb95cce, przy tym samym pliku testu i tych samych parametrach. Na bazie: `march: null` po końcu tury, 3/3 rekrutów, identyczny komunikat. Zmierzone na poziomie domyślnym i na maksymalnym (pkt 4). Przedistniejące względem FALI 957. Patrz tabela, pkt 1a.
2. (pkt 1b, 61 PASS / 7 FAIL) — ODRZUCAM Z DOWODEM: baza 63eb95cce daje 61 PASS / 7 FAIL, te same 7 etykiet asercji (szósta tura ataku AI, trace szóstej tury). Na poziomie maksymalnym: kandydat 60 PASS / 9 FAIL, baza 60 PASS / 9 FAIL, te same etykiety. Przedistniejące.
3. (pkt 4 niewykonany) — PRZYJMUJĘ i wykonałem: testy generałów z zakupem (generals-purchase-runtime, ai-general-war-campaign-live) uruchamiane na poziomie maksymalnym: trudność `Trudny`, koszt jednostek `wysoki` (×4). Test sprawdza to na starcie (PASS „runs at maximum level”). Patrz sekcja „Poziom maksymalny”.
4. (fixture Taran -> Wojownik) — ODRZUCAM część „przyczyna FAIL”, PRZYJMUJĘ część „brak dowodu”: zmierzono bazę 63eb95cce z oryginalnym fixture'em Taran: asercja „Army-panel purchase callback queues one paid unit at each of three cities” daje `accepted:false` we wszystkich trzech miastach (queued 0). Powód: `src/main.ts` ~5027 — `purchaseRecruitmentUnit` odrzuca jednostkę `Typ === 'Siege'` („Machiny oblężnicze buduje się w panelu aktywnego oblężenia”). Oryginalny fixture nie mógł przejść tej asercji, więc zmiana na Wojownika koryguje błąd fixture'a, a nie ukrywa FAIL. FAIL marszów występuje też z Taranem na bazie (po asercji batch, w tym samym przebiegu) i z Wojownikiem na obu SHA.
5. (pkt 3: „przedistniejąca rozbieżność nie zmierzona na 63eb95cce”) — PRZYJMUJĘ i zmierzono: `general-quick-follow-action-test.cjs` na bazie 63eb95cce kończy się AssertionError przy złożonej asercji (linia 233–245, etykieta „production HUD handler delegates…”). Przyczyna: warunek `instantApplySource.includes('syncGeneralMarchTargets();')` nie przechodzi, bo w `applyMarchSegmentInstant` (src/main.ts 36741–36876 na bazie) wywołanie to zawsze `syncGeneralMarchTargets(true);` (wiersze 36850, 36857, 36869). Rozbieżność przedistniejąca. Kandydat: 20/20 PASS (ponownie zmierzone w tej rundzie).
6. (test statyczny pkt 5 wykrywa tylko jedną sygnaturę) — PRZYJMUJĘ i naprawiono: `removeAtGatedByCivTest` sprawdza teraz KAŻDE wystąpienie identyfikatora `removeAt` (`\bremoveAt\b`, niezależnie od sygnatury, definicji czy wywołania) w domkniętym bloku `{...}` po bramce `isCivTestEnabled`. Dodano dwie mutacje: wyciek o innej sygnaturze (metoda `removeAt(q: number)`) przed bramką oraz wywołanie `removeAt` poza blokiem. Obie czerwienią test.
7. (kryterium binarne pkt 1, 3, 4) — ODPOWIEDŹ: każdy punkt ma werdykt (tabela niżej). Pkt 1a i 1b: werdykt „przedistniejąca” z dowodem na 63eb95cce (dozwolone przez GOAL). Pkt 3: „przedistniejąca rozbieżność” z dowodem (zarzut 5). Pkt 4: wykonany na poziomie maksymalnym.

## Tabela werdyktów (punkty 1–6)

| Pkt | Test | Baza 63eb95cce (sprzed FALI 957) | Kandydat 5a47ca51b / main dc4149b70 | Werdykt |
|---|---|---|---|---|
| 1a | generals-purchase-runtime-test.cjs, poziom domyślny | FAIL: „deferred flush assigned every march” (10 PASS / 1 FAIL, `march: null`) | to samo: 10 PASS / 1 FAIL | PRZEDISTNIEJĄCA. Infrastruktura naprawiona (outDir, fixture Wojownik). Poza zakresem gry: diagnoza do zgłoszenia jako kandydat BŁĄD-GRY. |
| 1a | j.w., poziom maksymalny (Trudny, Wysoki ×4) | FAIL, identyczny: 11 PASS (w tym poziom) / 1 FAIL | 11 PASS / 1 FAIL, ten sam FAIL | PRZEDISTNIEJĄCA (również na maksimum) |
| 1b | ai-general-war-campaign-live-test.cjs, domyślny | 61 PASS / 7 FAIL (szósta tura ataku AI; te same 7 etykiet) | 61 PASS / 7 FAIL | PRZEDISTNIEJĄCA. Infrastruktura naprawiona (outDir, timeout 300 s). |
| 1b | j.w., maksimum | 60 PASS / 9 FAIL (w tym poziom) — etykiety: 9 jak niżej | 60 PASS / 9 FAIL, te same etykiety | PRZEDISTNIEJĄCA (również na maksimum) |
| 2 | army-panel-general-label-multiselect-test.cjs | — (nie mierzono na bazie w tej rundzie) | 11/11 PASS (zmierzone w rundzie 1, bez zmian w tej rundzie) | ZIELONY (harness: plugin svg?raw) |
| 3 | general-quick-follow-action-test.cjs | AssertionError na złożonej asercji: `syncGeneralMarchTargets();` nie występuje w `applyMarchSegmentInstant` (wywołanie `(true)`) | 20/20 PASS | PRZEDISTNIEJĄCA rozbieżność tekstu asercji, poprawiona w teście na zgodną z kodem; test nie osłabiony (ta sama reguła, zgodna z kodem). |
| 4 | poziom maksymalny w testach 1a/1b | nie dotyczy (bazy nie zmieniano) | wykonane: Trudny + Wysoki ×4 w obu testach zakupowych | WYKONANE (wyniki jak w 1a/1b) |
| 5 | hak removeAt tylko pod ?civTest=1 | — | generals-testdebt-static-test.cjs: 8/8 PASS (4 mutacje czerwone) | ZIELONY (nowy test, wzmocniony po zarzucie 6) |
| 6 | toast po zakupie: obie ścieżki helpera | — | ten sam plik: obie ścieżki onPurchaseGeneral wołają `notifyGeneralPurchaseStackWarning`; mutacje czerwone | ZIELONY |

Etykiety 9 FAIL na maksimum (kandydat = baza): szósta tura — rozkazy do jednego miasta; 4/4 komend ruchu; ruch całego rosteru; trace członków armii w turach 5 i 6; „fifth actual world turn completes muster and arms attack”; „command executor moves units out of the General city toward the enemy capital”; „sixth organic production turn orders every field unit…”; „…spends each legal full movement budget”.

## Poziom maksymalny (ZASADA TESTOWANIA 2026-11-26)

- Trudność: `Trudny` (najwyższa opcja kreatora, opts `['Łatwy','Normalny','Trudny']`; mapowanie na `hard` w src/main.ts ~50880).
- Koszt jednostek: `wysoki` (Wysoki ×4 wg komentarza src/game/production.ts; mapowanie `player.kosztJednostekPace = params.advanced?.kosztJednostekPace` w src/main.ts ~51003).
- Metoda: nowy plik `gra/tools/generals-max-level.cjs` nadpisuje w przeglądarce wynik `__generalBuildParams()` (sonda harnessu) po załadowaniu sondy. Sonda `start` składa parametry z tej funkcji, więc `doStartGame` dostaje `difficulty: 'Trudny'` i `advanced.kosztJednostekPace: 'wysoki'`. Odczyt `readLevel` potwierdza parametry startu; osobno NIE zmierzono wpływu na wartości w grze (np. ceny), poza wynikami testów.
- Nie zmieniono pliku konfiguracji vite (`*.vite.config.ts` spoza allowlisty).
- Testy niezależne od poziomu (quick-follow, army-panel, static) nie mają scenariusza ekonomicznego; poziom nie dotyczy.

## Kandydaci BŁĄD-GRY (NIE ZDIAGNOZOWANO w tej rundzie)

1. Marsz rekrutów po końcu tury (kandydat i baza 63eb95cce, poziom domyślny i maksymalny): 3/3 rekrutów powstaje w turze, `march` = null. Do decyzji orkiestratora: czy to zamierzone (marsz wymaga wcześniejszego opt-in `followGeneral`, a test zakłada inaczej), czy błąd flushu. Obszar: src/main.ts (`runPlannedMarchesAtPlayerEndTurn`, `applyMarchSegmentInstant`) i harness `generals-purchase-runtime.vite.config.ts`. Zmiana gry wymaga osobnego tematu; ewentualne pytanie ABC wg zasad.
2. Kampania AI z generałem, szósta tura ataku: tylko generał rusza do celu, pozostałe jednostki pola nie dostają rozkazów (9 FAIL na maksimum, 7 na domyślnym). Ten sam obraz na bazie 63eb95cce. Obszar: etap ataku AI (src/main.ts, `orders`/`executor`).

## Zmiany w plikach (allowlista: gra/tools/*general*.cjs, gra/tools/iron-commander-*.cjs, nowe gra/tools/generals-*.cjs)

- gra/tools/generals-purchase-runtime-test.cjs: poziom maksymalny (`applyMaxLevel` po `ready`, asercja startu), reszta bez zmian w tej rundzie.
- gra/tools/ai-general-war-campaign-live-test.cjs: poziom maksymalny (jw.).
- gra/tools/generals-max-level.cjs (nowy): helper `applyMaxLevel` / `readLevel`.
- gra/tools/generals-testdebt-static-test.cjs: pkt 5 niezależny od sygnatury (domknięty blok, wszystkie wystąpienia `removeAt`) + 2 nowe mutacje.
- dyspozycje/autobot/runs/R-WEB-GENERALS-TESTDEBT-AFTER-F957-Q1/30-obrona-claude.md (ten plik).

Poza allowlistą NIE zmieniano: gra/src, gra/data, WERSJE.md, gra-robocza/, rust-port/, plików vite.config.

## TESTY (surowe wyniki w tej rundzie)

- generals-testdebt-static-test.cjs (kandydat + zmiany): `8 pass, 0 fail`, EXIT 0.
- general-quick-follow-action-test.cjs (kandydat): `20` linii PASS, EXIT 0.
- generals-purchase-runtime-test.cjs (kandydat, poziom maksymalny): 11 PASS / 1 FAIL (marsz), EXIT 1.
- generals-purchase-runtime-test.cjs (baza 63eb95cce, poziom maksymalny): 11 PASS / 1 FAIL (ten sam FAIL), EXIT 1.
- generals-purchase-runtime-test.cjs (baza 63eb95cce, poziom domyślny, plik kandydata): 10 PASS / 1 FAIL (ten sam FAIL), EXIT 1.
- generals-purchase-runtime-test.cjs (baza 63eb95cce, fixture Taran): asercja batch `accepted:false` x3, EXIT 1.
- ai-general-war-campaign-live-test.cjs (kandydat, maksimum): 60 pass / 9 fail, EXIT 1.
- ai-general-war-campaign-live-test.cjs (baza 63eb95cce, maksimum): 60 pass / 9 fail, EXIT 1 (te same etykiety).
- ai-general-war-campaign-live-test.cjs (baza 63eb95cce, domyślny): 61 pass / 7 fail, EXIT 1.
- general-quick-follow-action-test.cjs (baza 63eb95cce): AssertionError na złożonej asercji, EXIT 1.
- npm ci --ignore-scripts w gra/ (worktree): EXIT 0. Bundle budowane do katalogów tymczasowych (TMPDIR_RUN_ID).

Zielonych bramek gry (tsc, logic, tech-tree, research, unit-replace, combat, unit-power, iron-commander-stack-wait, generals-limit-invariant) nie uruchamiano ponownie w tej rundzie: zmiany dotykają wyłącznie plików testów; gra/src nietknięte (jak w rundzie 1, gdzie były zielone).

## Baza 63eb95cce — izolacja

Bazę odtworzono przez `git archive 63eb95cce gra` do katalogu tymczasowego (scratchpad), bez zmian w worktree. Dowiązano `node_modules` z worktree.

## Commit

Zacommitowano tylko pliki allowlisty i ten raport (git add <ścieżki>, bez -A). Podpis commitu bez zmian konfiguracji.

RUNDY: 2/5 (ostatni werdykt obrony: BLOCK, runda 1; ta runda: obrona)
BLOKADY: brak blokad technicznych; dwa kandydaty BŁĄD-GRY przekazane orkiestratorowi jako niezdiagnozowane.
NASTĘPNY KROK: Evaluator (runda 2) weryfikuje werdykty tabeli i pomiary bazy; potem Final Control. Decyzja orkiestratora: czy otworzyć tematy diagnozy kandydatów 1 i 2 (zmiany gry → pytania ABC wg zasad, nie zmieniano gry w tym temacie).
DEPLOY/PUSH: NIE WYKONANO
