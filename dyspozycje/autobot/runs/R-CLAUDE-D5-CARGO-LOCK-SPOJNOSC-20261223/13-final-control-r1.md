# 13-final-control-r1 — R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223
GOAL: każda komenda cargo w CI rozwiązująca zależności używa zapisanego Cargo.lock; strażnik tools/cargo-locked-check.mjs wykrywa brak --locked i nieaktualny lockfile; zmiany tylko w allowliście.
ZMIANY/COMMIT: badany stan 38b00ff3fc06bf9b5eed8ab4b8760edb2e40d914 (gałąź claude-wip/d5-cargo-lock). Baza 95a54afbbe09fe5a4c3abd611211b694bb30f7ab jest przodkiem (merge-base = baza). Zakres (git diff --name-only): .github/workflows/cargo-locked.yml (nowy), .github/workflows/rust-engine.yml (4 komendy cargo: clippy i bench --no-run, Linux i Windows), .github/workflows/tauri-windows.yml (1 linia: `-- --locked`), tools/cargo-locked-check.mjs, tools/cargo-locked-check.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-D5-CARGO-LOCK-SPOJNOSC-20261223/00-dispatch.md (d8fa59015). Wszystko w allowliście. Cargo.lock bez zmian. Brak zmian w gra/. git diff --check 95a54afbb..38b00ff3f: exit 0. Commity: d8fa59015, da194181c, 38b00ff3f.
TESTY: patrz tabela K1–K6 i bramki niżej.
BLOKADY: (a) K6 (przebieg CI na gałęzi) NIE WYKONANO — zgodnie z regułami nie ma pushu; (b) zarzut 2 (wartość trailera Co-Authored-By) — DO DECYZJI CZŁOWIEKA; (c) pliki runu 10/11/12 i lockdiff-before.txt są nieśledzone w gałęzi (git status w wt-cargo-lock) — nie wchodzą do commita, decyzja orkiestratora; nie czytałem treści katalogu raportów (zgodnie z zadaniem).
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator: (1) decyzja o wartości trailera (zarzut 2); (2) decyzja, czy pliki runu mają trafić do commita (zarzut 3 i raporty 10–12). Kod nie wymaga kolejnej rundy. Integracja i push wyłącznie po osobnej autoryzacji właściciela; agenci nie pushują i nie uruchamiają CI.
DEPLOY/PUSH: NIE WYKONANO

## Pomiary (baza i stan badany)

Baza 95a54afbb, nowy strażnik skopiowany do worktree bazy (red-check):
- `node tools/cargo-locked-check.mjs` → exit 1, 5 naruszeń: rust-engine.yml:83, :87, :193, :197 (brak --locked) oraz tauri-windows.yml:62 (cargo tauri: brak --locked po `--`). To pokrywa się z reconem z dispatchu.
- `cargo metadata --locked` dla 7 lockfile'ów w bazie: exit 0 dla wszystkich. Lockfile nie wymaga zmiany.

Stan 38b00ff3f (worktree /tmp/claude-0/s/978716030049/scratchpad/fc-O-LOCK-SPOJNOSC-20261223-r1):
- `node --test tools/cargo-locked-check.test.mjs` → tests 18, pass 18, fail 0, exit 0.
- `node tools/cargo-locked-check.mjs` → `workflow=5 komend-cargo=26 Cargo.lock=7 naruszeń=0`, exit 0.
- `actionlint` na rust-engine.yml, tauri-windows.yml, cargo-locked.yml → exit 0.
- `git diff --check 95a54afbb 38b00ff3f` → exit 0.

Mutacje strażnika (kopie w scratchpadzie, nie git checkout):
- M1: moduł sprzed poprawki (da194181c) + nowe testy → tests 18, pass 14, fail 4; not ok 13, 14, 15, 16; exit 1. Zgodne z zarzutem 1.
- M2: bieżący moduł z wyłączonym `unwrap()` → not ok 14 i not ok 16; pass 16, fail 2; exit 1.

Tauri CLI: `cargo tauri` nie jest zainstalowany na tej maszynie. Składnię potwierdziłem z kodu źródłowego przypiętej wersji 2.11.5 (tarball z crates.io, rozpakowany w scratchpadzie, nie uruchamiany): src/build.rs — pole `args` (Vec<String>) bez `last = true`, src/interface/rust/desktop.rs:259 — `build_cmd.args(&options.args)`. Czyli argumenty po `--` trafiają do `cargo build`. Instalacja w CI: tauri-windows.yml:58 `cargo install tauri-cli --version 2.11.5 --locked` (zgodna wersja).

Zakres komend cargo w workflow (grep po .github/workflows): wszystkie komendy rozwiązujące zależności mają --locked; poza zakresem zostają `cargo fmt` (rust-engine.yml:71, 119; rust-renderer.yml:69), `cargo --version` (rust-engine.yml:173; tauri-windows.yml:43). Żaden workflow nie używa form z zarzutu 1 (opcje globalne przed podkomendą, ścieżka do binarki, wrappery). Żaden krok CI nie wywołuje cargo przez skrypty z .github/scripts ani tools/ (fmt-check-batches.sh wywołuje tylko fmt; tools/web_compare nie zawiera cargo).

Niezależna weryfikacja K5 (Python tomllib, 7 lockfile'ów): 92 nazwy pakietów rejestrowych/git mają więcej niż jedną wersję między lockfile'ami. Liczba zgadza się z zarzutem 3. Nie sprawdzałem treści pliku lockdiff-before.txt (katalog raportów nie był czytany).

## Tabela kryteriów końca (K1–K6 z dispatchu; brak dopisków rund w commitowanym dispatchu)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: wszystkie komendy cargo rozwiązujące zależności w .github/workflows mają --locked (tauri: po `--`) | grep po `run:` w 5 workflow: wszystkie resolving komendy zawierają --locked przed `--` (rust-engine: 74, 79, 83, 87, 94, 122, 126, 184, 189, 193, 197, 201; rust-renderer: 72, 75, 78, 88, 123; cargo install tauri-cli: 58 też z --locked). tauri-windows.yml:62 `cargo tauri build --bundles msi,nsis --ci -- --locked`, składnia potwierdzona w źródle 2.11.5. Guard na 38b00ff3f: naruszeń=0 | spełnione |
| K2: strażnik kończy się kodem != 0 z plik:linia dla komendy bez --locked; sprawdza `cargo metadata --locked` dla każdego śledzonego Cargo.lock z Cargo.toml; wyjątki jawne z powodem | Baza 95a54afbb: exit 1, 5 FAIL z plik:linia (83, 87, 193, 197; tauri 62). Head: exit 0, Cargo.lock=7 (wszystkie 7 śledzonych lockfile'ów mają Cargo.toml; `gra/` wykluczone w kodzie). EXCEPTIONS = [] | spełnione |
| K3: test z przypadkiem poprawnym i złymi: jednolinia, blok wieloliniowy, --locked w komentarzu, --locked po `--`, nieaktualny lockfile w kopii tymczasowej; test czerwienieje po zepsuciu (mutacja) | node --test: 18/18 pass, exit 0. Mapowanie: jednolinia test 2; blok test 3; komentarz testy 5–7; po `--` test 8; stale lockfile test 18 (tymczasowy katalog). Mutacje M1: fail 4 (not ok 13–16), M2: not ok 14, 16; oba exit 1 | spełnione |
| K4: osobny, krótki workflow albo krok CI; wyzwalacze .github/workflows/**, **/Cargo.toml, **/Cargo.lock poza gra/; uzasadnienie wyboru | Plik .github/workflows/cargo-locked.yml: osobny workflow; pull_request i push z paths: `.github/workflows/**`, `**/Cargo.toml`, `**/Cargo.lock`, `tools/cargo-locked-check*.mjs`, `!gra/**`; uruchamia `node --test` i `node tools/cargo-locked-check.mjs`; uzasadnienie w komentarzu nagłówka (wąskie paths w rust-engine.yml i tauri-windows.yml). actionlint exit 0 | spełnione (konfiguracja); skutek triggera na GitHub niezmierzony, patrz sekcja niemierzalne |
| K5: raport różnic wersji; lockfile zmieniany tylko gdy --locked zawodzi i minimalnie; bez ujednolicania wersji | git diff --name-only: brak Cargo.lock. Base: `cargo metadata --locked` exit 0 dla 7/7, więc zmiana nie była potrzebna. Niezależny pomiar: 92 nazwy z różnymi wersjami między lockfile'ami. Diff nie ujednolica wersji | spełnione |
| K6: przebieg CI na gałęzi, po pushu przez dział; w raporcie NIE WYKONANO | Pomiar niemożliwy na tym etapie (brak pushu, zakaz uruchamiania CI przez agentów) | NIE WYKONANO (zgodnie z K6) |

Bramki z dispatchu: test strażnika (18/18), strażnik na repo (exit 0), actionlint na zmienionych workflow (exit 0), git diff --check (exit 0). Bez pełnego cargo test, bo temat nie zmienia kodu Rust. Nie uruchamiałem natywnej aplikacji Tauri. CARGO_TARGET_DIR nie powstał (cargo metadata nie kompiluje), więc nie było czego usuwać.

Kryteria niemierzalne bez pushu: K6 (CI na gałęzi) oraz skutek triggera `paths` w GitHub Actions dla `!gra/**` (efekt widoczny dopiero po pushu).

## Zarzuty

1. NAPRAW (wdrożone w 38b00ff3f, zweryfikowane). Tezy zarzutu potwierdzone: w module da194181c `checkSegment` zwraca null dla `cargo -v build`, `cargo --quiet test`, `timeout 600 cargo test`, `/usr/bin/cargo build` (M1: nie przechodzą testy 13–16). Poprawka obejmuje pomijanie opcji globalnych z wartością (-C, -Z, --color, --config, --explain), basename ścieżki, wrappery timeout/time/nice. Testy 13–16 dodane, 18/18 pass. Uwaga nieblokująca (nie zgłoszona w zarzucie): `checkSegment` nie zdejmuje prefiksów `env`, `command`, `exec`, `sudo`. Przykład: `env CARGO_TERM_COLOR=always cargo build` → null (przepuszczone). Żaden workflow w repo tego nie używa (grep po .github). Zalecenie: osobny drobny follow-up, nie warunek integracji. Nagłówek strażnika mówi „każda komenda cargo", więc warto to dopisać do kodu lub do nagłówka jako znane ograniczenie.

2. DO DECYZJI CZŁOWIEKA. Teza „dispatch żądał trailera Co-Authored-By: Claude <noreply@anthropic.com>" jest fałszywa dla commitowanego 00-dispatch.md: grep po `co-authored|trailer|claude-session|noreply` daje brak trafień (exit 1). Wymóg trailera nie pochodzi z dispatchu. Odpowiedź zarzutu powołuje się na zlecenie orkiestratora rundy 1, którego nie ma w repo ani w treści tego zlecenia FC, więc nie mogę tego zweryfikować. Stan commitów: d8fa59015 ma `Co-Authored-By: Claude <noreply@anthropic.com>`; da194181c i 38b00ff3f mają `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz Claude-Session. Kod commitów nie jest zależny od tej wartości. Rozstrzygnięcie wartości należy do człowieka / orkiestratora. Treści 10-operator-r1.md nie sprawdzałem (zakaz czytania katalogu raportów).

3. NAPRAW (deklarowane; liczba zweryfikowana). Niezależnie policzone: 92 nazwy z różnymi wersjami między 7 lockfile'ami, zgodnie z odpowiedzią. Plik lockdiff-before.txt istnieje w katalogu runu, ale jest nieśledzony (git status) i nie wchodzi do commita. Jeśli ma być dowodem, orkiestrator musi go zacommitować albo wpisać pełną listę do raportu. Kod nie zależy od tego pliku.

## Ustalenia

Brak ustaleń wymagających poprawki przed integracją (defenseNeeded=false). Uwagi nieblokujące: (a) follow-up dla prefiksów env/command/exec/sudo w checkSegment; (b) decyzja o wartości trailera (zarzut 2); (c) decyzja o zacommitowaniu plików runu (zarzut 3); (d) K6 i skutek triggera na GitHub niemierzalne bez pushu.
