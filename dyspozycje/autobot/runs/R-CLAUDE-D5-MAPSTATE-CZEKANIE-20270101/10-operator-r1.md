# 10-operator-r1 — R-CLAUDE-D5-MAPSTATE-CZEKANIE-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MAPSTATE-CZEKANIE-20270101
GOAL: Poz. 237: `main.mapState.test.mjs` — stałe okna wait(40)/wait(20) zastąpione czekaniem na stan (kandydat flake'a z poz. 217).
ZMIANY/COMMIT: allowlista: `src-tauri/frontend-v2/src/main.mapState.test.mjs`, katalog runu.
  - commit kodu: `30e43cbaa4` (baza dispatchu `5ff1184af5`, gałąź `claude-wip/d5-mpcz`), 1 plik, +69/−40.
  - Zmiana: liczniki `rust.pending` (wywołania w locie; odpowiedź wstrzymana przez `holdNext` nie liczy się) i `rust.started` (wszystkie wywołania); `settle()` czeka, aż przez 4 kolejne odpytania (co 10 ms) nic nie odpowiada i nic nie startuje; `holdFor()`, `untilHeld()`. `callsOf` i `rebuilt`/`openList` używają `settle()`; okna `wait(20/30/40)` w miejscach oczekiwania na wstrzymany odczyt zastąpione `untilHeld()`/`settle()`. Pozostały tylko: `wait(5)/wait(1)` w samych pomocnikach i okno „w drodze” marszu (`quiet * 20`), które jest scenariuszem, nie czekaniem.
  - Komentarz w kodzie po angielsku; brak zmian w `gra/`, brak zmian w `src/main.ts`.
  - Raport (ten plik) w katalogu runu; commit raportu jest osobnym commitem po kodzie.

TESTY:
  - PRZED (HEAD `5ff1184af5`, bez zmian): `node --test src/main.mapState.test.mjs` → 23 pass, 0 fail, 1 skip (pomiar na żądanie). real 15.0 s, user 9.8 s.
  - K1 (odtworzenie czerwieni, kopia testu, sztuczne opóźnienie 60 ms tylko na odpowiedziach engine/render):
    - oryginał: 22 z 23 czerwone (brief oczekiwał ~16; liczba zależy od tego, które odpowiedzi się opóźnia; czerwień jest potwierdzona).
    - oryginał przy 200 ms: 21 czerwonych.
  - PO zmianie, kopie z opóźnieniem (K2):
    - 60 ms: 5 przebiegów, każdy 23 pass / 0 fail.
    - 200 ms: 5 przebiegów, każdy 23 pass / 0 fail. (Po pierwszym 200 ms przebiegu wyszedł jeden czerwony test nr 15 — „commands of main are not read again”; przyczyna: `dismissSelection` w `cameraFocusPanels.ts:561` odpytuje `get_state` co 10 ms, więc „pending = 0” w przerwie między wywołaniami mylnie kończyło czekanie. Naprawione przez warunek „żadne nowe wywołanie nie startuje”; po naprawie 200 ms zielone.)
  - K3 (plik bez zmian poza zmianą, 20 powtórzeń): 20/20 × 23 pass / 0 fail.
  - K3 pod obciążeniem: 4 i 3 równoległe przebiegi pliku (7 procesów naraz na 4 rdzeniach): 7/7 × 23 pass / 0 fail.
  - K2 negatywne (spóźnione wywołanie silnika): kopia z wstrzykniętym wywołaniem `get_state` 30 ms po co trzecim zdarzeniu stanu (gen > 1) → czerwone: 5 testów (a march; quick series; another session; gestures on the map; changes without a press). Wstrzyknięcie jednorazowe trafiło w nieasertowany krok przygotowawczy i nie zaczerwieniło niczego — dlatego wynik oparto na wariancie „co trzecie”.
  - `git diff --check`: czysto.
  - Bramka języka `tools/i18n/check-new-code-en.mjs --base 5ff1184af5 --head HEAD`: 0 trafień, 69 linii w zakresie, exit 0.
  - Cargo: nieużywane (test czysto JS z fałszywym Rust); `CARGO_TARGET_DIR` nie powstał, nic do usunięcia.
  - `npm ci` w `src-tauri/frontend-v2` worktree tematu (node_modules, w .gitignore).

BLOKADY:
  - Brak blokad technicznych.
  - Ograniczenie (NOTATKA, nie blokada): negatywne asercje wykrywają spóźnione wywołanie, które startuje w czasie, gdy `settle()` jeszcze czeka (tj. kilkadziesiąt ms po zdarzeniu). Wywołanie zaplanowane timerem dłuższym niż ok. 40 ms po ostatnim zdarzeniu mogłoby przejść niezauważone — tak samo jak w starym oknie 40 ms, więc nie jest to regresja, ale nie jest to też pełne wykluczenie.
  - Odchylenie od dispatchu (trailery commitu): dispatch prosił o `Co-Authored-By: Claude <noreply@anthropic.com>`. Użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z wiążącą regułą atrybucji sesji; `Claude-Session` bez zmian.

RUNDY: 1/10 (brak rund naprawczych; FAIL nie wystąpił).

NASTĘPNY KROK: Evaluator (PASS-WITH-NOTES) na commicie kodu `30e43cbaa4` i raporcie; następnie Final Control. Integracja do `claude-wip/d5-mpcz` / wip po FC, bez merge i bez PR w tej rundzie.

DEPLOY/PUSH: NIE WYKONANO
