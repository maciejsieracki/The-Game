# R-CLAUDE-I18N-TEKSTY-UI-B-POPRAWKA-20261222 — Final Control, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-I18N-TEKSTY-UI-B-POPRAWKA-20261222
GOAL: naprawić wyłącznie ustalenia Evaluatora r5 (identyfikatory zależne od języka, nazwy epok), PL bez zmian.

ZMIANY/COMMIT: c9e8d94845d190bb17fc5a132f951987076fca85 (claude-wip/i18n-ui-b). merge-base z bazą 28d8e3485 = 28d8e3485 (jeden commit). 18 plików, +497/-35, wyłącznie src-tauri/frontend-v2/{src,tools} i locales; 0 w gra/, rust-port/, .github. Final Control niczego nie poprawiał ani nie commitował.

## Kryteria końca (zmierzone na świeżym worktree, node 22.23.5)
- P1 klucze pól danych: 12 miejsc w unitAdapter.ts i k05b-jednostki.ts czyta literały PL; brak `extra(... t())` w src.
- P1 class="wykonaj" i data-racje-key="poziom": literały. Usunięte klucze (bbhd-wykonaj, uar-budynek, uar-historia, edpl-poziom) nie mają żadnych odwołań w src-tauri, rust-port, locales.
- P2 valueLabel(): scienceHubHud.ts:364, diploListHud.ts:282, victoryScreen.ts:245 i 257.
- Testy wymagane, uruchomione na kodzie bazy 28d8e3485: 5/5 nowych testów renderu pada, zakaz statyczny pada (15 trafień = 14 miejsc + 1 świadomy wyjątek). Na c9e8d9484 przechodzą.
- Codemod: odtworzenie konwersji (reverse overlay -> convert) dla 4 plików P1: extra()/unitExtraField(), class="wykonaj", data-racje-key="poziom" zostają literałami, keyUses = [].

## TESTY
- typecheck rc 0; test:i18n rc 0
- node --test (src i tools bez i18n.test.mjs): 175/175
- npm run check rc 0 (niezgodnych=0 w 3 bramkach); verify:repin-render3 rc 0; vite build rc 0
- harness:newgame: oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0
- git diff --check 28d8e3485 c9e8d9484: czysto
- Sonda PL/EN (8 harnessów, class/id/data-*/name/for), baza i stan końcowy: 405 -> 129 (baza: l1a 8, c4 77, l2 210, hud 110; po: tylko l2 129). W 129 różni się wyłącznie atrybut data-lock-hint (tekst tooltipa). cycles 6395/6395, 0 różnic.
- PL: zrzuty DOM z sondy identyczne baza vs c9e8d9484 we wszystkich 8 harnessach (0 różniących się rekordów, po normalizacji ścieżek tymczasowych). Liczby różnic wobec pinu web identyczne (2 / 205 / 0 / 471 / 2731 / 842 / 0 / 0).

Wszystkie sprawdzone tezy Operatora i Evaluatora potwierdzone.

## Uwagi (nie wymagają Obrony)
1. Reguła statyczna i codemod śledzą tylko bezpośrednie użycia i const (ograniczenie opisane przez Operatora i Evaluatora).
2. W sondzie cityux rekordy EN == PL w całości: ten harness nie mierzy niczego dla EN (w raporcie widnieje jako "0->0").
3. W EN nazwy z danych (np. «Inżynieria») zostają po polsku: poza zakresem.
4. Zmiana w tools/i18n-codemod.mjs wykracza literalnie poza "test/guard", ale wynika z wymogu "Codemod nie może tego odtworzyć".

NIE_ZMIERZONO: natywne Tauri, widok EN w prawdziwej przeglądarce, przebieg CI na GitHubie, harnessy mutacyjne, cargo (brak zmian Rust).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
