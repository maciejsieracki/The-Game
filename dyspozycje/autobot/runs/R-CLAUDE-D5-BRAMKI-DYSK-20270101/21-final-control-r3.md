# 21-final-control-r3 — R-CLAUDE-D5-BRAMKI-DYSK-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-DYSK-20270101 (poz. 199)
GOAL: Pomiar zużycia dysku przez bramki przed pushem i automatyczne sprzątanie wyłącznie własnych katalogów tymczasowych (K1–K3 z 00-dispatch).
ZMIANY/COMMIT: Stan oceniany: 78f834d0ddcff24406006d7897afdc76439f161f (gałąź claude-wip/d5-bdsk). Merge-base z bazą 8169b5f0f6262c7afaf6280d424fcf587de79fec: zgodny. Zakres: 17 plików, wszystkie w allowliście (tools/** i katalog runu), +1000/−20. Poza zakresem: gra/ nietknięte, bramki-przed-push.map.json nietknięty (progi i wyniki bez zmian). Zmiany w tej rundzie FC: brak w repo; worktree tematu i worktree mutacyjny usunięte.
RUNDY: 3/10

## Tabela kryteriów końca (K1–K3 z dispatchu; dispatch nie zawiera dopisków rund poza nagłówkiem RUNDA)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: sprzątanie bramki języka (przed/po w bajtach) | `TMPDIR=<pusty katalog> node tools/i18n/check-new-code-en.mjs --base 8169b5f0… --head HEAD`: rc=0, 0 trafień; przed 0 B, po 0 B, 0 wpisów w TMPDIR | spełnione |
| K1: sprzątanie testów bramek (przed/po w bajtach) | `TMPDIR=<pusty> node --test tools/bramki-przed-push.test.mjs tools/gpu3d-filtr.test.mjs tools/sprzatanie-biegu.test.mjs`: 117 pass, 0 fail; po: 0 B, 0 wpisów | spełnione (dla tych testów) |
| K1: pomiar wszystkich bramek szybkich (tabela 19-pomiar, 39 wierszy) | Nie powtórzono całego biegu 39 bramek. Sprawdzono klasyfikację: 7 wierszy z rc!=0 ma w tabeli oznaczenie NIEMIARODAJNE (zarzut 2) | częściowo; patrz sekcja „Niezmierzone” |
| K1: rozmiar cargo target przed/po | Nie zmierzono ponownie (brak pełnego buildu cargo w tej rundzie) | niespełnione w tej rundzie, patrz „Niezmierzone” |
| K2: narzędzie usuwa tylko własne katalogi; kontrola negatywna | `node --test tools/sprzatanie-biegu.test.mjs` zawiera kontrolę: obcy katalog i plik sprzed biegu przeżywają; test SIGTERM na prawdziwym procesie | spełnione |
| K2: cofnięcie sprzątania czerwieni test | Mutacja w osobnym worktree: `cleanup()` zwraca `[]` bez usuwania. `node --test tools/sprzatanie-biegu.test.mjs tools/bramki-przed-push.test.mjs`: 7 fail (testy: cargo target, SIGTERM w bramce, „cleanup removes only…”, „reserve registers…”, „adopt…”, SIGTERM przed końcem procesu, normalne wyjście). Worktree mutacyjny usunięty | spełnione |
| K2: bez zmiany progów i wyników bramek | `git diff 8169b5f0..HEAD -- tools/bramki-przed-push.map.json` pusty; zmiany w i18n tylko import trackera i eksport makeWorkDir | spełnione |
| K3: `node --test tools/*.test.mjs` zielone | 812 pass, 0 fail, 0 skipped, rc=0 | spełnione |
| K3: `git diff --check` czysto | `git diff --check 8169b5f0..HEAD`: rc=0, brak wyjścia | spełnione |
| K3: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 8169b5f0… --head HEAD`: rc=0, „0 hit(s)”, 448 dodanych linii w 9 plikach | spełnione |
| Allowlista i granice (gra/, merge, push, PR) | `git diff --stat 8169b5f0..HEAD`: 17 plików, wszystkie w tools/** lub katalogu runu; brak gra/ | spełnione |

### Niezmierzone w tej rundzie (osobno, z powodem)
- Rozmiar cargo target (ile zajmuje, przed/po) na prawdziwym buildzie: nie uruchomiono pełnego buildu cargo. Powód: długi build na CPU współdzielonym z innymi tematami, a wolne miejsce na dysku wynosi ok. 10,7 GB (powyżej progu 8 GB, ale wspólny dysk). Sprzątanie cargo target zweryfikowano fałszywym cargo (skrypt sh) w teście SIGTERM oraz mutacją.
- Pełny ponowny bieg 39 bramek szybkich: nie wykonano. Klasyfikacja rc z tabeli 19 potwierdzona; wartości bajtowe z tabeli nie odtwarzane.

## Orzeczenia per zarzut (brak odpowiedzi na zarzuty, każdy liczy się jak PRZYJMUJĘ)

1. NAPRAW (wdrożone w 78f834d0dd). W bazie 8169b5f0 test „cargo target” (tools/bramki-przed-push.test.mjs, linie 401–405) tworzy katalog bez try/finally: zarzut potwierdzony. W HEAD blok ma try/finally z rmSync; test przechodzi w biegu 812/812. Poza zakresem tej rundy, ale już zrobione.
2. NAPRAW (wdrożone). W 19-pomiar-bramki-szybkie-r3.tsv jest dokładnie 7 wierszy z rc!=0 (clean-test-binaries-testy, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-v2-harnesy-k, frontend-v2-harnesy-kb, frontend-v2-testy-node, testdata-gen-testy) i każdy ma oznaczenie NIEMIARODAJNE (rc!=0, bieg czerwony). Zielony powtórny bieg nie był wykonywany.
3. DO DECYZJI CZŁOWIEKA. Eksperyment na węźle v22.24: proces z installAbortCleanup i spawnSync(sleep 4), SIGTERM wysłany do procesu rodzica po ok. 1 s. Proces zakończył się 4188 ms po sygnale, a spawnSync wrócił po 4005 ms. Handler działa dopiero po powrocie blokującego dziecka. Sprzątanie i kod 143 są zachowane, brak pozostałości (0 wpisów). Przy Ctrl+C sygnał trafia też do grupy procesów, więc dziecko dostaje SIGINT i kończy się wcześniej; opóźnienie dotyczy przede wszystkim SIGTERM wysłanego tylko do rodzica. Decyzja: akceptować opóźnienie, czy przejść na spawn asynchroniczny. Nie blokuje K2.
4. ODDAL (z notą). Teza o /tmp/civ-* i npm ci: grep po tools/ (bez testów) nie znajduje tworzenia /tmp/civ-* ani npm ci. Są symlinki node_modules w tools/fixtures-repro.mjs (linie 696–699) i cache w tmpdir (fixtures-repro-ref-cache), ale fixtures nie występują w bramki-przed-push.map.json (grep: 0 trafień), więc nie są krokiem bramki; współdzielonego cache nie wolno usuwać (K2). Zdanie w raporcie 18 nie zostało zweryfikowane: katalog raportów był poza zakresem oceny. Nie blokuje.

## Ustalenia do naprawy przed integracją
Brak. Punkt 3 to decyzja właściciela, nie poprawka.

## Uwagi
- Pozostałości w /tmp (60 katalogów o prefiksach new-code-en-, bramki-cargo-, gpu3d-filtr-cargo-) występują w globalnym /tmp i nie zostały przypisane temu biegowi (brak pomiaru przed biegiem w /tmp). Izolowany pomiar z TMPDIR wykazał 0 B.
- Tabela zadań w sesji zawiera pozycje innych tematów; nie dotyczą tej oceny.

NASTĘPNY KROK: decyzja właściciela w zarzucie 3 (czy zostawić opóźnienie SIGTERM, czy przejść na spawn asynchroniczny), potem orkiestrator wykonuje integrację zgodnie z obiegiem. Ta ocena nie integruje i nie pushuje.
DEPLOY/PUSH: NIE WYKONANO
