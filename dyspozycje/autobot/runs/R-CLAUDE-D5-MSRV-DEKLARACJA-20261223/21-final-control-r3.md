> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 21-final-control-r3 — R-CLAUDE-D5-MSRV-DEKLARACJA-20261223 (runda 3/5)

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MSRV-DEKLARACJA-20261223
GOAL: Każdy crate deklaruje najniższą wersję Rust, na której naprawdę się buduje, i CI wykrywa, gdy kod zacznie wymagać nowszej.
ZMIANY/COMMIT: Badany stan e45391da59cef046e0ea84f925454c1bf4a90980 (gałąź claude-wip/d5-msrv). Runda 3: bd2a31131 (kod: rust-port/engine/src/bridge.rs, Cargo.toml renderera i src-tauri, rust-port/view-model/tests/pin_vectors.rs, dopisek w 00-dispatch.md), a29c00e93 (komentarze w Cargo.toml), e45391da5 (raport obrony 20-obrona-r3.md). Pliki poza dyspozycje/ w zakresie f582caab4..e45391da5: 18, wszystkie w allowliście rund 1–3. FC nie zmienił kodu i nie commitował. Worktree FC usunięty po pomiarach; logi bramek w /tmp/claude-0/s/978716030049/scratchpad/fc-msrv-r3-logs/.
TESTY: Szczegóły w sekcjach 2–4. Skrót: cargo +1.88.0 check --locked 10/10 rc0 (wszystkie crate'y z listy K3, w tym src-tauri i gpu3d, renderer i gpu); clippy --all-targets -D warnings 9/9 rc0 na 1.100.1 (jak CI) i 9/9 rc0 na stable 1.97; fmt --check 6/6 rc0; testy bridge_contract (3 testy session_generation_tests), view-model (pin_vectors 18), client, src-tauri (render_payload 3, input_calls_are_counted_and_traced 1) rc0; strażniki i actionlint rc0. Jedyny czerwony wynik to zamierzony: engine --all-targets na 1.88 pada na E0716 w tests/p6_forced_war_g2.rs:151:40 (D3, poza bramką, udokumentowane w msrv.yml).
BLOKADY: Brak blokad wykonania bramek. Niezmierzone lokalnie (z powodem): K7 (przebieg CI po pushu przez dział), Windows na 1.88, pełny job msrv.yml z npm build frontendu. Lista w sekcji 6.
RUNDY: 3/5. Po tej rundzie: PASS-WITH-NOTES, Obrona nie musi wykonywać kolejnej rundy. Punkty 2, 4, 5 i F-1 wymagają decyzji człowieka.
NASTĘPNY KROK: Orkiestrator: (a) decyzja w sprawie zarzutów 2, 4, 5 i uwagi F-1; (b) przy integracji oceniać zakres f582caab4..e45391da5 albo przepiąć temat na wip (zarzut 5). FC nie integruje ani nie pushuje.
DEPLOY/PUSH: NIE WYKONANO

## 1. Orzeczenia per zarzut

1. NAPRAW. Poprawka wykonana w a29c00e93 i zgodna z pomiarem (clippy 1.100.1, -W clippy::chunks_exact_to_as_chunks, liczba unikalnych miejsc): renderer lib domyślnie 23, renderer --all-targets 49, src-tauri lib 2, src-tauri --features gpu3d --all-targets 34. Komentarze w rust-port/renderer/Cargo.toml:21-34 i src-tauri/Cargo.toml:41-53 podają konfigurację. Brak ustaleń.

2. DO DECYZJI CZŁOWIEKA. Zarzut trafny co do faktu: rust-port/client/.cargo/config.toml:3, rust-port/renderer/.cargo/config.toml:3 i rust-port/spike-gpu-embed/.cargo/config.toml:3 mówią „(1.87) from Cargo.toml”, a rust-version to 1.88 (rust-port/renderer/Cargo.toml:4, src-tauri/Cargo.toml:5). Nie wpływa na testy ani CI, a pliki są poza allowlistą R3. Decyzja orkiestratora: osobny temat albo rozszerzenie allowlisty. Obrona w odpowiedzi 2 podała błędne numery linii: „1.87.0” w rust-port/renderer/Cargo.toml są w liniach 60 i 72, nie 55 i 67. Treść tych notatek (P4-29 §2, P4-30 §2) jest poprawna.

3. NAPRAW. Komentarze nad [lints.rust] (rust-port/renderer/Cargo.toml:27-34, src-tauri/Cargo.toml:47-53) opisują zakres crate-wide zgodnie z pomiarem. Probe w osobnym crate: wpis [lints.clippy] chunks_exact_to_as_chunks = "allow" bez unknown_lints daje warning[E0602] unknown lint na 1.95.0 i stable 1.97; z unknown_lints = "allow" wynik to 0; na 1.100.1 wynik to 0 bez allow. Zawężenie wymagałoby #[allow(unknown_lints)] w plikach źródłowych, a te są poza allowlistą. Zawężenia w tym temacie nie wymagam. Zdanie „clippy older than 1.100” jest zgodne z pomiarem dla 1.95 i 1.97; 1.98–1.99 nie mierzono.

4. DO DECYZJI CZŁOWIEKA. Fakt potwierdzony: bd2a31131, a29c00e93 i e45391da5 mają w stopce obie linie, Co-Authored-By i Claude-Session (git log -1 --format=%B). Dispatch D5 („Nowe commity wyłącznie z Co-Authored-By”) i bramka rundy 3 („Trailer commitu wyłącznie…”) mówią inaczej niż atrybucja sesji, która wymaga obu linii. Stopka nie wpływa na kod. Decyzja: czy przepisać te trzy commity przed integracją. FC nie przepisuje.

5. DO DECYZJI CZŁOWIEKA (orkiestrator/FC). Fakty potwierdzone:
- git diff --name-only 570ff363 e45391da5 poza dyspozycje/ = 65 plików, w tym rust-port/engine/src/domain/playable.rs, rust-port/renderer/src/gpu/object_cache.rs, src-tauri/src/gpu3d/scene.rs, src-tauri/frontend-v2/src/viewRefresh.ts. Cudze zmiany wnoszą merge'e wip 4a5f1fb87, 4ef5487d8, f8f40b53c, 686fe3107, 8e1077256 (każdy ma 3 rodziców).
- f582caab4..e45391da5: 26 plików, z czego 18 poza dyspozycje/, wszystkie w allowliście.
- tools/i18n/check-new-code-en.mjs --base f582caab4 --head HEAD: 0 trafień (508 linii, 9 plików). Z bazą 570ff363: 277 trafień (25 moved, 47 plików).
Rekomendacja FC: oceniać f582caab4..HEAD albo przepiąć temat na wip. Wybór należy do orkiestratora.

F-1 (uwaga procesowa, DO DECYZJI CZŁOWIEKA, nie zarzut obrony). Dopisek „DOPISEK DZIAŁU D5 — RUNDA 3” w 00-dispatch.md wszedł tym samym commitem co zmiany kodu, których dotyczy (bd2a31131, 2026-12-24 01:13:36 +0000). W rundzie 2 dopisek był osobnym commitem przed raportem operatora (a5956943d). Orkiestrator powinien potwierdzić u działu, że dopisek R3 został wydany przed zmianami kodu. Nie wpływa to na wyniki pomiarów.

## 2. Kryteria końca (K1 z dispatchu i dopisków rund), mierzone na e45391da5

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: jedna wspólna wersja crate'ów portu; preferowane 1.87; jeśli zależność wymusza wyższą, przyjąć najniższą zmierzoną i opisać pakiet (dopisek D1: 1.88) | `cargo metadata --locked` (src-tauri): najwyższe rust_version zależności zewnętrznych = 1.88; darling 0.24.1, plist 1.10.1, time 0.3.55 (oraz time-core, time-macros), icu_* 2.3.x, serde_with 3.23.0 deklarują 1.88. `cargo +1.87.0 check --locked --ignore-rust-version`: engine rc0; src-tauri rc101, pierwszy błąd w icu_locale_core-2.3.0/src/data.rs:210 („let expressions in this position are unstable”). Preferencja 1.87 niespełniona, zgodnie z D1. | spełnione (1.88 jest najniższą zmierzoną wersją dla src-tauri; pakiet wymuszający: icu_locale_core 2.3.0) |
| K2: rust-version w engine i src-tauri; deklaracje zgodne; wyciszenie incompatible_msrv usunięte; clippy -D warnings zielone na stable | engine/Cargo.toml:8 = "1.88"; src-tauri/Cargo.toml:5 = "1.88"; `node tools/msrv-spojnosc.mjs` rc0 („8 crates and 2 workflow files use MSRV 1.88”); `grep -rn incompatible_msrv` w *.rs i *.toml: 0 trafień; `cargo +stable clippy --locked --all-targets -- -D warnings` 9/9 rc0 (patrz sekcja 3) | spełnione |
| K3: `cargo +1.88.0 check --locked` dla każdego crate'a z listy (engine, src-tauri domyślnie i gpu3d, client, view-model, i18n, renderer) | 10/10 rc0: engine (lib) 1m04s; engine --test bridge_contract; client; view-model; i18n; engine_inputs; renderer; renderer --features gpu; src-tauri 2m07s; src-tauri --features gpu3d 41s. src-tauri z placeholderem frontend-v2/dist (pusty index.html, katalog ignorowany przez .gitignore). | spełnione |
| K4: krok MSRV dla engine i src-tauri (--locked); permissions contents: read; concurrency; timeout; strażnik spójności deklaracji z testem | msrv.yml: joby declaration-guard, engine, src-tauri, libs; `permissions: contents: read`; `concurrency`; timeout-minutes 10/20/30/20; `cargo check --locked` (także --test bridge_contract, --features gpu3d). `node --test tools/msrv-spojnosc.test.mjs`: 11/11 pass. `actionlint` (1.7.12) na wszystkich workflow: rc0. | spełnione lokalnie (wykonanie w CI: K7) |
| K5: mutacje: ponowne użycie try_update → czerwony check na MSRV; usunięcie rust-version z jednego crate'a → czerwony strażnik | M1 (try_update w bridge.rs, `cargo +1.88.0 check --locked --test bridge_contract`): rc101, `error[E0658]: use of unstable library feature 'atomic_try_update'` w src/bridge.rs:35; po przywróceniu rc0, diff czysty. M2 (usunięta linia rust-version w rust-port/client/Cargo.toml, `node tools/msrv-spojnosc.mjs`): rc1, „[package] has no rust-version (expected "1.88")”; po przywróceniu diff czysty. Uwaga: pierwsza próba M1 celowała w lib i dała rc0, bo bridge.rs nie jest kompilowany w lib (tylko w testach przez #[path]). Ważny jest wynik powtórzony na celu bridge_contract. | spełnione |
| K6: zachowanie allocate_session_generation bez zmian; test monotoniczności i przepełnienia | `cargo +1.88.0 test --locked --test bridge_contract`: rc0; bridge::session_generation_tests 3/3 ok (generations_increase_by_one_from_the_stored_value, last_representable_generation_is_handed_out_once, exhausted_counter_reports_an_error_and_does_not_wrap). Równoważność z try_update wynika z przeglądu kodu (checked_add i compare_exchange_weak zwracają tę samą wartość i nie zmieniają licznika przy przepełnieniu), nie z osobnego porównania. | spełnione |
| K7: przebieg CI na gałęzi (po pushu przez dział); NIE WYKONANO w raporcie | Nie mierzalne lokalnie: wymaga pushu i uruchomienia workflow w CI. | niezmierzone (z powodu: push poza FC; nie jest DECISION_REQUIRED) |

## 3. Bramki z dispatchu i dopisków (wyniki)

- Clippy --all-targets -D warnings, 1.100.1 (jak CI): engine, view-model, client, i18n, engine_inputs, renderer, renderer --features gpu, src-tauri, src-tauri --features gpu3d: 9/9 rc0.
- Clippy --all-targets -D warnings, stable 1.97: te same 9 poleceń, 9/9 rc0.
- fmt: `cargo +stable fmt --all -- --check` w engine, view-model, client, engine_inputs, renderer, src-tauri: 6/6 rc0.
- Testy: bridge_contract rc0 (3 testy session_generation_tests ok); view-model rc0 (tests/pin_vectors.rs: 18 passed); client rc0; src-tauri `render_payload` rc0 (3 passed); src-tauri `--features gpu3d input_calls_are_counted_and_traced` rc0 (1 passed, zawiera asercje should_trace).
- D3: `cargo +1.88.0 check --locked --all-targets` w engine: rc101, `error[E0716]: temporary value dropped while borrowed` w tests/p6_forced_war_g2.rs:151:40. Zgodne z D3; test poza bramką, opisane w msrv.yml.
- Strażniki: `node --test` msrv-spojnosc 11/11; cargo-locked-check 18/18, guard rc0 (workflow=12 komend=49 Cargo.lock=8 naruszeń=0); rust-lint-coverage 13/13, guard rc0 (pokryte=7, wyjątek=1 dla spike-gpu-embed, brak=0); cargo-lock-wersje 9/9, guard rc0 (rozjazdów=0).
- actionlint rc0 (wszystkie workflow); git diff --check f582caab4 HEAD rc0; git diff --check bd2a31131~1 e45391da5 rc0.
- check-new-code-en: base f582caab4 → 0 trafień; base 570ff363 → 277 trafień (zarzut 5, potwierdzone).

## 4. Mutacje D4 i D5 w dispatchu

- D4 (M3): `cargo update -p ordered-float --precise 5.5.1 --offline` w src-tauri (rc0). Następnie `cargo +1.88.0 check --locked` (domyślnie) rc0, a `cargo +1.88.0 check --locked --features gpu3d` rc101: `ordered-float@5.5.1 requires rustc 1.90`. Cargo.lock przywrócony, diff czysty. Potwierdzono: ordered-float 5.5.1 deklaruje rust-version 1.90, 5.4.0 deklaruje 1.63 (odczyt z archiwum .crate w cache rejestru); pakiet wchodzi przez wgpu-hal tylko przy gpu3d.

## 5. Pomiary pomocnicze (zarzuty 1, 3 i odpowiedź o fetch_update)

- Liczby miejsc chunks_exact_to_as_chunks (clippy 1.100.1, -W nadpisuje allow; liczone po unikalnych spanach w JSON): renderer lib 23; renderer --all-targets 49; src-tauri lib 2; src-tauri --features gpu3d --all-targets 34. Zgodne z komentarzami.
- Probe try_update / fetch_update (crate testowy): try_update daje E0658 na 1.88.0 i 1.94.0, a działa na 1.95.0 i stable 1.97, zgodnie z komentarzem w bridge.rs. fetch_update daje warning „use of deprecated method … renamed to try_update” na 1.100.1, ale nie na stable 1.97 (kontener). Komentarz bridge.rs mówi „deprecated on current stable”, co jest prawdziwe dla toolchaina CI, nie dla 1.97 (uwaga F-2).
- Cytowania w odpowiedzi obrony: „1.87.0” w rust-port/renderer/Cargo.toml są w liniach 60 i 72 (nie 55 i 67).

## 6. Zakres, allowlista i rzeczy niezmierzone

- Zmiany poza dyspozycje/ w f582caab4..e45391da5 (18 plików, wszystkie w allowliście): .github/workflows/msrv.yml (nowy), .github/workflows/rust-renderer.yml; rust-port/client/Cargo.toml; rust-port/engine/Cargo.toml; rust-port/engine/src/bridge.rs; rust-port/i18n/Cargo.toml; rust-port/renderer/Cargo.toml; rust-port/renderer/tools/web_compare/engine_inputs/Cargo.toml; rust-port/spike-gpu-embed/Cargo.toml; rust-port/view-model/Cargo.toml; rust-port/view-model/tests/pin_vectors.rs; src-tauri/Cargo.lock; src-tauri/Cargo.toml; src-tauri/src/gpu3d/mod.rs; src-tauri/src/lib.rs; src-tauri/src/render_payload.rs; tools/msrv-spojnosc.mjs; tools/msrv-spojnosc.test.mjs.
- Brak zmian w gra/, WERSJE.md, rust-engine.yml i frontendzie. Jedyna zmiana w Cargo.lock to przypięcie ordered-float 5.4.0 (D1/D4).
- Niezmierzone, z powodem: K7 (CI po pushu, poza FC); pełny job msrv.yml w CI (npm ci i npm run build; lokalnie frontend zastąpiony pustym index.html, bo cargo check nie zależy od treści); Windows na 1.88 (dispatch: napisać wprost, nie zmierzono; msrv.yml działa na ubuntu); job msrv w rust-renderer.yml z testami gpu na lavapipe (poza K3); spike-gpu-embed (poza listą K3, nie budowany, komentarz „1.87 not enough” niezmierzony); testy renderera bez GPU na 1.88 (poza K).

## 7. Uwagi nienaprawcze (nit)

- F-2 (rust-port/engine/src/bridge.rs, komentarz przy next_session_generation): „deprecated on current stable” doprecyzować do „deprecated on Rust 1.100” (zmierzone). Nie wymaga rundy.
- F-3 (raport obrony 20-obrona-r3.md, odpowiedź 2): numery linii 55 i 67 zamienić na 60 i 72.
