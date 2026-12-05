# 10-operator-claude — R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (runda 3/5, Operator SONNET)

STATUS: PASS
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1
GOAL: rozstrzygnąć, czemu wygrywający atakujący „stoi”, gdy rozbity wróg ucieka (wrażenie „uciekają szybciej niż atakujący, który wygrywa”), i naprawić, jeśli to błąd — bez zmiany reguły 50% ucieczki.

## Werdykt (pytanie 2): BŁĄD, nie różnica reguł

Reguła 50% ucieczki jest poprawna (0 przekroczeń limitu liczonego z DANYCH: floor(units.json „Ruch w bitwie (heksy)” × combat-params ucieczka.mnoznik_ruchu), min 1; Wojownik max 2, Konnica rozbita max 3). Przyczyną „stania” zwycięzcy NIE jest sufit tempa linii ani wzwarcie, tylko **utrata planu pościgu przy kolizji rezerwacji pola w fali AUTO**:

1. Planer zwycięzcy-piechura ma intencję ataku na rozbitego wroga (intent.kind=attack, cel routed) z pierwszym krokiem K.
2. W `resolveOnce` (gra/src/battle/autoBatchPhase.ts, `acceptSteps` ~l.186–206) pole K jest już zarezerwowane ścieżką wcześniejszego w rosterze sojusznika, więc `acceptSteps` zwraca `blocked` z 0 przyjętych kroków; gałąź ataku (~l.230–240) zamienia plan w `hold` z `steps: []` (cały zapas ruchu przepada).
3. W `_beginAutoBatchPhase` (gra/src/battle/battleScene.ts ~l.5919–5952, przed zmianą) przeplanowanie z uwzględnieniem cudzych ścieżek („PATH_RESERVE”) dotyczyło WYŁĄCZNIE konnicy (`mounted === true`). Piechota/łucznicy tracili turę zamiast wziąć alternatywny krok, a uciekinier (2 heksy/turę) odchodził.

Dowód liczbowy (surowe wyjście harnessu `battle-flee-vs-pursuer-measure.cjs`, 5 ziaren, Wojownik:14 vs Wojownik:14; liczone: plan `hold` zwycięzcy, zywy rozbity wróg, intencja = atak, pole pierwszego kroku zajęte w tej samej fali przez SOJUSZNIKA):

| Scenariusz | baza d69ddf975 | po poprawce |
|---|---|---|
| A Równina | 37 | 4 |
| B Las (pas pola nadpisany) | 68 | 2 |
| C Wzgórza (pas pola nadpisany) | 65 | 2 |
| F rozbicie wymuszone od tury 2 | 61 | 2 |
| J (powtórka A) | 44 | 1 |

Pary „uciekinier przebył więcej niż sparowany ścigający” (par po celu planu): przyczyna „stoi: pole pierwszego kroku zajęte przez sojusznika” = 43/81/80/62/64 (A/B/C/F/J) w bazie; po poprawce 0 (pozostałe przyczyny: „cios/walka” = ścigający legalnie walczy, i „planer bez kroku”: 1–10). Konnica (D,E,G,I): brak planów zajętych przez sojusznika (konnica miała już przeplanowanie); „brak intencji ruchu” 3–8 — zwycięzca bez celu w zasięgu, nie kolizja.

## Naprawa (minimalna)

gra/src/battle/battleScene.ts, `_beginAutoBatchPhase`, filtr `truncated` (~l.5919–5930): do przeplanowania z zajętymi cudzymi ścieżkami kwalifikuje się też pieszy, którego plan został ucięty, a CEL ataku ma `routed === true` (marker mutacji `/*PURSUIT_REPLAN*/ true`). Piechota atakująca ŻYWĄ linię planuje jak dotąd (szyk W19). Bez zmian: reguła 50% ucieczki, morale, neverRout, limit 3 odwrotów, `_continueAfterStrike`, `_doAttack` (Q64 otwarte u właściciela), autoBatchPhase.ts.

## Test czerwony -> zielony

gra/tools/battle-pursuit-ally-claim-test.cjs (prawdziwa scena 3D w Chromium; 3 scenariusze × 5 ziaren = 15 bitew na część): (a) kod: holds=6 <= 25; (b) mutacja PURSUIT_REPLAN=false (stare zachowanie): holds=180 >= 100 (czerwienieje); (c) reguła 50% z danych: 0 przekroczeń w 3997 (kod) i 4099 (mutacja) jednostkotur uciekinierów, max 2; (d) udział kroków zmieniających wiersz zwycięzców: kod 48,4% vs mutacja 47,6% (+0,8 pp <= 3 pp; brak regresu BATTLEREG w tej mierze — sonda gra/tools/battle-sideways-* NIE ISTNIEJE w repo, użyto własnej miary).

## Hipotezy H1–H7 (finalne)

- H1 sufit tempa/PACE: OBALONA jako przyczyna stania (`_lineAdvanceCap` +∞ przy zatrzasku/rozbitych; stojący mają plan wyzerowany przez arbitraż, nie przez kap).
- H2 re-root daje drugi zapas: OBALONA (skip/watch; midwave NIE ZMIERZONO).
- H3 dodatkowa faza: OBALONA dla `_doMove`.
- H4 civ/teren: NIE POTWIERDZONA (Równina, Las, Wzgórza; normal = baza z danych).
- H5 tryb ręczny pełny ruch: NIE ZMIERZONO w tej rundzie (ścieżka ręczna używa `_computeManualArbitrationClaims`, niezmieniona; poprawka dotyczy tylko AUTO; brak pomiaru z poleceniami gracza).
- H6 floor/min 1: floor POTWIERDZONY (4→2, 3→1, 7→3); min 1 przy floor=0 NIE ZMIERZONO.
- H7 szybkość wizualna: NIE ZMIERZONO.
- Hipoteza nowa H8 (kolizja rezerwacji pola w fali zeruje plan pościgu piechoty): POTWIERDZONA (tabela wyżej).
- „Biegają na boki” (BATTLEREG): uciekinierzy 0 kroków bocznych; boczne kroki zwycięzców to osobne zjawisko, niezmienione poprawką.

## Pozostałość i granice

- Po poprawce zostaje 1–4 planów/scenariusz zajętych przez sojusznika (przeplanowany plan znów ucięty w drugim rozstrzygnięciu) — w teście 6 z 15 bitew; nie dążono do 0.
- „Cios/walka” (≈70–95 par/scenariusz) to legalna walka ścigającego (cios kończy ruch) — zależy od Q64 (ruch po ciosie), NIE zmieniano.
- Konnica jako uciekinier: wymuszona (G: Horseman obrony, I: Horseman ataku), max 3 kroki = floor(7×0,5).
- Determinizm tego samego ziarna: baza 4/5 identycznych par (A vs J; ziarno 4 różne), po poprawce 1/5. Źródło niedeterminizmu NIE ZMIERZONO (hipoteza: komparator sortowania z losowością zależny od JIT Chromium, jak SEED1ND; ale czy dotyczy pola bitwy — nie sprawdzono). Test używa agregatów z dużym marginesem (6 vs 180), więc nie zależy od bit-w-bit.
- Poziom ustawień: harness nie ma suwaków; PRESETS „maly”, prędkość 9 (maks.). Brak innych poziomów w harnessie.
- Nieobsłużone: tryb ręczny z poleceniami gracza (≥2 scenariusze, wymóg dispatchu) — NIE ZMIERZONO.

## TESTY (surowe wyjście)

- `npx tsc --noEmit`: exit 0. logic 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0.
- Bitwa: auto-battle-simultaneous 29/0; battle-flee-move-half 31/0; battle-flee-speed-parity 52/0; battle-line-advance-uniform zielony; battle-formation-rules PASS; battle-pursuit-move-behavior 13/13 (mutacje 1/1).
- battle-collision-arbitration-test: 29 ok / 1 FAIL („live z odwroconym priorytetem: piechota ustepuje lucznikowi”) — IDENTYCZNY wynik na bazie d69ddf975 bez zmiany (przedistniejące, nie regres).
- ai-test: NIE URUCHOMIONO (zmiana wyłącznie w scenie bitwy; bez dotyku ai).
- Błędy strony: 0 we wszystkich bitwach pomiarowych i testowych; 0 timeoutów.

## ZMIANY/COMMIT

gra/src/battle/battleScene.ts (filtr przeplanowania), gra/tools/battle-pursuit-ally-claim-test.cjs (nowy), ten raport. Harness i analyze-r3 z bazy (d69ddf975) użyte bez zmian.

## BLOKADY

Brak (INFRA: podpis commitów — patrz DEPLOY).

## RUNDY

3/5. Ostatni werdykt poprzedni: FC r2 FAIL/BLOCK. Operator SONNET (wyjątek po 2 nieudanych rundach Haiku).

## NASTĘPNY KROK

Evaluator -> Obrona -> Final Control; po FC integracja przez orkiestratora (zmiana w gra/src/battle -> wymaga FALI na ROBOCZĄ po zgodzie). Rozważyć osobny pomiar trybu ręcznego i niedeterminizmu pola bitwy.

## UWAGI-DLA-ORKIESTRATORA

- Zmiana dotyka tego samego pliku co BATTLEREG (battleScene.ts, _beginAutoBatchPhase ~5919): możliwa kolizja merge, ale linie odległe od `_continueAfterStrike`/`_doAttack` (Q64).
- Przedistniejący FAIL battle-collision-arbitration-test (live z odwróconym priorytetem) — kandydat na osobny temat diagnostyczny.
- Surowe wyniki: /tmp/fvp3/ (poza repo, do sprzątnięcia).

DEPLOY/PUSH: NIE WYKONANO
