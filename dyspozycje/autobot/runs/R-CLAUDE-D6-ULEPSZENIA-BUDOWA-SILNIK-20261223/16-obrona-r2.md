# RAPORT OBRONY — R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223
GOAL: Gracz buduje i cofa ulepszenia terenu oraz prowadzi wieloturową wycinkę lasu komendami silnika; skutki w mapie, puli Pracy, turze i sejwie jak w webie (pin 07d2fbd72). Obrona rundy 2: naprawa zarzutów 1, 2, 4, 5, 6 Evaluatora r2 (`15-evaluator-r2.md`); zarzut 3 do decyzji właściciela.
ZMIANY/COMMIT: commit na gałęzi `claude-wip/d6-ulepszenia` w worktree `/tmp/claude-0/s/681008379446/scratchpad/d6-ulep`, baza poprzedniej rundy `a674c77c`; SHA końcowego commita: `git log -1` na tej gałęzi (podany w polu commit wyniku). Allowlista (dodane/zmienione pliki):
- `rust-port/engine/tests/p6_ulepszenia_budowa_r2.rs` (test K3 nieznanej trudności przepisany; nowe testy: tartak przy wygasnięciu, cap z Magazynem, cap Łatwy/Trudny, odmowa owiec przez teren; nagłówek tabeli asercji skorygowany);
- `rust-port/engine/src/domain/playable.rs` (ostrzeżenie w docu `from_state`; test jednostkowy `k3_nieznana_trudnosc_daje_resource_cap_unknown` w `clearing_city_tests`); bez zmiany logiki;
- `rust-port/engine/src/domain/improvement_build.rs` (przeniesiony opis `/// Web createBuildRequest.`, bez zmiany logiki);
- `dyspozycje/autobot/runs/R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223/16-obrona-r2.md` (ten raport).
Nie zmieniono: `gra/`, `src-tauri/`, `rust-port/renderer/`, `mapgen/`, `bridge.rs`, `bridge_contract`, typy frontu, `render_frame.rs`. Plik `15-evaluator-r2.md` (nieśledzony, autorstwa Evaluatora) NIE jest w commicie. `11-evaluator-r1.md` już jest w gałęzi, bez zmian (punkt D dopisku spełniony).

## ODPOWIEDZI NA ZARZUTY EWALUATORA (r2)

1. PRZYJMUJĘ — zarzut trafny: test `k3_nieznana_trudnosc_przy_wycince_...` zatrzymywał się w fazie wojny, bo `from_state` zerował wycinkę. Naprawa: test wczytuje zapis z aktywną wycinką (`save_json`, wpis `pendingImprovementsTurn` ustawiony na pusty jak w `c_klucze_...`, etykieta `params.difficulty` = „Koszmar” w zapisie). Precondition: wycinka w toku jest w zapisie (heks nie jest podświetlony w ramce, `frame_highlight`). Asercje: komunikat `nieznana trudnosc gry 'Koszmar'` (źródło: `turn_war_inputs.rs:143`, faza Diplomacy `run_diplomacy_war_phase`, `playable.rs:2507-2509`), snapshot bez zmian, numer tury bez zmian, `save_json` przed = po. Test przeniesiony do `k3_nieznana_trudnosc_w_trakcie_wycinki_zatrzymuje_ture_w_fazie_wojny` (`p6_ulepszenia_budowa_r2.rs:996`) z opisem, że faza wojny zasłania galąź capu. Galąź `ResourceCapUnknown` (`human_resource_cap`, `playable.rs`) ma test jednostkowy `k3_nieznana_trudnosc_daje_resource_cap_unknown` (`playable.rs:4240`, `matches!(... Err(PlayableError::ResourceCapUnknown(_)))`). Dowód z kodu, że przez `advance_turn` ta galąź jest zasłonięta: obie ścieżki czytają etykietę przez `replace_difficulty_of` (`playable.rs:681`), a faza wojny wykonuje się przed tickiem wycinki w fazie Economy. Dopisek do `from_state` (`playable.rs:1829-1834`): gra z gotowego stanu nie przenosi `hex_clearing` ani `pending_improvements`; zachowanie pól zostało świadomie nie zmienione (to scenariusz testowy), udokumentowane ostrzeżeniem i wskazaniem `save_json`/`load_json`.

2. PRZYJMUJĘ — zarzut trafny: gałąź `strip_improvements_when_forest_removed` (`playable.rs:3362`) nie miała testu. Dodany `k3_wycinka_zdejmuje_tartak_zalezny_od_lasu_przy_wygasnieciu` (`p6_ulepszenia_budowa_r2.rs:1068`), wyłącznie przez komendy: `tartak` na heksie lasu (`build_improvement`), następnie `wyrab` na tym samym heksie w tej samej turze, `advance_turn`. Dowody: (a) po starcie wycinki tartak stoi (start wycinki nie zdejmuje warstw: galąź wycinki w `commit_improvement_build` wraca przed `compute_improvement_build_impact`, zgodnie z web `applyBuildRequest` `main.ts:16651-16685`); (b) po `advance_turn` las zmniejszony o 1 i tartak zniknął z `ulepszenia`. Test mutacyjny: zastąpienie `strip_improvements_when_forest_removed(&layers)` przez `layers.clone()` daje FAILED (`zostal na heksie po wygasnieciu wycinki`); plik `playable.rs` przywrócony bajt w bajt (`cmp`). Nagłówek tabeli (`p6_ulepszenia_budowa_r2.rs:23`) skorygowany: las i warstwy są rozdzielone, `oboz_lowiecki` wprost wskazany jako nieprzetestowany.

3. DO DECYZJI CZŁOWIEKA — lustro `RUST_COMMAND_KINDS` (`src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts:82-107`) i komentarz „23 warianty” (`bridgeTypes.ts:6`) nie zostały zmienione. Powód: K5 w dispatchu zawęża zakres do typów komend frontu „wymaganych przez ten test”, a żaden test frontu w tej rundzie nie wymaga `build_improvement` ani `undo_improvement` (`bridge_contract.rs` ma 26 wariantów, lustro 22). Czy lustro ma objąć wszystkie warianty i zaktualizować licznik, to decyzja zakresu właściciela, nie wynika z tego wytworu. Do rozstrzygnięcia przed ewentualnym dopisaniem.

4. PRZYJMUJĘ — zarzut trafny: `/// Web createBuildRequest.` przeniesiona z `territory_block_reason` nad `create_build_request` (`improvement_build.rs:1782-1783`). `territory_block_reason` (`:1767`) zachowuje opis `assertPlayerTerritoryForBuild` (`main.ts:16607`). Dowód: `grep -n` wynik: `1782:    /// Web \`createBuildRequest\`.` / `1783:    pub fn create_build_request(`. Zmiana dokumentacyjna, logika bez zmian.

5. PRZYJMUJĘ — zarzut trafny: dodane dwa testy capu. `k3_cap_drewna_magazyn_podnosi_cap_o_bonus_procentowy` (`p6_ulepszenia_budowa_r2.rs:1124`): jeden Magazyn w stolicy, cap = 50000 × (1 + 0,2 × 1) = 60000 (`econ-params.json`, `magazyn_bonus_surowce_proc_na_budynek` = 0,2 dla easy/normal/hard), zapas 59990, plon 50 obcięty do 10, wynik 60000. `k3_cap_drewna_latwy_i_trudny_maja_ten_sam_bazowy_cap` (`:1142`): etykiety „Łatwy” i „Trudny”, zapas 49990, wynik 50000 (`magazyn_baza_surowce` = 50000 na wszystkich trudnościach). Zgodność licznika Magazynów: `human_resource_cap` liczy miasta z Magazynem, web `turn-economy.ts:1295-1298` robi to samo (`includes('magazyn')` na miasto). Ograniczenie epoki startu: zaakceptowane (jak w dopisku, pkt 5), bez zmian.

6. PRZYJMUJĘ — zarzut trafny: dodany `k1_owce_na_rownine_odrzucone_przez_teren` (`p6_ulepszenia_budowa_r2.rs:1184`). Kontrola: wybrany heks, na którym owce stawiają się na wzgórzu (`Hills`, probe `build_improvement` w sesji z pulą); ten sam heks ustawiony na `Plains` jest odrzucany przez `assert_rejected_unchanged` z komunikatem „nie mozna tu postawic tego ulepszenia” i snapshot bez zmian. Przyczyna terenu: `is_owce_base_terrain` (`improvement_build.rs:470-478`) akceptuje tylko `Wzgorza`.

## TESTY

Stan kodu po poprawkach: `cargo fmt` (zmienione 4 miejsca w pliku testów, bez zmiany logiki), następnie bramki.
- Wąskie (1.97.0): `cargo test --lib --test p6_ulepszenia_budowa_r1 --test p6_ulepszenia_budowa_r2 --test bridge_contract --no-fail-fast`: lib 244/0 (było 243, +1 `k3_nieznana_trudnosc_daje_resource_cap_unknown`); bridge_contract 34/0; p6_ulepszenia_budowa_r1 4/0; p6_ulepszenia_budowa_r2 31/0 (25 testów pliku + 6 testów modułu mostu; było 27). Nowe testy zielone; mutacja `strip` → tartak FAILED (opisana wyżej).
- Pełny `cargo test --no-fail-fast` (1.97.0), jeden przebieg: EXIT 0, passed 4869, failed 0. Bazowe 4864 (liczba z raportu Operatora r1, niezweryfikowana w tej rundzie) + 5 nowych testów = 4869.
- 1.100.1 (CI): te same testy wąskie: lib 244/0, bridge_contract 34/0, r1 4/0, r2 31/0; `cargo +1.100.1 clippy --all-targets -- -D warnings` EXIT 0; `cargo +1.100.1 fmt --check` EXIT 0.
- 1.97.0: `cargo clippy --all-targets -- -D warnings` EXIT 0; `cargo fmt --check` EXIT 0; `git diff --check` EXIT 0.
- Usunięto `CARGO_TARGET_DIR` `.target` po każdej bramce (1.97.0 po pełnym teście; 1.100.1 po ostatniej bramce).
- Przerwany przebieg: pierwsza próba pełnego testu została zatrzymana przez limit czasu tła (log bez kodu wyjścia, nie liczy się); powtórzona w całości, wynik jak wyżej. Procesy `cargo test` innych tematów nie były ruszane.

## BLOKADY

- Zarzut 3: DO DECYZJI CZŁOWIEKA (zakres lustra typów frontu, K5). Nie blokuje tej rundy według dispatchu.
- Odroczone i zgłoszone wcześniej (bez zmian): potwierdzenie usunięcia warstw (`needsConfirm`, frontowe); fort, posterunek, stadnina (rejestracja węzła, 50 koni); budowa wycinki przez AI (kandydat, bez kodu); kandydat poza tematem: `finalizeCityFounding` i filtr warstw przy zakładaniu miasta (`end_clearings_under_cities`, `playable.rs`, zajmuje się tylko wpisami wycinki).
- Ograniczenie zaakceptowane: epoka startu jako epoka właściciela w capie drewna.
- Niepokryte: `oboz_lowiecki` przy wygasnięciu wycinki (ta sama gałąź strip, bez osobnego testu).

## RUNDY

2/5. Ta obrona to runda 2; kolejny krok to Evaluator r3 na tym samym ID i tej samej gałęzi.

## NASTĘPNY KROK

Evaluator r3 (ten sam ID, gałąź `claude-wip/d6-ulepszenia`), następnie Final Control. Brak integracji, merge, PR i push w tej rundzie.

DEPLOY/PUSH: NIE WYKONANO
