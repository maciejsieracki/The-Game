STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1
GOAL: zwykly Wojownik nie ucieka szybciej niz wygrywajacy go scigajacy (regula 50% ruchu uciekiniera + pogon zwyciezcy); r4 = rozstrzygniecie F1-F4 po FC r3 FAIL
ZMIANY/COMMIT: ZERO zmian gra/src i gra/data w r4 (kod pogoni z r3, SHA 043497640, bez zmian; baza 4ef11507a). Tylko narzedzia pomiaru (gra/tools): battle-flee-vs-pursuer-browser-entry.ts (tryb reczny z rozkazami gracza, kafle brod/rzeka, migawki rund), -measure.cjs (przypadki L-P), nowy -analyze-r4.cjs, kopia sondy battle-sideways-* z refs/keep/BATTLEREG-r3-cand (5c3b68bde). Kandydat r4 = e0f4d99c7 (kod bez zmian wzgledem 043497640). Commit raportu: ten, ktory wprowadza ten plik (`git log -1 -- <sciezka>`); w polu sha obrony r4 podany jest czubek pracy obrony.
TESTY: patrz sekcje F1-F4 nizej (surowe liczby).
BLOKADY: DECISION_REQUIRED (F1); brak blokad technicznych.
RUNDY: 4/5 (Operator SONNET wg wyjatku: 2 nieudane rundy Haiku). Po r4 nastepna = 5/5 (ostatnia).
NASTEPNY KROK: Evaluator -> Obrona -> Final Control; po FC pytanie ABC o F1 (turniej C-018).
DEPLOY/PUSH: NIE WYKONANO

# RUNDA 4 - wyniki (liczby z surowych plikow w /tmp/fvp4, do sprzatniecia)

Metoda "baza": kopia gra/ w /tmp/fvp4/base z przelaczonym jedynie znacznikiem /*PURSUIT_REPLAN*/ true->false. Zweryfikowano `git diff d69ddf975 4ef11507a -- gra/src`: jedyna roznica to ten filtr (9 linii), wiec mutacja jest rownowazna kodowi bazy r3 (d69ddf975). Poziom ustawien: harness nie ma suwakow; preset "maly", tryb AUTO/skip, predkosc 9 (maks.); innych poziomow brak.

## F1 - neverrout-hold FAIL: ROZSTRZYGNIECIE = (a) SKUTEK ZAMIERZONY pogoni -> DECISION_REQUIRED

Test gra/tools/battle-neverrout-hold-test.cjs, 3 przebiegi na kandydacie i 3 na bazie (wyniki identyczne 3/3 na obu - czyli to NIE niedeterminizm, (c) obalone).
- Kandydat (4ef11507a): 56 PASS / 2 FAIL w 3 z 3. FAIL: "[Chaska trzyma, reszta ucieka (seed 2)] kr.1: przegrani uciekinierzy widocznie uciekaja (fledAtEdge > 0)" -> {total:10, killed:10, fled:0}; oraz "[Chaska po stronie obrony (seed 1)] ..." -> {killed:10, fled:0}.
- Baza (rownowazna d69ddf975): 57 PASS / 1 FAIL w 3 z 3: tylko "Chaska po stronie obrony (seed 1)" (killed 10, fled 0). Ten FAIL jest PRZEDISTNIEJACY (istnieje bez poprawki pogoni). Nowy FAIL po r3 to tylko "Chaska trzyma, reszta ucieka (seed 2)".
- Asercja: `t.fled > 0` (kr.1 "widoczna ucieczka"). Mechanizm: gra/src/battle/battleScene.ts ~5919-5928 (_beginAutoBatchPhase, filtr `truncated`): pieszy zwyciezca, ktorego sciezka pogoni za rozbitym zostala ucieta przez sojusznika, przeplanowuje sie zamiast stac, wiec dogania i zabija rozbitych (maja 50% ruchu) zanim dojda do krawedzi; to jest deklarowana pogon ("zwyciezca dobija uciekinierow", ~1149-1153). Oczekiwanie testu opisuje stan BEZ poprawki.
- Szersza miara: ta sama bitwa (Chaska x4 + Wojownik x6 vs Hastati x16, atakujacy przegrywa), ziarna 1..8 (HOLD_CASES), liczba uciekinierow, ktorzy doszli do krawedzi (fled) i dlugosc bitwy:
  - baza: fled = 1,1,0,1,1,1,0,0 (razem 5; >=1 w 5 z 8 ziaren); tury 13,15,12,13,14,14,13,11 (srednio 13,1)
  - kandydat: fled = 1,0,0,0,2,0,0,0 (razem 3; >=1 w 2 z 8 ziaren); tury 13,6,8,11,16,11,9,10 (srednio 10,5)
  Po poprawce uciekajacej armii rzadziej udaje sie dotrzec do krawedzi, a bitwy koncza sie srednio o ok. 2,6 tury wczesniej. Asercji testu NIE zmieniono (zakaz bez decyzji).

DECISION_REQUIRED (bez rekomendacji i bez zmiany kodu; POPRAWIONE w obronie r4: wariant C usuniety jako duplikat A):
- A (zostawic poprawke pogoni): wygrywajacy piechurzy dobijaja uciekajaca armie; w pomiarze 8 ziaren liczba rozbitych docierajacych do krawedzi spada z 5 do 3, a bitwy koncza sie srednio 2,6 tury wczesniej (13,1 -> 10,5). Skutek dla gracza: uciekajacy gina w pogoni zamiast uciekac z pola. Test neverrout-hold wymaga dostosowania do nowego zachowania (decyzja, nie zmiana asercji).
- B (cofnac poprawke pogoni): czesc rozbitych schodzi z pola do krawedzi, a wygrywajacy czesciej stoja; to zjawisko zglosil wlasciciel jako blad ("uciekaja szybciej niz atakujacy, ktory wygrywa"). Skutek dla gracza: zgloszony blad wraca.
- Wariant "zostawic jak jest" nie jest osobnym wariantem: gra zachowuje sie jak A; roznica dotyczy tylko czerwonego testu, wiec nie ma innego skutku dla gracza.
Pytanie do wlasciciela ma dotyczyc skutku dla gracza (czy uciekajaca armia ma byc dobijana prawie w calosci), nie testu.

## F3 - sonda BATTLEREG (oscylacje A->B->A, kroki po ciosie), baza vs kandydat: BRAK REGRESU w oscylacjach

bitwa_duza_pole, AUTO, 5 ziaren (SW_SEED=1..5), battle-sideways-probe.cjs + battle-sideways-bis-summary.cjs; kroki "pre-contact normal non-archer":
- baza: n=473, toward 69,2%, flat 6,0%, away 24,8%, OSC 9,1%; kroki normalnych w kontakcie 116 (11,4%); nearestChanges/jednostka 5,8
- kandydat: n=465, toward 68,5%, flat 7,2%, away 24,2%, OSC 8,7% (-0,4 pp; prog wzrostu <= +1 pp: SPELNIONY); kroki w kontakcie 138 (12,9%, +1,5 pp); nearestChanges 6,2
- Po ciosie (postStrike n / awayFromStruck, ziarna 1..5, baza -> kandydat): 167/132 -> 170/139; 154/114 -> 153/112; 148/107 -> 141/108; 196/142 -> 202/147; 199/155 -> 283/226 (ziarno 5: wiecej krokow po ciosie; to obszar Q64, _continueAfterStrike/_doAttack nietkniete).
- Kroki boczne (lat/pre): baza 6,0-6,9% vs kandydat 5,6-8,2% na ziarno; zbiorczo flat 6,0% -> 7,2% (+1,2 pp).
Wniosek: poprawka pogoni nie pogarsza oscylacji (miara BATTLEREG #331, prog +1 pp); lekki wzrost krokow w kontakcie/bocznych NIE jest dowiedziony jako szum (5 ziaren; ziarno 5: kroki po ciosie 199->283); WYCOFANE twierdzenie o szumie, sprawa NIE rozstrzygnieta. BATTLEREG pozostaje otwarty (Q64).

## F2 - tryb reczny z rozkazami gracza, brod/rzeka, Konnica naturalnie (kandydat, 5 ziaren kazdy; analyze-r4.cjs)

Parowanie (tryb reczny nie ma planow): uciekinier danej tury -> NAJBLIZSZY zywy nieuciekajacy wrog z migawki poczatku tury (przyblizenie, nie cel z planu); heksy = liczba krokow w turze. Limit uciekiniera z DANYCH floor(units.json "Ruch w bitwie (heksy)" x combat-params ucieczka.mnoznik_ruchu): Wojownik 4 -> 2, Konnica 7 -> 3.

| scenariusz | bitwy | j-tury uciekinierow | max heks uciekiniera | przekroczen limitu | srednia heks: uciekinier / sparowany scigajacy | uciekinier > scigajacy |
|---|---|---|---|---|---|---|
| L RECZNY, rozkaz attackMove: Wojownik 8 vs Wojownik 8, rozbity Warrior (obrona) | 5 (0 timeout) | 446 | 2 | 0 | 1,93 / 2,92 | 67/413 (16,2%): w kontakcie wrecz 43, stoi bez kontaktu 9, idzie ale mniej 15 |
| M RECZNY, rozkaz attack na uciekiniera: Konnica 8 (atak) vs Wojownik 14, rozbity Warrior | 5 (0 timeout) | 566 | 2 | 0 | 1,88 / 1,72 | 109/566 (19,3%): w kontakcie 8, stoi bez kontaktu 55, idzie mniej 46 |
| N BROD (3 srodkowe kolumny = Brod), AUTO Wojownik 14 | 5 | 1013 | 2 | 0 | 1,73 / 2,62 | 130/859 (15,1%): w kontakcie 9, stoi 27, idzie mniej 94 |
| O RZEKA (srodkowa kolumna = Rzeka z brodami co 5. wiersz), AUTO Wojownik 14 | 5 | 1010 | 2 | 0 | 1,82 / 2,94 | 119/873 (13,6%): w kontakcie 25, stoi 46, idzie mniej 48 |
| P KONNICA NATURALNIE (K10 vs K6, bez wymuszenia rozbicia) | 5 | 193 | 3 | 0 | 2,76 / 3,18 | 50/158 (31,6%) |

Wnioski F2: (1) regula 50% trzyma w WSZYSTKICH tych sciezkach: 0 przekroczen w 3228 jednostkotur uciekinierow (446+566+1013+1010+193); (2) Konnica rozbija sie naturalnie (P) i ucieka max 3 = floor(7x0,5); (3) H5 (tryb reczny = pelny ruch uciekiniera) OBALONA: max 2 dla Wojownika; (4) "uciekinier > scigajacy" wystepuje w 14-32% par, glownie gdy scigajacy stoi w kontakcie wrecz (L) lub po ciosie (M: cios konczy ruch, Q64) - to nie jest ruch uciekiniera ponad 50%.
Uwagi do narzedzia (uczciwie): (i) w pierwszej wersji M rozkaz gracza byl attackMove na kolumne krawedzi i jednostki po dojsciu stawaly (zwyciezca 0,04 heks/ture) - artefakt rozkazu, nie gry; zmieniono na rozkaz "attack" na najblizszego uciekiniera (jak gracz), liczby wyzej sa z tej wersji; (ii) w N i O histogram kafli w surowym JSON pokazuje, ze domyslne pole ma juz sporo kafli "Rzeka" (~49% wg histogramu); nadpisanie dodaje Brod/rzeke; nie rozdzielano wplywu domyslnej rzeki; (iii) L bywa wolny (160-200 s/bitwa); wczesniejsze 150-s timeouty = limit czasu harnessu, nie blad gry.

## Mutacja kontrolna DANYCH (ponowiona)
H: ucieczka.mnoznik_ruchu 0,5 -> 1,0 (kopia JSON w czasie wykonania), 5 ziaren: analyze-r4 overLimit=548, max heks uciekiniera 4; analyze-r3 breachesDataLimit=548. Kontrola wykrywa mutacje. STATUS (obrona r4): liczba 548 NIE ZWERYFIKOWANA przez Evaluatora i NIE odtworzona w obronie; zrodlo: /tmp/fvp4/raw-H.json (surowy zapis, nie reanalizowany). Liczba 548 w /tmp/fvp4/m2.log to pole `plans`, nie overLimit.

## F4 - ai-test i battle-collision-arbitration
- ai-test.cjs (kandydat): 297 passed, 0 failed (EXIT 0). Na bazie nie uruchamiano: diff r3 dotyczy tylko battleScene.ts.
- battle-collision-arbitration-test: kandydat 29 ok / 1 FAIL, baza 29 ok / 1 FAIL - IDENTYCZNIE; FAIL = "live z odwroconym priorytetem: piechota ustepuje lucznikowi (0 > 0)" = PRZEDISTNIEJACY (potwierdzony na bazie).
- tsc --noEmit: exit 0. battle-flee-move-half-test: 34 PASS / 0 FAIL (POPRAWIONE w obronie r4: wczesniej bledne 31; ponownie zmierzone na e0f4d99c7).
- Nie powtarzano w r4 (zero zmian src): logic/tech-tree/research/unit-replace/combat/unit-power, battle-pursuit-ally-claim-test (zielone w r3).

## Hipotezy H1-H7 (koncowy werdykt po r1-r4)
H1 sufit tempa: OBALONA jako przyczyna stania. H2 podwojny zapas przy zrootowaniu: OBALONA. H3 dodatkowa faza: OBALONA. H4 civ/teren: OBALONA dla Rownina/Las/Wzgorza/Brod/Rzeka (limit zawsze floor(normal x 0,5), 0 przekroczen). H5 tryb reczny pelny ruch: OBALONA (L, M: max 2). H6 floor/min 1: floor POTWIERDZONY (4->2, 7->3); min 1 przy floor 0 NIE ZMIERZONO. H7 szybkosc wizualna: NIE ZMIERZONO. H8 (kolizja rezerwacji pola zeruje pogon piechoty): POTWIERDZONA, naprawiona w r3 (holdy 37->4, 68->2, 65->2, 61->2, 44->1).
"Biegaja na boki" (BATTLEREG): uciekinierzy 0 krokow bocznych (r1-r3); miary sondy BATTLEREG baza vs kandydat - F3.

## Odpowiedz na (2) BLAD czy ROZNICA REGUL
BLAD gry byl (utrata pogoni zwyciezcy przy kolizji rezerwacji pola, naprawiony w r3). Po poprawce pozostaje WYBOR dla wlasciciela (F1): dobijanie uciekajacej armii (A) kontra stary stan (B) - skutek zamierzonej pogoni, nie zmiana reguly 50%.

## NIE ZMIERZONO
H6 min 1; H7; niedeterminizm bitwy skip (r3: ziarno 4 z 5 roznych par; r4: sonda sideways ziarno 3 identyczne w 2 przebiegach, reszty nie powtarzano); inne presety/poziomy; rozdzielenie wplywu domyslnej rzeki w N/O.

## UWAGI-DLA-ORKIESTRATORA
- F1 wymaga pytania ABC wg ZASAD (jezyk gry, bez nazw testow); NIE zmieniac asercji neverrout-hold bez odpowiedzi.
- Przedistniejace czerwone: neverrout-hold "Chaska po stronie obrony (seed 1)"; collision-arbitration "live z odwroconym priorytetem" - kandydaci osobnych tematow diagnostycznych.
- Surowe wyniki w /tmp/fvp4 (poza repo, do sprzatniecia; /tmp/fvp4/base to kopia plikow, nie worktree). gra/node_modules (npm ci --ignore-scripts) nietrackowane.
- Limit rund: nastepna = 5/5 (ostatnia).

---
# ARCHIWUM: raport r3 (bez zmian)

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
