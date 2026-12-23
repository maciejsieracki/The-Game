# 00-dispatch — R-CLAUDE-D5-I18N-TEST-PL-EN-20261223

TEMAT: R-CLAUDE-D5-I18N-TEST-PL-EN-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 37787fad27d6fdc2a56a4b2d52eccaaa57c665c4
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-i18n-test-pl-en, gałąź claude-wip/d5-i18n-test-pl-en

## WYZWALACZ
Rejestr ZADANIA-DZIALOW.md, D5 poz. 9 (Q79); zwolnione miejsce po poz. 4.

## STAN PRZED
locales/pl i locales/en (.ftl), src-tauri/frontend-v2/src/i18n (core.ts, index.ts, i18n.test.mjs), przełącznik src/ui/languageSwitch.ts, src/controller/languageSetting.ts, testy src/main.language.test.mjs i src/ui/i18nValues.test.mjs. W tools/dom-harness brak harnessu, który przełącza język na żywych panelach i sprawdza brak brakujących kluczy. locales/en ma data.ftl, którego nie ma w locales/pl — ustal, czy to zamierzone. Najpierw sprawdź, co już pokrywają istniejące testy, i nie powtarzaj ich.

## GOAL
Harness DOM przełącza język PL→EN→PL na prawdziwych panelach frontendu i czerwieni się, gdy panel pokaże brakujący klucz, surowy identyfikator albo tekst w poprzednim języku.

## KRYTERIA KOŃCA — binarne
K1. Nowy harness w src-tauri/frontend-v2/tools/dom-harness/ i skrypt npm „harness:i18n”; renderuje prawdziwe moduły paneli (nie kopie), co najmniej: ekran startowy/nowa gra, HUD, panel miasta, karta/panel ogólny. Lista objętych i nieobjętych paneli w raporcie.
K2. Po przełączeniu na EN i z powrotem na PL: zero zgłoszeń brakującego klucza z translatora, zero surowych id w DOM; teksty kontrolowane przez Fluent faktycznie się zmieniają.
K3. Teksty polskie widoczne po przełączeniu na EN są wykryte i wypisane; te, które dziś istnieją, trafiają na jawną listę znanych wyjątków (plik, powód), a każdy nowy czerwieni harness. Lista nie może rosnąć po cichu.
K4. Różnice kluczy pl/en, w tym data.ftl: wypisane; brak klucza używanego przez frontend = czerwony.
K5. Co najmniej 3 mutacje czerwienią harness (usunięty klucz en, przełącznik bez odświeżenia panelu, tekst na sztywno po polsku).
K6. npm run typecheck, npm run check, npm run test:i18n i istniejące testy z komendy: node --test $(find src tools -name '*.test.mjs') — zielone; podać liczby przed i po.
K7. Czas harnessu do 60 s; decyzja o wpięciu do CI zostaje kandydatem (frontend-v2.yml poza allowlistą).

## ALLOWLISTA
src-tauri/frontend-v2/tools/dom-harness/** (nowe pliki harnessu i lista wyjątków), src-tauri/frontend-v2/package.json (tylko nowe skrypty harness:i18n i ewentualnie harness:i18n:mutate), katalog runs/ tematu. Zmian w src/, locales/ i .github/ nie robić: znalezione braki tłumaczeń opisz jako kandydatów do poz. 12 i 13.

## BRAMKI
K6, harness, mutacje, git diff --check, zakres = allowlista. Gdy harness działa w jsdom, napisz to wprost; wygląd nie jest przedmiotem tematu.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz testowania samego translatora zamiast paneli. Zakaz dopisywania wyjątków bez pliku i powodu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
