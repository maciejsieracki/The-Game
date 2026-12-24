# 13-final-control-r1 — R-CLAUDE-D5-CI-WERSJA-RUST-PRZYPIETA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WERSJA-RUST-PRZYPIETA-20261224
GOAL: zwykłe joby CI na jednej, jawnie zapisanej wersji Rust 1.100.1; joby MSRV bez zmian (1.88.0); strażnik czerwieni rozjazd wersji, ruchomy kanał i cargo bez kroku instalacji toolchaina; nazwy kroków zgodne z faktem.
ZMIANY/COMMIT: przegląd stanu a7125c0e2ee7806557bb307fcdbc0317148cd244 (gałąź claude-wip/d5-rust-przypiety), baza 608ab023681d2a3bd64224e6c41e834b65964e7e, zakres 3 commity (ea63438bd dispatch, 2e7f1805a operator, a7125c0e2 obrona). Zmienione 13 plików: 9 workflowów, tools/msrv-spojnosc.mjs i test, tools/bramki-przed-push.map.json, runs/.../00-dispatch.md. gra/: 0 zmian. Brak rust-toolchain.toml, brak zmian kodu Rust i Cargo.toml, brak zmian DZIALY.md. Nie kompilowano Rusta, nie tworzono katalogu CARGO_TARGET_DIR. Świeży worktree (detached, a7125c0e2) usunięty po przeglądzie.
RUNDA: 1/5
TESTY: patrz tabela K1 i sekcja Bramki.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zakres względem allowlisty

Allowlista dispatchu: install Rust, nazwy kroków i `paths` strażnika w `.github/workflows/*.yml`; `tools/msrv-spojnosc.mjs` i test; `tools/bramki-przed-push.map.json` i test; komentarze o wersji w Cargo.toml (brak zmian); raporty w runs/.

Zmiany poza literalną allowlistą (wszystkie zweryfikowane w diffie):

- `.github/workflows/msrv.yml`: komentarze 44–45 i 92 (zmiana tekstu „on stable only” / „verified on stable”). Patrz zarzut 1.
- `.github/workflows/cargo-locked.yml`: linie 46–47 (nowy komentarz), 50–51 i 55–56 (`run:` kroków strażnika: dodany `node --test tools/msrv-spojnosc.test.mjs` i `node tools/msrv-spojnosc.mjs`). Nie są w allowliście, a w zarzutach obrony nie są wymienione. Zmiana `run:` jest jednak wymagana przez V3 („strażnik działa w CI w istniejącym kroku podobnego strażnika”), więc literalna allowlista i kryterium V3 są ze sobą sprzeczne. Patrz ustalenie A.

Pozostałe zmiany mieszczą się w allowliście: linie `name:`/`uses:` kroków Install w 8 workflowach, `paths` w cargo-locked.yml, mapa bramek, strażnik i test.

## 2. Kryteria końca (K1) — pomiar na a7125c0e2

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| V1a: brak ruchomego kanału w workflowach | `grep -rnE '@(stable\|beta\|nightly)\|toolchain: *(stable\|beta\|nightly)\|rustup (default\|toolchain)' .github/` → 0 trafień | spełnione |
| V1b: zwykłe joby na 1.100.1, MSRV na 1.88.0 | `node tools/msrv-spojnosc.mjs` → `OK, 8 crates, 12 workflow files, 18 toolchain pins (4 MSRV 1.88, 14 CI 1.100.1)`, rc 0 | spełnione |
| V1c: piny 1.88.0 bez zmian | `git diff -U0 608ab023… a7125c0e2… -- .github \| grep -E '^[-+].*1\.88'` → 0 linii | spełnione |
| V1d: odwołanie akcji 1.100.1 istnieje | `git ls-remote https://github.com/dtolnay/rust-toolchain refs/heads/1.100.1` → `be52e43a62bf64eb2a436df752ae83cd2f34e88b` | spełnione |
| V2a: jedno źródło wersji, skan katalogu, zero pinów czerwieni | `tools/msrv-spojnosc.mjs:49` (CI_RUST_VERSION), `:165-172` (readdir workflow), `:237-239` (pinCount 0 → violation); ręcznej listy workflow brak | spełnione |
| V2b: strażnik czerwieni przy rozjeździe, ruchomym kanale, cargo bez instalacji | mutacje na kopii wejść (scratch, nie repo): M1 `@stable` w rust-lint.yml:78 → rc 1; M2 `1.99.0` w rust-engine.yml:66 → rc 1; M3 `1.100.1` w msrv.yml:85 (job MSRV) → rc 1; M5 `@stable` w cargo-locked.yml:44 → rc 1; baseline rc 0. Zero pinów i cargo bez instalacji pokryte testami (`tools/msrv-spojnosc.test.mjs` linie 177, 193) — zielone | spełnione (patrz ustalenie B) |
| V3: strażnik w CI w istniejącym kroku; `paths` obejmują sprawdzane pliki | cargo-locked.yml: krok `Guard on repository` uruchamia `node tools/msrv-spojnosc.mjs`; `paths` (pull_request i push): `.github/workflows/**`, `**/Cargo.toml`, `tools/msrv-spojnosc*.mjs` — pokrywają workflowy, manifesty CRATE_DIRS i moduł z testem | spełnione (konfiguracja; wykonanie w CI niezmierzone, patrz K1-V8) |
| V4: mutacje czerwienią: @stable w jednym jobie / inna wersja w jednym workflow / MSRV w zwykłym jobie | M1 (rc 1), M2 (rc 1), M4 — `MSRV 1.88.0` w rust-lint.yml:78 → `toolchain pin 1.88.0 differs from CI version "1.100.1" (job "view-model")`, rc 1; testy mutacyjne w `tools/msrv-spojnosc.test.mjs` (linie 135–177) zielone | spełnione |
| V5a: komponenty i kroki bez zmian | diff w `.github` dotyka tylko linii `name:`/`uses:` kroków Install; `components: rustfmt, clippy` niezmienione; rust-engine.yml: testy (np. linie 81, 86, 90 po zmianie) niezmienione | spełnione |
| V5b: nazwy jobów/kroków z „stable” poprawione | `grep -rni stable .github/` → jedno trafienie: rust-engine.yml:96, komentarz o trybie libtest (nie kanał toolchaina) | spełnione |
| V5c: zależności od nazwy kroku/joba sprawdzone | `grep -rn 'Install (stable\|Rust)' tools/ docs/ .github/scripts` → tylko msrv-spojnosc.mjs (komentarz) i jego test oraz `tools/ci-raport-fixtures/jobs.json` (zapisane odpowiedzi API, fixtury testu, nie logika). `tools/ci-raport.mjs` i test: 0 wystąpień „install”/„stable”. Mapa bramek nie zawiera nazw kroków. | spełnione |
| V6a: instrukcja podniesienia wersji przy źródle | `tools/msrv-spojnosc.mjs:41-48` (kroki 1–3: ref, CI_RUST_VERSION i pliny/nazwy, guard + testy + rust-lint + actionlint; kto: Operator z decyzją w rejestrze) | spełnione |
| V6b: propozycja 2 zdań do DZIALY.md w raporcie; DZIALY.md nietknięty | `git diff --name-only 608ab023… a7125c0e2… \| grep DZIALY` → 0 (nietknięty). Treść propozycji jest w raporcie, którego nie czytałem (katalog raportów poza zakresem) | część mierzalna spełniona; treść propozycji NIE ZMIERZONE |
| V7: map i jego test zgodne | `tools/bramki-przed-push.map.json`: opis msrv-spojnosc, wzorzec `.github/workflows/**`, `lokalne` dla cargo-locked.yml; `node --test tools/*.test.mjs` → 132 pass, 0 fail | spełnione |
| V8: CI po pushu przez dział | wymaga pushu; nie wykonano | NIE ZMIERZONE (NIE WYKONANO, nie powód DECISION_REQUIRED) |
| Reguła przeciw samooszukiwaniu: wersja z zielonego przebiegu | `gh run view 51582413349 --repo maciejsieracki/The-Game --log` → linie `rustc 1.100.1 (20ddd0171 2026-11-25)` w jobach civ-i18n i Native Windows | spełnione |
| Granice §9: gra/, rust-toolchain.toml, kod Rust, Cargo.toml, DZIALY.md | `git diff --name-only` z filtrami `^gra/`, `rust-toolchain`, `\.rs$`, `Cargo`, `DZIALY` → 0 trafień | spełnione |
| Whitespace | `git diff --check 608ab023… a7125c0e2…` → rc 0 | spełnione |

NIE ZMIERZONE (z powodem): V8 (wymaga pushu i CI działu); treść propozycji DZIALY.md (w raporcie, poza przeglądanym zakresem); realne wykonanie strażnika w GitHub Actions (zmierzona jest konfiguracja, nie przebieg).

## 3. Bramki (dispatch)

- actionlint 1.7.12 na `.github/workflows/*.yml`: rc 0, bez uwag.
- `node --test tools/*.test.mjs` (6 plików): 132 pass, 0 fail, rc 0.
- `node tools/msrv-spojnosc.mjs`: OK, rc 0 (patrz V1b).
- `node tools/cargo-locked-check.mjs`: `workflow=12 komend-cargo=49 Cargo.lock=8 naruszeń=0`, rc 0.
- `node tools/rust-lint-coverage.mjs`: `pokryte=7 wyjatki=1 brak=0 nieaktualne=0`, rc 0 (wyjątek spike-gpu-embed opisany w tym narzędziu, nie w tym temacie).
- `node tools/i18n/check-new-code-en.mjs --base 608ab023681d2a3bd64224e6c41e834b65964e7e`: `0 hit(s); 394 in-scope added line(s) in 11 file(s)`, rc 0.
- `git diff --check`: rc 0.

## 4. Zarzuty

1. NAPRAW (zarzut trafny; poprawka zrobiona w a7125c0e2, tylko komentarze). Zweryfikowano: stare komentarze były fałszywe, bo rust-engine.yml (linie 66, 121, 170) i pozostałe zwykłe joby są na 1.100.1, a grep po `stable` w `.github/` nie zwraca już żadnego kanału. Nowe brzmienie („only on the CI Rust version (CI_RUST_VERSION)”, „verified on the CI Rust version by rust-engine.yml”) jest prawdziwe. Uwagi: (a) cytowanie obrony „msrv.yml:91” jest o jedną linię za małe — właściwe miejsca to msrv.yml:44–45 i :92; (b) zmiana komentarzy w msrv.yml jest poza literalną allowlistą (allowlista mówi o komentarzach tylko w Cargo.toml). Wymaga ratyfikacji orkiestratora (ustalenie A). Jeżeli nie zostanie ratyfikowana, komentarz zostaje fałszywy przy cofnięciu tej poprawki, więc zalecam ratyfikację.

2. DO DECYZJI CZŁOWIEKA (zarzut trafny co do faktu). `rust-port/renderer/tools/web_compare/README.md:412` mówi „pipeline on `ubuntu-latest`: stable Rust”, a job `web-compare` w `.github/workflows/rust-renderer.yml` (krok `Install Rust 1.100.1` w linii 163, pin w linii 164) jest przypięty do 1.100.1. Plik jest poza allowlistą tego tematu i należy do R-CLAUDE-R3D-WEB-COMPARE-CI. Zmiana to jedna fraza. Final Control nie rozstrzyga, czy wprowadzić ją tutaj, czy w innym temacie.

## 5. Ustalenia Final Control (poza zarzutami)

A. DECYZJA ORKIESTRATORA: rozszerzenie allowlisty o `run:` i komentarze w `.github/workflows/cargo-locked.yml` (linie 46–47, 50–51, 55–56). Zmiana jest konieczna dla V3 i poprawna (strażnik działa w istniejącym kroku po instalacji 1.100.1), ale nie była zgłoszona w zarzutach obrony. Trzeba ją albo ratyfikować razem z pkt 1 zarzutów, albo zdjąć V3 i wtedy jest to inny temat. Nie kwalifikuje się jako FAIL: tezy obrony są prawdziwe, a zmiana jest spójna z celem.

B. NIT (bez wpływu na integrację): strażnik nie wykrywa `with: toolchain: stable` przy pinie `@1.100.1` (mutacja M4 przechodzi, rc 0). Luka nie jest realna: `dtolnay/rust-toolchain` na ref 1.100.1 nie deklaruje inputu `toolchain` w action.yml, a wersja jest zaszyta w `env: toolchain: 1.100.1`. Nie wymaga poprawki w tym temacie; warto odnotować w przyszłej zmianie strażnika.

C. INFORMACJA: raporty 10-operator-r1.md, 11-evaluator-r1.md i 12-obrona-r1.md w worktree tematu są nieśledzone przez git (`git status` pokazuje `??`). Nie blokuje to bramek; decyzja o ich commicie należy do orkiestratora.

D. INFORMACJA: `dyspozycje/rust-port/RECEPTA-WINDOWS.md:33` zaleca „Rust stable + cel MSVC” dla lokalnej instalacji developerskiej. To nie jest CI i nie zmienia się przez ten temat.

## 6. Sprawdzenie sprzeczności z treścią zadania

Zgodnie z dispatchem: zakres zmierzony względem bazy 608ab023; komendy cargo nie uruchamiano; node_modules nie instalowano (narzędzia gate działają na Node bez zależności); katalog raportów poza przeglądem nie był czytany.

## RUNDY
1/5. Ostatni werdykt: PASS-WITH-NOTES. Brak ustaleń do naprawy przez Obronę (defenseNeeded=false).

## NASTĘPNY KROK
Decyzja orkiestratora w sprawie ustaleń A (ratyfikacja allowlisty dla msrv.yml i cargo-locked.yml, zarzut 1) oraz zarzutu 2 (README:412). Po decyzji: integracja przez orkiestratora. Final Control nie integruje, nie pushuje, nie tworzy PR.

DEPLOY/PUSH: NIE WYKONANO
