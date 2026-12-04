# FAKTY — R-WEB-AI-GARRISON-WEAKEST-UNIT-DECISION-Q60 (jedyne źródło faktów dla pytania)

Źródła: R-WEB-AI-GARRISON-WEAKEST-UNIT-MEASURE-Q1 (skład garnizonów, FC PASS-WITH-NOTES) oraz R-WEB-AI-GARRISON-WEAKEST-COMBAT-EFFECT-Q1 (szansa zdobycia miasta, FC PASS-WITH-NOTES). Pomiary: Rzymianie jako gracz (ustawienie harnessu), poziom Trudny, koszty jednostek Wysokie; ziarna 4242 (tury 1–47) i 1337 (tury 1–60).

## Sytuacja w grze
- Komputer zostawia w każdym swoim mieście jako garnizon NAJSŁABSZĄ jednostkę bojową stojącą w mieście (np. świeży Oszczepnik zostaje w mieście zamiast starszego Wojownika). Garnizon nie dołącza do armii ani do marszu. Silniejsze jednostki są wolne do kampanii.
- Skład (zmierzone): w miastach, w których stoją co najmniej 2 jednostki bojowe, garnizon jest słabszy niż najsilniejsza jednostka w mieście w: ziarno 1337 — tury 21–30: 76%, 31–40: 89%, 41–50: 90%, 51–60: 95% miast-tur; ziarno 4242 — tury 21–30: 66%, 31–40: 83%, 41–47: 75%. W turach 1–10 odsetek jest mały (6% i 18%).
- Skutek w walce (obliczony funkcją walki gry, jedna jednostka gracza atakuje miasto; rozważono siłę atakującego równą 1,0×, 1,5× i 2,0× siły najsilniejszej jednostki komputera w mieście, mnożnik Trudny 1,05; mur 0, 200, 300, 400; teren 1,00 i 1,75 jako górna granica): 
  - bez muru i bez dodatkowego terenu, atakujący o sile równej najsilniejszemu obrońcy: przy obu garnizonach (najsłabszy i najsilniejszy) szansa zdobycia jest zwykle powyżej 50%; reguła „najsłabszy” zmienia wynik (powyżej/poniżej 50%) w 0–6% miast-tur (wyjątek: ziarno 1337, tury 51–60: 25%, ale tylko 44 miasta-tury); przy atakującym 1,5× i 2,0× praktycznie 0%;
  - przy murze 400 lub terenie górskim i atakującym o sile równej najsilniejszemu obrońcy: z najsłabszym garnizonem szansa zdobycia jest powyżej 50% w 53–98% miast-tur, z najsilniejszym (przybliżonym) powyżej 50% w 0–2,3%;
  - przy murze 400 i atakującym 2,0×: reguła „najsłabszy” zmienia wynik w 11–52% miast-tur.
- Wniosek z pomiaru: reguła „najsłabszy garnizon” realnie ułatwia graczowi zdobywanie miast komputera głównie wtedy, gdy miasto ma mocną obronę (mur 400 lub górzysty teren); w mieście bez muru i bez terenu różnica jest mała.

## Ograniczenia pomiaru (NIE ZMIERZONO lub przybliżone)
- Kontrola na żywo w grze NIE ZMIERZONO (brak scenariusza bez zmiany kodu gry); wynik pochodzi z obliczenia funkcją walki gry, nie z rozegranej bitwy.
- Typ „najsilniejszego garnizonu” dobrano po sile (tabela nie zapisuje typu) — wnioski o tym wariancie są przybliżone.
- Nie uwzględniono bonusów cywilizacji, bonusów miasta ani wartości muru per miasto (warianty 0/200/300/400); jedna jednostka atakująca, nie cała armia.
- Ziarno 4242 kończy się w turze 48 (dekada 51–60 niezmierzona); próbki 44–124 miast-tur na dekadę; gracz w pomiarze to Rzymianie.
- Wpływ na utratę miast przez komputer w rozegranej partii (na przykład wobec barbarzyńców lub innych komputerów) NIE ZMIERZONO.
- Zamierzoność reguły (balans) to decyzja właściciela; pomiar jej nie ocenia.

## Kierunki (jedna decyzja: czy zostawić regułę „garnizon = najsłabsza jednostka”)
- Kierunek 1: zostawić jak jest — komputer zostawia najsłabszą jednostkę w mieście, silniejsze idą do armii; miasta komputera z murem lub w górach pozostają łatwiejsze do zdobycia niż mogłyby być.
- Kierunek 2: garnizon = najsilniejsza jednostka w mieście — miasta komputera trudniejsze do zdobycia (szczególnie z murem/w górach), ale armia komputera słabsza (silniejsze jednostki zostają w miastach); skutek dla ruchów i kampanii niezmierzony.
- Kierunek 3: garnizon mieszany — np. dla miast z murem lub w górach zostaje najsilniejsza jednostka, w pozostałych najsłabsza; kompromis, wymaga zdefiniowania progu (nie zmierzono).
