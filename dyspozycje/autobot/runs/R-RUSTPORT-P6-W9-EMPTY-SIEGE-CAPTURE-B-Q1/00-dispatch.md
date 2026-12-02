# W9 B · Przejęcie pustego miasta z rzeczywistej komendy Start

TEMAT: R-RUSTPORT-P6-W9-EMPTY-SIEGE-CAPTURE-B-Q1
RUNDA: 1/5
DATA: 2026-12-02
DOMAIN: GAME
ŚCIEŻKA: B (odrębne role Codex)
MODEL + EFFORT podstawowych ról: Operator, Evaluator, Final Control gpt-6-luna high.

## WYZWALACZ

Final Control A `67b37c4483f5ec127270ae0f26bcc9fcd7bebe6f` i odczyt integracji A `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70` na `rust-port/parity-v2` zamykają kwalifikację machin. #423 wskazał oddzielny krok realnego przejęcia. #422 nadal czeka na natywne Z1, bez aktywnego wykonawcy. W9 B zajmuje jeden slot 3D. W7 i V6 Rust są zapisane na gałęziach i nie uruchamiają równoległego Cargo.

## GOAL

Produkcja Rust po kwalifikowanym `StartSiegeStorm` dla pustego miasta wykonuje atomowe przejęcie zgodne z pinem WEB, z jawnym wynikiem i zdarzeniem stanu, bez sceny ani zmiany licznika startów bitwy.

## BRAMKI

Na WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75` odczytać i utrwalić rzeczywistą ścieżkę `launchSiegeStormFromMap` → `captureCityWithoutBattle` → `applyCityCaptureToMap` / `applyCityCaptureAfterBattle` oraz warunek i moment `consumeReadyMachines`. Rozdzielić machinę gotową od już istniejącej w rosterze, kolejność i ruch na heksie, zmianę właściciela, potrzebne efekty i różnicę względem Finish po bitwie. Obudowa z obserwowalnymi zależnościami może potwierdzić kolejność, pełny kontrakt oprzeć na rzeczywistym wspólnym kodzie podboju lub wykonaniu przypiętego scenariusza.

W Rust poprzedni test realnego mostu ma pokazać zachowany czerwony sygnał zamiast zmiany właściciela. Po implementacji rzeczywisty Start zwraca jednoznaczne zakończenie/przejęcie i wytwarza pojedyncze właściwe zdarzenie ze stanem. Sprawdzić walidację po wojnie i właścicielach, obie legalne ścieżki maszyn, brak własnych machin, brak muru/obcych machin zgodnie z kontraktem tej komendy, pozostałych obrońców jako ścieżkę prawdziwej bitwy, zachowanie odmowy i retry. Po udanym przejęciu nie ma sesji, licznik nieruszony, konsumowane jest tylko Ready właściwego miasta, a zwykli atakujący i mapa odpowiadają konkretnej ścieżce WEB. Po błędzie przygotowania lub zastosowania cały stan i Ready pozostają atomowe. Po sukcesie lub odrzuceniu `SaveGame`/restore zachowuje oczekiwany stan, a ponowienie nie powtarza przejęcia, zużycia ani wydarzenia. Pamiętać o człowiek/AI i brzegach starego zapisu. Nie wprowadzać domyślnego zachowania dla wciąż nieprzeniesionej ścieżki AI–AI lub niejednoznacznych identyfikatorów; ewentualny rzeczywisty brak udokumentować z reprodukcją i zawęzić węzeł do potwierdzonego przypadku.

Przed edycją zapisać pomiar czerwony/ryzyko istniejącego wspólnego API przejęcia. Reużyć je tylko w zakresie zgodnym z WEB, bez nakładania bitewnych efektów lub usuwania sceny z istniejących wywołań. Unikać nowego obowiązkowego wariantu w typie, który konsumenci dopasowują wyczerpująco. Utrzymać JSON i zachowanie normalnego Start w obecności obrońców. Gdy kontrakt konsumenta wymaga obsługi nowego wyniku, potwierdzić, że zwykły klient nie otwiera okna bitwy dla zakończenia bez sceny. Celowane most i klient, mutacja rollbacku/zdarzenia lub zużycia, fmt, Clippy, pełny engine oraz istniejąca bramka klienta jeśli dotknięty publiczny kontrakt. Zachować kody i SHA logów; jedno Cargo. Nie uznawać wąskiego testu jako dowodu rzeczywistego UI Tauri.

## ALLOWLISTA

Wyłącznie powiązane miejsca w `rust-port/engine/src/domain/{playable,siege_battle_apply,city_capture_apply}.rs`, `rust-port/engine/src/bridge.rs`, `rust-port/engine/tests/{p6_k5loop_wiring_b,p6_zdobycie_miasta_a_bridge,p6_w9_unopposed_capture}.rs`, wąski konsument i test w `rust-port/client/src/lib.rs` lub odpowiedni istniejący test klienta, oraz raporty/krótkie dowody w tym runie. Przy potrzebie zmian UI/chrome Tauri, nowych producentów dyplomacji, zmian formatów zapisu lub większej ingerencji rozbić temat na odrębne kwalifikowane węzły po dowodzie. Bez zmian `gra/`, pakowania, wydań i kandydata #422.

## IZOLACJA

Baza `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70`, odrębny worktree `run-w9-b-20261202`, jeden pisarz. Guard przed startem i Cargo: SHA, czystość, brak zdalnego duplikatu, slot i ≥8 GB wolnego. Oddzielny lock roboczy, target i Cargo home. Porównać zmieniane ścieżki z parkowanym #422 bez nanoszenia go na kandydata. Przed rozbudową ponad jedną małą implementacyjną partię dać pomiar i powód podziału.

## REGUŁA PRZECIW SAMOOSZUKIWANIU

Marker `NoDefendersCaptureRequested` potwierdza tylko kwalifikację A. Udane przejęcie wymaga rzeczywistego ownera, stanu, maszyn, zachowania snapshotu, braku sceny i zdarzenia. Samo opakowanie markera albo wywołanie ścieżki Finish sztucznej bitwy nie zalicza B.

## PROCEDURA NAPRAWCZA I OBIEG

Operator → niezależny Evaluator → warunkowa Obrona → niezależny Final Control → integracja po zielonych bramkach. Numerowane braki i korekty w tym samym ID, max 5 rund. Dowód prawdziwej blokady → zapisać i przejść do następnego kwalifikowanego kroku bez równoległego tematu 3D. Produkcyjne wydanie i P11 tylko po odrębnej zgodzie.
