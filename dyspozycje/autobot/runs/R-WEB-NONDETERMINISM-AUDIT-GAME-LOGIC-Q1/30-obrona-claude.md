# Obrona Operatora r4 — R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1 (Haiku, 2026-12-04)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-NONDETERMINISM-AUDIT-GAME-LOGIC-Q1
GOAL: odpowiedź na 5 zarzutów Evaluatora r4 (raport 20-evaluator, kandydat 2ab797f9e): pomiar zegara 8 s (zarzut 1), tabela #18 (zarzut 2), analiza i test ścieżki wyjątku flusha (zarzut 3), commit (zarzut 4), sprzątanie batchy r3 (zarzut 5).
KANDYDAT: 2ab797f9eabd08c4ea1063efcfa81e2518a66f2f (checkout --detach). Kod gry (gra/src) NIE zmieniony w tej rundzie. Zmiany: gra/tools/nondet-clock-probe.cjs (nowy), gra/tools/seed-world-probe.cjs (nowy, kopia z gałęzi dispatchów, bez zmian), gra/tools/endturn-battle-deadlock-exec-test.cjs (+scenariusz K), dane w runs/.../r4-dane/.
COMMIT: f9f16c7b97d9f2fce318d6f03ba13f897625f09c (narzędzia, test K, tabela #18). Ten plik i dane zegara są w commicie następnym (SHA w polu sha wyniku).

## Odpowiedzi na zarzuty

1. **Zegar 8 s (a) — PRZYJMUJĘ; częściowo wykonane.** Sonda naprawiona (ścieżka: prepareEndTurnGate jak w _live-ready.cjs + przejście tury przez endTurn() hook; klik myszy NIE przesuwał tury 1, mimo canEnd=true — przyczyna NIE ZBADANA). Wyniki: patrz tabela „Zegar" niżej. Kryterium „≥6 przebiegów ≥20 tur" NIE SPEŁNIONE: pełnych przebiegów bez błędu jest mniej niż 6 (przebiegi r2 kończą się resetem tury do 1 po 4 i 9 turze — anomalia, patrz niżej). Werdykt: w 2 ważnych przebiegach (40 tur) zegar nie uruchomił się (0 / 0 / 0); w 4 przebiegach z błędem sondy liczniki też wynoszą 0 (dane pomocnicze). n jest za małe, by ogłosić „NIE” dla zwykłej gry.
2. **Tabela #18 (c) — PRZYJMUJĘ; wykonane w całości.** 2 ziarna × Worker/wątek główny × 3 = 12 przebiegów, komplet hashów (sekcja „Tabela #18"). Mechanizm różnicy NIE ZMIERZONO (wyjaśnienie w sekcji niżej). Uwaga: MODULE_NOT_FOUND w c-main-s42 wynikał z braku seed-world-probe.cjs w worktree; plik dodany do gra/tools.
3. **Ścieżka wyjątku flushDeferredPreBattleSafely (d) i test J3 — PRZYJMUJĘ; wykonane (analiza + test K).** Hipoteza r3 POTWIERDZONA testem (sekcja „Wyjątek flusha").
4. **Brak commita r4 — PRZYJMUJĘ; naprawione.** Commit f9f16c7b9 (narzędzia + K + tabela #18); ten raport i pliki zegara zacommitowane w drugim commicie. Podpis commitów nie był zmieniany (brak --no-gpg-sign).
5. **Batche r3 w tle — PRZYJMUJĘ; zakończone.** Zabito procesy r3: batch-a.sh (28373), batch-c.sh (27904), nondet-clock-probe s1337 r2 (787) i seed-world-probe worker s42. Uruchomienia batchy r3 pochodziły z worktree wf_dd3d5837-ded-1 — NIE usuwano go ani /tmp/nondet-r3 (dane r3 zachowane dla orkiestratora). Wyniki r4 zebrane z nowych przebiegów (katalog r4-dane/). Sprzątanie /tmp tego tematu: do decyzji orkiestratora.

## Tabela #18 (Worker vs wątek główny, Chromium, probe warm ×3, rozmiar Standardowy, Kontynenty, rzeki Dużo)

Hash = md5 kanonicznego JSON stanu świata po założeniu stolicy (miasta i jednostki) — NIE hash heksów mapy. Dane: runs/.../r4-dane/tabela-18/*.json.

| ziarno | tryb | przebieg 1 | przebieg 2 | przebieg 3 | miasta/jednostki |
|---|---|---|---|---|---|
| 123 | Worker | 199a912c74823fd936d1316b8546102c | 199a912c… | 199a912c… | 43/43 |
| 123 | wątek główny | 7f854b504d86af609e944e48d77780a3 | 7f854b50… | 7f854b50… | 43/43 |
| 42 | Worker | 825dd2fb4065f8f7be2540575ace1b02 | 825dd2fb… | 825dd2fb… | 43/43 |
| 42 | wątek główny | d4a98b5a96ad75efc3b5dd1c06f3701f | d4a98b5a… | d4a98b5a… | 42/43 |

Werdykt: **RÓŻNE** — Worker ≠ wątek główny na obu ziarnach; w obrębie trybu 3/3 identyczne (brak zmienności w tych przebiegach, więc SEED1ND nie objawił się przy n=3).
Mechanizm (NIE ZMIERZONO): sprawdzone w kodzie i ODRZUCONE jako przyczyna: generator nie używa Math.random ani Date.now na ścieżce generacji (gen-helpers.ts, generator.ts:869 tylko dla seed=0); flagi riverGen/riverGenPhase trafiają do workera z requestu tak samo jak do fallbacku na wątku głównym (mapGenAsync.ts). Nie zweryfikowano: serializację genOpts przez structured clone oraz stan modułów wątku głównego (probe ustawia FORCE_MAIN przez atrapę Worker, co może zmieniać ścieżkę poza samą generacją). Wniosek: różnica jest realna i powtarzalna, źródło wymaga osobnego tematu.

## Zegar 8 s (sonda nondet-clock-probe.cjs, Trudny, barbarzyńcy Trudny, dyplomacja trudna, kultura trudna, koszty jednostek Wysokie, wzrost ludności Wysoki, mapa Mały — patrz odchylenia)

| przebieg | tury poprawne | clockA | clockB | pendingAuto przy kliknięciu | status (dane: r4-dane/zegar/) |
|---|---|---|---|---|---|
| s4242 r1 | 20 (bez błędu) | 0 | 0 | 0 | OK, ważny |
| s1337 r1 | 20 (bez błędu) | 0 | 0 | 0 | OK, ważny |
| s4242 r2 | 9, potem odczyt tury = 1 | 0 | 0 | 0 | NIEWAŻNY (błąd sondy, patrz niżej) |
| s1337 r2 | 4, potem odczyt tury = 1 | 0 | 0 | 0 | NIEWAŻNY (błąd sondy) |
| s4242 r3 | 15, potem odczyt tury = 1 | 0 | 0 | 0 | NIEWAŻNY (błąd sondy) |
| s1337 r3 | 2, potem odczyt tury = 1 | 0 | 0 | 0 | NIEWAŻNY (błąd sondy); przerwany |

Werdykt: w dwóch ważnych przebiegach (40 tur) zegar A ani B nie uruchomił się; kolejka odłożonych bitew AI nie była niepusta przy żadnym kliknięciu (pendingBeforeClearTurns=0), więc ścieżka A (healStuck, main.ts:44147–44155) nie została osiągnięta. Kryterium n≥6 NIESPEŁNIONE (ważnych przebiegów: 2). Nie wolno z tego wnioskować „NIE” dla zwykłej gry.

Błąd sondy (ustalony po danych, NIE naprawiony w tej rundzie): sonda przyjmuje każdą zmianę odczytu tury za przejście; w czterech przebiegach po długim przejściu (14–17 s zamiast 0,25–0,4 s) odczyt zwraca turę 1 (nextTurn=1), po czym sonda czeka 240 s na zmianę i kończy błędem. Poprawka potrzebna: akceptować tylko nt === turn+1 i czekać na ustabilizowany odczyt. Przyczyna resetu odczytu NIE ZMIERZONA (możliwy stan przejściowy gry w trakcie długiej tury AI).

Odchylenia od dispatchu (jawnie):
- mapa Mały (nie Duży/Standardowy) — parametr nie wchodzi w warunek zegara, ale ogranicza liczbę bitew AI; to może być powodem braku kolejki;
- przejście tury przez endTurn() hook po prepareEndTurnGate (podniesienie skarbca i spichlerza do progów); klik myszy w tym przebiegu nie przesuwał tury 1 — NIE ZBADANO; gateFixes = 1–2 na przebieg;
- anomalia: w r2 po turze 4 (1337) i 9 (4242) odczyt tury wraca do 1 (transitionMs 10 s–16 s, pendingAuto 0), potem klik nie zmienia stanu (CLOCKDUMP: canEnd=false, forecast=null). Przyczyna NIE ZMIERZONO (możliwy ekran końca gry/reset stanu; obciążenie maszyny przez inne procesy też nie wykluczone).

## Wyjątek flusha (d) — analiza i test K

Kod (kandydat 2ab797f9e):
- ui/preBattle.ts:flushDeferredAutoPreBattle — `deferredAutoRequests.shift()` następuje PRZED `showPreBattle(req...)`; jeśli showPreBattle rzuca, element jest już usunięty z kolejki.
- main.ts:43672 flushDeferredPreBattleSafely — catch: hidePreBattle() i log; NIE zwraca informacji, że doszło do wyjątku.
- main.ts:44125 healStuckDeferredPreBattleQueueOnEndTurnAttempt — po flushu sprawdza `isPreBattleOpen()` (false po hide) i `isTechDiscoveryNoticeOpen()` (false), po czym liczy wiek POZOSTAŁEGO elementu kolejki (enqueuedAt stary) i przy >8000 ms czyści kolejkę oraz resetuje aiTurnAwaitingBattle i aiCmdResume.

Wniosek: hipoteza r3 POTWIERDZONA. W tym samym kliku element A ginie (wyjątek), a element B (kolejka, starszy niż 8 s) jest kasowany zegarem, zanim zostanie pokazany. To ścieżka wyjątku: klasa A warunkowa (wymaga wyjątku w showPreBattle, co nie zaobserwowano na żywo). Nie jest źródłem zmienności przebieg-do-przebiegu samo w sobie, bo wyjątek jest deterministyczny dla danego stanu.

Test: gra/tools/endturn-battle-deadlock-exec-test.cjs, scenariusz K (`[K]`): wyjątek przy pierwszym elemencie (getter `atakujacy` rzuca raz), element B kolejkowany, zegar 9 s, klik → oczekiwane `queuedAfter=false, screen=false`. Wynik: `ok [K]`. Test CHARAKTERYZUJE obecny kod (zachowanie podejrzane); po ewentualnej poprawce (np. `return` w healStuck po wyjątku flusha) asercję należy odwrócić.
Wynik exec-testu na kandydacie: **46 pass / 7 fail** (poprzednio 45/7; +K). 7 FAIL to te same przedistniejące: B2, D2 advanceSeat, D3 advanceSeat, D2 triggerPlayerEndTurn, D3 triggerPlayerEndTurn, G5, F-M4.

Ryzyko do decyzji orkiestratora (NIE wdrożone): dodać w healStuck (main.ts:44145) przerwanie zegara po wyjątku flusha. Nie wdrożono, bo ścieżka nie została zaobserwowana na żywo i poprawka zmieniłaby zachowanie gry.

## Bramki (kandydat 2ab797f9e, po zmianach w narzędziach)

- `tsc --noEmit` (gra/): exit 0.
- `endturn-battle-deadlock-exec-test.cjs`: 46 pass / 7 fail (7 przedistniejących).
- Pozostałe bramki z dispatchu (logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power 6/0, ai-test 297/0, save-block-ai-attack-window): NIE uruchomione w tej rundzie — kod gry nie był zmieniony; zachowane wyniki z obrony r3 (ta sama baza kodu gry) — NIE ZMIERZONO ponownie.

## BLOKADY

1. Zegar (a): 2 ważne przebiegi ≥20 tur zamiast ≥6 — kryterium NIESPEŁNIONE; przyczyny: błąd sondy (odczyt tury 1 po długim przejściu, 4 z 6 przebiegów) i obciążenie maszyny (load avg ~13, procesy innych tematów). Sonda do poprawy przed kolejną rundą (zobacz „Błąd sondy").
2. Mechanizm różnicy Worker vs wątek główny (tabela #18) — NIE ZMIERZONO; wymaga osobnego tematu.
3. Klik myszy nie przesuwa tury 1 w sondzie (canEnd=true) — NIE ZBADANO.
4. Anomalia resetu tury do 1 po 4/9 turze w r2 — NIE ZMIERZONO.
5. Poprawka wyjątku flusha — NIE wdrożona (decyzja orkiestratora).
6. 7 przedistniejących FAIL w exec-teście — poza zakresem.

## NASTĘPNY KROK

Evaluator (r5): zweryfikować scenariusz K i commit f9f16c7b9; ocenić, czy zegar można uznać za „nie uruchomił się” przy n=2–4 pełnych przebiegach (kryterium n≥6 niespełnione); decyzja orkiestratora: (a) osobny temat „ZEGAR-LONG” z dłuższymi partiami na mapie Duży i harnessem bez resetu, (b) osobny temat mechanizmu Worker vs main (tabela #18), (c) ewentualna poprawka wyjątku flusha.

RUNDY: 4/5 (obrona r4, Operator Sonnet wg uzasadnienia orkiestratora)
DEPLOY/PUSH: NIE WYKONANO
