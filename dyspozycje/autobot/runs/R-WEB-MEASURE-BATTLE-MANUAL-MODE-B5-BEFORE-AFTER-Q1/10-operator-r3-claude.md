STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na kopiach poza repo; zero zmian w gra/ i w testach repo)
TEMAT: R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1
GOAL: zmierzyć, jak B5 (komputer w bitwie ręcznej gra jak w automatycznej; gracz wydaje tylko własne rozkazy) zmienia bitwę RĘCZNĄ przed/po; rozstrzygnąć anomalię „obrońca bez strat” (BŁĄD GRY vs ARTEFAKT HARNESSU); kontrola AUTO; efekt samego B5; poziom maksymalny; ≥6 ziaren, 2 składy.
ZMIANY/COMMIT: tylko runs/R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1/** (pomiary/bm3-*, dowody/r3-*, K1-harness.md, ten raport). Baza rundy 3 = f346e6166. gra/ bez zmian (kod gry: kandydat ed46bfefe, baza „przed” 1a571aee1; kopie /home/user/vb-manr3-{base,cand,b7,b7b5} z `git archive`, usunięte po pracy). Commit z raportem: patrz pole sha.
RUNDY: 3/5. Operator SONNET 5.5 (uzasadnienie w dispatchu: dwie nieudane rundy Haiku).

## WNIOSEK (język gry)
1. Bitwa RĘCZNA ma dziś poważny błąd, który istniał już przed B5 i NIE pochodzi od B5: po pierwszym starciu wręcz rozkaz „atakuj” wydany przez gracza nie zadaje ŻADNEGO ciosu. Jednostka gracza „zamachuje się”, ale gra od razu uznaje, że już uderzyła w tej turze, i pomija cios. Gracz bije wyłącznie kontrami po ciosach wroga. Zmierzone: 46 na 46 rozkazów ataku (ziarna 1 i 2, kandydat) bez ciosu; po usunięciu przyczyny 45 na 45 daje cios.
2. Skutek dla gracza (poziom maksymalny, 6 ziaren × 2 składy): w bitwie ręcznej gracz wygrywa 0 z 12 (lustro Hastati: obrońca wygrywa 5, 1 nierozstrzygnięta; Hastati+łucznicy: obrońca wygrywa 6 z 6). Obrońca (komputer) kończy z 6 z 6 (lustro) i 10 z 10 (mieszana) jednostek; gracz traci wszystko. W trybie AUTO, w tych samych bitwach, jest uczciwie: lustro 2 wygrane atakującego / 1 obrońcy / 3 nierozstrzygnięte, mieszana 5 / 0 / 1; obrońca traci średnio 4,2 z 6 jednostek (lustro) i 9,7 z 10 (mieszana).
3. Po usunięciu przyczyny (mutacja w kopii: reguła „jeden cios na turę, po ciosie stój” wyłączona dla jednostek gracza w trybie ręcznym) bitwa ręczna wraca do uczciwej: lustro 3 / 1 / 2, mieszana 2 / 2 / 2; obrońca traci średnio 3,7 z 6 (lustro) i 5,3 z 10 (mieszana); gracz zadaje 177 obrażeń przy 139 od komputera (lustro). To zbliżone do AUTO (189 / 136).
4. Długość bitwy ręcznej nie jest „krótsza dla gracza” w dobrym sensie: mediana 28 rund (lustro) i 27,5 (mieszana) kończy się rozbiciem wszystkich jednostek gracza. Po poprawce 27,5 i 27 rund (AUTO: 30,5 i 25,5).
5. Czy komputer „dubluje” ruchy gracza: NIE. W śladzie (ziarna 1 i 2) ruchy jednostek gracza pochodzą wyłącznie z rozkazu gracza (17–18 kroków) albo z ucieczki rozbitej jednostki; z doktryny komputera 0.
6. Co zmienia samo B5 (B7 bez B5 `ebfb05805` vs B7 z B5 `ce03de1b3`, tryb ręczny, produkcja, 6 ziaren × 2 składy): w lustrze Hastati NIC (6 z 6 bitew identycznych co do ciosu i kroku). W składzie Hastati+łucznicy komputer wykonuje średnio o 66% więcej kroków (200 → 332), bitwa jest dłuższa o 1–5 rund w 4 z 6 ziaren (mediana 25 → 27,5), jedna krótsza o 2 rundy (ziarno 4), jedna bez zmiany (ziarno 5); wynik (obrońca wygrywa 6 z 6) i straty bez zmiany. Wynik B5 jest 12 z 12 identyczny z obejściem „komputer gra jak w AUTO” (shim), czyli B5 robi dokładnie to, co zaplanowano (Q71=B).

## 1) ANOMALIA „obrońca bez strat” — ROZSTRZYGNIĘTA: BŁĄD GRY (nie artefakt harnessu)
Mechanizm (kandydat ed46bfefe, ten sam kod w bazie 1a571aee1, w ebfb05805 i ce03de1b3 — zob. `grep` w kopiach):
- `battleScene.ts:19785–19788` `_manualOrderStrike`: ustawia `ru.struckRound = this.roundNo` PRZED wywołaniem `_doAttack`.
- `battleScene.ts:9425–9427` `_doAttack`: `if (_fullMoveRuleActive(attacker)) { if (attacker.struckRound === this.roundNo) { done(); return; } /*ONE_STRIKE*/ ... }` — widzi własny znacznik i kończy bez ciosu.
- `battleScene.ts:9508–9513` `_fullMoveRuleActive`: wyłączenie dla gracza w trybie ręcznym ma warunek `!this._isUnitDoctrineAuto(ru)` (linia 9511), ale
- `battleScene.ts:18932–18941` `_isUnitDoctrineAuto` zwraca `true` dla jednostki bez doktryny i bez grupy (ostatnia linia funkcji) — więc wyłączenie NIGDY nie działa dla zwykłych jednostek gracza, a reguła działa od pierwszego zwarcia (`_meleeLatched`).
Dowody (surowe JSON w dowody/):
- `r3-A3-cand-plain.json` (+ `r3-slad-atakow-gracza.md`): kandydat, lustro Hastati, rozkaz move, ziarna 1 i 2, rundy 1–4: 22 + 24 = 46 wywołań `_doAttack` z rozkazu gracza; w KAŻDYM `struckRoundAtEntry == roundNo`, `fmr == true`, `syncDone == true` (done wywołane synchronicznie) i 0 ciosów gracza w tej aktywacji.
- `r3-A2-seq-wynik.txt`: w produkcji 0 z 22 i 0 z 24 `manualStrike` dało cios gracza; wszystkie 21 + 21 ciosów gracza to kontry bezpośrednio po ciosie obrońcy. Z mutacją: 23 z 23 i 22 z 22 uderzeń daje cios (ciosy gracza razem 55 + 55).
- Mutacja `nofmr` (`_fullMoveRuleActive` zwraca false dla jednostek gracza w trybie ręcznym; wszystko inne bez zmian) = jedyna zmiana, po której anomalia znika (patrz krok 1d poniżej).
Odrzucenie wcześniejszej hipotezy z obrony r3 (jednostka „odchodzi od rozkazu po ciosie”): w śladzie ziarno 1, jednostka atk0 po dwóch rundach bije HP 38 → 16, zostaje ROZBITA (morale) i ucieka (`_fleeStep`; w całej bitwie wszystkich 6 jednostek gracza: 76 kroków ucieczki, 17 kroków z rozkazu gracza, 0 kroków z innych źródeł). Ucieczka rozbitej jednostki jest zgodna z zasadą „w ręcznej tylko ruchy gracza oprócz ucieczki”. Przyczyną szybkiego rozbicia jest brak własnych ciosów (nie ma wymiany).
Dodatkowe obserwacje (NIE ROZSTRZYGNIĘTE, bez wpływu na wniosek): szansa trafienia komputera 47% vs gracza 40% (prawdopodobnie premia szarży przy dojściu — NIE ZMIERZONO); komputer w pierwszej wymianie zadaje 10 obrażeń (szarża) zamiast 3.
Minimalna propozycja poprawki (do osobnego tematu naprawczego, bez pytania ABC — błąd, nie decyzja; pasuje do USTALEŃ Q90/Z5 „w ręcznej tylko ruchy gracza”):
- `battleScene.ts:9511` zamienić warunek na `if (this._manualMode && this._isPlayerSide(ru.side)) return false;` (to dokładnie mutacja `nofmr`), ALBO
- w `_manualOrderStrike` ustawiać `struckRound` dopiero w `done` po ciosie (tylko gdy reguła nie jest aktywna), tak by `_doAttack` nie widział własnego znacznika.
Dotyczy też bazy 1a571aee1 (kod identyczny; historia: commity a52a198c0 „rozkaz ręczny = pełny ruch, cios na końcu” i 1c4d3b5e6 „po pierwszym zderzeniu pełny ruch… jeden cios na turę”). Czy błąd jest w obecnie wdrożonej wersji na ROBOCZEJ: NIE ZMIERZONO (kod bazy 1a571aee1 go zawiera). Czy w prawdziwej grze jednostki gracza mają grupę z `autoPlay=false` (wtedy `_isUnitDoctrineAuto` zwróciłoby false i błąd nie wystąpiłby): NIE ZMIERZONO na żywo w UI; w scenie testowej (ta sama klasa `BattleScene`) błąd występuje.

## 2) KONTROLA AUTO (te same składy i ziarna 1–6, poziom maksymalny) — `dowody/r3-B-auto-tabela.txt`, `r3-k4-tabela.md`
| scenariusz | wersja | atakujący / obrońca / limit | rundy med | żywi atk / obr na końcu | zabici przez atk / przez obr |
|---|---|---|---|---|---|
| lustro Hastati 6v6 | kandydat | 2 / 1 / 3 | 30,5 | 3,5 / 1,8 | 3,7 / 1,5 |
| lustro Hastati 6v6 | baza | 0 / 0 / 6 | 32 | 4,7 / 5,0 | 0,0 / 0,2 |
| Hastati+Łucznik 6+4 | kandydat | 5 / 0 / 1 | 25,5 | 8,5 / 0,3 | 8,8 / 0,0 |
| Hastati+Łucznik 6+4 | baza | 0 / 0 / 6 | 32 | 6,7 / 8,2 | 0,3 / 1,7 |
W AUTO na kandydacie obrońca traci jednostki w każdej serii; w ręcznej na kandydacie nie traci żadnej (0 zabitych przez gracza w 12 z 12 bitew). To wskazuje na błąd trybu ręcznego (potwierdzone krokiem 1). Różnica kandydat–baza w AUTO (baza: żadna z 12 bitew nie rozstrzygnięta w 30 rundach) pochodzi z reszty fali B2–B4, nie z B5 (B5 dotyczy tylko trybu ręcznego).

## 3) EFEKT SAMEGO B5 (ebfb05805 B7 bez B5 vs ce03de1b3 B7+B5), tryb ręczny, rozkaz „atak na najbliższego”, ziarna 1–6 — `dowody/r3-B5-efekt-parami.txt`, `r3-C-tabela.txt`, `r3-E-*`
- Lustro: 6 z 6 par identycznych (rundy, ciosy, obrażenia, żywi, kroki komputera): B5 bez efektu w tym składzie (NIE ZMIERZONO dlaczego; wniosek z danych: ogólna logika komputera bez B5 daje w lustrze ten sam przebieg co doktryna).
- Hastati+Łucznik: rundy bez B5 / z B5 = 26/27, 25/28, 15/20, 19/17, 28/28, 25/28 (mediana 25 → 27,5); kroki komputera 200 → 332 średnio; wygrywa obrońca 6 z 6 w obu; obrońca bez strat w obu.
- B7 bez B5 z obejściem AUTO (shim=1) vs B7+B5 (shim=0): 12 z 12 identyczne (dowody/r3-C-b7-noB5-shim1.json vs r3-C-b7-B5-shim0.json). Czyli B5 = „komputer gra jak w AUTO”, zgodnie z zamiarem.
- Cały zestaw „kandydat vs baza” w trybie ręcznym (r2) mieszał B2–B6 i obejście; w r3 NIE powtórzono przebiegu bazy 1a571aee1 w trybie ręcznym na poziomie maksymalnym (NIE ZMIERZONO) — efekt B5 wyodrębniono wyłącznie parą ebfb05805 / ce03de1b3.

## 4) POZIOM MAKSYMALNY — co uznano i dlaczego
- Prędkość: indeks 9 suwaka bitwy (`_setSpeedIdx(9)` → 512×). Trudność: mnożnik walki obu stron 1,05 symetrycznie (opcje sceny `attackerDifficultyCombatMult` = `defenderDifficultyCombatMult` = 1,05, jak w B7-MAX). Wszystkie liczby r3 (kroki 1–3) są dla tego poziomu. Porównanie w jednym przebiegu: speed 8×/trudność 1,0 → 28 rund, 0 zabitych obrońców; indeks 9/1,05 → 28 rund, 0 zabitych (ta sama klasa wyniku; ciosy gracza 39 → 32). Czas ścienny jednej bitwy ręcznej 100–140 s, AUTO ok. 30 s (renderer, nie logika). Inne poziomy nie były mierzone (zgodnie z zasadą testowania).
- „Poziom maksymalny” nie obejmuje tu suwaków kampanii (pula Pracy itp.) — nie dotyczą bitwy testowej.

## 5) DRUGI SKŁAD: piechota + łucznicy (Hastati 6 + Łucznik 4 vs to samo) — zmierzony w krokach 2, 3 i 1d (patrz tabele). Mieszana: ręczna produkcja gracz wygrywa 0 z 6; po poprawce (mutacja) 2 / 2 / 2; AUTO 5 / 0 / 1.

## TESTY / BRAMKI (liczby z surowego wyjścia)
- Harness: `tsc` NIE URUCHOMIONO (zero zmian w gra/; pliki `bm3-entry.ts` są uruchamiane w kopii przez vite, błędów strony 0 we wszystkich przebiegach: pole `errors` = 0 w 100% rekordów).
- Przebiegi (wszystkie Chromium headless, 1 naraz): A 8 (kandydat ziarna 1–2 × move/attack × plain/nofmr) + A2 4 + A3 4 + B 24 (AUTO) + C 24 (B7 bez B5 shim1 i B7+B5 shim0) + E 6 + E2 6 (B7 bez B5 produkcja) + F 12 (poprawka) = 88 bitew.
- Pliki: dowody/r3-A-*, r3-A2-*, r3-A3-*, r3-B-*, r3-C-*, r3-E-*, r3-E2-*, r3-F-*; analiza: pomiary/bm3-trace.py, bm3-seq.py, bm3-slad.py, bm3-table.py, bm3-k4.py; tabela zbiorcza dowody/r3-k4-tabela.md.
- Odtworzenie: `bash pomiary/bm3-stepA.sh … stepF.sh` w kopiach /home/user/vb-manr3-* (bm3-run.sh odmawia ścieżek spoza nich).

## BLOKADY / NIE ZMIERZONO
- Wersja wdrożona na ROBOCZEJ i prawdziwy UI (grupy jednostek z autoPlay=false): NIE ZMIERZONO.
- Tryb „move” w pełnych bitwach na poziomie maksymalnym 6 ziaren: zmierzony tylko ziarna 1–2 (kandydat); wynik move == attack w produkcji (rozkaz powtórzony), z mutacją różne.
- Baza 1a571aee1 w trybie ręcznym na poziomie maksymalnym (6 ziaren): NIE ZMIERZONO (r2 miało inne ustawienia).
- Przyczyna braku efektu B5 w lustrze, przyczyna premii szarży komputera (47% vs 40%): NIE ZMIERZONO.
- Skutek poprawki na bitwy z innymi jednostkami (konnica, machiny, mury, zasadzka): NIE ZMIERZONO.
- Mutacja to eksperyment w kopii, NIE gotowa poprawka (brak testu czerwony→zielony w repo; to zakres osobnego tematu).

## UWAGI-DLA-ORKIESTRATORA
1. Założyć osobny temat naprawczy (bez ABC, błąd): R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-BY-ONE-STRIKE-Q1 — poprawka jak wyżej + test: rozkaz ataku gracza po zatrzasku wzwarcia daje ≥1 cios gracza w aktywacji; pomiar przed/po 6 ziaren × 2 składy (tabele r3-k4 jako „przed”). Ten błąd wpływa na każdą ręczną bitwę, więc przed deployem fali bitewnej wart rozważenia.
2. Wniosek o balansie bitwy ręcznej (przewaga obrońcy 9/10 z DEFADV) po tej poprawce wymaga powtórzenia — dotychczasowe liczby ręczne były zaniżone przez błąd.
3. Pytań do właściciela: brak (błąd, nie decyzja).

NASTĘPNY KROK: Evaluator → Final Control; potem decyzja orkiestratora o temacie naprawczym (uwaga 1).
DEPLOY/PUSH: NIE WYKONANO
