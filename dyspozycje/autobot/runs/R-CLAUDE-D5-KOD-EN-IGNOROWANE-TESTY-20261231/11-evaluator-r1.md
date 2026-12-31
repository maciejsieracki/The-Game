STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-IGNOROWANE-TESTY-20261231
GOAL: Kod i komunikaty tools/ignorowane-testy.mjs oraz tools/ignorowane-testy.test.mjs po angielsku, zachowanie bez zmian (ocena Evaluatora, runda 1).
ZMIANY/COMMIT: ocenę wykonano na commicie e3eb0b61235fe4e62db18b700976a57768c18ebc (gałąź claude-wip/d5-ignor-en; kod w 2bbe0947db, raport Operatora w e3eb0b6123). Baza 1fc832d0012104d3c1f5f29bda601d53b2ac6eb7. Diff względem bazy: tools/ignorowane-testy.mjs, tools/ignorowane-testy.test.mjs, katalog runu (00-dispatch.md, 10-operator-r1.md). Allowlista zachowana; brak zmian w gra/, workflow, mapie bramek ani w pliku listy JSON. Ten raport nie jest commitowany.
TESTY:
- K1 (--base 38e8e9e9): head 774b39e884 = 22 ostrzeżenia KOD-EN; head 2bbe0947db = 0 (potwierdzone własnym pomiarem). Po bazie 1fc832d0: 0 hit, 0 warning, 710 linii w 2 plikach.
- K3: node --test tools/ignorowane-testy.test.mjs = 52/52 zielone (liczba testów bez zmian: 52, asercje 142 przed i po).
- K4: node --test tools/*.test.mjs tools/i18n/*.test.mjs = 767/767 zielone. actionlint .github/workflows/*.yml rc 0. git diff --check bazy..HEAD rc 0.
- Zachowanie CLI względem bazy (porównanie wyjść, 1fc832d0 vs e3eb0b61): --straznik rc 0, --grupy rc 0 i identyczny JSON, --uruchom --tylko T99 rc 2, --uruchom --grupa nieistnieje rc 2, bez argumentów rc 0. Jedyna różnica to teksty komunikatów (po angielsku), kody wyjścia identyczne. Nie uruchamiano --uruchom z realnym testem (wymagałoby cargo/GPU; zgodnie z dispatchem).
- Reguła przeciw samooszukiwaniu (własne mutacje w worktree, przywrócone po pomiarze): (a) wyłączenie wykrywania SKIPPED w judgeResult (if (/SKIPPED/.test(text))) → czerwony test 18 "judgeResult: SKIPPED without an adapter is red, even with exit 0"; (b) wyłączenie wykrywania zduplikowanej nazwy (if (inCode.has(key))) → czerwony test 10 "compareWithList: two #[ignore] fns with one name ...". Obie mutacje wykryte.
- Zgodność z K2: zmienione identyfikatory, komentarze, komunikaty i nazwy testów; eksporty zmienione (LISTA_PLIK→LIST_FILE itd.), ale jedyny importer to plik testowy, który jest zaktualizowany; workflow i bramki wołają wyłącznie flagi CLI (--straznik, --uruchom, --grupa, --grupy), które nie zmieniły się. Klucze JSON listy (plik, funkcja, pelnaNazwa, powod, dzial, srodowisko, zapisuje, limitSekund, opis, gpu, profil, cel, feature, crate, id, testy) zostały, zgodnie z K2.
- Literały libtest/cargo i nazwa zadania ignorowane (JOB_IGNOROWANE) zostały; to uzasadnione (czytane przez workflow i parsowanie wyjścia).
- Asercje w pliku testowym: zmiany to wyłącznie przemianowania identyfikatorów i dopasowań do nowych komunikatów. Nie znaleziono osłabienia asercji ani usunięcia testu.
BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Obrona (runda 2) może opcjonalnie domknąć uwagi nit 1–2 poniżej (małe, bez wpływu na zachowanie); po nich Evaluator r2 lub przejście do Final Control zgodnie z obiegiem.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (wszystkie nit, bez wpływu na zachowanie)

1. tools/ignorowane-testy.mjs:131-132 — komentarz w języku polskim-identyfikatorem: "powod is null for a bare #[ignore]" oraz "[{ plik, line, name, powod, form }]". Identyfikator `powod` w wewnętrznym obiekcie wyniku findIgnored (linia 138, `powod: pending.powod`, linia 148, `pending = { line, powod: ign.reason, ... }`, linia 213 `z.powod`) to NIE jest klucz JSON listy, a raport Operatora deklaruje, że pola obiektów wewnętrznych zostały przetłumaczone (reason/form/name już są). Oczekiwana poprawka: zmienić `powod` na `reason` w wewnętrznych obiektach (linie 131, 132, 138, 148, 213) i w komentarzach; klucz JSON `powod` na liście (walidacja w linii 173 i 81) pozostaje bez zmian.
2. tools/ignorowane-testy-lista.json — wartości pól `opis` i `powod` pozostają po polsku. Zgodne z K2 (dane, nie kod; plik spoza allowlisty; KOD-EN nie skanuje JSON), ale jest to odnotowane w raporcie Operatora jako uwaga. Oczekiwana decyzja: zostawić w tym temacie albo osobny temat danych; nie blokuje.
3. .github/workflows/tauri-gpu3d.yml — komentarze po polsku poza allowlistą tematu; zgodnie z dispatchem nietknięte. Nie blokuje.

## Ocena sceptyczna (co sprawdzone, co nie)

- Nie porównywano wszystkich 772 linii diffu znak po znaku; diff przeanalizowano przez porównanie zachowania (CLI, testy, mutacje, listy eksportów i stringów) oraz przegląd literałów i asercji. Zmiany nazw są spójne z testami (52/52, 767/767).
- Nie uruchomiono natywnej aplikacji Tauri ani realnego --uruchom na GPU (zgodnie z dispatchem).
- Nie tworzono node_modules ani cargo target; nie było potrzeby CARGO_TARGET_DIR.
- Worktree ewaluacyjne (eval-GNOROWANE-TESTY-20261231-r1 i -base) usunięte po pomiarach.
