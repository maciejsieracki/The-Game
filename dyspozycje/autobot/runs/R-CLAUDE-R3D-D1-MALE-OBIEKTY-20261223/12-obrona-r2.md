STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-MALE-OBIEKTY-20261223
GOAL: (a) przyczyna różnicy animals/high (artefakt referencji czy wada portu); (b) negatyw metals z wyraźnym marginesem; progi bez zmian. Runda 2: uzupełnienie README o pominięty wynik.

ZMIANY/COMMIT: 89809b4f0a032934e5fdea916f8d4c97582a9e8d (baza 4c61d44125452eba073b138365ef1c82a48664f9), 1 plik: rust-port/renderer/tools/web_compare/README.md, sekcja „Small objects in high”, trzeci punkt. Kod, progi i lista high bez zmian.
1. NAPRAWIONE. Dopisany wynik samego zaokrąglenia wierzchołków do 1/16 px. Eksperymenty na klatce Rust wobec web SwiftShader, animal@10,8, high (SSIM / MAE):
   bez zmian 0,8597 / 1,09 | samo 1/16 px 0,9466 / 0,97 (ROI PASS) | samo odbicie w Y 0,8982 / 0,76 | oba 0,9020 / 0,73.
   (Samo odbicie podane tylko tutaj, nie w README.)
   Raport Operatora pominął 0,9466, choć pomiar istniał. Interpretacja: SSIM tego ROI (4 okna) waha się od pojedynczych próbek, MAE jest najniższe przy obu zmianach, a rozstrzyga porównanie web SwiftShader - web llvmpipe bez Rust (0,8980 / 0,84).
2. NAPRAWIONE. SUBPIXEL_BITS: oba backendy zgłaszają 4; 8 bitów llvmpipe opisane jako faktyczne zachowanie, nie wartość zgłaszana.

TESTY:
- liczby odczytane z op/exp-out/{base,snap4,flip,flipsnap4}/high/animals/metrics.json; eksperymentów nie powtarzałem (snap4 odtworzył Evaluator w rundzie 1)
- własne zapytanie WebGL2 (Chromium): SwiftShader SUBPIXEL_BITS = 4, llvmpipe SUBPIXEL_BITS = 4
- 8 bitów llvmpipe: z modelu Evaluatora (MAE 0,37 przy 8 bitach, 3,75 przy 4), sam nie mierzyłem
- git diff --check rc=0, git status czysty
- cargo test, clippy, fmt i run.sh NIE uruchomione: zmiana dotyczy wyłącznie README; obowiązują wyniki rundy 1 (run.sh all high rc=1 tylko przez animals)

BLOKADY: brak.
UWAGA: stopka commita odbiega od polecenia rundy. Zawiera Co-Authored-By z nazwą modelu i inny adres sesji, bo tego wymaga instrukcja systemowa środowiska, a polecenie skryptu jej nie uchyla. Jeśli ma być inaczej, orkiestrator może zmienić treść wiadomości przy integracji.
RUNDY: 2/5
NASTĘPNY KROK: Evaluator (runda 2), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
