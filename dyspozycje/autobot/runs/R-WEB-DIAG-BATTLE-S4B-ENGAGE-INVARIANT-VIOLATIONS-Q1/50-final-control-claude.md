# R-WEB-DIAG-BATTLE-S4B-ENGAGE-INVARIANT-VIOLATIONS-Q1 — Final Control r1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w gra/ i testach repo)
TEMAT: R-WEB-DIAG-BATTLE-S4B-ENGAGE-INVARIANT-VIOLATIONS-Q1
GOAL: rozstrzygnąć, czy 3 (po obronie 6) naruszenia niezmiennika „cel nie jest pierwszym wiążącym" w S4b to (a) dozwolone, (b) błąd gry, (c) przedistniejące na bazie.

## Werdykt w języku gry
(b) BŁĄD GRY, nie wyjątek rydwanów. W bitwie automatycznej broniący Wojownik tyrreński (zwykła piechota) zwarty z dwoma rydwanami bije drugiego z nich zamiast pierwszego, z którym się zwarł (USTALENIA Z7 / Q100=A). Wyjątek „uderz i odskocz" (Z10) dotyczy ruchu samego rydwanu i nie daje piechocie prawa zmiany celu. (c) wykluczone dowodem: baza nie ma mechanizmu zwarcia. Dotyczy 6 z 16 walk S4b (ziarna 2, 4, 8, 10, 11, 14).

## Weryfikacja własna FC
- `git merge-base --is-ancestor 1cadf007d d739d1d6d...`: TAK. `git diff --stat 1cadf007d d739d1d6d`: 2 pliki, +175, wyłącznie dyspozycje/autobot/runs/R-WEB-DIAG-BATTLE-S4B-ENGAGE-INVARIANT-VIOLATIONS-Q1/ (10-operator-claude.md, 30-obrona-claude.md). Allowlista zachowana, brak zmian w gra/.
- Baza bez mechanizmu: `git grep -c -E "engagedWith|_engageMelee|_engagedLockStep|_liveEngagers" 1cadf007d -- gra/src` = 0 trafień (potwierdzone samodzielnie).
- Mechanizm w kodzie kandydata (ed46bfefe, gra/src/battle/battleScene.ts, przeczytane samodzielnie): `_resolveAutoBatchAttack` (l. 6223–6243) sprawdza tylko żywotność, wroga i zasięg zamrożonego celu, po czym woła `_doAttack(attacker, target)`; nie konsultuje `engagedWith`. `_engagedLockStep` (l. 9491–9506) bije `adjacent[0]` (Z7), ale jest wywoływany tylko z aktywacji (l. 6451, LOCK_STEP). Fala auto-batch omija więc pierwszeństwo wiążącego. Wniosek Operatora zgodny z kodem.
- Z7 (Q100=A) i Z10 w USTALENIA-WLASCICIELA.md (gałąź claude/sprawdzenie-funkcjonalnosci-ek4ra0): potwierdzone; poprawione cytowanie przez obronę jest właściwe.
- Pomiary S4b (ziarna 1–16, AUTO, maks.) NIE powtarzane przez FC; opieram się na surowym wyjściu zgłoszonym przez Operatora i obronę, a zgłoszony stos jest zgodny z kodem powyżej.
- tsc i 5 bramek referencyjnych: NIE URUCHAMIANO. Kandydat nie zmienia żadnego pliku kodu ani testu (diff tylko .md), więc wynik bramek byłby identyczny jak dla bazy.

## Zarzuty Evaluatora (1–8) i odpowiedzi obrony
1. Ziarna 10, 11, 14 niezbadane: NAPRAWIONE (broniąca piechota, ścieżka auto-batch, tabela w 30-obrona).
2. Brak tabeli: NAPRAWIONE (6 wierszy: ziarno, runda, kto bije, cel, pierwszy wiążący, kolejność, ścieżka).
3. Rundy i odskok: NAPRAWIONE (rundy w tabeli; chariotHops=0 w 6 walkach).
4. Błędne cytowanie Z6/Z7: NAPRAWIONE.
5. Teza „nie zmienia wyniku": WYCOFANA i zmierzona w kopii: zwycięzca bez zmian 16/16, długość walki zmienia się w 4/16 ziaren (2: 15→14, 4: 16→14, 11: 16→15, 14: 17→18). Skutek bilansowy szerzej (zdrowie, kto ginie) NIE ZMIERZONO — jawnie zadeklarowane.
6. Proces (jeden commit na końcu): ODDANE jako uwaga procesowa; nie wpływa na treść wniosku.
7. Dowód braku mechanizmu w bazie: DOSTARCZONY (grep, potwierdzony przez FC).
8. Zakres tylko S4b/ziarna 1–16/maksimum: ODDANE jako zakres; S1–S4a, S3, konnica Z9, inne tereny/trudności, bitwa ręczna NIE ZMIERZONO.

## Uwagi (PASS-WITH-NOTES)
- Poprawka testowana tylko w kopii; zerowe naruszenia po poprawce są częściowo tautologiczne (licznik i poprawka mają ten sam warunek). Niezależny odczyt: rundy i zwycięzca.
- Proponowana poprawka (`_liveEngagers(attacker).find(canStrike) ?? target` przed `_doAttack` w `_resolveAutoBatchAttack`) jest spójna z `_engagedLockStep`; przy wdrożeniu dodać asercję `wrongTarget===0` dla ziaren 2,4,8,10,11,14 oraz pełny zestaw battle-engagement-lock-*.
- Poziom maksymalny: AUTO, prędkość idx 9, trudność ×1,05 symetrycznie, Równina (jedyny zmierzony).
- Sprzeczność bazy w dispatchu (1cadf007d vs 1a571aee1 vs dzisiejszy main) bez wpływu na wynik.

## UWAGI-DLA-ORKIESTRATORA
- Założyć temat naprawczy błędu gry (zgodność z już zapisaną regułą Z7, bez pytania ABC): `_resolveAutoBatchAttack` ma respektować pierwszeństwo wiążącego; kandydat do włączenia w B7/FALĘ bitewną.
- Rydwany wygrywają 16/16 w S4b przeciw 14 Wojownikom — pytanie balansowe, nie o zwarcie; osobny temat dopiero po decyzji.
- Rozszerzyć pomiar naruszeń na S1–S4a, S3 i konnicę Z9 przy okazji tematu naprawczego.

ZMIANY/COMMIT: tylko ten plik raportu (kandydat d739d1d6d029f00d4bf8aacddcb633ef2c4ac9b2 bez zmian)
TESTY: git merge-base/diff --stat/grep bazy/lektura kodu — wykonane; tsc i bramki — NIE URUCHAMIANO (brak zmian kodu); pomiary S4b — nie powtarzane
BLOKADY: brak
RUNDY: 1/5 (FC po obronie)
NASTĘPNY KROK: integracja orkiestratora raportu (docs-only) i założenie tematu naprawczego z uwag
DEPLOY/PUSH: NIE WYKONANO
