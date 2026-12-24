# DISPATCH R-CLAUDE-R3D-D3-CYTATY-WEB-LINIE-20261224 (dział D3 SILNIK-DTO, pozycja 35)
RUNDA: 1/5. DATA: 2026-12-24. DOMAIN: INFORMATIONAL. ŚCIEŻKA: A (Workflow). MODEL: HAIKU/high na wszystkich etapach.
WYZWALACZ: zlecenie orkiestratora 2026-12-24 po uwagach Final Control D3-26; zwolnił się slot po D3-33.
BAZA: 876b8728846cef7308a0f4f27cb675a925e89fd2 (świeży wip).

## KONTEKST (wstępny odczyt, do potwierdzenia)
- Pliki cytują web w RÓŻNYCH pinach. Nagłówek order_effects_lane.rs podaje pin 4bbef081d i tam countLawGarrisonOnCityHex jest w armyMerge.ts:991. Na pinie 07d2fbd72 jest w :1192. Numer 991 (linie 8, 235, 248) nie jest więc sam w sobie błędny: brakuje mu pinu przy cytacie.
- okolica/auto.rs cytuje okolica.ts:348 (assignWorkedTiles, linia 10), :380 (resolveWorkedTiles, linia 62), :415 (seedReczneFromAuto, linia 130). Na 07d2fbd72 są to :371, :415, :482; na 4bbef081d :294, :338, :398. Plik nie podaje pinu.
- city_panel.rs, uwagi FC D3-26: U2, opis GAP_KULTURA cytuje „kulturaSkumulowana, cityPanel.ts:4018”, a ta nazwa nie występuje w cityPanel.ts (jest w main.ts:2751, :2806, :3524), linia 4018 to początek buildKulturaDetailCard. U3, nagłówek modułu (linie 10-11) wymienia „budynki (budowa)” jako brak, a DTO podaje builtBuildingIds z luką dotyczącą samej budowy. Znajdź miejsce opisu GAP_KULTURA przez wyszukanie; może leżeć w view-model.

## NAJPIERW
Tabela: każdy cytat weba do poprawy → symbol → linia na 07d2fbd72 i na 4bbef081d (wynik git grep/git show) → co jest dziś → co będzie.

## GOAL
Każdy cytat objęty zleceniem wskazuje w webie dokładnie ten symbol, który nazywa, a czytelnik wie, na którym pinie.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela z „NAJPIERW” w raporcie.
2. order_effects_lane.rs:8, 235, 248: cytat armyMerge.ts:1192 z jawnym pinem 07d2fbd72. Pozostałe cytaty tego pliku i jego nagłówkowy pin 4bbef081d bez zmian.
3. okolica/auto.rs: trzy cytaty okolica.ts mają linie z 07d2fbd72 i jawny pin.
4. U2 i U3 poprawione; opis zgodny z kodem i z pinem.
5. Diff kodu to wyłącznie komentarze: po usunięciu komentarzy pliki przed i po są identyczne (pokaż polecenie i wynik).
6. Inne błędne cytaty zauważone przy okazji: tylko lista w raporcie, bez poprawiania.

## ALLOWLISTA
Tylko komentarze w: rust-port/engine/src/domain/order_effects_lane.rs, rust-port/engine/src/domain/okolica/auto.rs, rust-port/engine/src/domain/city_panel.rs oraz w pliku view-model z opisem GAP_KULTURA, jeśli tam leży (rust-port/view-model/src/city_panel.rs lub odpowiednik); dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-CYTATY-WEB-LINIE-20261224/.
NIE: jakikolwiek kod wykonywalny, wartości napisów, bridge.rs, turn_events* (D3-27), render_frame.rs, map_view.rs, src-tauri/** (D3-8), gra/, WERSJE.md, playbook.json.

## BRAMKI
cargo fmt --check w engine i view-model; cargo check --lib w engine; city_panel_web_vectors; git diff --check; git merge-tree ze świeżym wip przed Final Control. Pełnych testów nie uruchamiaj: zmieniają się wyłącznie komentarze.
PLIKI POMOCNICZE: tylko nazwy `cytaty-*` w scratchDir. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach. Zakaz pkill/killall po wzorcu nazwy: zatrzymuj tylko własne procesy po PID.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz podania numeru linii z pamięci albo z tego dispatchu: każdy numer potwierdź poleceniem na pinie. Raport etapu zapisz do pliku w runDir.
Stopka commitów dokładnie: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu. To rozstrzygnięte, nie zgłaszaj tego jako decyzji.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu; bez uruchamiania natywnej aplikacji.
