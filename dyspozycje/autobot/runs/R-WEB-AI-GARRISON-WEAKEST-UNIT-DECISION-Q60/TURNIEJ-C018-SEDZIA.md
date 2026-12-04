# Turniej C-018 Q60 (wynik Sędziego; wf_117fdaac-e47)

## Naruszenia

**PROJEKT 1**
- Wariant A, "za": "w zwykłych miastach armia komputera zachowuje dzisiejszy układ, więc zmiana jej nie osłabia". To przesada. W miastach z murem 400 lub w górach najsilniejsza jednostka też przestaje iść do armii. Wpływ na armię jest niezmierzony, więc "nie osłabia" nie ma pokrycia w faktach.
- Wariant A, "przeciw": brak wzmianki, że armia traci najsilniejsze jednostki z miast obronnych. Pominięty koszt.
- Wariant B, "przeciw": "gracz może zdobyć dobrze bronione miasta komputera małym kosztem". Koszt zdobycia nie był mierzony. Pomiar dotyczył tylko szansy powyżej połowy przy jednej atakującej jednostce.
- Sytuacja: "Im dalej w grze, tym częściej". Fakty tego nie potwierdzają jednoznacznie. Dla jednego z dwóch przebiegów odsetek spada w ostatniej dekadzie (83% w turach 31–40, 75% w turach 41–47).
- Sytuacja: "tylko w 0 do 6 na 100 miast" pomija wyjątek z faktów (25% w turach 51–60 jednego przebiegu, tylko 44 miasta-tury).
- Brak zastrzeżenia, że teren górski przyjęto jako górną granicę.
- Stylistyka: etykieta "Temat (pełne ID)" jest meta, ale to drobiazg. Szczegóły są poprawnie wydzielone. Poza tym brak nazw plików, testów, SHA i żargonu w treści. Liczby są podane "na 100", co zgadza się z zasadą "słowa gry". Projekt wprost zaznacza założenie "atakujący o sile równej najsilniejszemu obrońcy" i że liczby pochodzą z obliczeń, a nie z rozegranych bitew.

**PROJEKT 2**
- Liczby są podane jako procenty ("65–95%", "53–98%"). Zasada wymaga liczb w słowach gry, a Projekt 1 robi to lepiej ("na 100").
- Sytuacja pomija założenie "atakujący o sile równej najsilniejszemu obrońcy". Pisze tylko "pojedynczego ataku jednej jednostki", więc wynik 53–98% wygląda na ogólniejszy, niż jest.
- Wariant C, implementacja: "To najprostsza z trzech zmian". Fakty nie porównują nakładu pracy. To nieuprawniona ocena pracy.
- Wariant C, test: "trzeba powtórzyć pomiar siły armii komputera". Takiego pomiaru nigdy nie było, więc "powtórzyć" jest nieprawdziwe. Wariant A ma ten sam błąd.
- Wariant C, gracz: "wszystkie miasta komputera, także zwykłe, trudniej zdobyć". Fakty mówią, że w zwykłych miastach różnica jest mała. Wynik gracza prawie się tam nie zmienia, więc to sformułowanie jest sprzeczne z własnym "przeciw" projektu.
- Wariant B, "za"/"przeciw": "gracz zachowuje to, do czego jest przyzwyczajony" i "miasta, które gracz uważa za trudne, okazują się łatwe". To wymyślone twierdzenia o percepcji gracza, bez pokrycia w faktach.
- Rekomendacja: "różnica między wariantami jest duża tylko przy mocnej obronie". "Tylko" jest za mocne. Przy murze 400 i atakującym 2,0× reguła zmienia wynik w 11–52% miast, a w jednym przebiegu zwykłe miasta mają 25%.
- Wariant A, implementacja: "Nie zmierzono, ile to pracy" to niepotrzebna meta-uwaga o procesie.
- Brak zastrzeżenia o terenie górskim jako górnej granicy.
- Plus: poprawnie, że w zwykłych miastach armia zachowuje siłę, i dobre zastrzeżenia na końcu.

Zwyciezca: SYNTEZA (baza: Projekt 1, z poprawkami z obu stron)

## Pytanie finalne

# R-WEB-AI-GARRISON-WEAKEST-UNIT-DECISION-Q60

**Pytanie:** Kogo komputer ma zostawiać w swoim mieście jako obrońcę: najsłabszą jednostkę, która tam stoi (jak teraz), zawsze najsilniejszą, czy najsilniejszą tylko w miastach z mocnym murem lub w górach?

**Sytuacja w grze:** Komputer zostawia w każdym swoim mieście jednego obrońcę. Dziś jest to zawsze najsłabsza jednostka bojowa w mieście, a silniejsze idą do armii na wyprawy. W turach 21–60, w miastach z co najmniej dwiema jednostkami bojowymi, obrońca był słabszy od najsilniejszej jednostki w mieście w około 65 do 95 na 100 takich miast. W początkowych turach (1–10) zdarza się to rzadko (6 i 18 na 100 w dwóch sprawdzonych rozgrywkach).

Wpływ na zdobywanie miasta zależy od jego obrony. Liczono, czy jedna jednostka gracza, równie silna jak najsilniejsza jednostka komputera w mieście, ma ponad połowę szans na zdobycie miasta:
- Miasto bez muru i bez gór: wybór obrońcy zmienia ten wynik w 0 do 6 na 100 miast. Wyjątkiem jest jedna sprawdzona rozgrywka w turach 51–60, gdzie to 25 na 100, ale z bardzo małej próbki (44 miasta w kolejnych turach).
- Miasto z najmocniejszym sprawdzonym murem (siła 400) lub w górach: przy najsłabszym obrońcy gracz ma ponad połowę szans w 53 do 98 na 100 takich miast. Przy najsilniejszym obrońcy: w około 0 do 2 na 100.
- Miasto z takim murem, ale atakujący jest dwa razy silniejszy od najsilniejszej jednostki komputera: wybór obrońcy zmienia wynik w 11 do 52 na 100 miast.

Są to obliczenia ze wzoru walki w grze, a nie rozegrane bitwy. Dla gór przyjęto najwyższy możliwy bonus terenu. Uwzględniono jedną atakującą jednostkę gracza (nie całą armię) i nie liczono bonusów cywilizacji ani bonusów miasta. Wyniki dla najsilniejszego obrońcy są przybliżone, bo jego typ dobrano tylko po sile. Nie sprawdzono, ile miast komputer traci w prawdziwej partii, ani jak zmienia się siła jego armii.

**Cel:** Ustalić, jak mocno mają być bronione miasta komputera, a w szczególności czy mocne miasta (z murem, w górach) mają być trudniejsze do zdobycia niż dziś.

**Dlaczego teraz:** Obecna zasada ułatwia graczowi zdobywanie miast komputera głównie tam, gdzie miasto ma mocną obronę. Bez Twojej decyzji nie wiadomo, czy tak ma być, bo to kwestia zamierzonego balansu gry.

**Warianty:**

**A (Rekomendowane): Mieszany.** W miastach z najmocniejszym murem lub w górach zostaje najsilniejsza jednostka. W pozostałych miastach zostaje najsłabsza, jak dziś.
- Gracz zobaczy: miasta komputera z mocnym murem lub w górach będą wyraźnie trudniejsze do zdobycia. Zwykłe miasta pozostaną takie jak dziś.
- Za: zmiana trafia tam, gdzie obliczenia pokazały największą różnicę (53–98 na 100 miast przy najsłabszym obrońcy, około 0–2 na 100 przy najsilniejszym).
- Za: w zwykłych miastach armia komputera zachowuje dzisiejszy układ.
- Przeciw: z miast obronnych najsilniejsze jednostki przestaną iść do armii. O ile słabsza będzie przez to armia komputera, nie zmierzono.
- Przeciw: trzeba ustalić, od jakiej obrony miasto uznajemy za mocne. Sprawdzono tylko mur 400 i góry. Pośrednie mury (200 i 300) nie zostały podsumowane, więc próg nie jest znany.
- Przeciw: reguła jest bardziej złożona, więc sąsiednie miasta komputera będą bronione różnie.
- Konsekwencja implementacyjna: zmienić wybór obrońcy w programie komputera tak, by zależał od muru i gór w danym mieście, i zdefiniować próg.
- Konsekwencja testowa: zmienią się testy wyboru obrońcy w miastach obronnych. Dla progu i dla wpływu na armię komputera potrzebny będzie nowy pomiar, bo dziś go nie ma.

**B: Zostawić jak jest.** Obrońcą zawsze zostaje najsłabsza jednostka w mieście.
- Gracz zobaczy: bez zmian. Miasta komputera z mocnym murem lub w górach pozostają łatwiejsze do zdobycia, niż mogłyby być przy mocniejszym obrońcy.
- Za: najsilniejsze jednostki komputera nadal idą do armii.
- Za: nie trzeba ustalać żadnego progu ani zmieniać reguły.
- Przeciw: w miastach z najmocniejszym murem lub w górach gracz ma ponad połowę szans w 53–98 na 100 miast, a przy mocniejszym obrońcy w około 0–2 na 100.
- Przeciw: miasta, które wyglądają na dobrze bronione, są w praktyce dużo łatwiejsze do zdobycia, niż sugeruje ich obrona.
- Konsekwencja implementacyjna: brak zmian.
- Konsekwencja testowa: brak zmian.

**C: Zawsze najsilniejsza.** Obrońcą w każdym mieście komputera jest jego najsilniejsza jednostka.
- Gracz zobaczy: miasta komputera z murem lub w górach będą wyraźnie trudniejsze do zdobycia. W zwykłych miastach zmiana będzie mała (0–6 na 100 miast zmienia wynik), z jednym wyjątkiem opisanym w sytuacji.
- Za: jedna prosta reguła, każde miasto komputera ma mocniejszego obrońcę.
- Za: największa ochrona miast komputera także tam, gdzie atakujący jest dwa razy silniejszy.
- Przeciw: armia komputera będzie słabsza, bo najsilniejsze jednostki zostaną w miastach, także w tych zwykłych, gdzie zysk w obronie jest mały. Wpływu na ruchy i kampanie nie zmierzono.
- Przeciw: zmiana obejmuje wszystkie miasta, także te, gdzie dziś różnica jest mała.
- Konsekwencja implementacyjna: zmienić wybór obrońcy w programie komputera na najsilniejszą jednostkę, bez warunków, we wszystkich miastach.
- Konsekwencja testowa: zmienią się testy wyboru obrońcy dla wszystkich miast. Wpływ na siłę armii komputera wymaga pierwszego pomiaru.

**Rekomendacja: A.** Obliczenia pokazują dużą różnicę tam, gdzie miasto ma mur 400 lub leży w górach, a w zwykłych miastach różnica jest mała. A zmienia tylko te miejsca i zostawia pozostałe jak dziś. B nie zmienia nic tam, gdzie obrona jest dziś wyraźnie słabsza, niż mogłaby być. C zmienia wszystkie miasta, choć zysk w zwykłych jest mały, a koszt dla armii komputera nie jest znany. Zastrzeżenia: próg dla muru nie jest ustalony, wpływ na armię komputera i na utratę miast w prawdziwej partii nie został zmierzony, a pomiar dotyczy jednego gracza (Rzymianie), poziomu Trudny i dwóch rozgrywek. Czy obecny układ jest zamierzonym balansem, rozstrzygasz Ty.

**Szczegóły:** A = kierunek 3, B = kierunek 1, C = kierunek 2. Źródła: R-WEB-AI-GARRISON-WEAKEST-UNIT-MEASURE-Q1 oraz R-WEB-AI-GARRISON-WEAKEST-COMBAT-EFFECT-Q1 (FAKTY.md w katalogu runu). Pomiar: gracz Rzymianie, poziom Trudny, koszty jednostek Wysokie, ziarna 4242 (tury 1–47) i 1337 (tury 1–60), mnożnik Trudny 1,05, teren górski 1,75 jako górna granica. Dekada 51–60 dla ziarna 4242 niezmierzona. Kontrola na żywo w grze: nie zmierzono.