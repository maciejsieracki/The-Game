STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOMENTARZE-K08B-LINIE-20270101
GOAL: Poz. 230 — nieaktualne numery linii pinu 9b019a7d8 w komentarzach harnessów K08B skorygowane; tylko komentarze i etykiety sprawdzeń; wyniki harnessów i verify-k08b-copies bez zmiany przed/po; diff check czysty; bramka języka 0 trafień.
ZMIANY/COMMIT: Commit obrony 62cd53d678634075936d2628342a6274d3e3baa5 (na 923bc9fe68c05dbdb5c88510a444d50bccff1fc0, gałąź claude-wip/d5-k8ln, worktree wt-k8ln). Zmiana: tylko `src-tauri/frontend-v2/tools/dom-harness/run-k08b-rail.mjs` (2 linie: etykiety sprawdzeń rail.horiz.count i rail.horiz.class). Allowlista zachowana. Bez push, merge, PR. gra/ nietknięte. Raporty Operatora i Evaluatora (10-, 11-) pozostają niescommitowane. Uwaga: trailery commita wg nagłówka atrybucji sesji (Co-Authored-By: Claude Haiku 5.5), a nie wg linii z dispatchu (Claude <noreply@anthropic.com>); do decyzji orkiestratora, jeśli wymagana jest wersja z dispatchu.
TESTY:
- Baza 6038e763699e6f99cc717fc1489d1b537623fc6c (worktree tymczasowy, usunięty) i commit 62cd53d6, te same piny: pin pełny (`git archive 9b019a7d8 gra/src gra/data`) i pin minimalny (tylko gra/src/ui/cityPanel.ts) dały te same wyniki.
- run-k08b-rail: PRZED 87 porównań, 0 różnic, rc=0; PO 87, 0 różnic, rc=0.
- run-k08b-title: PRZED 34/34 zgodnych; PO 34/34 zgodnych.
- run-k08b-title-pin: PRZED 65/65; PO 65/65.
- verify-k08b-copies --batch rail / title / owned / purchase: PRZED OK x4; PO OK x4.
- mutate-k08b-rail (PRZED 6038e763, 2 przebiegi): 23 mutacje, 22 zabite, 1 równoważna (scale-const, EQUIV), 0 nieoczekiwanych. PO 923bc9fe (2 przebiegi) i PO 62cd53d6 (1 przebieg): ten sam wynik 22/1/0. Patrz ustalenie 1.
- Bramka języka `node tools/i18n/check-new-code-en.mjs --base 6038e763699e6f99cc717fc1489d1b537623fc6c --head HEAD` (na 62cd53d6): 0 trafień, 0 ostrzeżeń, 51 linii w zakresie w 5 plikach, allowed 7, exit 0.
- `git diff --check 6038e763 62cd53d6`: czysto.
- Cargo: nie uruchamiano (brak bramki Rust w tym temacie); brak CARGO_TARGET_DIR do usunięcia.
BLOKADY: Brak blokad technicznych.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (R1, ponowna ocena) weryfikuje commit 62cd53d6 i ten raport; poprawki z odpowiedzi 1-4 są w kodzie lub w raporcie (K1 — tabela poniżej).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora (11-evaluator-r1.md)

1. PRZYJMUJĘ, w części dotyczącej liczb. Poprawne wyniki mutate-k08b-rail na czystym pinie: PRZED (baza 6038e763) i PO (923bc9fe, 62cd53d6) = 22 zabite, 1 równoważna (scale-const, EQUIV), 0 nieoczekiwanych. Raport Operatora „23 zabite, 0 równoważnych” jest błędny. Nie odtworzono 23/0 w żadnym poprawnym przebiegu.
   Przyczyna (udokumentowana): `mutate-k08b-rail.mjs` liczy każdy exit 1 jako ZABITA (`e.status === 1 ? 'ZABITA' : ...`). Harness z nieistniejącym `--tmp-dir` kończy się crashem mkdtemp z kodem 1 (probe: rc=1, `node:fs ... binding.mkdtemp`), więc brakujący katalog daje fałszywe zabicia. Moje wstępne przebiegi z takim katalogiem dały 23/0 (na HEAD i na bazie). Gdy katalog istniał, wynik wracał do 22/1. Czy Operator miał ten sam błąd, nie da się sprawdzić bez jego logu. Słabość mutate (crash liczony jako zabicie) nie była naprawiana w tej rundzie: zmiana kodu wykonawczego wykracza poza K2 (tylko komentarze). Zgłaszam jako notatkę do osobnego tematu.
   Scale-const: mutacja jest faktycznie równoważna. Gałąź `else if (iconPx > 0)` (pin :11969) jest nieosiągalna: iconPx jest niezerowe tylko przy vertical, a gałąź vertical (pin :11965-11967) stoi wcześniej w łańcuchu. Etykieta „iconPx branch dead in pin” jest zgodna z tym; przy pierwotnej wersji (pin :11616/:11629) była błędna, w HEAD już poprawna.
   Dowód: `git show 9b019a7d8:gra/src/ui/cityPanel.ts` linie 11952, 11965-11969; mutate-k08b-rail.mjs:55 (flaga true, bez zmiany).

2. PRZYJMUJĘ. Pełna tabela K1 poniżej (plik, miejsce, stary numer, poprawny numer na pinie 9b019a7d8, treść). Wszystkie numery sprawdzone na pinie (`git show 9b019a7d8:gra/src/ui/cityPanel.ts`). Poprawki w 923bc9fe, brak zmian w kodzie wykonawczym.

3. PRZYJMUJĘ, naprawione w 62cd53d6. `run-k08b-rail.mjs:178`: `cityPanel.ts:11954 items.length (loop)` → `cityPanel.ts:11953 for (const item of items) -> items.length`. Pin 11953 = `  for (const item of items) {`; 11954 = `const btn = el('button', ...)`. Stary numer w bazie 6038e763 to 11956; w 923bc9fe 11954. Oba błędne.

4. PRZYJMUJĘ, naprawione w 62cd53d6. `run-k08b-rail.mjs:176`: `cityPanel.ts:11950 railCls` → `cityPanel.ts:11948-11950 railCls`. Pin 11948 = `const railCls = vertical`, 11950 = `: 'civ-v-icon-rail';`.

## K1 — tabela plik:linia (stary → poprawny na pinie 9b019a7d8)

Stary = numer w bazie 6038e763 (dla 923bc9fe podano w nawiasie, gdy różni się od bazy). Treść z `git show 9b019a7d8:gra/src/ui/cityPanel.ts`.

| # | Plik | Miejsce | Stary → poprawny | Treść linii poprawnej (pin) |
|---|------|---------|------------------|-----------------------------|
| 1 | k08b-subs.mjs | komentarz zakresu renderCityIconRail | 11986 → 11985 | `}` (zamknięcie funkcji; 11986 pusta) |
| 2 | mutate-k08b-rail.mjs:55 | etykieta scale-const | :11616 + :11629 → :11952 + :11969 | 11952 `const iconPx = vertical && !w3Medallions ? Math.round(scalePx * ...) : 0;`; 11969 `} else if (iconPx > 0) {` |
| 3 | mutate-k08b-rail.mjs:56 | komentarz ścieżki klik/hover paska Budynki | :9287-9291 → :9607-9611 | 9287-9291 = pętla `for (const it of units)` w renderPurchasableUnits; 9607-9611 = click + attachHoverDetail paska |
| 4 | run-k08b-rail.mjs:176 | rail.horiz.class | 11950 → 11948-11950 | 11948 `const railCls = vertical`; 11950 `: 'civ-v-icon-rail';` |
| 5 | run-k08b-rail.mjs:178 | rail.horiz.count | 11956 (923: 11954) → 11953 | `  for (const item of items) {` |
| 6 | run-k08b-rail.mjs:179 | rail.horiz.on | 11958 (923: n/d) → 11954 | `const btn = el('button', \`civ-v-icon-btn${activeCityPanelTab === item.id ? ' on' : ''}\`);` |
| 7 | run-k08b-rail.mjs:180 | rail.horiz.pressed | 11961 → 11958 | `btn.setAttribute('aria-pressed', ...)` |
| 8 | run-k08b-rail.mjs:181 | rail.horiz.label | 11960 → 11956-11957 | `btn.title = item.title;` / `btn.setAttribute('aria-label', item.title);` |
| 9 | run-k08b-rail.mjs:182 | rail.horiz.type | 11959 → 11955 | `btn.type = 'button';` |
| 10 | run-k08b-rail.mjs:183 | rail.horiz.glyph | 11963 → 11960 | `glyph.innerHTML = cityRailIconHtml(item.iconId);` |
| 11 | run-k08b-rail.mjs:184 | rail.horiz.noStyle | 11973-11979 → 11969-11972 | `} else if (iconPx > 0) {` + ustawienia fontSize/width/height |
| 12 | run-k08b-rail.mjs:189 | rail.vert.glyph24 | 11970-11972 → 11966-11967 | `glyph.style.width = '24px';` / `glyph.style.height = '24px';` |
| 13 | run-k08b-rail.mjs:194 | rail.w3.glyph26 | 11966-11969 → 11962-11963 | `glyph.style.width = '26px';` / `glyph.style.height = '26px';` |
| 14 | run-k08b-rail.mjs:196 | komentarz klik na nieaktywną | :11984-11987 → :11975-11981 | `btn.addEventListener('click', () => {` ... `});` |
| 15 | run-k08b-rail.mjs:201 | rail.click.inactive.calls | 11981-11983 → 11977-11979 | `clearGarrisonPanel();` / `activeCityPanelTab = item.id;` / `rerender();` |
| 16 | run-k08b-rail.mjs:202 | rail.click.inactive.tab | 11982 → 11978 | `activeCityPanelTab = item.id;` |
| 17 | run-k08b-rail.mjs:203 | komentarz klik na drugi element | :11646 → :11978 | `activeCityPanelTab = item.id;` (11646 to `rerender();` w innym handlerze listy budowy) |
| 18 | run-k08b-rail.mjs:208 | rail.click.second.tab | 11982 → 11978 | `activeCityPanelTab = item.id;` |
| 19 | run-k08b-rail.mjs:209 | komentarz klik na aktywną | :11644 → :11976 | `if (activeCityPanelTab !== item.id) {` (11644 to `next[i] = a;` w innym handlerze) |
| 20 | run-k08b-rail.mjs:214 | rail.click.active.noop | 11980 → 11976 | `if (activeCityPanelTab !== item.id) {` |
| 21 | run-k08b-rail.mjs:226 | left.rail.class | 11133 → 11132 | `renderCityIconRail(iconMount, CITY_PANEL_ICONS_LEFT, true, true);` |
| 22 | run-k08b-rail.mjs:227 | left.rail.count | 11133 → 11132 (definicja :11890) | wywołanie j.w.; `const CITY_PANEL_ICONS_LEFT ...` w 11890 |
| 23 | run-k08b-rail.mjs:237 | footer.btn | 11046 → 11045 | `<button ... data-city-exit title="Wróć na mapę świata (Esc)">` |
| 24 | run-k08b-rail.mjs:238 | footer.hint | 11050 → 11049 | `<span class="civ-v-exit-foot-hint">Esc — szybkie zamknięcie</span>` |
| 25 | run-k08b-rail.mjs:239 | footer.label | 11049 → 11047 | `<span>Wróć na mapę</span>` |
| 26 | run-k08b-rail.mjs:241 | footer.click.calls | 11051 → 11050 | `wrap.querySelector('[data-city-exit]')?.addEventListener(...closeCityView(onClose))` |
| 27 | run-k08b-rail.mjs:250 | chrome.stack | 11393 → 11394 | `<div class="civ-v-map-bottom-stack">` |
| 28 | run-k08b-rail.mjs:252 | chrome.hint | 11402 → 11400 | `<span class="civ-v-exit-foot-hint">Esc — szybkie wyjście</span>` |
| 29 | run-k08b-rail.mjs:253 | chrome.center.ids | 11404-11407 → 11402-11405 | `<div id="cs-okolica-center" ...>` i id cs-okhead-ux / cs-oktoolbar-ux / cs-okmode |
| 30 | run-k08b-rail.mjs:254 | chrome.aux.hidden | 11410 → 11408 | `<div id="cs-okolica-aux" hidden aria-hidden="true">` |
| 31 | run-k08b-rail.mjs:255 | chrome.aux.children | 11411-11414 → 11409-11412 | cs-oksurowce / cs-okolica / cs-okstats / cs-okhint |
| 32 | run-k08b-rail.mjs:256 | chrome.stats.class | 11413 → 11411 | `<div id="cs-okstats" class="okstats is-collapsed">` |
| 33 | run-k08b-rail.mjs:258 | chrome.click | 11415 → 11414 | `mount.querySelector('#civ-v-map-close')?.addEventListener(...)` |
| 34 | run-k08b-rail.mjs:261 | nagłówek withW4TabCard | :11987-12003 → :11987-12002 | `function withW4TabCard(` ... `}` |
| 35 | run-k08b-rail.mjs:267 | w4.scroll.card | 11992 → 11994 | `const cardCls = opts?.scrollable ? 'civ-w4-tab-card civ-w4-tab-card--scroll' : ...` |
| 36 | run-k08b-rail.mjs:268 | w4.id | 11993 → 11996 | `if (id) card.id = id;` |
| 37 | run-k08b-rail.mjs:269 | w4.body | 11995-11996 → 11997-11998 | `const bodyCls = ...` / `const body = el('div', bodyCls);` |
| 38 | run-k08b-rail.mjs:270 | w4.body.parent | 11998 → 11999 | `card.appendChild(body);` |
| 39 | run-k08b-rail.mjs:274 | w4.plain.card | 11992 → 11994 | linia cardCls j.w. |
| 40 | run-k08b-rail.mjs:275 | w4.plain.noid | 11993 → 11996 | `if (id) card.id = id;` |
| 41 | run-k08b-rail.mjs:276 | w4.plain.body | 11995 → 11997 | `const bodyCls = ...` |
| 42 | run-k08b-rail.mjs:285 | owned.cfg-undef.label | 9596 → 9599 | `bar.setAttribute('aria-label', \`Budynki w mieście (${count}) — pokaż szczegóły\`);` (count = built?.length ?? 0 z 9596) |
| 43 | run-k08b-rail.mjs:286 | owned.type | 9597 → 9598 | `bar.type = 'button';` |
| 44 | run-k08b-rail.mjs:287 | owned.chev | 9610 → 9604-9605 | `chev.textContent = 'ℹ szczegóły';` |
| 45 | run-k08b-rail.mjs:288 | owned.left.text | 9604 → 9601 | `left.innerHTML = ...<span>Budynki w mieście (${count})</span>` |
| 46 | run-k08b-rail.mjs:289 | owned.left.style | 9605 → 9602 | `left.style.cssText = 'display:inline-flex;...';` |
| 47 | run-k08b-rail.mjs:344 | scale.vertical.unchanged | 11970 → 11965-11967 | gałąź `} else if (vertical) {` z 24px |
| 48 | run-k08b-title.mjs:144 | komentarz V1 resolveDetailSideHint | 11607-11611 → 11848-11852 | `function resolveDetailSideHint(mount: HTMLElement)` ... `}` |
| 49 | run-k08b-title.mjs:149 | komentarz V2 DOM appendSectionTitleWithDetails | 11618-11627 → 11858-11868 | `const head = el('div', 'ptitle');` ... `mount.appendChild(head);` |
| 50 | run-k08b-title.mjs:168 | komentarz V3 attachInteractiveDetail | 11628-11631 → 11869-11872 | `attachInteractiveDetail(infoLink, buildDetail, {` ... `});` |
| 51 | run-k08b-title-pin.mjs:96 | nagłówek bundla (hash pina, nie numer linii) | „86d510c66” → „9b019a7d8” | tekst nagłówka generowanego bundla |

Numery zakresów użytych w harnessach i niezmienione w tym temacie, również sprawdzone na pinie: k08b-subs.mjs:31-32 (11848-11852, 11854-11873), k08b-subs.mjs:45-46 (renderBuildingsOwned 9504-9575, renderBuildingsOwnedRightPanel 9661-9677), k08b-subs.mjs:77 (renderPurchasableUnits 9195-9292), run-k08b-rail.mjs:217 (11125-11133), :230 (11042-11052), :245 (11392-11415), :279 (9593-9613), run-k08b-title-pin.mjs:96 (922-929, 11848-11852, 11854-11873). Wszystkie zgodne z pinem.

Znaczniki `// i18n-allow` (7 linii, run-k08b-rail.mjs:238-239, 252, 285, 287, 288): pozostają. Dotyczą polskiego tekstu z pinu użytego jako oczekiwany wynik testu. Orkiestrator decyduje o PASS-WITH-NOTES lub osobnym tematem.

DO DECYZJI CZŁOWIEKA: brak.
