# 29 — Final Control r5 — R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi; siedem zmian działu EN ma niezależną ocenę.
ZMIANY/COMMIT: stan badany 79b2f21bd3125759af2b63a53fec8a4cd47a7c6c (gałąź claude-wip/d5-resztki-46). Zakres: `git diff e5fad4d3f 79b2f21bd3` (baza 2026-12-30), 40 plików: locales/{pl,en}/*.ftl, src-tauri/frontend-v2/src/ui/{cityAttackChoice,empireOverlayHud}.ts, src/ui/cityPanel/k05b-jednostki.ts, src/ui/entityCards/technologyAdapter.ts (dopisek 2026-12-30 pkt 1), tools/ (manifesty, wyjątki, dom-harness, testy), katalog runu. Poza zakresem: gra/ (0 linii diffu), WERSJE.md, src-tauri/frontend-v2/src poza wymienionymi plikami. Żadnych zmian kodu przez FC; brak commitów, pushy, PR i merge.
TESTY: patrz tabela K1 poniżej.
BLOKADY: brak blokad technicznych. Pozycje do decyzji właściciela: patrz „Ustalenia" 1–3.
RUNDY: 5/5 (runda ostatnia; brak kolejnej rundy w tym temacie).
NASTĘPNY KROK: decyzja właściciela w sprawie rozszerzenia allowlisty dla kluczy epoki (ustalenie 1) i ewentualnie notki/osobnego tematu dla ustaleń 2–3; po niej integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Werdykt

PASS-WITH-NOTES. Kod i testy są zgodne z GOAL: wszystkie bramki frontendu i i18n zielone, test nowy czerwieni się po przywróceniu każdego z błędów T1–T3, PL i EN składają się poprawnie na próbkach 1, 2, 5, 22. Uwagi wymagają decyzji właściciela (allowlista, forma liczbowa), nie poprawki w tej rundzie. Rund nie ma.

## 2. Zakres i metoda

- Świeży worktree: `/tmp/claude-0/s/978716030049/scratchpad/fc-5-RESZTKI-PO-46-20261225-r5` (detached 79b2f21bd3). Usunięty na końcu.
- Dispatch z `git show claude-wip/d5-resztki-46:…/00-dispatch.md` (po `git fetch origin rust-port-wip/civ3-claude-20261220`). Dopiski rund: 2026-12-25 (pkt 1–2) i 2026-12-30 (pkt 1–3) przeczytane; kryteriów końca nie dodają, dają decyzje techniczne, które sprawdzono przy zakresie.
- Merge-base: 099b82819 jest przodkiem HEAD; baza dopisku 2026-12-30 e5fad4d3f też jest przodkiem. Pełny diff względem 099b828 zawiera 415 plików z innych tematów (wspólna gałąź WIP); FC liczy zakres względem e5fad4d3f, zgodnie z dopiskiem.
- Katalogu raportów (poza `29-…`) nie czytano. Oznacza to, że treści 26-operator-r5.md §2b nie zweryfikowano (zarzut 1b).

## 3. Odpowiedzi na zarzuty

Zarzut 1 (k04b-stock / buildingAdapter / k05b-karty / k01a-fundament: podwójna etykieta w fallbackach):
- 1a (komentarz w testach): NAPRAW. `grep -c "EN labels of these keys are not changed by this round"` w `src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs` = 0; nowy komentarz (linie 256–258) zgadza się z diffem: k04b-stock-epoka, bar-epoka i k05b-karty-epoka zmieniły EN z „Era” na „Era:”.
- 1b (raport 26 §2b, „Era 3” zamiast „Era: 3”): NIE ZWERYFIKOWANO (katalog raportów poza zakresem FC). Sam fakt kodu potwierdzony: `k04b-stock.ts:94` fallback `${t('k04b-stock-epoka')} ${input.epoch}` przy kluczu „Era:” daje EN „Era: 3”. Commit 79b2f21 dotknął 26-operator-r5.md (5 linii), więc korekta została zrobiona, treści nie oceniano.
- 1c (fallbacki, podwójna etykieta): DO DECYZJI CZŁOWIEKA. Zarzut prawdziwy w kodzie: `k04b-stock.ts:94` i `:97` dają „Era: Era: 3”; `buildingAdapter.ts:91` + `:336` dają „Era: Era: 3”; `k05b-karty.ts:176` + `k01a-fundament.ts:726` dają „Era: era 4” (przy 4. epoce). Ścieżka jest nieosiągalna przy 3 epokach: `EPOCH_LABEL` (k01a-fundament.ts:721) ma klucze 1–3, a web ma `ERA_LABELS` = 3 (`gra/src/game/era-gate-ui.ts:24` @07d2fbd72). Sugerowana zmiana klucza fallbacku nie usuwa podwójnej etykiety: `k04b-stock.ts:97` dopisuje `t('k04b-stock-epoka')` ponownie, więc wynik to „Era: Era 3”. Te pliki są poza allowlistą (dispatch + dopisek 2026-12-30 pkt 1 tylko dla technologyAdapter.ts). Decyzja: osobny temat z rozszerzeniem allowlisty albo notka o znanym, nieosiągalnym defekcie.

Zarzut 2 (repin-ui3-manifest.json:6787, cytat :98 → :97): NAPRAW, zweryfikowane.
- `git show 9b019a7d8:gra/src/ui/empireOverlayHud.ts` linia 97 = `body += '<tr><td>' + esc(c.name) + … + c.borderRadius + ' hex</td></tr>';`, linia 96 = `for (const c of data.cities) {`, linia 98 = `}`.
- W manifeście: `grep -c "empireOverlayHud.ts:98"` = 0; `…empireOverlayHud.ts:97 (9b019a7d8)` obecne; JSON parsuje się.
- Cytaty `:98` w testach (linie 76–77) dotyczą portu (port `empireOverlayHud.ts:98` to wywołanie `t('hex-liczba', …)`), są poprawne.

## 4. Tabela kryteriów końca (K1)

Kryteria z dispatchu: R1–R6. Dopiski rund: decyzje techniczne (2026-12-25 pkt 1–2; 2026-12-30 pkt 1–3) zmierzone w wierszach 7–9.

| # | Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|---|
| R1 | Tabela PRZED/PO na 1, 2, 5, 22 z pin weba plik:linia | Tabela w sekcji 5, wartości PO z `fc5-r1.mjs` (translator na locales HEAD), PRZED z `git show 099b828:` (wartości kluczy i kod). Pin weba: 07d2fbd72. | spełnione |
| R2 | T1–T4 naprawione kluczami z odmianą, bez sklejania liczby poza kluczem; PL zgodne z webem poza odmianą i znakami | T2: `hex-liczba` (ui-shared.ftl EN/PL) w k05b-jednostki.ts:130–134 i empireOverlayHud.ts:98; sprawdzono `grep -n "\${n} hex\`"` w k05b-jednostki.ts = 0. T3: `cac-garrison-units-count` w cityAttackChoice.ts:183, stare klucze usunięte (`cac-garrison-count`, `cac-garrison-units` = 0 wystąpień w src). T1: `ttvw-epoka` = „Era:”, `ttvw-braz` = „Bronze Age”. T4: `ng-sum-easy` = „Łatwy” (web ui-params.json:88 @07d2fbd72: `"Łatwy"`), `spr-nie-udalo…` z PL znakami (web sciencePicker.ts:1452 bez znaków — rozbieżność dozwolona przez R2 „poprawa polskich znaków”, wpis w tools/i18n-web-divergence.json kind „diakrytyki”). Wyjątek T3 usunięty z i18n-nazwy-z-kodu.exceptions.json. | spełnione (z uwagą 2, 3) |
| R3 | Siedem tekstów EN oceniono osobno po złożeniu; „zostaje” albo wariant z powodem | Tabela w sekcji 6. | spełnione (ocena FC, sekcja 6) |
| R4 | Nazwa epoki spójna w EN: „Era: X” dla etykiety, „X Age” dla samodzielnej; lista miejsc | Guard `R4 guard` w teście (srcFiles src/ui: każda kompozycja `tx(epoka-key)} ${name}` wymieniona w SITES lub GUARD_EXCEPTIONS, każda EN kończy się „:”) przechodzi. Brak literału `'Era '` przed nazwą w src/ui. Nazwy: wszystkie miejsca „Era: Bronze/Stone/Iron”. | spełnione dla nazw; formy liczbowe niejednolite, patrz ustalenie 2 |
| R5 | Test czerwieni się po przywróceniu T1–T3 | Mutacje na kopiach (cofnięcie pliku z `cp`, bez `git checkout`), wynik `node --test tools/dom-harness/i18n-resztki-46.test.mjs`: BASE 28/28 pass; M-T1 (EN ttvw-epoka „Era”, ttvw-braz „Bronze”): 4 fail; M-T2a (k05b-jednostki `${n} hex`): 1 fail; M-T2b (empireOverlayHud `' hex'`): 1 fail; M-T3 (cityAttackChoice stary podział): 1 fail. Pliki przywrócone, `git status` czysty. | spełnione |
| R6a | Bramka frontendu: typecheck, check, harness:i18n, harness:i18n:mutate | `npm run typecheck` rc 0; `npm run typecheck:harness` rc 0; `npm run check` rc 0 (verify-repin-ui3-copies niezgodnych=0; verify-repin-r4-exclusions niezgodnych=0); `npm run harness:i18n` WYNIK: PASS (4531 kluczy, brak w en: 0, brak w pl: 0); `npm run harness:i18n:mutate` rc 0, 32 mutanty, wszystkie CZERWONY (oczekiwane), 0 zielonych. | spełnione |
| R6b | Testy node frontendu (cała lista z bramki frontend-v2-testy-node) | `find src tools -name '*.test.mjs'` bez check-frontend-ci-paths: 813 testów, pass 812, fail 0, skipped 1 (rc 0), 2 m 58 s real. Plik nowy: 28/28. | spełnione |
| R6c | Testy i18n (rust-port/i18n) — klucze się zmieniły | `cargo test --locked --all-targets` w rust-port/i18n, CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0: rc 0, 6 passed, 0 failed. | spełnione |
| R6d | Bramki szybkie frontendu: newgame-rust-path, frontend-ci-sciezki | `npm run harness:newgame-rust-path -- --pin-dir <edb8fb56 gra/src+gra/data>`: rc 0, przypadków 24, niespełnionych 0. `node --test tools/check-frontend-ci-paths.test.mjs`: pass 11, fail 0. | spełnione |
| R6e | Repin ui2c/3b/3c/3d bez nowych nieopisanych różnic | ui2c (web 86d510c66): różnic=557 po zmianach i 557 na bazie 099b828 (ten sam --web-dir, --src z bazy) — zero nowych różnic; ui3b (web 9b019a7d8): różnic=0, odstępstwa 39/39; ui3c (web 9b019a7d8): różnic=0, asercje 14/14; ui3d (web 9b019a7d8): różnic=0, asercje 40/40. | spełnione (ui2c: liczba identyczna, nie zbadano zbioru) |
| R6f | KOD-EN, git diff --check | `node tools/i18n/check-new-code-en.mjs --mode error … --push --check-merged-side`: rc 0, 0 błędów, 6 ostrzeżeń (nieblokujące, polskie słowa w nazwach testów i literałach nowego pliku testowego). `git diff --check 099b82819`: rc 0. | spełnione |
| R6g | Manifesty i wyjątki zaktualizowane z uzasadnieniem | pin-manifest.json: wpis empireOverlayHud.ts usunięty (przeniesiony do repin-ui3-manifest.json, zgodnie z dopiskiem 2026-12-25 pkt 1); i18n-web-divergence.json: wpisy hex-liczba, cac-garrison-units-count, ng-sum-easy, spr-nie-udalo-sie-odswiezyc z „reason”; wyjątek cac-garrison-units usunięty. JSON-y parsują się; check rc 0. | spełnione |
| R6h | Pełna bramka `node tools/bramki-przed-push.mjs --pelne --base 099b828` | NIE URUCHOMIONO (poza zakresem tematu). Baza 099b828 zawiera 415 zmienionych plików z innych tematów; pełna bramka uruchomiłaby cargo clippy, web_compare, gpu3d i inne długie gate’y niezwiązane z tym tematem. Zmierzono ręcznie komendy frontendu i i18n z planu bramki (R6a–R6f). | nie zmierzono (powód podany) |
| D-2025-12-25-1 | T2 w empireOverlayHud.ts:98: wariant A, ledger repin-ui3 | repin-ui3 manifest zawiera pozycję z odmianą (wiersz 6787); `verify-repin-ui3-copies` niezgodnych=0; ui3b/ui3c/ui3d 0 różnic. | spełnione |
| D-2025-12-25-2 | dae-na-stole-przyjmij-w (EN): PW zamiast PN; Evaluator ocenia | EN „on the table — Accept at the PW panel”; PL bez zmian (web diplomacy-audience-actions.ts:101 @07d2fbd72: „na stole — Przyjmij w PN”). Ocena FC w sekcji 6. | spełnione (ocena FC) |
| D-2026-12-30-1 | technologyAdapter.ts: allowlista rozszerzona; klucz tar-epoka-podtytul „Era:”, tar-epoka „Era” | `tar-epoka` = „Era”, `tar-epoka-podtytul` = „Era:” (EN), PL obu „Epoka”; technologyAdapter.ts:369 używa tar-epoka-podtytul; test SITES/linie 189–196 zielone. | spełnione |
| D-2026-12-30-2 | k05b-karty.ts:176 `.toLowerCase()` zostaje; k05b-karty-epoka EN „Era:” | Kod bez zmian w k05b-karty.ts (poza allowlistą, brak diffu); EN k05b-karty-epoka = „Era:”; test R4 CSS uppercase (k02-styles.ts:801) zielony. | spełnione |
| D-2026-12-30-3 | bar-epoka EN = „Era:” | `bar-epoka` = „Era:” w ui-cards2.ftl. | spełnione |
| GOAL | Gracz EN i PL widzi poprawne, naturalne zdanie po złożeniu | Składanie na próbkach w sekcji 5; ocena każdego tekstu w sekcji 6. | spełnione z uwagami 2–4 |

## 5. R1: PRZED / PO (próbki 1, 2, 5, 22; EN i PL)

PRZED z bazy 099b828 (wartości kluczy i kodu); PO z translatora na HEAD.

| Miejsce (plik:linia) | PRZED EN | PO EN | PRZED PL | PO PL | Pin weba (07d2fbd72) |
|---|---|---|---|---|---|
| T1 techTreeView.ts:615 (etykieta) | „Era Bronze” | „Era: Bronze” | „Epoka Brązu” | „Epoka Brązu” (bez zmiany) | techTreeView.ts:599 „Epoka Brązu” |
| T1 techTreeView.ts:157 (samodz.) | „ends Bronze” | „ends Bronze Age” (ttvw-braz) | „Brąz” | „Brąz” | n/d |
| T1 tar-epoka-podtytul (technologyAdapter.ts:369) | „Era Bronze” | „Era: Bronze” | „Epoka Brąz” | „Epoka Brąz” | n/d |
| T2 hex, n=1 (k05b-jednostki.ts:130–134; empireOverlayHud.ts:98) | „1 hex” | „1 hex” | „1 hex” | „1 heks” | empireOverlayHud.ts:97 `' hex'` |
| T2 hex, n=2 | „2 hex” | „2 hexes” | „2 hex” | „2 heksy” | j.w. |
| T2 hex, n=5 | „5 hex” | „5 hexes” | „5 hex” | „5 heksów” | j.w. |
| T2 hex, n=22 | „22 hex” | „22 hexes” | „22 hex” | „22 heksy” | j.w. |
| T3 garnizon, n=1 (cityAttackChoice.ts:183) | „Garrison: 1 unit(s)” | „Garrison: 1 unit” | „Garnizon: 1 oddz.” | „Garnizon: 1 oddz.” | cityAttackChoice.ts:180 `'Garnizon: ' + n + ' oddz.'` |
| T3 garnizon, n=2 | „Garrison: 2 unit(s)” | „Garrison: 2 units” | „Garnizon: 2 oddz.” | „Garnizon: 2 oddz.” | j.w. |
| T3 garnizon, n=5 | „Garrison: 5 unit(s)” | „Garrison: 5 units” | „Garnizon: 5 oddz.” | „Garnizon: 5 oddz.” | j.w. |
| T3 garnizon, n=22 | „Garrison: 22 unit(s)” | „Garrison: 22 units” | „Garnizon: 22 oddz.” | „Garnizon: 22 oddz.” | j.w. |
| T4 ng-sum-easy | „Easy” | „Easy” | „Latwy” | „Łatwy” | ui-params.json:88 „Łatwy” |
| T4 spr-nie-udalo-sie-odswiezyc | „Could not refresh the tree. Close it and open it again.” | bez zmiany | „Nie udalo sie odswiezyc drzewka. Zamknij i otworz ponownie.” | „Nie udało się odświeżyć drzewka. Zamknij i otwórz ponownie.” | sciencePicker.ts:1452 (bez znaków) |
| T5 tdne-awans-do-epoki + Bronze | „Advance to era: Bronze” | bez zmiany | „Awans do epoki Brąz” | bez zmiany | n/d |
| T5 tdne-kamien-milowy-awans-do + Bronze | „Milestone — advance to era: Bronze” | bez zmiany | „Kamień milowy — awans do epoki Brąz” | bez zmiany | n/d |
| T5 shhd-awans-do-epoki + Bronze + zablokowany | „Advance to era: Bronze — locked” | bez zmiany | „Awans do epoki Brąz — zablokowany” | bez zmiany | n/d |
| T5 shhd-technologie-epoki + Stone + wszystkie | „Technologies of the era: Stone: all discovered” | „Technologies of the era, Stone: all discovered” | „Technologie epoki Kamień: wszystkie odkryte” | bez zmiany | n/d |
| T5 shhd-technologie-epoki + Stone + brakuje | „Technologies of the era: Stone: missing” | „Technologies of the era, Stone: missing” | „Technologie epoki Kamień: brakuje” | bez zmiany | n/d |
| T5 dae-na-stole-przyjmij-w | „on the table — use Accept at the PW panel” | „on the table — Accept at the PW panel” | „na stole — Przyjmij w PN” | bez zmiany | diplomacy-audience-actions.ts:101 |
| T5 smpl-milicja-przy-szturmie + 3 | „Militia if stormed: 3” | bez zmiany | „Milicja przy szturmie: 3” | bez zmiany | n/d |
| T5 bpan-breach-hint | „Storming through the breach ignores the wall bonus.” | bez zmiany | „Szturm przez wyłom omija bonus muru.” | bez zmiany | n/d |

Uwaga do tabeli: PRZED dla T5 shhd-technologie-epoki i dae-na-stole pochodzi z wartości bazowych w locales (base 099b828); pozostałe T5 nie zmieniły się w locales względem bazy.

## 6. R3: ocena siedmiu tekstów EN (FC, na złożonym wyniku)

1. tdne-awans-do-epoki („Advance to era: Bronze”): zostaje. Zgodne z kluczem kamień milowy i z shhd-awans-do-epoki.
2. tdne-kamien-milowy-awans-do („Milestone — advance to era: Bronze”): zostaje.
3. shhd-awans-do-epoki („Advance to era: Bronze — locked”): zostaje. Termin „locked” z shhd-zablokowany, spójny w panelu.
4. shhd-technologie-epoki („Technologies of the era, Stone: all discovered”): zmiana dwukropka na przecinek usuwa podwójny dwukropek przy składaniu z „Stone:” i „: all discovered”. Akceptowalne; kompozycja przecinek plus dwukropek jest nieco nietypowa, ale czytelna. Zostaje z powodem.
5. dae-na-stole-przyjmij-w („on the table — Accept at the PW panel”): zostaje wariant z dopisku 2026-12-25 pkt 2. Usunięcie „use” daje etykietę stanu, zgodną z PL („na stole — Przyjmij w PN”, bez „użyj”). Nota: EN używa PW (wyjaśnione w dabe-exchange-tooltip), PL nadal PN (web parity), a dae-ta-umowa-juz-lezy EN dalej mówi „use Accept at the PW panel”. Różnica fraz między dwoma kluczami jest dopuszczalna; PN/PW to świadoma decyzja z dopisku.
6. smpl-milicja-przy-szturmie („Militia if stormed: 3”): zostaje (bez zmiany).
7. bpan-breach-hint („Storming through the breach ignores the wall bonus.”): zostaje (bez zmiany).

## 7. Ustalenia

1. DO DECYZJI CZŁOWIEKA (allowlista): w locales/en zmieniono klucze epoki spoza T1–T5 i spoza dopisków: `iar-epoka` (ui-cards2.ftl), `war-epoka` (ui-cards2.ftl), `tdne-epoka` (ui-panels2.ftl), `k04b-stock-epoka` (ui-city.ftl). Wymagane przez R4 i guard testu (kod składa te klucze z nazwą epoki), ale allowlista dispatchu mówi „locales/{pl,en}/*.ftl (tylko klucze T1–T5 i nowe klucze z odmianą)”. Dopiski pokrywają tylko bar-epoka, k05b-karty-epoka i tar-epoka-podtytul. Dwie drogi: (a) właściciel akceptuje rozszerzenie allowlisty o te cztery klucze (zalecane, bo bez nich R4 nie jest spełnione); (b) cofnięcie, co łamie guard R4. Integracja wymaga tej decyzji.
2. NOTA (forma liczbowa, nie nazwa): EN etykiety z numerem epoki są niejednolite. „Era: 3” dają bar-epoka (buildingAdapter.ts:336, nieosiągalny fallback przy 3 epokach), k04b-stock-epoka (k04b-stock.ts:94, fallback nieosiągalny) i k05b-karty-epoka (fallback). „Era 3” dają k01a-fundament-epoka (k01a-fundament.ts:726, fallback), k06b-kolejki-epoka (k06b-kolejki.ts:419, fallback) i k07a-fundament-epoka (k07a-fundament.ts:254, bez fallbacku: `<div class="era-b">${t('k07a-fundament-epoka')} ${epoch}</div>`). Ostatni jest widoczny w grze dla każdej epoki. R4 w sformułowaniu dotyczy nazw, więc jest spełnione literalnie; test R4 zapisuje „Era 3” jako oczekiwane. Decyzja właściciela (osobny temat albo akceptacja). Nie blokuje integracji przy uzgodnieniu z pkt 1.
3. DO DECYZJI CZŁOWIEKA (zarzut 1c): podwójna etykieta w fallbackach k04b-stock / buildingAdapter / k05b-karty / k01a-fundament — realna w kodzie, nieosiągalna przy 3 epokach; poza allowlistą. Notka albo osobny temat.
4. NOTA (T4): poprawka polskich znaków odbiega od weba (sciencePicker.ts:1452 bez znaków), co R2 dopuszcza i co zapisano w i18n-web-divergence.json (kind „diakrytyki”). Nie wymaga działania.
5. NOTA (testy): nowy plik testowy ma 6 ostrzeżeń KOD-EN (nieblokujące). Nie wymaga działania.

## 8. Co zrobiono i czego nie

- Zrobiono: sekcje 3–7; mutacje na kopiach plików (przywrócono; git status czysty); bramki i testy z tabeli K1; repin ui2c/3b/3c/3d z pinowanymi drzewami web z `git archive` (9b019a7d8, 86d510c66, edb8fb56) w katalogu scratchpad.
- Nie zrobiono: pełna `bramki-przed-push.mjs --pelne` (poza zakresem tematu, sekcja K1 R6h); czytanie katalogu raportów (poza zakresem FC; zarzut 1b nieweryfikowany); commit, push, PR, merge.
- Sprzątanie: worktree FC `fc-5-…-r5` usunięty; katalog CARGO_TARGET_DIR tymczasowy usunięty; katalogi pinów web i logów pomocniczych w scratchpad usunięte.
