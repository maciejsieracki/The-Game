# 22-operator-r4 — R-CLAUDE-D6-WOJNA-HAMULEC-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WOJNA-HAMULEC-20261223
GOAL: wojna wypowiedziana z hamulca dyplomatycznego w `advance_turn` ma te same skutki w stanie sesji co web (`processDiploCrisisQueue`, pin 07d2fbd72, main.ts:11650-11727): relacja obu stron = War, skutki dla traktatow, sojuszy i metadanych pary jak w webie. Runda 4: naprawa ustalen Final Control r3 (pkt 1-4), GOAL i kryteria bez zmian.

## POPRAWKI WG FINAL CONTROL r3

1. [important] K2, karta zdarzen. `run_diplomacy_war_phase` (playable.rs) stosuje teraz skutki kazdej pary (`apply_brake_war_declaration`) i zaraz po niej karte (`record_brake_war_card`), jak web. Karta: id `war-{tura}-{declarer}-{victim}` z id webowymi (gracz = 0; Rust 1 -> web 0, AI Rust 9 -> web 8), tytul `Wojna z progu zaufania — …`, rodzaj `enemy`, bez `negative` (web nie ma tego pola), podtytul `W stanie wojny z: …` tylko przy wiecej niz jednym wrogu. Karta tylko dla par z udzialem gracza, bez barbarzyncow, deduplikacja po id (`CaptureEventStore::record_war_declaration_event`, siege_capture_events.rs, web main.ts:10753). Dowod z przebiegu: scenariusz K5 (ziarno 42, tura 40) daje karte `war-40-8-0`, tytul `Wojna z progu zaufania — owner8 wypowiedziało wojnę`. Test `hamulec_war_z_graczem_dopisuje_karte_zdarzenia_z_powodem_progu` idzie przez `advance_turn`. Mutacja: wylaczenie wywolania `record_brake_war_card` -> test CZERWONY (`left: 0`, `right: 1`); plik przywrocony, `cmp` identyczny. Naglowek `brake_war_effects.rs` (linie 39-43) zaktualizowany: karte zapisuje `playable.rs`, bo `WarTurnState` nie ma dziennika. Wyjatek w naglowku nie byl potrzebny, `PlayableSidePanelEvent` przedstawia te karte.
2. [nit] Cytat. Bramka R1/R2 web (`diploCrisisWarGateBlocked`, main.ts:11632-11641) liczy `countActiveWarsForOwnerExcludingBarbarians` (main.ts:23724-23731), a nie `countActiveWarsForOwner` (main.ts:23708-23715), ktory cytowala odpowiedz r3 w pkt 4. Merytorycznie bez zmian: Rust `turn_war_pipeline.rs:343-356` liczy relacje War z pominieciem barbarzyncow (`is_barbarian`). Poprawny cytat obowiazuje od tej rundy.
3. [nit] Asercja przyczyny. Test `rejestracja_hamulca_bez_flagi_agresora_a_bez_powodu_z_flaga` (brake_war_effects.rs, `tests`): rejestracja `Hamulec` nie daje aktywnej flagi agresora; kontrola dodatnia: ta sama rejestracja z `BezPowodu` daje flage dla tego samego wlasciciela. Przyczyna nie jest zapisywana osobno (w `opaque` sa tylko flaga i casus belli), wiec kontrola dodatnia jest wlasciwa forma.
4. [nit] K4. W dokumentacji `k4_deklaracje_hamulca_maja_relacje_war_produkcja_40_tur` (tests/p6_wojna_hamulec.rs) zapisano, ze rownosc koncowa `zapisy_wojny == relacje_war` zaklada brak pokoju w parach wojny w 40 turach (zbior zapisow nie maleje; pokoj zlamalby asercje, nie przeszedlby po cichu). Pomiar, ziarno 42, 40 tur, produkcyjna sciezka (`PlayableGame::new` + `found_first_city(None)`): `zapisy_wojny=4`, `relacje_war=4`, pary `{(1,9),(2,9),(9,16),(9,23)}`, ten sam stan co w r3.

## ZMIANA POZA LISTA FINAL CONTROL (do oceny Evaluatora)

K5 (`k5_zapis_i_odczyt_sesji_w_trakcie_wojny_z_hamulca`). Po dodaniu karty pelne porownanie `PlayableState` po odczycie nie przechodzilo: wczytana sesja miala pusty `capture_events.war_event_log`, sesja oryginalna miala karte. Przyczyna: `save_snapshot` (playable.rs, ok. linii 2746) i odczyt (ok. linii 2807) zeruja `capture_events`; to zachowanie sprzed tej rundy. W przeszukanym pinie web `warEventLog` nie pojawia sie w obiekcie zapisu (wystapienia: deklaracje, czyszczenie nowej gry, wygasanie informacyjnych logow). Dlatego K5 porownuje pelny stan BEZ dziennika kart (po obu stronach `capture_events` wyzerowane), asercja `war_event_log` pusty po odczycie, a stan wojny (`war`) i tura sa nadal porownywane bezposrednio. Zmiana zakresu porownania wymaga decyzji Evaluatora.

## ZMIANY/COMMIT

Commit w `claude-wip/d6-wojna-hamulec` (worktree `/tmp/claude-0/s/681008379446/scratchpad/d6-wojna`), baza zachowana, poprzedni commit `455a5979`. Pliki dodane konkretnie (bez `git add -A`):
- `rust-port/engine/src/domain/siege_capture_events.rs`: `WarDeclarationArgs`, `CaptureEventStore::record_war_declaration_event`.
- `rust-port/engine/src/domain/playable.rs`: petla deklaracji w `run_diplomacy_war_phase`, `record_brake_war_card`, testy `hamulec_war_z_graczem_dopisuje_karte_zdarzenia_z_powodem_progu` i `karta_wojny_pomija_pary_bez_gracza_i_deduplikuje`.
- `rust-port/engine/src/domain/brake_war_effects.rs`: naglowek (karta wojny), test `rejestracja_hamulca_bez_flagi_agresora_a_bez_powodu_z_flaga`.
- `rust-port/engine/tests/p6_wojna_hamulec.rs`: komentarz zakresu asercji K4; K5 bez dziennika kart (wyzej).
- `dyspozycje/autobot/runs/R-CLAUDE-D6-WOJNA-HAMULEC-20261223/22-operator-r4.md` (ten raport).

Nie zmieniano: `gra/`, `WERSJE.md`, `parity-v2`, `work_tax.rs`. `19-evaluator-r3.md` pozostaje niesledzony i nie jest dodawany.

## TESTY

- `cargo test --lib brake_war`: 19 passed, 0 failed (r3: 16; +3 nowe).
- `cargo test --test p6_wojna_hamulec`: 2 passed (k4, k5). Pomiar K4 jak w pkt 4.
- Mutacja K2 (wylaczenie `record_brake_war_card`): test karty CZERWONY (`left: 0`, `right: 1`), przywrocono, `cmp` identyczny.
- `cargo test --no-fail-fast` (engine, CARGO_TARGET_DIR w worktree): EXIT 0, passed 4852, failed 0, ignored 2 (r3: 4849 + 3 nowe). `edge_tax_for_work_amount_bitexact` ok.
- `cargo clippy --all-targets -- -D warnings`: exit 0.
- `rustfmt --check --edition 2021` na 4 zmienionych plikach rust: 0 roznic (rustfmt zastosowany do nowego kodu).
- `git diff --check`: czysto.
- Nie wykonane w tej rundzie: pelny przebieg bazy `20d43dc1` do porownania liczby testow (dispatch tego wymaga; r3 tez nie wykonal) oraz K1 czerwony na bazie. Te punkty pozostaja otwarte i nie sa podstawa do PASS.
- Katalog `.target` usuniety po bramkach.

## BLOKADY

1. Skrzynka wezwan gracza (`enqueueAllianceWarCall`, main.ts:23940): brak magazynu w Rust; honorujacy gracz zostaje tylko jako `pending_player` w `AllianceReport`.
2. Po zerwaniu traktatu gracza z obowiazkiem w finalizacji web wola `showHintMessage` i `syncRelationFromDeals(ME(), ally)`; Rust tego skutku nie ma (bez zmian od r3).
3. Karta nie wygasa po jednej turze. Web: `expireInformationalEventsBeforeTurn` (main.ts:13532, wywolanie main.ts:38191; `expireEventsBeforeTurn`, `gra/src/game/event-lifetime.ts:43`) usuwa wpisy `warEventLog` przed kolejna tura. Rust trzyma do 8 wpisow (`trim_war_event_log`), tak jak juz karty zdobycia miasta. Poza zakresem tego tematu, do osobnego tematu.
4. Etykiety wlascicieli w karcie to konwencja `owner{idWebu}` (D-ZMB-7, jak karty zdobycia miasta), a nie nazwy cywilizacji z webu. Sortowanie wrogow w podtytule po bajtach, web `localeCompare(..., 'pl')`; roznica tylko przy polskich znakach.
5. Zapis nie utrwala dziennika kart (zob. ZMIANA POZA LISTA). Zgodne z pinem w sensie, ze `warEventLog` nie wchodzi do zapisu.
6. `clearTruceEndOffer` tylko w meta, tempo wiarygodnosci dla par z graczem, `pruneTributeNegotiationsBetween` i `pruneInvalidNegotiations` (brak magazynu negocjacji), moc obiektywna liczona raz na poczatku fazy: bez zmian od r3.
7. Wynik K4 zalezy od ziarna 42 i planu klastra w tej wersji silnika.

RUNDY: 4/5 (bez LIMIT-5-EXCEEDED). Kolejna bramka: Evaluator r4 na commit tej rundy, potem Final Control.
NASTEPNY KROK: Evaluator r4 (ten sam ID, galaz `claude-wip/d6-wojna-hamulec`), nastepnie Final Control. Bez integracji i deployu.
DEPLOY/PUSH: NIE WYKONANO
