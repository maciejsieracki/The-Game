# 14-operator-r2 — R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225
GOAL: Kto zmienia renderer, może przed pushem jednym poleceniem porównać z webem wybrane sceny; gdy narzędzi brakuje, dostaje NIE SPRAWDZONO z gotowym poleceniem, nigdy zielone.

ZMIANY/COMMIT:
- Kod poprawek R2: commit `01acd3d23` (gałąź claude-wip/d5-wc-lokalnie, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-wc-lokalnie). Raport: osobny commit po nim (SHA w polu `commit` odpowiedzi).
- Allowlista (tylko pliki `tools/`, katalog runu; `rust-port/renderer`, `gra/`, workflow i skrypty środowiska bez zmian):
  - `tools/web-compare-lokalnie.mjs`
  - `tools/web-compare-lokalnie.test.mjs`
  - `tools/bramki-przed-push.map.json`
  - `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225/14-operator-r2.md`
- Niescommitowany, nie mój w tej rundzie: `11-evaluator-r1.md` (raport Evaluatora R1 zostawiony w worktree bez commitu, jak po R1). Nie dodawałem go do commita, bo nie jest zapisem tej rundy Operatora. Do decyzji orkiestratora.
- Trailery commita: zgodnie z atrybucją z system-reminder (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i link sesji), a nie dosłowne `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Powód: atrybucja systemowa ma pierwszeństwo nad tekstem zadania.

### Poprawki z listy Final Control R1

1. **Gołe słowo "network" (naprawiona wada, nowa w R1).** Stara reguła `NETWORK = /…|network/` w `classifyPrep` klasyfikowała esbuild z `./map/road-network` jako NIE SPRAWDZONO. Teraz `tools/web-compare-lokalnie.mjs:73` (`NETWORK_TOKEN`, bez gołego słowa), `:75` (`NETWORK_CONTEXT`: npm, getaddrinfo, fetch failed, registry.), `:133–135` (`isNetworkFailure`: token liczy się tylko w linii npm lub w błędzie Node), użycie w `:143`.
   - Dowód na realnym wyjściu: świeży katalog roboczy, PIN `9defa84658e373cb79951e42cee6b4facb01e902` (ta sama konfiguracja co w dowodzie Final Control). Log przygotowania: `✘ [ERROR] Could not resolve "./map/road-network"`. Wynik: `WYNIK: CZERWONA … powody: przygotowanie bundla web (build-web.sh) nie przeszlo, kod 1`, exit 1.

2. **Zła ścieżka w podpowiedzi (naprawiona wada, zle polecenie).** Stała `BUILD_WEB_HINT` w `tools/web-compare-lokalnie.mjs:43` wskazuje `bash rust-port/renderer/tools/web_compare/build-web.sh <katalog roboczy> (sprawdz siec i npm)`. Użycie w `:326`. Test `prep: the hint names build-web.sh by its real path…` sprawdza, że ścieżka z podpowiedzi istnieje i jest równa `BUILD_WEB_SH`.
   - Dowód na realnym wyjściu: świeży katalog, fałszywy `npm` na PATH wypisujący `npm ERR! code ENOTFOUND registry.npmjs.org` (wyłącznie do tego testu, usunięty). Wynik: `nie sprawdzono: brak sieci przy przygotowaniu bundla web (npm w katalogu roboczym); co uruchomic: bash rust-port/renderer/tools/web_compare/build-web.sh <katalog roboczy> (sprawdz siec i npm)`, exit 3.

3. **Test `--plan` (nit).** `tools/web-compare-lokalnie.test.mjs`, test `usage: an unknown option is a usage error, and --plan runs nothing` (:279). Teraz: katalog tymczasowy, `PIN=HEAD`, `CHROMIUM_PATH` = binarka node, `VK_ICD_FILENAMES` = plik `lvp_icd*`, `WEB_COMPARE_JAKOSCI=medium`, więc preflight przechodzi deterministycznie. Asercje: exit 0, linia `(--plan: nic nie uruchomiono)`, brak `przygotowanie bundla web` i `nie sprawdzono:`, brak katalogu roboczego. Test skanowania (`scenes: …`, :~250) też używa katalogu tymczasowego i sprawdza brak katalogu roboczego. Żaden test nie zapisuje już do repo.

4. **Brak podpowiedzi dla cargo/npm (nit).** `tools/bramki-przed-push.map.json:138`: `"podpowiedz": "brak cargo: zainstaluj Rust przez rustup (https://rustup.rs); brak npm: sudo apt-get install -y npm"`. Test `gate map: …` (:306) sprawdza, że bramka ma podpowiedź dla obu narzędzi.
   - Dowód na realnym wyjściu bramki (cargo nieobecne na PATH, `node tools/bramki-przed-push.mjs --pelne --base 8732ae63d…`): `[NIE SPRAWDZONO] web-compare-lokalnie  powod: brak narzedzia cargo; co uruchomic: brak cargo: zainstaluj Rust przez rustup (https://rustup.rs); brak npm: sudo apt-get install -y npm`.

Porządek: poprawka 1 zmienia tylko klasyfikację przygotowania, nie klasyfikację przebiegu (`classifyRun`) ani progi. Zmiana w `classifyPrep` jest zlokalizowana i pokryta testami (także mutacją, niżej).

### TESTY

Testy jednostkowe i skrypty (po poprawkach, worktree `wt-wc-lokalnie`):
- `node --test tools/web-compare-lokalnie.test.mjs`: 27/27 zielone (w R1: 18 testów).
- `node --test tools/bramki-przed-push.test.mjs`: 64/64 zielone.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 400/400 zielone.
- `git diff --check`: czysto.
- `node --check tools/web-compare-lokalnie.mjs`: składnia OK.
- actionlint: nie uruchamiano, bo w tej rundzie nie zmieniono żadnego workflow.

Mutacja (reguła przeciw samooszukiwaniu, kopia pliku, nie `git checkout`):
- Przywrócona gołe słowo `network` (`isNetworkFailure` zwraca `/network/.test(output)`): czerwone 3 testy `prep: a network failure…` (12), `prep: an esbuild error…` (13), `prep: network tokens…` (14); wynik 24 zielone, 3 czerwone.
- Po przywróceniu pliku z kopii: 27/27 zielone.

Realne przebiegi (czas CPU i real zgodnie z wyjściem skryptu):
- (a) Poprawka 1: PIN `9defa846…`, świeży katalog. Przygotowanie 1,6 s real. Czerwona przez `road-network`, CZERWONA, exit 1 (patrz wyżej).
- (b) Poprawka 2: fałszywy npm z ENOTFOUND, świeży katalog. NIE SPRAWDZONO z prawidłową ścieżką, exit 3 (patrz wyżej).
- (c) Poprawka 4: bramka bez cargo na PATH, NIE SPRAWDZONO z podpowiedzią (patrz wyżej).
- (d) Zielona ścieżka end-to-end, bez poprawek w tym przebiegu, ale po zmianie przygotowania: `WEB_COMPARE_JAKOSCI=medium`, domyślne sceny `terrain cities`, prawdziwy ICD lavapipe (bez fałszywego), prywatny `CARGO_TARGET_DIR` w worktree (świeży, usunięty po przebiegu), `CARGO_INCREMENTAL=0`, `CARGO_PROFILE_*_DEBUG=0`. Wynik: `WYNIK: ZIELONA lokalnie`, exit 0. Przygotowanie bundla 2,2 s real. Medium 51,1 s (łącznie z zimną kompilacją testu). terrain: MAE 0,21, SSIM 0,9954, `RESULT … → PASS`; cities: MAE 0,17, SSIM 0,9913, `RESULT … → PASS`. Adapter: `llvmpipe … backend=Vulkan`, referencyjny. Linia `UWAGA-BRAMKI: przegladarka Chromium lokalnie 159.0.8154.112, pin playwright-core 149.0.7827.55: inna wersja niz w CI, wynik orientacyjny` (B5).
- (e) Domyślny zestaw bramek bez `--pelne`, `--base 8732ae63d…`: zielone `bramki-testy`, `git-diff-check`, `i18n-kod-en`, `web-compare-lokalnie-testy`; `web-compare-lokalnie` NIE URUCHOMIONO (długa, jak wcześniej); exit 0. Czasy krótkich bramek bez zmian (rzędu sekund).

Czego w tej rundzie NIE uruchomiono (notka, nie ukrywam):
- Pełny `--pelne` i wysoka jakość (`high`, libEGL/ANGLE): classifyRun ani wymagania `high` nie były zmieniane, więc nie powtarzano. Do decyzji Evaluatora, czy chce pełnego przebiegu.
- Mutacja obrazu w realnej scenie (`WEB_COMPARE_DROP_OBJECT=1`) była już w R1 i nie była powtarzana.

Katalogi robocze: `.target` w worktree usunięty po bramkach (brak katalogów `target` w worktree). Katalogi tymczasowe rundy R2 w scratchpadzie usunięte. Zostawiono `wc-work-lokalnie` z R1 (bundle pinu 07d2fbd72, ponownie używany katalog roboczy B3, 229 MB) i logi R1.

BLOKADY:
- Brak twardych blokad.
- Pin 07d2fbd72 jest w repo. Pin `9defa846…` (z dowodu Final Control) też jest w repo, ale jego przygotowanie nie przechodzi (esbuild nie znajduje modułów `./map/…`). To jest realny błąd bundla tego pinu, nie błąd skryptu. Skrypt klasyfikuje go poprawnie jako CZERWONA. Nie badałem, dlaczego pin jest niespójny: poza zakresem tematu.
- Chromium lokalny 159 ≠ pin 149 (znane, nazwane w wyniku).

RUNDY: 2/5 (ostatni werdykt: Final Control R1 — poprawki 1–4 wykonane w tej rundzie).

NASTĘPNY KROK: Evaluator R2 (ten sam TEMAT i ID), potem Final Control R2. Integracja, deploy i push dopiero po Final Control i osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
