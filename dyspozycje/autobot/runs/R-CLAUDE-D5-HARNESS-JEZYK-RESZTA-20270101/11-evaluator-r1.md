STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-JEZYK-RESZTA-20270101
GOAL: Poz. 216: przełożyć na angielski pozostałe polskie linie w src-tauri/frontend-v2/tools/dom-harness/run.mjs i pin-label.mjs (ok. 61), bez zmiany zachowania.
ZMIANY/COMMIT: ocenione 8b056439b80575f5b9c5ac69659c6474e8f929e5 (baza d229ff8445). Diff: 2 pliki, run.mjs (144 linii) i pin-label.mjs (4 linie), oba w allowliście tools/**. Brak zmian poza allowlistą. Worktree oceny usunięty, nic nie commitowano.
TESTY:
- git diff --check d229ff8445..8b056439b8: czysto.
- tools/i18n/check-new-code-en.mjs --mode error --base d229ff8445 --own-branch claude-wip/d5-hjr: 0 trafień, 74 linie w zakresie, 23 dopuszczone, rc=0. Uwaga: bramka sprawdza wyłącznie dodane linie.
- Harness (pin 07d2fbd72 przez git archive, oba drzewa, node_modules z worktree operatora przez symlink): przed i po identyczne pod względem liczb: 15 modułów, 3865 przypadków, diffs=0, jsdomErrors=0, te same NIE_ZMIERZONO. Różnice tylko w tekście wyjścia (patrz ustalenie 5).
- mutate.mjs (po): mutacji=14, niewykrytych=0, pliki przywrócone bajtowo. Wynik zgodny z K2.
- node --test: i18n-dto-marker, i18n-era-forma, i18n-resztki-46 (38 pass, 0 fail); dom-harness-run-helpers (7 pass, 0 fail). check-new-code-en.test.mjs: uruchomiony, pełnego licznika pass/fail nie odczytano z wyjścia (widoczny tylko ogon: 0 cancelled/skipped/todo), więc nie liczę go jako zielony.
- Grep konsumentów zmienionych tokenów wyjścia w src-tauri/frontend-v2 i .github: brak (patrz ustalenie 5).
- Cargo i natywna aplikacja: nieużywane.
BLOKADY: brak z mojej strony. Blokada jakości: ustalenia 1-4 (GOAL niespełniony w części, brak dowodu K1).
RUNDY: 1/10
NASTĘPNY KROK: powrót do Operatora (FAIL) z tym samym ID; po poprawkach ponowna ocena Evaluatora i Final Control.
DEPLOY/PUSH: NIE WYKONANO

FINDINGS (plik:linia, oczekiwana poprawka):
1. src-tauri/frontend-v2/tools/dom-harness/run.mjs:230, :236, :249, :250, :251, :356. Niezmienione w diffie literały wejściowe po polsku bez markera `i18n-allow` i bez tłumaczenia: 'nieistniejaca-ikona', 'nieznane', 'nieznana'. Oczekiwana poprawka: dodać `// i18n-allow: <powód>` (literał porównywany z pinem, dane wejściowe) albo przetłumaczyć na angielski po obu stronach porównania (wynik zostaje identyczny).
2. run.mjs:444-445 'Propozycja pokoju'; :451 'Brakuje 30 PW' (statusLabel); :461 'Czeka'; :617 'farma' i 'nieznane_ulepszenie'; :619 'nieznany_klucz'. Teksty podobne do UI (444, 451, 461) trzeba przetłumaczyć lub oznaczyć z powodem; pozostałe to dane wejściowe i wymagają markera `i18n-allow`. Zmiana musi być identyczna po obu stronach porównania.
3. Cel niespełniony w części: przed zmianą w run.mjs było 56 linii z polskimi znakami diakrytycznymi, po zmianie 23 (wszystkie z markerem), ale pozostają linie bez diakrytyków z punktu 1-2. Bramka check-new-code-en.mjs sprawdza tylko dodane linie, więc jej 0 trafień nie obejmuje tych miejsc. Oczekiwana poprawka: pełny przegląd run.mjs i pin-label.mjs (nie tylko diffu), usunięcie lub oznaczenie każdej pozostałej polskiej linii, ponowny przebieg bramki i harnessu z mutate.
4. Brak dowodu K1: w claude-wip/d5-hjr w katalogu runu jest tylko 00-dispatch.md. Brak listy plik:linia przed i po oraz raportu Operatora. Oczekiwana poprawka: dodać raport Operatora z listą plik:linia przed/po i listą linii z i18n-allow wraz z powodami.
5. (nit) Zmieniono tokeny wyjścia, których nie było w dispatchu: 'RÓŻNICA' na 'DIFF' (run.mjs:754-755), 'BŁĄD' na 'ERROR' (run.mjs:763), 'odstepstwa_tekstu_zatwierdzone' na 'approved_text_divergences' (run.mjs:747), 'wiersze_listy' na 'list_rows' (run.mjs:751), etykiety 'pusto'/'3 sloty' na 'empty'/'3 slots'. Nie łamie to konsumentów w repo (mutate.mjs parsuje tylko `różnice=` i `asercje_v2`, oba zachowane). Jednak K2 mówi o wynikach identycznych: liczby są identyczne, tekst wyjścia nie. Oczekiwana poprawka: w raporcie opisać to jawnie jako zmianę tekstu wyjścia bez wpływu na wyniki, albo przywrócić oryginalne tokeny.
