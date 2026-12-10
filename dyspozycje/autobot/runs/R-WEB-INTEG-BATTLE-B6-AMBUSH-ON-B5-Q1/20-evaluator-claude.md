STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-INTEG-BATTLE-B6-AMBUSH-ON-B5-Q1
GOAL: niezależna ocena kandydata ed46bfefe (baza ce03de1b3): integracja B6 (6c6eace6d) + zasadzka Q98 (3ec4bf23c), bez nowych zmian logiki
ZMIANY/COMMIT: Evaluator nie zmienia kodu; ten plik jest jedynym commitem. Kandydat ed46bfefe, rodzic 7a94d772f.

## Weryfikacja struktury
- `git merge-base --is-ancestor`: ce03de1b3, 6c6eace6d i 3ec4bf23c są przodkami ed46bfefe (anc1/anc2/anc3 = TAK).
- Własne odtworzenie scalenia: z ce03de1b3 `git merge --no-ff 6c6eace6d`, potem `3ec4bf23c` dało 0 konfliktów. Tree = 2d8a3dfbe6f8e7aa0bdb7708d3f3eba67a5b2cea, identyczne z drzewem 7a94d772f (`git diff --stat HEAD 7a94d772f` puste). Scalenie jest więc sumą obu kandydatów.
- ed46bfefe względem 7a94d772f dodaje tylko 10-operator-claude.md (+45).
- Allowlista (`git diff --name-only ce03de1b3..ed46bfefe`, 33 pliki): docs/PORADNIK-GRACZA, docs/encyklopedia, dyspozycje/autobot/runs (3 tematy), gra/data/units.json, gra/src (ambushDeploy, battleScene, main, cityPanel, unitAdapter, hexContextTooltip, unitEngineStats, unitInfoCard, wikiBundle.json), gra/tools (4 testy). Wszystko pochodzi z dwóch kandydatów; poza runs/<ID>/ nie ma zmian spoza tej listy.
- `git diff --check ce03de1b3 ed46bfefe`: czysto.
- Regeneracja `node gra/tools/bundle-wiki-for-game.cjs` na kandydacie: wikiBundle.json bez zmian (git status czysty).
- Testy nie osłabione: diff testów to dodane frazy w wiki-rules-text-guard (+5 wymaganych, +3 zabronione), zelazo-super (oczekiwanie Hastati 3→6, zasięg 2→1; zgodne z B1b/Q92), nowy unit-descriptions-hybrid (+56 linii), nowy battle-ambush-c-shape-deploy. Brak usuniętych asercji.

## Bramki (liczby z surowego wyjścia; kandydat vs baza ce03de1b3)
- tsc --noEmit: jedyny błąd to eventViewport.ts(38,24) TS2488, ten sam na bazie i kandydacie (znany, naprawiony na main 1a571aee1). Nie doszły nowe.
- logic 213/213; research 33/0; tech-tree 20/0; unit-replace (6 plików) 21/21, 51/0, 36/36, 40/0, 25/0, 32 wpisy bez cykli; combat 6/6; unit-power 6/0 i sort 13/0; units-battle-rules-data 76/0; unit-descriptions-hybrid 98/0; wiki-rules-text-guard 28 fraz, 6 zakazanych, 0 FAIL; battle-ambush-c-shape-deploy 50/0; battle-manual-q90-player-no-doctrine passed; zelazo-super 92/0; wiki-no-dev-keys 3 wzorce bez trafień.
- Baza: identyczne wyniki, z wyjątkiem zelazo-super (baza rc=1, 91 pass z 1 FAIL, kandydat 92/0: poprawka B6) i battle-ambush-c-shape-deploy (nie istnieje na bazie).
- Testy zasadzki (17 plików `ambush-*` + battle-formation-rules): wszystkie rc=0 na kandydacie i bazie. ambush-deploy-identity-test bez zmiennej daje SKIP rc=2 (tak samo na bazie); z `AMBUSH_BASE_GRA` wskazującym wyeksportowane gra/ z ce03de1b3: PASS, 1776 pozycji identycznych (zwykła bitwa bez zasadzki bez zmian).
- Sweep headless battle-*-test.cjs bez playwright/chromium (44 pliki, timeout 120 s): kandydat 42 rc=0, 2 rc=124 (battle-cavalry-melee-exception-mutation-test, battle-pace-equal-line-live-test). Oba te same timeouty na bazie ce03de1b3 (rc=124), więc brak nowych czerwieni.
- vite build (--outDir /home/user/vb-eval-b6, poza repo i /tmp, katalog usunięty): rc=0, 18,85 s, index.html 17 899 925 B.

## Własna mutacja testu dowodowego Q98 (battle-ambush-c-shape-deploy-test, na kopii ambushDeploy.ts, przywrócona)
- M1 odstęp `<= 1` zmieniony na `<= 0`: test FAIL ("C: pole sasiadujace ... odrzucone -- brak odstepu").
- M2 reguła tyłu zastąpiona `true`: test FAIL ("C: tyl zaskoczonych (kolumna 8) zamkniety").
- Po przywróceniu `git status` czysty. Obie mutacje wykryte.

## Zarzuty
Brak zarzutów blokujących.

Uwagi nieblokujące:
1. NIE ZMIERZONO: testy przeglądarkowe (Chromium) battle-* i dwa znane czerwone (battle-defeat-survivor-retreat, battle-manual-melee). Nie uruchamiałem ich, bo dwie diagnozy bitewne i pomiar generatora zajmują Chromium (dodatek orkiestratora: maks. 1 Chromium), a dysk miał 3,3 GB wolnego. Równość stanu czerwieni baza/kandydat dla tych dwóch nie jest przeze mnie potwierdzona.
2. Dwa testy (cavalry-melee-exception-mutation, pace-equal-line-live) przekraczają 120 s zarówno na bazie, jak i kandydacie; pełny wynik NIE ZMIERZONO (limit czasu Evaluatora).
3. Testy uruchomione przy ustawieniach testowych tych narzędzi; brak suwaków/trudności do ustawiania na maksimum w tych testach jednostkowych.

BLOKADY: brak
RUNDY: 1/5 (Evaluator)
NASTĘPNY KROK: Obrona, potem Final Control (FC powinien potwierdzić stan testów przeglądarkowych)
DEPLOY/PUSH: NIE WYKONANO
