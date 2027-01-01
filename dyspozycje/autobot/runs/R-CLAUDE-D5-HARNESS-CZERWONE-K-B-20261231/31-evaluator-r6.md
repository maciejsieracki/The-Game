# 31-evaluator-r6 — R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145 — harnessy K-series czerwone na liście wyjątków dom-harness (k07b-units, k08d-handel-pin, k08d-wealth-pin, k08e-pin) wpięte w CI po EXIT 0 z jawną tabelą odstępstw, mutacje czerwieni, wskazanie plik:linia. Ocenione: commit d7475923eef52285b0c984798c394c15e50eb699 (gałąź claude-wip/d5-hkb, runda 6).
ZMIANY/COMMIT: Ocena commitu d7475923 (bez zmian w kodzie przez ewaluatora). Zakres diffu względem bazy 741eb94f04: 35 plików, +1322/−43. Wszystkie w allowliście (src-tauri/frontend-v2/tools/**, .github/workflows/frontend-v2.yml, katalog runu). Brak zmian w src-tauri/frontend-v2/src/, locales/, gra/, package.json. Commit r6 (98f8328fc2..d7475923ee): 8 plików, zgodnie z raportem operatora.
TESTY (świeży worktree --detach d7475923ee, usunięty po ocenie; pin 9b019a7d8 przez git archive gra/src gra/data; npm ci w src-tauri/frontend-v2 OK):
- `npm run check`: EXIT 0 (verify-pin-copies, verify-repin-ui2-copies w tym KBLOK CONTENT k08d/wealth, verify-repin-ui3-copies niezgodnych=0, verify-repin-r4-exclusions niezgodnych=0, verify-port-completeness bez_wpisu=0).
- `npm run test:i18n`: EXIT 0.
- `node --test tools/*.test.mjs`: tests 227, pass 222, fail 0, skipped 5 (EXIT 0).
- `actionlint .github/workflows/frontend-v2.yml`: EXIT 0.
- `git diff --check 98f8328fc2..d7475923ee` (commit r6): czysto. Na zakresie od bazy 741eb94f04 wykryto trailing whitespace w dyspozycje/.../26-operator-r5.md:7 (plik raportu z wcześniejszej rundy, poza commitem r6).
- Harnessy na pinie 9b019a7d8 (pin z raportów operatora): run-k07b-units EXIT 0; run-k08d-handel-pin EXIT 0 (37/37); run-k08e-pin EXIT 0 (55/55); run-k08d-wealth-pin EXIT 0 (54/54); run-k06a-units EXIT 0; run-k06a-wiring EXIT 0; run-k06b-units EXIT 0; run-k07a-units EXIT 0; run-k08c-praca-pin EXIT 0 (26/26); run-k09a-pin EXIT 0 (73/73); run-k08c-owned-purchase-pin EXIT 0 (24/24).
- Mutacje na pinie 9b019a7d8 (przywracanie kopią, po teście `cmp` OK, git status czysty):
  - locales/pl/ui-city3.ftl:308 `k08d-wealth-rownowaga-w = Procent równowagi` → `Procent równowagi.` (tekst objęty rejestrem): run-k08d-wealth-pin EXIT 1, 46/54.
  - locales/pl/ui-city3.ftl:306 `k08d-wealth-spadek = Spadek` → `Spadki` (tekst spoza rejestru): EXIT 1, 46/54.
  - kontrola (bez zmiany pliku): EXIT 0, 54/54.
- Pin CI K-series (patrz ustalenie 1): `pin-manifest` = edb8fb56. Na tym pinie, komendami z kroku „K-series harnesses (jsdom, pin-manifest)” (frontend-v2.yml:202-258) z `--pin-dir` ustawionym na edb8fb56, EXIT != 0: run-k08c-wiring (rc 1, bez ustalenia przyczyny), run-k08c-podzial-pin (rc 2), run-k08b-rail (rc 1), run-k08b-title (rc 1), run-k08b-title-pin (rc 2), run-k08d-religia-pin (rc 2), run-k07a-units (rc 1), run-k06b-units (rc 1), run-k07b-units (rc 2), run-k08d-handel-pin (rc 2), run-k08e-pin (rc 2), run-k08d-wealth-pin (rc 2), run-k09a-pin (rc 2), run-k08c-praca-pin (rc 2). Zielone na edb8fb56: run-k06a-units, run-k06a-wiring, run-k02-*, run-k03, run-k04-*.
- Nie sprawdzono: wynik ostatniego runu CI dla tego commita (`gh run list --branch claude-wip/d5-hkb` nie zwrócił wierszy).
- Nie uruchamiano Tauri ani cargo; npm run build/dev w gra/ nie uruchamiano; gra/ nietknięte.

KLASYFIKACJA RÓŻNIC KARTY WEALTH (sprawdzona przez ewaluatora, pin 9b019a7d8 vs port):
1. gra/src/ui/cityPanel.ts:5013 „Równowaga W” vs src-tauri/frontend-v2/locales/pl/ui-city3.ftl:308 „Procent równowagi” (port: src-tauri/frontend-v2/src/ui/cityPanel/k08d-wealth.ts:176) — wpis `k08d-wealth-rownowaga-w`, kind nazwa-z-kodu.
2. gra/src/ui/cityPanel.ts:5019 „Pula += wpływ z …” vs ui-city3.ftl:315 „Pula rośnie o wpływ z …” (k08d-wealth.ts:182) — wpis `k08d-wealth-pula-wplyw-z-daninalblgen`.
3. gra/src/ui/cityPanel.ts:5020 „W < cap: W+1, pula −= próg, pula ×= zachowanie po awansie.” vs ui-city3.ftl:318 „limit: W+1, pula maleje o próg, pula mnoży się przez zachowanie po awansie.” (k08d-wealth.ts:183) — wpis `k08d-wealth-cap-w-1-pula`.
Każdy wpis: webValue zgodny z pinem, value zgodny z portem. Podstawa: REJESTR-RUST.md:4233 (D5-44, decyzja właściciela 2026-12-23, wariant B: „teksty z nazwami z kodu dostają zwykłe słowa”). Klasyfikacja etykiety „Równowaga W” jako nazwy z kodu jest interpretacją rozszerzającą (patrz uwaga 2 w ustaleniach).

PRZED / PO: raport operatora podaje wealth PRZED 46/54 EXIT 1, PO 54/54 EXIT 0 — ewaluator potwierdza wynik PO na 9b019a7d8.

## Ustalenia do naprawy (defenseNeeded = true)

1. [ważne, K2] Krok CI K-series nie uruchamia harnessów na pinie, na którym zostały zmierzone. frontend-v2.yml:208 ustawia `pin_sha` = `web-pins.sh sha pin-manifest` = edb8fb56 (tsv: .github/scripts/web-pins.tsv:8; commit 0e048d337e: „pin edb8fb56”). Raporty operatora (r5, r6) i wpisy wpięcia podają pin 9b019a7d8. Skutek: na pinie CI cztery harnessy tematu (k07b-units, k08d-handel-pin, k08e-pin, k08d-wealth-pin) kończą się EXIT 2, a w tym samym kroku czerwone są też k09a-pin, k08c-praca-pin, k06b-units, k07a-units, k08b-*, k08d-religia-pin. Wpisy „wpięte w CI bez wyjątku” nie są więc zielone w CI.
   Oczekiwana poprawka: dla harnessów z tego tematu (i innych zmierzonych na 9b019a7d8) użyć osobnego katalogu pin z `web-pins.sh sha repin-ui3-9b019a7d` (jak w frontend-v2.yml:230 i :349), albo zmierzyć je na edb8fb56 i odpowiednio zaktualizować tabele/wpisy. Po zmianie: uruchomić komendy kroku K-series z dokładnie tym pinem i zapisać EXIT każdej komendy w raporcie.

2. [uwaga, nie blokuje samodzielnie] Klasyfikacja „Równowaga W” jako nazwy z kodu (poz. 44). Rejestr D5-44 mówi o „nazwach z kodu”; w pinie etykieta jest skrótem `rownowaga(W)` bez nawiasów, co jest rozszerzeniem. Wpis jest ograniczony do jednej etykiety i odsyła do poz. 44, więc mieści się w zatwierdzonym odstępstwie. Oczekiwane: potwierdzić przez Final Control albo przez właściciela, że poz. 44 obejmuje także tę etykietę.

3. [nit] Trailing whitespace w dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231/26-operator-r5.md:7 (wykryte przez `git diff --check` na zakresie od bazy). Oczekiwane: usunąć końcowe spacje w tym pliku.

Pozytywne ustalenia (bez wymaganej zmiany): allowlista czysta; wpisy rejestru zgodne z pinem i portem; usunięcie trzech podstawień w k08d-subs.mjs nie łamie bramki KBLOK (npm run check EXIT 0); mutacje tekstu w rejestrze i poza rejestrem czerwienią harness; łańcuch `reason` wskazuje decyzję z 2026-12-23.

RUNDY: 6/10 (ta ocena = runda 6; pozostały 4)
NASTĘPNY KROK: Operator r7 (ten sam ID, ta sama gałąź) usuwa ustalenie 1: osobny pin 9b019a7d8 dla harnessów tematu w kroku K-series (albo re-pomiar na edb8fb56), z EXIT każdej komendy kroku. Potem Evaluator r7 i Final Control. Orkiestrator integruje; READY_FOR_DEPLOY nie wystawiony.
DEPLOY/PUSH: NIE WYKONANO
