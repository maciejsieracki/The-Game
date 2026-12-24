Odczyt: 2026-12-24T05:43:08.533Z (UTC), repo `maciejsieracki/The-Game`, gałąź `rust-port-wip/civ3-claude-20261220`.
Próba: 337 przebiegów (od 2026-12-20T09:40:49Z do 2026-12-24T04:34:11Z). Zakończone: 336. W toku, pominięte: 1.
Wyniki przebiegów (zakończone): zielone 170, czerwone 112, anulowane 54, inne 0.

| Workflow | Job | Przebiegi | Zielone | Czerwone | Anulowane | Mediana czasu joba | Rozrzut min–maks | Najdłuższy krok (mediana) | Ostatni przebieg (id runu) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |
| actionlint (składnia workflow) | actionlint (wszystkie .github/workflows) | 16 | 15 | 0 | 1 | 0:44 | 0:18–0:55 | Checkout (0:40) | run 51510160116 (nr 63 w workflow, d4df7c63b) |
| Bridge contract (engine test, Tauri shell probe, frontend contract) | bridge contract (handler list, engine test, Tauri shell probe) | 8 | 5 | 1 | 2 | 10:51 | 4:39–15:46 | Bridge contract (node tests/bridge_contract.cjs) (9:33) | run 51510160030 (nr 36 w workflow, d4df7c63b) |
| Cargo --locked guard (workflows + lockfiles) | Every resolving cargo command uses --locked; lockfiles are current | 15 | 14 | 0 | 1 | 0:51 | 0:22–0:58 | Checkout (0:39) | run 51510160158 (nr 59 w workflow, d4df7c63b) |
| Code language (new lines in English, warn mode) | Lint added lines for Polish diacritics (warn) | 14 | 14 | 0 | 0 | 2:28 | 1:48–2:54 | Run actions/checkout@v4 (1:52) | run 51510160112 (nr 55 w workflow, d4df7c63b) |
| Frontend v2 (typecheck + harness mapy 168x120 w Chromium) | Typecheck i harness:mapa-duza | 50 | 50 | 0 | 0 | 1:26 | 0:59–9:06 | Harness nowej gry (newgame, Chromium) (1:18) | run 51510160201 (nr 132 w workflow, d4df7c63b) |
| Rust engine (Linux + Windows parity) | civ-i18n (fmt, test, clippy) | 34 | 32 | 0 | 2 | 0:55 | 0:25–1:09 | Checkout (0:39) | run 51489606892 (nr 1001 w workflow, ee5e0c7d0) |
| Rust engine (Linux + Windows parity) | Native Windows parity, tests, clippy and benchmarks | 77 | 8 | 40 | 29 | 26:20 | 0:02–83:53 | All engine targets (51:58) | run 51489606892 (nr 1001 w workflow, ee5e0c7d0) |
| Rust engine (Linux + Windows parity) | Public parity, tests, clippy and benchmarks | 77 | 9 | 38 | 30 | 38:56 | 0:41–64:37 | All engine targets (37:49) | run 51489606892 (nr 1001 w workflow, ee5e0c7d0) |
| Rust lint (fmt + clippy: view-model, client, src-tauri; straznik pokrycia) | civ-client (fmt, clippy) | 18 | 17 | 0 | 1 | 1:31 | 0:46–1:45 | Checkout (0:41) | run 51510160202 (nr 67 w workflow, d4df7c63b) |
| Rust lint (fmt + clippy: view-model, client, src-tauri; straznik pokrycia) | civ-desktop (fmt, clippy; cechy domyslne i gpu3d) | 18 | 16 | 0 | 2 | 3:32 | 2:47–11:29 | Clippy (cechy domyslne) (1:45) | run 51510160202 (nr 67 w workflow, d4df7c63b) |
| Rust lint (fmt + clippy: view-model, client, src-tauri; straznik pokrycia) | civ-view-model (fmt, clippy) | 18 | 17 | 0 | 1 | 0:58 | 0:24–1:10 | Checkout (0:40) | run 51510160202 (nr 67 w workflow, d4df7c63b) |
| Rust lint (fmt + clippy: view-model, client, src-tauri; straznik pokrycia) | Straznik pokrycia fmt/clippy (node --test) | 18 | 17 | 1 | 0 | 0:46 | 0:17–0:53 | Checkout (0:39) | run 51510160202 (nr 67 w workflow, d4df7c63b) |
| Rust lint (fmt + clippy: view-model, client, src-tauri; straznik pokrycia) | web-compare-engine-inputs (fmt, clippy) | 3 | 3 | 0 | 0 | 1:23 | 1:14–1:34 | Checkout (0:39) | run 51510160202 (nr 67 w workflow, d4df7c63b) |
| Rust renderer (scaffold, CPU + GPU feature build) | Format, clippy and tests (no GPU) | 71 | 27 | 36 | 8 | 5:44 | 1:43–18:19 | Tests (feature gpu, on lavapipe, serial; SKIPPED without adapter fails) (9:11) | run 51510160115 (nr 341 w workflow, d4df7c63b) |
| Rust renderer (scaffold, CPU + GPU feature build) | MSRV 1.87 build and tests (feature gpu) | 71 | 58 | 7 | 6 | 8:04 | 1:31–16:48 | Tests on MSRV with the committed lock (gpu on lavapipe, serial; SKIPPED or crash fails) (12:32) | run 51510160115 (nr 341 w workflow, d4df7c63b) |
| Rust renderer (scaffold, CPU + GPU feature build) | Web vs Rust screenshot comparison (lavapipe + Chromium) | 37 | 30 | 3 | 4 | 5:22 | 2:23–12:37 | Web compare at quality high (MSAA, llvmpipe reference, 43 scenes) (4:31) | run 51510160115 (nr 341 w workflow, d4df7c63b) |
| Tauri gpu3d tests (Mesa lavapipe, REQUIRE_GPU=1) | gpu3d tests on lavapipe (serial, no skip) | 15 | 9 | 0 | 6 | 13:11 | 10:14–15:30 | Tests (feature gpu3d, serial, REQUIRE_GPU=1) (12:01) | run 51510160118 (nr 60 w workflow, d4df7c63b) |
| Tauri Windows cargo check (--locked, default and gpu3d) | cargo check --locked on Windows (default and gpu3d) | 14 | 12 | 0 | 2 | 4:46 | 3:43–5:09 | cargo check --locked (default features) (2:49) | run 51510160176 (nr 50 w workflow, d4df7c63b) |
| Tauri Windows cargo check (--locked, default and gpu3d) | Shared direct dependency versions match across lockfiles | 14 | 14 | 0 | 0 | 0:45 | 0:18–1:01 | Checkout (0:40) | run 51510160176 (nr 50 w workflow, d4df7c63b) |
| Tauri Windows x64 | Unsigned MSI and NSIS installers | 1 | 1 | 0 | 0 | 23:44 | 23:44–23:44 | Install pinned Tauri CLI (11:35) | run 50624195667 (nr 3 w workflow, 659faae09) |

Czerwone przebiegi z ostatnich 7 dni (w próbie):
- run 51510160030 (nr 36 w workflow, d4df7c63b, 2026-12-24T04:34:11Z) Bridge contract (engine test, Tauri shell probe, frontend contract): bridge contract (handler list, engine test, Tauri shell probe): Bridge contract (node tests/bridge_contract.cjs)
- run 51459139336 (nr 43 w workflow, c621cd825, 2026-12-23T23:01:36Z) Rust lint (fmt + clippy: view-model, client, src-tauri; straznik pokrycia): Straznik pokrycia fmt/clippy (node --test): Testy strażnika
- run 51279417140 (nr 940 w workflow, 5f44dc5ba, 2026-12-23T07:47:08Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: All engine targets; Public parity, tests, clippy and benchmarks: All engine targets
- run 51237238197 (nr 255 w workflow, 595b8b97e, 2026-12-23T03:24:06Z) Rust renderer (scaffold, CPU + GPU feature build): Web vs Rust screenshot comparison (lavapipe + Chromium): Web compare (run.sh, thresholds of compare.mjs), Web compare at quality high (MSAA, 13 scenes); Format, clippy and tests (no GPU): Clippy (feature gpu); MSRV 1.87 build and tests (feature gpu): Tests on MSRV with the committed lock
- run 51232625860 (nr 251 w workflow, a0901d8f4, 2026-12-23T02:55:08Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Clippy (feature gpu); MSRV 1.87 build and tests (feature gpu): Tests on MSRV with the committed lock; Web vs Rust screenshot comparison (lavapipe + Chromium): Web compare (run.sh, thresholds of compare.mjs), Web compare at quality high (MSAA, 12 scenes)
- run 51230284889 (nr 249 w workflow, 05bab6be8, 2026-12-23T02:40:17Z) Rust renderer (scaffold, CPU + GPU feature build): Web vs Rust screenshot comparison (lavapipe + Chromium): Web compare (run.sh, thresholds of compare.mjs), Web compare at quality high (MSAA, cities + units); Format, clippy and tests (no GPU): Clippy (feature gpu); MSRV 1.87 build and tests (feature gpu): Tests on MSRV with the committed lock
- run 51204577778 (nr 937 w workflow, f668ff23a, 2026-12-23T00:06:25Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: All engine targets; Public parity, tests, clippy and benchmarks: All engine targets
- run 51202005128 (nr 226 w workflow, e3826e39a, 2026-12-22T23:51:53Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51201924031 (nr 225 w workflow, 00da6cc8b, 2026-12-22T23:51:26Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51200823157 (nr 223 w workflow, d1ac198b7, 2026-12-22T23:45:11Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51199297971 (nr 221 w workflow, 7e6fe9eba, 2026-12-22T23:36:23Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51198247865 (nr 219 w workflow, 8013dc59c, 2026-12-22T23:30:42Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51198235214 (nr 218 w workflow, 3dfa6d831, 2026-12-22T23:30:38Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51189224838 (nr 216 w workflow, a0672bbe0, 2026-12-22T22:42:17Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51185364392 (nr 214 w workflow, f2f812f75, 2026-12-22T22:22:20Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51185184204 (nr 213 w workflow, 5fc837e84, 2026-12-22T22:21:27Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51181950328 (nr 211 w workflow, 5291b9c5e, 2026-12-22T22:05:26Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51181934393 (nr 210 w workflow, 4086a503d, 2026-12-22T22:05:22Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51173331915 (nr 208 w workflow, 895719ed2, 2026-12-22T21:22:52Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51172595595 (nr 206 w workflow, fc850ae97, 2026-12-22T21:19:21Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51172513491 (nr 205 w workflow, 736eff6d5, 2026-12-22T21:18:56Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51170739285 (nr 203 w workflow, 1ab7fb1bb, 2026-12-22T21:10:27Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51170556303 (nr 202 w workflow, 51d833aba, 2026-12-22T21:09:37Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51169560802 (nr 200 w workflow, 11086e73b, 2026-12-22T21:04:56Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51165866709 (nr 198 w workflow, 1ff06af2b, 2026-12-22T20:47:13Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51158056249 (nr 197 w workflow, a3e77d6ee, 2026-12-22T20:10:07Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51158019325 (nr 196 w workflow, a1a18e183, 2026-12-22T20:09:57Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51156989498 (nr 194 w workflow, 30b5c4022, 2026-12-22T20:05:11Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51156743640 (nr 193 w workflow, fe8717f2b, 2026-12-22T20:04:03Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51153413385 (nr 191 w workflow, fc29ce173, 2026-12-22T19:48:14Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51153352001 (nr 190 w workflow, 918e05fdc, 2026-12-22T19:47:58Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51152935411 (nr 188 w workflow, 752bdd9b4, 2026-12-22T19:45:57Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51152920777 (nr 187 w workflow, 856dc27e9, 2026-12-22T19:45:53Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51148884682 (nr 185 w workflow, 2a9318b7d, 2026-12-22T19:26:47Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51148807964 (nr 184 w workflow, 97a65b2aa, 2026-12-22T19:26:26Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51146893421 (nr 182 w workflow, 8ec319c85, 2026-12-22T19:17:32Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51142328025 (nr 180 w workflow, 76b6a20a7, 2026-12-22T18:56:36Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51142165218 (nr 178 w workflow, b829e341a, 2026-12-22T18:55:49Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51140806735 (nr 176 w workflow, fb47ff5e1, 2026-12-22T18:49:32Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51140717142 (nr 175 w workflow, 638e64d7d, 2026-12-22T18:49:07Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51138216584 (nr 173 w workflow, 96ca3e314, 2026-12-22T18:37:15Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51134829630 (nr 171 w workflow, a308e2081, 2026-12-22T18:21:39Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51134812701 (nr 169 w workflow, a1c2176f2, 2026-12-22T18:21:35Z) .github/workflows/rust-renderer.yml: brak jobów z porażką
- run 51124271187 (nr 167 w workflow, 0b59cb748, 2026-12-22T17:33:12Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 51113735049 (nr 166 w workflow, 3acc5ce87, 2026-12-22T16:46:00Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 51102995567 (nr 933 w workflow, d25b58ca1, 2026-12-22T15:59:11Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: All engine targets; Native Windows parity, tests, clippy and benchmarks: All engine targets
- run 51102946263 (nr 164 w workflow, 04045d7e0, 2026-12-22T15:58:58Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 51054263980 (nr 932 w workflow, 988100a8b, 2026-12-22T12:12:05Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: All engine targets; Native Windows parity, tests, clippy and benchmarks: All engine targets
- run 51027396739 (nr 931 w workflow, c0cddcbb2, 2026-12-22T09:54:11Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: All engine targets; Public parity, tests, clippy and benchmarks: All engine targets
- run 51014992679 (nr 163 w workflow, a47660fcf, 2026-12-22T08:50:24Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 51010735176 (nr 162 w workflow, 2218cd8f4, 2026-12-22T08:27:41Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 51005170042 (nr 161 w workflow, d65b1ef67, 2026-12-22T07:56:27Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50994847199 (nr 160 w workflow, 3f3d9dcad, 2026-12-22T06:54:53Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50989062777 (nr 930 w workflow, d4a2c773c, 2026-12-22T06:19:06Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: All engine targets; Public parity, tests, clippy and benchmarks: All engine targets
- run 50988423341 (nr 159 w workflow, d1c65d7a6, 2026-12-22T06:15:06Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50983131612 (nr 158 w workflow, dde664eb0, 2026-12-22T05:40:49Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50977752782 (nr 157 w workflow, dcd9e85a4, 2026-12-22T05:05:32Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50968185636 (nr 156 w workflow, e61cf8a5d, 2026-12-22T04:00:59Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50950402504 (nr 929 w workflow, 0dd86b65c, 2026-12-22T02:04:05Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: All engine targets; Native Windows parity, tests, clippy and benchmarks: All engine targets
- run 50950352669 (nr 155 w workflow, ba2321eda, 2026-12-22T02:03:46Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50940149489 (nr 926 w workflow, 7b4fe2875, 2026-12-22T00:58:24Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: All engine targets; Native Windows parity, tests, clippy and benchmarks: All engine targets
- run 50940133095 (nr 154 w workflow, 47e1f737a, 2026-12-22T00:58:17Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50923241927 (nr 153 w workflow, ce498a7f9, 2026-12-21T23:16:25Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50920586485 (nr 924 w workflow, b802c9a1e, 2026-12-21T23:01:45Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: All engine targets; Native Windows parity, tests, clippy and benchmarks: All engine targets
- run 50917223022 (nr 152 w workflow, 580873ffc, 2026-12-21T22:42:44Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50907390263 (nr 151 w workflow, ac3c55559, 2026-12-21T21:49:46Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50897736154 (nr 922 w workflow, 9aa6954b5, 2026-12-21T20:59:23Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: All engine targets; Public parity, tests, clippy and benchmarks: All engine targets
- run 50897736143 (nr 150 w workflow, 9aa6954b5, 2026-12-21T20:59:23Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50886413133 (nr 148 w workflow, 7e09b8e32, 2026-12-21T19:59:17Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50877697759 (nr 146 w workflow, 8b65aa9f4, 2026-12-21T19:12:13Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50871680208 (nr 918 w workflow, fbf8d5534, 2026-12-21T18:40:01Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: All engine targets; Native Windows parity, tests, clippy and benchmarks: All engine targets
- run 50869911311 (nr 144 w workflow, 2a8d66a38, 2026-12-21T18:30:39Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50868284120 (nr 142 w workflow, a742ab685, 2026-12-21T18:21:57Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50859252003 (nr 140 w workflow, 24d1ee8a0, 2026-12-21T17:34:19Z) Rust renderer (scaffold, CPU + GPU feature build): MSRV 1.87 build and tests (feature gpu): Tests on MSRV with the committed lock; Format, clippy and tests (no GPU): Tests (CPU only)
- run 50856938511 (nr 138 w workflow, c2b863918, 2026-12-21T17:22:07Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only); MSRV 1.87 build and tests (feature gpu): Tests on MSRV with the committed lock
- run 50852777633 (nr 136 w workflow, bf0ea05cf, 2026-12-21T17:01:15Z) Rust renderer (scaffold, CPU + GPU feature build): MSRV 1.87 build and tests (feature gpu): Tests on MSRV with the committed lock; Format, clippy and tests (no GPU): Tests (CPU only)
- run 50849363609 (nr 134 w workflow, 473f7b972, 2026-12-21T16:43:55Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only); MSRV 1.87 build and tests (feature gpu): Tests on MSRV with the committed lock
- run 50838640706 (nr 132 w workflow, 6d11f888d, 2026-12-21T15:50:23Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50831674206 (nr 910 w workflow, 54fc3a1f4, 2026-12-21T15:15:37Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: All engine targets; Native Windows parity, tests, clippy and benchmarks: All engine targets
- run 50830345834 (nr 130 w workflow, d808ed182, 2026-12-21T15:09:11Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50822474942 (nr 128 w workflow, bd45a6b24, 2026-12-21T14:28:52Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50817457381 (nr 126 w workflow, 6b3e68e8a, 2026-12-21T14:03:02Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50810771026 (nr 908 w workflow, 0184d41a4, 2026-12-21T13:25:55Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: All engine targets; Public parity, tests, clippy and benchmarks: All engine targets
- run 50810123311 (nr 124 w workflow, 6de6d29c8, 2026-12-21T13:22:23Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50803643977 (nr 122 w workflow, 852c2f9c2, 2026-12-21T12:45:40Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50796132689 (nr 120 w workflow, 01ba1bd17, 2026-12-21T12:02:02Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50788541317 (nr 118 w workflow, 018b80b20, 2026-12-21T11:16:13Z) Rust renderer (scaffold, CPU + GPU feature build): Format, clippy and tests (no GPU): Tests (CPU only)
- run 50778393185 (nr 900 w workflow, 857f6f168, 2026-12-21T10:16:06Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: Clippy; Public parity, tests, clippy and benchmarks: Clippy
- run 50755325917 (nr 888 w workflow, 4f7975c41, 2026-12-21T07:55:16Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: All engine targets; Native Windows parity, tests, clippy and benchmarks: All engine targets
- run 50741997619 (nr 882 w workflow, 750b92103, 2026-12-21T06:19:37Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: All engine targets; Native Windows parity, tests, clippy and benchmarks: All engine targets
- run 50728559836 (nr 864 w workflow, c3fd59791, 2026-12-21T04:30:30Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: Disable autocrlf (LF jak na Linuksie)
- run 50724422894 (nr 862 w workflow, 19db59358, 2026-12-21T03:55:13Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: Disable autocrlf (LF jak na Linuksie); Public parity, tests, clippy and benchmarks: All engine targets
- run 50718271996 (nr 860 w workflow, 1b2e64ea5, 2026-12-21T03:01:57Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: All engine targets; Native Windows parity, tests, clippy and benchmarks: Disable autocrlf (LF jak na Linuksie)
- run 50714367117 (nr 858 w workflow, 8522266ed, 2026-12-21T02:27:11Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: Disable autocrlf (LF jak na Linuksie); Public parity, tests, clippy and benchmarks: All engine targets
- run 50710521728 (nr 856 w workflow, 63dfe5549, 2026-12-21T01:54:07Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: Disable autocrlf (LF jak na Linuksie); Public parity, tests, clippy and benchmarks: All engine targets
- run 50704161172 (nr 854 w workflow, b8c8a2224, 2026-12-21T00:56:44Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: Disable autocrlf (LF jak na Linuksie); Public parity, tests, clippy and benchmarks: All engine targets
- run 50701645625 (nr 852 w workflow, 5197a957f, 2026-12-21T00:33:48Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: Disable autocrlf (LF jak na Linuksie); Public parity, tests, clippy and benchmarks: All engine targets
- run 50699123907 (nr 851 w workflow, 8ce529586, 2026-12-21T00:10:59Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: All engine targets; Public parity, tests, clippy and benchmarks: All engine targets
- run 50697350095 (nr 850 w workflow, b502de5c6, 2026-12-20T23:54:05Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: brak nazwy kroku; Native Windows parity, tests, clippy and benchmarks: Format check
- run 50694487138 (nr 847 w workflow, e238d6840, 2026-12-20T23:25:11Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: Format check; Public parity, tests, clippy and benchmarks: brak nazwy kroku
- run 50693125159 (nr 845 w workflow, 84a0e4e09, 2026-12-20T23:12:00Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: brak nazwy kroku; Native Windows parity, tests, clippy and benchmarks: Format check
- run 50672818338 (nr 843 w workflow, 277ee41a2, 2026-12-20T19:59:02Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: brak nazwy kroku; Native Windows parity, tests, clippy and benchmarks: Format check
- run 50666617245 (nr 841 w workflow, 29a9049f0, 2026-12-20T19:00:10Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: Format check; Native Windows parity, tests, clippy and benchmarks: Format check
- run 50648831476 (nr 838 w workflow, 31e19e7a9, 2026-12-20T16:14:06Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: Format check; Native Windows parity, tests, clippy and benchmarks: Format check
- run 50644035340 (nr 836 w workflow, 3449ff52c, 2026-12-20T15:29:28Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: Format check; Public parity, tests, clippy and benchmarks: Format check
- run 50641653783 (nr 835 w workflow, d427eed50, 2026-12-20T15:07:31Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: Format check; Native Windows parity, tests, clippy and benchmarks: Format check
- run 50639588009 (nr 834 w workflow, 059663bb7, 2026-12-20T14:48:08Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: Format check; Public parity, tests, clippy and benchmarks: Format check
- run 50637504784 (nr 832 w workflow, dd5a597fc, 2026-12-20T14:28:26Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: Format check; Public parity, tests, clippy and benchmarks: Format check
- run 50635390220 (nr 831 w workflow, 33eae6e9f, 2026-12-20T14:08:30Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: Format check; Public parity, tests, clippy and benchmarks: Format check
- run 50633151227 (nr 830 w workflow, ad5c210dc, 2026-12-20T13:46:30Z) Rust engine (Linux + Windows parity): Native Windows parity, tests, clippy and benchmarks: Format check; Public parity, tests, clippy and benchmarks: Format check
- run 50625062896 (nr 828 w workflow, 9ffe82df5, 2026-12-20T12:27:32Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: Format check; Native Windows parity, tests, clippy and benchmarks: Format check
- run 50608841740 (nr 826 w workflow, 74752a274, 2026-12-20T09:40:49Z) Rust engine (Linux + Windows parity): Public parity, tests, clippy and benchmarks: Format check; Native Windows parity, tests, clippy and benchmarks: Format check

Koszt minut (SZACUNEK: mediana kosztu pełnego przebiegu każdego workflow, suma po workflow; nie pomiar jednego pusha): linux 90.8 min, windows 71.6 min, macos 0.0 min, inne 0.0 min.
