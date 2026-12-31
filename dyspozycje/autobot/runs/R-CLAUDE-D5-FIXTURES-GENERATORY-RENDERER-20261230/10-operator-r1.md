STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-GENERATORY-RENDERER-20261230
GOAL: Wiadomo, które generatory odtwarzają fixture bajt w bajt i od czego zależą; odtwarzalne pilnuje test w CI, reszta jest opisana.
ZMIANY/COMMIT: allowlista = katalog runu. Zmieniony jest tylko ten raport (10-operator-r1.md). Zero zmian w rust-port/, gra/, tools/, .github/. Commit: patrz sekcja "Commit" na końcu.
RUNDA: 1/10 (Operator, haiku medium)

## Pomiar PRZED (K1, stan worktree eefb0462a6, baza c96fa1fcdb)

- `git status --short` w worktree: czysto (0 zmian). `df /tmp`: 18G wolne z 252G (75%).
- Katalogów fixture: 31 (`rust-port/renderer/tests/fixtures/`), plików: 577.
- Pliki generatorów wg nazwy (`gen*.ts|mjs|sh`): **37** plików w **26** katalogach.
  Rejestr mówi 13 — rozbieżność, do wyjaśnienia przez właściciela rejestru.
- Bundlery `build*.mjs`: 12 (budują bundle esbuild dla gen*.ts; same nie generują fixture).
- Mutatory `mutate*.py`: 5 (battle3d; nie są generatorami, ale zmieniają dane — do decyzji, czy są w spisie).
- Pliki pomocnicze (shimy, dom_stub, builders.json, relief_shim.ts, three_shim.ts): nie liczone jako generatory.

## Spis generatorów (K1, z nagłówków plików; "Zależności" wg komentarzy w kodzie)

Grupa A: węzeł, bez przeglądarki, bez gra/ (zmierzone poniżej):
- jsmath/gen.mjs — `node gen.mjs <out>`; brak wejść z repo; wyjście: 12 plików .bin + manifest.json.
- unit_core/gen_trig.mjs — `node gen_trig.mjs <out>`; wyjście trig.json.
- jsnum/gen_to_fixed.mjs — `node gen_to_fixed.mjs > to_fixed.txt`; brak wejść.
- geom/gen_fixtures.mjs — `node gen_fixtures.mjs <three-root> <out>`; zależność: three@0.169.0 (npm).

Grupa B: esbuild bundle + node, web-kod z `git archive <pin> gra/src gra/data` (pin: edb8fb56, 9b019a7d8 albo 07d2fbd72), three@0.169.0, esbuild 0.24.0 (npm). Nie zmierzone w tej rundzie:
- units_braz, units_kamien, units_zelazo (build.mjs && gen.mjs <out>)
- unit_core/gen.ts (build.mjs && gen.mjs <out>)
- battle3d: gen.ts/gen.mjs (build.mjs), gen_dynamics, gen_field, gen_picking, gen_units (każdy z własnym build_*.mjs), plus mutate*.py
- misc: gen.ts (build.mjs), gen_relief.ts (build_relief.mjs)
- camera, cities, core, decor, improvements, pick, rivers (build.mjs ze ścieżką do esbuild), terrain, wonders — gen.ts z bundlem (README mówi: uruchamiać tylko poza repo)

Grupa C: Chromium (Playwright) — zależności: przeglądarka w wersji pinowanej (chromium-1194, playwright 1.56.1 wg komentarzy), PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers, NODE_PATH=/opt/node22/lib/node_modules. Nie zmierzone:
- atlas/gen.sh + gen.ts (esbuild) + gen_gl.mjs (headless Chromium 141)
- cityoverlay/gen.mjs + gen.ts (playwright, Chromium 141)
- overlay/gen.mjs + gen.ts (playwright, Chromium 141)
- labels/gen.mjs (Chromium 141, THREE_DIR, styl z gra/index.html)
- raster/gen.mjs (Chromium, --disable-gpu)
- text/gen.mjs, textmix/gen.mjs (Chromium; text czyta gra/data/city-names-pools.json)
- image/gen.mjs (Chromium; czyta gra/src/assets/portrety/*.jpg i gra/src/ui/icons/brand/**)

Grupa D: wymaga GPU/WebGL — nie zidentyfikowano jawnie w nagłówkach; do sprawdzenia w K1 przed decyzją o CI.

## Pomiar PO — odtwarzalność bajt w bajt (scratch poza repo, katalogi świeże, wynik porównany z committed fixture)

| Generator | Komenda | Rezultat | Uwagi |
|---|---|---|---|
| jsmath/gen.mjs | node gen.mjs <out> | 12/12 .bin identyczne; manifest.json różny | różnica: pola "node" i "v8" (v22.22.0 / node.33 w repo, v22.24.0 / node.57 tutaj). Dane bajtowe identyczne. |
| unit_core/gen_trig.mjs | node gen_trig.mjs <out> | trig.json różny w 2 polach meta, pole "data" (538848 znaków) identyczne | ta sama przyczyna: node.version i v8 |
| jsnum/gen_to_fixed.mjs | node gen_to_fixed.mjs > to_fixed.txt | różni się tylko linia 1 (nagłówek "# node v22.22.0 v8 ... node.33 cases 27808") | reszta 27808 przypadków identyczna |
| geom/gen_fixtures.mjs | npm pack three@0.169.0 -> node gen_fixtures.mjs <pkg> <out> | 14/14 plików identyczne (box, circle, cone, curve, cylinder, extrude, ops, plane, polyhedron, ring, shape, sphere, torus, tube) | 94 przypadki |

Wniosek z pomiaru: 4 generatory z grupy A reprodukują dane bajt w bajt. Trzy z nich
(jsmath, unit_core/gen_trig, jsnum) zapisują do wyjścia wersję node i V8. Przy porównaniu
bajtowym trzeba albo pinować node v22.22.0 (w sandboxie dostępny jest v22.24.0), albo
porównywać tylko pola danych. To jest decyzja projektowa (DECISION_REQUIRED-lite) dla K3.

## Dlaczego K3, K4, K5 nie zostały wykonane w tej rundzie

- K1 jest zmierzone tylko dla 4 z 37 generatorów (grupa A). Grupy B i C (33 pliki) wymagają
  esbuild 0.24.0 i three@0.169.0 z npm (dostępne — npm view potwierdził) oraz przeglądarki.
  W sandboxie jest chromium-1243 (/opt/pw-browsers/chromium-1243) i playwright 1.63.0 w
  /opt/node-tools, a pin to chromium-1194 i playwright 1.56.1. Wynik bajtowy dla grupy C na innej
  wersji przeglądarki nie jest dowodem zgodności; trzeba pobrać pinowaną wersję albo uznać ją za niedostępną.
- Strażnik w tools/ (K3) przy zasadzie z kryteriów ("nieuruchomiony generator = błąd") oblałby CI
  na grupie B/C, dopóki nie ma decyzji, które generatory są w CI. Nie zaimplementowano go, żeby nie
  wprowadzić czerwonego kroku w tools-testy.yml.
- K4 (krok w tools-testy.yml, pomiar czasu) i K5 (mutacja bajtu w kopii fixture) zależą od K3.

## Blokady i decyzje

1. Brak decyzji o porównaniu metadanych node/V8 (pin node v22.22.0 w CI czy porównanie tylko danych).
2. Rozbieżność liczby generatorów: rejestr 13, pliki 37 w 26 katalogach. Trzeba potwierdzić, czy
   bundlery build*.mjs i mutatory mutate*.py mają być w spisie.
3. Przeglądarka: pinowana chromium-1194 / playwright 1.56.1 nieobecna w sandboxie (obecne 1243 / 1.63).
4. Rundy 2–5 (haiku) mogą zmierzyć grupę B (esbuild + three z npm, pin edb8fb56) i grupę C po
   pobraniu pinowanej przeglądarki. Dopiero potem K3/K4/K5.

## Sprzątanie
- Usunięto scratch d5fx-r1 i d5fx-geom (poza repo). Brak katalogu cargo target (nie uruchamiano cargo).
- Worktree tematu nie usunięto.

## TESTY
- Pomiar K1: patrz tabela wyżej (4 generatory, bajt w bajt).
- K5, node --test, actionlint, KOD-EN, git diff --check: NIE WYKONANO (brak zmian kodu; zostanie wykonane po K3).

## RUNDY
1/10. Ostatni werdykt: BLOCK (K3–K5 nie wykonane, K1 częściowe). Decyzja wymagana: punkty 1–3 wyżej.

## NASTĘPNY KROK
Runda 2 (haiku): zmierzyć grupę B (esbuild 0.24.0 + three 0.169.0 z npm, pin edb8fb56), potem decyzja w sprawie node-pin i przeglądarki (grupa C).

## Commit
Commit w worktree tematu (claude-wip/d5-fixtures) z tym raportem; allowlista: katalog runu.

DEPLOY/PUSH: NIE WYKONANO
