## Pytanie finalne

**R-WEB-BATTLE-AMBUSH-FORMATION-DECISION-Q98: szyk zaskoczonych w zasadzce**

**Pytanie:** Co ma dawać zasadzka w bitwie: zostawić obecny układ bez premii i bez wyboru ustawienia, dać zaskoczonym premię obrony, czy pozwolić graczowi wybrać szyk zaskoczonych?

Szczegóły: źródła w runs/R-WEB-ARMY-AMBUSH-DEPLOY-BATTLE-Q1 (wdrożenie FALA 788); rejestr R-WEB-ARMY-AMBUSH-REQUIRES-GENERAL-Q1 (wdrożone na ROBOCZĄ, FC PASS-WITH-NOTES d024ea7fe); wpisy o zasadzce armii (FALA 786). Pomiar: w automatycznym sprawdzeniu 18 przeszło, 3 nie przeszły, identycznie na poprzedniej wersji. Rozstawianie w żywej przeglądarce: NIE ZMIERZONO. Autozapis w trakcie rozstawiania jest blokowany (ustalenie statyczne). Zachowanie automatyczne na mapie, gdy gracz nie rozstawia: NIE ZMIERZONO.

**Sytuacja:** Zasadzka armii działa już w grze. Jest niewidoczna dla wroga, a gdy wróg wejdzie na jej pole, zaczyna się bitwa. Przy rozstawianiu wojsk ten, kto zastawił zasadzkę, może ustawić swoje oddziały także na polu wroga, na całym polu i bez mgły. Zaskoczeni stoją w długiej linii, najwyżej trzech w szeregu, a konnica i rydwany też stoją w linii. Zasadzka nie daje żadnej premii, a gracz nie wybiera ustawienia. Zasadzkę może zastawić tylko armia z generałem, a utrata generała ją wygasza.

**Cel:** Ustalić, czy zasadzka ma dawać w bitwie coś więcej niż dziś i czy gracz ma mieć wpływ na ustawienie zaskoczonych.

**Dlaczego teraz:** Zasadzka jest już wdrożona, ale jej rozstawianie nie zostało zmierzone w żywej przeglądarce. Przed kolejnymi zmianami w zasadzce trzeba wiedzieć, czy ma ona zostać przy ukryciu wojsk i otwarciu bitwy, czy ma dawać także korzyść w samej walce.

### Wariant A (Rekomendowane): zostaje obecny układ
- **Co zobaczy gracz:** Zaskoczeni stoją w linii, bez premii i bez wyboru ustawienia. Zasadzka ukrywa wojska i otwiera bitwę, a w samej walce działa jak fortyfikacja, bez dodatkowej korzyści.
- **Za:**
  - Nie zmienia bilansu bitew, którego w odniesieniu do zasadzki nie zmierzono.
  - Nie wymaga żadnej nowej pracy w bitwie ani w rozstawianiu.
- **Przeciw:**
  - Zasadzka może wydawać się mało wartościowa, bo po wejściu wroga nie daje przewagi w walce.
  - Gracz nie ma żadnego wpływu na ustawienie zaskoczonych.
- **Konsekwencja implementacyjna:** Brak zmian w liczeniu bitwy i w ekranie rozstawiania.
- **Konsekwencja testowa:** Obecne sprawdzenia zostają bez zmian. Rozstawianie zasadzki w żywej przeglądarce nadal pozostaje niezmierzone.

### Wariant B: zaskoczeni dostają premię obrony za ustawienie
- **Co zobaczy gracz:** Zaskoczeni w zasadzce dostają w bitwie premię obrony. Zasadzka staje się bardziej opłacalna, a ryzyko dla zastawiającego spada. Wielkość premii nie jest zmierzona.
- **Za:**
  - Zasadzka staje się realną taktyką, a nie tylko ukryciem wojsk.
  - Nagradza gracza, który przygotował pułapkę.
- **Przeciw:**
  - Nie zmierzono, jak duża powinna być premia, więc łatwo przechylić wyniki bitew na korzyść zasadzek.
  - Gracz, który wejdzie w zasadzkę, może uznać, że przeciwnik ma nieuczciwą przewagę.
- **Konsekwencja implementacyjna:** Trzeba dopisać premię obrony dla zaskoczonych w liczeniu bitwy i ustalić jej wielkość, której dziś nie znamy.
- **Konsekwencja testowa:** Zmienią się sprawdzenia wyników bitew z zasadzki i trzeba będzie sprawdzić bilans przed wdrożeniem.

### Wariant C: gracz wybiera szyk przy rozstawianiu (linia albo kolumna)
- **Co zobaczy gracz:** Przy rozstawianiu zasadzki pojawia się wybór: zaskoczeni stoją w linii albo w kolumnie. Gracz ma większą kontrolę nad bitwą.
- **Za:**
  - Wybór szyku daje graczowi realny wpływ na przebieg bitwy.
  - Nie dodaje premii, więc bilans bitew nie przesuwa się sam z siebie.
- **Przeciw:**
  - Bez premii wybór może wyglądać jak dodatkowe kliknięcie bez wyraźnego powodu.
  - Ekran rozstawiania staje się bardziej rozbudowany, a gra bardziej złożona.
- **Konsekwencja implementacyjna:** Ekran rozstawiania dostaje wybór szyku, a bitwa musi umieć ustawić zaskoczonych także w kolumnie. Zakres pracy w interfejsie jest większy niż w wariantach A i B.
- **Konsekwencja testowa:** Trzeba dodać sprawdzenia dla obu szyków, w bitwie i na ekranie rozstawiania. Obecne sprawdzenia linii zostają.

**Rekomendacja: wariant A.** Rozstawianie zasadzki w żywej przeglądarce nie zostało zmierzone. Nie zmierzono też, jak duża miałaby być premia z wariantu B. Dodanie premii (B) albo nowego wyboru (C) bez pomiaru zmieniłoby grę w ciemno. Wariant A nie zmienia niczego w grze i pozwala najpierw zmierzyć, jak zasadzka działa sama z siebie. Pomiar dotyczy dotąd tylko zautomatyzowanego sprawdzenia, nie żywej gry. Jeśli późniejszy pomiar pokaże, że zasadzka jest za słaba, można wrócić do B lub C jako osobnej decyzji.