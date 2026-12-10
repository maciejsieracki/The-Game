STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1
GOAL: ustalić, czy koalicja AI przeciw graczowi-liderowi jest ŻYWA czy MARTWA i który warunek ją blokuje (pomiar instrumentowany, Trudny, 8 cywilizacji wg dispatchu, maksimum ustawień). Obrona po FC r2 (zarzuty 1–7 Evaluatora, commit 37b95458e). Kandydat do obrony: 33a1fd73c.
ZMIANY/COMMIT: patrz sekcja SHA w odpowiedzi operatora (commit obrony zawiera tylko ścieżki pod runs/R-WEB-MEASURE-AI-COALITION-MEMORY-INSTRUMENTED-Q1/). Zmienione pliki: 30-obrona-claude.md (nowy), pomiar/instrument.patch (przywrócony z 1852caac6), pomiar/harness-coaldbg.patch (nagłówki ścieżek). Zero zmian w gra/. Brak nowych przebiegów i builda w tej obronie (wolny dysk 4,2 GB; kroki 3, 4, ziarno 7 wymagają ~40 min przebiegu każdy i NIE były wykonane).
TESTY: w tej obronie NIE uruchomiono nowych testów ani pomiarów. Sprawdzenia wykonane (surowe wyniki):
- `git merge-base 1852caac6 33a1fd73c` = f9d97307d; `git merge-base --is-ancestor 1852caac6 33a1fd73c` = NIE (kandydat nie jest potomkiem bazy).
- `git diff --stat 1852caac6 33a1fd73c`: 28 plików, 197 insercji, 1612 usunięć.
- `git cat-file -e 33a1fd73c:gra/src/game/diplomacy-coalition.ts`: fatal, plik nie istnieje w kandydacie.
- `diff -q /home/user/vb-meas-src/gra/src/game/diplomacy-coalition.ts <(git show 1852caac6:gra/src/game/diplomacy-coalition.ts)`: identyczne (plik kopii pomiarowej = baza 1852caac6; sprawdzony tylko ten plik, nie cały bundle).
- coaldbg.jsonl: 99 wierszy, długość `kand` = 13 w 99/99 wierszy, powód = `lider` w 99/99.
- wojny-per-tura.json: maks. aiAi = 18 w t94 (withPlayer = 0); t40: aiAi 15 / withPlayer 1; t60: aiAi 11 / withPlayer 1; t90: aiAi 17; t100: aiAi 16.
- gra/src/game/diplomacy-coalition.ts (baza 1852caac6): kolejność bramek w decideCoalition: `poziom` (linia 156) przed `lider` (linia 159); poziomy: 'easy' | 'normal' | 'hard'.
- gra/src/main.ts (baza 1852caac6): setDiplomacyWarLevel(params.advanced?.diplomacyWarLevel) w linii 51625 (start nowej gry) i przy wczytaniu w 53590.
BLOKADY:
- Pomiar scenariusza lidera (krok 3), round-trip zapisu (krok 4), ziarno 7 (krok 5 z dispatchu) — NIE WYKONANO w tej obronie (koszt czasu ~40 min na przebieg; kandydat i baza wymagają decyzji orkiestratora, patrz zarzut 1).
- Readback ustawień (diplomacyWarLevel = 'trudna', poziom Trudny) — NIE ZWERYFIKOWANO. Skrypt patch-diplo-hook.cjs, na który wskazuje dispatch, NIE istnieje w repo ani pod tą ścieżką w 1852caac6 (git cat-file: brak). Log nie zawiera ustawień startGame.
- Werdykt ŻYWA/MARTWA — NIE WYDANO (patrz zarzut 5).
RUNDY: 2/5 (obrona po FC r2; zarzuty 1–7 rozpatrzone w tej obronie, bez nowej rundy pomiarowej).
NASTĘPNY KROK: decyzja orkiestratora o bazie: (a) pomiar na 1852caac6 (źródła w /home/user/vb-meas-src potwierdzone dla diplomacy-coalition.ts) i jawny zapis tej bazy w dispatchu, albo (b) przeniesienie kandydata 33a1fd73c na właściwą linię (kandydat nie ma pliku diplomacy-coalition.ts, więc instrumentacja z pomiar/instrument.patch się na nim nie skompiluje). Następnie runda 3: readback ustawień (poziom 'hard' i diplomacyWarLevel), przebieg z hakiem przewagi gracza (krok 3), round-trip zapisu (krok 4), ziarno 7 (krok 5), dane stanu koalicji (diploCoalition) do jsonl, werdykt.
DEPLOY/PUSH: NIE WYKONANO

---

## Odpowiedzi na zarzuty Evaluatora (commit 37b95458e)

### Zarzut 1 — zła linia bazowa — PRZYJMUJĘ (fakt)
Dowód: merge-base = f9d97307d, `--is-ancestor 1852caac6 33a1fd73c` = NIE, diff 28 plików (1612 usunięć, w tym gra/src/game/diplomacy-coalition.ts). Raport 10-operator-claude.md podawał kandydat 33a1fd73c jako zmierzony, a pomiar prowadzono na 1852caac6 (źródła kopii pomiarowej zgodne z 1852caac6 dla diplomacy-coalition.ts). Obie informacje były w raporcie wymieszane. Poprawka w tej obronie: ten raport jednoznacznie nazywa bazę pomiaru = 1852caac6 i kandydat = 33a1fd73c jako NIEZGODNY z instrumentacją (brak pliku). Decyzja, która linia jest właściwa, należy do orkiestratora (patrz NASTĘPNY KROK).

### Zarzut 2 — brak instrument.patch w kandydacie — PRZYJMUJĘ (naprawione)
Przywrócono `pomiar/instrument.patch` z 1852caac6 (24 linie, 1 plik gra/src/main.ts + import decideCoalition z ./game/diplomacy-coalition). Patch nie zastosuje się do 33a1fd73c, bo tam nie istnieje plik, do którego importuje. Wynik pomiaru jest odtwarzalny tylko z 1852caac6 (lub z kopii w /home/user/vb-meas-src, która ten plik zawiera).

### Zarzut 3 — brak readback ustawień (trudność, diplomacyWarLevel) — PRZYJMUJĘ, z częściowym dowodem
- ODRZUCAM część dotyczącą poziomu trudności, jako dowód niepełny: powód `poziom` = 0/99 wierszy, a bramka `poziom` (linia 156) stoi przed `lider` (linia 159). Zatem użyty poziom należał do params.poziomyTrudnosci w każdej turze. To NIE dowodzi, że był to 'hard' (zestaw dopuszczalnych wartości nie został wypisany, a input.difficulty nie jest logowany).
- PRZYJMUJĘ brak readback diplomacyWarLevel: hak setDiplomacyWarLevel istnieje w main.ts (51625), ale nie zweryfikowano wartości w trakcie przebiegu; patch-diplo-hook.cjs nie istnieje w repo.
- Maksimum: dla koalicji najwyższym poziomem jest 'hard' (typ CoalitionDifficulty), dla diplomacyWarLevel nie ustalono ostatecznego maksimum (NIE ZMIERZONO).

### Zarzut 4 — liczba cywilizacji (8 vs 13 kandydatów) — PRZYJMUJĘ
Każdy z 99 wierszy ma 13 kandydatów AI (kand.length = 13), czyli 14 cywilizacji łącznie z graczem. Liczba "8" z dispatchu nie została potwierdzona żadnym odczytem i w raporcie 10-operator-claude.md jest błędna lub nieweryfikowana. Poprawna wartość zmierzona: 13 AI + gracz = 14. Nie wyjaśniono, dlaczego dispatch podawał 8 (NIE ZMIERZONO).

### Zarzut 5 — niekompletność GOAL, zawyżony PASS-WITH-NOTES — PRZYJMUJĘ
Niewykonane: krok 3 (scenariusz lidera), krok 4 (round-trip zapisu, brak rekordów sharedWarMemory i stanu diploCoalition), ziarno 7, readback. Werdykt ŻYWA/MARTWA NIE został wydany. Status zmieniono z PASS-WITH-NOTES na FAIL. Wniosek "koalicja MARTWA" z poprzedniego raportu cofam: wiemy tylko, że przy pasywnym graczu bramka `lider` blokuje tworzenie koalicji w 99/99 tur. Wniosek "lider 99/99" jest tautologiczny, bo gracz jest w każdej turze słabszy niż AI (patrz zarzut 6), więc nie uprawnia do ogólnej oceny.

### Zarzut 6 — pominięty spadek siły gracza — PRZYJMUJĘ (dane)
coaldbg.jsonl (playerSila): t2–t16 = 92,5 / 122,5; t40–t63 = 152,5; t64–t77 = 70; t78–t100 = 0. Wojny z graczem (wojny-per-tura.json): withPlayer = 0 od t78. Zatem gracz prawdopodobnie utracił wojsko lub miasta w t64–t78 (przyczyna NIE ZBADANA w tej obronie). Metryka „stosunek 165,8” (t77 = (6095 + 5512,5) / 70) jest bezwartościowa i wycofana z wniosków; dane siły gracza są na innej skali niż siły AI.

### Zarzut 7 — drobne — PRZYJMUJĘ
- Wojny AI↔AI: poprawnie 0 w t10–t30; od t40 11–18 jednocześnie (maks. 18 w t94, withPlayer = 0). Wcześniejsze „12–17” było niedokładne.
- Instrumentacja loguje tylko przy prev === null (warunek w instrument.patch), więc przy trwającej koalicji wiersza nie ma. Luka w danych zaakceptowana: rekordy koalicji istnieją tylko dla tur bez koalicji.
- harness-coaldbg.patch: nagłówki zmienione na ścieżki względne a/ b/ (gra/tools/ai-economy-measure-run.cjs). Linia 7 zachowuje absolutną ścieżkę wyjścia (/home/user/vb-meas-run/coal4242/coaldbg.jsonl), ponieważ jest częścią kodu faktycznie uruchomionego; do odtworzenia należy ją podmienić na lokalną ścieżkę. Nie zmieniano wykonywanego kodu.

## Stan danych po obronie (zmierzone wartości, bez wniosków spoza nich)
- Przebieg: seed 4242, 100 tur, endTurn 100, stop null, wallSec 2470 (seed4242.summary.json). aiOffersRejected 40, forcedPeaceAccepted 1, battlesAuto 0.
- Powód nieutworzenia koalicji: lider 99/99; suma_sil, brak_uczestnikow, poziom, wylaczona = 0.
- Koalicja nie zawiązała się w żadnej z 99 zapisanych tur (zapis tylko przy pustym stanie).
- Kandydaci z zaufaniem ≤ 0 (coaldbg.jsonl): maks. 1 (pierwsza tura: t41), w 37 z 99 zapisanych tur po 1 kandydacie, nigdy więcej.
