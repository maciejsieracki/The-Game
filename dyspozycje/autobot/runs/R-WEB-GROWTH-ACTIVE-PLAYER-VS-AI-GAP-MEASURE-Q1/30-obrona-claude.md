STATUS: PASS-WITH-NOTES (obrona r2 wobec zarzutów Evaluatora cbd7cf23e; pomiar E_active poprawiony opisowo, czysty pomiar nadal NIE ZMIERZONO)
DOMAIN: GAME (pomiar; bez zmian kodu gry)
TEMAT: R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1
GOAL: zmierzyć lukę wzrostu miast gracz–AI dla gracza AKTYWNEGO przy tej samej wielkości miasta i podać, ile luki zostaje po odjęciu zamierzonych przewag AI i pasywności.
ZMIANY-COMMIT: tylko pliki w dyspozycje/autobot/runs/R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1/: 30-obrona-claude.md (nadpisany, wcześniejsza obrona usunięta z treści), pomiary/00-korekta-pop10.md (nowy: korekta liczb E_active z surowych plików). Zero zmian w gra/src, gra/data, gra/tools. Commit: SHA czubka podany w polu sha wyniku.
TESTY: (1) przeliczenie analyze.py i osobnego wycinka pop <= 8 na surowych plikach gzip ukończonych (E: ziarna 7, 123; B: 42, 7, 123, 4242). Liczby i komenda w pomiary/00-korekta-pop10.md. (2) Nie uruchomiono nowego przebiegu gry: NIE ZMIERZONO. Powód: czysty pomiar wymaga nowej kopii gra/ z npm ci, przebudowy łańcucha poprawek bez haka pop=10 i puli 1 000 000, oraz obsługi decyzji miast w harnessie, a przy 4 CPU to kilka godzin przebiegów; przy wskazanym limicie właściciela nie poszerzam zakresu w tej rundzie.

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ (KRYTYCZNY). Potwierdzone w kodzie: gra/src/main.ts ok. l. 33062 i 33122, hak __civTest.foundPlayerCity ustawia playerPracaPool = max(pool, 1 000 000) i population = max(population, 10) dla wszystkich miast gracza przy każdym wywołaniu. Dane: 140 z 216 obserwacji miast gracza (64,8%) ma pop przed turą = 10. Wniosek „luka realna zanika, zostaje 67%” jest WYCOFANY jako artefakt. Raport r2 nie ujawnił tego, to był mój błąd. Wycofane też: „zostaje ok. 67% luki”, „zostaje ok. 3,4 pp/turę” i „luka realna zanika”.
2. PRZYJMUJĘ. E_active: zmierzone ziarna 7 i 123 (ukończone do T40). Ziarna 42 (zatrzymanie T7) i 4242 (zatrzymanie T3) NIE ZMIERZONO. Nie zgłaszam ich jako wyników.
3. PRZYJMUJĘ, z dowodem. Odtworzenie na plikach ukończonych: E (7+123) n gracz 216 / AI 8060, luka total +7,95, real −0,019. Liczba +8,02 (n 225/8138) pochodziła z częściowych zrzutów 42 i 4242. B (4 ziarna) odtworzone zgodnie: +12,93, real +0,29, n 144/16053.
4. PRZYJMUJĘ. Odstępstwa (giveBuildings zamiast kolejki budowy, skarbiec dopełniany do 500, Administratorzy, patch-build ctrl z wyłączonym klampem Racji) pozostają w raporcie jako odstępstwa. Ich wpływu nie mierzono osobno: NIE ZMIERZONO. Wnioski B vs E nie są przenoszalne na realną grę bez tego pomiaru.
5. PRZYJMUJĘ. Brak serii kontrolnej na trudności normalnej: w danych nazwa „normalny” oznacza tempo/koszt jednostek, a nie poziom trudności gry. Seria normal nie została zmierzona: NIE ZMIERZONO.
6. PRZYJMUJĘ. Rozbicie niepełne: kultura +10 AI i darmowe wojsko AI nie są wydzielone (NIE ZMIERZONO). paceDelta może zawierać premię trudności AI. Szacunek „ok. 3,4 pp” nie jest podawany jako wynik.

WYNIKI PO KOREKCIE (dane z pomiary/00-korekta-pop10.md):
- E_active, ziarna 7+123, wszystkie rozmiary: n 216/8060, luka total +7,95, real −0,019, 64,8% obserwacji gracza przy pop 10 (fixture).
- E_active, ziarna 7+123, pop <= 8: n 33/6118, luka total +7,16, real −0,019. Próba zbyt mała, by ocenić.
- B, ziarna 7+123: n 72/8077, luka total +11,88, real +0,301.
- B, 4 ziarna: n 144/16053, luka total +12,93, real +0,294.
Wniosek ograniczony: nie da się dziś stwierdzić, ile luki zostaje dla gracza aktywnego. Wskazówka (nie wynik): luka total spada z ok. +12 do ok. +7 pp/turę w E, ale E opiera się na tym samym fixture'ze, który zawyża wzrost. Nie wyciągam z tego procentu.

RUNDY: 2/5 (r1: BLOCK; r2 operator PASS-WITH-NOTES, obrona r2 PASS-WITH-NOTES po korekcie). Ostatni werdykt Evaluatora: FAIL (zarzuty 1–6).
DECYZJA_WYMAGANA: nie (wszystkie luki są inżynierskie; decyzja o zakresie pomiaru E_active należy do orkiestratora).
UWAGI-DLA-ORKIESTRATORA:
- Zarzut 1 jest prawdziwy i dotyczy też wcześniejszych wniosków o E_active w raporcie operatora r2 (sekcja „Ile luki zostaje” jest nieważna).
- Czysty pomiar E_active wymaga: usunięcia haka foundPlayerCity (pool i pop 10) w kopii poza repo, zastąpienia go realnym kosztem założenia miasta (np. dopełnienie Pracy przez realny przepływ lub osobny wariant z jawnym kosztem), obsługi decyzji buntu i kolejek w harnessie, i powtórzenia 4 ziaren × {B, E_active}.
- Propozycja: najpierw test wykonalności 1 ziarno × E_active z czystym hakiem; dopiero potem pełna seria. Do tego czasu raport nie zawiera procentu luki dla gracza aktywnego.
- Pytania P1–P3 do turnieju C-018 zostają zawieszone, dopóki nie ma czystego pomiaru.
NASTĘPNY KROK: runda 3 (Operator, Haiku): czysty hak E_active (bez pop=10 i puli 1 000 000) w kopii, test wykonalności 1 ziarno × E_active, potem 42/7/123/4242.
DEPLOY/PUSH: NIE WYKONANO
