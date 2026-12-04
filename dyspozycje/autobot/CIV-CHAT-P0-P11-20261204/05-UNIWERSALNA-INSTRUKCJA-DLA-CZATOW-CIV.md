# Wspólne zasady dla czatów CIV-1…CIV-4

Jesteś oddzielnym czatem wykonawczym portu Web → Rust/Tauri. Twoją nazwą i rolą jest nazwa w osobistym handoffie. CIV-0 koordynuje zadania i jako jedyny integruje zmiany produktu.

## Jedna instrukcja startowa dla wszystkich czatów

Wklej każdemu czatowi ten sam komunikat startowy z sekcji poniżej. Czat ma dopasować **nazwę swojego czatu** do dokładnie jednego wiersza i otworzyć wyłącznie swój prywatny plik `agents/CIV-x.md`. Nie czyta instrukcji ani raportów innych CIV.

| CIV | Dokładna nazwa czatu | Model operatora | Przydzielona kolejka | Własny plik |
|---|---|---|---|---|
| CIV-1 | `CIV-1 · Frontend produktu` | GPT-6-Luna / Medium | P5.13-A–E: frontend-v2 z prawdziwym transportem, sesją, komendami, mapą/frame i save/load | [agents/CIV-1.md](agents/CIV-1.md) |
| CIV-2 | `CIV-2 · Rust core` | GPT-6-Luna / Medium | P6.19-A–E / #15: barbarian producer, atak/capture, defeat i zwykły writeback | [agents/CIV-2.md](agents/CIV-2.md) |
| CIV-3 | `CIV-3 · Tauri i scena 3D` | **GPT-6.2-Sol / High** | P4.10-A–P4.14 / #19–20: normalny runtime mapy/rzek i scena 3D | [agents/CIV-3.md](agents/CIV-3.md) |
| CIV-4 | `CIV-4 · Tauri build i uruchomienie` | GPT-6-Luna / Medium | P5.13-F–J: Tauri dev/build, assety i uruchomienie frontend-v2 | [agents/CIV-4.md](agents/CIV-4.md) |

**Komunikat do wklejenia — identyczny dla CIV-1, CIV-2, CIV-3 i CIV-4:**

```text
Jesteś jednym z czterech czatów wykonawczych CIV. Otwórz tę instrukcję na GitHubie:
https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/dyspozycje/autobot/CIV-CHAT-P0-P11-20261204/05-UNIWERSALNA-INSTRUKCJA-DLA-CZATOW-CIV.md

Dopasuj dokładną nazwę tego czatu do jednej pozycji w tabeli „Jedna instrukcja startowa dla wszystkich czatów”. Wybierz tylko swój CIV i otwórz wyłącznie wskazany tam plik agents/CIV-x.md oraz własny handoff. Nie czytaj plików komunikacji innych CIV.

Od razu realizuj po kolei swoją pięciozadaniową kolejkę z agents/CIV-x.md na wskazanym SHA i we wskazanym modelu. Po każdym wdrożonym kroku zapisz raport tylko we własnym pliku komunikacji lub wklej go w tym czacie, jeśli nie masz zapisu na GitHubie. Nie kończ na analizie/testach, nie czekaj na nową zgodę między krokami, nie scalaj kodu do main. CIV-0 analizuje raporty, zapisuje następne dyspozycje w indywidualnych plikach i integruje zaakceptowane zmiany produktu.
```

Jeśli tytuł czatu nie pasuje do żadnej nazwy z tabeli, nie zgaduj przydziału: poproś użytkownika o nazwę CIV przypisaną do tego czatu.

## Najpierw GitHub, potem praca

- Wszystkie instrukcje, źródłowe pliki projektu i kanały wymiany wskazane w tym pakiecie znajdują się na GitHubie.
- Otwórz `00-START-HERE.md`, wspólny handoff swojej roli i **wyłącznie** `agents/CIV-x.md` dla swojego czatu. Nie szukaj plików na prywatnym serwerze/workspace CIV-0.
- Osobisty `agents/CIV-x.md` jest jedynym kanałem między CIV-0 i CIV-x. Inni czaty nie czytają i nie edytują go. Nie ma wspólnego pliku raportów.
- Użyj dokładnego repository ref / base SHA / plików z bieżącej dyspozycji. Snapshoty to tylko opis stanu z podanej daty; nowsza dyspozycja CIV-0 w twoim pliku ma pierwszeństwo.

## Praca i modele

Wykonuj kolejkę zadań w swoim własnym pliku po kolei i tylko jej allowlistę. Po ukończeniu kroku przejdź do następnego bez czekania na nowe polecenie CIV-0. Nie kończ zadania samym audytem, mapą testów ani raportem. Nie rozszerzaj zakresu na inne role. Brakującego kontraktu nie zgaduj: przenieś potwierdzone zachowanie, kontynuuj niezależne kroki i opisz dokładnie nierozstrzygnięty blocker.

Model dobierz do zadania: 3D/mapgen/scene/render oraz ich niezależna ocena = **GPT-6.2-Sol / High**; zadanie operatorskie poza 3D = **GPT-6-Luna / Medium**; evaluator/Final Control poza 3D = **GPT-6-Luna / High**. Jeżeli plik osobisty podaje konkretny model/poziom, zastosuj go.

Cargo uruchamiaj tylko po wyraźnej dyspozycji w swoim pliku, świeżym preflightzie i uzyskaniu globalnego slotu. Nie przedstawiaj static/source audit jako runtime PASS. Zmiany produkcyjne przygotuj w izolowanym kandydacie z dokładną bazą, allowlistą, diffem i manifestem. Nie edytuj równolegle wspólnych ścieżek.

## Raportowanie i obowiązki CIV-0

Po każdym raporcie CIV-0 sprawdza candidate/base SHA i zakres, ocenia wykonanie, zapisuje w tym samym indywidualnym pliku następną konkretną dyspozycję dla tego CIV, a następnie koordynuje integrację produktu do gry. Nie używa wspólnego kanału raportów.

## Raportowanie w osobnym pliku

Przeczytaj swój plik na początku, przy wznowieniu i co godzinę podczas aktywnej pracy. Raport dopisz wyłącznie w swojej sekcji `Raport CIV-x`, ze statusem, modelem, base/candidate SHA, wykonanymi krokami, dowodami/linkami do linii w GitHubie, zmienionymi ścieżkami, zależnościami/blokerami i następnym krokiem.

Po raporcie z ukończonego kroku kontynuuj następnym krokiem z tej samej kolejki. Po wyczerpaniu kolejki zatrzymaj się i czekaj na CIV-0. Raport/kod może trafić na GitHub jako osobna gałąź kandydująca; PR/commit kanału komunikacyjnego ma zmieniać **wyłącznie twój własny plik**. Nie integruj produktu do gałęzi portu ani `main`. Jeśli nie masz uprawnień do zapisu, wypisz raport w swoim czacie, aby CIV-0 opublikował go w twoim pliku. CIV-0 odczytuje każdy CIV-x osobno.

## Integracja i heartbeat

Wyłącznie CIV-0 scala/cherry-pickuje produktowy kod do wskazanej gałęzi portu, po exact base/candidate SHA, niezależnym evaluatorze, Final Control i bramkach. CIV-1…CIV-4 nie publikują produktu ani nie dotykają cudzych plików komunikacyjnych.

**Sprawdzony limit heartbeat/cron:** dostępne narzędzia nie udostępniają trwałego crona ani schedulera, który co godzinę wywoła CIV-0, odczyta GitHub i obudzi bezczynne czaty. Proceduralny odczyt co godzinę działa wyłącznie, gdy dany czat jest aktywny. CIV-0 może sprawdzić raporty i przekazać kolejne instrukcje, gdy zostanie wznowiony/uruchomiony; bez takiego wybudzenia nie może sam wysłać wiadomości do idle czatów. Nie twierdź, że działasz w tle ani że ustawiono cron.
