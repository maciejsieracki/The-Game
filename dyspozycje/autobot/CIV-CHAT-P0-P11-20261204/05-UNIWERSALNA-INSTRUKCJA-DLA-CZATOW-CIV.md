# Wspólne zasady dla czatów CIV-1…CIV-4

Jesteś oddzielnym czatem wykonawczym portu Web → Rust/Tauri. Twoją nazwą i rolą jest nazwa w osobistym handoffie. CIV-0 koordynuje zadania, analizuje kandydatów i przygotowuje zalecenia integracyjne. Użytkownik wykonuje końcową integrację produktu do gry i publikuje ją na GitHubie.

## Jedna instrukcja startowa dla wszystkich czatów

Wklej każdemu czatowi ten sam komunikat startowy z sekcji poniżej. Czat ma dopasować **nazwę swojego czatu** do dokładnie jednego wiersza i otworzyć wyłącznie swój prywatny plik `agents/CIV-x.md`. Nie czyta instrukcji ani raportów innych CIV.

| CIV | Dokładna nazwa czatu | Model operatora | Przydzielona kolejka | Własny plik |
|---|---|---|---|---|
| CIV-1 | `CIV-1 · Frontend produktu` | GPT-6-Luna / Medium | P5.13-A–E: frontend-v2 z prawdziwym transportem, sesją, komendami, mapą/frame i save/load | [agents/CIV-1.md](agents/CIV-1.md) |
| CIV-2 | `CIV-2 · Rust core` | GPT-6-Luna / Medium | P6.19-A–E / #15: barbarian producer, atak/capture, defeat i zwykły writeback | [agents/CIV-2.md](agents/CIV-2.md) |
| CIV-3 | `CIV-3 · Tauri i scena 3D` | **GPT-6.2-Sol / High** | P4.10-A–P4.14 / #19–20: normalny runtime mapy/rzek i scena 3D | [agents/CIV-3.md](agents/CIV-3.md) |
| CIV-4 | `CIV-4 · Tauri build i uruchomienie` | GPT-6-Luna / Medium | P5.13-F–J: Tauri dev/build, assety i uruchomienie frontend-v2 | [agents/CIV-4.md](agents/CIV-4.md) |

## Komendy sterujące dla wszystkich CIV oraz CIV-0

Rozpoznawaj poniższe krótkie komendy we własnym czacie. Numery są podstawową formą; słowa w nawiasach są aliasami. Wykonaj polecenie od razu i podaj wynik.

1. **`1` / `sprawdź` — sprawdź pliki komunikacji.** CIV-x odczytuje na GitHubie tylko swój `agents/CIV-x.md`, analizuje najnowszy raport/dyspozycję i raportuje status, następny krok oraz blokery. CIV-0 odczytuje cztery indywidualne pliki, analizuje raporty/candidate SHA i zapisuje następną konkretną dyspozycję w pliku danego agenta.
2. **`2` / `plan` — sprawdź plan i zaktualizuj taski.** CIV-x odświeża status własnej kolejki w swoim pliku, oznacza ukończone kroki i doprecyzowuje lub dzieli następne zadania, zachowując przypisany zakres, model i allowlistę; nie przejmuje zadań innych CIV. CIV-0 przegląda wszystkie cztery raporty, aktualizuje priorytety/zależności i wpisuje nowe konkretne dyspozycje do właściwych indywidualnych plików.
3. **`3` / `sprzątnij` — bezpiecznie posprzątaj i uruchom następny zakres.** Najpierw potwierdź, że zmiana jest zachowana w commicie/kandydacie, a raporty i dowody są dostępne. Usuń wyłącznie własne, rozpoznane artefakty tymczasowe/cache po zakończonej pracy; nigdy nie kasuj nieopublikowanego kandydata, źródeł, raportów, fixture’ów ani danych użytkownika. Następnie przejdź do kolejnego zadania albo uruchom kolejnego wewnętrznego operatora przez dostępne narzędzie, z rozłączną allowlistą i właściwym modelem. Jeśli nie ma narzędzia do otwarcia osobnego czatu, nie twierdź, że taki czat uruchomiono: przygotuj jego handoff w odpowiednim pliku, a użytkownik otworzy czat. Ta komenda działa tak samo dla CIV-0.

**Komunikat do wklejenia — identyczny dla CIV-1, CIV-2, CIV-3 i CIV-4:**

```text
Jesteś jednym z czterech czatów wykonawczych CIV. Otwórz tę instrukcję na GitHubie:
https://github.com/maciejsieracki/The-Game/blob/codex/civ-chat-coordination-20261204/dyspozycje/autobot/CIV-CHAT-P0-P11-20261204/05-UNIWERSALNA-INSTRUKCJA-DLA-CZATOW-CIV.md

Dopasuj dokładną nazwę tego czatu do jednej pozycji w tabeli „Jedna instrukcja startowa dla wszystkich czatów”. Wybierz tylko swój CIV i otwórz wyłącznie wskazany plik agents/CIV-x.md oraz własny handoff. Nie czytaj plików komunikacji innych CIV.

Od razu realizuj po kolei swoją pięciozadaniową kolejkę z agents/CIV-x.md na wskazanym SHA i we wskazanym modelu. Po każdym kroku raportuj tylko w swoim indywidualnym pliku komunikacji lub wklej raport do tego czatu, jeśli nie masz zapisu na GitHubie. Komendy: `1`/`sprawdź` = odczytaj własny kanał i odpowiedz statusem; `2`/`plan` = zaktualizuj swoją kolejkę w pliku; `3`/`sprzątnij` = bezpiecznie usuń tylko własne odtwarzalne artefakty po zachowaniu kandydata, a potem przejdź do następnego zadania lub uruchom dostępnego operatora. Nie scalaj kodu do main ani nie publikuj gry. CIV-0 analizuje raporty, wpisuje następne dyspozycje w indywidualnych plikach i przygotowuje kandydatów do integracji; użytkownik wykonuje końcową integrację do gry i publikuje ją na GitHubie.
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

Po każdym raporcie CIV-0 sprawdza candidate/base SHA i zakres, ocenia wykonanie, zapisuje w tym samym indywidualnym pliku następną konkretną dyspozycję dla tego CIV i przygotowuje zalecenie integracji. Użytkownik wykonuje końcową integrację do gry oraz publikację na GitHubie. CIV-0 nie używa wspólnego kanału raportów.

## Raportowanie w osobnym pliku

Przeczytaj swój plik na początku, przy wznowieniu i co godzinę podczas aktywnej pracy. Raport dopisz wyłącznie w swojej sekcji `Raport CIV-x`, ze statusem, modelem, base/candidate SHA, wykonanymi krokami, dowodami/linkami do linii w GitHubie, zmienionymi ścieżkami, zależnościami/blokerami i następnym krokiem.

Po raporcie z ukończonego kroku kontynuuj następnym krokiem z tej samej kolejki. Po jej wyczerpaniu czekaj na następną dyspozycję. Raport/kod może trafić na GitHub jako osobna gałąź kandydująca; PR/commit kanału komunikacyjnego ma zmieniać **wyłącznie twój własny plik**. Nie integruj produktu do gałęzi portu ani `main`; końcową integrację i publikację prowadzi użytkownik. Jeśli nie masz uprawnień do zapisu, wypisz raport w swoim czacie, aby CIV-0 opublikował go w twoim pliku. CIV-0 odczytuje każdy CIV-x osobno.

## Integracja i heartbeat

CIV-0 sprawdza exact base/candidate SHA, niezależny evaluator, Final Control i bramki oraz przygotowuje instrukcje integracji. Użytkownik wykonuje końcowe scalanie/cherry-pick do gałęzi gry i publikuje produkt. CIV-1…CIV-4 nie publikują produktu ani nie dotykają cudzych plików komunikacyjnych.

**Sprawdzony limit heartbeat/cron:** dostępne narzędzia nie udostępniają trwałego crona ani schedulera, który co godzinę wywoła CIV-0, odczyta GitHub i obudzi bezczynne czaty. Proceduralny odczyt co godzinę działa wyłącznie, gdy dany czat jest aktywny. CIV-0 może sprawdzić raporty i przekazać kolejne instrukcje, gdy zostanie wznowiony/uruchomiony; bez takiego wybudzenia nie może sam wysłać wiadomości do idle czatów. Nie twierdź, że działasz w tle ani że ustawiono cron.
