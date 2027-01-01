# 11-evaluator-r1 — R-CLAUDE-D5-MAPSTATE-CZEKANIE-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MAPSTATE-CZEKANIE-20270101
GOAL: Poz. 237: `main.mapState.test.mjs` — stałe okna wait(40)/wait(20) zastąpione czekaniem na stan (kandydat flake'a z poz. 217). Ocena samodzielna, w świeżym worktree na commicie `b7934c67a5`.
ZMIANY/COMMIT: ocenia commit `b7934c67a5` (gałąź `claude-wip/d5-mpcz`). Zakres względem `7fc94368a0`: `src-tauri/frontend-v2/src/main.mapState.test.mjs` (+69/−40 w kodzie, commit `30e43cbaa4`), katalog runu (`00-dispatch.md`, `10-operator-r1.md`). Allowlista zachowana. `gra/`: brak zmian. `src/main.ts`: brak zmian. Evaluator nie commitował i nie zmieniał kodu.
TESTY:
  - Świeży worktree `--detach b7934c67a5`, `npm ci` w `src-tauri/frontend-v2` (60 pakietów), worktree usunięty na końcu.
  - `git diff --check 7fc94368a0 HEAD`: czysto.
  - Bramka języka `tools/i18n/check-new-code-en.mjs --base 7fc94368a0 --head HEAD`: 0 trafień, 69 linii w zakresie, 1 plik, mode=error.
  - Zakres diffu: przeczytany cały diff testu. Zmiany dotyczą wyłącznie liczników `pending`/`started`, `settle()`, `holdFor()`, `untilHeld()` oraz zamiany `wait(20/30/40)` na `settle()`/`untilHeld()`. Asercje nie zostały osłabione (brak zmian w `assert.*`, poza dodaniem `settle: engine calls still going`). Pozostałe `wait(` (linie 210, 222 — wewnątrz pomocników `until`/`settle`; linia 321 — okno „w drodze” marszu, scenariusz) zgodne z opisem operatora.
  - K1 (odtworzenie czerwieni, kopia oryginału z 7fc94368a0, opóźnienie 60 ms na każdym `invoke` testu): 23 z 23 fail. Operator podał 22/23 (opóźniał tylko odpowiedzi engine/render); różnica wynika z zakresu opóźnienia, czerwień potwierdzona.
  - K2 (poprawiona wersja, opóźnienie 200 ms na każdym `invoke`): 23 pass / 0 fail.
  - K2 negatywne (kopia poprawionej wersji; co trzecie wywołanie `engine_command` po generacji > 1 dostaje późne, 30 ms po odpowiedzi, dodatkowe wywołanie `rust.calls.push('late')`, liczone w `started`): 16 pass / 7 fail. Asercje „nic nie zostało wywołane” / listy wywołań są czułe na spóźnione wywołanie.
  - K3 (20 kolejnych przebiegów pliku): 20/20 × zielone (23 pass / 0 fail, skip 1 = pomiar na żądanie).
  - K3 pod obciążeniem (4 równoległe przebiegi): 4/4 × 23 pass / 0 fail.
  - Czas pojedynczego przebiegu: ok. 17 s real, 8.8 s user (w warunkach współbieżnych innych tematów; porównanie z PRZED w raporcie operatora: 15.0 s real, 9.8 s user).
  - Cargo: nieużywane (test czysto JS). Nie tworzono `CARGO_TARGET_DIR`.
BLOKADY: brak blokad technicznych.
NOTATKI (nie są wadami w zakresie tematu, bez poprawki wymaganej):
  1. Dispatch podaje BAZĘ `7fc94368a0`, a operator liczył zmianę od `5ff1184af5` (commit dispatchu gałęzi). Oba punkty dają ten sam zakres kodu testu; diff od `7fc94368a0` zawiera dodatkowo tylko pliki katalogu runu.
  2. Trailer commitu: dispatch prosił o `Co-Authored-By: Claude <noreply@anthropic.com>`, operator użył `Claude Haiku 5.5` zgodnie z regułą atrybucji sesji. Zgodne z aktualną regułą, nie wada.
  3. Ograniczenie wykrywania spóźnionego wywołania (zgłoszone przez operatora, potwierdzam jako ograniczenie): `settle()` czeka ok. 4 × 10 ms ciszy; wywołanie startujące dłużej niż ok. 40 ms po ostatnim zdarzeniu może przejść niezauważone, tak jak w starym oknie 40 ms. Nie jest to regresja. Kryterium K2 („nadal czułe na spóźnione wywołanie”) jest spełnione w zakresie zmierzonym mutacją (7 czerwonych).
  4. Mutacja „pojedyncze późne wywołanie” z raportu operatora nie zaczerwieniła niczego; ewaluator nie powtarzał tej próby, użył wariantu „co trzecie”.
RUNDY: 1/10 (ocena rundy 1; brak FAIL).
NASTĘPNY KROK: Final Control na commicie `b7934c67a5` (zakres: allowlista, K1–K3, notatki 1–4). Integracja do `claude-wip/d5-mpcz` po FC; bez merge, PR i pusha w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO
