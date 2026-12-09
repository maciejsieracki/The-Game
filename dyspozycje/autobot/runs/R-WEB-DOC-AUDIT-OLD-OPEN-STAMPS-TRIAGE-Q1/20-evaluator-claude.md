STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-DOC-AUDIT-OLD-OPEN-STAMPS-TRIAGE-Q1
GOAL: triaż starych stempli STATUS: OTWARTE (sierpień–wrzesień) z werdyktem i dowodem
ZMIANY-COMMIT: oceniany kandydat 1f9470687e32 (baza 7b6d0abd0d0e). Allowlista OK (3 pliki: PYTANIA-OTWARTE.md dopisek na końcu, TRIAGE.md, 10-operator-claude.md); gra/ bez zmian; git diff --check czysty; baza jest przodkiem kandydata.
TESTY: nie dotyczy (dokumentacja). Własna weryfikacja: git log/show na bazie 7b6d0abd0 oraz kod gra/src/render/scene.ts.
BLOKADY: brak
RUNDY: ocena rundy 1/5

ZARZUTY
1. TRIAGE.md, wiersz P-MILET-ATENY-PRACOWNICY-NA-CUDZYM-HEKSIE = G (błąd gry) jest FAŁSZYWY. Dowody: e6ebd8901 ("recon: brak regresji", stempel skorygowany na ZAMKNIĘTE), 7b8034866 (Evaluator PASS-WITH-NOTES reconcile worked tiles po zmianie właściciela), 46f9763e1 (zamknięcie N2 Milet save-load), 47a2e1ff8 (sanityzacja okolicaReczne przy load), c438af753 (FALA 280: "Milet-Ateny reconcile przy zmianie właściciela + load + panel"). Wszystkie na main.
2. P-UMOWA-SUROWCOW-TECH-CHIP-NADAL-WYBIERALNY = G jest FAŁSZYWY. Dowody: 684d646ca + aa096c73d ("Evaluator R2 PASS-WITH-NOTES, temat zamknięty po 2 rundach"), PYTANIA-OTWARTE.md l. 19721 ("TEMAT ZAMKNIĘTY"), e6ebd8901, FALA 276 (35d1d2e1a: UX koszyka handlu). Operator pominął własny wpis zamknięcia w tym samym pliku.
3. P-OKOLICA-DUBLOWANIE-HEKSA-MIEDZY-MIASTAMI = G jest FAŁSZYWY. Dowód: 35d1d2e1a (FALA 276) "dublowanie heksów między miastami domknięte: centrum obcego miasta wykluczone + najbliższe miasto wygrywa sporne pola + panel miasta zgodny z silnikiem"; 9077e9405 sprostowanie; 47a2e1ff8. TRIAGE.md twierdzi "brak commita naprawy".
4. P-PERF-SCENE-STYLEDOVERLAYS-WYCIEK = G jest FAŁSZYWY. Dowód: 0caaec93f (przodek bazy) zmienia gra/src/render/scene.ts (dispose() wywołuje disposeMergedDecor dla styledOverlays, test merge-decor-no-regress 30/30, Evaluator PASS-WITH-NOTES). TRIAGE.md twierdzi "brak commita naprawy; tylko rejestracja 89f85e6b3". Skutek zarzutów 1-4: cała lista kandydatów błędów gry (G) i dopisek w PYTANIA-OTWARTE.md są błędne i skłoniłyby orkiestratora do założenia czterech zbędnych tematów R-WEB-* (priorytet 1 AutoBota).
5. Błędny SHA: P-BARBARZYNCY-USUWANIE-SEMANTYKA-Q1 cytuje 6453fccb5, który nie istnieje (Not a valid object name). Właściwy commit to 6fccb5688. Dowód Z niezweryfikowalny.
6. Niekompletność pokrycia: w tabeli brak m.in. R-AI-PARYTET-AUDYT-GLEBOKI-Q1 (l. 32465, STATUS OTWARTE, 09-06), P-ZNACZNIK-POWER-HUD-CIV-EMBLEM (l. 22065; d2dd4b894 na main), P-PROMOCJA-FRONT-RESET-POSTEPU-Q1 (l. 16119; zamknięty 410825e24), hex tooltip droga_brukowana/irygacja (l. 22837, runda 4), remis szturmu (l. 24268; 51a32fe63, FAIL 04429f1d9, potem FALA 280 "remis szturmu ZAWSZE kończy oblężenie 63/63"), MIASTA-ARMIE-PANEL-LEWY (l. 20947; 811a27751), P-BARBARZYNCY-KRAZENIE (l. 16244). Dispatch wymagał "KAŻDEJ starej pozycji"; raport sam przyznaje, że nie wszystkie sprawdzono.
7. Kryterium "nie zgaduj z nazwy" niedotrzymane: G wyprowadzono z "brak commita w logu" bez grepu po temacie (patrz 1-4); część Z (np. P-PANEL-MIASTO-NIECZYTELNY, P-KONIEC-TURY-ZDARZENIA) opiera się na samej obecności commita o podobnej nazwie, dwie pozycje bitwy tylko na odczycie kodu bez testu.
8. (uwaga) Liczba trafień grep: raport 73, dispatch 87, kandydat po dopisku 74; różnica niewyjaśniona.

PRÓBKA POZYTYWNA: Z-wiersze 0f3c0fb1a, 469f3152e, deccc6b49, eaa2ad3b9, e253e64a6, 9c579ff61, f536b7927, ab8c180de, 189b2b0fe, 7b02eb2dc, 64cfbe315, a2158881f, 6524474d8, 697cb0faa są przodkami bazy i tematycznie zgodne. Błąd leży w czterech G i w SHA z pkt 5.
NASTĘPNY KROK: zwrot do Operatora (runda 2): przeklasyfikować 1-4 na Z z powyższymi dowodami, poprawić SHA, uzupełnić pozycje z pkt 6, poprawić dopisek w PYTANIA-OTWARTE.md. Nie zakładać tematów R-WEB-* z listy G.
DEPLOY-PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: stempli z kandydata nie nakładać; lista G z TRIAGE.md jest nieprawdziwa.
