# DISPATCH R-CLAUDE-R3D-D3-BUNT-OBLEZENIE-SILNIK-20261223 (dział D3 SILNIK-DTO, pozycja 5)
RUNDA: 1/5. DATA: 2026-12-23. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: OPUS/low na wszystkich etapach.
WYZWALACZ: przydział orkiestratora (ZADANIA-DZIALOW.md, D3 poz. 5) i polecenie 3 tematów naraz; wzięte przed poz. 3 i 4, bo tamte dotykają bridge.rs, a ten temat to głównie testy.
BAZA: d2d838efc9d26064b290a5962db3d19c51da1184 (wip).

## KONTEKST
Renderer ma bunt miasta (renderer/src/cities/revolt, pole DTO cities[].revolt = bunt || revoltWarning, web main.ts:2967-2970) i obóz oblężniczy (web render/siegeCampSync.ts, siegeMarker.ts). Dotychczasowe testy renderowania mają wstrzykiwać te wartości w DTO; do potwierdzenia przez Operatora z listą testów.

## NAJPIERW
Stan PRZED (testy z BRAMKI). Ustal z numerami linii: jak web wywołuje bunt i oblężenie (pin 07d2fbd72), jaka ścieżka silnika portu (komendy mostu, koniec tury) prowadzi do tych stanów i czy żywa sesja w ogóle ją wykonuje.

## GOAL
Test renderowania dostaje bunt i oblężenie wywołane przez silnik jego własnymi komendami, a nie wstrzyknięte w DTO.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Test buntu: sesja silnika -> komendy/tury -> render_session -> renderer: miasto ma duszek buntu; po ustaniu buntu duszek znika; miasta bez buntu bez zmian.
2. Test oblężenia: rozpoczęcie przez komendę silnika -> DTO -> renderer: obóz na właściwych heksach; po zakończeniu lub odstąpieniu znika.
3. Dopuszczalne jest przygotowanie warunków początkowych (np. niski porządek, sąsiedztwo jednostki) publicznym API stanu lub sejwem; NIEDOPUSZCZALNE jest ustawianie flagi buntu/oblężenia albo pola DTO wprost.
4. Oba testy czerwienieją po mutacji producenta DTO w silniku (opisz mutacje, cofnij je z kopii pliku, nie przez git checkout).
Jeśli żywa ścieżka silnika nie potrafi wywołać któregoś stanu: nie dopisuj zasad gry; opisz lukę z plikiem i linią jako kandydata dla orkiestratora i zamknij część, którą da się dowieść (PASS-WITH-NOTES).

## ALLOWLISTA
testy: rust-port/client/tests/**, rust-port/engine/tests/** (nowe pliki); rust-port/engine/src/** wyłącznie poprawka producenta DTO dla buntu/oblężenia, gdy test wykaże realny błąd; dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-BUNT-OBLEZENIE-SILNIK-20261223/.
NIE: rust-port/engine/src/bridge.rs i bridge_contract (inne tematy D3), ulepszenia (równoległa poz. 2), rust-port/renderer/src/** (D1), src-tauri/src/gpu3d/** (D2), mapgen (D4), zasady rozgrywki (D6), gra/.

## BRAMKI
engine: testy dotknięte + bridge_contract; client: całość; renderer bez gpu i z gpu tylko jeśli dotknięty; clippy, fmt, git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz uznania testu za dowód bez pokazania, że czerwienieje po mutacji źródła. Zakaz nazywania wstrzyknięcia flagi "wywołaniem przez silnik".
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu.
