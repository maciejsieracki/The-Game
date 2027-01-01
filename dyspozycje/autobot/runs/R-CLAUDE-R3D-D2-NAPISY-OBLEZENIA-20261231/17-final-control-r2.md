# FINAL CONTROL, runda 2: R-CLAUDE-R3D-D2-NAPISY-OBLEZENIA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-NAPISY-OBLEZENIA-20261231
GOAL: okno map3d pokazuje nad obleganym miastem to samo co web (pin 07d2fbd72).
ZMIANY/COMMIT: stan oceniany b472b69b67452612f82c8479ef31c62fde303ba9. Merge-base z e42bc9cf781b87836a7b83613d75d25bf7d20cee to e42bc9cf. 21 plików, wszystkie w allowliście (src-tauri/src/gpu3d, rust-port/renderer/src/labels, locales, katalog runs tematu). siege_tests.rs i testdata/city-attack.json bez zmian. Kodu nie poprawiałem i nie commitowałem.

## Zarzuty

**1. Język napisu: NAPRAW (zarzut zasadny). Naprawa jest w 74acdf8a7b, sprawdzona, nic więcej do zrobienia.**
- `title_of` (siege_labels.rs:51-52) to `settings::window_title(stored, "siege-label-title")`.
- Tytuł jest ustawiany w mod.rs:398 (create_and_spawn), mod.rs:465 (po set_language_setting) i mod.rs:479 (system_language_changed, tylko bez wyboru). Rysuje go runtime.rs:882.
- Podane w odpowiedzi numery linii się zgadzają.
- Mutacje powtórzone: stara reguła daje 1 czerwony (left "OBŁĘŻENIE", right "UNDER SIEGE"); "wybór nie dociera do tytułu" daje 3 czerwone. siege_label: 6 passed.
- Ograniczenie z odpowiedzi jest prawdziwe. SYSTEM_LANGUAGE jest prywatne w settings.rs, ustawia je tylko komenda z AppHandle, a tauri ma `features = []` (bez "test") i nie ma dev-dependencies. Tej części zarzutu (test systemu PL/EN dla napisu) nie da się zrobić w allowliście, więc tę część ODDALAM.
- Polski system bez wyboru daje "OBŁĘŻENIE" przez tę samą funkcję (`window_title_for(None, Some("pl"), …)`, test w settings.rs dla kluczy okien). Natywnie NIE_ZMIERZONO.
- Reguła zgadza się z decyzją A dla tytułów okien 3D (c2491a2e2a, przodek stanu ocenianego). Web ma tylko PL, a przy polskim wyborze lub systemie port pokazuje tekst z webu.

**2. Tabela i komentarz: NAPRAW (zarzut zasadny). Naprawa wykonana i sprawdzona.**
- tabela.md:26 (wiersz 22) i uwaga "Język" (od linii 35) opisują regułę wybór, system, EN.
- Zdania "okno natywne tego języka nie zna" i komentarza przy ENGLISH już nie ma.
- Odwołanie do labels/style.rs:90 (R4_REASON_DROGA, literał PL) jest prawdziwe.

## Kryteria końca

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: tabela.md (element, web plik:linia, przed i po, ZROBIONE/RÓŻNICA/BRAK) | odczyt tabela.md: 22 wiersze z tymi kolumnami; linie main.ts 17565-17625 i worldOverlayLayer.ts sprawdzone przez `git show 07d2fbd72` | spełnione |
| K2: zrzuty port (offscreen) i web (Chromium) obok siebie, z bliska i z daleka, różnice wypisane | obejrzane porownanie-web-port.png i web-mgla.png; zrzuty portu wygenerowane ponownie (`CIV_GPU3D_SIEGE_LABEL_DIR`, near/far) są zgodne z dołączonymi; różnice w tabeli i uwagach. Zrzutu web nie budowałem ponownie | spełnione |
| K3a: napis pojawia się i znika ze stanem oblężenia | `cargo test --features gpu3d --lib siege_label`: 6 passed, adapter GPU obecny (0 SKIPPED) | spełnione |
| K3b: mgła jak web | web `refreshSiegeHtmlLabels` (main.ts:17565-17568) nie sprawdza mgły; test `..._under_the_fog_as_the_web` zielony. Sformułowanie dispatchu "nie zdradza" przeczy webowi, port robi jak web | spełnione (jak web) |
| K3c: test przez listę okna czerwienieje po cofnięciu | mutacja: usunięte wywołanie `siege_label_batches` w `frame_billboards`; testy listy, obrazu i przerysowania FAILED (left 0, right 1) | spełnione |
| K4a: istniejące testy nieusunięte i nieosłabione | `git diff e42bc9cf HEAD`: z testów tylko nowy plik siege_label_tests.rs; usunięte linie dotyczą wyłącznie kodu i komentarzy | spełnione |
| K4b: testy src-tauri | `cargo test --features gpu3d --lib`: 432 passed, 0 failed, 14 ignored | spełnione |
| K4c: clippy z cechą i bez | `clippy --all-targets --features gpu3d` i `--no-default-features`, `-D warnings`: kod 0 i 0 | spełnione |
| K4d: fmt, diff --check | `cargo fmt --check` (src-tauri, renderer) 0; `git diff --check e42bc9cf HEAD` (bez png) 0 | spełnione |
| K4e: frontend-v2 | typecheck, typecheck:harness, check, harness:i18n: 0; harness:i18n:mutate zielony w bramce frontend-v2-szybkie | spełnione |
| K4f: node --test (99 plików, jawna lista) | 953 testów: 945 pass, 7 skipped, 1 fail (locale-format.test.mjs:112, src/ui/perfReport.ts). Ten sam fail na czystej bazie e42bc9cf; temat nie zmienia frontend-v2 | spełnione (czerwień bazy) |
| K4g: bramki-przed-push | `node tools/bramki-przed-push.mjs`: kod 0, szybkie zielone, czerwonych i niesprawdzonych brak; długich sam nie uruchamia | spełnione |
| K4h: crate'y dotknięte przez renderer i locales | renderer `test --features gpu`: 1023 passed, 0 failed, 3 ignored; renderer clippy 0; client test 293 passed i clippy 0; i18n test 6 passed | spełnione |
| R2: `git merge --no-ff` z e42bc9cf, bez rebase, konflikty z zachowaniem obu stron | fa0b5b2c25 ma rodziców beebbe7f49 i e42bc9cf78; `git show --remerge-diff`: w 3 plikach zachowane obie strony | spełnione |
| R2: bez zmian poza konfliktami i koniecznym dopasowaniem | po scaleniu tylko poprawka języka (zarzuty rundy 2) i raporty | spełnione |
| R2: strażnik test_gpu, jeśli jest w wip | `git ls-tree` na e42bc9cf i 546483fb5d: brak test_gpu.rs, warunek nie zachodzi | nie dotyczy |
| KOD-EN od bazy e42bc9cf | `check-new-code-en.mjs --base e42bc9cf… --head HEAD`: 0 hit, kod 0 | spełnione |
| Licznik poddania: BRAK, gdy silnik go nie daje | `git grep` prognozy poddania w engine i view-model (HEAD i 546483fb5d): brak; tabela wiersze 10-12 mają BRAK (D3-64) | spełnione |
| Próbne scalenia | `git merge-tree` z wip 546483fb5d i z claude-d2-testy-adapter-fc (c1c93a35e7): bez konfliktów tekstowych | spełnione (patrz uwaga 1) |

Nie zmierzone: natywne okno Tauri i Windows (zakaz uruchamiania, NIE_ZMIERZONO); bridge-contract-cjs (długa bramka CI, lib.rs bez zmian).

## Uwagi (nie wymagają poprawki w tej rundzie)

1. **Integracja, ważne dla orkiestratora.** Gałąź rust-port-wip/claude-d2-testy-adapter-fc (D2-42, jeszcze nie w wip) ma strażnika test_gpu.rs. Po złączeniu obu gałęzi testy `skips_go_through_the_one_helper` i `every_adapter_request_is_a_skip_site_or_fails_loudly` będą czerwone na siege_label_tests.rs:356-359 i :436-439 (własne linie SKIPPED zamiast `test_gpu::no_adapter`). Wynika to z kodu strażnika, testów na złączonym drzewie nie uruchamiałem. Temat integrowany jako drugi musi zamienić te dwa miejsca na `test_gpu::no_adapter(…)`. Teraz nie da się tego zrobić, bo modułu nie ma na tej gałęzi.
2. **Luka w testach.** Zastąpienie `title_of` regułą bez języka systemu (wybór, inaczej EN) zostawia 6/6 zielonych. Usunięcie mod.rs:479 też. Gałąź systemową napisu chroni więc tylko przegląd kodu. Zamknięcie luki wymaga dostępu testowego w settings.rs (poza allowlistą).
3. Trial merge z 546483fb5d sprawdziłem tylko tekstowo, bez kompilacji.

TESTY: jak w tabeli (Rust 1.100.1, cargo pod wspólną blokadą; CARGO_TARGET_DIR usunięty po bramkach; worktree kontrolny usunięty).
BLOKADY: brak.
RUNDY: 2/10.
NASTĘPNY KROK: push na rust-port-wip/claude-d2-napisy-oblezenia-fc i integracja orkiestratora, z uwzględnieniem uwagi 1.
DEPLOY/PUSH: NIE WYKONANO.
