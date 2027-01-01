# 13-final-control-r1 — R-CLAUDE-D5-TESTY-LOCALE-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-LOCALE-20270101
GOAL: Poz. 203: testy node uruchomione pod locale pl_PL.UTF-8 i en_US.UTF-8; naprawić testy/narzędzia zależne od locale. Final Control r1 ocenia stan daa8b3a26e07d832e4378601963c4bfca0952657 (gałąź claude-wip/d5-locl).
ZMIANY/COMMIT: Brak zmian kodu w tej ocenie. Jedyne zmiany względem bazy ddca2bbeeb6030f1cf8e72ca79c1256546edefa6 to pliki runu dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-LOCALE-20270101/ (00-dispatch.md, 10-operator-r1.md). Żadnego pliku poza runem; gra/ nietknięte. Ten raport zapisany w głównym repo jako plik nieśledzony, bez commita.
TESTY: Pomiar ponowny na daa8b3a, worktree detached, po jednym `node --test <plik>` na plik, w katalogu głównym repo (tools/…, rust-port/…) lub src-tauri/frontend-v2 (src/…, tools/…), jak w tools-testy.yml i frontend-v2.yml. Zakres: 138 plików = 27 tools/**/*.test.mjs + 109 frontend-v2 (src i tools) + 2 pliki spoza CI (dyspozycje/autobot/workflow/autobot-temat-wf.test.mjs, rust-port/renderer/tools/web_compare/reference.test.mjs). Locale zweryfikowane przez Intl/toLocaleString: domyślne en-US `1,234.5`; LANG=LC_ALL=pl_PL.UTF-8 pl-PL `1234,5`; LANG=LC_ALL=en_US.UTF-8 en-US `1,234.5`. Wyniki (pass/fail/skip, exit != 0 = 0 plików we wszystkich trzech):
  - domyślne (en-US): 138 plików, pass 2050, fail 0, skip 7
  - pl_PL.UTF-8: 138 plików, pass 2050, fail 0, skip 7
  - en_US.UTF-8: 138 plików, pass 2050, fail 0, skip 7
  Wynik per plik identyczny we wszystkich trzech przebiegach (diff kolumn plik/exit/pass/fail/skip: zero różnic). Skipy (te same pod każdym locale): main.cityPanel.test.mjs 1, main.mapState.test.mjs 1, tools/testdata-gen.test.mjs 5 (warunkowe: zrzut na żądanie, pomiar na żądanie, CIV_TESTDATA_EXTERNAL). Dwa pliki spoza CI: autobot-temat-wf 55/0 pod każdym locale, web_compare/reference 6/0 pod każdym locale.
  Zgodność z raportem operatora: 2050 − 55 − 6 = 1989 pass w zakresie 136 plików, 7 skipów, 0 fail — zgadza się z tabelą 10-operator-r1.md.
  Bramki: `git diff --check ddca2bb..daa8b3a` exit 0. `node tools/i18n/check-new-code-en.mjs --base ddca2bb…`: "0 hit(s) … 0 in-scope added line(s) in 0 file(s) checked", exit 0 (zgodnie z treścią zarzutu: zakres kodu pusty, bo zmienione są tylko pliki .md; gate zwraca tylko tyle, że nie znalazł trafień w zerze plików).
  Cargo: nie uruchamiano (brak zmian w Rust; brak CARGO_TARGET_DIR do usunięcia). Natywnej aplikacji Tauri nie uruchamiano.

BLOKADY: brak. node_modules w worktree Final Control: symlink do istniejącego node_modules frontend-v2 z worktree operatora, usunięty razem z worktree.

RUNDY: 1/10 (Final Control r1). Brak FAIL w tej rundzie.

NASTĘPNY KROK: Orkiestrator: integracja zgodnie z obiegiem (po decyzji właściciela o integracji). Brak wymaganej poprawki przed integracją.

DEPLOY/PUSH: NIE WYKONANO

---

## Kryteria końca (K1–K3) — pomiar ponowny na daa8b3a26e07d832e4378601963c4bfca0952657

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: wszystkie testy node (tools/**, frontend-v2 src/tools, pakiety z CI) uruchomione pod pl_PL.UTF-8 i en_US.UTF-8 oraz pod domyślnym locale ICU; liczby pass/fail per przebieg | Per-plik `node --test` na 138 plikach, trzy przebiegi (LANG/LC_ALL ustawione/nieustawione): default 2050/0/7, pl 2050/0/7, en 2050/0/7 (pass/fail/skip) | spełnione |
| K1: sprawdzenie, że locale faktycznie działa | `Intl.DateTimeFormat().resolvedOptions().locale` i `(1234.5).toLocaleString()`: default en-US `1,234.5`; pl_PL pl-PL `1234,5`; en_US en-US `1,234.5` | spełnione |
| K2: każda różnica naprawiona w teście lub narzędziu, bez osłabiania asercji; przy braku różnic raport z dowodem i bez zmian kodu | Zero różnic między przebiegami (diff per plik: brak). Diff ddca2bb..daa8b3a: tylko pliki runu, zero plików kodu. Dowód: tabela per plik z trzech przebiegów | spełnione (przypadek "brak różnic", bez zmian kodu) |
| K3: `git diff --check` czysto | `git diff --check ddca2bb..daa8b3a` → exit 0, brak wyjścia | spełnione |
| K3: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base ddca2bb…` → "0 hit(s) … 0 in-scope added line(s) in 0 file(s) checked", exit 0 | spełnione formalnie; pokrycie kodu zerowe (nic kodowego nie zmieniono) |

Kryteria niemierzalne: brak.

Zgodność z dispatchem: przy dispatchu podano 3 kryteria (K1–K3); dopisków rund w dispatchu nie ma poza 00-dispatch.md z brancha claude-wip/d5-locl (zgodny z treścią czytaną przez Final Control, diff pusty).

## Ocena zarzutów

1. "Pomiar PRZED" i nagłówek zakresu: "wszystkimi testami node" przy 136 vs 138 plikach. Werdykt: NAPRAW (poprawka już w daa8b3a). Raport w daa8b3a poprawnie nazywa zakres 136 plików "zakresem uruchamianym przez workflow CI", podaje liczbę 138 śledzonych plików i wyjaśnia dwa pozostałe. Zweryfikowane: 138 = `git ls-files '*.test.mjs'`; 27 root tools + 109 frontend-v2 + 2. Żaden workflow nie uruchamia autobot-temat-wf.test.mjs ani web_compare/reference.test.mjs (grep po .github/workflows; tools-testy.yml i frontend-v2.yml używają `find tools` i `find src tools`). Oba pliki zielone pod trzema locale (55/0 i 6/0) i zostały uwzględnione w pomiarze Final Control (138 plików).

2. Bramka check-new-code-en: "0 hit(s)" przy 0 objętych plikach. Werdykt: NAPRAW (poprawka już w daa8b3a). Raport w daa8b3a w sekcji "Bramki (K3)" wprost pisze: "bramka NIE objęła żadnego pliku kodu … '0 trafień' nie jest dowodem czystości kodu". Zweryfikowane: wynik gate'a to "0 in-scope added line(s) in 0 file(s) checked"; diff ddca2bb..HEAD zawiera tylko pliki .md w runie.

Żaden zarzut nie wymaga ODDAL ani DO DECYZJI CZŁOWIEKA.

## Uwagi (bez wymogu poprawki przed integracją)

- Sekcja "Pomiar PRZED" i sekcja "Przegląd kodu" w 10-operator-r1.md wskazują ścieżki w scratchpadzie operatora (/tmp/claude-0/s/978716030049/scratchpad/locl/…). Te ścieżki istnieją, ale są poza repo i nie są trwałym dowodem. Niegroźne, bo pomiar Final Control jest niezależny i odtwarzalny poleceniem z sekcji TESTY.
- Bramka check-new-code-en nie ma pokrycia kodu w tym runie (zero plików w zakresie). Przy zerowych zmianach kodu nie wpływa na wynik.
- Wyniki czasowe (sumy czasu ściany w raporcie operatora) pochodzą ze współdzielonej maszyny i nie są porównywalne; Final Control ich nie używa.

## Granice

Brak push, merge, PR, deployu i zmian w gra/. Brak commitów. Worktree tematu nie był modyfikowany (tylko odczyt). Worktree Final Control usunięty. Nie uruchomiono natywnej aplikacji Tauri ani `npm run build/dev` w gra/. Logi pomiaru: /tmp/claude-0/s/978716030049/scratchpad/fc-locl-r1/ (res-default.tsv, res-pl.tsv, res-en.tsv, list-*.txt, run.sh).
