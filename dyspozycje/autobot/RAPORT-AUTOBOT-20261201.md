# Raport AutoBot — 1 grudnia 2026

Stan potwierdzony na GitHubie: `main 9c67e2e7`, ROBOCZA **FALA 945**, publikacja `80d46616`, MD5 `23cb725a8557965f283f83882be5695a`. [Rejestr wersji](https://github.com/maciejsieracki/The-Game/blob/9c67e2e7/dyspozycje/WERSJE.md) · [Kolejka](https://github.com/maciejsieracki/The-Game/commit/ed0ebb2d)

## 1. Gotowe do integracji lub wdrożenia

- **R-WEB-AUTO-INFRA-ROADS-FIRST-FRONTIER-FORTS-Q1** — **zdeployowane, 11/11**, FALA 945, MD5 `23cb725a8557965f283f83882be5695a`. Infrastruktura łączy miasta drogami przed budową fortów i posterunków. Po drogach dobiera po jednej fortyfikacji na podstawie przyrostu terytorium. Profile pozostałych miast działają niezależnie. Kontrola końcowa i ponowne testy po integracji przeszły, a trzy artefakty zgadzają się ze zdalnym odczytem. Interfejs na żywo pozostaje niesprawdzony. Brak dalszej bramki wydania. [Potwierdzenie](https://github.com/maciejsieracki/The-Game/commit/9c67e2e7)

## 2. W trakcie — Operator

- **R-WEB-MAP-RIVER-HYBRID-Q40** — aktywny Operator, potwierdzony etap **3/11**. Właściciel zdecydował połączyć warianty 2 i 3. Zapisano kryteria wariantu łączonego. Kolejna bramka to wynik testów hierarchii, pokrycia i ujść, następnie niezależna ocena. [Dispatch](https://github.com/maciejsieracki/The-Game/commit/95fc78a8)
- **R-WEB-MANUAL-ROAD-CITY-DRAG-Q1** — aktywny Operator, potwierdzony etap **3/11**. Wdraża przeciąganie od własnego miasta do drugiego w narzędziu Droga, z podglądem i zleceniem odcinków według zwykłych kosztów. Kolejna bramka to kandydat z pokryciem przeciągnięcia i walidacji odcinków. [Zgłoszenie](https://github.com/maciejsieracki/The-Game/commit/c2d449a8) · [Dispatch w kolejce](https://github.com/maciejsieracki/The-Game/commit/3b7b5eac)
- **R-WEB-POPULATION-GROWTH-CIV-ERA-BALANCE-Q1** — aktywny Operator, potwierdzony etap **3/11**. Zaakceptowane premie Kamień/Brąz/Żelazo: +1/+2/+3 p.p. dla 11 cywilizacji, +2/+3/+4 p.p. dla Egiptu, Chin, Harappy i Sumeru. Osobna premia człowieka Łatwy/Normalny/Trudny to +2/+1/0 p.p. w wyżywionych miastach, także w hot-seat. Kolejna bramka to kandydat i testy wszystkich grup, epok i trudności. [Aktualizacja zakresu i start](https://github.com/maciejsieracki/The-Game/commit/ed0ebb2d)

## 3. Operator zakończony — czeka na Evaluatora

— (brak)

## 4. W trakcie — Evaluator

— (brak)

## 5. Evaluator zakończony — czeka na kontrolę końcową lub integrację

— (brak)

## 6. Czeka na Operatora — gotowe do dispatchu

- **R-WEB-UI-FOOD-TO-TAX-SPICHLERZ-Q1** — zarejestrowane, **3/11**. Przeniesienie ręcznej zamiany żywności na podatek do Spichlerza imperium, z zachowaniem Targowiska, kursu i rozliczeń. Kolejna bramka to Operator po zakończeniu lub udokumentowanej blokadzie ręcznych dróg. [Zakres](https://github.com/maciejsieracki/The-Game/commit/952845bf)

## 7. Zapomniane — do dispatchu

- **R-WEB-MILITARY-CITY-CAPTURE-RING-Q1** — zarejestrowane, **3/11**. Właściciel zaakceptował transfer pierścienia po podboju przy zachowaniu pokojowych osłon. Do domknięcia przed dispatchiem: przypadki kapitulacji oraz faktycznie należące do miasta heksy przy nakładaniu granic. [Zakres](https://github.com/maciejsieracki/The-Game/commit/a9540b16)
- **R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1** — zgłoszenie diagnozy, **3/11**. Potrzebne porównanie miast w podobnym wieku na wspólnym ziarnie lub z zapisu, z pomiarem racji, Szczęścia, Porządku i spichlerzy. Kolejna bramka to odtworzenie scenariusza i ocena wpływu przyjętej matrycy. [Zakres](https://github.com/maciejsieracki/The-Game/commit/7b1ab103)
- **R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1** — zgłoszenie diagnozy, **3/11**. Zweryfikować przypadek drugiego dowódcy w Żelazie ze Sztuką wojenną, Koszarami lub ulepszeniem, zasobami i kolejkami. Kolejna bramka to odtworzenie i ustalenie, czy komunikat zgłasza rzeczywistą blokadę. [Rejestr](../REJESTR-PROSB-I-ZADAN.md)
- **#241** — oczekujący pomiar bez potwierdzonego startu Operatora. Tury 16–30 przy braku żywności, zdrowie wojska, zapis i wczytanie przez UI, tooltipy i samouczek. Bramka: osobny dispatch uwzględniający zachowane wyniki SAVEFLAKY i SAVEMAT. [Kolejka](https://github.com/maciejsieracki/The-Game/commit/ed0ebb2d)
- **Weryfikacja po SAVESTATEFIX** — oczekujący pomiar bez potwierdzonego startu Operatora. Bramka: wyznaczyć scenariusz sześciu tur po wczytaniu z aktywnym licznikiem cudu AI oraz zapisu przed wznowieniem fazy AI. [Kolejka](https://github.com/maciejsieracki/The-Game/commit/ed0ebb2d)

## 8. Świadomie odłożone

- **Werona — oznaczenie oblegającego** — poza automatyczną kolejką decyzją właściciela. Wznowienie po jego poleceniu. [Kolejka](https://github.com/maciejsieracki/The-Game/commit/ed0ebb2d)
- **Duża cywilizacja i odkrywanie mgły klawiszem F**, **REPIN Rust**, **osobny model muru ceglanego**, **#201 — nazwy terenów i oznaczenie ×0** — pozycje odłożone w przekazaniu. Potrzebują osobnych kontraktów i potwierdzenia aktualnego zakresu. [Kolejka](https://github.com/maciejsieracki/The-Game/commit/ed0ebb2d)

## 9. Otwarte ABC

— (brak). Q40 i decyzja o macierzy wzrostu mają rozstrzygnięcia. W SAVEMAT jest blokada, a nie zarejestrowane pytanie ABC.

## 10. Playtesty

— (brak wpisu „Playtest — na co patrzeć” dla FALI 945). [Rejestr wersji](https://github.com/maciejsieracki/The-Game/blob/9c67e2e7/dyspozycje/WERSJE.md)

## Brak dowodu / nie zgaduję

- **R-WEB-SAVE-LOAD-MATRIX-Q1** — **WSTRZYMANY, 6/11, niezależny Evaluator FAIL w rundzie 5/5**. Wyniki A/A′ dla 4242: 0/10 porównań bajtowych. Brak pary dla ziarna 7 i sześciu tur po wczytaniu przez UI na maksimum. Ograniczony dowód 6/6 po bezpośrednim wczytaniu oraz pomiar renderu są zachowane. Kolejna bramka to rozstrzygnięcie po wyczerpaniu rund, zgodnie z C-053. Ocena nie domyka wymogu trzech niezależnych głosów dla zapisu i wczytania. [Ocena](https://github.com/maciejsieracki/The-Game/commit/f3cc9830) · [Dowód częściowy](https://github.com/maciejsieracki/The-Game/commit/c7b6ace07)
- **R-BITWA-DEAD-UNIT-DISAPPEARS-Q2** — zachowany etap Obrony **7/11**, zgłoszenia dotąd nie odtworzono. Bramka to niezależny Final Control oraz zapis lub kroki odtworzenia do dalszej diagnozy. [Obrona](runs/R-BITWA-DEAD-UNIT-DISAPPEARS-Q2/30-obrona-claude.md)
- **24 818 brązu u Inków** oraz **+9 857 do puli Pracy** — brakuje dowodu, że wystąpił błąd. Do wznowienia potrzebna historia zapasu albo zapis z kolejkami i rozchodami tury. [Kolejka](https://github.com/maciejsieracki/The-Game/commit/ed0ebb2d)

### Jawny routing ról Codex

Obowiązujący §1a wskazuje jawne `gpt-6-luna / high` dla Operatora, Evaluatora i Final Control, bez narzucania ustawień orkiestratorowi lub zmiany routingu Obrony. Raporty ról `c813ef5ad`, `d8fcf2455`, `f3cc9830` oraz dokument dispatchu `95fc78a8` potwierdzają rolę i stan pracy, ale same nie potwierdzają parametrów wywołania ani efektywnego modelu. Weryfikacja ustawień poszczególnych ról wymaga śladu każdego jawnego wywołania. [Reguły §1a](https://github.com/maciejsieracki/The-Game/blob/9c67e2e7/docs/decyzje/R-PROC-AUTOBOT.md#1a-jawny-model-dispatchu-codex)

Odczyt jawnych wywołań przez orkiestratora potwierdza ustawienie `gpt-6-luna / high` dla następujących ról Codex:

| Rola | Wywołania z jawnym ustawieniem |
| --- | --- |
| Operator | Cztery pierwsze tematy: zapis po stolicy, podpowiedzi Skarbca, macierz zapisu i wczytania, pomiary wariantów rzek. Trzy aktywne tematy raportu: hybryda rzek, ręczne drogi, premie wzrostu. |
| Evaluator | Ponowna ocena dróg przed fortami, ocena zapisu po stolicy, ocena rundy 5 macierzy, ocena wariantów rzek oraz ponowne uruchomienie oceny podpowiedzi Skarbca. |
| Final Control | Drogi przed fortami, zapis po stolicy i podpowiedzi Skarbca. |

Pierwsze wywołanie Evaluatora Skarbca odziedziczyło konfigurację. Zostało przerwane przed werdyktem, a niezależną ocenę wykonano po uruchomieniu z jawnym ustawieniem. Subagenci odczytu i raportu, rejestracji, analizy Egiptu oraz publikacji odziedziczyli konfigurację. Brak danych do potwierdzenia ich faktycznego modelu.

Przekazanie z poprzedniej sesji wskazuje czterech Operatorów Haiku. To deklaracja z przekazania. Nie ustala modelu Evaluatorów lub Final Control poprzedniej sesji. Powyższy odczyt dotyczy ustawień wywołań Codex. Brakuje niezależnej telemetrii wykonania modelu dla poszczególnych przebiegów.
