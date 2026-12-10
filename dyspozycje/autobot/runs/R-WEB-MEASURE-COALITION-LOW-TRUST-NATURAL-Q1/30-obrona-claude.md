STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/ w repo)
TEMAT: R-WEB-MEASURE-COALITION-LOW-TRUST-NATURAL-Q1
GOAL: obrona raportu 10-operator-claude.md po zarzutach Evaluatora (ea644f287260e5920076cbb2929ff8ed470a609f): poprawna baza commita, odtwarzalny skrypt, korekta liczb, korekta wniosków bez oparcia w danych.
RUNDA: 2/5 (obrona, Operator HAIKU 5.5)

## ZMIANY/COMMIT

Commit tworzony na origin/main (886a4736a). Zawiera wyłącznie:
- `dyspozycje/autobot/runs/R-WEB-MEASURE-COALITION-LOW-TRUST-NATURAL-Q1/` (dane, analiza, skrypt, raporty);
- `pomiar/uruchom-trzy-przebiegi.sh` przepisany na ścieżki względne (zmienne TOOLS, BUILD, DATA; brak ścieżek /home/user/...).
Zero zmian w `gra/`. Kod mierzony pozostaje ea93fe86d (obiekt commita obecny lokalnie; w repo jako kod NIE zintegrowany).
Sha czubka: podane w polu `sha` odpowiedzi (wynik `git rev-parse HEAD` po commicie).

## ODPOWIEDZI NA ZARZUTY

1. **Baza kandydata — PRZYJMUJĘ.** c7b8a5555 był błędnym commitem (rodzic 886a4736a, cofał kod progu 10 i kasował katalog R-WEB-DIPLO-...-LOW-Q1). Poprawka: commit pomiaru zbudowany od origin/main, tylko katalog runs/<ID>. Kod mierzony jest opisany jako ea93fe86d (refs/keep/ALLY3B-r1-def według dispatchu), a NIE jako część tego commita. Ten commit nie jest kandydatem do integracji kodu.

2. **Odtwarzalność pomiaru — PRZYJMUJĘ częściowo.** Ścieżki w skrypcie są teraz względne (zmienne TOOLS/BUILD/DATA), a skrypt kończy się blokadą, gdy brak narzędzi. Potwierdzam, że `run-coal.cjs`, `patch-diplo-hook.cjs` i `instrument-v2.patch` NIE są w repo ani w gałęzi `autobot-wip/ALLY3MEAS-r3` pod nazwami z dispatchu (sprawdzone `git ls-tree`). Pomiar NIE jest odtwarzalny z repo. Nie dodaję narzędzi z pamięci. Summary nadal nie zawiera skrótu bundla ani odczytu progZaufaniaKoalicji (potwierdzone: readback tylko difficulty i diplomacyWarLevel). Próg 10 wynika tylko z danych, nie z odczytu.

3. **Błędne liczby — PRZYJMUJĘ (sprawdzone z surowych danych, coaldbg.jsonl, pole `kand[].zaufanie`, t41–70).** Poprawne wartości zaufania AI→gracz (min / mediana / maks):
   - LIDER s7, t41–70: 0 / 15 / 20 (raport podawał med ~9, maks ~18 — błąd).
   - LIDER s4242, t41–70: 0 / 9 / 27,77 (raport podawał maks ~19–23 — błąd; maksimum to t70).
   - t5–40 (bez zmian): s4242 3 / 15 / 20,81; s7 3 / 15 / 20.
   - Maks. liczby AI z zaufaniem <10 na turę: s4242 t2–40 = 3, t41–70 = 4; s7 t2–40 = 3, t41–70 = 3.

4. **Przyczyna wypadnięcia uczestnika 19 w t40 — PRZYJMUJĘ.** Dane (coaldbg s4242): t39 sojusze [[13,19],[13,4],[19,4]]; t40 `czlonkowiePrev` pokazuje `wojnaZInnymiCzlonkami` 13→[19] i 19→[13] (członkowie koalicji toczą wojnę ze sobą), a sojusze w t40 to [[13,4]]. Pole `kandydatB` dla 19 pozostaje `true` także w t40 i t41, więc sformułowanie „19 wypadł z uczestników w t40” jest niepewne. Przyczyna (błąd gry, artefakt instrumentacji czy skutek wspólnych wojen) NIE ZMIERZONO. Dodatkowo: pole `wypowiedz` w coaldbg t40 = [13,4], a w coalstate wypowiedzieli = [4] (rozbieżność z raportu 10 pozostaje; źródło rozstrzygnięcia nie jest znane).

5. **„0 migotań, histereza niepotrzebna” — PRZYJMUJĘ.** Dane: trzech AI ma zaufanie <10 od t2 i w fazie przed wojną nie przekracza progu (zaufanie 3, 9–9,5). Pomiar nie zawierał sytuacji zbliżonej do progu od góry, więc brak migotania to brak danych, nie wynik. Wniosek o histerezie wycofuję: **migotanie NIE ZMIERZONO**; histereza bez danych nie jest rekomendowana ani odrzucana.

6. **„Zaufanie nie ogranicza zawiązania” — PRZYJMUJĘ.** Limit epoki Brąz = 3 (limitEpoki 3), minUczestnikow = 2, a dokładnie 3 AI mają zaufanie <10 i to one są uczestnikami. Przy 1–2 takich AI koalicja by nie powstała. Wniosek „osiągalność 2/2” zależy od startowego rozkładu zaufania (n=2 ziarna) i jest ograniczony. Pole `nKandydatowB=0` w `warunki` przy `kandydatB=true` u trzech AI jest niespójne i NIE ZOSTAŁO WYJAŚNIONE (zostaje jako dług pomiaru).

7. **Rozpad t43 jako skutek klonów — PRZYJMUJĘ.** Dane: s4242 t42→t43, kandydat 13: siła 18 515 → 1 930; powód `suma_sil`, sumaSil 9 254 vs próg 19 878. Scenariusz z klonami gracza jest sztuczny; wniosek o „rzadkości koalicji w zwykłej grze” NIE JEST wnioskiem z tego pomiaru.

8. **Kontrola pasywna i gateActiveTurns / bypassApplied — PRZYJMUJĘ.** Dane: `dane/passive-s4242/seed4242.summary.json` counters.gateActiveTurns = 1, bypassApplied = 1 (dosypka t56). Koszt jednostek „normalny” NIE ZMIERZONO na „wysoki” (zgodnie z zasadą testowania: maksimum kosztu to wysoki; pomiar na nim nie został wykonany). Kontrola pasywna nie jest czysta; wynik 0 tur z koalicją wymaga tej zastrzeżenia.

## KOREKTA TABELI (zamiast tabeli z 10-operator-claude.md)

| Przebieg | zawiązanie | ostrzeżenie | wojna | rozpad | migotanie | zaufanie AI→gracz t5–40 / t41–70 (min/med/maks) | AI <10 (maks/tura) |
|---|---|---|---|---|---|---|---|
| LIDER s4242 | t28 (3 AI: 13, 19, 4) | t37 | t40: wypowiedzi wg coaldbg [13,4], wg coalstate [4] (NIEROZSTRZYGNIĘTE); wojna 13↔19 w t40 | t43, suma sił | NIE ZMIERZONO (1 zawiązanie, 1 rozpad) | 3/15/20,8 · 0/9/27,8 | 3 · 4 |
| LIDER s7 | t28 (1, 4, 16) | t37 | t40 Celtowie (16) wg dziennika; t41 Zulusi (1) | t43, suma sił | NIE ZMIERZONO | 3/15/20 · 0/15/20 | 3 · 3 |
| PASYWNY s4242 | brak (60 tur) | brak | brak | brak | 0 zdarzeń | 0 (t41) — maks. 24 (t60) | 3–4 |

Uwaga: wartości w tabeli PASYWNY są z raportu 10 i NIE zostały ponownie przeliczone w tej rundzie (nie dotyczy zarzutów 3 — zarzut 3 dotyczył wyłącznie dwóch przebiegów lidera).

## WYCOFANE WNIOSKI

- „Migotanie 0 — histereza niepotrzebna” — wycofane (zarzut 5).
- „Zaufanie nie ogranicza zawiązania” — wycofane; zastąpione stwierdzeniem o zależności od 3 AI z zaufaniem <10 i limitu Brązu (zarzut 6).
- „Próg 10 daje sensownie rzadką, ale osiągalną koalicję” — ograniczone do 2 ziaren lidera i tylko do scenariusza z klonami; osiągalność na 2/2 zależy od startowego rozkładu zaufania.

## TESTY / POMIARY

- Nie uruchomiono nowych przebiegów Chromium w tej rundzie (brak narzędzi w repo, kopia kodu ea93fe86d i bundle w `pomiar/build` nie istnieją w tej sesji).
- Sprawdzenia wykonane: `git merge-base --is-ancestor ea93fe86d c7b8a5555` (nie, potwierdzone); `git diff --stat ea93fe86d c7b8a5555` (30 plików, potwierdzone zarzut 1); przeliczenie zaufania z coaldbg.jsonl (node, wartości w tabeli powyżej); `git ls-tree` na origin i na FETCH_HEAD ALLY3MEAS-r3 (narzędzi brak).
- Bramki gra/ (tsc, testy) nie dotyczą: zero zmian w gra/.

## NIE ZMIERZONO (jawnie)

- Przyczyna wypadnięcia 19 w t40 i rozbieżność wypowiedzi t40 (coaldbg vs coalstate).
- Migotanie (brak przypadków; potrzebna sytuacja z zaufaniem tuż nad/pod progiem).
- Pole `nKandydatowB=0` przy kandydatB=true.
- Skrót bundla i odczyt progZaufaniaKoalicji w summary.
- Koszt jednostek „wysoki” (maksimum zgodnie z zasadą testowania) — nie zmierzono; maksimum poziomu trudności: Trudny (hard), dyplomacja „trudna”, 8 cywilizacji.
- Więcej niż 2 ziarna lidera.

## BLOKADY

- Narzędzia pomiaru (run-coal.cjs, patch-diplo-hook.cjs, instrument-v2.patch, harness) nieobecne w repo i w gałęzi ALLY3MEAS-r3: bez nich nie ma odtworzenia przebiegów. Wymagane: dostarczenie narzędzi (commit do repo) albo decyzja orkiestratora o rezygnacji z odtwarzalności przy zachowaniu danych jako obserwacji.

## RUNDY

2/5 (runda 1: c7b8a5555, FAIL-like zarzuty Evaluatora; runda 2: ta obrona)

## NASTĘPNY KROK

Evaluator (SONNET): ponowna weryfikacja liczb z tabeli (zarzut 3) i commita: zakres plików tylko runs/R-WEB-MEASURE-COALITION-LOW-TRUST-NATURAL-Q1/, rodzic = 886a4736a. Dla właściciela (poza tym tematem, bez mechanizmów w pytaniu): czy prog 10 przyjąć jako kierunek dalszych pomiarów; na tym etapie ta decyzja NIE jest wnioskiem z pomiaru.

## DEPLOY/PUSH: NIE WYKONANO
