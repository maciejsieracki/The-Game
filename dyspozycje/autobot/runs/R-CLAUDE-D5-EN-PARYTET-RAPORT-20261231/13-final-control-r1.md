# 13-final-control-r1 — R-CLAUDE-D5-EN-PARYTET-RAPORT-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-EN-PARYTET-RAPORT-20261231
GOAL: Poz. 177: potwierdzić, że 362 klucze tylko-en w data.ftl mają opisany wyjątek pilnowany testem (K1), że mutacja nowego klucza tylko-en poza wyjątkiem i nowego klucza tylko-pl czerwieni test (K2), oraz że testy tools/*.test.mjs i i18n są zielone (K3). Stan badany: 4753b3a7f3c935a9a357b32aa65a742626300301 (gałąź claude-wip/d5-enpar, HEAD zgodny).
ZMIANY/COMMIT: Zakres względem bazy 47488929d0 (merge-base zgodny z BAZA z dispatchu): 4 pliki, +117 linii, 0 usunięć. Allowlista: `src-tauri/frontend-v2/tools/i18n-parity.test.mjs` (+32) oraz katalog runu `dyspozycje/autobot/runs/R-CLAUDE-D5-EN-PARYTET-RAPORT-20261231/` (00, 10, 12). Commity: 0a3f31ed0705a4b77ecdd9a240553b203e8e5de9 (strażnik, test), 4753b3a7f3c935a9a357b32aa65a742626300301 (raport obrony). Brak zmian w gra/, locales/, src/ (produkcja) i Rust. `git diff --check` czysty. Żadna linia istniejącego kodu testu nie została usunięta.
TESTY:
- K1 (wyjątek, zasady z plik:linia):
  - Liczba kluczy en-only w locales/en/data.ftl: 362 wpisów (pomiar: liczba kluczy z dopasowania `^id\s*=` w en/data.ftl = 362). Klucze en-only poza data.ftl: 0; pl-only: 0; pl/data.ftl nie istnieje; checkParity na realnych locales: 0 naruszeń.
  - Zasady wyjątku, zweryfikowane w pliku (stan 4753b3a7): tools/i18n-parity.test.mjs:29 `DATA_FILE = 'data.ftl'`; :119 `pl/data.ftl` zabronione; :133 klucz en bez pary pl dopuszczony tylko gdy `e.file === DATA_FILE`, inaczej „K1 …: tylko w en”. Opis wyjątku: locales/en/data.ftl:1-5 (nagłówek, potwierdzony) oraz komentarz :28. Zgodne z raportem operatora.
  - Pilnuje test: `node --test tools/i18n-parity.test.mjs` → 13/13 zielone (przed zmianą 9/9).
- K2 (mutacje, niezależnie od operatora, na kopiach locales/ w katalogu scratch; worktree nietknięty):
  - M1 nowy klucz tylko-en w en/common.ftl → 1 naruszenie: „K1 probe-en-only: tylko w en (common.ftl:88)” — CZERWONY, zgodnie z oczekiwaniem.
  - M2 nowy klucz tylko-en w en/data.ftl → 0 naruszeń — ZIELONY, zgodnie z wyjątkiem (celowo dopuszczony).
  - M3 nowy klucz tylko-pl w pl/common.ftl → 1 naruszenie: „K1 probe-pl-only: tylko w pl (common.ftl:90)” — CZERWONY.
  - M4 plik pl/data.ftl → 2 naruszenia („K1 pl/data.ftl: tylko en ma wyjątek data.ftl” oraz klucz tylko-pl) — CZERWONY.
  - M5 (kontrola: usunięty warunek `&& e.file !== DATA_FILE` w kopii modułu) + M1 → 363 naruszenia — strażnik faktycznie to rozstrzyga.
  - M6 (kontrola: ten sam zmutowany moduł) + M2 → 363 naruszenia, w tym data-*: wyjątek znika bez warunku, więc warunek jest jedynym miejscem wyjątku.
- K3 (testy):
  - `node --test tools/*.test.mjs tools/dom-harness/i18n*.test.mjs` (w worktree z npm ci w src-tauri/frontend-v2): 257 testów, 252 zielone, 0 czerwonych, 5 pominiętych (skipped; przyczyny nie badano, poza zakresem tematu).
  - `node src/i18n/i18n.test.mjs` → exit 0.
  - `node --test tools/i18n-parity.test.mjs` → 13/13.
- Cargo i Tauri: nie uruchamiano (zmiana wyłącznie w testach JS). Worktree tymczasowy usunięty (`git worktree remove --force` + prune); brak katalogu .target.
BLOKADY: brak blokad procesowych. Zarzuty nie zostały odpowiedziane (brak odpowiedzi w zleceniu), więc każdy liczy się jako PRZYJMUJĘ (§3c pkt 2); ocena poniżej jest mimo to merytoryczna.
RUNDY: 1/10
NASTĘPNY KROK: Integracja przez orkiestratora (bez pushu i bez deployu w tym etapie). Zarzuty 2 pozostaje do decyzji człowieka jako kwestia zakresu przyszłego tematu; nie blokuje integracji tego tematu.
DEPLOY/PUSH: NIE WYKONANO

## Kryteria końca (K1–K3 z dispatchu; zmierzone ponownie na 4753b3a7f3c935a9a357b32aa65a742626300301)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: liczba i lista zasad wyjątku z plik:linia; test, który go pilnuje | Odczyt tools/i18n-parity.test.mjs:29, :119, :133 i locales/en/data.ftl:1-5 (zgodne z raportem operatora); liczba en-only = 362 (wszystkie w en/data.ftl), en-only poza data.ftl = 0, pl-only = 0, pl/data.ftl nieobecny; `node --test tools/i18n-parity.test.mjs` → 13/13 | spełnione |
| K2: mutacja nowego klucza tylko-en poza wyjątkiem i nowego klucza tylko-pl czerwieni test; w razie braku strażnik | Niezależna mutacja na kopiach locales: M1 (en/common) → 1 naruszenie; M3 (pl/common) → 1 naruszenie; M4 (pl/data.ftl) → 2 naruszenia; M2 (en/data, wyjątek) → 0 naruszeń (zgodnie z wyjątkiem); kontrole M5/M6 z usuniętym warunkiem → 363 naruszenia | spełnione |
| K3: tools/*.test.mjs i testy i18n zielone | `node --test tools/*.test.mjs tools/dom-harness/i18n*.test.mjs` → 257 testów, 252 pass, 0 fail, 5 skipped; `node src/i18n/i18n.test.mjs` → exit 0 | spełnione (5 pominiętych testów, 0 fail) |

Kryteria niemierzalne: brak.

Dodatkowe sprawdzenia: merge-base 4753b3a7 z 47488929d0 = 47488929d0 (baza zgodna); branch claude-wip/d5-enpar wskazuje 4753b3a7; SHA 0a3f31ed istnieje w historii i ma opis zgodny z raportem; `git diff --name-only` nie dotyka gra/ ani locales/.

## Orzeczenia per zarzut

1. NAPRAW (już spełnione w 4753b3a7). W 10-operator-r1.md linia 7 (sekcja ZMIANY/COMMIT) jest już: „Commit: 0a3f31ed0705a4b77ecdd9a240553b203e8e5de9 (gałąź claude-wip/d5-enpar, worktree wt-enpar)”. SHA zweryfikowany w historii. Nit bez wpływu na testy; poprawka dotyczy stanu sprzed 4753b3a7, w badanym stanie nie ma już do czego wracać.
2. DO DECYZJI CZŁOWIEKA (nie blokuje). Zgadzam się z faktem: wyjątek data.ftl jest na poziomie pliku (tools/i18n-parity.test.mjs:133 pomija każdy en-only klucz z data.ftl), więc test pilnuje lokalizacji, a nie konkretnych 362 nazw. Operator opisał to jawnie w raporcie. Zamknięcie luki (przypięcie listy w i18n-parity.exceptions.json) jest decyzją zakresową i nie należy do K1–K3 tego tematu. Nie traktuję tego jako wady tematu.

## Uwagi (bez poprawki przed integracją)
- 5 testów pominiętych w tools/*.test.mjs; nie zbadano przyczyn (poza zakresem; żadnego czerwonego).
- Katalog runu zawiera 12-obrona-r1.md; zgodnie z zleceniem nie oceniano katalogu raportów poza wskazanymi plikami.
- Raport zapisany lokalnie w checkoutcie głównym (untracked), zgodnie ze wskazaniem zadania; nie commitowany.

## Werdykt
PASS-WITH-NOTES. defenseNeeded=false: brak ustaleń wymagających poprawki przed integracją. Warunki K1–K3 spełnione na 4753b3a7.
