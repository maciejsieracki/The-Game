# 29-final-control-r5: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231 (poz. 133 vite critical, poz. 139 esbuild moderate)
GOAL: Rozstrzygnąć zarzuty 1-4 do rundy 5 (18-operator-r3.md, 28-obrona-r5.md) i zmierzyć ponownie kryteria końca K1-K4 na stanie 95adf0bdbd1d0337d587e70c447029a293cdefb5.
ZMIANY/COMMIT: Stan 95adf0bdbd1d0337d587e70c447029a293cdefb5 (gałąź claude-wip/d5-vite-analiza), łańcuch r5: 681183911f (obrona r4), f946faa8cf (operator r5), 95adf0bdbd (obrona r5). Baza ae7cf251dcc915704d5b2cd005c0d35697b85b19 jest przodkiem; `git diff --name-only ae7cf251dc 95adf0bd` poza katalogiem runu: 0 plików. `gra/`, `gra-robocza/`, `src-tauri/`: diff 0 linii. `git diff --check`: bez błędów. Ten raport: zapisany w głównym checkoucie, nie zacommitowany. Worktree FC i worktree wariantów usunięte (`git worktree list`: 0 wpisów tematu).
TESTY: Pomiary wykonane na świeżych worktree/kopiach (bez zmian w repo tematu). Szczegóły w tabeli K1-K4 poniżej.
BLOKADY: Brak blokad technicznych. Otwarte decyzje (nie blokują tej rundy): minimum webview Tauri (K3, DECISION_REQUIRED), limit rund, atrybucja commita, wybór wariantu A/B/C. Szczegóły w sekcji „Zarzuty”.
RUNDY: 5/10 wg zlecenia; 5/5 wg 00-dispatch.md (licznik startowy 1/5). Ostatni werdykt operatora: PASS-WITH-NOTES (26-operator-r5, 28-obrona-r5). Decyzja wymagana: limit rund (zarzut 4).
NASTĘPNY KROK: Brak poprawki w repo wymaganej przed integracją. Decyzje właściciela: (a) wariant A (vite 6.4.6 + esbuild 0.25.12) albo B (vite 8.4.6 + esbuild 0.28.2) albo C; (b) minimum webview Tauri (wymaga dostępu do v2.tauri.app albo decyzji właściciela co do źródła); (c) limit rund 5 czy 10; (d) linia Co-Authored-By. Po decyzji (b) powtórzyć pomiar minimum webview.
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów końca (K1-K4) — pomiar na 95adf0bdbd

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: który package.json / lock ma vite i esbuild (też gra/, tylko odczyt) | `grep -nE '"(vite\|esbuild)"'` na src-tauri/frontend-v2/package.json: esbuild 0.21.5 (l.70), vite 5.4.21 (l.73); gra/package.json: esbuild ^0.28.2 (l.18), vite ^5.4.10 (l.24); gra-robocza/konfigiKopiaMaster/package.json: vite ^5.4.10 (l.23), brak bezpośredniego esbuild. Lock: frontend-v2 node_modules/vite 5.4.21, node_modules/esbuild 0.21.5; gra/ node_modules/vite 5.4.21, node_modules/esbuild 0.28.2, zagnieżdżony vite/node_modules/esbuild 0.21.5; robocza node_modules/vite 5.4.21, node_modules/esbuild 0.21.5. | spełnione (zgodne z 18-operator-r3 K1) |
| K2: zgłoszenia npm audit: dotyczą dev/build/wydawanej aplikacji; czy dist zawiera kod vite/esbuild; numery i opisy | `npm audit --package-lock-only --json` (baza): total 3 (critical 1, moderate 1, high 1). vite <=6.4.5, 9 zgłoszeń: GHSA-p4f5-76q4-ffq7 (critical, Network-exposed dev server RCE), GHSA-4w7w-66w2-5vf9 (path traversal optimized deps .map), GHSA-v6wh-96g9-6wx3, GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw, GHSA-587h-7wmj-h5pm (launch-editor), GHSA-9jrq-w75r-8gcw (custom middleware), GHSA-rq7h-c2jc-7f22 (server.fs.allow), GHSA-fx2h-pf6j-xcff (server.fs.deny, Windows). esbuild <=0.24.2, 1 zgłoszenie: GHSA-67mh-4wv8-2f99 (dev server, odczyt odpowiedzi). Wszystkie tytuły wskazują na dev server / narzędzia dev. Build dist (`vite build` do katalogu poza repo, baza): `@vite/client` 0 plików, `import.meta.hot` 0, `launch-editor` 0, `server.fs` 0; `__vite__mapDeps` 1 plik i `vite:preloadError` 1 plik (helper preloadu w buildzie, nie dev server). | spełnione (wniosek „dev, nie wydawana aplikacja” potwierdzony tytułami i pomiarem dist) |
| K3a: vite 8 (esbuild >0.24.2) w frontend-v2 na gałęzi roboczej, bez scalania, bramki | Wariant B w osobnym worktree na 95adf0bd (`npm install -D --save-exact vite@8.4.6 esbuild@0.28.2`): vite 8.4.6, esbuild 0.28.2; typecheck exit 0; check exit 0; test:i18n exit 0; `node --test tools/*.test.mjs` tests 207 / pass 202 / fail 0 / skipped 5; `vite build` poza repo exit 0 (10 plików .js w assets, ostrzeżenie chunk > 500 kB); harness:i18n exit 0; harness:newgame exit 0 (oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0); pin harness `--pin-dir` (pin edb8fb56): exit 1, różnic=6 (ten sam stan co baza). | spełnione (wynik zgodny z 18-operator-r3; różnica 6 jest zastana z bazy, nie regresja) |
| K3b: wariant B dev server (GET / i GET /src/main.ts) | `vite --host 127.0.0.1 --port 1420 --strictPort` w worktree B: `GET / -> HTTP 200`, `GET /src/main.ts -> HTTP 200`, log `VITE v8.4.6 ready in 162 ms`; po SIGTERM port nie odpowiada (000). | spełnione (zarzut 2 zamknięty) |
| K3c: wariant A (vite 6.4.6 + esbuild 0.25.12, najmniejszy skok) | `npm install -D --save-exact vite@6.4.6 esbuild@0.25.12`: typecheck 0, check 0, test:i18n 0, node --test pass 202 fail 0, vite build 0, harness:newgame 0; dev server: `GET / -> HTTP 200`, `GET /src/main.ts -> HTTP 200` (vite v6.4.6). npm audit po A: vite 0, esbuild 0, high 1 (parse5, poza zakresem). | spełnione (dev server A zmierzony w tej rundzie; luka z r3/r5 zamknięta przeze mnie) |
| K3d: składnia ES2020 bundli (acorn ecmaVersion 2020) | acorn 8.19.2 na dist baza 9 plików / A 9 / B 10: niesparsowane 0 we wszystkich. | spełnione |
| K3e: wymagany Node | `npm view vite@8.4.6 engines`: `^20.19.0 \|\| >=22.12.0` (zgodne z 18-operator-r3). Lokalnie Node v22.24.0. Wariant A: vite 6.4.6 wymaga Node 18+ (wg raportu, nie powtórzono `npm view`). | spełnione dla B; A wg raportu (nie powtórzono) |
| K3f: MSRV przeglądarek: domyślne cele Vite i mapowanie es2020 | Źródła: vite-6.4.6/dist/node/constants.js:57-62 (ESBUILD_MODULES_TARGET: es2020, edge88, firefox78, chrome87, safari14) i dep-Cohbwjf9.js:15134 (target: ESBUILD_MODULES_TARGET); vite-8.4.6/dist/node/chunks/node.js:35934 (`baseline-widely-available`) i :12464-12470 (chrome111, edge111, firefox114, safari16.4, ios16.4). Override `build.target: 'es2020'` (vite.config.ts:15) w obu wariantach. `@mdn/browser-compat-data` 6.1.0 + `19-es2020-mapowanie.mjs`: ponownie, wynik identyczny z `19-es2020-mapowanie.txt` (chrome 80, edge 80, firefox 80, safari 14.1, ios 14.5). `@babel/compat-data` 7.26.8 `data/plugins.json` transform-optional-chaining: chrome 91, edge 91, firefox 74, safari 13.1 (rozbieżność z MDN dla ?. potwierdzona). | spełnione dla mapowania es2020 (źródło MDN + rozbieżność babel jawnie oznaczona) |
| K3g: MSRV webview Tauri (Linux/Windows/macOS) | Dokumentacja v2.tauri.app niedostępna z sesji (ENOTFOUND, wg 24-obrona-r4 i 18-operator-r3). Nie powtórzono w tej rundzie (brak dostępu do hosta). Natywnej aplikacji nie uruchamiano (zakaz zlecenia). | NIESPEŁNIONE (DECISION_REQUIRED; zob. zarzut 3) |
| K4: rekomendacja i warianty A/B/C z kosztem | 18-operator-r3 K4: A jako minimalna poprawka (major vite 5→6, Node 18+); B (dwa majory, Node ^20.19 lub >=22.12, rolldown, ERESOLVE bez podniesienia esbuild: zmierzone w tej rundzie, peerOptional esbuild ^0.27 \|\| ^0.28 dla vite 8.4.6); C (zostać przy 5.4.21, mitygacja localhost). Opis zgodny z pomiarami. | spełnione (rekomendacja i koszty zgodne z pomiarami; wybór należy do właściciela) |
| Allowlista zlecenia: zmiany tylko w katalogu runu; commit bez zmian zależności | `git diff --name-only ae7cf251dc 95adf0bd` poza katalogiem runu: 0 plików. package.json/lock: bez zmian w gałęzi. | spełnione |

Kryteria, których nie da się zmierzyć w tej sesji: minimum webview Tauri (K3g). Powód: dokumentacja Tauri wymaga dostępu do v2.tauri.app, którego sesja nie ma; natywna aplikacja jest zakazana w zleceniu. Lokalne źródła crates (tauri-2.11.5, wry-0.55.1) nie podają minimum bazowego (wg 24-obrona-r4).

## Zarzuty (orzeczenie per numer)

1. **NAPRAW.** Zarzut: wpis „mapowanie es2020 → wersje przeglądarek: ZMIERZONE” bez zastrzeżenia źródła. Weryfikacja: `grep -c "rozbieżność z babel (chrome 91 dla ?.) nierozstrzygnięta" 18-operator-r3.md` = 4 (linie 84, 80, 81, 122). Teza o rozbieżności potwierdzona na `@babel/compat-data` 7.26.8 (chrome 91 dla transform-optional-chaining). Zastrzeżenie jest w tekście. Zarzut zamknięty.

2. **NAPRAW.** Zarzut: dev server dla vite 8.4.6 „NIEZWERYFIKOWANE”. Weryfikacja: w osobnym worktree B powtórzono pomiar: GET / = 200, GET /src/main.ts = 200 (zob. tabela K3b). Wariant A (vite 6.4.6) też zmierzony w tej rundzie (K3c), więc luka z 18-operator-r3 linia 116 jest zamknięta przeze mnie; zapis w 18-operator-r3 linia 116 pozostaje jako historia i nie jest zaktualizowany (nie zmieniam cudzych plików). Ustalenie do zapamiętania: wyniki K3c nie są jeszcze w 18-operator-r3.

3. **DO DECYZJI CZŁOWIEKA.** Minimum webview Tauri: zarzut sam wskazuje poza zakres r5. Stan potwierdzony: 18-operator-r3 linia 85 (DECISION_REQUIRED, ENOTFOUND v2.tauri.app) i linia 86 (CZĘŚCIOWO). Pytanie spoza gry (wymaga dostępu do hosta dokumentacji lub decyzji właściciela), więc DECISION_REQUIRED jest zgodne z zasadami zlecenia. Status nie zmieniony.

4. **DO DECYZJI CZŁOWIEKA.** Limit rund (zlecenie 5/10 vs 00-dispatch RUNDA 1/5 i zapis LIMIT-5-EXCEEDED) oraz atrybucja commita (zlecenie: `Co-Authored-By: Claude <noreply@anthropic.com>`, reguła sesji: `Claude Haiku 5.5`). Weryfikacja: `git log -1 --format=%B 95adf0bd` zawiera linię Haiku 5.5 i `Claude-Session` zgodny z sesją. Nie wada treści; decyzja właściciela/orkiestratora.

## Ustalenia FC r5

Brak ustaleń do naprawy w repo. Nie ma wady treści ani fałszywej tezy:
- wszystkie tezy 18-operator-r3 i 28-obrona-r5 zweryfikowane (K1, K2, K3a-K3f, zarzuty 1-2) zgodnie z raportem;
- jedyna niespełniona część K3 (minimum webview) jest jawnie oznaczona jako DECISION_REQUIRED z uzasadnieniem, zgodnie z zasadami zlecenia (sprawa spoza gry).

Uwaga procesowa (nie blokuje): 00-dispatch.md ma `RUNDA: 1/5`, a zlecenie 5/10; przy 5/5 kolejny FAIL wymaga decyzji człowieka.

## Pliki i dowody

- Stan repo: 95adf0bdbd1d0337d587e70c447029a293cdefb5, katalog runu dyspozycje/autobot/runs/R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/.
- Odczytane: 00-dispatch.md, 18-operator-r3.md, 19-es2020-mapowanie.txt, 24-obrona-r4.md, 26-operator-r5.md, 28-obrona-r5.md, 28-dev-server-B-r5.txt.
- Pomiary tymczasowe (poza repo, usunięte): worktree FC i worktree wariantu B/A, kopie dist, pakiety npm vite 6.4.6/8.4.6, @babel/compat-data 7.26.8, @mdn/browser-compat-data 6.1.0, acorn 8.19.2. Logi w katalogu scratchpad sesji.
- Brak zmian w repo przez FC. Brak commita, push, merge, PR, deploy. `gra/` nietknięte.
