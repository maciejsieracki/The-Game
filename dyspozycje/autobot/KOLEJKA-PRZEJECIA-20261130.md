# Kolejka przejęcia AutoBot — 30 listopada 2026

Punkt odniesienia: `origin/main 380e9de7`, ROBOCZA FALA 944 (`23bb9946`). Ten plik zbiera pracę rozpoczętą, nowe zgłoszenia i odroczone pozycje z przekazania. Statusy opisują ostatni zaobserwowany stan; przed uruchomieniem etapu sprawdzić aktualny `origin/main`, gałąź, wyniki i wolne sloty.

## Przejścia kolejki

1. Kontynuować rozpoczęte cztery tematy do następnego kwalifikującego się etapu. Maksymalnie cztery aktywne tematy łącznie. Dla tej samej sprawy role działają kolejno, zawsze z niezależnym Evaluatorem i Final Control. Obrona odpowiada na konkretne zarzuty.
2. Po każdym wyniku odczytać artefakty i GitHub, uaktualnić status i od razu zlecić następny kwalifikujący się etap. Przy FAIL wrócić do Operatora z listą zarzutów, przy braku niezbędnych danych lub decyzji zapisać blokadę i warunek wznowienia. Raport nie kończy pracy.
3. Po zwolnieniu slotu wybierać nowe tematy według kolejności tabeli oczekujących. Prowadzić najwyżej jeden nowy temat z tej tabeli naraz do zakończenia lub udokumentowanej blokady. Wtedy przejść do następnego uprawnionego tematu, z zachowaniem limitu czterech.
4. Po Final Control i zgodzie wynikającej z procesu: integracja `main` (9), ROBOCZA (10), odczyt zdalnej publikacji i artefaktów (11). Dla diagnoz bez zmiany gry zapisać zweryfikowany wynik i dowód zdalnego odczytu. Każdy istotny wynik częściowy zabezpieczać na gałęzi WIP.
5. Przy braku dostępnego mechanizmu wybudzania kolejkę wykonuje aktywna sesja, po odzyskaniu stanu z GitHuba. Sam plik nie uruchamia procesu.

## Rozpoczęte

| Temat | Stan przy zapisie kolejki | Następna czynność i dowód |
|---|---|---|
| SAVEMAT — macierz zapisu i wczytania | Diagnoza rundy 5 trwa (5). Ocena rundy 4: FAIL (6) | [Diagnostyka e8d08756](https://github.com/maciejsieracki/The-Game/commit/e8d08756) przeszła ścieżkę UI na zredukowanej konfiguracji i objęła jedną turę z dokładną zgodnością po wczytaniu zapisu maksimum ze zredukowanego startu. Przebieg sześciu tur trwa lub oczekuje wyniku. [Wcześniejsza próba B 7c1bd926](https://github.com/maciejsieracki/The-Game/commit/7c1bd926): po wczytaniu 141 modeli miast i 5 tokenów jednostek, stan gry 141 miast i 52 jednostki; pierwsza tura przekroczyła 400 s. [A2/A3](https://github.com/maciejsieracki/The-Game/commit/75f1c40f): 10/10 zgodności po normalizacji i 0/10 bajtowo. Pełna macierz maksimum i drugie ziarno pozostają otwarte. |
| R-WEB-AUTO-INFRA-ROADS-FIRST-FRONTIER-FORTS-Q1 — drogi przed fortami | Ponowny Evaluator PASS (6), Final Control zlecony | [Poprawka 7488ebd7](https://github.com/maciejsieracki/The-Game/commit/7488ebd7) zachowuje inne profile miast w mieszanym układzie i zawęża typy współrzędnych. [Ponowna ocena d8fcf245](https://github.com/maciejsieracki/The-Game/commit/d8fcf245) potwierdziła poprawkę. Następny etap to niezależny Final Control. |
| RIVVAR — generator rzek 1:4:16, Q40 | ZABLOKOWANY, decyzja właściciela Q40 | [Poprawność fda2f6ec](https://github.com/maciejsieracki/The-Game/commit/fda2f6ec) i [wyłączne pomiary 38ee463d](https://github.com/maciejsieracki/The-Game/commit/38ee463d). Niezależna ocena dostępna lokalnie w 95b41708, oczekuje zdalnego odczytu. Możliwości: zachować bazę, wybrać RIVERTREE2, wybrać RIVERS3B albo odłożyć wybór do pomiaru wariantu łączącego drzewo z poprawą ujść i kontrolą proporcji dla każdej gałęzi. Żaden zmierzony wariant nie potwierdza jednocześnie ścisłej struktury drzewa, jakości pokrycia i ujść oraz akceptowalnego czasu na reprezentatywnych mapach. |

## Zakończone i potwierdzone zdalnym odczytem

- **TREASMSG (11/11)**. Final Control PASS [d6447e42](https://github.com/maciejsieracki/The-Game/commit/d6447e42). Opublikowano w [FALI 944, 23bb9946](https://github.com/maciejsieracki/The-Game/commit/23bb9946) i potwierdzono zdalny odczyt. Bieżący [main 380e9de7](https://github.com/maciejsieracki/The-Game/commit/380e9de7) zawiera wpis potwierdzający publikację.
- **SAVEFLAKY**. Integracja i odczyt potwierdzone na [main 380e9de7](https://github.com/maciejsieracki/The-Game/commit/380e9de7). [Final Control c3edda8d](https://github.com/maciejsieracki/The-Game/commit/c3edda8d): PASS-WITH-SCOPE-LIMITS dla zapisu zaplecza po założeniu stolicy. Do main trafiły wyłącznie narzędzie testowe, raporty i wyniki, bez zmiany kodu gry ani osobnej publikacji. Test nie potwierdza obsługi ręcznego okna zapisu, późnej rozgrywki ani limitów IndexedDB. Wrócić tylko po odtworzeniu błędu w warunkach zgłoszenia.

## Oczekujące na kolejny start

Kolejność poniżej odzwierciedla przyjęcie nowych zgłoszeń, potem prace z przekazania. Następny nowy temat to ręczna droga między miastami. Start po zakończeniu albo udokumentowanej blokadzie rozpoczętej Infrastruktury i przy wolnym slocie.

| Kolejność | ID | Stan | Zakres i warunek startu |
|---:|---|---|---|
| 1 | R-WEB-MANUAL-ROAD-CITY-DRAG-Q1 | WAITING 3/11 | W narzędziu Droga przeciągnąć od własnego miasta do drugiego, podejrzeć trasę i po zwolnieniu zlecić legalne odcinki według zwykłych kosztów. [Rejestr](https://github.com/maciejsieracki/The-Game/commit/c2d449a8). |
| 2 | R-WEB-UI-FOOD-TO-TAX-SPICHLERZ-Q1 | WAITING 3/11 | Ręczną zamianę żywności na podatek przenieść do centralnego Spichlerza imperium. Zachować warunek Targowiska, kurs, podgląd, potwierdzenie, rozliczenia i zamianę Pracy w panelu Praca. [Rejestr](https://github.com/maciejsieracki/The-Game/commit/952845bf). |
| 3 | R-WEB-MILITARY-CITY-CAPTURE-RING-Q1 | WAITING 3/11 | Zbrojny podbój miasta ma przekazać heksy należące do jego pierścienia wraz z ulepszeniami. Pokojowe osłony pozostają aktywne. Sprawdzić kapitulację i faktyczną przynależność nakładających się heksów. [Rejestr](https://github.com/maciejsieracki/The-Game/commit/a9540b16). |
| 4 | R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1 | WAITING 3/11, diagnoza | Egipskie miasta 10 mieszkańców wobec 1–3 u gracza przy asymetrycznym ustawieniu kultury/religii. Porównać miasta w podobnym wieku, na wspólnym ziarnie lub w zapisie gracza. Zmierzyć rzeczywiste racje, Szczęście, Porządek, spichlerze i premie. [Rejestr](https://github.com/maciejsieracki/The-Game/commit/7b1ab103). |
| 5 | R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1 | WAITING 3/11, diagnoza | Żelazo, jeden dowódca i brak możliwości zakupu kolejnego. Zweryfikować model w stolicy, Sztukę wojenną, Koszary lub ulepszenie, zasoby, kolejki oraz komunikat. [Rejestr](../REJESTR-PROSB-I-ZADAN.md#2026-11-30--r-web-iron-commander-second-recruit-audit-q1--brak-drugiego-generała-w-żelazie). |
| 6 | R-WEB-POPULATION-GROWTH-CIV-ERA-BALANCE-Q1 | WAITING 3/11, zakres zaakceptowany | Zastosować zaakceptowane grupy 15 cywilizacji, warunek Brąz +1 → Kamień 0 i niezależną premię człowieka według trudności dla nakarmionych miast, także hot-seat. Zweryfikować nieopisane komórki epok przed ich przyjęciem i zachować limity populacji. Powiązane z audytem Egiptu. [Rejestr](../REJESTR-PROSB-I-ZADAN.md#2026-11-30--r-web-population-growth-civ-era-balance-q1--premie-wzrostu-ludności-według-cywilizacji-epoki-i-trudności). |
| 7 | #241 | WAITING, pomiar | Tury 16–30 przy braku żywności, zdrowie wojska, zapis/wczytanie przez interfejs w t3 i t10, zrzuty blokady i gotowej mapy, tooltipy i samouczek. Korzystać z wyników SAVEFLAKY i SAVEMAT, bez powtarzania identycznej próby. Tabela utraty ludności zbędna po Q45=B. |
| 8 | Weryfikacja po SAVESTATEFIX | WAITING, pomiar | Sprawdzić 6 tur po wczytaniu z aktywnym licznikiem cudu AI i okno zapisu między zamknięciem bitwy a wznowieniem AI. Osiągalność problemu kolejek startowych ustalić na wersji z blokadą zapisu przed stolicą. [Raport](../analizy/ZAPIS-STAN-POPRAWKI-2026-11-28.md). |
| 9 | R-BITWA-DEAD-UNIT-DISAPPEARS-Q2 | WAITING 7/11 | Niezależny Final Control po Obronie. Zgłoszenie dotąd nieodtworzone. Rozstrzygnąć dalszą diagnozę na podstawie zapisu lub kroków odtworzenia. AUTO w oblężeniu pozostaje niezmierzone w pełnym przebiegu. [Obrona](runs/R-BITWA-DEAD-UNIT-DISAPPEARS-Q2/30-obrona-claude.md). |

## Zablokowane i odroczone

| Sprawa | Warunek powrotu |
|---|---|
| 24 818 brązu u Inków | Historia zmian zapasu lub zapis umożliwiający odtworzenie. Brak potwierdzonego błędu. |
| +9 857 do puli Pracy | Stan jednej tury z kolejkami i rozchodami. Brak potwierdzonego błędu. |
| Duża cywilizacja i odkrywanie mgły klawiszem F | Zweryfikować aktualny status skryptów D-FOG-F i zakres pomiaru po bieżącej kolejce. |
| REPIN Rust | Osobny dispatch po pracach webowych, z dowodem parytetu oraz odczytem aktualnych wdrożeń. |
| Osobny model muru ceglanego | Pozycja przyszła z przekazania, bez bieżącego dispatchu. |
| #201 — nazwy terenów, oznaczenie ×0 przy soli i koniach | Zweryfikować kontrakt zasobu i stan decyzji w aktualnym repozytorium przed zmianą. |
| Werona — oznaczenie oblegającego | Wstrzymane przez właściciela. Poza kolejką do automatycznego uruchomienia. |

Źródła: [rejestr zgłoszeń](../REJESTR-PROSB-I-ZADAN.md), [rejestr wydań](../WERSJE.md), [wcześniejsza kolejka](KOLEJKA-AKTYWNA-CODEX-20261110.md), [reguły AutoBot](../../docs/decyzje/R-PROC-AUTOBOT.md).
