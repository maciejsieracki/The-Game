# 11-evaluator-r1: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231
GOAL: Niezależna ocena raportu operatora r1 (commit 076ecc77a6, gałąź claude-wip/d5-vite-analiza): zakres diffu = allowlista, każde kryterium końca K1–K4 zmierzone we własnym worktree.
ZMIANY/COMMIT: Ocenianym commitem jest 076ecc77a6 (dodaje wyłącznie `10-operator-r1.md`, 98 linii). Diff względem bazy ae7cf251dc obejmuje też `00-dispatch.md` z 6b192932ef (29 linii). Oba mieszczą się w katalogu runu, więc allowlista jest zachowana. `git diff --check`: czysto. Evaluator nie zmienił kodu ani nie commitował. Worktree oceny (detached 076ecc77a6) usunięto po pracy. Ten plik zapisano jako nieścieżkowany plik w głównym checkoutcie `/home/user/The-Game` (bez commita).
TESTY (własne pomiary, świeży worktree na 076ecc77a6, node v22.24.0, npm 10.9.9):
- K2 audyt (`npm audit --json`, frontend-v2, przed zmianą): total 3 (critical 1, moderate 1, high 1). Zgodnie z raportem: vite <=6.4.5 critical (m.in. GHSA-p4f5-76q4-ffq7, GHSA-4w7w-66w2-5vf9, launch-editor GHSA-v6wh-96g9-6wx3 / -698v-4r3x-3vcv / -r825-w8mm-5pxw / -587h-7wmj-h5pm), esbuild <=0.24.2 moderate (GHSA-67mh-4wv8-2f99), parse5 high przez jsdom (poza zakresem). Zgadza się z raportem.
- K1 manifesty: frontend-v2/package.json:70 esbuild "0.21.5", :73 vite "5.4.21"; lock node_modules/vite 5.4.21 i node_modules/esbuild 0.21.5. gra/package.json:18 esbuild "^0.28.2", :24 vite "^5.4.10"; gra/package-lock.json: node_modules/vite 5.4.21, node_modules/vite/node_modules/esbuild 0.21.5 (zagnieżdżony, podatny). Zgodnie z raportem.
- K1 Tauri: src-tauri/tauri.conf.json: beforeDevCommand/beforeBuildCommand cwd frontend-v2, frontendDist `frontend-v2/dist`. Zgodnie z raportem.
- Baza vite 5.4.21 / esbuild 0.21.5: typecheck exit 0; check exit 0; test:i18n exit 0; `node --test tools/*.test.mjs` tests 207 / pass 202 / fail 0 / skipped 5; `vite build` do katalogu poza repo exit 0, 59 plików; harness:newgame exit 0 (`oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0`); harness:i18n exit 0.
- Wariant A, vite 6.4.6 + esbuild 0.25.12 (`npm install -D --save-exact`): typecheck 0, check 0, test:i18n 0, node --test 207/202/0/5, vite build 0 (59 plików), harness:newgame 0 (ten sam wynik), harness:i18n 0, dev server `vite --host 127.0.0.1` HTTP 200. `engines` vite 6.4.6: `^18.0.0 || ^20.0.0 || >=22.0.0` (zgodne z raportem: Node >=18).
- Wariant B, vite 8.4.6 + esbuild 0.28.2: typecheck 0, check 0, test:i18n 0, node --test 207/202/0/5, vite build 0 (60 plików, ostrzeżenie o chunkach >500 kB, zgodnie z raportem), harness:newgame 0 (ten sam wynik), harness:i18n 0. `engines` vite 8.4.6: `^20.19.0 || >=22.12.0` (zgodne z raportem). Dev server nie sprawdzony przeze mnie (raport podaje HTTP 200).
- Pełny harness `npm run harness -- --pin-dir <git archive edb8fb56 gra/src gra/data>` (15 modułów, 3861 przypadków): na vite 5.4.21 exit 1, różnic=6; na vite 6.4.6 exit 1, różnic=6; ZESTAW RÓŻNIC IDENTYCZNY (minimapHud, mapLoadingOverlay formatCaughtError(null/undefined), saveLoadDialog). Różnice są sprzed zmiany wersji narzędzi.
- Bundle (dist/assets/*.js): vite 5 i 6 mają 9 plików JS, bez @vite/client i bez import.meta.hot; występuje helper `__vite__mapDeps` i `import.meta.url` (preload dla dynamicznych importów, emitowany przez build). Vite 8: 10 plików JS; bez logical-assignment (`??=`, `||=`, `&&=`), bez static blocks, optional chaining (ES2020) jak w target es2020.
- Zgodność z kryteriami K1–K4: patrz niżej.

BLOKADY: Brak blokad technicznych. Uwaga: `npm run harness` z pinem nie był w raporcie operatora uruchomiony (patrz ustalenie 1). Wpisów zewnętrznych (rustsec.org, 403 proxy) nie dotyczy tego tematu: pojawiły się w logu powłoki przy `npm install` vite 8 jako niezwiązane z zadaniem tło; nie wpłynęło na wynik bramek.

RUNDY: 1/5 wg `00-dispatch.md` (pole RUNDA: 1/5). Zlecenie orkiestratora podaje "Runda 1/10". Rozbieżność do rozstrzygnięcia przez orkiestratora; limit z dispatchu to 5 rund (LIMIT-5-EXCEEDED po piątej).
ZGODNOŚĆ Z KRYTERIAMI: K1 spełnione. K2 spełnione z zastrzeżeniem (ustalenie 2). K3 spełnione częściowo (ustalenia 1 i 3). K4 spełnione (warianty A/B/C z kosztem, rekomendacja).

## Ustalenia (do obrony; defenseNeeded=true)

1. Kryterium K3 "harnessy": raport uruchamia tylko `harness:i18n` i `harness:newgame` (2 z kilkudziesięciu skryptów `harness*` w `package.json`), a pominął główny `npm run harness` z pinem. Oczekiwana poprawka: w sekcji K3 dopisać wynik `npm run harness -- --pin-dir <PIN_DIR>` dla vite 5.4.21 i wariantów A/B, z informacją, że exit 1 i 6 różnic występuje już na bazie (zestaw różnic identyczny: minimapHud, mapLoadingOverlay formatCaughtError, saveLoadDialog), albo wprost uzasadnić, dlaczego harnessy poza dwoma wybranymi są poza zakresem. Obecne zdanie "nie uruchamiano z pinem, bo nie wymagane" nie rozstrzyga kryterium "harnessy" z dispatchu. Miejsce: `10-operator-r1.md`, sekcja K3, punkt "harness bez --pin-dir".

2. Kryterium K2 "czy wydawane pliki zawierają kod vite/esbuild": raport stwierdza, że grep trafia w bundle przed i po zmianie i że "nie badano szczegółowo, skąd pochodzi". Oczekiwana poprawka: rozstrzygnąć to w raporcie. Trafienia to helper `__vite__mapDeps` oraz `import.meta.url` w `frontend-v2/dist/assets/index-*.js` (runtime preload dynamicznych importów wstawiany przez build vite), a nie `@vite/client` ani `import.meta.hot`. Wniosek "dist nie zawiera kodu vite" wymaga tego doprecyzowania: dist zawiera małe helpery wygenerowane przez vite, ale nie pakiety vite/esbuild ani klienta dev. Miejsce: sekcja K2, akapit "Wniosek dotyczący zakresu" (`10-operator-r1.md`).

3. Kryterium K3 "MSRV przeglądarek/webview": raport podaje tylko Node (engines). Oczekiwana poprawka: dopisać, że build target w `src-tauri/frontend-v2/vite.config.ts` (build.target: es2020) jest utrzymany w wariantach A i B, z dowodem z pkt wyżej: w bundle vite 8 nie ma składni ES2021+ (logical assignment, static blocks), a zachowanie webview nie zostało zweryfikowane uruchomieniem natywnej aplikacji (poza zakresem zlecenia). Miejsce: sekcja K3, wariant B i ogólna uwaga o Node.

4. Rozbieżność numeru rundy: `00-dispatch.md` podaje RUNDA 1/5 i limit 5, a zlecenie orkiestratora 1/10. Oczekiwana poprawka: orkiestrator ujednolica limit przed rundą 2; raport operatora ma pole RUNDY: 1/10, co nie zgadza się z dispatchem. Nie blokuje oceny (dispatch jest źródłem limitu w pliku runu).

## Ocena rekomendacji

Rekomendacja operatora (wariant A jako minimalna poprawka, B tylko przy wyborze najnowszej linii, C jako zaakceptowane ryzyko) jest zgodna z moimi pomiarami: obie próby (A i B) przechodzą wszystkie bramki, które uruchomiłem, a zgłoszenia vite i esbuild znikają z `npm audit` (zostaje tylko parse5, poza zakresem). Decyzja pozostaje po stronie właściciela i nie jest blokadą tego raportu. Zakres gra/ (vite 5 + zagnieżdżony esbuild 0.21.5) pozostaje poza tym tematem, zgodnie z raportem.

NASTĘPNY KROK: Operator r2 domyka ustalenia 1–4 (plik `10-operator-r2.md` w tym samym runie, to samo ID i gałąź); następnie Evaluator r2 i Final Control. Nie wymaga to zmiany package.json w wip.
DEPLOY/PUSH: NIE WYKONANO
