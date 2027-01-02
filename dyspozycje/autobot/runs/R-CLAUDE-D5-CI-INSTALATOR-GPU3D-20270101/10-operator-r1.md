STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-INSTALATOR-GPU3D-20270101
GOAL: Poz. 123 — ustalić, czy instalator Windows powstaje bez cechy gpu3d; jeśli tak i 3D domyślne jest już wdrożone, dodać cechę w kroku budowania (tylko workflow); jeśli nie, raport z gotową zmianą jako diff.

## Ustalenia (K1)

Stan na świeżym wip (`rust-port-wip/civ3-claude-20261220`, baza dispatchu `bc89fe4427`, worktree HEAD `b9c01d8d59`):

- `src-tauri/Cargo.toml:21` — `default = ["gpu3d"]` (komentarz :15–20: cecha domyślna od 2026-12-31, decyzja właściciela R-CLAUDE-P4-3D-DOMYSLNIE). Dispatch zakładał `default = []` — to jest nieaktualne.
- `src-tauri/Cargo.toml:22` — `gpu3d = ["dep:civ-renderer", "dep:pollster", "dep:gtk", "dep:windows"]`.
- `src-tauri/tauri.conf.json` — brak klucza `features` (cechy nie są nadpisywane w konfiguracji Tauri).
- `.github/workflows/tauri-windows.yml:24–26` — komentarz: od 2026-12-31 domyślne cechy zawierają `gpu3d`, timeout 45 min.
- `.github/workflows/tauri-windows.yml` krok „Build unsigned Windows installers”: `cargo tauri build --bundles msi,nsis --ci -- --locked` — bez `--no-default-features` i bez `--features`, więc instalator buduje się z cechami domyślnymi (czyli z `gpu3d`).
- D2 poz. 7: `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:113` (pozycja 7 „FRONT-PRZELACZNIK-B”, „3D domyślne”, ✅ ZROBIONE 2026-12-23). Wpis poz. 123 (`ZADANIA-DZIALOW.md:497`) jest sprzed zmiany cech i jest już nieaktualny w części o `default = []`.
- Zapis decyzji w rejestrze: `dyspozycje/rust-port/REJESTR-RUST.md:4281` (wpis o wyłączeniu 3D na macOS, odwołuje się do `default = ["gpu3d"]`).

Wniosek: instalator już zawiera cechę `gpu3d` przez cechy domyślne. Brak luki do zamknięcia w workflow.

## Zmiany (K2)

Brak zmian w kodzie i workflow. Nie dodawano cechy, bo jest już obecna przez `default`. Dodanie `--features gpu3d` byłoby zbędne i zmieniłoby tylko czytelność kroku. Brak diffa w katalogu runu, bo nie ma luki do załatania.

Nie uruchamiano `cargo check`/`cargo build` (brak zmian, a pełna kompilacja wymaga GTK/Windows SDK, których nie ma tu). Rozwiązanie cech zweryfikowano bez kompilacji: `cargo metadata --no-deps --manifest-path src-tauri/Cargo.toml` zwraca dla `civ-desktop` `default: ["gpu3d"]`. Czy instalator faktycznie się zbuduje z oknem 3D, może pokazać tylko przebieg CI na Windows (poza tym tematem, bez rerunu).

Nie uruchamiano natywnej aplikacji Tauri. Nie tworzono `.target` (brak bramek cargo, nic do usunięcia).

## Pomiar PRZED / PO

Brak zmian, więc PRZED = PO. Czasów cargo nie mierzono (brak kompilacji). Czas CPU: nie dotyczy.

## TESTY

- `actionlint` (cały katalog `.github/workflows`): rc=0.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: tests 971, pass 971, fail 0, skipped 0, todo 0.
- `node tools/i18n/check-new-code-en.mjs --base bc89fe4427`: 0 trafień, 0 ostrzeżeń, 0 dodanych linii w zakresie, rc=0.
- `git diff --check` (bc89fe4427..HEAD i stan roboczy): czysto, rc=0.

## BLOKADY

Brak. Ograniczenie: kompilacja z cechą `gpu3d` na Windows nie jest weryfikowana lokalnie (poza zakresem tego runu, dotyczy CI).

## RUNDY

1/10. Bez rund naprawczych.

## NASTĘPNY KROK

Temat można zamknąć jako niepotrzebny do zmiany (premisa dispatchu nieaktualna). Poz. 123 w `ZADANIA-DZIALOW.md` wymaga aktualizacji wpisu przez orkiestratora (nie jest to zmiana w tym temacie). Poz. 122 (wyzwalacz, koszt) pozostaje poza zakresem.

DEPLOY/PUSH: NIE WYKONANO
