STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231
GOAL: Przy języku EN liczby, daty i sortowanie nazw w interfejsie frontend-v2 stosują angielskie ustawienia regionalne; przy PL zachowanie bez zmian.
ZMIANY/COMMIT: a4341ce64749ecba0e3b5bce63ff0cb8b81d03fc (gałąź claude-wip/d5-i18n-format, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-i18n-format). Zmieniony jeden plik z allowlisty: src-tauri/frontend-v2/src/controller/cameraFocusPanels.ts (2 wiersze: import `currentLocale` zamiast `getLanguage`, linia 159 `localeCompare(b.name, currentLocale())`). Pliki untracked 10-operator-r1.md i 19-evaluator-r3.md nie są w commicie. Baza rundy: 8176d21df3c1c07b1ab3f0c70baed67e53f7a548.
TESTY (runda 3, po poprawce):
- npm run check (src-tauri/frontend-v2): EXIT 0; check-no-logic-imports 0 trafień; verify-pin-copies niezgodnych=0; verify-repin-ui2/ui3/r4 niezgodnych=0; verify-port-completeness bez_wpisu=0.
- npx tsc --noEmit: EXIT 0.
- npm run test:i18n: EXIT 0.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: tests 215, pass 210, fail 0 (wynik zgodny z bazą rundy 2).
- node tools/i18n/check-new-code-en.mjs --base 8176d21df3c1c07b1ab3f0c70baed67e53f7a548: new-code-en 0 trafień, mode=error, EXIT 0.
- git diff --check: EXIT 0.
- Brak cargo: nie uruchamiano bramek Rust, więc nie było CARGO_TARGET_DIR do usunięcia.
- Natywnej aplikacji Tauri nie uruchamiano; K2 w przeglądarce niesprawdzone (zgodnie z dispatchem).
BLOKADY: brak blokad technicznych. Poza zakresem, bez zmian: perfReport.ts napisy polskie (poz. 132); run-c4 22 różnice sprzed zmiany (wg raportu Evaluatora r3).
RUNDY: 3/10
NASTĘPNY KROK: Evaluator (weryfikacja poprawki w a4341ce64749) potem Final Control. Bez integracji i bez READY_FOR_DEPLOY w tej roli.
DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI NA ZARZUTY EVALUATORA (runda 3)

1. PRZYJMUJĘ — zarzut trafny w sensie spójności z K2 (jeden pomocnik locale dla każdego miejsca sortowania). Naprawiono w tej rundzie: src-tauri/frontend-v2/src/controller/cameraFocusPanels.ts:11 `import { currentLocale, t, tryT } from '../i18n';` oraz :159 `}).sort((a, b) => a.name.localeCompare(b.name, currentLocale()));`. Dowód: git show a4341ce64749 -- src-tauri/frontend-v2/src/controller/cameraFocusPanels.ts (2 wiersze +/-), `getLanguage` nie występuje już w pliku (jedyne było w imporcie i w linii 159), tsc --noEmit EXIT 0, npm run check EXIT 0, node --test 210 pass / 0 fail. Zachowanie dla PL bez zmian: currentLocale() zwraca locale PL dla języka pl (src/i18n/locale.ts:27), a dla en zwraca locale EN.

2. PRZYJMUJĘ — zarzut nie wskazuje wady do naprawy („Brak wad w zakresie tematu"); nie ma zmian kodu wynikających z tego punktu. Potwierdzenie własne z bramek tej rundy: check-new-code-en 0 trafień, npm run check EXIT 0, node --test 210 pass / 0 fail, git diff --check EXIT 0. K2 zweryfikowane testem pomocnika, nie w przeglądarce (zgodnie z dispatchem).
