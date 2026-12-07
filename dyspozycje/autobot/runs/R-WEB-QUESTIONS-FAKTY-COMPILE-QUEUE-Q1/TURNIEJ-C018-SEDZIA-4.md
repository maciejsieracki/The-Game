## Pytanie finalne

## R-WEB-BATTLE-FLANK-PENALTY-SIX-UNITS-DECISION-Q97

**Pytanie:** Czy zwiadowca, galera, taran, taran okuty, katapulta i wieża oblężnicza mają być osłabiane, gdy wróg atakuje je z flanki (z boku), i jeśli tak, to tak jak dziś, czy inaczej?

**Sytuacja:** W grze jest 75 jednostek. 69 z nich ma ustaloną karę obrony przy ataku z flanki. Sześć wymienionych nie ma żadnej ustalonej wartości. Gra dziś liczy im karę 50 procent, czyli tak samo jak jednostkom, którym 50 procent jest zapisane wprost. Nie wiadomo, czy brak wartości był zamierzony, czy przeoczony. Nie sprawdzono, ile te jednostki tracą w bitwach, w których wróg atakuje je z flanki, ani czy taki atak na katapultę lub taran zmienia wynik bitwy.

**Cel:** Ustalić, czy te sześć jednostek ma słabnąć przy ataku z flanki i w jakim stopniu, tak żeby ich rola w bitwie była jasna.

**Dlaczego teraz:** Ta wartość działa dziś po cichu, bez świadomie zapisanej zasady. Każdy dalszy balans tych jednostek będzie się na niej opierał.

**Warianty:**

**A. Bez zmiany w bitwach (Rekomendowane).** Sześć jednostek dalej ma karę 50 procent przy ataku z flanki, jak dziś, ale ta wartość zostaje zapisana wprost przy każdej z nich.
- Co zobaczy gracz: nic się nie zmienia, bitwy wyglądają tak samo.
- Za: nie zmienia balansu, którego nie zmierzono.
- Za: to, co gra dziś robi po cichu, zostaje zapisane jawnie.
- Przeciw: sześć jednostek, w tym oblężnicze, dalej jest osłabianych przy ataku z flanki, nawet jeśli to dla nich nieodpowiednie.
- Przeciw: nie rozstrzyga, jaka ma być rola tych jednostek, tylko to odkłada.
- Konsekwencja implementacyjna: w danych jednostek sześć brakujących wartości dostaje 50 procent. Sposób liczenia bitew bez zmian.
- Konsekwencja testowa: wyniki dotychczasowych testów bitew bez zmian. Dochodzi sprawdzenie, że każda z sześciu jednostek ma wpisaną wartość.

**B. Brak kary z flanki dla wszystkich sześciu (0 procent).** Zwiadowca, galera, taran, taran okuty, katapulta i wieża oblężnicza nie są osłabiane, gdy wróg atakuje je z flanki.
- Co zobaczy gracz: atak z flanki na te sześć jednostek nie osłabia ich obrony. Zmiana jest wyraźna w bitwach z ich udziałem.
- Za: jedna prosta zasada dla wszystkich sześciu.
- Za: wyraźnie odróżnia te jednostki od pozostałych.
- Przeciw: sześć jednostek staje się w obronie przed atakiem z flanki mocniejszych niż dziś, wszystkie naraz, a skutku nie zmierzono.
- Przeciw: galera i zwiadowca tracą osłabienie, które mają dziś.
- Konsekwencja implementacyjna: w danych jednostek sześć wartości dostaje 0. Sposób liczenia bitew bez zmian.
- Konsekwencja testowa: oczekiwane wyniki bitew z atakiem z flanki na te sześć jednostek zmieniają się i trzeba je zaktualizować. Pozostałe bez zmian.

**C. Oblężnicze bez kary, zwiadowca i galera z karą 50 procent.** Taran, taran okuty, katapulta i wieża oblężnicza nie są osłabiane przy ataku z flanki. Zwiadowca i galera nadal mają karę 50 procent.
- Co zobaczy gracz: zmieniają się tylko bitwy z udziałem jednostek oblężniczych. Zwiadowca i galera działają jak dziś.
- Za: role grup są wyraźniejsze.
- Za: zmiana dotyczy czterech jednostek, dwie zostają bez zmian.
- Przeciw: to najbardziej złożona zasada do wytłumaczenia graczowi.
- Przeciw: podział na oblężnicze i resztę jest decyzją projektową bez pomiaru, który by go popierał.
- Konsekwencja implementacyjna: w danych jednostek cztery wartości dostają 0, a dwie dostają 50 procent. Sposób liczenia bitew bez zmian.
- Konsekwencja testowa: oczekiwane wyniki dla czterech jednostek oblężniczych zmieniają się, dla zwiadowcy i galery pozostają jak dziś. Dochodzi sprawdzenie, że wszystkie sześć ma wpisaną wartość.

**Rekomendacja: wariant A.** Nie zmierzono, ile te jednostki tracą w bitwach z atakiem z flanki, więc B i C zmieniają balans na podstawie nieznanego skutku. A nie zmienia żadnej bitwy, a zapisuje wprost wartość, która dziś obowiązuje. Wybór A nie zamyka pytania: po zmierzeniu strat przy ataku z flanki na każdą z sześciu jednostek można wybrać B lub C.

Szczegóły: dane jednostek `gra/data/units.json`, pole "Kara obrony z flanki (%)" (75 jednostek, 69 z wartością, 6 z "—"); odczyt kary z zapasową wartością 50 w `gra/src/game/combat.ts`. Skutek ustalony statycznie z kodu, pomiar w bitwie NIE ZMIERZONO, intencja wpisu "—" NIE USTALONO. Źródło: `dyspozycje/autobot/runs/R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1/FAKTY-7-flanka-szesc-jednostek.md`.