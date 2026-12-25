# RAPORT OBRONY — R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223, runda 3/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223
GOAL: Odpowiedź na zarzuty 1-6 Ewaluatora r3 (raport 19-evaluator-r3.md, ocena commita 1c7990346df93be1674207b784b90e9c1201f290). Naprawa zarzutów przyjętych (1, 2), uzasadnienie zarzutów pozostawionych do decyzji (3, 4) i zarzutów przyjętych bez zmiany kodu (5, 6). Baza rundy: 1c7990346df93be1674207b784b90e9c1201f290, gałąź claude-wip/d6-ulepszenia.

ZMIANY/COMMIT: allowlista tematu, tylko zmiany komentarzy (zero zmian logiki):
- rust-port/engine/tests/p6_ulepszenia_budowa_r2.rs: +5 linii komentarza w części (2) testu `c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most` (zakres dowodu, zarzut 1), linie 936-940.
- rust-port/engine/src/domain/playable.rs: doc `end_clearings_under_cities` zawężony do zrealizowanego zakresu (zarzut 2), linie 3369-3373.
- dyspozycje/autobot/runs/R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223/20-obrona-r3.md (ten raport).
- dyspozycje/autobot/runs/R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223/15-evaluator-r2.md i 19-evaluator-r3.md: raporty Ewaluatora, były nieścieżkowane w worktree; dołączone do commita, zgodnie z zasadą z dopisku rundy 2 (raporty ewaluatora w commicie).
- Commit: w worktree tematu, gałąź claude-wip/d6-ulepszenia; pełny SHA w polu `commit` odpowiedzi (`git log -1`). Nie dotykano gra/, src-tauri/, rust-port/client/, rust-port/renderer/, mapgen ani DTO render_session.

TESTY (dokładne wyniki, worktree tematu, po korekcie komentarzy):
- Bramka tematu, cargo 1.97.0: `cargo test --test p6_ulepszenia_budowa_r1 --test p6_ulepszenia_budowa_r2 --test bridge_contract`: bridge_contract 34 passed / 0 failed; r1 4 passed / 0 failed; r2 37 passed / 0 failed; EXIT=0. Ten sam wynik przed zmianą (baseline w tej rundzie: 34 / 4 / 37).
- Pełny `cargo test --no-fail-fast` engine, cargo 1.97.0 (raz, po zmianach): passed 4875, failed 0, ignored 2; EXIT=0. Zgodne z wynikiem Ewaluatora na 1c799034 (4875 / 0 / 2).
- `cargo +1.100.1 clippy --all-targets -- -D warnings`: EXIT=0, 0 ostrzeżeń.
- `rustfmt +1.100.1 --edition 2021 --check` na obu zmienionych plikach .rs: czysto.
- `git diff --check`: czysto.
- Mutacje (wykonane w worktree tematu; po każdej plik przywrócono z kopii, `git status` dla render_frame.rs czysty):
  - M-A: `render_frame.rs:1098` `let undo = HashSet::new()` (tylko filtr, wejście kwalifikatora zostaje): test `c_klucze...` FAILED, panic `tests/p6_ulepszenia_budowa_r2.rs:957:5` przed korektą komentarza (`:962` po korekcie), komunikat „wpis tej tury nie dotarl do ramki: heks nadal podswietlony jako cel budowy”.
  - M-B: `render_frame.rs:1559` `build_state.pending_undo_keys = Some(Vec::new())` (tylko kwalifikator, filtr zostaje): test `c_klucze...` PASSED (1 passed).
  - Mutacja łączona obu wejść (raport Ewaluatora): PASSED. Zgodne z M-A i M-B: bez wejścia kwalifikatora heks nie jest dokładany do listy, więc filtr nie ma czego usunąć.
- Mutacja wejścia kluczy wycinki (`clearing_hex_keys`, część 1 testu) nie była ponawiana; Ewaluator potwierdził FAILED na linii 919 i nie zmieniam tej części.

BLOKADY: brak blokad wykonawczych. Zarzut 3 (martwe gałęzie) i zarzut 4 (lustro typów frontu) wymagają decyzji poza tą rundą (patrz odpowiedzi). Zarzut 5 zostaje jako ograniczenie znane (D6-36).

RUNDY: 3/5
NASTĘPNY KROK: Final Control r3 na tym samym ID i commicie; decyzja w sprawie zarzutów 3 i 4 należy do Final Control i właściciela, nie blokuje oceny GOAL.
DEPLOY/PUSH: NIE WYKONANO

## ODPOWIEDZI NA ZARZUTY EWALUATORA r3

1. PRZYJMUJĘ — poprawka zakresu dowodu (częściowo trafny zarzut). Zarzut trafnie wskazuje, że wejście kwalifikatora nie ma dowodu w ramce, ale łączona mutacja Ewaluatora obejmuje dwa wejścia naraz, więc nie pokazuje, że filtr też nie jest pokryty. Wyniki rozdzielone: M-A (`render_frame.rs:1098`, filtr) → FAILED na `p6_ulepszenia_budowa_r2.rs:957` (`:962` po korekcie); M-B (`render_frame.rs:1559`, kwalifikator) → PASSED. Dlaczego M-B jest bez skutku w ramce: kwalifikator zwraca `true` dla heksu z cofnięciem (`rust-port/engine/src/domain/improvement_build.rs:1242`), a `filter_build_highlight_hexes` (`overlays_view.rs:193`) i tak usuwa ten heks; wynik ramki to kwalifikowane minus cofnięcia, identyczny z wejściem i bez niego. Naprawa: komentarz części (2) w `p6_ulepszenia_budowa_r2.rs:936-940` podaje zakres dowodu (filtr pokryty, kwalifikator nie dowiedziony testem ramki). Zdanie „klucze ... cofania docieraja do ramki” w raporcie 14-operator-r2.md (punkt C) opisuje tylko filtr i wycinkę; to zdanie zostaje skorygowane tym akapitem, bez przepisywania historycznego raportu. Test nie został rozbudowany o przypadek bez obserwowalnego skutku, bo takiego przypadku w ramce nie ma.

2. PRZYJMUJĘ — komentarz zawężony do zrealizowanego zakresu. Web: `main.ts:16199-16200` (`enforceNoForestUnderCities`) wywołuje `clearForestUnderCity(map, c.q, c.r)` dla KAŻDEGO miasta (pin 07d2fbd72); `gra/src/game/city-hex-clear.ts:56-57` to `clearForestFromHex`, zasada R-WEB-CITY-CLEARS-FOREST-Q1 w komentarzu `:42`. Rust: `end_clearings_under_cities` (`playable.rs:3374`) filtruje tylko heksy z `hex_clearing`, czyli z aktywną wycinką. Nowy doc (`playable.rs:3369-3373`) mówi wprost: „ZAKRES ZREALIZOWANY: heks z miastem, na ktorym trwa wycinka, konczy ja wczesniej ... NIE jest realizowany zwykly las pod miastem (web clearForestUnderCity ... R-WEB-CITY-CLEARS-FOREST-Q1, macierz B): kandydat na osobna pozycje”.

3. DO DECYZJI CZŁOWIEKA (Final Control) — kod nie zmieniony w tej rundzie. Potwierdzam nieosiągalność wszystkich trzech gałęzi i zostawiam wybór usunięcia albo obrony:
   - `playable.rs:3102` („ten las jest juz w wycince”): `build_improvement` (`:3023-3026`) kieruje wpis tury z kluczem do `undo_improvement` przed ścieżką budowy. Gdy heks jest w `hex_clearing` bez wpisu tury, `clearing_hex_keys` zawiera go (`playable.rs:3210`), więc gałąź WYRAB kwalifikatora zwraca `false` (`improvement_build.rs:1349-1352`), a `create_build_request` (`:3095`) kończy się wcześniej. Gałąź `pending_undo` (`improvement_build.rs:1341-1345`) jest prawdziwa tylko dla wpisu tury, który już poszedł do cofnięcia. Stąd gałąź nieosiągalna.
   - `playable.rs:3115` („brak danych wycinki dla tego ulepszenia”): `clearing_yield` (`:2999-3010`) czyta `wycinka.praca_per_tura` i `tury` jako liczby całkowite. Jedyny wpis `typ: "wycinka"` w `rust-port/engine/data/terrain-improvements.json:175` to `wyrab` z `{"praca_per_tura": 50, "tury": 1}`, więc `clearing_yield` zwraca `Some` dla każdego klucza, który przejdzie `is_clearing`. Gałąź osiągalna tylko przy nowym kluczu typu wycinka bez bloku danych (strażnik na błędy danych).
   - `playable.rs:3169` („ulepszenie niedostepne na tym terenie”): po `create_build_request` (kwalifikacja) impact liczy się z tymi samymi wejściami, co `qualifies` kończy się `compute_improvement_build_impact(...).is_some()` (`improvement_build.rs:1403`). Gałąź jest nieosiągalna przy zgodnych wejściach warstw; strażnik jest zachowany dla bezpieczeństwa wywołania.
   Decyzja: usunąć gałęzie (zmiana kodu, inna runda) albo zostawić jako obronę. Ta runda ich nie rusza.

4. DO DECYZJI CZŁOWIEKA — lustro typów frontu. Stan faktyczny: `src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts:81-82` (komentarz i `RUST_COMMAND_KINDS`) ma 22 wpisy; w pliku nie ma `build_improvement` ani `undo_improvement` (grep: brak trafień), a `bridge_contract.rs:59-60` je zawiera. Lustro było rozjechane już w bazie (brak `clear_selection` i `get_new_game_catalog`, co komentarz sam przyznaje). K5 (`00-dispatch.md:30`) wymaga typów frontu „wymaganych przez ten test”; test `bridge_contract` nie czyta frontu, więc K5 jest spełnione w zakresie testu. Zmiana lustra to decyzja właściciela (czy i jak je odświeżyć, z aktualizacją `_TwentyTwoKinds`). Nie blokuje.

5. PRZYJMUJĘ — uwaga przyjęta, bez zmiany kodu w tej rundzie. Ograniczenie jest jawne: `turn_war_epoch.rs:118-128` (`owner_era_facts`, `EpochSource::DerivedFromStartEra` dla człowieka), `turn_war_inputs.rs:100` (komentarz „LUKA: epoka STATYCZNA miedzy turami”), `render_frame.rs:1206-1208` (`owner_era` z `owner_era_facts`), `14-operator-r2.md` punkt A (linia 22: brakujące wejście, awans epoki = D6-36). Poprawka wymaga śledzenia awansu epoki gracza (D6-36), a to poza allowlistą tego tematu, więc nie jest naprawiana w tej rundzie. Dla epoki 1 wynik zgodny z webem (zgodnie z uwagą Ewaluatora).

6. PRZYJMUJĘ — zarzut zaakceptowany przez Ewaluatora (jego „Akceptuję”), bez zmiany kodu. Odchylenie jest jawne w kodzie: `playable.rs:3176-3177` („ODCHYLENIE od webu … web pobiera Prace przed `if (prev.includes(req.key)) return;` (`main.ts:16790-16797`); tu odmowa przed mutacja, zgodnie z kryterium K1”). Komentarz i raport zgodne.

## KANDYDACI (poza tematem, nie dodawano kodu)

- K-1 R-WEB-CITY-CLEARS-FOREST-Q1: las pod każdym miastem bez aktywnej wycinki oraz macierz B (wyrąb, tartak, irygacja, tarasy, fort znikają). Web `main.ts:16199-16200`, `city-hex-clear.ts:56-57`. Rust realizuje tylko heksy z `hex_clearing` (`playable.rs:3369-3373`).
- K-2 Awans epoki gracza (D6-36): cap magazynu i `player_era` budowy są ze startu (zarzut 5).
- K-3 Fort, posterunek, stadnina (odroczone w dispatchu, `playable.rs` odmowa „w kolejnym etapie”): pozycja D6-41 w liście.
- K-4 AI budowa ulepszeń (K8): D6-42 w liście, Rust nie ma tego nadal.
- K-5 Lustro typów frontu `RUST_COMMAND_KINDS` (zarzut 4): decyzja właściciela.

## ZGODNOŚĆ Z GRANICAMI

- Zmiany tylko w komentarzach w allowliście (`p6_ulepszenia_budowa_r2.rs`, `playable.rs`) i w raportach tematu. Brak zmian w gra/, src-tauri/, rust-port/client/, renderer, mapgen, DTO render_session. Brak `git add -A`; pliki dodawane po nazwie.
- Brak push, PR, merge, deployu, aktualizacji WERSJE.md.
- Katalogi `.target` (1.97.0 i 1.100.1) usunięte po bramkach.
