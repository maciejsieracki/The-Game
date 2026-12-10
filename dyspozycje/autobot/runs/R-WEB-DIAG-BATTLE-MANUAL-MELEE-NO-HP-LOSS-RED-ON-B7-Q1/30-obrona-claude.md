STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w gra/ i w tescie)
TEMAT: R-WEB-DIAG-BATTLE-MANUAL-MELEE-NO-HP-LOSS-RED-ON-B7-Q1
GOAL: ustalić, czy czerwień gra/tools/battle-manual-melee-browser-test.cjs ("Expected real production infantry HP loss in both doctrines") to błąd gry, czy artefakt testu.
ZMIANY/COMMIT: obrona r1 — zmiany wyłącznie w raporcie dyspozycje/autobot/runs/R-WEB-DIAG-BATTLE-MANUAL-MELEE-NO-HP-LOSS-RED-ON-B7-Q1/30-obrona-claude.md (commit w czubku, git add ścieżki). Kod gry i testy bez zmian. Patch pomiary/test-seed-combatrng.patch bez zmian (patrz zarzut 4).

ODPOWIEDZI NA ZARZUTY EWALUATORA (00f563826):

1. PRZYJMUJĘ. Liczby czerwieni z 10-operator-claude.md (baza 2/6, kandydat 6/15, „33–40%”, „4 z 6”, „3 z 6”) pochodzą z przebiegów, których surowych logów nie ma w pomiary/ (katalogi vb-diag-* zaginęły). Liczby wycofuję i nie opieram na nich wniosku. Zachowany dowód surowy: pomiary/trace-*.json (4 pliki) oraz niezależne przebiegi ewaluatora (8/8 rc=0 niezaseedowane, 8/8 rc=0 zaseedowane z identycznymi metrykami; pomiary/eval-claude-summary.txt). Czy czerwień występuje losowo i z jaką częstością, pozostaje NIE ROZSTRZYGNIĘTE liczbowo. Wiadomo tylko tyle, że w przebiegach z zachowanym logiem wystąpiła, a przy 8 zachowanych przebiegach nie wystąpiła.

2. PRZYJMUJĘ. Bisect nie został wykonany, a uzasadnienie „baza też czerwona” opierało się na niezachowanych logach. Brak regresji jest wnioskiem z mechanizmu (ścieżka rzutu, pkt 3), nie z bisectu. Czerwień z sweepu B7 (rc=1 na ebfb05805 vs rc=0 na 886a4736a) nie jest odtworzona surowym logiem i nie jest rozliczona. Wnioski tego raportu nie zależą od niej.

3. PRZYJMUJĘ.
   - Brak liczby hitPct dla Wojownika vs Wojownik i P(0 trafień w 3 ciosach): NIE ZMIERZONO. Nie wyliczałem tego w tej rundzie. Mechanizm jest jednoznaczny w kodzie: gra/src/battle/battleScene.ts:9824 losuje `roll = this._combatRng()*100`, a przy `roll >= hitPct` zapisuje w logu sceny „chybia” i zwraca 0 obrażeń (:9825–9827). Sam fakt chybienia nie jest w JSON testu (log sceny nie jest zapisywany), stąd brak liczby.
   - Test nie dotyka trybu ręcznego: gra/tools/battle-manual-melee-browser-test.cjs ustawia `s._manualMode = false` (linia 52) i `s._manualCommanderGate = false` (linia 53). Test mierzy bitwę AUTO. Tytuł tematu („BATTLE-MANUAL”) nie odpowiada temu, co test wykonuje. Oznacza to, że K4 (czy gracz w BITWIE RĘCZNEJ widzi ciosy piechoty bez obrażeń) pozostaje NIE ZMIERZONO. Wniosek (b) dotyczy artefaktu losowania w teście AUTO, nie trybu ręcznego.
   - Mój poprzedni raport błędnie sugerował, że K4 jest częściowo rozstrzygnięte przez losowanie. Tego nie uważam już za wystarczający dowód dla trybu ręcznego.

4. ODRZUCAM (z dowodem). Na czystym 711b3c95e: `git apply --check -p1 dyspozycje/autobot/runs/R-WEB-DIAG-BATTLE-MANUAL-MELEE-NO-HP-LOSS-RED-ON-B7-Q1/pomiary/test-seed-combatrng.patch` zwraca OK bez fuzzu. Ścieżki a/gra/tools/... są poprawne dla -p1 z korzenia repo. Fuzz 2 u ewaluatora wynika z jego kopii, nie z patcha. Treść jednej linii (`combatRng: () => Math.random()` w gra/tools/battle-manual-melee-browser-entry.js) bez zmian.

DOWÓD MECHANIZMU (ponownie sprawdzone w tym commicie):
- gra/src/battle/battleScene.ts:2398 `private _combatRng: () => number = Math.random;` — referencja przechwycona przy konstrukcji.
- gra/src/battle/battleScene.ts:2856 `if (typeof opts.combatRng === 'function') this._combatRng = opts.combatRng;` — nadpisanie tylko z opcji konstruktora.
- gra/tools/battle-manual-melee-browser-entry.js:21–28 tworzy BattleScene bez `combatRng` (linie w czubku pliku, przed poprawką z patcha).
- Test podmienia globalne Math.random dopiero po konstrukcji (gra/tools/battle-manual-melee-browser-test.cjs, blok `Math.random = () => ...` przed `run('steady')`), więc LCG nie dociera do rzutu trafienia.

TESTY W TEJ RUNDZIE:
- Nie uruchamiałem nowych przebiegów Chromium: w worktree brak gra/node_modules, a obrona w tej rundzie dotyczy wyłącznie korekty raportu i dowodów już zebranych przez ewaluatora (8/8 niezaseedowane rc=0, 8/8 zaseedowane rc=0 z identycznymi metrykami; pomiary/eval-claude-summary.txt). Nowe pomiary nie są podstawą żadnego wniosku w tym raporcie.
- Sprawdzono: `git apply --check -p1` patcha — OK.

WNIOSEK (po obronie):
(b) ARTEFAKT TESTU jest wnioskiem najlepiej poprzartym mechanizmem (rzut trafienia w AUTO nie jest seedowany przez test), potwierdzonym tylko przez seedowanie (jedna linia). Częstości czerwieni NIE podaję. Brak regresji między 886a4736a a ebfb05805 jest wnioskiem z mechanizmu, nie z bisectu. Pytanie K4 (tryb ręczny) pozostaje NIE ZMIERZONO.

BLOKADY: brak dla tej rundy. Otwarte luki (do decyzji orkiestratora): (a) bisect nieprzeprowadzony; (b) tryb ręczny nieprzetestowany — test AUTO; (c) hitPct i liczba chybień w logu sceny nieodnotowane.
RUNDY: 2/5 (obrona r1 po zarzutach ewaluatora)
NASTĘPNY KROK: orkiestrator decyduje: zamknąć jako artefakt testu (poprawka = jedna linia combatRng w entry, do wdrożenia tylko w osobnym temacie z decyzją) albo zlecić osobny temat K4 (live tryb ręczny, zrzut, liczby hitPct).
UWAGI-DLA-ORKIESTRATORA: tytuł tematu jest mylący (test nie używa trybu ręcznego); rozważyć zmianę nazwy przy ewentualnej poprawce.
DEPLOY/PUSH: NIE WYKONANO
