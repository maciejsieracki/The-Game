## Naruszenia

**PROJEKT 1**
1. Wariant rekomendowany (B) jest drugi, a pierwszy jest A. Zasada wymaga, żeby rekomendowany wariant był PIERWSZY.
2. Odnośniki „(Szczegóły: …)" stoją w nagłówkach wariantów i zdaniu pytania. Zasada dopuszcza je tylko w osobnej linii „Szczegóły:" pod pytaniem.
3. Sytuacja przypisuje pomiarowi obserwację właściciela. Sformułowanie „ich miasta osiągają poziom 9–10, gdy miasta gracza mają 1–3. Pomiar był jednak z jednym miastem…" sugeruje, że te poziomy wyszły z pomiaru. W FAKTY to obserwacja właściciela. Projekt nie mówi też wprost, że pomiar nie wykazał przewagi komputera jako błędu zasad.
4. Wymyślone lub przesadne twierdzenia:
   - Dlaczego teraz: „gracz… będzie tracił Pracę przez całą grę". FAKTY nie mierzą, czy zwykły gracz w pełnej grze zatrudnia administratora.
   - Rekomendacja B: komputer „tę samą Pracę wydaje". Wydatków komputera nie zmierzono, a jego wydawanie potwierdzają tylko farmy na mapie.
   - Wariant B, za: „gracz i komputer grają na tych samych zasadach" oraz „wzrost ludności i rozwój miast… nie zależą od administratora". Wpływu Pracy na wzrost nie zmierzono.
   - Wariant B, test: „w tych samych turach co u komputera". Wydatków komputera nie zmierzono.
   - Wariant B, przeciw: „chyba że zostanie dodany wybór kierunku". To czwarty, wymyślony element.
   - Wariant A, przeciw: „traci rozwój względem komputera". Tego nie zmierzono.
   - Wariant C, przeciw: „rozjazd rozwoju… pozostaje nierozwiązany". Pomiar nie odtworzył przewagi komputera.
5. Rekomendacja B jest podana z większą pewnością, niż pozwala pomiar. Końcowe zastrzeżenie o niezmierzonym wpływie na wzrost jej nie równoważy.

**PROJEKT 2**
1. Podsumowanie wariantów stoi przed Sytuacją i potem powtarza się w pełnym opisie wariantów. Kolejność jest nietypowa i niepotrzebnie dubluje treść. To uchybienie formalne.
2. Drobny żargon w Sytuacji: „księdze przepływów". Wariant A mówi o „interfejsie miasta", a FAKTY mówią tylko o interfejsie.
3. Twierdzenia bez oparcia w FAKTY:
   - „Bez decyzji nie wiadomo, czy to zamierzona zasada, czy przeoczenie".
   - Gracz „widzi rosnącą Pracę" (wariant C). FAKTY nie mierzą, co gracz widzi ani jak to odbiera.
   - Rekomendacja: A „rozwiązuje to, co gracz faktycznie widzi".
   - Wariant B, przeciw: skutek „może być większy, niż pokazuje pomiar". Pomiar tego skutku nie obejmował.
4. Poza tym projekt trzyma się FAKTY:
   - Poprawnie przypisuje obserwację właściciela.
   - Mówi, że przewagi komputera jako błędu zasad nie wykazano.
   - Oznacza „nie zmierzono".
   - Ma rekomendowany wariant pierwszy.
   - Nie szacuje czasu pracy.

Zwycięzca: SYNTEZA (oparta na projekcie 2, z poprawkami wymienionymi wyżej)

## Pytanie finalne

### R-WEB-AUTO-IMPROVE-NO-ADMIN-UNSPENT-LABOR-Q49 · Co zrobić z Pracą gracza, której nie wydaje się bez administratora?

**Sytuacja:** W pomiarze gracz miał jedno miasto i nie zatrudnił administratora. Po 10 turach nagromadził 39 lub 72 punkty Pracy (zależnie od mapy), a po 30 turach 196 lub 354. W pobliżu jego miasta nie powstało żadne ulepszenie. Automatyczne ulepszanie działa dziś tylko wtedy, gdy gracz ma administratora. Włączenie automatycznego trybu gracza niczego nie zmieniło. Komputerowi przeciwnicy mieli w pomiarze od 9 do 15 miast i wydawali swoją Pracę na ulepszenia, ale ich wydatków nie zmierzono dokładnie. Właściciel widzi, że miasta komputera są rozwinięte wyżej niż miasta gracza (u komputera poziom 9–10, u gracza 1–3). Pomiar nie wykazał przewagi komputera jako błędu zasad gry. Wykazał jedną różnicę: Praca gracza bez administratora leży niewykorzystana. Porównanie nie jest równe, bo gracz miał jedno miasto, a komputer kilkanaście.

**Cel:** Ustalić, czy niewydawana Praca gracza ma być w ogóle obsłużona przez grę, a jeśli tak, to przez wyjaśnienie dla gracza czy przez automatyczne wydawanie.

**Dlaczego teraz:** Pomiar jest zrobiony i pokazuje konkretną różnicę między graczem a komputerem. Nie zmierzono jeszcze, czy zwykły gracz w pełnej grze zatrudnia administratora i kiedy. Nie zmierzono też, jak niewydawana Praca wpływa na wzrost ludności i rozwój miast gracza.

**A (Rekomendowane) — Zostawić zasady bez zmian i pokazać graczowi wyjaśnienie**
- Gracz zobaczy: gdy przez kilka tur zbiera Pracę, nic z niej nie wydaje, a administratora nie ma, pojawi się krótka podpowiedź. Podpowiedź powie, że ulepszenia wymagają administratora albo ręcznej budowy. Tempo rozwoju gracza się nie zmienia.
- Za: nie zmienia tempa rozwoju ani balansu gry, a ich zmiany nie zmierzono.
- Za: gracz dowiaduje się, co może zrobić, i sam wybiera (administrator albo budowa ręczna).
- Za: zmianę łatwo wycofać.
- Przeciw: gracz bez administratora nadal nie dostaje ulepszeń z nagromadzonej Pracy, więc różnica względem komputera zostaje.
- Przeciw: podpowiedź może być odebrana jako uciążliwość, jeśli gracz nie chce zatrudniać administratora. Nie zmierzono, jak gracze ją odbiorą.
- Konsekwencja implementacyjna: dodać krótki komunikat w interfejsie i warunek, kiedy się pojawia. Liczbę tur do ustalenia trzeba jeszcze wybrać. Zasady wydawania Pracy zostają bez zmian.
- Konsekwencja testowa: dodać sprawdzenie, że podpowiedź pojawia się przy niewydawanej Pracy bez administratora i nie pojawia się, gdy administrator jest zatrudniony. Pozostałe testy bez zmian.

**B — Automatyczne ulepszanie działa także bez administratora**
- Gracz zobaczy: ulepszenia przy jego miastach powstają automatycznie od pierwszych tur, także bez administratora. Praca przestaje się gromadzić bez pożytku. Administrator zmienia tylko sposób zarządzania.
- Za: usuwa lukę widoczną w pomiarze i daje graczowi to samo, co ma komputer.
- Za: gracz nie musi zatrudniać administratora, żeby jego Praca była wykorzystana.
- Za: nie trzeba niczego tłumaczyć w interfejsie.
- Przeciw: zmienia dotychczasową zasadę, że administrator jest potrzebny do automatycznych ulepszeń. Administrator traci część znaczenia.
- Przeciw: tempo rozwoju gracza bez administratora się zmieni. Nie zmierzono, jak bardzo wpłynie to na wzrost ludności i balans.
- Konsekwencja implementacyjna: zmienić warunek uruchamiania automatycznych ulepszeń gracza, sprawdzić współdziałanie z automatycznym trybem gracza i ustalić, czy zostaje obecna kolejność wyboru ulepszeń. Dotyczy to części gry odpowiedzialnej za miasta gracza.
- Konsekwencja testowa: testy zakładające, że bez administratora nic się nie wydaje, trzeba przepisać. Trzeba dodać pomiar wzrostu ludności i rozwoju miast przy obu ustawieniach.

**C — Bez zmian i bez wyjaśnienia**
- Gracz zobaczy: to samo co dziś. Praca gromadzi się bez wydawania, dopóki gracz nie zatrudni administratora albo nie zbuduje ulepszeń ręcznie.
- Za: brak pracy po stronie kodu i brak ryzyka dla balansu.
- Za: zasady pozostają spójne z obecnym wymogiem administratora.
- Za: decyzję można podjąć później, po zmierzeniu wpływu na wzrost miast.
- Przeciw: gracz bez administratora nie dostaje informacji, dlaczego Praca leży.
- Przeciw: różnica między graczem a komputerem w wykorzystaniu Pracy zostaje.
- Konsekwencja implementacyjna: brak.
- Konsekwencja testowa: brak zmian w testach.

**Rekomendacja: A.** Pomiar pokazał, że Praca gracza bez administratora leży niewydawana. Nie pokazał, ile gracz przez to traci w pełnej grze. Nie wiadomo też, czy zwykły gracz w ogóle gra bez administratora. Wariant A wyjaśnia graczowi tę lukę i niczego nie przesuwa w balansie. B usuwa lukę wprost, ale zmienia tempo rozwoju w sposób, którego nie zmierzono. Jeśli po zmierzeniu okaże się, że niewydawana Praca realnie hamuje rozwój miast gracza, można przejść do B.

Szczegóły: pomiar w przeglądarce (Chromium), 30 tur, dwie mapy (4242 i 1337), racje 6, pula Pracy na ulepszenia 100%, poziom Trudny. Irygacja zero po obu stronach, nie jest częścią tej decyzji. Nie zmierzono: wydatków komputera, pełnego salda Pracy tura po turze, zachowania zwykłego gracza w pełnej grze ani wpływu niewydawanej Pracy na wzrost ludności. Raport źródłowy: R-WEB-AI-DEVELOPMENT-GROWTH-WORK-IRRIGATION-AUDIT-Q1. Fakty: dyspozycje/autobot/runs/R-WEB-AUTO-IMPROVE-NO-ADMIN-UNSPENT-LABOR-Q49/FAKTY.md.