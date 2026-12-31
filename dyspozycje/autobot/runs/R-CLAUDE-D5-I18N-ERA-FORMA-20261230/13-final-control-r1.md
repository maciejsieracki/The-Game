STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ERA-FORMA-20261230
GOAL: W EN i PL numer epoki bez nazwy ma jedną formę zgodną z PL („Epoka 3”), bez podwójnej etykiety. Wyjątki działu (dopiski 2026-12-30): k05b-karty.ts:176, techDiscoveryNotice.ts („Advance to era: 4”), k06b-kolejki.ts:419/:460 (wariant A).
ZMIANY/COMMIT: ed2d58f398f10e36e21d280238b03864c4cd99af (baza 1382b18a67cc95356b895a59ea1ba06e91f236c4, merge-base zgodny). Zakres diffu względem bazy: src-tauri/frontend-v2/src/ui/cityPanel/k04b-stock.ts, src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts, src-tauri/frontend-v2/tools/dom-harness/i18n-era-forma.test.mjs (nowy), src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs, src-tauri/frontend-v2/tools/repin-r4-exclusions.json, src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs, katalog runu. Zakres mieści się w allowliście. Brak zmian w gra/ i locales/. git diff --check 1382b18..ed2d58f: EXIT 0.

ZARZUTY (rozstrzygnięcie):
1. NAPRAW. KOD-EN było czerwone w da7182ad (3 trafienia, polskie znaki w nowym pliku testu). Naprawione w 01e4d28867. Pomiar: `node tools/i18n/check-new-code-en.mjs --base 1382b18a...` → „new-code-en: 0 hit(s)”, EXIT 0.
2. ODDAL (wariant A, rozstrzygnięcie działu w dopisku 2026-12-30 po obronie r1). Teza zarzutu jest prawdziwa: k06b-kolejki.ts:419 (`EPOCH_NUMBER_TO_NAME[epoch] ?? \`${t('k06b-kolejki-epoka')} ${epoch}\``) i :460 dają przy epoce 4 PL „Jeszcze zablokowane (epoka Epoka 4)” i EN „Still locked (Era 4 era)” (klucz PL: „Jeszcze zablokowane (epoka { $eraName })”, EN: „Still locked ({ $eraName } era)”). Podwójna etykieta zostaje, bo web ma tę samą formę (gra/ w pinie 86d510c66: `?? \`Epoka ${epoch}\`` i `Jeszcze zablokowane (epoka ${eraName})`), a blok k06b jest sprawdzany bajtowo przez `npm run check`. Wyjątek jest jawnie zapisany w dispatchu, więc nie jest to FAIL ani DECISION_REQUIRED. Uwaga dla działu: to jest świadome odstępstwo od „w każdym miejscu” z GOAL.
3. NAPRAW. Test E3 składa wynik z kodu: funkcje declOf/stmtOf wycinają deklaracje z plików źródłowych, transpilują je (typescript) i uruchamiają na realnym i18n core z locales. Ręcznie wpisane są tylko oczekiwane wartości w asercjach. Dowód mutacyjny (ten raport, na czystym worktree ed2d58f, po przywróceniu plików `git status` czysty):
   - mutant A: buildingAdapter.ts epochChipLabel zawsze z prefiksem „Era:” → test: 2 czerwone, 3 zielone;
   - mutant B: k04b-stock.ts fallback zamieniony na `t("k04b-stock-epoka")` → test: 1 czerwony, 4 zielone.

TABELA K1 (kryteria z dispatchu i dopisków; pomiar na ed2d58f398f10e36e21d280238b03864c4cd99af)
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| E1: spis miejsc składających numer epoki w src/ui | `grep -rnE` po src/ui (epoka/Era/epoch w szablonach) — miejsca z numerem bez nazwy: k07a-fundament.ts:254, k01a-fundament.ts:726, buildingAdapter.ts:92/97/266, k04b-stock.ts:99-100, k05b-karty.ts:176 (wyjątek), k06b-kolejki.ts:419/460 (wyjątek). Pozostałe wystąpienia to pary „etykieta-klucz + wartość” (np. kcs-epoka, k05b-jednostki-epoka-2, k08e-karty-a-epoka, k07b-p2-epoka, k04d-zycie-epoka), każde w EN i PL daje tę samą formę co w PL. | spełnione z wyjątkami działu. Spis EN/PL przed/po NIE zmierzony w całości: raport operatora nie był czytany (zakaz katalogu raportów) — niemierzalne osobno, patrz sekcja NIEMIERZALNE |
| E2: jedna forma wg PL; napisy zapasowe bez podwójnej etykiety; „Era: <nazwa>” bez zmian | `grep` locales: bar-epoka EN „Era:” / PL „Epoka”; k01a-fundament-epoka EN „Era” / PL „Epoka”; k07a-fundament-epoka EN „Era” / PL „Epoka”. Test i18n-era-forma: EN k07a „Era 4”, PL „Epoka 4”, EN chipNamed „Era: Stone”, PL „Epoka Kamień”; `node --test tools/dom-harness/i18n-era-forma.test.mjs` 5/5. | spełnione z wyjątkami działu (k05b-karty.ts:176, techDiscoveryNotice.ts, k06b-kolejki.ts:419/460) |
| E3: test złożonego wyniku EN/PL dla każdego miejsca; mutacje czerwienią | test wycina kod z pliku i liczy wynik (patrz ZARZUT 3); mutanty A i B czerwone (patrz wyżej). Test nie obejmuje k06b (wyjątek działu). | spełnione (miejsca objęte testem) |
| E4: typecheck | `npm run -s typecheck` EXIT 0 | spełnione |
| E4: typecheck:harness | `npm run -s typecheck:harness` EXIT 0 | spełnione |
| E4: check | `npm run -s check` EXIT 0 (verify-repin-r4-exclusions: wyłączeń=2304, niezgodnych=0; verify-port-completeness: bez_wpisu=0) | spełnione |
| E4: harness:i18n | `npm run -s harness:i18n` EXIT 0, „WYNIK: PASS” | spełnione |
| E4: harness:i18n:mutate | EXIT 0; 32 mutanty, każdy „CZERWONY (oczekiwane)”, zero nieoczekiwanych | spełnione |
| E4: harness:newgame | EXIT 0; run-repin-ui2f-baza: oczekiwane=140 known_bug=6 nieoczekiwane=0 nieaktualne=0 | spełnione |
| E4: repin ui2c | `node tools/dom-harness/run-repin-ui2c.mjs --web-dir <git archive 9b019a7d8 gra/src gra/data>` → różnic=0, EXIT 0. Uwaga: z pinem z nagłówka skryptu (origin/main 86d510c66) wynik to 557 różnic, EXIT 1, IDENTYCZNIE na bazie 1382b18 (--src na bazie) — różnica istnieje przed tą zmianą, nie jest jej skutkiem | spełnione (pin 9b019a7d8 jak w raporcie operatora); wada pinu nie jest skutkiem tej zmiany |
| E4: repin ui2e | `--web-dir` 9b019a7d8: różnic=0, EXIT 0; także 86d510c66: różnic=0, EXIT 0 | spełnione |
| E4: repin ui3b | `--web-dir` 9b019a7d8: różnic=0, asercji 55/55, EXIT 0 | spełnione |
| E4: repin ui3c | `--web-dir` 9b019a7d8 (pełny git archive): różnic=0, asercji 14/14, EXIT 0 | spełnione |
| E4: repin ui3d | `--web-dir` 9b019a7d8: różnic=0, asercji 40/40, EXIT 0 | spełnione |
| E4: pełny node --test frontendu | `node --test` na 90 plikach *.test.mjs/*.test.ts (poza node_modules): tests 864, pass 858, fail 0, skipped 6, EXIT 0 | spełnione |
| E4: KOD-EN --base 1382b18 | `node tools/i18n/check-new-code-en.mjs --base 1382b18a...` → 0 hit(s), 159 linii w zakresie, EXIT 0 | spełnione |
| E4: git diff --check | `git diff --check 1382b18a..ed2d58f` EXIT 0 | spełnione |
| Granica: brak zmian w gra/ i locales/ | `git diff --name-only 1382b18a..ed2d58f` — brak ścieżek gra/ i locales/ | spełnione |
| Allowlista | wszystkie zmienione pliki w locales/{en,pl}, src/ui (tylko E1), tools, katalogu runu | spełnione |
| Komentarze po angielsku (KOD-EN) | KOD-EN 0 hit(s) (patrz wyżej) | spełnione |
| Plan: harness:newgame uruchomiony (poz. 92) | EXIT 0 (patrz wyżej) | spełnione |
| Cargo: niepotrzebne, .target nie utworzony | nie uruchamiano cargo; brak katalogu .target | spełnione |

NIEMIERZALNE OSOBNO
- E1 w pełnej postaci (spis wszystkich miejsc z wynikiem EN i PL przed i po): wymaga raportu operatora (10-operator-r1.md), którego nie czytam zgodnie z zasadą. Zmierzyłem tylko listę miejsc z numerem bez nazwy (grep) i ich wynik na obecnym stanie.
- Liczba „105 plików” z dispatchu: w tym worktree znaleziono 90 plików testowych (*.test.mjs/*.test.ts poza node_modules). Pełny node --test na tych 90 plikach jest zielony; nie zweryfikowano, skąd wzięto liczbę 105.

BLOKADY: brak blokad technicznych. Jedyny otwarty punkt to świadomy wyjątek k06b (double label w EN i PL), zapisany w dispatchu.

UWAGI (bez wymogu poprawki przed integracją)
- Zarzuty w dispatchu są numerowane, a sekcja odpowiedzi w treści zadania jest pusta („brak odpowiedzi na zarzuty”). Oceniłem zarzuty na podstawie faktycznego stanu repo oraz pliku 12-obrona-r1.md (odpowiedzi operatora z pliku), zgodnie z treścią dispatchu.
- Test E3 nie obejmuje k06b ani k05bNum poza jawnie zapisanym pinem wyjątku (k05bNum = „Era: era 4” / „Epoka epoka 4”). Po ewentualnej zmianie decyzji działu trzeba zaktualizować ten test.
- Pin repin-ui2c: skrypt w nagłówku wskazuje origin/main 86d510c66, a gate z dispatchu nie podaje pinu. Przy pinie 86d510c66 wynik jest czerwony także na bazie; zalecany jest jawny pin w raporcie bramki (9b019a7d8).

RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora (po decyzji właściciela o publikacji). Ten etap nie pushuje, nie mergeuje i nie tworzy PR. Wyjątek k06b pozostaje do ewentualnej decyzji działu; zmiana wymagałaby rozszerzenia listy transformacji pinu o wariant k06b w web.
DEPLOY/PUSH: NIE WYKONANO
