# 35-evaluator-r7 — R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145 — ocena rundy 7 (Operator 34-operator-r7.md, commit fa70c16a2f) względem kryteriów dispatchu (K1–K3) i dopisków r3, r5, r6. Ocena w świeżym worktree `eval-SS-CZERWONE-K-B-20261231-r7` (detached fa70c16a2f, usunięty po ocenie).
ZMIANY/COMMIT: Brak zmian przez Evaluatora. Nie commitowano, nie poprawiano kodu. Jedyny nowy plik: ten raport, w worktree `wt-hkb` (nieśledzony, jak 31/33-r6).

## Zakres diffu (baza 741eb94f04 → fa70c16a2f)
- 40 plików; wszystkie w allowliście dispatchu i dopisków: `.github/workflows/frontend-v2.yml`, `src-tauri/frontend-v2/tools/**`, katalog runu. Brak zmian w `gra/`, `src/`, `locales/`, `package.json`, `WERSJE.md`.
- Zmiany r7 (58dfdb31f4 → fa70c16a2f): krok B CI (+1 linia: run-k08c-owned-purchase-pin), usunięcie wyjątku z dom-harness-ci-exceptions.json, nowe sprawdzenie `exec.<id>.mountClass` w harnessie, mutate-k08c-literals.mjs (pomijanie komentarzy, powody przeżyć), mutate-k07a-units.mjs (powody przeżyć), dwa pliki *-przezycia.json. Zakres zgodny z dispatchem r7.
- `git diff --check` (zakres i r7): EXIT 0.

## Pomiary Evaluatora (świeży worktree, pin 9b019a7d8 = `git archive gra/src gra/data`, poza repo)
- Krok B CI: wszystkie 23 komendy z `frontend-v2.yml` (k08a-units, k08c-wiring, k08c-podzial-pin, k08d-wiring, k08e-wiring, k09a-deps, k09a-wiring, k09b-wiring, k06a-units, k08b-rail, k08b-title, k08b-title-pin, k08d-religia-pin, k06a-wiring, k07a-units, k06b-units, k07b-units, k08d-handel-pin, k08e-pin, k08d-wealth-pin, k09a-pin, k08c-praca-pin, k08c-owned-purchase-pin): EXIT 0 dla wszystkich. k08c-owned-purchase-pin: 29/29 zgodnych.
- `npm run check` (src-tauri/frontend-v2): EXIT 0 (verify-repin-ui3-copies niezgodnych=0; verify-repin-r4-exclusions niezgodnych=0; verify-port-completeness bez_wpisu=0, wyjątków=1).
- `node --test tools/*.test.mjs`: EXIT 0; tests 227, pass 222, fail 0, skipped 5.
- `node tools/check-dom-harness-ci.mjs`: ok; harness files reached from CI: 56; run-*.mjs poza CI z wpisem: 25.
- `actionlint .github/workflows/frontend-v2.yml`: EXIT 0.
- Mutacje (ponowione przez Evaluatora):
  - `mutate-k08c-literals.mjs --batch owned`: 39 mutantów, 20 zabitych, 19 przeżyłych, 19 z powodem, 0 nieuzasadnionych. Zabity `k08b-owned.ts:34` (potwierdzone). Lista przeżyć i powody zgodne z raportem operatora.
  - `mutate-k08c-literals.mjs --batch praca`: 56 mutantów, 55 zabitych, 1 przeżyty z powodem (`k08c-praca.ts:46`).
  - `mutate-k07a-units.mjs`: 67 mutantów, 65 zabitych, 2 przeżyte, oba z powodem (`ad-format-mp`, `eq-null-return`).
- Weryfikacja powodów w kodzie:
  - `formatManpower` (k07a-fundament.ts:208-209): lokalna funkcja bez wywołania w pliku (grep potwierdza) — powód „martwy adapter” poprawny.
  - `eq-null-return`: `if (activeCity === null) return null;` (k07a-fundament.ts:321) — mutant równoważny.
  - `k08b-owned.ts:60`: `if (built.length === 0) {...; return; }` — zgodne z powodami „kończy się wcześniej”.
  - Harness ustawia `getBuiltBuildingIds` wyłącznie na `() => []` (run-k08c-owned-purchase-pin.mjs:121, 199–203, 223) — powód „built=[] we wszystkich scenariuszach” zgodny.
  - Atrapa `import.meta.glob` (run-k08c-owned-purchase-pin.mjs:167–173) potwierdza lukę ikon dla `k08b-purchase.ts:67/73/79` — przyczyna opisana uczciwie.
- Brak `.target` cargo, brak uruchomień Tauri; worktree i tymczasowe pliki Evaluatora usunięte.

## Odpowiedzi na BLOKADY Operatora r7
1. K2 (owned, 19 przeżyć): r3 dispatch dopuszcza „domknąć albo nazwać każdy przeżywający mutant z powodem”. Powody są zweryfikowane. Harness w CI jest zielony, a mutacje przeżywające nie są ukryte (plik:linia w przezycia.json). Traktuję jako dopuszczalne, z notą w ustaleniu 1 poniżej.
2. Praca `:46` — powód równoważności CSS zweryfikowany przez jsdom przez operatora i tu nie podważany; harness porównuje outerHTML z atrybutem style.
3. ad-format-mp w tools/ zamiast P5-8-K07A.md — decyzja orkiestratora, nieblokująca.
4. Równowaga W (poz. 44) — klasyfikacja do potwierdzenia przez Final Control; nieblokująca dla tej rundy.
5. Atrybucja commita: commit ma `Co-Authored-By: Claude Haiku 5.5` (zgodnie z atrybucją sesyjną) i `Claude-Session:` z dispatchu — zgodne z instrukcją sesji.
6. Nieśledzone 31/33-r6 w wt-hkb — poza commitem, bez wpływu.

## Ustalenia
Brak wad wymagających poprawki przed Final Control w zakresie tematu. Uwagi (nieblokujące):
1. Pokrycie mutacyjne `run-k08c-owned-purchase-pin` jest niepełne: 19 z 39 mutantów `k08b-owned/purchase` przeżywa z nazwanym powodem (brak scenariuszy built>0, data=null, rywala, kolejki rekrutacji; luka atrapy ikon). Zgodnie z r3 to dopuszczalne, ale kolejne rundy/temat D5-189 HARNESS-K08C-MUTANTY muszą to domknąć; FC powinien odnotować, że „mutacja czerwieni” jest spełniona częściowo (1 zabity + 19 nazwanych).
2. `mutate-k08c-literals.mjs` i `mutate-k07a-units.mjs` kończą się kodem 0 także przy przeżyciach z powodem (dawniej tylko przy 100% zabitych). Nie są wpięte w CI, więc bez wpływu na bramki; FC powinien to świadomie zaakceptować.
3. Klasyfikacja „Równowaga W” (k08d-wealth-rownowaga-w) nadal wymaga potwierdzenia właściciela, że jest wariantem poz. 44 (operator i obrona r6 wskazują na to jako zgodne z REJESTR-RUST.md:4233).

## Werdykt
Kryteria K1–K3 i dopiski r3, r5, r6 spełnione na commicie fa70c16a2f w świeżym worktree. Status PASS-WITH-NOTES, defenseNeeded=false.

RUNDY: 7/10 (ta ocena = runda 7; pozostaje 3)
NASTĘPNY KROK: Final Control r7 (ten sam ID, ta sama gałąź), z uwzględnieniem uwag 1–3; integracja przez orkiestrator. READY_FOR_DEPLOY nie wystawiony przez Evaluatora.
DEPLOY/PUSH: NIE WYKONANO
