# 11-evaluator-r1 — R-CLAUDE-D5-TESTY-LOCALE-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-LOCALE-20270101
GOAL: Poz. 203: testy node uruchomione pod locale pl_PL.UTF-8 i en_US.UTF-8 (niesprawdzone w poz. 198); naprawić testy/narzędzia zależne od locale.
ZMIANY/COMMIT: Oceniany commit f67dd98528 (claude-wip/d5-locl). Diff względem bazy ddca2bbeeb6030f1cf8e72ca79c1256546edefa6: jeden plik, A dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-LOCALE-20270101/10-operator-r1.md (60 linii). Mieści się w allowliście (katalog runu). Nie zmieniono gra/ ani kodu. git diff --check czysto. Evaluator nie commitował; ten raport zapisany tylko w worktree tematu (plik nieśledzony).
TESTY (własny pomiar w świeżym worktree f67dd98528, usunięty po pomiarze):
- Locale zweryfikowane: Node v22.24.0, ICU. Domyślnie en-US `1,234.5`; LANG=LC_ALL=pl_PL.UTF-8 daje pl-PL `1234,5`; en_US.UTF-8 daje en-US. Zgodne z raportem operatora.
- Zakres: 27 plików tools/**/*.test.mjs + 109 plików *.test.mjs w src-tauri/frontend-v2/{src,tools} = 136 (zgodnie z tools-testy.yml i frontend-v2.yml). Każdy plik osobno `node --test`, po `env -u LANG -u LC_ALL` i ustawieniu zmiennej.
- Wyniki (powtórzone przeze mnie): default 136/136 exit 0, 1996 testów, 1989 pass, 0 fail, 7 skip; pl_PL.UTF-8 identyczne; en_US.UTF-8 identyczne. Wynik per plik identyczny we wszystkich trzech przebiegach (diff po pliku: brak różnic). Zgodne z raportem operatora.
- Skipy (7) warunkowe, nie locale: main.cityPanel, main.mapState, 5 generatorów w tools/testdata-gen.test.mjs.
- Dodatkowo dwa tracked testy node poza zakresem operatora: dyspozycje/autobot/workflow/autobot-temat-wf.test.mjs (55 pass) i rust-port/renderer/tools/web_compare/reference.test.mjs (6 pass), oba zielone pod pl_PL i en_US. Żaden workflow CI ich nie uruchamia (grep po .github/workflows).
- Bramki: `git diff --check ddca2bbeeb..f67dd98528` czysto. `node tools/i18n/check-new-code-en.mjs --base ddca2bbeeb6030f1cf8e72ca79c1256546edefa6`: 0 hit, exit 0, ale "0 in-scope added line(s) in 0 file(s) checked" (commit dotyczy tylko pliku .md, więc bramka nic nie sprawdziła).
- Cargo: nie uruchamiano (brak zmian w Rust; brak CARGO_TARGET_DIR do usunięcia).
- Cytowane przez operatora linie sortowania localeCompare potwierdzone: tools/ci-raport.mjs:220,224; src-tauri/frontend-v2/tools/i18n-dto-text-fields.mjs:313; src-tauri/frontend-v2/src/ui/saveLoadDialog.ts:167. Brak odczytu LANG/LC_ALL/TZ w tools/ i frontend-v2 (src, tools). Wniosek operatora (brak zależności od locale, brak różnic do naprawy) potwierdzony.

BLOKADY: brak.

RUNDY: 1/10. Werdykt: PASS-WITH-NOTES; ustalenia 1-2 są wadami raportu, nie kodu.

NASTĘPNY KROK: Obrona (defenseNeeded=true) poprawia raport 10-operator-r1.md wg ustaleń 1-2 (bez zmian kodu, bez zmian gra/). Po poprawie Final Control, potem integracja przez orkiestratora. Nie wymaga decyzji właściciela.

DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. 10-operator-r1.md, sekcja "Pomiar PRZED" i nagłówek zakresu: raport twierdzi, że 136 plików to "wszystkie testy node", ale repo ma 138 tracked plików *.test.mjs. Dwa pominięte to dyspozycje/autobot/workflow/autobot-temat-wf.test.mjs i rust-port/renderer/tools/web_compare/reference.test.mjs. Żaden workflow CI ich nie uruchamia, więc formalnie są poza K1 "z CI", ale K1 mówi "wszystkie testy node". Oczekiwana poprawka: dopisać jedno zdanie z tym wyjaśnieniem i wynikami (55 pass i 6 pass pod pl/en, jak wyżej), albo zawęzić twierdzenie do "136 plików uruchamianych przez CI".
2. 10-operator-r1.md, sekcja "Bramki (K3)": wynik check-new-code-en "0 hit(s)" jest prawdziwy, ale dotyczy 0 sprawdzonych plików (commit zmienia tylko .md). Oczekiwana poprawka: dopisać "0 plików w zakresie, bramka nie została tu zastosowana do kodu" zamiast samego "0 trafień", żeby nie sugerować pokrycia.

## Ocena sceptyczna (dlaczego PASS-WITH-NOTES)

- Wynik testów, liczby i wniosek o braku zależności od locale są zgodne z niezależnym pomiarem (3 × 136 plików).
- Nie ma kodu do naprawy; allowlista nie jest przekroczona.
- Ustalenia 1-2 dotyczą dokładności raportu, nie zachowania testów.
