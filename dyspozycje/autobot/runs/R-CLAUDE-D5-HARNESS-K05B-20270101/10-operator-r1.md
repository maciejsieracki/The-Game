STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K05B-20270101
GOAL: Poz. 171: naprawić czerwone harnessy k05b-dto i k05b-units (pozostałość D5-144), pin web 07d2fbd72, bez osłabiania asercji.
ZMIANY/COMMIT: gałąź claude-wip/d5-k05b: commit a21eeb6f10 (kod harnessów); ten raport w commicie 12326d4eded1a2c9fdab48ea111557500cd3fa23 (HEAD).
  Pliki: src-tauri/frontend-v2/tools/dom-harness/run-k05b-dto.mjs (atrapa UI_PARAMS),
         src-tauri/frontend-v2/tools/dom-harness/run-k05b-units.mjs (extractCityConst po nazwie).
  Brak zmian w src/ui, src/controller, Rust, gra/. Baza: d868fea602. Nie pushowano.
  Dodatkowo: npm ci w src-tauri/frontend-v2 worktree (node_modules, nie w commicie).

TESTY:
  PRZED (baza d868fea602, zero zmian):
    - run-k05b-dto.mjs: EXIT 2. "BLAD HARNESSU: TypeError: Cannot read properties of undefined (reading 'font_scale')"
      plik bundla k05a-fundament.js:4722 (ewaluacja modułu k07a przy imporcie).
    - run-k05b-units.mjs --pin-dir <07d2fbd72 git archive>: proces zakończony błędem (exit 1):
      "Error: pin cities.ts:552 != HANDEL_PCT_STEP" (w 07d2fbd72 deklaracja jest w linii 554; 552 to pin 9b019a7d8).
  PO (commit a21eeb6f10):
    - run-k05b-dto.mjs: EXIT 0. "DTO K05A: sprawdzeń 16, błędów 0". Naprawione.
    - run-k05b-units.mjs --pin-dir 07d2fbd72: EXIT 1. porównań 384, różnic 167, trywialnych 148
      (wektory z THROW po stronie pinu: "humanizeId is not defined", "filterDeadEffectText is not defined").
      OK 217. Błąd harnessu już nie występuje (constanty pinu wczytane).
    - run-k05b-units.mjs --pin-dir 9b019a7d8 (pin, dla porównania): EXIT 1, porównań 384, różnic 12, trywialnych 0.
      Różnice: buildTopBarZlotoDetailCard (v0..v3) i _legacyBuildUnitDetailCard:lucznik/woz (v0..v3). Nieanalizowane.
  git diff --check d868fea602 HEAD: czysto.
  Bramka języka: node tools/i18n/check-new-code-en.mjs --mode error --base d868fea602 --fallback-base d868fea602 -> 0 trafień (3 ostrzeżenia, nie blokują).
  node --test tools/dom-harness-ci-exceptions.test.mjs tools/check-dom-harness-ci.test.mjs: pass 22, fail 0.
  Cargo: nie uruchamiano (brak zmian Rust, CARGO_TARGET_DIR nie powstał).

BLOKADY / PRZYCZYNY FAIL (units, pin 07d2fbd72):
  1. Nieaktualne zależności pinu w PIN_UNITS (run-k05b-units.mjs, lista PIN_UNITS/extractTop): w 07d2fbd72 funkcje
     pinu używają humanizeId (gra/src/game/text-names.ts:62) i filterDeadEffectText (gra/src/ui/entityCards/techDeadEffects.ts:54),
     których harness nie wczytuje do pin-probe. Skutek: 148 wektorów trywialnych (THROW) = błąd harnessu wg reguł harnessu.
     Poprawka: dodać extractTop z właściwych plików pinu dla tych zależności (lub zaktualizować listę do 07d2fbd72).
  2. Rozjazdy port-web (167 różnic przy 07d2, 12 przy 9b): wymagają analizy pinu 07d2 vs port (src/ui/cityPanel/k05b-*.ts)
     i decyzji, czy port odbiega od weba (wtedy zmiana w src/ui/** dozwolona allowlistą). Nie wykonano w tej rundzie.
  3. Pin referencyjny niejednoznaczny: komentarz harnessu i odstępstwa mówią o web 9b019a7d8, dispatch o 07d2fbd72.
     Przy pinie 9b różnic jest 12 (bez trywialnych), przy 07d2 167 + 148 trywialnych. Wymagane potwierdzenie pinu odniesienia
     (dispatch K2 wskazuje 07d2fbd72). Zgodnie z dispatchem web rozstrzyga pin 07d2fbd72, nie pytanie do właściciela.
  Poza allowlistą: nie stwierdzono potrzeby zmian w src/controller, Rust ani gra/ dla punktów 1-2 (punkt 2 może wymagać src/ui/**, dozwolone).

RUNDY: 1/10 (runda 1 zużyta; ostatni werdykt: FAIL; decyzja wymagana: brak)
NASTĘPNY KROK: runda 2: (a) rozszerzyć PIN_UNITS o humanizeId i filterDeadEffectText z pinu 07d2fbd72 i sprawdzić
  liczbę trywialnych = 0; (b) rozebrać 167 różnic per scena (pierwsza: buildTopBarZlotoDetailCard v0 – porównać pin vs port
  w k05b-karty/k05b-jednostki) i naprawić port w src/ui/** tam, gdzie odbiega od weba 07d2fbd72, bez zmiany asercji;
  (c) po zielonym units: bramki node --test, git diff --check, check-new-code-en, usunąć CARGO_TARGET_DIR jeśli powstał.
  Etap Evaluator/Final Control dopiero po PASS Operatora.
DEPLOY/PUSH: NIE WYKONANO
