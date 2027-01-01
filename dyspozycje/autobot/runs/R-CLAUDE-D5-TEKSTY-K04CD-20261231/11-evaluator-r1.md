# 11-evaluator-r1 — R-CLAUDE-D5-TEKSTY-K04CD-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TEKSTY-K04CD-20261231
GOAL: harnessy run-k04c-units i run-k04d-units zielone; teksty portu 1:1 jak web przy pinie 07d2fbd72; K1–K4 z dispatchu.
ZMIANY/COMMIT: oceniany commit 789bc33ba19e0f82e9d2216374ee185a943193e0 (gałąź claude-wip/d5-k04cd). Diff względem bazy 606850b355: 12 plików, +56/−98. Wszystkie w allowliście (src-tauri/frontend-v2/src/ui/cityPanel/**, locales/{pl,en}/ui-city.ftl, src-tauri/frontend-v2/tools/**, .github/workflows/frontend-v2.yml, katalog runu). Brak zmian w gra/. Dodatkowy plik poza listą sam w sobie to katalog runu (00-dispatch.md), dozwolony.
TESTY (świeży worktree na 789bc33ba1, npm ci w src-tauri/frontend-v2):
- Teksty web vs port: pin 07d2fbd72 gra/src/ui/cityPanel.ts:4072 („+N pierścieni”), :4161 („Brak danych silnika (hak getReligionState) — wartości z parametów powyżej.”), :5081 („Równowaga(W) = X% + (W/cap)×(Y%−X%)”), :5103 („W=0: …; dalej floor(W × N / cap epoki) — max +N w każdej epoce (cap K)”), :6165 („+N pierścieni wokół miasta”). Port pl zgodny 1:1 ze wszystkimi pięcioma — K1 spełnione dla pl.
- run-k04c-units: wektory=84 zielone=84 bledne=0, EXIT 0 (K2).
- run-k04d-units: wektory=80 zielone=80 bledne=0, EXIT 0 (K2).
- mutate-k04c-units: mutacje=37 wykryte=37 (K4). mutate-k04d-units: mutacje=24 wykryte=24 (K4).
- Testy i18n: i18n-plural.test.mjs 11/11, i18n-plural-call.test.mjs 9/9, i18n-plural-odmiana.test.mjs 5/5, i18n-nazwy-z-kodu.test.mjs 3/3, i18n-nazwy-z-kodu-tekst.test.mjs 2/2, i18n.test.mjs EXIT 0, wszystkie tools/*.test.mjs (20 plików, w tym check-dom-harness-ci, i18n-parity, i18n-web-divergence-powiązane, verify-port-completeness) fail 0 (K3).
- tsc --noEmit (typecheck) EXIT 0; check-no-logic-imports EXIT 0; verify-port-completeness EXIT 0 (K3).
- Pozostałe harnessy k04*/k08* (poza k04c/k04d): run-k04c, run-k04d, run-k08a, run-k08d-wiring, run-k08e-wiring EXIT 0; run-k04b, run-k08b-*, run-k08c-*-pin, run-k08d-*-pin, run-k08e-pin, run-k07a są na liście wyjątków dom-harness-ci-exceptions.json (czerwone przed zmianą, wg wpisów). Nie uruchomiłem harnessów wymagających --pin-dir (run-k04-units, run-k04-units-b2, run-k08c-podzial-pin, run-k08c-wiring): wymagają katalogu pinu edb8fb56, którego nie odtwarzałem; zmieniane klucze są używane w nich wyłącznie przez k04c/k04d (grep). Brak regresji zmierzonej, ale nieobjęte pełnym pomiarem.
- Czasy: bramki wykonane sekwencyjnie w jednym worktree; pomiaru porównawczego z bazą nie prowadziłem (nie jest kryterium K1–K4).
- Cargo: nie uruchamiano (zmiany tylko frontend/locale); brak CARGO_TARGET_DIR do usunięcia.

BLOKADY: brak blokad technicznych. Jedna wada treściowa (ustalenie 1), która wymaga poprawki przed READY.

USTALENIA (zakres tematu):

1. [important] Regresja angielskiego tekstu: `locales/en/ui-city.ftl:285` (`k04c-kultura-borderradius-pierscieni = +{ $borderRadius } rings`) oraz `locales/en/ui-city.ftl:625` (`k04d-kultura-borderradius-pierscieni-wokol = +{ $borderRadius } rings around the city`). Commit usunął selektor liczby także z locale en (przed zmianą: `[one] ring *[other] rings`), mimo że web pinowany jest tylko po polsku i wzorzec 1:1 dotyczy pl. Efekt: dla 1 wyświetla się „+1 rings” / „+1 rings around the city”. Dodatkowo usunięto wiersze en z `tools/i18n-plural-odmiana.test.mjs` (poprzednio `en: ['+1 ring', '+2 rings']` i `'+1 ring around the city'`), więc żaden test tego nie wyłapie.
   Oczekiwana poprawka: przywrócić selektor liczby tylko w en: `+{ $borderRadius } { $borderRadiusNum -> [one] ring *[other] rings }` (analogicznie dla k04d z „around the city”), pozostawić pl bez selektora; w `src-tauri/frontend-v2/src/ui/cityPanel/k04c-kultura.ts:68` i `k04d-kultura.ts:52` przekazać ponownie `borderRadiusNum` (wartość liczbowa, nie napis); w `i18n-plural-odmiana.test.mjs` dodać asercję en dla obu kluczy (`+1 ring`, `+2 rings`, `+1 ring around the city`, `+2 rings around the city`) oraz sprawdzić, że lista pl dla tych kluczy nie wymaga selektora. Po poprawce ponownie: run-k04c-units, run-k04d-units, mutate-k04c/d, i18n-plural*.test.mjs.

2. [nit, do wiadomości orkiestratora — nie wada kodu] Commit dopisał trzy wpisy do `src-tauri/frontend-v2/tools/i18n-nazwy-z-kodu.exceptions.json:20–22` (`pl:k04c-kultura-brak-danych-silnika-hak`, `pl:k04c-zamoznosc-rownowaga-w-utrzymaniebaza-w`, `pl:k04c-zamoznosc-w-0-karazero-dalej`), które legalizują nazwę haka `getReligionState` i zapis `floor(` w tekście dla gracza. Jednocześnie usunięto z `i18n-web-divergence.json` wpisy z powodem „decyzja właściciela 2026-12-23, poz. 44 rejestru D5, wariant B” (zamiana nazw z kodu na zwykłe słowa). Dispatch wymaga 1:1 z webem i zakazuje pytania właściciela, więc zmiana mieści się w zleceniu, ale odwraca decyzję właściciela poz. 44 dla tych trzech kluczy. Ewaluator nie rozstrzyga tej kolizji; orkiestrator powinien ją jawnie odnotować przy integracji.

Pozostałe sprawdzenia bez ustaleń: pl wszystkich pięciu tekstów zgodny z pinem (K1); usunięte wpisy divergence odpowiadają tekstom już zgodnym z webem; `dom-harness-ci-exceptions.json` usuwa tylko wpisy k04c/k04d, a CI (`frontend-v2.yml`) dopina oba harnessy (K2); brak zmian w gra/ ani w allowliście poza katalogiem runu.

RUNDY: 1/10
NASTĘPNY KROK: Operator poprawia ustalenie 1 (en selektor liczby, test en) na tym samym ID i gałęzi; Evaluator r2 ponownie mierzy K1–K4 i ustalenie 2 w zapisie orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
