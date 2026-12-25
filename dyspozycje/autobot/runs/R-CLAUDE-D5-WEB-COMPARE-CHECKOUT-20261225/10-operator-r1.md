# 10-operator-r1 — R-CLAUDE-D5-WEB-COMPARE-CHECKOUT-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-COMPARE-CHECKOUT-20261225
GOAL: Job web-compare pobiera tylko commit gałęzi i pin weba z listy .github/scripts/web-pins.tsv, a wynik porównania jest taki sam.
RUNDA: 1/5 (dispatch 00-dispatch.md, baza ac536f8498e83dfe26360c29c6e808e864c026cc)

## ZMIANY/COMMIT

- Commit kodu: `ba6c4d64c` (gałąź `claude-wip/d5-wc-checkout`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-wc-checkout`).
- Commit tego raportu: osobny commit dodający tylko ten plik; jego SHA jest w polu `commit` wyniku.
- Allowlista (4 pliki kodu + katalog runu): `.github/workflows/rust-renderer.yml`, `.github/scripts/web-pins.tsv`, `tools/web-compare-pin.test.mjs` (nowy), `tools/bramki-przed-push.map.json`, `dyspozycje/autobot/runs/R-CLAUDE-D5-WEB-COMPARE-CHECKOUT-20261225/`.
- Nie zmieniono: `build-web.sh`, kod renderera, `gra/`, `web-pins.sh`, `web-pins.test.sh`, `check-web-pins-ci*`.
- Zmiany:
  1. `rust-renderer.yml`, job `web-compare`: checkout bez `fetch-depth: 0` (nazwa kroku i komentarz poprawione); nowy krok `bash .github/scripts/web-pins.sh fetch web-compare` przed budową; nowy krok `node --test tools/web-compare-pin.test.mjs` przed `build-web.sh`; `paths` (pull_request i push) o `.github/scripts/web-pins.sh`, `.github/scripts/web-pins.tsv`, `tools/web-compare-pin*.mjs`.
  2. `web-pins.tsv`: wiersz `repin-r4-07d2fbd7` (SHA `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, bez zmiany SHA) dostaje job `web-compare` (`frontend-v2,rust-engine,web-compare`) i dopisek w kolumnie celu.
  3. `tools/web-compare-pin.test.mjs` (3 testy): PIN w `build-web.sh` to dokładnie jeden wiersz listy i ten wiersz jest przypisany do `web-compare`; krok fetch jest przed `build-web.sh`; checkout bez `fetch-depth`, job bez nadpisania `PIN`.
  4. `tools/bramki-przed-push.map.json`: bramka `web-compare-pin-testy`; reguła dla `build-web.sh`, `web-pins.tsv`, `rust-renderer.yml`, `tools/web-compare-pin*.mjs`; w `workflowy.rust-renderer.yml.lokalne` dodano `web-compare-pin-testy` i `web-pins-testy`.

## H1 — użycia Git w jobie web-compare (plik:linia)

- `rust-port/renderer/tools/web_compare/build-web.sh:9` — `git -C "$HERE" rev-parse --show-toplevel` (korzeń repo; działa na płytkim klonie).
- `rust-port/renderer/tools/web_compare/build-web.sh:12` — `git -C "$REPO" archive "$PIN" gra/src gra/data gra/package.json gra/package-lock.json`. Jedyny odczyt commita innego niż HEAD; wymaga obiektu pinu, czyli kroku fetch.
- Bez wywołań git: `run.sh`, `check-reference.sh`, `render-web.mjs`, `compare.mjs`, `reference.mjs`, `entry.ts`, `engine_inputs/src/main.rs`, `tests/gpu_web_compare.rs` (tylko komentarze), `tools/check-web-compare-high.mjs`, `tools/web-compare-podsumowanie.mjs`. Brak `build.rs` w korzeniu crate renderera, `engine_inputs` i `rust-port/engine`; brak `Command::new("git")` w Rust. Jedyny `git log` w `gra/src/render/jednostki-z2-srodziemne.ts:63` jest w komentarzu.
- Wniosek: jedyny obiekt Git potrzebny jobowi to pin `07d2fbd72`.

## H2 — pin i jego przypisanie

- Pin `07d2fbd72` przypisany do `web-compare` w `web-pins.tsv`; SHA bez zmian.
- Pin w `build-web.sh` pilnowany przez `tools/web-compare-pin.test.mjs` (zielony: 3/3).
- Mutacje testu (każda cofnięta przez przywrócenie kopii pliku, `cmp` identyczny):
  - zmiana `PIN=${PIN:-07d2fbd72}` na `9b019a7d` → test 1 czerwony;
  - checkout z powrotem `fetch-depth: 0` → test 3 czerwony;
  - usunięcie kroku `web-pins.sh fetch web-compare` → test 2 czerwony.

## H3 — dowód na płytkim klonie z origin

Klon: `git clone --depth=1 --no-tags --single-branch --branch rust-port-wip/civ3-claude-20261220 https://github.com/maciejsieracki/The-Game`, bez `objects/info/alternates` (plik nie istnieje). Klon w katalogu tymczasowym, usunięty po dowodzie.

1. Przed fetchem pin nieobecny (`cat-file -e` → nie). Komenda archive z `build-web.sh` (`git archive 07d2fbd72 gra/src gra/data gra/package.json gra/package-lock.json | tar -x`) kończy się błędem: `fatal: not a valid object name: 07d2fbd72`, rc 2, 0 plików. Nie jest to pusty katalog.
2. Lista z commita `ba6c4d64c` umieszczona w klonie (jak checkout PR); `bash .github/scripts/web-pins.sh fetch web-compare` w klonie: `web pin repin-r4-07d2fbd7 07d2fbd7... (job web-compare)`, `web-pins: 1 pin(s) for job web-compare fetched and present`, rc 0.
3. Ta sama komenda archive z `REPO` z `rev-parse --show-toplevel`: rc 0, 1055 plików.
4. Referencja: `git archive` tych samych ścieżek z pełnego lokalnego repo: 1055 plików.
5. Suma kontrolna: lista `sha256sum` plików (sort `LC_ALL=C`) — `284b6357dc0f1f9da4cf6b526d4973d64075eaa7f226110fc11d1b646edbccff` w obu przypadkach; `diff -r` bez różnic; listy per-plik identyczne (`cmp`).

Uwaga: referencja to lokalny repo z pełną historią, w którym pin jest osiągalny z remote-tracking refs (nie jest przodkiem gałęzi bazowej). Obiekt pinu nie jest więc zgadywany z lokalnego stanu klonu. Dowód na klonie z origin wykonano.

Ryzyko dyskowe: po fetchu pinu `.git` płytkiego klonu ma 749 MB (PRZED-2, ten sam branch, sam tip: 358 MB), czyli +~390 MB. Nie mierzono na runnerze.

## H4 — paths, komentarze, mapa bramek

- `paths` obejmują `web-pins.sh`, `web-pins.tsv` i `tools/web-compare-pin*.mjs` (pull_request i push).
- Nazwa kroku checkout i komentarz poprawione (płytki checkout, pin pobierany po nazwie, pomiary CI).
- Mapa bramek: `web-pins-testy` (`web-pins.test.sh` 9/9 + `check-web-pins-ci.test.mjs`) zielona; test B4 w `tools/bramki-przed-push.test.mjs` zielony (63/63 całego pliku).
- Straznik `check-web-pins-ci.mjs` nie jest uruchamiany dla `web-compare`: job nie ma kroków node z probe. Mapa ma tę rozbieżność tylko dla `frontend-v2`; nie zmieniano tego.

## H5 — pomiar i przewidywany zysk

Dane CI (gh api, tylko odczyt):
- PRZED, `Checkout (full history...)` w `web-compare`, 6 runów (51677271171, 51675582025, 51670077299, 51664311903, 51659917698, 51657566815): 130, 79, 97, 87, 76, 109 s; mediana 92 s.
- Płytki checkout w tych samych runach (joby linux i msrv), 12 próbek: 14–44 s; mediana 36 s.
- Krok `Fetch web pin object` w rust-engine (runy 51709619528, 51699203497, 51698055693, 51696516822; 8 próbek): 19–26 s; mediana 21,5 s.

Przewidywany wynik (PRZEWIDYWANY, nie zmierzony w tym workflow): checkout + pin ≈ 36 + 21,5 ≈ 58 s wobec 92 s, czyli zysk ok. 34 s na przebieg (zakres grubo 5–60 s), ok. 4–5% z ~12,5 min joba `web-compare`.

Pomiar lokalny (jeden przebieg, sieć i obciążenie tego środowiska; inne tematy działały równolegle na 4 rdzeniach, load ~4; czas CPU = user):
- PRZED-1: `git archive` pinu z pełnego lokalnego repo: 0,54 s real (user 0,45 s); 1055 plików.
- PRZED-2: płytki klon tipu bazy z origin (`--depth=1`): 38,0 s real (user 12,5 s); `.git` 358 MB.
- PO-1: płytki klon tego samego brancha z origin: 44,7 s real (user 13,1 s); bez alternates.
- PO-2: `web-pins.sh fetch web-compare` w klonie: 30,6 s real (user 10,4 s); `.git` 749 MB.
- PO-3: `git archive` z płytkiego klonu po fetchu: 0,52 s real (user 0,40 s); 1055 plików, ta sama suma.

## H6 — bramki i testy

Na commicie `ba6c4d64c`, baza `ac536f849`:
- `actionlint -no-color`: rc 0.
- `bash .github/scripts/web-pins.test.sh`: 9/9 ok.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 359 testów, 359 pass, 0 fail (25 s real, user 11,3 s).
- `node --test tools/web-compare-pin.test.mjs`: 3/3 pass.
- `rust-testy-po-lint`: testy 23/23 pass; skrypt: jobs=28, violations=0, rc 0.
- `node tools/check-web-compare-high.mjs`: 57 scen w SCENES, 57 w kroku high, 0 wyjątków, rc 0.
- `node tools/i18n/check-new-code-en.mjs --mode error --base ac536f8498e83dfe26360c29c6e808e864c026cc`: 0 trafień, 95 linii w 2 plikach, rc 0; z `--check-merged-side` rc 0.
- `git diff --check ac536f8498e83dfe26360c29c6e808e864c026cc HEAD`: rc 0.
- `node tools/bramki-przed-push.mjs --base ac536f8498e83dfe26360c29c6e808e864c026cc` (bramki szybkie): ZIELONE: bramki-testy, web-pins-testy, web-compare-pin-testy, git-diff-check, i18n-kod-en, actionlint, cargo-locked, msrv-spojnosc, rust-lint-coverage, rust-testy-po-lint, web-compare-high-straznik, web-compare-high-testy, web-compare-podsumowanie-skrypt, web-compare-podsumowanie-testy, frontend-ci-sciezki-testy. NIE SPRAWDZONO: `frontend-v2-szybkie`, `frontend-v2-newgame-rust-path` (brak `src-tauri/frontend-v2/node_modules`). Nie robiono `npm ci`, bo dispatch wymaga go tylko w razie potrzeby, a te bramki wybiera generyczna reguła mapy `.github/workflows/**`; zmiana nie dotyka frontendu ani pinów frontendu (B4 zielony). Wynik runnera: NIEPELNY (2 nie sprawdzone). Log: `/tmp/claude-0/s/978716030049/scratchpad/d5wc-meas/runner-c1.log`.
- `web_compare` nie uruchamiano (zgodnie z dispatchem). Brak zmian w Rust, więc cargo nie budowano; nie powstał `CARGO_TARGET_DIR`.

## BLOKADY

- Końcowy dowód GOAL po stronie wyniku, czyli porównanie web vs Rust (medium i high, 57 scen) w CI, nie został uruchomiony lokalnie (zgodnie z dispatchem). Potwierdza go CI działu.
- Bramki `frontend-v2-szybkie` i `frontend-v2-newgame-rust-path`: NIE SPRAWDZONO (brak node_modules, opisane wyżej).
- Zmiana nie jest na zdalnym origin. Push i rerun CI wymagają osobnej autoryzacji (agenci nie pushują).
- Rozbieżność trailera: dispatch prosił o `Co-Authored-By: Claude <noreply@anthropic.com>`, a systemowe przypomnienie o atrybucji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. W commicie `ba6c4d64c` użyto wersji z przypomnienia systemowego. Poprawka wymagałaby przepisania commita; nie robiono jej bez decyzji orkiestratora.
- Dysk: +~390 MB w `.git` płytkiego klonu po fetchu pinu (nie mierzono na runnerze CI).
- Poza allowlistą, bez zmian: `rust-port/renderer/tools/web_compare/README.md:21` nadal opisuje pełny `git archive` pinu.

## RUNDY

1/5. Brak FAIL, brak DECISION_REQUIRED.

## NASTĘPNY KROK

Evaluator (runda 1) i Final Control sprawdzają commit `ba6c4d64c` oraz ten raport. Dowód końcowy (web_compare w CI, zielony krok high i medium, ten sam wynik) i pomiar czasu w realnym przebiegu zostają po push i rerunie, po osobnej autoryzacji orkiestratora.

DEPLOY/PUSH: NIE WYKONANO
