# R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224: raport Operatora, runda 2/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224 (pozycja 52 D6)
GOAL: komenda `declare_war` gracza zmienia stan sesji jak web `playerDeclareWarOnOwner` (pin 07d2fbd72, `gra/src/main.ts:13152-13186`), z tymi samymi odmowami i kolejnoscia krokow; kontakty jak web `computeDiplomaticContacts` / `updateDiplomaticDiscovery` (dwa zbiory per fotel).

## ZMIANY/COMMIT

Galaz `claude-wip/d6-wojna-gracza`, worktree `/tmp/claude-0/s/681008379446/scratchpad/d6-wgracza`. Sekwencja tej rundy (bez przepisywania historii, bez push):
1. Dolaczono wip `9748e0722`, potem nowszy wip `562caeb4b` (dopisek orkiestratora: merge przed koncem rundy). Konflikty w `tests/suites/README.md`, `g11.rs`, `g12.rs` rozstrzygniete przez `python3 tests/suites/generate.py` (`--check` zgodny); konflikty w importach `src/domain/mod.rs` i `src/domain/playable.rs` rozstrzygniete przez zachowanie obu stron (zduplikowany import `web_owner_id` usuniety).
2. Commity: `fed25a668` (zmiany rundy 2: kontakty, formalny kontakt, odwet, testy), merge `248fad1c1` (wip `562caeb4b`), poprawka importu po merge (commit ponizej). Orkiestrator dopisal w tym czasie commity dyspozycji `36d9df481`, `866f8ff75`, `e3e164bb3` (tylko `00-dispatch.md`, bez kodu).
Nie pushowano, nie mergowano do wip, nie tworzono PR. `gra/` nietkniete.

Zmienione pliki tej rundy (allowlista; `cargo fmt --check` zielony):
- `rust-port/engine/src/domain/player_war_session.rs`: numeracja kontaktow w sejwie w ksztalcie webu (przeliczanie tylko tu, przez `web_owner_id` / `rust_owner_id`); drugi zbior `diplomaticContactEstablished` (`KEY_CONTACT_ESTABLISHED`, `read_established`, `merge_established`); `refresh_discovered(state, fog, tracked)`; `forget_discovered_owner` usuwa wlasciciela z OBU zbiorow wszystkich foteli (web `eliminateOwner`, main.ts:35396-35397); `migrate_contacts_on_load` (web main.ts:46820-46867).
- `rust-port/engine/src/domain/playable.rs`: `init_diplomatic_discovery` (odswiezenie nie sledzone) w `PlayableGame::new_with_entropy` (web nowa gra: refreshFog, potem migawka, main.ts:11008-11009) i w `from_save_snapshot` (web wczytanie: main.ts:46152-46153, po migracji main.ts:46820-46867); odswiezenie sledzone po zdobyciu miasta; `refresh_diplomatic_discovery` (ruch, koniec tury, declare_war) sledzone.
- `rust-port/engine/src/domain/ai_turn_core/overlays.rs`: `human_contact_allows` (web `tradeContactBetween`, main.ts:10049) czyta formalny zbior; brak wpisu = brak kontaktu. Modul testow jednostkowych (`handel_z_czlowiekiem_wymaga_formalnego_kontaktu`).
- `rust-port/engine/tests/p6_wojna_gracza.rs`: poprawione dwa czerwone testy z r1 (patrz nizej); zapis kontaktow przypiety w numeracji webowej `[[0,[1,2,3]]]`; `zly_ksztalt` na prawdziwie zlym ksztalcie; `stary_sejw_bez_odkrytych_odtwarza_z_formalnych` (przepisany wg web); eliminacja sprawdza takze formalny zbior; nowe testy: `formalny_kontakt_powstaje_przy_odkryciu_w_turze`, `odkrycie_przed_migawka_nie_daje_formalnego_kontaktu`, `plaski_zapis_kontaktow_to_fotel_glowny_i_migracja_jak_web`, `odwet_pomija_kare_n2_i_nie_nadpisuje_przewinienia`, `nap_bez_odwetu_karze_wartoscia_n2_nap`, `wypowiedzenie_zrywa_umowy_pary_i_stawia_wojne`.
- `rust-port/engine/tests/p6_wire_war_pipeline.rs` (pin formatu kontaktow, wyjatek C z FC) i `rust-port/engine/tests/r3d_ruch_sciezka_kontrakt.rs` (kontakt po ruchu): numeracja webowa.
- `rust-port/engine/tests/p6_tura_ai_db2.rs`, `p6_tura_ai_db3.rs` (harnessy parzystosci tury AI): dla wektorow bez `contacts` jawny zapis kontaktu z kazdym AI w numeracji webowej (dokladnie stare zalozenie harnessu). Wyniki parzystosci bez zmian; produkcja nie zaklada juz kontaktu.
- `dyspozycje/.../14-operator-r2.md` (ten raport).

Diagnoza dwoch czerwonych testow z r1 (ustalona z kodu webu, nie oslabiona):
- Web NIE zapisuje nazwy przyczyny wypowiedzenia. `aggressorFlagUntilByOwner` to wylacznie `ownerId -> tura konca` (`gra/src/game/diplomacy.ts:1912-1922`), ustawiana tylko dla `bez_powodu` (`czyDajeFlageAgresora`, diplomacy.ts:1882). Zerwanie rozejmu = `bez_powodu` = wpis flagi gracza z `turn + trwaTur`. Nowa asercja: wartosc == `turn + trwaTur`.
- Casus belli nie daje flagi (diplomacy.ts:1882). Nowa asercja: casus belli aktywne PRZED wypowiedzeniem i brak wpisu flagi gracza PO nim. Port zachowuje sie poprawnie; poprzednie asercje byly bledne.

## TESTY

Pomiar na stanie PO merge (toolchain jawnie `cargo +1.100.1`, zgodnie z dopiskiem; wczesniejsze biegi na stable 1.97 daly 5671 zielonych, te same wnioski):
- `cargo fmt --check` (engine): exit 0.
- `cargo +1.100.1 test --locked --no-fail-fast` (caly engine, 52 binarki): **5787 passed, 1 failed, 8 ignored**. Jedyna porazka: `p4_save_load_bridge::stan_wojny_jest_w_state_war_snapshotu_a_nie_w_ciele` (opis w BLOKADY, pkt 1). EXIT=101.
- `p6_wojna_gracza` (suite_g12): 68 ok, 0 failed (w tym dwa czerwone z r1 zielone).
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` (engine): EXIT 0.
- `cargo +1.100.1 check --locked` (rust-port/client): EXIT 0. `cargo +1.100.1 check --locked --lib` (src-tauri): EXIT 0.
- `src-tauri/frontend-v2`: `tsc --noEmit` exit 0 (przed merge i w bramce po merge: zielona); `npm run test:i18n` exit 0 (przed merge); `npm run check` exit 1 (przed merge): `verify-repin-ui2-copies` `niezgodnych=1` i brak obiektu git pinu `9b019a7d8` lokalnie. Nie ustalono, czy to wczesniejszy stan (nie porownywano z baza).
- `git diff --check`: OK.
- `node tools/bramki-przed-push.mjs` (szybkie) na stanie po merge: exit 1. ZIELONE: git-diff-check, bridge-contract-engine, frontend-v2-typecheck, engine-inputs-clippy. **CZERWONA: i18n-kod-en** (pkt 2). Nie uruchomiono (dlugie/CI): bridge-contract-cjs, client-clippy, src-tauri-clippy, frontend-v2, rust-engine (Windows). Silnik-testy i engine-clippy uruchomione recznie (wyzej).
- MSRV 1.88.0: NIE uruchomiono.

## BLOKADY

1. **Czerwona bramka testowa: p4 (poza allowlista).** `p4_save_load_bridge::stan_wojny_jest_w_state_war_snapshotu_a_nie_w_ciele` (`tests/p4_save_load_bridge.rs:724`). Po wczytaniu `war.opaque` ma `diplomaticallyDiscoveredOwners = [[0,[100]]]` (widoczny AI dopisany przez odswiezenie), w zapisanym stanie pola nie bylo (fixture `siege_state` nie przeszedl odswiezenia przed zapisem). Web zmienia zbior tak samo: wczytanie wykonuje `refreshFog()` (main.ts:46152-46153), a `updateDiplomaticDiscovery` (main.ts:22528-22533) dopisuje widocznych wlascicieli. Zgodnie z dopiskiem B pkt 13 rozstrzygnal to web: port odswieza po wczytaniu. Test lezy poza allowlista tematu, wiec nie zmieniono go. **Wymagana decyzja orkiestratora:** rozszerzyc allowliste o ten test (oczekiwanie po odswiezeniu) albo zaakceptowac czerwien. Pozostale testy identycznosci sejwu (`p6_sesja_ai_b::round_trip...`, `p6_szturm_odznaczenie::zapis_i_odczyt...`) przechodza.

2. **Czerwona bramka `i18n-kod-en` (wymog dopisku, nie zrobiony).** Nowy wip `562caeb4b` wlaczyl tryb blokujacy (`--mode error` w bramce push). Linie dodane w commitach tematu (r1 i r2, pliki Rust, TS) zawieraja polskie komentarze, nazwy testow i literaly. Skaner: 99 trafien (79 ostrzezen, 20 blokujacych wg podsumowania skanera; przy odtworzeniu klasyfikacji `judgeLine` wiecej). Dotyczy 20 plikow: `tests/p6_wojna_gracza.rs` (najwiecej), `player_war_session.rs`, `negotiation_prune.rs`, `playable.rs`, `overlays.rs`, `eliminacja.rs`, `r3d_ruch_sciezka_kontrakt.rs`, `bridge.rs`, `turn_war_inputs.rs`, `turn_war_pipeline.rs`, `diplomacy_player_war.rs`, `first_city.rs`, `p6_wire_war_pipeline.rs`, `p6_cred_hak_*.rs`, `p6_tura_ai_db2/db3.rs`, `war_turn_state.rs`, `commands.ts`, `bridgeTypes.typetest.ts`. Lista linii: `/tmp/claude-0/s/681008379446/scratchpad/d6-r2-logs/hits-full.txt` i `hits.json`. **Nie przepisano w tej rundzie** (przekracza zakres i czas; zmiany tlumaczace nie zmieniaja dzialania, ale wymagaja pelnego biegu testow). Teksty gry po polsku (`negotiation_prune.rs:132-145`, literaly testow 508-509, `commands.ts`) to dane gry: wg dopisku wymagaja `i18n-allow: <powod>` w linii albo wpisu w `tools/i18n/kod-en-dopuszczenia.tsv`. Decyzja, ktore zostaja jako dane gry, nalezy do orkiestratora / FC.

3. **Kryteria niespelnione (praca do wykonania w kolejnej rundzie):**
   - K2: brak testu kary za zerwanie umow (`zlamana_obietnica_ai`) poza zmiana relacji; brak testu obowiazkow sojusznikow (b') w grze (jest tylko modulowy `hak_b_prim_przed_relacja_c`). Dodane: odwet (z kontrola bez odwetu) i zerwanie paktu przy wypowiedzeniu.
   - K4: pelna lista 69 punktow `refreshFog` z decyzja per punkt NIE sporzadzona. Sledzone: ruch, koniec tury, `declare_war`, zdobycie miasta, nowa gra (nie sledzone: init), wczytanie (init). Rozbieznosci: (a) `declare_war` odswieza przed sprawdzeniem kontaktu (`playable.rs`), czego web nie robi; (b) render (`bridge.rs:2170`, `:2190`) odswieza kontakty (decyzja D z FC, do potwierdzenia).
   - K4/K5: test wielu foteli nie napisany (port ma jednego czlowieka); K5 (cel = gracz / barbarzynca) bez testu.
   - K8 / A4: **pomiar wplywu kontaktow na tury AI (przed/po) NIE wykonany.** Zmiana produkcyjna (brak wpisu = brak kontaktu) zmienia wyniki tury AI; parzystosc wektorow utrzymana przez jawne zalozenie w harnessach db2/db3. Brak zmierzonej roznicy.
   - Pkt 2 FC (`is_city_state` przyblizony przez `start_plan`): nie zmieniono.
   - Mutacja producenta (A4): nie uruchomiono. Test `formalny_kontakt_powstaje_przy_odkryciu_w_turze` sprawdza zapis, ale czerwieni go mutacja nie zostala zweryfikowana.

4. **Poza allowlista / do zgloszenia (nie naprawiano):**
   - `rust-port/engine/src/domain/diplo_list_view.rs:92-100` (DTO widoku, poza allowlista): czyta `diplomaticallyDiscoveredOwners` jako plaska liste liczb (`filter_map(as_i64)`). Zapis zagniezdzony od r1 daje tam pusty zbior kontaktow: lista dyplomacji nie pokazuje kontaktow. Blad sprzed tej rundy, do osobnego tematu.
   - Numeracja kluczy: `aggressorFlagUntilByOwner`, `casusBelliUntilByPair`, `eliminatedOwners` nadal w numeracji Rust (jak sciezka hamulca `brake_war_effects.rs`). Web uzywa id webowych. Poza A3 (A3 dotyczy kontaktow), do decyzji.
   - `npm run check`: czerwony (pkt w sekcji TESTY).

5. **Procesy.** Jeden moj bieg `cargo test` zostal przerwany w trakcie kompilacji bez wpisu EXIT (prawdopodobnie zewnetrzne zakonczenie procesow). Uruchomiono go ponownie. Nie zatrzymywano cudzych procesow (zgodnie z dopiskiem orkiestratora). PIDy wlasnych procesow zapisane w `/tmp/claude-0/s/681008379446/scratchpad/d6-r2-logs/moje-procesy.txt`.

## RUNDY: 2/5

## NASTEPNY KROK

FC rundy 2 (Evaluator najpierw): (1) orkiestrator rozstrzyga allowliste dla testu p4 (pkt 1); (2) przepisanie na angielski linii z bramki i18n-kod-en (pkt 2), z decyzja o danych gry (`i18n-allow`); (3) testy K2 brakujace (zlamana_obietnica_ai, b' w grze); (4) pomiar K8/A4 przed/po (tura AI z kontaktem i bez); (5) lista 69 punktow refreshFog z decyzjami; (6) `is_city_state`; (7) test wielu foteli; (8) `diplo_list_view` jako osobny temat. Po zmianach: pelny `cargo +1.100.1 test --locked --no-fail-fast` jeszcze raz oraz bramki.

DEPLOY/PUSH: NIE WYKONANO
