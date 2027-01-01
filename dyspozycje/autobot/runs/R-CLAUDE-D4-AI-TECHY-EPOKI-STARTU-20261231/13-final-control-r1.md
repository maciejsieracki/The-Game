STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-AI-TECHY-EPOKI-STARTU-20261231
GOAL: Każdy AI (rywale i miasta-państwa, także powstające po pierwszym mieście) dostaje przy starcie w późniejszej epoce technologie wcześniejszych epok jak w webie.
ZMIANY/COMMIT: Stan oceniany: 1f72b1e4cfe00a96ad88618e02d97956635bde5d (claude-wip/d4-ai-techy). Baza zakresu: 8db43d0c2c (merge-base z pinem 07d2fbd72: a6133784413). Zakres 8db43d0c2c..HEAD: 16 plików poza dyspozycjami, wszystkie w allowliście: domain/playable.rs (+11), domain/playable/first_city.rs (+10), domain/player_research.rs (+27/-1; funkcja grant_ai_owner_start_techs, uzasadnienie: wspólny grant używany przez playable.rs i first_city.rs), tests/p6_d4_ai_start_techs.rs, tests/p6_d4_ai_start_techs_vectors/{web-start-techs.json, gen_web_start_techs.py}, tests/suites/{README.md, g04..g12.rs} (generowane; generate.py --check: OK). Cargo.toml i WERSJE.md bez zmian. Zero plików w gra/. Dyspozycja (00-dispatch.md) mówi o bazie 8db43d0c2c; zgodnie z dispatchem.
TESTY:
- git diff --check 1f72b1e: rc=0.
- cargo fmt --check (engine, toolchain 1.100.1): rc=0.
- node tools/i18n/check-new-code-en.mjs --mode error --base 8db43d0c2c --fallback-base origin/main: 0 trafień, 229 linii sprawdzonych, mode=error, exit 0. Skan dodanych linii kodu pod kątem polskich znaków: 0 w kodzie; polskie znaki występują tylko w dispatchu i raportach.
- python3 tests/suites/generate.py --check (rust-port/engine): "OK: grupy i Cargo.toml zgodne z generatorem", rc=0.
- Regeneracja wektorów: git show 07d2fbd72:gra/data/tech.json, potem python3 -I gen_web_start_techs.py: wynik identyczny z web-start-techs.json (diff bez różnic). Liczby: kamien 0, braz 12, zelazo 24.
- cargo test -p civ-engine --test suite_g04 p6_d4_ai_start_techs (CARGO_BUILD_JOBS=1, CARGO_INCREMENTAL=0, prywatny target): 5 passed, 0 failed.
- Mutacja (chwilowo owners.iter().take(0) w grant_ai_owner_start_techs, czyli usunięcie nadania AI na obu ścieżkach): 2 passed, 3 failed (ai_owners_get_web_start_techs_in_braz_and_zelazo, rivals_founded_with_first_city_get_web_start_techs, ai_start_techs_survive_save_round_trip). Przywrócono git checkout; drzewo czyste.
- NIE ZMIERZONO (poza zakresem tej rundy, z powodu czasu i pamięci): pełne cargo test silnika, client i view-model, clippy -D warnings. Nie uruchamiano też wariantu mutacji tylko dla first_city.rs (mutacja dotyczyła obu ścieżek naraz).
BLOKADY: brak technicznych. Procesy cargo innych tematów (PID 10601, 24890) nie były ruszane. Worktree FC i prywatny CARGO_TARGET_DIR usunięte.
RUNDY: 1/10 (Final Control R1)
NASTĘPNY KROK: Obrona R2: poprawić 10-operator-r1.md (linia 7: 10938 w applyClusterStartPlan przy nowej grze 45176, nie przy zakładaniu pierwszego miasta; dopisać main.ts:2620 do listy wywołań web). Potem Final Control R2 (tylko raport, bez zmian w kodzie). Decyzja człowieka: czy port ma odpowiednik repairAiRosterFromMap (main.ts:2620).
DEPLOY/PUSH: NIE WYKONANO

OCENA KRYTERIÓW KOŃCA (K1), z dispatchu i dopisków rund, na 1f72b1e:
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Web najpierw: komu i kiedy, z plik:linia (pin) | git show 07d2fbd:gra/src/main.ts | grep setupAiOwnerEpoch: wywołania 2584 (definicja 2582), 2592 (initAllAiOwnersForNewGame, wołane z 45185), 2620 (repairAiRosterFromMap, wołane z 46807), 10938 (applyClusterStartPlan, 10842; wołane z 45176 i z 29798), 11132 (spawnPendingSameTypeRivals, 11057). Raport Operatora podaje 3 z 4 miejsc, błędnie datuje 10938 i pomija 2620 (ujawnione jako luka). | niespełnione w raporcie (do korekty w R2); sam kod zgodny z webem |
| 2. Zbiór technologii każdego właściciela = web dla każdej epoki | Regeneracja wektorów z pinu: identyczna z JSON. Test engine_start_techs_equal_web_grant_for_every_epoch: ok. Test ai_owners_get_web_start_techs_in_braz_and_zelazo: ok. | spełnione |
| 3. Sejw round-trip zachowuje technologie AI; start w kamieniu bez zmian | Testy ai_start_techs_survive_save_round_trip: ok; kamien_start_gives_ai_no_techs: ok | spełnione |
| 4. Mutacja (usunięcie nadania dla AI) czerwieni test | owners.iter().take(0) w player_research.rs: 3 testy czerwone (ai_owners..., rivals..., survive_round_trip); przywrócono git checkout | spełnione |

Kryteria niemierzalne: brak.

ZARZUTY:
1. ODDAL (teza nieaktualna). Zarzut cytuje polskie literały ("sesja", "plan startu", "sesja ma AI", "wczytanie"), ale na 1f72b1e ich nie ma: test p6_d4_ai_start_techs.rs ma "session", "start plan", "session has AI", "load". grep po polskich znakach i słowach: 0 trafień. Zmiana wykonana w 1f72b1e, zgodnie z odpowiedzią Obrony 1.
2. NAPRAW (w kodzie zrobione, w raporcie otwarte). Cytowany tekst "main.ts:10938 for the plan registry" nie istnieje na 1f72b1e. Komentarz first_city.rs:142-146 jest poprawny: 11132 (rywale, spawnPendingSameTypeRivals), 10938 w applyClusterStartPlan wołanym przy nowej grze 45176, właściciele planu już nadani w playable.rs. Uwaga: applyClusterStartPlan jest wołane też z 29798, którego nie klasyfikowałem; komentarz mówi tylko o ścieżce nowej gry, co jest poprawne dla tej ścieżki. Otwarte: raport 10-operator-r1.md linia 7 nadal ma błędne zdanie (patrz findings 1).
3. NAPRAW (już wykonane w 1f72b1e). Zdanie o ścieżce nie-web jest w playable.rs:2161-2163. Zweryfikowane: playable.rs:2131 `start_plan = plan.web_start.then(...)`, więc dla nie-web start_plan=None i start_ai_owner_ids jest puste.

UWAGI NIEBLOKUJĄCE:
- Operator nie odnotował, że test nie porównuje pełnych rekordów tech.json. Operator sam to ujawnił, a generator czyta tylko Technologia/Epoka, co wystarcza do nadania.
- Zestaw wywołań web (2620, load-time) nie ma odpowiednika w porcie. To decyzja do podjęcia przez człowieka, nie wada kodu względem kryteriów startu.

Zakres kodu: grant działa na obu ścieżkach (start i founding) przez wspólną funkcję; zmiana nie dotyka kamienia, bo grant jest pusty dla kamienia.
