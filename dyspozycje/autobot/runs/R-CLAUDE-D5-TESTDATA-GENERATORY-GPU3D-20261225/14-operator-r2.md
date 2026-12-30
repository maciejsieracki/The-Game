# 14-operator-r2 — R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTDATA-GENERATORY-GPU3D-20261225
GOAL: Nieaktualny plik danych testów 3D czerwieni CI z nazwą pliku i poleceniem, które go odtwarza.
ZMIANY/COMMIT:
- 6daf910dec (poprawka rundy 2, gałąź claude-wip/d5-testdata-gen): `src-tauri/frontend-v2/tools/testdata-gen.registry.json` (wpis gen-battle-minimap.cjs / battle-minimap.json, tryb excluded + pole partial) i `src-tauri/frontend-v2/tools/testdata-gen.test.mjs` (strażnik zapisu wejścia z pola writer; test partial w node; komunikat o niewpisanym generatorze z przykładem). Tylko te dwa pliki, `git add` konkretnych ścieżek.
- 2d45e9d1f4 (scalenie z nowym wip f30e1aed9, który przesunął się w trakcie rundy; zmiana wip tylko w `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`, bez konfliktu).
- Commit tego raportu: kolejny commit na tej gałęzi (HEAD gałęzi).
- Nie zmieniano: `gra/`, `src-tauri/frontend-v2/public/`, `src-tauri/src/gpu3d/` (w tym generatorów i JSON-ów), `.github/workflows/frontend-v2.yml`, `tools/bramki-przed-push.map.json`, `package.json`, `package-lock.json`.
- Brak merge do wip, brak PR, brak push. Worktree tematu nie usunięto.

ODPOWIEDZI NA Q1–Q5 Z „DOPISKU DZIAŁU, RUNDA 2”:

Q1 — gen-battle-minimap.cjs i battle-minimap.json:
- Czyta: storms (plik JSON z testu cargo `the_minimap_shows_what_the_web_draws`, `CIV_BATTLE_MINIMAP_WRITE=<plik>`; argument generatora); z pinu `git show 07d2fbd72` (battleScene.ts, battleHudTheme.ts, battleMinimap.ts, wycinane, nie kopiowane); esbuild i jsdom z node_modules frontend-v2. Web panelu uruchamiany w jsdom, bez Chromium.
- Polecenie: `CIV_BATTLE_MINIMAP_WRITE=STORMS.json cargo test --features gpu3d --lib the_minimap_shows_what_the_web_draws; cd src-tauri && node src/gpu3d/testdata/gen-battle-minimap.cjs STORMS.json > src/gpu3d/testdata/battle-minimap.json`.
- Tryb: `excluded` (jak gen-battle-panels.cjs), z `webPin: repin-r4-07d2fbd7`, `writer: CIV_BATTLE_MINIMAP_WRITE`, `reason`.
- Czy część wyniku da się sprawdzić bez cargo: TAK. Klucze `window`, `map` i `gestures` (61 kroków zdarzeń DOM) powstają z samego pinu i jsdom. Sprawdzone ręcznie: generator z wejściem `{"storms":[]}` daje te trzy klucze identyczne z committed JSON (parsowane wartości, `gestures` 61 kroków). Dodano pole `partial: {"input": "{\"storms\":[]}", "keys": ["window","map","gestures"]}` i test w node, który uruchamia generator z tym wejściem w katalogu tymczasowym i porównuje te klucze z committed JSON.
- Wyjątek z jawnym powodem (w `reason`): klucz `storms` (wejście z cargo) nie jest sprawdzany w node. Pilnuje go test Rust `the_minimap_shows_what_the_web_draws` (nie uruchamiany tutaj, cargo poza planem D7).
- Mutacja potwierdzająca: zmiana `dist` w `gestures` battle-minimap.json (101.2 → 102.2) → test partial czerwony, komunikat „key \"gestures\" is not the output of gen-battle-minimap.cjs on its partial input”. Plik przywrócony (cmp zgodne).
- Strażnik zapisu wejścia: test excluded nie ma już stałej `CIV_BATTLE_PANELS_WRITE`. Bierze zmienną z pola `writer` (regex `CIV_..._WRITE`) i sprawdza, czy siege_tests.rs ją zawiera. Dla battle-panels zachowany ten sam wynik (zielony).

Q2 — przegląd całego katalogu src-tauri/src/gpu3d/testdata na e5fad4d3f6 (i na f30e1aed9, ta sama treść):
- Diff względem bazy 525a321574: tylko dwa nowe pliki: `gen-battle-minimap.cjs` i `battle-minimap.json`. Żaden inny generator ani JSON w katalogu nie zmieniony, brak plików innych niż gen-*.cjs i *.json.
- Stan katalogu po poprawce: 9 generatorów (8 z rundy 1 + minimap), 24 JSON = 9 wyjść + 15 wpisów `manual` z powodem. Rejestr obejmuje wszystkie.
- Poza katalogiem, zmieniony w wip: `.github/scripts/web-pins.tsv` (wiersz repin-r4-07d2fbd7 dostał job `web-compare`; nadal zawiera `frontend-v2`). Test rejestru nr 3 zielony. Poza zakresem tego katalogu: `src-tauri/src/save_slots_slug_vectors.gen.mjs` i `save_slots_slug_vectors.json` (nowe w wip, w `src-tauri/src/`, nie w katalogu testdata); nie przeglądane w tej rundzie.

Q3 — `node --test` całego frontend-v2 (ta sama lista co w frontend-v2.yml: `find src tools -name '*.test.mjs' | sort`, 86 plików), na scaleniu 2d45e9d1f4 (z wip f30e1aed9):
- Pierwszy przebieg: 804 testów, 798 pass, 1 fail, 5 skipped. Jedyny fail: `src/main.newgame-error.test.mjs` zabity sygnałem SIGKILL po 223 s; jądro zgłosiło brak pamięci (maszyna współdzielona z innymi tematami). Ten plik uruchomiony osobno: 21/21 pass, 0 fail.
- Powtórzony pełny przebieg na tym samym SHA 2d45e9d1f4: **810 testów, 805 pass, 0 fail, 5 skipped, rc=0**, czas ok. 6 min. Skipy: 4 w testdata-gen (generatory three/browser bez CIV_TESTDATA_EXTERNAL, battle-panels i minimap excluded) i 1 inny poza tym tematem.
- Probes CI (READ_PROBE, WEB_PINS_PROBE) nie były ustawione lokalnie; krok CI „Testy frontend-v2” je ustawia, a testy same czyszczą ich zmienne (cleanEnv).

Q4 — komunikat przy generatorze bez wpisu: nowa treść wskazuje plik rejestru (`src-tauri/frontend-v2/tools/testdata-gen.registry.json`, poprzednio błędna ścieżka `tools/...`), mówi, że wpis dodaje autor generatora, podaje gotowy szablon obiektu (`gen`, `out`, `mode`, `reads`, `command`), listę trybów i wymagane pola dla `excluded` (`reason`, `writer`) i `webPin`, oraz przykład (wpis gen-map3d-input.cjs). Mutacja: usunięcie wpisu gen-battle-minimap.cjs z rejestru → test nr 1 czerwony z tym komunikatem; test nr 2 czerwony dla JSON bez właściciela. Rejestr przywrócony (cmp zgodne).

Q5 — D7 ponownie na scaleniu 2d45e9d1f4 (wyniki w TESTY).

TESTY:
- Po poprawce 6daf910dec, przed scaleniem z wip f30: `node --test tools/testdata-gen.test.mjs` tryb domyślny: 14 testów, 10 pass, 4 skip (z powodem), 0 fail.
- Mutacje testdata-gen (przywrócone, cmp zgodne): M-A gesture w battle-minimap.json → partial czerwony; M-B usunięty wpis minimap z rejestru → testy 1 i 2 czerwone z nowym komunikatem.
- Tryb zewnętrzny `CIV_TESTDATA_EXTERNAL=1` z lokalnym Playwright 1.63.0 i three@0.169.0 (zainstalowane w katalogu scratch poza repo), `CHROMIUM=/usr/bin/google-chrome`: 14 testów, 12 pass, 2 skip (battle-panels i minimap, excluded), 0 fail. Czas: 40,4 s realnie, 13,2 s CPU (user).
- Pełny frontend-v2 node na 2d45e9d1f4: 810 testów, 805 pass, 0 fail, 5 skip (patrz Q3).
- Root `node --test tools/*.test.mjs tools/i18n/*.test.mjs` na 2d45e9d1f4: 483 pass, 0 fail.
- `node --test tools/bramki-przed-push.test.mjs`: 65 pass, 0 fail.
- `node tools/bramki-przed-push.mjs --base 525a321574d84f10c7cab20baa1c4208eae16d1f --plan`: wybrana bramka `testdata-gen-testy` (powód: zmiana registry i test).
- `actionlint .github/workflows/frontend-v2.yml`: rc=0 (workflow nie był zmieniany w tej rundzie).
- KOD-EN: `node tools/i18n/check-new-code-en.mjs --base 525a321574d84f10c7cab20baa1c4208eae16d1f`: 0 trafień, mode=error (6834 linii w zakresie, 40 plików: zakres obejmuje całą pracę wip od bazy, nie tylko tę rundę). Z `--base e5fad4d3f6e205032996e70aab5912ffb47dec35` (zakres rundy 2 względem wip): 0 trafień, 233 linie w 2 plikach, mode=error.
- `git diff --check 525a321574d8 HEAD` i `git diff --check e5fad4d3f6 HEAD`: rc=0.
- Czas testów generatorów (tryb domyślny): plik testdata-gen 3,45 s realnie (cały plik, z pominięciami).
- Cargo: nie uruchamiano (poza planem D7; zielone bez cargo). CARGO_TARGET_DIR nie powstał; nic do usunięcia.

BLOKADY / UWAGI:
1. Klucz `storms` battle-minimap.json nie jest sprawdzany w node (wejście z cargo). Pilnuje go test Rust `the_minimap_shows_what_the_web_draws`, którego nie uruchamiano w tej rundzie. To ten sam wyjątek co dla battle-panels, teraz z częściowym sprawdzeniem.
2. Test `partial` sprawdza klucze w node, ale nie wymusza, że `storms` jest pusty w wyniku. Nie jest to luka dla tej kontroli: porównanie `gestures`, `window` i `map` jest pełne.
3. Różnica względem poleceń dispatchu: pole `writer` jest teraz czytane przez test (wcześniej tylko opis). Dla battle-panels zachowano wynik.
4. Atrybucja commitów: użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz linii `Claude-Session` z reguły systemowej, a nie `Claude <noreply@anthropic.com>` z dispatchu (tak samo jak w rundzie 1). Linia `Claude-Session` jest identyczna.
5. Pierwszy `git fetch` zakończył się błędem „unable to update local ref” (przejściowo); ponowny fetch się udał. Wip przesunął się z e5fad4d3f6 na f30e1aed91 i został dołączony (2d45e9d1f4).
6. Pierwszy pełny przebieg Q3 zabił SIGKILL jeden plik (pamięć współdzielonej maszyny). Plik osobno zielony; pełny przebieg powtórzony i zielony. Wynik z powtórki jest podstawą.
7. Premisa dispatchu „siedem generatorów” była już błędna w rundzie 1 (8). Po dodaniu minimap jest 9.

RUNDY: 2/5; ostatni werdykt: PASS-WITH-NOTES (Final Control R1, 13-final-control-r1.md); decyzja właściciela: nie wymagana.
NASTĘPNY KROK: Final Control R2 na HEAD gałęzi claude-wip/d5-testdata-gen (commit raportu; kod: 6daf910dec, scalenie 2d45e9d1f4). Kontrola: (a) `git diff --name-only 2d45e9d1f4 HEAD` pokazuje tylko katalog runu; (b) `grep -n 'RUNDY' 14-operator-r2.md` = 1 linia; (c) testy z TESTY na tym SHA. Integracja i READY_FOR_DEPLOY wyłącznie przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO.
