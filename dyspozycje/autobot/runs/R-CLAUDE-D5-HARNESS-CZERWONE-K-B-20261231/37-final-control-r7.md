STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145: czerwone harnessy run-k06a..k09b i run-tile-yield wpięte w CI bez wyjątku, z mutacją czerwieni i bez zmiany oczekiwań; różnice portu od weba rozstrzygane zgodnie z rejestrem odstępstw.
ZMIANY/COMMIT: Final Control r7 na stanie b72134dd5a02b9263e6f928173d3e4f5fdada9cf (gałąź claude-wip/d5-hkb). Zakres względem bazy 741eb94f04: 41 plików, wyłącznie src-tauri/frontend-v2/tools/** (w tym tools/dom-harness-ci-exceptions.json), .github/workflows/frontend-v2.yml (+15 linii, bez usunięć) i katalog runu. Zero zmian w src/ (netto), locales/, gra/, package.json, WERSJE.md. Zakres mieści się w allowliście. Commity FC: brak. Worktree FC usunięty po pomiarach. Zmiany w worktree przy mutacjach cofnięte (git status czysty).
TESTY: (pomiar na b72134dd; pin edb8fb56 = pin-manifest, pin 9b019a7d8 = repin-ui3-9b019a7d; eksport przez git archive gra/src gra/data)
- npm run check: EXIT 0
- node --test tools/*.test.mjs: tests 227, pass 222, fail 0
- npm run typecheck:harness: EXIT 0
- npm run test:i18n: EXIT 0
- actionlint .github/workflows/frontend-v2.yml: EXIT 0
- git diff --check (bez dyspozycje/): EXIT 0
- K-series z listy CI (29 harnessów, pin-k lub pin-b): wszystkie EXIT 0 (run-k03, k02-breakdown, k02-units, k04-units, k04-units-b2, k08a-units, k08c-wiring, k08c-podzial-pin, k08d-wiring, k08e-wiring, k09a-deps, k09a-wiring, k09b-wiring, k06a-units, k08b-rail, k08b-title, k08b-title-pin, k08d-religia-pin, k06a-wiring, k07a-units, k06b-units, k07b-units, k08d-handel-pin, k08e-pin, k08d-wealth-pin 54/54, k09a-pin, k08c-praca-pin, k08c-owned-purchase-pin 29/29)
- run-tile-yield (Chromium /opt/pw-browsers, PLAYWRIGHT_BROWSERS_PATH): EXIT 0, "OK: panel rows 6, icons 13 x 16px, errors 0"
- mutate-k07a-units --pin-dir pin-b: EXIT 0; mutantow 67, zabite 65, przezyte 2, przezyteUzasadnione 2, nieZmierzone 0
- mutate-k07a-keys: EXIT 0; kluczy 77, zabite 77, przezyte 0
- mutate-k06a-units: EXIT 0; wszystkie ZABITA (0 PRZEZYLA)
- mutate-k06a-wiring: EXIT 0; wszystkie ZABITA (0 PRZEZYLA)
- mutate-k08c-literals --batch owned: EXIT 0; mutantow 39, zabite 20, przezyly 19, przezylyUzasadnione 19, nieZmierzone 0
- mutate-k08c-literals --batch praca: EXIT 0; mutantow 56, zabite 55, przezyly 1, przezylyUzasadnione 1, nieZmierzone 0
- mutacja spoza rejestru (locales/pl/ui-city3.ftl, klucz k08d-wealth-spadek, dopisek tekstu): EXIT 1 (FAIL exec.wealth.view.mid.closure), po przywróceniu EXIT 0
- mutacja wpisu objętego rejestrem (k08d-wealth-rownowaga-w, ftl:308, dopisek XYZ): EXIT 1, po przywróceniu EXIT 0
- mutacja liczby w porcie (k08d-wealth.ts:176, *100 -> *300 dla utrzymanieBaza i utrzymaniePrzyCap): EXIT 1, po przywróceniu EXIT 0
- mutacja liczby *100 -> *101 w tym samym miejscu: EXIT 0 (mutant równoważny na danych harnessu: Math.round zwraca tę samą wartość; nie blokuje)

ODPOWIEDZI NA ZARZUTY (rozstrzygnięcia):

1. ODDAL. Zarzut nie wskazuje defektu („Brak ustaleń wymagających poprawki”). Nic do naprawy, bez zmian kodu.

2. DO DECYZJI CZŁOWIEKA. Teza zarzutu jest prawdziwa: owned 39 mutantów, 19 przeżyć z nazwanym powodem w mutate-k08c-przezycia.json (klucz "owned", 19 wpisów: k08b-owned.ts:39/52/64/69/71/78/80/85/94/95, k08b-purchase.ts:40/41/51/53/67/73/76/79/82). Uwaga do opisu: zmierzone zabicia w owned batch to 20, nie 1; „1 zabity” z commita fa70c16a2f i z odpowiedzi nie zgadza się z pomiarem (dotyczy opisu, nie kodu). Dopuszczalne wg r3 (nazwać z powodem). Decyzja właściciela: domknąć w tym temacie czy w D5-189 HARNESS-K08C-MUTANTY.

3. NAPRAW (wykonane w b72134dd, zweryfikowane) dla k07a: mutate-k07a-units.mjs linie 158-160 wymagają results.length>0, NIE_ZMIERZONO=0 i przezyteBezPowodu=0; pomiar EXIT 0 przy 2 przeżyciach z powodem, 0 nieZmierzone. ODDAL dla k08c: mutate-k08c-literals.mjs linia 83 akceptuje PRZEZYLA tylko z powodem; EXIT 0 przy nazwanych przeżyciach jest zgodny z r3 i zmierzony (owned EXIT 0, praca EXIT 0). Świadoma akceptacja: FC przyjmuje, że mutate-k06a-units, mutate-k06a-wiring, mutate-k07a-units, mutate-k07a-keys i mutate-k08c-literals nie są wpięte w frontend-v2.yml (grep „mutate” w workflow: tylko komentarz i mutate-i18n-panels). Nie jest to wymóg dispatchu; nieblokujące.

4. DO DECYZJI CZŁOWIEKA. Teza odpowiedzi jest w części fałszywa. REJESTR-RUST.md:4233 (pozycja „4. Teksty z nazwami z kodu (D5-41 → D5-44, decyzja właściciela 2026-12-23)”: 103 teksty, wariant B) NIE wymienia „rownowaga(W)”, „+=”, „−=”, „×=”, „cap” ani „Procent równowagi”; w całym REJESTR-RUST.md nie ma słowa „rownowaga”/„równowag”. Pozycja ogólnie obejmuje nazwy z kodu → zwykłe słowa, więc podstawa jest, ale etykieta „Równowaga W” → „Procent równowagi” (k08d-wealth-rownowaga-w) nie jest w rejestrze wymieniona wprost. Numeru „poz. 44” w REJESTR-RUST.md nie udało się zweryfikować (pozycja 4. nie ma numeru 44 w tym miejscu). Faktycznie zweryfikowane: web 9b019a7d8 gra/src/ui/cityPanel.ts:5013 ma etykietę 'Równowaga W' (potwierdzone); port src/ui/cityPanel/k08d-wealth.ts:176 używa klucza Fluent k08d-wealth-rownowaga-w; locales/pl/ui-city3.ftl:308 = „Procent równowagi”; tools/i18n-web-divergence.json:1528 ma wpis z value „Procent równowagi”. Potwierdzenie właściciela wymagane przed READY_FOR_DEPLOY.

DODATKOWE USTALENIA (nieblokujące dla integracji, blokujące dla werdyktu PASS):
- Fałszywe odwołanie do rejestru w odpowiedzi 4 (patrz wyżej): poprawić odwołanie (cytować faktyczną treść REJESTR-RUST.md:4233 i nie twierdzić, że wymienia wymienione ciągi) albo zastąpić je właściwą pozycją rejestru.
- Opis „1 zabity” (owned) niezgodny z pomiarem (20 zabitych / 19 nazwanych z 39): poprawić w opisie runu.
- Pole reason wpisów k08d-wealth-* w tools/i18n-web-divergence.json odwołuje się do „poz. 44” i do przykładów („rownowaga(W)”, „+=”, „−=”, „×=”); przykłady nie są w rejestrze. Poprawić na odwołanie do faktycznej pozycji albo do decyzji właściciela z datą.
- Mutant *101 w k08d-wealth.ts:176 przeżywa (równoważny na danych harnessu); nie blokuje.

Spełnione kryteria K1–K3 i kryteria rund r2, r3, r5, r6 (pomiar powyżej). Kryteria niemierzalne w tej sesji: wykonanie w GitHub Actions (CI nie uruchamiano; weryfikacja lokalna z tymi samymi komendami i pinami); bramki Windows/GPU3D i native Tauri (poza zakresem wg dispatchu, nie uruchamiano).

RUNDY: 7/10
BLOKADY: (1) fałszywe odwołanie do rejestru w odpowiedzi 4; (2) decyzja właściciela: Równowaga W (k08d-wealth-rownowaga-w) jako wariant poz. 44; (3) decyzja właściciela: domknięcie 19 przeżyć k08c-owned w tym temacie czy w D5-189.
NASTĘPNY KROK: Defense r8 poprawia odwołanie do rejestru i reason w tools/i18n-web-divergence.json (bez zmian kodu i oczekiwań), a właściciel rozstrzyga pkt 2 i 3 przed READY_FOR_DEPLOY. Po poprawce FC ponownie mierzy tylko zmienione pliki (k08d-wealth-pin, i18n-nazwy-z-kodu.test.mjs, tools/*.test.mjs).
DEPLOY/PUSH: NIE WYKONANO
