STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-R3D-D3-CYTATY-WEB-LINIE-20261224
GOAL: Każdy cytat weba objęty zleceniem wskazuje dokładnie ten symbol, który nazywa, a czytelnik wie, na którym pinie.
RUNDA: 2/5 (Final Control, ocena stanu 406ea2914)

ZMIANY/COMMIT: claude-wip/d3-cytaty = 406ea2914 (baza 876b87288; commity b2b85f3e2 i 406ea2914 dodają zmiany wyłącznie w komentarzach).
Zakres diff względem bazy (5 plików, wszystkie w allowliście lub w katalogu runu):
- rust-port/engine/src/domain/order_effects_lane.rs
- rust-port/engine/src/domain/okolica/auto.rs
- rust-port/engine/src/domain/city_panel.rs
- rust-port/view-model/src/city_panel.rs
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-CYTATY-WEB-LINIE-20261224/00-dispatch.md (tylko w bazie d74d65d3a, bez zmian treści)
Poza allowlistą: 0 plików. gra/: 0 zmian. bridge.rs, turn_events*, render_frame.rs, map_view.rs, src-tauri/**, WERSJE.md, playbook.json: bez zmian.
Final Control nie zmieniał kodu i nie commitował. Worktree FC (detached 406ea2914) usunięty po pomiarach, katalog CARGO_TARGET_DIR usunięty.

## Zarzuty do rozstrzygnięcia
Brak zarzutów (zlecenie: „brak”). Brak odpowiedzi do oceny. Nie ma werdyktów NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA do wydania.

## K1: kryteria końca (dispatch, sekcja KRYTERIA KOŃCA, 1-6) zmierzone na 406ea2914

| # | Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|---|
| 1 | Tabela „NAJPIERW” w raporcie etapu | Niemierzalne w tym przeglądzie: treść tabeli jest w raporcie Operatora w katalogu raportów, którego FC nie czyta (zakres zlecenia). Własną tabelę weryfikacyjną FC podaje w sekcji „Tabela cytatów” poniżej. | NIE MIERZONE (powód: poza zakresem FC) |
| 2 | order_effects_lane.rs: cytat armyMerge.ts:1192 z jawnym pinem 07d2fbd72 w miejscach 8, 235, 248 (po edycji 8, 236, 249); pozostałe cytaty i nagłówkowy pin 4bbef081d bez zmian | `git diff -U0 876b87288 406ea2914 -- order_effects_lane.rs`: zmienione linie w nowym pliku to 8, 236, 249. Linia 8: „(`armyMerge.ts:1192` na pinie `07d2fbd72`; na pinie `4bbef081d` ta funkcja jest w `armyMerge.ts:991`)”. `git show 07d2fbd72:gra/src/game/armyMerge.ts` linia 1192 = `export function countLawGarrisonOnCityHex(`. `git show 4bbef081d:gra/src/game/armyMerge.ts` linia 991 = ta sama funkcja. Pin 4bbef081d w nagłówku (linia 3) bez zmian. Przesunięcie +1 wynika z dodania linii 8, nie z błędu. | SPEŁNIONE |
| 3 | okolica/auto.rs: trzy cytaty okolica.ts mają linie z 07d2fbd72 i jawny pin | `git grep -n` na 07d2fbd72, gra/src/game/okolica.ts: linia 371 = `export function assignWorkedTiles(`, 415 = `resolveWorkedTiles(`, 482 = `seedReczneFromAuto(`. W auto.rs: linia 10 `okolica.ts:371 @ pin 07d2fbd72`, linia 62 `okolica.ts:415 @ pin 07d2fbd72`, linia 130 `okolica.ts:482 @ pin 07d2fbd72`. | SPEŁNIONE |
| 4 | U2 i U3 poprawione; opis zgodny z kodem i z pinem | U2 (view-model/src/city_panel.rs:41-43): cytat `kulturaSkumulowana` z `main.ts:2751` (07d2fbd72: `kulturaSkumulowana: (c as { kultura?: number }).kultura ?? 0,`) i `buildKulturaDetailCard`, `cityPanel.ts:4018` (07d2fbd72: `function buildKulturaDetailCard(`). `git grep kulturaSkumulowana 07d2fbd72 -- gra/src/ui/cityPanel.ts`: brak trafień, więc stara teza o nazwie w cityPanel.ts jest usunięta. U3 (engine/src/domain/city_panel.rs:8-13): „budowa budynków (kolejka budowy)”, lista `built_building_ids` tylko zbudowanych (`stores.buildings_by_city`, linia 74), luka `GAP_BUDYNKI_BUDOWA` (view-model/src/city_panel.rs:57, `"budynkiBudowa"`) dotyczy samej budowy. Wszystkie wskazane symbole istnieją w kodzie. | SPEŁNIONE (nit w U2, patrz Uwagi U-d) |
| 5 | Diff kodu to wyłącznie komentarze: po usunięciu komentarzy pliki przed i po są identyczne | `git diff -U0 876b87288 406ea2914 -- <4 pliki> \| grep -E '^[+-]' \| grep -vE '^(\+\+\+\|---)' \| grep -vE '^[+-][[:space:]]*//' \| wc -l` → 0. Dla każdego z 4 plików: `diff <(git show 876b87288:F \| grep -vE '^\s*//') <(git show 406ea2914:F \| grep -vE '^\s*//')` → IDENTICAL (4/4). | SPEŁNIONE |
| 6 | Inne błędne cytaty zauważone przy okazji: tylko lista, bez poprawiania | Lista poniżej („Inne błędne cytaty”). Zakres: cytaty w 4 zmienianych plikach, sprawdzone przy okazji. Lista nie jest audytem całego repo. | SPEŁNIONE (w zakresie zauważonym przy okazji) |

Dodatkowo (bramki z sekcji BRAMKI zlecenia) zmierzone poniżej w „TESTY”.

## Tabela cytatów (weryfikacja FC, niezależna od raportu Operatora)

| Miejsce w 406ea2914 | Symbol | Pin | Linia na 07d2fbd72 (gra/src) | Linia na 4bbef081d (gra/src) | Stan |
|---|---|---|---|---|---|
| order_effects_lane.rs:8 | countLawGarrisonOnCityHex (armyMerge.ts) | 07d2fbd72 jawnie; 4bbef081d jawnie | 1192 | 991 | poprawne |
| order_effects_lane.rs:236 (dawniej 235) | countLawGarrisonOnCityHex | 07d2fbd72 | 1192 | - | poprawne |
| order_effects_lane.rs:249 (dawniej 248) | countLawGarrisonOnCityHex | 07d2fbd72 | 1192 | - | poprawne |
| okolica/auto.rs:10 | assignWorkedTiles (okolica.ts) | 07d2fbd72 jawnie | 371 | 294 (nie cytowane) | poprawne |
| okolica/auto.rs:62 | resolveWorkedTiles (okolica.ts) | 07d2fbd72 jawnie | 415 | 338 (nie cytowane) | poprawne |
| okolica/auto.rs:130 | seedReczneFromAuto (okolica.ts) | 07d2fbd72 jawnie | 482 | 398 (nie cytowane) | poprawne |
| view-model/src/city_panel.rs:41-43 | kulturaSkumulowana z main.ts:2751; buildKulturaDetailCard w cityPanel.ts:4018 | 07d2fbd72 jawnie | main.ts 2751; cityPanel.ts 4018 | - | poprawne (U2) |
| engine/src/domain/city_panel.rs:8-13 | budowa budynków; stores.buildings_by_city; GAP_BUDYNKI_BUDOWA | nagłówek moduł @ 07d2fbd72 (linia 2) | main.ts:30814 (getBuiltBuildingIds) | 2748 / 27741 / 40349 dla tej samej funkcji | poprawne (U3) |

Uwaga: nagłówek engine/src/domain/city_panel.rs linia 2 wskazuje `gra/src/ui/cityPanel.ts:12538` @ 07d2fbd72 (potwierdzone: `export function showCityPanel(`). Cytaty bez inline pinu w tym pliku (`main.ts:30814`, `armyMerge.ts:1207`, `okolica.ts:46`) są poprawne na 07d2fbd72 (potwierdzone), a pin pochodzi z nagłówka.

## Inne błędne cytaty (lista, bez poprawiania — kryterium 6)
1. rust-port/view-model/src/city_panel.rs:44 (w bloku GAP_KULTURA, linia nie zmieniona w 406ea2914): „`PlayableCity::culture` ... (`playable.rs:457`, brak fazy Economy)”. Numer jest błędny: pole `pub culture: u32` jest w rust-port/engine/src/domain/playable.rs:719 (struct `PlayableCity` od linii 705), a linia 457 to komentarz o `_menuRivals` (web main.ts:44441). Teza „nie rośnie między turami” nie była zweryfikowana w tym przeglądzie. Zalecenie: korekta w kolejnej paczce, nie w tej.

## TESTY (bramki na 406ea2914, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0, prywatny CARGO_TARGET_DIR w worktree FC, usunięty)
- `cd rust-port/engine && cargo fmt --check`: rc=0, bez wyjścia.
- `cd rust-port/view-model && cargo fmt --check`: rc=0, bez wyjścia.
- `cd rust-port/engine && cargo check --lib`: rc=0, „Finished `dev` profile … in 1m 04s”; skompilowane civ-view-model i civ-engine.
- `cd rust-port/engine && cargo test --test city_panel_web_vectors`: rc=0, „test result: ok. 2 passed; 0 failed”.
- `git diff --check 876b87288 406ea2914`: rc=0, bez wyjścia.
- `git merge-tree --write-tree origin/rust-port-wip/civ3-claude-20261220 406ea2914`: rc=0 (czysty merge). Świeży wip to origin/rust-port-wip/civ3-claude-20261220 = ef27e2a50, 7 commitów za bazą 876b87288 i 0 przed nią. Test z lokalnym refem rust-port-wip/civ3-claude-20261220 (017eafde0, nieaktualny) też rc=0.
- Nie uruchamiano pełnych testów (zgodnie z dispatchem; zmiany wyłącznie w komentarzach). Nie uruchamiano npm build/dev, natywnej aplikacji Tauri ani push/merge/PR.

## BLOKADY
Brak blokad w zakresie zlecenia. Niemierzalne: kryterium 1 (tabela w raporcie Operatora, poza zakresem FC).

## RUNDY
2/5. Ostatni werdykt Operatora/Evaluatora nie był oceniany (katalog raportów poza zakresem).

## Uwagi (nieblokujące, do decyzji orkiestratora)
- U-a. Stopka commitów: b2b85f3e2 i 406ea2914 kończą się `Co-Authored-By: Claude <model> <noreply@anthropic.com>`. Dispatch podaje `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu i uznaje to za rozstrzygnięte. Atrybucja z instrukcji sesji wymaga nazwy modelu. Konflikt zgłaszam jako fakt. Final Control nie zmienia commitów. Decyzja o ewentualnym amend należy do orkiestratora.
- U-b. Lokalny ref rust-port-wip/civ3-claude-20261220 (017eafde0) jest nieaktualny. Integrację należy sprawdzać względem origin/rust-port-wip/civ3-claude-20261220 (ef27e2a50). Merge-tree na nim jest czysty.
- U-c. Numery linii po zmianie: order_effects_lane.rs 236 i 249 zamiast 235 i 248 z dispatchu (przesunięcie o dodaną linię 8). Treść zgodna.
- U-d. Komentarz U2 pisze „`c.kultura`”, a kod w main.ts:2751 to `(c as { kultura?: number }).kultura ?? 0`. Skrót jest poprawny semantycznie. Doprecyzowanie opcjonalne.

## NASTĘPNY KROK
Brak ustaleń do naprawy przed integracją. Obieg wymaga integracji orkiestratora względem origin/rust-port-wip/civ3-claude-20261220 (ef27e2a50), a następnie READY_FOR_DEPLOY przez orkiestrator. Pozycja „playable.rs:457” trafia do listy na kolejną paczkę. Decyzja w sprawie stopki (U-a) po stronie orkiestratora.

## DEPLOY/PUSH: NIE WYKONANO
