> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 17-final-control-r2 · R-CLAUDE-D5-CI-GPU3D-CZAS-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-CZAS-20261225
RUNDA: 2/5
GOAL: job (albo joby) testów gpu3d w CI kończą się z co najmniej 10 min zapasu do limitu, przy tym samym zestawie testów i tej samej surowości (00-dispatch.md, sekcja GOAL).

ZMIANY/COMMIT:
- Stan zmierzony: eedbc079a05a573b82f6285edf16424253f2c9fb (tip gałęzi claude-wip/d5-gpu3d-czas). Baza fa22f255a14f12b18d7274d37764c2d2595c98cc, merge-base = baza. Commity od bazy: cce64effc (dispatch), 0654c619c, 2c03ed07f, eedbc079a.
- Pełny SHA podany w zleceniu (eedbc079a8a6b6f6a1b5d6b0f8e5a1a3f4e2c0d1) NIE istnieje w repo (`git cat-file`: bad object). Zgodny jest tylko 8-znakowy prefiks. Zmierzono faktyczny tip. Rozbieżność leży po stronie zlecenia, nie repo.
- Zakres (git diff fa22f255..HEAD): .github/workflows/tauri-gpu3d.yml (zmiana env joba: CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, CARGO_PROFILE_TEST_OPT_LEVEL=1; przepisany komentarz Timing po angielsku; timeout-minutes: 30 bez zmian) oraz katalog runu. Poza allowlistą: nic. Zero zmian w src-tauri/, rust-port/, gra/, tools/, .github/scripts/.
- Ten etap nie commitował i nie pushował. Worktree FC usunięty, katalog kompilacji (2,1 GB) usunięty.
- Plik raportu: /home/user/The-Game/dyspozycje/autobot/runs/R-CLAUDE-D5-CI-GPU3D-CZAS-20261225/17-final-control-r2.md

TESTY (kryteria K1 zmierzone ponownie na eedbc079a05a573b82f6285edf16424253f2c9fb):

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| GOAL: zapas ≥10 min w CI przy tym samym zestawie testów | Brak przebiegu CI dla tego commita: `gh run list --commit eedbc079a05a…` → [], `gh run list --branch claude-wip/d5-gpu3d-czas` → []. Predykcja z komentarza, przeliczona ręcznie: 373·387/362 + 1139·(318/296)·(374/995) + 78 = 399 + 460 + 78 = 937 s = 15,6 min (zapas 14,4 min). | NIE DA SIĘ ZMIERZYĆ na tym stanie (predykcja, nie dowód). Patrz „Niemierzalne osobno”. |
| G1: warianty (a)–(d) zmierzone lokalnie i odczytane z CI; wybór najprostszego | (a) podział na 2 procesy/joby: brak pomiaru, brak wzmianki w komentarzu. (b) debuginfo off: komentarz podaje bazę 362 s/618 s vs zmiana 387 s/708 s (real/user); ponowny pomiar zmiany: build 393,8 s real / 727,8 s user (`cargo test --no-run` z env CI). (c) opt-level testów: komentarz podaje 995 s → 336–448 s (6 przebiegów, nie odtworzono tej serii); w tej rundzie 3 przebiegi testów: 366,6 / 395,9 / 452,5 s real. (d) „inne tanie”: brak pomiaru. Odczyt CI (`gh api`, tylko odczyt): 2 przebiegi bazowe, joby 51666097318 (26,5 min) i 51664312003 (26,7 min); log 51666097318: 296 testów, 287 passed, 9 ignored, build 6m13s, testy 1138,78 s. Odczytu CI wariantów po zmianie brak (brak przebiegu). | NIESPEŁNIONE CZĘŚCIOWO: wariant (a) i (d) bez pomiaru; odczyt CI po zmianie niemożliwy na tym stanie. |
| G2: zestaw testów identyczny, każdy test raz, bez #[ignore] i osłabień, REQUIRE_GPU=1 zostaje | `git diff fa22f255..HEAD -- src-tauri rust-port` → puste (kod testów nietknięty). W każdym z 3 przebiegów lokalnych: 318 testów (308 passed, 10 ignored). `REQUIRE_GPU: "1"` w workflow:117. Brak zmian plików Rust w diffie. Osobnego `--list` przed/po nie uruchamiano (zmiana dotyczy tylko env joba). | SPEŁNIONE (przez konstrukcję) |
| G3: straż po testach działa w każdym przebiegu | Blok straży (workflow:125–152, niezmieniony względem bazy) uruchomiony na logu przebiegu 1: rc=0, wypisał `e2e: name="llvmpipe…"` i `test result: ok`. Kontrola negatywna: ten sam log z wstrzykniętym „SKIPPED (no GPU adapter)” → rc=1 z komunikatem `gpu3d tests skipped`. | SPEŁNIONE |
| G4: wariant lokalnie na lavapipe ≥3 razy bez awarii; opt-level nie zmienia wyniku testów zmiennoprzecinkowych | 3 przebiegi `cargo test --locked --features gpu3d -- --test-threads=1` z env CI (CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, CARGO_PROFILE_TEST_OPT_LEVEL=1, CARGO_INCREMENTAL=0, CARGO_BUILD_JOBS=2, REQUIRE_GPU=1, toolchain 1.100.1), adapter llvmpipe (LLVM 20.1.2, Mesa 25.2.8). Przebieg 1: rc=0, 308 passed / 10 ignored, cargo 393,35 s. Przebieg 2: rc=0, 308 / 10, 365,85 s. Przebieg 3: rc=0, 308 / 10, 395,85 s. SKIPPED: 0 w każdym. | SPEŁNIONE (3/3 zielone; osobnej analizy zmiennoprzecinkowej nie robiono, wynik to zielone testy przy opt-level 1) |
| G5: nowy limit czasu i komentarz oparte na pomiarze; przewidywany czas oznaczony jako przewidywany | Komentarz oznacza przewidywania jako PREDICTED (workflow:25–48). Dane CI z logu zgodne z komentarzem (26,5/26,7 min; 373 s + 1139 s; checkout 39 s, apt 25 s, Rust ok. 8 s). Arytmetyka przeliczona: 15,6 min (zakres 14,8–17,1), baza przy 318 testach 27,9 min. Limit `timeout-minutes: 30` bez zmian (workflow:86), uzasadnienie w workflow:84–85. | CZĘŚCIOWO: komentarz i oznaczenie przewidywania SPEŁNIONE. Literalne „nowy limit czasu” NIESPEŁNIONE (limit zachowany z uzasadnieniem). Pomiar CI po zmianie nie istnieje. Patrz DO DECYZJI. |
| G6: actionlint, node --test, rust-testy-po-lint, cargo-locked-check, KOD-EN --base, git diff --check | actionlint 1.7.12 na tauri-gpu3d.yml → rc=0. `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → 272 pass, 0 fail. `node tools/rust-testy-po-lint.mjs` → violations=0, rc=0. `node tools/cargo-locked-check.mjs` → naruszeń=0, rc=0. `node tools/i18n/check-new-code-en.mjs --base fa22f255…` → 0 hit, 0 warning, 35 linii w zakresie, rc=0. `git diff --check fa22f255..HEAD` → puste, rc=0. | SPEŁNIONE |
| Allowlista i granice (R-PROC-AUTOBOT §9) | Diff tylko w workflow i katalogu runu; brak gra/, brak src-tauri/ i rust-port/, brak zmian Cargo.toml. | SPEŁNIONE |

Niemierzalne osobno (z powodem):
- GOAL w CI (zapas ≥10 min na nowym kodzie): wymaga przebiegu CI na eedbc079. Agenci nie uruchamiają CI ani nie pushują (dispatch, GRANICE). Dostępna jest tylko predykcja 15,6 min.
- G1, odczyt CI wariantów po zmianie: j.w.
- G5, „oparte na pomiarze” w CI dla nowego limitu: j.w.

Zarzuty: brak. Odpowiedzi na zarzuty: brak. Nic do rozstrzygnięcia per numer (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA nie dotyczy żadnego zarzutu).

Uwagi nie-blokujące:
- Pełny SHA w zleceniu nie istnieje w repo (patrz wyżej). Pomiary wykonano na faktycznym tipie gałęzi.
- 00-dispatch.md ma RUNDA 1/5 i kryteria G1–G6. Nie zawiera dopisków rund. Katalogu raportów nie czytano (zgodnie z zleceniem), więc ewentualne dopiski w innych plikach runu nie są uwzględnione w K1. To jest ograniczenie tej oceny.
- Liczba testów: CI (fd892f9, 772bb221) 296, lokalnie na kodzie bazy 318. Komentarz skaluje czas liniowo po liczbie testów. Komentarz sam to oznacza jako założenie. Zgodne z danymi.
- Cargo: [profile.dev.package.civ-engine] opt-level = 2 potwierdzone w src-tauri/Cargo.toml:46–47. Efektu na poziomie rustc nie mierzono bezpośrednio.
- Lokalny build 393,8 s real / 727,8 s user vs komentarz 387 s / 708 s: zgodne w granicach ok. 2%.
- Maszyna lokalna jest dzielona. Czasy mają szum: przebieg 1 miał wall 452,5 s (cargo 393,35 s) i user 502,7 s, przebiegi 2 i 3 user ok. 360–390 s. Różnicy nie zbadano.
- Stan kompilacji: po zakończeniu nie ma działającego procesu w tle. Katalog kompilacji usunięty.

NASTĘPNY KROK:
1. Operator (runda 3) uzupełnia komentarz Timing w .github/workflows/tauri-gpu3d.yml wg ustalenia 1 (findings). Potem Evaluator i Final Control, zawsze z tym samym ID.
2. Pomiar CI po zmianie (GOAL, G1-CI, G5-CI) możliwy dopiero po integracji i osobnej autoryzacji pushu. Wtedy: `gh api repos/maciejsieracki/The-Game/actions/runs/<id>/jobs` (started_at, completed_at) oraz log joba. Agenci nie uruchamiają reruns.

DO DECYZJI CZŁOWIEKA (zmiana progu, poza zakresem FC):
- Czy obniżyć `timeout-minutes` już teraz (np. z 30), czy zostawić 30 do pierwszego przebiegu CI po integracji. Autor zmiany zostawił 30 i to uzasadnił: zapas bez pomiaru CI nie jest dowodem. FC rekomenduje zostawić 30 do pierwszego odczytu CI.

DEPLOY/PUSH: NIE WYKONANO

---

ustalenia (dla Obrony / Operatora, runda 3):
1. G1: wariant (a) (podział testów na 2 procesy lub 2 joby) i (d) („inne tanie”) nie mają pomiaru ani wzmianki w komentarzu Timing (.github/workflows/tauri-gpu3d.yml:25–48). Poprawka: zmierzyć (a) lokalnie w tych samych warunkach (real i user, suma 318 testów bez zmian) albo dopisać w komentarzu jawny powód pominięcia (wybrany wariant przewiduje 15,6 min, czyli zapas 14,4 min, więc podział nie jest potrzebny do celu). Wariant (d) wymienić albo uznać za pusty. Bez zmian w kodzie testów i bez zmian w Cargo.toml.
