STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FIRST-STRIKE-STOP-HINT-Q1
GOAL: oznaczenie „Cios w następnej turze” przy jednostce zatrzymanej przez regułę pierwszego zbliżenia; zero zmiany wyników bitew (Q113=B)
ZMIANY/COMMIT: runda 3/5 (Operator Sonnet 5.5 — wyjątek po 2 nieudanych rundach Haiku). Baza kandydata 32257a4fb (kod gry bez zmian względem 208e3dc38 poza battleScene.ts: 53 linie dodane, 1 zmieniona — hook `_noteStrikeNextTurn`, strażnik DOM, usuwanie znacznika w `_tickFloatLabels`). Commity tej rundy: 229ffe68c (porównanie IDENTYCZNE: firstBlows na wspólnej długości), c37d02e25 (zrzuty + pomiary), oraz commit raportu (czubek). Wcześniejsze (poprzedni Operator): krok 1 straż środowiska bezgłowego (5db8b26d1), krok 2 test behawioralny 28 asercji / 9 mutacji (3f78b4095), narzędzia pomiarowe (1ba27c3b0, 32257a4fb).
Log bitwy NIE jest zmieniany: komunikat idzie wyłącznie do warstwy wyświetlania (znacznik DOM), nie do `this.log`.

TESTY (wszystko liczby z surowego wyjścia; najwyższy poziom: fort obrońcy, 3 jednostki, oba tryby trafień „losowe” i „pewne”):

1) Tabela IDENTYCZNE baza 208e3dc38 vs kandydat — 522 biegów na prawdziwej scenie w Chromium (sonda stophint-identical-driver.cjs; ziarna 1000–1019 losowe ×20, pewne ×3; strona atakująca barbarzyńca i gracz; fort obrońcy tak/nie dla 1 Wojownika):
 - ścieżki „pomiń” (skip) i „instant”: 368 biegów, wszystkie DOKOŃCZONE w obu wersjach, IDENTYCZNE 368/368 (zwycięzca, rundy, HP wszystkich jednostek, pozycje, sekwencja ciosów, skrót całego logu), hintsShown = 0 (znacznik nigdy nie pojawia się w przewijaniu/instant).
 - tryb ręczny „manual-hold” (gracz trzyma, komputer podchodzi): ponownie zmierzone na 16 biegach przy braku obciążenia (TMO 100 s): baza 16/16 dokończone, kandydat 16/16 dokończone, IDENTYCZNE 16/16, hintsShown kandydata = 16 (dokładnie po jednym zatrzymaniu), baza 0.
 - tryb ręczny „manual-attack” (gracz atakuje) oraz reszta „manual-hold” z pierwszego biegu: 153 biegów niedokończonych w czasie sondy (tryb ręczny liczy czasem rzeczywistym animacji; w obu wersjach); porównanie: sekwencja ciosów jednej wersji jest prefiksem drugiej i pierwsze trafienia zgodne na wspólnej długości — ZGODNY-PREFIKS 153, ROZNE 0. Wynik końcowy tych biegów NIE ZMIERZONO (limit czasu rzeczywistego), zgodność potwierdzona tylko na prefiksie.
 - RAZEM 522: IDENTYCZNE(dokończone) 369 + ZGODNY-PREFIKS 153, ROZNE 0, NIEROZSTRZYGNIĘTE 0. hintsShown kandydata 129 (tylko tryb ręczny), bazy 0. Pliki: pomiary/compare-identyczne-baza-vs-kandydat.txt, pomiary/compare-manual-hold-dokonczone-16.txt, pomiary/*.json.gz.
 Uwaga metodyczna: pierwsze porównanie dało 18 „ROZNE” — wszystkie to biegi, w których krótszy bieg kandydata (limit czasu przy obciążeniu CPU równoległymi testami) nie doszedł do 4 trafień, więc `firstBlows` miały różną długość; ich sekwencje ciosów były prefiksami. Porównanie poprawiono na wspólną długość (229ffe68c) i część (manual-hold) zmierzono ponownie bez obciążenia: IDENTYCZNE 16/16.

2) 12 testów battle-* (kolejność ls, sekwencyjnie, exit code; baza 208e3dc38 | kandydat) — pomiary/battle12-*.txt:
 attack-dir-per-selection 0|0 · attack-move-order 0|0 · attack-move-pointer 0|0 · banner-retreat-overlap-live 0|0 · cap-500 0|0 · cavalry-flank-default 0|0 · cavalry-front-flank-placement 0|0 · collision-arbitration 0|0 (581 s w obu — blisko limitu 580 s, wynik 0 w obu) · collision-manual-unselected 0|0 · commander-star-reset 0|0 · commander-star 0|0 · damage-colors-live 0|0. Brak regresji (regresja z rundy 2: cap-500 i collision-manual-unselected — teraz zielone na kandydacie).
 battle-skip-equals-auto-resolve-test: baza 42 ok / 0 fail; kandydat 42 ok / 0 fail.
3) Test tematu: battle-first-strike-stop-hint-behavior-test 28 pass / 0 fail (9 mutacji czerwonych); battle-first-strike-stop-hint-test OK.
4) Bramki referencyjne: logic-test 213/213; tech-tree-test 20/0; research-test ALL GREEN; unit-replace-test 21/21; combat-test passed. tsc --noEmit: wyłącznie znany błąd src/ui/eventViewport.ts(38,24).

5) DOWÓD WIZUALNY — żywy Chromium (headless, 1920x1080, deviceScaleFactor 2, vite dev + prawdziwa BattleScene; tools/stophint-shot.cjs), zrzuty w zrzuty/ + raporty JSON:
 - manual-hold-ai-atk (komputer = atakujący, gracz trzyma): PRZED (zrzut 1-przed, 0 znaczników, runda 0, atakujący q31 / obrońca q36) → PO zatrzymaniu (runda 1, atakujący q35 przy obrońcy q36, 0 ciosów, 1 znacznik „Cios w następnej turze” przy jednostce, kolor rgb(245,230,176), ownerSide atk; kadr 2b) → PO ciosie (runda 2, zatrzask `_meleeLatched`=true, 2 ciosy, 0 znaczników; kadr 3b).
 - manual-hold-ai-def (komputer = obrońca, symetria): to samo — 1 znacznik po zatrzymaniu (ownerSide def, def q32 przy atk q31, 0 ciosów), po ciosie 0 znaczników, 2 ciosy.
 - Tryb ręczny: oba scenariusze są w trybie ręcznym (`manual:true`), jednostka gracza ma rozkaz „trzymaj”.
 Sprawdzone wzrokowo (kadr 2b obu stron): napis czytelny, stylem zgodny z etykietami sceny, nad jednostkami; kadr 3b: napis zniknął.

BLOKADY: brak blokad technicznych.

UWAGI-DLA-ORKIESTRATORA (ważne):
 (a) W AUTO czasu rzeczywistego (fala planowana na klonach `_autoBatchPlanning` + zasada pełnego ruchu) jednostka po dojściu UDERZA w tej samej turze (zmierzone: dbg, round 1 — atakujący dochodzi q31→q35 i bije w rundzie 1; blowSeq „a1 d1…”) — reguła „stop bez ciosu” tam nie zachodzi, więc znacznika tam NIE MA (hook w planowaniu wraca wcześnie przez `_autoBatchPlanning`, w replayu nie jest wywoływany). To jest zgodne z celem „oznaczenie dokładnie gdy zadziałała reguła”, ale jeśli właściciel oczekiwał znacznika także w AUTO, to wymaga osobnej decyzji (inna reguła niż Q113=B).
 (b) W trybie ręcznym `manual-attack` (gracz atakuje jednostką) 1 na 1 jednostka gracza bije już w rundzie 1 (brak zatrzymania, brak znacznika); znacznik pojawia się, gdy komputer podchodzi do trzymającego/zatrzymanego gracza i w grupach 3 na 3 (hintsShown 113 w manual-attack n=3).
 (c) Biegi ręczne niedokończone w limicie czasu sondy → ZGODNY-PREFIKS, nie IDENTYCZNE; pełne dokończenie NIE ZMIERZONO poza 16 biegami manual-hold.
 (d) Artefakty poza repo: /home/user/stophint-out i /home/user/stophint-base (worktree bazy 208e3dc38) — do usunięcia po odczycie.
RUNDY: 3/5 (FC r2 FAIL zamknięty twardymi krokami: regresja naprawiona, test behawioralny 28/0, tabela IDENTYCZNE, zrzuty; log bitwy nie zmieniony)
NASTĘPNY KROK: Evaluator (weryfikacja tabeli IDENTYCZNE i zrzutów; decyzja co do uwagi (a)), potem Obrona i Final Control.
DEPLOY/PUSH: NIE WYKONANO
