STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-INSTALATOR-GPU3D-20270101
GOAL: Poz. 123 — ustalić, czy instalator Windows powstaje bez cechy gpu3d; jeśli 3D domyślne jest wdrożone, dodać cechę w kroku budowania (tylko workflow); jeśli nie, raport z gotową zmianą jako diff.
ZMIANY/COMMIT: ocenany commit 99904b0abddceb8c47f51a162cdcd20e6469c7ff (baza bc89fe4427). Zakres diffu: 2 pliki, oba w allowliście katalogu runu (00-dispatch.md, 10-operator-r1.md). Brak zmian w .github/workflows/, tools/** ani gra/. Evaluator nie zmieniał kodu i nie commitował.
TESTY:
- K1 (stan na wip, weryfikacja w świeżym worktree 99904b0abd):
  - src-tauri/Cargo.toml:21 `default = ["gpu3d"]`, :22 `gpu3d = [...]`, komentarz :15–20 potwierdza decyzję R-CLAUDE-P4-3D-DOMYSLNIE (2026-12-31). Zgodne z raportem operatora. Dispatch zakładał `default = []`, co jest nieaktualne.
  - src-tauri/tauri.conf.json: brak klucza "features" (grep: 0 trafień).
  - .github/workflows/tauri-windows.yml:23–27 (runs-on windows-2022, timeout 45 z komentarzem :24–26 o gpu3d), :65 `cargo install tauri-cli --version 2.11.5 --locked`, :69 `cargo tauri build --bundles msi,nsis --ci -- --locked`. Brak `--no-default-features` i `--features` w tym kroku, więc instalator buduje się z cechami domyślnymi (w tym gpu3d). Potwierdzone.
  - D2 poz. 7: dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:113 (✅ ZROBIONE 2026-12-23). Poz. 123: ZADANIA-DZIALOW.md:497 (wpis z premisą `default = []`, nieaktualny). Potwierdzone.
  - Rejestr: dyspozycje/rust-port/REJESTR-RUST.md:4281 (R-CLAUDE-P4-3D-DOMYSLNIE, odniesienie do default = ["gpu3d"]). Potwierdzone.
  - Uwaga: `--no-default-features` występuje tylko w msrv.yml:179 i tauri-windows-check.yml:134–138 (kontrole cargo check, nie krok instalatora). Nie wpływa na wniosek.
- K2: stan „3D domyślne wdrożone w kodzie" jest spełniony, więc właściwa ścieżka to brak zmiany w workflow (operator: brak diffa). Zgodne z dispatchem. Kompilacji cargo nie uruchamiano (brak zmian w kodzie; CARGO_TARGET_DIR nie tworzony, nic do usunięcia).
- K3 (gate'y zmierzone przez Evaluatora w świeżym worktree):
  - actionlint .github/workflows/*.yml: rc=0.
  - node --test tools/*.test.mjs tools/i18n/*.test.mjs: tests 971, pass 971, fail 0, skipped 0, todo 0. Zgodne z raportem operatora.
  - tools/i18n/check-new-code-en.mjs --base bc89fe4427: 0 hit(s), 0 warning(s), rc=0.
  - git diff --check bc89fe4427 HEAD: rc=0 (czysto).
  - Nie uruchamiano natywnej aplikacji Tauri. Nie uruchamiano reruna CI. Nie rozszerzano wyzwalaczy.
- Worktree ewaluacyjny /tmp/claude-0/s/978716030049/scratchpad/eval-NSTALATOR-GPU3D-20270101-r1 usunięty po sprawdzeniach.
BLOKADY: brak. Ograniczenie jak u operatora: faktyczne zbudowanie instalatora z oknem 3D weryfikuje dopiero CI na windows-2022 (poza zakresem tego tematu, bez rerunu).
RUNDY: 1/10. Bez rund naprawczych.
NASTĘPNY KROK: Orkiestrator: zaakceptować brak zmian w workflow (premisa dispatchu nieaktualna, cecha gpu3d już w domyślnych). Poz. 123 w dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:497 wymaga aktualizacji wpisu przez orkiestratora (poza allowlistą tego tematu; nit, nie defekt tematu). Następnie Final Control.
DEPLOY/PUSH: NIE WYKONANO

Ustalenia (findings): brak wad w zakresie tematu. Uwaga poza zakresem (nit): wpis ZADANIA-DZIALOW.md:497 nadal mówi `default = []`; aktualizacja należy do orkiestratora.
