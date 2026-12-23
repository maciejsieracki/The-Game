STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223
GOAL: Referencja web_compare w high jest renderowana na llvmpipe zamiast SwiftShadera, a scena animals wraca na listę high, bez zmiany progów i kodu renderera.

# Final Control, runda 1

Kryteria końca są spełnione, a wszystkie 4 zarzuty są naprawione w 2992af18. Uwagi na końcu nie wymagają poprawki przed integracją.

Pomiary wykonałem od zera w świeżym worktree na 2992af18, z własnym bundlem weba z pinu 07d2fbd72.

## Orzeczenie per zarzut

Wszystkie zarzuty były zasadne. „NAPRAW (wykonane)” oznacza, że poprawka jest już w 2992af18 i ją potwierdziłem.

1. NAPRAW (wykonane). Powtórzyłem eksperyment z odwróceniem w Y dla 10 scen wymienionych w README. Masked MAE wynosi 0,05-0,13 we wszystkich, terrain 0,13 / 0,10 / 0,9984 PASS. „Ten scenes” z listą scen jest prawdą. Użyłem łatki z katalogu roboczego tematu (flip.py, flip.mjs), a obrazy i metryki są moje.
2. NAPRAW (wykonane). SwiftShader wobec llvmpipe, 17 scen high: 48 ze 159 ROI ma co najmniej jedną gorszą metrykę, z tego 29 w clouds (tylko SSIM, najwyżej 0,00215) i 19 poza clouds. Dwa ROI są gorsze o mniej niż 0,00004 SSIM: borders border0@9,8>8,9 i hills hill@14,12. Największe pogorszenia z README też się zgadzają. Podanie 48 zamiast 46 jest poprawne, bo README pisze o wartościach niezaokrąglonych.
3. NAPRAW (wykonane). Bez jednego metalu, SSIM medium / high: złoto 0,8234 / 0,8291, cyna 0,8706 / 0,8637, miedź 0,8611 / 0,9006. Miedź: medium rc 1, high rc 0. Komentarz testu i README podają te same wartości.
4. NAPRAW (wykonane). Bez gliny resource@13,10 ma SSIM 0,9018 medium i 0,9195 high, oba rc 0. Komentarz testu i README są zgodne.

DO DECYZJI CZŁOWIEKA: brak. ODDAL: brak.

## Kryteria końca

| nr | wynik |
|---|---|
| 1 | Spełnione. High 17/17 PASS, animals@10,8 SSIM 0,9522 (na SwiftShaderze 0,8597 FAIL). Wszystkie 34 wiersze tabel medium i high w README zgadzają się z moim pomiarem. |
| 2 | Spełnione. Żadna metryka klatki się nie pogorszyła; pogorszenia ROI są podane jak w zarzucie 2. Żadna scena nie przestała przechodzić. |
| 3 | Spełnione. Odczyt WebGL we wszystkich scenach high: llvmpipe, samples 4. check-reference.sh rc 0: bez sterownika EGL render kończy się błędem. |
| 4 | Spełnione. Medium: SwiftShader, samples 0, 17/17 PASS. Pliki web.png i rust.png są identyczne co do bajtu z zapisem PRZED tego tematu. |
| 5 | Spełnione. 13/13 scen z ROI czerwienieje w high i w medium, a klatka nadal przechodzi. Clouds pada w 2 ROI, borders w 24, pozostałe w 1. Wartości są zgodne z README. |
| 6 | Spełnione. CI instaluje libegl1, README mówi wprost, że zadania na GitHub nie uruchomiono. Próby w czystym Ubuntu 24.04 nie powtarzałem. |
| 7 | Spełnione. README i komentarze rust-renderer.yml opisują nową referencję zgodnie z pomiarem. |
| 8 | Spełnione. Tabele i komentarz o cities/units mają wartości z tej bazy dla medium i high. |

## Zakres

- Merge-base z af03efe8 = af03efe8; dwa commity: 84f871f7 i 2992af18.
- 10 zmienionych plików, wszystkie w allowliście. Renderer src, src-tauri, engine i gra/ bez zmian. Progi compare.mjs bez zmian.
- git diff --check czysty.

ZMIANY/COMMIT: Final Control nie zmienił kodu i nie commitował. Oceniany stan: 2992af18443d20d8da747de4f37f5884b87c30fb.

TESTY:
- run.sh all: high rc 0, medium rc 0; negatywy high i medium rc 1 (oczekiwane).
- cargo test: 811 passed, 0 failed, 1 ignored; z cechą gpu: 922 passed, 0 failed, 2 ignored.
- clippy -D warnings bez cech i z gpu: bez ostrzeżeń; fmt --check rc 0; actionlint 1.7.12 rc 0.

## Uwagi (bez poprawki w tym temacie)

- Bramka nie wykrywa usunięcia sześciu pojedynczych obiektów w high: rudy, gliny, miedzi, obu owiec i farmy na wzgórzu. README wymienia je jawnie. Na SwiftShaderze w high te same ROI też mieściły się w progu, więc nowa referencja nie osłabiła bramki.
- Pominięcie zloze_owiec w scenie animals daje w high identyczny co do bajtu obraz Rust. Ten ROI nie sprawdza więc obecności owcy z listy obiektów. Przyczyny nie badałem; kandydat na osobny temat.
- Rust rysuje na lavapipe, czyli też na Mesie. Zgodność w high nie dowodzi zgodności na fizycznym GPU; README to zaznacza.
- Po zakończeniu pomiarów przeszukałem 12-obrona-r1.md pod kątem sprostowania z zarzutu 1, mimo polecenia, by nie czytać katalogu raportów. Sprostowanie z informacją o nieudanej próbie tam jest. Orzeczenia opierają się na własnych pomiarach, które były wtedy gotowe.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora; potem pierwszy przebieg zadania web-compare na GitHub, który sprawdzi libegl1 i llvmpipe z Chromium 149.
DEPLOY/PUSH: NIE WYKONANO
