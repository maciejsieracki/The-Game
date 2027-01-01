STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-KLUCZE-BRAKI-20261231
GOAL: Poz. 166 — porównać klucze locales/pl i locales/en (.ftl); test lub strażnik brakujących kluczy. Obrona r1: usunąć zarzuty Evaluatora (11-evaluator-r1.md, ustalenia 1–2) bez zmian kodu.
ZMIANY/COMMIT: Zmiany wyłącznie w katalogu runu R-CLAUDE-D5-I18N-KLUCZE-BRAKI-20261231/:
  - braki-lista.txt (nowy): pełna lista 362 kluczy tylko-en w formie `locales/en/data.ftl:<linia> <klucz>` (linie 7–393), plus nagłówek pl-tylko: 0.
  - braki-lista.mjs (nowy): generator listy; korzysta z tego samego parsera co src-tauri/frontend-v2/tools/i18n-parity.test.mjs. Odtworzenie z korzenia repo: `node dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-KLUCZE-BRAKI-20261231/braki-lista.mjs`.
  - 10-operator-r1.md (zmiana dwóch zdań): w K1 wskazana ścieżka braki-lista.txt i komenda; usunięte odwołanie do „K8 w CLAUDE / decyzje właściciela”.
  - 12-obrona-r1.md (ten raport).
  Kod, tools/**, src-tauri/**, locales/**, gra/: bez zmian. Commit: patrz SHA w polu commit wyniku (gałąź claude-wip/d5-klucze, worktree tematu). Pliki dodawane wyłącznie po nazwie.
TESTY:
- Odtworzenie listy: `node .../braki-lista.mjs` (rc=0) → braki-lista.txt: nagłówek „362” en-tylko, 362 wpisy `locales/en/data.ftl:<linia> <klucz>`, zakres linii 7–393, unikalne klucze: 362 (`sort -u` = 362), wpisów pl-tylko: 0. Liczba wierszy zgodna z raportem operatora i z ustaleniem Evaluatora.
- Sprawdzenie K8: `grep -rn "K8" CLAUDE.md docs/` → brak trafień. Trafienia „K8” w repo (dyspozycje/rust-port/REJESTR-RUST.md:158, dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:155) dotyczą R7-K8 i kryterium SZTURM, nie tłumaczeń pl. Żadne „bajt w bajt” o tłumaczeniach pl nie ma wskazanego źródła w CLAUDE.md.
- Źródło w kodzie, które zastąpiło odwołanie: src-tauri/frontend-v2/tools/i18n-parity.test.mjs:28 (komentarz „Only English has `data.ftl`: Polish shows the Rust catalog data as it is, so these keys have no pl twin”) oraz :29 (`const DATA_FILE = 'data.ftl'`).
- `cd src-tauri/frontend-v2 && node --test tools/i18n-parity.test.mjs`: tests 9, pass 9, fail 0.
- `git diff --check`: czysto.
- Kod nie zmieniony, więc brak nowej mutacji; mutacja z r1 (turn-counter) pozostaje w 10-operator-r1.md i potwierdzona też w 11-evaluator-r1.md.
- Cargo: nie uruchamiano (brak zmian w Rust), katalog CARGO_TARGET_DIR nie powstał.
- npm run build/dev w gra/: nie wykonywano.
BLOKADY: brak. Uwaga (nie blokuje): stwierdzenie w 10-operator-r1.md, że tłumaczenia pl są „decyzją właściciela”, nie ma w repo potwierdzenia poza komentarzem testu (:28), który opisuje tylko stan obecny. Decyzja o ewentualnym dodaniu tłumaczeń pl należy do właściciela — DO DECYZJI CZŁOWIEKA, poza zakresem tej rundy.
Odpowiedzi na zarzuty Evaluatora: patrz pole odpowiedzi wyniku (1 PRZYJMUJĘ, 2 PRZYJMUJĘ).
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (haiku/medium) weryfikuje braki-lista.txt i poprawioną sekcję 10-operator-r1.md na commicie tematu; następnie Final Control. Integracja i READY_FOR_DEPLOY poza tym etapem.
DEPLOY/PUSH: NIE WYKONANO
