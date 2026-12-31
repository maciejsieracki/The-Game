# 10-operator-r1 — R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-OPISY-NIEAKTUALNE-20261231
GOAL: Opisy w tools/bramki-przed-push.map.json zgodne z poleceniami i z CI, pilnowane testem tam, gdzie da się mechanicznie.
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-opisy, gałąź claude-wip/d5-opisy, baza 933e2049b34e2f4f6d521c07ae4ca2ddbd4c52a2. Commit zawiera allowlistę: tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, katalog runu (SHA: `git log -1 claude-wip/d5-opisy`). Nie zmieniono gra/, nie pushowano, nie mergowano.

## Pomiar PRZED
- Gate client-testy (map) miał jedno polecenie: `cargo test --locked --all-targets --no-fail-fast`. CI (rust-lint.yml, job client-tests) ma dwa kroki od commitu 27047333e1 (D5-94): `-- --skip "bridge::"` oraz `--test engine_bridge_renderer "bridge::"`.
- Pomiar `cargo test --all-targets -- --list` (2026-12-31): 293 wykonań testów, w tym 210 testów mostu = 35 testów x 6 binarek (`#[path = "../../engine/src/bridge.rs"]`, potwierdzone grepem: save_load_client, siege_battle_client, bunt_oblezenie_silnik, advance_turn_cpu_snapshot, engine_bridge_renderer, r3d_bitwa_dto_playback).
- Opis client-testy twierdził, że testy mostu są w „szesciu binarkach” i nie odnosił się do kroku CI; lokalna bramka wykonywała więc testy mostu sześć razy, czego CI już nie robi.
- Test K2 (istniejący) na HEAD przechodzi, bo rozbieżność nie była opisana ani sprawdzana dla tego polecenia.

## K1 — spis niezgodności
1. client-testy: polecenie lokalne nie odpowiada dwóm krokom CI (testy mostu 6 razy zamiast 1). Poprawione (K2).
2. rust-lint.yml: dwa wpisy `rozbieznosci` opisywały tę różnicę jako wyjątek. Po zmianie polecenia różnica znika, więc wpisy usunięte (inaczej test K2 zgłosiłby je jako nieaktualne).
3. Polecenie po zmianie musi zawierać separator `--` przed `--skip` (CI: `cargo test ... -- --skip "bridge::"`). Pierwsza wersja poprawki tego nie miała; test K2 to wykrył.
4. Parser testu K2 (`checkOf`) porównuje argv po podziale na białe znaki i nie zdejmuje cudzysłowów: `"bridge::"` w CI nie równało się `bridge::` w mapie. Poprawione w test file (cudzysłowy zdejmowane tylko przy porównaniu argv; zakres sprawdzania (`tools|tests`) nadal z surowych tokenów, bo zdjęcie cudzysłowów w zakresie objęło linię `node "tools/dom-harness/$h.mjs"` w frontend-v2.yml, której wcześniej test nie sprawdzał).
5. frontend-v2-testy-node: opis i rozbieżność („bez check-frontend-ci-paths.test.mjs”) zgodne z poleceniem i z frontend-v2.yml (`find src tools -name '*.test.mjs'`, krok CI nie wyklucza pliku strażnika; plik ma osobną bramkę frontend-ci-sciezki-testy). Bez zmian.
6. Pozostałe wpisy: test K2 (wszystkie polecenia cargo/node/actionlint wszystkich workflow z lokalnymi bramkami vs. bramki lub udokumentowane rozbieżności) przechodzi po zmianach, więc niezgodności poleceń są mechanicznie pokryte. Nie zrobiono ręcznego przeglądu każdego tekstu `opis` (ok. 100 wpisów): czasy i liczby w opisach („pomiar ... s real”) nie są weryfikowalne bez pełnych przebiegów i nie były re-mierzone poza opisanym powyżej pomiarem liczby wykonań.

## Zmiany
- tools/bramki-przed-push.map.json: client-testy — `opis` (dwa kroki CI, pomiar liczby wykonań, D5-94); `polecenia` = dwa polecenia zgodne z CI (`--all-targets --no-fail-fast -- --skip bridge::`, `--test engine_bridge_renderer bridge::`); usunięte dwa wpisy `rozbieznosci` z rust-lint.yml.
- tools/bramki-przed-push.test.mjs: `checkOf` zdejmuje cudzysłowy z argv przy porównaniu (zakres bez zmian); nowy test „D5-94: client-testy runs the two CI steps ...” (K3): polecenia gate = kroki CI z rust-lint.yml (tekst kroków w pliku), sześć binarek z `#[path]` na bridge.rs, w tym engine_bridge_renderer.rs.

## Pomiar PO
- Lokalna bramka client-testy: krok 1 wykonuje 83 testy (293 − 210), krok 2 wykonuje 35 testów mostu raz. Razem 118 wykonań zamiast 293 (210 testów mostu zamiast 6 x 35 → 35).
- Czas całości nie był re-mierzony (pełny przebieg client-testy trwa ~11 min; w tej bramce nie uruchamiano go, zgodnie z zakazem natywnej aplikacji i brakiem wymogu czasu w dispatchu). Opis zachowuje wcześniejszy pomiar oznaczony jako sprzed zmiany.

## TESTY
- K3 mutacja: usunięcie `--` i `--skip` z polecenia client-testy w mapie → fail testów „K2: every cargo, node and actionlint ...” i „D5-94: client-testy ...”. Mapa przywrócona; po przywróceniu 67/67 zielone.
- `node --test tools/bramki-przed-push.test.mjs`: 67 tests, 67 pass, 0 fail (przed zmianami: 66 pass, z tego test K2 na HEAD przechodzi).
- K4 `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 757 tests, 757 pass, 0 fail, 0 skipped (rc 0).
- K4 `node tools/i18n/check-new-code-en.mjs --mode error --base 933e2049b34e2f4f6d521c07ae4ca2ddbd4c52a2 --push`: 0 hit(s), 0 warning(s), rc 0.
- K4 `actionlint .github/workflows/*.yml`: rc 0.
- K4 `git diff --check`: rc 0.
- Cargo (pomiar): `cargo test --locked --all-targets --no-run` rc 0 w CARGO_TARGET_DIR=.../wt-opisy/.target (dispatch: CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0). Katalog .target usunięty po bramce (dispatch).

## BLOKADY
Brak blokad technicznych. Notatka: pełnego przebiegu testów klienta (11 min) nie uruchomiono; poprawność kroków potwierdzono listą wykonań i testem K2/K3, nie przebiegiem.

## RUNDY
1/10 (runda 1 tematu; limit 10).

## NASTĘPNY KROK
Evaluator: przegląd diffu claude-wip/d5-opisy (dwa pliki + raport), weryfikacja pomiaru 210 → 35 bridge wykonań i zgodności z rust-lint.yml. Potem Final Control. Integracja i merge przez orkiestratora po READY.

DEPLOY/PUSH: NIE WYKONANO
