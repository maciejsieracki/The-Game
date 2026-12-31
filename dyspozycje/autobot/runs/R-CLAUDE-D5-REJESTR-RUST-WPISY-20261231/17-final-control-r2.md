# 17 — Final Control, runda 2/10

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REJESTR-RUST-WPISY-20261231
GOAL: Poz. 149: wpisy do dyspozycje/rust-port/REJESTR-RUST.md (MSRV renderera, wyłączenie 3D na macOS) na gałęzi claude-wip/d5-rejestr-rust, stan 01d6a4afd9b8d2eb215eea5b4f48d618f8de9889.
ZMIANY/COMMIT: Stan zweryfikowany na 01d6a4afd9b8d2eb215eea5b4f48d618f8de9889 (świeży worktree detached, usunięty po pomiarach). Zakres względem bazy dispatchu (merge-base = FETCH_HEAD = 10945517bee4, sprawdzone): 10 plików, +4554/-0. Wszystkie w allowliście: dyspozycje/rust-port/REJESTR-RUST.md (+4283) i 9 plików w dyspozycje/autobot/runs/R-CLAUDE-D5-REJESTR-RUST-WPISY-20261231/. Brak zmian w gra/. Brak zmian w ZADANIA-DZIALOW.md względem FETCH_HEAD. Raport FC zapisany poza gałęzią (niezacommitowany).
TESTY: Bez bramek cargo/npm (tematu dokumentacyjnego). Pomiary w tabeli K1 poniżej. Wykonano: `git diff --check 10945517bee4 HEAD` (czysto); `git diff --numstat 92945f2e22 HEAD -- dyspozycje/rust-port/REJESTR-RUST.md` (14/0); `git diff FETCH_HEAD HEAD -- dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` (pusto); ponowny pomiar gh api liczb MSRV (zgodny z 16a).
BLOKADY: Brak blokad technicznych. Obrona r2 nie odpowiedziała na zarzuty (zgodnie z §3c pkt 2 liczone jako PRZYJMUJĘ); poniżej oceniono je na faktach.
RUNDY: 2/10
NASTĘPNY KROK: Obrona r3: (a) dopisać w odpowiedzi na zarzut 2 źródło kopii i poprawną konsekwencję integracji (+4283 linii, nie +4269); (b) dopisać polecenie pomiaru do linii „Pomiar (CI, przed zmianą)” w dopisanym wpisie albo wskazać plik źródłowy z wynikiem; bez zmiany 14 dopisanych linii. Następnie FC r3 na tym samym ID.
DEPLOY/PUSH: NIE WYKONANO

---

## Odpowiedzi na zarzuty (werdykt per numer)

Zarzut 1 — ZADANIA-DZIALOW.md, cofnięcie statusów: ODDAL (teza nieaktualna na 01d6a4af).
- Pomiar: `git merge-base HEAD FETCH_HEAD` = 10945517bee46878b49b6f063f7fec18a5844481 (= FETCH_HEAD); `git merge-base --is-ancestor FETCH_HEAD HEAD` = tak. Gałąź jest już oparta na FETCH_HEAD, nie na 7b50640f55 (7b50640f jest przodkiem, ale nie bazą).
- `git diff FETCH_HEAD HEAD -- dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` = pusto. Poz. 34, 136, 137, 138, 150 mają statusy z FETCH_HEAD (np. poz. 136–138 „✅ FC 2026-12-31, czeka na scalenie”, poz. 34 „▶ W TOKU 2026-12-31”, poz. 150 „✅ FC PASS-WITH-NOTES 2026-12-31”).
- `git diff --stat FETCH_HEAD HEAD` nie zawiera ZADANIA-DZIALOW.md; diff zawiera tylko REJESTR-RUST.md i katalog runu, zgodnie z kryterium z zarzutu.
- Cofnięcie 5 linii byłoby możliwe dopiero przy scaleniu z 0f5dc3ef lub starszą bazą, której gałąź nie zawiera. Nie ma czego naprawiać.

Zarzut 2 — REJESTR-RUST.md jako kopia z origin/claude/rust-sivvrn: NAPRAW w odpowiedzi Obrony (bez zmiany pliku).
- Źródło potwierdzone: `git rev-parse origin/claude/rust-sivvrn` = 92945f2e228ae3297a839812c672b70d62779d72; `git ls-tree` na 92945f2e22 i na origin/claude/rust-sivvrn: `100644 blob 85897df581c9cb25d9ffbddfd8a81852306cb05c dyspozycje/rust-port/REJESTR-RUST.md`. Zgodne z zarzutem.
- Baza tematu nie ma tego pliku (diff stat względem FETCH_HEAD: nowy plik, +4283).
- Konsekwencja integracji: +4283 linii (4269 z kopii + 14 dopisanych przez temat). Zarzut podał +4269, to błąd liczby w zarzucie; Obrona ma podać +4283.
- K2 mierzone względem kopii: `git diff --numstat 92945f2e22 HEAD -- dyspozycje/rust-port/REJESTR-RUST.md` = 14 dopisań, 0 usunięć. Istniejące wpisy nie zmienione.
- Obrona musi to jawnie napisać (brak odpowiedzi w r2). Zmiany pliku nie wymagane.

Zarzut 3 — akapit „Historia CI” (wpis 2026-12-30, bullet „Co tracimy”): NAPRAW (już zrealizowane w 01d6a4af).
- Wpis wskazuje polecenie i plik: „gh api, odczyt 2026-12-31; polecenia i wynik w dyspozycje/autobot/runs/R-CLAUDE-D5-REJESTR-RUST-WPISY-20261231/16a-dowod-ci-msrv-r2.txt”. Plik 16a zawiera polecenia gh api/xargs i tabelę uniq -c.
- Ponowny pomiar FC (gh api, 540 identyfikatorów zakończonych przebiegów `rust-renderer.yml`, 482 wiersze jobów MSRV) daje dokładnie:
  - MSRV 1.88 build and tests: 145 success / 7 cancelled / 0 failure (152)
  - MSRV 1.87 build and tests: 209 success / 6 cancelled / 79 failure
  - MSRV 1.88 compile of test targets (no run): 36 success
- Liczby 119/7/0 z 126 zostały jawnie oznaczone jako niezweryfikowane, co jest uczciwe.
- Zarzut wskazywał wpis-REJESTR-RUST.md:6 jako źródło; źródło w gałęzi msrv-fc (7e42c0460c) ma nadal stary tekst 119/7/0, ale wpis w REJESTR-RUST.md został poprawiony, więc to nie blokuje.

## K1 — kryteria końca: tabela pomiarów na 01d6a4afd9b8d2eb215eea5b4f48d618f8de9889

Kryteria z dispatchu (00-dispatch.md): K1, K2, K3. Dopisków rund nie czytano: katalog raportów rund (10–16) jest wykluczony z zakresu tej oceny; 16a czytano jako wytwór-dowód wskazany w REJESTR-RUST.md.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: oba wpisy w formacie pliku | `grep -n '^## 20' REJESTR-RUST.md` → sekcje `## 2026-12-30 — D5 CI-MSRV-RENDERER-NO-RUN…` (l. 4271) i `## 2026-12-31 — D5 3D domyślnie…` (l. 4279); struktura jak poprzednie sekcje (nagłówek, punkty `- **…:**`) | spełnione |
| K1b: twierdzenia „scalone” z merge-base | `git merge-base --is-ancestor 40c687be58 origin/rust-port-wip/claude-d5-msrv-no-run-fc` → tak; `f2684057bc` w origin/rust-port-wip/claude-d5-partia2-fc → tak; `f2684057bc` w origin/rust-port-wip/civ3-claude-20261220 → nie (zgodnie z wpisem); `9d9b58aab` w partia2-fc → tak | spełnione |
| K1c: plik:linia dla 3D (macOS) | `git show f2684057bc:src-tauri/Cargo.toml \| sed -n 21p` → `default = ["gpu3d"]`; `mod.rs:312` → `#[cfg(not(target_os = "macos"))]`; `mod.rs:749` → `fn supported(macos: bool)`, `mod.rs:750–752` → zwrot błędu „the 3D window is not offered on macOS”; `mod.rs:950` → `fn the_3d_view_is_not_offered_on_macos` | spełnione |
| K1d: plik:linia dla MSRV (workflow i strażnik) | `git show 7e42c0460c:.github/workflows/rust-renderer.yml` l. 131–135 (Mesa lavapipe), l. 162–163 (job msrv, nazwa „MSRV 1.88 compile of test targets…”), l. 191 (`cargo test --locked --all-targets --features gpu --no-run`); `git grep` → `tools/msrv-spojnosc.test.mjs:309` (test „msrv job compiles the test targets on 1.88, no run, no lavapipe”) | spełnione |
| K1e: Historia CI (liczby) | ponownie: gh api + jq (540 runów, 482 wiersze MSRV), wynik zgodny z 16a i z wpisem (145/7/0 w 152; 209/6/79) | spełnione |
| K1f: Pomiar CI (588–1078 s, 6 przebiegów, run 51657566815–51677271171) | Bez polecenia w wpisie. FC sprawdził 2 z 6 runów przez `gh api …/runs/{id}/jobs`: 51657566815 → 689 s; 51677271171 → 754 s (oba w przedziale 588–1078 s). Pozostałych 4 nie sprawdzono. | niespełnione (brak polecenia w wpisie; kryterium wymaga polecenia lub SHA) |
| K1g: Pomiar lokalny (`cargo +1.88.0 test … --no-run`, 2m38s, 128 binarek) | Polecenie podane, wynik podany; nie powtarzano (kompilacja ciężka, poza zakresem tej oceny) | spełnione formalnie (polecenie podane), nie zmierzone ponownie |
| K2: tylko dopisanie, bez zmian istniejących wpisów | `git diff --numstat 92945f2e22 HEAD -- dyspozycje/rust-port/REJESTR-RUST.md` → `14 0`; `git diff --numstat 10945517bee4 HEAD` dla ZADANIA → brak zmian | spełnione (mierzone względem kopii, zgodnie z decyzją FC r1 wariant B) |
| K3: git diff --check | `git diff --check 10945517bee4 HEAD` → czysto | spełnione |
| Allowlista zakresu | `git diff --name-only 10945517bee4 HEAD` → 10 plików: REJESTR-RUST.md + 9 w katalogu runu; `git diff --name-only … \| grep -c '^gra/'` → 0 | spełnione |
| Stan końcowy | `git rev-parse HEAD` → 01d6a4afd9b8d2eb215eea5b4f48d618f8de9889 | spełnione |

Kryteria nieweryfikowalne w pełni: K1f (cztery z sześciu runów CI, bez polecenia w wpisie) i K1g (pomiar lokalny bez powtórzenia). Pierwsze wymaga poprawki w tekście (polecenie), drugie jest poza zakresem tej rundy.

## Ustalenia do naprawy przed FC r3 (defenseNeeded)

1. Odpowiedź Obrony na zarzut 2: źródło kopii (origin/claude/rust-sivvrn @ 92945f2e22, blob 85897df581) i konsekwencja integracji +4283 linii (nie +4269); K2 mierzone względem kopii.
2. Linia „Pomiar (CI, przed zmianą)” w dopisanym wpisie 2026-12-30: dopisać polecenie (np. `gh api repos/maciejsieracki/The-Game/actions/runs/{id}/jobs -q '.jobs[] | select(.name|startswith("MSRV")) | [.started_at,.completed_at]'`) albo wskazać plik z wynikiem dla wszystkich 6 runów.

Brak zmian w 14 dopisanych liniach REJESTR-RUST.md.

## Obserwacja poza zakresem (nit)

Wpis zawiera też zdanie o „ok. 700 s” i „ok. 501 s” jako błędnie przypisanym w poz. 86; to odsyła do decyzji właściciela, nie jest częścią tego tematu.

## Posprzątano

Worktree /tmp/claude-0/s/978716030049/scratchpad/fc-ESTR-RUST-WPISY-20261231-r2 usunięty (`git worktree remove --force`). Katalog pomocniczy z pomiarem gh usunięty. Nie uruchomiono cargo, npm, ani pushów, merge'y, PR-ów.
