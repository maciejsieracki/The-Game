## Naruszenia

**PROJEKT 1**
- Cel jest podany jako ustalony ("żeby Dużo dawało wyraźnie więcej... na każdej wielkości mapy"). FAKTY.md mówi, że próg 5 procent to decyzja inżynierska orkiestratora "do potwierdzenia". Wariant B jest oceniany jako "nie spełnia celu 5 procent", więc rekomendacja jest sprzeczna z własnym Celem. To przesadna pewność.
- Wariant A podaje wpływ na kontynenty tylko jako "w 3 z 98 sprawdzonych map przekroczą przyjęty poziom". Brakuje skutku w słowach gry (pokrycie lądu rzekami około 65 na 100 przy dzisiejszych około 59 na 100). Zdanie jest mało zrozumiałe dla osoby spoza projektu.
- Sformułowania "generator rzek", "progi gęstości" i "A, B czy C" w sekcji "Dlaczego teraz" opisują mechanizm i proces, a nie skutek dla gracza.
- Liczby są podane jako "procent". Reguła wymaga słów gry ("o 1 na 100 więcej"). To drobne naruszenie.
- Rekomendacja pisze, że B to "jedyny wariant, który nie zmienia żadnej innej mapy". C też nic dziś nie zmienia. Trzeba doprecyzować: B to jedyny wariant z w pełni zmierzonym skutkiem, który nie dotyka innych map.
- Wariant C, "Za": "pozwala szukać rozwiązania bez zmiany Ziemi i kontynentów". To spekulacja. Wynik wariantu C nie jest zmierzony.
- Wariant B, "Za": "zachowany jest dziś działający stan gry". To pusty argument, powtórzony w trzech sformułowaniach.
- Poza tym nie ma wymyślonych szacunków czasu pracy, nie ma twierdzenia o odtworzeniu problemu zgłoszonego przez właściciela, nie ma meta-uwag, a liczby zgadzają się z FAKTY.md (1,0 / 8,9 / +6,1 / +10,3 / 1,40–1,64 / 98 do 95 i 3).

**PROJEKT 2**
- Dopisek "Uwaga procesowa" (o wywołaniu send_later) to meta-uwaga o procesie i środowisku. Reguła 3 tego zakazuje. Jest to ciężkie naruszenie. Dopisek nie należy do pytania dla właściciela i trzeba go usunąć.
- "Dlaczego teraz" mówi, że "jedno z automatycznych sprawdzeń... jest czerwone" i że trzeba wybrać, czy zmieniamy grę, czy oczekiwanie sprawdzenia. To pytanie o mechanizm, a nie o skutek dla gracza (reguła 1). Mówi też o teście w zdaniach poza polami "Konsekwencja testowa".
- Użyto słowa "suwak". FAKTY.md mówi o wyborze z trzech poziomów. Nazwa elementu interfejsu jest wymyślona.
- Wariant B, "Za": "gracze znają obecne mapy". FAKTY.md tego nie podaje.
- Wariant B, "Przeciw": "gracz może uznać go za zepsuty". To domysł o reakcji gracza, którego nie zmierzono.
- Wariant A podaje "pokrycie wzrośnie do około 65 na 100 przy dzisiejszym progu 59" bez zastrzeżenia, że FAKTY.md mówi o limicie 0,591 plus 5 procent marginesu. Zmierzony zakres jest przedstawiony jako stała wartość.
- W Szczegółach "gęstość świata (wariant A/B)" jest niejasne i myli się z wariantami pytania. Szczegóły to jednak dozwolone miejsce na odnośniki.
- Zalety: liczby w słowach gry ("na 100"), skutek dla Ziemi i kontynentów opisany po ludzku, jawne "nie zmierzono". Liczby zgadzają się z FAKTY.md. Nie ma wymyślonych szacunków czasu ani twierdzenia o odtworzeniu problemu zgłoszonego przez właściciela.

Zwycięzca: SYNTEZA (struktura i brak meta-uwag z Projektu 1, liczby "na 100" i opis skutku dla kontynentów z Projektu 2, bez języka testów w zdaniach o grze, bez "suwaka" i bez uwagi procesowej).

## Pytanie finalne

**Temat:** R-WEB-MAP-RIVERS-DENSITY-HIGH-SMALL-MAP-DECISION-Q73

**Pytanie:** Czy na nowej małej mapie ustawienie rzek „Dużo” ma dawać wyraźnie więcej rzek niż „Normalnie”, nawet jeśli oznacza to zmianę wyglądu map Ziemia i kontynentów?

**Sytuacja:** W kreatorze nowej gry ustawienie Rzeki ma trzy poziomy: Mało, Normalnie, Dużo. Na małej mapie „Dużo” daje tylko o około 1 rzekę na 100 więcej niż „Normalnie”. Na standardowej mapie „Dużo” daje prawie 9 rzek na 100 więcej. Gracz, który wybierze „Dużo” na małej mapie, praktycznie nie zobaczy różnicy.

**Cel:** Zdecydować, czy poprawiać to ustawienie na małej mapie. Roboczo przyjęto, że „Dużo” powinno dawać co najmniej 5 rzek na 100 więcej niż „Normalnie” (to propozycja do potwierdzenia, nie ustalenie). Trzeba też zdecydować, czy ta poprawka jest warta jej skutków na innych mapach.

**Dlaczego teraz:** Nazwa „Dużo” obiecuje więcej, niż gracz dostaje na małej mapie. Od tej decyzji zależy, czy ruszają prace nad zmianą wyglądu rzek, czy zostaje stan obecny.

**B. Zostawić bez zmian (Rekomendowane)**
- Co zobaczy gracz: na małej mapie „Dużo” wygląda prawie jak „Normalnie” (różnica około 1 na 100). Na standardowej mapie nic się nie zmienia („Dużo” daje prawie 9 na 100 więcej). Mapy Ziemia i kontynenty wyglądają jak dziś.
- Za: skutek jest w pełni zmierzony i nie dotyka żadnej innej mapy.
- Za: brak ryzyka nowych, nieplanowanych wzorców rzek na mapach Ziemia i kontynentów.
- Przeciw: na małej mapie wybór „Dużo” nadal nie daje odczuwalnej różnicy, choć nazwa obiecuje więcej.
- Przeciw: nie spełnia roboczego celu „co najmniej 5 na 100 więcej” dla małej mapy.
- Konsekwencja implementacyjna: brak zmian w grze.
- Konsekwencja testowa: sprawdzenie gęstości rzek na małej mapie jest dziś niespełnione. Trzeba je dopasować do obecnego zachowania. Sprawdzenie pokrycia lądu na Ziemi i kontynentach zostaje bez zmian (dziś przechodzi).

**A. Zwiększyć rzeki „Dużo” przez dopuszczenie krótszych minimalnych rzek**
- Co zobaczy gracz: na małej mapie „Dużo” da około 6 na 100 rzek więcej niż „Normalnie”, na standardowej około 10 na 100 więcej. Różnica między poziomami będzie widoczna. Na mapie Ziemia „Dużo” da 1,4 do 1,6 raza więcej pól rzek niż dziś. Na kontynentach rzeki zajmą w głębi lądu około 65 pól na 100, przy dzisiejszych około 59 na 100 z niewielkim zapasem.
- Za: ustawienie robi to, co obiecuje nazwa, na małej i na standardowej mapie (zmierzone).
- Za: gracz widzi efekt swojego wyboru na każdej wielkości mapy.
- Przeciw: zmiana dotknie też map Ziemia i kontynentów, których wyglądu nikt nie prosił zmieniać.
- Przeciw: czasu tworzenia standardowej mapy po tej zmianie nie zmierzono na czysto.
- Konsekwencja implementacyjna: zmiana minimalnej długości rzeki tylko dla poziomu „Dużo” przy tworzeniu nowej mapy. Mało i Normalnie zostają bez zmian. Zmiana obejmuje też wygląd map Ziemia i kontynentów.
- Konsekwencja testowa: sprawdzenie gęstości na małej mapie zacznie przechodzić. Sprawdzenie pokrycia lądu zejdzie z 98 zgodnych przypadków i 0 przekroczeń do 95 zgodnych i 3 przekroczeń. Zmierzona liczba rzek na Ziemi też przekracza dziś dopuszczone 1,35 raza. Trzeba więc zdecydować, czy podnieść te progi, czy zaakceptować przekroczenia.

**C. Osobny temat: szukać innego sposobu na więcej rzek w „Dużo”**
- Co zobaczy gracz: nic się nie zmienia teraz. Na małej mapie „Dużo” zostaje prawie jak „Normalnie” do czasu wyniku badania.
- Za: pozwala szukać rozwiązania, które może nie ruszać Ziemi i kontynentów (nie zmierzono).
- Za: decyzja o zmianie zapadnie na podstawie wyników, a nie w ciemno.
- Przeciw: nie wiadomo, czy taki sposób istnieje ani ile potrwa badanie (nie zmierzono).
- Przeciw: do czasu wyniku obietnica nazwy „Dużo” na małej mapie pozostaje niedotrzymana.
- Konsekwencja implementacyjna: w tej decyzji brak zmian w grze. Powstaje osobne zadanie badawcze o nieznanym zakresie.
- Konsekwencja testowa: sprawdzenie gęstości na małej mapie pozostaje niespełnione do czasu wyniku badania.

**Rekomendacja:** B. Jest to jedyny wariant, którego skutek jest w pełni zmierzony i który nie zmienia żadnej innej mapy. Jego wada jest jawna: na małej mapie „Dużo” nadal nie robi odczuwalnej różnicy. Jeśli ta wada jest dla Ciebie ważna, wariant C można otworzyć później, niezależnie od tej decyzji. Wariant A daje wyraźny efekt na małej mapie, ale kosztem zmiany wyglądu Ziemi i kontynentów. Pomiary dotyczą tylko zmierzonych map.

**Szczegóły:** pomiar na 5 ziarnach map (1, 7, 42, 99, 2026), liczby to sumy pól rzek. Mała mapa: Mało 1492, Normalnie 1740, Dużo 1757. Standardowa: Mało 2397, Normalnie 2799, Dużo 3049. Ustalenie właściciela Q66=A: górny limit wielkich rzek dla „Dużo” spadł z 8 do 6. Zmierzone warianty „Dużo” na małej mapie: minimalna długość rzeki 20 daje +1,5%, limit wielkich rzek 5 daje 0%, gęstsza siatka (4 lub 3) daje +1,8%, dwie dodatkowe rundy dosadzania dają 0%, minimalna długość 10 daje +6,1% (mała) i +10,3% (standardowa). Wariant A, minimalna długość 10: Ziemia 168×120, 1,40 do 1,64 raza więcej pól rzek wobec dopuszczonych 1,35. Kontynenty 84×60: pokrycie wnętrz lądu 0,649 wobec limitu 0,591 plus 5%. Czas małej mapy „Normalnie” to 16,3–16,6 s wobec bazy 17,3–17,6 s. Czasu standardowej nie zmierzono na czysto. Wariant C nie został zmierzony. Zapisane gry mają zapamiętaną mapę i się nie zmienią.