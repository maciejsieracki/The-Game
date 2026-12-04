# FAKTY — R-WEB-AI-EMPTY-CITY-CAPTURE-DURING-GATHERING-DECISION-Q57 (jedyne źródło faktów dla pytania)

Źródło: raporty rund 3 i 4 tematu R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 (kontrola końcowa PASS-WITH-NOTES; pomiar na żywo w Chromium, poziom Trudny, scenariusz testowy: wojna AI↔gracz wymuszona w turze 3 i dostawione 2 jednostki AI przy stolicy gracza; kod gry bez zmian).

## Sytuacja w grze
- Gdy cywilizacja komputerowa prowadzi kampanię z generałem, kampania ma etapy (rekrutacja, zbiórka armii wokół wodza, marsz, atak). W etapach rekrutacji i zbiórki komputer wydaje swoim jednostkom tylko rozkazy zbiórki (ruch ku wodzowi) i na tym kończy ruchy tury; pominięta zostaje zwykła pętla ruchów jednostek, w której jednostka stojąca obok wrogiego miasta może to miasto zaatakować lub wejść do niego i przejąć (kod: wcześniejsze zakończenie tury AI w ai.ts ok. linii 4258–4261).
- Ziarno 777 (bez kampanii generała): w turze 4 AI atakuje jednostki gracza przy stolicy i zabija obrońców; w turze 5 jednostka AI stojąca obok PUSTEJ stolicy gracza dostaje rozkaz ruchu z celem „miasto” i przejmuje stolicę; w turze 6 gra się kończy (jedyne miasto gracza utracone).
- Ziarno 4242 (kampania generała w etapie rekrutacji w turach 3–4 i zbiórki w turach 5–8): w turze 4 AI atakuje i zabija obrońcę stolicy; w turze 5 jednostka AI stoi obok PUSTEJ stolicy gracza (odległość 1 pole) w stanie wojny, ale dostaje rozkaz ruchu ku wodzowi (bez celu „miasto”) i odchodzi; miasto nie zmienia właściciela; w turach 6–10 brak ataków na gracza.
- Atak polowy na jednostkę stojącą w mieście sam nie przejmuje miasta (przejęcie tylko dla barbarzyńców na Trudnym albo przy oblężeniu); po zabiciu obrońcy jednostka AI stoi obok miasta.
- Test w repozytorium dla tej sytuacji nie istnieje; próbna zmiana dla jednostki stojącej NA polu miasta (odległość 0) nie zmieniła wyniku na ziarnie 4242 i została wycofana.
- NIE zmierzono: jak często ta sytuacja zdarza się w partii bez ręcznie wymuszonej wojny i dostawionych jednostek (kontrola naturalna: ziarno 777 tury 1–21 i 4242 tury 1–12 bez wojny z graczem, 0 ataków); jak gracz wchodzący w puste miasto komputera (kod wskazuje, że gracz może je przejąć); co dzieje się w turach 10–12 ziarna 4242; jak to odbierze gracz.

## Kierunki (jedna decyzja: czy komputer ma przejmować puste miasto wroga, obok którego stoi, także w trakcie zbiórki armii wokół wodza)
- Kierunek 1: zostawić jak jest — w trakcie zbiórki komputer pomija puste miasto wroga obok siebie i przejmuje je dopiero później (w marszu); gra bez zmiany; komputer bywa mniej agresywny wobec bezbronnych miast w początkowych turach wojny.
- Kierunek 2: komputer przejmuje puste miasto wroga, obok którego stoi, od razu, także w trakcie zbiórki; komputer bywa groźniejszy (np. na ziarnie 777 utrata jedynej stolicy prowadzi do końca gry w turze 6); wymaga zmiany logiki AI i nowych testów; wpływ na balans niezmierzony.
- Kierunek 3: nic nie zmieniać teraz i najpierw zmierzyć, jak często ta sytuacja zachodzi w zwykłych partiach (wojny naturalne ≥20 tur, kilka ziaren), a decyzję podjąć po pomiarze.
