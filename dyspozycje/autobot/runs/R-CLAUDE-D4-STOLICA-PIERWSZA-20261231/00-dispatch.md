TEMAT: R-CLAUDE-D4-STOLICA-PIERWSZA-20261231
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: haiku/medium (praca nie-3D)

## WYZWALACZ
Decyzja właściciela z 2026-12-31 (formularz, przekazana przez orkiestratora) do poz. 27: „Powinno być jak w webie, ale jeżeli nie ma stolicy, to nie powinno być też państw miast tej cywilizacji. Najpierw stolica, a potem państwa miasta powinny być generowane.”

## KONTEKST
Pin webu 07d2fbd72f758705f8e1d59cc4968027ffbafe75. Web: map/cluster-spawn.ts ok. 335-402 usuwa w planie cały typ z nielegalną stolicą; main.ts spawnPendingForeignClusters (ok. 11303) przy odrzuceniu stolicy przez canFoundCity zakłada dalej miasta-państwa tego typu. Port: domain/playable/first_city.rs spawn_pending_foreign_clusters. Odstępstwo od webu w tym jednym punkcie jest zatwierdzone przez właściciela.

## GOAL
Żadna cywilizacja nie ma miast-państw na mapie bez swojej stolicy: stolica powstaje zawsze pierwsza, a gdy nie powstanie, miasta-państwa tego typu (także zakładane w locie) nie powstają.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Każda ścieżka zakładania miast-państw cywilizacji jest wymieniona z plik:linia (start, po pierwszym mieście, w locie) i stosuje tę regułę.
2. Na macierzy seedów i map (także małe wyspy 20% lądu) nie ma miasta-państwa typu bez stolicy tego typu.
3. Gdy wszystkie stolice stoją, rozmieszczenie jest identyczne jak przed zmianą.
4. Licznik niezmieszczonych cywilizacji bez zmian w sensie (żądane minus założone stolice).
5. Mutacja (usunięcie warunku) czerwieni test. Sejw round-trip bez zmian.
6. Odstępstwo dopisane do REJESTR-RUST.md.

## ALLOWLISTA
rust-port/engine/src/domain/playable/first_city.rs i pliki domain/** bezpośrednio potrzebne (uzasadnić); rust-port/engine/tests/p6_d4_capital_first*, a istniejące p6_d4_* tylko gdy ich asercje opisują dawne zachowanie (bez osłabiania); tests/suites/** i Cargo.toml tylko z generate.py; REJESTR-RUST.md (tylko wpis o odstępstwie); dyspozycje/autobot/runs/R-CLAUDE-D4-STOLICA-PIERWSZA-20261231/**.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-stolica, gałąź claude-wip/d4-stolica, baza 9d4cc43d75. Inne tematy działają równolegle; nie dotykaj ich plików ani procesów. Procesy tylko po własnym PID; bez pkill, killall, kill po wzorcu. Mało pamięci (4 rdzenie, 15 GB bez swapu): CARGO_BUILD_JOBS=1, jeden ciężki pomiar naraz. Commit po każdym etapie. Na końcu etapu bez procesów w tle i własnych worktree.

## BRAMKI
RUSTUP_TOOLCHAIN=1.100.1, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usuwany po bramkach. Nowe testy, pełne cargo test silnika, client i view-model, generate.py, cargo fmt --check, clippy -D warnings, git diff --check, diff = allowlista. W gra/ bez build i dev. KOD-EN: komentarze i nazwy testów po angielsku, dane gry z `i18n-allow: <powód>`: node tools/i18n/check-new-code-en.mjs --mode error --base 0000000000000000000000000000000000000000 --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --push

## GRANICE
Najpierw web. MSRV 1.88. R-PROC-AUTOBOT.md §9. Bez zmian gra/, merge do wip, PR, push, parity-v2, deployu.

## OBIEG
Operator → Evaluator → Obrona → Final Control → push -fc przez kierownika → integracja orkiestratora. Limit 10 rund.
