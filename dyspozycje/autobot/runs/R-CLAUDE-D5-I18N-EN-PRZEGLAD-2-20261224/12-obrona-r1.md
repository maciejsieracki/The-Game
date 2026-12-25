# 12-obrona-r1 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
ZMIANY/COMMIT: gałąź claude-wip/d5-en-przeglad-2, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-en-przeglad-2, baza 6f92fc5fc (raport Operatora r1). SHA końcowego commita: pole `commit` wyniku (commit obejmuje poprawki zarzutów 1–10, tsv z oceną każdego klucza i ten raport). Allowlista: locales/en/** (poprawki sensu i terminów), locales/pl/ui-empire.ftl (klucz licznika budynków; PL „handel” bez zmian), src/ui/empireDetailPanel.ts (1 linia, klucz Fluent zamiast literałów PL), src/ui/i18nValues.ts i tools/i18n/kod-en-dopuszczenia.tsv (cofnięte do bazy), src/rendering/visibleMapSvg.ts i jego test (P3, aria-label przez t() w main.ts), testy i manifesty z oczekiwanymi tekstami (i18n-plural*.test.mjs, plural-variants.test.mjs, visibleMapSvg.test.mjs, i18n-web-divergence.json, i18n-nazwy-z-kodu.exceptions.json, i18n-visible-text.allow.json), tsv i raport w runs/<ID>/. Cofnięte do bazy 772bb221: tools/repin-r4-exclusions.json, tools/repin-ui3-manifest.json, tools/verify-repin-r4-exclusions.test.mjs (sha/bytes portu i ledger wracają do wartości bazy, bo po zmianie PL overlay odwraca się do tekstu weba). Rust, workflow, gra/, WERSJE.md — bez zmian.
TESTY: patrz sekcja „Bramki” niżej (wszystkie zielone; cargo +1.100.1 test --locked: 6/6 RC 0).
BLOKADY: brak blokad technicznych. Wymagane decyzje właściciela (nie blokują tej rundy): (a) PL „+N handel” (zarzut 4), (b) pięć kluczy data.ftl z notatkami procesowymi (sekcja „Decyzje”), (c) defekty PL poza zakresem P3 (sekcja „Decyzje”). CI po pushu: NIE WYKONANO (P7).
RUNDY: 1/5 (obrona r1). Ostatni werdykt: FAIL (Operator r1) i FAIL (Evaluator r1). Po tej obronie zarzuty 1–10 mają odpowiedź z dowodem.
NASTĘPNY KROK: Evaluator r2 (ten sam ID i gałąź, bez zmian zakresu) → Final Control → integracja orkiestratora. Przed integracją decyzje właściciela z sekcji „Decyzje”.
DEPLOY/PUSH: NIE WYKONANO

## 1. Odpowiedzi na zarzuty Evaluatora (1–10)

**1. PRZYJMUJĘ — P1 (tsv z oceną dla każdego klucza).** Naprawione: `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224/20-przeglad-r1.tsv` ma 5060 wierszy (jeden na klucz): 4698 kluczy locales/pl (klucze EN odpowiadają im parami) i 362 klucze locales/en/data.ftl. Kolumny: plik, klucz, ocena, EN_przed, EN_po, uwaga (EN_przed/EN_po tylko dla kluczy zmienionych względem bazy 772bb221; „-” dla pozostałych). Liczby na plik (wiersze = klucze):
battle-end 27, battle-panels 21, city-attack 9, common 69, menu 3, newgame 186, session 106, ui-b4 50, ui-cards 168, ui-cards2 315, ui-city 654, ui-city2 564, ui-city3 576, ui-city-panel 28, ui-diplomacy 462, ui-empire 524, ui-errors 22, ui-hud 168, ui-misc3 88, ui-notices 73, ui-panels 242, ui-panels2 233, ui-panels3 66, ui-shared 3, ui-values 41, data.ftl 362 — razem 5060.
Każdy klucz został przeczytany w parze PL–EN (wszystkie pliki, także długie wiersze wyświetlone w całości). Wiersz „dobrze” bez uwagi oznacza, że przeczytany klucz nie wymagał zmiany. Wyjątki (ocena inna niż „dobrze” albo uwaga) są w tsv: sztywne 36, zły termin 18, błąd sensu 4, błąd odmiany 4, skrót PL w EN 2, błąd terminu 2 (wiersze Operatora), DO DECYZJI CZŁOWIEKA 6, „OTWARTE (PL, poza P3)” 1. Ograniczenie, które zgłaszam wprost: to jest jeden przegląd przez Obronę; Evaluator r2 powinien wylosować 100 kluczy „dobrze” i sprawdzić je sam (reguła z dispatchu).

**2. PRZYJMUJĘ — odstępstwo od weba w „budynki”; ui3c czerwone nie jest już wynikiem.** Zamiast literałów PL w kodzie (zarzut 7) licznik budynków jest kluczem Fluent `edpl-budynki-licznik` z selektorem liczby `{ $countNum -> [one] budynek [few] budynki [many] budynków *[other] budynków }` (wzór `ng-city-limit-opt`), wywoływanym jako `i18nT('edpl-budynki-licznik', { count: String(utrzB), countNum: utrzB })` (src/ui/empireDetailPanel.ts:1191). Odstępstwo od weba jest zadeklarowane w `tools/i18n-web-divergence.json` (wpis kind „plural”, webValue „{ $count } budynki”, changedWords [„budynki”], uzasadnienie). Dowód: `harness:repin-ui3c` RC 0, 696 przypadków, różnic 0. Uwaga uczciwa: ui3c porównuje port przez nakładkę `pinnedBytes` (tools/dom-harness/run-repin-ui3c.mjs:39,99,105), więc to odstępstwo nie jest mierzone przez ui3c, lecz przez zadeklarowany wpis w divergence (pilnują go testy i18n-plural-odmiana: 56 kluczy, i18n-plural: 53 wpisy, K4 w i18n-ticket-number). Nie dodawałem bazy odstępstw do harnessu ui3c, bo nie była potrzebna przy tej drodze.

**3. PRZYJMUJĘ — termin PN → SP.** Zmienione: locales/en/ui-hud.ftl:31 `hd-duza-liczba-stock-pkt` („{ $stock } SP”), locales/en/ui-hud.ftl:32 `hd-brutto-rate-netto-rate2` („SP/turn”), locales/en/ui-city2.ftl:431 `k07a-fundament-pkt-nauki-ture` („SP/turn”), locales/en/ui-shared.ftl:8 `nk-cost-suffix` („{""} SP”). Sprawdzenie PL: „pkt Nauki” występuje w trzech miejscach (ui-shared.ftl:8, ui-city2.ftl:445, ui-hud.ftl:31–32) i oznacza PN = Punkty Nauki; odpowiednik EN to SP (jak w edpl-pn i shhd-pn-t). PL nie zmieniany (P4). Grep po EN: „Science pts” = 0, „science pts” = 0.

**4. PRZYJMUJĘ — wariant „zapisane odstępstwo z uzasadnieniem”.** PL `edpl-handel-handel` zostaje `+{ $handel } handel` (zgodne z pinem web 07d2fbd72, empireDetailPanel.ts:1152). EN: „+{ $handel } from trade” (zmienione w rundzie Operatora). Powód: wpis w divergence wymaga numeru zgłoszenia (tools/i18n-ticket-number.test.mjs:143, K4 — tylko kind „nazwa-z-kodu”/„plural” są inne), więc zmiana na „z handlu” bez zmiany reguły testu jest niedopuszczalna; wybór formy („z handlu” czy inna) jest decyzją właściciela (sekcja „Decyzje”, pkt 1). Usunąłem z divergence wpis, który wprowadziłem w trakcie tej obrony (test K4 czerwony).

**5. PRZYJMUJĘ — niezgłoszona reklasyfikacja w ledgerze.** Cofnięte do bazy: tools/repin-r4-exclusions.json (onlyPortCount 181, klasy bez zmian), tools/repin-ui3-manifest.json (sha d116fe2c…/278554), tools/verify-repin-r4-exclusions.test.mjs (wyłączeń 2296). Osiem wpisów komentarzy/importów/nawiasów przeniesionych przez Operatora do „tekst_i18n” wraca do klas z bazy (ich treść się nie zmieniła; zmiana była wynikiem przesunięcia dopasowania linii, nie zmianą tekstu). Dowód: `verify-repin-r4-exclusions`: plików=33, wyłączeń=2296, niezgodnych=0; `verify-repin-ui3-copies`: niezgodnych=0.

**6. PRZYJMUJĘ — cac-garrison-units.** Nie rozszerzałem allowlisty ani kodu: EN `cac-garrison-units = {""} unit(s)` (locales/en/ui-notices.ftl:15), PL bez zmian („{""} oddz.”). Wzór jak `ng-epoch-civ-count = { $count } civ(s)`. Test K2 (nazwy z kodu) łapie nawias jako „call”, dlatego dopisano wyjątek z uzasadnieniem do tools/i18n-nazwy-z-kodu.exceptions.json („en:cac-garrison-units”), tak jak istniejący wyjątek „turn(s)”. Efekt: „Garrison: 1 unit(s)” zamiast „1 units”. Kod cityAttackChoice.ts:183 bez zmian (ta sama konkatenacja co w bazie).

**7. PRZYJMUJĘ — literały PL w kodzie.** Usunięte: (a) src/ui/empireDetailPanel.ts:1191 nie zawiera już liter „budynek/budynki/budynków” (wywołanie klucza Fluent, patrz pkt 2); (b) src/ui/i18nValues.ts — wpisy `'budynek'/'budynki'/'budynków'` cofnięte do bazy; (c) locales/pl/ui-values.ftl i locales/en/ui-values.ftl — klucze val-building-* cofnięte do bazy; (d) tools/i18n/kod-en-dopuszczenia.tsv — dwa wyjątki dla kodu cofnięte do bazy; (e) tools/i18n-visible-text.allow.json — trzy wpisy cofnięte do bazy. Dowód: `grep -n "budynk" src-tauri/frontend-v2/src/ui/empireDetailPanel.ts` — brak literałów w wywołaniu licznika; `check-new-code-en --mode error --base 772bb221`: 0 trafień.

**8. PRZYJMUJĘ — brakujące listy.** Lista najgorszych tekstów „sztywne, ale poprawne” (21 pozycji, grupy liczone jako jedna, obejmuje 31 kluczy) — sekcja 4 niżej. Słowniczek 55 pojęć (więcej niż 40) — sekcja 3 niżej.

**9. PRZYJMUJĘ — visibleMapSvg.ts ariaLabel.** Opcja usunięta: src/rendering/visibleMapSvg.ts nie ustawia już aria-label (komentarz przy createElementNS wyjaśnia, że ustawia go caller), typ VisibleMapSvgMeta bez pola ariaLabel. main.ts:552 ustawia etykietę przez `t('session-map-aria', …)` jak dotąd. Test visibleMapSvg.test.mjs: asercja „renderer nie dodaje aria-label” oraz asercja w teście „main.ts delegates…”, że main.ts zawiera `t('session-map-aria'`. Dowód: node --test visibleMapSvg.test.mjs — pass.

**10. PRZYJMUJĘ — cargo +1.100.1.** Toolchain 1.100.1 jest zainstalowany (`rustup toolchain list`). Wynik: `cargo +1.100.1 test --locked` w rust-port/i18n z CARGO_TARGET_DIR prywatnym: tests/i18n.rs 6 passed, 0 failed, RC 0. Pole TESTY Operatora było błędne; prywatny katalog .target usunięty po bramce.

## 2. Poprawki EN (P2) — wykaz

Błędy sensu i złe terminy (naprawione w tej rundzie, plik:klucz):
- locales/en/ui-misc3.ftl `ebe-badana`: „Researched” → „Researching” (PL „Badana” = technologia w trakcie badań, player.badana, empireBalance.ts:90; „Researched” czyta się jako „już zbadane”).
- locales/en/ui-cards.ftl `ttvw-wymaga-wczesniejszych-badan-ep`: „requires more research of the age” → „requires further research in this age” (błąd gramatyczny).
- locales/en/ui-cards.ftl `spr-epoka`: „AGE” → „ERA” (ten sam ekran używa „Era” w spr-epoka-2).
- locales/en/ui-panels2.ftl `bmhd-epoka`: „age” → „era”; `tdne-awans-do-epoki`, `shhd-awans-do-epoki`: „Advance to the next era”; `tdne-kamien-milowy-awans-do`: „Milestone — advance to the next era”; `shhd-technologie-epoki`: „Technologies of this era”; `shhd-brak-wymogu-cudu-w`: „…in this era”; `shhd-cud-epoki`: „Wonder of the era:”.
- locales/en/ui-panels2.ftl `bmhd-surowce-tartak-kamieniolom-kop`: „lumber mill” → „sawmill” (Tartak = Sawmill).
- locales/en/ui-empire.ftl `edpl-wzrost-tam-srednia-z`: „(there an average of…)” → „(an average of…)” (gramatyka).
- Termin PN → SP: pkt 3 zarzutu 3 powyżej; `ng-epoch-civ-count` i `cac-garrison-units` (błędy odmiany, pkt 6).

Poprawki Operatora (zachowane): bpan-storm-points/breach-hint, smpl-szturm, smpl-milicja-przy-szturmie (Assault → Storm), ttvw-*/spr-pn/edpl-pn-2/… (PN → SP), spr-epoka-2/ttvw-epoka/hd-epoka/tdne-epoka (Age → Era), pow-col-work (Work → Labour), edpl-bank-nauki-imperium (science bank), hctp-zywnosc… (Lumber mill → Sawmill, teraz także w ui-panels2), k06b-garnizon-* (liczba/„units in the city”), k06b-garnizon-klik-ppm-przypisuje-pracownika (sens), ng-epoch-civ-count (civ(s)).

Nie przepisywałem „sztywnych, ale poprawnych” (P2).

## 3. Słowniczek (P5) — pojęcia gry

Wybór EN według częstości w locales/en (liczby = trafienia słowa w plikach EN po zmianach, grep bez rozróżnienia wielkości liter; pole „odrzucone” z liczbą zmian w tej rundzie).

| PL | EN (wybrany) | trafienia | odrzucone (zmiany) |
|---|---|---|---|
| Praca | Labour | 150 | Work (1: pow-col-work) |
| Porządek | Order | 64 | — |
| Skarbiec | Treasury | 135 | — |
| Zamożność | Wealth | 181 | — |
| Relacja | Relations | 33 | — |
| Cud | Wonder | 9 | — |
| Tura | turn | 303 | — |
| Heks | hex | 72 | — |
| Kafel | tile | 89 | — |
| Mur | wall | 23 | — |
| Oblężenie | siege (OBLEGAJ → BESIEGE) | 31 | — |
| Szturm | Storm | 26 | Assault (4 → 0) |
| Pieniądz | Money | 74 | — |
| PN (Punkty Nauki) | SP | 22 | PN (11 wystąpień, 8 kluczy), „Science pts” (3) |
| PW (punkty wymiany) | PW | — (dabe-exchange-tooltip definiuje) | — |
| Nauka (zasób) | Science | 119 | Research (7) |
| Badania | Research | 57 | — |
| Epoka | Era | 92 | Age (12 → 13 po zmianach: wpisy „Stone/Bronze/Iron Age” zostają jako nazwy epok) |
| Miasto-państwo | city-state | 14 | — |
| Cywilizacja | civilisation | 79 | — |
| Wiara | faith | 20 | — |
| Religia | Religion | 83 | — |
| Kultura | Culture | 97 | — |
| Szczęście / Zadowolenie | Happiness | 75 | contentment (3; zostaje w zdaniach o zadowolonych) |
| Armia | Army | 80 | — |
| Garnizon | Garrison | 43 | — |
| Spichlerz | Granary | 37 | — |
| Tartak | Sawmill | 4 | Lumber mill (1 → 0) |
| Kamieniołom | Quarry | 5 | — |
| Targowisko | Market | 21 | — |
| Mennica | Mint | 27 | — |
| Waluta | Currency | 21 | — |
| Świątynia | Temple | 14 | — |
| Akwedukt | Aqueduct | 7 | — |
| Koszary | Barracks | 6 | — |
| Handel | Trade | 142 | — |
| Traktat | Treaty | 34 | — |
| Sojusz | Alliance | 21 | — |
| Wasal | Vassal | 6 | — |
| Rozejm | Truce | 3 | — |
| Wiarygodność | Credibility | 4 | — |
| Zaufanie | Trust | 18 | — |
| Respekt | Respect | 15 | — |
| Dyplomacja | Diplomacy | 34 | — |
| Audiencja | Audience | 13 | — |
| Rekruci | Recruits | 32 | — |
| Manpower | Manpower | 18 | — |
| Wyżywienie | Food supply | 37 | — |
| Racje | Rations | 24 | — |
| Pula | pool | 176 | — |
| Moc | Power | 58 | — |

Uwagi: „Work” (7) to czasownik „work” w zdaniach, nie pojęcie Praca. Kolejność i grafia (EN-GB: civilisation, Labour) zgodne z operatorem.

## 4. Najgorsze teksty „sztywne, ale poprawne” (nie przepisywane, P2)

Lista ma 21 pozycji (grupy liczone jako jedna); obejmuje 31 z 37 kluczy oznaczonych „sztywne, ale poprawne” w tsv. Pominięte jako najmniej istotne (6 kluczy): tile-yield-none („0 — useless”), start-notice (długie zdanie, poprawne), kcs-mln („m”), data-setting-game_speed-desc-szybka, edpl-5-budynek („5% building”), k05b-karty-l-displaylevel-epoka-miasta.

1. eohd-do-progu — „To threshold”
2. edts-armia-poza-wlasnym-terytorium — „Food pt/turn”
3. sldg-world-ziemia — „Earth” (typ świata, może czytać się jako planeta)
4. dae-klamra — „clamp:”
5. dae-zerwanie — „break:” przed kwotą kary
6. uicd-wymaga-technologii-z-danych — „requires technology from data” (tekst deweloperski)
7. uic-super — „Super” bez rzeczownika
8. smpl-milicja-odnawia-sie-za — „Militia replenishes: in”
9. gpm-autosave-aria — „Autosave every how many turns”
10. bmhd-za-malo-pracy-potrzeba — skrót „L” (Labour) nieobjaśniony
11. dnml-reparacje-preset-v1-1 — „preset v1.1” (nazwa z kodu)
12. dae-bez-ataku-w-tej — „karencja N1” (oznaczenie wewnętrzne)
13. dtbt-brak-technologii-silnik — „ENGINE” (nazwa z kodu w tekście gracza)
14. grupa „City state” w znaczeniu stanu miasta (6 kluczy): k04c-kultura-kultura-stan-miasta, k04c-kultura-religia-stan-miasta, k04c-zamoznosc-stan-miasta, k04d-kultura-stan-miasta-silnik, k08d-wealth-stan-miasta, k08e-karty-b-stan-miasta-silnik
15. grupa skrótu „/t” zamiast „/turn” (6 kluczy): kcs-gainslots-obywatela-t-gainpeop, k08e-magazyn-gainslots-obywatela-t-gainpeop, k04c-wyzywienie-racje-t-wyzywienie-bilansdispl, k04d-zycie-racje-t-wyzywienie-bilansdispl, k08e-karty-a-racje-t-wyzywienie-bilansdispl, k08e-magazyn-racje-t-wyzywienie-bilansdispl
16. k04c-wyzywienie-spichlerz-wzrost-limit-ludnosc — „full II” bez wyjaśnienia
17. k05b-jednostki-statystyki-silnik — „Statistics (engine)”
18. k07b-p1-gdy-silnik-dostarczy — „when the engine provides”
19. k07b-p1-pelna-okolica-widoczna-na — „(rendered by MAP)”
20. k08d-religia-brak-danych-silnika-hak — „No engine data.”
21. k08e-magazyn-suwak-wyzywienie-po-wpieciu — „after wiring the engine”

## 5. Decyzje dla właściciela (nie blokują obrony)

1. PL `edpl-handel-handel` („+N handel”): zostaje zgodne z webem; „+2 handel” jest gramatycznie błędne. Wybór: zmiana PL (np. „z handlu”) wymaga zmiany reguły testu K4 albo decyzji o nowym rodzaju odstępstwa.
2. data.ftl — pięć kluczy notatek procesowych w tekście gry: `data-matrix-reason-decision-wyjatek-dip-nastawienie`, `…-decision-wyjatek-dip-agresja`, `…-unwired-wyjatek-dip-nastawienie`, `…pole_wymaga_decyzji…`, `…wylaczone_dla_egiptu…` („Round 2”, „packets A/B/C”, „owner decision 1B”, „before wiring”). Czy pokazywać je graczowi, czy ukryć (poza zakresem tego tematu).
3. Defekty PL poza zakresem P3 (P4 nie pozwala zmieniać PL poza P3; zgłaszam do właściciela): ng-city-limit-hint zawiera angielski fragment („/ EN: base limit…”); brak diakrytyki w ng-epoch-* (Brazu, zelazo, potezne, narzedzia), ng-sum-* (Trudnosc, Predkosc, Zwyciestwo…), k04b-queue-za-malo-zlota, k07b-p1-zaplac-zlotem; „1 tury” (spr-1-tury, edpl-1-tury, shhd-1-tury); encje HTML w wartościach PL (spr-podglad, spr-x2713-zbadana, spr-x1f512-zablokowana, spr-epoka-br-x0105-zu, spr-wybierz-technologi-x0119-…); spr-nie-udalo-sie-odswiezyc (bez polskich znaków).

## 6. Bramki (wynik tej obrony)

- `npm run typecheck` (frontend-v2): RC 0.
- `npm run test:i18n`: 7/7 pass, RC 0.
- `npm run check`: RC 0 (verify-pin, verify-repin ui2/ui3/r4 — r4: plików 33, wyłączeń 2296, niezgodnych 0; ui3 copies niezgodnych 0; verify-port-completeness bez wpisu 0).
- `node --test` wszystkich 80 plików *.test.mjs (src, tools): 735 testów, pass 734, skipped 1 (istniejące pominięcie), fail 0, RC 0.
- `npm run harness:i18n`: WYNIK PASS.
- `npm run harness:i18n:mutate`: RC 0; M31 i M32 czerwone (oczekiwane).
- `npm run harness:newgame`: RC 0; oczekiwane 139, known_bug 6, nieoczekiwane 0, nieaktualne 0.
- `harness:repin-ui2c`: RC 0 (752 wektory, różnic 0).
- `harness:repin-ui3b`: RC 0 (scen 173, kroków 1049, zrzutów 22; baza 39/39, nieoczekiwanych 0, nieaktualnych 0; asercje pokrycia 55/55).
- `harness:repin-ui3c`: RC 0 (przypadków 696, PIX różnych 0, różnic 0, asercji 14/14).
- `harness:repin-ui3d`: RC 0 (kroków 282, różnic 0).
- `cargo +1.100.1 test --locked` (rust-port/i18n): 6 passed, RC 0.
- `tools/i18n/check-new-code-en.mjs --mode error --base 772bb221`: 0 trafień, RC 0.
- `git diff --check`: bez uwag.
- Bramki nie objęte (P7): CI po pushu — NIE WYKONANO.
- Worktree: katalog .target (cargo) usunięty po bramce.

## 7. Uwagi procesowe

- Trailer commita: system wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: …`; dispatch prosił o `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano wersję systemową (ta sama różnica została zgłoszona w raporcie Operatora).
- 11-evaluator-r1.md (raport Evaluatora) był nieśledzony w worktree; dołączony do commita jako zapis rundy.
- Nie usuwano worktree tematu. Brak push, merge, PR, zmian w gra/ i w Rust.

RUNDY: 1/5 (obrona r1)
NASTĘPNY KROK: Evaluator r2 → Final Control; decyzje właściciela z sekcji 5 przed integracją.
DEPLOY/PUSH: NIE WYKONANO
