STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-NAPISY-OBLEZENIA-20261231
GOAL: Okno map3d pokazuje nad obleganym miastem to samo co web (pin 07d2fbd72).

ZMIANY/COMMIT: oceniany `760faa38d753ccec9327c88b4bd7e056b4432924` (scalenie `fa0b5b2c25`, rodzice `beebbe7f49` i `e42bc9cf78`, potem raport Operatora). Baza zakresu `e42bc9cf781b87836a7b83613d75d25bf7d20cee`. Evaluator nie zmieniał kodu i nie commitował; dodał tylko ten raport (niezatwierdzony).

Zakres diffu względem bazy (19 plików: 9 kodu i locales, 10 w katalogu runu; diff kodu i locales przeczytany cały) mieści się w allowliście. `engine/src`, `gra/`, `.github/`, `siege_tests.rs`, `city-attack.json`, `object_batches_with_units` nietknięte. Istniejące testy nie usunięte ani nie zmienione.

Scalenie (`git show --remerge-diff`): trzy konflikty (dwa `common.ftl`, `gpu3d/mod.rs`), w każdym zachowane obie strony, poza konfliktami brak ręcznych zmian. Kompiluje się i przechodzi bramki.

## Kryteria końca (mierzone we własnym świeżym worktree na 760faa38d7)

1. `tabela.md`: PRAWDA co do układu i wzorca (`git show 07d2fbd72:gra/src/main.ts` 17565-17628 i 44270-44272 zgodne). Jedno uzasadnienie przestało być prawdziwe po scaleniu (ustalenie 2).
2. Zrzuty web i port, z bliska i z daleka, różnice wypisane: PRAWDA. Obejrzane `porownanie-web-port.png`; zrzuty portu odtworzone na drzewie scalonym (near, far; ramka 106.16 x 50.31 px, jak w tabeli). Zrzutu web nie renderowałem ponownie (pin bez zmian).
3. Pojawia się i znika ze stanem, test przez listę okna czerwienieje po cofnięciu: PRAWDA. Mutacja (usunięte `siege_label_batches` z `frame_billboards`): 5 z 6 czerwonych, m.in. lista (left 0, right 1) i obraz („near: no label”); szósty sprawdza tylko tytuł i płótno. Mgła: jak web, bez filtra.
4. Testy nie osłabione, bramki zielone: PRAWDA, poza jedną czerwienią bazy (niżej).

Licznik poddania: BRAK, czeka na D3-64 (bez zmian).

## Ustalenia (dla Obrony)

1. Język domyślny napisu rozjechał się z nową bazą. `src-tauri/src/gpu3d/siege_labels.rs:40-59`, `src-tauri/src/gpu3d/mod.rs:465` i `:475-481`.
   Scalony wip przyniósł (`c2491a2e2a`, decyzja A; nie było tego w bazie rundy 1) język systemu po stronie natywnej: tytuły okien 3D i paneli bez zapisanego wyboru idą za `settings::window_title` (wybór, potem system, potem EN), a `system_language_changed` je odświeża. Napis oblężenia bierze tylko zapisany wybór i nie ma go w `system_language_changed`. Skutek przy angielskim systemie bez wyboru: okno „Civ The Game - 3D map”, panele i `main` po angielsku, napis „OBŁĘŻENIE”. Dowód z kodu i z testu `without_a_choice_the_window_title_follows_the_system_language` (`settings.rs`); w oknie natywnym NIE_ZMIERZONO.
   Oczekiwana poprawka (w allowliście): język napisu liczony tą samą regułą co tytuły okien 3D (np. z `settings::window_title(chosen, "siege-label-title")`), ustawiany w `create_and_spawn`, po `set_language_setting` i w `system_language_changed`; przy polskim systemie i przy polskim wyborze zostaje tekst z webu; test dla systemu EN i PL bez wyboru oraz dla wyboru. Jeśli Obrona świadomie zostawia PL (web pokazuje tylko PL, napisy na płótnie renderera też są dziś po polsku), wystarczy ustalenie 2 z tym właśnie uzasadnieniem.
2. `tabela.md:35-36` mówi, że „okno natywne tego języka nie zna i pokazuje PL jak web”. W drzewie scalonym to nieprawda (`settings.rs`, `SYSTEM_LANGUAGE`). Poprawić uwagę „Język” i wiersz 22 (`tabela.md:26`) stosownie do wyniku ustalenia 1; komentarz `siege_labels.rs:40-41` także, jeśli zachowanie się zmieni.

## Uwagi bez działania w tej rundzie

- Czerwień bazy: `tools/i18n/locale-format.test.mjs`, „locale-only files carry the narrow mark...”. Odtworzona na `git archive e42bc9cf78` (7 pass, 1 fail); diff tematu w `src-tauri/frontend-v2` jest pusty. Do D5 przez orkiestratora.
- `test_gpu` nie ma w tej bazie ani w lokalnym `origin/rust-port-wip/civ3-claude-20261220` (`8f56964a3a`). Po wejściu D2-42 dwa pomijania w `siege_label_tests.rs:349-355` i `:427-432` trzeba przełączyć na `test_gpu::no_adapter`.
- Próbne `git merge-tree` z `8f56964a3a` (38 commitów przed bazą): bez konfliktu; te commity nie dotykają `src-tauri/src` ani `locales`. Bez fetch.

TESTY (worktree `eval-APISY-OBLEZENIA-20261231-r2`, Rust 1.100.1, cargo pod `flock`):
- src-tauri `cargo test --locked --features gpu3d --lib`: 432 passed, 0 failed, 14 ignored.
- `--lib siege_label -- --nocapture --test-threads=1`: 6 passed, bez `SKIPPED`.
- `cargo clippy --locked --all-targets -- -D warnings` z cechą `gpu3d` i bez: kod 0.
- `cargo fmt --check` (src-tauri, renderer), `git diff --check e42bc9cf78..HEAD`: kod 0.
- renderer: `labels_layout`, `labels_anchors`, `labels_scenes` (8, 7, 4 passed), `--lib labels` (3), clippy `--features gpu`: kod 0. `rust-port/i18n` `cargo test`: 6 passed.
- frontend-v2: `typecheck`, `check`, `build`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: kod 0. `node --test` (99 plików): 953, pass 945, skip 7, fail 1 (czerwień bazy, wyżej).
- `check-new-code-en.mjs --base e42bc9cf78 --head HEAD`: 0 trafień.
- `bramki-przed-push.mjs --base e42bc9cf78`: kod 0, 6 szybkich bramek zielonych; długie i „tylko CI” NIE URUCHOMIONE przez narzędzie (część wyżej osobno). `bridge_contract` niepotrzebny (`lib.rs` bez zmian).
- Mutacja listy okna: 5 z 6 czerwonych; plik przywrócony z kopii.
- Natywne okno i Windows: NIE_ZMIERZONO.
- `CARGO_TARGET_DIR` usunięty po bramkach.

BLOKADY: brak. Część licznika czeka na D3-64.
RUNDY: 2/10
NASTĘPNY KROK: Obrona (ustalenia 1-2), potem Final Control na tym samym ID i gałęzi.
DEPLOY/PUSH: NIE WYKONANO
