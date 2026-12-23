# 13-final-control-r1: R-CLAUDE-D5-FMT-CLIPPY-WSZYSTKIE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FMT-CLIPPY-WSZYSTKIE-20261223
GOAL: Każdy utrzymywany crate w repo ma w CI kontrolę fmt i clippy z -D warnings, a nowy crate bez tej kontroli daje czerwone CI.
ZMIANY/COMMIT: stan 7a9ea044fa4c3d0de74061771ca38920b426984d (gałąź claude-wip/d5-fmt-clippy). Merge-base z bazą d2dfefdb9b2d36a45695c1b764474685419be0ce potwierdzony (baza = merge-base). Commity w zakresie: 1228c2ac0 (rustfmt, client), 05482f15f (clippy: client, src-tauri), 7a9ea044f (rust-lint.yml + straznik). Zakres = allowlista: .github/workflows/rust-lint.yml (nowy), tools/rust-lint-coverage.mjs, tools/rust-lint-coverage.test.mjs, rust-port/client/tests/{advance_turn_cpu_snapshot,empty_map_frame_rejection,engine_bridge_renderer,save_load_client}.rs, src-tauri/src/lib.rs, dispatch. Poza zakresem: git diff pusty dla gra/, rust-port/{engine,i18n,renderer,spike-gpu-embed,view-model}, src-tauri/src/gpu3d/**, src-tauri/src/render_payload.rs, wszystkich Cargo.toml/Cargo.lock, rust-engine.yml, rust-renderer.yml, tauri-windows.yml, frontend-v2.yml. git diff --check (baza..7a9ea044): rc 0.
TESTY: patrz sekcje "Pomiary" niżej.
BLOKADY: K6 (przebieg CI na gałęzi) niemierzalny w tej rundzie: wymaga pushu, którego FC nie wykonuje. Środowisko: host pod obciążeniem (load ~15 na 4 rdzeniach, wspólny z innymi tematami), czasy ścienne nieporównywalne, porównywać CPU (user).
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora (bez pushu i bez deployu) zgodnie z obiegiem; przed integracją wyczyścić śmieci opisane w uwagach N7.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty i odpowiedzi

Zarzuty: brak. Odpowiedzi: brak. Brak zarzutów do orzeczenia (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA nie dotyczy).

## Pomiary (toolchain cargo +1.100.1, zgodny z CI; fmt dodatkowo na 1.97.0 - rc 0 dla view-model, client, src-tauri)

Flagi jak w rust-lint.yml: `cargo fmt --all -- --check`, `cargo clippy --locked --all-targets -- -D warnings`, src-tauri także `--features gpu3d`. Wszystkie clippy PO: 0 ostrzeżeń w logach.

K1 — tabela 7 crate'ów (PRZED = baza d2dfefdb, PO = 7a9ea044):

| crate | kontrola w CI PRZED | fmt PRZED | clippy PRZED | kontrola w CI PO | fmt PO | clippy PO |
|---|---|---|---|---|---|---|
| rust-port/engine | rust-engine.yml:71 fmt, :83 clippy (job linux) | rc 0 (0 diff) | nie mierzono osobno: źródła identyczne w bazie i PO (git diff pusty) | bez zmian: rust-engine.yml | rc 0 | rc 0 (315 s wall, 239 s user) |
| rust-port/i18n | rust-engine.yml:119 fmt, :126 clippy --locked | rc 0 (0 diff) | nie mierzono osobno (j.w.) | bez zmian: rust-engine.yml | rc 0 | rc 0 (4.7 s / 4.3 s) |
| rust-port/renderer | rust-renderer.yml:69 fmt, :72 clippy, :75 clippy gpu | rc 0 (0 diff) | nie mierzono osobno (j.w.) | bez zmian: rust-renderer.yml | rc 0 | rc 0 default; rc 0 gpu (32 s / 74 s) |
| rust-port/view-model | brak | rc 0 (0 diff) | rc 0 (ponowiony po touch plików, nie cache; 5.4 s) | rust-lint.yml:81 fmt, :84 clippy (job view-model) | rc 0 | rc 0 (20.6 s / 12.1 s) |
| rust-port/client | brak | rc 1 (2 diff: tests/advance_turn_cpu_snapshot.rs:29, tests/empty_map_frame_rejection.rs:1) | rc 101 (2 błędy unused import BridgeRequest: tests/save_load_client.rs:17, tests/engine_bridge_renderer.rs:23) | rust-lint.yml:108 fmt, :111 clippy (job client) | rc 0 | rc 0 (74 s / 56 s) |
| src-tauri | brak | rc 1 (te same 2 pliki client; cargo fmt --all w src-tauri obejmuje też path-dep client) | rc 101 default i gpu3d (1 błąd: incompatible_msrv, src/../../rust-port/engine/src/bridge.rs:34, rust-version 1.77.2 w src-tauri/Cargo.toml:5) | rust-lint.yml:158 fmt, :161 clippy, :166 clippy gpu3d (job src-tauri) | rc 0 | rc 0 default (343 s / 222 s); rc 0 gpu3d (72 s / 62 s) |
| rust-port/spike-gpu-embed | brak (nie w CI) | rc 0 (0 diff) | nie mierzono PRZED (źródła identyczne) | wyjątek w tools/rust-lint-coverage.mjs:29-33 | rc 0 | rc 0 default features (148 s / 123 s) |

Uwaga do PRZED: "nie mierzono osobno" dotyczy crate'ów, których źródła nie zmieniły się w tym temacie (git diff pusty), więc ich wynik PRZED = wynik PO z definicji. Pozostałe wyniki PRZED są zmierzone.

K1 wynik: spełnione. Tabela podaje kody wyjścia i miejsce kontroli w CI przed i po.

K2 — rust-lint.yml: view-model (job :59), client (:86), src-tauri (:113) mają fmt i clippy --locked -D warnings w jednym zadaniu. Istniejących kontroli nie zdublowano: engine, i18n i renderer zostają w rust-engine.yml i rust-renderer.yml. Wyzwalacze (pull_request i push) obejmują rust-port/{engine,i18n,renderer,view-model,client}/**, src-tauri/**, **/Cargo.toml, tools/rust-lint-coverage*.mjs i sam plik workflow. Lokalne path-deps sprawdzone grepem: client -> engine, renderer, view-model; src-tauri -> client, engine, view-model, i18n, renderer (optional); renderer -> view-model; engine -> view-model. Wszystkie są w wyzwalaczach. Biblioteki systemowe: job src-tauri instaluje podzbiór listy z tools/cloud-setup.sh:10 (patrz N1). actionlint: rc 0 dla rust-lint.yml i dla całego repo.
Wynik: spełnione.

K3 — spike-gpu-embed: nic w repo od niego nie zależy (żaden Cargo.toml nie ma path-dep na ten crate; jedyne odwołania to jego własne pliki i wpis w straźniku). Nie jest w żadnym workflow; rust-renderer.yml:31-33 wskazuje go jako spike RR-T1 wymagający decyzji właściciela, a nie jako porzucony. Wyjątek z powodem jest w tools/rust-lint-coverage.mjs:29-33, crate nie został usunięty.
Wynik: spełnione (wyjątek z powodem; porzucenie nie zostało udowodnione, uzasadnienie opiera się na braku użycia i decyzji właściciela, patrz N3).

K4 — straznik:
- node --test tools/rust-lint-coverage.test.mjs na HEAD: 13/13 pass, rc 0.
- node tools/rust-lint-coverage.mjs na HEAD: rc 0 (pokryte=6, wyjątki=1, brak=0).
- ten sam skrypt uruchomiony na drzewie BAZY (--root): rc 1, BRAK: rust-port/client, rust-port/view-model, src-tauri (czerwień na bazie).
- sztuczny crate rust-port/fake-crate/Cargo.toml dodany i zastagowany w osobnej kopii HEAD (bez commitu): rc 1, BRAK rust-port/fake-crate/Cargo.toml.
Wynik: spełnione.

K5 — naruszenia:
- Formatowanie: commit 1228c2ac0 (osobny), zmiana wyłącznie łamania linii i kolejności importu w 2 plikach testów; sprawdzone diffem, brak zmiany zachowania.
- Clippy: commit 05482f15f (osobny): usunięty nieużywany import BridgeRequest w 2 testach (zero zmiany zachowania); w src-tauri/src/lib.rs:14 `#[allow(clippy::incompatible_msrv)]` nad `#[path] pub mod bridge` (lib.rs:8). Wyciszenie zawężone do modułu bridge (nie crate). Powód: bridge.rs należy do rust-port/engine (poza allowlistą) i używa AtomicU64::try_update (stabilne 1.95) przy rust-version 1.77.2 w src-tauri/Cargo.toml:5; zmiana Cargo.toml też jest poza allowlistą. Trwała poprawka wymaga decyzji właściciela (opisane w komunikacie commita).
- gpu3d i render_payload.rs: nie zmieniane (git diff pusty). Naruszeń w src-tauri/src/gpu3d/** ani w render_payload.rs nie ma: clippy --features gpu3d PO rc 0, 0 ostrzeżeń. Nie trzeba wyjątku dla tych plików.
- Zakaz globalnego wyciszania: spełniony (brak #![allow] w crate).
Wynik: spełnione.

K6 — przebieg CI na gałęzi: NIE MIERZONO (wymaga pushu; zakaz). Wynik: niemierzalne w tej rundzie, zgłoszone osobno.

Bramki dodatkowe z dispatchu:
- cargo test --locked, client (zmieniony kod poza rustfmt): rc 0, 94 passed, 0 failed (674 s wall).
- cargo test --locked, src-tauri (zmieniony kod: atrybut w lib.rs): rc 0, 24 passed, 0 failed. Pierwsze uruchomienie zakończyło się RC 143 (SIGTERM) po 206 s w trakcie kompilacji, przyczyna nieustalona (obciążenie hosta); ponowione, rc 0.
- test strażnika 13/13, strażnik na repo rc 0, actionlint rc 0, git diff --check rc 0.
- Brak zmian w gra/, brak npm run build/dev w gra/, brak git add -A, brak zmian WERSJE.md.

## Uwagi (nie wymagają poprawki przed integracją)

N1 (nit): komentarz w rust-lint.yml (job src-tauri) mówi, że lista apt jest "ta sama co tools/cloud-setup.sh"; to podzbiór: brak jawnego libwebkit2gtk-4.1-0 (ciągnięty przez -dev), xvfb i xauth (potrzebne do testów z wyświetlaczem, job ich nie uruchamia). Dla clippy to wystarcza, ale komentarz jest nieścisły. Na tym hoście biblioteki są już zainstalowane, więc instalacja na czystym runnerze nie była odtwarzana.
N2 (nit): wyzwalacze nie obejmują **/Cargo.lock. Zmiana samego Cargo.lock nie uruchomi jobów (--locked). Taka sama konwencja jest w rust-engine.yml i rust-renderer.yml.
N3 (info): clippy zmierzony na 1.100.1, a CI używa dtolnay/rust-toolchain@stable, czyli nowszego stable z chwili uruchomienia. Nowsze lintery mogą dać nowe ostrzeżenia. Na 1.97.0 zmierzono tylko fmt (rc 0), clippy nie (pełna rekompilacja kosztowna).
N4 (info): cargo fmt --all w src-tauri formatuje też pliki rust-port/client, więc job src-tauri powtarza sprawdzenie formatowania klienta. Nie jest to błąd.
N5 (info): wyciszenie incompatible_msrv obejmuje cały moduł bridge (plik z rust-port/engine). Zawężone, zgodne z allowlistą. Dług techniczny pozostaje: AtomicU64::try_update vs rust-version 1.77.2.
N6 (info): jobs client i view-model nie instalują bibliotek systemowych. Na tym hoście działają, ale czysty runner nie był testowany (K6).
N7 (porządki, do zrobienia przez człowieka): mój skrypt pomiarowy błędnie zapisał 14 logów fmt do katalogu głównego systemu: /fmt-base-*.txt i /fmt-head-*.txt (po 7 plików, godz. 13:14-13:15). Repozytorium nie jest nimi dotknięte. Ich usunięcie zablokował mechanizm bezpieczeństwa przy usuwaniu wzorca w katalogu głównym, więc pliki pozostają. Do usunięcia ręcznie.
N8 (odchylenie od dispatchu): CARGO_TARGET_DIR ustawiłem na prywatny katalog /tmp/claude-0/s/978716030049/scratchpad/fc-LIPPY-WSZYSTKIE-20261223-r1.target zamiast wt-fmt-clippy/.target, żeby nie kolidować z blokadą cargo w worktree Operatora. Katalog usunięto po pomiarach.

## Zakres pracy FC

Worktree: /tmp/claude-0/s/978716030049/scratchpad/fc-LIPPY-WSZYSTKIE-20261223-r1 (detached 7a9ea044), baza: .../fc-LIPPY-WSZYSTKIE-20261223-r1-base (detached d2dfefdb), oba usunięte po raporcie. Logi pomiarów: /tmp/claude-0/s/978716030049/scratchpad/fc-LIPPY-WSZYSTKIE-20261223-r1-logs/. Nie czytałem katalogu raportów, nie pushowałem, nie mergowałem, nie tworzyłem PR, nie uruchamiałem natywnej aplikacji Tauri.

## Werdykt

PASS-WITH-NOTES. Tezy dispatchu potwierdzone na 7a9ea044: K1-K5 spełnione, K6 niemierzalne (zgłoszone). Uwagi N1-N6 nie blokują integracji. defenseNeeded=false.
