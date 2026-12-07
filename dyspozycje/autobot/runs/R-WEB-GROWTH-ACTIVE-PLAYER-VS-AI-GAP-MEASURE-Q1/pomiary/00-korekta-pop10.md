# Korekta analizy E_active po zarzutach 1 i 3 (obrona r2, 2026-12-07)

Źródło: surowe zrzuty `pomiary/surowe-E/run-egipt-{7,123}-normalny.json.gz` (ukończone, 40 tur) oraz `pomiary/surowe-B/` (4 ziarna). Pliki NIEUKOŃCZONY (42, 4242 w E) NIE są wczytywane.
Narzędzie: `pomiary/narzedzia/analyze.py` (ta sama funkcja `observations`), wycinek pop przed turą <= 8 liczony osobnym skryptem na tych samych obserwacjach. Wynik wyjściowy zapisany poniżej bez edycji.

## Dlaczego wynik E_active jest obciążony (zarzut 1, przyjęty)

Hak `__civTest.foundPlayerCity` (gra/src/main.ts, ok. l. 33062 i 33122) przy każdym wywołaniu:
- ustawia `playerPracaPool = max(pool, 1 000 000)`,
- ustawia `population = max(population, 10)` dla WSZYSTKICH miast gracza.

Skutek w danych: 140 z 216 obserwacji miast gracza (64,8%) ma pop przed turą = 10, czyli miasto stoi przy limicie fixture'a. Wzrost w tych obserwacjach nie jest realnym wzrostem gracza aktywnego. Wniosek „luka realna zanika, zostaje 67%” w raporcie r2 jest artefaktem tego haka i jest WYCOFANY.

## Wyniki po korekcie (wyjście wycinka, komenda: wycinek pop przed turą <= 8)

| Zbiór | n gracz | n AI | luka total (pp/turę, AI−gracz) | luka real (pp/turę) | udział gracza pop 10 |
|---|---|---|---|---|---|
| E_active, ziarna 7+123, wszystkie rozmiary | 216 | 8060 | +7,95 | −0,019 | 64,8% |
| E_active, ziarna 7+123, pop <= 8 | 33 | 6118 | +7,16 | −0,019 | 0% |
| B, ziarna 7+123, wszystkie | 72 | 8077 | +11,88 | +0,301 | 0% |
| B, 4 ziarna, wszystkie | 144 | 16053 | +12,93 | +0,294 | 0% |

Rozkład pop gracza E (ziarna 7+123, wszystkie): 2:4, 3:2, 5:8, 6:5, 7:4, 8:10, 9:28, 10:140, 11:9, 12:6.

Ocena: po wycięciu pop 9+ zostaje 33 obserwacje gracza E (w tym 4–10 na rozmiar), co jest za mało na wiarygodną miarę. Luka total E w tym zbiorze (+7,16) jest wskazówką, nie wynikiem. Luka real jest bliska zeru w obu wycinkach, ale nie ma przedziału niepewności.

## Zarzut 3 (przyjęty, potwierdzony)

Odtworzenie z plików ukończonych: ziarna 7+123 dają n gracz 216 / AI 8060 i lukę total +7,95 (nie +8,02 z n 225/8138). Różnica pochodzi z częściowych zrzutów 42 i 4242 wliczonych w raport r2. B (4 ziarna) odtworzone zgodnie z raportem: +12,93, real +0,29, n 144/16053.

## Nie zmierzono w tej rundzie

- Czysty pomiar E_active bez haka pop=10 i puli 1 000 000 (wymaga zmiany łańcucha poprawek w kopii poza repo i ponownego uruchomienia; NIE ZMIERZONO).
- E_active na ziarnach 42 i 4242 (harness zatrzymuje się na decyzjach miast; NIE ZMIERZONO).
- Seria kontrolna na trudności normalnej (NIE ZMIERZONO).
- Rozbicie kultury AI, darmowego wojska AI i premii trudności w paceDelta (NIE ZMIERZONO).
