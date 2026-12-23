STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-PASKI-HIGH-20261223
GOAL: przyczyna słabszych pasków tabliczek jednostek vs web (medium/high), naprawa przyczyny bez zmiany progów
ZMIANY/COMMIT: oceniany 1b07872a8 względem 6fa026f44. Diff obejmuje 3 pliki: web_compare/README.md (+24 linie, sama dokumentacja) i 2 PNG w runs/<ID>/. Wszystkie mieszczą się w allowliście. Kod renderera, progi, src-tauri i .github są nietknięte.
TESTY: Diff przeczytałem w całości. Stała PLATE_DIVIDER_H = 0.020*HEX_R w stat_plate.rs:28 zgadza się z opisem diagnozy. Commit nie zmienia kodu, więc wyniki bramek cargo i run.sh są z definicji identyczne z bazą. NIE uruchamiałem ich ponownie i nie tworzyłem własnego worktree, bo diff nie dotyka plików kompilowanych ani narzędzi porównania. Metryki ROI przed i po są równe, więc warunek „po ≤ przed” jest spełniony.
BLOKADY: brak
UWAGI: Nie ma naprawy w kodzie. Operator twierdzi, że różnicę daje reguła pokrycia jednego subpiksela (llvmpipe kontra SwiftShader) na kresce o wysokości 0,66 px. To przekonujące: geometria jest zgodna do 0,001 px, a wycofana emulacja pogorszyła inne ROI. Odejście od literalnego „napraw przyczynę” musi jednak przyjąć orkiestrator i zapisać je w REJESTR-RUST jako artefakt referencji.
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
