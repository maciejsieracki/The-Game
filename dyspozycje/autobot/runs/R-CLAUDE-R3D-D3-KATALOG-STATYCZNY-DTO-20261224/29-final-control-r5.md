# FINAL CONTROL r5/5 — R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224 (D3-38, runda 5/5)
GOAL: potwierdzić na stanie 573bb73e631790be684b4cd8bbb74653bdc7fb22 zarzuty 1-4 oraz wszystkie kryteria końca z 00-dispatch, 20-dispatch-r2 i 26-dispatch-r5 (z dopiskiem); orzec per zarzut.
ZMIANY/COMMIT: brak zmian w repo (Final Control nie zmienia kodu i nie commituje). Mierzony commit: 573bb73e63 (gałąź claude-wip/d3-katalog). Worktree kontrolny (detached, 573bb73e63) użyty do pomiarów i usunięty na końcu. Pomiary mutacyjne cofnięte z kopii; `cmp` potwierdził przywrócenie plików.
TESTY: patrz tabela w pkt 3 (wyniki i polecenia).
BLOKADY: brak blokad wykonania. Bramka `node tools/bramki-przed-push.mjs --pelne` zwróciła RC=2 (NIEPELNY) na świeżym worktree, nie RC=0 (szczegóły pkt 2, zarzut 3).
RUNDY: 5/5 (ostatnia runda tematu). Werdykt nie przekracza limitu.
NASTĘPNY KROK: (1) Obrona dołącza pełny przebieg `--pelne` z dist (pkt 6); (2) orkiestrator rozstrzyga zarzut 3 i zarzut 4 (pkt 2); (3) przed READY_FOR_DEPLOY integracja z aktualnym wip e8115e5f2980365bbf7d054beefaabeaf591ee70 (pkt 5).
DEPLOY/PUSH: NIE WYKONANO

## 1. Zakres i metoda

- Repo: /home/user/The-Game; worktree kontrolny: /tmp/claude-0/s/895838939024/scratchpad/kontrola/fc-G-STATYCZNY-DTO-20261224-r5 (detached, 573bb73e63), usunięty po pomiarach.
- Baza tematu: 138211cabc (rodzic 43df5c04e2). Scalenia obowiązkowe wg dispatchu: 3985e1714 (3b30b336e9) i e5fad4d3f (87743f3daa).
- Zakres własnych commitów tematu (138211cabc..HEAD bez commitów osiągalnych z e5fad4d3f i 3985e1714): 16 commitów, 51 plików. Allowlista (00 + 20 + rozszerzenie D2 + pliki konfliktowe): 49 plików w allowliście, 2 poza: `rust-port/renderer/tests/view_unit_owners.rs` (jedna linia wymuszona przez scalony pole `zloze_ukryte`) i `tests/bridge_contract.cjs` (sześć wpisów wymuszonych przez scalone komendy `save_slots::*`). Oba minimalne i nazwane w zarzucie 1 i 2.
- Diff całego tematu względem bazy 138211cabc: 1759 plików (91 w allowliście, 1668 poza). Przyczyna: scalone linie wip (3985e1714 i e5fad4d3f), nie własne commity tematu.
- Katalogu raportów (poza dispatchem i dopiskiem) nie czytałem.

## 2. Zarzuty — orzeczenia

Zarzut 1 — NAPRAW
- Poprawka obecna w drzewie: `rust-port/renderer/tests/view_unit_owners.rs:109` `zloze_ukryte: None,` w literale `vm::HexDynDto` (funkcja `layers`).
- Pole bez wartości domyślnej: `rust-port/view-model/src/map.rs:153` (`pub zloze_ukryte: Option<String>`), więc bez poprawki literał daje E0063.
- Bramki na 573bb73e63: renderer-clippy zielona, renderer-testy zielona.

Zarzut 2 — NAPRAW
- `tests/bridge_contract.cjs:76-81` zawiera sześć wpisów: save_slots::list_saves, write_save, read_save, delete_save, allocate_save_slot, set_last_played. Zgodne z `src-tauri/src/lib.rs:464-469`.
- `get_static_catalog` nie występuje w listach powłoki (lib.rs i EXPECTED_TAURI_HANDLERS), jest komendą silnika w `rust-port/engine/tests/bridge_contract.rs:70`; zgodnie z dopiskiem.
- Bramki: bridge-contract-cjs zielona (`node tests/bridge_contract.cjs`), bridge-contract-engine zielona.

Zarzut 3 — DO DECYZJI CZŁOWIEKA
- Opcja (a) została wykonana w drzewie (zarzuty 1-2 usunięte).
- Pomiar: `node tools/bramki-przed-push.mjs --pelne --cel-cargo <katalog>` na świeżym worktree 573bb73e63 zwrócił RC=2 (NIEPELNY). Zielonych 17 bramek; `src-tauri-clippy` NIE SPRAWDZONO z powodem "brak src-tauri/frontend-v2/dist" (warunek wstępny bramki; świeży worktree nie ma artefaktów build). Siedem workflow CI-only nie uruchamiano (zgodnie z wyjściem bramki). Log: /tmp/claude-0/s/895838939024/scratchpad/kontrola/bramki-pelne-r5-FC.log.
- Zarzut podaje "Zielone 18 bramek" i RC=0. Zmierzone: 17 zielonych i 1 niesprawdzona. Zgodnie z 00-dispatch "NIE SPRAWDZONO oznacza brak warunków, nie wynik zielony".
- Uzupełnienie: po `npm run build` w src-tauri/frontend-v2 (RC 0) trzy polecenia z definicji `src-tauri-clippy` przeszły z RC 0: `cargo fmt --all -- --check`, `cargo clippy --locked --all-targets -- -D warnings`, `cargo clippy --locked --all-targets --features gpu3d -- -D warnings` (logi r5-tauri-*.log w kontrola/). To weryfikacja równoważna, nie pełny przebieg skryptu. Ponowny pełny przebieg skryptu z dist nie był wykonany (czas ok. 2 h przy obciążeniu ~8).
- Decyzja orkiestratora: (a) przyjąć równoważność ręcznych poleceń i CI dla siedmiu workflow, albo (b) wymagać pełnego przebiegu `--pelne` z dist przed READY_FOR_DEPLOY. Rekomendacja FC: (b), tani krok Obrony (pkt 6).

Zarzut 4 — DO DECYZJI CZŁOWIEKA
- Liczba potwierdzona: scalenie 87743f3daa (e5fad4d3f) wnosi 375 plików względem pierwszego rodzica 87914ff6f4 (odpowiedź podaje 521; ten numer dotyczy szerszego zakresu i nie jest wkładem scalenia).
- Poza allowlistą: pliki danych `rust-port/engine/data/units.json` i `rust-port/engine/data/derived/unit-*.json` (allowlista wyklucza pliki danych), testy silnika (`tests/suites/g09-g12.rs`, wektory p6, `recruitment.rs`, `data_units_combat.rs` i in.), `src-tauri/src/save_slots*.rs`, `src-tauri/src/gpu3d/*`, `src-tauri/frontend-v2` (kontroler i main.ts z wip), `tools/*`, `.github/*`, locales, oraz 285 plików dyspozycji innych tematów.
- Integracja jest nakazana przez `26-dispatch-r5.md`, sekcja DOPISEK ("dołącz świeży wip e5fad4d3f6... git merge --no-ff"). To decyzja akceptacyjna orkiestratora przy READY_FOR_DEPLOY, nie błąd wykonania.
- Scalenie 3b30b336e9 (3985e1714) wnosi dodatkowo 578 plików względem pierwszego rodzica 0efda1624 (krok 1 zlecenia; ten sam charakter).

## 3. Tabela kryteriów końca (pomiar na 573bb73e63)

Oznaczenia: "bramka" = wynik z `tools/bramki-przed-push.mjs --pelne` (log kontrola/bramki-pelne-r5-FC.log); "ręcznie" = polecenie uruchomione przez FC.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 00 K2: 12 kluczy dostarcza silnik | `rust-port/engine/src/domain/static_catalog_view.rs:39-49` (buildings, units, tech, terrain_improvements, wonders, counters jako Value); `rust-port/view-model/src/static_catalog.rs` (handel_surowce_keys, research_queue_max, map_gen_phase_labels, power_hud_label_pl, tech_terrain_unlock_labels, terrain_improvement_work_cost) | spełnione |
| 00 K2: luka nazwana | `static_catalog.rs:21` `KNOWN_STATIC_CATALOG_GAPS = ["wiki"]`; front `main.ts:173` ostrzega o lukach | spełnione |
| 00 K3: osobna komenda, bez sesji, bez zmiany stanu | `bridge.rs:2283` (read-only); testy `bridge_answers_get_static_catalog_as_a_read_only_query`, `other_commands_do_not_carry_the_static_catalog`: bramka engine-testy zielona; `cargo test --locked --test suite_g12 static_catalog`: 59 passed | spełnione |
| 00 K3 / 20 K3: rozmiar i czas | `cargo test --locked --test suite_g12 measure_static_catalog -- --nocapture`: bytes=488836, build_us=3299, encode_us=627 | zmierzone |
| 00 K3: kreator nowej gry nie spowolniony | brak pomiaru w tej rundzie (pkt 4) | niezmierzone |
| 00 K4: wartości wyliczane równe regułom weba | testy zielone w bramce engine-testy: `constants_and_labels_match_web_pin`, `scale_and_era_multipliers_match_web_pin`, `tech_terrain_unlock_labels_match_web_pin_and_cover_every_tech`, `terrain_improvement_work_cost_matches_web_pin_for_every_key` | spełnione |
| 00 K5 / 20 K5: wektory weba, wszystkie rekordy | testy zielone: `equal_data_files_hash_to_the_pin`, `different_data_files_are_carried_without_loss`, `engine_data_matches_the_pin_record_by_record_except_the_named_divergences`; wektory `rust-port/engine/tests/static_catalog_web_vectors.json`. Generatora wektorów z gra/ nie odtwarzano | spełnione |
| 00 K6: main.ts instaluje katalog z silnika; błąd widoczny; brak zaślepki | `main.ts:166` load raz przy starcie w try/catch; błąd pokazany `main.ts:169-171`; instalacja `main.ts:209`; reader z cache `staticCatalogRead.ts:190-200`; mockCatalog tylko w eksportach MOCK (`controller/index.ts:23`) | spełnione w części "instaluje, błąd widoczny, bez zaślepki" |
| 00 K6: dekoder sprawdza kształt | dekoder sprawdza typ sekcji i listy (`staticCatalogRead.ts:81-133`), NIE rekordy sześciu sekcji danych (units, counters, tech, buildings, wonders, terrainImprovements), co front nazywa w `main.ts:181-183`, plus 3 rzutowania `as` | częściowo (pkt 4) |
| 00 K7: istniejące testy zielone bez zmiany asercji | bramki frontend-v2-testy-node i engine-testy zielone. Usunięte linie assert względem bazy (30) pochodzą z commitów wip; np. `newGameCatalog.test.mjs` to zmiana pisowni en-gb (d6c0637717, scalenie 3985e1714), nie asercji tematu. Własne commity tematu w testach tylko dopisują | spełnione (zakres własnych commitów) |
| 00 K8: mutacje — usunięty klucz | F2: pominięty check tablic `staticCatalogRead.ts:122` → `node --test src/controller/staticCatalogRead.test.mjs`: 1 czerwony test | spełnione |
| 00 K8: mutacje — pominięty rekord | E1: usunięty rekord `units.json` (74 z 75) → `engine_data_matches_...` czerwony, `static_catalog_contract.rs:762` | spełnione |
| 00 K8: mutacje — zła epoka kosztu | `static_catalog_view.rs:738` `row.epoka` → `None` → `terrain_improvement_work_cost_matches_web_pin_for_every_key` czerwony (`static_catalog_contract.rs:262`) | spełnione |
| 00 K8: mutacje — zaślepka zamiast błędu | F1: `staticCatalogRead.ts:82` `invalid(field)` → `void field` → 2 czerwone testy | spełnione |
| 00 bramki: bridge_contract | bridge-contract-engine (`cargo test --locked --test bridge_contract`) zielona; bridge-contract-cjs zielona | spełnione |
| 00 bramki: suite_g12 static_catalog i suite_guard | bramka engine-testy (`cargo test --locked --all-targets --no-fail-fast`) zielona; `suite_g12 static_catalog`: 59 passed | spełnione |
| 00 bramki: clippy engine, view-model | bramki engine-clippy, view-model-clippy zielone (toolchain domyślny 1.97); ręcznie `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` w engine i view-model: RC 0 | spełnione |
| 00 bramki: fmt engine, view-model (i src-tauri) | ręcznie `cargo +1.100.1 fmt --all -- --check` w engine i view-model: RC 0; `cargo fmt --all -- --check` w src-tauri: RC 0 | spełnione |
| 00 bramki: MSRV 1.88 | ręcznie `cargo +1.88.0 check --locked` (lib) i `--all-targets` w engine i view-model: RC 0 wszędzie | spełnione |
| 00 bramki: client i src-tauri (check/clippy) | client-testy (`--all-targets`) zielona, client-clippy zielona; src-tauri clippy `--all-targets -D warnings` oraz z `--features gpu3d`: RC 0 (po `npm run build`, RC 0) | spełnione (ręcznie dla src-tauri) |
| 00 bramki: tsc, npm run check, node --test | bramka frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate) zielona; frontend-v2-testy-node zielona (wszystkie `*.test.mjs` w src i tools, poza jednym pokrytym osobną bramką) | spełnione |
| 00 bramki: git diff --check, i18n-kod-en | bramki git-diff-check, i18n-kod-en zielone | spełnione |
| R5-1: drzewo scalone bez znaczników; zmiany obu stron obecne | `git grep` znaczników `<<<<<<<`, `=======`, `>>>>>>>` w plikach śledzonych: brak trafień. Drzewo scalenia 87743f3daa = automatyczny merge (87914ff6f4, e5fad4d3f) poza `rust-port/engine/tests/suites/README.md` (rozwiązany generatorem). Pliki zmienione po obu stronach (9): bridge_contract.rs, suites/README.md, suites/g12.rs, commands.ts, main.cityPanel.test.mjs, main.ts, gpu3d/plate_pick.rs, gpu3d/scene.rs, lib.rs | spełnione |
| R5-1: tests/suites tylko przez generator | `cd rust-port/engine && python3 tests/suites/generate.py` → RC 0, "zapisano 0 plik(ów)", `git status` czysty | spełnione |
| R5-2: punkt 2 w obu kierunkach | baseline: 59 passed. Kierunek (b): E1 (usunięty rekord) i E2 (pole liczbowe rekordu 9 `units.json` +1) → czerwony `static_catalog_contract.rs:762`. Kierunek (a): E3 (32 rekordy `tech.json` zamienione na rekord pinu, czyli zniknięcie znanych rozbieżności) → zielony, 59 passed. Dane przywrócone (`cmp` OK) | spełnione. Uwaga: `units.json` już jest zgodny z pinem (lista znanych rozbieżności nie zawiera units.json), więc "podmiana na pin" nie zmieniała wyniku; E3 zastąpił ten przypadek |
| R5-3: bramki (bridge, suite_g12, suite_guard, clippy, fmt, MSRV, tsc, npm check, node --test, --pelne) zielone | jak wyżej: wszystkie zielone; bramka `--pelne` RC=2 (src-tauri-clippy NIE SPRAWDZONO: brak dist; 7 workflow CI-only) | niespełnione literalnie (RC=2); po zbudowaniu dist wszystkie polecenia zielone (zarzut 3) |
| R5-4: katalog jednym odczytem przy starcie; rozmiar i czas w raporcie | load raz (`main.ts:166`), reader z cache (`staticCatalogRead.ts:190-200`); rozmiar 488836 B, build 3,3 ms, encode 0,6 ms (pomiar testowy, nie z raportu) | spełnione |
| Dispatch: `get_static_catalog` nie w listach powłoki | brak w `src-tauri/src/lib.rs` i w EXPECTED_TAURI_HANDLERS; jest w `rust-port/engine/tests/bridge_contract.rs:70` | spełnione |

## 4. Kryteria niemierzalne (osobno, z powodem)

- Tabela "NAJPIERW" i porównanie danych w raporcie operatora (00 K1, 20 K1): tabela leży w raporcie, którego katalogu FC nie czyta. Zastępczo: testy porównania z pinem zielone (pkt 3).
- Wynik "PRZED" (00, sekcja BRAMKI): w raporcie operatora, poza zakresem FC.
- Wpływ na czas kreatora nowej gry (00 K3, druga część): nie mierzono w tej rundzie.
- Pełny przebieg `--pelne` z dist na 573bb73e63 (wymagany literalnie przez R5-3): nie wykonano ponownie (czas ok. 2 h przy obciążeniu współdzielonej maszyny ok. 8). Dowód zastępczy: pkt 2, zarzut 3.
- Dokładne zachowanie `frontend-v2.yml` i pozostałych siedmiu workflow CI-only: poza zakresem lokalnym (zgodnie z wyjściem bramki).

## 5. Uwagi do integracji (nie blokują werdyktu FC)

- Wip się przesunął: `origin/rust-port-wip/civ3-claude-20261220` = e8115e5f2980365bbf7d054beefaabeaf591ee70 (158 commitów po e5fad4d3f; sprawdzono `git fetch` i `git merge-tree`). Wynik: 1 konflikt, `rust-port/engine/tests/suites/README.md` (plik generowany; rozwiązanie: `python3 tests/suites/generate.py`). 34 pliki zmienione także w tym temacie scalają się automatycznie. Obecne wyniki dotyczą 573bb73e63; po następnej integracji bramki trzeba uruchomić ponownie.
- Zakres scalony (zarzut 4): ponad 375 plików poza allowlistą. Zostawić jako decyzję akceptacyjną orkiestratora.

## 6. Ustalenia do naprawy (dla Obrony)

1. Dołączyć pełny przebieg bramek na 573bb73e63 z dist: w `src-tauri/frontend-v2` wykonać `npm run build` (RC 0 tu), potem `node tools/bramki-przed-push.mjs --pelne --cel-cargo <katalog>`; w raporcie podać RC i log. Do tego czasu nie pisać "RC=0" ani "18 zielonych": zmierzono RC=2 i 17 zielonych plus src-tauri-clippy niesprawdzona (plik: tools/bramki-przed-push.mjs, bramka src-tauri-clippy, wymaga src-tauri/frontend-v2/dist).

Decyzje dla orkiestratora (nie do naprawy w Obronie): zarzut 3 (równoważność ręczna czy pełny przebieg), zarzut 4 (zakres scalenia 3985e1714 i e5fad4d3f), pokrycie rekordów dekodera (main.ts:181-183, kryterium 00 K6), integracja z wip e8115e5f29.

## Ślady pomiarów (scratchpad/kontrola)

- Bramka: bramki-pelne-r5-FC.log
- src-tauri: r5-frontend-build.log, r5-tauri-fmt.log, r5-tauri-clippy.log, r5-tauri-clippy-gpu3d.log
- Lint i MSRV: r5-engine-*.log, r5-view-model-*.log
- Mutacje: r5-mut2-*.log (E1, E2, E3), r5-mut-epoch.log, pomiar r5-measure.log
- Front (mutacje F1, F2): wynik w pkt 3; oryginał decodera w r5-staticCatalogRead.orig.ts
- Generator i merge: r5-gen.log, r5-mt.txt, r5-mt-origin2.txt
