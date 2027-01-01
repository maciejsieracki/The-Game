# 12-obrona-r1 — R-CLAUDE-D5-MAPSTATE-CZEKANIE-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MAPSTATE-CZEKANIE-20270101
GOAL: Poz. 237: `main.mapState.test.mjs` — stałe okna wait(40)/wait(20) zastąpione czekaniem na stan (kandydat flake'a z poz. 217). Obrona rundy 1 wobec zarzutów Evaluatora (`11-evaluator-r1.md`).
ZMIANY/COMMIT: brak zmian kodu w tej rundzie. Baza obrony: `b7934c67a5` (gałąź `claude-wip/d5-mpcz`), kod testu: `30e43cbaa4`. Dodany tylko ten raport (`12-obrona-r1.md`), commit w worktree tematu.

ODPOWIEDZI NA ZARZUTY:

1. PRZYJMUJĘ — zarzut stwierdza brak ustaleń wymagających naprawy i brak blokad; notatki 1–4 nie blokują. Przyjmuję ten wniosek, więc w tej rundzie nie zmieniam kodu. Dowody sprawdzone w worktree:
   - Asercje nietknięte: `grep -n "assert\." main.mapState.test.mjs` zgodne z opisem Evaluatora; jedyna nowa asercja to `assert.equal(quiet, 4, 'settle: engine calls still going')` (linia 226), czyli dodana, a nie osłabiona.
   - Pozostałe `wait(`: linia 210 `wait(5)` i linia 222 `wait(10)` wewnątrz pomocników (`settle`/`until`); linia 321 `wait(cut === 'endTurn' ? 20 : quiet * 20)` to okno scenariusza „w drodze” marszu, nie czekanie na stan.
   - Wynik bieżący: `cd src-tauri/frontend-v2 && node --test src/main.mapState.test.mjs` → `# pass 23`, `# fail 0`, `# skipped 1` (skip = pomiar na żądanie, jak w PRZED).
   - `git diff --check 7fc94368a0 HEAD -- src-tauri/frontend-v2/src/main.mapState.test.mjs` → czysto (DIFFCHECK_OK).
   - Bramka języka `node tools/i18n/check-new-code-en.mjs --base 7fc94368a0 --head HEAD` → `new-code-en: 0 hit(s); 0 warning(s); 69 in-scope added line(s) in 1 file(s)`, exit 0.
   - Wynik K1/K2/K3/negatywny z raportów operatora i Evaluatora nie został przeze mnie powtórzony w pełni (poza przebiegiem zwykłym powyżej); opieram się na nich jako na zgłoszonych dowodach.

NOTATKI (nie są zarzutami; przyjęte bez zmian kodu):
  - N1 (baza 7fc94368a0 vs 5ff1184af5): przyjęte; zakres kodu testu identyczny, różni się tylko katalog runu.
  - N2 (trailer Co-Authored-By): w commicie użyty wariant zgodny z regułą atrybucji tej sesji (`Claude Haiku 5.5`), a nie wariant z dispatchu; `Claude-Session` bez zmian. Odnotowane jako świadome odchylenie, nie wada kodu.
  - N3 (spóźnione wywołanie po ok. 40 ms od ostatniego zdarzenia może przejść niezauważone): przyjęte jako znane ograniczenie, nie regresja względem starego okna 40 ms. Nie rozszerzam okna `settle()`, bo to zmieniłoby cel tematu; ewentualne wzmocnienie to osobny temat.
  - N4 (pojedyncza późna mutacja nie zaczerwieniła testu): przyjęte; w raporcie operatora wariant „co trzecie wywołanie” (7 czerwonych) jest wynikiem wiążącym dla K2 negatywnego. Pojedyncze wywołanie trafiało w nieasertowany krok przygotowawczy, więc nie jest to ukryta luka w asercjach, lecz ograniczenie mutacji.

RUNDY: 1/10 (runda obrony 1; brak poprawek kodu; brak FAIL do naprawy)
BLOKADY: brak blokad technicznych. Ograniczenie z N3 pozostaje jako znane (nie blokuje).
NASTĘPNY KROK: Final Control na commicie `b7934c67a5` + commicie raportu obrony; następnie integracja przez orkiestratora (bez merge, PR i pusha w tej rundzie).
DEPLOY/PUSH: NIE WYKONANO
