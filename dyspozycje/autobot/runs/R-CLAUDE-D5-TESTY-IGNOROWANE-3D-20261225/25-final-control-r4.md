> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręcznie uruchamiany job wykonuje wszystkie testy #[ignore] gpu3d i renderera; strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary (runda 4/5, Final Control, weryfikacja na bce25fe5669551fbc7ebd34deb39c521f383577a).
ZMIANY/COMMIT: Brak zmian w repo (FC nie poprawia kodu i nie commituje). Zakres zmian rundy względem e5fad4d3f (15 plików, wszystkie w allowliście): .github/workflows/tauri-gpu3d.yml; tools/bramki-przed-push.map.json; tools/ignorowane-testy-lista.json; tools/ignorowane-testy.mjs; tools/ignorowane-testy.test.mjs; katalog runu (10 plików). Brak zmian w gra/, src-tauri/src, Cargo.toml, Cargo.lock, rust-port/. Zakres względem bazy 38e8e9e (101 plików) zawiera już wcześniej scalone zmiany gałęzi wip (e5fad4d3f); nie są przedmiotem tej rundy.
TESTY: (szczegóły w tabelach K1 poniżej)
  - Stan: HEAD = bce25fe566 (zweryfikowany). Worktree FC: git worktree add --detach, usunięty po pomiarach; .target usunięty.
  - G2 na lavapipe, 14 osobnych wywołań `node tools/ignorowane-testy.mjs --uruchom --tylko Txx --root <wt>`, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/lvp_icd.json: 14 z 14 OK, rc=0 dla każdego; 0 SKIPPED; w każdym wyjściu `running 1 test` i `test result: ok. 1 passed; 0 failed`. Pomiar real/user (test bez kompilacji, kompilacja grupy przed zegarem):
    T01 44.5/44.8 s; T02 848.7/858.9 s (94% limitu 900 s); T03 203.2/206.0 s; T04 19.0/18.9; T05 19.1/19.0; T06 19.5/19.4; T07 28.6/27.8; T08 18.8/18.8; T09 96.1/97.2; T10 21.8/21.8; T11 342.5/341.9; T12 0.2/0.2; T13 4.4/4.3; T14 2.3/2.1.
    Dowód lavapipe: T02 `adapter: name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan`; T03 `leak: battle GpuCopy map=true: llvmpipe (LLVM 20.1.2, 256 bits)`; T09 `render 1x name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan`.
  - G4 czerwony przypadek: bez ICD T03 → FAIL, kod wyjscia 101, rc=1, nazwany w logu `CZERWONY T03 ...`; T04 (bez GPU) bez ICD → OK, rc=0.
  - G7: (a) nowy #[ignore] spoza listy w kopii źródła → `scene.rs:5254: mutacja_nowy_ignore: #[ignore] spoza listy`, rc=1; (b) atrybut zdjęty z T01 → `wpis z listy bez #[ignore] w kodzie`, rc=1; (c) funkcja T01 przemianowana → rc=1; po przywróceniu straznik OK 14/14. Mutacje na kopii w katalogu scratch, nie w worktree. (d) `--tylko T99` → rc=2; prawdziwy binarek `civ_desktop_lib` z `--exact nie_ma_takiego` → `running 0 tests`, rc=0, ocenWynik → FAIL (zero testow uruchomionych).
  - G8: actionlint rc=0; `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 522 pass, 0 fail; tools/bramki-przed-push.test.mjs: 65 pass; rust-testy-po-lint violations=0; rust-lint-coverage pokryte=7 wyjatki=1 brak=0; cargo-locked-check naruszeń=0; check-new-code-en --base 38e8e9e…: 0 hit(s), 43 warning(s), rc=0; `git diff --check` e5fad4d3f..HEAD rc=0.
  - Poz. 74: a0912113f jest przodkiem e5fad4d3f i HEAD; merge-tree rc=0, bez konfliktów.
  - G3 (fakty z dopisku rundy 2): gh api: tauri-gpu3d.yml i tauri-windows.yml active; runy workflow_dispatch tauri-windows.yml na rust-port-wip/civ3-claude-20261220 (2026-12-20, success) i rust-port-wip/claude-d5-cargo-lock-fc (2026-12-23, success). Teza potwierdzona.
BLOKADY: Brak technicznych. Nie zmierzone: (1) realny przebieg joba `ignorowane` i Step Summary na GitHubie (wymaga workflow_dispatch; zakaz FC); mierzona jest ścieżka kodu (emit → stdout i appendFileSync do GITHUB_STEP_SUMMARY, bez progów); (2) G3 „nie blokuje push” oceniono z pliku, nie z runu; (3) „jeden padnięty nie zatrzymuje pozostałych” potwierdzone czytaniem uruchomWszystkie, bez mutacji dwóch czerwonych naraz; (4) rust-port/engine (poz. 6 r1) poza zakresem, nie mierzone.
  Uwaga do T02: 848.7 s przy limicie 900 s (94%). Ryzyko do obserwacji przy pierwszym przebiegu na GitHubie, nie wada rundy.
RUNDY: 4/5 (Final Control r4). Limit 5 nieprzekroczony.
NASTĘPNY KROK: Orkiestrator: (a) zarzut 3: decyzja człowieka o korekcie rejestru ZADANIA-DZIALOW.md:398 („gpu3d (9) i renderera (3)” → 11 + 3 = 14) oraz odnośnika runtime.rs:2498 (test jest pod runtime.rs:2577); (b) integracja bez poprawek kodu; (c) przed READY_FOR_DEPLOY, po osobnej autoryzacji: pierwszy ręczny przebieg joba ignorowane z testy_ignorowane=true na gałęzi -fc. Polecenie (nie wykonane przez FC): gh api -X POST repos/maciejsieracki/The-Game/actions/workflows/tauri-gpu3d.yml/dispatches -f ref=<gałąź -fc> -F 'inputs[testy_ignorowane]=true'
DEPLOY/PUSH: NIE WYKONANO

ORZECZENIA PER ZARZUT
1. G2 niezamknięte (ważne): NAPRAW. Zweryfikowane ponownym pomiarem FC na bce25fe: 14 z 14 OK na lavapipe, z tabelą real/user, dowodem libtest i adaptera.
2. Nit, wpis WGPU_* (runtime.rs:3064): NAPRAW. grep -c 3064 w liście = 0; runtime.rs:3061-3064 to test window_frames_do_not_accumulate_gpu_resources bez #[ignore]; wpis runtime.rs:152 zgodny z kodem (PowerPreference::from_env()).
3. Nit, rejestr (poza tematem): DO DECYZJI CZŁOWIEKA. Fakt zgodny (ZADANIA-DZIALOW.md:398: 9 i 3, w źródle 11 + 3 = 14). Plik poza allowlistą tematu. Dodatkowo odnośnik runtime.rs:2498 jest nieaktualny (2577).
4. Nit, KOD-EN w tools/ignorowane-testy*.mjs: ODDAL. Fakt zgodny: 0 hit, 43 warn. Nagłówek check-new-code-en.mjs klasyfikuje nieakcentowane słowa w kodzie, literałach i nazwach testów jako warn (exit 0). Rozkład: (kod) 25, (literał w kodzie) 14, (nazwa testu) 3, (komunikat dla ludzi) 1; w komentarzach brak trafień. Dispatch wymaga angielskich komentarzy, G8 wymaga zera trafień: oba spełnione.

K1 KRYTERIA (bce25fe5669551fbc7ebd34deb39c521f383577a)
kryterium | pomiar | wynik
G1 spis #[ignore] (14 = 11 gpu3d + 3 renderer) | grep -rn '#\[ignore' src-tauri rust-port/renderer: 14 trafień zgodnych z listą; straznik OK | spełnione (nit: profil=dev dla części wpisów bez wzmianki w komentarzu testu)
G2 każdy test na lavapipe, real/user, wynik | 14 osobnych --tylko Txx: 14 OK, tabela real/user, llvmpipe w T02/T03/T09, 0 SKIPPED | spełnione
G2 niedziałające z przyczyną | 0 niedziałających | spełnione
G3 job tylko na żądanie, nie blokuje push | workflow_dispatch.inputs.testy_ignorowane; if: workflow_dispatch && inputs; actionlint rc=0; metadane gh api potwierdzają dopisek | spełnione (z pliku, nie z runu)
G3 gotowe polecenie gh api dispatches | podane w NASTĘPNY KROK, nie wykonane | spełnione
G4 brak adaptera / zero / SKIPPED czerwieni; nazwa niedziałającego; reszta biegnie; Step Summary bez progów | bez ICD: T03 FAIL rc=1 nazwany; T04 bez GPU OK; 0 testów: FAIL; pętla uruchomWszystkie bez przerwania | spełnione z wyjątkiem realnego runu GitHub
G5 strażnik w istniejącym jobie i bramkach lokalnych; powód wymagany | krok straznik w gpu3d i ignorowane; bramka ignorowane-testy w mapie; bramki test 65/65; M1 wykrywa | spełnione
G6 bez naprawy/usunięcia; lista z przyczyną i działem | brak zmian w src-tauri i rust-port; dzial D2 (T01-T11), D1 (T12-T14) | spełnione
G7 mutacje i pusty filtr | M1 rc=1; M2/M3 rc=1; --tylko T99 rc=2; --exact nie_ma_takiego → FAIL | spełnione
G8 actionlint | rc=0 | spełnione
G8 node --test tools/*.test.mjs tools/i18n/*.test.mjs | 522 pass, 0 fail | spełnione
G8 strażniki workflow | violations=0; pokryte=7 brak=0; naruszeń=0 | spełnione
G8 mapa bramek z testem K2 | 65/65 | spełnione
G8 KOD-EN z --base 38e8e9e | 0 hit, 43 warn, rc=0 | spełnione
G8 git diff --check | rc=0 | spełnione
Dopisek r1: poz. 74 (a0912113f) | przodek e5fad4d3f; merge-tree rc=0 | spełnione
Zakres = allowlista (e5fad4d3f..HEAD) | 15 plików w allowliście | spełnione
Stan końcowy | HEAD = bce25fe566 | spełnione
Niezmierzalne tutaj: realny run joba ignorowane i jego Step Summary na GitHubie (wymaga workflow_dispatch; zakaz FC); realny czas na runnerze GitHub (T02 w 94% limitu).
