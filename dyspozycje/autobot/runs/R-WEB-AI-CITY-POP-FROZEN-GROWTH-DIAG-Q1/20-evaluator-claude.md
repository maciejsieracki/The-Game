# 20-evaluator-claude — R-WEB-AI-CITY-POP-FROZEN-GROWTH-DIAG-Q1, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AI-CITY-POP-FROZEN-GROWTH-DIAG-Q1
GOAL: ustalić, czy zamrożony ułamek przy pop 10 jest zamierzonym limitem i skąd spadki 5→4 i 10→9 (diagnostyka, bez zmian gra/src i gra/data)
ZMIANY-COMMIT: oceniany kandydat d14e510ff (baza 554a62e45d8f2d41fdd8ac4fc901e5391205a88b); ten raport = jedyny plik dodany przez Evaluatora

## Sprawdzenia własne (liczby z surowego wyjścia)

1. Allowlista: `git diff --name-only 554a62e45..d14e510ff` = 3 pliki, wszystkie w `dyspozycje/autobot/runs/R-WEB-AI-CITY-POP-FROZEN-GROWTH-DIAG-Q1/` (10-operator-claude.md, evidence/run-4242-trace.trim.json.gz, evidence/scratch-trace-instrumentation.diff). Zero zmian w gra/src, gra/data, gra/tools, WERSJE.md, gra-robocza, rust-port. OK. (Dispatch dopuszczał nowe gra/tools/ai-city-pop-diag-*.cjs; Operator nie dodał żadnego — nie naruszenie.)
2. Brak osłabionych testów i brak zmian logiki gry: diff nie dotyka żadnego kodu ani testu. Bramki tsc i 5 referencyjnych: NIE URUCHAMIANO — kod gra/ identyczny z bazą, wynik byłby tożsamy z bazą (mutacja testów dowodowych: nie dotyczy, brak testów w kandydacie).
3. Kod (czytane na d14e510ff): `population-growth-v85.ts:356` `while (frac >= 1 && pop < popCap)` + gałąź `growthPct > 0 && pop < popCap` (przy pop>=cap brak przyrostu i brak kasowania ułamka) — potwierdza (a). `main.ts:48869` `src.population = Math.max(1, src.population - aff.kosztLudnosc)` w ścieżce zakładania miasta AI; `city-founding.ts` `pickSourceCityForFounding` = największe miasto, minPop 3 dla AI, remis losowo; `zaloz_miasto_koszt_ludnosci` domyślnie 1 — potwierdza (b). Komentarz `empire-food.ts` ~530 potwierdzony.
4. Zgodność dowodu z przebiegiem audytu: porównanie `run-4242-trace.trim.json.gz` z `evidence/live-q1/run-4242.trim.json.gz` audytu: 787 porównanych (miasto, tura) par pop + ułamek, 0 rozbieżności. Przebieg jest zgodny z audytem. Własnego ponownego przebiegu Chromium NIE wykonywałem (NIE_ZMIERZONO; opieram się na zgodności z dwoma niezależnymi zrzutami).
5. Własna analiza śladu (skrypt poza repo): tiki z pop>=cap i frac>=1 = 6 (Xi'an T27–T30, Pekin T29–T30), wyłącznie owner 1; tików z głodem/długiem/ubytkiem głodowym = 0. Spadki pop w obrębie jednego właściciela: wszystkie z nowym miastem tego właściciela w tej samej turze, poza T27 (Machu Picchu, Sparta) i T29 (Sacsayhuamán, Argos), gdzie ślad ma zdarzenia `bunt` dokładnie z tych miast (city7>city6, city10>city9 w T27) — czyli przypisanie per miasto jest rozstrzygalne z danych, wbrew „NIE_ZMIERZONO” w raporcie Operatora. Wniosek merytoryczny Operatora (nie głód, nie błąd rachunku, zamierzona blokada przy limicie) POTWIERDZONY.

## Zarzuty (ponumerowane)

1. Tabela Operatora nie zawiera kolumn żądanych w dispatchu: produkcja/zużycie/dopłata żywności, limit Spichlerza (jest tylko cap), Szczęście, Porządek, status oblężenia/okupacji/rebelii, wiek miasta (zdobyte/startowe). Dowód: nagłówek tabeli w 10-operator-claude.md; trace (`grow`) ma tylko fed/debt/cap. Brak zadeklarowany jako NIE_ZMIERZONO tylko częściowo; przyczyny (a)/(b) nie zależą od tych kolumn, więc niekrytyczne.
2. Pekin: raport nazywa go „AI, owner 1” dla całego przebiegu, a w śladzie Pekin ma owner 3 w T1–T7 i owner 1 od T8 (zmiana właściciela, np. zdobycie/aneksja). Zdarzenie ani jego przyczyna nie są opisane; dispatch żądał „właściciel i wiek miasta (zdobyte/startowe)”. Dowód: evidence/run-4242-trace.trim.json.gz perTurn[6].cities vs perTurn[7].cities (city5).
3. Błędne wpisy w tabeli: Xi'an T18 opisany „wzrost (5)”, a ślad: tik T18 city3 popPrzed 5 → popPo 5 (brak wzrostu; 5 było już po T17); Xi'an T30 opisany „wzrost (→10)”, ślad: 10→10 (brak wzrostu, ułamek 1,4425 zamrożony). Spadek w obu turach nadal zgodny z założeniem miasta, ale opisy „po wzroście” są nieprawdziwe.
4. UWAGI pkt 3: „Xi'an w tym przebiegu zapłacił 2 razy” — własna tabela Operatora pokazuje koszt założenia z Xi'an co najmniej T9, T14, T18, T21, T24, T30 (6 razy). Liczba błędna, a wniosek („AI dociska największe miasto”) jest właśnie przez to mocniejszy niż w raporcie.
5. Remis T30 opisany „10/10 z Pekinem”, a w zrzucie T30 także Luoyang ma pop 10 (Xi'an 10, Pekin 10, Luoyang 10) — remis trzech; źródło (Xi'an) wynika z losowania, nie z reguły. Źródło założenia (kto zapłacił) jest WNIOSKOWANE z różnicy populacji, nie z zapisanego zdarzenia (`aff.sourceCityId` nie jest w śladzie) — Operator nazywa to „dowodem”. Wniosek jest wysoce wiarygodny, ale bezpośredniego zdarzenia założenia ze źródłem brak.
6. Kontrola gracza (miasto gracza przy limicie) — NIE_ZMIERZONO (zgłoszone uczciwie, ale dispatch tego żądał; Rzym w T30 ma pop 4). Hipoteza UI „tury do +1” przy ułamku >=1 — NIE_ZMIERZONO, nie sprawdzono też, czy wiki/UI pokazuje regułę (dispatch: „opisz regułę i czy wiki/UI ją pokazuje”).
7. Przyczyna samych buntów (T27/T29, zdarzenia `bunt`) nie wyjaśniona (dlaczego te 4 miasta w buncie); poza ścisłym zakresem pytania, ale spadki o tych miastach są częścią „skąd spadki populacji w AI”.
8. Brak harnessu w repo: Operator nie dodał `gra/tools/ai-city-pop-diag-*.cjs`; powtarzalność opiera się na harnessie audytu i na `scratch-trace-instrumentation.diff` (dowód zapisany tylko jako diff do kopii). Kryterium binarne spełnione (JSON + Chromium, zgodny z audytem), więc nie blokuje.

## TESTY / BRAMKI
Allowlista OK; diff bez kodu; porównanie śladu z audytem 787/787 zgodnych; odczyt kodu potwierdza (a) i (b). tsc/5 bramek: nie uruchamiano (brak zmian w gra/). Własny przebieg Chromium: nie wykonano.

## BLOKADY
Brak. Poziom pomiarów: maksymalny (racja 6, pula Pracy 100%, Trudny) — zgodnie z dispatchem.

## RUNDY
1/5 (Evaluator).

## NASTĘPNY KROK
Obrona (Haiku) odpowiada na zarzuty 1–8; ewentualnie poprawić tabelę/UWAGI (zarzuty 3, 4, 5) i uzupełnić kontrolę gracza/UI (zarzut 6). Final Control.

## DEPLOY/PUSH: NIE WYKONANO
