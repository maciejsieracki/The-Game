# 17-final-control-r2 — R-CLAUDE-D5-ENV-VULKAN-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ENV-VULKAN-20261223
GOAL: W CI renderera testy z feature gpu wykonują się na programowym adapterze Vulkan (lavapipe) zamiast być pomijane, a ciche pominięcie czerwieni job.
ZMIANY/COMMIT: gałąź claude-wip/d5-env-vulkan, HEAD 3e342439bff5b04db39269e7303b19f3709ca374. Baza d2d838efc9d26064b290a5962db3d19c51da1184 jest przodkiem HEAD (merge-base zgodny). Zakres zmian względem bazy = allowlista: `.github/workflows/rust-renderer.yml` (joby linux i msrv, komentarz nagłówkowy) oraz katalog `dyspozycje/autobot/runs/R-CLAUDE-D5-ENV-VULKAN-20261223/`. Poza allowlistą: brak. `rust-port/renderer/**`, `gra/` i `WERSJE.md` nietknięte. Runda 2 to commity 856824b76..3e342439b; korekta zarzutu 1 zmienia wyłącznie linię 13 raportu 14-operator-r2.md.
TESTY: patrz sekcja „Kryteria końca” niżej (K1–K8, zmierzone ponownie przez FC).
BLOKADY: K8 nie zmierzone (wymaga pushu i przebiegu CI, poza uprawnieniami FC). Brak innych blokad.
RUNDY: 2/5
NASTĘPNY KROK: Orkiestrator decyduje o integracji claude-wip/d5-env-vulkan (werdykt PASS-WITH-NOTES, bez ustaleń wymagających poprawki przed integracją). Uwagi U1 i U2 można załatwić przy integracji lub w rundzie 3, opcjonalnie. Push i K8 wyłącznie po osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO

## Zakres i przygotowanie

- Dispatch podaje pełny SHA commita 3e342439bd4ff1d0b6ab4a0b7e3e72b5a1d4d4b5, którego nie ma w repo. Prawdziwy HEAD gałęzi to 3e342439bff5b04db39269e7303b19f3709ca374 (prefiks 3e342439b zgodny z logiem). Oceniono HEAD gałęzi. Pełny SHA bazy z dispatchu (d2d838efc9d26064b290a5962db3d19c51da1184) jest poprawny.
- Świeży worktree FC: `/tmp/claude-0/s/978716030049/scratchpad/fc-E-D5-ENV-VULKAN-20261223-r2` (detached HEAD 3e342439b). Usunięty na końcu.
- Dane z CI: `gh api repos/maciejsieracki/The-Game/actions/runs/<id>/jobs` oraz `.../actions/jobs/<id>/logs`. Logi CI i logi lokalne w `/tmp/claude-0/s/978716030049/scratchpad/fc-r2-logs/`.
- Ograniczenie procesowe: otworzyłem `14-operator-r2.md`, bo zarzut 1 cytuje jego treść. Nie otwierałem raportów Evaluatora, Final Control ani innych plików katalogu runs/, zgodnie z dispatchem.
- Worktree tematu `wt-env-vulkan` ma w indeksie (staged, niezacommitowany) plik `16-obrona-r2.md`. Nie jest w commicie 3e342439b i nie został przeze mnie ruszony. Przy integracji trzeba to uwzględnić.

## Zarzuty i odpowiedzi

### Zarzut 1 — dolna granica baseline msrv w 14-operator-r2.md:13 — NAPRAW (już w 3e342439b, zweryfikowane)

Odpowiedź (PRZYJMUJĘ) jest zgodna z faktami. Sprawdzone w GitHub API:
- run 51281450152, job 158409893622 „MSRV 1.87 build and tests (feature gpu)”: started 07:59:12Z, completed 08:05:28Z, czyli 6 min 16 s.
- run 51273882111, job 158384958621: 07:14:47Z → 07:23:11Z, czyli 8 min 24 s.

Linia 13 po korekcie ma „baseline 6 min 16 s – 8 min 24 s” z przypisaniem do przebiegów i jobów, i te wartości się zgadzają. Górna granica 8,4 + 1,0 + 5,52 = 14,92 min, zapas 5,08 min, decyzja „msrv = 20” bez zmian. `git diff 856824b76 3e342439b` ma jedną zmianę (1 wstawienie, 1 usunięcie), w linii 13. `git diff --check` zwraca rc=0.

## Kryteria końca (K1–K8), zmierzone przez FC

K1 — pomiar PRZED: OK.
- CI, run 51281450152, job linux 158409893245: 53 linie „SKIPPED”, z czego 53 zawierają „no GPU adapter”. Job msrv 158409893622: 53 linie. Log: `fc-r2-logs/ci-158409893245.log`.
- Lokalnie, symulacja stanu sprzed zmiany (`WGPU_BACKEND=vulkan VK_ICD_FILENAMES=/nonexistent`, `--features gpu`): 53 linie SKIPPED, 922 passed, 0 failed, 2 ignored. Zgodne z CI. Log: `fc-r2-logs/cargo-noadapter3.log`.
- Uwaga metodologiczna: samo `VK_ICD_FILENAMES=/nonexistent` nie wystarcza. Kontener ma Mesa GL, wgpu wybiera wtedy adapter GL (llvmpipe), a trzy testy w `gpu_antialias` padają na `textureLoad` z tekstur głębi. To artefakt tego kontenera, nie wada workflow. W CI z lavapipe wgpu wybiera Vulkan (probe: backend=Vulkan).

K2 — workflow: OK.
- linux: instalacja `mesa-vulkan-drivers libvulkan1` (linie 67–70). Krok testów (72–79) ma `set -o pipefail` (linia 74), `cargo test ... | tee` (75) i strażnik `grep -qE 'SKIPPED.*no GPU adapter'` z `::error::` i `exit 1` (76–79).
- msrv: lavapipe zainstalowany (99–102), krok 104–111 identyczny z linux. Uzasadnienie dla msrv bez lavapipe nie jest potrzebne.
- web-compare i jego kroki nietknięte.

K3 — lokalnie z lavapipe: OK.
- Adapter: `llvmpipe (LLVM 20.1.2, 256 bits)`, backend=Vulkan, Mesa 25.2.8 (probe).
- `cargo test --locked --all-targets --features gpu`, katalog docelowy prywatny, rc=0. 117 wyników binarek.
- Wynik: 922 passed, 0 failed, 2 ignored. SKIPPED = 0, „no GPU adapter” = 0. Suma czasów binarek testowych 284,07 s. Operator r1 podał 312,6 s (suma) i 331 s (wall).
- Wynik każdego testu: 922 linii `... ok` w logu `fc-r2-logs/cargo-gpu2.log`. Nie przepisuję ich do raportu.
- Dwa ignorowane testy: `pick_timing_168x120` (#[ignore] na pomiar czasu, oczekiwane) oraz `upload_and_read_back_every_level` (`atlas_gpu.rs:101`, #[ignore] z komunikatem „none in the container”). Drugi jest poza allowlistą (N3).
- Plik `fc-r2-logs/cargo-gpu.log` z pierwszego biegu w tle jest niekompletny (50 z 117 binarek, bez kodu wyjścia). Nie używam go. Wynik pochodzi z `cargo-gpu2.log`.
- Nie mierzono msrv 1.87 lokalnie (w kontenerze jest rustc 1.97, 1.87 nie zainstalowany). Msrv zostaje do K8.

K4 — nie dotyczy. Na lavapipe nie padł żaden test GPU (0 FAILED). Nie ma podstawy do DECISION_REQUIRED.

K5 — czas, zmierzone i przeliczone ponownie: OK.
- linux: baseline CI 12 min 59 s – 13 min 34 s (run 51281450152, job 158409893245: 07:59:14 → 08:12:13 = 12 min 59 s; run 51273882111, job 158384958934 → 07:14:48 → 07:28:22 = 13 min 34 s). Plus apt ~1 min (szacunek, pakiety już były w kontenerze, nie zmierzone). Plus testy GPU 284–331 s. Górna granica 13,57 + 1,0 + 5,52 = 20,09 min. Limit 30 min, zapas ok. 9,9 min.
- msrv: baseline 6 min 16 s – 8 min 24 s, plus apt ~1 min, plus testy GPU 5,52 min. Górna granica 14,92 min, zapas 5,08 min. Reguła działu (zmiana tylko przy zapasie poniżej 5 min) nie została naruszona, limit 20 bez zmian.
- Szacunek jest zachowawczy: dolicza pełny bieg testów GPU, a baseline już zawiera pomijany krok.

K6 — strażnik w obie strony: OK.
- Krok z workflow (linie 74–79 i 106–111) wyciągnięty dosłownie i uruchomiony `bash -e`. `cargo` zastąpiony funkcją zwracającą zadany log i kod.
- Wyniki identyczne dla linux i msrv: A (linia SKIPPED, rc 0) → czerwony, `::error::` 1×. B (czysto, rc 0) → zielony. C (czysto, rc 101) → rc 101. D (SKIPPED, rc 101) → rc 101.
- E: prawdziwa linia z logu CI (`SKIPPED [on]: no GPU adapter ...`) z rc 0 → czerwony. Skrypt: `fc-r2-logs/replay.sh`.

K7 — actionlint i komentarze: OK z uwagą.
- actionlint v1.7.7 (binarka poza repo) na `rust-renderer.yml`: rc=0, bez ostrzeżeń.
- `git diff --check` (d2d838efc..HEAD): rc=0.
- Komentarz przy `timeout-minutes: 30` (linie 36–37) jest zgodny z pomiarem.
- Komentarz nagłówkowy zawiera nieścisłość opisaną w U2.

K8 — NIE MIERZONE. Wymaga pushu i przebiegu rust-renderer na gałęzi. FC nie pushuje. Pozostaje do osobnej autoryzacji.

## Uwagi (nie blokują integracji)

- U1 (nit, dopisek R2-2, 14-operator-r2.md:16): „Baseline CI linux: 13 min 00 s – 13 min 34 s”. Zmierzona dolna granica to 12 min 59 s (run 51281450152, job 158409893245, 07:59:14 → 08:12:13). Różnica 1 s, bez wpływu na żadną decyzję. Opcjonalnie: „12 min 59 s – 13 min 34 s”, w tej samej rundzie co korekta zarzutu 1.
- U2 (nit, komentarz nagłówkowy `rust-renderer.yml:23–25`): zdanie „libtest captures only print macros” jest nieścisłe. libtest przechwytuje też `eprint!`/`eprintln!`. Sam komentarz w liniach 27–28 i `tests/gpu_battle_lights.rs:148` to pokazują. Prawdziwy wniosek jest inny: `tests/gpu_probe.rs` pisze bezpośrednio na `std::io::stderr()`, więc jego linia jest widoczna bez `--nocapture`. Propozycja: „libtest captures the print!/eprint! macros; the probe writes straight to stderr”. Plik `gpu_probe.rs` jest poza allowlistą, więc zmiana tylko w komentarzu nagłówkowym workflow.
- U3 (znane, D1 wg dispatchu, N1): `tests/gpu_battle_lights.rs:148` używa `eprintln!` dla SKIPPED. Pominięcie w teście zaliczonym nie trafi do logu. Strażnik nadal działa, bo pozostałe 52 linie SKIPPED trafiają do logu (potwierdzone symulacją: 53 linie).
- U4 (znane, D1 wg dispatchu, N3): `tests/atlas_gpu.rs:101` ma #[ignore] z komunikatem „none in the container”, który jest nieaktualny w CI z lavapipe. Nie jest to pominięcie w runtime, więc strażnik go nie łapie. Poza allowlistą.
- U5 (margines): zapas msrv 5,08 min jest tuż nad progiem 5 min. Apt ~1 min to szacunek. Potwierdza K8 po pushu.
- U6 (proces): pełny SHA z dispatchu do FC jest błędny (patrz wyżej). Zalecana korekta dispatchu, żeby kolejne rundy miały poprawny SHA.

## Orzeczenie

- Zarzut 1: NAPRAW (fix w 3e342439b, zweryfikowany).
- Zarzuty do rozstrzygnięcia przez człowieka: brak.
- Werdykt: PASS-WITH-NOTES, defenseNeeded=false. Kod workflow spełnia K1–K7 zmierzone lokalnie i w CI. K8 otwarte do osobnej autoryzacji pushu. Uwagi U1–U2 są kosmetyczne i nie wymagają kolejnej rundy.
