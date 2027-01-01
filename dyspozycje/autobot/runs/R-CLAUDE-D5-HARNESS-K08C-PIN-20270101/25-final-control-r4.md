# 25-final-control-r4 — R-CLAUDE-D5-HARNESS-K08C-PIN-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K08C-PIN-20270101
GOAL: Poz. 205: harness run-k08c na pinie 07d2fbd72 (wariant B z dopisku rundy 4: wiring, praca-pin, podzial-pin zielone na 07d2fbd72 i 9b019a7d8; owned-purchase na 9b019a7d8).
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Ocenione: stan końcowy 26c90de634cb175cf15b303e25c147448438099a (gałąź claude-wip/d5-k8cp). Merge-base z 2e961d752e (baza) potwierdzony. Zakres zmian poza allowlistą: 0 plików (allowlista: src-tauri/frontend-v2/tools/**, tools/**, .github/** tylko dla tego harnessu, katalog runu). Zmiany względem bazy: 13 plików, 505 insercji, 26 usunięć; brak zmian w gra/ i .github/. git diff --check 2e961d752e..HEAD: czysto (rc=0). Worktree FC (detach 26c90de634) usunięty po pomiarach.
TESTY: patrz tabela K1-K3 i tabela zarzutów poniżej. Pomiary wykonane na świeżym worktree w 26c90de634; pin web 07d2fbd72 i 9b019a7d8 pobrane przez git archive (tylko gra/). npm ci w src-tauri/frontend-v2 worktree FC. Cargo nie uruchamiano (zmiany tylko JS/harness), brak CARGO_TARGET_DIR do usunięcia.
BLOKADY: brak blokad technicznych. Jedyna niespełniona część pierwotnego brzmienia K2 (owned-purchase na 07d2fbd72) jest zaakceptowanym odstępstwem wariantu B z dopisku rundy 4 — patrz uwaga N1.
RUNDY: 4/10 (runda 4 — ta ocena FC jest oceną rundy 4; 22-operator-r4.md i 24-obrona-r4.md obecne w 26c90de634).
NASTĘPNY KROK: integracja/zamknięcie tematu przez orkiestratora wg wariantu B (poz. 205); naprawa verify-k08b-copies to osobna poz. 208 (bez wpływu na K2 tego tematu).
DEPLOY/PUSH: NIE WYKONANO

## 1. Kryteria końca (K1-K3 z dispatchu + dopiski rund 2-4)

| Kryterium | Pomiar (polecenie i wynik na 26c90de634) | Wynik |
|---|---|---|
| K1 — odtworzyć błąd uruchomienia przed zmianą (komenda i komunikat) | Stan przed zmianą = 2e961d752e (baza). `node tools/dom-harness/run-k08c-wiring.mjs --pin-dir <pin-07d2>`: `FAIL pin.bounds.cities \| pin game/cities.ts:430-431 = MIN 50 / MAX 100`, wynik 27/28 (rc=1). `run-k08c-praca-pin.mjs --pin-dir <pin-07d2>`: `BLAD-HARNESU: Error: zakres buildPracaDetailCard 5040-5112 nie pasuje do pinu` (rc=2). `run-k08c-podzial-pin.mjs --pin-dir <pin-07d2>`: `BLAD-HARNESU: Error: zakres renderPodzialPracy 5212-5288 nie pasuje do pinu` (rc=2). Na pinie 9b019a7d8 baza daje wiring 28/28 rc=0. | spełnione (odtworzone na bazie; to są błędy przed zmianą) |
| K2a — harness uruchamia się na 07d2fbd72 i jest zielony: run-k08c-wiring | `run-k08c-wiring.mjs --pin-dir <pin-07d2>`: `k08c-wiring: 28/28 zgodnych`, rc=0 | spełnione |
| K2a — run-k08c-praca-pin na 07d2fbd72 | `k08c-praca-pin: 26/26 zgodnych`, rc=0 | spełnione |
| K2a — run-k08c-podzial-pin na 07d2fbd72 | `k08c-podzial-pin: 20/20 zgodnych`, rc=0 | spełnione |
| K2b — owned-purchase na 07d2fbd72 | `run-k08c-owned-purchase-pin.mjs --pin-dir <pin-07d2>`: BLAD-HARNESU (rc=2), zakres renderBuildingsOwned 9504-9575 nie pasuje do pinu — zgodnie z dopiskiem rundy 4 (wariant B) | niespełnione w sensie dosłownym K2; zaakceptowane odstępstwo wariantu B (N1) |
| K2b — owned-purchase na 9b019a7d8 | `run-k08c-owned-purchase-pin.mjs --pin-dir <pin-9b>`: `61/61 zgodnych`, rc=0 | spełnione (zakres wariantu B) |
| K2c — wiring/praca/podzial na 9b019a7d8 (zgodność z CI pinem) | wiring 28/28 rc=0; praca 26/26 rc=0; podzial 20/20 rc=0 | spełnione |
| K2d — różnice web vs port rozstrzygnięte (webem albo odstępstwem z tools/i18n-web-divergence.json) | Nowe różnice w tym temacie to tylko przesunięcia zakresów linii pinu (rozstrzygnięte przez pin-relocate.mjs po treści, nie przez osłabienie asercji). Odstępstwo owned-purchase nie jest wpisane do tools/i18n-web-divergence.json (to błąd zakresu pinu, nie rozbieżność tekstu/logiki) — patrz N2 | spełnione w zakresie wariantu B (N2) |
| K2e — bez osłabiania asercji, bez zmian gra/ | `git diff --name-only 2e961d..HEAD \| grep -c '^gra/'` = 0; w diffie tylko zmiany lokalizacji zakresów (pin-relocate) i kontrole unikalności; asercje C1-C12 i wartości niezmienione (wiring `diff`: brak zmian w checkach poza MIN/MAX unikalnością) | spełnione |
| K2f — mutanty i kontrole negatywne nadal czerwienieją | `mutate-k08c-wiring.mjs --pin-dir <pin-07d2>`: `14/14 ZABITA, przeżyło=0, błędy=0`, rc=0. Na <pin-9b>: `14/14 ZABITA, przeżyło=0, błędy=0`, rc=0. Mutant order-stored-dropped przepięty na istniejący literał (zarzut 1). | spełnione |
| K2g — node --test narzędzi zielone | `node --test tools/dom-harness/*.test.mjs`: `# tests 109 / pass 109 / fail 0`; `node --test tools/check-dom-harness-ci.test.mjs tools/check-frontend-ci-paths.test.mjs tools/dom-harness-run-helpers.test.mjs`: `# tests 40 / pass 40 / fail 0`; `pin-relocate.test.mjs`: `pass 8 / fail 0` | spełnione |
| K3a — jeśli run-k08c w CI: krok i pin zgodne ze strażnikami | CI (.github/workflows/frontend-v2.yml): krok `dom-k08c-wiring`, `dom-k08c-podzial-pin`, `dom-k08c-praca-pin`, `dom-k08c-owned-purchase-pin` używają `$pin_dir` z joba repin-ui3-9b019a7d8. Harnessy te przechodzą na 9b019a7d8 (wiring 28/28, podzial 20/20, praca 26/26, owned 61/61). Testy strażników `check-dom-harness-ci.test.mjs` i `check-frontend-ci-paths.test.mjs`: 40/40 pass. Diff nie dotyka .github/. | spełnione |
| K3b — git diff --check czysto | `git diff --check 2e961d752e..26c90de634`: rc=0, brak wyjścia | spełnione |
| K3c — bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 2e961d752e46d950e6113c66f11c112cd5c1846a --head HEAD`: `new-code-en: 0 hit(s); 0 warning(s); 166 in-scope added line(s) in 7 file(s) checked`, rc=0 | spełnione |
| Kryterium pośrednie — 'Nie poprawiasz kodu i nie commitujesz' / 'NIE pushujesz' | FC nie zmienił repo; brak push/PR/merge (worktree usunięty; brak zmian w 2e961d..26c90de poza zadeklarowanymi) | spełnione |
| Kryterium — verify-k08b-copies (poz. 208) | Poza zakresem tematu wg dopisku rundy 4 — NIE mierzone w tej ocenie jako kryterium K-tematu | nie dotyczy (wyłączone dopiskiem) |

Kryteriów niemierzalnych w tej ocenie: brak. Natywnej aplikacji Tauri nie uruchamiano (zgodnie z dispatchem).

## 2. Ocena zarzutów (numer zarzutu = numer odpowiedzi)

1. NAPRAW (zweryfikowane). tools/dom-harness/mutate-k08c-wiring.mjs:38 ma teraz `['order-stored-dropped', 'stored: readStoredPodzialPracy(city),', 'stored: null,']`. Literał występuje dokładnie raz w src-tauri/frontend-v2/src/controller/k08cWiring.ts:115. Przed zmianą (f96e11e) literał nie występował: `git show f96e11e74d:...mutate-k08c-wiring.mjs` pokazuje stary literał `stored: ext.podzialPracy ?? ...`. Po zmianie: 14/14 ZABITA na obu pinach (rc=0). Teza odpowiedzi zgodna z faktami.

2. NAPRAW (zweryfikowane). pin-relocate.mjs:30-36 — `linesContaining` sprawdza `c.length !== 1` także na zapisanej linii. Odtworzenie na duplikacie `['// head','function f(a) {','function f(b) {','  x();','}','}']`, start 'function f(', zakres 2-5: stara wersja f96e11e → `{"okStart":true,"okEnd":true}`; aktualna 278e90c994/26c90de → `{"okStart":false,"okEnd":false}`. Komentarz nagłówka zgodny z kodem. Teza odpowiedzi zgodna z faktami.

3. NAPRAW (nit, zweryfikowane). run-k08c-wiring.mjs:59-61 — `minHits === 1 ? indexOf : -1`, brak dopasowania = FAIL checku pin.bounds.cities. Na 07d2 i 9b: 28/28 rc=0. Teza zgodna.

4. NAPRAW (zweryfikowane). tools/dom-harness/pin-relocate.test.mjs istnieje (8 przypadków: przesunięcie, bez przesunięcia, duplikat na zapisanej linii, duplikat poza nią, zmiana długości, brak literału, kotwica wewnątrz zakresu, kotwica poza zakresem). `node --test`: pass 8, fail 0. Cały katalog dom-harness: 109/109 (przed 101/101 wg 22-operator-r4.md, zgodne z liczbą nowych testów).

5. NAPRAW (zweryfikowane). dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-K08C-PIN-20270101/22-operator-r4.md istnieje w 26c90de634 z tabelą PRZED/PO i licznikiem RUNDY 4/10. Zarzut dotyczył braku raportu w f96e11e — obecnie uzupełniony. Nit (nie blokuje): w tabeli 22-operator-r4 pomiar 9b019a7d8 PRZED jest oznaczony jako 'nie mierzone' (uzasadnienie: literał nieobecny w src niezależnie od pinu); nie wpływa na werdykt.

Odstępstwo zaakceptowane przez orkiestratora (wariant B, dopisek rundy 4): owned-purchase na 07d2fbd72 czerwony (rc=2). Zweryfikowane: błąd zakresu renderBuildingsOwned 9504-9575 na pinie 07d2fbd72; nie jest to zarzut tej oceny.

## 3. Ustalenia FC (uwagi)

N1 (zaakceptowane, nie blokuje). owned-purchase na 07d2fbd72 pozostaje rc=2. Zgodnie z dopiskiem rundy 4 tylko wiring, praca-pin i podzial-pin są wymagane na 07d2fbd72; owned-purchase wymagany na 9b019a7d8 (61/61). Dosłowne K2 z dispatchu (wszystkie harnessy zielone na 07d2) nie jest spełnione dla owned-purchase; to świadome odstępstwo orkiestratora.

N2 (nie blokuje, do rozważenia przy integracji). Odstępstwo owned-purchase nie jest zapisane w tools/dom-harness-ci-exceptions.json ani w tools/i18n-web-divergence.json. Krok CI dla owned-purchase używa $pin_dir joba repin-ui3-9b019a7d8 (i na tym pinie przechodzi 61/61), więc CI nie jest czerwone przez ten temat. Jeśli harness ma być kiedykolwiek uruchamiany na 07d2, należy dopisać wpis wyjątku z powodem i błędem linii.

N3 (nie blokuje). Pinowanie CI: nie zweryfikowano dosłownej wartości `$pin_dir` dla joba z krokiem owned-purchase poza komentarzem nagłówka joba (komentarz wskazuje repin-ui3-9b019a7d8). Werdykt K3 opiera się na tym komentarzu i na zielonym przebiegu na 9b019a7d8.

N4 (nie blokuje). Raport operatora 22-operator-r4.md podaje commit PO 278e90c994; stan końcowy zawiera także ten raport w 26c90de634 (commit dokumentujący). Spójne.

## 4. Werdykt

PASS-WITH-NOTES. Wszystkie zarzuty 1-5 są naprawione i zweryfikowane na 26c90de634; K1 odtworzony na bazie; K2 spełnione dla zakresu wariantu B (wiring, praca-pin, podzial-pin na 07d2fbd72 i 9b019a7d8; owned-purchase na 9b019a7d8); mutanty 14/14 na obu pinach; testy node 109/109 i 40/40; git diff --check czysto; bramka języka 0 trafień; brak zmian w gra/ i poza allowlistą. Uwagi N1-N4 nie wymagają poprawki przed integracją i nie wymagają kolejnej rundy. DEPLOY/PUSH: NIE WYKONANO.

Artefakty tymczasowe (poza repo): pin-07d2 i pin-9b (git archive gra/) w scratchpad katalogu sesji; logi w scratchpad (mut-07.log, mut-9b.log, h-*-07d2.log, h-*-9b.log).
