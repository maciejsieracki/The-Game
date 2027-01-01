STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224: harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles: na pinie web 07d2fbd72 ustalić, czy różnice to port czy harness; luki portu spisać z właścicielem (D3/D6).

ZMIANY/COMMIT:
- Gałąź claude-wip/d5-hcz, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hcz. Baza rundy 5: 8176a59605. SHA commita tej rundy: pole commit w StructuredOutput (commit po tym raporcie).
- Naprawa defektu harnessu ui2b (finding 1):
  - src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2b.mjs:145-147 — komentarz „Recruitment cost…” miał otwarcie wieloliniowego komentarza `/**` bez zamknięcia. Zamknięcie trafiało dopiero w nagłówek „Kod strony” (dawniej :189). Cały obszar był martwym kodem: STARA_KOSZT, MONEY_COST_KEY, OPTS, sceny picker (22 × 2 okna = 44) i siege (132 × 2 = 264) oraz REGENS. Winowajca: commit 1601496184 (runda 4, usunięcie „STARA_KOSZT = 30” i nowy komentarz). Teraz linia 145-147 to zwykłe `//`; `/**` usunięte.
  - run-repin-ui2b.mjs, blok `try` główny (:510-518) — kontrola liczby scen na rodzaj: EXPECTED_SCENES = { merge: 24, split: 14, picker: 22, siege: 132 }; niezgodność → komunikat `harness error: scene kind "…" has N scenes, expected M` i EXIT 2 przed uruchomieniem przeglądarki. Pierwsza wersja kontroli była w obszarze komentarza i nie zadziałałaby; przeniesiona do bloku głównego po kontroli negatywnej (patrz TESTY).
- Nie zmieniano: asercji, progów, src/** (port), Rust, gra/, tools/i18n-web-divergence.json, .gitattributes, .github/**. Nie dotykano untracked 11-evaluator-r1.md (nie mój).
- Nowe pliki rundy: logi-r7/ (run-r7.sh, ui2b-07d2fbd72-run1.out, ui2b-07d2fbd72-run2.out, status-r7.txt, node-test-tools-r5.txt).
- Zmiany w raportach: 24-obrona-r4.md (wiersz ui2b HEAD w tabeli pomiarów), 22-operator-r4.md (punkt o ui2b). Ten raport: 26-operator-r5.md.

TESTY:
- Kontrola negatywna defektu: kopia run-repin-ui2b.mjs z przywróconym otwarciem `/**` (ten sam defekt co na HEAD r4): `node tools/dom-harness/neg-ctl-ui2b.mjs --web-dir pin-07d2fbd72` → `harness error: scene kind "picker" has 0 scenes, expected 22 (SCENES.length=38)`, EXIT=2. Kopia usunięta. Przed naprawą ta sama wada dawała scen=38 (zgodnie z logiem FC fc-r4-logi/ui2b-fc.out, `run-repin-ui2b: scen=38×2 … różnic=180 … COVER-FAIL=10`).
- Pomiar ui2b na HEAD (naprawa r5), pin web 07d2fbd72 (`git archive 07d2fbd72 gra/src gra/data`, katalog $S/pin-07d2fbd72), dwa przebiegi, logi-r7/ui2b-07d2fbd72-run1.out i -run2.out:
  - run 1 i run 2: `run-repin-ui2b: scen=192×2 kroków=1356 zrzutów=14 PIX_różnych=8 asercji_pokrycia=55/55 błędów_strony=0 różnic=1014 webVectorsSha256=08b83e89d50cefeb5d70217d612082a5ac8f5a3ee2eef85121b3bf8cd4070006`; pliki wyjściowe różnią się tylko linią `exit=… wall=…`. Wynik odtwarzalny.
  - Rozbicie różnic: ai 0 (2 kroki); merge 0 (48 sc., 210 kroków); split 166 (28 sc., 220 kroków); picker 172 (44 sc., 256 kroków); siege 668 (264 sc., 668 kroków); PIX 8 (split-20-nav i split-45-nav ×2 okna = 4; picker-0-hoplita ×2 = 2; siege-r5-e0-g0 ×2 = 2). Suma: 166 + 172 + 668 + 8 = 1014.
  - COVER 55/55 (wszystkie asercje pokrycia spełnione na webie).
  - Wnioski do K1 (ui2b, 07d2fbd72): merge i ai zgodne; split, picker, siege i PIX różne. Klasyfikacja w sekcji K1.
- Pomiar ui2d (HEAD, kod bez zmian od f60b3c2101 — potwierdzone `git diff f60b3c2101 HEAD -- src-tauri/frontend-v2/tools` pusty): logi-r6/ui2d-07d2fbd72.out — różnic=357, przypadków=797 (zgodne z logi-r3 i r6).
- Pomiar ui2e-cycles (HEAD, j.w.): logi-r6/ui2e-cycles-07d2fbd72.out — różnic=1412, przypadków=9335, approved=0 (zgodne z r3).
- node --test tools/*.test.mjs (frontend-v2), logi-r7/node-test-tools-r5.txt: tests=238, pass=233, fail=0, skipped=5, EXIT 0 (strażniki zielone).
- Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 2eb058a2` → new-code-en: 0 hit(s); 1 warning (run-repin-ui2b.mjs:151, token „Jednostk” w kluczu danych gry `units.json`, oznaczony i18n-allow, nieblokujący, pozostawiony: nazwa pola/wartości gry); exit 0.
- node --check run-repin-ui2b.mjs: OK. git diff --check: czysto.
- Cargo: nie uruchamiano (brak zmian w Rust); brak CARGO_TARGET_DIR do usunięcia. Natywnej aplikacji Tauri nie uruchamiano.

K1 — KLASYFIKACJA (stan po rundzie 5):
- ui2b, 07d2fbd72 (HEAD, wiersz tabeli w 24-obrona-r4.md):
  - split (166): PRZYCZYNA NIEUSTALONA. Przykład split-2-nav: web „Sąsiednie heksy wokół źródła” / „Docelowy heks” vs port inny układ aria-label. Port i DTO nie zbadane w tej rundzie. Nie zgadujemy.
  - picker (172): werdykt PORT (finding 2, sekcja niżej).
  - siege (668): PRZYCZYNA NIEUSTALONA (web „Machiny warsztatowe z zapisu”, port „Machiny oblężnicze”; „Atrycja: −0/turę” vs „Atrycja: brak (zapasy)”). Ta sama klasa co pkt D w 24 (tekst odstępstwa niezatwierdzony w i18n-web-divergence.json dla nagłówka machin) — potwierdzenie wymaga sprawdzenia rejestru; nie zrobione w tej rundzie.
  - PIX (8): przypisane do scen split, picker, siege (patrz wyżej); przyczyna pikselowa nieustalona.
- ui2b, 86d510c66 (703, logi-r5): merge 31 = różnica wersji webu (formatPl.ts:3 vs 07d2fbd72 formatPl.ts:2-6), siege 668, PIX 4 — bez zmian względem r4.
- ui2d (357) — rozbicie w finding 4. Klasy A-D, E z 24 bez zmian; nieustalone H, I, J, L, M z 24 pozostają nieustalone (nieprzeklasyfikowane w tej rundzie — zakres poza listą FC r4).
- level1a, level2, c4, cycles, hud-empire: pomiary z logi-r4 (pin 07d2fbd72) odtworzone w 25-final-control-r4 (FC), zgodne; klasyfikacja A-M jak w 24-obrona-r4.md.
- K1 NIE jest domknięte w całości: nieustalone wprost pozostają H (split ui2b), I (siege ui2b), J (pageerror e.target?.closest, 28 w ui2d i jsdom w cycles/hud/level2), L (level2 jsdomErrors 354, consoleErrors 150), M (moduły bez przykładowej klasyfikacji). Zgodnie z K1 są oznaczone jako nieustalone, nie zgadywane.

ODPOWIEDZI NA ZARZUTY FC r4 (25-final-control-r4.md)

1. (ui2b nieodtwarzalny na HEAD) — NAPRAW, PRZYJĘTE.
   Przyczyna: defekt harnessu, nie przypadek. Komentarz w run-repin-ui2b.mjs (od 1601496184) miał niedomknięte `/**` (:145), więc fragment :145-:189 (STARA_KOSZT, OPTS, sceny picker i siege, REGENS) nie był kodem. SCENES.length=38 = merge 24 + split 14 — dokładnie to, co zgłosił FC. Brak scen picker/siege dawał COVER-FAIL=10 (4 picker + 6 siege) i 180 różnic (split 166 + PIX 4 + COVER 10). Logi r4/r5 (scen=192) powstały przed tą edycją, więc ich liczby pozostają poprawne dla swojego kodu, ale na HEAD nie były odtwarzalne.
   Naprawa: usunięcie `/**` (odtąd `//`) + kontrola liczby scen na rodzaj z EXIT 2 (kontrola negatywna: EXIT 2, patrz TESTY). Pomiar HEAD: dwa przebiegi, scen=192×2, różnic=1014, identyczny webVectorsSha256 (logi-r7). Wiersz HEAD dodany do tabeli 24-obrona-r4.md.
   Uwaga metodyczna: pierwsza wersja kontroli (w obszarze komentarza) nie wykryłaby defektu — kontrola negatywna to wykryła; kontrolę przeniesiono do bloku głównego.

2. (P5 picker: werdykt) — PRZYJĘTE, WERDYKT ZMIENIONY NA PORT.
   Pin 07d2fbd72 (cel dispatchu) — web pokazuje i sprawdza PEŁNY koszt nowej jednostki, a nie dopłatę:
   - gra/src/main.ts:8018 `moneyCost: unit.money` gdzie `unit = unitReplaceFullCost(udef, replaceUnitMoneyCost(it.id))`;
   - gra/src/main.ts:7913-7918 `replaceUnitMoneyCost` = `unitProductionItem(...).koszt` (pełny koszt rekrutacji nowej jednostki);
   - gra/src/ui/unitReplacePicker.ts:158 „Koszt = pełna rekrutacja nowej jednostki”; :181-182 (affordable = skarb >= moneyCost); :211 (koszt = moneyCost); :229 (Za mało Pieniądza (skarb/moneyCost)).
   Port (frontend-v2): src-tauri/frontend-v2/src/ui/unitReplacePicker.ts:29 (reguła dopłaty `opts.skarb >= o.surcharge`), :170 (affordable = o.affordable && !blockedReason), :194-195 (koszt = surcharge).
   Wniosek: na 07d2fbd72 port nie odwzorowuje webu (luka względem celu), właściciel D3/D6. Semantyka dopłaty portu odpowiada webowi 86d510c66 (gra/src/ui/unitReplacePicker.ts:143 tego pinu: „Dopłata = koszt nowej − koszt starej”) — to różnica wersji webu i nie usprawiedliwia portu na 07d2fbd72.
   Fixture harnessu (run-repin-ui2b.mjs:222-229, moneyCost = surcharge + stara) nie jest dowodem i nie została zmieniona: modeluje wejście portu. Różnice picker (172) są prawdziwe po stronie portu.

3. (tabela w 24 i 22) — PRZYJĘTE. Dodano wiersz ui2b HEAD z pinem 07d2fbd72 i logami r7 do tabeli 24-obrona-r4.md; w 22-operator-r4.md dodano punkt o ui2b z pinem.

4. (ui2d: 2 nierozpisane różnice, linie 674-676) — PRZYJĘTE, ROZBITE.
   Rozbicie 357 (logi-r6/ui2d-07d2fbd72.out, run-repin-ui2d.mjs):
   - grupy 327 (linia 662: hex 120, unit 10, css 1, bm 15, building 160, improvement 20, improvementCopy 1, pb 0);
   - pageerror/console.error 28 (linia 700; web „e.target?.closest is not a function”, strona WEB pinu);
   - PIX RÓŻNY 2 (linia 692): scena `hex+unit` 1280×720 i 360×640 (run-repin-ui2d.mjs:567-586: dwa tooltipy hex — imp:kamieniolom@gory era 3, multi:tartak+oboz — i karta jednostki). Te same panele co grupy hex i unit; przyczyna pikselowa nieustalona (nie analizowano pikseli).
   Linie 674-676 (missing/stillThere/failedAsserts): wkład 0 — MARKERS 16/16 (1 NIE_DOTYCZY jawnie), brak stillThere, ASSERT OK 2/2, brak ASSERT FAIL. FC wskazał je błędnie jako źródło 2 różnic.
   Suma: 327 + 28 + 2 = 357.

5. (5 pominiętych testów, skipped=5) — PRZYJĘTE, WYJAŚNIONE, NIE USUWANE.
   Źródło: tools/testdata-gen.test.mjs (skipReason, :182-189), rejestr tools/testdata-gen.registry.json.
   - 2 × tryb three/browser bez CIV_TESTDATA_EXTERNAL=1: gen-battle-bars (battle-bars.json) i gen-mouse-buttons (mouse-buttons.json). Pomijane lokalnie celowo; CI ustawia CIV_TESTDATA_EXTERNAL=1 w kroku po instalacji Playwright (.github/workflows/frontend-v2.yml:359-363).
   - 3 × tryb excluded: gen-battle-layer, gen-battle-minimap, gen-battle-panels. Wejście pochodzi z pliku zapisanego przez test cargo (CIV_BATTLE_LAYER_WRITE / CIV_BATTLE_MINIMAP_WRITE / CIV_BATTLE_PANELS_WRITE w src-tauri/src/gpu3d/siege_tests.rs); bez uruchomienia cargo nie ma wejścia. Pominięcie jest zamierzone i raportowane przez node jako SKIP, nie jako pass.
   Nie uruchamiano wariantu z CIV_TESTDATA_EXTERNAL=1 ani testów cargo (poza zakresem i bez potrzeby dla tej klasyfikacji).

6. (zarzuty 1, 2, 3, 4, 6, 7, 8) — PRZYJĘTE, bez dalszej akcji (jak w FC r4).

BLOKADY:
- K1 niedomknięte dla: H (ui2b split, 166), I (ui2b siege, 668 — w tym pkt D z 24: nagłówek machin, brak wpisu w rejestrze odstępstw), J (pageerror/jsdom `e.target?.closest`), L (level2 jsdom/console), M (moduły bez przykładowej klasyfikacji), PIX ui2b (8) i PIX ui2d hex+unit (2) — przyczyny pikselowe nieustalone.
- Picker (172) — werdykt PORT, ale właściciel D3/D6 musi przyjąć lukę portu (przelicznik pełnej rekrutacji zamiast dopłaty) do backlogu; nie jest decyzją człowieka — web rozstrzyga.
- DO DECYZJI CZŁOWIEKA: brak nowych. (Pkt D z 24 — zatwierdzić odstępstwo „Machiny …” czy ujednolicić — nadal czeka; nie blokuje harnessu.)

RUNDY: 5/10 (runda 5 = poprawka zarzutów FC r4; bez zużycia limitu na decyzję właściciela).
Ostatni werdykt: FC r4 — FAIL (finding 1 i 2; reszta przyjęta).
Decyzja wymagana: brak.

NASTĘPNY KROK: Evaluator r5 i Final Control r5 — sprawdzić commit tej rundy (naprawa run-repin-ui2b.mjs, kontrola negatywna, logi-r7 z dwoma przebiegami, tabela w 24, klasyfikacja P5 → PORT). Jeśli FC uzna K1 za wymagające domknięcia H/I/J/L/M, runda 6: split i siege ui2b (DOM siegeDto i nagłówek machin, rejestr odstępstw), pageerror `e.target?.closest` (pin vs port), przeklasyfikowanie M.

DEPLOY/PUSH: NIE WYKONANO
