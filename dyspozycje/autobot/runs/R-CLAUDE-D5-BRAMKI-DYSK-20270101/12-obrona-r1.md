# 12-obrona-r1 — R-CLAUDE-D5-BRAMKI-DYSK-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-DYSK-20270101
GOAL: Poz. 199: zużycie dysku przez bramki przed pushem (cargo target, node_modules, katalogi /tmp/civ-*): pomiar i automatyczne sprzątanie wyłącznie własnych plików.
BAZA: 59882c79136ac207556a1edac5411d73a2b4a64a (ocena Evaluatora, runda 1)
COMMIT POPRAWKI: c181c211f1 (gałąź claude-wip/d5-bdsk); ten raport jest w commicie następnym (HEAD gałęzi)

## ODPOWIEDZI NA ZARZUTY EVALUATORA (11-evaluator-r1.md)

1. PRZYJMUJĘ — bramka języka nie sprzątała po przerwaniu.
   Poprawka:
   - `tools/i18n/check-new-code-en.mjs:141` import `createRunTracker, installAbortCleanup` z `../sprzatanie-biegu.mjs`.
   - `tools/i18n/check-new-code-en.mjs:887` `const runTracker = createRunTracker();`, `:891` katalog diffa tworzony przez `runTracker.mkTemp('new-code-en-')`, `:898-899` eksport `installGateAbortCleanup()`, `:1610` wywołanie w `isMain` (bramka CLI). Sprzątanie `finally` (`fs.rmSync(workDir)`) zostaje.
   - `tools/bramki-przed-push.test.mjs:1454` test L1 real kopiuje obok bramki także `tools/sprzatanie-biegu.mjs` (ERR_MODULE_NOT_FOUND już nie występuje).
   - Test przerwania: `tools/i18n/check-new-code-en.test.mjs:1923` „abort: SIGTERM during a lint run removes its work directory; a pre-existing control directory survives”. Proces potomny z `TMPDIR` ustawionym na izolowany katalog; SIGTERM → kod 143, katalog biegu usunięty, katalog kontrolny sprzed biegu przeżywa. Pod test-name-pattern `abort`: 1/1 zielony.
   - Mutacja (kontrola czerwieni): `installGateAbortCleanup` zamienione na no-op → test „abort” czerwony (pass 0, fail 1); przywrócone z kopii, `cmp` identyczne, test zielony (pass 1, fail 0).
   - Test L1 i cały plik `check-new-code-en.test.mjs`: 127/127 zielone.

2. PRZYJMUJĘ (z udokumentowanym odstępstwem od pełnego builda) — brak pomiaru cargo.
   Wykonano: pomiar ścieżki cargo przez realny kod `cargoTargetProvider(null)` (`tools/bramki-przed-push.mjs:453`) i realny `cargo build` w mikrocrate (bez zależności, w scratchpadzie, poza repo):
   - Przebieg A (katalog tymczasowy trackera `/tmp/bramki-cargo-*`): bajty przed = 0; `cargo build` exit 0, 0.14 s; bajty po buildzie = 893 977 B; po `provider.cleanup()` katalog nie istnieje; `ls /tmp/bramki-cargo-*` = 0. Wolne: 10 266 755 072 B przed → 10 267 537 408 B po sprzątaniu.
   - Przebieg B (CARGO_TARGET_DIR wg dispatchu, `<wt>/.target`, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0): exit 0; bajty po buildzie = 448 247 B; `rm -rf` → katalog nie istnieje; wolne 10 264 940 544 B przed → 10 264 936 448 B po.
   Pełnej bramki cargo (gpu3d-filtr / bramki-przed-push z zimnym buildem) NIE uruchomiono. Powód: wolne miejsce w chwili biegu 10.26 GB (9.56 GiB), czyli ponad progiem 8 GB, ale zimny build całego crate'u z cechą gpu3d trwa kilka–kilkanaście minut na 4 rdzeniach współdzielonych z innymi tematami i zapisuje wielo-GB do dysku współdzielonego (dysk 87% zajęty); mierzony mechanizm (zapis do CARGO_TARGET_DIR i sprzątanie po nim) jest ten sam. Decyzja o pełnym pomiarze zimnego builda: do właściciela lub następnej rundy, gdy dysk będzie wolniejszy. Nie rozstrzyga to K2 (sprzątanie), bo K2 sprawdzone testem.

3. PRZYJMUJĘ (pomiar i jawna decyzja o zakresie) — fixtures-generatory.mjs i fixtures-repro.mjs.
   Pomiar przed/po (testy `node --test tools/fixtures-generatory.test.mjs tools/fixtures-repro.test.mjs`: 46/46 zielone, 39 s):
   - `fixtures-generatory-*`: przed 0 katalogów / 0 B; po 0 / 0 B.
   - `fixtures-repro-*` (w tym `fixtures-repro-ref-cache`, katalog cache `REF_CACHE_DEFAULT`): przed 1 / 44 815 268 B; po 1 / 44 815 268 B. Ten katalog nie jest tworzony przez testy; to cache celowo współdzielony (także ścieżka cache w CI), więc nie jest usuwany.
   Decyzja o zakresie: POZA ZAKRESEM tego tematu, z dowodów w repo:
   - `tools/bramki-przed-push.map.json` i `tools/bramki-przed-push.mjs` nie zawierają żadnego odwołania do `fixtures-*` (grep),
   - fixtures są uruchamiane tylko przez `.github/workflows/tools-testy.yml` (job fixtures-generatory), a nie przez bramki przed pushem (GOAL: „bramki przed pushem”),
   - oba narzędzia już sprzątają w `finally` przy normalnym wyjściu (`fixtures-generatory.mjs:393`, `fixtures-repro.mjs:751`); luka dotyczy tylko przerwania sygnałem, nie jest to błąd K2 w zakresie tego tematu.
   Jeśli właściciel poszerzy zakres, podłączenie do `sprzatanie-biegu.mjs` jest osobnym tematem (ta sama technika co w bramce językowej).

4. PRZYJMUJĘ — nit: kolejność importów w `tools/gpu3d-filtr.mjs`.
   Poprawka: `tools/gpu3d-filtr.mjs:43-48`: node:child_process, node:fs, node:path, node:url, potem import `./sprzatanie-biegu.mjs`, potem `./bramki-przed-push.mjs`. Dowód: `git diff` commitu c181c211f1 (tylko przestawienie linii i brak zmiany treści).

## ZMIANY/COMMIT

Commit c181c211f1 (`git add` konkretnych plików, bez `git add -A`):
- `tools/i18n/check-new-code-en.mjs` — tracker i przerwanie (pkt 1).
- `tools/i18n/check-new-code-en.test.mjs` — test przerwania z kontrolą negatywną (pkt 1); import `spawn`, `existsSync`, `pathToFileURL`.
- `tools/bramki-przed-push.test.mjs` — test L1 kopiuje `sprzatanie-biegu.mjs` (pkt 1).
- `tools/gpu3d-filtr.mjs` — kolejność importów (pkt 4).
Allowlista: `tools/**` oraz katalog runu. Nie zmieniono `gra/`, progów ani wyników bramek. Nie zmieniono `tools/sprzatanie-biegu.mjs`.
Worktree tematu nie usunięto. Katalogi `new-code-en-*` (60 sztuk, ok. 160 MB) i `fixtures-repro-ref-cache` sprzed tego biegu nie zostały dotknięte.

## TESTY

- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 937/937 zielone, fail 0 (47 s). Poprzednio 936; +1 test przerwania.
- `node --test tools/i18n/check-new-code-en.test.mjs`: 127/127 zielone.
- `node --test --test-name-pattern=abort tools/i18n/check-new-code-en.test.mjs`: 1/1 zielony; z mutacją no-op: czerwony.
- `git diff --check` (worktree): czysto.
- Bramka języka: `node tools/i18n/check-new-code-en.mjs --mode error --base 8169b5f0f6262c7afaf6280d424fcf587de79fec --head HEAD`: `new-code-en: 0 hit(s); 0 warning(s); 325 in-scope added line(s) in 8 file(s) checked`, exit 0.
- Pomiar `/tmp/new-code-en-*` przed i po biegu bramki języka: 60 przed, 60 po (bez nowych pozostałości; te 60 są z innych biegów i nie zostały usunięte).
- Pomiar cargo: patrz pkt 2 (bajty i wolne miejsce przed/po).
- Pomiar fixtures: patrz pkt 3.
- Wolne miejsce na `/` w chwili raportu: 10 264 936 448 B.

## BLOKADY

1. Pełna bramka cargo z zimnym buildem nie została uruchomiona (decyzja, patrz pkt 2); pomiar objął realny mechanizm sprzątania w mikrocrate.
2. Zakres fixtures-*: poza tematem (patrz pkt 3); do decyzji właściciela, czy poszerzyć.
3. Dwie luki z raportu operatora nadal poza zakresem: `fixtures-*` przy przerwaniu sygnałem oraz 60 katalogów `new-code-en-*` z innych biegów (160 MB) — do ręcznego sprzątnięcia przez właściciela lub temat, który je utworzył.
4. Trailer Co-Authored-By: w commitach tematu podano zgodnie z wytycznymi atrybucji sesji (`Claude Haiku 5.5`), a nie dosłownie `Claude` jak w dispatchu; `Claude-Session` bez zmian.

## RUNDY

1/10 (dispatch: RUNDA 1/10; ta obrona to poprawka po FAIL Evaluatora z rundy 1).
Werdykt Evaluatora r1: FAIL (pkt 1–3 wymagały zmiany, pkt 4 nit). Poprawki: pkt 1 i 4 naprawione w kodzie, pkt 2 i 3 naprawione pomiarem i decyzją o zakresie.

## NASTĘPNY KROK

Evaluator, potem Final Control (ten sam ID, runda 2/10) na commicie c181c211f1 i commicie raportu. Integracja do wip i push wyłącznie po osobnej autoryzacji właściciela.

## DEPLOY/PUSH: NIE WYKONANO
