STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-BADANIA-GRACZA-20261224 (pozycja 75 D6), runda 1/5
GOAL: Gracz-czlowiek przez komendy silnika wybiera cel badan i uklada plan; koniec tury prowadzi jego badania jak web (pin 07d2fbd72): zbadana technologia trafia do stanu, odblokowuje budynki i ulepszenia i przetrwa zapis i odczyt.
ZMIANY/COMMIT: commit 25ffcdda3 w worktree /tmp/claude-0/s/681008379446/scratchpad/d6-badania (galaz claude-wip/d6-badania-gracza, baza f27e30ae6). Allowlista: rust-port/engine/src/bridge.rs; rust-port/engine/src/domain/player_research.rs (nowy, zarejestrowany w mod.rs); domain/playable.rs; domain/ai_turn_research.rs (tylko zmiana nazwy wspolnego zrodla dochodu na city_economy_science); rust-port/engine/tests/p6_badania_gracza.rs (nowy); tests/bridge_contract.rs (4 nowe komendy na koncu listy); tests/p6_unit_replace_l3_state.rs (tylko test zapisu sprzed etapu 2: oczekiwany wpis badan po turze sprawdzany osobno, stary zapis bez zmian); tests/suites/** i blok w Cargo.toml wylacznie generatorem. Poza allowlista: nic; gra/ nietkniete; player.rs nietkniety (istniejace funkcje badan uzyte bez zmian).
TESTY:
- PRZED: pelny pomiar przed zmiana NIE WYKONANO (nie zrobiono czystej bazy: kompilacja bazowa wystartowala przed pierwsza edycja i zostala przerwana przez zmiany; nie uruchomiono testow na e3c910921). Brak pomiaru bazowego jest jawna luka tej rundy.
- Lib: `cargo +1.100.1 check --locked --lib --tests` bez bledow i ostrzezen.
- Nowe testy: `suite_g04` / tests/p6_badania_gracza.rs: 13/13 PASS (widok nowej gry, ustaw cel, dodaj do planu (pierwszy staje sie celem), odmowy bez zmiany stanu (nieznana, duplikat, nieobecna w planie), niedostepny cel, pelny plan (PlanFull), zmiana kolejnosci i zly indeks, tura z dokladnym kosztem i przejsciem do nastepnej pozycji planu (advance_turn, pula wstawiona scenariuszem i opisana w tescie), tura bez nauki (brak zakonczen, cel zachowany, turns_left None), start epoki braz (zbadane Kamien, odmowa celu zbadanego), start domyslny (brak zbadanych), zapis (pula, badana, kolejka zachowane, jawny cel nie), swiezy zapis bez klucza badan).
- Pelny `cargo +1.100.1 test --locked --no-fail-fast` (engine, 53 binarki): 5741 PASS, 1 FAIL: p6_unit_replace_l3_state::zapis_sprzed_etapu_2_jest_wyjsciem_generatora_startu (generowany stan po turze ma wpis humanResearchByOwner, ktorego stary fixture nie ma). Naprawa w tym samym commicie: fixture (stary zapis) bez zmian; test porownuje stan po usunieciu wpisu badan, a wpis sprawdza osobno (`{"1":{"current":"Obr\u00f3bka drewna"}}`, web researchStep ustawia badana co ture). Po naprawie: suite_g11 filtr zapis_sprzed: 2 PASS.
- bridge_contract: 66 PASS (w pelnym biegu), kontrakt 38 rodzajow komend.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: czysto (CLIPPY_EXIT=0), dwa biegi: przed i po zmianie samych komentarzy w bridge.rs i player_research.rs.
- rustfmt --check na zmienionych plikach: czysto.
- `python3 tests/suites/generate.py --check`: OK; `tests/suites/test_generate.py`: 7 testow OK.
- `git diff --check f27e30ae6 HEAD`: czysto.
- Gate i18n (`node tools/i18n/check-new-code-en.mjs --base f27e30ae6 --head HEAD`): 0 blokad, 22 ostrzezen nieblokujacych (slowo GRACZ w identyfikatorze R-CLAUDE-D6-BADANIA-GRACZA i nazwa modulu p6_badania_gracza). Dane gry (etykiety epok Kamien/Braz) oznaczone `i18n-allow`.
- Klient: `cargo +1.100.1 test --locked --no-fail-fast` w rust-port/client: EXIT 0, 293 PASS, 0 FAILED. `cargo +1.88.0 check --locked --lib` w engine: EXIT 0.
- bramki-przed-push.mjs: NIE URUCHOMIONO (pelny zestaw bramek; zostawiono na nastepna runde z czystym CPU). `cargo +1.97.0 check`: NIE WYKONANO (czas, wspolny dysk i CPU).
BLOKADY: Status BLOCK, bo kryteria K3, czesc K2, K5, K6, K7, K8 nie sa spelnione w calosci (ponizej). Nie jest to FAIL bledow w zaimplementowanej czesci: testy zielone, brak regresji w pelnym biegu.
- K1 (tabela webu) SPELNIONA: naglowek rust-port/engine/src/domain/player_research.rs (cztery akcje, start gry, koniec tury, zapis, odczyt; web linie z pinu 07d2fbd72).
- K2 CZESCIOWO: komendy dzialaja na zwyklej nowej grze (PlayableGame::new, found_first_city(None)); kontrakt mostu zielony z 4 nowymi komendami na koncu. BRAK komendy odczytu stanu w mostcie: widok `human_research_view` jest tylko domenowy (playable.rs, player_research.rs `view`).
- K3 NIESPELNIONA: brak generatora .mjs uruchamiajacego kod pinu i brak wektorow tests/p6_badania_gracza_vectors/. Test p6_badania_gracza.rs jest pisany recznie z oczekiwaniami z regul weba, nie z generatora.
- K4 SPELNIONA testami (odmowy: nieznana, zbadana, niedostepna, duplikat, pelny plan, zly indeks, brak w planie; stan bez zmian; klient podaje tylko id).
- K5 CZESCIOWO: tura z dokladnym kosztem i przejsciem planu SPELNIONA (pula wstawiona scenariuszem, opisana). BRAK testu: po turze komenda budynku i ulepszenia, ktore wczesniej byly odmawiane.
- K6 CZESCIOWO: zapis/odczyt pola (pula, badana, kolejka, brak jawnego celu) SPELNIONY; BRAK testu, ze dalsza tura po odczycie daje identyczny stan.
- K7 CZESCIOWO: cofniecie zbioru zbadanych w advance_turn (migawka researched_before, sciezka niekompletnej kolejki faz i blad kroku) jest w kodzie; BRAK testu. Badania AI bez zmian: testy p6_tura_ai_* zielone.
- K8 CZESCIOWO: ensure_no_siege_battle w czterech komendach badan; BRAK testu odmowy w bitwie oblezniczej.
- K9 (luki wobec webu, z plikiem i linia):
  1. D6-36 AWANS-EPOKI: run_turn_step (player_research.rs) zwraca zakonczenia z awans_epoki, ale nie zapisuje era ani pieniadzMnoznik (web playerState.ts:431-446; main.ts:39016 reconcilePlayerEraFromResearch; toasty main.ts:39019-39030).
  2. D6-17 PRODUKCJA-PARYTET: przychod nauki z miast = 0 we wspolnym zrodle city_economy_science (ai_turn_research.rs:414). W zwyklej grze pula czlowieka nie rosnie, wiec badania gracza ruszą dopiero po D6-17. Tury do konca przy dochodzie 0 = None, jak web.
  3. D6-50 WPISY-KRONIKI: zakonczenia badan nie sa logowane ani pokazywane (web main.ts:39019-39030, komunikaty „Zbadano”).
  4. D3 (ekrany, DTO): brak komendy odczytu stanu badan w mostcie i brak UI planu (web main.ts:8578-8660, buildResearchPlanSnapshot).
  5. Wielu fotelow ludzkich: Rust modeluje tylko HUMAN_OWNER_ID=1 (turn_war_inputs.rs:82); web liczy wszystkie fotele (main.ts:38896-38898). Badania gracza dotycza tylko wlasciciela 1.
  6. Kolejnosc w turze: krok badan czlowieka uruchamiany jest na poczatku fazy AI (playable.rs, advance_turn, galaz TurnPhase::Ai), przed wyborem badan AI; web robi to po wyborze badan AI i przed decyzjami AI (main.ts ~38990 i ~39013). Dane obu stron sa rozlaczne (osobni wlasciciele, pule, zbiory), wiec wynik jest ten sam; luka jawna.
  7. Zapis: web nie zapisuje jawnego celu playerResearchTargetId (main.ts:37214-37228) i po odczycie celu nie ma (main.ts:46412-46421); port robi to samo (pole serde skip). Odwzorowane, nie luka.
  8. Start: grantTechEpokWczesniejszych (research.ts:596) portowany dla braz i zelazo z dokladnym dopasowaniem etykiety Epoka; dla kamien pusty zbior, jak web.
  9. Badania AI: w Rust zakonczenie badan AI jest w run_owner_research (ai_turn_research.rs), poza zakresem tego tematu; bez zmian.
ODPOWIEDZI: nie dotyczy (tryb Operatora).
RUNDY: 1/5
NASTEPNY KROK: Runda 2 Operatora na tym samym ID i galezi: (a) wektory K3 z generatora .mjs uruchamiajacego kod pinu 07d2fbd72 (playerState.ts, research.ts i zaleznosci, typy zdejmowane jak w p4_1i3_actions_gen.mjs), testy wektorowe w tests/p6_badania_gracza_vectors/; (b) test K5 z budynkiem/ulepszeniem odmawianym przed tura i dozwolonym po turze; (c) test K6 dalszej tury po odczycie; (d) test K7 (niekompletna kolejka faz cofa zbior) i K8 (bitwa oblezeniowa); (e) komenda odczytu stanu badan w bridge.rs (kontrakt +1); (f) czysty pomiar PRZED na e3c910921; (g) bramki-przed-push --base f27e30ae6; (h) kompilacja 1.97.0 (1.88.0 i testy klienta juz zielone). Po rundzie 2 raport Evaluatora i Final Control.
DEPLOY/PUSH: NIE WYKONANO
