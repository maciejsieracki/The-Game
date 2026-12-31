# DISPATCH R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223 (dział D3 SILNIK-DTO, pozycja 8)
RUNDA: 1/5. DATA: 2026-12-23. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: OPUS/low na wszystkich etapach.
WYZWALACZ: przydział orkiestratora (ZADANIA-DZIALOW.md, D3 poz. 8); zwolnił się slot po D3-6. Poz. 4 czeka na poz. 3 (bridge_contract); poz. 7 czeka na decyzję o formacie DTO zgłoszoną w D3-6.
BAZA: 3ee3b54341c29615ddc5485a54ec151070955978 (wip).

## KONTEKST (wstępny odczyt, do potwierdzenia)
- Web pin 07d2fbd72, gra/src/map/deposit-era.ts: isDepositVisible (węgiel nigdy; inaczej currentEra >= zlozeMinEra, domyślnie z METAL_DEPOSIT_MIN_ERA), visibleZloze zwraca nazwę albo undefined. Nakładka złóż: syncResourceOverlayAtHex main.ts:3199 i dalej (overlayDepositEra).
- Port: HexDynDto.zloze (view-model/src/map.rs:148) to surowe zloze (engine/src/domain/map_view.rs:372). Luka G1 jest opisana w renderer/src/improvements/sync/mod.rs:31-34; renderer ma wejście ExternalInputs::zloze_hidden, a wyszukiwanie znalazło jego wypełnianie tylko w testach.
- Stan silnika ma deposit_min_era (playable.rs:362, playable_map_gen.rs:288-307). is_deposit_visible istnieje w mapgen::params; resource_access/active_access.rs:84 i 125 przekazuje zloze_min_era: None.

## NAJPIERW
Stan PRZED (testy z BRAMKI) i odpowiedź z liniami: która epoka steruje widocznością w webie (czyja, dokładnie który odczyt w overlayDepositEra), kiedy obraz się odświeża po zmianie epoki, co widzi okno 3D portu dziś dla złoża ukrytego. Rejestr mówi "wg technologii gracza"; obowiązuje to, co robi web.

## GOAL
DTO render_session ujawnia na mapie dokładnie te złoża, które web pokazuje patrzącemu graczowi w jego bieżącej epoce.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela reguły web -> port z liniami (metale, węgiel, zlozeMinEra z danych heksa, brak złoża, lama jeśli dotyczy: tylko opis, jeśli to inna reguła).
2. Regułę liczy silnik jedną funkcją (istniejącą is_deposit_visible); renderer nie dostaje własnej kopii reguły.
3. Test silnik -> DTO (-> renderer, jeśli da się w client): ta sama mapa przed i po zmianie epoki gracza komendami/turami silnika albo publicznym API stanu; złoże żelaza/miedzi ukryte, potem widoczne; węgiel nigdy; sąsiednie heksy bez zmian. Dwaj gracze w różnych epokach widzą różnie.
4. Inni odbiorcy pola zloze (podświetlenie budowy, plony, tooltip, front) nie tracą danych, których web im daje: lista odbiorców i wynik sprawdzenia.
5. Złoże ukryte nie wycieka w DTO innym polem mapy, o ile web też go nie pokazuje; jeśli wyciek istnieje i jest poza zakresem, opisz.
6. Test czerwienieje po mutacji; rozmiar DTO w istniejącym limicie; bridge_contract zielony; ewentualna zmiana drutu tylko addytywna.

## ALLOWLISTA
rust-port/engine/src/domain/render_frame.rs, map_view.rs, dto_bridge.rs (tylko widoczność złóż); rust-port/view-model/src/map.rs (gdy potrzebne pole); src-tauri/src/render_payload.rs i dekoder frontu tylko przy zmianie drutu; rust-port/renderer/src/** wyłącznie wczytanie gotowej wartości z DTO; testy engine, view-model, client, renderer; dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223/.
NIE: rust-port/engine/src/domain/mapgen/** (D4), siege_* i bridge.rs (trwająca poz. 3), rust-port/client/tests/bunt_oblezenie_silnik.rs (poz. 5), src-tauri/src/gpu3d/** (D2), podświetlenie budowy render_frame.rs:1473/1516 (osobna poz. 23), zasady dostępu do zasobów (D6), gra/.

## BRAMKI
engine: testy dotknięte + bridge_contract + p4_364_render_frame + p4_1b_map_view; view-model, client, renderer (bez gpu i z gpu) jeśli dotknięte; src-tauri --lib jeśli render_payload; clippy, fmt, git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz przyjęcia, że okno 3D pokazuje lub ukrywa złoże, bez prześledzenia ścieżki sesji do rysowania. Zakaz testu, który wstrzykuje zloze_hidden zamiast wziąć je z silnika.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu.

---

# RUNDA 3/5 (dopisek działu D3, 2026-12-23): korekta z decyzji orkiestratora
WYZWALACZ: runda 2 skończyła się DECISION_REQUIRED (allowlista). Orkiestrator wybrał wariant A i rozstrzygnął hot-seat.
STAN WYJŚCIOWY: kod rund 1 i 2 na gałęzi roboczej (291c973a9, 5aae5fa60); raporty 10, 11, 13, 14 w runs/<ID>/.

## KOREKTY (nadpisują część pierwszą)
1. ALLOWLISTA rozszerzona o src-tauri/frontend-v2/src/ui/hexInfoPanel.ts i src-tauri/frontend-v2/src/ui/hexInfoPanel.test.mjs. Dopuszczony jest też jednowierszowy `zloze_ukryte: None` w rust-port/renderer/src/session_map/mod.rs (domyślny heks, bez niego crate się nie kompiluje).
2. HOT-SEAT, zmiana kryterium 3: obowiązuje parytet z webem. Widoczność złóż i podpowiedź liczy się z epoki FOTELA GŁÓWNEGO (web `player.era`, owner 0, main.ts:13713, :13771; switchActiveHuman jej nie zmienia), nie z epoki patrzącego gracza. Zdanie „Dwaj gracze w różnych epokach widzą różnie” jest NIEWAŻNE.
   Nowe brzmienie: przy różnych epokach foteli każdy patrzący widzi ten sam zestaw złóż, wynikający z epoki fotela głównego.
   Ustal z kodu, jak silnik wskazuje fotel główny (nie zakładaj numeru bez linii), i opisz przypadek, gdy fotel główny nie istnieje lub odpadł.
3. GOAL czytaj: „...które web pokazuje na mapie”, czyli według epoki fotela głównego. Pozostałe kryteria bez zmian.

## ZADANIE RUNDY 3
- Wiersz podpowiedzi w panelu kafla według łatki z raportu 14, z testem (ukryte złoże: tekst z silnika; pełna mgła: nic).
- `zloze` i `zlozeUkryte` z jednej, tej samej epoki (fotela głównego); przerobiony test dwóch foteli, który czerwienieje po powrocie do epoki patrzącego.
- Komentarze i nazwy (np. mówiące o epoce patrzącego) zgodne z nową regułą.
- Lama (uwaga z raportu 14): sprawdź, czy heks z nakładką lamy może mieć ukryty metal; jeśli web pomija tam podpowiedź, a port ją daje, napraw w granicach allowlisty albo opisz z dowodem.

## BRAMKI RUNDY 3
Jak w części pierwszej oraz front: renderPayload.test.mjs, hexInfoPanel.test.mjs, pełny zestaw testów frontend-v2, tsc, npm run check; src-tauri --lib z rozmiarem DTO.
PRZED FINAL CONTROL: `git fetch origin rust-port-wip/civ3-claude-20261220` i `git merge-tree --write-tree HEAD FETCH_HEAD`: wynik (SHA wip, lista konfliktów) w raporcie Operatora i Evaluatora; Final Control powtarza pomiar sam.
PLIKI POMOCNICZE: tylko nazwy `zloza-era-*` w scratchDir; mutacje cofaj z kopii pliku.
Wariant z wysyłaniem samej epoki zamiast gotowego tekstu jest poza tym tematem (D3-24).

---
# RUNDA 4/5 (dopisek nadpisuje wcześniejsze części tam, gdzie się różnią)
DATA: 2026-12-23. MODEL: OPUS/low. WYZWALACZ: orkiestrator nie dopisuje kodu przy integracji; gałąź ma się scalać i kompilować bez ręcznej poprawki.
BAZA RUNDY: 2bc54a47180cdac03cd4c9f5ee375c8aaf0433a8 = gałąź -fc rundy 3 (44ef1afbc962ee4d0db21a49f3c18515746a8050) scalona z wip 889af508838fd5095f0ef9628d0c4518c19dfc48. Kod rund 1-3 przeszedł Final Control (PASS-WITH-NOTES, raport 21); nie zmieniaj go.
GOAL RUNDY: gałąź tematu połączona ze świeżym wip kompiluje się i ma zielone testy w całości.
KRYTERIA RUNDY (PRAWDA/FAŁSZ):
1. W rust-port/renderer/tests/view_frame_objects.rs literał HexDynDto ma `zloze_ukryte: None,` po `zloze: None,`; żaden inny literał HexDynDto w repo nie jest bez tego pola (sprawdzone kompilacją, nie samym grepem).
2. PRZED poprawką pokazany błąd kompilacji, PO zielone testy.
3. Diff rundy względem bazy rundy: tylko ten plik testu, ewentualne inne miejsca wymuszone przez kompilator lub czerwony test po scaleniu (nazwane w raporcie) i raporty.
4. rust-port/engine/tests/r3d_sejw_stan_3d.rs (przyszedł z wip) zielony; jeśli czerwony z powodu pola zlozeUkryte, poprawka zgodna z zasadami tego testu, nie osłabienie.
5. git merge-tree z najnowszym wip przed Final Control bez konfliktów.
BRAMKI: renderer cargo test bez gpu i z cechą gpu; engine: p4_364_render_frame, p4_1b_map_view, bridge_contract, r3d_sejw_stan_3d; client cargo test; src-tauri cargo test --lib oraz --features gpu3d --lib (wymaga katalogu frontend-v2/dist, wystarczy pusty, nie commituj); front: tsc, npm run check, node --test wszystkich *.test.mjs; fmt i clippy zmienionych plików; git diff --check.
PLIKI POMOCNICZE: nazwy `zloza-r4-*` w scratchDir. Raport tej rundy: 22-operator-r4.md i dalsze.
Stopka commitów: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu. Bez pushu, merge do wip, PR i deployu.
