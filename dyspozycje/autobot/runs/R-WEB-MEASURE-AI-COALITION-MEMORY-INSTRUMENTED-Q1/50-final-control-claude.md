STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1
GOAL: ustalić, czy koalicja AI przeciw graczowi-liderowi jest żywa czy martwa, z tabelą powodów nieutworzenia, round-trip zapisu i pamięć wspólnej wojny.
ZMIANY/COMMIT: kandydat 883466a83 (baza 886a4736a). `git merge-base --is-ancestor 886a4736a 883466a83` = TAK. `git diff --name-only` baza..kandydat: 39 plików, 0 poza `dyspozycje/autobot/runs/R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1/` (allowlista zachowana, brak zmian w gra/). Raport FC: ten plik.

## OCENA ZARZUTÓW (bez etykiet ról)

1. Wiersz PASYWNY s4242 (siła gracza i stosunek) — zarzut słuszny. Własny skrypt na dane/seed4242/coaldbg.jsonl: 99 wierszy, playerSila przyjmuje wyłącznie 92,5/102,5/112,5/122,5/132,5/142,5/152,5/70/0. Obrona poprawiła liczby (gracz 92,5–152,5, potem 70, od t82 0; stosunek 1,0 → 0,035 → 0). Wniosek „lider 99/99” prawdziwy. ODDAL (poprawione w 30-obrona).
2. Werdykt „ŻYWA” oparty na scenariuszu z hakami — zarzut słuszny. agg.json natural-trust: lider 28, brak_uczestnikow 41, ok 0, zdarzenia koalicji puste; s7 naturalny nie zmierzony. Skorygowany werdykt w obronie jest uczciwy: zawiązywalna mechanicznie tylko z hakami, w zwykłej partii nigdy. ODDAL.
3. gateDetail tylko dla s7 — zarzut słuszny; obrona jawnie wycofuje uogólnienie na s4242 (przyczyna blokady na s4242 NIE ZMIERZONO). ODDAL.
4. Przykład pamięci t52 — zarzut słuszny; obrona podaje poprawne tury (maks. 5 wpisów w t57/t58) i jawnie zostawia nierozstrzygniętą rozbieżność roundtrip.jsonl vs coaldbg. ODDAL.
5. Luki NIE ZMIERZONO — zarzut słuszny, luki są jawnie wymienione; to ograniczenie zakresu, nie wada raportu. ODDAL.
6. Brak bundla — zarzut słuszny. Odtwarzalność: patche i skrypty są w repo; moja próba `git apply --check` instrument-v2.patch była zablokowana przez ograniczenia narzędzia (nie powtórzona; wynik Evaluatora „czysto” przyjęty bez własnej weryfikacji). ODDAL.

Zarzutu klasy NAPRAW (FAIL) nie ma: dane surowe są w repo, liczby są odtwarzalne z plików, korekty są zgodne z danymi.

## WŁASNA WERYFIKACJA (surowe wyjście)
- seed4242/coaldbg.jsonl: 99 wierszy; playerSila = {92.5,102.5,112.5,122.5,132.5,142.5,152.5,70,0}.
- agg.json: natural-trust histogram {lider 28, brak_uczestnikow 41}, maks. AI z zaufaniem<=0 = 1 (t41), maks. suma top/gracz 0,177; trust0-v1 i trust0-rt {lider 26, brak 2, ok 13, suma_sil 18}, maks. stosunek 4,95 (t46); s7 {lider 26, brak 2, ok 16, suma_sil 15}, maks. stosunek 3,503 (t58). Zgodne z tabelą operatora i obroną.

## UWAGI (PASS-WITH-NOTES)
- 10-operator-claude.md NIE został poprawiony: nadal zawiera błędny wiersz PASYWNY, werdykt „ŻYWA mechanicznie”, przykład pamięci t52 oraz uogólnienie limitu wojen na s4242. Poprawki są wyłącznie w 30-obrona-claude.md. Dla orkiestratora: wiążące są liczby i werdykt z 30-obrona; przy cytowaniu raportu operatora trzeba uwzględnić korekty (pytanie ABC redagować wg skorygowanego werdyktu: koalicja nieosiągalna w zwykłej partii).
- Nie uruchamiałem tsc ani 5 bramek referencyjnych: kandydat nie zmienia żadnego pliku poza runs/ (kod gry identyczny z bazą 886a4736a), więc wynik bramek nie może się różnić od bazy. NIE URUCHOMIONO.
- NIE ZMIERZONO (przeniesione z operatora/obrony): s7 przy naturalnym zaufaniu; round-trip z jednoczesną koalicją i niepustą pamięcią; rozpad przez pokój; sojusze koalicyjne (f); poziomy Normalny/Łatwy; koszty jednostek „wysoki” (hipoteza, nie pomiar); przyczyna blokady wypowiedzenia na s4242; rozbieżność pamięci t52.
- Poziomy ustawień: pomiary na Trudny i „trudna” dyplomacja = maksimum (zgodnie z zasadą testowania), koszty jednostek „normalny” zamiast maksimum — odnotowane jako luka.

BLOKADY: brak
RUNDY: FC 1/5 (łącznie operator r3 + obrona r1 + FC)
NASTĘPNY KROK: integracja dokumentacyjno-pomiarowa przez orkiestratora (tylko runs/, bez gra/); pytania ABC (koalicja osiągalna w zwykłej partii? limit 1 wojny naturalnej? warunek sumy sił) redagować wg skorygowanego werdyktu i przez turniej C-018.
DEPLOY/PUSH: NIE WYKONANO
