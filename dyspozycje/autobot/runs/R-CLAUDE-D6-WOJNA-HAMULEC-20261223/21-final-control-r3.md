FINAL CONTROL r3, R-CLAUDE-D6-WOJNA-HAMULEC-20261223

STATUS: PASS-WITH-NOTES (defenseNeeded=true: wada w zakresie tematu wymaga kolejnej rundy przed integracja)
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WOJNA-HAMULEC-20261223, runda 3/5 (ocena FC)
GOAL: wojna z hamulca w advance_turn ma skutki jak web (processDiploCrisisQueue, pin 07d2fbd72): relacja War, traktaty, sojusze, metadane pary, brak flagi agresora i brak kary.

ZMIANY/COMMIT: 455a59793f8990a3d1bdaf647e3eb21b994fe2a1 (gałąź claude-wip/d6-wojna-hamulec), baza 20d43dc10c92113721cf0ddbc8bdb1a827bd5f28 (merge-base zgodny). Zakres 14 plików, +1829/-34. gra/ nietknięte (git diff --stat -- gra/ pusty). Poza domain/ i tests/p6_wojna_hamulec.rs dotknięte: tests/p6_cred_wojna.rs i tests/p6_credibility.rs (utrwalały odstępstwo P4 po hamulcu; uzasadnienie web: processDiploCrisisQueue main.ts:11650-11727 nie wywołuje chargeWarDeclarationCredibility; jedyne miejsce zerujące wiarygodnoscOstatniaWojnaTuraByOwner to funkcja charge, main.ts:12176-12224) oraz dyspozycje/runs. FC nie zmieniło kodu; mutacje kontrolne cofnięto (git status czysty); worktree FC i bazowy oraz katalog target usunięto.

TESTY (na 455a5979, chyba że zaznaczono):
- cargo test --test p6_wojna_hamulec: 2 passed, EXIT 0. POMIAR K4: zapisy_wojny=4, relacje_war=4, pary {(1,9),(2,9),(9,16),(9,23)}.
- cargo test --no-fail-fast: 4849 passed, 0 failed, EXIT 0.
- baza 20d43dc1 z tym samym plikiem p6_wojna_hamulec: 2 failed, EXIT 101 (k4: zapisy=0, relacje=0; k5: brak wojny przed zapisem).
- baza 20d43dc1, pełny cargo test --no-fail-fast: 4831 passed, 2 failed (wyłącznie k4 i k5 skopiowane do bazy), EXIT 101. Istniejące testy bazy przechodzą; edge_tax_for_work_amount_bitexact przechodzi na bazie i na głowie (dispatch zakładał znany czerwony stan; nie odtworzony).
- cargo clippy --all-targets -- -D warnings: EXIT 0.
- cargo fmt --check: EXIT 0.
- git diff --check 20d43dc1 HEAD: EXIT 0.
- Mutacje kontrolne na 455a5979 (każda cofnięta):
  m1 (przywrócony wczesny return dla pending_player): lib 3 czerwone, w tym playable::brake_war_advance_tests::gracz_sojusznik_nie_gubi_odmowy_ai_sojusznika_przez_advance_turn; p6 zielony.
  m2 (pominięty DeclareWar dla pary (1,9)/(9,1)): K4 czerwony, zapisy_wojny=4, relacje_war=3, "kazdy zapis wojny ma relacje War ... brak: [(41, (1, 9))]".
  m3 (kara N2 za zerwanie NAP w apply_brake_war_declaration): lib czerwone hamulec_war_sets_pair_meta_and_breaks_treaty_without_aggressor_flag i wojna_z_hamulca_nie_zmienia_rejestru_wiarygodnosci.
- Diagnostyka (eprintln, cofnięta): w pomiarze K4 dokładnie 4 deklaracje hamulca w turze 40 (9->1, 2->9, 9->16, 9->23) i 0 dołączeń sojuszników. Zatem 4 zapisy wojnaOdTury = 4 deklaracje hamulca.

BLOKADY:
- F1 (ustalenie 1): K2 niespełnione w części, której wymagał dispatch r2. Blokuje integrację.
- Poza zakresem FC: treść raportów rund 2 i 3 (katalog runs nie był czytany). Tezy opisowe w odpowiedziach (m.in. zarzut 4, "opisane w raporcie") nie zostały zweryfikowane.
- Wezwanie sojusznika-człowieka, magazyn negocjacji, pruneTributeNegotiationsBetween, pruneInvalidNegotiations, tempo wiarygodnosci dla par z graczem, syncRelationFromDeals: opisane w nagłówku brake_war_effects.rs z linią web i bez magazynu w Rust. Przyjęte jako opisane, nie blokuje.

TABELA KRYTERIÓW (K1 i dopiski rund 2-3):
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
| K1: nowy test w p6_wojna_hamulec.rs; relacja obu stron = War po wojnie z hamulca w advance_turn; czerwony na bazie | 455a5979: cargo test --test p6_wojna_hamulec -> 2 passed (k4: zapisy=relacje=4, bez_relacji_war pusty). Baza 20d43dc1 z tym samym plikiem -> 2 failed (k4: zapisy=0, relacje=0; k5: asercja przed zapisem) | spełnione. Uwaga: czerwień na bazie oznacza brak deklaracji, nie tylko brak relacji |
| K2: osobne asercje dla każdego skutku web z polem w Rust; skutki bez odpowiednika wypisane z linią web | Asercje zielone: wojnaOdTury i n1 (hamulec_war_sets_pair_meta...); bezKary przy zerwaniu NAP (ten sam test, m3 czerwony); relacja War (hamulec_war_sets_relation_war_and_at_war_through_advance_turn); licznik kryzysu skasowany (counters.is_empty); sojusze (sojusznik_ai_dolacza..., sojusznik_ai_odmawia..., gracz_sojusznik_nie_gubi..., sojusznik_z_inna_wojna_nie_dolacza_r2). Brak asercji przyczyny 'hamulec' (nit 3). Brak wpisu recordWarDeclarationEvent (F1) | NIESPEŁNIONE w części: recordWarDeclarationEvent (web main.ts:11716 i :10753). PlayableState ma dziennik (playable.rs:809; city_capture_apply.rs:2412-2414), dispatch r2 nakazywał dopisać wpis w playable.rs. git grep "progu zaufania" na 455a5979 pusty |
| K3: gracz nie wypowiada automatycznie; blokada pokoju; bramka R1/R2; para już w wojnie; każda z asercją | Zielone w pełnym przebiegu lib (257 passed): gracz_silniejszy_nigdy_nie_wypowiada_automatycznie, blokada_pokoju_nie_pozwala_na_wojne_z_hamulca, bramka_r1_blokuje_wojne_przed_tura_40, bramka_r2_blokuje_wojne_z_hamulca_przy_wielu_wojnach_napastnika (+ kontrola), at_war_pair_is_not_declared_again_and_peace_clears_at_war | spełnione. Parytet: owner_ids dodaje gracza (turn_war_pipeline.rs ok. 266-271) zgodnie z web allPowerOwnerIds |
| K4: pomiar przed/po, nowa gra, ziarno 42, 40 tur; deklaracje hamulca i relacje War; dwa przebiegi identyczne | 455a5979: POMIAR zapisy=4, relacje=4; assert_eq(first, second) zielony; diagnostyka 4 deklaracje, 0 dołączeń. Baza: zapisy=0, relacje=0. m2 czerwony | spełnione |
| K5: zapis i odczyt w trakcie wojny; kolejne tury identyczne jak bez zapisu | 455a5979: k5 zielony (pełny restored.state()==game.state() przez 5 tur). Baza: czerwony | spełnione |
| K6: jeden stan wojny, bez rozjazdu relacji i at_war, także po pokoju | at_war_pair_is_not_declared_again_and_peace_clears_at_war zielony: po pokoju para zdjęta z at_war. sync_brake_at_war_from_relations (brake_war_effects.rs:565-573) wołany na początku fazy (playable.rs:2456) | spełnione |
| Bramki: pełny test, clippy -D warnings, fmt --check, git diff --check, gra/ nietknięte | Jw.: 4849 passed/0 failed; clippy EXIT 0; fmt EXIT 0; diff --check EXIT 0; git diff -- gra/ pusty | spełnione |

ZARZUTY (rozstrzygnięcie):
1. NAPRAW. Przyjęte i naprawione: honor liczony przed gałęzią gracza w apply_alliance_obligations_on_war; finalize_refusals wołane zawsze (brake_war_effects.rs:517, bez guarda); pole AllianceReport::refused; nagłówek poprawiony; test przez advance_turn zielony; m1 czerwony. ODDANE podpunkty zweryfikowane słusznie: (a) web alliance-war-obligation.ts:40 `if (inp.allyId === 0) return true;` — web też tworzy wezwanie gracza (pendingPlayer, enqueueAllianceWarCall); (b) processPlayerQueue(0) wola finalizację synchronicznie w tym samym wywołaniu; (c) treatiesBrokenByRefusal (diplomacy-treaties.ts:358-372) nie wyklucza gracza, więc parytet zachowany i ujawniony w nagłówku.
2. NAPRAW. K4 czyta wojnaOdTury z diplomacyPairMeta (zapisywane w set_war_start_meta, brake_war_effects.rs:141-151), niezależnie od at_war. m2 czerwony z komunikatem o parze (1,9). Odpowiedź z liczbami (zapisy=4, relacje=3 przy mutacji; 4=4 po poprawce) zgodna z pomiarem.
3. NAPRAW. Asercja braku Penalty w nowych rekordach po wojnie (playable.rs ok. 3817-3828), konstrukcja z migawką przed wojną; m3 czerwony w dwóch testach. Korekta asercji przyjęta.
4. ODDAL (test) + nit cytatu. Test licznika R2 z wojną z innego źródła istnieje: bramka_r2_blokuje_wojne_z_hamulca_przy_wielu_wojnach_napastnika (playable.rs:4164, wojny AI z 910 i 911 ustawione relacją War); zielony; kontrola bramka_r2_kontrola_bez_wojen_napastnika_wojna_wybucha. Zmiana zachowania (licznik relacyjny z każdego źródła) zgodna z web bramką diploCrisisWarGateBlocked (main.ts:11632-11640, countActiveWarsForOwnerExcludingBarbarians). Cytat w odpowiedzi (countActiveWarsForOwner, main.ts:23708-23715) jest niedokładny: poprawić na ExcludingBarbarians (main.ts:23724-23731). Opis w raporcie nie zweryfikowany przez FC (poza zakresem).

FINDINGS (do naprawy):
F1 [important] K2: brak wpisu warEventLog dla deklaracji hamulca z udziałem gracza. Web: main.ts:11716 wola recordWarDeclarationEvent(declarer, victim, 'Wojna z progu zaufania'); main.ts:10753 pomija pary bez gracza i barbarzyńców, resztę dopisuje do warEventLog. Rust 455a5979: brak (git grep "progu zaufania" pusty). Nagłówek brake_war_effects.rs:39 podaje pominięcie jako "pole PlayableState, nie WarTurnState". Dispatch r2 nakazywał: "Jeśli PlayableState ma dziennik zdarzeń, dopisz zdarzenie w playable.rs". PlayableState.capture_events.war_event_log istnieje (city_capture_apply.rs:2412-2414; playable.rs:809). Scenariusz: pomiar K4 daje deklarację 9->1 w turze 40; web dopisuje wpis karty zdarzeń, Rust nie. Oczekiwane: po fazie dyplomacji w playable.rs dopisać wpis (id war-{tura}-{declarer}-{victim}, powód 'Wojna z progu zaufania') dla deklaracji z udziałem gracza (id 1 w Rust); test K2 w playable.rs; zaktualizować nagłówek.
F2 [nit] Odpowiedź 4 cytuje countActiveWarsForOwner (main.ts:23708-23715); bramka hamulca używa countActiveWarsForOwnerExcludingBarbarians (main.ts:23724-23731, wołane z main.ts:11632-11640). Merytorycznie bez zmian; poprawić cytat.
F3 [nit] K2: zarejestrujWypowiedzenie(..., 'hamulec') sprawdzone tylko brakiem flagi agresora dla kluczy "1" i "2". Przyczyna WarCause::Hamulec bez asercji i bez kontroli dodatniej. Dodać.
F4 [nit] K4: asercja zapisy_wojny = relacje_war na końcu obowiązuje, dopóki w 40 turach nie ma pokoju w parach wojny. Deterministyczne dla ziarna 42; zanotować.

NOTATKI (nie są wadami):
- at_war jest teraz odtwarzany z relacji War każdego źródła (sync na początku fazy). Wpływa też na sprawdzenie "para już w wojnie" (ai_diplomacy_turn.rs), co jest zgodne z web (sprawdzenie relacji).
- Dodatkowa zmiana w owner_ids (gracz dopisywany do listy właścicieli dla bramki) jest parytetem z web allPowerOwnerIds i jest pokryta testami bramki i gracza-silniejszego.
- Dispatch zakładał znany czerwony edge_tax_for_work_amount_bitexact na bazie; w tym środowisku przechodzi na 20d43dc1 i na 455a5979.

NASTĘPNY KROK: Operator, runda 4 (ten sam ID, gałąź claude-wip/d6-wojna-hamulec): naprawić F1 (wpis warEventLog w playable.rs + test K2), F2 i F3 w raporcie i testach; potem Evaluator i FC runda 4. Bez integracji i bez deployu w tej rundzie.
RUNDY: 3/5 (ostatni werdykt FC: PASS-WITH-NOTES, defenseNeeded=true).
DEPLOY/PUSH: NIE WYKONANO.
