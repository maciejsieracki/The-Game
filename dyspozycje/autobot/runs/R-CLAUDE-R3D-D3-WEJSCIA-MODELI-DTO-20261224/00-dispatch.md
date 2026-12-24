# DISPATCH R-CLAUDE-R3D-D3-WEJSCIA-MODELI-DTO-20261224 (dział D3 SILNIK-DTO, pozycje 12 JEDNOSTKI-ERA-DTO, 13 MIASTA-ROZMIAR-DTO, 14 DROGI-DTO)
RUNDA: 1/5. DATA: 2026-12-24. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: OPUS/low na wszystkich etapach.
WYZWALACZ: przydział orkiestratora (ZADANIA-DZIALOW.md, D3 poz. 12, 13, 14); zwolnił się slot po D3-35. Trzy pozycje razem, bo to jedno pytanie: czy wejścia wyboru modelu dochodzą z silnika do DTO z tą samą wartością co w webie.
BAZA: a8b9e267f08e374a655cfa1d1dea7105cf73bde5 (świeży wip).

## KONTEKST (wstępny odczyt, do potwierdzenia)
- Miasta: web wybiera model z `era | civ | level | wallKind` (render/cities.ts:517-565 na pinie 07d2fbd72; źródła main.ts:2949-2965). DTO ma już OwnerViewDto.era, bronze_civ, CityBadgeDto.population, WallKind (view-model/src/owners.rs).
- Jednostki: web buduje model z `category, kolor, typeId` (render/units.ts:1094, 6139). UnitViewDto ma type_id i category; era i cywilizacja mogą w webie w ogóle nie być wejściem.
- Drogi: web rysuje maskę ramion (map/road-network.ts, render/droga-6-ramion.ts). HexDynDto ma roadMask. Linii kolejowych w webie wstępnie nie znaleziono.
- Epoka właściciela w silniku jest dziś stała (epoka startu); awans to D3-30/D6. Nie naprawiaj tego tutaj.

## NAJPIERW
Tabela: każde wejście wyboru modelu miasta, jednostki i drogi w webie (także warunki ukrycia, zanurzenia, generała, posągu, łaty bez sąsiadów, poziomu ponad 10, brak cywilizacji) → linia weba → pole DTO → skąd wartość w silniku → czy port rysujący je czyta → werdykt: ZGODNE / BRAK POLA / ZŁA WARTOŚĆ / BRAK STANU W SILNIKU (kandydat D6).

## GOAL
Dla każdej jednostki, miasta i drogi w sesji DTO niesie wszystkie wejścia, z których web wybiera model 3D, z tą samą wartością co web dla tego samego stanu; potwierdza to test, a czego silnik nie zna, jest nazwane.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela z „NAJPIERW” w raporcie; każde ZGODNE ma dowód (test albo wskazana istniejąca asercja), nie samą obecność pola.
2. Test silnik → DTO na stanie z publicznego API: miasta o różnej ludności (także 1, 10 i ponad 10), każdy rodzaj muru, właściciele o różnych cywilizacjach i epokach, miasto-państwo i barbarzyńcy; jednostki różnych typów i kategorii (także zaokrętowana i generał); drogi: pojedyncza łata, węzeł, pełne ramiona, droga pod innym ulepszeniem.
3. Oczekiwane wartości pochodzą z kodu weba na pinie (generator czytający przez git show albo ręczny wektor z linią weba), nie z portu.
4. Pozycja BRAK POLA lub ZŁA WARTOŚĆ, której stan silnika niesie dane: naprawiona addytywnie. Jeśli zmiana dotknęłaby wspólnych wzorców render-session-*.json albo render_payload (trwa D3-24), nie rób jej: opisz gotową poprawkę i zgłoś.
5. Bez drugiej kopii reguł. Mutacje: zły poziom miasta, zgubiony mur, zgubione jedno ramię drogi; każda czerwieni test.
6. Jeśli wszystko jest zgodne, wynikiem jest sam test i tabela; nie dodawaj pól „na zapas”.

## ALLOWLISTA
rust-port/engine/tests/ (nowe pliki wejscia_modeli_* i ewentualny generator .mjs); rust-port/engine/src/domain/render_frame.rs i pliki, z których bierze wartości miast/jednostek/dróg (tylko przy ZŁEJ WARTOŚCI lub BRAKU POLA, wymienione w raporcie); rust-port/view-model/src/owners.rs i units.rs z ich testami (tylko addytywnie); dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-WEJSCIA-MODELI-DTO-20261224/.
NIE: bridge.rs, bridge_contract.rs, view-model/src/lib.rs i turn_events* (D3-27); src-tauri/** (D3-24); map_view.rs i pole zloze (D3-8); rust-port/renderer/** (D1); playable.rs, save_load.rs (D6); gra/, WERSJE.md, playbook.json.

## BRAMKI
engine: nowe testy, --lib, p4_364_render_frame, p4_364_dto_bridge, bridge_contract, r3d_sejw_stan_3d; view-model cargo test; clippy --all-targets -D warnings i cargo fmt --check w engine i view-model; przy zmianie DTO także client cargo check --all-targets i renderer cargo test --no-run z gpu; git diff --check. Wynik obok stanu PRZED. Przed Final Control git merge-tree ze świeżym wip.
PLIKI POMOCNICZE: tylko nazwy `modele-*` w scratchDir; mutacje cofaj z kopii pliku, nie przez git checkout. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach. Zakaz pkill/killall po wzorcu nazwy: zatrzymuj tylko własne procesy po PID.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz werdyktu ZGODNE na podstawie nazwy pola albo komentarza w kodzie. Zakaz twierdzenia o webie bez linii z pinu i „silnik tego nie ma” bez wyniku przeszukania. Raport etapu zapisz do pliku w runDir.
Stopka commitów dokładnie: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu. To rozstrzygnięte, nie zgłaszaj tego jako decyzji.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu; bez uruchamiania natywnej aplikacji.
