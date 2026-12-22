STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-D-B2-20261222
GOAL: B2 tury AI jak web (pin 07d2fbd72). Oceniony zakres: B2a (dispatch dopuszcza podział): obrona domu 4b2, priorytety wojny, "armia szuka armii", flanking, koncentracja i łączenie frontów.

ZMIANY/COMMIT: oceniany 498d6473a243c8c9bc1b5a8e6332fae5de139724, baza e84ec2d56. Evaluator nie zmieniał kodu i nie commitował.
- Diff: 18 plików, +2611/-34, wszystkie w rust-port/engine/src i rust-port/engine/tests.
- playable.rs: tylko nowe pole PlayableStores.ai_home_war_memory_by_owner. Bez zmian w PlayableGame::new, mapgen i render DTO.

TESTY (własny świeży worktree na 498d6473a):
- cargo test (engine): 600 zestawów, 4785 passed, 1 failed, 2 ignored. Liczby zgodne z raportem Operatora.
  Przebieg w dwóch częściach: pierwszy przerwał limit czasu zadania w tle po 543 zestawach, pozostałe cele i doc-testy uruchomione osobno (EXIT 0).
  Jedyny FAIL: bridge_contract::tauri_shell_wires_the_same_command_and_event_contract. Istnieje na bazie (src-tauri/src/lib.rs ma 6 #[tauri::command], test oczekuje 2; diff tematu nie dotyka tych plików).
- cargo clippy --all-targets -- -D warnings: exit 0. cargo fmt --check: exit 0. git diff --check: OK.
- Wektory b, db, db2 przegenerowane z czystego archiwum pinu 07d2fbd72: bajt w bajt identyczne z zacommitowanymi.
- Własny fuzz różnicowy web vs Rust (tymczasowy, niecommitowany): 1500 losowych scenariuszy, 4000 kroków (mapy 14/18/24, teren, stosy, 0-2 wojny, sekwencje tur, terytorium): 4000/4000 zgodnych. Ograniczenia: bez zdobytych/odbitych miast z foundedBy i bez Falangi (stary dryf danych units.json względem pinu, spoza tematu).
- Mutacje: wyłączenie applyHomeWarPriorities daje FAIL w db2 (4 testy) i b (1); wyłączenie applyArmySeeksEnemyArmy daje FAIL w db2 (4). Testy wykrywają brak obu nakładek.
- Serde całego PlayableState z niepustą pamięcią obrony domu: round-trip OK.
- NIE_ZMIERZONO: "przed" (139/563, warrand 20/30) z raportu Operatora, wydajność na dużej mapie, CI, aplikacja natywna.

BLOKADY: brak dla tego tematu. Osobno istniejący FAIL bridge_contract.

UWAGI (nieblokujące, bez Obrony; do rejestru i dispatchu B2b):
1. Brak foundedBy w stanie sesji ma widoczny skutek, którego raport nie opisuje (ai_home_war.rs:84-94, overlays.rs:117-130).
   - Własne miasto (także stolica) utracone i odbite: web liczy je jako S1 (cities.ts:1131-1137 i ownTerritoryClassOf), port jako S3.
   - Miasto zdobyte dwa razy (A, potem B, potem C): założyciel A w webie nadal je odzyskuje (S2), w porcie nie; "utracone" jest dla B.
   - Wektory db2 i fuzz tego nie obejmują (generator wymusza foundedByOwner=false).
   - Naprawa wymaga zapisu założyciela przy zdobyciu (web stampCityFounderOnCapture; city_capture_apply.rs:1559 i :1899 oraz pole stanu), czyli poza modułami AI. Zalecany punkt w B2b lub osobny temat.
2. Zapis pamięci obrony domu w sejwie to świadome odstępstwo (playable.rs, doc pola). Do wpisania w REJESTR-RUST (zasada 9 CLAUDE.md). Listy "Jawne odstepstwa" w ai_turn_core.rs nie obejmują ani tego, ani foundedBy.
3. ai_turn_core.rs:1454: at_war = !war_owners.is_empty() (linia sprzed tematu, teraz bramkuje też koncentrację). Web atWarWithCivFor (main.ts:35014) liczy tylko właścicieli miast nieeliminowanych. Różnica tylko przy wojnie z graczem bez miast; przypadek brzegowy.
4. Efekt w grze jest ograniczony do czasu B2b (oblężenie/szturm): w fuzzie egzekutor odrzucił 401 z 20301 ruchów, z czego 397 na heks obcego miasta, 3 jednostek bez ruchu, 1 inny. Egzekutor pochodzi z wcześniejszych tematów; komendy planisty są zgodne z webem.
5. Lista B2b w raporcie Operatora nie wymienia forcedWar ani decideDefensiveCopyTurn (są w doc ai_turn_core.rs). Raport z listą B2b trzeba zapisać w runs/<ID>/ przy integracji (dziś jest tylko w scratchpadzie).

RUNDY: 1/5
NASTĘPNY KROK: Final Control na 498d6473a; potem integracja (równoległy temat SESJA-MAPA-A też zmienia playable.rs, hunki się nie nakładały w stanie niezacommitowanym) i B2b.
DEPLOY/PUSH: NIE WYKONANO

Porządki: worktree Evaluatora, jego .target, testy tymczasowe i kopie weba usunięte.
