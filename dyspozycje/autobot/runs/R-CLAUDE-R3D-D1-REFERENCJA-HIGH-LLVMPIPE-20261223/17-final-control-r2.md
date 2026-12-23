# FINAL CONTROL - runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223
GOAL: referencja web_compare w high renderowana na llvmpipe zamiast SwiftShadera, animals z powrotem na liście high, bez zmiany progów i kodu renderera.

## ZMIANY/COMMIT
- Oceniony stan: ed2239f45c984cfc1dad2631bf563929bba237b9, świeży worktree. Merge-base z bazą = d4580e9be (HEAD jest jej potomkiem).
- Zakres diffu mieści się w allowliście: web_compare/**, tests/gpu_web_compare.rs (tylko komentarze), rust-renderer.yml, 00-dispatch.md. renderer/src, src-tauri i gra/ bez zmian. Progi w compare.mjs bez zmian (8 / 12 / 0,90).

## ZARZUTY
Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0).

## USTALENIA DO NAPRAWY
1. rust-port/renderer/tools/web_compare/README.md:80 i :384 podają "Chromium 153", a przeglądarka, na której działa pomiar, to 159.0.8154.112 (`google-chrome --version` i userAgent; /usr/bin/google-chrome uruchamia /opt/pw-browsers/chromium-1243). Kontener działa od 06:42 UTC, commit rundy 2 jest z 10:51 UTC. Poprawka: w linii 80 wpisać 159; w linii 384 wpisać wersję faktycznie użytą w próbie w czystym Ubuntu (159, jeśli to ta sama binarka). Wyników to nie zmienia: wszystkie wartości odtworzyłem na 159. Pozostałe wersje w tych miejscach się zgadzają: Mesa 25.2.8, a playwright-core 1.61.0 z pinu instaluje Chromium 149.

## KRYTERIA KOŃCA (własny pomiar)
1. SPEŁNIONE. `run.sh all` w high: 24/24 PASS (rc 0). animals/high przechodzi (animal@10,8 SSIM 0,9522) i jest na liście CI. PRZED = te same klatki Rust wobec weba na SwiftShaderze; klatka z maską, MAE / BAD% / SSIM:

| scena | PRZED (SwiftShader) | PO (llvmpipe) |
|---|---|---|
| terrain, clouds | 0.93 / 0.13 / 0.9818 | 0.78 / 0.11 / 0.9862 |
| rivers | 0.78 / 0.03 / 0.9824 | 0.63 / 0.01 / 0.9879 |
| fog | 0.73 / 0.12 / 0.9875 | 0.64 / 0.11 / 0.9898 |
| cities | 0.78 / 0.05 / 0.9808 | 0.65 / 0.03 / 0.9880 |
| units | 0.77 / 0.05 / 0.9804 | 0.63 / 0.02 / 0.9871 |
| large | 2.57 / 0.70 / 0.9591 | 2.24 / 0.62 / 0.9634 |
| improvements | 0.71 / 0.03 / 0.9811 | 0.58 / 0.02 / 0.9878 |
| resources | 0.71 / 0.04 / 0.9809 | 0.57 / 0.02 / 0.9881 |
| villages | 0.75 / 0.04 / 0.9804 | 0.60 / 0.02 / 0.9877 |
| coast | 0.76 / 0.03 / 0.9829 | 0.65 / 0.02 / 0.9884 |
| selection | 0.76 / 0.04 / 0.9818 | 0.62 / 0.03 / 0.9881 |
| borders | 0.75 / 0.04 / 0.9808 | 0.59 / 0.03 / 0.9880 |
| metals | 0.72 / 0.03 / 0.9810 | 0.58 / 0.02 / 0.9878 |
| animals | 0.71 / 0.04 / 0.9810, ROI FAIL | 0.57 / 0.02 / 0.9882, ROI PASS |
| camps | 0.75 / 0.03 / 0.9808 | 0.59 / 0.02 / 0.9880 |
| hills | 0.80 / 0.04 / 0.9823 | 0.69 / 0.02 / 0.9880 |
| wonders | 0.65 / 0.04 / 0.9828 | 0.53 / 0.02 / 0.9889 |
| wonders_b | 0.61 / 0.04 / 0.9836 | 0.49 / 0.02 / 0.9896 |
| wonders_c | 0.57 / 0.03 / 0.9837 | 0.46 / 0.02 / 0.9897 |
| wonders_d | 0.58 / 0.04 / 0.9834 | 0.47 / 0.02 / 0.9894 |
| units_era | 0.77 / 0.05 / 0.9804 | 0.63 / 0.03 / 0.9871 |
| units_era_b | 0.76 / 0.04 / 0.9806 | 0.63 / 0.03 / 0.9873 |
| units_era_c | 0.76 / 0.04 / 0.9806 | 0.63 / 0.02 / 0.9873 |

   PRZED jedyną sceną poza progami była animals.
2. SPEŁNIONE. Żadna metryka klatki się nie pogorszyła. 53 ze 191 ROI mają co najmniej jedną gorszą metrykę (29 w clouds), dokładnie jak podaje README. Potwierdzone największe pogorszenia: borders border1@13,5>13,6 SSIM 0,9409 -> 0,9309; borders border0@11,8>12,7 MAE 0,96 -> 1,19; hills hill@17,8 BAD% 0 -> 0,20. Wszystkie w progach.
3. SPEŁNIONE. web-gl.json i metrics.json: "ANGLE (Mesa, llvmpipe (LLVM 20.1.2 256 bits), OpenGL ES 3.2)", samples 4, we wszystkich 24 scenach. check-reference.sh: rc 0; ze sterownikiem klatka powstaje, z ukrytym EGL jest błąd. Klatka high na SwiftShaderze daje reference=FAIL we wszystkich 24 scenach.
4. SPEŁNIONE. Medium: SwiftShader, samples 0, 24/24 PASS. Klatki web medium z narzędzia sprzed tematu (entry.ts i render-web.mjs z d4580e9be) są bajt w bajt równe obecnym w 24/24 scen.
5. SPEŁNIONE. Negatywy: 20/20 scen z obiektami FAIL przez ROI, w high i w medium. Wszystkie 40 wartości i marginesów zgadza się z README; najwęższe w high: metals 0,0709 i coast 0,0929. terrain, rivers, fog i large nie mają obiektu do usunięcia, co README mówi wprost.
6. SPEŁNIONE. CI instaluje libegl1; apt potwierdza zależności libegl1 -> libegl-mesa0 -> mesa-libgallium. README pisze wprost, że ta zmiana nie była uruchomiona na GitHub.
7. SPEŁNIONE poza ustaleniem 1. Opis referencji, liczba scen (24), nazwa kroku i liczby w komentarzach rust-renderer.yml zgadzają się z pomiarem.
8. SPEŁNIONE. Wszystkie 48 wierszy tabel pomiarowych README (24 medium, 24 high) odtworzone co do ostatniej podanej cyfry. Komentarz CI o cities/units jest aktualny.

Reguła przeciw samooszukiwaniu: README i yml mówią, że Rust też rysuje na Mesa i że zgodność nie dowodzi zgodności na fizycznym GPU.

## TESTY
- run.sh all: high rc 0, medium rc 0; negatywy high i medium rc 1 (oczekiwane).
- cargo test --locked --all-targets: 814 passed, 0 failed, 1 ignored. Z cechą gpu: 928 passed, 0 failed, 2 ignored.
- clippy -D warnings bez cech i z gpu: rc 0. fmt --check: rc 0. actionlint: rc 0. git diff --check: czysto.
- Pierwsze wywołanie check-reference.sh skończyło się rc 1 z mojej winy (wskazałem katalog RUN_DIR, w którym nie ma map.json). Na katalogu wyników, którego używa CI, rc 0.

Nie powtarzałem (podaję za README): eksperymentu z odwróceniem obrazu w Y, pomijania każdego obiektu osobno, pomiaru pasów na platformach cudów oraz próby w czystym Ubuntu 24.04. Kryteria końca od nich nie zależą.

## BLOKADY
Brak. Ryzyko jawne: krok high nie był jeszcze uruchomiony na GitHub (tam Chromium 149, lokalnie 159). Brak llvmpipe w CI da czerwony błąd, nie cichy powrót do SwiftShadera.

RUNDY: 2/5
NASTĘPNY KROK: poprawka numeru wersji w README (tylko tekst, bez ponownych pomiarów), potem integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
