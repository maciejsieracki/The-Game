> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

FINAL CONTROL R2 — R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224 (runda 2/5)
GOAL: całe zdanie z interpunkcją w jednym kluczu; PL bez zmiany tekstu dla gracza; EN pełne zdanie.
ZMIANY/COMMIT: FC nie zmienia kodu i nie commituje. Przeglądany stan: e7cf0f3c1684a0b0bd3a949f9d2d602250fd46d8 (claude-wip/d5-nawiasy-src). Zakres D5 względem scalonego wip 5989725d4: 75 plików, wszystkie w allowliście (locales/{pl,en}, src-tauri/frontend-v2/src/ui/*, src/i18n/i18n-cudzyslowy.test.mjs, tools/dom-harness/*, tools/* w frontend-v2, runs/). Zero zmian w gra/, Rust, workflow i root tools/. Porównanie z 305c800a7 pokazuje też zmiany z wip (inne tematy), które są legalnie scalone. Worktree FC został usunięty.
TESTY (pomiary na e7cf0f3c1, frontend-v2 po npm ci):
- npm run typecheck: rc 0; typecheck:harness: rc 0; check: rc 0; test:i18n: rc 0.
- node --test po wszystkich 78 plikach *.test.mjs: 722 testy, 721 pass, 0 fail, 1 skipped (measurement, on demand).
- harness:i18n: WYNIK PASS (klucze en=5030 pl=4668; brak w en 0, brak w pl 0; wyjątki stale 79, untranslated 0).
- harness:i18n:mutate: 32 mutanty, wszystkie CZERWONY (oczekiwane), rc 0.
- harness:newgame: rc 0.
- repin: ui2c różnice=0 (752 wektory); ui3b różnice=0 (grupa ng: 30 obserwowanych, BAZA-ODSTEPSTW 39/39, nieoczekiwanych 0, nieaktualnych 0); ui3c różnice=0 (696 przypadków); ui3d różnice=0 (282 kroki). Te same wyniki na bazie 305c800a7 (src bazowe).
- git diff --check: rc 0 (względem wip i względem bazy).
- check-new-code-en --mode error --base 5989725d4: rc 0, 0 trafień na 5328 liniach. Z --base 305c800a7: 45 trafień poza zakresem D5 (zob. ustalenie 3).

ZARZUTY (numer = numer zarzutu z dispatchu):
1. ODDAL. Klucz ucss-ubytekproc-wartosci-bojowej-be w locales/pl/ui-cards2.ftl:233 zawiera „= = −”, ale pierwszy „=” jest separatorem Fluent. Render FluentBundle (useIsolating:false), ubytekProc=50: „= −50% wartości bojowej (bez Pancerza; parametr X, mnożnik)”, pojedyncze „=”. Port (src-tauri/frontend-v2/src/ui/unitCardStatus.ts:257) składa „Atak / Obrona / HP bojowe ×” + „ 0,50” + „ ” + t(…), czyli „Atak / Obrona / HP bojowe × 0,50 = −50% wartości bojowej …”, co jest zgodne z webem gra/src/ui/unitCardStatus.ts:256 w pinie 9b019a7d8. Ten klucz w bazie 305c800a7 ma identyczną wartość, więc nie jest regresją r2. EN (locales/en/ui-cards2.ftl:233) też renderuje jedno „=”. Zarzut dotyczy odczytu pliku źródłowego, nie tekstu dla gracza.
2. NAPRAW (zrealizowane w e7cf0f3c1). Kolumna „Osiągalne z main.ts” w 14-operator-r2.md §7 jest niezależnie odtworzona: graf wartości od src/main.ts (TypeScript AST, import type pominięty, import() z literałem śledzony, tak jak w tools/i18n-dto-text-fields.mjs, nagłówek pkt 1). Wynik: 48 pozycji (bez 30 USUNIĘTYCH), 38 tak i 10 nie, 0 rozbieżności z tabelą. Dziesięć „nie” to dokładnie pozycje wymienione w zarzucie.
3. NAPRAW (zrealizowane). Wiersz hctp-yield-detail (NOWY) ma w kolumnie PL „({ $icon } { $label }: { $base }{ $mods } · przy 👤)”, zgodnie z locales/pl/ui-cards.ftl:26. Program porównujący tabelę z .ftl dla wszystkich 78 wierszy: 0 rozbieżności (48 kluczy zmienionych lub nowych w PL i EN, 30 usuniętych nieobecnych w obu językach).
4. NAPRAW (zrealizowane). locales/en/ui-panels2.ftl:34 (bmhd-zakres-0-max-ulepszenia) i :52 (bmhd-p-praca-ulepszenia-reczny) mają „Labour split”. grep „Labor split” w locales/en: 0 trafień. Spójne z locales/en/ui-city3.ftl:8,48,84,112 i ui-city.ftl:557. Klucze „bmhd-ile-ze-skumulowanej-puli” i „bmhd-lokalny-limit-tego-miasta” są niezmienione względem bazy (zob. uwaga 6).

USTALENIA (wymagane przez Obronę):
1. tools/dom-harness/verify-k07b-copies.mjs:29 — dodano regułę K07B_RENAMES mapującą konkatenację pinu 'Za malo zlota (' + skarb + '/' + koszt + ')' na template literal. Dispatch r2 pkt 2 mówi: „Weryfikatora nie zmieniaj”. Raport 14-operator-r2.md §3.2 nazywa to zmianą danych, nie logiki. Weryfikator pozostaje zielony w check i ma sens merytoryczny (tekst PL nie zmienia się, N2), ale jest to odstępstwo od wyraźnego zakazu. Poprawka: przenieść przekształcenie do podstawienia 1:1 (bez zmiany weryfikatora) albo jawnie uzasadnić odstępstwo i uzyskać akceptację działu. Nie jest to wada gry ani tekstu.
2. Uwaga, bez blokady: origin/rust-port-wip/civ3-claude-20261220 ma 3 nowsze commity (2e7a11f60, d86cc2de0, c6906a4c3) niż scalone 5989725d4. Wszystkie zmieniają tylko dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md. Kod jest równoważny; scalenie przed integracją zalecane (dopisek pkt 5).
3. Uwaga: check-new-code-en z bazą 305c800a7 zgłasza 45 trafień w 7 plikach (np. src-tauri/frontend-v2/src/main.diploList.test.mjs:503). Żaden z tych plików nie należy do diffu D5 (przecięcie puste). Są to linie wip z innych tematów. Dla zakresu tego tematu bramka daje 0.
4. Uwaga: N2 zmierzone pośrednio. Harness repin na bazie i po zmianach daje tę samą zgodność z webem dla pokrytych scen (różnice=0). Bezpośredni program przed/po dla 47 zmienionych kluczy nie został odtworzony przez FC (program Operatora z §4.3 jest poza repo i nie był uruchamiany ponownie).
5. Uwaga kosmetyczna: usunięte klucze k08e-karty-b-palac-w-stolicy-trybunal i ucss-ulamek-maxhp występują w komentarzu (tools/dom-harness/k08e-subs.mjs:202) i w opisie tools/i18n-web-divergence.json. Nie są używane w kodzie.
6. Uwaga dla działu: w locales/en „Labor” jako nazwa zasobu występuje w wielu kluczach (np. hctp-praca, edpl-praca, bmhd-pracy, hd-praca). „Labour split” jest tylko w kluczach zmienionych tym tematem. Pełna zgodność z „resztą locales/en” wymaga decyzji działu.

DOWODY DODATKOWE (FC):
- Mutacja unrelated-line (dopisanie linii na początku) w src/ui/powerOverlayHud.ts, cityCaptureNotice.ts i armyMergePanel.ts: verify-repin-ui3-copies rc 1 w każdym przypadku (niezgodnych=2). Bez mutacji rc 0. Pliki przywrócone i zweryfikowane cmp. Wpisy dla powerOverlayHud i cityCaptureNotice zostały usunięte z tools/pin-manifest.json (12 linii), ale ich kontrolę przejmuje weryfikator ui3 w tym samym check, co spełnia dopisek pkt 1.
- Mutacja PL: w ucss-ubytekproc-wartosci-bojowej-be usunięto zamykający „)”. i18n-cudzyslowy.test.mjs: rc 1, „(" is never closed. Po przywróceniu: rc 0 (8 pass).
- Mutacja EN: w bmhd-zakres-0-max-ulepszenia przywrócono formę rozbitą (zamykający „)” usunięty). Test: rc 1, „(" is never closed. Przywrócono.
- Lista EXCEPTIONS w i18n-cudzyslowy.test.mjs jest pusta, zgodnie z N4.

KRYTERIA KOŃCA (K1) — pomiar na e7cf0f3c1:
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| N1 — jeden klucz z parametrami zamiast składania; HTML w kodzie; ten sam DOM | repin ui2c/ui3b/ui3c/ui3d różnic=0 (zgodność z webem w PL); skan zmienionych ui/*.ts pod kątem interpunkcji doklejanej po t(): tylko stałe PW_EXCHANGE_TOOLTIP/RELATION_DEAL_TOOLTIP (świadome odstępstwo, pkt 4 dopisku) i etykiety „: ” w liniach 283 i 597 diplomacyAcceptanceBalance.ts (niezmienione w D5, etykieta + wartość) | spełnione w zmierzonym zakresie; kompletność względem listy R1 niezmierzona (zob. poniżej) |
| N2 — PL przed = po, znak w znak | repin ui2c/ui3b/ui3c/ui3d różnic=0 na bazie 305c800a7 i na e7cf0f3c1 (wszystkie zgodne z pinem weba); „Za malo zlota” zostawione jak w webie (9b019a7d8 cityPanel.ts) | spełnione pośrednio dla pokrytych scen; pełny program przed/po niezmierzony (zob. poniżej) |
| N3 — EN pełne zdania, pisownia brytyjska, terminy zgodne | tabela §7 ↔ locales: 78 wierszy, 0 rozbieżności; dodatnie słowa amerykańskie w dodanych liniach EN: 0 trafień; „Labor split” w locales/en: 0; dabe-exchange-tooltip i dabe-relation-tooltip obecne w PL i EN, używane przez tx() (diplomacyAcceptanceBalance.ts:100, :127) | spełnione |
| N4 — strażnik nawiasów, bez wyjątków bez powodu, mutacje nawiasu i przywrócenia składania | node --test src/i18n/i18n-cudzyslowy.test.mjs: 8 pass; EXCEPTIONS pusta; mutacja PL (zamykający „)” usunięty) i EN (forma rozbita) → rc 1 w obu przypadkach | spełnione; mutacja składania w kodzie nie była osobnym testem, tylko przez formę rozbitą w locale |
| N5 — stare klucze usunięte z PL i EN; brak brakujących (harness:i18n) | 30 USUNIĘTYCH nieobecnych w locales (0 trafień); harness:i18n: brak w en 0, brak w pl 0, WYNIK PASS | spełnione |
| N6 — manifest repin-ui3; różnic=0 dla ui2c, ui3b, ui3c, ui3d | cztery repin różnice=0; verify-repin-ui3-copies niezgodnych=0; verify-repin-r4-exclusions niezgodnych=0; mutacja niezwiązanej linii w 3 kopiach → rc 1 | spełnione |
| N7 — CI po pushu przez dział; agenci NIE WYKONANO | FC nie pushuje i nie uruchamia CI; wpis NIE WYKONANO | nie mierzone w tym przeglądzie (zakaz push) |
| Bramki (dispatch): check, typecheck, typecheck:harness, test:i18n, harness:i18n, mutate, newgame, node --test, repin, diff --check, check-new-code-en | zob. sekcja TESTY | spełnione |
| Dopisek pkt 1 — kopie pinu zostają z mechanizmem, reszta porównywana | wpisy repin-ui3-manifest.json z klasą tekst_i18n i uzasadnieniem; mutacja → czerwono (3/3) | spełnione |
| Dopisek pkt 2 — K-bloki 1:1; weryfikatora nie zmieniaj | verify-k06b/k07a/k07b zielone w check; verify-k07b-copies.mjs ma nową regułę K07B_RENAMES | NIESPEŁNIONE w części (ustalenie 1) |
| Dopisek pkt 3 — manifesty ui3/r4 uzupełnione | verifiery ui3 i r4 niezgodnych=0; testy z przypiętymi liczbami zielone | spełnione |
| Dopisek pkt 4 — dwie stałe: klucze + tłumaczenie + komentarz NOT DRAWN, bez zmiany nakładki | klucze w PL i EN; komentarze po angielsku przy stałych (diplomacyAcceptanceBalance.ts:27, :39) | spełnione |
| Dopisek pkt 5 — wip scalony przed końcowym pomiarem | scalenie b3404b48c z 5989725d4; obecny wip 2e7a11f60 jest o 3 commity doc-only dalej | spełnione z uwagą (ustalenie 2) |
| Dopisek pkt 6 — check=0, testy zielone, repin=0, harness:i18n i mutate zielone | zob. TESTY | spełnione |
| Dopisek pkt 7 — pełna tabela PL → EN w raporcie | §7: 47 ZMIENIONY + 1 NOWY + 30 USUNIĘTY; zgodność z locales 0 rozbieżności | spełnione |

NIE DA SIĘ ZMIERZYĆ W PEŁNI (z powodem):
- Kompletność listy z 10-operator-r1.md sekcja 2b (N1 „wszystkie pozycje z listy”): FC nie czytał katalogu raportów poza sekcjami r2 cytowanymi w zarzutach, więc nie zmierzono, czy każda pozycja z R1 została zamieniona. Pomiar pośredni: harness i brak interpunkcji po t() poza odstępstwami.
- N2 bezpośredni program przed/po dla wszystkich 47 zmienionych kluczy: nieodtworzony; pośredni pomiar opisany wyżej.
- N7 (CI po pushu): poza zakresem, bo push jest zakazany.

ZARZUTY — ORZECZENIA:
- 1: ODDAL
- 2: NAPRAW (zrealizowane w e7cf0f3c1, zweryfikowane)
- 3: NAPRAW (zrealizowane, zweryfikowane)
- 4: NAPRAW (zrealizowane, zweryfikowane)

RUNDY: 2/5
NASTĘPNY KROK: Obrona (runda 3) rozstrzyga ustalenie 1 (verify-k07b-copies.mjs, K07B_RENAMES). Po tym integracja orkiestratora przy scaleniu aktualnego wip (ustalenie 2). Brak deployu i push.
DEPLOY/PUSH: NIE WYKONANO

Plik raportu: nie zapisano na dysku, bo obowiązuje zakaz zapisu plików raportów .md przez subagenta. Treść jest w tym polu i w polu summary.
