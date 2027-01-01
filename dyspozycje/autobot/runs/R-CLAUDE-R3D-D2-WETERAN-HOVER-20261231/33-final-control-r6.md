STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231
GOAL: Najazd na gwiazdki weterana w oknie 3D pokazuje tę samą podpowiedź co web, dla własnych i obcych jednostek.
ZMIANY/COMMIT: oceniany stan e2fd8731e98cc7e3b9deac32c476d86ae7daf8f8 (claude-wip/d2-weteran); merge-base z origin/rust-port-wip/civ3-claude-20261220 = 7e0ef22df2; baza z dispatchu 95b4b156 jest przodkiem. Zakres: locales/{pl,en}/ui-cards2.ftl, frontend-v2/src/battlePanels/{page.ts,veteranTip.ts,page.veteran.test.mjs}, gpu3d/{hint,mod,plate_pick,runtime,state_event}.rs, runs tematu. Mieści się w allowliście (bez scene.rs, siege_tests.rs, gra/, rust-port/, .github/). FC nie zmienia kodu i nie commituje.
RUNDY: 6/10
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenie per zarzut

1. ODDAL (na e2fd8731 nie ma już nic do naprawy; zarzut był zasadny i został naprawiony).
   - Web na pinie: `smallPartLod.ts` mówi, że raycast ignoruje `visible`; `units.ts` `pickVeteranBadgeUnitIdAt` filtruje tylko widoczne żetony.
   - three 0.169.0 `Raycaster.js` `intersect` nie czyta `visible`.
   - Gwiazdki mają `userData`, więc `unitStaticMerge` ich nie scala i `drawRange` z LOD ich nie obcina.
   - Port: `veteran_tip_at` używa `hover_signs.extend(scene.units()?, None, ..)`, czyli bez odcięcia. Mgła wyklucza, bo nie ma żetonu. `scene.rs` bez zmian.
   - Mutacja (powrót do `scene.sign_batches()`): `hidden_and_covered_stars_give_no_tooltip_but_lod_cut_ones_do` FAILED, "cut stars: []".
   - `tabela.md` opisuje teraz web zgodnie z pinem.
2. ODDAL (jw.). Test `a_battle_and_the_city_panel_block_the_veteran_tooltip` istnieje i przechodzi. Trzy mutacje czerwienią go:
   - `covered` tylko z `city_pick`: "under the battle".
   - bez `city_panel_open`: "taken by the panel".
   - bez `world.veteran_tip = None`: "shown again".

## Kryteria końca (pomiar na e2fd8731)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: tabela.md: element, web plik:linia, port przed i po, status | odczyt `tabela.md`: 10 wierszy, 9 ZROBIONE, natywne okno NIE_ZMIERZONO; odnośniki sprawdzone przez `git show 07d2fbd72` (main.ts, units.ts, veteran.ts, smallPartLod.ts) | spełnione |
| K2: test przez prawdziwą pętlę okna, czerwienieje po cofnięciu | mutacja: `MouseMove` nie woła `hover_veteran`; `cargo test --lib veteran`: 4 passed, 2 FAILED (oba testy pętli z ruchem kursora) | spełnione |
| K2: jednostka we mgle nie zdradza się | `hidden_and_covered_...` (w pełnym przebiegu zielony): daleka jednostka nie ma jej w ramce, przeciągnięcie kursorem po oknie daje zero zdarzeń | spełnione |
| K3: testy nie usunięte ani nie osłabione | `git diff 7e0ef22df2...HEAD -- src-tauri`, linie usunięte: tylko importy, komentarze i trzy linie kodu produkcyjnego; żadnego testu | spełnione |
| K3 / BRAMKI: cargo test --features gpu3d --lib | 491 passed, 0 failed, 14 ignored (Rust 1.100.1) | spełnione |
| BRAMKI: clippy z cechą i bez (`--lib --tests -D warnings`) | rc=0 i rc=0 | spełnione |
| BRAMKI: cargo fmt --check | rc=0 | spełnione |
| BRAMKI: git diff --check (zmiany tematu, 3 kropki) | `git diff --check 7e0ef22df2...HEAD` rc=0 | spełnione |
| BRAMKI front: tsc, node --test, npm run check | tsc rc=0; `node --test src/battlePanels/*.test.mjs` 57/57; check rc=0 | spełnione |
| BRAMKI front: harnessy i18n | `harness:i18n` rc=0 (PASS), `typecheck:harness` rc=0, `harness:i18n:mutate` rc=0 | spełnione |
| BRAMKI: node tools/bramki-przed-push.mjs | rc=0, szybkie zielone; długie i tylko-CI NIE URUCHOMIONO | spełnione |
| BRAMKI: bridge_contract przy zmianie lib.rs | lib.rs bez zmian | nie dotyczy |
| R2: pick gwiazdek w gpu3d | `plate_pick::veteran_stars_unit_at`, testy `stars_tests` w pełnym przebiegu | spełnione |
| R2: tekst jak veteran.ts; wins a stars z plik:linia | porównanie z funkcją z pinu w `page.veteran.test.mjs` (zielony); uwaga pod tabelą w `tabela.md` (`veteran.ts:195`) | spełnione |
| R2: dane obcych jednostek | test pętli: obca jednostka z 2 wygranymi daje poziom Doświadczony +15% | spełnione |
| R2: dymek przy kursorze w warstwie nad mapą (battlePanels) | `veteranTip.ts` +14/+14, styl równy webowemu w teście node | spełnione |
| R2: rust-port/renderer tylko udostępnienie | brak zmian w rust-port | spełnione |
| R3: własne i obce widoczne jednostki; nic we mgle; tekst z locales | testy pętli; klucze `veteran-stars-tooltip` w pl i en | spełnione |
| R3: nic przy gwiazdkach odciętych przez LOD | stan celowo odwrotny: web je trafia (zarzut 1), stała dyspozycja 2026-12-24 każe zrobić jak web | zastąpione przez web (literalnie niespełnione) |
| R4/R5: commit po warstwie, pełne bramki na końcu, stopka bez nazwy modelu | `git log`: osobne commity pick (9e8dddf4), teksty (cf1c291e), wpięcie i dymek (36bab0ed); stopka `Co-Authored-By: Claude` | spełnione |
| R6: ruch kursora, dymek, moduł z testem, test pętli, tabela, bramki | jak wyżej | spełnione |
| Reguła KOD-EN | `check-new-code-en.mjs --base 95b4b156 --head HEAD`: 0 trafień, rc=0 (także od 7e0ef22df2) | spełnione |
| Pin web w web-pins.tsv dla nowego testu frontu | wiersz `repin-r4-07d2fbd7` zawiera frontend-v2 | spełnione |

Niemierzalne: natywne okno, X11/Windows, prawdziwy webview (zakaz uruchamiania aplikacji). Zestaw gpu3d na lavapipe i kroki tylko-CI: robi CI.

## Uwagi (bez poprawki przed integracją)
- Próbne scalenie z bieżącym wip (9d26067210) daje konflikt w `src-tauri/src/gpu3d/runtime.rs`. Sprawdzone fragmenty są addytywne (import, pola `veteran_tip`/`hover_signs` obok `cursor`/`cursor_at`/`cursor_to_window`). Integrator zachowuje obie strony i powtarza bramki.
- `hover_veteran` przy ruchu kursora buduje klucze wszystkich widocznych żetonów, a przy ich zmianie (np. w marszu) eksportuje znaczki od nowa w drugim `SignList`. Kosztu nie mierzyłem.
- Web wyłącza podpowiedź także pod podsumowaniem bitwy, panelami armii i panelem oblężenia (`isWorldMapUnitMode`). Port sprawdza bitwę, wybór miasto/jednostka i panel miasta. Nie sprawdzałem, czy te pozostałe panele mogą dziś przykryć okno map3d.

TESTY: jak w tabeli. Katalogu target i świeżego worktree FC już nie ma.
BLOKADY: brak.
NASTĘPNY KROK: push na rust-port-wip/claude-d2-weteran-fc i integracja orkiestratora (rozwiązać konflikt w runtime.rs).
DEPLOY/PUSH: NIE WYKONANO
