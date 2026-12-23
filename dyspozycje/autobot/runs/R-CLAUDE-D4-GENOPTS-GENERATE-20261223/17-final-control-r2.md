STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-GENOPTS-GENERATE-20261223 (Final Control, runda 2)
GOAL: sesja portu przekazuje do generatora te same genOpts co doStartGame w webie, więc mapa sesji = mapa webu.

ZARZUTY: brak, więc nie ma czego orzekać. Kryteria zmierzone niezależnie na świeżym worktree.

ZMIANY/COMMIT: 6d81aeaafc6043c9f20ee34a7ebf239d72ade84a. Merge-base = 20d43dc10 (baza z dispatchu). 15 plików, wszystkie w allowliście (z rozszerzeniem rundy 2). gra/ bez zmian. FC nic nie commitował.

KRYTERIA:

1. PRAWDA. Odczyt main.ts:44956-44964 (pin) wobec `session_web_gen_options`:

| pole | web | port |
|---|---|---|
| worldDensity | zawsze obiekt | zawsze Some |
| mapSizeMenuLabel | _menuMapSize | map_size |
| landFraction | procent z kreatora / 100 | procent / 100; nietknięty suwak = domyślny typu świata (Ziemia 0,20) |
| difficulty | _menuDifficulty | z etykiety |
| civTypesCount | _menuCivTypesCount | z sesji |
| cityStatesCount | _menuCityStates | z sesji ("off" to pozycja 10) |
| villageRewardsEnabled | ?? true | z sesji |

2. PRAWDA. Wektory wygenerowane przeze mnie ponownie z pinu są identyczne bajtowo z plikiem w repo. 14/14 map zgodnych: teren, nakładka, rzeki, złoża, wioski, starty, liczba losowań. Test trwał 79,5 s przy obciążonej maszynie (orientacyjny cel: ok. 1 min).
3. PRAWDA. Mutacje, każda cofnięta:
   - L1: 6 testów czerwonych, w tym mapy;
   - L2: difficulty, civTypesCount, cityStatesCount, villageRewardsEnabled osobno, za każdym razem czerwona mapa i opcje;
   - L3: czerwone 2 testy opcji, mapy zielone. Zastępstwo dozwolone przez kryterium: w webie mapa z polem i bez niego jest ta sama dla 4 typów świata x 4 seedy (1234, 777, 42, 99).
4. PRAWDA. Skróty znaczników 0 i 1 zmierzone przeze mnie na kodzie bazy: 6/6 zgodnych z testem. Usunięcie przełącznika znacznika 1 czerwieni 2 testy, w tym zapis, którego mapę naprawa by zmieniła. Round-trip 0/1/2 zielony; nowe sesje mają znacznik 2.
5. PRAWDA. Zmiany w istniejących testach to dostosowanie do nowego API i znacznika bieżącego. Złote skróty bez zmian; test skrótów znacznika 1 nadal sprawdza znacznik 1.

Runda 2, pkt 1: `sync_deleted` i oba miejsca wywołania mają treść jak w e42cc4a57; w generate.rs dochodzi tylko przełącznik.

TESTY: p6_d4_genopts_session 11/11; playable_map_generation 10/10 (1 ignored, istniał na bazie); playable_mapgen_d1b 9/9; session_map_features 11/11; mapgen_gen_opts 6/6; p6_sesja_ai_a 12/12; p6_m18_a_generate 4/4; p6_m18_b_generate 5/5; p6_m00_skeleton 5/5. cargo fmt --check, clippy --all-targets -D warnings i git diff --check: czyste. Pełnego zestawu testów silnika nie uruchamiałem (poza bramkami dispatchu).

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: push -fc przez kierownika działu, potem integracja orkiestratora. Przy łączeniu z R-CLAUDE-D4-MAPA-ZLOTA-SEEDY-20261223 w generate.rs zachować warunek `sync_deleted_deposits` przy obu wywołaniach.
DEPLOY/PUSH: NIE WYKONANO
