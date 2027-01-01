# 15 — Evaluator, runda 2 (scalenie)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-WIEZE-20261231
GOAL: Wieże na murze przy ustawieniu, po zniszczeniu i w salwie wyglądają w porcie jak w webie i pilnuje tego stała kontrola.

Nie znalazłem wady w zakresie tematu. `defenseNeeded=false`.

## ZMIANY/COMMIT

- Oceniany commit: `837ec9ada14052226d000c27665b02cd85bbe900`. To dwa scalenia: `916206374c` (`b281fc03a9` + wip `fa08948ffe`) i `837ec9ada1` (+ `b79993c03e`, D1-67).
- `git merge-base 53342442ca HEAD` = `53342442ca` (baza z dispatchu). Diff od tej bazy zawiera cały wip, więc zakres tematu oceniłem względem `fa08948ffe`.
- `fa08948ffe..HEAD`: 23 pliki. Są to `rust-renderer.yml`, `rust-port/renderer/tests/**`, `tools/web_compare/**`, katalog runu WIEZE i katalog runu MACHINY.
- `renderer/src`, `gra/`, engine, view-model, client i `src-tauri` są identyczne z wip.
- Przeczytałem cały diff kodu względem wip i rozwiązania konfliktów w obu scaleniach (`--remerge-diff`). Obie strony są zachowane, a ręczne wiersze scaleń mieszczą się w allowliście. Sprawdziłem też w działaniu: `tower-kept` (plansza wyłomu i wież), bramka prefiksu w `Machines::of`, pusta lista `flights` na planszach machin.
- Nic nie poprawiałem i nie commitowałem. Dodałem tylko ten raport (niezacommitowany).

## Kryteria końca (pomiar własny na `837ec9ada1`, dopisku rundy 2 w dispatchu brak)

| kryterium | pomiar | wynik |
|---|---|---|
| 1. Sceny z ROI, `run.sh` medium i high, progi bez zmian | `WEB_COMPARE_SCENES=all`: medium rc 0, high rc 0, po 121 scen; `compare.mjs` bez diffu względem wip. Wieże: ROI 5 / 3 / 5 / 11. | spełnione |
| 1. Każdy ROI czerwienieje po usunięciu części | 14 negatywów obrazowych scen wież w medium i 14 w high, wszystkie rc 1. Każdy ROI czterech scen jest czerwony po usunięciu własnej części. | spełnione |
| 2. Test danych | `towerData` w przebiegu strony. Mutacje `siege_towers.rs` na kopii worktree: przesunięcie X 0.5 na 0.45 (39 różnic), zburzona nieukryta (`towers[17]`, `towers[19]`), wysokość startu 4.2 na 4.1 (4 różnice). Wszystkie rc 1, plik przywrócony. | spełnione |
| 3. Negatywy: brak wieży, zniszczona nieukryta, brak pocisków | Na obrazie czerwone (wyżej). Z `WEB_COMPARE_BATTLE_DATA=1`: `towers[18]`, `towers[17]/[19]`, `shots[0]/[1]`, wszystkie rc 1. | spełnione |
| 4. Różnice w rendererze z pomiarem przed i po | Temat nie zmienia `renderer/src`. Porównanie web i Rust nie pokazuje różnic, klatki obejrzane. | spełnione (brak różnic) |
| 5. Dotychczasowe sceny identyczne bajtowo z bazą | 115 scen `fa08948ffe`, `rust.png` + `map.json` + `scene.json`: medium 345/345, high 345/345 identyczne. | spełnione |
| Stała kontrola | `check-web-compare-high.mjs` 121/121, `actionlint` 1.7.12 rc 0 (bez shellcheck). | spełnione |

Dodatkowo względem gałęzi źródłowych (medium i high): 4 sceny wież identyczne z `b281fc03a9` (24/24 plików), 2 sceny machin z `b79993c03e` (12/12).

## Pomiary scen

| scena (MAE / SSIM klatki) | medium | high | najgorszy ROI (medium / high) |
|---|---|---|---|
| wieże (4) | 0.36-0.37 / 0.9829-0.9831 | 0.17-0.18 / 0.9882-0.9884 | 0.9542 / 0.9492 `shot@tower:70/tail` |
| machiny (2) | 0.30 / 0.9908-0.9909 | 0.14 / 0.9945 | 0.9026 / 0.9158 `bars@21` |

Liczby zgadzają się z raportem Operatora, README i komentarzami w `rust-renderer.yml`.

Negatywy na scalonym kodzie (medium, wszystkie rc 1 z czerwonymi ROI): `battle_breach_wall` `tower-kept`; `battle_shots` `shot-flat` i `shot-turned`; `battle_shots_siege` `DROP_LABEL=shot@stone`; `battle_machines_strike` `stone-still`, `stone@12`, `head@11`; `battle_machines_recoil` `ram-still` i `other-moment`.

## TESTY (bramki)

| bramka | wynik |
|---|---|
| `cargo +1.100.1 test --locked` | 877 ok, 0 fail, 2 ignored |
| `cargo +1.100.1 test --locked --all-targets --features gpu -- --test-threads=1` | 1031 ok, 0 fail, 3 ignored |
| clippy 1.100.1 `-D warnings` (bez cech, gpu, `engine_inputs`) | rc 0 |
| `cargo fmt --check` (renderer, `engine_inputs`) | rc 0 |
| `cargo +1.88 check` (renderer bez cech i gpu, `engine_inputs`) | rc 0 |
| `bramki-przed-push.mjs --base fa08948ffe` (szybkie) | czerwonych brak; wynik NIEPEŁNY (niżej) |
| `check-new-code-en.mjs` w wariancie z `code-language.yml` | rc 0, 0 trafień |
| `rust-testy-po-lint.mjs`, `git diff --check` | 0 naruszeń / czysto |
| `fixtures-generatory.mjs` | rc 2: przepisy LOCAL/REPIN zielone, 5 BROWSER nie sprawdzone (brak przypiętego Chromium), 0 czerwonych |
| `battle_machines_gen.mjs --check` (z `THREE_DIR`) | rc 0 |
| próbne scalenie z `origin` wip `9e87a4db47` | bez konfliktów |

- W szybkich bramkach NIE SPRAWDZONO: `i18n-kod-en` (układ scaleń, wariant CI uruchomiony osobno), `actionlint` (uruchomiony osobno), `shellcheck-sledzone`, trzy bramki `frontend-v2-*` (brak `node_modules`).
- Bramek `src-tauri` i `client` nie uruchamiałem: `src` bez zmian.
- Czerwonego testu daty w `perf-report-pl-en.test.mjs` nie uruchamiałem. Przeczytałem test: wymaga `\d{2}\.` dla dnia, a `pl-PL` daje `1.01.2027`. Diff tematu nie dotyka frontendu.
- Natywnej aplikacji nie uruchamiałem.

## Uwagi (nie wymagają Obrony)

1. Gałąź niesie teraz także D1-67 (MACHINY): kod, testy i katalog jego runu, czyli poza katalogiem runu z allowlisty WIEZE. Integracja tej gałęzi integruje oba tematy. W pliku dispatchu nie ma dopisku o rundzie 2 ze scaleniem.
2. Czas CI: job `web-compare` ma `timeout-minutes: 45`. Ostatni przebieg wip ze 115 scenami (run 53055626204) trwał 33,7 min i przeszedł. Przy 121 scenach zapas powinien zostać; samych 121 scen w CI nie zmierzono.
3. `bars@21` w scenach machin ma w medium SSIM 0.9026 przy progu 0.9. Klatki są identyczne z gałęzią D1-67, więc nie wynika to ze scalenia, ale zapas jest mały.
4. Test daty frontendu (uwaga 1 Operatora) potrzebuje osobnego tematu.

Worktree, katalogi `.target-*` i pliki robocze Evaluatora usunięte.

## BLOKADY

Brak.

RUNDY: 2/10
NASTĘPNY KROK: Final Control (Obrona niepotrzebna).
DEPLOY/PUSH: NIE WYKONANO
