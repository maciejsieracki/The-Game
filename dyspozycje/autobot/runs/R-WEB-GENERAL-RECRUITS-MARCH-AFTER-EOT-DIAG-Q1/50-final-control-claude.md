# R-WEB-GENERAL-RECRUITS-MARCH-AFTER-EOT-DIAG-Q1 — Final Control

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; werdykt: ARTEFAKT TESTU, zero zmian w gra/src)
TEMAT: R-WEB-GENERAL-RECRUITS-MARCH-AFTER-EOT-DIAG-Q1
GOAL: rozstrzygnac, czy rekruci z paczki 3 jednostek po EOT dostaja marsz do wodza (blad gry vs artefakt testu).
ZMIANY/COMMIT: kandydat 8fa58a0b1; git merge-base --is-ancestor dc4149b70 8fa58a0b1 = TAK. git diff --stat dc4149b70..8fa58a0b1: 4 pliki (2 raporty, gra/tools/generals-purchase-runtime-test.cjs, gra/tools/generals-purchase-runtime.vite.config.ts); gra/src: pusty diff.

## Ocena zarzutow (BEZ etykiet rol)
1. Allowlista (.vite.config.ts poza literalna lista): ODDAL (uwaga). Plik to konfiguracja/probe tego samego harnessu, bez niego test nie moze przekazac origin 'army' ani ustawien maksimum; zgloszone jawnie. Orkiestrator akceptuje jako rozszerzenie allowlisty przy integracji.
2. Maksimum: NAPRAWIONE w r2. Wlasny przebieg: MAX-LEVEL wypisane, EFFECTIVE-SETTINGS {"difficulty":"hard","kosztJednostekPace":"wysoki"}. Rzeki/civTypesCount/poziomy barbarzyncow, dyplomacji, kultury ustawione w parametrach startu, ale NIE odczytane zwrotnie (NIE_ZMIERZONO); rozmiar mapy Malenki. Uwaga, nie blokada (mechanika marszu nie zalezy od tych parametrow).
3. Panel miasta (origin 'city', followGeneral=false z projektu R-WEB-RECRUIT-FOLLOW-GENERAL-BY-ORIGIN-Q1): ODDAL (uwaga). Klik w UI NIE_ZMIERZONO; probe pokrywa sciezke panelu Armii. To decyzja gameplay -> kandydat ABC; wniosek "artefakt" dotyczy panelu Armii.
4. Bramki: zarzut bez skutku, potwierdzone wlasnym przebiegiem (ponizej).
5. FAIL na bazie: surowy log FAIL na dc4149b70 NIE uruchomiony przeze mnie (NIE_ZMIERZONO); przyczyne potwierdza diff (--outDir DIST zamiast niezgodnego katalogu) i zielony przebieg. Uwaga.
Asercje nie oslabione: wszystkie stare zachowane, dodana asercja "marsze wstrzymane w miastach" + kolejny EOT (zgodne z R-WEB-MARCH-END-OF-TURN-ONLY-Q1); Taran(Siege)->Wojownik uzasadnione regula odrzucania Siege poza oblezeniem.

## TESTY (wlasne, surowe, na 8fa58a0b1, gra/node_modules po npm ci --ignore-scripts)
- tsc --noEmit: exit 0
- generals-purchase-runtime-test (maks.): 14 pass, 0 fail, exit 0
- logic-test: 213/213; tech-tree-test: 20 pass 0 fail; research-test: 33/0; combat-test: 6/6; unit-power-test: 6 pass 0 fail
- ai-unit-replace-same-rules-test: 45 passed 0 failed
- iron-commander-stack-wait-test: ALL PASS; generals-limit-invariant-test: ALL PASS

BLOKADY: brak
RUNDY: FC po rundzie 2/5
NASTEPNY KROK: orkiestrator integruje testy-only (przy rozszerzeniu allowlisty o .vite.config.ts); pytanie ABC: czy rekruci z panelu miasta maja isc do wodza (turniej C-018). Sprzatanie: gra/node_modules w worktree FC.
DEPLOY/PUSH: NIE WYKONANO
