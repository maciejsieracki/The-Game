# RAPORT EVALUATORA — RUNDA 6/10 — R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224 (dział D3 SILNIK-DTO, poz. 38)
GOAL: front dostaje z silnika katalog statyczny (dane równe danym silnika, stałe i wartości wyliczane równe regułom weba na pinie 07d2fbd72); runda 6 domyka pełną bramkę na świeżo scalonym drzewie.

## ZMIANY/COMMIT

Brak zmian kodu i brak commitów. Oceniany commit: `b1a5249e45ecc8c7f318e0c517c9c0a0f469ec7a`. Pomiary we własnym worktree `kontrola/eval-G-STATYCZNY-DTO-20261224-r6` (usunięty, razem z katalogiem docelowym Cargo).

### Zakres rundy 6 (3167ed741a..b1a5249e45)

- `d25008d0be`: scalenie wip `b8f003a513`. `git merge-tree` pokazuje jeden konflikt, w generowanym `rust-port/engine/tests/suites/README.md`; `--remerge-diff` pokazuje zmianę tylko tego pliku. `generate.py` na HEAD zapisuje 0 plików. Konfliktów w kodzie nie było.
- `54a0de3a62`: `src-tauri/frontend-v2/src/main.nextArmy.test.mjs`, +2 linie (import atrapy i gałąź `get_static_catalog`). Mieści się w allowliście D2, asercje bez zmian.
- `b1a5249e45`: raport operatora.

Diff `b8f003a513..HEAD` obejmuje także pliki wspólnej gałęzi D3 (3985e1714: PREBATTLE, render_frame, render_payload, gpu3d i inne), dołączonej wcześniej z polecenia dispatchu r5. Tych linii nie oceniałem merytorycznie jako pracy tego tematu; pokrywa je pełna bramka. Znaczników konfliktu brak.

## TESTY (wszystko własnym uruchomieniem na b1a5249e45)

| Polecenie | Wynik |
|---|---|
| `npm ci`, `npm run build` w `src-tauri/frontend-v2` | RC 0, RC 0 |
| `node tools/bramki-przed-push.mjs --pelne` | **RC=0; 20 zielonych, 0 czerwonych, 0 niesprawdzonych** (w tym engine-testy, src-tauri-clippy, bridge-contract-cjs, i18n-kod-en, git-diff-check) |
| `cargo +1.100.1 test --locked --lib` (src-tauri) | 90 passed, 0 failed, 13 ignored |
| `cargo +1.100.1 test --locked --lib --features gpu3d` | 386 passed, 0 failed, 24 ignored |
| `node --test` wszystkich śledzonych `*.test.mjs` poza `gra/` (106 plików) | 1380 testów, 1375 pass, 0 fail, 5 skipped |
| `cargo +1.88.0 check --locked --all-targets` (engine, view-model) | RC 0, RC 0 |
| generator wektorów z pinu, `cmp` z `static_catalog_web_vectors.json` | identyczne |

Liczby z `30-operator-r6.md` potwierdzone.

### Mutacje (cofnięte z kopii, `git status` czysty)

| Mutacja | Wynik |
|---|---|
| dekoder: zaślepka zamiast błędu (`invalid()` bez `throw`) | `staticCatalogRead.test.mjs`: 4 czerwone, 5 zielonych |
| usunięty rekord `units.json` | `engine_data_matches_the_pin_record_by_record_...` czerwony (58/1) |
| zła epoka kosztu (`static_catalog_view.rs:738`, `row.epoka` na `None`) | `terrain_improvement_work_cost_matches_web_pin_for_every_key` czerwony (58/1) |

## USTALENIA DO NAPRAWY

1. KOD-EN niespełniony w liniach tematu (dispatch r5, zadanie 3, i stały zapis „komentarze wyłącznie po angielsku”). Bramka `i18n-kod-en` jest zielona, bo `tools/i18n/check-new-code-en.mjs` wykrywa tylko polskie znaki i krótką listę rdzeni, więc polskie zdania bez nich przechodzą (część linii ma znaki tylko w backtickach albo nie ma ich wcale). Linie do przetłumaczenia (pełne akapity wraz z wierszami kontynuacji):
   - `rust-port/engine/src/domain/static_catalog_view.rs`: 1, 5-14 (polskie wiersze nagłówka), 46, 50, 58, 256, 361-363, 810;
   - `rust-port/view-model/src/static_catalog.rs`: 83, 85, 89, 145;
   - `rust-port/engine/tests/static_catalog_contract.rs`: 1044;
   - `rust-port/engine/tests/static_catalog_gen_web_vectors.mjs`: 1-18, 72, 118, 198, 223, 254-255;
   - `src-tauri/frontend-v2/src/controller/staticCatalogRead.ts`: 2-3;
   - `src-tauri/frontend-v2/src/controller/staticCatalogRead.test.mjs`: 1;
   - `src-tauri/frontend-v2/src/controller/bridgeTypes.ts`: 128;
   - `src-tauri/frontend-v2/src/viewmodel/types.ts`: 244-247 (polska część komentarza, m.in. 246).
   Lista pochodzi z przeszukania po słowach, więc po poprawce trzeba przejrzeć te pliki w całości. Tylko komentarze: kodu, etykiet gry z `i18n-allow` i linii innych tematów (np. PREBATTLE w `bridge.rs:193-198`) nie ruszać. Po zmianie ponowić `i18n-kod-en`, fmt i testy dotkniętych plików.

## UWAGI (nie do naprawy w Obronie)

- Kryterium 00 K6: dekoder nadal nie sprawdza rekordów siedmiu sekcji danych (`staticCatalogRead.ts`, komentarz przy `decodeStaticCatalogResponse`; rzutowania w `main.ts`). Ograniczenie jest nazwane w kodzie i było już zapisane w Final Control r3 i r5; decyzja o przyjęciu należy do orkiestratora.
- Wip `5542828bea` jest 99 commitów przed scalonym `b8f003a513`. Próbny `git merge-tree` bez konfliktów; bramki tych commitów nie obejmują. W `frontend-v2` wip dodaje nowy `battlePanels/page.layer.test.mjs` i zmienia `testdata-gen.registry.json`; po integracji bramki trzeba powtórzyć.
- Siedem workflowów tylko-CI i natywna aplikacja Tauri: nie sprawdzone.

## BLOKADY

Brak.

## RUNDY

6/10.

## NASTĘPNY KROK

Obrona: ustalenie 1. Potem Final Control na końcowym commicie.

## DEPLOY/PUSH: NIE WYKONANO
