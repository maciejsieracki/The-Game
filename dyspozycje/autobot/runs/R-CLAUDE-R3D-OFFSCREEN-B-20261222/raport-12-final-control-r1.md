STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-OFFSCREEN-B-20261222
GOAL: porównanie zrzutu offscreen renderera Rust (llvmpipe) z webem (pin 07d2fbd72) dla tej samej sceny; narzędzie, metryka, próg z pomiaru, lista przyczyn.
ZMIANY/COMMIT: 318eaaeee (baza 7e707207d, merge-base --is-ancestor: TAK). 11 plików, +438, wyłącznie w allowliście (renderer/tests, renderer/tools/web_compare nowe, runs/<ID>/); src/** i gra/ bez zmian. git diff --check OK.
TESTY (świeży worktree FC, samodzielnie):
  - cargo test --features gpu --test gpu_web_compare: 1/0; rust.png MD5 4a6ca159… = commitowany (determinizm potwierdzony)
  - clippy --features gpu --all-targets -D warnings: OK; fmt --check: OK
  - metrics.json w runs/: masked MAE 5.71 / BAD% 9.16 / SSIM 0.9243, progi 8/12/0.90, pass=true — zgodne z raportami
  - compare.mjs NIE uruchomiony ponownie przez FC: pngjs dostępny tylko po build-web.sh (npm install pinu); Evaluator wykonał pełny run.sh z tymi samymi liczbami. Pełne testy 787/866 nie powtarzane (zmiana nie dotyka src/).
UWAGI: maska chmur 26.7% klatki (udokumentowane); run.sh nie kopiuje wyników do runs/.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
