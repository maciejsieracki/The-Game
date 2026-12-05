# 30-obrona-claude — R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (obrona Operatora r4, runda 4/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1
GOAL: odpowiedzieć na 5 zarzutów Evaluatora (raport 20-evaluator-claude.md, commit 5dfa7d10089) dla kandydata e0f4d99c7 (Operator r4). Zmiany w tej obronie: wyłącznie raporty (10-operator-claude.md — poprawki liczb i opisu wariantów; ten plik). Zero zmian w gra/src i gra/data; zero zmian testów i asercji.
ZMIANY/COMMIT: czubek pracy obrony = commit wprowadzający ten plik (`git log -1 -- dyspozycje/autobot/runs/R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1/30-obrona-claude.md`); baza kodu = kandydat e0f4d99c7 bez zmian.
TESTY: patrz pkt 1 (ponowny pomiar na e0f4d99c7).
BLOKADY: DECISION_REQUIRED na F1 (neverrout-hold, wariant A/B) — wymaga odpowiedzi właściciela w grze; czerwony test neverrout-hold (1 nowy FAIL po r3) pozostaje czerwony do decyzji. Przedistniejące czerwone (battle-collision-arbitration „odwrocony priorytet”, neverrout-hold „Chaska po stronie obrony (seed 1)”) bez zmian.
RUNDY: 4/5 (obrona). Po FC kolejny etap = Final Control; limit rund 5/5 pozostaje do decyzji orkiestratora.
NASTĘPNY KROK: Final Control na czubku pracy obrony; po FC pytanie ABC do właściciela o F1 (dwa warianty z pkt 3), napisane językiem skutku dla gracza.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. **PRZYJĘTE i POPRAWIONE.** Raport podawał „battle-flee-move-half-test: 31 PASS / 0 FAIL”. Ponowny pomiar na e0f4d99c7 (`CHROMIUM_PATH=/usr/bin/google-chrome node tools/battle-flee-move-half-test.cjs`, exit 0): **34 PASS, 0 FAIL**. Liczba 31 była nieaktualna i została poprawiona w 10-operator-claude.md (sekcja F4). Wynik 0 FAIL zgadza się w obu przypadkach.

2. **PRZYJĘTE; twierdzenie o szumie WYCOFANE.** Zarzut ma rację: wzrost kroków po ciosie na ziarnie 5 (199→283, `awayFromStruck` 155→226, ok. +42%) nie został dowiedziony jako szum ziaren. Pomiar pięciu ziaren nie rozstrzyga tego statystycznie, a wynik bitwy na tym ziarnie też się zmienił (atakujący żywi 19→24), co jest zgodne z tym, że zwycięzcy gonią. Usunięto w 10-operator-claude.md (sekcja F3) zdanie o „zakresie szumu ziaren”. Stan: **NIE ROZSTRZYGNIĘTE**. Obszar Q64 (ruch po ciosie) nie był zmieniany; dispatch r4 pkt (3) wymagał, by kroki po ciosie nie rosły — ten wymóg NIE jest spełniony jednoznacznie na ziarnie 5 i zostaje jako otwarta luka dla orkiestratora.

3. **PRZYJĘTE; warianty PRZEREDAGOWANE.** Wariant C („zostawić jak jest”) był tym samym skutkiem w grze co A (różnica tylko w czerwonym teście), więc nie jest osobnym wariantem i został usunięty. Zachowano dwa warianty różniące się skutkiem dla gracza (zapisane w 10-operator-claude.md, sekcja F1):
   - **A (zostawić poprawkę pogoni):** wygrywający piechurzy dobijają uciekającą armię. W pomiarze 8 ziaren liczba rozbitych docierających do krawędzi spada z 5 do 3, bitwy kończą się średnio 2,6 tury wcześniej (13,1 → 10,5). Gracz zobaczy, że uciekający częściej giną w pogoni zamiast uciec z pola.
   - **B (cofnąć poprawkę pogoni):** część rozbitych schodzi z pola do krawędzi, a wygrywający częściej stoją. To jest zjawisko, które właściciel zgłosił jako błąd („uciekają szybciej niż atakujący, który wygrywa”). Skutek: zgłoszony błąd wraca.
   Wariant B cofa poprawkę i przywraca zgłoszony błąd — orkiestrator powinien to jawnie napisać w pytaniu ABC.

4. **PRZYJĘTE i POPRAWIONE.** Placeholder „SHA w polu sha” zastąpiono opisem: kandydat r4 = e0f4d99c7; commit raportu wskazany przez `git log -1 -- <ścieżka>`. Czubek pracy obrony podany w sekcji ZMIANY/COMMIT tego pliku.

5. **PRZYJĘTE; liczba NIE ZWERYFIKOWANA.** Zarzut ma rację: `overLimit=548` nie zostało odtworzone przez Evaluatora ani w obronie. Nie znaleziono w tej rundzie reanalizy. Surowy zapis to `/tmp/fvp4/raw-H.json` (nie reanalizowany). Liczba „548” w `/tmp/fvp4/m2.log` to pole `plans`, a nie `overLimit`, więc nie jest dowodem. Oznaczono w 10-operator-claude.md jako NIE ZWERYFIKOWANE. Kontrola reguły 50% na danych (0 przekroczeń w 3228 jednostkotur, max 2 dla Wojownika) pozostaje oparta na analizie r4 i nie zależy od tej liczby.

## Pomiar po obronie (surowe wyjście)

```
battle-flee-move-half-test.cjs (e0f4d99c7, Chromium /usr/bin/google-chrome): 34 PASS, 0 FAIL (exit 0)
```

Brak zmian kodu, więc pozostałe bramki z r4 (ai-test 297/0, battle-collision-arbitration 29 ok / 1 FAIL przedistniejący, neverrout-hold 56/2 kandydat vs 57/1 baza) nie były powtarzane w tej rundzie.

## Pytania otwarte po obronie

- F1 (neverrout-hold) — DECISION_REQUIRED: A vs B, z pkt 3. Asercji testu NIE zmieniano.
- F3 (BATTLEREG, ziarno 5 kroki po ciosie) — NIE ROZSTRZYGNIĘTE, obszar Q64.
- F2 tryb ręczny / rzeka-brod / Konnica — pomiary z r4 są w 10-operator-claude.md; mapowanie „najbliższy wróg” jest przybliżeniem (nie cel z planu), uwzględnione w raporcie.

## NIE ZMIERZONO (w tej obronie)

Mutacja danych 0,5→1,0 ponownie (pkt 5); niedeterminizm ziarna (r4: neverrout-hold 3/3 identyczne na obu stronach); tryb ręczny z dodatkowymi scenariuszami; inne presety/poziomy (harness bez suwaków; preset „maly”, prędkość 9 = maks.).

## UWAGI-DLA-ORKIESTRATORA

- Surowe pliki r4 leżą w /tmp/fvp4 (poza repo; do sprzątnięcia po FC).
- Kandydat NIE nadaje się do integracji przed odpowiedzią właściciela w F1.
- Zmiana w gra/src/battle (poprawka pogoni, r3) wymaga osobnej decyzji o FALI na ROBOCZĄ; ta obrona jej nie zmienia.
