STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOMENTARZE-K08B-LINIE-20270101
GOAL: Poz. 230 — nieaktualne numery linii pinu 9b019a7d8 w komentarzach harnessów K08B skorygowane; tylko komentarze i etykiety sprawdzeń; wyniki harnessów i verify-k08b-copies bez zmiany; diff check czysty; bramka języka 0 trafień. Runda 2: naprawa ustaleń 1–4 Final Control R1.
ZMIANY/COMMIT:
- Kod (zakres R2 bez zmian kodu wykonawczego): commit 62cd53d678634075936d2628342a6274d3e3baa5 (gałąź claude-wip/d5-k8ln, worktree wt-k8ln), już na HEAD; zmienia run-k08b-rail.mjs (etykiety rail.horiz.count :178 → 11953, rail.horiz.class :176 → 11948-11950).
- Raport R2 i korekta raportu R1 (10-operator-r1.md) — commit R2 z tej rundy, wyłącznie pliki: `dyspozycje/autobot/runs/R-CLAUDE-D5-KOMENTARZE-K08B-LINIE-20270101/10-operator-r1.md` i `.../14-operator-r2.md`. Pełny SHA tego commita podaje pole `commit` wyniku.
- Pliki 11-, 12-, 13- (Evaluator, Obrona, Final Control R1) nie są dodawane do commita (nie są moje).
- Allowlista kodu: src-tauri/frontend-v2/tools/dom-harness/*k08b* (k08b-subs.mjs, mutate-k08b-rail.mjs, run-k08b-rail.mjs, run-k08b-title.mjs, run-k08b-title-pin.mjs) + katalog runu. gra/: 0 linii różnicy względem bazy 6038e763. Bez push, merge, PR; worktree tematu nie usunięty.

ODPOWIEDZI NA USTALENIA FINAL CONTROL R1:
1. NAPRAWIONE. Liczby mutate-k08b-rail: 23 mutacje, 22 zabite, 1 równoważna (scale-const, EQUIV), 0 nieoczekiwanych. Zweryfikowane ponownie w R2 na 62cd53d678 z istniejącym --tmp-dir (exit 0), oraz na bazie 6038e763 (zgodnie z Obroną R1). W 10-operator-r1.md pozycja „23 zabite, 0 równoważnych” jest zastąpiona korektą z przyczyną (błędny --tmp-dir → exit 1 z mkdtemp liczony jako zabicie).
2. NAPRAWIONE. Pełna tabela K1 (51 pozycji) jest niżej w tym raporcie. Każdy numer „poprawny” sprawdzony w R2 przez `git show 9b019a7d8:gra/src/ui/cityPanel.ts` (plik pin zapisany w scratchpad), każdy numer „stary” porównany z `git diff 6038e763 HEAD`.
3. NOTA, nie naprawiana (pre-existing, poza K1–K3): mutate-k08b-rail.mjs:83 liczy każdy exit 1 jako ZABITA, także błąd uruchomienia. Wymaga zmiany kodu narzędzia, wykracza poza K2 (tylko komentarze); proponowany osobny temat.
4. NAPRAWIONE w 62cd53d678 (zweryfikowane): run-k08b-rail.mjs:178 wskazuje `cityPanel.ts:11953 for (const item of items)`; run-k08b-rail.mjs:176 wskazuje `cityPanel.ts:11948-11950 railCls`.

TESTY (R2, HEAD 62cd53d678, pin 9b019a7d8 rozpakowany przez `git archive gra/src gra/data` do scratchpad, tmp-dir istniejący):
- run-k08b-rail.mjs --pin-dir: 87 porównań, 0 różnic, rc=0 (PRZED na bazie 87/0, zgodnie z R1).
- run-k08b-title.mjs --pin-dir: 34/34 zgodnych, rc=0.
- run-k08b-title-pin.mjs --pin-dir: 65/65 zgodnych, rc=0.
- verify-k08b-copies.mjs --batch rail / title / owned / purchase: OK x4.
- mutate-k08b-rail.mjs --pin-dir --tmp-dir: 23 mutacje, 22 zabite, 1 równoważna (scale-const), 0 nieoczekiwanych, rc=0.
- Bramka języka (z korzenia worktree): `node tools/i18n/check-new-code-en.mjs --base 6038e763699e6f99cc717fc1489d1b537623fc6c --head HEAD --mode error --repo .`: 0 trafień, 0 ostrzeżeń, 51 linii w zakresie w 5 plikach, allowed 7, rc=0.
- `git diff --check 6038e763 HEAD`: czysto, rc=0.
- `git diff 6038e763 HEAD -- gra | wc -l` = 0.
- Cargo: nie uruchamiano (brak bramki Rust w tym temacie); CARGO_TARGET_DIR nie powstał. Tymczasowy katalog mutacji `tmp-k8ln-r2` i kopia pinu są w scratchpad; kopie mutantów usunięte przez harness (finally).
- Pliki wyjściowe harnessów nie były porównywane bajt-w-bajt w R2; porównanie wyników (liczby, rc) zgodne z R1.

BLOKADY: Brak blokad technicznych. Nota 3 jest poza zakresem tego tematu.

RUNDY: 2/10

NASTĘPNY KROK: Evaluator (R2) weryfikuje 62cd53d678 (kod nie zmieniony względem R1 poza wskazanymi etykietami) oraz tabelę K1 i korektę liczb w 10-operator-r1.md; potem Final Control R2; integracja po Final Control przez orkiestratora.

DEPLOY/PUSH: NIE WYKONANO

## Uwagi dotyczące znaczników i18n-allow (7 linii)
Znaczniki `// i18n-allow` pozostają w: run-k08b-rail.mjs (footer.btn, footer.hint, footer.label, chrome.hint, owned.cfg-undef.label, owned.chev, owned.left.text). Dotyczą polskiego tekstu z pinu użytego jako oczekiwany wynik asercji. Decyzja o akceptacji PASS-WITH-NOTES należy do orkiestratora.

## K1 — tabela plik:linia (stary → poprawny na pinie 9b019a7d8)

Stary = numer w bazie 6038e763 (dla 923bc9fe podano w nawiasie, gdy różni się od bazy). Treść z `git show 9b019a7d8:gra/src/ui/cityPanel.ts`.

| # | Plik | Miejsce | Stary → poprawny | Treść linii poprawnej (pin) |
|---|------|---------|------------------|-----------------------------|
| 1 | k08b-subs.mjs | komentarz zakresu renderCityIconRail | 11986 → 11985 | `}` (zamknięcie funkcji; 11986 pusta) |
| 2 | mutate-k08b-rail.mjs:55 | etykieta scale-const | :11616 + :11629 → :11952 + :11969 | 11952 `const iconPx = vertical && !w3Medallions ? Math.round(scalePx * ...) : 0;`; 11969 `} else if (iconPx > 0) {` |
| 3 | mutate-k08b-rail.mjs:56 | komentarz ścieżki klik/hover paska Budynki | :9287-9291 → :9607-9611 | 9288-9290 = pętla `for (const it of units)` w renderPurchasableUnits; 9607-9611 = click + attachHoverDetail paska |
| 4 | run-k08b-rail.mjs:176 | rail.horiz.class | 11950 → 11948-11950 | 11948 `const railCls = vertical`; 11950 `: 'civ-v-icon-rail';` |
| 5 | run-k08b-rail.mjs:178 | rail.horiz.count | 11956 (923: 11954) → 11953 | `  for (const item of items) {` |
| 6 | run-k08b-rail.mjs:179 | rail.horiz.on | 11958 → 11954 | `const btn = el('button', \`civ-v-icon-btn${activeCityPanelTab === item.id ? ' on' : ''}\`);` |
| 7 | run-k08b-rail.mjs:180 | rail.horiz.pressed | 11961 → 11958 | `btn.setAttribute('aria-pressed', ...)` |
| 8 | run-k08b-rail.mjs:181 | rail.horiz.label | 11960 → 11956-11957 | `btn.title = item.title;` / `btn.setAttribute('aria-label', item.title);` |
| 9 | run-k08b-rail.mjs:182 | rail.horiz.type | 11959 → 11955 | `btn.type = 'button';` |
| 10 | run-k08b-rail.mjs:183 | rail.horiz.glyph | 11963 → 11960 | `glyph.innerHTML = cityRailIconHtml(item.iconId);` |
| 11 | run-k08b-rail.mjs:184 | rail.horiz.noStyle | 11973-11979 → 11969-11972 | `} else if (iconPx > 0) {` + ustawienia fontSize/width/height |
| 12 | run-k08b-rail.mjs:189 | rail.vert.glyph24 | 11970-11972 → 11966-11967 | `glyph.style.width = '24px';` / `glyph.style.height = '24px';` |
| 13 | run-k08b-rail.mjs:194 | rail.w3.glyph26 | 11966-11969 → 11962-11963 | `glyph.style.height = '26px';` / `glyph.style.width = '26px';` (kolejność w pinie: 11962 width, 11963 height) |
| 14 | run-k08b-rail.mjs:196 | komentarz klik na nieaktywną | :11984-11987 → :11975-11981 | `btn.addEventListener('click', () => {` ... `});` |
| 15 | run-k08b-rail.mjs:201 | rail.click.inactive.calls | 11981-11983 → 11977-11979 | 11977 `clearGarrisonPanel();`; 11978 `activeCityPanelTab = item.id;`; 11979 `rerender();` |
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
| 26 | run-k08b-rail.mjs:241 | footer.click.calls | 11051 → 11050 | `wrap.querySelector('[data-city-exit]')?.addEventListener('click', () => closeCityView(onClose));` |
| 27 | run-k08b-rail.mjs:250 | chrome.stack | 11393 → 11394 | `<div class="civ-v-map-bottom-stack">` |
| 28 | run-k08b-rail.mjs:252 | chrome.hint | 11402 → 11400 | `<span class="civ-v-exit-foot-hint">Esc — szybkie wyjście</span>` |
| 29 | run-k08b-rail.mjs:253 | chrome.center.ids | 11404-11407 → 11402-11405 | `<div id="cs-okolica-center" ...>` i id cs-okhead-ux (11403) / cs-oktoolbar-ux (11404) / cs-okmode (11405) |
| 30 | run-k08b-rail.mjs:254 | chrome.aux.hidden | 11410 → 11408 | `<div id="cs-okolica-aux" hidden aria-hidden="true">` |
| 31 | run-k08b-rail.mjs:255 | chrome.aux.children | 11411-11414 → 11409-11412 | cs-oksurowce / cs-okolica / cs-okstats / cs-okhint |
| 32 | run-k08b-rail.mjs:256 | chrome.stats.class | 11413 → 11411 | `<div id="cs-okstats" class="okstats is-collapsed">` |
| 33 | run-k08b-rail.mjs:258 | chrome.click | 11415 → 11414 | `mount.querySelector('#civ-v-map-close')?.addEventListener('click', () => closeCityView(onClose));` |
| 34 | run-k08b-rail.mjs:261 | nagłówek withW4TabCard | :11987-12003 → :11987-12002 | `function withW4TabCard(` ... `}` (12002) |
| 35 | run-k08b-rail.mjs:267 | w4.scroll.card | 11992 → 11994 | `const cardCls = opts?.scrollable ? 'civ-w4-tab-card civ-w4-tab-card--scroll' : 'civ-w4-tab-card';` |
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
| 46 | run-k08b-rail.mjs:289 | owned.left.style | 9605 → 9602 | `left.style.cssText = 'display:inline-flex;align-items:center;gap:0.4em;';` |
| 47 | run-k08b-rail.mjs:344 | scale.vertical.unchanged | 11970 → 11965-11967 | gałąź `} else if (vertical) {` z 24px (11965) |
| 48 | run-k08b-title.mjs:144 | komentarz V1 resolveDetailSideHint | 11607-11611 → 11848-11852 | `function resolveDetailSideHint(mount: HTMLElement): 'left' | 'right' | 'auto' {` ... `}` |
| 49 | run-k08b-title.mjs:149 | komentarz V2 DOM appendSectionTitleWithDetails | 11618-11627 → 11858-11868 | 11859 `const head = el('div', 'ptitle');` ... 11868 `mount.appendChild(head);` |
| 50 | run-k08b-title.mjs:168 | komentarz V3 attachInteractiveDetail | 11628-11631 → 11869-11872 | `attachInteractiveDetail(infoLink, buildDetail, {` ... `});` |
| 51 | run-k08b-title-pin.mjs:96 | nagłówek bundla (hash pina, nie numer linii) | „86d510c66” → „9b019a7d8” | tekst nagłówka generowanego bundla |

Uwaga do wierszy 13 i 49 (doprecyzowanie względem R1): w wierszu 13 pin ma width w 11962 i height w 11963; w wierszu 49 treść `const head` jest w 11859, a zakres 11858-11868 obejmuje też sygnaturę (11858 `): void {`).

Zakresy niezmienione w tym temacie, sprawdzone na pinie: k08b-subs.mjs:31-32 (11848-11852, 11854-11873), k08b-subs.mjs:45-46 (renderBuildingsOwned 9504-9575, renderBuildingsOwnedRightPanel 9661-9677), k08b-subs.mjs:77 (renderPurchasableUnits 9195-9292), run-k08b-rail.mjs:217 (11125-11133), :230 (11042-11052), :245 (11392-11415), :279 (9593-9613), run-k08b-title-pin.mjs:96 (922-929, 11848-11852, 11854-11873).

Wynik weryfikacji tabeli: numery „poprawne” zgodne z treścią pinu; numery „stare” zgodne z `git diff 6038e763 HEAD`. Poza wierszami 1–51 w repo nie znaleziono pozostałych odwołań edb8fb56/86d510c66 poza zdaniami historycznymi (k08b-subs.mjs:13, verify-k08b-copies.mjs:54).
