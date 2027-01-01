STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231
GOAL: Najazd na gwiazdki weterana w oknie 3D pokazuje tę samą podpowiedź co web, dla własnych i obcych jednostek.
ZMIANY/COMMIT: stan oceniany e3b69b7688ac237780a0aff27f27a1b667d6badf (claude-wip/d2-weteran), scalenie f9a78cfa4b. Final Control nie zmienia kodu i nie commituje.
RUNDY: 7/10
BLOKADY: brak
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenie per zarzut

1. NAPRAW. Zarzut był zasadny, poprawka jest już wykonana i sprawdzona; nic więcej do zrobienia.
   - `git show --remerge-diff f9a78cfa4b`: dwa konflikty (importy w `gpu3d/runtime.rs` i `gpu3d/state_event.rs`) rozwiązane dokładnie tak, jak żądał zarzut. Poza nimi brak ręcznych zmian w scaleniu.
   - W `runtime.rs` są `use super::hint::{Hint, VeteranTip};` oraz `map_click::{hex_visible, map_cursor_at, run_click, ClickEffect, ClickTracker, MapCursor, MapMouse}`. W `state_event.rs` są oba importy.
   - Tezy z odpowiedzi potwierdzone: 516 passed, 0 failed, 14 ignored; clippy `-D warnings` z gpu3d i bez rc=0; `fmt --check` rc=0.
   - Bieżący wip w czasie kontroli przesunął się do bb3a62e584 (rejestr, raporty, `rust-port/renderer`, workflow rust-renderer). `git merge-tree` rc=0, bez konfliktów. Próbne scalenie bez commita (`merge --no-commit`, potem `--abort`) przechodzi `cargo clippy --features gpu3d --all-targets -- -D warnings` rc=0. Testów na tym próbnym drzewie nie uruchamiałem.

## Stan, baza, zakres

- Merge-base z wip: 48c5e325f11f904452efa2ec187d9ac938d0029c.
- `git diff --name-only wip...HEAD`: 24 pliki. Są to `gpu3d/{hint,mod,plate_pick,runtime,state_event}.rs`, `frontend-v2/src/battlePanels/{page.ts,page.veteran.test.mjs,veteranTip.ts}`, `locales/{pl,en}/ui-cards2.ftl` i `runs/<ID>/**`. Wszystko w allowliście; `scene.rs`, `siege_tests.rs`, `gra/`, `rust-port/` i `.github/` bez zmian.

## Kryteria końca (pomiar na e3b69b7688)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 dispatchu: tabela.md element / web plik:linia / port przed i po / status | Odczyt `tabela.md`; porównanie z `git show 07d2fbd72:gra/src/{main.ts,render/units.ts,game/veteran.ts,render/smallPartLod.ts}`. 9 wierszy ZROBIONE, 1 NIE_ZMIERZONO (natywne okno) | spełnione |
| K2a: test przez prawdziwą pętlę okna (ruch kursora) | `cargo test --features gpu3d --lib`: 516/0/14; testy `cursor_on_veteran_stars_…`, `hidden_and_covered_stars_…`, `a_battle_and_the_city_panel_…` wysyłają `WindowInput::MouseMove` i `CursorLeft` | spełnione |
| K2b: test czerwienieje po cofnięciu | Mutacja: ramię `MouseMove => hover_veteran` w `runtime.rs` zastąpione pustym, filtr `veteran`: 4 passed, 2 failed (rc=101). Plik przywrócony z kopii, `git status` czysty | spełnione |
| K2c: jednostka we mgle nie zdradza się | `hidden_and_covered_stars_give_no_tooltip_but_lod_cut_ones_do` (przemiatanie kursorem nad ukrytą jednostką nie daje żadnego zdarzenia) w zielonym przebiegu; web `units.ts` bierze tylko widoczne tokeny | spełnione |
| K3a: istniejące testy nie usunięte ani osłabione | Przegląd usuniętych linii `git diff wip...HEAD` (bez `dyspozycje`): same importy, komentarze i dwie linie produkcyjne; żadnego testu ani asercji | spełnione |
| K3b / BRAMKI: cargo test, clippy z cechą i bez, fmt | Rust 1.100.1: test rc=0; clippy gpu3d rc=0; clippy bez cechy rc=0; `fmt --check` rc=0 | spełnione |
| BRAMKI: diff-check (3 kropki) | `git diff --check wip...HEAD` rc=0 | spełnione |
| BRAMKI: frontend (tsc, node --test, check, harnessy i18n) | `typecheck` 0; `node --test` battlePanels i testdata-gen: 73 testy, 68 pass, 5 skip, 0 fail; `check` 0; `test:i18n` 0; `harness:i18n` PASS; `typecheck:harness` 0; `harness:i18n:mutate` 0 | spełnione |
| BRAMKI: `node tools/bramki-przed-push.mjs` | rc=0; 8 bramek zielonych, 0 czerwonych; długie i tylko CI nieuruchomione (clippy i testy gpu3d wykonane osobno wyżej) | spełnione |
| BRAMKI: bridge_contract przy zmianie lib.rs | `lib.rs` poza diffem | nie dotyczy |
| KOD-EN | `check-new-code-en.mjs` z `--base` wip i z `--base 95b4b156` oraz `--head HEAD`: 0 trafień | spełnione |
| R2: pick gwiazdek, tekst jak `veteran.ts`, dymek przy kursorze w warstwie nad mapą | `plate_pick::veteran_stars_unit_at`; `VeteranTip` (10/15/20%, 2 testy); `veteranTip.ts` i `page.veteran.test.mjs` porównują tekst i style z pinem | spełnione |
| R3: własne i obce widoczne jednostki; nic we mgle; tekst z locales | test pętli okna (własna 3 gwiazdki i obca 2); klucze w `locales/{pl,en}/ui-cards2.ftl` | spełnione |
| R3: nic przy gwiazdkach odciętych przez LOD | Port celowo pokazuje podpowiedź (test `…lod_cut_ones_do`). Web: `smallPartLod.ts:8` "raycast (picking) ignoruje `visible`" | niespełnione literalnie; web rozstrzyga odwrotnie (stała dyspozycja właściciela), odnotowane w tabela.md |
| R4-R6: kroki 1-5, test pętli z własną fixturą, tabela, commity | Warstwy obecne w diffie; fixtura `veteran_loop`; tabela obecna | spełnione |
| R7: merge --no-ff wip bez rebase, obie strony zachowane, bez nowych funkcji | f9a78cfa4b ma dwóch rodziców; remerge-diff tylko dwa bloki importów; testy marszu i weterana zielone razem | spełnione |
| Nowe pliki json / testy silnika (rejestr testdata, suites) | Brak nowych `testdata/*.json` i `rust-port/engine/tests` w diffie | nie dotyczy |

Kryteria niemierzalne tutaj:
- Natywne okno, X11/Windows i prawdziwy webview: zakaz uruchamiania aplikacji, NIE_ZMIERZONO.
- CI (lavapipe z REQUIRE_GPU, Windows, MSRV): tylko w CI.

## Uwagi (bez wymogu poprawki przed integracją)

- Sprzeczność dopisku rundy 3 (LOD) z webem rozstrzygnięta na korzyść webu; orkiestrator nie musi nic zmieniać.
- Wip przesuwa się szybko; integracja powinna scalać z aktualnym czubkiem (dla bb3a62e584 scalenie jest czyste).

TESTY: jak w tabeli. Logi: `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231/fc7-*`.
NASTĘPNY KROK: push na rust-port-wip/claude-d2-weteran-fc i integracja orkiestratora.
