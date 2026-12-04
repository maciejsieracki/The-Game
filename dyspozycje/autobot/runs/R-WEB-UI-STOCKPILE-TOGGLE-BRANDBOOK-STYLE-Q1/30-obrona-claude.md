STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-STOCKPILE-TOGGLE-BRANDBOOK-STYLE-Q1
GOAL: kafelek-przełącznik „Korzystaj z zapasów” w stylu brandbooka zamiast surowego checkboxa; zachowanie bez zmian (nadal przełącznik, getOwnerAutoRationsStockpile / onOwnerAutoRationsStockpileChange, Space, tooltip `title`, etykieta po polsku).
BAZA: kandydat ff65e7c3d5b15990bf383c28ea92fb2123959780 (e3463095e = origin/main). Dispatch DODATEK wspomina f3379986c (FALA 960); zadanie wskazuje e3463095e — użyto bazy zadania.

ZMIANY/COMMIT: poprawka rundy 2. Pliki: gra/src/ui/empireDetailPanel.ts (+1 linia CSS), gra/tools/empire-stockpile-toggle-style-test.cjs (+asercje), dyspozycje/autobot/runs/R-WEB-UI-STOCKPILE-TOGGLE-BRANDBOOK-STYLE-Q1/30-obrona-claude.md, evidence/szer606-focus.png, evidence/szer380-focus.png (przegenerowane). Zero zmian w gra/src/game, gra/data, WERSJE.md.
  - CSS (zarzut 1): dodana reguła `.civ-emp-stock:has(.civ-emp-stock-input:not(:checked)):hover{border-color:#4e9a3f;background:rgba(78,154,63,0.14);}`. Specyficzność wyższa niż reguła WYŁ (dashed #262e3b), więc hover w WYŁ daje zieloną ramkę jak .civ-emp-autofeed-btn:hover. Obrys WYŁ pozostaje przerywany (wymóg dispatchu „wygaszony obrys”).
  - Test (zarzut 1): L-hover sprawdza teraz OBA stany (WŁ i WYŁ); w WYŁ asercja „ramka = rgb(78, 154, 63)”. Nowa asercja statyczna (S) na regułę hover WYŁ.
  - Zrzuty (zarzut 2): zrzut focus wymusza Tab aż activeElement = input[data-autofeed-stockpile]; nowa asercja (Z) potwierdza fokus na przełączniku w obu szerokościach. Zrzut szer606-focus.png: złoty obrys 2px wokół CAŁEGO kafelka „Korzystaj z zapasów” (przełącznik), suwak Wyżywienie bez obrysu.

ODPOWIEDZI NA ZARZUTY:
 1. [średni] PRZYJĘTE. Poprawka CSS jak wyżej. Dowód: test po poprawce `OK — pass 28, fail 0`, w tym (L) „hover zmienia ramkę kafelka (WYŁ)” i „hover w stanie WYŁ daje zieloną ramkę rgb(78, 154, 63)”. Czerwono: po usunięciu linii CSS (kopia panelu w gra/src/ui/, usunięta po użyciu) test zgłasza FAIL (S) „hover stanu WYŁ … ma wyższą specyficzność”. Uwaga: przy tej mutacji skrypt kończy się po FAIL statycznym, więc asercja live (L) WYŁ nie została uruchomiona w tej mutacji; jej czerwoność jest wnioskowana, nie zmierzona osobno.
 2. [niski] PRZYJĘTE. Zrzuty focus przegenerowane (fokus na przełączniku, potwierdzone asercją (Z) i obejrzane Read na szer606-focus.png). szer380-focus.png przegenerowany tym samym skryptem (asercja (Z) zielona).
 3. [niski] PRZYJĘTE jako OGRANICZENIE, NIE WYKONANE w tej rundzie. Zrzut PRZED i PO z żywej gry (?playtest=mapa&civTest=1) wymaga uruchomienia gry (dev server lub build gra/), a zakaz npm run build/dev w gra/ obowiązuje w tym temacie. Zrzut właściciela PRZED nie jest w gałęzi. Wszystkie zrzuty w evidence/ to render sekcji #emp-stage w izolowanym kontenerze. Decyzja dla orkiestratora/FC: czy wystarczy izolowany render, czy trzeba osobnego przebiegu live poza zakazem buildu.
 4. [niski] ODRZUCAM część dotyczącą tokenów i wyglądu WYŁ, z dowodem:
    - Kolory #2b3543 (ramka), #171e2a (tło), #4e9a3f (hover) są takie same jak w sąsiednim .civ-emp-autofeed-btn (gra/src/ui/empireDetailPanel.ts ~:465–468); dispatch wymagał spójności z tym przyciskiem. Zapis hex jest zgodny z lokalnym wzorcem pliku.
    - Przerywany obrys WYŁ jest wprost wymagany w dispatchu: „stan WYŁ: wygaszony obrys”.
    - Złoto już idzie przez var(--civ-gold-primary,#e8d88a) (tokeny brandu, gra/src/ui/brandTokenVars.ts:15).
    - Nie zmieniano (zakres: zmiana minimalna, bez przepisywania całego bloku .civ-emp-*).
 5. [informacyjny] Czerwono na bazie zrobione przez Evaluatora (6 FAIL) — nie powtarzane. vite build NIE WYKONANY (zakaz w gra/) — do FC.

TESTY (surowe wyjście, kandydat rundy 2):
- node gra/tools/empire-stockpile-toggle-style-test.cjs --shots <evidence>: "OK — pass 28, fail 0" (S 8/8 wraz z nową asercją hover WYŁ; L w tym hover WŁ/WYŁ i Tab-fokus; (Z) 2/2; (M) mutacja bez CSS pigułki wykryta; brak błędów JS).
- Mutacja hover (usunięcie linii CSS): FAIL (S) hover stanu WYŁ.
- npx tsc --noEmit: exit 0.
- autowyzywienie-stan-przycisku-test: OK pass 93, fail 0.
- empire-autofeed-btn-label-real-render-test: OK pass 25, fail 0.
- NIE URUCHOMIONE w tej rundzie: logic-test, tech-tree, research, unit-replace, combat, unit-power, ai-test (bez zmian logiki gry; odtworzone przez Evaluatora zielone); vite build (zakaz w gra/ → FC).

BLOKADY: zarzut 3 (brak żywych zrzutów PRZED/PO) nie usunięty w tej rundzie (patrz wyżej); vite build → FC.
Środowisko: gra/node_modules w tym worktree to dowiązanie symboliczne do node_modules z innego worktree (brak własnego npm ci); dowiązanie usunięte po testach, nie jest w repo (gitignored).

RUNDY: 2/5 (obrona runda 2 po ocenie Evaluatora r1).
NASTĘPNY KROK: Evaluator r2 (Sonnet): hover WYŁ i zrzuty focus; potem Final Control (vite build poza repo, oglądanie zrzutów, decyzja o zarzucie 3).
UWAGI-DLA-ORKIESTRATORA: nie tworzono sesji ani zadań. Zarzut 3 wymaga decyzji, czy izolowany render wystarcza.
DEPLOY/PUSH: NIE WYKONANO
