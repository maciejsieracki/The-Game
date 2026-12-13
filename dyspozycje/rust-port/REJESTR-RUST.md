# Tauri: rejestr operacyjny CIV1–CIV4

Cel: przenieść grę z Web do Tauri z zachowaniem funkcji i zachowania gry. Ten plik porządkuje odsyłacze, odpowiedzialność, potwierdzone wyniki i następne kroki. Nie powiela planu portu i nie zastępuje technicznego Kanbana AutoBot `the-game-real24`.


## Jeden cel projektu i sposób obsługi rejestru

**GOAL projektu:** przenieść uzgodniony zakres The Game z przypiętego Web do natywnego Rust/Tauri, osiągnąć pełny odbiór kryteriów P0–P11 i przygotować zweryfikowany pakiet dla właściciela. Wydanie pozostaje osobną decyzją. **Aktualna linia pracy:** domknąć P0–P7, zaczynając od mierzalnej ścieżki zwykłej „Nowej gry”, bez przesuwania zadań późniejszych przed ich bramki. Cele własne CIV1–4 są wkładami do tego jednego GOAL, a nie osobnymi projektami.

Ten plik jest wspólnym indeksem projektu. Każdy z czterech istniejących czatów czyta całość: własną kolumnę, zależności i dowody innych. Nie tworzyć osobnych równoległych list prawdy. Kanoniczny dispatcher AutoBot pozostaje wykonawczym źródłem prawdy o karcie i slocie; wiąż go z tym samym identyfikatorem w indeksie. Wpis projektu nie zastępuje dostępu do dispatchera. Właściciel toru nie przejmuje oceny własnego wyniku. Stan karty: oczekuje na zależność → gotowa → przydzielona → faktyczny START → odbiór i dowód; blokada ma właściciela i warunek wznowienia. CIV-0 aktualizuje tylko rzeczywiste zmiany, nie kopiuje historycznych wyników na nowy SHA.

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

## Rozszerzenie awaryjne: po jednym następnym kroku CIV1–CIV4

**Zakres zgody:** decyzja właściciela 12 grudnia, 20:58 PL. Wyłącznie cztery wymienione kroki w istniejącym rejestrze Git, po jednym na tor. Domknięty pilotaż CIV2 nie jest powtarzany. Wpisy nie tworzą natywnych kart ani nie zastępują Kanbana przy kolejnych zadaniach.

| Klucz, właściciel | GOAL i dokładne wejście | Bramka PRAWDA/FAŁSZ, granice i zależności |
| --- | --- | --- |
| CIV1-25 / **KATALOG-WEB-ODCZYT**, CIV1 | Sprawdzić możliwość użycia rzeczywistego pola logicznego w próbie kreatora. Kandydat `ef16abceb9226445dabb40159220ab331b19b5b0`; przypięty Web `edb8fb56115e9dec0a58614dfb23ca6173d60c9a`. | PRAWDA: jedno rzeczywiście prezentowane nazwane pole, dokładny plik/blob i zgodny kształt wejścia kreatora; FAŁSZ: uzasadniony brak lub rozbieżność. Wyłącznie źródła odpowiedniego katalogu Web/pól i ich wejścia w `frontend-v2`; nie zmieniać mocka, nie otwierać przeglądarki ani nie powtarzać testu pustego katalogu. |
| CIV1-25 / **SEED-MAP-BRAMKA-TESTU**, CIV2 | Ustalić dokładny, wąski cel Cargo dla zachowanego patcha i sposobu wykrywania testu przez pakiet przy bazie `49078c976cfc27964b7eb9c1223baf1ff9ee4343`. Patch 1 682 B, SHA-256 `30295ab60b8bf1c5ffec00f742624a6fcac011c459d149c0b4b7031be2bf6869`. | PRAWDA: nazwa pakietu, testu, wymagane features/lock i jedno polecenie przyszłej bramki wyprowadzone z aktualnego manifestu; FAŁSZ: nie da się przypisać celu z tych plików. Zależność: zamknięty wynik APPLYCHECK. Czytać wyłącznie powiązane manifesty/lock i zawartość patcha. Nie stosować go, nie powtarzać apply-check ani nie uruchamiać Cargo. |
| CIV3-08 / **ŹRÓDŁA-TOOLCHAINU**, CIV3 | Potwierdzić, czy uprawnione środowisko ma dojście do oficjalnych metadanych toolchainu i indeksu zależności dla kandydata `102fb07d79b5a4244c827b181d61ee6bf58ad52e`, lock SHA-256 `a4bed7493391ee62cc070ec5af0e80bc945f324d51f774ca843bf116fc18e742`. | PRAWDA: odpowiedzi dla oficjalnych metadanych konkretnej wersji Rust i co najmniej pierwszej brakującej zależności, zgodny target i realna izolacja; FAŁSZ/BLOCK: odczyt niedostępny albo zachodzi konflikt z regułami środowiska. Zależność: potwierdzone cache 0/65. Jeden read-only preflight sieci samego runnera, bez obejścia ograniczeń, pobierania pakietów lub binariów, Cargo, GPU lub zajmowania M18. To nie jest wynik testu klienta. |
| P5.13-P / **ODBIÓR-MANIFESTU-CIV1**, CIV4 | Odczytać dostępny tekst manifestu uzupełniającego (2 070 B, SHA-256 `36060786dace9310672121bc8c13dcc27b45d174a1dda392996ef331e300c252`), dotyczącego `ef16abceb9226445dabb40159220ab331b19b5b0`. | PRAWDA: niezależny odczyt zgadza się z sumą/rozmiarem, a lista braków odróżnia częściowy materiał od kwalifikującego buildu; FAŁSZ/BLOCK: różnica albo brak odczytu. Zależność: manifest w prywatnym przekazaniu CIV1. Bez powtórki pobrania binarnego archiwum, bez buildu, Cargo, wymuszania statusu P5.13-P lub testu natywnego. |

**Wspólna bramka przed startem:** każdy tor odczytuje dokładny commit tej sekcji i zapisuje prospektywny `00-dispatch` ze źródłowego szablonu, właścicielem, zakresem, izolacją lub potwierdzonym odczytem i limitem jednego sprawdzenia. Żaden tor nie może wpisywać START wstecz. Maksymalnie jeden bieżący wykonawca na tor; żadnych zmian produktu, `main`, wdrożeń lub płatnych uruchomień.

**Graf obrany dla każdego toru:** karta Git + odczyt + `00-dispatch` → Operator lub Tester → niezależny Ewaluator → odrębny Final Control → odbiór CIV-0. Przy zarzucie obrona wyłącznie zakresu dowodu przez tego samego Operatora, kolejna niezależna ocena; przy BLOCK odnotowanie i STOP bez automatycznej powtórki. Przyszłe fazy są zablokowane do odczytu właściwych poprzedników. Nie resetować dotychczasowych liczników. Dowód: rzeczywisty START, dokładna wersja i źródła, wynik i ograniczenie; właściciel po wyniku zawiadamia bezpośrednio CIV-0, bez czekania na przypomnienie. Ta sekcja nie upoważnia do dalszej próby po zamknięciu opisanego kroku.

### Odbiór czterech kroków — 12 grudnia, 21:11 PL

Każdy z czterech torów miał potwierdzony START oraz oddzielnego Operatora, niezależnego Ewaluatora i osobny Final Control. Poniżej zakres potwierdzony, nie wynik natywnego Tauri:

- **CIV1 — katalog Web:** odczyt statyczny PASS. Pole `village_rewards_enabled` („Chatki z nagrodami”) w dokładnym Web i kontrakt `villageRewardsEnabled` po stronie kreatora są zgodne. Zwykła ścieżka bieżącego kandydata nadal korzysta z pustego katalogu testowego; pole nie jest w niej pokazywane. Bez ponownej próby w przeglądarce ani uruchamiania sesji.
- **CIV2 — cel testu:** odczyt PASS. `civ-engine`, automatycznie wykrywany target `playable_map_generation`; na tej bazie brak śledzonego lockfile'u silnika i zadeklarowanych features. Przyszłe polecenie to `cargo test --manifest-path rust-port/engine/Cargo.toml --test playable_map_generation`, przy osobnej zgodzie na test i zachowaniu nowo rozwiązanego lockfile'u w izolacji. W tej próbie niczego nie stosowano i nie uruchamiano Cargo.
- **CIV3 — źródła toolchainu:** odczyt PASS. Oficjalne metadane Rust oraz indeks pierwszej brakującej zależności zwróciły HTTP 200 na kwalifikowanym do odczytu środowisku. Rust 1.87 to minimum, nie dokładny pin projektu. Nie pobrano pakietów i nie uruchomiono testu; nie zapisano surowych odpowiedzi do niezależnego przeliczenia ich hashy.
- **CIV4 — manifest:** odczyt PASS. Manifest 2 070 B po odtworzeniu końcowego znaku nowej linii zgadza się z deklarowaną sumą. Manifest nie zawiera `dist/index.html`, oryginalnego buildu ani manifestu buildu. P5.13-P pozostaje niezaliczone; nie uruchomiono buildu ani Tauri.

Zakres czterech jednorazowych kroków jest zamknięty. Brak zmian produktu, `main`, wdrożeń i płatnych uruchomień. Kroki po tym odczycie nie są objęte zgodą na pilotaż. Następne użyteczne wejścia: źródło katalogu w zwykłym kreatorze, kwalifikujący środowisko Rust oraz build CIV1 z manifestem dla CIV4.


## CIV1–CIV4 · wspólny cel · 13 grudnia 2026

**Cel wspólny:** w natywnej aplikacji Tauri użytkownik wybiera „Nowa gra”, uruchamia jedną prawdziwą sesję Rust, a pierwsza mapa pokazuje stan zwrócony przez tę sesję. Jedna baza integracji: `rust-port/parity-v2`; punkt uzgodnienia `49078c976cfc27964b7eb9c1223baf1ff9ee4343`. Bez zmian `main`, Web, Roboczej, zasad rozgrywki i bez publicznego wydania. Nie zaczynać od nowa zakończonych prac. Nie zastępować integracji atrapą ani osobnego wyniku Vite odbiorem Tauri.

| Właściciel | Pierwszy krok i wejście | Dowód do przekazania |
| --- | --- | --- |
| CIV1 · CIV1-25 | Odzyskaj i potwierdź dokładny istniejący kandydat kreatora. Uzgodnij z CIV2 minimalny kontrakt zwykłego Startu; potwierdź obsługiwane wejście i zachowanie ustawień, nie udawaj wsparcia brakujących opcji. | Gałąź/SHA, wersja kontraktu i dowód jednego wywołania CreateSession bez atrapy; następnie build frontendu i manifest dla CIV4. |
| CIV2 · zależność CIV1-25 | Podejmij istniejący zakres sesji oraz seed/map. Podaj CIV1 i CIV3 wersję kontraktu wejścia/odpowiedzi oraz wynik lub dokładny brak kwalifikującego się testu zachowanego patcha. Nie powtarzaj zaliczonego apply-check. | SHA, jeden przypadek z ustalonym seedem oraz dowód odpowiedzi prawdziwego Rust: identyfikator sesji i mapa, albo udokumentowana blokada konkretnego kroku. |
| CIV3 · CIV3-08 | Odbierz rzeczywiste wyjście sesji CIV2, wykorzystaj zachowane asercje pierwszego heksu/jednostki. Równolegle zakwalifikuj istniejący kandydat i środowisko renderera, nie testuj na błędnej bazie i nie zastępuj wyniku sesji mapą referencyjną. | SHA, wersja tej samej odpowiedzi, log i pierwsza ramka ze stanem tej sesji; test CPU/statyczny oznacz oddzielnie. |
| CIV4 · P5.13-P | Równolegle przegląd istniejącej konfiguracji `1e6c469211e9f26f65d539cc1e3d01cc1b6193bc` wobec bazy portu: `frontendDist`, build, assety i kwalifikacja środowiska do natywnego odbioru. Nie czekaj z tym na CIV1. Potem odbierz jego dokładny build, manifest i zintegrowany kandydat. | Dopasowane SHA / manifest / wynik natywnego testu „Nowa gra”, bez traktowania samego Vite jako odbioru. |

**Przekazanie i ciągłość:** dla każdej karty utrzymaj jeden stabilny klucz, właściciela, aktualny dowód i następną rolę. Pierwszy odczyt tej dyspozycji zgłoś jako **ACK** (tor, klucz, SHA i następny krok), nie jako START. Przed rozpoczęciem właściwego zadania uzgodnij istniejącą kartę z kanonicznym AutoBot, brak duplikatu, właściwy zasób i prospektywny `00-dispatch`. Dla START podaj wykonawcę, rolę, czas i pierwszą czynność. Po DONE/FAIL/BLOCK przekazanie zdarzeniowo do istniejącej roli; brak odbioru to zator do wyjaśnienia, nie drugi przydział. Niezależny Ewaluator, Obrona przy zarzutach, ponowna ocena i odrębny Final Control pozostają wymagane. Gdy oczekujesz na inny tor, kontynuuj tylko odrębny gotowy krok w tym samym zakresie. Utrzymuj jeden ślad przekazania na Git z wejściem/wyjściem; CIV-0 przejmuje integrację zweryfikowanych rezultatów. Ten wpis nie jest dowodem odbioru, startu ani uzyskaniem dostępu do wykonawców.


### Kontrola przekazania CIV1–CIV4

Pętla przeniesiona z CIV6: **wynik → następna rola → dowód START**. Prowadź jeden aktualny wpis dla danego przekazania i klucza `CIV/temat/rola/próba`. Przypisz konkretną bazę i artefakt, nadawcę, następcę, czas zlecenia, ACK oraz pierwszy dowód działania. Przydział bez START nie jest pracą; następne wznowienie nie może zdublować wciąż aktywnej tury. Po uzyskaniu wyniku przyjmij go od razu: zaliczony zakres do właściwej kolejnej roli, konkretna uwaga do tego samego Operatora w Obronie, potem niezależna reocena i odrębny Final Control. Po prawdziwym BLOCK podaj wyzwalacz i właściciela odblokowania, a wolny tor obsadź tylko inną rzeczywiście gotową pracą. Do integracji trafia dokładny odebrany SHA lub artefakt, nie sam opis postępu.

CIV-0 odbiera terminalne wyniki bezpośrednio z istniejących wątków. Godzinna kontrola ma wychwycić brakujące przekazanie albo gotową, bezczynną kartę; nie jest drugim dyspozytorem i nie oczekuje na nią poprawnie działająca kolejka. Dowód działania zegara to nie samo przebudzenie: w pierwszym kwalifikującym się przypadku muszą być widoczne odczyt poprzedniego wyniku, jedno zlecenie do właściwego istniejącego właściciela, jego ACK i pierwszy krok wykonawcy. Jeśli nie ma gotowego kroku, zapisz dlaczego; nie licz tego jako udanego wznowienia. Nie deklaruj natywnego celu Codex ani pracy bez nadzoru, dopóki brak dowodu, że działa po zamknięciu tury. Profil modeli i limity Rust/Tauri pozostają bez zmian.

**Odbiór wspólnego przebiegu P7:** jedna karta odbioru musi wskazać zintegrowany commit i hash pakietu, wersję kontraktu, seed, zwrócony przez Rust identyfikator sesji oraz pierwszą ramkę Tauri powstałą z odpowiedzi dokładnie tej sesji. Dopisz liczbę wywołań CreateSession (wymagane 1) i niezależny werdykt dla tego pakietu. Cząstkowe testy zapisuj jako dowody etapów, nie jako odbiór całości.


## Cele właścicieli i pokrycie P0–P7 · 13 grudnia

**Pierwszy etap wspólnego GOAL:** pełny odbiór P0–P7 według §4 planu. Pierwszy kamień milowy to jeden zwykły „Nowa gra” → jedna prawdziwa sesja Rust → pierwsza mapa z tej samej sesji w natywnym Tauri. To jeszcze nie oznacza 100% P7: domknąć także zwykłą akcję i turę, stany UI, payloady, restart/odtworzenie, błędne komendy oraz niezależną bramkę P7.10. Nie uruchamiać zakresu P8–P11 na podstawie samego pionowego przebiegu.

| Tor | Cel własny i kolejność prac | Warunek odbioru |
| --- | --- | --- |
| CIV1 | Docelowy frontend i ścieżka użytkownika: odzyskać dotychczasowe prace CIV1-25 / P5.13-A–E; rzeczywisty transport, kreator z obsługiwanymi ustawieniami, stan sesji bez domyślnej atrapy; następnie zwykłe akcje i tura, stany UI, pozostałe ekrany oraz część frontendowa save/load. | Z właściwego pakietu wynik zwykłego Startu i testy ekranów; osobne testy błędów, stanu oczekiwania, responsywności i powrotu do gry. Przekazanie do CIV3 i CIV4 na tej samej wersji kontraktu. |
| CIV2 | Autorytatywny Rust: kontrakt i wynik CreateSession oraz deterministyczna mapa z ustalonego seedu; potem poprawność reguł w kolejności normalnych zależności gry: stan i komendy, jednostki/miasta/tura, AI i pozostałe systemy, zapis/odczyt/replay. Użyć obecnego kodu i testów, nie restartować tematów. | Dla każdej reguły dokładne źródło oczekiwania, stan przed/po i negatywny test; dla wspólnej sesji podać seed, kontrakt, ID i dane zwrócone rzeczywiście z Rust. |
| CIV3 | W natywnym runtime odebrać mapę i pierwszą ramkę tej samej sesji Rust; potem rzeki/warstwy, powierzchnia, assety, tooltipy, interakcja i odtworzenie sceny po odczycie. Korzystać z istniejącego CIV3-08 i testów CPU/GPU, ale odróżniać je od natywnego odbioru. | Natywna pierwsza ramka i działająca klikalna mapa, później interakcyjna kontrola i odtworzenie sceny. Przekazanie do CIV4 na identycznym SHA. |
| CIV4 | Równolegle kwalifikować istniejącą konfigurację i środowisko: P5.13-F–J i odbiór P5.13-P; po kandydacie integrowalnym z CIV1–3 powtarzalny build oraz natywne próby end-to-end. Zebrać bramki P3/P4/P5/P6/P7. | Manifest buildu i dokładny SHA, dowód natywnego przebiegu, osobne błędne przypadki i niezależni Ewaluator/Final Control. CIV4 nie ocenia własnych zmian konfiguracyjnych ani harnessu. |

### Indeks wszystkich kryteriów P0–P7

Identyfikatory są z §4 planu (113 numerów). To mapa pokrycia, nie 113 nowych kart. Przed przydziałem odszukaj istniejące zadanie, zachowaj jego właściciela i dowód, a brak karty odnotuj bez pozorowania wpisu do aktywnego AutoBota. W spornych punktach poniższy właściciel jest właścicielem odbioru danego kryterium, nie automatycznym nowym autorem. Role pomocnicze są dopisywane w istniejącej karcie zamiast kopiowania pracy.

| Faza | CIV1 · frontend | CIV2 · Rust | CIV3 · runtime | CIV4 · bramki i build |
| --- | --- | --- | --- | --- |
| P0, 6 ID | P0.1–2: pin i manifest Web | P0.3–4: inwentarz i referencja Rust | — | P0.5–6: izolacja i dowód uruchomienia planu |
| P1, 18 ID | P1.1, .3–.10, .13, .15–.16: ekrany, źródła, ślad referencyjny | P1.12, .14, .17: dane i odwzorowanie reguł | P1.11: inwentarz assetów i map | P1.2, .18: toolchain i macierz odbioru |
| P2, 13 ID | P2.5–6: kontrakt wywołań i zdarzeń od strony UI | P2.1–4, .7, .9, .11: domena, ID, RNG, save i dane | P2.8: granica adaptera i runtime | P2.10, .12–13: fixtures, pokrycie i niezależna kontrola |
| P3, 13 ID | — | P3.3–7, .9–10: diagnostyka, dane, loader i fixtures | P3.8: assety dostępne w runtime | P3.1–2, .11–13: toolchain, testy danych i niezależna bramka |
| P4, 14 ID | — | P4.1–5: heksy, generator, teren, rzeki i model świata | P4.6–13: render, kamera, picking, selekcja, tooltipy, assety i fixture | P4.14: niezależna kontrola wizualna/interakcyjna |
| P5, 15 ID | P5.1–13: ekrany, obsługa, style, responsywność i transport; config P5.13-F–J zostaje u CIV4 | Wsparcie kontraktu i danych, bez duplikatu karty | Wsparcie widoku mapy, bez duplikatu karty | P5.14–15: porównania i niezależna kontrola; P5.13-P odbiór buildu |
| P6, 24 ID | Wsparcie zwykłych akcji oraz save/load w UI | P6.1–22: reguły i stan silnika, podzielone na istniejące karty | Wsparcie produkcyjnego caller/runtime, bez duplikatu | P6.23–24: macierz testów i niezależna bramka gameplayu |
| P7, 10 ID | P7.3, .5: stany UI i usunięcie atrap | P7.1, .6: komendy i serializacja po stronie Rust | P7.2, .4: eventy i normalne połączenie stanu z mapą | P7.7–10: restart, natywny przebieg, błędy i niezależny odbiór |

**Krytyczna kolejność bez czekania na całą fazę:** równolegle CIV1+CIV2 uzgadniają sesję i wejście, CIV3 domyka przygotowanie prawdziwego renderera, CIV4 kwalifikuje konfigurację/runner. Po pionowym przebiegu domykać pozostałe kryteria P3–P7 przez istniejących właścicieli; P0–P2 pozostają historycznie odebrane dla ich przypiętego zakresu, dopóki nie stwierdzono istotnej zmiany. Niezależne kartoteki weryfikacji nie są wykonywane przez autora. Zmiana planu nie rozszerza uprawnień, dostępności slotów ani warunków AutoBota.

### Kiedy robić nowy PIN Web

**Po pełnym odbiorze P7, bezpośrednio przed startem P8.** Do końca P7 zamrożony jest referencyjny zakres; nie przełączać źródeł w środku trwającej karty. P0 oznacza pierwszy PIN, a P8 zaczyna się od nowego PIN aktualnego `origin/main` Web: dokładny SHA, data, manifest oraz porównanie zmian od poprzedniego pinu. Następnie odświeżyć dotknięte fixtures, kontrakty, dane, assety i scenariusze, przenosić potwierdzone różnice w rozłącznych kartach, a na końcu uruchomić całą macierz parytetu na jednej nowej bazie. Nie nadpisywać Rust hurtowo Web-em; niezmienione wyniki zachować, lecz zweryfikować pełną bramkę P8. Wyjątek przed P7 tylko dla konkretnego niezgodnego fragmentu, który blokuje P7: osobny, jawny REPIN z porównaniem i testem; bez przesuwania całej bazy.

#### Zadanie celu: P8.1 / REPIN-WEB

- **Stan: WAIT.** Odblokowanie dopiero po niezależnym pełnym odbiorze P7 na ustalonym commicie portu, w tym normalnej sesji, mapy, akcji i tury, restartu oraz błędnych komend. Pierwsza mapa sama nie otwiera tego zadania.
- **Właściciel wykonania:** CIV1 (źródła Web i manifest); CIV-0 przyjmuje wynik i koordynuje kolejność. CIV2 odbiera wpływ na kontrakt, reguły i dane; CIV3 na runtime, scenę i assety; CIV4 na fixtures, build i macierz testów.
- **Zadanie:** odczytać bieżące `origin/main` Web, zapisać dokładny SHA, datę, manifest i zakres różnic wobec poprzedniego pinu. Każdą istotną różnicę przekazać raz właściwemu torowi jako aktualizację kodu, kontraktu, danych, assetu lub scenariusza albo udokumentowane «bez wpływu». Nie przestawiać pinu w środku innej próby.
- **Dowód ukończenia:** niezależnie odczytany nowy punkt odniesienia Web oraz porównanie zmian z przypisaniami; po dopasowaniu zmian pełna macierz P8 na dokładnie tej parze wersji. Na teraz nie zmieniać pinu i nie aktualizować Web ani portu w ramach tego wpisu.

### Pokrycie P8–P11 · aktywacja tylko po bramkach

P8 zawiera numery z §4 planu. W P9–P11 plan nie numeruje wszystkich kryteriów, dlatego poniższe oznaczenia po ukośniku to stabilne identyfikatory robocze, a nie nowe fazy ani deklaracja START. Dla każdej rozbieżności najpierw ustal, czy przyczyna leży w UI, silniku, renderingu czy środowisku testowym; nie zakładaj czterech kart na jeden błąd.

| ID/grupa | Właściciel | Zakres i kryterium przekazania | Zależność |
| --- | --- | --- | --- |
| P8.1 · REPIN-WEB | CIV1 | Nowy PIN, manifest, seedy/ustawienia, porównanie zmian i rozdzielenie wpływu. Każdy tor odbiera tylko swoją część, całość widoczna tutaj. | Pełny P7 |
| P8.2–.4, .14 | CIV1 | Start i kreator, cywilizacje i konfiguracje, porównanie ekranów, komunikatów i assetów z nowym pinem. | P8.1 |
| P8.7–.9, .11, .13 | CIV2 | Miasta/ekonomia, tury/AI, walka, zwycięstwo/porażka, porównanie stanu po akcjach. Zmiany tylko przy potwierdzonych różnicach. | P8.1 i właściwy scenariusz; mechanika bitew zgodnie z osobnymi granicami |
| P8.5–.6, .10 | CIV3 | Mapa, ruch/selekcja oraz natywne odtworzenie widoku po zapisie i odczycie; CIV1/CIV2 przekazują stan i kontrakt. | P8.1 i odpowiadająca sesja Rust |
| P8.12, .15–.16 | CIV4 | Macierz błędów, kontrola śladu poprawka→test→dowód→odczyt i przekazanie do niezależnego odbioru pełnego parytetu. Właściciel różnicy ją poprawia. | P8.1–.14; odbiór przez nieautora |
| P9 / KANDYDAT, OCENA, OBRONA, FC, INTEGRACJA | CIV-0 integruje; CIV4 organizuje bramki | Zamrozić dokładne wejścia; niezależna ocena, ewentualna obrona pierwotnego autora i reocena, odrębny FC, dopiero potem uprawniona integracja i odczyt. CIV1–3 dostarczają swoje rozłączne poprawki, CIV4 swoje dowody, nie certyfikuje własnej pracy. | Pełny P8 i właściwe zgody |
| P10 / BASELINE, LATENCY, CPU-RSS, DŁUGA-SESJA, REGRESJE | CIV4: BASELINE i powtórki; CIV3: LATENCY; CIV2: CPU/RSS i długa sesja; CIV1: przebiegi/zachowanie Web | Jeden jawny scenariusz Web/Rust; porównać opóźnienie startu/mapy/akcji, zużycie przy większym świecie, stabilność długich sesji; każdy regres po poprawce powtórnie zmierzyć. | Pełny P9 |
| P11 / PLATFORMY, BUILD, ASSETY, CZYSTY-START, DOSTAWA | CIV4 koordynuje pakiet i odbiór; CIV1 komplet frontendu; CIV2 stan/zapisy; CIV3 pierwsza mapa na docelowych platformach; CIV-0 przekazanie | Potwierdzić docelowe platformy; zbudować pakiet, sprawdzić assety, czystą instalację i uruchomienie, sumy oraz odbiór. Bez samodzielnej dystrybucji. | Pełny P10 i odrębna zgoda właściciela |


### Odbiór wspólnego rejestru i celów · 13 grudnia, 10:41 PL

**CIV1–CIV4 potwierdziły odczyt własnych zakresów i wspólnego celu.** CIV1 i CIV2 uzgodniły indeks P0–P7 na `cc7948b5…`; CIV3 i CIV4 potwierdziły także pełny indeks P0–P11 na `55a57db6…`. Trwałą wersją dla wszystkich jest ten rejestr. Nie potwierdzono żadnego natywnego Goal; ACK nie jest START-em ani potwierdzeniem kompletu aktywnych kart w dispatcherze.

| Tor | Dowód odebrany | Następna zależność do odblokowania |
| --- | --- | --- |
| CIV1 | Cel własny i wspólny, lista istniejących prac przy kreatorze, główna karta CIV1-25. | CIV1 potwierdza exact źródła kandydata `ef16ab…` lub osobno nazywa nowy kandydat na uzgodnionej bazie; CIV-0 potwierdza kartę i slot AutoBot. Bez START. |
| CIV2 | Cel kontraktu i seed/map, rozpoznane kryteria P4/P6/P7 i wąska, już zaliczona kontrola metadanych patcha. | CIV-0: aktualny odczyt karty/slotu; CIV2: runner Rust/Cargo i rzeczywista odpowiedź do CIV1/CIV3. Bez START. |
| CIV3 | Cel runtime, karta CIV3-08 i dostępny lokalny kandydat `102fb07d…`; statycznie potwierdzono brak produkcyjnego połączenia Tauri z RenderClient. | CIV2 przekazuje ID sesji i mapę; CIV-0 potwierdza routing oraz M18; CIV3 przygotowuje natywny dowód. Bez nowego Operatora. |
| CIV4 | Cel buildu i odbioru, P5.13-P; Operator, Ewaluator i Final Control zaliczyli statyczną konfigurację checkpointu `1e6c469…`. | CIV1 dostarcza zaakceptowany Start oraz dokładny build z manifestem; CIV-0 potwierdza kwalifikujący się runner i slot. Brak natywnego odbioru. |

Nie powtarzać zaliczonych preflightów. Nie zamieniać 113 pozycji katalogu P0–P7 w 113 nowych kart. Najpierw potwierdzić istniejącą kartę, jej właściciela, dowód i wykonalnego następcę. P8.1 / REPIN-WEB utrzymuje WAIT.


## Plan wykonawczy i wznowienie CIV1–CIV4

### 1. Co przenosimy z WebDot, a czego nie

Przenosimy: trwały cel i aktualny wpis wznowienia, odbiór zdarzeń zamiast czekania na timer, kolejkę ze stanem dowodów, pojedynczy przydział pod stałym kluczem, niezależne role i zastępstwo z gotowej, niezależnej karty. Rzeczywista próba WebDot o 10:22 obudziła nadzór, nie wykazała wznowienia wykonawcy. Nie traktujemy więc ustawienia zegara, natywnego Goal lub nowego opisu jako naprawy. Nie kopiujemy Webowego minimum paczki, Roboczej, zasad po poziomie 8 i modeli Web. Tauri pracuje na `rust-port/parity-v2` zgodnie z osobnym profilem; najwyżej cztery aktywne karty łącznie, jeden slot Cargo i jeden 3D, M18 wymaga dowodu zwolnienia. Profile modeli zgodnie z normą Rust/Tauri, jawnie, bez przypadkowego dziedziczenia.

- Dot jest CIV-0: rozwiązuje brak przydziału lub materiału, weryfikuje obsadę i odbiór, nie wykonuje zmiany produktowej za operatora.
- Wykonawcy i kontrole: Operator → niezależny Ewaluator → w razie zarzutów ten sam Operator w Obronie → ponowna ocena → osobny Final Control → CIV-0 przyjmuje wynik do integracji. Nie liczyć koordynatora, zadania blokowanego lub wysłanej wiadomości jako pracy.
- Po terminalu zapisz wynik, SHA, kto odbiera i pierwszy dowód działania następcy. Stały klucz `tor/ID/rola/próba`; SHA to dowód, nie nowy przydział. Gdy wątek jest zajęty, nie wysyłaj drugiej pracy. Przy odczycie rozbieżnych stanów uzgodnij wykonawcę i nie nadpisuj nowszego śladu. Godzinny nadzór Tauri to asekuracja, zdarzenia są obsługiwane od razu. Web ma własny odrębny nadzór; nie łączyć obu kolejek.

### 2. Uruchomienie: jeden sprawdzalny ruch przed większą partią

1. **CIV-0 / FLOW-1:** przy terminalu odczytać istniejące wątki i indeks. Dla każdej otwartej karty odróżnić blokadę narzędzia AutoBot od brakującego wejścia lub runnera. Dozwolone jest odzyskanie przez identyfikowalny istniejący kanał: aktualny odczyt/eksport klucza karty, grafu, właściciela, prób i obsady. Zdjęcie historycznej tablicy, wpis na Git i samo odczytanie tury nie wystarczają do potwierdzenia aktualnej pojemności. Jeśli odczytu nie ma, nie uruchamiać produktu; rozdzielić niezależne działania odczytowe i prosić o konkretną informację, nie o kolejny powtórzony preflight.
2. **CIV2 / potwierdzenie przekazania CONTR-READ-1** (bez testu): na `49078c976cfc27964b7eb9c1223baf1ff9ee4343` odczytać dokładny istniejący kontrakt CreateSession oraz GetRenderMap/GetRenderFrame. Oddać CIV1/CIV3 jedną tabelę: komenda, faktycznie obsługiwane wejście i seed, odpowiedź, miejsce powiązania z sesją, przykładowy błąd, pole niepotwierdzone. To koordynacyjny odczyt źródła, nie start karty silnika, nie zajmuje Cargo/M18 i nie zastępuje niezależnego odbioru produktu. Nie uruchamiać Cargo, nie powtarzać apply-check i nie zmieniać plików. Dot odbiera i przekazuje dokładne źródła raz, z żądaniem potwierdzenia od odbiorców.
3. **CIV1 / istniejący CIV1-25:** zamiast czekać bez końca najpierw ustalić drogę do oryginału. Gdy nie da się odzyskać exact `ef16ab…`, nie podstawiać innego commita. Przygotować jako osobny wariant na zdalnym `49078c…`, po potwierdzeniu zakresu, bramek i 00-dispatch, jeden minimalny, wspierany Start oparty na istniejącym kreatorze/transportach. Dowód: na domyślnej ścieżce jedno realne CreateSession, nie mock, wyjątkowe lub brakujące ustawienia pokazane uczciwie; hash buildu i manifest do CIV4.
4. **CIV2 / sesja Rust:** wykorzystać zachowany patch seed/map i wcześniejszy PASS apply-check. Nie zmieniać danych rozgrywki. Wskazać zaakceptowaną kartę, exact worktree z Rust/Cargo, zgodne wejścia i faktycznie wolny slot. Po zatwierdzonej jednej próbie przekazać identyfikator sesji, seed, wersję kontraktu, faktyczną mapę i dowód przypadku ujemnego. Nie zakładać, że wywołanie zwraca wymagany identyfikator, dopóki kontrakt i odczyt tego nie potwierdzą.
5. **CIV3 / istniejący CIV3-08:** zachować exact `102fb07d…` i patch, odróżnić CPU od grafiki natywnej. Użyć odpowiedzi CIV2 i zwykłej ścieżki CIV1; sprawdzić brakujący łącznik Tauri → RenderClient, mapę i pierwszą ramkę tej samej sesji. Dopiero potem interakcja, rzeki, warstwy, powierzchnia i odtworzenie po load. Sprawdzić M18 przed wymaganym przebiegiem 3D.
6. **CIV4 / istniejący P5.13-P:** wykorzystać statycznie odebrany `1e6c469…`; nie powtarzać tej oceny. Po otrzymaniu dokładnego buildu CIV1 sprawdzić `frontendDist`, `index.html`, względne ścieżki oraz hashe wybranych assetów. Po kwalifikacji runnera i slotu natywny przebieg na jednym SHA: Start, odpowiedź Rust, mapa, akcja, tura, restart/odtworzenie, błędna komenda. Dowód ze wspólnym identyfikatorem sesji i niezależnym werdyktem. Gdy brakuje środowiska lub materiału, nie uznawać Vite/CPU za natywny wynik.
7. **CIV-0 / integracja:** odebrać wyniki tylko z powiązanym SHA, kryterium, logiem i zgodną niezależną kontrolą. Zestawić przekazania CIV1–4 na jednej gałęzi portu, bez mieszania gałęzi Web. Zweryfikować remote po dopuszczonym merge. Sprzątać wyłącznie własne odtwarzalne artefakty po potwierdzonym zachowaniu exact źródeł i dowodów. Nic nie publikować poza udzieloną zgodą.

### 3. Kolejność do 100% P7, a potem do P11

- **P0–P2:** zachować udokumentowane odbiory pinu, pakietu referencyjnego i projektu kontraktu; nie powtarzać całych faz. Otworzyć odrębnie tylko konkretny brak istotny dla bieżącego kandydata.
- **P3:** domknąć użycie danych ze źródła i odbiór assetów; odzyskać albo odtworzyć brakujące fixtures na tym pinie; po usunięciu przyczyny wcześniejszego FAIL ponownie przejść rzeczywistą bramkę, nie odhaczać administracyjnie.
- **P4:** po pierwszej ramce domknąć mapę interakcyjną, widoki/tooltipy, assety, fixture i negatywny test wykrywający zastąpienie prawdziwej mapy atrapą; niezależna weryfikacja natywna.
- **P5:** po podłączeniu Startu kolejno odtwarzać ekrany wraz z loading/empty/error/focus i responsywnością. Brać istniejące dowody DOM jako wycinki; złożyć porównania ekran po ekranie dla jednego kandydata i przekazać nieautorowi.
- **P6:** kolejno domykać istniejące karty: stan/komendy → ruch i jednostki → miasta/tury → AI i mechaniki → save/load/replay. Dla każdej reguły test pozytywny, negatywny, stan przed/po i odczyt przez normalny adapter; osobne decyzje o rozgrywce tam, gdzie konieczne. CIV4 organizuje pełną macierz i niezależną bramkę P6.24.
- **P7:** domknąć P7.1–10. Pierwsza mapa to etap pośredni; pełny odbiór obejmuje także akcję, turę, restart, odtworzenie, stany UI i błędne komendy. Jeden odbiór P7 z opisanym wyżej wspólnym SHA, artefaktem, wersją kontraktu, seedem i identyfikatorem.
- **P8–P11:** po pełnym P7 wykonać istniejące P8.1 / REPIN-WEB i odświeżyć tylko potwierdzone różnice. Następnie pełna macierz parytetu, niezależny odbiór i integracja P9, pomiary oraz usuwanie regresji P10, w P11 zweryfikowany pakiet z clean install/run. Wydanie to odrębna decyzja, bez wnioskowania zgody z ukończenia etapów.

### 4. Ewentualny pilotaż Codex Hooks, nie warunek rozpoczęcia portu

[Dokumentacja Hooks](https://learn.chatgpt.com/docs/hooks) opisuje reakcje wewnątrz działającej tury, nie niezależne wznawianie zamkniętego czatu. Jeżeli właściwy host udostępni zatwierdzoną konfigurację, najpierw nieprodukcyjny przykład na jednej istniejącej ścieżce: `SubagentStop` zapisuje fakt zakończenia i wynik do odczytu, nie uruchamia własną ręką kolejnego operatora; `Stop` może raz zgłosić koordynatorowi istniejący gotowy następnik. Potem zapobiec ponownemu wywołaniu (`stop_hook_active`, klucz i limit), honorować BLOCK, brak READY, granicę budżetu i STOP właściciela. Test: odbiór → jeden przydział → dowód START; podwójne zdarzenie nie dubluje pracy; przypadek BLOCK nie powoduje pętli. Nie włączać niezweryfikowanej konfiguracji w czterech sesjach.

[App Server](https://learn.chatgpt.com/docs/app-server) to ewentualny adapter dopiero po potwierdzeniu, że obsługuje dokładnie te sesje i ma zatwierdzony dostęp, nie zastępuje istniejącej kolejki. Nie wprowadzać drugiego serwera/zegara przed próbą zdarzeniową w obecnym środowisku. Długotrwałą autonomię można uznać dopiero po potwierdzonym wznowieniu z zamkniętej tury bez wiadomości Macieja; nie deklarować, że istnieje natywny Goal, hooki lub działający App Server tylko dlatego, że są opisane w dokumentacji.


### Przekazanie CONTR-READ-1 · CIV2 → CIV1 i CIV3 · 13 grudnia

Odebrano ścisły odczyt źródła na `49078c976cfc27964b7eb9c1223baf1ff9ee4343`. Nie wykonano testu ani nowej sesji; poniższe nie zamyka P7 ani nie potwierdza gotowości środowiska do produktu.

| Wywołanie | Dane i wynik | Dowód powiązania / brak |
| --- | --- | --- |
| `create_session` | `contractVersion: 1`, niepuste `requestId`, `params: StartGameParams`; wynik `state` zawiera `sessionId`, ustawienia i mapę. Przy sukcesie `engine_state_changed` niesie ten sam requestId i stan. | Sesja zastępuje `CivEngineAdapter.game`. `sessionId` jest wyliczane z cywilizacji i seedu; nie jest unikalne dla dwóch identycznych startów. |
| `get_render_map` | Bez dodatkowych parametrów; odpowiedź `render_map` ma seed, wymiary, heksy. | Odczytuje aktualną sesję w adapterze, ale nie zawiera `sessionId`. |
| `get_render_frame` | Opcjonalne `seat` i `ui`; domyślnie aktywny fotel i zwykły stan UI. Odpowiedź `render_frame`. Nieznany fotel daje błąd `UnknownSeat`. | Odczytuje aktualną sesję w adapterze i aktualizuje eksplorację mgły; nie ma jawnego `sessionId` w żądaniu ani odpowiedzi. |

Przy `seed = 0` normalizacja do `42`; rozmiar `Mały` daje 6×4, `Standardowy` 8×5 w tej bazie — wartości ze źródła, nie pomiar. Nie traktować przyjmowanego pola DTO jako dowodu, że silnik stosuje je w grze. W Tauri istnieje jeden mutexowany adapter; po mutacji błąd emisji może zostać zwrócony mimo zmienionej sesji. `requestId` identyfikuje operację, nie sesję. Nie ponawiać automatycznie mutacji po takim błędzie. Nie udowodniono podłączenia klienta renderującego w native; rzeki oraz część danych heksa nie są w tej wersji potwierdzonym wynikiem DTO.

**CIV1:** odbierz wariant pojedynczego, osiągalnego Startu i zatrzymania konkurujących rozpoczęć w scenariuszu testowym; rozdziel wynik mutacji od błędu emisji, bez uznawania statycznego odczytu za zmianę gotową do uruchomienia. **CIV3:** potwierdź jak przypiąć mapę i ramkę do tego samego wyniku sesji; token wyliczony z cywilizacji i seedu nie dowodzi tożsamości w przypadku dwóch takich samych startów. Jeżeli tożsamości nie da się wykazać na obecnych wyjściach, zapisz wąską lukę i wspólny przypadek ujemny dla CIV2 przed implementacją. Nie dodawać na tej podstawie kolejnego GOAL ani obchodzić dispatchera.

Odczyt: [typy mostu](https://github.com/maciejsieracki/The-Game/blob/49078c976cfc27964b7eb9c1223baf1ff9ee4343/rust-port/engine/src/bridge.rs#L30-L85) · [operacje i adapter](https://github.com/maciejsieracki/The-Game/blob/49078c976cfc27964b7eb9c1223baf1ff9ee4343/rust-port/engine/src/bridge.rs#L627-L726) · [parametry](https://github.com/maciejsieracki/The-Game/blob/49078c976cfc27964b7eb9c1223baf1ff9ee4343/rust-port/engine/src/domain/playable.rs#L119-L217) · [Tauri IPC i emisja](https://github.com/maciejsieracki/The-Game/blob/49078c976cfc27964b7eb9c1223baf1ff9ee4343/src-tauri/src/lib.rs#L17-L50) · [klient i ramka](https://github.com/maciejsieracki/The-Game/blob/49078c976cfc27964b7eb9c1223baf1ff9ee4343/rust-port/client/src/lib.rs#L359-L402). Poprzedni apply-check nie stanowi runtime; bezpieczeństwo jednego Startu i natywna ramka pozostają przyszłymi bramkami.


### Adapter zarządzania CIV1–CIV4: zdarzenia i zapis wznowienia

Obowiązuje [wspólna mapa zdarzeń AutoBot](https://github.com/maciejsieracki/The-Game-Autobot/blob/487027eaf82a0df9ce72d402b4d9ec2ed71c3e27/.agents/skills/autobot-orchestration/references/03-automatyzacja.md). W Tauri stosujemy ją przez istniejące wątki i ten rejestr, nie przez nową tablicę. Dzisiaj potwierdzono możliwość bezpośredniego wysłania dyspozycji i odebrania końca tury; nie potwierdzono natywnego Goal, uprawnionych Hooks ani App Servera dla tych czterech sesji. Poniżej procedura działa teraz przez odczyt i przekazania CIV-0; konfiguracja nowych mechanizmów to osobny pilotaż, nie warunek kontynuowania dopuszczonych prac.

| Moment | CIV1–CIV4 | CIV-0 i dowód |
| --- | --- | --- |
| Początek lub wznowienie tury | Przeczytaj nową wersję wspólnego rejestru, swoje istniejące ID i ostatnie potwierdzone przekazanie. Nie rozpoczynaj etapów powtórnie. | Uzgodnij aktualną kartę, exact artefakt, wolny slot i ten sam wątek. ACK dyspozycji nie jest START-em. |
| Pierwsza realna czynność | Zapisz aktora, rolę, czas, dokładne wejście i konkretną czynność. | Weryfikuj limit czterech kart łącznie, osobno Cargo i M18/3D. Na przedwczesny „START” bez czynności nie zwiększaj licznika. |
| Wynik lub blokada | Zwróć dokładną wersję lub punkt wejścia, zakres zweryfikowany, brak, właściciela i warunek dalszej pracy. | Po zdarzeniu od razu zleć jedno dopuszczone przekazanie; przy nieznanym doręczeniu uzgodnij stan, przypisz termin i właściciela eskalacji zamiast ponawiać. Blokada Cargo nie wstrzymuje odrębnego odczytu kontraktu. |
| Przed skróceniem i po wznowieniu | Zapisz jeden punkt kontrolny: klucz karty, etap/próba, ostatni dowód, oczekujący ACK, następnik i blokady. Po wznowieniu czytaj świeży stan, nie starsze streszczenie. | Rozlicz zaległe wyniki przed nową kartą. Zachowuj poprzednie wersje i nie duplikuj przydziału przy jednoczesnym przebudzeniu. |
| Koniec tury | Pokaż następny wykonalny krok albo dokładny BLOCK. Jeżeli inny tor ma prawdziwe READY, nie zatrzymuj całego portu. | W tym samym wątku przekaż krok raz. Godzinny nadzór odzyskuje lukę, nie zastępuje zwykłego przekazania. Weryfikuj odbiór i pierwszą czynność, także gdy główny czat nie dostaje wiadomości użytkownika. |

**Próba odbiorowa w toku:** CONTR-READ-1 z planu: wynik CIV2 odebrano, a identyczne źródło skierowano raz do CIV1 i CIV3. CIV3 potwierdził odczyt i nazwał lukę korelacji sesji; odbiór drugiego toru i następny krok należy sprawdzić w wątku. To dowód przekazania roboczego, nie uruchomienia gry ani trwałej autonomii. Następna kwalifikacja ma sprawdzić utratę kontekstu lub zakończenie tury oraz jeden rzeczywisty ponowny START na istniejącym wątku bez wiadomości Macieja. Nie zmieniaj zegara, nie instaluj Hooków i nie traktuj planu jako nowego zezwolenia na produkt.


#### Następstwo CONTR-READ-1 · wspólny kontrakt instancji sesji (do niezależnego odbioru)

CIV1 i CIV3 potwierdzili odbiór i wymaganie korelacji. CIV2 przedstawił propozycję jako uzupełnienie istniejącej zależności CIV1-25 / ustaleń CIV1-26, a nie drugą kartę. Zachować istniejące `sessionId` dla danych gry i `requestId` dla operacji. Nowy nieprzezroczysty `sessionInstanceId` ma pozwolić odróżnić kolejne udane starty także przy tym samym seedzie i tej samej cywilizacji.

- `CreateSession`: jawne `expectedSessionInstanceId` dla stanu zastanego; osobno zdefiniować pierwsze wywołanie bez aktywnej sesji (jawne `null`, nie pomylone z brakiem pola). Porównanie, walidacja, utworzenie i podmiana pod tą samą blokadą. W przypadku niezgodności brak mutacji. Odpowiedź i zdarzenie niosą ID nowej instancji i `requestId`.
- `GetRenderMap`/`GetRenderFrame`: żądanie z identyfikatorem instancji, pod tą samą blokadą sprawdzenie i budowa odpowiedzi z tym samym ID. Niepasujące ID → `StaleSession`, bez odczytu lub zmiany cudzej instancji; zachować istniejące działanie poprawnego odczytu ramki.
- Błąd emisji po zatwierdzonej mutacji: wynik jawnie rozróżnia zatwierdzoną sesję (jej ID, `committed: true`) od błędu dostarczenia zdarzenia. UI uzgadnia przez odczyt, nie powtarza mutacji. W wersjonowaniu mostu nie zmieniaj milcząco znaczenia starych pól.
- TEST A: zwykły Start → dokładnie jeden invoke, ten sam identyfikator instancji sesji aż do pierwszej natywnej ramki. Drugi klik w trakcie → busy, liczba mutacji 1. TEST B: dwa identyczne starty ze zdarzeniem A dostarczonym po B; stare zapytania/odpowiedzi odrzucone, obraz B pozostaje. TEST C: emisja po mutacji zakończona błędem bez retry. Oddzielny dowód pierwszego pionowego przebiegu nie zamyka współbieżności, restartu ani pełnego P7.

Następny krok: odrębny odbiór kompatybilności i testowalności zapisu przed implementacją, właściciel odbioru CIV4, źródło kontraktu CIV2, odbiorcy CIV1 i CIV3. To projekt kontraktu, nie otwarta bramka wydania, produktowy START, aktor Cargo/M18 ani dowód wykonania któregokolwiek testu.


### 00-dispatch · CIV1-25 / PILOT-START-TAURI / Operator / R1

**Zakres zgody:** Maciej zatwierdził 13 XII o 11:13 PL jeden pilotaż CIV1. Tylko ten klucz, jedno aktywne stanowisko wykonawcze, kontrola niezależna po zakończeniu autora, bez wdrożenia. Awaryjne odnotowanie przydziału i kolejnych potwierdzeń odbywa się w tym rejestrze na Git wyłącznie dla tej próby; nie tworzy drugiej natywnej kolejki, nie zmienia stałego profilu i nie daje innym kartom zgody na start. Po wyniku i kontroli zamknąć ten tryb, zamiast odpalać kolejny pilot.

**Odpowiada:** CIV1 prowadzi; pracę wykonuje osobny Operator zgodny z aktualnym profilem Rust/Tauri (Luna Medium dla tego nie-3D zakresu). CIV-0 odbiera. Po zakończeniu, osobno, niezależny Ewaluator, a po jego PASS odrębny Final Control (profile według normy). Nie łączyć autora z kontrolą, nie uruchamiać ich równocześnie w tym pilotażu i nie przejmować gry w głównym wątku.

**Exact baza / gałąź:** `49078c976cfc27964b7eb9c1223baf1ff9ee4343` → `civ-rust/civ1-25-start-pilot-20261213`. To jawny nowy kandydat na zdalnym porcie, nie odtworzenie `ef16ab…`. Wymagany własny zapisowalny worktree i odczyt zgodnego HEAD przed startem; nie używać cudzego drzewa, nie resetować lokalnej pracy. Budżet Work/Codex 82% przy odczycie 11:13; sprawdzić aktualną granicę przed ciężką pracą. Bez Cargo, M18, instalacji, płatnych zasobów, wypchnięć/merge na główną gałąź, Web lub Roboczą.

**Goal:** w zwykłym desktopowym przebiegu kreatora jeden klik Start wywołuje istniejące `CreateSession` przez prawdziwy transport Tauri, a frontend przyjmuje wynik zwrócony przez Rust. Użyj istniejącego kreatora i transportu; jawna atrapa może pozostać tylko w osobnym trybie developerskim, nie jako domyślny Start desktopu. Pierwsza mapa i pełne P7 nie są w tej próbie kryterium odbioru.

**Allowlista:** `src-tauri/frontend-v2/src/main.ts` i minimalnie niezbędne moduły `src-tauri/frontend-v2/src/controller/` oraz istniejący punkt montażu `src-tauri/frontend-v2/src/ui/` (nie rozbudowywać katalogu ustawień). Dopuszczone wyłącznie odpowiadające testy frontendowe w istniejącym harnessie wewnątrz `src-tauri/frontend-v2/`. Bez zmian `rust-port/`, `src-tauri/src/`, konfiguracji Tauri i skryptów wydania. Nie zakładaj, że osobny checkpoint konfiguracji CIV4 jest już w bazie; natywny shell w docelowej konfiguracji pozostaje odrębną bramką.

**Dowód dodatni i ujemny:** na normalnym wejściu kreatora sprawdzić wejście obsługiwane przez obecną wersję Rust i dokładnie jeden invoke desktop; po sukcesie użyć jego odpowiedzi, nie danych mocka. Drugi równoczesny klik nie ma drugiego invoke ani kolejki. Jeżeli po wywołaniu wystąpi błąd emisji, nie ponawiać mutacji. Nowy `sessionInstanceId`, korelacja mapy/ramki i kompatybilność nowego kontraktu nie są częścią tego niewielkiego pilotażu; nie obejmować ryzykowanego kodu backendu. Użyj dostępnego kwalifikowanego frontendowego testu i zachowaj dokładną komendę, exit, wynik oraz brakujące pomiary. Oddziel test na przechwyceniu wywołania od prawdziwego natywnego uruchomienia. Jeżeli exact runner/build nie jest dostępny, nazwij BLOCK; nie dopisuj PASS.

**Następstwa:** Operator zwraca prawdziwy START (aktor, czas, pierwsza czynność), listę plików, SHA kandydata i dowody. Kandydat może być zabezpieczony tylko na powyższej oddzielnej gałęzi zgodnie z pilotażem. CIV-0 po DONE przekazuje dokładny SHA do niezależnego Ewaluatora, po jego PASS do odrębnego Final Control. Przy zarzucie stosuj tę samą kartę, bez resetu; dodatkowy ruch poza przyjętym zakresem tylko po nowej dyspozycji. Brak uprawnionego środowiska lub modelu → BLOCK z właścicielem i nie podejmuj nowej pracy. Żadnej integracji lub wdrożenia na podstawie tej karty.

**Odbiór próby 13 XII, 11:28 PL: BLOCK przed edycją.** Operator Luna Medium zaczął o 11:16 PL i potwierdził czyste, odizolowane drzewo, HEAD `49078c976cfc27964b7eb9c1223baf1ff9ee4343`. Zdalna gałąź po odczycie wskazuje nadal ten sam SHA. Domyślny kreator w `frontend-v2` pobiera cywilizacje i ustawienia z atrapy; istniejący `CreateSession` nie daje kreatorowi prawdziwego katalogu. Nie podstawiono danych przykładowych, nie zmieniono plików, nie było testu, kandydata, niezależnej oceny ani wdrożenia. Awaryjne wykonanie zakończone po tej jednej próbie. Właściciel brakującego wejścia: CIV2, w swoim stałym zakresie uzgadnia z CIV1 źródło katalogu i ustawień działające z istniejącym `CreateSession`. Bez ponownego dispatchu pilotażu i bez zaliczenia P7.


### AUTOBOOT-TAURI/ADOPT · 13 grudnia

**Punkt wejścia CIV1–4:** [skill AutoBot Tauri](../../.agents/skills/autobot-tauri/SKILL.md), zweryfikowany plik `028122ed1eb0108a09f2c0aa02cb9be87d96b537`. Jest to projektowa instrukcja na gałęzi rejestru, nie potwierdzenie automatycznego wykrycia w otwartych sesjach ani nowy dispatcher. Rdzeń: [AutoBot i Orkiestracja, pin 6eb79e8](https://github.com/maciejsieracki/The-Game-Autobot/blob/6eb79e8f6c033bab8bd5cee60ba4a29369297792/.agents/skills/autobot-orchestration/SKILL.md), `SKILL.md` blob `403d6fee4d32bbf682ce3d2c6dc43e402fe49cfb`. Odczytać referencje 02/03/04 i [profil Rust/Tauri](https://github.com/maciejsieracki/The-Game/blob/49078c976cfc27964b7eb9c1223baf1ff9ee4343/docs/decyzje/R-PROC-AUTOBOT-RUST-TAURI.md), nie profil Web. Wspólny GOAL i odpowiedzialności bez zmian. Po Obronie następuje niezależna reocena przed odrębnym Final Control. BLOCK/WAIT zachowuje to samo ID, właściciela, miejsce i bramkę; pracuj nad przeszkodą w tym ID lub nad już otwartym niezależnym torem. Limit globalny i modele pozostają zgodne z Tauri. Odczyt pinu, ACK, START z pierwszą czynnością i wynik to różne dowody.

**Odbiór 4/4:** CIV1 odniósł zasady do zamkniętego pilotażu i czeka na kontrakt kreatora; CIV2 potwierdził brak odczytu i rezerwacji w `the-game-real24` oraz odpowiedniego Operatora; CIV3 zachowuje CIV3-08 i M18, przygotował kryterium korelacji bez Cargo/3D; CIV4 wskazał zależny odbiór P5.13-P i potwierdził brak zainstalowanego projektowego pakietu. To cztery odczyty i zastosowanie zasad nadzoru, nie cztery START-y wykonawców. Działający odczyt przez ten rejestr nie dowodzi automatycznego wykrycia przez klienta. CIV-0 pilnuje przez istniejący zegar; bez drugiego dispatchera, automatyzacji i wyjątków od uprawnień.

**CIV1-CATALOG-SOURCE/R1 · nowe potwierdzone wejście CIV2:** na bazie `49078c976cfc27964b7eb9c1223baf1ff9ee4343` uporządkowana projekcja identyfikatorów, nazw oraz epok startowych cywilizacji w plikach Rust `rust-port/engine/data/civs.json` i Web `gra/data/civs.json` zgadza się w 15/15 rekordach. Pliki `e-start-params.json` w tych katalogach mają identyczny blob `2186f87f102275eb2b72c2f95d6c413018fec6a7`. Nie brakuje źródłowych plików: brakuje autorytatywnego przekazania ich do zwykłego kreatora przed sesją oraz ustalenia, które parametry faktycznie respektuje istniejący `CreateSession`. Nie zaliczono pracy kodowej ani testu produktu. Następny krok w tym samym ID: CIV2 uzgadnia z CIV1 minimalny kontrakt i test bez atrap po odzyskaniu routingu. Nie ponawiać zakończonego pilotażu.
