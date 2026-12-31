# 12-obrona-r1: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231 (poz. 133 vite critical, poz. 139 esbuild moderate)
GOAL: Odpowiedzieć na zarzuty 1-4 Evaluatora do 10-operator-r1.md i poprawić raport operatora dowodami; bez zmiany package.json/lock w commicie, bez push/merge/PR, bez zmian w gra/.
ZMIANY/COMMIT: allowlista = katalog runu. Zmieniono `10-operator-r1.md` (K2 wniosek, K3 harness z pinem i target/ES) i dodano `12-obrona-r1.md`. Commit wyłącznie tych dwóch plików (`git add` konkretnych ścieżek). Próby vite 6/8 cofnięto z kopii; package.json/lock w worktree = baza (`cmp` OK, `git status` czysto). Baza kodu: 076ecc77a6 (gałąź claude-wip/d5-vite-analiza).
TESTY: (dowody w sekcjach odpowiedzi; logi w `/tmp/claude-0/s/978716030049/scratchpad/k-r1/`)
- harness z pinem edb8fb56, baza: exit 1, `różnic=6` (minimapHud x2, mapLoadingOverlay formatCaughtError x2, saveLoadDialog x2);
- harness z pinem, wariant B (vite 8.4.6 / esbuild 0.28.2): exit 1, `różnic=6`, ten sam zestaw linii RÓŻNICA co baza;
- harness z pinem, wariant A (vite 6.4.6 / esbuild 0.25.12): exit 1, `różnic=6`, ten sam zestaw;
- build do katalogu poza repo: baza, A, B: exit 0; acorn ecmaVersion 2020 na wszystkich `.js` w `assets/`: 0 błędów (baza 9, A 9, B 10 plików);
- grep `@vite/client` i `import.meta.hot` w dist: 0 trafień we wszystkich trzech buildach.

BLOKADY: Brak blokad technicznych. Zarzut 4 wymaga decyzji orkiestratora (limit rund).

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — harness główny z pinem nie był uruchomiony; teraz uruchomiony dla bazy i obu wariantów. Wynik: exit 1 i `różnic=6` w każdym przypadku, zestaw różnic identyczny (diff linii RÓŻNICA: pusty). Różnice są sprzed zmiany (baza 076ecc77a6), więc zmiana wersji vite/esbuild ich nie wprowadza i nie usuwa. Dowód: `<scratchpad>/k-r1/harness-base.log`, `harness-A.log`, `harness-B.log`; poprawiono sekcję K3 w `10-operator-r1.md` (blok „Obrona r1: harness z pinem…", tabela wyników), usunięto stwierdzenie „nie uruchomiono z pinem" (wcześniej: `10-operator-r1.md` linia ok. 46).

2. PRZYJMUJĘ — wniosek w K2 był niedopracowany. Rozstrzygnięcie dowodem: trafienia grepu w `dist/assets/index-*.js` to helper preloadu dynamicznych importów generowany przez `vite build` (funkcja z `modulepreload`, `vite:preloadError`, `__vite__mapDeps([...])`, `import.meta.url`; base: 6 wystąpień `__vite__mapDeps`, 50 `import.meta.url`, 1 `vite:preloadError`; ten sam wzorzec w A i B). Brak kodu klienta dev: `@vite/client` = 0, `import.meta.hot` = 0 (base, A, B). Poprawiono `10-operator-r1.md`, K2, akapit „Wniosek dotyczący zakresu" (dopisek „Doprecyzowanie (Obrona r1, dowód)"): dist nie zawiera kodu dev-servera vite, zawiera runtime preloadu z builda, który nie jest objęty zgłoszeniami.

3. PRZYJMUJĘ — brakowało stanu `build.target` i sprawdzenia składni w wariantach A i B. Dowód: `src-tauri/frontend-v2/vite.config.ts`, linia z `target: 'es2020'` nie zmieniona w A ani B (`git diff` pusty). Bundle A i B zbudowane do katalogu poza repo i sparsowane acornem z `ecmaVersion: 2020` (skrypt `<scratchpad>/k-r1/tools/es-check.mjs`): 0 plików z błędem składni: baza (9), A (9), B (10); z `ecmaVersion: 2021` też 0 błędów, czyli brak składni ES2021+ (logical assignment, static blocks itd.). Grep po `??=`, `||=`, `&&=`, `static {`, `1_000` w dist-B: 0 trafień. Uzupełniono K3 w `10-operator-r1.md` o wyniki i o Node: vite 8 `engines` `^20.19.0 || >=22.12.0`. Ograniczenia zapisane wprost: sprawdzono składnię, nie API przeglądarki; zachowania webview (MSRV WebView2/WebKitGTK/WKWebView) nie weryfikowano uruchomieniem natywnej aplikacji (poza zakresem zlecenia). Tabela MSRV webview nie została podana, bo nie była zmierzona.

4. DO DECYZJI CZŁOWIEKA (orkiestrator) — rozbieżność jest faktyczna i udokumentowana w artefaktach: `00-dispatch.md` (commit 6b192932ef, w worktree) ma `RUNDA: 1/5` oraz `Po 5 rundach LIMIT-5-EXCEEDED`; kontrakt raportu w `CLAUDE.md` ma `RUNDY: <nr>/<5`; zlecenie orkiestratora podaje `Runda 1/10`; `10-operator-r1.md` ma `RUNDY: 1/10`. Obrona nie wybiera limitu: to decyzja orkiestratora, nie wytworu tematu. Nie zmieniano `00-dispatch.md` (poza allowlistą i poza zakresem Obrony). Raport 12 podaje `RUNDY` zgodnie ze zleceniem (1/10) i zgłasza rozbieżność do orkiestratora przed rundą 2.

## Zmiany w tej rundzie (plik:miejsce)

- `dyspozycje/autobot/runs/R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/10-operator-r1.md`: K2 (doprecyzowanie wniosku), K3 (usunięty „nie uruchomiono z pinem"; nowa sekcja „Obrona r1" z tabelą harnessa i wynikami target/ES).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231/12-obrona-r1.md`: ten raport.

## Wniosek dla decyzji właściciela

Bez zmian rekomendacji operatora: wariant A (vite 6.4.6 / esbuild 0.25.12) jako najmniejsza poprawka, z decyzją właściciela o major vite 6. Wariant B daje ten sam wynik na bramkach i harnessie z pinem (6 różnic sprzed zmiany), ale z wyższym Node i większym skokiem. Wariant C wymaga akceptacji ryzyka dev-only. Zakres gra/ wymaga osobnego tematu.

RUNDY: 1/10 (Obrona r1; rozbieżność z limitem 1/5 w 00-dispatch.md do decyzji orkiestratora, zarzut 4)
NASTĘPNY KROK: Final Control/Evaluator sprawdza odpowiedzi 1-4 i dowody; orkiestrator rozstrzyga limit rund (zarzut 4) i decyzję A/B/C.
DEPLOY/PUSH: NIE WYKONANO
