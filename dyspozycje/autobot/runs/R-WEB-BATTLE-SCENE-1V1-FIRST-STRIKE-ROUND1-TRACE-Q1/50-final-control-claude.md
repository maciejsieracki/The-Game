# R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1 — Final Control (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar/diagnoza; zero zmian w gra/)
TEMAT: R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1
GOAL: ustalić mechanizm przewagi obrońcy w scenie 1 na 1 i czy jest zamierzony.
ZMIANY/COMMIT: kandydat 2ff9226cc; `git merge-base --is-ancestor d0016dcce 2ff9226cc` = TAK. `git diff --stat d0016dcce..2ff9226cc`: 6 plików, wszystkie pod `dyspozycje/autobot/runs/R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1/` (10-operator, 30-obrona, pomiary/_trace-driver-r2.cjs, _trace-entry-r2.ts, dane-surowe-r2.json.gz, trace-1v1-r2.md). Zero zmian w gra/ — allowlista zachowana.
TESTY (własne, na 2ff9226cc, `npm ci --ignore-scripts` w gra/, surowe wyjście): `npx tsc --noEmit` (TS 5.9.3): 1 błąd, `src/ui/eventViewport.ts(38,24) TS2488 NodeListOf<Element> iterator` — plik niezmieniony tym kandydatem (ostatnia zmiana F975), przedistniejący; referencja R-PROC-AUTOBOT mówi 0 błędów, więc to dryf bazy poza zakresem tematu. logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0. Testów tematu jako takich brak (temat pomiarowy, bez kodu). Pomiarów 72 przebiegów NIE powtarzano (kod gry bez zmian); sprawdzono ręcznie cytaty w kodzie i spójność raportów.
BLOKADY: brak blokad werdyktu. Luki otwarte (niezmierzone): K3 teren, K4 jako przełącznik, tryb losowy z zatrzaskiem/zamianą fal, składy 3v3 z kontrolami, MP atakującego po dojściu w B4.

## Ocena zarzutów Evaluatora i obrony
Cytaty zweryfikowane w `gra/src/battle/battleScene.ts`: komentarz stopu l.8765–8766, `if (_canAttackFrom)` l.8767, `_strikeOnArrival` l.8768, `done(); return;` l.8769, sprawdzenie `ru.moveLeft > 0` l.8772; `_fullMoveRuleActive` l.9328, `_strikeOnArrival` l.9336+. Kod potwierdza: bez zatrzasku dojście na pozycję ciosu kończy ruch przed sprawdzeniem MP; po zatrzasku cios na dojściu.

1. MP w B4 niezmierzone — ODDAL (uwaga). Obrona zdjęła tezę jako pomiar i oparła wniosek „MP nie jest przyczyną” na kodzie (l.8767–8769 przed l.8772) — poprawne i wystarczające dla mechanizmu. UWAGA: `10-operator-claude.md` §1 w commicie 2ff9226cc nadal zawiera zdanie „dochodzi z MP 1 w zapasie” dla B4 (obrona go nie edytowała, choć 30-obrona opisuje je jako usunięte). Wiążąca wersja: wnioskowanie z kodu i trajektorii, nie pomiar.
2. Zakres cytatu — ODDAL (kosmetyka; poprawiony w 30-obrona na 8765–8769, zgodnie z kodem).
3. K4 — ODDAL (uwaga). Zdanie „nie mogą więc wywołać pierwszego ciosu” jest w 10-operator §3 nadal zbyt mocne; obrona je wycofała. Zmierzone tylko: pierwszy cios przy morale 50/50 w 72/72. Wiążące: udział morale/pościgu po pierwszym ciosie NIEROZSTRZYGNIĘTY.
4. K3 — ODDAL (luka jawnie zgłoszona; wniosek ograniczony do Równiny).
5. Tryb losowy — ODDAL (wniosek ograniczony do trybu pewnego, n=1 na konfigurację i seed, zgodnie z dispatchem).
6. Składy 3v3 — ODDAL (nie łączyć z mechanizmem 1v1).
Żaden zarzut nie wymaga NAPRAW: mechanizm (kod + kontrole K1 i zatrzask, 12/12 w każdej konfiguracji, 72 przebiegi, swapState=2 w 24/24) jest rozdzielony w zmierzonym układzie, a granice wniosku są jawne.

## Wniosek końcowy
Zmierzony układ (Wojownik vs Wojownik, Równina, bez fortu, tryb pewny, start 5 i 4 kratki): obrońca uderza pierwszy, bo bez zatrzasku wzwarcia atakujący kończy ruch na dojściu bez ciosu (battleScene.ts:8765–8769), a cios w tej turze daje dopiero druga fala (obrońca). Zamiana fal albo zatrzask przenoszą pierwszy cios na atakującego (12/12). Zamierzone w kodzie (komentarz), BEZ potwierdzenia właściciela — decyzja należy do właściciela przez pytanie ABC orkiestratora (skutek dla gracza: atakujący podchodzący w pierwszej turze nie zadaje ciosu; obrońca tak). Nie rozstrzygnięto, czy to wyjaśnia 67% obrońcy w trybie losowym ani składy 3v3.

RUNDY: 2/5
NASTĘPNY KROK: integracja dokumentacji/pomiarów po stronie orkiestratora (bez kodu); pytanie ABC o zamierzenie wg ZASAD ABC; opcjonalnie osobny pomiar: tryb losowy z zatrzaskiem, K3.
UWAGI-DLA-ORKIESTRATORA: (a) tsc ma 1 błąd przedistniejący w eventViewport.ts:38 (TS2488) — kandydat na osobny temat naprawczy; (b) przy integracji przyjąć 30-obrona jako korektę 10-operator §1 (MP w B4) i §3 (K4); gra/node_modules zostaje w worktree do sprzątania.
DEPLOY/PUSH: NIE WYKONANO
