# 12-obrona-r1 — R-CLAUDE-D5-CARGO-LOCK-UJEDNOLICENIE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CARGO-LOCK-UJEDNOLICENIE-20261223
GOAL: src-tauri z cechą gpu3d przechodzi `cargo check` dla Windows na zapisanym lockfile'u, CI pilnuje tego na stałe, a wspólne zależności bezpośrednie crate'ów linkowanych przez src-tauri mają jedną wersję we wszystkich lockfile'ach.
RUNDA: 1/5 (obrona; ten sam temat, ta sama gałąź `claude-wip/d5-lock-ujed`)

## ZMIANY/COMMIT

- Commit obrony: `f4280b0620654d25b0b80a9bf6b51aa94b3ced07` (rodzic `f552dafe4`), gałąź `claude-wip/d5-lock-ujed`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-lock-ujed`. NIE pushowany.
- Zmienione pliki (allowlista): `.github/workflows/cargo-locked.yml` (przywrócony do wersji z `f27c77fe6`, `git diff --quiet f27c77fe6 HEAD -- .github/workflows/cargo-locked.yml` = identyczny), `.github/workflows/tauri-windows-check.yml` (+30 linii: wyzwalacze i job `shared-deps-guard`).
- Stan względem bazy `f27c77fe6` po commicie: 4 pliki (`tauri-windows-check.yml`, `src-tauri/Cargo.lock`, `tools/cargo-lock-wersje.mjs`, `tools/cargo-lock-wersje.test.mjs`). Brak zmian w `*.rs`, `Cargo.toml` i `gra/` (0 plików).
- `src-tauri/Cargo.lock` identyczny z `f552dafe4` (blob `9f01ac5ca9364da49d11b68343e5c8eb81245420`).
- Raporty `10-operator-r1.md` (poprawione sekcje K4, K5, K6, zgodność `--locked`; dopisana sekcja „POPRAWKA r1”) i `12-obrona-r1.md` są w `runs/` i nie są commitowane, zgodnie z poprzednimi tematami D5. `11-evaluator-r1.md` nie był zmieniany.

## ODPOWIEDZI NA ZARZUTY EVALUATORA

1. PRZYJMUJĘ — wybrano wariant (a). `cargo-locked.yml` przywrócony do bazy (identyczny z `f27c77fe6`), więc nie ma już zmiany poza allowlistą. Strażnik działa jako job `shared-deps-guard` (ubuntu-latest, timeout 10, checkout, `node --test tools/cargo-lock-wersje.test.mjs`, `node tools/cargo-lock-wersje.mjs`) w `.github/workflows/tauri-windows-check.yml:111-123`. Wyzwalacze `on.pull_request.paths` i `on.push.paths` (`tauri-windows-check.yml:39` i `:67`) zawierają `tools/cargo-lock-wersje*.mjs`, a także `rust-port/{client,engine,renderer,view-model,i18n}/Cargo.lock` (wiersze 33-38 i 61-66), bo strażnik czyta te pliki. Dowód lokalny: `actionlint` EXIT 0; `node --test tools/cargo-lock-wersje.test.mjs` 9 pass, 0 fail; `node tools/cargo-lock-wersje.mjs` → `cargo-lock-wersje: wspolnych=4 rozjazdow=0`, EXIT 0. Odchylenie od listy K5, które trzeba zaakceptować: wyzwalacze są na poziomie workflow, więc zmiana samego `rust-port/*/Cargo.lock` uruchomi też job Windows. To koszt CI, bez błędu funkcjonalnego. Wpis dopisany jako odchylenie 6–7 w `10-operator-r1.md`, sekcja K5.

2. PRZYJMUJĘ — png nie jest wspólną zależnością bezpośrednią. Sprawdzone grepem po wszystkich `Cargo.toml` w bazie `f27c77fe6` i w HEAD: jedyna deklaracja to `rust-port/renderer/Cargo.toml:30` (`png = { version = "=0.18.1", optional = true }`); w `src-tauri/Cargo.toml` png nie występuje. Poprawiono wiersz `png` w tabeli K4 (`10-operator-r1.md:95`) i zdanie w sekcji K4 (`10-operator-r1.md:26`). Zdanie „jeden rozjazd bezpośredni nie do usunięcia (png)” usunięte; png nie wymaga wyjątku.

3. PRZYJMUJĘ — liczby poprawione w `10-operator-r1.md:117`. Wynik `node tools/cargo-locked-check.mjs` na HEAD z poprawką: `cargo-locked-check: workflow=7 komend-cargo=31 Cargo.lock=7 naruszeń=0`, EXIT 0 (zgodnie z Evaluatorem). Baza `f27c77fe6` tym samym skryptem: `workflow=6 komend-cargo=26 Cargo.lock=7 naruszeń=0`, EXIT 0. Wyjaśnienie różnicy +5: trzy realne komendy cargo (`cargo --version`, `cargo check --locked`, `cargo check --locked --features gpu3d`) i dwa segmenty z nazwą skryptu `cargo-lock-wersje` (`node --test tools/cargo-lock-wersje.test.mjs`, `node tools/cargo-lock-wersje.mjs`), które licznik `\bcargo\b` zalicza. To ograniczenie licznika, nie naruszenie `--locked`. Nie zmieniano `cargo-locked-check.mjs`, bo to poza zakresem tematu. Testy tego skryptu: `node --test tools/cargo-locked-check.test.mjs` 18 pass, 0 fail.

## TESTY (po poprawce, HEAD `f4280b062`)

- `actionlint .github/workflows/tauri-windows-check.yml .github/workflows/cargo-locked.yml`: EXIT 0.
- `git diff --check` (przed commitem): EXIT 0.
- `node --test tools/cargo-lock-wersje.test.mjs`: 9 pass, 0 fail.
- `node tools/cargo-lock-wersje.mjs`: `wspolnych=4 rozjazdow=0`, EXIT 0.
- `node tools/cargo-locked-check.mjs`: `workflow=7 komend-cargo=31 Cargo.lock=7 naruszeń=0`, EXIT 0.
- `node --test tools/cargo-locked-check.test.mjs`: 18 pass, 0 fail.
- K3 (Windows gpu3d / default, Linux gpu3d) NIE powtórzono w tej rundzie. Powód: `src-tauri/Cargo.lock`, `Cargo.toml` i kod Rust są identyczne z `f552dafe4`, a zmiany dotyczą wyłącznie plików workflow i skryptów Node. Dowody K3 z logów Operatora i Evaluatora (`Finished` EXIT 0 dla windows-msvc z gpu3d, EXIT 101 na bazie) dotyczą tego samego lockfile'a.
- Nie uruchamiano `cargo` ani `npm`, więc nie powstał katalog `.target` (sprawdzone: brak).
- Granica dowodu bez zmian: `cargo check` nie linkuje, nie uruchamia aplikacji i nie dowodzi renderu dx12.

## BLOKADY

- K7: push i przebieg `tauri-windows-check.yml` na GitHubie należą do działu. Nie wykonano. Po pushu trzeba potwierdzić zielony job `check` (windows-latest, gpu3d i default) oraz job `shared-deps-guard`, a także czas przy zimnym cache (timeout 60 min).
- Uwaga o atrybucji commita: dispatch wymagał trailera `Co-Authored-By: Claude <noreply@anthropic.com>`. Użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z regułą atrybucji systemu, która nie przewiduje trailera z samym `Claude`. Drugi trailer (`Claude-Session`) jest dosłownie taki jak w dispatchu. Tak samo zrobił Operator w `f552dafe4`.
- Rozjazdy pośrednie naga/wgpu-hal 30.0.2 (src-tauri) vs 30.0.1 (renderer) zostają świadomie (zob. K4 w `10-operator-r1.md`). Ujednolicenie wymagałoby `cargo update -p wgpu-hal@30.0.2 --precise 30.0.1`, czyli ruchu poza K1. To osobna decyzja, nie blokuje tego tematu.
- Odchylenie wyzwalaczy CI (zob. ODPOWIEDŹ 1): zmiana `rust-port/*/Cargo.lock` uruchamia też job Windows.

## RUNDY

1/5. Obrona r1: zarzuty 1–3 przyjęte i naprawione. Brak powrotu do Operatora w tej rundzie. Do decyzji właściciela pozostaje tylko zaakceptowanie odchylenia wyzwalaczy (ODPOWIEDŹ 1), bez tego wpisu nie ma innej blokady merytorycznej.

## NASTĘPNY KROK

Evaluator r2 na commicie `f4280b062` (ten sam temat i gałąź): sprawdzić allowlistę `git diff --stat f27c77fe6 f4280b062`, `actionlint`, strażnik `cargo-lock-wersje` i `cargo-locked-check`, poprawność liczb w `10-operator-r1.md`. Po integracji i pushu przez dział: K7.

DEPLOY/PUSH: NIE WYKONANO
