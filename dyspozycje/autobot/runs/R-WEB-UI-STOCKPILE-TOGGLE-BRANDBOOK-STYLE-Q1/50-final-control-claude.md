STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-STOCKPILE-TOGGLE-BRANDBOOK-STYLE-Q1
GOAL: kafelek-przełącznik „Korzystaj z zapasów” w stylu brandbooka, zachowanie bez zmian.
ZMIANY/COMMIT: kandydat dfb09c7ba36f76a0ec560ea1361eaa79afce9d6e (baza e3463095e; merge-base --is-ancestor = TAK). Diff vs baza: gra/src/ui/empireDetailPanel.ts (+40/-2, markup + CSS elementu), gra/tools/empire-stockpile-toggle-style-test.cjs (nowy), runs/** (10-operator, 30-obrona, 8 PNG). Zero zmian w gra/src/game, gra/data, WERSJE.md. Allowlista OK.
TESTY (własne przebiegi na dfb09c7ba; gra/node_modules = tymczasowe dowiązanie, usunięte):
- tsc --noEmit: 0 błędów
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0; ai-test 297/0
- empire-stockpile-toggle-style-test: "OK — pass 26, fail 0" bez --shots; "OK — pass 28, fail 0" z --shots
- CZERWONE na bazie (empireDetailPanel.ts z e3463095e): asercje (S) FAIL (7 widocznych w head)
- Mutacja: usunięcie reguły hover WYŁ -> FAIL (S) + 2x FAIL (L) hover WYŁ (ramka rgb(38,46,59) bez zmiany), pass 23 / fail 3 -> test nietautologiczny
- vite build (outDir poza repo): OK, "built in 17.36s", exit 0
- Zrzuty obejrzane (Read): szer606 WŁ, WYŁ, hover; szer380 focus.
OCENA ZARZUTÓW:
1 (hover WYŁ) — NAPRAWIONE: hover WYŁ daje zieloną ramkę #4e9a3f, pilnują (S) i (L), mutacja czerwienieje, zrzut hover potwierdza.
2 (fokus na suwaku) — NAPRAWIONE: szer380-focus pokazuje złoty obrys 2px na kafelku przełącznika.
3 (brak zrzutów z żywej gry) — UWAGA, nie blokada: zrzuty to izolowany render realnego markupu i CSS modułu, nie żywy panel (żywy wymaga buildu/dev w gra/, zakazane dispatchem). Element nie zależy od kontekstu poza kontenerem panelu. Zalecany rzut oka w żywym panelu przy FALI.
4 (hex zakodowane) — ODRZUCONE słusznie: hex jak w sąsiednim .civ-emp-autofeed-btn, złoto przez var(--civ-gold-primary), przerywany obrys WYŁ wymagany w dispatchu.
5 (vite build) — wykonany przez FC: OK.
WYGLĄD: kafelek spójny z przyciskiem Auto-Żywienie (ramka, tło, zaokrąglenie), ikona res-food z brandu, pigułka zielono-złota WŁ, wygaszona przerywana WYŁ; brak systemowego checkboxa. Natywny input zachowany (Space, rola checkbox, data-autofeed-stockpile, title, aria-describedby).
BLOKADY: brak (zrzuty z żywej gry = uwaga powyżej).
UWAGI-DLA-ORKIESTRATORA: przed wdrożeniem obejrzeć w żywym panelu imperium; reguły :has() wymagają współczesnej przeglądarki (Chromium OK).
RUNDY: 2/5
NASTĘPNY KROK: integracja orkiestratora (dfb09c7ba) -> READY_FOR_DEPLOY po zgodzie na FALĘ
DEPLOY/PUSH: NIE WYKONANO
