# R-WEB-INTEG-BATTLE-B6-AMBUSH-ON-B5-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (integracja, bez nowych zmian logiki)
TEMAT: R-WEB-INTEG-BATTLE-B6-AMBUSH-ON-B5-Q1
GOAL: scalić kandydatów B6 (BATTEXT 6c6eace6d) i zasadzkę Q98 (AMBUSHC 3ec4bf23c) na bazie ce03de1b3 i zmierzyć bramki względem bazy.
ZMIANY/COMMIT: gałąź `autobot-wip/INTEG-B7C-r1` (od ce03de1b3). Merge 1: `98b4e5426` (6c6eace6d, bez konfliktów). Merge 2: `7a94d772f` (3ec4bf23c, auto-merge `gra/src/battle/battleScene.ts`, bez konfliktów). Wynik: 32 pliki, +619/−27 względem ce03de1b3. Allowlista zachowana: tylko merge kandydatów i ten raport.
K2 (ancestry): 6c6eace6d, 3ec4bf23c i ce03de1b3 są przodkami HEAD. `git diff --check ce03de1b3..HEAD` czysty.

## TESTY (kandydat 7a94d772f; baza ce03de1b3 NIE uruchomiona w tej rundzie)

- Typecheck `npx tsc --noEmit` (gra/): rc=2, 1 błąd: `src/ui/eventViewport.ts(38,24) TS2488` (znany, zgodnie z dispatchem; naprawiony na main 1a571aee1, obecny w bazie ce03de1b3). Brak nowych błędów typu.
- Build `vite build --outDir` poza repo (poza /tmp, katalog usunięty po teście): rc=0, `built in 29.99s`.
- Testy headless (node tools/*.cjs), wyniki z surowego wyjścia:
  - logic-test: LOGIC OK (213/213); tech-tree-test: 20/0; research-test: ALL GREEN
  - unit-replace-test: 21/21; unit-replace-archer-slinger: 51/0; unit-replace-full-cost: 40/0; unit-replace-multitype-walk: 25/0; unit-replace-promotion-table: PASS 32 wpisów; unit-replace-army-multi-select: rc=0 (Chromium/live NIE ZMIERZONO)
  - combat-test: All sanity checks passed; unit-power-test 6/0; unit-power-sort-test 13/0
  - units-battle-rules-data-test: 76/0; unit-descriptions-hybrid-test: 98/0; wiki-rules-text-guard-test: 28 PASS / 6 PASS / 0 FAIL; wiki-no-dev-keys-guard-test: 3 wzorce bez trafień
  - battle-ambush-c-shape-deploy-test: 50 OK / 0 FAIL
  - battle-manual-q90-player-no-doctrine-test: passed
  - zelazo-super-rzym-grecja-real-render-test: 92/0
- Sweep wszystkich headless `ambush-*.cjs` i `battle-*-test.cjs` (bez `*browser*` i `*live*`), limit 150 s na plik, 83 pliki:
  - rc=0: 76
  - rc=2: `ambush-deploy-identity-test` — SKIP (wymaga `AMBUSH_BASE_GRA` na bazę; porównanie z bazą NIE ZMIERZONO)
  - rc=124 (przekroczony limit 150 s, NIE wynik czerwony): `battle-after-strike-test`, `battle-cavalry-melee-exception-mutation-test`, `battle-collision-arbitration-test` (w logu przed timeoutem: `Failed to scan for dependencies` z entries gra/*.html — zachowanie do sprawdzenia na bazie), `battle-pursuit-ally-claim-test`, `battle-pursuit-move-behavior-test`, `battle-skip-equals-auto-resolve-test`. NIE ZMIERZONO do końca; wymagają dłuższego limitu i porównania z bazą.
- Testy przeglądarkowe (`battle-*browser*`, `battle-*-live*`): NIE URUCHOMIONE w tej rundzie. Czerwienie znane z dispatchu (battle-defeat-survivor-retreat-browser-test, battle-manual-melee-browser-test) NIE POTWIERDZONE jako identyczne z bazą — NIE ZMIERZONO.
- Nie uruchomiono `npm run build` ani `dev` (zakaz). Nie zmieniano `WERSJE.md`.

## SPRZĄTANIE PO TESTACH
Testy `battle-large-mixed-doctrine-matrix-test` i ranged-probe zapisały zmiany w śledzonych plikach `dyspozycje/autobot/runs/R-BITWA-BTF-MIXED-ARMY-DOCTRINES-Q1/01-matrix.json` i `.../R-BITWA-ATAK-LUCZNICY-POZA-ZASIEGIEM-Q1/evidence/chromium-ranged-attack-probe-report.json`. Przywrócono je `git checkout --` (poza allowlistą; nie są w commicie).

## BLOKADY
- Porównanie z bazą ce03de1b3 dla testów przeglądarkowych i dla 6 testów z timeoutem: NIE ZMIERZONO w tej rundzie.
- `ambush-deploy-identity-test` wymaga katalogu bazy (SKIP).
- Brak nowych czerwieni w przebiegu headless nie wykazano dla testów przeglądarkowych (nie uruchomiono).

## UWAGI-DLA-ORKIESTRATORA
- Dysk przed startem: 7,0 GB wolne (83% użycia). Po sprzątaniu tmp tematu nie usuwano nic poza katalogiem build (usunięty).
- `node_modules` w gra/ zainstalowane (`npm ci --ignore-scripts`) w worktree — do usunięcia przy sprzątaniu worktree.
- Rekomendacja: rundę 2 poświęcić na (a) bazę ce03de1b3 dla tych samych 83 headless + 6 timeoutów (limit 500 s), (b) przeglądarkowe battle-* dotykające zasadzki/rozstawienia/hybryd szeregowo, z 1 Chromium naraz.

## NASTĘPNY KROK
Operator runda 2: uzupełnić porównanie z bazą (K3/K4) wg powyższych luk; potem Evaluator (Sonnet) i Final Control.

DEPLOY/PUSH: NIE WYKONANO
