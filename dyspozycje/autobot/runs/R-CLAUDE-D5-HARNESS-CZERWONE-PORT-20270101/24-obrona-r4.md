STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224: harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles: na pinie web 07d2fbd72 ustalić, czy różnice to port czy harness; luki portu spisać z właścicielem (D3/D6).

ZMIANY/COMMIT:
- Obrona r4 (Obrona, runda 4/10). Kod commitu: f60b3c2101 (gałąź claude-wip/d5-hcz, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hcz). Ten raport: commit osobny po f60b3c2101 (SHA w polu commit).
- f60b3c2101 — zawiera:
  - src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2b.mjs:151 — dopisany `// i18n-allow: game-data key in units.json, not UI text` (zarzut 8). Bramka języka: 0 trafień blokujących; 1 ostrzeżenie nieblokujące (kod: token `Jednostka` w kluczu danych gry).
  - dyspozycje/.../logi-r4/README.md — procedura odtworzenia pinów 07d2fbd72 i 86d510c66 z git archive oraz ścieżek logów (zarzut 7).
  - dyspozycje/.../logi-r6/ — run-r6.sh, ui2d-07d2fbd72.{out,json}, ui2e-cycles-07d2fbd72.{out,json}, status-r6.txt: pomiar ui2d i ui2e-cycles na HEAD na pinie 07d2fbd72 (zarzut 4).
- Nie zmieniano: src/**, Rust, gra/, asercji, progów, tools/i18n-web-divergence.json.
- Pin 07d2fbd72 odtworzony w $S/pin-07d2fbd72 (git archive 07d2fbd72 gra/src gra/data). Sprawdzone: katalog istnieje i zawiera gra/src, gra/data.
- Nie usuwano worktree tematu. Nie używano cargo (brak zmian w Rust; brak CARGO_TARGET_DIR do usunięcia).

TESTY:
- node --check run-repin-ui2b.mjs: OK.
- Bramka języka `node tools/i18n/check-new-code-en.mjs --base 2eb058a2` na f60b3c2101: 0 trafień, 1 ostrzeżenie (run-repin-ui2b.mjs:151, token `Jednostka` w kodzie), 155 dodanych linii w 11 plikach, allowed 2.
- git diff --check: czysto (DIFFCHECK_OK).
- Pomiar ui2d na HEAD (pin 07d2fbd72, logi-r6/ui2d-07d2fbd72.out): modułów=5, grup=8, przypadków=797, png=6, różnic=357, pageErrors=28 (web: e.target?.closest is not a function), webVectorsSha256=9e9d8b3c054777be5f83d31df2650ba8f9c967b6f7c53f3762a4da43ffade3ae. Identyczne z logi-r3/ui2d-07d2fbd72 (357/797).
- Pomiar ui2e-cycles na HEAD (pin 07d2fbd72, logi-r6/ui2e-cycles-07d2fbd72.out): modułów=3, przypadków=9335, różnic=1412, approved=0, jsdomErrors=0, consoleErrors=0 (EXIT 1, 296 s). Identyczne z logi-r3 (1412/9335).
- Nie wykonano ponownie na HEAD: level1a, level2, c4, cycles, hud-empire (patrz BLOKADY).

TABELA POMIARÓW (zarzut 1 — jeden spójny opis; każdy wiersz: pin, kod harnessu, liczby, plik logu)
Kod harnessu dla pomiarów r4 (logi-r4, mtime 19:43 UTC) odpowiada logice diffs z commitu 9138af4a74 (zmiany po nim, 1601496184 i 767f6aaed6, dotyczą etykiet contentHash, linii podsumowania i komentarzy; `git diff 3a515b8a73 HEAD -- tools/dom-harness` dla level1a/c4/cycles/hud-empire/level2 pokazuje wyłącznie contentHash i approved w podsumowaniu, bez zmiany porównania). Kolumny: diffs po zatwierdzeniach / approved / przed zatwierdzeniem (=diffs+approved).

| harness | pin | kod | diffs | approved | przed zatwierdzeniem | plik logu |
|---|---|---|---|---|---|---|
| level1a | 07d2fbd72 | r4 (19:43) | 153 (cases 3618) | 297 | 450 | logi-r4/level1a-07d2fbd72.out/.json |
| c4 | 07d2fbd72 | r4 | 1005 (cases 1670) | 0 | 1005 | logi-r4/c4-07d2fbd72.out/.json |
| level2 | 07d2fbd72 | r4 | 682 (cases 1798) | 52 | 734 | logi-r4/level2-07d2fbd72.out/.json |
| cycles | 07d2fbd72 | r4 | 1408 (cases 6448) | 4 | 1412 | logi-r4/cycles-07d2fbd72.out/.json |
| hud-empire | 07d2fbd72 | r4 | 825 (cases 925) | 0 | 825 | logi-r4/hud-empire-07d2fbd72.out/.json |
| ui2b | 07d2fbd72 | r4 (kod przed 1601496184: STARA_KOSZT=30) | 1014 (split 166, picker 172, siege 668, PIX 8) | n/d | n/d | logi-r4/ui2b-07d2fbd72.out |
| ui2b | 07d2fbd72 | r5 (po 1601496184: STARA_KOSZT=5) | 1014 (split 166, picker 172, siege 668, PIX 8; merge 0) | n/d | n/d | logi-r5/ui2b-07d2fbd72.out |
| ui2b | 07d2fbd72 | HEAD 8176a59 + naprawa r5 (runda 5: komentarz blokujący sceny picker/siege, kontrola liczby scen); przebieg 1 i 2 | 1014 (split 166, picker 172, siege 668, PIX 8; merge 0; ai 0), scen=192×2, COVER 55/55, webVectorsSha256 08b83e89… w obu przebiegach | n/d | n/d | logi-r7/ui2b-07d2fbd72-run1.out, logi-r7/ui2b-07d2fbd72-run2.out |
| ui2b | 86d510c66 | r5 | 703 (merge 31, siege 668, PIX 4) | n/d | n/d | logi-r5/ui2b-86d510c66.out (r4: logi-r4/ui2b-86d510c.out, ta sama liczba) |
| ui2d | 07d2fbd72 | HEAD f60b3c2101 | 357 (797 przyp.) | n/d (brak isApprovedText) | n/d | logi-r6/ui2d-07d2fbd72.out |
| ui2d | 07d2fbd72 | r3 (poprzedni kod) | 357 | n/d | n/d | logi-r3/ui2d-07d2fbd72.out (ten sam wynik) |
| ui2d | 86d510c66 | r5 | 326 (797 przyp.) | n/d | n/d | logi-r5/ui2d-86d510c66.out |
| ui2e-cycles | 07d2fbd72 | HEAD f60b3c2101 | 1412 (9335 przyp.) | 0 | 1412 | logi-r6/ui2e-cycles-07d2fbd72.out/.json |
| ui2e-cycles | 07d2fbd72 | r5 i r3 | 1412 | 0 | 1412 | logi-r5/ui2e-cycles-07d2fbd72.out; logi-r3/ui2e-cycles-07d2fbd72.out |

Sumowanie ui2d (zarzut 4, weryfikacja formuły): 357 = suma grup 327 (hex 120, unit 10, css 1, bm 15, building 160, improvement 20, improvementCopy 1, pb 0) + pageErrors 28 (run-repin-ui2d.mjs:700) + 2 (missing/stillThere/failedAsserts, linie 674-676). Pozostałe 2 nie są rozbite osobno.

Uwagi metodyczne do tabeli:
- Wynik ui2b 07d2fbd72 r4 (1014) i r5 (1014) jest ten sam: zmiana STARA_KOSZT 30→5 nie zmienia liczby różnic w picker (172), co jest zgodne z tym, że picker używa tej wartości tylko do konwersji wejścia (ui2b:229).
- Pin roboczy ui2e-cycles w logi-r5 wskazuje na nieistniejący już katalog web-07d2fbd72 (wartość pola web= w pliku); pin odtworzony z git archive to ten sam commit 07d2fbd72.

K1 — KLASYFIKACJA (przyczyny z dowodem plik:linia po obu stronach; werdykt; właściciel)
Ograniczenie: plik JSON przechowuje po 5 przykładów na moduł (pole examples). Klasyfikację dowodzę tylko dla przykładów; per-rekord dla reszty nie wykonano w tej rundzie. Przy każdej pozycji podano, czy dowód obejmuje wszystkie rekordy klasy (tak wynika z diffs = cases) czy tylko przykłady.

A. c4 entityCards/registry.ts — 3 rekordy, wszystkie 3 przykłady: building(wielka_odlewnia), building(wielka_kuznia), building(teatr). Werdykt: PORT (resolver kart budynków nie sprawdza ukrycia).
   - Pin (07d2fbd72): gra/src/ui/entityCards/registry.ts:42-46 (HIDDEN_BUILDING_CARDS z building-cards-top5.json, ukryty===true), :48-50 (isBuildingCardHidden), :54-57 (resolveBuildingRow zwraca null dla ukrytego).
   - Dane (pin): gra/data/building-cards-top5.json — ukryty:true dla dokładnie 3 kluczy (sprawdzone parsowaniem JSON: wielka_odlewnia, wielka_kuznia, teatr).
   - Port: src-tauri/frontend-v2/src/ui/entityCards/registry.ts:34-36 — `return BUILDINGS.find(...) ?? null;`, bez sprawdzenia ukrycia.
   - Dowód kompletności: diffs registry.ts = 3 = liczba ukrytych kluczy. Właściciel: D3/D6.
B. c4 entityCards/buildingAdapter.ts — 225 rekordów (diffs = cases = 225), 5/5 przykładów ta sama różnica (top5 vs top3, at=1145). Werdykt: PORT (funkcja top5 z web 07d2fbd72 nieportowana).
   - Pin: gra/src/ui/entityCards/buildingAdapter.ts:109-111 (R-WEB-BUILDING-CARDS-TOP5-IMPLEMENT-Q1, treść z building-cards-top5.json), :127 (typ top5).
   - Port: src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:120 (top3 z BuildingDef, bez JSON top5), :132-133 (top3Of czyta pole top3 z BuildingDef), :259-260 (sekcja 'top3').
   - Właściciel: D3/D6. Ta sama klasa w ui2d: building 160/160 przypadków (logi-r6/ui2d-07d2fbd72.out, linia building, web="…top5…").
C. level1a armyListHud.ts — 23 z 23 rekordów (diffs = cases), 5/5 przykładów: różnica w CSS `top` panelu (port top:104px, pin var(--civ-hud-toolbar-top,104px)). Werdykt: PORT (port nie ma mechanizmu --civ-hud-toolbar-top).
   - Pin: gra/src/ui/sidePanelLayout.ts:34-38 (SIDE_PANEL_TOP = var(--civ-hud-toolbar-top,…)); gra/src/ui/hud.ts:708 (fitHudTopbar ustawia zmienną).
   - Port: src-tauri/frontend-v2/src — 0 wystąpień `civ-hud-toolbar-top` (grep -rn). Właściciel: D3/D6.
D. level1a siegeMapPanel.ts — 114 z 114 rekordów (diffs = cases), 5/5 przykładów: nagłówek machin. Werdykt: PORT — odstępstwo tekstu niezatwierdzone. DO DECYZJI CZŁOWIEKA: zatwierdzić wpis w tools/i18n-web-divergence.json albo ujednolicić z webem.
   - Pin: gra/src/ui/siegeMapPanel.ts:290 — literał 'Machiny warsztatowe z zapisu'.
   - Port: src-tauri/frontend-v2/src/ui/siegeMapPanel.ts:290 — t('smpl-machiny-obleznicze') → „Machiny oblężnicze”.
   - Registry: brak wpisu z „Machiny” w tools/i18n-web-divergence.json (grep: 0 trafień).
E. c4 entityCards/unitAdapter.ts — 54 rozbieżności, 2 przykłady sprawdzone: etykieta „Bonus vs Spearman 15%” po stronie portu (angielska) vs „Premia przeciw włócznikom 15%” po stronie webu. Werdykt: PORT (kandydat; dowód pełny tylko dla strony webu).
   - Pin: gra/src/ui/entityCards/unitAdapter.ts:96 (Podwójny bonus), :100 i :113 (regexy tłumaczące „Bonus vs …”), :118-120 (Bonus vs Spearman → Premia przeciw włócznikom).
   - Port: src-tauri/frontend-v2/src/ui/entityCards/unitAdapter.ts — 0 trafień „Spearman”; brak odpowiednika regexów. Źródło angielskiego tekstu po stronie portu nie zlokalizowane w tej rundzie (przypadek może też wynikać z danych fixture). Właściciel: D3/D6 po potwierdzeniu.
F. ui2b merge (86d510c66: 31) — NIE jest luką portu względem pinu docelowego. Werdykt: RÓŻNICA WERSJI WEBU (86d510c66 ma uproszczoną odmianę). Port zgodny z 07d2fbd72 (merge 0 różnic).
   - Web 86d510c66: gra/src/ui/formatPl.ts:3 — `n >= 2 && n <= 4 ? 'jednostki' : 'jednostek'` → „Armia — 23 jednostek”.
   - Web 07d2fbd72: gra/src/ui/formatPl.ts:2-6 — odmiana CLDR (lastDigit 2–4, poza 12–14) → „23 jednostki”.
   - Port: src-tauri/frontend-v2/src/ui/formatPlI18n.ts:10 (formatArmiaLabel przez t('fpl-army')); formatJednostkiCount przez t('fpl-units') → „jednostki”, zgodnie z 07d2fbd72.
   - Korekta r4 (Operator): werdykt „PORT względem 86d510c66” był błędnie ujęty; poprawne: dryf wersji webu, port = 07d2fbd72.
G. ui2b picker (07d2fbd72: 172) — werdykt ZALEŻNY OD ZAŁOŻENIA A1 (nierozstrzygnięty).
   - A1: dopłata = nowy koszt − STARA_KOSZT (5, units.json). Fixture: run-repin-ui2b.mjs:229 (moneyCost = surcharge + sc.stara), założenie opisane w :222-228.
   - Pin 07d2fbd72: gra/src/ui/unitReplacePicker.ts:158 — „Koszt = pełna rekrutacja nowej jednostki”. Brak formuły dopłaty; A1 niepotwierdzone na 07d2fbd72.
   - Pin 86d510c66: picker 0 różnic (logi-r4/ui2b-86d510c.out, linia picker). Formuła dopłaty wg Operatora: unitReplacePicker.ts:143 — NIE zweryfikowano w tej rundzie.
   - Wniosek: NIE przypisuję PORT. Jeśli A1 jest fałszywe, różnica jest po stronie fixture (HARNESS). Do rozstrzygnięcia dowodem z webu 07d2fbd72 bez fixture (następna runda; nie wymaga decyzji człowieka).
H. ui2b split (07d2fbd72: 166) — PRZYCZYNA NIEUSTALONA. Przykład: split-2-nav, web z aria-label „Sąsiednie heks…”, „Docelowy heks”. Port nie zbadany.
I. ui2b siege (07d2fbd72: 668; 86d510c66: 668) — PRZYCZYNA NIEUSTALONA. Przykład web: „Atrycja: −0/turę”, nagłówek machin (ta sama klasa co D). Port i DTO siegeDto nie zbadane.
J. ui2d pageErrors (28) i cycles/hud/level2 jsdomErrors „e.target?.closest is not a function” — błąd pojawia się po stronie WEBU (pin) i portu — PRZYCZYNA NIEUSTALONA. Hipoteza HARNESS (zdarzenie na węźle bez closest); nie udowodniona. Liczone są jako diffs (ui2d: pageErrors wchodzą do różnic, run-repin-ui2d.mjs:700).
K. c4 jsdomErrors=75 — „Not implemented: HTMLCanvasElement's getContext() … without installing the canvas npm package” (logi-r4/c4-07d2fbd72.out, linia jsdomErrors (unikalne)). Werdykt: HARNESS/środowisko (jsdom bez pakietu canvas). Wpływ na diffs c4 NIEUSTALONY (brak testu per rekord).
L. level2 jsdomErrors=354 (CSS „Could not parse CSS stylesheet”), consoleErrors=150 (w tym „wymuszony wyjątek ścieżki entityCards”, celowy test fallbacku) — PRZYCZYNA NIEUSTALONA co do wpływu na diffs.
M. Pozostałe moduły z diffs — PRZYCZYNA NIEUSTALONA (nieprzeklasyfikowane; brak przykładów sprawdzonych w tej rundzie):
   - level1a: postBattleSummary 8, cityListHud 7, empireOverlayHud 1.
   - c4: techDiscoveryNotice 67, entityCards/renderer.ts 527 (ENTITY_CARD_CSS i karty różnią się wersją CSS: pin „R-WEB-TECH-CARDS-TOP5-IMPLEMENT-Q1”, port „R-KARTA-JEDNOSTKI-3D-EKSPOZYCJA-UX-Q1 — DIORAMA”; wstępnie PORT, nieudowodnione), sciencePicker 36, scienceHubHud 17, improvementAdapter 22, technologyAdapter 33, wonderAdapter 20, unitAdapter 54 (pkt E).
   - level2: buildModeHud 62 (odstępstwa zatwierdzone 40 poza diffs), techTreeView 180, unitInfoCard 57, wikiHubHud 44, armyStackHud 237, armySplitPanel 35, diploListHud 49, unitReplacePicker 18.
   - cycles: diplomacyAudience 186, diplomacyTradeBasket 927, hexContextTooltip 234, sidePanelHud 61.
   - hud-empire: empireDetailPanel 704, hud.ts 121.

K1 — stan: NIEDOMKNIĘTA. Zaklasyfikowane z dowodem: A, B, C, D (werdykt PORT, DO DECYZJI dla zatwierdzenia), E (częściowo), F (wersja webu), G (warunkowy). Nieustalone: H, I, J, L, M oraz wpływ K. Dowód per rekord dla M wymaga zrzutu wszystkich rekordów (nie tylko 5 przykładów).

ODPOWIEDZI NA ZARZUTY (numer odpowiedzi = numer zarzutu)

1. PRZYJMUJĘ — Zarzut trafny: logi-r4/ zawiera pomiary level1a (logi-r4/level1a-07d2fbd72.out:.. „diffs=153 approved=297”), c4 („diffs=1005”), level2 („diffs=682”), cycles („diffs=1408”), hud-empire („diffs=825”), wszystkie z pin-dir=…/pin-07d2fbd72 i mtime 19:43 UTC. Zdanie „NIE ZMIERZONO w r4” było błędne. Poprawka: tabela „TABELA POMIARÓW” w tym raporcie (pin × kod × liczby × plik logu). Kod: zmiany harnessu po 3a515b8a73 dotyczą tylko contentHash i podsumowania (git diff 3a515b8a73 HEAD -- tools/dom-harness/run-{level1a,c4,level2,cycles,hud-empire}.mjs).

2. PRZYJMUJĘ — Zarzut trafny w części K1 (brak klasyfikacji). Poprawka: klasyfikacje A–G z dowodem plik:linia po obu stronach i właścicielem (D3/D6), przyczyny nieustalone wprost oznaczone (H, I, J, L, M) z tłumaczeniem, dlaczego nie są zgadywane. Zaznaczam, że dowód per rekord obejmuje tylko przykłady z JSON (5/moduł); tam gdzie diffs = cases (A, B, C, D), klasa pokrywa wszystkie rekordy modułu. Zmiana werdyktu: F (merge) — korekta: to różnica wersji webu, nie port.

3. PRZYJMUJĘ — Zarzut trafny. Klasa building(...) (3 rekordy) zaklasyfikowana jako PORT (pkt A): pin registry.ts:48-57 sprawdza ukrycie z building-cards-top5.json (ukryty:true dla wielka_odlewnia, wielka_kuznia, teatr — sprawdzone parsowaniem JSON); port src-tauri/frontend-v2/src/ui/entityCards/registry.ts:34-36 nie sprawdza. Liczba: diffs registry.ts = 3 = liczba ukrytych kluczy. Dodatkowo klasa buildingAdapter (225, pkt B) jako PORT. jsdomErrors=75 c4 wyjaśnione jako brak pakietu canvas (pkt K); wpływ na diffs nieustalony.

4. PRZYJMUJĘ — Zarzut trafny (pomiar ponowny wykonany). ui2d na HEAD f60b3c2101, pin 07d2fbd72: różnic=357, przypadków=797 (logi-r6/ui2d-07d2fbd72.out) — identycznie jak r3. ui2e-cycles na HEAD, pin 07d2fbd72: różnic=1412, przypadków=9335, approved=0 (logi-r6/ui2e-cycles-07d2fbd72.out) — identycznie jak r3. Liczby są te same, ale teraz są pomiarem na HEAD; rozbicie 357 wyjaśnione w sekcji tabeli.

5. PRZYJMUJĘ — Zarzut trafny. Werdykt P5 (picker) nie jest już „PORT”; klasa G jest ZALEŻNA OD ZAŁOŻENIA A1. Dowód: run-repin-ui2b.mjs:222-229 (założenie nieoznaczone jako potwierdzone na 07d2fbd72), pin 07d2fbd72 gra/src/ui/unitReplacePicker.ts:158 („Koszt = pełna rekrutacja nowej jednostki” — brak formuły dopłaty). Rozstrzygnięcie wymaga dowodu z webu bez fixture; nie jest to decyzja człowieka.

6. PRZYJMUJĘ — Zarzut trafny. Mechanizm: run-c4/level1a/level2/cycles/hud-empire record() (np. run-c4.mjs:204-206) zlicza przypadek jako zatwierdzony (approvedText++) zamiast diffs++ wyłącznie gdy isApprovedText(a,b) (tools/dom-harness/k4-dom-expand.mjs:46: `pin !== v2 && pin === k4DomText(v2)`). Ponieważ warunek wymaga pin !== v2, każdy przypadek zatwierdzony bez tego mechanizmu byłby diffs. Zatem „diffs przed zatwierdzeniem” = diffs + approved (dokładnie, z kodu). Tabela: level1a 153+297=450 (unitCardStatus 282, unitRecruitCard 11, powerOverlayHud 4); c4 1005+0=1005; level2 682+52=734 (buildModeHud 40, unitPanelHud 12); cycles 1408+4=1412 (preBattle 4); hud-empire 825+0=825; ui2e-cycles HEAD 1412+0=1412. ui2d i ui2b nie używają isApprovedText (grep: tylko run-repin-ui2e-cycles.mjs spośród run-repin-*), więc dla nich przed = po zatwierdzeniu. Kontrola negatywna (119/119) nie była powtarzana w tej rundzie.

7. PRZYJMUJĘ — Zarzut trafny. Dodano logi-r4/README.md z komendami odtworzenia: `git archive 07d2fbd72 gra/src gra/data | tar -x -C $S/pin-07d2fbd72` (oraz 86d510c66) i tworzenie $S/hcz-r4-logi, $S/hcz-r4-tmp. Pin 07d2fbd72 został odtworzony w tej rundzie i istnieje (ls: gra/src, gra/data). Skrypty run-r4.sh / run-ui2b*.sh nie zostały zmienione (log historyczny).

8. PRZYJMUJĘ — Zarzut trafny. Dopisano `// i18n-allow: game-data key in units.json, not UI text` w run-repin-ui2b.mjs:151 (f60b3c2101). Bramka: 0 trafień blokujących. Pozostaje 1 ostrzeżenie nieblokujące (token `Jednostka` w kodzie, klucz danych gry); nie zmieniam klucza, bo to nazwa pola w units.json.

BLOKADY:
- K1 niedomknięta (patrz sekcja K1): nieustalone H, I, J, L, M oraz wpływ jsdomErrors na diffs (K). Dowód per rekord dla M wymaga zrzutu wszystkich rekordów (obecny JSON ma 5 przykładów/moduł).
- Nieponownie zmierzone na HEAD: level1a, level2, c4, cycles, hud-empire (zmiana od pomiaru: tylko contentHash/summary, weryfikacja przez git diff; level2 contentHash po 1601496184 nie uruchomiony).
- Picker (G) zależy od A1; brak dowodu z webu bez fixture.
- Port: do potwierdzenia z właścicielem D3/D6 — klasy A, B, C (PORT), E (kandydat), D (odstępstwo niezatwierdzone: decyzja, czy zatwierdzić w i18n-web-divergence.json lub ujednolicić).
- Bramka języka: 1 ostrzeżenie nieblokujące (pkt 8).
- Brak decyzji wymaganej w tej rundzie poza DO DECYZJI z pkt D.

RUNDY: 4/10 (runda 4 = obrona zarzutów FC r4; bez zużycia limitu na decyzję właściciela). Poprzedni werdykt: Operator r4 PASS-WITH-NOTES; Evaluator r4 zarzuty 1–8.
Ostatni werdykt (ta obrona): PASS-WITH-NOTES — zarzuty 1–8 odpowiedziane i naprawione, K1 częściowo (nieustalone wprost wymienione).
Decyzja wymagana: TAK, tylko pkt D (zatwierdzić odstępstwo tekstu „Machiny …” w tools/i18n-web-divergence.json albo ujednolicić z webem). Nie blokuje harnessu, który pozostaje czerwony na pinie.

NASTĘPNY KROK: Evaluator r4 i Final Control r4 — sprawdzić f60b3c2101 (i18n-allow, README, logi-r6) oraz klasyfikację A–G; następnie runda 5: (1) zrzut wszystkich rekordów dla split, siege, ui2b picker (dowód A1 z webu bez fixture), (2) klasyfikacja jsdom `e.target?.closest` (H/J), (3) level1a/level2/c4/cycles/hud-empire na HEAD.

DEPLOY/PUSH: NIE WYKONANO
