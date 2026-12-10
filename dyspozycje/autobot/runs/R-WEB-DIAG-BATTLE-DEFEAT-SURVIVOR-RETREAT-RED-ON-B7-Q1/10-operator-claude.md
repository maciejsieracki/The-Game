# R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1 — raport Operatora, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w gra/ i w tescie)
TEMAT: R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1
GOAL: rozstrzygnąć, czy czerwień testu „przegrani odchodzą 2 heksy dalej" na B7 (ebfb05805) to zamierzony skutek Q107=A, czy regresja; zmierzyć skalę baza (886a4736a) vs B7.
ZMIANY/COMMIT: tylko katalog runs/R-WEB-DIAG-BATTLE-DEFEAT-SURVIVOR-RETREAT-RED-ON-B7-Q1/ (ten raport + pomiary/). Brak zmian w gra/.

## Metoda

- Harness: ten sam `battle-defeat-survivor-retreat-browser-entry.ts` co w teście, Chromium headless (`/usr/bin/google-chrome` = wrapper na `/opt/pw-browsers/chromium --no-sandbox`, `--use-gl=swiftshader`), sterownik `pomiary/drive.cjs`. Kopie `gra/` poza repo: `/home/user/vb-diag-base/gra` (git archive 886a4736a), `/home/user/vb-diag-b7/gra` (git archive ebfb05805), `npm ci --ignore-scripts`. Sekwencyjnie, jeden Chromium naraz.
- Ziarno działa: wynik zmienia się między ziarnami. Powtórka B7 ziarna 2 i 6 (pole/skip) daje identyczne wyniki — harness deterministyczny per ziarno. Każde ziarno to inna bitwa; nie potrzeba dywersyfikować scenariuszy (pkt 2 dispatchu).
- Entry bazy różni się od B7 tylko domyślnym parametrem `scenario` (równoważny) i brakiem pola `rounds`; do pomiaru dodano `rounds` w kopii bazy.
- Surowe dane: `pomiary/*.json` (jeden plik na przypadek), logi `pomiary/*.log`, zestawienie `pomiary/summary.txt`.
- Rozbieżność z r2 (obrona: 0/10 na B7): ten pomiar daje 4/10 na B7 i 3/10 na bazie, zgodnie z r1 i z komentarzem w teście („baza 3/10"). Nie wyjaśniam, skąd 0/10 w obronie — NIE ZMIERZONO.

## Tabela 1 — pole, skip, siege=false, ziarna 1–10 (`base3-skip-s0-*`, `b7-skip-s0-*`)

| ziarno | baza: zwycięzca / rundy / poległych / ocaleli (odl.) | B7: zwycięzca / rundy / poległych / ocaleli (odl.) |
|---|---|---|
| 1 | obrońca / 10 / 28 / 0 | obrońca / 9 / 28 / 0 |
| 2 | obrońca / 8 / 28 / 0 | obrońca / 16 / 25 / 3 (2,2,2) |
| 3 | obrońca / 11 / 27 / 1 (2) | obrońca / 17 / 25 / 3 (2,2,2) |
| 4 | obrońca / 11 / 28 / 0 | atakujący / 18 / 28 / 0 |
| 5 | atakujący / 13 / 28 / 0 | obrońca / 9 / 28 / 0 |
| 6 | atakujący / 13 / 28 / 0 | obrońca / 16 / 23 / 5 (2,2,2,2,2) |
| 7 | atakujący / 22 / 28 / 0 | obrońca / 13 / 25 / 3 (2,2,2) |
| 8 | obrońca / 14 / 27 / 1 (2) | obrońca / 14 / 28 / 0 |
| 9 | obrońca / 12 / 27 / 1 (2) | atakujący / 20 / 28 / 0 |
| 10 | atakujący / 20 / 28 / 0 | obrońca / 8 / 28 / 0 |

Podsumowanie (280 przegranych łącznie na wersję):
- baza: bitew z ocalałym 3/10, ocaleli łącznie 3; wygrał obrońca 6, atakujący 4.
- B7: bitew z ocalałym 4/10, ocaleli łącznie 14 (3,3,5,3); wygrał obrońca 8, atakujący 2.
- Odległość odwrotu ocalałych zawsze 2 heksy (baza i B7). Problem nie leży w kierunku ani odległości, tylko w liczbie ocalałych.

## Tabela 2 — pole, AUTO, siege=false, ziarna 1–10 (`base-auto-s0-*`, `b7-auto-s0-*`)

- baza: bitew z ocalałym 4/10 (ziarna 1,3,8,9), ocaleli łącznie 6; wygrał obrońca 6, atakujący 4.
- B7: bitew z ocalałym 6/10 (ziarna 3,4,5,6,8,10), ocaleli łącznie 15; wygrał obrońca 9, atakujący 1.
- Uwaga: wersja bazowa wpisów auto nie ma pola `rounds` (entry bazy sprzed poprawki instrumentacji); wyniki zwycięzców i ocalałych są porównywalne.

## Tabela 3 — OBLĘŻENIE (siege=1), skip, ziarna 1–10 (`base2-skip-s1-*`, `b7-skip-s1-*`) — NAJWAŻNIEJSZY WYNIK

| ziarno | baza: wynik / rundy | B7: wynik / rundy |
|---|---|---|
| 1 | atakujący (28 poległych) / 34 | remis / 150 (limit) |
| 2 | remis / 150 | remis / 150 |
| 3 | atakujący / 34 | remis / 150 |
| 4 | remis / 150 | remis / 150 |
| 5 | atakujący / 34 | remis / 150 |
| 6 | remis / 150 | remis / 150 |
| 7 | remis / 150 | remis / 150 |
| 8 | remis / 150 | remis / 150 |
| 9 | atakujący / 34 | remis / 150 |
| 10 | remis / 150 | remis / 150 |

- baza: 4/10 rozstrzygnięte po 34 rundach (przegrany ginie w całości); 6/10 kończy się w limicie 150 rund bez strat przegranego.
- B7: 0/10 rozstrzygnięte; 10/10 w limicie 150 rund, obie strony nadal na mapie (np. ziarno 2: 28 atakujących i 27 obrońców).
- Test tego nie łapie: gałąź `isDraw` w `battle-defeat-survivor-retreat-browser-test.cjs` akceptuje remis, bo brak przegranych na mapie jest tam zgodny.

## Odpowiedź na GOAL (a) czy (b)

1. Pole: skala ocalałych rośnie z 3/280 do 14/280 (1% → 5%). W obu wersjach większość przegranej armii ginie (w B7 od 82% do 100% przegranych w każdej z 10 bitew). Zgadza się to z Q107=A („rozbita jednostka w zwarciu zwykle ginie, bo zwycięzcy ją doganiają") co do skali: „zwykle", nie „zawsze". Odległość 2 heksy zachowana.
   Czerwień testu (siege=false, skip, ziarno 1) oczekuje ≥1 ocalałego; B7 daje 0. Baza daje na ziarnie 1 także 0, ale jej plik testu nie ma przypadku ziarno 1 (używa domyślnego ziarna 12345 bez `seed`), więc to nie jest porównanie tego samego przypadku. Komentarz testu mówi o 1 ocalałym na ziarnie 1 „po integracji PURSUIT_REPLAN" — tej wartości nie odtworzono na ebfb05805. Na ziarnie 1 nie ma różnicy między bazą a B7; czerwień dotyczy oczekiwania testu, nie zmiany zachowania.
2. Oblężenie: NIE jest objęte Q107=A i wygląda na REGRESJĘ (błąd gry). Na B7 żadna bitwa oblężnicza nie kończy się przed limitem 150 rund (10/10), a w bazie 4/10 kończy się po 34 rundach z całkowitą eliminacją przegranego. Oblężenie na B7 staje się patowe starcie bez strat. Przyczyna NIE ZMIERZONA (brak instrumentacji zgonów i morale). Hipotezy do sprawdzenia (niepotwierdzone): związanie zwarciem z B2 (zablokowani nie odskakują, a nikt nie rozbija) oraz reguły murów i katapulty z B4.

## Rekomendacja (K5)

- (a) Pole: nie zmieniać oczekiwania testu na podstawie tej rundy. Wynik mieści się w Q107=A co do skali. Asercję „ocalali > 0" na ziarnie 1 można zastąpić asercją spójności (ziarno 1 = 0 ocalałych jak w bazie), ale to decyzja inżynierska do wykonania w osobnej rundzie po zgodzie orkiestratora.
- (b) Oblężenie: temat naprawczy albo kolejna runda diagnostyczna (kandydat błędu gry): zmierzyć zgony, morale i rozbicie w rundach 1–150 dla ziarna 1 (baza 34 rundy vs B7 150 bez zgonu) i wskazać commit B2/B3/B4 odpowiedzialny za stall. Nie proponuję zmiany testu przed ustaleniem mechanizmu.
- (c) Pytanie ABC do właściciela: nie w tej rundzie. Dopiero gdy stall okaże się zamierzony (wtedy: czy oblężenie może kończyć się remisem). Obecne dane wskazują raczej na błąd.

## Czego NIE zmierzono

- Oblężenie w trybach `auto`, `cap`, `instant` — NIE ZMIERZONO.
- Przyczyny zgonów (zwarcie / salwa hybryd / pościg / inne) i morale w chwili śmierci (pkt 4 dispatchu) — wymaga kopii entry z hookami; NIE ZMIERZONO.
- Bisect commitów B2–B4 dla stallu oblężniczego — NIE ZMIERZONO.
- Poziom „maksymalny": scenariusz testu nie ma suwaków trudności ani kosztów; użyto domyślnego wejścia testu bez zmian parametrów. Nie wiem, czy istnieje wyższy poziom do przetestowania — NIE ROZSTRZYGNIĘTE.
- Różnica 0/10 (obrona r2) vs 4/10 (ten pomiar) — NIE WYJAŚNIONE.
- Pełny przebieg testu `battle-defeat-survivor-retreat-browser-test.cjs` nie był uruchamiany (czerwień r1 potwierdzona przez orkiestratora; ten raport mierzy przypadki bezpośrednio).

## BLOKADY

- Brak. Agent-proxy blokował tylko hosty Google (android.clients.google.com) — bez wpływu na pomiar.

## RUNDY

2/5 (runda 2; wynik r1 uzupełniony o pomiar skali i oblężenie).

## NASTĘPNY KROK

Orkiestrator: zdecydować o rundzie 3 (ta sama ID) z instrumentacją zgonów i rund dla oblężenia (ziarna 1 i 5, baza vs B7) oraz bisectem B2→B4 dla stallu. Temat naprawczy dopiero po wskazaniu commita.

DEPLOY/PUSH: NIE WYKONANO
