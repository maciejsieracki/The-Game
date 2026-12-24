# RAPORT EVALUATORA — R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223, runda 1/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223
GOAL: Gracz buduje i cofa ulepszenia terenu oraz prowadzi wieloturową wycinkę lasu komendami silnika; skutki w mapie, puli Pracy, turze i sejwie jak w webie (pin 07d2fbd72). GOAL NIE OSIĄGNIĘTY: w commicie 6e3a3942 działa budowa i cofnięcie w tej samej turze oraz blokada cofnięcia po `advance_turn` (K1 częściowo, K2). Wycinka (K3), zapis stanu tury i wycinki (K4), wejścia K6, test K7 i sprawdzenie K8 nie są zrobione.

ZMIANY/COMMIT: oceniany commit 6e3a3942463e01cd4ae562d380e1307df1a17f08 (gałąź claude-wip/d6-ulepszenia), baza 6d6d7485743d16701cb88b53fea37b710ec0b33d, jest potomkiem bazy. Diff względem bazy (7 plików, bez gra/): bridge.rs, domain/playable.rs, domain/render_frame.rs (tylko zmiana widoczności `pub(crate)` funkcji `improvement_build_state`), tests/bridge_contract.rs, tests/p6_ulepszenia_budowa_r1.rs (nowy), oraz dwa pliki dyspozycji (dispatch, raport operatora). Allowlista: zachowana, z wyjątkiem uwagi nr 11 w findings. `git diff --check` dla zakresu: OK. Brak zmian w gra/ i brak plików .mjs.

TESTY (świeży worktree na 6e3a3942, usunięty po pomiarze; toolchain 1.97.0, CARGO_BUILD_JOBS domyślny, CARGO_INCREMENTAL=0):
- `cargo test --test bridge_contract`: 34 passed, 0 failed.
- `cargo test --test p6_ulepszenia_budowa_r1`: 4 passed, 0 failed (k1_rejections_leave_state_unchanged, k2_build_places_layer_and_takes_work_cost, k2_same_turn_undo_restores_layers_and_work, k2_undo_after_end_of_turn_is_rejected).
- Pełny `cargo test --no-fail-fast`, clippy, fmt i 1.100.1 NIE uruchomione przez evaluatora (tylko dwie dotknięte binarki). Wynik operatora (4831 -> 4835, 0 failed) nie został niezależnie zweryfikowany w pełnym zakresie.
- Ręczna weryfikacja kodu względem webu (pin 07d2fbd72): kolejność odmów w `commit_improvement_build` (odmowa przed mutacją) potwierdzona; logika `undo_improvement` dla warstwy zgodna z `undoPendingBuildRequest` (main.ts:16548-16580) poza punktem 4 poniżej.

BLOKADY (jawna lista):
1. K3 wycinka: brak w kodzie. Komenda jawnie odrzuca `wycinka` (playable.rs:2967-2970). Brak stanu wycinki, kosztu startu, ticku drewna w `advance_turn`, finalizacji, cofnięcia i wcześniejszego końca przez miasto.
2. K4 zapis: brak. `pending_improvements` nie wchodzi do zapisu (playable.rs:2665 `body = self.state.clone()`; `from_save_snapshot` ustawia `PendingImprovementsTurn::new()` w playable.rs:2759).
3. K6: brak. render_frame.rs:1534-1535 nadal podaje `clearing_hex_keys = Some(empty)` i `pending_undo_keys = Some(empty)`.
4. K7: brak generatora `.mjs` i tabeli asercji z numerami linii webu. Komentarze w teście cytują linie webu, to nie jest dowód parytetu.
5. K8: nie sprawdzono; brak zapisu kandydata w raporcie.
6. K5: typy komend w `src-tauri/frontend-v2` nie dodane (uzasadnienie operatora: brak testu frontu wymagającego ich w tej rundzie; do potwierdzenia przy decyzji).

RUNDY: 1/5. Ostatni werdykt: operator FAIL (sam zgłosił braki); evaluator FAIL.
NASTĘPNY KROK: Operator, runda 2 na tym samym ID i gałęzi claude-wip/d6-ulepszenia: punkty 1-11 poniżej; po zmianach Evaluator r2 oraz Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (findings), plik:linia, oczekiwana poprawka

1. [K3, blokada] rust-port/engine/src/domain/playable.rs:2967-2970 — wycinka odrzucana. Oczekiwane: stan wycinki w PlayableGame; start z kosztem (web main.ts:16651-16685); +20 Pracy/turę przez 3 tury w `advance_turn` (web main.ts:38710-38755); finalizacja usuwa las i ulepszenia zależne od lasu (web main.ts:17008-17017); cofnięcie jak web (main.ts:16548-16560); założenie miasta i usunięcie lasu pod miastem kończą wycinkę wcześniej (main.ts:16172-16173, 16199-16200). Test wyłącznie przez komendy i `advance_turn`, 3 tury.

2. [K4, blokada] rust-port/engine/src/domain/playable.rs:2665 i 2759 — wpisy tury (`pending_improvements`) i stan wycinki nie są zapisywane. Oczekiwane: pola w ciele zapisu `save_snapshot` / `from_save_snapshot` (web zapis main.ts:37447-37448, odczyt 47314-47318). Test: zapis w środku tury po budowie, wczytanie, cofnięcie działa; zapis w środku wycinki daje ten sam dalszy przebieg; sejw bez nowych pól wczytuje się jako pusty. Obecny błąd: po wczytaniu ponowny klik na ulepszenie z tej tury jest odrzucany ("ulepszenie juz stoi", playable.rs:2997) zamiast go cofać, więc Praca nie zostaje zwrócona.

3. [K6, blokada] rust-port/engine/src/domain/render_frame.rs:1534-1535 — wejścia `clearing_hex_keys` i `pending_undo_keys` nadal puste. Oczekiwane: przekazać klucze z `PlayableGame` (stan wycinki i `pending_improvements`) do `improvement_build_state` bez nowego pola w DTO `render_session` (D3).

4. [K2, zgodność z webem] rust-port/engine/src/domain/playable.rs:2922 (`undo_improvement`) — cofnięcie aktualizuje tylko listę warstw, nie pole `ulepszenie` heksa. Web `syncHexUlepszenieFields` (main.ts:16275-16285) po cofnięciu ustawia `ulepszenie` na mapowanie ostatniej pozostałej warstwy (albo Brak przy pustej liście). Rust zostawia nieaktualną wartość, gdy pozostają warstwy. Oczekiwane: po `set_hex_layers(remaining)` przeliczyć `ulepszenie` z ostatniej pozostałej warstwy (to samo co `set_hex_ulepszenie` w budowie, ale także przy cofaniu). Test: dwie warstwy na tym samym heksie (jeśli kwalifikacja na to pozwala, sprawdzić w `improvement-build.ts`), cofnięcie tej drugiej, oczekiwane `ulepszenie` jak web.

5. [K1, decyzja] rust-port/engine/src/domain/playable.rs:2997 — Rust odrzuca budowę ulepszenia, które już stoi na heksie, przed mutacją. Web (main.ts:16785 odjęcie Pracy, main.ts:16797 `if (prev.includes(req.key)) return;`) najpierw pobiera Pracę, potem nic nie stawia. Dispatch wymaga "walidacji jak web". Oczekiwane: albo odwzorować web (wraz z pobraną Pracą), albo jawnie zapisać odchylenie w raporcie z uzasadnieniem i decyzją właściciela.

6. [K1, pokrycie testami] rust-port/engine/tests/p6_ulepszenia_budowa_r1.rs (test `k1_rejections_leave_state_unchanged`) — test obejmuje 4 z ok. 10 przyczyn odmowy (pula Pracy, technologia, heks poza mapą, cofnięcie bez wpisu). Brak testów dla: wycinki odrzuconej w budowie (playable.rs:2967); odmowy "ulepszenie juz stoi" (playable.rs:2997); odmowy teren/las z `compute_improvement_build_impact` (playable.rs ok. 2985-2995); niedostępności dla cywilizacji (`is_livestock_allowed`, playable.rs ok. 2953-2958); odmowy kwalifikacji "nie mozna tu postawic" (playable.rs ok. 2963-2966, w tym terytorium gracza); fort/posterunek/stadnina (playable.rs ok. 2940-2944). Dispatch wymaga testu na każdą przyczynę, z potwierdzeniem, że stan się nie zmienia.

7. [K1, walidacja jak web] rust-port/engine/src/domain/playable.rs:2933-3010 — brak osobnej bramki `assertPlayerTerritoryForBuild` (definicja web main.ts:16607, wywołanie w `applyBuildRequest` main.ts:16646-16648, przed gałęzią wycinki i technologią main.ts:16651/16693). Terytorium jest sprawdzane tylko wewnątrz `create_build_request` (improvement_build.rs:1200), bez własnego komunikatu. Fort, posterunek i stadnina są odrzucane zamiast implementowane (web main.ts:16735-16790, rejestracja węzła, odświeżenie mgły, koszt 50 koni i sąsiedztwo). Oczekiwane: bramka terytorium z komunikatem webu i kolejnością jak web, albo wpis do decyzji o odroczeniu fort/posterunek/stadnina z uzasadnieniem.

8. [K1, decyzja UI] rust-port/engine/src/domain/playable.rs:2933-3010 — web pokazuje modal potwierdzenia, gdy budowa usuwa warstwy lub las (main.ts:16722 `needsConfirm`). Silnik stosuje to od razu. Oczekiwane: decyzja właściciela, czy silnik ma pole potwierdzenia (np. `confirmed` w komendzie), czy potwierdzenie zostaje we froncie; odnotować w raporcie.

9. [K7, brak] brak pliku w diffie — brak generatora `.mjs` z pinu 07d2fbd72 i tabeli asercji z numerami linii webu dla logiki z `main.ts` (kryteria K7 i dispatch). Oczekiwane: generator i wektory dla reguł wydzielonych w osobnych modułach (`improvement-build.ts`, `improvement-tech.ts`, `terrain-improvements.ts`, `city-hex-clear.ts`), a dla logiki wyłącznie z `main.ts` tabela asercji z liniami webu.

10. [K8, brak] brak sprawdzenia — web usuwa las przez AI od razu i nie używa stanu wycinki (main.ts ok. 42925). Oczekiwane: sprawdzić, czy Rust ma budowę ulepszeń przez AI; jeśli nie, zapisać jako kandydata w raporcie, bez dodawania kodu.

11. [allowlista] rust-port/engine/src/domain/render_frame.rs:1435 — zmiana widoczności `improvement_build_state` na `pub(crate)` jest poza dozwolonym zakresem (z render_frame.rs tylko wejścia K6). Oczekiwane: cofnąć zmianę i udostępnić potrzebną funkcję przez helper w playable.rs albo, jeśli to konieczne, wpisać wyjątek allowlisty z uzasadnieniem.

12. [bramki] raport operatora — pełny `cargo test --no-fail-fast` porównany z bazą, clippy `--all-targets -D warnings`, fmt, gałąź 1.100.1 (pełny zestaw) i `git diff --check` do powtórzenia po rundzie 2. Ewaluator zweryfikował tylko dwie binarki (34/34 i 4/4).

Potwierdzone bez zastrzeżeń: odmowa w `commit_improvement_build` nie zmienia stanu (sprawdzenia przed mutacją); budowa zapisuje warstwę w `map.improvements`, pobiera Pracę i ustawia `ulepszenie` (K2); cofnięcie w tej samej turze przywraca warstwy i Pracę; po `advance_turn` cofnięcie jest odrzucane, a warstwy zostają (K2). Zgodność z webem `undoPendingBuildRequest` co do niezwracania warstw zastąpionych przez budowę jest potwierdzona (web main.ts:16560-16566 filtruje tylko klucz).
