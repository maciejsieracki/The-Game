# R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224: raport Operatora, runda 2/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224 (pozycja 52 D6)
GOAL: komenda `declare_war` gracza zmienia stan sesji jak web `playerDeclareWarOnOwner` (pin 07d2fbd72, `gra/src/main.ts:13152-13186`), z tymi samymi odmowami i kolejnoscia krokow; kontakty jak web `computeDiplomaticContacts` / `updateDiplomaticDiscovery` (dwa zbiory per fotel).

## ZMIANY/COMMIT

Galaz `claude-wip/d6-wojna-gracza`, worktree `/tmp/claude-0/s/681008379446/scratchpad/d6-wgracza`. Sekwencja tej rundy:
1. Dolaczono swiezy wip `9748e0722` (merge `caf4a2345`, bez przepisywania historii). Konflikty w `rust-port/engine/tests/suites/README.md`, `g11.rs`, `g12.rs` rozstrzygniete przez `python3 tests/suites/generate.py` (nie recznie); `--check` zgodny.
2. Commit operatora rundy 2 na tej galezi (SHA w polu `commit` wyniku).
Nie pushowano, nie mergowano, nie tworzono PR, nie usunieto worktree. `gra/` nietkniete.

Zmienione pliki (wszystkie w allowliscie; `cargo fmt --check` zielony):
- `rust-port/engine/src/domain/player_war_session.rs`: numeracja kontaktow w sejwie w ksztalcie webu (przeliczanie tylko tu, przez `web_owner_id` / `rust_owner_id`); drugi zbior `diplomaticContactEstablished` (`KEY_CONTACT_ESTABLISHED`, `read_established`, `merge_established`); `refresh_discovered(state, fog, tracked)` (tracked = formalny kontakt przy nowym odkryciu, web `checkNewDiplomaticContacts`); `forget_discovered_owner` usuwa wlasciciela z OBU zbiorow wszystkich foteli (web `eliminateOwner`, main.ts:35396-35397); `migrate_contacts_on_load` (web main.ts:46820-46867, plaski ksztalt = fotel glowny web 0).
- `rust-port/engine/src/domain/playable.rs`: `init_diplomatic_discovery` (odswiezenie nie sledzone) w `PlayableGame::new_with_entropy` (web nowa gra: refreshFog, potem migawka, main.ts:11008-11009) i w `from_save_snapshot` (web wczytanie: main.ts:46152-46153; migracja main.ts:46820-46867 przed stanem); `refresh_discovered(..., true)` po zdobyciu miasta; `refresh_diplomatic_discovery` (ruch, koniec tury, declare_war) jako sledzone.
- `rust-port/engine/src/domain/ai_turn_core/overlays.rs`: `human_contact_allows` (web `tradeContactBetween`, main.ts:10049) czyta formalny zbior; brak wpisu = brak kontaktu (dawne zakladanie kontaktu usuniete). Dodany modul testow jednostkowych.
- `rust-port/engine/tests/p6_wojna_gracza.rs`: poprawione dwa czerwone testy z r1 (patrz nizej); przypiecie zapisu w numeracji webowej `[[0,[1,2,3]]]`; test `zly_ksztalt` na prawdziwie zlym ksztalcie; `stary_sejw_bez_odkrytych_odtwarza_z_formalnych` (wczesniej `..._jest_pusty`, przepisany wg web); eliminacja sprawdza tez formalny zbior; nowe testy: `formalny_kontakt_powstaje_przy_odkryciu_w_turze`, `odkrycie_przed_migawka_nie_daje_formalnego_kontaktu`, `plaski_zapis_kontaktow_to_fotel_glowny_i_migracja_jak_web`, `odwet_pomija_kare_n2_i_nie_nadpisuje_przewinienia`, `nap_bez_odwetu_karze_wartoscia_n2_nap`, `wypowiedzenie_zrywa_umowy_pary_i_stawia_wojne`.
- `rust-port/engine/tests/p6_wire_war_pipeline.rs` (pin formatu kontaktow, wyjatek C z FC): wejscie w numeracji webowej.
- `rust-port/engine/tests/r3d_ruch_sciezka_kontrakt.rs` (przypiety kontakt po ruchu): numeracja webowa.
- `rust-port/engine/tests/p6_tura_ai_db2.rs`, `p6_tura_ai_db3.rs` (harnessy parzystosci tury AI): dla wektorow bez `contacts` jawny zapis kontaktu z kazdym AI w numeracji webowej. To jest dokladnie stare zalozenie harnessu (kontakt domyslny); wyniki parzystosci bez zmian. Produkcja nie zaklada juz kontaktu.
- `dyspozycje/autobot/runs/R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224/14-operator-r2.md` (ten raport).

Uwaga o historii galezi: w trakcie rundy na galezi pojawil sie commit orkiestratora `36d9df481` (dopisek do `00-dispatch.md`: zakaz `pkill`/`kill` po nazwie). Nie zmienia kodu. Moja praca lezy na nim.

## TESTY

Pomiar na finalnym kodzie (przed commitem raportu; commit raportu nie zmienia kodu):
- `cargo fmt --check` (engine): exit 0.
- `cargo test --locked --no-fail-fast` (caly engine, 52 binarki): **5671 passed, 1 failed, 8 ignored**. Jedyna porazka: `p4_save_load_bridge::stan_wojny_jest_w_state_war_snapshotu_a_nie_w_ciele` (opis w BLOKADY, pkt 1). EXIT=101.
- `suite_g12` / `p6_wojna_gracza`: 68 ok, 0 failed. Dwa czerwone testy z r1 (`casus_belli_daje_przyczyne_w_fladze_agresora`, `zerwanie_rozejmu_karze_nap_i_zaznacza_przyczyne`) sa zielone.
- `cargo clippy --locked --all-targets -- -D warnings` (engine): exit 0.
- `cargo check --locked` (rust-port/client): exit 0. `cargo check --locked --lib` (src-tauri): exit 0.
- `src-tauri/frontend-v2`: `tsc --noEmit` exit 0; `npm run test:i18n` exit 0; `npm run check` **exit 1**: `verify-repin-ui2-copies` zglasza `niezgodnych=1` i brak obiektu git pinu `9b019a7d8` (kblocks). Frontend nie zmieniony w tej rundzie; nie ustalono, czy wynik jest wczesniejszy od rundy 2 (nie porownywano z baza). Do zgloszenia, nie naprawiano.
- `git diff --check`: OK.
- `node tools/bramki-przed-push.mjs` (szybkie): exit 0; ZIELONE: git-diff-check, i18n-kod-en, bridge-contract-engine, frontend-v2-typecheck, engine-inputs-clippy. NIE URUCHOMIONO (dlugie / tylko CI): bridge-contract-cjs, client-clippy, src-tauri-clippy, frontend-v2, rust-engine (Windows). Silnik-testy i engine-clippy uruchomione recznie (wyzej).
- MSRV 1.88.0 i 1.100.1 (CI): NIE uruchomiono. Domyslny toolchain: stable 1.97.0.

Diagnoza dwoch czerwonych testow z r1 (ustalona z kodu webu, nie oslabiona):
- Web NIE zapisuje nazwy przyczyny wypowiedzenia. `aggressorFlagUntilByOwner` to wylacznie `ownerId -> tura konca` (`gra/src/game/diplomacy.ts:1912-1922`), ustawiana tylko dla `bez_powodu` (`czyDajeFlageAgresora`, diplomacy.ts:1882). Zerwanie rozejmu = `bez_powodu` = wpis flagi gracza z `turn + trwaTur`. Asercja `contains("bez_powodu")` byla bledna wobec webu. Nowa asercja: wartosc == `turn + trwaTur` (z `aggressor_params()`).
- Casus belli nie daje flagi (diplomacy.ts:1882). Asercja `contains("casus_belli")` byla bledna. Nowa asercja: casus belli aktywne PRZED wypowiedzeniem i brak wpisu flagi gracza PO nim. Port zachowuje sie poprawnie.

## BLOKADY

1. **Jedna czerwona bramka: p4 (poza allowlista).** `p4_save_load_bridge::stan_wojny_jest_w_state_war_snapshotu_a_nie_w_ciele` (`tests/p4_save_load_bridge.rs:724`). Po wczytaniu `war.opaque` ma `diplomaticallyDiscoveredOwners = [[0,[100]]]` (widoczny AI dopisany przez odswiezenie), a w zapisanym stanie pola nie bylo. Web zmienia zbior dokladnie tak samo: wczytanie wykonuje `refreshFog()` (main.ts:46152-46153), a `updateDiplomaticDiscovery` (main.ts:22528-22533) dopisuje widocznych wlascicieli. Zgodnie z dopiskiem B pkt 13 rozstrzygnal to web: port odswieza po wczytaniu (`playable.rs`, `from_save_snapshot` -> `init_diplomatic_discovery`). Test lezy poza allowlista tematu, wiec nie zmieniono go. **Wymagana decyzja orkiestratora:** rozszerzyc allowliste o ten test (oczekiwanie po odswiezeniu) albo zaakceptowac czerwien. Pozostale testy identyczności sejwu (`p6_sesja_ai_b::round_trip...`, `p6_szturm_odznaczenie::zapis_i_odczyt...`) przechodza.

2. **Kryteria niespelnione (praca do wykonania w kolejnej rundzie):**
   - K2: brak testu kary za zerwanie umow (`zlamana_obietnica_ai`) poza zmiana relacji; brak testu obowiazkow sojusznikow (b') w grze (jest tylko modulowy `hak_b_prim_przed_relacja_c`). Dodane: odwet (z kontrola bez odwetu) i zerwanie paktu przy wypowiedzeniu. Istniejace: `zlamanie_paktu_sojuszu_karze_wartoscia_n2_sojusz`, `wartosci_n2_jak_web_diplomacy_json`, `casus_belli`, `zerwanie_rozejmu`.
   - K4: pelna lista 69 punktow `refreshFog` z decyzja per punkt NIE sporzadzona. Sledzone: ruch, koniec tury, `declare_war`, zdobycie miasta. Nowa gra i wczytanie: nie sledzone (init). Nadal rozbieznosci: (a) `declare_war` odswieza przed sprawdzeniem kontaktu (`playable.rs`, `declare_war`), czego web nie robi; (b) render (`bridge.rs:2170`, `:2190`) odswieza kontakty (decyzja D z FC, do potwierdzenia przez orkiestratora). Zalozenie miasta poza gra testowa nie odswieza (jak r1).
   - K4/K5: test wielu foteli nie napisany (port ma jednego czlowieka); K5 (cel = gracz / barbarzynca) bez testu.
   - K8 / A4: **pomiar wplywu kontaktow na tury AI (przed/po) NIE wykonany.** Zmiana produkcyjna (brak wpisu = brak kontaktu) zmienia wyniki tury AI; parzystosc wektorow utrzymana tylko przez jawne zalozenie w harnessach db2/db3. Nie podano zmierzonej roznicy.
   - Pkt 2 FC (`is_city_state` przyblizony przez `start_plan`): nie zmieniono.
   - Mutacja producenta (A4): nie uruchomiono. Test `formalny_kontakt_powstaje_przy_odkryciu_w_turze` sprawdza zapis, ale czerwieni go mutacja nie zostala zweryfikowana.

3. **Poza allowlista / do zgloszenia (nie naprawiano):**
   - `rust-port/engine/src/domain/diplo_list_view.rs:92-100` (DTO widoku, poza allowlista): czyta `diplomaticallyDiscoveredOwners` jako plaska liste liczb (`filter_map(as_i64)`). Zapis zagniezdzony od r1 daje tam pusty zbior kontaktow: lista dyplomacji nie pokazuje kontaktow. Blad sprzed tej rundy, do osobnego tematu.
   - Numeracja kluczy: `aggressorFlagUntilByOwner`, `casusBelliUntilByPair`, `eliminatedOwners` nadal w numeracji Rust (tak jak sciezka hamulca `brake_war_effects.rs`). Web uzywa id webowych. Poza A3 (A3 dotyczy kontaktow), do decyzji.
   - `npm run check`: czerwony (pkt w sekcji TESTY), nie zwiazany z kodem silnika.

4. **Procesy.** Jeden moj bieg `cargo test` zostal przerwany w trakcie kompilacji bez wpisu EXIT (prawdopodobnie zewnetrzne zakonczenie procesow). Uruchomiono go ponownie. Nie zatrzymywano cudzych procesow. PIDy wlasnych procesow zapisane w `/tmp/claude-0/s/681008379446/scratchpad/d6-r2-logs/moje-procesy.txt`.

## RUNDY: 2/5

## NASTEPNY KROK

FC rundy 2 (Evaluator najpierw): (1) orkiestrator rozstrzyga allowliste dla testu p4 (pkt 1); (2) testy K2 brakujace (zlamana_obietnica_ai, b' w grze); (3) pomiar K8/A4 przed/po (tura AI z kontaktem i bez); (4) lista 69 punktow refreshFog z decyzja per punkt; (5) `is_city_state`; (6) test wielu foteli; (7) `diplo_list_view` jako osobny temat. Po zmianach: pelny `cargo test --locked --no-fail-fast` jeszcze raz.

DEPLOY/PUSH: NIE WYKONANO
