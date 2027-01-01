# 11-evaluator-r1 — R-CLAUDE-D5-EN-PARYTET-RAPORT-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-EN-PARYTET-RAPORT-20261231
GOAL: Poz. 177: potwierdzić, że 362 klucze tylko-en w data.ftl mają opisany wyjątek pilnowany testem (K1), że mutacja nowego klucza tylko-en poza wyjątkiem i nowego klucza tylko-pl czerwieni test (K2), oraz że tools/*.test.mjs i testy i18n są zielone (K3).
ZMIANY/COMMIT: oceniany commit 0a3f31ed0705a4b77ecdd9a240553b203e8e5de9 (gałąź claude-wip/d5-enpar, baza 47488929d0). Diff względem bazy: 3 pliki, 90 linii dodanych. Poza dispatchem: `dyspozycje/autobot/runs/R-CLAUDE-D5-EN-PARYTET-RAPORT-20261231/00-dispatch.md` i `10-operator-r1.md` (katalog runu). Kod: `src-tauri/frontend-v2/tools/i18n-parity.test.mjs` (+32 linie, wyłącznie nowe testy, bez zmiany `checkParity`). Allowlista (`tools/**`, `src-tauri/frontend-v2/tools/**`, katalog runu) zachowana. Brak zmian w locales/, gra/, src/, Rust. Brak zmian w `i18n-parity.exceptions.json`.
TESTY:
- Świeży worktree na 0a3f31ed07 (usunięty po ocenie). `npm ci` w src-tauri/frontend-v2 (60 pakietów).
- `node --test tools/i18n-parity.test.mjs` → 13/13 zielone (w tym 5 nowych testów operatora: probe-en-only, data-probe-en, probe-pl-only, pl/data.ftl, i testy realnych locales i K3).
- `node --test tools/i18n*.test.mjs tools/dom-harness/i18n*.test.mjs` → 123/123 zielone.
- `node src/i18n/i18n.test.mjs` → exit 0.
- `node --test tools/*.test.mjs` (pełny katalog) → 219 testów: 214 pass, 0 fail, 5 skip. Skipy to testy generatorów wymagające `CIV_TESTDATA_EXTERNAL=1` albo wejścia z cargo test; żaden nie dotyczy i18n.
- Niezależne liczenie kluczy (grep po `locales/` w worktree): en/data.ftl = 362 unikalne klucze (393 linie, nagłówek 1-5); klucze en-only = 362; wszystkie 362 w data.ftl; en-only poza data.ftl = 0; pl-only = 0; pl/data.ftl nie istnieje; duplikatów id między plikami en = 0. Zgodne z raportem operatora.
- Mutacje niezależne (skrypt na kopii locales, wywołanie `checkParity`):
  - A: nowy klucz w en/common.ftl → 1 naruszenie `K1 zz-probe-en: tylko w en (common.ftl:87)`.
  - B: nowy klucz w pl/common.ftl → 1 naruszenie `K1 zz-probe-pl: tylko w pl`.
  - C: nowy klucz w en/data.ftl → 0 naruszeń (wyjątek działa zgodnie z opisem).
  - D: plik pl/data.ftl → 2 naruszenia (`K1 pl/data.ftl: tylko en ma wyjątek data.ftl` oraz klucz tylko-pl).
  - E: nowy klucz z atrybutem w en/common.ftl → 1 naruszenie.
  - F: duplikat id z common w data.ftl → K4 (`zdublowany klucz`, `Attempt to override`).
- Mutacja strażnika w kopii pliku testowego (usunięto `&& e.file !== DATA_FILE` z tools/i18n-parity.test.mjs:133) → testy „real locales keep parity” i „en-only key inside en/data.ftl is the allowed exception” czerwone (2 fail). Wyłączenie :119 (pl/data.ftl) → czerwony test „a pl/data.ftl file is reported”. Oryginał przywrócony, cmp identyczny, `git status` czysty.
- `git diff --check 47488929d0 0a3f31ed07` → czysto.
- Cargo: nie uruchamiano (zmiana tylko w JS). Brak CARGO_TARGET_DIR do usunięcia. Native Tauri: nie uruchamiano.
K1 (wyjątek opisany i pilnowany): spełnione. Zasady z plik:linia w `src-tauri/frontend-v2/tools/i18n-parity.test.mjs`: :29 `DATA_FILE = 'data.ftl'`; :119 zakaz pl/data.ftl; :132 pl-only zawsze błąd; :133 en-only dozwolony tylko z data.ftl; opis w komentarzu :28 i w nagłówku `locales/en/data.ftl:1-5`. Test pilnujący: testy :304-310 i :320-326 oraz realny parytet :280+.
K2 (mutacje czerwienią): spełnione (patrz mutacje A, B, D, E oraz mutacja strażnika).
K3 (tools/*.test.mjs i i18n zielone): spełnione.
BLOKADY: brak blokad technicznych.
RUNDY: 1/10
NASTĘPNY KROK: Final Control na tym samym ID i commicie; po nim integracja wyłącznie przez orkiestratora. Drobna poprawka raportu (patrz ustalenie 1) może wejść w rundzie 2 albo jako korekta przy integracji.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. `10-operator-r1.md`, sekcja ZMIANY/COMMIT: raport odsyła do „SHA w sekcji końcowej raportu”, ale żadnej sekcji z SHA w pliku nie ma (plik kończy się linią `DEPLOY/PUSH`). Oczekiwana poprawka: dopisać `Commit: 0a3f31ed0705a4b77ecdd9a240553b203e8e5de9` w ZMIANY/COMMIT (nie zmienia kodu). Severity: nit, nie wpływa na werdykt testów.

2. Ograniczenie, nie wada (bez wymogu zmiany w tym temacie): wyjątek jest na poziomie pliku, a nie listy kluczy. `checkParity` nie rozróżnia klucza „z data.ftl, bo tak miał być” od klucza en-only przeniesionego z common.ftl do data.ftl (mutacja C pokazuje, że każdy nowy klucz w data.ftl przechodzi bez naruszenia). Raport operatora to przyznaje („strażnik pilnuje lokalizacji, nie konkretnych 362 nazw”). Jeśli właściciel chce zamknąć tę lukę, trzeba by przypiąć listę 362 kluczy w `i18n-parity.exceptions.json`; to decyzja zakresowa, nie defekt tego commitu. Severity: nit.

3. Ustalenie spoza zakresu, tylko do wiadomości: branch `rust-port-wip/claude-d5-klucze-fc` (D5-166) wg operatora nie zawiera pokrycia en-only; nie weryfikowano go, bo nie jest oceniany w tym temacie.

Worktree oceny `/tmp/claude-0/s/978716030049/scratchpad/eval--PARYTET-RAPORT-20261231-r1` usunięty (`git worktree remove --force`). Plik raportu zapisany w katalogu runu w głównym checkoucie `/home/user/The-Game` jako nieśledzony; nie dodano go do git.
