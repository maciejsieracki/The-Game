# 15-evaluator-r2 — R-CLAUDE-D5-BRAMKI-DYSK-20270101

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-DYSK-20270101
GOAL: Poz. 199: zużycie dysku przez bramki przed pushem (cargo target, node_modules, katalogi /tmp/civ-*): pomiar i automatyczne sprzątanie wyłącznie własnych plików.
OCENIANY COMMIT: 8d4e306271 (gałąź claude-wip/d5-bdsk); diff względem bazy 8169b5f0f6 = 12 plików, w tym 9 w `tools/**` i 3 w katalogu runu (allowlista zachowana, `gra/` nietknięte).

## ZMIANY/COMMIT
Ocena bez zmian w kodzie. Worktree oceny (`--detach 8d4e306271`) usunięty; `git worktree list` czyste. Raport zapisany w worktree tematu (untracked, jak 11-evaluator-r1.md).

## USTALENIA

1. K2 niespełnione dla `tools/gpu3d-filtr.mjs` — brak kontroli negatywnej dla sprzątania w `main`.
   - Plik:linia: `tools/gpu3d-filtr.mjs:393` (`tracker.cleanup();` w `finally`).
   - Mutacja (usunięcie tej linii, kopia pliku przywrócona, cmp-czysto): `node --test tools/gpu3d-filtr.test.mjs` → 23 pass, 0 fail. Test nie wykrywa braku sprzątania.
   - Oczekiwana poprawka: test na prawdziwej ścieżce `main` (np. wymuszony tmp przez `CARGO_TARGET_DIR` nieustawiony + kontrola: katalog obcy w tym samym tmpRoot przeżywa; usunięcie `tracker.cleanup()` czerwieni test), albo jawne wyjaśnienie, dlaczego ścieżka nie jest testowalna bez cargo.

2. K2 niespełnione dla `tools/bramki-przed-push.mjs` — hook przerwania nie ma testu czerwieniącego.
   - Plik:linia: `tools/bramki-przed-push.mjs:711` (`const uninstallAbort = installAbortCleanup(cargo);`).
   - Mutacja (zastąpienie przez `() => {}`, przywrócenie z kopii): `node --test tools/bramki-przed-push.test.mjs` → 84 pass, 0 fail. Brak testu SIGTERM dla tego wejścia.
   - Oczekiwana poprawka: test w stylu `check-new-code-en` (prawdziwe wejście CLI, katalog obcy przeżywa, SIGTERM/usunięcie hooka czerwieni), albo zawężenie K2 w raporcie z uzasadnieniem.

3. K1 tylko częściowo udokumentowane.
   - Raport operatora (14-operator-r2.md, sekcja pkt 2) mierzy jedną bramkę (`bridge-contract-engine`, cargo, 323 MB, po sprzątaniu 0 B) oraz `fixtures-generatory` (pkt 3). Brak tabeli „która bramka tworzy jakie katalogi, rozmiar, czy sprzątnęła” dla pozostałych bramek z mapy oraz dla `node_modules` i `/tmp/civ-*`, wymaganej przez K1. Zimny build gpu3d nie był mierzony (BLOKADY pkt 3).
   - Oczekiwana poprawka: tabela przed/po (bajty) dla każdej bramki długiej i krótkiej z mapy albo jawne zawężenie K1 do zmierzonych bramek w raporcie.

4. Weryfikacja zielona (potwierdzona samodzielnie):
   - `node --test tools/*.test.mjs` → 810/810 pass, 0 fail.
   - `node --test tools/i18n/*.test.mjs` → 127/127 pass, 0 fail. Razem 937, zgodnie z raportem operatora.
   - Bramka języka `node tools/i18n/check-new-code-en.mjs --mode error --base 8169b5f0f6 --head 8d4e306271` → 0 hit(s), 0 warning(s), rc 0.
   - `git diff --check 8169b5f0f6 8d4e306271` → czysto.
   - Mutacja `sprzatanie-biegu.mjs` (no-op w `cleanup`) → `sprzatanie-biegu.test.mjs` 3 pass / 5 fail (czerwieni; kontrola negatywna obecna dla trackera).
   - Mutacja hooka w `check-new-code-en.mjs` (wg operatora, potwierdzona w raporcie) → test abort czerwony.
   - Brak pozostałości `/tmp/bramki-cargo-*` (0 katalogów).

5. Obserwacje niebędące blokadą (nit / pre_existing):
   - `tools/i18n/check-new-code-en.mjs:1390` nadal wykonuje `fs.rmSync(workDir)` bezpośrednio, a tracker trzyma ścieżkę w `registered` aż do exit; brak szkody, ale podwójna ścieżka sprzątania.
   - Operator zgłasza, że SIGTERM nie przerywa synchronicznego biegu CLI (handler wykonuje się po `spawnSync`), więc proces kończy się własnym kodem. Test akceptuje to (`signal === null`). Pre-existing, poza K2.
   - `tools/fixtures-*` i `tools/rust-testy-po-lint.test.mjs:305,320` — poza zakresem, odnotowane przez operatora; zgodne z decyzją FC.

## TESTY
- Komendy powyżej, wyniki dokładne. Cargo nie uruchamiany przez ocenę (zmiany nie dotyczą kodu Rust; pomiar cargo z raportu operatora nie został powtórzony, bo wymaga ~5 min CPU i 323 MB).
- Po ocenie: `/tmp/bramki-cargo-*` = 0; worktree oceny usunięty.

## BLOKADY
- Brak blokad technicznych. Powody FAIL: pkt 1 i 2 (K2 wymaga, by cofnięcie sprzątania czerwieniło test, a dla gpu3d-filtr i bramki-przed-push tak nie jest); pkt 3 (K1 niepełne).

## RUNDY
2/10 (ta sama pętla, ten sam temat, bez zmiany ID). Przy FAIL: operator poprawia tylko wskazane pkt 1–3 na tej samej gałęzi; bez zmiany progów i wyników bramek.

## NASTĘPNY KROK
Operator r3: dodać testy czerwieniące dla `gpu3d-filtr` main i hooka `bramki-przed-push` (pkt 1–2) oraz tabelę K1 (pkt 3) albo zawężenie K1 z uzasadnieniem. Potem Evaluator r3, Final Control. Integracja do wip i push wyłącznie po osobnej autoryzacji właściciela.

## DEPLOY/PUSH: NIE WYKONANO
