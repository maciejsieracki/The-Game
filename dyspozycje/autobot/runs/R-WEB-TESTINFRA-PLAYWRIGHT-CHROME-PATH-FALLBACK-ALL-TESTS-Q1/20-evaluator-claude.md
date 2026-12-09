STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-WEB-TESTINFRA-PLAYWRIGHT-CHROME-PATH-FALLBACK-ALL-TESTS-Q1
GOAL: wspolny wybor Chromium dla testow live (gra/tools/_chrome-path.cjs), mechaniczne przepiecie testow env-only
ZMIANY/COMMIT: oceniony kandydat 6ad505b22aa465307c8d80d4526db99e97e6fdc1 (baza d16e1d04497b39412922bf79c0cab8e95b3fd1da). Allowlista OK: 27 plikow = _chrome-path.cjs, chrome-path-helper-test.cjs (nowy), 24 testy *-test.cjs (1 linia kazdy), 10-operator-claude.md. Zero zmian w gra/src, gra/data. Brak oslabionych asercji (diff 1 linia/plik, tylko wyrazenie executablePath).
TESTY (wlasne, surowe wyjscie):
- tsc --noEmit: exit 2, 1 blad src/ui/eventViewport.ts(38,24) TS2488 - plik nie jest w diffie kandydata, wiec blad przedistniejacy w bazie.
- logic 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6.
- chrome-path-helper-test: pass=9 fail=0.
- Wlasne mutacje helpera (kopia w scratchpadzie): M1 usuniecie fallbacku /opt/pw-browsers -> 8/1 CZERWONY; M2 odwrocenie sortowania wersji -> 8/1; M3 usuniecie exists() -> 6/3; M4 usuniecie /usr/bin/google-chrome -> 8/1. Wszystkie wykryte.
- Live z odpietymi CHROME_PATH i CHROME_BIN (wymusza galaz /opt/pw-browsers/chromium-1243): newgame-prefs-notice-reset-test 41 OK/0 FAIL; ui-resource-chip-no-raw-html-test 9/0; empire-recruit-live-test 23/0. Helper bez env zwraca /opt/pw-browsers/chromium-1243/chrome-linux64/chrome (istnieje). PNG w evidence przywrocone (git status czysty).
- grep PLAYWRIGHT_CHROMIUM_EXECUTABLE: kazde uzycie w gra/tools wola teraz resolveChromePath (zadnego env-only).
ZARZUTY:
1. (nota, niski) tools/*: wzorzec `env || helper` - ustawiona, lecz NIEISTNIEJACA PLAYWRIGHT_CHROMIUM_EXECUTABLE jest uzyta wprost (testy omijaja exists-check helpera), mimo ze test helpera deklaruje "env nieistniejacy -> pomijany". Rozjazd semantyki helper vs testy; nie lamie GOAL.
2. (nota, niski) 24 przepiete testy zachowuja literal `|| '/opt/pw-browsers/chromium'`, a czesc starszych `|| '/usr/bin/chromium'`: gdy helper zwroci undefined, test dostaje sciezke zamiast domyslnego Playwrighta (wbrew komentarzowi helpera "undefined = domyslny Playwright"). Tu dziala (symlink istnieje), w innym srodowisku moze nie.
3. (informacyjny) Dispatch mowil o ~44 testach env-only; faktycznie 24 env-only (20 juz mialo helper) - zgodne z raportem operatora; tabela 8 testow Operatora uruchomiona przy ustawionym CHROME_PATH, wiec nie sprawdzala galezi /opt/pw-browsers w live (ja sprawdzilem, 3 testy PASS); 16 przepietych nie uruchomiono (NIE ZMIERZONO).
Brak zarzutow blokujacych.
BLOKADY: brak
RUNDY: Evaluator 1/1
NASTEPNY KROK: obrona Operatora / Final Control
DEPLOY/PUSH: NIE WYKONANO
