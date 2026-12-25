# 20-obrona-r3 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
BAZA: 516c1428a53abd6a2b7a1bffc8772820a2f0274b (ocena Evaluatora r3: 19-evaluator-r3.md, werdykt FAIL, ustalenia 1–8)
GAŁĄŹ / WORKTREE: claude-wip/d5-en-przeglad-2, /tmp/claude-0/s/978716030049/scratchpad/wt-en-przeglad-2 (nie usuwany)
PIN WEBU DO SENSU: 07d2fbd72 (P2); 9b019a7d8 tylko dla repin

ZMIANY/COMMIT:
- Commit tej rundy: SHA w polu `commit` wyniku (commit nie może zawierać własnego SHA). Pliki dodane świadomie (git add konkretnych plików, bez -A):
  - locales/en/ui-city2.ftl (k05a-fundament-koszt-badania, k05b-karty-koszt-badania) — ustalenie 1
  - locales/en/data.ftl (data-setting-game_speed-desc-standardowa, data-setting-game_speed-desc-dluga) — ustalenie 1
  - locales/en/ui-city3.ftl (k08e-magazyn-koszt-wyzywienia-przy-poziomie) — ustalenie 2
  - src-tauri/frontend-v2/tools/i18n-nazwy-z-kodu.exceptions.json (wpis en:cac-garrison-units, uzasadnienie „(s)”) — ustalenie 5
  - src-tauri/frontend-v2/tools/i18n-plural-odmiana.test.mjs (nazwa testu K3: 56 → 57) — ustalenie 7
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224/20-przeglad-r1.tsv (9 wierszy; patrz §4)
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224/20-obrona-r3.md (ten raport)
- Nie dodane (pozostałości poprzednich rund, untracked, poza tym commitem): 13-final-control-r1.md, 15-evaluator-r2.md, 17-final-control-r2.md, 19-evaluator-r3.md.
- Zmiany w kodzie Rust, workflow, gra/, WERSJE.md, .github: 0. locales/pl: 0 (poza allowlistą tej rundy, patrz zarzut 8).
- Trailery commita: wg bieżących zasad atrybucji sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`). Dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`; wybrano wersję z aktualnych zasad sesji (jak w 18-operator-r3). Różni się tylko nazwą współautora.

TESTY (worktree, wynik własny Obrony r3, wszystkie na stanie po zmianach):
- `npm run test:i18n` (frontend-v2): RC 0, 7/7.
- `node --test` po wszystkich 80 plikach *.test.mjs w src/ i tools/: 735 testów, 734 pass, 0 fail, 1 skipped (RC 0).
- Testy parzystości i odmiany (tools/i18n-parity.test.mjs, tools/i18n-plural-odmiana.test.mjs) są w pełnym `node --test` powyżej. Zaliczone po cofnięciu eksperymentalnego selektora (§1, zarzut 5); przed cofnięciem parity dawał `K2 ng-epoch-civ-count: selektorów pl 0, en 1`.
- `npm run check`: RC 0 (verify-port-completeness, verify-pin-copies, verify-repin-*).
- `npm run harness:i18n`: RC 0. `npm run harness:i18n:mutate`: RC 0. `npm run harness:newgame`: RC 0.
- Repin z web-archiwum (`git archive 9b019a7d8 gra/src gra/data`, --web-dir = katalog nadrzędny gra/): harness:repin-ui2c RC 0 (różnic=0, 752 wektory); repin-ui3b RC 0 (różnic=0); repin-ui3c RC 0 (różnic=0); repin-ui3d RC 0 (różnic=0).
- `cargo test --locked` w rust-port/i18n: RC 0, 6 passed, 0 failed. Toolchain 1.100.1 nie jest zainstalowany; użyto domyślnego stable (jak Evaluator r3). CARGO_TARGET_DIR prywatny w worktree, usunięty po bramce.
- `git diff --check` (baza..HEAD i worktree): RC 0.
- `tools/i18n/check-new-code-en.mjs --mode error --base 772bb221`: 0 trafień, RC 0.
- JSON `i18n-nazwy-z-kodu.exceptions.json`: parsuje się (JSON.parse OK).
- Szukanie tekstów w testach i harnessach: `git grep -n -E "Research cost|research cost|Food cost at level|Ration cost at level|science cost|Science cost|Ration cost" -- . ':!dyspozycje' ':!locales'` nie daje odwołań do zmienionych wartości EN (trafienia tylko w komentarzach gra/src poza repo-portem); żaden test nie wymagał zmiany oczekiwanego tekstu poza nazwą testu K3.

BLOKADY: brak blokad technicznych. Dwie pozycje wymagają decyzji właściciela (zarzuty 4 i 8, sekcja 1); do czasu decyzji zostają w tsv jako „zmiana EN na SP” (zarzut 4) i „OTWARTE (PL, poza P3)” (zarzut 8). CI po pushu: NIE WYKONANO (P7, nie push).

RUNDY: 3/5. Poprzedni werdykt: FAIL (Evaluator r3, ustalenia 1–2 ważne, 3–8 nity). Ta runda: odpowiedzi na zarzuty 1–8 z dowodem; ustalenia 1, 2, 3, 5, 6 (odnotowanie), 7 naprawione; 4 i 8 DO DECYZJI CZŁOWIEKA.
NASTĘPNY KROK: Evaluator r4 na nowym commicie (ponowne losowanie 100 kluczy „dobrze” z 4946 wierszy; sprawdzenie 9 przeklasyfikowanych wierszy i wpisów glosariusza) → Final Control r4.
DEPLOY/PUSH: NIE WYKONANO

## 1. Odpowiedzi na zarzuty Evaluatora (1–8)

**1. PRZYJMUJĘ — „Koszt nauki” / „Koszt badania” (ten sam datum) ma jedną nazwę EN „Science cost”.**
- locales/en/ui-city2.ftl:15 `k05a-fundament-koszt-badania = science cost` (było „research cost”);
- locales/en/ui-city2.ftl:101 `k05b-karty-koszt-badania = Science cost` (było „Research cost”);
- locales/en/data.ftl:44 `data-setting-game_speed-desc-standardowa = 2× science cost (slower science progress)`;
- locales/en/data.ftl:46 `data-setting-game_speed-desc-dluga = 4× science cost (longest game)`.
- Uzasadnienie danych: w kodzie k05b-karty.ts:234 i k05a-fundament.ts:731/762 wartość to `t['Koszt nauki']` (koszt technologii w punktach Nauki). Web (07d2fbd72) pokazuje tę samą wartość etykietą „Koszt badania” (gra/src/ui/cityPanel.ts:7623). Mnożnik tempa „koszt badań” w gra/data/ui-params.json:146 i :148 mnoży ten sam koszt technologii (scaledResearchCost w gra/src/game/difficulty-cost.ts:85 przyjmuje baseCost technologii), więc też dostał „science cost”.
- Dowód: `git grep -ic 'research cost' -- locales/en` = 0 trafień. Diff baza 772bb221 → worktree: 7 linii „research cost” usuniętych, 7 linii „science cost” dodanych (r2: ttvw-koszt-nauki, tar-koszt-nauki, spr-koszt-nauki-activeowner-pn = 3; r3: 4 powyżej).
- Testy: test:i18n RC 0; harness:i18n RC 0; repin-ui2c/ui3b/ui3c/ui3d RC 0 z różnic=0.
- Glosariusz §2 i wiersze tsv (k05a, k05b, 2× game-speed) zaktualizowane.

**2. PRZYJMUJĘ — „Koszt wyżywienia” ma jedną nazwę EN: „Ration cost” (wybór inny niż przykładowy „Food cost”, z uzasadnieniem).**
- Zmiana: locales/en/ui-city3.ftl:533 `k08e-magazyn-koszt-wyzywienia-przy-poziomie = Ration cost at level` (było „Food cost at level”). Dowód: `git grep -c "Food cost at level" -- locales/en` = 0.
- Pozostałe cztery klucze już miały „Ration cost” w bazie 772bb221 i zostają bez zmian: locales/en/ui-city.ftl:430 (k04c-wyzywienie-koszt-wyzywienia), ui-city.ftl:665 (k04d-zycie-koszt-wyzywienia), ui-city3.ftl:335 (k08e-karty-a-koszt-wyzywienia), ui-city3.ftl:579 (k08e-magazyn-koszt-wyzywienia). Wszystkie pięć: „Ration cost” lub „Ration cost at level”.
- Dlaczego „Ration cost”, a nie „Food cost”:
  (a) PL tekst treści tego samego panelu mówi „koszt racji”, nie „koszt wyżywienia” (locales/pl/ui-city.ftl:428 „produkcja żywności minus koszt racji”; locales/pl/ui-city3.ftl:353 „bilans = produkcja brutto − koszt racji”; locales/pl/ui-empire.ftl:392 „KOSZT RACJI”). EN „ration cost” występuje w locales/en 18 razy (ui-city.ftl 8, ui-city3.ftl 9, ui-empire.ftl 1). Etykieta „Food cost” obok treści „ration cost” dałaby dwie nazwy jednego pojęcia w jednym panelu.
  (b) „Food cost” jest już w EN dla innego pojęcia PL „koszt żywności”: „Army food cost” (ui-empire.ftl:539 `edpl-koszt-zywnosci-armii`, ui-hud.ftl:56 `hd-koszt-zywnosci-armii-koszt`) i „Food supply … food cost per resident” (ui-city3.ftl:553 `k08e-magazyn-wyzywienie-koszt-zywnosci-na`, PL „koszt żywności na mieszkańca”), oraz „food cost and growth rate” (ui-city.ftl:464, ui-city3.ftl:604). Razem 5 linii „food cost” w locales/en.
- Glosariusz §2 dostał wpis „Koszt wyżywienia → Ration cost”, którego wcześniej brakowało.
- Testy: test:i18n RC 0; harness:newgame RC 0 (żaden test nie odwołuje się do „Food cost at level”).

**3. PRZYJMUJĘ — poprawna liczba dla „Age” w znaczeniu epoki to 16 (nie 4 z 18-operator-r3 §1, nie 15 z 16-obrona-r2).**
- Dowód: `git grep -iw Age 772bb221 -- locales/en | grep -viE 'stone age|bronze age|iron age' | wc -l` = 16. Składowe: 4 z wielką literą „Age” (ui-cards.ftl spr-epoka-2, ttvw-epoka; ui-hud.ftl hd-epoka; ui-panels2.ftl tdne-epoka), 1 z „AGE” (ui-cards.ftl spr-epoka), 11 z małą literą „age” (ttvw-awans-epoki, ttvw-wymaga-wczesniejszych-badan-ep, ttvw-scroll-zoom-przeciagnij-pan, bmhd-epoka, tdne-awans-do-epoki, tdne-kamien-milowy-awans-do, shhd-awans-do-epoki, shhd-technologie-epoki, shhd-brak-wymogu-cudu-w, shhd-cud-epoki, shhd-brak-dostepnych-technologii-w).
- Po zmianach (516c1428a i ta runda): `git grep -iw Age 516c1428a -- locales/en | grep -viE 'stone age|bronze age|iron age'` = 0.
- Operator r3 liczył tylko wielką literę „Age” (`git grep -w`, 12 linii = 4 epoki + 8 nazw „Stone/Bronze/Iron Age”), stąd 4. Korekta w tym raporcie zastępuje tamtą liczbę; §2 glosariusza podaje 16.

**4. DO DECYZJI CZŁOWIEKA — „SP” (zamiast „PN”) bez rozwinięcia: zarzut trafny jako fakt, decyzja o rozwinięciu nie wynika z artefaktu.**
- Fakt potwierdzony: `git grep -i -E "science points|punkty nauki" -- locales` = 0 trafień (w bazie też 0). `git grep -w SP -- locales/en` = 22 linie; `git grep -w PN 772bb221 -- locales/en` = 11 linii, w worktree 0.
- Web (07d2fbd72) zapisuje to pojęcie w pełni jako „Punkty nauki”: etykieta panelu w gra/src/main.ts:1829 (`label: 'Punkty nauki'`) i tekst budynku w gra/data/buildings.json:801 („punkty Nauki”). Skrót „PN” występuje w web tylko w pojedynczych miejscach, np. gra/src/game/diplomacy-audience-actions.ts:101 („na stole — Przyjmij w PN”). Port nie ma w PL pełnej nazwy (0 trafień „punkty nauki” w locales), więc EN przejmuje skrót z PL.
- Nie zmieniono: rozwinięcie w EN (np. „Science points (SP)” w pierwszym wystąpieniu w panelu) zmienia długość i sposób prezentacji etykiet, a nie sens; wybór, czy i gdzie rozwijać skrót, jest decyzją prezentacyjną właściciela. Pełna nazwa w PL jest poza allowlistą P3.
- Stan do decyzji: tsv — wiersze PN → SP zostają jako „skrót PL w EN” (10) i w spr-koszt-nauki-activeowner-pn jako „zły termin” (Science cost: … SP).

**5. PRZYJMUJĘ (wariant: jawne uzasadnienie zamiast selektora) — `ng-epoch-civ-count` i `cac-garrison-units`.**
- Selektor w `ng-epoch-civ-count` został wypróbowany i cofnięty. Test parzystości K2 (src-tauri/frontend-v2/tools/i18n-parity.test.mjs:266) zgłosił: `K2 ng-epoch-civ-count: selektorów pl 0, en 1`. Przyczyna: locales/pl/newgame.ftl:41 `ng-epoch-civ-count = { $count } cyw.` nie ma selektora, a zmiana PL jest poza allowlistą (locales/pl tylko P3). Plik locales/en/newgame.ftl:35 zostaje `{ $count } civ(s)` (bez zmian w tej rundzie).
- Uzasadnienie przepisane do tools/i18n-nazwy-z-kodu.exceptions.json, wpis `en:cac-garrison-units`: liczba nie jest argumentem klucza (`{""}` to pusty literał), jest sklejana poza kluczem w src-tauri/frontend-v2/src/ui/cityAttackChoice.ts:183 (`t('cac-garrison-count') + String(city.garnizon) + t('cac-garrison-units')`), więc selektor plural nie ma zmiennej do wyboru formy. JSON parsuje się.
- Tsv: wiersz ng-epoch-civ-count (ocena „sztywne, ale poprawne”, z uwagą o K2), wiersz cac-garrison-units (ocena „sztywne, ale poprawne”, uwaga z odwołaniem do manifestu). Skutek: „błąd odmiany” 4 → 2.

**6. PRZYJMUJĘ (odnotowanie, bez zmiany kodu) — `edpl-handel-handel` ma dwie identyczne gałęzie „from trade”.**
- locales/en/ui-empire.ftl:55–58: `+{ $handel } { $handelNum -> [one] from trade *[other] from trade }`. To parytet, nie odmiana: PL (locales/pl/ui-empire.ftl:55–58) ma cztery kategorie (one, few, many, other), a EN dwie (one, other) o identycznym tekście. Test K2/parzystości (src-tauri/frontend-v2/tools/i18n-parity.test.mjs:266) wymaga, by selektor był obecny w obu językach, a nie by liczba wariantów była taka sama. Bez selektora test jest czerwony (wynik z r2).
- Odnotowane w uwadze wiersza edpl-handel-handel w 20-przeglad-r1.tsv (kolumna uwaga, od r2) i tutaj. Selektor zostaje.

**7. PRZYJMUJĘ — nazwa testu poprawiona na 57.**
- src-tauri/frontend-v2/tools/i18n-plural-odmiana.test.mjs:421 `test('K3: zapis liczby bez zmian dla 57 kluczy: …')`. Zgodne z asercją K1 w linii 374 (`assert.equal(ROWS.length, 57, …)`) i z ROWS w K3 (`for (const row of ROWS)`). Plik testów: pass.

**8. DO DECYZJI CZŁOWIEKA — zarzut trafny (fakty potwierdzone), naprawa poza allowlistą tego tematu.**
- `ng-sum-easy = Latwy` w locales/pl/newgame.ftl:213 (brak ł). Web pokazuje „Łatwy” (gra/data/ui-params.json:88 @07d2fbd72). Ta sama wartość w bazie 772bb221.
- `ng-city-limit-hint` w locales/pl/newgame.ftl:150 zawiera fragment „/ EN: base limit for founded cities …”. Źródło to web: gra/src/ui/newGameFlow.ts:1808 @07d2fbd72 ma ten sam fragment w stringu UI, więc port go kopiuje; EN już zgodny (locales/en/newgame.ftl:138).
- Dlaczego nie naprawiono: dispatch dopuszcza zmiany w locales/pl tylko dla P3 (przykłady z wyzwalacza), a te dwa klucze nie są P3. Naprawa wymaga osobnego tematu PL albo decyzji właściciela o rozszerzeniu allowlisty.
- Tsv: wiersz ng-sum-easy zmieniony z „dobrze” na „OTWARTE (PL, poza P3)” z uwagą; wiersz ng-city-limit-hint: status „OTWARTE (defekt weba, poza P3)” zostaje (defekt pochodzi z webu), propozycja zaktualizowana (EN już zmieniony; PL usunąć fragment).

## 2. Słowniczek terminów gry (P5), stan po rundzie 3

Pełna tabela r2 (16-obrona-r2 §3) z korektami tej rundy. „Odrzucone” = warianty, których wartości EN zostały zmienione względem bazy 772bb221 (liczba linii `git diff` / `git grep`).

| PL | EN (wybrany) | odrzucone warianty (liczba zmienionych wartości EN od bazy) | uwagi |
|---|---|---|---|
| Epoka | Era | „epoch” 16; „Age” w znaczeniu epoki 16 (korekta r3: było 4 i 15) | klucze ng-epoch-* bez zmian (P4); „Stone/Bronze/Iron Age” zostają jako nazwy epok |
| Koszt nauki / Koszt badania (koszt technologii w punktach) | Science cost | „Research cost”/„research cost” 7 (r2: 3; r3: 4 — k05a, k05b, 2× game-speed) | ttvw-koszt-nauki, tar-koszt-nauki, spr-koszt-nauki-activeowner-pn, k05a, k05b, data game-speed |
| Badania (aktywność) | Research | — | |
| Nauka (zasób) | Science | „Research” w znaczeniu Nauki 6 (od bazy) | |
| PN (Punkty Nauki) | SP | „PN” 11 kluczy (od bazy); „Science pts” 3 | rozwinięcie: DO DECYZJI (zarzut 4) |
| PW (punkty wymiany) | PW | — | dabe-exchange-tooltip definiuje |
| Praca | Labour | „Work” 1 (od bazy: pow-col-work) | „work” jako czasownik zostaje |
| Porządek | Order | — | |
| Skarbiec | Treasury | — | |
| Zamożność | Wealth | — | macierz PL „Bogactwo” (18-operator-r3 §1) zostaje z webu |
| Relacja | Relations | — | |
| Cud | Wonder | — | „Wonder of the era” |
| Tura | turn | — | skrót „/t” w 6 wierszach sztywnych (lista 30, grupa C) |
| Heks | hex | — | UWAGA: jedno pojęcie mapy ma w EN dwie nazwy (wierszy z „tile”: 134, z „hex”: 83; np. k08c-praca-praca-to-surowiec-z: „from surrounding tiles (👤 on hexes)”; hex-title = „Tile q=…”). Nie ujednolicone w r4 (zmiana kilkudziesięciu linii poza zakresem zarzutów), patrz §6. |
| Kafel | tile | — | UWAGA: PL „kafel” (2 trafienia, hex-title) to samo pojęcie co Heks; rozdzielone w tabeli tylko dlatego, że EN ma dwie nazwy. |
| Mur | wall | — | |
| Oblężenie | siege | — | OBLEGAJ → BESIEGE w tekście akcji |
| Szturm | Storm | „Assault” 4 (od bazy) | |
| Pieniądz | Money | — | |
| Miasto-państwo | city-state | „City state” jako nazwa stanu miasta: 6 wierszy sztywnych (lista 30, grupa A) | odrzucone jako nazwa stanu miasta („City status”) |
| Wiara | faith | — | |
| Religia | Religion | — | |
| Kultura | Culture | — | |
| Szczęście / Zadowolenie | Happiness | „contentment” 0 zmian | przymiotnik w zdaniach |
| Garnizon | Garrison | — | cac-garrison-units: „unit(s)” (zarzut 5) |
| Tartak | Sawmill | „Lumber mill” 2 (od bazy) | |
| Waluta | Currency | — | |
| Handel | Trade | — | „from trade” (edpl-handel-handel, parytet, zarzut 6) |
| Traktat | Treaty | — | |
| Sojusz | Alliance | — | |
| Wasal | Vassal | — | |
| Rozejm | Truce | — | |
| Wiarygodność | Credibility | — | |
| Zaufanie | Trust | — | |
| Respekt | Respect | — | |
| Audiencja | Audience | — | |
| Rekruci | Recruits | — | |
| Pula | pool | — | |
| Moc | Power | — | |
| Wyżywienie | Food supply | — | |
| Racje | Rations | — | |
| Koszt wyżywienia / koszt racji | Ration cost (+ „Ration cost at level”) | „Food cost” 0 zmian (odrzucone: 5 linii „food cost” dla koszt żywności); „Food cost at level” 1 (r3, zmienione na „Ration cost at level”) | zarzut 2; PL „koszt racji” w treści |

Jednoznaczne rzeczowniki bez odrzuconych wariantów (10 pozycji, usunięte z tabeli w r4; każdy ma jedną nazwę EN, bez zmian w tej rundzie): Cywilizacja → civilisation; Armia → Army; Dyplomacja → Diplomacy; Spichlerz → Granary; Kamieniołom → Quarry; Targowisko → Market; Mennica → Mint; Świątynia → Temple; Akwedukt → Aqueduct; Koszary → Barracks.

## 3. Stan kryteriów P1–P7 po rundzie 3

- P1: tsv 5060 wierszy = 4698 kluczy locales/pl + 362 kluczy locales/en/data.ftl; 0 brakujących, 0 zduplikowanych; 9 pól w każdym wierszu.
- P2: poprawione błędy sensu/terminu (r1–r3) plus ustalenia 1–2 tej rundy. Lista 30 „sztywnych” (18-operator-r3 §3) bez zmian; w tej rundzie doszły 2 wiersze „sztywne” (civ(s), unit(s)) poza listą 30 (zarzut 5).
- P3: bez zmian w tej rundzie (edpl-handel-handel selektor, edpl-budynki-licznik, aria-label mapy przez t('session-map-aria')); locales/pl poza P3 nie ruszano (zarzut 8).
- P4: zmienne, znaczniki i liczba form bez zmian; zmienione wartości EN (ustalenia 1–2) nie dodają i nie usuwają zmiennych (`{ $activeOwner }`, `{ $bilansDisplayLev }` itp. zachowane).
- P5: słowniczek §2 = 42 wiersze tabeli (pojęcia z wyborem EN, ujednoliceniem albo z listy wyzwalacza) + linia 10 jednoznacznych rzeczowników pod tabelą = 52 pozycje łącznie. Poprzednia deklaracja „44 pozycje + wpis” była fałszywa (tabela miała 52 wiersze; korekta FC r3, ustalenie 1). Granica ok. 40 pojęć przekroczona o 2: Heks i Kafel to jedno pojęcie mapy, rozdzielone w tabeli, bo EN używa obu nazw (do ujednolicenia, patrz §2 uwagi i §6).
- P6: test:i18n zielony; node --test 734/735 (1 skipped, 0 fail); harness:i18n, harness:i18n:mutate, harness:newgame RC 0; repin ui2c/ui3b/ui3c/ui3d RC 0; cargo test rust-port/i18n 6/6; check RC 0; oczekiwane teksty w testach zaktualizowane tylko tam, gdzie wymagała tego zmiana (K3: nazwa testu).
- P7: CI po pushu NIE WYKONANO (nie push).

## 4. Zmiany w 20-przeglad-r1.tsv (9 wierszy, 5060 wierszy łącznie)

Zmienione wiersze (klucz, nowa ocena, EN_przed → EN_po):
- ui-city2.ftl k05a-fundament-koszt-badania: „zły termin”, research cost → science cost.
- ui-city2.ftl k05b-karty-koszt-badania: „zły termin”, Research cost → Science cost.
- data.ftl data-setting-game_speed-desc-standardowa: „zły termin”, 2× research cost → 2× science cost.
- data.ftl data-setting-game_speed-desc-dluga: „zły termin”, 4× research cost → 4× science cost.
- ui-city3.ftl k08e-magazyn-koszt-wyzywienia-przy-poziomie: „zły termin”, Food cost at level → Ration cost at level.
- newgame.ftl ng-epoch-civ-count: „błąd odmiany” → „sztywne, ale poprawne” (EN bez zmiany: `{ $count } civ(s)`).
- ui-notices.ftl cac-garrison-units: „błąd odmiany” → „sztywne, ale poprawne” (EN bez zmiany: `{""} unit(s)`).
- newgame.ftl ng-sum-easy: „dobrze” → „OTWARTE (PL, poza P3)” (zarzut 8).
- newgame.ftl ng-city-limit-hint: propozycja zaktualizowana (EN już zmieniony; PL do poprawy poza P3), status bez zmian.

Rozkład ocen (5060 wierszy), stan wejściowy wg Evaluatora r3 i stan po obronie r3:

| ocena | przed obroną r3 (wg Evaluatora r3) | po obronie r3 |
|---|---|---|
| dobrze | 4952 | 4946 |
| sztywne, ale poprawne | 35 | 37 |
| zły termin | 45 | 50 |
| skrót PL w EN | 10 | 10 |
| błąd sensu | 5 | 5 |
| błąd odmiany | 4 | 2 |
| błąd terminu | 2 | 2 |
| DO DECYZJI CZŁOWIEKA | 5 | 5 |
| OTWARTE (PL, poza P3) | 1 | 2 |
| OTWARTE (defekt weba, poza P3) | 1 | 1 |
| Suma | 5060 | 5060 |

Zmiana netto: −6 „dobrze” (k05a, k05b, 2× game-speed, k08e-magazyn-koszt-wyzywienia-przy-poziomie, ng-sum-easy), +5 „zły termin” (pierwsze pięć z tej listy), +2 „sztywne” (ng-epoch-civ-count, cac-garrison-units), −2 „błąd odmiany”, +1 „OTWARTE (PL)”.

## 5. Korekty do poprzednich raportów

- 18-operator-r3 §1 ustalenie 4: „Age” w znaczeniu epoki = 16 (nie 4). Liczba „PN” 11 kluczy potwierdzona w tej rundzie (`git grep -w PN 772bb221 -- locales/en` = 11). Liczb „Assault 4” i „Lumber mill 2” nie mierzono ponownie w tej rundzie (Evaluator r3 ich nie kwestionował). „Research cost” w słowniczku: 7 od bazy (r2 liczyło 3, nie uwzględniając k05a, k05b i dwóch wpisów game-speed).
- 16-obrona-r2 §3: wpis „Koszt badania → Research cost” zastąpiony wpisem „Koszt nauki / Koszt badania → Science cost” (§2 tego raportu).

## 6. Inne uwagi

- Nowe ustalenie Operatora r4 (poza zarzutami FC r3, nie naprawiono w tej rundzie): pojęcie mapy „heks/kafel” ma w EN dwie nazwy. locales/en: „tile” w 134 wierszach, „hex” w 83 (np. k08c-praca-praca-to-surowiec-z: „from surrounding tiles (👤 on hexes)”), a hex-title = „Tile q=…”. To narusza cel („to samo pojęcie nazywa się wszędzie tak samo”). Ujednolicenie zmienia kilkadziesiąt do ok. 200 linii i testy/harnessy, więc wymaga decyzji Evaluatora r4 / Final Control r4 (jedna nazwa, np. „tile” albo „hex”), a nie cichej poprawki.
- Stan worktree przed commitem: nieśledzone pliki 13-final-control-r1.md, 15-evaluator-r2.md, 17-final-control-r2.md, 19-evaluator-r3.md nie są częścią commita (pozostałości poprzednich ról).
- node_modules w src-tauri/frontend-v2 był już obecny i nie został zmieniony; .target (CARGO_TARGET_DIR) usunięty po bramce cargo.
- Web czytany tylko przez git show / git grep przy pinach 07d2fbd72 (sens) i 9b019a7d8 (repin); gra/ nietknięte; nic nie pushowano, PR nie tworzono, nie mergowano; natywnej aplikacji Tauri nie uruchamiano.

## BLOKADY

Brak blokad technicznych. Decyzje właściciela: zarzut 4 (rozwinięcie „SP”) i zarzut 8 (PL „Latwy”/„/ EN:” poza allowlistą P3, osobny temat albo rozszerzenie allowlisty). Nie blokują gate'ów technicznych tej rundy.

## RUNDY

3/5. Poprzedni werdykt: FAIL (Evaluator r3). Ta runda: obrona r3, zarzuty 1–8 z odpowiedziami i dowodami.

## NASTĘPNY KROK

Evaluator r4 na commicie z tym raportem (ponowne losowanie 100 kluczy „dobrze” z 4946 wierszy; sprawdzenie 9 przeklasyfikowanych wierszy, glosariusza §2 i wpisów Ration cost / Science cost). Potem Final Control r4.

DEPLOY/PUSH: NIE WYKONANO
