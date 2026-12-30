# R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224: raport Evaluatora, runda 1/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224 (pozycja 52 D6)
GOAL: komenda `declare_war` gracza zmienia stan sesji tak jak web `playerDeclareWarOnOwner` (pin 07d2fbd72, `gra/src/main.ts:13152-13186`), z tymi samymi odmowami i ta sama kolejnoscia krokow.
OCENIANY COMMIT: 3770adc9e0a9ad41772d1b1d25ab1d8290d1668d (baza 30b9e64df). Ewaluacja w osobnym worktree (--detach), usuniety po ocenie. Nic nie poprawiono, nic nie scommitowano.

## ZMIANY/COMMIT

Diff wzgledem bazy: 17 plikow, +804/-28. Wszystkie w allowliscie dispatchu: `rust-port/engine/src/bridge.rs`, `domain/**` (player_war_session.rs nowy, playable.rs, brake_war_effects.rs, mod.rs, turn_war_dipl_steps.rs, turn_war_pipeline.rs), `tests/**` (p6_wojna_gracza.rs nowy, p6_cred_hak_bridge.rs, p6_wire_war_pipeline.rs), `tests/suites/**` (README.md, g11.rs, g12.rs), `bridgeTypes.typetest.ts`, `commands.ts` (tylko typ), runs/**. Poza allowlista: brak. `gra/` nietkniete. `bridgeTypes.ts` i `Cargo.toml` nietkniete.

Uwaga do zakresu: `bridge.rs` `render_layers`/`render_frame` (l.2077-2105) dostaly mutacje stanu (odswiezenie kontaktow). Plik jest w allowliscie, ale dispatch zakazuje "render" - wymaga rozstrzygniecia (uwaga 14).

## TESTY (Evaluator, swiezy worktree, CARGO_TARGET_DIR poza worktree, usuniety po bramkach)

- `cargo test --test suite_g11 p6_wojna_gracza`: 36 passed, 0 failed. To 7 testow wlasnych modulu plus 29 testow wbudowanych w `src/bridge.rs` (wlaczonych przez `#[path]`).
- `cargo test --test suite_g04 p6_cred_hak_bridge`: 32 passed.
- `cargo test --test suite_g11 p6_wire_war_pipeline`: 7 passed.
- `cargo test --test bridge_contract`: 59 passed, 1 failed: `tauri_shell_wires_the_same_command_and_event_contract` (bridge_contract.rs:1626). Test czyta tylko `TAURI_SHELL` (src-tauri/src/lib.rs) i sam bridge_contract.rs; oba pliki sa bajtowo identyczne miedzy baza a commitem (`git diff --quiet`). Porazka jest wiec przed tematem. Nie uruchamialem jej na bazie; wniosek opiera sie na identycznosci wejsc.
- `python3 tests/suites/generate.py`: 0 zmienionych plikow (wynik deterministyczny, zgodny z commitem).
- `git diff --check`: czysto. `rustfmt --check` (player_war_session.rs, bridge.rs, p6_wojna_gracza.rs): czysto.
- K7: `npm ci` + `npx tsc --noEmit`: EXIT 0. `node --test src/controller/*.test.*`: 193/193.
- NIE POWTORZONO: pelny `cargo test --no-fail-fast` (raport Operatora: 5456 passed, 1 failed), `clippy --all-targets -D warnings`, `cargo check` dla rust-port/client i src-tauri --lib.

## OCENA KRYTERIOW (K1-K8)

K1 NIE SPELNIONE (wada).
- Test `kontakt_z_widzenia_pozwala_wypowiedziec_wojne` (p6_wojna_gracza.rs:187) wola `PlayableGame::declare_war` bezposrednio. Zaden test nie przechodzi przez most: w pliku nie ma `CivEngineAdapter` ani `EngineCommand::DeclareWar`. Kryterium wymaga "declare_war przez most".
- Kontakt powstaje dopiero po recznym wstawieniu jednostki AI do stanu (`with_visible_ai_unit`, p6_wojna_gracza.rs:50, `PlayableGame::from_state`). Regula przeciw samooszukiwaniu wymaga, by kontakt powstal w prawdziwej grze (ruch/tura). Raport Operatora to przyznaje.

K2 NIE SPELNIONE (wada).
- Brak prune krokow webu, a ich miejsce w stanie istnieje: `negotiationTable` jest surowym kluczem `war.opaque` (war_turn_state.rs:100). Web `pruneTributeNegotiationsBetween` (main.ts:24481) i `pruneInvalidNegotiations` (main.ts:20315) nie sa zaimplementowane (playable.rs:2780-2781). Po wypowiedzeniu wojny zostaja w stanie stare propozycje i trybuty miedzy para. Kryterium K2 wymaga implementacji krokow, ktore maja miejsce w stanie. Jawna lista z linia webu dotyczy tylko krokow bez miejsca w stanie.
- Asercje per krok nie istnieja. Testy sprawdzaja tylko przewinienie (p6_wojna_gracza.rs ok. l.203-213), `at_war` i karte. Brak asercji: kara N2 i jej wartosc, odwet (`isCredibilityRetaliation`), zerwanie rozejmu (`truceUntilTurn` = undefined), zerwanie umow z kara `zlamana_obietnica_ai` (`_broken_treaties` odrzucone w playable.rs:2821), obowiazki sojusznikow (b') i ich kolejnosc przed (c), flaga agresora i casus belli, licznik "bez wojny" obu stron (`cred.note_war_entered`).
- Zaimplementowane i zgodne z kolejnoscia webu (bez prune): (a) charge -> (b) break -> (b') alliance -> (c) relacja -> (d) przyczyna/flaga -> karta (playable.rs:2782-2880). Licznik "bez wojny" jest w `diplomacy_player_war.rs` (`note_war_entered`), ale bez testu.

K3 SPELNIONE.
- Odmowy `PeaceLocked` i `NoContact` nastepuja przed zmiana stanu (migawka cofana przy bledzie, playable.rs:2738-2775). Kody maszynowe `peace_locked` / `no_contact` sa w `BridgeError::refusal` (bridge.rs, addytywnie, `skip_serializing_if`). Testy: `bez_kontaktu_odmowa_bez_zmiany_stanu`, `traktat_pokoju_odmawia_bez_zmiany_stanu`, `odmowa_braku_kontaktu_ma_kod_maszynowy_w_moscie`: zielone.

K4 NIE SPELNIONE (wada).
- Odswiezenie kontaktow wolane tylko w trzech miejscach: `playable.rs:2767` (declare_war), `bridge.rs:2080` (render_layers) i `bridge.rs:2100` (render_frame). Brak wywolania po ruchu, po zakonczeniu tury i przy wczytaniu. Web: `refreshFog` (main.ts:13475-13479) -> `updateDiplomaticDiscovery` (main.ts:22528). Skutek: zapisany zbior kontaktow i `WarTurnInputs.contacts` w turze AI zaleza od tego, czy wczesniej byl render.
- Kontakty liczone tylko dla `fog.active_seat` (player_war_session.rs:154-158). Kryterium wymaga osobno dla kazdego ludzkiego fotela. Wykluczenie fotela jest stale `HUMAN_PLAYER_ID` (player_war_session.rs:133-150), nie aktywnego fotela.
- Wyeliminowani: web `updateDiplomaticDiscovery` filtruje `eliminatedOwners` (main.ts:22530). Port nie trzyma tego zbioru w `PlayableState` (`eliminacja.rs` przyjmuje zbior z zewnatrz i nie jest wpiety). Raport twierdzi, ze "wyeliminowani nie istnieja w PlayableState". Nie jest to zgodne z kodem: filtr nie istnieje, a nie jest pusty.
- Zapis/odczyt: test `zapis_i_odczyt_kontaktow_w_ksztalcie_webu` (p6_wojna_gracza.rs:234) testuje helpery na `Map`, nie round-trip sejwu przez `save_game_text` / wczytanie.

K5 NIE ROZSTRZYGNIETE (wada).
- Para juz w wojnie: port nie ma straznika, wiec przechodzi przez (a) ponownie (kara i `wojnaOdTury` jak w webie). Web: `withPlayerWarConsent` (main.ts:13266-13270) omija `playerDeclareWarOnOwner`, gdy para jest juz w wojnie, ale `main.ts:20502` (odrzucona groźba wojny, gdy proposer to ME) wola je bez tego warunku. Web wiec moze wywolac te sciezke w stanie wojny (PLAUSIBLE, nie sprawdzone dla wszystkich stanow). Brak decyzji, brak testu.
- Przypadki odrzucone jawnie (declarer != ME, nieznany wlasciciel, cel = fotel gracza): zgodne z dispatchem, testy zielone.

K6 NIE SPELNIONE (wada).
- Brak jakiegokolwiek testu ataku lub szturmu po wypowiedzeniu i brak testu zapisu/odczytu w trakcie wojny. Zadnych z 7 testow `p6_wojna_gracza` nie dotyczy K6.
- Hipoteza: bramka szturmu `siege_battle_apply.rs` (~l.996) czyta `war.diplomacy.relation(...).status == War`. Zgodne z kodem, ale niezmierzone.

K7 SPELNIONE.
- `tsc --noEmit` EXIT 0; `node --test` 193/193. Typy `BridgeRefusal` i pole `refusal?` zgodne z odpowiedzia mostu.

K8 NIE SPELNIONE (wada).
- `p6_cred_hak_bridge.rs` (zmiana `civ_engine_adapter_odrzuca_declare_war_bez_kontaktu_z_kodem`): dopuszczalne, przypinal odmowe declare_war.
- `p6_wire_war_pipeline.rs:304-316` (test `from_playable_reads_contacts_from_the_raw_war_key`): przypinal plaska tablice kontaktow, a zmiana wymusza format webu. Litera K8 dopuszcza zmiane tylko przy pinie odmowy albo braku kontaktow. Uzasadnienie z webu istnieje (zapis `[[humanId, [ownerIds]]]`, main.ts:10024 / 37311), ale to decyzja Final Control. Zalecenie: nie przepisywac istniejacego pinu; dodac osobny test formatu webu albo jawnie uzasadnic wyjatek.
- Pomiar wplywu kontaktow na tury AI: NIE WYKONANO. Zmiana jest realna: przed commitem plaska tablica nie miala producenta, wiec kontakty w turze AI byly zawsze puste (turn_war_pipeline.rs:231-237 czyta teraz sejw webu). Kryterium wymaga zmierzyc i opisac zmiane wynikow tury AI.

## USTALENIA

1. [BLOKUJE, K1] p6_wojna_gracza.rs:187 - brak testu przez most. Oczekiwane: test `CivEngineAdapter::execute(EngineCommand::DeclareWar{declarer, target})` na produkcyjnej sciezce (`PlayableGame::new` + `found_first_city(None)`) z asercja relacji War; test ma sprawdzac tez, ze kontakt powstaje w prawdziwym ruchu/turze, albo wyjatek z decyzja w raporcie zamiast recznego wstawienia jednostki (`with_visible_ai_unit`, p6_wojna_gracza.rs:50).
2. [BLOKUJE, K2] playable.rs:2780-2781 - brak `pruneTributeNegotiationsBetween` (web main.ts:24481) i `pruneInvalidNegotiations` (web main.ts:20315) mimo miejsca w stanie `negotiationTable` (war_turn_state.rs:100). Oczekiwane: implementacja obu na `war.opaque["negotiationTable"]` z testami (wpisy trybut_* miedzy para usuniete; pozostale wpisy walidowane jak w webie).
3. [BLOKUJE, K2] p6_wojna_gracza.rs ok. l.203-220 - brak osobnych asercji per krok (N2/kara, odwet, zerwanie rozejmu, zerwanie umow `zlamana_obietnica_ai`, obowiazki sojusznikow, kolejnosc (b') przed (c), flaga agresora i casus belli, licznik "bez wojny" obu stron). Oczekiwane: osobny test na krok, z linia webu w komentarzu. Asercja w l.~209-212 ma alternatywe `||`, ktora czyni pierwszy warunek zbednym; poprawic.
4. [UWAGA, naruszenie reguly dispatchu] playable.rs:2782-2880 - `declare_war_steps` reimplementuje kroki (a)-(d) zamiast wolac `diplomacy_player_war.rs:311 declare_war_by_player` (modul deklaruje go jako jedyna produkcyjna sciezke, l.31-32) oraz `break_treaties_on_war_by_player`, `apply_war_declaration_relation`, `register_player_war_declaration`. Dispatch: "Uzywaj gotowych funkcji, nie pisz drugich". Oczekiwane: rozbic `declare_war_by_player` tak, by miedzy (b) a (c) wstawic (b') (osobna funkcja albo callback), i wolac go z `declare_war_steps`; usunac kopie. Zachowanie jest obecnie rownowazne (zweryfikowane czytaniem), wiec nie blokuje samo w sobie.
5. [BLOKUJE, K4] bridge.rs:2080, bridge.rs:2100, playable.rs:2767 - kontakty odswiezane tylko przy renderze i declare_war. Oczekiwane: odswiezenie w punktach webu `refreshFog` (main.ts:13475-13479): ruch, koniec tury, wczytanie; test kontaktu powstalego w turze.
6. [BLOKUJE, K4] player_war_session.rs:137 (`let excluded = HUMAN_PLAYER_ID`) i player_war_session.rs:154-158 (`refresh_discovered` tylko dla `fog.active_seat`) - brak per-fotel i wykluczenie stalego fotela. Oczekiwane: kontakty per kazdy ludzki fotel, wykluczenie aktywnego fotela. Brak filtra wyeliminowanych: web main.ts:22530. Oczekiwane: zbior wyeliminowanych w sejwie/stanie albo jawna decyzja o zakresie (hot-seat, D6-33). Poprawic blednie opisany punkt raportu "wyeliminowani nie istnieja w PlayableState".
7. [BLOKUJE, K4] p6_wojna_gracza.rs:234 - brak testu round-trip sejwu z kontaktami przez `save_game_text` / wczytanie. Oczekiwane: taki test.
8. [BLOKUJE, K5] diplomacy_player_war.rs (brak straznika "juz w wojnie") - nierozstrzygniete. Oczekiwane: decyzja w raporcie, zgodna z web (main.ts:20502 moze wywolac w stanie wojny) z testem tego przypadku, albo odrzucenie z uzasadnieniem.
9. [BLOKUJE, K6] brak testu. Oczekiwane: (a) po `declare_war` atak lub `StartSiegeStorm` na miasto wlasciciela przechodzi (bramka `siege_battle_apply.rs:~996` czyta relacje War); (b) zapis i wczytanie w trakcie wojny daje identyczne kolejne 5 tur.
10. [BLOKUJE wg litery K8] p6_wire_war_pipeline.rs:304-316 - zmiana pinu formatu kontaktow. Oczekiwane: decyzja Final Control; rekomendacja: nie zmieniac istniejacego testu, dodac osobny test formatu webu, albo jawnie uzasadnic wyjatek z web.
11. [BLOKUJE, K8] brak pomiaru wplywu kontaktow na tury AI (`WarTurnInputs::from_playable`, turn_war_pipeline.rs:231-237). Oczekiwane: test lub pomiar przed/po z opisem roznic w turze AI.
12. [PRE-EXISTING, nie blokuje temat] bridge_contract.rs:1574-1626 - `tauri_shell_wires_the_same_command_and_event_contract` czerwony. Wejscia (lib.rs, bridge_contract.rs) identyczne z baza. Oczekiwane: Operator potwierdza wynik na bazie 30b9e64df i opisuje to w raporcie (nie zglaszac jako wada tematu).
13. [NIT] turn_war_pipeline.rs:234 - `read_discovered(...).unwrap_or_default()` polyka zly ksztalt sejwu. Sprzeczne z dokumentacja player_war_session.rs:63 ("Zly ksztalt = blad (bez cichego zera)"). Oczekiwane: propagowac blad albo poprawic dokumentacje.
14. [NIT / DECYZJA] bridge.rs:2077-2105 - `render_layers` i `render_frame` maja teraz skutek uboczny (mutacja stanu) i koszt per klatka (`ruch_mapa_from_state` + `current_visible`). Oczekiwane: decyzja, czy zakaz "render" z dispatchu obejmuje to; jesli nie, udokumentowac. Rozwazyc odswiezanie w jednym jawnym punkcie zamiast w renderze.
15. [NIT] p6_wojna_gracza.rs ok. l.203-213 - alternatywa `||` w asercji przewinienia (patrz pkt 3).

## BLOKADY
- K1 (brak testu przez most, brak kontaktu z gry), K2 (brak prune i asercji per krok), K4 (odswiezanie, per fotel, wyeliminowani, sejw), K5 (decyzja), K6 (brak testu), K8 (pin formatu, brak pomiaru tury AI) - wady w zakresie tematu.
- Operator nie uruchamial pelnego zestawu bramek na swiezym worktree; raport Operatora dla clippy, cargo check client/src-tauri i pelnego cargo test pozostaje niepotwierdzony przez Evaluatora.

## POTWIERDZONE
- Allowlista: 17/17 plikow w dozwolonych sciezkach. `gra/` nietkniete.
- Kolejnosc krokow (a)-(d) z (b') zgodna z webem (bez prune).
- Odmowy przed zmiana stanu; kody maszynowe addytywne; JSON bez zmian dla innych bledow.
- DeclareWar nie zmienia zaufania (web `wojna_wypowiedziana` ustawia tylko status; port `diplomacy.rs:633` tak samo).
- Testy wymienione w sekcji TESTY sa zielone (poza pre-existing z pkt 12).

## RUNDY
1/5. Limit 5 rund nie osiagniety.

## NASTEPNY KROK
Operator, runda 2/5, ten sam TEMAT i gałąź claude-wip/d6-wojna-gracza: usunac blokady pkt 1-11 (decyzje K5 i pin z pkt 10 przekazac Final Control). Potem Evaluator r2 i Final Control. Bez merge, PR, push i deployu.

DEPLOY/PUSH: NIE WYKONANO
