# 11-evaluator-r1 — R-CLAUDE-D5-WEB-COMPARE-CHECKOUT-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-COMPARE-CHECKOUT-20261225
GOAL: Job web-compare pobiera tylko commit gałęzi i pin weba z listy .github/scripts/web-pins.tsv, a wynik porównania jest taki sam.
OCENIANY COMMIT: fd889da0b4df833c03c51e0ee5c0787fc4f5e647 (kod w ba6c4d64c; baza ac536f8498e83dfe26360c29c6e808e864c026cc; gałąź claude-wip/d5-wc-checkout)
RUNDA: 1/5 (Evaluator)

## ZMIANY/COMMIT

Diff ac536f849..fd889da0b, 6 plików:
- `.github/workflows/rust-renderer.yml`: job web-compare (checkout bez `fetch-depth`, krok fetch pinu, krok testu pinu, paths pull_request i push).
- `.github/scripts/web-pins.tsv:9`: wiersz `repin-r4-07d2fbd7` dostaje job `web-compare`; SHA bez zmian.
- `tools/web-compare-pin.test.mjs` (nowy, 3 testy).
- `tools/bramki-przed-push.map.json`: bramka `web-compare-pin-testy`, reguła dla build-web.sh / web-pins.tsv / rust-renderer.yml, lokalne bramki w `rust-renderer.yml`.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-WEB-COMPARE-CHECKOUT-20261225/00-dispatch.md` i `10-operator-r1.md` (katalog runu).

Allowlista: zgodna. Brak zmian w `build-web.sh`, `web-pins.sh`, `web-pins.test.sh`, `check-web-pins-ci*`, kodzie renderera i `gra/`. `git diff --check ac536f849 fd889da0b`: rc 0. Komentarze i nazwy kroków po angielsku (YAML, test). Trailery commita: `Co-Authored-By: Claude Haiku 5.5` i `Claude-Session` zgodne z przypomnieniem o atrybucji.

## OCENA KRYTERIÓW (niezależnie, we własnym worktree `eval-OMPARE-CHECKOUT-20261225-r1`, usuniętym na końcu)

H1 (użycia git w jobie): zgodne z raportem Operatora. Jedyne odczyty git na ścieżce jobu to `rust-port/renderer/tools/web_compare/build-web.sh:9` (`git -C "$HERE" rev-parse --show-toplevel`) i `:12` (`git -C "$REPO" archive "$PIN" gra/src gra/data gra/package.json gra/package-lock.json`). Sprawdzone bez wykrycia dodatkowych zależności od historii: `run.sh`, `check-reference.sh`, `render-web.mjs`, `reference.mjs`, `compare.mjs`, `entry.ts`, `engine_inputs/` (bez build.rs, bez git), `tests/gpu_web_compare.rs` (tylko komentarze), `src/improvements/sync/build.rs` (jedyny build.rs crate renderera, bez Command), `Cargo.toml` renderera i `rust-port/engine` (brak vergen/built/git2/gix), `tools/web-compare-podsumowanie.mjs`, `tools/check-web-compare-high.mjs`, `apt-install.sh`, `playwright-deps.sh`. Brak `Command::new("git")` w `rust-port/renderer`. `run.sh` uruchamia tylko test `gpu_web_compare`, więc żaden inny test nie czyta historii.

H2 (pin i jego przypisanie): `build-web.sh:7` ma `PIN=${PIN:-07d2fbd72}`, a `web-pins.tsv:9` przypisuje ten pin do `web-compare`. Zgodne. Mutacja sprawdzona: podmiana PIN na `9b019a7d` daje `tools/web-compare-pin.test.mjs` pass 2 / fail 1; przywrócono kopią pliku, `git status` czysty. Piny frontendu (4 wiersze `frontend-v2`) są identyczne z bazą; zmiana dotyka tylko wiersza `repin-r4`.

H3 (płytki klon z origin, --depth=1): wykonano niezależnie. Klon `git clone --depth=1 --no-tags --single-branch --branch rust-port-wip/civ3-claude-20261220 https://github.com/maciejsieracki/The-Game`, bez `objects/info/alternates`. Do klonu skopiowano pliki z fd889da0b (jak checkout PR).
- Przed fetchem: `git cat-file -e 07d2fbd72…^{commit}` → rc 128 (brak obiektu); archive z tą samą ścieżką daje 0 plików.
- `bash .github/scripts/web-pins.sh fetch web-compare`: `web pin repin-r4-07d2fbd7 07d2fbd72… (job web-compare)`, `web-pins: 1 pin(s) for job web-compare fetched and present`, rc 0 (26 s real).
- Dokładna komenda z `build-web.sh` (REPO z `rev-parse --show-toplevel`, `git -C "$REPO" archive 07d2fbd72 gra/src gra/data gra/package.json gra/package-lock.json | tar -x`): rc 0, 1055 plików.
- Referencja (`git archive` tych samych ścieżek z lokalnego repo): 1055 plików, `diff -r` bez różnic, suma sha256 listy plików `284b6357dc0f1f9da4cf6b526d4973d64075eaa7f226110fc11d1b646edbccff` w obu.
- Uwaga metodologiczna: lokalne repo ewaluatora też jest płytkie (`is-shallow-repository` = true), a obiekt pinu jest w nim obecny. Porównanie z referencją potwierdza tylko, że fetch dostarcza pełne drzewo; właściwy dowód to rc 0 archiwum z klonu z origin.

H4 (paths, komentarze, mapa, strażnik): `rust-renderer.yml:16-18` (pull_request paths) i `:31-33` (push paths) obejmują `web-pins.sh`, `web-pins.tsv` i `tools/web-compare-pin*.mjs`. Komentarz i nazwa kroku checkout (`:194-199`) poprawione. Krok fetch `:202-205`. Krok testu pinu `:222-226`, przed `build-web.sh` (`:228-229`). Zielone: `bash .github/scripts/web-pins.test.sh` (rc 0), `node --test tools/check-web-pins-ci.test.mjs` (9/9), `node --test tools/bramki-przed-push.test.mjs` (63/63), `node --test tools/web-compare-pin.test.mjs` (3/3). `actionlint` na wszystkich workflow: rc 0.

H5 (pomiar, oznaczony jako przewidywany): pełne checkouty z 6 runów (51677271171, 51675582025, 51670077299, 51664311903, 51659917698, 51657566815) odczytane przez `gh api` (tylko odczyt): 130, 79, 97, 87, 76, 109 s. Zgodne z raportem Operatora i z komentarzem YAML `:26-27`. Płytkie checkouty z tych samych runów: odczytałem 6 próbek (14, 14, 36, 38, 38, 44 s; mediana 37 s), a nie 12 próbek z mediana 36 s, jak w raporcie Operatora. Zakres 14-44 s zgodny z komentarzem. Krok fetch nie był mierzony w tym workflow, co komentarz mówi wprost.

H6 (bramki i testy, na fd889da0b, baza ac536f84):
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 359/359.
- `node tools/check-web-compare-high.mjs`: rc 0 (57 scen w SCENES, 57 w kroku high, 0 wyjątków).
- `node tools/web-compare-podsumowanie.mjs`: rc 0; `node --test tools/web-compare-podsumowanie*.test.mjs`: 18/18.
- `node tools/i18n/check-new-code-en.mjs --mode error --base ac536f84…`: 0 trafień, rc 0.
- `node tools/bramki-przed-push.mjs --base ac536f84…` (bramki szybkie): 17/17 zielonych, łącznie z `frontend-v2-szybkie` (104 s) i `frontend-v2-newgame-rust-path`. Raport Operatora zostawił te dwie jako NIE SPRAWDZONO (brak node_modules). Ewaluator uruchomił je po `npm ci` w `src-tauri/frontend-v2` własnego worktree: typecheck, typecheck:harness, check, harness:i18n rc 0; harness:i18n:mutate rc 0 (czerwone mutacje to oczekiwany wynik); harness:newgame-rust-path rc 0 (24 przypadki, 0 niespełnionych); `check-frontend-ci-paths.test.mjs` 11/11.
- Długa bramka `frontend-v2-testy-node` (`--pelne`, NIE SPRAWDZONO przez Operatora): 81 plików `*.test.mjs` z listy bramki, 754 testy, 753 pass, 1 skipped, 0 fail, rc 0.
- Nie uruchamiano (zgodnie z dispatchem i mapą, tylko CI): `frontend-v2.yml`, `rust-engine.yml`, `msrv.yml` i sam job `web-compare` (web_compare medium/high, cargo). Brak zmian w Rust, więc cargo nie budowano; `CARGO_TARGET_DIR` nie powstał.

GOAL: zmiana osiąga cel konstrukcyjnie. Na płytkim klonie z origin pin pobiera się po nazwie, a wejście `build-web.sh` (drzewo 1055 plików, ta sama suma) jest identyczne z pełnym repo, więc bundle i wynik porównania są te same przy tym samym runnerze. Pełny dowód (web_compare w CI, kroki medium i high) wymaga push i rerunu CI, czyli osobnej autoryzacji.

## USTALENIA

1. (nit, nie blokuje, opcjonalna korekta raportu Operatora) `10-operator-r1.md`, H5: „płytki checkout 12 próbek, mediana 36 s” nie odtwarza się z 6 runów; odczytałem 6 próbek (14, 14, 36, 38, 38, 44 s; mediana 37 s). Zakres 14-44 s zgodny z komentarzem YAML, więc kod nie wymaga zmian.

Ryzyka rezydualne (nie są ustaleniami kodu):
- Po fetchu pinu `.git` płytkiego klonu rośnie o ok. 390 MB (749 MB przy 358 MB przed). Zmierzone lokalnie przez Operatora, nie na runnerze CI. Warto sprawdzić w pierwszym przebiegu CI.
- Liczby z H5 są przewidywane; zysk czasu potwierdzi dopiero CI.

## BLOKADY

Brak blokad po stronie kodu. Push, rerun CI i dowód web_compare w CI są poza zakresem agentów (wymagają osobnej autoryzacji).

## RUNDY

1/5. Brak FAIL, BLOCK i DECISION_REQUIRED. Ustalenie 1 nie blokuje.

## NASTĘPNY KROK

Final Control runda 1 (ten sam ID i gałąź). Integracja i READY_FOR_DEPLOY po stronie orkiestratora; ten raport nie integruje, nie pushuje i nie commituje.

Sprzątanie: worktree ewaluatora usunięto; klon, katalogi porównawcze i pliki tymczasowe w scratchpadzie usunięto. Ten raport jest niezacommitowanym plikiem w worktree tematu.

DEPLOY/PUSH: NIE WYKONANO
