# 13 Final Control — R-CLAUDE-D5-HARNESS-CZERWONE-K-A-20261231, runda 1/10

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-A-20261231
GOAL: Poz. 144 — naprawić czerwone harnessy run-k01a..k05b (src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json), wpiąć do CI, usunąć wyjątki; czerwień z różnicy zachowania gry opisać, nie zmieniać oczekiwań na ślepo.
STAN ZWERYFIKOWANY: ceb53d93a709836c8bc67bdb1d28eeb8377e9a8e (gałąź claude-wip/d5-hka). Baza: c519f10448 (merge-base potwierdzony).
ZAKRES: 10 plików zmienionych względem c519f10448: .github/workflows/frontend-v2.yml; tools/dom-harness-ci-exceptions.json; tools/dom-harness/{run-k01b.mjs, run-k02-styles.mjs, run-k05a-units.mjs, mutate-k05a-units.mjs, mutate-k01b-k02-styles.mjs (nowy)}; katalog runu (00/10/12). Wszystko w allowlistcie (tools/**, frontend-v2.yml, katalog runu). Brak zmian w gra/, src/, package.json. Brak commitów, pushów, PR i deployu w tej rundzie.
RUNDY: 1/10

## Zarzuty — orzeczenia

1. K1 (lista czerwonych harnessów z plik:linia): NAPRAW — zamknięte w tym raporcie. Pomiar i tabela K1 poniżej. Uwaga: tabela „w raporcie 12-obrona-r1.md" nie została przeze mnie zweryfikowana (katalog raportów poza zakresem FC); zamyka zarzut tabela z tego raportu.
2. K2 mutacje run-k01b / run-k02-styles: NAPRAW — zweryfikowane. mutate-k01b-k02-styles.mjs przy pinie 9b019a7d8: mutacji=18 zabitych=18 przezytych=0 (EXIT 0). Źródło: scratchpad fcv/mutate-k01b-k02-pinB.log.
3. run-k01b.mjs nagłówek/usage na 9b019a7d8: NAPRAW — zweryfikowane (run-k01b.mjs:4-9, :61). Pin A (edb8fb56): EXIT 1, F FAIL (roznice 37). Pin B (9b019a7d8): EXIT 0, WYNIK ZIELONE (X,E,F,P,N,J).
4. run-k02-styles.mjs nagłówek/usage na 9b019a7d8: NAPRAW — zweryfikowane (run-k02-styles.mjs:4-9, :53). Pin A: EXIT 1, asercji=14 różnic=4 (CSS po 1. i 2. wywołaniu). Pin B: EXIT 0, asercji=14 różnic=0, długość CSS 105748=105748.
5. run-k05a-units.mjs nagłówek/usage: NAPRAW — zweryfikowane (run-k05a-units.mjs:4-6, :17, :35). Pin A: EXIT 1, porownan=6136 roznic=53. Pin B: EXIT 0, porownan=6136 roznic=0. Nieblokujące resztki: mutate-k05a-units.mjs:28 (komunikat usage) nadal podaje „z edb8fb56" (zarzut podawał ok. linii 33/19; faktycznie linia 28) — poprawić przy okazji, nie blokuje.
6. frontend-v2.yml komentarz K-series B: NAPRAW — zweryfikowane (.github/workflows/frontend-v2.yml:221-226). W kroku B jest 11 wywołań run-*.mjs, z czego 5 z --pin-dir: run-k08c-wiring, run-k08c-podzial-pin, run-k01b, run-k02-styles, run-k05a-units — zgodnie z opisem. actionlint (frontend-v2.yml) EXIT 0. Dodatkowo run-k08c-wiring i run-k08c-podzial-pin na pinie 9b019a7d8: EXIT 0 (oba).
7. run-k05a-units.mjs atrapa brandAssets (uwaga, nieblokująca): NAPRAW — zweryfikowane. Atrapa w run-k05a-units.mjs:267-276, komentarz w :269-271 zapisuje, że K05A nie porównuje treści ikon. Ograniczenie pokrycia: ikony portu niezmierzone przez k05a.

## Pin: zmiana referencji k01b/k02-styles/k05a (ocena meritum)

Przepięcie referencji z edb8fb56 na 9b019a7d8 nie jest ślepą zmianą oczekiwań. Dowody: (a) CI dla tego kroku już używa repin-ui3-9b019a7d8 (web-pins.tsv, linia 6); (b) różnice pin A są różnicami zachowania webu między pinami, a port odpowiada nowszemu webowi — np. k05a: port czyta isCityUnderSiege (UI-3-E), k01b: wyzwienieSummaryLabel na pinie A nie ma „/turę · ±%", port i pin B zgodne; (c) wynik zmierzony na obu pinach. Różnica została opisana w nagłówkach harnessów. Nie wymaga decyzji człowieka.

## Tabela K1 — harnessy czerwone (pomiar FC na ceb53d93, pin edb8fb56 = pin A)

| harness | wynik | przyczyna (plik:linia) |
|---|---|---|
| run-k01a | EXIT 2 (usage: wymagane --sel-pin-dir) | wpis w exceptions: __k01a_pin_ref.ts:280:10 (Expected ")" but found ">="); bramka A 82 rozbieżności |
| run-k03-units | EXIT 1, asercji=34 roznic=11 | ROZNICA buildGrowthProgressTooltipCard: nakarmione, tempo > 0 — case run-k03-units.mjs:213-214; porównanie :184 |
| run-k04b-units | EXIT 1, PRZYPADKI=98 OK=94 ROZNICA=4 | appendRecruitMilitaryResourceStrip / appendBuildActionButtons / renderSurowce — porównanie run-k04b-units.mjs:184, podsumowanie :464 |
| run-k04c-units | EXIT 1, wektory=84 zielone=80 bledne=4 | kult:brak-religii run-k04c-units.mjs:229 (pin :3978-3979); kult:zasieg :212 (pin :3890); zam:wzor-rownowaga |
| run-k04d-units | EXIT 1, wektory=80 zielone=79 bledne=1 | kult:granice run-k04d-units.mjs:237 (pin :5968) |
| run-k05b-dto | EXIT 2, TypeError reading 'font_scale' | src/ui/cityPanel/k05a-fundament.js:4722:37 (bundle harnessu); blad harnessu |
| run-k05b-units | EXIT 1, Error pin cities.ts:552 != HANDEL_PCT_STEP | run-k05b-units.mjs:70 (wzorzec stałej, extractCityConst :146) |
| run-k06a-units | EXIT 2, esbuild: brak loadera .svg | src/ui/icons/brand/menu-emblem.svg?raw i tier1/res-science-24.svg?raw (błąd budowania, bez porównania) |

Uwaga: wpisy w tools/dom-harness-ci-exceptions.json dla k03, k04b, k05b-dto, k05b-units nadal mają przyczynę bez pełnego plik:linia — nieblokujące, poprawić przy okazji.

## Tabela kryteriów końca (K1–K3) — pomiar na ceb53d93a709836c8bc67bdb1d28eeb8377e9a8e

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: lista czerwonych harnessów z przyczyną (plik:linia) | pomiar pin A i odczyt exceptions — tabela K1 powyżej, 8 pozycji | spełnione |
| K2a: naprawione (k01b, k02-styles, k05a) przechodzą w CI-owym wywołaniu | `node tools/dom-harness/run-k01b.mjs --pin-dir <pinB>` EXIT 0 (ZIELONE X,E,F,P,N,J); `run-k02-styles.mjs` EXIT 0 (różnic=0); `run-k05a-units.mjs` EXIT 0 (roznic=0). Pin B = `git archive 9b019a7d8 gra/src gra/data`, sha zweryfikowany (git cat-file). Nie uruchomiono przez .github/scripts/web-pins.sh | spełnione |
| K2b: brak wyjątku dla naprawionych | grep: run-k01b, run-k02-styles, run-k05a-units nie występują w tools/dom-harness-ci-exceptions.json | spełnione |
| K2c: mutacja czerwieni | `mutate-k01b-k02-styles.mjs --pin-dir <pinB>`: mutacji=18 zabitych=18 przezytych=0 EXIT 0; `mutate-k05a-units.mjs --pin-dir <pinB>`: mutacji=83 zabitych=83 rownowaznych=0 przezytych=0 EXIT 0 | spełnione |
| K2d: harnessy pinowe CI krok B | `run-k08c-wiring.mjs` i `run-k08c-podzial-pin.mjs --pin-dir <pinB>` EXIT 0 | spełnione (dodatkowa kontrola) |
| K3a: npm run check | `npm ci` w worktree EXIT 0; `npm run check` (src-tauri/frontend-v2) EXIT 0 (verify-port-completeness: bez_wpisu=0; verify-repin-r4-exclusions: niezgodnych=0) | spełnione |
| K3b: tools/*.test.mjs | `node <plik>` dla 20 plików tools/*.test.mjs oraz tools/dom-harness/*.test.mjs: 0 niepowodzeń | spełnione |
| K3c: actionlint | `actionlint .github/workflows/frontend-v2.yml` EXIT 0 | spełnione (tylko zmieniony workflow; pełnego skanu wszystkich workflowów nie robiono) |
| K3d: git diff --check | `git diff --check c519f10448 ceb53d93` EXIT 0 | spełnione |
| Ograniczenie: bez npm run build/dev w gra/ | `git diff --name-only c519f10448 HEAD` nie zawiera gra/; nie uruchamiano build/dev | spełnione |

Nie da się zmierzyć w tej rundzie: K-criteria nie obejmują cargo ani natywnej aplikacji Tauri (zgodnie z dispatchem nie uruchamiano; CARGO_TARGET_DIR nie był używany, katalog .target nieobecny). Tabeli K1 z raportu operatora/obrony nie weryfikowano (katalog raportów poza zakresem FC).

## Ustalenia nieblokujące (do poprawy przy okazji, bez kolejnej rundy)

- tools/dom-harness/mutate-k05a-units.mjs:28 — komunikat usage nadal wskazuje pin edb8fb56; zmienić na 9b019a7d8.
- tools/dom-harness-ci-exceptions.json — wpisy run-k03-units, run-k04b-units, run-k05b-dto, run-k05b-units bez pełnego plik:linia.

## Stan repo po weryfikacji

Worktree FC (fc-SS-CZERWONE-K-A-20261231-r1) usunięto po pomiarach (git worktree prune). Pliki pinów usunięto; logi zostają w /tmp/claude-0/s/978716030049/scratchpad/fcv/. Nie zmieniono kodu operatora, nie commitowano, nie pushowano.

NASTĘPNY KROK: integracja orkiestratora (PASS-WITH-NOTES, defenseNeeded=false); uwagi nieblokujące jak wyżej.
DEPLOY/PUSH: NIE WYKONANO
