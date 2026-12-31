STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REJESTR-RUST-WPISY-20261231
GOAL: Poz. 149: wpisy do dyspozycje/rust-port/REJESTR-RUST.md (MSRV renderera, wyłączenie 3D na macOS), K1–K3 z 00-dispatch.md.
ZMIANY/COMMIT: stan badany fad1eccbdc183cb924d54dda5c913ef52f8c1e5a (gałąź claude-wip/d5-rejestr-rust). Zakres: dyspozycje/rust-port/REJESTR-RUST.md (+14 linii względem 92945f2e22; +4283 względem a8c7b35ab4), katalog runu (00-dispatch.md). Commit 5769fbe306 (wpisy) i fad1eccbdc (obrona R1, zmiana 3+3 linii) — oba w allowliście. Brak zmian w gra/.
TESTY: nie uruchamiano cargo ani npm (dokumentacja, bez kodu). Weryfikacja poleceniami git: patrz tabela K1–K3 poniżej. Worktree FC (fc-ESTR-RUST-WPISY-20261231-r1) usunięty.
BLOKADY: zarzut 2 (zakres pliku względem bazy) nieusunięty.
RUNDY: 1/10
NASTĘPNY KROK: obrona r2 usuwa zarzut 2 (wariant wybiera orkiestrator), potem FC r2 od nowa.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty
Brak odpowiedzi w tej rundzie: każdy zarzut liczy się jako PRZYJMUJĘ. Stan fad1ecc zawiera jednak poprawki z obrony R1 (commit fad1eccbdc), które zweryfikowano niżej.

## Orzeczenia per zarzut
1. NAPRAW (wykonane w fad1ecc, zweryfikowane). Wpis R-CLAUDE-P4-3D-DOMYSLNIE-20261231 (REJESTR-RUST.md:4281) ma teraz SHA f2684057bc przy każdym odniesieniu do kodu. Sprawdzono:
   - f2684057bc istnieje; jest w origin/rust-port-wip/claude-d5-partia2-fc; NIE jest w origin/rust-port-wip/civ3-claude-20261220 (zgodne z treścią wpisu);
   - src-tauri/Cargo.toml:21 @ f2684057bc = `default = ["gpu3d"]`;
   - src-tauri/src/gpu3d/mod.rs:749–752 @ f2684057bc = fn supported(macos) zwracająca błąd dla macOS;
   - mod.rs:312 @ f2684057bc = #[cfg(not(target_os = "macos"))] przy transparent(true);
   - mod.rs:950 @ f2684057bc = test the_3d_view_is_not_offered_on_macos.
   W 5769fbe306 Cargo.toml:18 to `default = []`, co potwierdza, że wcześniejsze odniesienia bez SHA były błędne.
2. NAPRAW (zarzut realny, nieusunięty). Plik REJESTR-RUST.md nie istnieje w bazie wskazanej w dispatchu (BAZA: FETCH_HEAD = origin/rust-port-wip/civ3-claude-20261220, tip 831c6d115e) ani w a8c7b35ab4. Nie istnieje też w 831c6d115e (git cat-file -e: brak). Plik istnieje tylko w origin/claude/rust-sivvrn @ 92945f2e22 (4269 linii). Commit dodaje więc nowy plik: `git diff --stat a8c7b35ab4 HEAD` = 4283 insertions, status A; względem civ3 tip 831c6d115e: 4308 insertions w 2 plikach. Sam wpis źródłowy (wpis-REJESTR-RUST.md, linia 3) mówi, że NIE tworzy REJESTR-RUST.md na tej gałęzi, czyli zamiar to dopisanie. Ponadto gałąź rozjechała się z tipem BAZY: merge-base z civ3 tip = 7b50640f55, HEAD ma 3 commity poza civ3, civ3 ma 2 poza HEAD. Poprawka (wariant wybiera orkiestrator):
   - wariant A: oprzeć commit na gałęzi, na której REJESTR-RUST.md istnieje, wtedy diff = 14 dopisanych linii (zweryfikowane: `git diff --stat 92945f2e22 HEAD -- REJESTR-RUST.md` = 14 insertions, 0 deletions);
   - wariant B: jawnie opisać w commicie i raporcie Operatora, że plik jest kopią z 92945f2e22 + 14 linii, i zaktualizować K2 (K2 w dispatchu mówi o dopisaniu do istniejącego pliku, a plik w BAZIE nie istnieje).
   Bez jednego z wariantów K2 jest niespełnione względem bazy, a merge do civ3 da nowy plik zgodny z rust-sivvrn i ryzyko add/add przy późniejszym scalaniu tej gałęzi.
3. NAPRAW (wykonane w fad1ecc, zweryfikowane). Punkt „Strażnik” jest przywrócony: tools/msrv-spojnosc.test.mjs:309 (na 40c687be58 i 7e42c0460c) ma test „msrv job compiles the test targets on 1.88, no run, no lavapipe”. Odniesienie do gh api jest w „Co tracimy”. Uwaga (nie blokuje): w punkcie „Pomiar (CI, przed zmianą)” zniknął zakres przebiegów „6 przebiegów, run 51657566815–51677271171” obecny w źródle. Dopisać albo odnotować skrót w raporcie Operatora.

## K1–K3 (tabela)
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: wpisy w formacie pliku (sekcje z datą i „—”, bullety) | grep -n '^## 2026-12-3' REJESTR-RUST.md → 4271 (2026-12-30 MSRV), 4279 (2026-12-31 3D); struktura zgodna z sąsiednimi wpisami | spełnione |
| K1b: każde twierdzenie z plik:linia lub SHA | SHA: f2684057bc, 9d9b58aab, 40c687be58, 7e42c0460c, 050919b90a, 92945f2e22 — istnieją (git cat-file -t). Plik:linia 3D (pkt 1) — zgodne. MSRV @ 7e42c0460c: `msrv:` linia 162, `cargo test … --no-run` linia 191, Mesa w jobie linux linia 131–135, job linux 69, linux 1.100.1 (linia 101). Ancestry (merge-base --is-ancestor): 40c687be58 w origin/rust-port-wip/claude-d5-msrv-no-run-fc i civ3 tip; 7e42c0460c w claude-d5-msrv-no-run-fc; f2684057bc i 9d9b58aab w claude-d5-partia2-fc; f2684057bc NIE w civ3 tip (zgodne z wpisem) | spełnione dla SHA i plik:linia |
| K1c: liczby CI i pomiary (119/7/0 z 126 przebiegów, 79 czerwonych, 588–1078 s, 479–715 s, 2m38s, 128 binarek) | nie zmierzono: wymagają gh api (historia CI) i uruchomienia cargo +1.88.0 (poza zakresem FC dla dokumentacji). Źródła wskazane przez operatora (14-operator-r2.md, run DUBEL) są w jednym commicie, nie zweryfikowano treści | niezmierzone (wymienione osobno) |
| K2: tylko dopisanie, bez zmian istniejących wpisów | `git diff --stat 92945f2e22 HEAD -- REJESTR-RUST.md` = 14 insertions, 0 deletions (zgodne) ALE względem bazy a8c7b35ab4 / civ3 tip 831c6d115e plik jest nowy: 4283 insertions, status A | niespełnione (zakres, zarzut 2) |
| K3: git diff --check | `git diff --check a8c7b35ab4 HEAD -- REJESTR-RUST.md`, `… 92945f2e22 HEAD -- …`, `… 5769fbe306 HEAD -- …` → rc=0 dla każdego. Uwaga: bez ścieżki `git diff --check 92945f2e22 HEAD` zgłasza trailing whitespace w cudzych plikach runów (poza allowlistą tego tematu, nie dotyczy tego commita) | spełnione |

## Wynik końcowy
FAIL: zarzut 2 jest realną wadą względem K2/BAZY (plik nowy zamiast dopisania) i wymaga poprawki w obronie r2 (wariant A lub B). Zarzuty 1 i 3 są naprawione w fad1ecc i zweryfikowane. Po obronie i FC r2 wymagane ponowne zmierzenie K1–K3.
