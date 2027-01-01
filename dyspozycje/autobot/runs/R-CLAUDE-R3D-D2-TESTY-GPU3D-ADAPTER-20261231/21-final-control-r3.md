# 21 Final Control, runda 3/10

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231
GOAL: Przy REQUIRE_GPU=1 każdy test gpu3d bez adaptera kończy się błędem; bez zmiennej pomija się jak dotąd.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Stan przeglądu: c2df01029c0b74c404a31d199218d88121f244ab (gałąź claude-wip/d2-adapter-r3). Zakres = 3b3a0c000a186de54088765c8a5cb4cdcffbc874..c2df01029c: 22 pliki, wszystkie w allowliście (src-tauri/src/gpu3d/** i katalog runs tematu). Poza allowlistą nic. siege_tests.rs bez zmian względem bazy 5173292df. Baza 3b3a jest przodkiem HEAD (merge 404cceddf3). Worktree przeglądu: /tmp/claude-0/s/463370339795/scratchpad/fc-Y-GPU3D-ADAPTER-20261231-r3 (usunięty na końcu).

TESTY (zmierzone przez Final Control):
- `cargo test --locked --features gpu3d --lib gpu3d::test_gpu`, bez REQUIRE_GPU: 6/6 ok, EXIT 0. Log: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231/fc-r3-guard-normal.log
- Test LOD `window_loop_drops_solids_and_shore_from_level_2_like_the_web`, wymuszony brak adaptera (WGPU_BACKEND=vulkan VK_ICD_FILENAMES=/nonexistent/icd.json):
  - REQUIRE_GPU=1: FAILED, panika `GPU adapter required [gpu3d lod window]: GPU init failed (...)`, EXIT 101. Log: fc-r3-lod-forced-require.log
  - bez REQUIRE_GPU: `SKIPPED [gpu3d lod window]: no GPU adapter (...)`, ok, EXIT 0. Log: fc-r3-lod-forced-norequire.log
- `cargo fmt --check`: rc 0 (fc-r3-fmt.log).
- `node tools/i18n/check-new-code-en.mjs --base 3b3a0c000… --head HEAD`: 0 trafień, rc 0.
- `git diff --check 3b3a0c000a186de54088765c8a5cb4cdcffbc874 HEAD`: rc 2, `dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-TESTY-GPU3D-ADAPTER-20261231/tabela.md:108: new blank line at EOF`. Raport Operatora (18-operator-r3.md, pole TESTY) podaje rc 0: to jest niezgodne z faktem.
- Symulacja logiki strażnika `every_adapter_request_is_a_skip_site_or_fails_loudly` w Pythonie (skrypty fc-r3-guard-sim.py, fc-r3-guard-sim2.py w scratchpadzie): drzewo bez odchyleń; mutacja B (usunięte wywołanie no_adapter i odległe gołe żądanie w nowym teście) wykryta; mutacja C (gołe żądanie 1 linię przed istniejącym no_adapter, present.rs przed linią 696) przechodzi.
- Nie zmierzone przez Final Control, z powodu: clippy (z cechą i bez), pełne przebiegi gpu3d w obu trybach (kilkanaście minut pod wspólną blokadą cargo), bramki-przed-push i testy node frontend-v2 (zależą od node_modules i trwają minuty), bridge_contract (nie dotyczy: src-tauri/src/lib.rs nie zmieniony). Wyniki Operatora (r3-forced-require.log 292/45/14; r3-normal-a.log 284/0/10; r3-normal-b.log 53/0/4; r3-gate-clippy-*.log) nie zostały potwierdzone przez Final Control.

TABELA KRYTERIÓW KOŃCA (K1: dispatch pkt 1-4 oraz dopiski rund 2 i 3):
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1-1 tabela.md: test → sposób pomijania przed i po | Plik istnieje; wiersze grupy A (34 + LOD), BRAK (5 siege), B i A2; `grep -c '^| ' tabela.md` = 57 | spełnione |
| K1-2 jeden wspólny pomocnik; pokaz z wymuszonym brakiem adaptera: błąd z REQUIRE_GPU=1, pominięcie bez | `grep -rn 'fn no_adapter' src-tauri/src/gpu3d`: jeden publiczny `no_adapter` (test_gpu.rs:28) i prywatny `no_adapter_line`. LOD: REQUIRE_GPU=1 FAILED, bez: SKIPPED ok (logi wyżej). Pełny przebieg nie powtórzony | spełnione (dla próbki jednego testu) |
| K1-3 test pilnuje, że nowy test nie pominie się po cichu; czerwienieje po cofnięciu | Strażnik: 6/6 ok. Symulacja: mutacja B wykryta; mutacja C przechodzi | NIESPEŁNIONE w wąskim przypadku (gołe żądanie 1 linię przed istniejącym no_adapter), reszta spełniona |
| K1-4 istniejące asercje nie usunięte ani nie osłabione | `git diff 3b3a..HEAD -- src-tauri/src/gpu3d`: usunięte `assert!(REQUIRE_GPU != 1)` w resize_leak_tests.rs:216-220 zastąpione przez `no_adapter` (ta sama panika). Asercje na wynikach nie usunięte | spełnione |
| K1-4 bramki zielone | fmt rc 0; check-new-code-en 0 trafień; strażnik 6/6; `git diff --check` rc 2 | NIESPEŁNIONE (git diff --check) |
| Dopisek r2: nazwany wyjątek UNMIGRATED_SITE, siege_tests.rs jak w bazie, 5 testów siege jako BRAK | `git diff 5173292df HEAD -- siege_tests.rs` pusty; `unmigrated_site_occurs_once` ok; tabela ma 5 wierszy BRAK | spełnione |
| Dopisek r3: scalenie wip 3b3a bez rebase | `git merge-base --is-ancestor 3b3a0c000… HEAD`: tak; merge 404cceddf3 | spełnione |
| Dopisek r3: poprawka LOD (test_gpu::no_adapter) | runtime.rs:2633 wywołuje `no_adapter("gpu3d lod window", &err)`; zmierzone (LOD forced) | spełnione |
| Dopisek r3: tabela.md zaktualizowana | wiersz LOD w grupie A; sekcja „Wynik rundy 3” | spełnione |
| Dopisek r3: pełne testy gpu3d w obu trybach, bramki, baza KOD-EN = 3b3a | Pełne przebiegi NIE zmierzone przez FC (koszt); baza KOD-EN 3b3a zmierzona: 0 trafień | częściowo, reszta nie zmierzona (powód wyżej) |

ZARZUTY:
1. ODDAL (nieaktualny). W c2df panika już brzmi `GPU init failed` (test_gpu.rs:19), zmierzone w logu LOD. Linia SKIPPED zachowuje `no GPU adapter` celowo: CI (.github/workflows/tauri-gpu3d.yml:217) czyta tylko `SKIPPED.*no GPU adapter`.
2. NAPRAW (nieblokujące, luka realna, teza o sumach fałszywa). Strażnik `every_adapter_request_is_a_skip_site_or_fails_loudly` nie porównuje sum. Sprawdza parowanie lokalne: każde żądanie ma wywołanie no_adapter w oknie 8 linii, każde wywołanie ma żądanie w oknie. Usunięte wywołanie plus odległe gołe żądanie jest wykryte (mutacja B). Realna luka: dodatkowe gołe `GpuContext::new_headless()` leżące 1 linię przed istniejącym `no_adapter(` przechodzi (mutacja C). Poprawka: licznik per plik (liczba żądań bez loud/unmig równa się liczbie wywołań no_adapter w pliku) oraz test z mutacją C.
3. ODDAL (nieaktualny). W c2df nie ma `ends_with` w test_gpu.rs ani w gpu3d (grep pusty). `fails_loudly` używa dokładnego dopasowania linii z `LOUD_SITES`, a `loud_sites_occur_once` jest zielony.
4. DO DECYZJI CZŁOWIEKA (orkiestrator). Stopki commitów 6d075d1c7b, b762cc4867, d3af8b4166 i c2df01029c mają `Co-Authored-By: Claude Haiku 5.5`. Dispatch (ae9da8ee9bfdd73c3f23f7895c2d6dbd822bb3b3, 00-dispatch.md linia 43) wymaga stopki bez nazwy modelu, `Claude <noreply@anthropic.com>`. Dwie instrukcje są sprzeczne. Nie blokuje merytorycznie, historii nie zmieniano.

Uwaga poza zakresem: zmiana asercji `MouseMove` w camera.rs (`change_reports_drive_redraws`) pochodzi z wcześniejszego tematu (75dcd207de), nie z tej rundy, i nie leży w zakresie 3b3a..HEAD.

findings (ustalenia do naprawy, runda 4 na tym samym ID):
1. Bramka `git diff --check` niespełniona: tabela.md:108 (pusty wiersz na końcu pliku). Poprawka: usunąć pusty wiersz na końcu pliku. Po poprawce `git diff --check 3b3a0c000a186de54088765c8a5cb4cdcffbc874 HEAD` ma dać rc 0. Skorygować w 18-operator-r3.md wiersz `git diff --check … rc 0` (teza fałszywa).
2. (nieblokujące) Strażnik every_adapter_request_is_a_skip_site_or_fails_loudly w src-tauri/src/gpu3d/test_gpu.rs: dodać licznik per plik (żądania bez loud/unmig == wywołania no_adapter), plus test z mutacją C (gołe żądanie 1 linię przed istniejącym no_adapter, present.rs ok. linii 693-696) jako dowód czerwieni.

NASTĘPNY KROK: Operator, runda 4/10, na tym samym ID i gałęzi: pkt 1 (obowiązkowo) i pkt 2 (opcjonalnie). Potem Evaluator i Final Control. Nie integrować przed PASS.
RUNDY: 3/10
BLOKADY: git diff --check (pkt 1). Zarzut 4 wymaga decyzji orkiestratora (stopka).
DEPLOY/PUSH: NIE WYKONANO
