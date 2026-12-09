STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FIRST-STRIKE-STOP-HINT-Q1
GOAL: oznaczenie „Cios w następnej turze” przy jednostce zatrzymanej przez regułę pierwszego zbliżenia, bez zmiany wyników bitew (Q113=B)
ZMIANY/COMMIT: kandydat bbaea1f38878cc0ad05768f7a8e8a8b298f19b98; potomek bazy 08d15066b (merge-base --is-ancestor: TAK); diff vs baza: battleScene.ts (+18/-6 hunków), battle-first-strike-stop-hint-test.cjs, 2 raporty; allowlista OK; gra/data bez zmian.

TESTY (własne uruchomienia na bbaea1f38, gra/, npm ci):
- tsc --noEmit: tylko znany błąd eventViewport.ts:38 (OK).
- logic 213/213, tech-tree 20/0, research 33/0, unit-replace 21/21, combat 6/6: wszystkie zielone.
- battle-first-strike-stop-hint-test: 17 pass / 0 fail.
- Seria battle-* (pierwsze 12, jeden plik naraz, timeout 150 s) na kandydacie: 7 exit 0 (attack-dir, attack-move-order, attack-move-pointer, banner-retreat-overlap-live, cavalry-flank-default, cavalry-front-flank-placement, commander-star-reset, commander-star), 
  battle-cap-500-test exit 1, battle-collision-manual-unselected-test exit 1 (oba: "ReferenceError: document is not defined" w _noteStrikeNextTurn, battleScene.ts:~10578 `document.createElement`, wywołanie z _doMove/_advanceStep), 
  battle-collision-arbitration-test i battle-damage-colors-live-test timeout 124 (nierozstrzygnięte, NIE ZMIERZONO na bazie).
- Te same cap-500 i collision-manual-unselected na BAZIE (208e3dc38 battleScene.ts): exit 0 (59 asercji PASS; "passed"). Zatem REGRESJA wprowadzona przez kandydata.

PRZYCZYNA: hook tworzy element DOM bez straży środowiska bezgłowego. Straż (_ffActive/_autoBatchPlanning) nie obejmuje testów/silnika bez `document`; zatrzymanie z reguły pierwszego zbliżenia wywołuje ReferenceError i przerywa bitwę. Test jednostkowy tematu jest wyłącznie strukturalny (regex) i tego nie wykrywa.

WERDYKT PER ZARZUT:
1 test strukturalny: NAPRAW. Dodać test behawioralny (zbliżenie -> oznaczenie; cele negatywne) — brak go ujawnił regresję.
2 mutacje straży: ODDAL (obrona: 6/6 mutacji czerwone, przyjęte).
3 brak zrzutów Chromium 1920x1080 dpr2: NAPRAW (twardy krok 5; nie wykonano, NIE ZMIERZONO; nie jest to usprawiedliwione zakazem build — dozwolony vite build --outDir /tmp).
4 brak tabeli IDENTYCZNE (≥20 ziaren, AUTO/instant/ręczny): NAPRAW; częściowo ujawniona różnica: 2 testy battle-* czerwone na kandydacie, zielone na bazie.
5 this.log.push: ODDAL (usunięte; zgodne z rozstrzygnięciem).
6 symetria/tryb ręczny: NAPRAW (tylko po kodzie; ręczny NIE ZMIERZONO).
7 _fullMoveRuleActive/siegeWallCol: ODDAL częściowo (siegeWallCol dodane; uzasadnienie dla _fullMoveRuleActive przyjęte).

BLOKADY: brak blokady infrastruktury; kandydat zawiera regresję (ReferenceError w środowisku bez DOM) oraz niewykonane twarde kroki 3 i 5.
RUNDY: FC po rundzie 2 obrony (runda 2/5 operatora); wymagana runda 3.
NASTĘPNY KROK: runda 3 tego samego ID: (a) straż `typeof document === 'undefined' || !this.overlay` na wejściu hooka (przed createElement), (b) test behawioralny uruchamiający scenę bez DOM (cap-500, collision-manual-unselected zielone) i z DOM (oznaczenie pojawia się/znika), (c) zrzuty Chromium z vite build do /tmp, (d) tabela IDENTYCZNE baza vs kandydat na ≥20 ziarnach, maksymalne ustawienia; potem 12 testów battle-* bez timeoutów.
UWAGI-DLA-ORKIESTRATORA: collision-arbitration i damage-colors-live przekroczyły 150 s w tym środowisku — wymagają osobnego pomiaru bazy (czy też timeout).
DEPLOY/PUSH: NIE WYKONANO
