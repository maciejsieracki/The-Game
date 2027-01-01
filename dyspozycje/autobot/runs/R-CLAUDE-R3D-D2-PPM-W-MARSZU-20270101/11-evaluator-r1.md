# Evaluator — runda 1

STATUS: PASS-WITH-NOTES

DOMAIN: GAME

TEMAT: R-CLAUDE-R3D-D2-PPM-W-MARSZU-20270101

GOAL: prawy klik w trakcie marszu w oknie 3D czyści zaznaczenie jak web, a figurka dochodzi do celu i dźwięk trwa do końca animacji.

## ZMIANY/COMMIT

Oceniany commit: `d1c8579aee28c299bc980a3fbd253da47632e7be` (kod: `23ec9e00ce`). Baza: `933bf617874d3ae01c2499b5687447ad1f58a60e`. Evaluator nie zmieniał kodu i nie commitował.

Zakres diffu (przeczytany w całości): 8 plików, wszystkie w allowliście — `src-tauri/src/gpu3d/` (`runtime.rs`, `pacing.rs`, `arrival.rs`, `march_audio_tests.rs`, `testdata/next-army.json`) i katalog runu. `siege_tests.rs`, `scene.rs`, `rust-port/`, `.github/`, `gra/` bez zmian. Żaden istniejący test ani asercja nie zostały usunięte ani osłabione.

Kod zachowania jest poprawny. Nie znalazłem w nim wady wymagającej naprawy. Dwa ustalenia dotyczą tabeli (kryterium 1).

## Kryteria końca

| Kryterium | Wynik | Pomiar |
| --- | --- | --- |
| 1. Tabela web → port | PRAWDA z lukami | ustalenia 1 i 2 |
| 2. Test przez prawdziwą trasę okna, czerwienieje po cofnięciu | PRAWDA | trasa `parse_input` → `handle_cmd` → `map_input` → `tick_frame` → reload; mutacje niżej |
| 3. Testy nieosłabione, bramki zielone | PRAWDA | sekcja TESTY |

Web sprawdzony na pinie 07d2fbd72: `mouseup` button 2 (`main.ts:32352-32358`), `contextmenu` (`:32218-32230`), Escape (`:43910-43930`), LPM (`:32373`), `clearPlayerUnitSelection` (`:7090-7106`), `clearPlannedMarch` (`:31050-31074`), koniec animacji (`:44084-44204`). Opis w raporcie Operatora zgadza się z kodem.

Dodatkowa sonda (tymczasowy test w moim worktree, potem usunięty): 4 scenariusze (stos na pusty heks, marsz na inną własną jednostkę, jedna jednostka, cel wieloturowy), PPM na początku, w połowie i w ostatniej klatce. Klatka po klatce pozycje i widoczność wszystkich żetonów, zdarzenia do `main` i stan glide były identyczne z przebiegiem bez kliknięcia. Partie rysowania jednostek różniły się tylko pierścieniem zaznaczenia, a w marszu wieloturowym także trasą planu po końcu animacji (plan skasowany, jak w webie).

## Ustalenia

1. `tabela.md`, wiersz „Odznaczenie: `selectedId = null`, pierścień, zasięg i trasa znikają (`:7096-7106`)” ma ocenę ZROBIONE, a pomija `setArmyListSelectedId(null)` i `refreshD1bHud()` (`main.ts:7104-7105`). Web odświeża panele od razu przy kliknięciu, także w trakcie animacji. W porcie `main` dowiaduje się o odznaczeniu dopiero ze zdarzeniem marszu po dojściu figurki (`runtime.rs:1010-1013`), więc zaznaczenie w oknie głównym (`controller/cameraFocusPanels.ts:335,352`) trwa do końca animacji. Na bazie PPM odświeżał `main` w następnej klatce (kosztem uciętego marszu), więc to widoczna zmiana w oknie głównym. Kodu w allowliście nie trzeba zmieniać: kryterium 2 wymaga zdarzeń jak bez kliknięcia, a wcześniejsze zdarzenie stanu pokazałoby pozycję docelową (D2-48). Poprawka: dopisać do tabeli wiersz RÓŻNICA (web `:7104-7105`, powód, kandydat na osobny temat: zdarzenie „tylko zaznaczenie” dla `main`) i jedno zdanie w uwagach raportu.
2. `tabela.md` nie spisuje, że PPM w trakcie marszu wieloturowego kasuje resztę zaplanowanej trasy (oprócz marszu z celem ataku): web `main.ts:7091` → `:31050-31052`; port `rust-port/engine/src/domain/playable.rs:2551-2558`. Zachowanie jest zgodne (zmierzone sondą: plan do 136,60 przed, brak po). Poprawka: dopisać wiersz ZROBIONE, bo „figurka dochodzi do celu” oznacza tu cel odcinka z tej tury.

Drobne, bez wymogu naprawy: `enum Drop` w `march_audio_tests.rs` przesłania nazwę cechy `std::ops::Drop` w module testów. Nowy test nie porównuje widoczności żetonów ani partii rysowania (sonda potwierdziła, że są zgodne).

## TESTY (własny świeży worktree, toolchain 1.100.1)

- `cargo test --locked --features gpu3d --lib`, w 4 częściach: 94 + 324 + 55 + 33 = 506 passed, 0 failed, 14 ignored.
- clippy `--all-targets -D warnings`: `gpu3d`, domyślnie, `--no-default-features` — EXIT 0.
- `cargo fmt --check`, `git diff --check`: EXIT 0.
- `check-new-code-en.mjs --base 933bf617… --head HEAD`: 0 trafień, EXIT 0.
- frontend-v2: `tsc --noEmit`, `typecheck:harness`, `npm run check`, `harness:i18n`, `harness:i18n:mutate`: EXIT 0.
- `node --test` (jawna lista plików): 1108 testów, 1101 pass, 0 fail, 7 skipped.
- `node tools/bramki-przed-push.mjs`: kod 0, szybkie bramki zielone; długie i tylko-CI nieuruchomione przez to narzędzie.
- `bridge_contract`: nie dotyczy (`lib.rs` bez zmian).
- Mutacje `runtime.rs` (filtr `on_the_way`, `a_finished_march_names`, `a_right_click`), plik odtworzony po każdej:

| Mutacja | Wynik |
| --- | --- |
| `runtime.rs` z bazy | 3 FAILED (PPM, Escape, fixture `next-army`) |
| bez pomijania własnego zdarzenia przy PPM | 2 FAILED (PPM, fixture) |
| `reload_pending` zawsze `false` | 2 FAILED (PPM, Escape) |
| PPM nic nie robi | 2 FAILED (PPM, fixture) |

- Próbne scalenia (`git merge-tree`): D2-72 `4408a60e43` (gałąź ruszyła od raportu Operatora) — konflikt tylko `state_event.rs`; D2-85 `5fdb373e22` — `bridge.rs`, `bridge_contract.rs`, `bridgeTypes.typetest.ts`; `rust-port-wip/civ3-claude-20261220` `017eafde09` — bez konfliktów. Kompilacja po scaleniu: NIE_ZMIERZONO.
- Natywne okno i Windows: NIE_ZMIERZONO.

Worktree oceny i `d2-102/.target` usunięte.

BLOKADY: brak

RUNDY: 1/10

NASTĘPNY KROK: Obrona (uzupełnienie `tabela.md`, ustalenia 1 i 2), potem Final Control.

DEPLOY/PUSH: NIE WYKONANO
