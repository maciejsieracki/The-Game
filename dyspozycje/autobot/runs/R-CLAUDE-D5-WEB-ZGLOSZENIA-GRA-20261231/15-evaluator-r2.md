STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-ZGLOSZENIA-GRA-20261231
GOAL: Poz. 161: sprawozdanie o zgłoszeniach vite/esbuild (i innych z npm audit) w gra/ — warianty i ryzyko. Bez zmian w gra/, bez npm run build/dev w gra/.
ZMIANY/COMMIT: Ocena commitu 47e26ba948a5595d3070f890661aa86c2d26e93a (gałąź claude-wip/d5-webzg). Zmiany tego commitu: wyłącznie `10-operator-r1.md` i `14-operator-r2.md` w katalogu runu (allowlista = katalog runu, OK). `git diff b122257893 47e26ba948 -- gra` puste (K3 OK). Evaluator nie commitował i nie zmieniał plików. Ten raport zapisany jako nieśledzony plik w worktree wt-webzg (poza commitem).

## Zakres i metoda
- Świeży worktree na 47e26ba948 (usunięty po ocenie). `git diff --check b122257893 47e26ba948`: czysto.
- Ponowny `npm audit --package-lock-only` na lock bazy (b122257893, kopia gra/package*.json): 7 zgłoszeń (critical 1, high 5, moderate 1) — zgodnie z raportem operatora.
- Sprawdzone niezależnie: audit.json (before, varA, varB, varC, varA2); lock fixprobe (wersje po naprawie); liczby z `git grep` na 47e26ba948; numery linii w `.github/workflows/dependency-audit.yml` (10–11, 19, 25, 70, 105), `rust-renderer.yml` (254, 258–260), `build-web.sh` (14, 23); workflow `npm ci`/`npm run build` (msrv 144–145, rust-lint 264–265, tauri-windows 61, frontend-v2 105); martwe odwołanie `build-improvepreview.ps1:6`.

## Weryfikacja kryteriów
- K1 (npm audit na SHA bazy, każde zgłoszenie: pakiet, wersja, serwer dev vs. wydawana gra, poprawka): spełnione. Wersje w locku bazy zgodne (nanoid 3.3.14, postcss 8.5.15, source-map-js 1.2.1, parse5 8.0.1, undici 7.28.0, vite 5.4.21, esbuild 0.21.5 zagnieżdżony). Wersje po `npm audit fix --package-lock-only` zgodne z raportem (nanoid 3.3.20, postcss 8.5.35, source-map-js 1.3.0, parse5 8.1.1, undici 7.30.5, entities 8.0.0→9.0.0, jsdom 29.1.1 bez zmian). Po naprawie zostają tylko vite i esbuild (2 zgłoszenia).
- K2 (warianty A/B/C z kosztem, rekomendacja): spełnione. Wyniki audytu wariantów zgodne z raportem: V8 (varA) 2 high (parse5, undici); V6 (varB) 5 high; VC (varC) 6 (1 critical + 5 high); V8+jsdom 31.3.0 (varA2) 0. Wymagania Node dla vite 8.4.6 (`^20.19.0 || >=22.12.0`) potwierdzone w locku varA. Peer vite-plugin-singlefile (`^5||^6||^7||^8`) potwierdzony w locku varB. Fix esbuild wg npm to vite 8.4.6 (semver-major), zgodnie z opisem wariantów.
- K3 (git diff gra/ pusty): spełnione.
- Dodatkowo: lista 43 plików jsdom w gra/ potwierdzona (b122257893 i 47e26ba948); komentarze jsdom w gra/src zgodne (battleScene 2024/9635, aiCivPicker 6/12, cityPanel 3266, empireDetailPanel 1681/1718/1721); 5 konfiguracji vite w korzeniu gra/ potwierdzona; 13 w gra/tools potwierdzone; 125 plików gra/tools z `vite build`/`npx vite`/`bin/vite` potwierdzone; undici = 23 unikalne advisory (audit.json); CI: linie 19/25 (`"!gra/**"`), 70/105 (wykluczenia), 10–11 (komentarz zakresu) zgodne; rust-renderer.yml:254 (build-web.sh) i 258–260 (playwright z $WEB_COMPARE_WORK/gra/node_modules) zgodne; build-web.sh:14 `npm install --no-save --ignore-scripts` i :23 esbuild zgodne.

## Ustalenia
1. (nit, poprawka faktograficzna) `10-operator-r1.md:13` — w wierszu vite podano „<=6.4.5 (critical; m.in. GHSA-4w7w-66w2-5vf9, … GHSA-9jrq-w75r-8gcw, GHSA-rq7h-c2jc-7f22, GHSA-fx2h-pf6j-xcff; plus launch-editor)”. Wg audit.json: critical jest tylko zbiorczy wpis vite (advisory GHSA-p4f5-76q4-ffq7); GHSA-4w7w-66w2-5vf9 ma severity moderate, GHSA-9jrq-w75r-8gcw ma severity low, GHSA-rq7h-c2jc-7f22 i GHSA-fx2h-pf6j-xcff — moderate. Oczekiwana poprawka: przy wymienianiu advisory podać severity każdego z nich (lub zdanie „critical dotyczy GHSA-p4f5-76q4-ffq7; pozostałe moderate/low”). Nie zmienia rekomendacji ani wniosków K1/K2.
2. (nit, do dopisania przy rekomendacji V8) Raport trafnie zaznacza, że vite 8 zmienia bundler (rolldown zamiast rollup) i że `vite.config.ts:46` używa `build.rollupOptions` (potwierdzone grep: `gra/vite.config.ts:46`, także `vite.oblezenie-bitwa.config.ts:68`, `vite.podglad-sektory.config.ts:28`). Oczekiwana poprawka: wskazać te trzy/pięć miejsc przy zaleceniu „do sprawdzenia” — obecnie tylko ogólnie. Nie blokuje.

Bez zastrzeżeń merytorycznych: brak błędu w zakresie K1–K3, brak wyjścia poza allowlistę, brak naruszenia granic (zakaz build/dev w gra/, brak zmian gra/, brak pushu).

## Ocena
K1, K2, K3 spełnione. Raport jest kompletny i jego liczby są odtwarzalne. Pozostałe ustalenia to nity, do uporządkowania w rundzie poprawkowej lub w Obronie; nie wymagają decyzji właściciela.

BLOKADY: brak. Niepewność (przyjęta przez raport, nie do zweryfikowania bez build w gra/): zgodność vite 8 z konfiguracją gra/, czy któryś test CI wywołuje vite build pośrednio przez gra/tools.

RUNDY: 2/10

NASTĘPNY KROK: Obrona r2 (lub Operator r3) — poprawić punkt 1 (severity advisory vite) i opcjonalnie punkt 2; następnie Final Control. Bez integracji i bez pushu.

DEPLOY/PUSH: NIE WYKONANO
