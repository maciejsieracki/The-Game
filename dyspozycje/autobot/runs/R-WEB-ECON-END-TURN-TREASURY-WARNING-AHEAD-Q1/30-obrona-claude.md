STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ECON-END-TURN-TREASURY-WARNING-AHEAD-Q1
GOAL: Zapowiedź zbliżającej się blokady skarbca (Q109=A): komunikat z liczbą tur, brakiem złota i szacunkową liczbą jednostek do rozwiązania; blokada bez zmian; zapowiedź nie blokuje tury. Obrona kandydata 0745595c5 (baza 567814d09), odpowiedź na zarzuty 1–8 z raportu Evaluatora 465222d71.

ZMIANY-COMMIT: patrz sekcja poniżej (commit obrony r2, pliki allowlisty).
- gra/src/game/no-negative-stocks.ts: prognozaSkarbcaZapowiedz przyjmuje opcje {liczbaJednostek, zyskRozwiazania}; nowa funkcja jednostkiDoRozwiazaniaSzacunek; prognoza po turze < 0 ZAWSZE daje zapowiedź (zaTur 1); warunek saldo < 0 (ściśle).
- gra/src/main.ts: nnsEndTurnTreasuryWarningEvent przekazuje liczbę jednostek (_nnsZapowiedzJednostki = playerEconUnitsForUpkeep.length) i zysk rozwiązania (_nnsZyskSkarbiec) oraz NNS_ZAPOWIEDZ_HORYZONT; reszta bez zmian.
- gra/tools/end-turn-treasury-warning-test.cjs: nowe asercje (7, 7b, 7c, 12, mutant „<= 0”).
- docs/PORADNIK-GRACZA/08-ekonomia-imperium.md: jedna wzmianka o wpisie „Skarbiec pod presją” (§49.3).
- gra/src/data/wikiBundle.json: wygenerowane przez gra/tools/bundle-wiki-for-game.cjs (diff 1 linia; strażnik wiki-rules-text-guard GREEN).

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ. Wzmianka dodana w docs/PORADNIK-GRACZA/08-ekonomia-imperium.md (§49.3), wiki bundle przegenerowany. Dowód: wiki-rules-text-guard-test 18 PASS / 0 FAIL.
2. PRZYJMUJĘ. Komunikat podaje liczbę jednostek: „Podnieś podatek albo rozwiąż ok. N jednostek.” (albo ogólnie, gdy N niedostępne). N = ceil(brak / (zysk rozwiązania / liczba jednostek)), gdzie zysk = utrzymanie jednostek z dźwigni bramki. ZAŁOŻENIE: przeciętne utrzymanie jednostki (jednolite; brak wyliczenia per typ). Test 7c: brak 20 przy 10 zł/jednostkę → „ok. 2 jednostki”; nieosiągalne → ogólny komunikat; odmiana 1 jednostka.
3. ODRZUCAM z dowodem. Bramka żywności nie obejmuje gracza: main.ts nnsGateForPlayer ustawia `ignorujZywnosc: true` (R-WEB-STARVATION-IMPL-Q44A, „brak żywności nie blokuje tury gracza”), a decideEndTurnGate usuwa braki spichlerza (no-negative-stocks.ts, blok `if (extra.ignorujZywnosc)`). Zapowiedź dotyczy skarbca zgodnie z decyzją Q109=A. Głód wojska to osobny mechanizm, poza zakresem tego tematu.
4. PRZYJMUJĘ JAKO NIE ZMIERZONO. N=3 wynika z arytmetyki testów (scenariusz 16/16: blokada za 2 tury od bieżącej; 8/8 bez zapowiedzi w oknie), NIE z pomiaru na żywej partii. Pomiar na żywo wymaga pełnej partii od T17 (harness LIVEHARN) — poza tą rundą. Zrzut komunikatu w przeglądarce: NIE ZMIERZONO (build dist nie był wykonywany w tej rundzie). Parametr N jest stałą NNS_ZAPOWIEDZ_HORYZONT (łatwa zmiana po pomiarze).
5. PRZYJMUJĘ CZĘŚCIOWO. Logika wyboru zapowiedzi jest w czystej funkcji (testowana). Okablowanie w main.ts sprawdza test 12 (przez odczyt pliku): zapowiedź dokładana do events, przekazanie horyzontu/jednostek/zysku, zniknięcie przy blokadzie nnsGateForPlayer().blokada. Pełne zachowanie zdarzenia w grze NIE ZMIERZONO na żywo.
6. PRZYJMUJĘ. Dodano test 7b (saldo dokładnie 0 w turze 1 → zapowiedź za 2 tury, nie za 1) oraz mutant „saldo <= 0” w sekcji 11: test wykrywa tę mutację (baza zaTur 2, mutant 1).
7. PRZYJMUJĘ. Gdy prognoza po turze jest < 0, zapowiedź pokazuje się zawsze (zaTur 1, „Na koniec tej tury skarbiec nie wystarczy na koszty (zabraknie ok. X złota).”), także gdy bramka nie blokuje z braku dźwigni. Gdy bramka blokuje, zapowiedź znika (karta blokady). Test 7.
8. PRZYJMUJĘ W CZĘŚCI. Założenie liniowe (netto tury utrzymuje się) jest opisane w docstringu prognozaSkarbcaZapowiedz i w komunikacie nie występuje. Dokładność „ok. N tur” względem faktycznego przebiegu partii: NIE ZMIERZONO.

TESTY (na worktree po zmianach, Node v22.23.5):
- npx tsc --noEmit: rc 0 (czysto)
- end-turn-treasury-warning-test.cjs: 29 passed, 0 failed (było 20/0; nowe asercje 7, 7b, 7c, 12, mutant <=0)
- no-negative-stocks-test: 25/0; no-negative-stocks-endturn-test: 19/0; no-negative-stocks-end-turn-gate-levers-test: 36/0; end-turn-block-event-test: 36/0; no-negative-stocks-projection-test: 49/0; logic-test: 213/213; tech-tree-test: 20/0; research-test: ALL GREEN; unit-replace-full-cost-test: 40/0; combat-test: OK; wiki-rules-text-guard-test: 18 PASS / 0 FAIL
- end-turn-gate-projection-only-test: 48 passed, 1 failed — (11b) „projekcja odtwarza autoRaiseRationsForGrowth” — PRZEDISTNIEJĄCE: ta sama wartość 48/1 na bazie 567814d (main.ts z bazy podmieniony na chwilę, potem przywrócony). Nie związane z tym tematem.
- git diff --check: czysto.

BLOKADY: brak infrastrukturalnych (npm ci --ignore-scripts wykonany; podpis commita zwykły).
RUNDY: 2/5 (obrona po zarzutach Evaluatora r1).
NASTĘPNY KROK: Evaluator r2 (zarzuty 4 i 8 pozostają NIE ZMIERZONO na żywo — do decyzji orkiestratora, czy wymagać pomiaru live przed integracją).
DEPLOY/PUSH: NIE WYKONANO
