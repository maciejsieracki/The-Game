# R-WEB-GROWTH-DIFFICULTY-BONUS-AI-EFFECT-MEASURE-FALA970-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar skutku wdrożonej zmiany; zero zmian w kodzie gry)
TEMAT: R-WEB-GROWTH-DIFFICULTY-BONUS-AI-EFFECT-MEASURE-FALA970-Q1
GOAL: zmierzyć skutek premii wzrostu ludności AI zależnej od trudności (Łatwy 0 / Normalny +1 pp / Trudny +2 pp) przy bazie 032cc1cc5 i kandydacie 8a4c02bf0, na 2 ziarnach (42, 7), 40 tur, Egipt jako gracz, trzy poziomy trudności.

ZMIANY/COMMIT: tylko `dyspozycje/autobot/runs/R-WEB-GROWTH-DIFFICULTY-BONUS-AI-EFFECT-MEASURE-FALA970-Q1/` (ten raport, `pomiary/surowe/` 12 plików JSON gzip, `pomiary/wyniki/` tabele i zestawienia, `pomiary/narzedzia/` skrypty). Baza zadania: bd59431ce. Repo `gra/` nietknięte.

TESTY: 12 przebiegów pełnych partii (2 wersje x 3 trudności x 2 ziarna), 40 tur każdy, bez błędów przebiegu (wszystkie `rc=0`, `DONE 40 snapshots`, `progress.log`). Kompilacja obu kopii vite OK (poza repo). Patche chain z GROWTHDIAG-r3 (egypt-growth-audit-patch, patch-dump, patch-extra) przeszły na obu wersjach bez zmiany kotwic.

BLOKADY:
- Plik `00-dispatch-DODATEK-claude.md` NIE istnieje na gałęzi `claude/sprawdzenie-funkcjonalnosci-ek4ra0` (sprawdzone `git ls-tree`). Zakres i zakazy wzięto z `00-dispatch.md` oraz z treści zadania.
- Maksimum tempa: patch-extra wpisuje tempo wzrostu „wysoki” (x1,5) jako stałe. Etykieta `wzrostLudnosciPace: normalny` w surowych JSON to argument `--pace`, nie wartość faktyczną (zgodnie z ODTWORZENIE.txt).
- Odstępstwo od maksimum: koszt jednostek = „normalny”, nie „wysoki” (jak w serii GROWTHDIAG; przy „wysoki” gracz nie kończy tury od T17–22, patrz DIAG-HIGHCOST).
- Liczba ziaren = 2. Rozrzut między ziarnami podano osobno, bez uśredniania ponad nim.
- Hipoteza „premia jest mnożona przez tempo x1,5” zgodna z danymi, ale NIE zweryfikowana w kodzie.

RUNDY: 1/5 (bez poprawek). NASTĘPNY KROK: Evaluator (Sonnet) weryfikuje wyniki z surowych JSON (`pomiary/surowe`) i skrypty z `pomiary/narzedzia`. Brak decyzji do właściciela w tym temacie.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Metoda i ustawienia

- Baza: 032cc1cc5084c91d902ad5e943fb74f57e6dbb18 (FALA 969). Kandydat: 8a4c02bf0c8bc19e463df20f7d4f225702eff3a5 (FALA 970). Kopie `gra/` z `git archive`, `npm ci --ignore-scripts`, `vite build` poza repo.
- Harness: `run3.cjs` z GROWTHDIAG-r3-fc (Chromium headless), `--civ egipt --turns 40 --pace normalny --diff {easy|normal|hard} --upace normalny`, ziarna 42 i 7.
- Ustawienia maksymalne (zasada testowania): suwak racji 6; pula Pracy na ulepszenia 100%; kultura i religia „trudny” (gracz i AI); barbarzyńcy „trudny”; tempo wzrostu ludności „wysoki” (x1,5, faktyczne); civTypesCount 14.
- Odstępstwo: koszt jednostek „normalny” (opisane w BLOKADACH).
- Gracz: Egipt. Rywal tej samej cywilizacji co gracz: w zmierzonych światach nie wystąpił (brak właściciela kind `kopia` we wszystkich 12 przebiegach). NIE ZMIERZONO.
- Obciążenie maszyny: load average do 29 na 4 rdzeniach (inne workflow). Czasy przebiegów: 5–9 min na przebieg.

## 2. Odpowiedź (2): zmiana wzrostu AI względem bazy, pp na turę

Porównanie na tych samych miastach (id, pary miasto–miasto między wersjami; `pomiary/wyniki/paired-miasta-AI.txt`). Wartości: średnia i mediana różnicy `wzrostProcent` (kandydat minus baza).

| Poziom | Ziarno | T10 | T20 | T30 | T40 |
|---|---|---|---|---|---|
| Łatwy | 42 | 0,00 / 0,00 (13 par) | 0,00 / 0,00 | 0,00 / 0,00 | 0,00 / 0,00 |
| Łatwy | 7 | 0,00 / 0,00 (13) | 0,00 / 0,00 | 0,00 / 0,00 | 0,00 / 0,00 |
| Normalny | 42 | +0,46 / 0,00 (13) | +0,29 / 0,00 | +1,41 / +1,50 (82) | +2,00 / +1,50 (124) |
| Normalny | 7 | +1,10 / +1,50 (13) | +0,06 / 0,00 | +1,36 / +1,50 (104) | +0,23 / +1,50 (141) |
| Trudny | 42 | +1,36 / +1,50 (58) | +1,57 / +1,50 (123) | +2,54 / +3,00 (134) | +3,04 / +3,00 (134) |
| Trudny | 7 | +1,51 / +2,62 (58) | +1,59 / +1,50 (127) | +1,29 / +1,50 (142) | +1,86 / +3,00 (141) |

Odpowiedź:
- Łatwy: zmiana 0 pp w każdej parze i każdej turze (wyniki bit-identyczne). Zgodne z regułą.
- Normalny: mediana +1,5 pp przy tempie x1,5 (T30–T40, n = 82–141 par). Średnia od +0,2 do +2,0 pp, zależna od ziarna i tury. Przy tempie normalnym (x1) oczekiwanie to około +1 pp (hipoteza, nie zweryfikowana w kodzie). W T10–T20 (13 par) mediana wynosi 0, co oznacza, że część miast nie zmienia wzrostu (powód NIE USTALONY, prawdopodobnie głód lub limity).
- Trudny: mediana +1,5 do +3,0 pp, średnia +1,3 do +3,0 pp. Kierunek zgodny z regułą (większy efekt niż na Normalnym). Pojedyncze wartości różnią się między ziarnami o około 1 pp.

Kierunek jest zgodny z regułą na wszystkich trzech poziomach. Liczbowo wynik ma rozrzut ok. ±1 pp między ziarnami i nie jest zgodny co do wielkości z regułą +1/+2 pp przy tempie x1,5 bez dodatkowego wyjaśnienia.

## 3. Liczba miast AI i tempo ekspansji

- Łatwy: identycznie (13 miast AI, 41–42 miast-państw, ta sama populacja) w każdej turze.
- Normalny: T10 i T20 równo (13 / 13 miast AI). Od T30 liczba miast kind `ai` rośnie z 13 do 84–143 w obu wersjach i rozjeżdża się (np. 91 vs 84, 130 vs 124). Wzrost z 13 do ~100 jest prawdopodobnie efektem zmiany klasyfikacji właściciela albo przejęć, ale NIE ZBADANO. Porównanie sum po T30 nie jest wiarygodne, bo świat się rozchodzi.
- Trudny: wcześnie więcej miast AI w kandydacie: T10 58 → 64 (ziarno 42), 58 → 69 (ziarno 7). T20: 124 → 125 i 127 → 135. Wskazuje na szybszą ekspansję AI w pierwszych turach, ale to tylko 2 ziarna i NIE ZMIERZONO statystycznie.

## 4. Tabela (T10 / T20 / T30 / T40, baza vs kandydat, per poziom)

Pełna tabela: `pomiary/wyniki/tabela-T10-T40.txt`. Legenda: aiN = liczba miast AI; aiPop = suma ludności AI; avg = średnia na miasto AI; aiG% = średni wzrost % na turę miast AI; csPop = suma ludności miast-państw; plPop = ludność gracza (plN = liczba miast gracza).

```
easy   s42 T10 | B: aiN=13 aiPop=25 avg=1.9 aiG%=11.88 csPop=84 plPop=2 plN=1 kop=0
                 | C: aiN=13 aiPop=25 avg=1.9 aiG%=11.88 csPop=84 plPop=2 plN=1 kop=0
easy   s42 T20 | B: aiN=13 aiPop=69 avg=5.3 aiG%=8.19 csPop=224 plPop=4 plN=1 kop=0
                 | C: identycznie
easy   s42 T30 | B: aiN=13 aiPop=101 avg=7.8 aiG%=8.25 csPop=305 plPop=4 plN=1 kop=0
                 | C: identycznie
easy   s42 T40 | B: aiN=13 aiPop=108 avg=8.3 aiG%=8.77 csPop=329 plPop=4 plN=1 kop=0
                 | C: identycznie
easy   s 7 T10 | B: aiN=13 aiPop=25 avg=1.9 aiG%=11.65 csPop=88 plPop=3 plN=1 kop=0
                 | C: identycznie
easy   s 7 T20 | B: aiN=13 aiPop=66 avg=5.1 aiG%=8.02 csPop=228 plPop=5 plN=1 kop=0
                 | C: identycznie
easy   s 7 T30 | B: aiN=13 aiPop=100 avg=7.7 aiG%=8.25 csPop=324 plPop=5 plN=1 kop=0
                 | C: identycznie
easy   s 7 T40 | B: aiN=13 aiPop=112 avg=8.6 aiG%=10.21 csPop=335 plPop=5 plN=1 kop=0
                 | C: identycznie
normal s42 T10 | B: aiN=13 aiPop=24 avg=1.8 aiG%=12.00 csPop=82 plPop=2 plN=1 kop=0
                 | C: aiN=13 aiPop=27 avg=2.1 aiG%=12.46 csPop=89 plPop=2 plN=1 kop=0
normal s42 T20 | B: aiN=13 aiPop=65 avg=5.0 aiG%=8.94 csPop=210 plPop=4 plN=1 kop=0
                 | C: aiN=13 aiPop=72 avg=5.5 aiG%=9.23 csPop=229 plPop=4 plN=1 kop=0
normal s42 T30 | B: aiN=91 aiPop=415 avg=4.6 aiG%=16.25 csPop=49 plPop=4 plN=1 kop=0
                 | C: aiN=84 aiPop=406 avg=4.8 aiG%=17.23 csPop=65 plPop=4 plN=1 kop=0
normal s42 T40 | B: aiN=130 aiPop=771 avg=5.9 aiG%=14.85 csPop=21 plPop=0 plN=0 kop=0
                 | C: aiN=124 aiPop=796 avg=6.4 aiG%=16.48 csPop=21 plPop=4 plN=1 kop=0
normal s 7 T10 | B: aiN=13 aiPop=26 avg=2.0 aiG%=11.42 csPop=85 plPop=3 plN=1 kop=0
                 | C: aiN=13 aiPop=28 avg=2.2 aiG%=12.52 csPop=88 plPop=3 plN=1 kop=0
normal s 7 T20 | B: aiN=13 aiPop=70 avg=5.4 aiG%=8.65 csPop=215 plPop=5 plN=1 kop=0
                 | C: aiN=13 aiPop=76 avg=5.8 aiG%=8.71 csPop=244 plPop=5 plN=1 kop=0
normal s 7 T30 | B: aiN=104 aiPop=469 avg=4.5 aiG%=16.99 csPop=35 plPop=6 plN=1 kop=0
                 | C: aiN=105 aiPop=496 avg=4.7 aiG%=18.41 csPop=35 plPop=6 plN=1 kop=0
normal s 7 T40 | B: aiN=143 aiPop=852 avg=6.0 aiG%=15.23 csPop=18 plPop=6 plN=1 kop=0
                 | C: aiN=141 aiPop=900 avg=6.4 aiG%=15.28 csPop=18 plPop=6 plN=1 kop=0
hard   s42 T10 | B: aiN=58 aiPop=104 avg=1.8 aiG%=17.13 csPop=6 plPop=1 plN=1 kop=0
                 | C: aiN=64 aiPop=126 avg=2.0 aiG%=19.38 csPop=6 plPop=1 plN=1 kop=0
hard   s42 T20 | B: aiN=124 aiPop=356 avg=2.9 aiG%=16.74 csPop=12 plPop=2 plN=1 kop=0
                 | C: aiN=125 aiPop=468 avg=3.7 aiG%=18.33 csPop=13 plPop=2 plN=1 kop=0
hard   s42 T30 | B: aiN=138 aiPop=853 avg=6.2 aiG%=13.01 csPop=15 plPop=0 plN=0 kop=0
                 | C: aiN=142 aiPop=980 avg=6.9 aiG%=15.99 csPop=16 plPop=3 plN=1 kop=0
hard   s42 T40 | B: aiN=138 aiPop=1116 avg=8.1 aiG%=9.02 csPop=20 plPop=0 plN=0 kop=0
                 | C: aiN=144 aiPop=1209 avg=8.4 aiG%=12.43 csPop=20 plPop=3 plN=1 kop=0
hard   s 7 T10 | B: aiN=58 aiPop=101 avg=1.7 aiG%=16.24 csPop=5 plPop=2 plN=1 kop=0
                 | C: aiN=69 aiPop=130 avg=1.9 aiG%=19.16 csPop=6 plPop=2 plN=1 kop=0
hard   s 7 T20 | B: aiN=127 aiPop=360 avg=2.8 aiG%=16.82 csPop=12 plPop=4 plN=1 kop=0
                 | C: aiN=135 aiPop=493 avg=3.7 aiG%=18.61 csPop=12 plPop=4 plN=1 kop=0
hard   s 7 T30 | B: aiN=144 aiPop=883 avg=6.1 aiG%=13.44 csPop=13 plPop=0 plN=0 kop=0
                 | C: aiN=149 aiPop=1046 avg=7.0 aiG%=14.87 csPop=13 plPop=5 plN=1 kop=0
hard   s 7 T40 | B: aiN=145 aiPop=1156 avg=8.0 aiG%=10.21 csPop=16 plPop=0 plN=0 kop=0
                 | C: aiN=147 aiPop=1264 avg=8.6 aiG%=11.97 csPop=16 plPop=5 plN=1 kop=0
```

Uwaga: w T30–T40 (Normalny i Trudny) gracz w bazie traci miasto (plN = 0), a w kandydacie nie. Świat się rozchodzi, więc sumy po T30 nie nadają się do bezpośredniego porównania. Wiarygodne są T10–T20 i pary miasto-miasto (sekcja 2).

## 5. Miasta-państwa i gracz (osobno)

- Miasta-państwa (`paired-miasta-CS.txt`): Łatwy 0 pp. Normalny: mediana +1,5 pp przy T10 (n = 41–42 pary) i przy T20 +1,5 (ziarno 42) oraz +0,4 (ziarno 7); średnia przy T10 od +0,5 do +0,9 pp. Hard: tylko 3 pary (większość miast-państw zmieniła właściciela), więc NIE ZMIERZONO wiarygodnie. Wynik sugeruje, że miasta-państwa na Normalnym też dostały premię (zgodne z decyzją Q103=B), ale to wymaga potwierdzenia na większej próbie.
- Gracz (`paired-gracz.txt`): ludność gracza identyczna w obu wersjach do T20 na wszystkich trzech poziomach (np. Normalny 2/2, 4/4; Trudny 1/1, 2/2). Brak wpływu na gracza przed T30. Po T30 rozbieżność wynika z innego przebiegu świata (sekcja 4).

## 6. Uczciwie: NIE ZMIERZONO

- Skutek w pełnych partiach (60+ tur) i w grze z tempem normalnym (x1).
- Rywal tej samej cywilizacji co gracz (brak takiego właściciela w zmierzonych światach).
- Dlaczego w T10–T20 mediana Normalnego wynosi 0 (część miast nie zmienia wzrostu) — NIE USTALONO.
- Czy premia jest rzeczywiście mnożona przez tempo x1,5 — hipoteza zgodna z danymi, ale nie sprawdzona w kodzie.
- Pochodzenie wzrostu liczby miast kind `ai` z 13 do ~100 w T30 na Normalnym i z 58 do ~140 na Trudnym (NIE ZBADANO; prawdopodobnie zmiana klasyfikacji właściciela).
- Statystyka: 2 ziarna. Rozrzut między ziarnami podano osobno; nie wyciągam wniosku o wielkości efektu ponad ±1 pp.

## 7. Co zrobiono w repo

- Zero zmian w `gra/`, `WERSJE.md`, `rust-port/`. Brak `npm run build` w repo, brak deployu, brak push.
- Kopie robocze (`gra/` obu wersji z node_modules, dist) usunięte po pomiarze; pozostałe pliki tymczasowe w scratchpad (67 MB, surowe JSON bez kopii).
- Dysk po sprzątaniu: 3,6 GB wolne (przed startem 9,6 GB). Oznaczenie: poniżej 4 GB przy dalszych kopiach.

## 8. Streszczenie skutku dla gracza (bez nazw funkcji)

Premia dla AI na Łatwym nie zmienia nic (zero). Na Normalnym AI rośnie o około 1–1,5 pkt procentowej szybciej na turę, a miasta-państwa też (mediana). Na Trudnym AI rośnie o 1,5–3 pkt procentowe szybciej. Przy tym samym rozmiarze miasta gracz nie dostaje żadnej zmiany. Wpływ na liczbę miast AI jest słaby (więcej miast AI już w pierwszych 10 turach na Trudnym, bez wyraźnej różnicy po T20). Dokładne wartości zależą od ziarna.

## 9. Pliki

- `dyspozycje/autobot/runs/R-WEB-GROWTH-DIFFICULTY-BONUS-AI-EFFECT-MEASURE-FALA970-Q1/10-operator-claude.md` (ten raport)
- `.../pomiary/surowe/{B,C}-{easy,normal,hard}-{42,7}.json.gz` (surowe zrzuty 40 tur)
- `.../pomiary/wyniki/tabela-T10-T40.txt`, `paired-miasta-AI.txt`, `paired-miasta-CS.txt`, `paired-gracz.txt`, `progress.log`
- `.../pomiary/narzedzia/` (`egypt-growth-audit-patch.cjs`, `run3.cjs`, `summ.py`, `paired.py`, `paired_kind.py`, `drive.sh`)

UWAGI-DLA-ORKIESTRATORA: (a) brak pliku DODATEK na gałęzi, (b) load average do 29 podczas pomiaru, (c) rozjazd świata po T30 utrudnia porównania sum; do zrobienia w kolejnej rundzie tylko jako zadanie orkiestratora (nie tworzono zadań, zgodnie z zakazem).
