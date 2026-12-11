# R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1 — Operator, runda 3/5 (Claude, Haiku 5.5)

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1
GOAL: jezioro śródlądowe = słodka woda, bez portu, statków, łodzi rybackich i rajdów morskich (Q131=C); r3: test hash-identity po odświeżeniu, testy zachowania (statek/łodzie/AI), bramki.
BAZA: 38284195921c225a7a9402ae170400a5d12b3105 (commit 382841959, `git diff 18e2b04b7 HEAD --stat` = 4 pliki: barbarians.ts, main.ts, map-gen-hash-identity-test.cjs, map-lakes-no-ships-test.cjs). Worktree czysty przed startem.

## ZMIANY-COMMIT
- Brak zmian w kodzie gry w tej rundzie (świadomie: kod z r2 zostaje, bo nie zidentyfikowano błędu w tym kroku poza czerwonym testem opisanym niżej).
- Dodany raport i tabela: runs/R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1/hash-identity-diff.md, ten plik.

## TESTY
Komendy: `node tools/<test>.cjs` w gra/, `npx tsc --noEmit`, `npx vite build --outDir /home/user/vb-lakes5-dist` (poza repo i /tmp).

| Bramka | Wynik |
|---|---|
| tsc --noEmit | 0 błędów (exit 0) |
| map-lakes-no-ships-test | 36 pass / 0 fail (zgodnie z oczekiwaniem) |
| map-gen-hash-identity-test | 20 OK / 0 FAIL (wszystkie skróty zgodne z REF; log /home/user/vb-lakes5-logs/hash.log) |
| logic-test | exit 0 (PASS) |
| tech-tree-test | 20/0 |
| research-test | 33/0 |
| unit-replace-test | 21/21 |
| combat-test | 6/6 |
| map-lakes-end-test | 25/0 |
| freshwater-access-test | 37/0 |
| river-sea-buffer-test | 9/0 |
| fishing-boats-666-test | 26/0 |
| trade-sea-bonus-requires-port-test | 30/0 |
| barbarians-test | 213/0 |
| world-density-test | 30 pass / 1 FAIL: „rzeki sum (≥5%) low=1492 med=1740 high=1757” — TA SAMA czerwień na bazie 1a571aee1 (30/1, ten sam FAIL) → przedistniejąca, nie skutek jezior |
| vite build (poza repo) | OK (exit 0) |
| naval-water-access-gate-test | **39 pass / 1 FAIL** — CZERWONY; na bazie 1a571aee1: 40/0 |
| water-access-port-vs-mill-test | **FAILED=1** — CZERWONY; na bazie 1a571aee1: ALL PASS |

### Dwa czerwone testy — regresja z r2 (NIE naprawione, poza allowlistą)
Oba testy są testami tekstowymi (pin treści) funkcji `cityHasCoastOrRiverAccess` w src/main.ts. Obrona r2 przeniosła formułę do `barbarians.ts` (`cityPortWaterAccess = isCoastalCity || hasRiverWaterAccess`), a main.ts deleguje (main.ts:6410–6413). Asercja wymagająca dosłownego ciała `return isCoastalCity(map, city) || hasRiverWaterAccess(...)` w main.ts przestaje pasować:
- tools/water-access-port-vs-mill-test.cjs:74 (regex na mainTxt),
- tools/naval-water-access-gate-test.cjs:366 (regex `function cityHasCoastOrRiverAccess ... return isCoastalCity(...) || hasRiverWaterAccess(...)`).
Zachowanie (nie tekst) jest pinowane przez map-lakes-no-ships-test sekcje (F), (I) i (O). Naprawa wymaga zmiany tych dwóch testów (wskazanie cityPortWaterAccess w barbarians.ts + delegacja w main.ts). Nie wykonano: oba pliki są poza ALLOWLISTĄ r3 („gra/tools/map-lakes-no-ships-test.cjs + wzorce hash-identity”). Nie osłabiano asercji. **Proponowana decyzja orkiestratora: rozszerzyć allowlistę o te dwa pliki w r4 (poprawka pinu na delegację, nie osłabienie).**

## POMIAR HASH-IDENTITY (krok 2)
- 20/20 skrótów zgodne z REF_HASHES w kandydacie 38284195.
- Heks-po-heksie baza 1a571aee1 vs kandydat (tabela w hash-identity-diff.md): dla każdej konfiguracji z jeziorami wszystkie zmienione heksy zmieniły terenBazowy NA 'morze' (zero zmian w inną stronę), zero innych różnic poza terenem. 3 konfiguracje bez zmian (kontynenty Maly rzN, ziemia Maly rzN, ziemia Maly rzD).
- Uwaga metodologiczna: liczba jezior w tabeli to spójne składowe zmienionych heksów (przybliżenie), nie raport lakes-end. Konfiguracja pangea-Maly-rzNormalnie-s42-wdHigh pominięta w tabeli (przebieg klasyfikatora z błędem wielkości liter) — jej kierunek zmian NIE ZWERYFIKOWANY, skrót zgodny.
- Ponadto konfiguracje z worldDetail (wdLow/wdHigh) tylko w części wierszy (wdLow kontynenty zweryfikowany).

## BRAKUJĄCE TESTY ZACHOWANIA (krok 3) — NIE ZROBIONE w tej rundzie
- (a) statek/galera i miasto nad jeziorem: w map-lakes-no-ships-test sekcje (J), (K), (O) pokrywają zaokrętowanie, ścieżkę ruchu i „galera nie może się zaokrętować”. Brak osobnego testu „budowa jednostki Naval w mieście nad jeziorem jest zablokowana” — bramka jest w main.ts:5091 i 5254 (`Typ === 'Naval' && !cityHasCoastOrRiverAccess(city)`), wywołuje cityPortWaterAccess; zachowanie nieprzetestowane wprost.
- (b) auto-łodzie: auto-improvements.ts:802 i :950 sprawdzają tylko `TerenBazowy.Morze || PlytkieMorze` (bez filtra jeziora); nie ma wywołania isOpenSeaHex/getLakeHexSet w tym pliku (grep). Kwalifikator budowy łodzi rybackich (sekcja G testu) jest sprawdzony, ale NIE wiem, czy auto-improvements go używa — NIE ZMIERZONO. To jest luka względem inwentaryzacji r2 („auto-improvements.ts gate wody — auto-łodzie tylko na morzu otwartym”); nie zamknięta.
- (c) AI osadnictwa/jednostek morskich (ai*.ts, units/setup.ts): grep po isOpenSeaHex/getLakeHexSet w tych plikach daje 0 trafień → brak zmiany i brak testu. NIE ZMIERZONO; wymaga decyzji, czy to w zakresie tematu.
- Stan trade-routes.ts: jest filtr jeziora (seaPassableFor, trade-routes.ts ~l. 210) — zgodne z r2.

## RUNDY
3/5 (rundy 1–2 wcześniej). Dalsze rundy wymagają decyzji orkiestratora o allowliście (dwa piny) i zakresie (b)/(c).

## DECYZJE/PYTANIA
- Nie zadawano pytań właścicielowi (Operator nie pyta; decyzje inżynierskie: rozszerzenie allowlisty na piny, wpisanie (b)/(c) do zakresu r4).
- Wątpliwość zakresu: czy AI (c) jest „miejscem, które traktuje jezioro jak morze” w sensie Q131=C — wnioskuję tak z dispatchu; to nie jest pytanie o grę, tylko zakres roboty.

## BLOKADY
1. Dwa czerwone testy pinów (regresja r2) poza allowlistą.
2. Brak testów zachowania (a)-wprost, (b), (c) w tej rundzie.
3. world-density-test czerwony — przedistniejący (identyczny na bazie).

## NASTĘPNY KROK
Orkiestrator: (i) rozszerzyć allowlistę r4 o tools/naval-water-access-gate-test.cjs i tools/water-access-port-vs-mill-test.cjs (zmiana pinu na delegację do cityPortWaterAccess, bez osłabiania); (ii) zlecić (b) auto-improvements (sprawdzić, czy kwalifikator łodzi jest używany, i dodać gate jeziora) oraz (c) przegląd ai*.ts z decyzją, czy w zakresie; (iii) FC r4 po zielonych dwóch pinach.

DEPLOY/PUSH: NIE WYKONANO
