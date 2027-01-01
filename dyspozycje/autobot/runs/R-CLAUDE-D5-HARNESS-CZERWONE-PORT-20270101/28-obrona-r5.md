STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224: harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles: na pinie web 07d2fbd72 ustalić, czy różnice to port czy harness; luki portu spisać z właścicielem (D3/D6).

ZMIANY/COMMIT:
- Obrona r5 (Obrona, runda 5/10) na gałęzi claude-wip/d5-hcz, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hcz. Baza: 1c0d9fd3f3a3d2752492b298c0a1f11c3bb2ae86. SHA commita tej rundy: pole commit w StructuredOutput.
- Kod (tylko komentarze, bez zmiany wykonania):
  - src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2b.mjs:147-148 — usunięte odwołanie do rundy („Round 5 fix”), opis zachowania: niedomknięty `/**` wycinałby sceny picker i siege, kontrola liczby scen kończy z kodem 2 (zarzut 7).
  - run-repin-ui2b.mjs:223-229 — komentarz pickera przepisany: usunięte „ASSUMPTION NOT CONFIRMED”; kierunek PORT wynika z kodu webu (gra/src/ui/unitReplacePicker.ts:22-23, :158, :181-183, :211; gra/src/main.ts:8018 `moneyCost: unit.money`); fixture `moneyCost = surcharge + STARA_KOSZT` (gra/data/units.json:8, Wojownik = 5) działa tylko po stronie web (kod :230); wielkość różnic picker zależy od fixture (zarzut 4).
  - run-repin-ui2b.mjs:511 — komentarz kontroli liczby scen opisuje zachowanie („makes the run exit with code 2”), bez „negative control” (zarzut 7).
- Raport 26-operator-r5.md (poprawki w miejscach wskazanych przez zarzuty): linia 23 (odwołanie do r3 i 86d510c66), linia 25 (:151 → :152, status ostrzeżenia), linia 54 (fixture: :230, web-only; kierunek vs wielkość), nowa sekcja „K1 — UZUPEŁNIENIE (obrona r5)” przed „ODPOWIEDZI NA ZARZUTY FC r4” (tabela obu pinów z źródłami, rozbicie ui2e-cycles na obu pinach, przypisanie grup ui2d, nota o ui2b r3 vs r5).
- Nie zmieniano: asercji, progów, src/** (port), Rust, gra/, .github/**, tools/i18n-web-divergence.json, logów (logi-r*/), untracked 11-evaluator-r1.md i 27-evaluator-r5.md (nie są moje; nie dodawane do commita).
- Diff kodu: `git diff -U0` run-repin-ui2b.mjs — wyłącznie linie komentarzy.

TESTY:
- node --check src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2b.mjs: OK.
- git diff --check: czysto (DIFFCHECK_OK).
- Bramka języka `node tools/i18n/check-new-code-en.mjs --base 2eb058a2ce4a555fb11b36bd77206b93ed2634a3` (korzeń repo): new-code-en: 0 hit(s); 1 warning (run-repin-ui2b.mjs:152, token „Jednostk”); allowed 2; exit 0.
- node --test tools/*.test.mjs (src-tauri/frontend-v2, po zmianie): tests 238, pass 233, fail 0, skipped 5, EXIT 0 (wynik w scratchpad/hcz-r5-nodetest.txt).
- Pomiary harnessów NIE powtarzane: zmiana jest tylko w komentarzach (diff potwierdza), wykonanie bez zmian. Liczby w tabelach pochodzą z logów i z pomiaru Evaluatora r5 (27-evaluator-r5.md).
- Cargo: nie uruchamiano (brak zmian w Rust); brak CARGO_TARGET_DIR do usunięcia. Natywnej aplikacji Tauri nie uruchamiano.

ODPOWIEDZI NA ZARZUTY EVALUATORA r5 (27-evaluator-r5.md, zarzuty 1–7)

1. PRZYJMUJĘ — ui2e-cycles na obu pinach z rozbiciem i werdyktem (26, sekcja „K1 — UZUPEŁNIENIE”):
   - 86d510c66 = 78 różnic, wszystkie w diplomacyTradeBasket.ts (logi-r3/ui2e-cycles-86d510c.out; Audience 0, Negotiation 0). Przyczyna U1 = F (dryf wersji webu, odmiana „tury/tur”): pin gra/src/ui/formatPl.ts:3 (uproszczona odmiana), port CLDR (zgodny z 07d2fbd72 formatPl.ts:2-6). Dowód: przykład koszyk#41, logi-r3/ui2e-cycles-86d510c.out:6-7 („przez 22 tur” pin vs „przez 22 tury” port). Zakres: dowód dla 5 przykładów z jednej sceny; pozostałe 73 rekordy: PRZYCZYNA NIEUSTALONA.
   - 07d2fbd72 = 1412 = Audience 186 + Basket 1226. Przyczyna U2 = PORT (kandydat): elementy web obecne tylko na 07d2fbd72 — `cdb-res-mode-hint` (gra/src/ui/diplomacyTradeBasket.ts:1444) i `da-war-cap-note` (gra/src/ui/diplomacyAudience.ts:678 CSS, :1276 span). Na 86d510c66 i edb8fb56: 0 trafień (git grep); w src-tauri/frontend-v2/src: 0 trafień (git grep HEAD). Przykłady: koszyk (akapit „Jednorazowo — nie pojawi się w Aktywnych traktatach” tylko po stronie pin), audiencja#0 (`.da-war-cap-note`). Skok koszyka 78 → 1226 wynika z U2, nie z U1. Właściciel D3/D6. Pełny rozkład 1412 rekordów: PRZYCZYNA NIEUSTALONA.

2. PRZYJMUJĘ — grupy ui2d przypisane do klas (logi-r6/ui2d-07d2fbd72.out; suma 120+10+1+15+160+20+1 = 327):
   - building 160 → B (PORT): przykład #0 web `"key":"top5"` (gra/src/ui/entityCards/buildingAdapter.ts:109-111); port src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:120, :132-133 (top3). Dowód przykładowy, per-rekord nie zrzucono.
   - hex 120, unit 10, css 1, bm 15, improvement 20, improvementCopy 1 (razem 167) → M (NIEUSTALONA): hexContextTooltip, preBattle (stos jednostek, CSS .sp-unit-stack-bar), buildModeHud, improvementAdapter (ta sama klasa co c4 improvementAdapter 22, M). Port nie zbadany.
   - pageErrors 28 → J (NIEUSTALONA). PIX hex+unit 2 → M (NIEUSTALONA).
   - Dopisano do tabeli K1 w 26.

3. PRZYJMUJĘ — obecny pin: edb8fb56 (src-tauri/frontend-v2/tools/pin-manifest.json:2 `"pin": "edb8fb56"`) dla level1a, level2, c4, cycles, hud-empire; dla ui2b/ui2d/ui2e-cycles obecny pin = 86d510c66 (logi-r4/run-ui2b-86.sh; logi-r3/ui2e-cycles-86d510c.out). Tabela w 26 z trzema kolumnami pinów i źródłem każdej wartości:
   - edb8fb56 (kod r3, NIE przemierzone): level1a 210 (logi-r3/level1a-edb8fb56.out:78), level2 473 (:135), c4 22 (c4-edb8fb56.out:49), cycles 2731 (cycles-edb8fb56.out:83), hud-empire 842 (hud-empire-edb8fb56.out:55).
   - 07d2fbd72: level1a 153 (pomiar Evaluatora r5 i logi-r4/level1a-07d2fbd72.out:81), level2 682 (logi-r4:162), c4 1005 (logi-r4:163), cycles 1408 + approved 4 (logi-r4:80), hud-empire 825 (logi-r4:40) — z logów r4.
   - Zastrzeżenie: liczby przypadków różnią się między kolumnami (cycles 6394 vs 6448, level2 1784 vs 1798, c4 1649 vs 1670, hud 927 vs 925) — kolumny NIE są bezpośrednio porównywalne bez ponownego pomiaru na tym samym kodzie; tego pomiaru nie wykonano w r5.

4. PRZYJMUJĘ — opis fixture poprawiony: transformacja moneyCost działa tylko po stronie web (run-repin-ui2b.mjs:230 `U.side === 'web' ? ... moneyCost: o.surcharge + sc.stara : ... affordable: sc.skarb >= o.surcharge`); port dostaje surcharge. Zdanie w 26 (linia 54) poprawione, zakres :230 zamiast :222-229. Komentarz :223-229 przepisany: usunięto „ASSUMPTION NOT CONFIRMED”; kierunek PORT wynika z kodu webu (unitReplacePicker.ts:22-23, :181-183; main.ts:8018); wielkość 172 różnic zależy od fixture i STARA_KOSZT=5 (units.json:8). Na 86d510c66 picker = 0 różnic (logi-r5/ui2b-86d510c66.out: 703 = merge 31 + split 0 + picker 0 + siege 668 + PIX 4), co potwierdza, że przy formule „nowy − stary” (unitReplacePicker.ts:143 tego pinu) fixture nie generuje różnic picker.

5. PRZYJMUJĘ — zmiana harnessu między r3 a r5 opisana w 26 (sekcja „ui2b 07d2fbd72: r3 (1006) vs r5/r7 (1014)”). Przyczyna (udokumentowana w historii commitów): kod r3 = d6cc431792, web dostaje `moneyCost: o.surcharge` (run-repin-ui2b.mjs:215 w tym commicie); 9138af4a74 zmienił na `o.surcharge + sc.stara` (:216, STARA 30); 1601496184 ustawił STARA 5 (:229). Dowód liczbowy: picker 164 (logi-r3/ui2b-07d2fbd72.out) vs 172 (logi-r7/ui2b-07d2fbd72-run1.out); delta +8 = cała różnica 1006 → 1014 (ai, merge, split 166, siege 668, PIX 8 bez zmian). Hash webVectorsSha256 d6577fbf… vs 08b83e89… różni się, bo hash liczony z wektorów web (run-repin-ui2b.mjs:588), a wektory picker zmieniły się (PNG picker-0-hoplita 197702 B vs 197209 B). Wniosek: ui2b r3 nie jest porównywalne z r5/r7; pin 07d2fbd72 ten sam.

6. PRZYJMUJĘ numer linii (ostrzeżenie jest w run-repin-ui2b.mjs:152, nie :151; poprawione w 26, linia 25). ODRZUCAM potrzebę przeniesienia markera: dowód z bramki — tools/i18n/check-new-code-en.mjs:1332 (komentarz „A warning needs no dispensation”) i :1043 (`severity === 'warn' ? 2 : 1`): `i18n-allow` dopuszcza wyłącznie blokady (hits), ostrzeżenie nie jest dopuszczane markerem niezależnie od miejsca. Token „Jednostk” to klucz pola w gra/data/units.json (`u.Jednostka`, :152), którego nie wolno zmienić w harnessie. Bramka: 0 trafień, exit 0. Ostrzeżenie zaakceptowane i opisane w 26 (linia 25). Nie jest to decyzja człowieka: gate tego nie blokuje według własnej reguły.

7. PRZYJMUJĘ — komentarze opisują zachowanie, nie rundę: run-repin-ui2b.mjs:147-148 (dawne „Round 5 fix” zastąpione opisem efektu niedomkniętego `/**`) i :511 (dawne „negative control” zastąpione opisem: scena pominięta → kod 2). Dowód: `grep -n -i "round\|negative" run-repin-ui2b.mjs` po zmianie — brak trafień dotyczących rundy (jedyne trafienie „round” to Math.round, :201, :528).

BLOKADY:
- K1 niedomknięta (jak w r4) dla: H (split ui2b, 166 na 07d2fbd72; 0 na 86d510c66 — różnica pojawia się z web-pin drift; element nieustalony), I (siege ui2b, 668 na obu pinach — port–web niezależnie od pinu; nieustalony), J (pageErrors `e.target?.closest`, 28), L (level2 jsdom 354 / console 150), M (hex, unit, css, bm, improvement, improvementCopy, PIX; moduły bez przykładowej klasyfikacji), U1 pozostałe 73 rekordy 86d510c, U2 pełny rozkład 1412 rekordów, K (c4 jsdom canvas — wpływ na diffs nieustalony).
- Pomiar edb8fb56 tylko z logów r3 (kod r3); brak ponownego pomiaru na HEAD.
- Picker (172) — werdykt PORT (kierunek), wielkość zależy od fixture; właściciel D3/D6 przyjmuje lukę portu (przelicznik pełnej rekrutacji zamiast dopłaty; port ftl: locales/pl/ui-panels.ftl:130 „Dopłata = koszt nowej − koszt starej”).
- DO DECYZJI CZŁOWIEKA: pkt D z r4 (odstępstwo tekstu „Machiny …” w tools/i18n-web-divergence.json: zatwierdzić czy ujednolicić z webem). Nie blokuje harnessu.

RUNDY: 5/10 (runda 5 = obrona zarzutów Evaluatora r5; bez zużycia limitu na decyzję właściciela).
Ostatni werdykt: Evaluator r5 — FAIL (zarzuty 1–7 w tej rundzie).
Decyzja wymagana: nie (poza pkt D z r4, nieblokującym).

NASTĘPNY KROK: Evaluator r6 i Final Control — sprawdzić commit tej rundy: (a) tabele K1 w 26 (sekcja „K1 — UZUPEŁNIENIE”), (b) komentarze run-repin-ui2b.mjs:147-148, :223-229, :511 (tylko komentarze), (c) bramka języka 0 trafień. Jeśli FC uzna K1 za wymagające domknięcia H/I/J/L/M/U2, runda 6: zrzut wszystkich rekordów (split, siege, ui2e-cycles 1412, ui2d hex/unit/bm/improvement) i klasyfikacja jsdom `e.target?.closest`.

DEPLOY/PUSH: NIE WYKONANO
