# 15-evaluator-r2 — R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224
GOAL: całe zdanie z interpunkcją w jednym kluczu; w PL gracz widzi ten sam tekst co przed zmianą; w EN pełne angielskie zdania; strażnik nawiasów czerwieni bazę; manifesty i ledgery zgodne (N1–N7 z 00-dispatch oraz dopisek działu r2).
OCENIONY COMMIT: d0c823ee1391f394309930ea9225b18bdf3a85ce (gałąź claude-wip/d5-nawiasy-src), baza wip: 5989725d4, scalenie: b3404b48c.

ZMIANY/COMMIT: Ewaluator nic nie zmienił ani nie commitował. Zakres gałęzi względem wip (5989725d4) to 73 pliki, wszystkie w allowliście: locales/{pl,en}/*.ftl; src-tauri/frontend-v2/src/ui/* (tylko składanie tekstu oraz komentarze NOT DRAWN); src-tauri/frontend-v2/src/i18n/i18n-cudzyslowy.test.mjs; src-tauri/frontend-v2/tools/** (dom-harness, manifesty, testy i18n); dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224/. Brak zmian w Rust, workflow, tools/ w katalogu głównym, gra/ i w pliku src/ui/cityAttack*. Zmiany samego r2 (98fb50938..d0c823ee1) to 13 plików; locales nie były zmieniane w r2 (zmiany locales pochodzą z 12c0154e0, r1). `git diff --check` dla całej gałęzi: czysto. Nie ma pushu, merge'a, PR.

TESTY (świeży worktree w detached HEAD d0c823ee1, npm ci w src-tauri/frontend-v2; worktree usunięty po pomiarze):
- npm run check: rc 0. verify-pin-copies: plików=424 niezgodnych=0; verify-repin-ui2-copies: niezgodnych=0 (37 plików K-bloków, w tym k06b/k07a/k07b/k08e); verify-repin-ui3-copies: niezgodnych=0; verify-repin-r4-exclusions: wyłączeń=2296 niezgodnych=0; verify-port-completeness: bez_wpisu=0.
- typecheck, typecheck:harness, test:i18n: rc 0.
- harness:i18n: WYNIK PASS (brak w en: 0; brak w pl: 0).
- harness:i18n:mutate: 32 mutanty, wszystkie CZERWONE zgodnie z oczekiwaniem.
- harness:newgame: rc 0, nieoczekiwane=0.
- node --test wszystkich *.test.mjs (src i tools): tests 722, pass 721, fail 0, skipped 1 (pominięcie z pliku bez zmian).
- repin-ui2c: różnic=0 (752 wektorów, 8 zrzutów).
- repin-ui3b: różnic=0 (scen 173, kroków 1049, asercji pokrycia 55/55). W scenariuszu ng-k4 widoczne są rozbieżności scenariuszowe (30) zgodnie z BAZA-ODSTEPSTW: zaobserwowano 39, dopasowano 39, nieoczekiwanych 0; baza odstępstw nie była zmieniana w r2.
- repin-ui3c: różnic=0 (przypadków 696, asercji 14/14).
- repin-ui3d: różnic=0 (kroków 282, asercji 40/40).
- check-new-code-en --base 5989725d4 --head d0c823ee1 --mode error: rc 0, 0 trafień, 126 dodanych linii w 36 plikach.

MUTACJE EWALUATORA (w osobnym worktree, pliki przywracane z kopii):
- M-A: w locales/pl/ui-diplomacy.ftl usunięte zamykające „)” z dpl-agresor. i18n-cudzyslowy.test.mjs: rc 1, CZERWONY.
- M-B: w locales/pl/ui-city2.ftl:533 przywrócony niedomknięty k07b-p1-za-malo-zlota (składanie sprzed r2). i18n-cudzyslowy.test.mjs: rc 1, CZERWONY.
- M-C: niezwiązana linia w każdym z trzech przeniesionych plików (powerOverlayHud.ts:102 font 13px→14px; cityCaptureNotice.ts:84 blur(3px)→blur(4px); armyMergePanel.ts:55 blur(3px)→blur(4px)). npm run check: rc 1; verify-repin-ui3-copies: niezgodnych=6, w każdym przypadku SHA z nazwą pliku i liczbą wyłączeń. Wykreślenie wpisów z tools/pin-manifest.json jest więc dopuszczalne (w r2 pliki pozostają pod kontrolą przez repin-ui3).
- Baza strażnika: i18n-cudzyslowy.test.mjs na czysto 8 pass, 0 fail; EXCEPTIONS (Map) pusta, zgodnie z komentarzem.

N1 (jeden klucz zamiast składania): zrealizowane dla pozycji z listy 2b operatora r1 (sld-existing, k07b-p1-za-malo-zlota, dabe-ponizej-progu-fair-min, dpl-agresor, k07a-fundament-wplyw-do-puli, ucss-parametr, tile-improvement-none-label, tile-improvements-built oraz PW_EXCHANGE_TOOLTIP/RELATION_DEAL_TOOLTIP przez klucze) i dla podobnych miejsc znalezionych w r1/r2 (k03, k04c, k06b, k08d, k08e, edpl-*, dtbt-*, bmhd-*, ucss-*, hctp-*, pbsy, pbe, dnml, ccn, amg, ahd, dae, urc, urp, pow). Znaczniki HTML (<code>, <br>) zostają w kodzie jako argumenty t(); DOM potwierdzony przez repin-ui2c/3b/3c/3d.

N2 (PL przed = po): sprawdzone trzema sposobami: (a) przegląd składu każdego z 78 kluczy (47 zmienionych, 1 nowy, 30 usuniętych) i każdego miejsca wywołania: spacje, nawiasy, separatory i kolejność zgodne z kodem bazowym, z wyjątkiem ustalenia 1 niżej; (b) repin-ui2c/3b/3c/3d: DOM portu po odwróceniu nakładki = web, różnic 0; (c) program porównawczy operatora (scratchpad/nawiasy) nie był dostępny w moim środowisku, więc go nie odtwarzałem. Pozostaje otwarta kwestia ustalenia 1 (błąd PL nie jest zgodny z webem i nie został wypisany w raporcie).
- Potwierdzono: „Za malo zlota” (bez polskich znaków) jest w webie (gra/src/ui/cityPanel.ts:8795 @9b019a7d8; cityPanel.ts:8996 @07d2fbd72). Zostawione jak w webie i wypisane w §3.4 raportu operatora. Zgodne z dispatchem.

N3 (EN pełne zdania, pisownia brytyjska, tabela PL→EN): tabela §7 ma 78 wierszy = 47 ZMIENIONY + 1 NOWY + 30 USUNIĘTY, zgodnie z różnicą kluczy w locales/. Wartości PL i EN w tabeli zgodne z plikami .ftl (sprawdzone programowo dla 47 zmienionych). Braki: ustalenia 3 i 4 niżej.

N4 (strażnik nawiasów): i18n-cudzyslowy.test.mjs rozszerzony o „(” i „)” z komunikatami; mutacje M-A i M-B czerwienią. Brak wyjątków (EXCEPTIONS pusta).

N5 (stare klucze usunięte): 30 kluczy usuniętych z PL i EN; żaden nie występuje w src/, tools/, Rust ani w innym miejscu poza locales/ (jedyne odwołanie to komentarz w tools/dom-harness/k08e-subs.mjs:202 do k08e-karty-b-palac-w-stolicy-trybunal). harness:i18n: brak kluczy brakujących 0.

N6 (manifesty repin-ui3 i r4): powerOverlayHud.ts, cityCaptureNotice.ts, armyMergePanel.ts są w repin-ui3-manifest.json (overlayDomPorts) z klasą tekst_i18n i uzasadnieniem; postBattleSummary, saveLoadDialog, unitCardStatus, armyStackHud, buildModeHud, empireDetailPanel, hexContextTooltip zaktualizowane (sha, bytes, onlyPort). repin-r4-exclusions.json: +81 linii z uzasadnieniami; liczby w testach (verify-repin-r4-exclusions.test.mjs, verify-repin-ui3-copies.test.mjs) zaktualizowane z podaniem przyczyny. Różnic=0 dla ui2c, ui3b, ui3c, ui3d.

N7 (CI po pushu): NIE WYKONANO (brak pushu, zgodnie z zakazem). Nie jest to powód DECISION_REQUIRED.

USTALENIA (wada w zakresie tematu, defenseNeeded=true):

1. locales/pl/ui-cards2.ftl:233 — klucz ucss-ubytekproc-wartosci-bojowej-be ma w PL podwójne „= =”: „= = −{ $ubytekProc }% wartości bojowej …”. Port src-tauri/frontend-v2/src/ui/unitCardStatus.ts:257 renderuje z tego „× 0,50 = = −50% wartości bojowej …”. Web gra/src/ui/unitCardStatus.ts:256 ma „ = −${ubytekProc}% wartości bojowej”, czyli pojedyncze „=”. Błąd istniał już w 305c800a7, ale ten klucz był przepisywany w r2 (dopisano „parametr { $param }, mnożnik)”) i błędu nie wypisano: raport r2 §3.4 wymienia tylko „Za malo zlota”. Dispatch wymaga oczywiste błędy PL zostawić jak w webie i wypisać w raporcie. Oczekiwana poprawka: w raporcie r2 dopisać pozycję z plik:linia i porównaniem do weba; Obrona rozstrzyga, czy wyrównać klucz do webu („= −”, jedna zmiana w locales/pl/ui-cards2.ftl:233, z ponownym repin-ui3 i N2), czy jawnie uzasadnić zachowanie.

2. Brak wymaganej przez dispatch (sekcja NAJPIERW) kolumny „osiągalny z main.ts czy nie (tools/i18n-dto-text-fields.mjs albo graf importów)” w tabeli §7 raportu r2 i w raporcie r1 (10-operator-r1.md) nie ma żadnej informacji o osiągalności. Oczekiwana poprawka: dopisać tę informację dla 48 pozycji tabeli (albo jawnie uzasadnić brak), np. kolumną w §7 lub osobną tabelą w 14-operator-r2.md.

3. 14-operator-r2.md:185 — wiersz `hctp-yield-detail` (NOWY) ma w kolumnie PL „—”. Brak wartości, a N3 wymaga PL→EN dla nowych kluczy. Oczekiwana poprawka: wpisać `({ $icon } { $label }: { $base }{ $mods } · przy 👤)` (locales/pl/ui-cards.ftl:26).

4. Pisownia EN w zmienionych kluczach: locales/en/ui-panels2.ftl:34 (bmhd-zakres-0-max-ulepszenia) i :52 (bmhd-p-praca-ulepszenia-reczny) mają „Labor split”. N3 wymaga pisowni brytyjskiej i zgodności z resztą locales/en w zmienionych kluczach; przeważająca forma w locales/en to „Labour” (np. „Labour progress” w ui-empire.ftl). Oczekiwana poprawka: „Labour split” w obu kluczach (EN, bez zmiany PL).

UWAGI (bez wymogu poprawki w tej rundzie):
a. Samodzielne narzędzia dom-harness verify-k06b-copies.mjs, verify-k07a-copies.mjs i verify-k07b-copies.mjs nie są w bramkach dispatchu i w moim uruchomieniu kończą się rc 1 (LINE_SUB „występuje w pinie 0 razy”, ORPHAN, niezgodności bloków) zarówno przy pinie edb8fb56, jak i 07d2fbd72, a także na wip bazowym 5989725d4. Błąd nie pochodzi więc z r2. r2 zmienił dane tych narzędzi (k06b: 4 wpisy LINE_SUBS; k07a-subs: 2; k07b: regułę K07B-Z5), a raport tego stanu nie opisuje. Pokrycie K-bloków daje verify-repin-ui2-copies (w check, niezgodnych=0). Wpis do rozważenia przy porządkach.
b. tools/i18n-ticket-number.test.mjs: asercja zmieniona z dopasowania całej wartości na dopasowanie fragmentu (uzasadnione w komentarzu, Evaluator r1 pkt 6). Akceptowalne.
c. tools/dom-harness/k4-dom-expand.mjs: formy z &quot; dodane tylko dla zadeklarowanych par (2 z 98); komentarz uzasadnia. Akceptowalne.
d. Odstępstwo od N3 dla PW_EXCHANGE_TOOLTIP i RELATION_DEAL_TOOLTIP (stałe zostają z polskim tekstem): potwierdzone, że nie są rysowane (src/ui/diplomacyAcceptanceBalance.ts używa tx('dabe-exchange-tooltip') i tx('dabe-relation-tooltip')); stałe są używane tylko przez tools/dom-harness/run.mjs:372-373 jako kotwica porównania. Komentarze NOT DRAWN są po angielsku. Zgodne z dopiskiem pkt 4.
e. Wartość EN „„We give” vs „They give”” w dabe-exchange-tooltip używa polskich cudzysłowów (klucz pochodzi z wip, poza zakresem r2).

BLOKADY: brak, poza odnotowaniem w uwadze a.

RUNDY: 2/5 (ocena rundy 2; ustalenia 1-4 wymagają Obrony r2, bez zmiany ID).

NASTĘPNY KROK: Obrona r2 dla ustaleń 1-4 (defenseNeeded=true), następnie Final Control. Bez integracji i pushu na tym etapie.

DEPLOY/PUSH: NIE WYKONANO
