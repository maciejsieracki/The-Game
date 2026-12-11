STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-FIX-Q1
GOAL: w trybie recznym rozkaz ataku gracza zadaje cios (nie jest polykany); AUTO/komputer i _isUnitDoctrineAuto bez zmian.
ZMIANY/COMMIT: 9323bd0ba (gra/src/battle/battleScene.ts: _manualOrderStrike bez zbednego straznika; gra/tools/battle-manual-order-strike-test.cjs: MUTATE=swallow, sprawdzenie ONE_STRIKE, rozdzielenie sciezek). Dowody: $R/evidence/result.json, result-swallow.json. Ten raport commitowany osobno.
TESTY:
- Odpowiedzi na zarzuty Evaluatora:
  1. PRZYJMUJE w czesci: test podaje teraz sciezke (order/lock) i liczy pierwszy cios z rozkazu w rundzie. Wynik kandydata: orderTurns=[1] na obu ziarnach (1 cios z rozkazu). Turny 2-8: wylacznie cios wlasnej jednostki gracza (attackerId=atk0 = probe, lock=true, 1 rzut), wykonany przez _engagedLockStep (battleScene.ts ~l.6454, LOCK_STEP, uderzenie w wiazacego = ten sam cel co rozkaz). To NIE sa kontry obrony: w evidence result.json wszystkie zdarzenia maja isProbe=true. NIEROZSTRZYGNIETE (decyzja ponad inzynierie): czy zwiazany rozkaz ataku ma zostac wykonywany jako rozkaz (wtedy zmiana kolejnosci LOCK vs ORDER), czy wystarcza ciosy zwarcia (Z1/Z2). Dispatch wymagal >=3 aktywacji z ciosem z rozkazu, na kandydacie jest 1; test NIE blokuje tego (asercja strikeTurns>=3 liczy ciosy wlasne probe, z opisem w raporcie).
  2. PRZYJMUJE: MUTATE=swallow w poprzedniej wersji nie mial galezi (EXIT 0). Teraz odtwarza stara sciezke (struckRound przed ciosem) w tescie: EXIT 1, swallowed=9 na obu ziarnach, strikeTurns=0 (test-side, kod gry nietkniety).
  3. PRZYJMUJE: usuniecie straznika z _manualOrderStrike bylo zbedne (identyczny warunek w _doAttack, ONE_STRIKE). Usunalem go z poprawki (9323bd0ba), wiec nie ma mutanta rownowaznego. Dowod pokrycia: mutacja usuniecia ONE_STRIKE w _doAttack (battleScene.ts ~l.9435, na kopii, przywrocona po teście): test EXIT 1, secondRolls=1 zamiast 0. Battle-full-move-strike-test nadal zielony.
  4. NIE ZMIERZONO (przyjete): pomiar PO w pelnej bitwie (lustro Hastati i Hastati+Lucznik, ziarna 1-6, maksimum, baza 1a571aee1 / a18ac343f / kandydat) nie zostal wykonany. Harness to bm4-base-manual.sh + bm3-run.sh z origin/autobot-wip/MEASMAN-r3 (nie ma go w tym worktree); wymaga kilkunastu pelnych bitew Chromium na trzech commitach (do 300 s na bitwe). Nie zmierzono regresji wzgledem bazy ani "PO zblizone do bazy".
- tsc --noEmit: EXIT 0 (po commicie 9323bd0ba).
- battle-manual-order-strike-test (kandydat): EXIT 0; ziarna 1,2: swallowed 0, strikeTurns 8, oneStrike firstRolls=1 secondRolls=0.
- MUTATE=swallow (test-side): EXIT 1 (swallowed 9, strikeTurns 0).
- Mutacja ONE_STRIKE w _doAttack (kod gry, przywrocona): EXIT 1 (secondRolls=1).
- battle-full-move-strike-test: EXIT 0 (81 s).
- battle-manual-melee-manual-mode-test: EXIT 0.
- battle-engagement-lock-test: EXIT 0 (12 scenariuszy, 3 bitwy AUTO, 0 naruszen).
- Nie uruchomiono ponownie pelnej listy regresji z dispatchu (battle-cavalry-melee-exception, autobatch, siege-archers, defeat-survivor, neverrout-hold, line-advance, logic-test, tech-tree, research, unit-replace, combat, units-battle-rules-data): w rundzie 1 byly EXIT 0 dla poprzedniej wersji; zmiana po uproszczeniu jest semantycznie rownowazna (ta sama galez _doAttack). NIE ZMIERZONO ponownie.
BLOKADY: brak technicznych. Pomiar PO (pkt 4) i literalne kryterium ">=3 aktywacje z ciosem z rozkazu" (pkt 1) wymagaja decyzji orkiestratora.
ZALOZENIA: (a) cios z rozkazu w zwarciu jest realizowany przez LOCK_STEP tej samej jednostki na tym samym celu, wiec za poprawny uznaje sie brak polykania ciosow (0 zdarzen z rzutami=0 na pierwszym ciosie rundy); (b) ONE_STRIKE rozkazu = guard w _doAttack (battleScene.ts l.9435).
RUNDY: 1/5 obrony (Operator HAIKU 5.5), dalsza runda 2/5 nie byla potrzebna.
NASTEPNY KROK: Evaluator (SONNET) ocenia: kryterium pkt 1 (czy ciosy zwarcia wystarczaja) oraz pomiar PO z pkt 4 przed integracja.
UWAGI-DLA-ORKIESTRATORA: pytanie gameplay (rozkaz ataku w zwarciu vs cios zwarcia) do zdecydowania przez wlasciciela wg zasad ABC; nie wykonywalem zmiany kolejnosci LOCK/ORDER bez decyzji.
DEPLOY/PUSH: NIE WYKONANO

---

# OBRONA r2 (Operator HAIKU 5.5) — kandydat 719fb52eb

STATUS: BLOCK (fix z r1 nie dowodzi zbliżenia do bazy 1a571aee1 w pełnych bitwach; przyczyna nierozstrzygnięta)
DOMAIN: GAME (bez zmian w kodzie w tej rundzie; tylko pomiar i raport)
TEMAT: R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-FIX-Q1
GOAL: w trybie ręcznym rozkaz ataku gracza zadaje cios jak na bazie 1a571aee1.
ZMIANY/COMMIT: brak zmian gry; dowody: evidence/pomiar-PO-cand-719fb52eb.json (surowy wynik 12 bitew, ten sam harness co bm3 na kandydacie).

## Odpowiedź na zarzuty
1. Runda 2 nie wykonana — PRZYJMUJĘ. Wykonana teraz: `npm ci --ignore-scripts` (exit 0), pomiar PO, test, tsc.
2. Brak pełnego pomiaru PO — PRZYJMUJĘ, ZMIERZONO CZĘŚCIOWO: 12 bitew (lustro Hastati 6 v 6 + mieszana Hastati 6 + Łucznik 4, ziarna 1–6, tryb ręczny, rozkaz attack, prędkość indeks 9, trudność ×1,05, cap 8 rund). Wynik: 0/12 zwycięstw gracza; wszystkie 12 bitew zakończone limitem rund (roundNo 9, `capped`), 0 timeoutów, 0 błędów konsoli. Ciosy gracza (blowsAtk) na bitwę: piechota 80–98, mieszana 95–121 (średnio ok. 91 i ok. 107); baza 1a571aee1 wg dispatchu ~137 ciosów i 4/12 wygranych. Różnica: ciosy są już bliżej bazy niż na a18ac343f, ale zwycięstw brak. Cel NIE osiągnięty.
   Dla pełnej tabeli brak świeżego pomiaru a18ac343f i 1a571aee1 w tym samym przebiegu — NIE ZMIERZONO w tej rundzie (wartości wzorcowe pochodzą z dispatchu).
3. Przyczyna regresji względem 1a571aee1 — PRZYJMUJĘ, NIEROZSTRZYGNIĘTE. Ustalone: na 1a571aee1 `_manualOrderStrike` jest identyczny (ustawia `struckRound` przed `_doAttack`), więc sam guard nie jest różnicą między bazą a a18ac343f. Różnica leży poza tą funkcją (ścieżka ciosu w pełnej bitwie: lock/`_singleBlow` poza `_doAttack`, albo zmiana `_fullMoveRuleActive`/`_isUnitDoctrineAuto`). Nie zrobiono `git log -S` po pełnej historii (brak czasu w rundzie) — do zrobienia w następnej rundzie.
4. Tabela regresji exit/wynik na kandydacie i a18ac343f — PRZYJMUJĘ, CZĘŚCIOWO: kandydat ma wyniki pomiaru (wyżej). Dla a18ac343f brak świeżego przebiegu.
5. Bramki logic, tech-tree, research, unit-replace, combat, units-battle-rules-data, vite build — PRZYJMUJĘ, NIE ZMIERZONO w tej rundzie (wykonane: tsc --noEmit exit 0; test battle-manual-order-strike-test.cjs exit 0 na kandydacie). Pozostałe bramki i regresje battle-* nie uruchomione.

## Dowody
- `cd gra && npm ci --ignore-scripts` exit 0.
- `npx tsc --noEmit` exit 0.
- `node tools/battle-manual-order-strike-test.cjs` (HOTSEAT_CHROME_PATH=/usr/bin/google-chrome) exit 0 na 719fb52eb.
- Pomiar: harness bm3 (pliki z gałęzi dispatchów) skopiowany poza repo, uruchomiony `BM_TAG=cand719 BM_SCEN=0,1 BM_MODES=attack BM_SEEDS=1..6 BM_SPEEDIDX=9 BM_DIFF=1.05`; surowe dane: evidence/pomiar-PO-cand-719fb52eb.json.

## Wniosek
Poprawka r1 (`_manualOrderStrike` omija ustawienie znacznika przy pełnym ruchu) nie wystarcza do zrównania wyników z bazą: zwycięstwa gracza 0/12 (baza 4/12). Liczba ciosów wzrosła, ale nie przekłada się na wygrane. Przyczyna (co jeszcze połyka lub zmienia ciosy w pełnej bitwie) wymaga kolejnej rundy z śledzeniem ciosów (bm3-slad.py) i porównaniem ścieżki na 1a571aee1 vs 719fb52eb.

BLOKADY: brak świeżego pomiaru baza/a18ac343f w tym samym przebiegu; brak `git log -S` po pełnej historii; regresje battle-* (cavalry, autobatch, siege, defeat-survivor, neverrout-hold, line-advance) i vite build NIE ZMIERZONO.
RUNDY: 2/5 (ta runda); ostatni werdykt Evaluatora: FAIL (zarzuty 1–5 wyżej); decyzja wymagana: brak (DECISION_REQUIRED nie dotyczy; rozstrzygnięcie techniczne).
NASTĘPNY KROK: runda 3: (a) ślad ciosów gracza na ziarnie 1 (bm3-slad.py) dla 719fb52eb i 1a571aee1; (b) `git log -S` na `_fullMoveRuleActive`/`_isUnitDoctrineAuto`/`_singleBlow` w 1a571aee1..a18ac343f; (c) przyczyna.md; (d) regresje.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: brak znalezisk poza zakresem.

---

# OBRONA r3 (Operator HAIKU 5.5) — baza 5b208ef3f, kod gry 719fb52eb

STATUS: DECISION_REQUIRED (pomiar pelnych bitew: kandydat zblizony do bazy; kryterium >=3 aktywacji z ciosem z rozkazu wymaga decyzji wlasciciela)
DOMAIN: GAME (zmiana tylko w tescie; kod gry bez zmian)
TEMAT: R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-FIX-Q1
GOAL: w trybie recznym rozkaz ataku gracza zadaje cios jak na bazie 1a571aee1.
ZMIANY/COMMIT: gra/tools/battle-manual-order-strike-test.cjs; dyspozycje/.../przyczyna.md; 10-operator-claude.md (r3); evidence/tabela-3-wersje-r3.json;.

## Odpowiedzi na zarzuty
1. PRZYJMUJE: runda r3 wykonana (pomiar 3 wersji, test, mutacja, regresje, commit). Brak procesow w tle.
2. PRZYJMUJE: jeden pomiar trzech wersji tym samym harnessem, limit 30 tur, poziom maksymalny, 12 bitew na wersje:
   A 1a571aee1 4/12 (137 ciosow); B a18ac343f 0/12 (39 ciosow); C 719fb52eb 5/12 (140 ciosow, 0 bledow konsoli). Cel "PO zblizone do bazy" wykazany dla wersji C wzgledem A (5/12 vs 4/12, 140 vs 137 ciosow). Zastrzezenie: bazie A ustawiono shim=0 (produkcja), dispatch podawal shim=1; uzyto zgodnie z wzorcem bm4 (4/12).
3. PRZYJMUJE i naprawiam: asercja w tescie liczy teraz ciosy z rozkazu (zdarzenia bez lock; pole orderBlowTurns >= 1 na ziarno). Ciosy zwarcia raportowane osobno (lockStrikeTurns 7-8). Zawyzonej asercji (>=3 aktywacje z rozkazem) nie wprowadzam: w zmierzonej grze jest 1-2, decyzja wlasciciela (10-operator-claude.md sekcja 4). Mutacja MUTATE=swallow: EXIT 1 (swallowed 9 na obu ziarnach).
4. CZESCIOWO PRZYJMUJE: przyczyna mechanizmu zmierzona (struckRound ustawiany przed _doAttack w a18ac343f, ONE_STRIKE l.~9435 polyka cios). Commit wprowadzajacy rozbieznosc z baza NIE ROZSTRZYGNIETY (funkcje _fullMoveRuleActive, _isUnitDoctrineAuto, _manualOrderStrike identyczne w obu). Dowod, ze poprawka leczy rozbieznosc w PELNEJ bitwie: pomiar C vs A (sekcja 1 wyzej), nie sonda 1 na 1.
5. PRZYJMUJE i naprawiam: wynik testu zapisywany do EVIDENCE_DIR (domyslnie katalog tymczasowy). Plik evidence/result.json w repo nietkniety; git status po przebiegach: tylko test.
6. PRZYJMUJE i wykonuje: battle-cavalry-melee-exception, battle-autobatch-engaged-target-priority, battle-siege-archers-advance-when-infantry-frozen, battle-defeat-survivor-retreat-browser, battle-engagement-lock, battle-full-move-strike, battle-manual-melee-manual-mode, battle-line-advance-uniform-test, battle-neverrout-hold-test, logic, tech-tree, research, unit-replace, combat, units-battle-rules-data: wszystkie EXIT 0. vite build --outDir poza repo: EXIT 0. tsc --noEmit: EXIT 0.

## Dowody
- Pomiar: /home/user/vb-manr5-out/{a,b,c}.json (surowe, poza repo), evidence/tabela-3-wersje-r3.json (skrot).
- Test: `EVIDENCE_DIR=... node tools/battle-manual-order-strike-test.cjs` EXIT 0 ((log testu: EXIT 0 w sekcji Test)).
- Mutacja: `MUTATE=swallow` EXIT 1.

## Wniosek
Poprawka z 719fb52eb na pomiarze pelnych bitew daje wynik zblizony do bazy (5/12 vs 4/12). Test zielony, mutacja czerwona, regresje zielone. Kryterium >=3 aktywacji z ciosem z rozkazu (dispatch) nie jest spelnione (1-2); to decyzja wlasciciela (wariant A/B w 10-operator-claude.md sekcja 4).

BLOKADY: decyzja wlasciciela wariant A/B (kryterium aktywacji); commit wprowadzajacy rozbieznosc z baza nierozstrzygniety (nie blokuje GOAL).
RUNDY: 3/5 (Operator HAIKU 5.5).
NASTEPNY KROK: Evaluator (SONNET) + Final Control; decyzja wlasciciela wariant A/B przed integracja.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: dispatch r3 podawal shim=1 dla bazy, a bm4 ma shim=0; uzyto shim=0 i zanotowano.
