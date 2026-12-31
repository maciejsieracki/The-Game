# 10-operator-r1 — R-CLAUDE-D5-EN-PARYTET-RAPORT-20261231

STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-EN-PARYTET-RAPORT-20261231
GOAL: Poz. 177: potwierdzić, że 362 klucze tylko-en w data.ftl mają opisany wyjątek i że test go pilnuje (K1), mutacja nowego klucza tylko-en poza wyjątkiem i nowego klucza tylko-pl czerwieni test (K2), testy tools/*.test.mjs i i18n zielone (K3).
ZMIANY/COMMIT: allowlista: `src-tauri/frontend-v2/tools/i18n-parity.test.mjs` (+4 testy mutacyjne, bez zmiany logiki produkcyjnej K1–K4). Commit: 0a3f31ed0705a4b77ecdd9a240553b203e8e5de9 (gałąź claude-wip/d5-enpar, worktree wt-enpar). Brak zmian w locales/, gra/, src/ ani Rust.
TESTY:
- Pomiar stanu wyjściowego (PRZED, worktree 7a09713d33): `node --test tools/i18n-parity.test.mjs` → 9/9 zielone; real 1,41 s, user 2,40 s.
- Fakty o danych (locales/ w korzeniu repo): en/data.ftl = 362 wpisów (393 linie); klucze en-only = 362; wszystkie 362 w data.ftl; en-only poza data.ftl = 0; pl-only = 0; pl/data.ftl nie istnieje; duplikatów w data.ftl = 0.
- Zasady wyjątku (K1), z plik:linia w tools/i18n-parity.test.mjs:
  1. :29 `DATA_FILE = 'data.ftl'` — jedyny plik, który może mieć klucze bez pary pl.
  2. :119 `pl/data.ftl` zabronione (K1 „tylko en ma wyjątek data.ftl”).
  3. :133 klucz en bez pary pl jest dopuszczony tylko gdy `e.file === DATA_FILE`, inaczej „K1 …: tylko w en”.
  4. Opis wyjątku: nagłówek locales/en/data.ftl:1-5 oraz komentarz :28.
  Uwaga: wyjątek jest zapisany na poziomie pliku (cały data.ftl), nie listą kluczy. Strażnik pilnuje lokalizacji, nie konkretnych 362 nazw.
- Mutacje (K2) — nowe testy w tools/i18n-parity.test.mjs:
  - :296-302 `probe-en-only` w en/common.ftl → „K1 probe-en-only: tylko w en” (czerwony bez wyjątku).
  - :304-310 `data-probe-en` w en/data.ftl → dopuszczony (zielony; to celowy wyjątek).
  - :312-318 `probe-pl-only` w pl/common.ftl → „K1 probe-pl-only: tylko w pl”.
  - :320-326 pl/data.ftl → „K1 pl/data.ftl …”.
  - Dodatkowo mutacja produkcyjnej reguły na kopii pliku (nie git checkout): usunięcie `&& e.file !== DATA_FILE` z :133 → czerwone 2 testy (parytet realnych locales + nowy test wyjątku); wyłączenie :119 → czerwony 1 test (pl/data.ftl). Plik przywrócony z kopii (cmp identyczny).
- PO: `node --test tools/i18n-parity.test.mjs` → 13/13 zielone; real 1,56 s, user 2,59 s (ten sam warunek współbieżny, na 4 rdzeniach).
- K3: `node --test tools/i18n*.test.mjs tools/dom-harness/i18n*.test.mjs` → 123/123 zielone (real 25,2 s, user 49,9 s); `node src/i18n/i18n.test.mjs` → exit 0.
- `git diff --check` czysty; `git status`: tylko i18n-parity.test.mjs (+ raport).
- Cargo: nie uruchamiano (zmiana wyłącznie w JS tests). Brak .target do usunięcia.
- Tauri: nie uruchamiano.
BLOKADY: brak. Uwaga: gałąź rust-port-wip/claude-d5-klucze-fc (D5-166, raport „strażnik istnieje”) ma inną bazę i nie zawiera pokrycia en-only w i18n-parity.test.mjs; nie scalano jej (poza allowlistą tematu). Dowód z tamtej gałęzi nie jest użyty.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (weryfikacja K1–K3 i mutacji), potem Final Control; integracja wyłącznie przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
