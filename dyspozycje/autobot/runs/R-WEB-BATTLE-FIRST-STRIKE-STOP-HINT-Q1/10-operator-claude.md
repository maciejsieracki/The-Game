STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FIRST-STRIKE-STOP-HINT-Q1
GOAL: gdy jednostka wrecz dochodzi do wroga i zatrzymuje sie bez ciosu (zasada pierwszego zblizenia, zatrzask _meleeLatched nieustawiony), scena bitwy pokazuje napis „Cios w następnej turze” (etykieta nad jednostka, ok. 2,2 s) oraz wpis w logu bitwy. Zmiana wylacznie warstwy wyswietlania; logika walki, warunki, kolejnosc i ciosy bez zmian.
ZMIANY/COMMIT: allowlista: gra/src/battle/battleScene.ts (+37 linii: metoda _noteStrikeNextTurn przed _spawnDamageLabel oraz jedno wywolanie w _advanceStep w galezi zasiegu przed done(), znacznik /*STOP_HINT*/). Brak nowego testu i brak zmian w gra/data. SHA commita: podane w polu sha wyniku.
TESTY:
- baza 208e3dc38, kandydat: tsc --noEmit -> tylko znany blad eventViewport.ts:38 (TS2488), bez nowych.
- bramki referencyjne (kandydat): logic-test LOGIC OK 213/213; tech-tree-test 20 pass 0 fail; research-test 33/0; unit-replace-test 21/21; combat-test 6/6.
- battle-skip-equals-auto-resolve-test (kandydat): 42 ok, 0 fail (seed 7 auto=90992 ms, skip=90960 ms, tura 31).
- tabela wynikow sondy battle-scene-probe.cjs (N=6, PAR=3, PATHS=pomin, HITS=pewne, FORTS=0,1, UNIT=Wojownik): plik JSON baza vs kandydat IDENTYCZNY (cmp). Zwyciezcy, straty, srednie ciosy i sekwencja ciosow takie same. ZAKRES NIEPELNY: tylko sciezka pomin i trafienia pewne; brak instant, manual-*, losowe i zestawu battle-* (12 plikow).
- NIE ZMIERZONO: zrzut PRZED/PO w headless Chromium 1920x1080 (dpr 2) — wymog wizualny nie zamkniety; test mutacyjny (usuniecie hooka -> czerwien) nie napisany.
BLOKADY: (1) brak zrzutow z zywej przegladarki (kryterium wizualne); (2) brak testu asercji „oznaczenie dokladnie gdy zadzialala regula” i mutacji; (3) tabela wynikow niepelna. Napis jest krotkotrwaly (2,2 s, jak etykieta obrazen) — „znika po pierwszym ciosie” nie jest realizowane wprost; decyzja do potwierdzenia w rundzie 2 (rekomendacja: trwaly znacznik do zatrzasku).
RUNDY: 1/5 (ostatni werdykt: brak; decyzja wymagana: brak)
NASTEPNY KROK: runda 2 Operatora — (a) zrzut PRZED/PO w headless Chromium (scena 1 na 1), (b) test mutacyjny w gra/tools/, (c) rozszerzona tabela sondy (PATHS=pomin,instant, HITS=losowe,pewne, N>=20) i reprezentatywne testy battle-*.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: zachowanie zatrzymania przy wrogu dotyczy tez sytuacji, gdy zatrzask nie jest ustawiony przez zwarcie wielu jednostek (ta sama logika) — nie sprawdzano.
