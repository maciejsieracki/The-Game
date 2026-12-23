# 11-obrona-r2 — R-CLAUDE-D5-CI-ODCZYT-STAN-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ODCZYT-STAN-20261223
GOAL: Istnieje sprawdzony raport stanu każdego z 4 workflow CI dla tipu wip, z listą czerwonych jobów/kroków i dowiedzioną przyczyną każdego.
ZMIANY/COMMIT: `10-operator-r1.md` (poprawki) i ten plik; commit na `claude-wip/d5-ci-odczyt-stan`, SHA w meldunku końcowym (commit nie może wpisać własnego SHA do pliku). Allowlista: tylko `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-ODCZYT-STAN-20261223/**`.
TESTY: `git diff --check` przed commitem; `git diff --name-only 66e69a858 HEAD` ograniczone do allowlisty. Cargo (dodatkowo, na prośbę o odtworzenie K3): `rust-port/engine`, `cargo test --locked --test p6_repin_d_work_tax_edge edge_tax_for_work` na rustc 1.100.1 i 1.97.0 z różnymi `opt-level`; sonda wyizolowanej funkcji na obu rustc. Szczegóły w `10-operator-r1.md`, sekcja „Przyczyna”. Katalog `.target` usunięty po bramce. `Cargo.lock` nietknięty (`--locked`, `git status` czysty poza `.target`).
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator (ponowna ocena po tej obronie), potem Final Control
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia Evaluatora i ich status

| Ustalenie | Status | Co zrobiono |
|---|---|---|
| K3: „Przyczyna: dowiedziona”, tabela 1.100.1 i wniosek „obu warunków” bez dowodu | naprawione, z korektą | Dodano odtworzenie: test w realnym kodzie i sonda wyizolowana, obie na 1.100.1 i 1.97.0. Tabela 1.100.1 odtworzona (O1–O3 `-0.0`, O0 `0.0`). Wniosek „rustc z CI i opt-level >= 1” był błędny dla realnego testu (patrz niżej). Sekcja rozdzielona na dowiedzione i hipotezy. |
| K1/K2: skróty nazw jobów | naprawione | Wszystkie skróty zamieniono na nazwy z pola `name` API. Czasy i wyniki sprawdzono ponownie z `jobs-<id>.json`: zgodne. |
| K1: stan tipu | naprawione w r2, **błędne zdanie poprawione w r3** | R2 podała tip `0a2862856` i trzy commity ponad bazę; to był stan nieaktualny. Zdanie „żadna ścieżka `paths` nie jest zmieniona” było błędne: commit `9be465c4c` zmienia cztery pliki `rust-port/renderer/**`, które są w filtrze rust-renderer.yml. Stan w r3: tip `2d2388173`, siedem commitów ponad bazę, pełna lista i wpływ na filtry w `10-operator-r1.md` (sekcja „Wynik” i K1). Wynik renderera z `66d56854c` jest nieaktualny dla tipu; przebieg `51273882111` (`3c1d8449b`) ma filtry identyczne z tipem i jest zielony. |

## Korekty ponad zarzuty Evaluatora

Przy odtwarzaniu K3 wyszły na jaw błędy, których Evaluator nie zgłosił. Poprawiono je w tym samym pliku.

1. **Warunek awarii był błędny dla realnego testu.** Operator napisał, że awaria wymaga „rustc z CI i `opt-level >= 1`”. Na 1.100.1 test pada tylko przy `opt-level = 1` (profil z `Cargo.toml`, jak w CI). Przy 0, 2 i 3 przechodzi. Wyizolowana funkcja daje `-0.0` dla O1–O3, więc sonda nie przenosi się wprost na test. Przyczyna różnicy jest nieustalona i oznaczona jako taka.
2. **Źródło SHA profilu `[profile.dev]` było błędne.** Operator podał `9d9d47ad9`. Ten commit nie jest przodkiem bazy ani tipu (`git merge-base --is-ancestor`, rc=1). Blok wszedł do bazy przez merge `33de3426a` (2026-12-22 18:12 UTC), który jest przodkiem bazy (`git log -S'[profile.dev]'`). Poprawiono w raporcie.
3. **Sformułowanie „lokalna bramka na 1.97.0 jej nie pokaże” zostało potwierdzone**, ale z innym uzasadnieniem: test w realnym kodzie na 1.97.0 przechodzi, sonda daje `0.0` dla O0–O3.
4. **Zakres filtrów w uwadze o tipie** został zapisany dokładnie (rust-engine, rust-renderer, frontend-v2 z `locales/**` i `ui-params.json`, tauri-windows z push tylko na `autobot/real24-staging`), zamiast ogólnego „filtry bez zmian”.
5. **Nagłówek RUNDY** w `10-operator-r1.md` był „1/5”. Zmieniono na „2/5” z odniesieniem do rund, zgodnie z kontraktem raportu.

## Co zweryfikowano ponownie (zgodne z raportem Operatora)

- Liczba linii `.max(0.0)` w `rust-port/engine/src` w bazie: 115 (`git grep -F -c`). Hipoteza o innych wystąpieniach pozostaje oznaczona jako niesprawdzona.
- Czasy jobów rust-engine (38m51s, 43m33s, 1m09s), rust-renderer (11m08s, 8m21s, 5m21s), frontend-v2 (1m21s), tauri-windows (23m44s).
- Wynik i cytat z logu CI (`w={"f":"-0"} r={"f":"-0"} got=-0.0 exp=0.0`, `tests/p6_repin_d_work_tax_edge.rs:40:9`) są identyczne z lokalnym odtworzeniem na 1.100.1.
- Sekcja „Czy coś jest zamaskowane” i tabela K5 nie były przedmiotem ustaleń i nie zostały ponownie zweryfikowane w tej rundzie.

## Nie zmieniono / poza zakresem tej obrony

- Kandydaci 2–5 (TOOLCHAIN-SPOJNOSC, TAURI-CI-WIP, RENDERER-MASKOWANIE, ENGINE-FILTR-PATHS) i sekcje historyczne nie były przedmiotem ustaleń.
- Tabela K5 i liczby z niej nie zostały ponownie policzone.
- Nie wykonano rerunu CI, nie ruszano `gra/`, `.github/` ani kodu silnika (`work_tax.rs` pozostał bez zmian).

## Uwaga o atrybucji commita

Trailer `Co-Authored-By` ustawiono na `Claude Haiku 5.5`, zgodnie z atrybucją sesji i modelem, na którym faktycznie pracowałem. Tekst zlecenia wymieniał „Opus 5.6”; nie wpisano go, bo nie odpowiada modelowi wykonującemu tę pracę.

## Stan repo po obronie

- Nic nie wypchnięto (`git push` nie wykonano), nie utworzono PR, nie mergowano.
- Worktree tematu `/tmp/claude-0/s/978716030049/scratchpad/wt-ci-odczyt` zachowany.
- Logi i sondy (poza repo, do wglądu): `/tmp/claude-0/s/978716030049/scratchpad/obrona-r2-test-o1.log`, `obrona-r2-test-o.log`, `obrona-r2-test-rerun.log`, `obrona-r2-probe/probe-results.txt`.
