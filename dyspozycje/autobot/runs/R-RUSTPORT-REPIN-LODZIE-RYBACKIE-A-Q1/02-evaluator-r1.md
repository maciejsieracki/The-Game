# Evaluator r1 — REPIN łodzi rybackich A-Q1

**Status:** 2 konkretne zarzuty. Odczytane dispatch `f4acbc34f57f7158194a48f1df095d8ebfeaa65e`, raport `34ab64920a8001a0a375a0e4d92978d6d3dd53c5` i oracle `22a6cd7ae7c8413c1075e8f21875dfe2631c669d`. Repo gry pozostało bez zmian.

1. **Brak wymaganego, odtwarzalnego dowodu blokady `cityYieldPerTurn`.** Dispatch pkt Kryteria końca wymaga, jeśli nie wykonano pełnego Web `cityYieldPerTurn`, odtwarzalnego dowodu technicznej blokady i dokładnego wejścia B. Raport Operatora (linia 7) wymienia zależne moduły i uzasadnia pominięcie rozmiarem sondy; nie zawiera próby uruchomienia, błędu ani innego reprodukowalnego blokeru. Sam opis zależności nie dowodzi niedostępności technicznej. Ten brak uniemożliwia weryfikację, czy końcowy wynik miasta dla nowego pinu da się objąć bez fałszywej ekstrapolacji z kafla.

2. **Proponowany test B nie podaje resolvera wymagającego epoki 3 dla ownera 7.** Raport, „Proponowany test B z pinem A” (linia 47), deklaruje miasto `owner=7`, epokę właściciela 3, ale nie określa `AdvanceResolvers.owner_era`. W bazie `b6f6a999bd1983dd638644f68e1479c56cbb9539`, `owner_era_for` zwraca `1.0` dla dowolnego niezerowego ownera bez tego resolvera (`turn_economy_advance.rs:143-149`); rzeczywisty tick wpisuje właśnie tę wartość do `WorkedTileImpInput` (`turn_economy_loop.rs:585-594`). Wtedy growth i flat dają ten sam wynik dla opisanego kafla epoki 1, więc scenariusz nie dowodzi trybu epoki 3. Dokładne wejście B musi zawierać resolver mapujący owner 7 na 3 (albo użyć ownera 0 z `player_era=3`). Krótki odczyt źródła: `rust-owner-era-proof.txt`.

## Odtworzenie oracle

Skopiowałem skrypt źródłowy do tego katalogu, zmieniając wyłącznie katalog wyjściowy na `fishing-a-evaluator`. Uruchomiłem `node fishing-a-evaluator/reproduce-tile-oracle.mjs`; wynik jest w `web-tile-oracle.json`. Sześć przypadków, brak ustawienia/true, delty kafla i mutacja `6→7` odtworzyły wynik Operatora. Mutacja zmienia wyłącznie Δ żywności o `+1`; pozostałe kanały pozostają bez zmian. Sonda używa niezmienionego wycinka Web `tileYield`, jego helperów i danych z pinu `a063997827f7bed2082529a408fa369f571c8442`.

## Sprawdzone granice i pokrycie

Rustowa ścieżka ticku dostarcza epokę z `owner_era_for` i buduje `WorkedTileImpInput`; `TerrainContext` jest używany też przy rankingu/przypisywaniu pól, a podgląd nakładek wywołuje `hex_tile_yield`. Propozycja jawnego trybu do kafla i jego konsumentów unika globalnego stanu i opisuje potrzebę synchronizacji preview/tick. W odczytanym dispatchu #310 D2 zakres to stan liczbowy `PlayableCity`, a on jawnie wyłącza przypisywanie sobie ekonomii #304; ten raport nie proponuje zmian typu zapisu ani `PlayableCity`. Nie znalazłem w badanym materiale dowodu, że proponowana zmiana trybu dotyka kodu #310 ani konkretnej ścieżki zadań #304; raport nie podaje jednak osobnej analizy ich zakresu.

Sprawdziłem także, że testy `p6_repin_ekonomii_era`, `p6_repin_d2_imp` i Q4 są różnymi istniejącymi źródłami wektorów, a stary Q4 nie jest nowym oracle A. Operator rozróżnia ich piny i nie twierdzi, że Q4 zregenerowano z pinu A. Oracle kafla, jego sześć warunków oraz czułość zostały niezależnie odtworzone. Bez Cargo/build/dev.
