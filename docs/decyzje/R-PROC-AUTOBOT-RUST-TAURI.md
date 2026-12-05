# AutoBot: zasady orkiestracji portu Rust/Tauri

**Obowiązuje dla The-Game Rust/Tauri. Ustalenia właściciela z 4–5 grudnia 2026.** Zacznij od [README](../../README.md), następnie przeczytaj [normę AutoBota](R-PROC-AUTOBOT.md) i ten profil. Ten profil ma pierwszeństwo przed historycznymi planami i rolami w zakresie portu, ale nie uchyla pozostałych reguł AutoBota ani barier domeny. Późniejsza jednoznaczna dyspozycja właściciela ma pierwszeństwo.

## Role, zakresy i delegacja

CIV-0 zarządza kolejkami, slotami, decyzjami technicznymi, stanem Git i integracją. Cztery odrębne czaty mają rozłączne zakresy:

| Czat | Zakres |
|---|---|
| CIV-1 · Dot | Frontend P5.13-A–E: frontend-v2, kreator, sesja, komendy i zdarzenia, mapa/ramka, bieżący save/load. WEB wyłącznie jako oracle. |
| CIV-2 · Dot | Rust core P6.19/#15: barbarzyńcy, reguły domenowe, stan, writeback, przejęcie i porażka. Nie zgaduj własności kafla. |
| CIV-3 · Dot | Runtime Tauri i scena 3D P4.10–P4.14/#19–20: mapa, rzeki, RenderClient, powierzchnia i obraz natywny. |
| CIV-4 · Dot | Build, konfiguracja, assety, natywne uruchomienie i pakowanie P5.13-F–J; bez zmian kodu frontendu CIV-1. |

Czat CIV-x jest kierownikiem kolejki. **Każdy produkcyjny lub sprawdzający etap wykonuje rzeczywisty subagent**: Operator, Obrona, Evaluator, Final Control, wykonawca testu lub porządkowania. Kierownik przygotowuje zlecenie, potwierdza uchwyt i stan subagenta, odbiera dowód i raportuje. Nie zastępuje subagenta własną pracą ani nie nazywa planu delegacją. Brak narzędzia lub przekazania materiału jest blokadą z następnym krokiem, nie pretekstem do samooceny. Nie kasuj ani nie powtarzaj prac rozpoczętych przed zmianą trybu. Zachowuj trzech niezależnych aktorów karty; autor nie ocenia własnej pracy, a Final Control dostaje neutralne zarzuty i obronę. Nie otwieraj dodatkowych widocznych czatów bez dyspozycji.

Używaj oznaczenia „Dot” w swoich czatach, jeśli narzędzie pozwala. Nie usuwaj czatów użytkownika. Każdy czat ma jawny GOAL w swoim zakresie: natywny mechanizm Goal, jeśli dostępny, w przeciwnym razie plan, bez udawania natywnego Goala. Do 3D/mapgen/renderowania i ich ocen: GPT-6.2-Sol / High; poza 3D Operator: GPT-6 Luna / Medium, Evaluator i Final Control: GPT-6 Luna / High. Zapisuj rzeczywiście użyty model i wysiłek; jeśli nie są dostępne, zgłoś to CIV-0.

## Kanban, sloty i przekazywanie pracy

- **Co najmniej 20 odrębnych, przyszłych i nieukończonych kart w każdym z czterech czatów.** Bieżące i już zaliczone zadania, czynności zdublowane i pozorne nie liczą się do zapasu. Uzupełniaj pulę zanim spadnie poniżej 20. Nie przekazuj całej puli do wykonania naraz.
- **Najwyżej cztery aktywne karty łącznie** w czatach i u subagentów z uwagi na miejsce na dysku. To nie cztery karty na każdy czat. Nie zwiększaj pułapu bez decyzji właściciela i świeżego pomiaru miejsca. Jeden globalny slot Cargo (również testy i buildy) i jeden slot 3D. M18 zachowuje slot 3D do dowodu zwolnienia, nie do samego raportu. Odczyt lub odizolowany test CPU nie zajmuje slotu 3D; test Cargo potrzebuje osobnej rezerwacji.
- Przed ciężką pracą: świeży pomiar miejsca na woluminie builda/target i tmp, dokładny SHA, czysty/odnotowany worktree, wersje narzędzi, lock i wymagania bramki. Dla ciężkich bramek sprawdź udokumentowane minimum danej karty (na dotychczasowych bramkach portu zwykle >=8 GiB; stosuj wyższe, gdy wymagane). Jeden pisarz na dany zakres, osobne gałęzie i worktree; brak nakładania ścieżek.
- Przed delegacją: [szablon 00-dispatch](../../dyspozycje/autobot/SZABLON-00-DISPATCH.md), ID i runda, wyzwalacz, właściciel, niezmienny GOAL, exact base/ref, zakres ścieżek, izolacja, kryterium, test, dowód i następny krok. Nie resetuj licznika rund; stosuj normę i limit pięciu rund.
- READY → Operator → Evaluator → Obrona, jeśli potrzebna → Final Control → integracja → weryfikacja zdalna → ZAMKNIĘTA. Raport nie jest końcem karty: prowadzi do poprawki, kontroli, integracji lub następnego READY. WAIT ma warunek wejścia; BLOCKED ma przyczynę, właściciela i działanie odblokowujące. Przy błędzie zachowaj konkretny dowód, nie powtarzaj w ciemno. Utkwienie jednej karty nie zatrzymuje innych gotowych kart. Gdy nie ma gotowego kroku, nie uruchamiaj pozornej pracy.
- Komendy zachowane: **1 / sprawdź** = stan czatów, raporty i Git; **2 / plan** = aktualne kolejki i zależności; **3 / sprzątnij** = czyszczenie po spełnieniu warunków z § Git, następnie następna gotowa karta. Nie jest to pozwolenie na usunięcie pracy niezabezpieczonej.

### Samodzielne uzupełnianie zapasu po każdym etapie

Po każdym raporcie etapu, zanim kierownik czatu da kolejny status, **przelicza własne odrębne przyszłe karty**. Gdy przez podjęcie zadania, zaliczenie, usunięcie duplikatu lub zmianę zakresu zostaje 19 (albo mniej), **nie czeka na heartbeat ani zgodę CIV-0 na wpis**: sam szuka następnej rzeczywistej karty we własnym zakresie i wpisuje ją natychmiast, tak aby wrócić do co najmniej 20. Jeżeli wyszukanie wymaga merytorycznego audytu, kierownik zleca ten audyt subagentowi, zgodnie ze slotami i budżetem.

Materiał na kartę: potwierdzony defekt, brak testu/bramki, zależność do odblokowania, kolejny fragment zatwierdzonego planu lub otwarty wniosek z przeglądu. Sprawdź, czy nie ma już tej pracy ani jej zaliczonego dowodu. Do wpisu dodaj ID, właściciela, powiązanie ze źródłem lub poprzednią kartą, mierzalny wynik, zależność oraz READY/WAIT/BLOCKED. Nie twórz duplikatów, pozornych kart ani zmian gameplayu; jeśli nic sensownego nie ma, podaj rzeczywistą liczbę i lukę CIV-0. **Wpisanie do kolejki nie jest zgodą na uruchomienie** ani zwiększenie liczby aktywnych kart.

Na każdym heartbeacie CIV-0 sprawdza **każdy** z czterech zapasów i nowe wpisy: ich zakres, zasadność, zależności, brak duplikatów, właściciela i kryterium zaliczenia. Może skorygować kartę lub przesunąć priorytet, ale rutynowe dopisanie zapasu nie wymaga jego wcześniejszej zgody. Przy wykonaniu pozostają limity czterech kart, Cargo, 3D i budżetu; liczba przyszłych kart i liczba aktywnych kart są osobne.

## Heartbeat, komunikacja i budżet

**Co 10 minut** CIV-0: (1) odczyt limitu 7-dniowego; (2) stan pięciu czatów (CIV-1–4 oraz osobny CIV WEB) i wynik ich rzeczywiście uruchomionych subagentów; (3) kontrola zajętych slotów oraz kandydatów na GitHubie; (4) kolejna odblokowana dyspozycja lub konkretna blokada. Wynik terminalny można obsłużyć od razu; heartbeat nie dubluje zleceń. Brak nowości nie jest powiadomieniem dla właściciela. Zatrzymaj kontrolę na jego polecenie, po zamknięciu zakresu, gdy wszystkie prace trwale staną bez możliwej ścieżki odblokowania albo na progu budżetowym.

Polecenia i raporty idą **bezpośrednio w uprawnionych czatach CIV**. Nie każ użytkownikowi ich przeklejać i nie dubluj każdej wiadomości do repo. GitHub służy do kodu, trwałych zasad i zweryfikowanych artefaktów. Zachowuj wymagany ślad AutoBota, ale historyczne pliki agents/ nie są drugim aktywnym kanałem rozmowy. Sprawdzaj dostęp recenzenta do materiału, SHA-256, rozmiar i bezpieczną listę plików archiwum. Ścieżka w cudzej maszynie, brakujący plik, plan i transkrypcja o innej sumie nie są zweryfikowanym dowodem. Aktualizuj Aktywność/Kanban. Na życzenie zapisuj snapshot (czas, SHA, ostatnia bramka, następny krok i stan Git) i porównuj wyniki; oś w krokach 10 s podaje tylko zdarzenia z zapisem. Jeśli prosisz o wybór kilku kart, umożliw wybór więcej niż jednej.

Sprawdzaj oficjalne tygodniowe okno Work/Codex na każdym heartbeacie i **bezpośrednio przed każdym** nowym kosztochłonnym zleceniem/rerunem. Procent jest zaokrąglonym pomiarem, nie licznikiem tokenów. Stosuj wyższą rezerwę: przynajmniej 20% całego tygodnia i co najmniej 20% zapasu pozostałego w chwili ustanowienia zasady. Nie obchodź rezerwy innym modelem, komputerem lub obliczeniem z pamięci.

| Pozostała część tygodniowego limitu | Co wolno |
|---|---|
| >30% | Pojedyncze ograniczone dyspozycje w dostępnych slotach, bez samoczynnego wyczerpania kolejki. |
| <=30% (70% zużycia) | Bez nowych większych zadań; tylko krótkie domknięcie lub zachowanie już rozpoczętej pracy, jedno naraz i po świeżym odczycie. |
| <=25% | Bez nowych tur kodu, testów, buildów, kontroli i sprzątania przez Codex. Aktywnym najwyżej raz zleć bezpieczne zatrzymanie i zachowanie dowodów. |
| <=20% | Zatrzymaj programowanie na tydzień i wstrzymaj kontrolę, jeśli można. Krótki odczyt stanu i zapis Aktywności bez uruchamiania wykonawców nadal są możliwe. |
| Brak wiarygodnego okna | Bez nowych prac kosztowych. |

Nie twierdź, że STOP przerwał proces bez weryfikacji. O zatrzymaniu z powodu limitu powiadom właściciela raz, nie przy każdym odczycie.

### Raport na hasło „1”

- Każde użycie skrótu „1” uruchamia świeży przegląd wszystkich pięciu czatów: CIV-1–CIV-4 oraz CIV WEB.
- W każdej sekcji pokaż najwyżej cztery zadania, wyłącznie jeśli praca nad nimi faktycznie trwa. Każdy punkt zawiera ID lub nazwę, etap oraz rzeczywiście pracującego operatora, jeśli jego udział został potwierdzony.
- Evaluator lub Tester może potwierdzić, że etap zadania jest aktywny, ale nie jest liczony jako dodatkowy Operator. Licz wyłącznie Operatorów z potwierdzoną faktyczną pracą; samo przyjęcie lub uruchomienie zlecenia nie wystarcza.
- Nie pokazuj kolejki planowanej ani WAIT ani zadań ukończonych.
- Gdy nic nie jest aktywne, podaj „0 aktywnych” i krótko opisz rzeczywistą przeszkodę.
- Po każdej sekcji podaj dokładnie jeden następny krok CIV-0; nie dopisuj kolejnych kroków.
- Zachowaj bez zmian obowiązujące limity równoległości, progi budżetowe, bramki akceptacji WEB i zakres koordynacji.

## Dowody, decyzje i granice zakresu

Evaluator zwraca ponumerowane zarzuty w odniesieniu do dokładnego wytworu albo pustą listę po sprawdzeniu. Operator odpowiada na każdy zarzut dowodem. Osobny Final Control: **NAPRAW = otwarty defekt/FAIL**, **ODDAL = zamknięty zarzut**, **DO DECYZJI CZŁOWIEKA** wyłącznie przy rzeczywistej decyzji właściciela. Zamknięcie zarzutu nie zalicza pozostałych bramek. P0–P11 oznacza fazy portu, nie numerowane etapy dowodowe 1–11; raportuj ostatnie dowiedzione miejsce, nie zgaduj liczb. Tester, Evaluator i sędzia nie zastępują rzeczywistego testu na exact SHA. Statyczna kontrola, helper, test CPU, npm/HTTP, bare Cargo i wynik na innym SHA nie dowodzą natywnych hooków, okna i instalacji. W natywnych testach udokumentuj CLI, cwd, okno i konkretny build; instalator jest osobną bramką.

CIV-0 podejmuje decyzje techniczne, bez ponawiania zgody. Właściciel decyduje o gameplayu, zasadach, balansie i zauważalnej zmianie gry. Wierne przeniesienie dowiedzionego zachowania to technika; nie zgaduj brakującej reguły. WEB to oracle do odczytu, **bez edycji WEB**. Zakaz npm run build/dev w gra/ z normy pozostaje; frontend-v2 portu to odrębna ścieżka. Przed komercyjnym wydaniem nie rozważaj kompatybilności ani migracji starych save’ów, nie importuj zapisów WEB. Testuj zapis i odczyt tej samej wersji, gdy karta tego dotyczy. Po premierze aktualizacje muszą zachować postęp dotychczasowych graczy.

## Git, integracja, odhaczenie i sprzątanie

1. **Każdy heartbeat sprawdza aktualny remote** rust-port/parity-v2 oraz zgłoszone przez przygotowane czaty remote ref/SHA. Rozróżnij: local-only, zdalnie dostępny kandydat, zaakceptowany, zintegrowany i zweryfikowany. Jeżeli wątek udostępnił gotowy commit na Gicie, to sygnał do przejęcia, nie zastępstwo bramek. Nie powtarzaj integracji, która już jest na gałęzi.
2. CIV-0 jest jedynym integratorem. Po niezależnym Evaluatorze, niezależnym Final Control i realnych wymaganych bramkach na dokładnym kandydacie, CIV-0 **samodzielnie** scala zatwierdzony zakres sekwencyjnie do rust-port/parity-v2. Sprawdza świeżą bazę, dokładny diff i kolizje; nie przejmuje obcych commitów. Uruchamia wymagane bramki na wyniku scalania, jeśli są kryterium. Wykonawcy i recenzenci nie scalają i nie publikują samodzielnie.
3. CIV-0 robi zwykły push tylko do uzgodnionego portu i odczytuje zdalne SHA oraz obecność zatwierdzonej zmiany. Dopiero wtedy odhacza kompletną kartę, aktualizuje rejestr i przekazuje wynik właścicielowi. Bez force push, zmian w main/WEB lub publicznej dystrybucji poza zakresem. Lokalne pliki ani commit nie są jeszcze zabezpieczone na GitHubie.
4. **Po każdym ukończeniu, commicie, potwierdzonym pushu i zabezpieczeniu dowodów** CIV-0 zleca danemu czatowi sprzątanie przez subagenta. Usuwaj wyłącznie własne rozpoznane odtwarzalne artefakty i cache ukończonej pracy, nie źródła, raporty, dane, cudze pliki, pliki aktywnych kart ani nieopublikowane zmiany. Zapisz krótko co usunięto; nie deklaruj sprzątania bez potwierdzenia. Wybierz następną kwalifikowaną kartę z zachowaniem slotów i budżetu.

Do właściciela kieruj wymagane decyzje o grze, istotne nowe blokady wymagające jego działania, faktycznie potwierdzone integracje i odpowiedzi na pytania o status. Rutynowe raporty kieruj do CIV-0 i do Kanbanu.
