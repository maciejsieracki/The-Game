# 11-evaluator-r1 — R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231
GOAL: Opisy w tools/bramki-przed-push.map.json zgodne z poleceniami i z CI, pilnowane testem tam, gdzie da się mechanicznie.
ZMIANY/COMMIT: ocenia commit acc30350780697a5510a2c768903b6949cbc3c5e (claude-wip/d5-opisy, baza 933e2049b34e2f4f6d521c07ae4ca2ddbd4c52a2). Diff względem bazy: tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, katalog runu (00-dispatch.md, 10-operator-r1.md). Zakres = allowlista. Brak zmian poza nią. Nie zmieniano gra/. Evaluator nie commitował i nie zmieniał kodu. Raport zapisany jako nieśledzony plik w worktree wt-opisy (poza commitem).

## Zakres i allowlista
- `git diff --name-only 933e2049 HEAD`: 4 pliki, wszystkie w allowliście (map.json, test.mjs, katalog runu).
- `git diff --check 933e2049 HEAD`: rc 0.
- Przeczytany cały diff tools/. Zmiany: client-testy dostaje dwa polecenia zgodne z dwoma krokami CI (rust-lint.yml, job client-tests, linie 177-181); usunięte dwa wpisy `rozbieznosci` dla rust-lint.yml (przestały być prawdziwe); `checkOf` zdejmuje cudzysłowy z argv przy porównaniu; nowy test D5-94.
- Zgodność z CI zweryfikowana: `.github/workflows/rust-lint.yml` linie 177-181 mają dokładnie `cargo test --locked --all-targets --no-fail-fast -- --skip "bridge::"` oraz `cargo test --locked --test engine_bridge_renderer "bridge::"` w katalogu rust-port/client (defaults.run.working-directory). Polecenia w mapie są zgodne (argv po zdjęciu cudzysłowów).

## Pomiar (K3, niezależnie w świeżym worktree acc3035078 wykonanym przez Evaluatora, usuniętym po bramce)
- `cargo test --locked --all-targets -- --list` w rust-port/client (CARGO_INCREMENTAL=0, DEBUG=0): rc 0.
- Łącznie 293 wykonania testów (zgodnie z opisem i raportem Operatora).
- Testów mostu (`bridge::`): 210 = 35 x 6. Liczba per binarka: 35 w każdej z sześciu: r3d_bitwa_dto_playback, save_load_client, bunt_oblezenie_silnik, advance_turn_cpu_snapshot, engine_bridge_renderer, siege_battle_client. Zgodne z `#[path = "../../engine/src/bridge.rs"]` (po jednym w każdym z sześciu plików tests/*.rs).
- Bez testów mostu: 83. Po zmianie: 83 + 35 = 118. Liczby w opisie są prawdziwe.
- Czas (11 min 20 s) nie był re-mierzony. Opis oznacza go jako pomiar sprzed zmiany. Zgodne z raportem Operatora.

## Testy (K4)
- `node --test tools/bramki-przed-push.test.mjs`: 67 pass, 0 fail.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 757 pass, 0 fail, rc 0.
- `actionlint .github/workflows/*.yml`: rc 0 (workflowy niezmienione).
- `node tools/i18n/check-new-code-en.mjs --mode error --base 933e2049b34e2f4f6d521c07ae4ca2ddbd4c52a2`: 0 trafień, 0 ostrzeżeń, 22 dodane linie w 1 pliku sprawdzone, rc 0. (Operator użył dodatkowo `--push`; Evaluator bez niego. Wynik zero trafień w obu wariantach.)
- Mutacja (Evaluator): usunięcie `"--", "--skip", "bridge::"` z polecenia client-testy w mapie daje 2 porażki (test K2 i test D5-94). Mapa przywrócona (git checkout), 67/67 zielone.

## Kryteria końca z dispatchu
- K1 (przegląd wszystkich opisów i pól powod/tylkoCI wobec poleceń i workflow): CZĘŚCIOWO. Sprawdzono mechanicznie polecenia wszystkich bramek lokalnych (test K2) oraz ręcznie bramki client-testy, frontend-v2-testy-node i rust-lint.yml. Operator sam przyznał, że NIE zrobił ręcznego przeglądu ok. 100 tekstów `opis` ani pól `powod`/`tylkoCI` (raport 10-operator-r1, pkt 6). Brak spisu niezgodności dla tych pól. Patrz ustalenie 1.
- K2 (poprawki tekstów; client-testy zmienione z pomiarem): ZREALIZOWANE. Polecenie client-testy odpowiada krokom CI po poz. 94; pomiar 293 → 118 zweryfikowany.
- K3 (test mechanicznie sprawdzalnych twierdzeń, mutacja): ZREALIZOWANE. Test D5-94 sprawdza polecenia wobec tekstu kroków CI, liczbę sześciu binarek z #[path] na bridge.rs i obecność engine_bridge_renderer.rs. Mutacja wykryta.
- K4 (testy node, actionlint, KOD-EN, git diff --check): ZREALIZOWANE, wszystko zielone.
- Frontend-v2-testy-node: opis „lokalna lista pomija tools/check-frontend-ci-paths.test.mjs” jest zgodny z poleceniem (map.json ~l.228: grep -v) i z krokiem CI frontend-v2.yml (l.138, `find src tools -name '*.test.mjs'`, bez wykluczenia). Plik ma osobną bramkę frontend-ci-sciezki-testy (map.json l.234). Zgodne.

## Ustalenia
1. K1 niezrealizowane w całości: nie przejrzano ręcznie tekstów `opis`, `powod` i `tylkoCI` (ok. 100 wpisów) wobec poleceń i workflow. Oczekiwana poprawka: przejrzeć co najmniej pola opisujące liczby, czasy i nazwy kroków/plików w bramkach client-, frontend-, bridge- i rust-*, poprawić niezgodności i wpisać wynik do raportu; albo jawnie zapisać w raporcie, że przegląd tekstów nie był wykonany i dlaczego, z zgodą orkiestratora, bo K1 tego wymaga. Obecny raport twierdzi tylko, że polecenia są mechanicznie pokryte, co nie zamyka K1.

## Zgodność z kryteriami poza K1
Brak wad w zakresie tematu w zmienionych plikach. Zmiany są spójne z CI i przechodzą testy oraz mutację.

## TESTY
Node 757/757, bramki 67/67, actionlint rc 0, KOD-EN rc 0 (0 trafień), git diff --check rc 0, cargo --list 293/210/35x6/83/118 zgodnie z opisem. Worktree eval-ISY-NIEAKTUALNE-20261231-r1 i katalog target usunięte.

## BLOKADY
Brak blokad technicznych. Pełnego przebiegu testów klienta (11 min) nie uruchomiono. Liczby potwierdzono listą wykonań (`--list`), nie przebiegiem, zgodnie z dispatchem.

## RUNDY
1/10 (ocena Evaluatora, runda 1).

## NASTĘPNY KROK
Operator: domknąć K1 (przegląd tekstów opis/powod/tylkoCI albo jawne zapisanie braku przeglądu). Potem ponowna ocena Evaluatora (runda 2) na nowym SHA. Dopiero po K1 zgodnie z kontraktem możliwy Final Control.

DEPLOY/PUSH: NIE WYKONANO
