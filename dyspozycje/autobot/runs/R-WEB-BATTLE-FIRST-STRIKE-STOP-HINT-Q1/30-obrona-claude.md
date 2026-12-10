STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FIRST-STRIKE-STOP-HINT-Q1
GOAL: napis „Cios w następnej turze” przy jednostce zatrzymanej przez regułę pierwszego zbliżenia (Q113=B); bez zmiany wyników bitew. Ta runda obrony: odpowiedź na 4 zarzuty Evaluatora (raport 133f04f5228acb7c4044fdeae8d40a8793542e6e). Kod gry NIE zmieniany w tej rundzie.
ZMIANY/COMMIT: brak zmian w kodzie gry. Baza = kandydat d58f93bb641be6d6c32e2f4140edca48c54464b9 (czubek bazy). Zmieniony tylko ten raport (30-obrona-claude.md). SHA czubka: patrz pole sha.

ODPOWIEDZI NA ZARZUTY:

1. (manual-attack i większość manual-hold: 153 biegi niedokończone w limicie czasu sondy, tylko ZGODNY-PREFIKS) — PRZYJMUJĘ. Dowód: pomiary/compare-identyczne-baza-vs-kandydat.txt (RAZEM IDENTYCZNE 369, ZGODNY-PREFIKS 153, ROZNE 0). Dokończone tylko 16 biegów manual-hold: pomiary/compare-manual-hold-dokonczone-16.txt (IDENTYCZNE 16/16). Wymóg „IDENTYCZNE na ≥20 ziarnach także w trybie ręcznym" NIE jest spełniony dla manual-attack ani dla reszty manual-hold. Pełne dokończenie NIE ZMIERZONO w tej rundzie: każdy bieg ręczny liczy czas rzeczywisty animacji, a 153 biegi to wielogodzinny pomiar, który nie zmieści się w jednym przebiegu roboczym. Sonda ma wznawianie (commit 32257a4fb), więc da się go dokończyć osobnym przebiegiem w tle.

2. (w AUTO czasu rzeczywistego znacznik nigdy się nie pojawia) — ODRZUCAM jako błąd kodu, z dowodem: w AUTO jednostka po dojściu bije w tej samej turze, więc reguła „stop bez ciosu” nie zachodzi. Dowody: (a) battleScene.ts ~l.10576 — `_noteStrikeNextTurn` wraca wcześnie przy `this._autoBatchPlanning` (planowanie na klonach); (b) w replayu AUTO hook nie jest wywoływany (pomiar dbg: round 1, dojście q31→q35 i cios w rundzie 1, blowSeq „a1 d1…”, pomiary/battle-skip-equals-auto-resolve.txt nie dotyczy tego, źródło: 10-operator-claude.md uwaga (a)). To jest zgodne z celem „oznaczenie dokładnie wtedy, gdy zadziałała reguła”. UWAGA DLA ORKIESTRATORA: jeśli właściciel oczekiwał znacznika także w AUTO, to jest decyzja produktowa (inna reguła niż Q113=B), a nie poprawka tego tematu. Pytanie do właściciela wg zasad ABC, nie wdrażam bez niej.

3. (znacznik znika po globalnym zatrzasku _meleeLatched, a nie po własnym ciosie jednostki) — ODRZUCAM z dowodem: dispatch wprost wymaga „znika po pierwszym ciosie/zatrzasku” (00-dispatch.md, GOAL). Kod battleScene.ts ~l.9965–9966: `hintGone = fl.stopHint && (this._meleeLatched || owner.dead/removed/fadingOut)` realizuje tę literę. Zatrzask `_meleeLatched` jest globalny dla bitwy (l.8557, 8568), więc znacznik gaśnie przy pierwszym kontakcie w bitwie. To zgodne ze specyfikacją; ewentualna zmiana na „po własnym ciosie” to zmiana specyfikacji i wymaga decyzji właściciela (uwaga kosmetyczna: przy wielu jednostkach znacznik może zgasnąć przed ich ciosem).

4. (zrzuty po zatrzymaniu i po ciosie to przycięte kadry; napis wisi nad jednostkami, nie dokładnie „przy" nich) — PRZYJMUJĘ jako uwagę prezentacyjną. Dowód: zrzuty/manual-hold-ai-atk-2b-po-zatrzymaniu-kadr.png, zrzuty/manual-hold-ai-atk-3b-po-ciosie-kadr.png, raport JSON zrzuty/raport-manual-hold-ai-atk.json (labelBox: x 919, y 519, w 130, h 14, „Cios w następnej turze”, ownerSide atk). W repo nie ma pełnych kadrów 1920x1080 po zatrzymaniu i po ciosie: skrypt tools/stophint-shot.cjs je zapisuje (linie 69 i 85), ale nie zostały zacommitowane. Ich wygenerowanie wymaga ponownego builda sceny (poza repo), NIE ZMIERZONO w tej rundzie. Pozycja napisu (nad jednostką, nie na niej) jest zgodna z etykietami sceny.

ZMIANY W KODZIE: brak (świadomie, bo wszystkie zarzuty albo wymagają pomiaru, który nie został wykonany, albo są decyzją właściciela, albo są odrzucone z dowodem).

TESTY (z poprzedniej rundy, bez zmian w kodzie w tej rundzie):
- tabela IDENTYCZNE: 522 biegi, IDENTYCZNE 369, ZGODNY-PREFIKS 153, ROZNE 0 (pomiary/compare-identyczne-baza-vs-kandydat.txt).
- 12 testów battle-*: 0|0 (pomiary/battle12-baza.txt, pomiary/battle12-kandydat.txt).
- battle-skip-equals-auto-resolve: 42 ok / 0 fail na bazie i kandydacie.
- Test behawioralny tematu: 28 pass / 0 fail, 9 mutacji czerwonych (commit 3f78b4095).
- Bramki referencyjne i tsc: wg 10-operator-claude.md (logic 213/213, tech-tree 20/0, research ALL GREEN, unit-replace 21/21, combat passed; tsc tylko znany błąd eventViewport.ts:38).
Nie powtarzano pomiarów w tej rundzie.

BLOKADY:
- Zarzut 1: pełne dokończenie 153 biegów ręcznych NIE ZMIERZONO (czas rzeczywisty; wymaga osobnego przebiegu w tle z wznawianiem).
- Zarzut 4: pełne kadry 1920x1080 po zatrzymaniu i po ciosie NIE ZMIERZONO (wymaga builda poza repo).
- Zarzut 2: decyzja właściciela, czy napis ma być także w AUTO (poza zakresem Q113=B).

RUNDY: 4/5 (obrona). Runda 3 (Operator Sonnet) → Evaluator FAIL z 4 zarzutami → obrona: 2 odrzucone z dowodem (2, 3), 2 przyjęte bez poprawki kodu (1 niezmierzone, 4 kosmetyczne).

NASTĘPNY KROK: Orkiestrator decyduje: (a) zlecić osobny przebieg dokończenia manual-attack/manual-hold (IDENTYCZNE, ≥20 ziaren) i pełne kadry; albo (b) przyjąć wynik z zastrzeżeniem NIE ZMIERZONO dla 153 biegów ręcznych. Pytanie do właściciela o zachowanie w AUTO (zarzut 2) wg zasad ABC.
DEPLOY/PUSH: NIE WYKONANO
