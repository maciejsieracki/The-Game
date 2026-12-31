EVALUATOR R2 — R-CLAUDE-D6-BADANIA-GRACZA-20261224 (poz. 75 D6), runda 2/5
Ocenany commit: d5ed1d2c79a64625917e27f205c419b23db37ae2 (kod 9c68c4b70, merge wip 849d22e7f, raport Operatora 14-operator-r2.md). Pin web: 07d2fbd72 (tylko git show / git archive poza repo).

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-BADANIA-GRACZA-20261224, runda 2/5
GOAL: Ocena zgodności z dispatchem (zakres 1–4, K1–K9) i z webem na pinie 07d2fbd72.
ZMIANY/COMMIT: Evaluator niczego nie zmienia i nie commituje. Diff względem wspólnej bazy po merge (f9aec0e13): 26 plików, wszystkie w allowliście. gra/ bez zmian względem f27e30ae6 (0 linii). tests/suites/**: zmiany wyłącznie generatorem (generate.py --check OK). Worktree oceny usunięty, katalog celu cargo usunięty.

TESTY (wykonane przez Evaluatora w świeżym worktree na d5ed1d2c7):
- Generator wektorów (tests/p6_badania_gracza_vectors/generator.mjs) uruchomiony na git archive 07d2fbd72 poza repo: wynik identyczny bajt w bajt z vectors.json (cases 18, ops 123).
- cargo +1.100.1 test --locked --lib: 272 passed, 0 failed.
- suite_g04, filtr p6_badania_gracza (w tym replay i bridge): 57 passed.
- bridge_contract: 66 passed.
- suite_g11, p6_unit_replace_l3_state: 13 passed.
- cargo +1.100.1 fmt -- --check (engine): exit 0. git diff --check: czysto.
- node tools/i18n/check-new-code-en.mjs --base f9aec0e13 --head HEAD: 0 blokad, 36 ostrzeżeń (nieblokujące).
- python3 tests/suites/generate.py --check: OK. test_generate.py: 7 testów OK.
- NIE powtórzono: pełnego cargo test engine (Operator: 5830 passed, 0 failed), clippy, testów klienta, cargo +1.88.0 check (src-tauri).

WERYFIKACJA ZGODNOŚCI Z WEBEM (co się zgadza):
- Wektory K3 odtwarzają kod weba (researchStep, setPlayerResearchTarget, enqueue/dequeue, getResearchState, reorder z main.ts:8660) i replay w silniku porównuje stan po każdym kroku.
- Start gry: grantTechEpokWczesniejszych (research.ts:596) i newGame (main.ts:44932-44940) odwzorowane; domyślna epoka nic nie nadaje.
- Zapis/odczyt: web zapisuje nauka, badana, researchQueue, zbadane (main.ts:37214-37228), nie zapisuje celu jawnego. Engine tak samo.
- Krok tury: brak bonusu trudności dla człowieka (web tak samo); trudność idzie do scaledResearchCost, tak jak w webie.
- Żadnej drugiej kopii zbioru zbadanych: zapis do stores.researched_techs_by_owner.
- K7 (cofnięcie przy niekompletnej kolejce) i K8 (blokada w bitwie oblężniczej) są pokryte testami.

USTALENIA (ponumerowane, plik:linia, poprawka):

1. [important] Kolejność kroku badań człowieka względem badań AI.
   Dispatch (ZAKRES 4) wymaga kroku „po badaniach AI”. Kod: rust-port/engine/src/domain/playable.rs:2968-2980 uruchamia run_turn_step PRZED run_ai_phase_session; badania AI są wewnątrz tej sesji (rust-port/engine/src/domain/ai_turn_exec.rs:715 → run_ai_research_selection).
   Web: runWorldEndTurn (gra/src/main.ts:38130) najpierw wywołuje runAiResearchForOwner (main.ts:38990), potem researchStep człowieka (main.ts:39013), a dopiero potem pętlę akcji AI (ok. 40305, runAiPhase 43049).
   Raport (K9 pkt 6) cytuje „badania AI main.ts:34965”. To ciało funkcji runAiResearchForOwner, a wywołanie jest pod 38990.
   Wynik tury nie zależy od kolejności, bo pule i zbiory są rozłączne. Test human_and_ai_research_steps_commute_in_the_turn sprawdza jednak tylko jeden scenariusz.
   Poprawka: wydzielić wywołanie badań AI z run_ai_phase_session i wywołać je przed run_turn_step (web: badania AI, krok człowieka, akcje AI), z tym samym rollbackiem; zaktualizować komentarz w playable.rs i test. Alternatywnie zapisać w raporcie zgodę właściciela na odstępstwo i poprawić cytat w K9.

2. [important] Zakres 1 dispatchu (stan badań na każdy ludzki fotel) nie jest spełniony.
   rust-port/engine/src/domain/player_research.rs:156-158: human_owner() zwraca HUMAN_OWNER_ID = 1 (turn_war_inputs.rs:82). Komendy, odczyt i krok tury obsługują tylko właściciela 1, choć economy.human_research_by_owner jest mapą.
   Raport wpisuje to jako lukę 5 i nie zalicza do listy „poza zakresem”. Nie ma decyzji właściciela.
   Web dopisuje naukę każdemu fotelowi (main.ts:38896-38900: hState.nauka += hEcon.nauka). Krok badań jest tylko dla gracza głównego (komentarz main.ts:39005-39011).
   Poprawka: sparametryzować komendy i krok przez fotel, albo zapisać decyzję właściciela, że port ma jednego człowieka, z odwołaniem do D6-17 i D3. Do tego czasu nie wolno pisać, że zakres jest zamknięty.

3. [important, dokumentacja K1] Tabela webu w rust-port/engine/src/domain/player_research.rs:6-17 ma błędne linie pinu 07d2fbd72:
   - setPlayerResearchTarget :471 → :509
   - enqueueResearchTarget :558 → :607
   - dequeueResearchTarget :588 → :640
   - clearResearchQueue :604 → :656
   - researchStep :362 → :375 (komentarz od 359)
   - wiersz „end of turn”: triggerPlayerEndTurn ~:39013. Krok człowieka leży w runWorldEndTurn (main.ts:38130); triggerPlayerEndTurn to main.ts:43901.
   - wiersz „reorder”: web używa clearResearchQueue. Web (main.ts:8674-8675) usuwa każdą pozycję przez dequeueResearchTarget i dodaje ponownie przez enqueueResearchTarget.
   Poprawka: poprawić linie i opisy w tabeli oraz w raporcie K1.

4. [nit] Wiersz „load” i dokumentacja modułu mówią, że po wczytaniu cel jest pusty „jak w webie”. Web restoreGameFromSave (main.ts:46412-46421) nie resetuje playerResearchTargetId gracza głównego (ps = player), więc w tej samej sesji cel przeżywa wczytanie. Zgodność zachodzi tylko dla świeżego startu. Doprecyzować.

5. [nit] K2 wymaga, by komendy mostu działały na zwykłej nowej grze (PlayableGame::new) i przy found_first_city(None). rust-port/engine/tests/p6_badania_gracza_bridge.rs używa tylko bridge_with_city() (new_with_founded_start_city). Testy silnika pokrywają PlayableGame::new, ale nie most. Dodać test mostu.

6. [nit] rust-port/engine/tests/p6_unit_replace_l3_state.rs:376: literał "Obr\u{f3}bka drewna" omija checker diakrytyków zamiast dopisku `// i18n-allow: <powód>`, którego dispatch wymaga dla polskich danych gry w kodzie. Poprawka: literał z i18n-allow.

7. [nit] Polskie komentarze w nowym kodzie: rust-port/engine/tests/p6_badania_gracza_vectors/generator.mjs linie 1-8, 43, 138 oraz napis źródłowy w linii 317 (trafia do vectors.json). Dispatch wymaga angielskich komentarzy w nowych liniach rust-port; checker nie łapie słów bez diakrytyków w .mjs. check-new-code-en daje 36 ostrzeżeń w .rs (np. playable.rs:2679, player_research.rs:1,16, tests/suites/g04.rs:40-45, nazwy zawierające „gracz”). Poprawka: przetłumaczyć komentarze; po zmianie napisu w generatorze wygenerować vectors.json ponownie i porównać.

8. [nit] Bramka cargo +1.88.0 check dla src-tauri (BRAMKI dispatchu) nie jest w raporcie: ani wykonana, ani nie podano powodu. Dodać wynik albo powód.

BLOKADY: brak blokad po stronie Evaluatora. Ocena nie wymagała żadnego zewnętrznego zasobu.
RUNDY: 2/5 (ocena). Po FAIL: poprawka Operatora na tym samym ID i gałęzi, potem Evaluator r3.
NASTĘPNY KROK: Operator r3 na tym samym ID: poprawki 1-3 (ważne), potem 4-8 (uwagi); następnie Evaluator r3 i Final Control. Bez integracji i bez deployu.
DEPLOY/PUSH: NIE WYKONANO
