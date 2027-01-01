STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145: czerwone harnessy K-series z listy wyjątków dom-harness (k06a..k09b) naprawione, wpięte w CI bez wyjątku, z mutacją czerwieni; tabela odstępstw z rejestru tools/i18n-web-divergence.json zamiast ręcznych wyjątków.
ZMIANY/COMMIT: Stan zmierzony na 58dfdb31f48e31d521a96443b622d63027752b8e (gałąź claude-wip/d5-hkb). Baza 741eb94f04 jest przodkiem HEAD (merge-base = baza). Zakres diff 741eb94f04..HEAD: 36 plików, wszystkie w allowliście (src-tauri/frontend-v2/tools/**, .github/workflows/frontend-v2.yml, katalog runu). Brak zmian w gra/, w src-tauri/frontend-v2/src/ i w package.json. Nie commitowano i nie zmieniano kodu. Worktree FC (detached) zostaje usunięty po raporcie.
TESTY:
Pomiar K1 (tabela): kryterium | pomiar (polecenie i wynik) | wynik
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 (dispatch): lista czerwonych harnessów z przyczyną plik:linia | `tools/dom-harness-ci-exceptions.json` ma 26 wpisów z przyczyną (baza: 40); `node tools/check-dom-harness-ci.mjs` EXIT 0 („wired from CI: 55; outside CI with an entry: 26”) | spełnione (z uwagą przy k08c-owned, patrz BLOKADY 2) |
| K2: naprawione harnessy wpięte w CI bez wyjątku i z mutacją czerwieni | Krok B (pin repin-ui3-9b019a7d, EXIT dla 22 komend, patrz niżej): 22/22 EXIT 0. Wyjątek nadal istnieje dla run-k08c-owned-purchase-pin (zielony, niewpięty). Mutacje: k06a-wiring 10/10, k07a-keys 77/77, k07a-units 65/67, k07b-units 31/31, k08d-handel 17/17, k08e-units 12/12, k08d-wealth 16/16, k08c-praca 55/57, k08c-owned 19/40, k06b-units 8/8, k09a-units 42/42 (1 NIE_ZMIERZONO) | niespełnione (k08c-owned niewpięty z 21 przeżyłymi mutantami) |
| K3a: npm run check | `npm run check` w src-tauri/frontend-v2: EXIT 0 | spełnione |
| K3b: testy tools (node --test) | `node --test $(find src tools -name '*.test.mjs')`: 103 pliki, 1003 testy, 996 pass, 0 fail, 7 skipped, EXIT 0 | spełnione |
| K3c: actionlint | `actionlint .github/workflows/frontend-v2.yml`: EXIT 0 | spełnione |
| K3d: git diff --check | `git diff --check 741eb94f04 HEAD`: EXIT 0 (przed poprawką: „26-operator-r5.md:7: trailing whitespace”) | spełnione |
| K3e: typecheck harnessu | `npm run typecheck:harness` EXIT 0 | spełnione (poza K3, bramka CI) |
| r2: mutacje k06a-wiring, k08c-owned, domknięcie k07a | k06a-wiring 10/10 zabite; k08c-owned 21 przeżyło (19/40 zabite); k07a-units 65/67, przeżyte eq-null-return (uzasadnione, P5-8-K07A.md:92) i ad-format-mp (brak uzasadnienia w P5-8-K07A.md, jest tylko w runie) | niespełnione (k08c-owned, ad-format-mp) |
| r3: tools/*.test.mjs 0 fail | patrz K3b: 0 fail | spełnione |
| r3: wszystkie wpięte harnessy K-series EXIT 0 | krok B na pinie 9b019a7d89090c7491a4c2ad75278a7a60d42a90 (`git archive ... gra/src gra/data`, katalog /tmp/claude-0/s/978716030049/scratchpad/fc-pin-b): EXIT 0 dla wszystkich 22 komend (k08a-units, k08c-wiring, k08c-podzial-pin, k08d-wiring, k08e-wiring, k09a-deps, k09a-wiring, k09b-wiring, k06a-units, k08b-rail, k08b-title, k08b-title-pin, k08d-religia-pin, k06a-wiring, k07a-units, k06b-units, k07b-units, k08d-handel-pin, k08e-pin, k08d-wealth-pin, k09a-pin, k08c-praca-pin) | spełnione |
| r3: mutacja tekstu objętego tabelą i spoza tabeli czerwieni | mutate-k08d-wealth.mjs --pin-dir: baseline 0, ZABITE 16/16 (teksty „ETA”, „tekst pełnej puli”, „tytuł sekcji”, „Saldo”, „tekst wstępu”, „braku parametrów” — żaden nie występuje w i18n-web-divergence.json, sprawdzone grep-em) | spełnione |
| r3: niedomknięte mutacje k08c-literals domknąć albo nazwać z powodem | mutate-k08c-literals --batch praca: 55/57 zabite, przeżyły k08c-praca.ts:46 (literał CSS „font-size:0.88em;margin-bottom:0.35em;”) i k08c-praca.ts:129 (literał w komentarzu); brak powodu w runie. --batch owned: 19/40 zabite, 21 przeżyło; obrona r4 przyznaje przyczyny tylko dla 18, nieustalone dla :67, :73, :79 | niespełnione |
| r5: k07b-units, k08d-handel-pin, k08d-wealth-pin, k08e-pin EXIT 0 i wpięte w CI | krok B: EXIT 0 dla wszystkich czterech, wpięte (yml:252-255) | spełnione |
| r5: mutacja liczby, zmiennej i tekstu poza rejestrem czerwieni | k08d-wealth: zmienne (cap, szBonus, mnożnik, próg, szczęście przesunięte o epokę/poziom) i teksty: 16/16; k07b-units 31/31 (M01.. mutacje DTO); k08d-handel 17/17; k08e-units 12/12 | spełnione |
| r6: run-k08d-wealth-pin EXIT 0 i wpięty w CI | EXIT 0 (54/54 zgodnych), yml:254 | spełnione |
| r6: tools/*.test.mjs 0 fail | patrz K3b | spełnione |
| r6: mutacja spoza rejestru czerwieni | patrz r3 (wealth 16/16, teksty spoza rejestru) | spełnione |
| r6: każda różnica sklasyfikowana osobno (plik:linia port i pin), tekstów portu nie zmieniać, bramki KBLOK nie przepinać | trzy nowe wpisy w i18n-web-divergence.json (k08d-wealth-rownowaga-w, k08d-wealth-pula-wplyw-z-daninalblgen, k08d-wealth-cap-w-1-pula) z reason; `git diff 741eb94f04 HEAD -- src-tauri/frontend-v2/src` puste; w workflow brak zmian w KBLOK | spełnione |
| Granice §9 / allowlista | `git diff --name-only 741eb94f04 HEAD` tylko w allowliście; brak `gra/`; nie uruchomiono `npm run build/dev` ani Tauri/cargo | spełnione |

Nie mierzono (z powodem): (a) run-tile-yield (krok Chromium, .github/workflows/frontend-v2.yml:281-286) nie jest częścią diffu i nie figuruje już na liście wyjątków; wymaga przeglądarki, więc nie uruchamiano; (b) kroki pin-manifest (edb8fb56) nie zostały zmienione w diffie, więc nie powtarzano ich pomiaru (wykonane tylko w zakresie zarzutu 1); (c) cargo/Tauri nie są wymagane przez K3 i nie były uruchamiane.

Dodatkowe pomiary przy zarzutach: `git diff --check` w worktree tematu i w worktree FC: EXIT 0; zmiany w FC po mutacjach: `git status --short` puste (mutacje przywrócone bajt w bajt).

BLOKADY:
1. Zarzut 1 (pin krok K-series): ODDAL. Krok „K-series harnesses (jsdom, pin-manifest)” (yml:202-217) uruchamia tylko run-k03, run-k02-breakdown, run-k02-units, run-k04-units, run-k04-units-b2; harnessy tematu są w kroku „K-series harnesses B (jsdom, pin repin-ui3-9b019a7d)” (yml:224-255) z pin_sha = web-pins.sh sha repin-ui3-9b019a7d (= 9b019a7d89090c7491a4c2ad75278a7a60d42a90, web-pins.tsv:6). Zmierzone: 22/22 EXIT 0 na tym pinie.
2. Zarzut 1 w części dot. k08c-owned: wpis tools/dom-harness-ci-exceptions.json „run-k08c-owned-purchase-pin.mjs” jest zielony (24/24 na 9b019a7d8), ale nadal poza CI. Uzasadnienie w wpisie to 21 przeżyłych mutantów `mutate-k08c-literals.mjs --batch owned` (19/40 zabite), bez przyczyny przy każdym mutancie. Obrona r4 przyznaje, że przyczyny są nieustalone dla :67, :73, :79. To nie spełnia K2 („bez wyjątku”) ani r3 („nazwać każdy przeżywający mutant z powodem”).
3. Niedomknięte mutacje k08c-literals (--batch praca): 2 przeżyte mutanty bez nazwania powodu w runach (k08c-praca.ts:46 — literał CSS, którego harness nie porównuje; k08c-praca.ts:129 — literał w komentarzu, mutant równoważny, ale nieudokumentowany). Wpięty krok k08c-praca-pin jest zielony, więc to brak udokumentowania albo wektora w harnessie, nie czerwień CI.
4. Zarzut 2 (klasyfikacja „Równowaga W” jako nazwy z kodu): DO DECYZJI CZŁOWIEKA, nie blokuje integracji tego zarzutu. Fakty: etykieta „Równowaga W” to gridDetailRow w pin gra/src/ui/cityPanel.ts:5013 (ta sama funkcja rownowaga(W) co „Równowaga(W)” i „Koszt utrzymania = rownowaga(W) …” z :5018); port ma tę samą treść jako „Procent równowagi” w src-tauri/frontend-v2/src/ui/cityPanel/k08d-wealth.ts:176. Decyzja REJESTR-RUST.md:4233 (poz. 4 z 2026-12-23, wariant B) wymienia „rownowaga(W)” jako przykład nazwy z kodu, nie etykietę „Równowaga W” wprost. Zmiana i18n-nazwy-z-kodu-lib.mjs:14 (dodanie „Równowaga W” do wzorca word) i test i18n-nazwy-z-kodu.test.mjs:70 są spójne z wpisem, ale rozszerzają decyzję właściciela. Potwierdzenie właściciela wymagane przed trwałym wpisem.
5. Zarzut 3 (trailing whitespace): PRZYJMUJĘ, usunięte. `git diff --check` EXIT 0 na zakresie 741eb94f04..HEAD.

RUNDY: 6/10 (runda FC 6). Po rundzie 6 pozostają 4 rundy do limitu.

NASTĘPNY KROK: Operator r7 (ten sam ID) ma, w zakresie tools/** i katalogu runu: (a) dla run-k08c-owned-purchase-pin zabić 21 przeżyłych mutantów `mutate-k08c-literals.mjs --batch owned` albo dla każdego nazwać powód w wpisie wyjątku (plik:linia i przyczyna, bez zbiorczego licznika) i dopiero wtedy wpiąć, albo pozostawić wyjątek z nazwanym powodem i zgłosić, że K2 nie jest spełnione; (b) dla k08c-praca.ts:46 dodać wektor w harnessie (porównanie stylu) albo powód równoważności, dla k08c-praca.ts:129 powód równoważności (literał w komentarzu) lub wyłączenie mutatora komentarzy; (c) dla ad-format-mp w mutate-k07a-units dopisać uzasadnienie do P5-8-K07A.md albo wektor w harnessie; (d) po zmianach: ponownie EXIT 0 dla wpiętych harnessów na pinie 9b019a7d8, npm run check, node --test, actionlint, git diff --check. Zarzut 2 (Równowaga W) do potwierdzenia przez właściciela (poz. 44 rejestru).

DEPLOY/PUSH: NIE WYKONANO
