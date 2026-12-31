# 13-final-control-r1

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231
GOAL: Analiza (bez zmiany zależności na wip) poz. 133 (vite, critical) i 139 (esbuild, moderate); weryfikacja zarzutów 1-4 i kryteriów K1-K4 na stanie 2cecd57edcd3ccb03e765e967391ff27e048cbec.
ZMIANY/COMMIT: brak zmian w repo. Allowlista (katalog runu) zachowana: `git diff --stat ae7cf251..2cecd57` = 3 pliki w katalogu runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md), merge-base = ae7cf251. Ten raport to jedyny nowy plik (untracked, nie commitowany).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

Na wejściu nie było żadnej odpowiedzi na zarzuty (każdy zarzut liczy się jak PRZYJMUJĘ, §3c pkt 2). Plik `12-obrona-r1.md` istnieje w commicie, ale wg zlecenia nie jest częścią tej oceny.

1. Zarzut 1 (harnessy, pominięty główny harness z pinem): POTWIERDZONY. Orzeczenie: NAPRAW.
   - Pomiar: `node tools/dom-harness/run.mjs --pin-dir <katalog z gra/src i gra/data z edb8fb56>` (pin wypakowany przez `git archive edb8fb56 gra/src gra/data`; argumentem jest katalog nadrzędny, nie `.../gra`). Wynik: `dom-harness: pin=edb8fb56 modułów=15 przypadków=3861 różnic=6 kolizji_kategorii=0 jsdomErrors=0`.
   - Sześć różnic: minimapHud.ts (2, createMinimapHud), mapLoadingOverlay.ts (2, formatCaughtError null/undefined), saveLoadDialog.ts (2, showLoadGameDialog tekst ostrzeżenia IDB). Zestaw zgodny z zarzutem.
   - Różnice są sprzed zmiany: gałąź nie zmienia kodu gry ani frontendu (diff tylko w katalogu runu), więc `src` na 2cecd57 = `src` na ae7cf25. Kod nie jest przyczyną.
   - Brakuje: exit code harnessa nie został przechwycony (sesja została przerwana w trakcie wywołania; sam wynik jest odczytany z logu). Zarzut 1 wymaga dopisania wyniku głównego harnessa z pinem dla bazy i wariantów oraz wniosku, dlaczego 6 różnic jest akceptowane albo dlaczego wyłączenie pozostałych harnessów jest uzasadnione.
   - Wariant vite 6.4.6: NIE POWTÓRZONO. Harness (`tools/dom-harness/build.mjs`) importuje `esbuild`, nie `vite` (vite importuje tylko `vite.config.ts` i `tools/check-no-logic-imports.mjs`), więc wynik harnessa nie zależy od wersji vite z konstrukcji. Teza „identyczny zestaw na 6.4.6” nie została zmierzona przez FC.

2. Zarzut 2 (dist i kod vite): POTWIERDZONY, teza raportu jest FAŁSZYWA w tym zakresie. Orzeczenie: NAPRAW.
   - Pomiar: `vite build` na 2cecd57 do katalogu poza repo (vite 5.4.21, lock). Oraz ten sam build na vite 8.4.6 (scratch, poza repo).
   - W bundle vite 5 i vite 8 występuje `__vite__mapDeps` (1 plik indeksowy; wywołania typu `__vite__mapDeps([0,1,2,3])` przy dynamicznych importach) oraz `import.meta.url` w argumentach importów dynamicznych. Są to helpery preloadu emitowane przez Vite w buildzie, czyli kod wygenerowany przez Vite.
   - Brak: `@vite/client`, `import.meta.hot`, `__vitePreload` / `vite/modulepreload` (0 trafień w obu buildach). Brak klienta HMR i dev server runtime.
   - Wniosek do poprawienia: nie „dist nie zawiera kodu vite”, lecz „dist zawiera helpery preloadu wygenerowane przez Vite (`__vite__mapDeps`), nie zawiera klienta dev/HMR”.

3. Zarzut 3 (MSRV webview, build.target): POTWIERDZONY w części faktograficznej. Orzeczenie: NAPRAW.
   - `src-tauri/frontend-v2/vite.config.ts:15`: `target: 'es2020'` (ta sama konfiguracja w wariancie 8, skopiowana bez zmian).
   - Parser acorn@8 z `ecmaVersion: 2020` akceptuje wszystkie pliki `assets/*.js` w buildzie vite 5 i vite 8 (zob. parse; 2020:ok dla każdego pliku). Grep na `??=`, `||=`, `&&=`, `static {` daje 0 trafień w obu buildach.
   - Zastrzeżenie: sama nieobecność składni nie dowodzi działania w webview. Zachowanie w WebKitGTK/WebView2/WKWebView nie zostało zweryfikowane (natywna aplikacja poza zakresem).
   - Node: vite 8.4.6 wymaga `^20.19.0 || >=22.12.0` (engines). CI używa `node-version: 22` (frontend-v2.yml:99 i inne). Wariant B wymaga więc Node 20.19+ lokalnie; to trzeba dopisać.

4. Zarzut 4 (rozbieżność limitu rund): POTWIERDZONY. Orzeczenie: DO DECYZJI CZŁOWIEKA (orkiestrator).
   - `00-dispatch.md`: `RUNDA: 1/5`, „Po 5 rundach LIMIT-5-EXCEEDED”.
   - Szablon kontraktu CLAUDE.md: `RUNDY: <nr tej rundy>/<5 ...>`.
   - Zlecenie orkiestratora: „Runda 1/10”. Limit rund to sprawa spoza gry (dispatch sam wskazuje DECISION_REQUIRED dla limitu rund). Dowody (dispatch i szablon) wskazują na 5; orkiestrator ma ujednolicić przed rundą 2.

## Ustalenia FC spoza zarzutów (do uwzględnienia w rundzie 2)

A. Vite 8 wymaga podniesienia esbuild (NAPRAW w K3, „co pęka”). Pomiar: w kopii package.json z `esbuild: 0.21.5` (linia 70) `npm install --package-lock-only vite@8.4.6` kończy się `ERESOLVE` (exit 1): `peerOptional esbuild@"^0.27.0 || ^0.28.0" from vite@8.4.6`, `Found: esbuild@0.21.5`. Wariant B wymaga podniesienia esbuild do ^0.27/0.28 (albo `--legacy-peer-deps`, co nie jest rekomendacją). `--legacy-peer-deps` przechodzi i pozwala na build vite 8, ale zostawia esbuild 0.21.5 w drzewie.

B. K1 inwentarz (pełny, z `git ls-files`): pliki package(-lock).json z vite/esbuild:
   - `src-tauri/frontend-v2/package.json`: vite 5.4.21 (dev, dokładnie), esbuild 0.21.5 (dev, dokładnie); lock: vite 5.4.21, esbuild 0.21.5.
   - `gra/package.json`: vite ^5.4.10, esbuild ^0.28.2; lock: vite 5.4.21, esbuild 0.28.2 (esbuild już >0.24.2, nie dotyczy GHSA dla esbuild).
   - `gra-robocza/konfigiKopiaMaster/package.json`: vite ^5.4.10 (brak esbuild bezpośrednio); lock w tym katalogu. Nie znalazłem tej pozycji w zakresie K1 do zweryfikowania w raporcie operatora (raportu nie czytałem zgodnie z zakresem), więc: do dopisania, jeśli brakuje.

C. K2 zgłoszenia npm audit (`npm audit --json` na src-tauri/frontend-v2, dane w `/tmp/claude-0/s/978716030049/scratchpad/fc-audit-frontend.json`):
   - esbuild, moderate, GHSA-67mh-4wv8-2f99 (1102341), `<=0.24.2`: dev server pozwala dowolnej stronie wysyłać żądania i czytać odpowiedzi. Dotyczy wyłącznie serwera deweloperskiego. Mitygacja w konfiguracji: `server.host: '127.0.0.1'` (vite.config.ts:8-9 w 2cecd57).
   - vite, critical, GHSA-p4f5-76q4-ffq7 (1253286), `>=4.0.0 <6.4.6`: zdalny RCE na sieciowo wystawionym dev server. Dotyczy dev server; build-time nie. Mitygacja: host 127.0.0.1.
   - vite, moderate, GHSA-4w7w-66w2-5vf9 (1116229, `<=6.4.1`), GHSA-v6wh-96g9-6wx3 (1120784), GHSA-698v-4r3x-3vcv (1242622), GHSA-r825-w8mm-5pxw (1242651), GHSA-rq7h-c2jc-7f22 (1242730), GHSA-fx2h-pf6j-xcff (1243432): wszystkie dev server / launch-editor / fs.allow / fs.deny; nie dotyczą budowania.
   - vite, high, GHSA-587h-7wmj-h5pm (1242658, `<=6.4.3`): launch-editor na Windows, dev.
   - vite, low, GHSA-9jrq-w75r-8gcw (1242724, `<=6.4.3`): cross-origin script exec przez middleware, dev.
   - npm wskazuje fix: vite 8.4.6 (semver-major). Najmniejszy wariant usuwający critical: vite >=6.4.6 (zakres krytycznego wpisu `<6.4.6`).
   - Poza zakresem D5 (nie vite/esbuild, zanotowane): parse5 high GHSA-wp8c-jm64-5g84 (1253787, `>=7.0.0 <8.1.1`) w drzewie frontend-v2.
   - Pytanie „czy wydawane pliki zawierają kod vite”: zob. zarzut 2 (helpery preloadu tak, klient dev nie).

D. Testy frontend-v2 (2cecd57, vite 5 z lock): `npm ci` OK; `npm run typecheck` exit 0; `npm run check` exit 0; `npm run test:i18n` exit 0; `node --test tools/*.test.mjs`: 207 testów, 202 pass, 0 fail, 5 skipped.

## Tabela kryteriów końca (K1-K4 z dispatchu; brak dopisków rund w dispatchu)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: które package.json / lock mają vite/esbuild (też gra/) | `git ls-files` + odczyt package.json i lock: frontend-v2 (vite 5.4.21, esbuild 0.21.5), gra (vite ^5.4.10 -> 5.4.21; esbuild ^0.28.2 -> 0.28.2), gra-robocza/konfigiKopiaMaster (vite ^5.4.10) | spełnione (uzupełnić gra-robocza, zob. B) |
| K2: dla każdego zgłoszenia npm audit: zakres użycia; czy wydawane pliki zawierają kod vite; numery i opisy | `npm audit --json` na frontend-v2: 9 wpisów vite/esbuild (numery w C); build vite 5 i 8 + grep: `__vite__mapDeps` obecne, `@vite/client`/`import.meta.hot` 0 | spełnione częściowo: teza „dist nie zawiera kodu vite” FAŁSZYWA (zarzut 2) |
| K3a: próba vite 8 (i esbuild >0.24.2) w src-tauri/frontend-v2 | vite 8.4.6 w kopii scratch: `npm install --legacy-peer-deps` OK; bez flagi ERESOLVE (A) | niespełnione w raporcie (brak ERESOLVE; zob. A) |
| K3b: npm ci | `npm ci` na 2cecd57 OK (vite 5 lock) | spełnione (baza); vite 8 nie testowane przez `npm ci` (lock nie zmieniony) |
| K3c: npm run check, typecheck, node --test tools/*.test.mjs | exit 0 / exit 0 / 202 pass, 0 fail, 5 skipped (207) | spełnione (baza); wariant 8 typecheck/check nie uruchomione |
| K3d: harnessy | główny `run.mjs --pin-dir`: różnic=6 (exit nie przechwycony); harness:i18n i harness:newgame: NIE URUCHAMIANE przez FC | niespełnione (zarzut 1) |
| K3e: vite build do katalogu poza repo | vite 5.4.21: `vite build --outDir <scratch>` exit 0; vite 8.4.6: exit 0 (katalogi usunięte) | spełnione (wariant A i B) |
| K3f: wymagany Node i MSRV przeglądarek/webview | `vite.config.ts:15 target: 'es2020'`; acorn ES2020 parse OK dla wszystkich assets w obu buildach; vite 8 engines `^20.19.0 \|\| >=22.12.0`; CI node 22 | częściowo: webview nie zweryfikowany (poza zakresem); Node 20.19+ do dopisania (zarzut 3) |
| K3g: wariant najmniejszy (vite 6.4.6+) | NIE ZMIERZONO: vite 6.4.6 nie instalowany ani nie budowany przez FC (zob. zarzut 1, harness nie zależy od vite) | niespełnione (brak pomiaru) |
| K4: rekomendacja i warianty A/B/C z kosztem | NIE DA SIĘ ZMIERZYĆ w zakresie FC: ocena wymagałaby odczytu katalogu raportów (`10-operator-r1.md`), który zlecenie wyłącza. Nie czytałem | nie zmierzono (powód: zakaz czytania katalogu raportów) |

Kryteria niemierzalne osobno: K4 (powód wyżej), wariant webview z zarzutu 3 (natywna aplikacja poza zakresem), oraz koszt czasu/CPU (dispatch: „podawaj czas CPU”; nie mierzono czasów vite 8 i harnessa).

## Werdykt

Status: FAIL. Powód: zarzut 1 (pominięty główny harness; kryterium K3d niespełnione) i zarzut 2 (teza o braku kodu vite w dist jest fałszywa) są realnymi wadami raportu operatora. Zarzut 3 wymaga dopisku faktów. Zarzut 4 wymaga decyzji orkiestratora. Ustalenie A (ERESOLVE vite 8 + esbuild 0.21.5) jest brakującym elementem „co pęka” w K3.

## Ustalenia do naprawy przed rundą 2 (plik:linia, poprawka)

1. `dyspozycje/autobot/runs/R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/10-operator-r1.md`, sekcja K3 (harnessy): dopisać wynik `node tools/dom-harness/run.mjs --pin-dir <katalog z gra/src i gra/data z edb8fb56>` dla bazy i wariantów (pin: `git archive edb8fb56 gra/src gra/data`, argument = katalog nadrzędny). Wynik bazy: `pin=edb8fb56 różnic=6` (minimapHud 2, mapLoadingOverlay 2, saveLoadDialog 2), zapisać exit code. Dopisać wniosek: różnice istnieją w kodzie bazy ae7cf25 (gałąź nie zmienia src), więc nie są skutkiem wariantów. Albo uzasadnić wyłączenie pozostałych harnessów.
2. Ta sama sekcja, akapit „Wniosek dotyczący zakresu” (K2): zastąpić „dist nie zawiera kodu vite” sformułowaniem: dist zawiera helper preloadu `__vite__mapDeps` i `import.meta.url` (generowane przez Vite w buildzie; obecne w vite 5.4.21 i 8.4.6), nie zawiera klienta dev/HMR (`@vite/client`, `import.meta.hot`: 0 trafień).
3. Sekcja K3, wariant B i uwaga o Node: dopisać `build.target: 'es2020'` (`src-tauri/frontend-v2/vite.config.ts:15`), wynik parsera ES2020 (acorn 8) dla assets w obu buildach, brak zweryfikowania webview (poza zakresem), oraz wymóg Node `^20.19.0 || >=22.12.0` dla vite 8 (CI: node 22).
4. Sekcja K3, wariant B („co pęka”): dopisać ERESOLVE przy `npm install vite@8.4.6` z `esbuild: 0.21.5` (peerOptional esbuild ^0.27/^0.28); wariant B musi podnieść esbuild, nie wystarczy samo vite.
5. K1: dopisać `gra-robocza/konfigiKopiaMaster/package.json` (vite ^5.4.10), jeśli nie figuruje.
6. K3g: wariant vite 6.4.6 zmierzyć (install, build poza repo, `npm run check`) albo jawnie oznaczyć jako niezmierzony.
7. Orkiestrator (zarzut 4): ujednolicić limit rund: `RUNDA: 1/5` w `00-dispatch.md` i szablon CLAUDE.md `/5` przeciw zleceniu `1/10`. Decyzja poza zakresem FC.

## Ustalenia spoza zakresu zarzutów (zanotowane)

- npm audit frontend-v2 zawiera też parse5 high (GHSA-wp8c-jm64-5g84) — nie dotyczy vite/esbuild, do osobnego tematu.
- Harness z pinem jest oparty o esbuild, nie vite; zmiana wersji vite nie zmienia jego wyniku z konstrukcji.

## Sprzątanie

Worktree FC `fc-ESBUILD-ANALIZA-20261231-r1` usunięty (`git worktree remove --force`, `prune`). Katalogi scratch (`fc-vite8`, `fc-eres`, `fc-dist-v5`, `fc-dist-v8`, `pin-edb8fb56`, `acorn-check`) usunięte. Zostały logi: `/tmp/claude-0/s/978716030049/scratchpad/fc-harness-main-A-vite5.log`, `/tmp/claude-0/s/978716030049/scratchpad/fc-audit-frontend.json`. Nie uruchamiano cargo (brak CARGO_TARGET_DIR do usunięcia). Nie uruchomiono natywnej aplikacji Tauri. Nie zmieniono gra/. Nie commitowano ani nie pushowano. Nie czytano katalogu raportów.
