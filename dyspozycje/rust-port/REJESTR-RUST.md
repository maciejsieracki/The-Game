# Tauri: rejestr operacyjny CIV1–CIV4

Cel: przenieść grę z Web do Tauri z zachowaniem funkcji i zachowania gry. Ten plik porządkuje odsyłacze, odpowiedzialność, potwierdzone wyniki i następne kroki. Nie powiela planu portu i nie zastępuje technicznego Kanbana AutoBot `the-game-real24`.

## Co już jest na Git

- [Pełny plan Web → Rust/Tauri, P0–P11](https://github.com/maciejsieracki/The-Game/blob/6f7e324fe296912d71951442c7c5ea5cf9a4ba1a/dyspozycje/rust-port/PLAN-PORT-RUST-TAURI-20261020.md#4-graf-faz-i-zadań): etapy, zależności i kryteria. Plan pozostaje źródłem zakresu; daty, dawna obsada i historyczne wyniki nie opisują bieżącego stanu.
- [Podział P0–P11 między CIV1–CIV4](https://github.com/maciejsieracki/The-Game/blob/b820f80ab15a48a10a9a6f9141409b304c070a32/dyspozycje/autobot/CIV-CHAT-P0-P11-20261204/01-PLAN-P0-P11-DISTRIBUTION.md) i [tablica z 4 grudnia](https://github.com/maciejsieracki/The-Game/blob/b820f80ab15a48a10a9a6f9141409b304c070a32/dyspozycje/autobot/CIV-CHAT-P0-P11-20261204/02-COORDINATION-BOARD-SNAPSHOT.md): używać do odzyskiwania historii i właścicieli, nie jako aktualnego Kanbana ani dowodu gotowości.
- [Ledger portu](https://github.com/maciejsieracki/The-Game/blob/main/dyspozycje/rust-port/LEDGER.md): historia przebiegów, nie kolejka bieżąca.
- [Profil Rust/Tauri](https://github.com/maciejsieracki/The-Game/blob/49078c976cfc27964b7eb9c1223baf1ff9ee4343/docs/decyzje/R-PROC-AUTOBOT-RUST-TAURI.md), [norma AutoBot](https://github.com/maciejsieracki/The-Game/blob/49078c976cfc27964b7eb9c1223baf1ff9ee4343/docs/decyzje/R-PROC-AUTOBOT.md) i [wzór 00-dispatch](https://github.com/maciejsieracki/The-Game/blob/49078c976cfc27964b7eb9c1223baf1ff9ee4343/dyspozycje/autobot/SZABLON-00-DISPATCH.md). Ostatnia odczytana baza Rust: `49078c976cfc27964b7eb9c1223baf1ff9ee4343` (12 grudnia 2026).

## Bieżące przekazania

| Tor | Zakres | Ostatni potwierdzony wynik i ograniczenie | Następny krok |
| --- | --- | --- | --- |
| CIV1 | Frontend, rozpoczęcie sesji, zapis i odczyt gry | CIV1-25: zwykły kreator otwiera się w Chromium i przewija. To nie jest połączenie z silnikiem Rust; zachowania wartości `false` jeszcze nie potwierdzono. | Kontynuować rozpoczęty temat, zweryfikować wartości po powrocie do edycji. Katalog testowy nie wystawia pola logicznego, więc potrzebne jest właściwe wejście testowe. Docelowo zwykły Start ma wysłać jedno rzeczywiste `CreateSession` i wyrenderować odpowiedź Rust, bez atrapy. |
| CIV2 | Silnik Rust, dane i zgodność reguł z Web | Punktowa kontrola portu generowania pierwszej mapy gotowa do weryfikacji zastosowania. Ledger i historyczna tablica nie zawierają aktualnej karty READY dla tego testu ani dla danych ofert dyplomatycznych. | Dla zależności seed/map w CIV1-25 potwierdzić właściwą kartę, zależności i bazę. Dopiero potem bramka `seed-map-patch-applycheck-exact-base`: sprawdzić zastosowanie istniejącego patcha dla `rust-port/engine/tests/playable_map_generation.rs`. Cargo jest osobną bramką. |
| CIV3 | Runtime, renderer i karty | CIV3-08, runda 2/5: statyczny Final Control zaliczył kolejne asercje pierwszego heksu i jednostki. Lokalny test-only kandydat `102fb07d79b5a4244c827b181d61ee6bf58ad52e`; patch i manifest zabezpieczono oraz zweryfikowano przez odczyt. CPU/runtime niezmierzone; bez integracji ani pushu kandydata. | Na kwalifikującym się runnerze Rust i po rezerwacji slotu Cargo przetestować dokładnego kandydata. Nie liczyć testów silnika/renderera jako wyniku klienta. Zasób do testu 3D uzgodnić osobno. |
| CIV4 | Integracja Tauri, build i dostarczenie | P5.13-P: nie ma kwalifikującego się bieżącego artefaktu CIV1 z manifestem; historyczny Windows/WebView2 i sam build Vite nie są odbiorem aktualnego Tauri. | Po przekazaniu zaakceptowanego kandydata CIV1, oryginalnego buildu i manifestu sprawdzić statycznie `frontendDist`, `dist/index.html` oraz wskazane ścieżki assetów. Natywny test Tauri to osobna, późniejsza bramka. Nie odbudowywać historycznego artefaktu jako zastępstwa. |

## Zasady aktualizacji i przekazania

CIV-0 uzgadnia zależności; CIV1–CIV4 pozostają właścicielami rozpoczętej pracy. Koordynatorzy zlecają wykonanie subagentom, odbierają dowód i weryfikują przekazanie. Wpis zmienia się na podstawie źródła: ID, etap, baza i dowód, właściciel następnego kroku, blokada lub rezultat. Nie należy przenosić statusów z dawnej tablicy Hermesa ani tworzyć duplikatów pracy, która już ma właściciela.

Przed nowym lub wznawianym przebiegiem potwierdzić kartę z grafem i odczytem w Kanbanie AutoBot oraz zapisać `00-dispatch` przed startem. Brak odczytu to blokada, nie zgoda na wpis wstecz. Operator → niezależny Ewaluator → Obrona tylko przy konkretnych zarzutach → osobny Final Control → integracja po zaliczeniu. Nie oznaczać czynności jako wykonanej bez dowodu ani kontroli źródła jako testu gry. Ta gałąź dokumentacyjna nie zmienia kodu, nie upoważnia do integracji na `main` ani do wdrożenia.

## Pilotaż awaryjny: CIV1-25 / zależność seed/map · próba APPLYCHECK

**Stan:** zamknięta po pojedynczej próbie. Operator, niezależny Ewaluator i osobny Final Control potwierdzili wynik w ograniczonym zakresie. Karta jest jednorazowym zapisem pilotażu i nie nadaje nowego ID w `the-game-real24`.

- **Zgoda i granica:** decyzja właściciela z 12 grudnia, 20:41 PL. To jedna próba dla tej zależności na tej gałęzi dokumentacyjnej. Koordynacja CIV-0; wykonanie oraz niezależne kontrole CIV2, właściciel nadrzędnego tematu pozostaje CIV1. Dalsze tematy nie przechodzą na tę ścieżkę automatycznie.
- **GOAL / kryterium binarne:** wykazać, czy istniejący patch testowy seed/map daje się zastosować do dokładnej bazy `49078c976cfc27964b7eb9c1223baf1ff9ee4343` bez modyfikacji plików. **PRAWDA:** `git apply --check` w odizolowanym i czystym worktree wychodzi 0, patch odpowiada deklaracji i stan drzewa jest taki sam przed i po. **FAŁSZ:** kod wyjścia niezerowy lub rozbieżny stan; rozbieżne wejście albo brak odczytu to BLOCK przed wykonaniem.
- **Wejście, zakres i zależności:** temat nadrzędny `CIV1-25` (brak potwierdzonego natywnego ID); patch testowy 1 682 B, SHA-256 `30295ab60b8bf1c5ffec00f742624a6fcac011c459d149c0b4b7031be2bf6869`. Spodziewana jedyna ścieżka `rust-port/engine/tests/playable_map_generation.rs`. Zależności: zgodne bajty patcha, potwierdzona baza i czysty worktree, odczyt tej karty i kompletny zapis z szablonu przed Operatorem. Nie stosować patcha, nie uruchamiać Cargo, buildu lub GitHub Actions; bez zmian produktu, pushu kandydata, main i wdrożenia.
- **Graf i rozdzielenie ról:** `karta/odczyt + 00-dispatch → Operator (jedno sprawdzenie) → niezależny Ewaluator`. Brak zarzutów → osobny Final Control → odbiór wyniku przez CIV-0. Konkretny FAIL → Obrona tego samego Operatora wyłącznie w zakresie dowodu, następnie niezależna ocena. Rozbieżność lub błąd środowiska → utrwalenie dowodu i STOP; brak automatycznej kolejnej próby. Przyszłe fazy są zablokowane do odczytu wyniku poprzednika. Pilotaż ma limit **jednego wykonania**; historycznych liczników nie zmienia. Zaciągnięcie do dalszych testów i publikacja poza zakresem.
- **Dowód i przekazanie:** dokładny ref i hash wejścia, jeden wynik polecenia z kodem wyjścia, porównany stan drzewa przed/po; osobne werdykty z zakresem. Po faktycznym START lub wyniku koordynator zgłasza go bezpośrednio CIV-0; ten odczytuje i przekazuje legalnego następcę. Raport nie jest testem Rust ani wynikiem produktu.

### Wynik próby — 12 grudnia, 20:52 PL

W izolowanym worktree na dokładnej zadeklarowanej bazie wykonano jedno `git apply --check`. Samo polecenie zwróciło **0**, a drzewo pozostało czyste. Patch ma zadeklarowane 1 682 B i SHA-256, dotyczy tylko wskazanego pliku testowego. Operator, niezależny Ewaluator i osobny Final Control potwierdzili sprawdzenie; kontrole nie powtarzały polecenia.

Ograniczenie śladu: zewnętrzne narzędzie raportujące zwróciło **1**; nie ma osobnego dowodu przyczyny. Odczyt logu i manifestu potwierdza **0 dla samego polecenia**, nie wynik narzędzia raportującego. SHA-256 logu: `c6cd834056325e39226d00512ee7c06b3c3f09d179ced984e1d66ccdeaa33843`; SHA-256 manifestu: `4a28742c3e4d262c64e43198a8612d5ee4910d65464c977df410982c0feda57b`.

To potwierdza stosowalność patcha na sprawdzonej bazie. Nie zastosowano patcha, nie uruchomiono Cargo, kompilacji, testu ani GitHub Actions. Nie zmieniono `main` i niczego nie wdrożono. Kolejny etap wymaga odrębnego dopuszczonego zakresu i środowiska; pilotaż jest zakończony.
