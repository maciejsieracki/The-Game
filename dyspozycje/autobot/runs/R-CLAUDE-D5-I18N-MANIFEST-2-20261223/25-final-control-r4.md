# 25-final-control-r4 — R-CLAUDE-D5-I18N-MANIFEST-2-20261223, runda 4/5

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-MANIFEST-2-20261223
GOAL: każda pinowana kopia z tekstami przeniesionymi do Fluent ma bramkę bajtową względem weba, a linie wyłączone z tej bramki są policzone, uzasadnione i nie mogą rosnąć po cichu.
ZMIANY/COMMIT: FC nic nie zmienia i nie commituje. Ocena stanu f5c8b715ee0d09d63e91c74ab8ab681c44d7ed92 (claude-wip/d5-i18n-manifest-2); merge-base z 5e86f9b = 5e86f9b.
Zakres (git diff 5e86f9b..f5c8b715e, bez runs/): src-tauri/frontend-v2/package.json (tylko skrypt check), src/ui/newGameFlow.ts (znacznik nakładki i rozdzielony import), tools/i18n-overlay.mjs, tools/i18n-visible-text.allow.json, tools/repin-r4-exclusions.json, tools/repin-ui3-manifest.json, tools/verify-repin-r4-exclusions.mjs (+ .test.mjs), tools/verify-repin-ui3-copies.mjs (+ .test.mjs). Poza allowlistą: nic. gra/: bez zmian. locales/: bez zmian. tools/dom-harness, tools/i18n-panels*: bez zmian. git diff --check: rc 0.
Uwaga o newGameFlow.ts: bajty surowe 5e86f9b vs f5c8b715e różnią się tylko importem (3 linie w diffie). DECYZJA-2 (zmiana sha na postać po odwróceniu) spełnia warunek z dispatchu.
Worktree FC: /tmp/claude-0/s/978716030049/scratchpad/fc-I18N-MANIFEST-2-20261223-r4 (świeży, detached); usunięty po ocenie. Cargo nie uruchamiany. Aplikacja Tauri nie uruchamiana.

## TESTY (przed = 5e86f9b, po = f5c8b715e; npm ci w worktree FC, bez zmian plików)

| bramka | przed (5e86f9b) | po (f5c8b715e) |
|---|---|---|
| npm run typecheck | rc 0 | rc 0 |
| npm run check | rc 0; ui3 bez sekcji overlayDomPorts | rc 0; verify-pin-copies niezgodnych=0; verify-repin-ui2 niezgodnych=0; verify-repin-ui3 niezgodnych=0 (overlayDomPorts plików=14, wyłączeń=287; portDomUI3B plików=5, delta sprawdzone=5); verify-repin-r4-exclusions plików=12, wyłączeń=946, niezgodnych=0 |
| npm run test:i18n | rc 0, 7/7 | rc 0, 7/7 |
| npm run harness:i18n | rc 0, WYNIK: PASS | rc 0, WYNIK: PASS |
| npm run harness:newgame | rc 0; oczekiwane=124, known_bug=6, nieoczekiwane=0; różnic=99; pageerror=0 | rc 0; te same liczby (oczekiwane=124, nieoczekiwane=0, różnic=99, pageerror=0) |
| node --test $(find src tools -name '*.test.mjs') | 33 plików, 218 testów, pass 218, fail 0 | 35 plików, 248 testów, pass 248, fail 0 (+30 = 17 r4 + 13 ui3); 0 SKIP |
| node --test tools/verify-repin-r4-exclusions.test.mjs | — | 17/17 pass |
| node --test tools/verify-repin-ui3-copies.test.mjs | — | 13/13 pass |

Uwaga: w trakcie node --test proxy agenta zgłosiło 20 odrzuconych połączeń do www.google.com:443 (HTTP 403). Testy przeszły; nie badano, który test to wywołuje.

Mutacje ręczne (plik przywrócony z kopii, cmp OK, git status czysty):
- locales/pl/ui-panels2.ftl linia 4 z dopisanym „!”: verify-repin-r4-exclusions.mjs rc 1 i verify-repin-ui3-copies.mjs rc 1; komunikat „SHA src/ui/buildModeHud.ts: nakładka i18n nie odwraca się (… constant AUTO_BUILD_DISABLED_HINT …)”; w ui3 „SHA portDomUI3C src/ui/buildModeHud.ts …”; kolejne sekcje wykonane.
- locales/pl/ui-diplomacy.ftl, usunięta linia dusn-zamknij: verify-pin-copies.mjs rc 1 z NIEOBSŁUGIWANYM wyjątkiem (i18n-overlay.mjs:72), bez nazwy pliku. Patrz ustalenie 2.
- locales/pl/ui-diplomacy.ftl, dopisane „!” do dusn-zamknij: verify-pin-copies.mjs rc 1, „RÓŻNY src/ui/diploUiSkin.ts”.

## KRYTERIA KOŃCA (K1 — pomiar ponowny na f5c8b715e)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 rozpoznanie: tabela plików z t() w src/ | src/**/*.ts(x) bez *.test.* i bez src/i18n/core.ts (definicja): 139 plików z wywołaniem; z tego 108 z `t(`, 31 z tx/i18nT/tryT (suma 139). Wywołań (t\|tryT\|tx)( = 4267 (node, lookbehind). 131 plików importuje z i18n. Pokrycie: pin-manifest 28, repin-ui2 (w tym r4) 43, repin-ui3 32, żadnym 36. Skrypt i wynik: /tmp/claude-0/s/978716030049/scratchpad/fc-r4-measure/k1b.mjs, k1b.out (139 wierszy) | spełnione (liczby odtworzone; szczegół w ustaleniu 7) |
| K2 drugi manifest tylko tam, gdzie nakładka nie wystarcza | DISJ w verify-repin-ui3-copies przechodzi: 14 plików overlayDomPorts nie ma innego pinu. 12 plików r4 ma już pin w ui2/ui3; ich licznik wyłączeń dodano ledgerem (DECYZJA-4) | spełnione z zastrzeżeniem (ustalenie 3: zduplikowana logika) |
| K3 newGameFlow.ts: onlyPort zmniejszone przez nakładkę; liczby przed i po | port−web (multizbiór, web 9b019a7d8): przed 848 (5e86f9b, surowy port), po 620 (pinnedBytes). Licznik delta (port − portBase dde5e90, minus zmiana weba 86d510c→9b019a7d8 = 7 linii): przed 697, po 467 (474 − 7). Skrypt: fc-r4-measure/k3.mjs | liczby podane i zgodne z pomiarem; kryterium „pozostałe linie mają powód” NIESPEŁNIONE dla 153 linii port−web nieobjętych licznikiem (ustalenie 1) |
| K4 licznik wyłączeń jawny; wzrost czerwieni z nazwą pliku i liczbami; test node --test; ≥3 mutacje | onlyPortCount = len(onlyPort) dla wszystkich 31 wpisów (14 overlayDomPorts, 12 r4, 5 portDomUI3B). Testy: r4 17/17, ui3 13/13. Mutacje w testach: linia bez wpisu, zmieniony .ftl (M2/M12), obcy kod za znacznikiem (M3); potwierdzono ręcznie (.ftl → rc 1, nazwa pliku) | spełnione dla 26 plików z licznikiem port−web; NIESPEŁNIONE dla 5 plików portDomUI3B, gdzie licznik jest delta (ustalenie 1) |
| K5 bez zmian zachowania; gates zielone; liczby przed i po | patrz tabela TESTY. src/ zmieniony tylko w newGameFlow.ts (znacznik i rozdzielony import, bez zmiany kodu wykonywalnego); locales/ bez zmian | spełnione |
| K6 web tylko przez git show; gra/ nietknięte | git diff --name-only 5e86f9b..f5c8b715e | grep gra/ → brak; webSource/gitBlob wyłącznie przez execFileSync('git', ['show', …]) | spełnione |
| K7 (DECYZJA-1) 29 literałów newGameFlow: klasyfikacja a/b/c z miejscem użycia; lista dla poz. 12 | wpisy w i18n-visible-text.allow.json pod src/ui/newGameFlow.ts: 29 (zmierzone). Miejsca użycia: 23 literały w źródle (np. linie 106–108, 182, 195–200, 697–699, 1704, 1896, 2239–2242 i dalej), 6 literałów GEN_STATUS zapisanych jako \u{…}/\u… w liniach 2334–2340 | NIE DA SIĘ ZMIERZYĆ w tym FC: klasyfikacja i lista są w raporcie, a FC nie czyta katalogu raportów (dispatch). Wymienione osobno. |

Kryteria/punkty poza pomiarem FC: K2 i K3 uzasadnienie „pomiarem” w raporcie 22-operator-r4 (nie czytane); dopiski DECYZJA-5 i DECYZJA-6 nie są podstawą do FAIL.

## ZARZUTY (rozstrzygnięcie per numer)

1. NAPRAW — zweryfikowane. tools/i18n-overlay.mjs:102–113: pinnedBytes(buf, localesDir) z cache per katalog. verify-repin-r4-exclusions.test.mjs: test kontrolny (kopia locales/pl bez zmian = 0 błędów) i M12 (dopisane „!” w kopii ui-panels2.ftl) dają „SHA src/ui/buildModeHud.ts: nakładka i18n nie odwraca się”. Test 17/17. Ręczna mutacja .ftl: rc 1 z nazwą pliku, plik przywrócony.

2. NAPRAW — zweryfikowane w verify-repin-ui3-copies.mjs: helper pinnedOrFail (linia 48), 8 wywołań zamienionych, jedyne pinnedBytes(readFileSync) w helperze. Mutacja .ftl: nazwany fail „SHA portDomUI3C src/ui/buildModeHud.ts: nakładka i18n nie odwraca się (…)”, kolejne sekcje wykonane, bez niezłapanego wyjątku. Ten sam defekt poza ui3 (verify-pin-copies.mjs:26; verify-repin-ui2-copies.mjs:40, 68, 224): ustalenie 2.

3. NAPRAW (dokumentacja: liczby zgodne z pomiarem) — port−web 848 → 620; delta 697 → 467; 474 = 467 + 7 (zmiana weba). Odpowiedź sama wskazuje, że 467 to delta. Pomiar pokazuje, że delta nie obejmuje 153 linii port−web, które różnią się od weba i nie są w żadnym wpisie. Ten fakt zostaje otwarty: ustalenie 1.

4. NAPRAW (korekta premisy zaakceptowana) — 139 to liczba plików, nie wywołań; wywołań 4267 zgodnie z odpowiedzią; 131 importerów zgodnie. Podział 109/30 jest o jeden plik inny od zmierzonego 108/31 (suma bez zmian): ustalenie 7.

ODDAL: brak.
DO DECYZJI CZŁOWIEKA: wybór wariantu w ustaleniu 1 (uzupełnić licznik albo zapisać semantykę delta jako DECYZJĘ). Mechanicznie to nie jest zmiana progu, ale zmienia definicję kryterium K3/K4.

## USTALENIA

1. [ważne; wymaga poprawki przed kolejną bramką; defenseNeeded=true]
Pliki: src-tauri/frontend-v2/tools/repin-ui3-manifest.json (sekcja portDomUI3B, 5 wpisów) i src-tauri/frontend-v2/tools/verify-repin-ui3-copies.mjs (blok DELTA, linie ok. 330–385).
Defekt: onlyPort w portDomUI3B to różnica względem portBase (dde5e90), nie port−web. Rozbieżności portu od weba odziedziczone z bazy nie są w licznikach ani w klasach. Pomiar (suma |d| multizbioru):
- src/ui/newGameFlow.ts: port−web 620, onlyPortCount 467, poza licznikiem 153 (dokładnie: 620 − 467). Tożsamość: port−web = onlyPort + (portBase − web86).
- src/ui/siegeMapPanel.ts: 70, 5, poza 65.
- src/ui/unitRecruitCard.ts: 42, 0, poza 42.
- src/ui/empireDetailTypes.ts: 72, 0, poza 72.
- src/ui/armyStackHud.ts: 5, 0, poza 5.
Razem ok. 337 linii. Skrypt: /tmp/claude-0/s/978716030049/scratchpad/fc-r4-measure/pd.mjs i k3b.mjs.
Dlaczego to wada: GOAL mówi „linie wyłączone z tej bramki są policzone, uzasadnione”. K3 mówi „pozostałe linie mają powód”, K4 mówi „liczba wyłączonych linii na plik zapisana jawnie”. Sha przypina bajty, więc wzrost po cichu nie przechodzi. Linie różniące się od weba nie są jednak policzone ani uzasadnione.
Poprawka (wariant a, mechaniczny, domyślny): dla każdego z 5 plików dopisać linie odziedziczone (port−web minus onlyPort, multizbiór) jako osobną klasę z uzasadnieniem (≥ 40 znaków, bez „pozostałość”) i liczbą; zsumować klasy; zaktualizować onlyPortCount (albo dodać osobne pole, z sumą zgodną z pomiarem); w bramce DELTA sprawdzić port−web = onlyPort ⊎ odziedziczone; dodać test mutacyjny (linia odziedziczona usunięta lub dopisana → czerwień z nazwą pliku i liczbami). Raport 22 przepisać liczbami port−web.
Wariant b (decyzja właściciela): uznać semantykę delta za definicję wyłączeń i zapisać ją jako DECYZJĘ działu z liczbami 153/65/42/72/5; wtedy K3/K4/GOAL muszą mówić o różnicy względem portBase, nie względem weba.
Bez wyboru wariantu nie zamykać K3/K4.

2. [pre-existing; nit, nie blokuje integracji, ale narusza wymóg nazwy pliku w K4]
Pliki: tools/verify-pin-copies.mjs:26; tools/verify-repin-ui2-copies.mjs:40, 68, 224. Wywołania pinnedBytes bez try/catch. Reprodukcja: usunięta linia dusn-zamknij w locales/pl/ui-diplomacy.ftl → verify-pin-copies.mjs kończy się niezłapanym wyjątkiem (i18n-overlay.mjs:72), bez nazwy pliku. Poprawka: jak w zarzucie 2 (helper z try/catch i nazwanym fail).

3. [nit; utrzymanie] tools/verify-repin-r4-exclusions.mjs (portMinusWeb) i tools/verify-repin-ui3-copies.mjs (portMinusWeb / multisetOf) mają tę samą logikę. Ryzyko rozjazdu. Poprawka: wspólny moduł, który oba importują. Dotyczy też K2 (drugi mechanizm dla 12 plików).

4. [nit] tools/verify-repin-ui3-copies.test.mjs, skipReason(): gdy brak node_modules albo obiektu pina, cały test (M1–M12) jest pomijany. Test r4 tego nie robi. W płytkim klonie bramka nie jest wtedy sprawdzana przez test. Poprawka: czerwień zamiast SKIP w CI, albo jawny warunek w pipeline.

5. [pre-existing; nit] tools/i18n-visible-text.test.mjs:135: zmienna I18N_VISIBLE_WRITE przepisuje i18n-visible-text.allow.json z bieżącego stanu. Pozwala cicho dopisać wyjątki poza diffem. Plik nie był zmieniany w tym temacie. Warto ją blokować w CI.

6. [nit; dokumentacja] Uzasadnienia klas w repin-ui3-manifest.json, portDomUI3B, newGameFlow.ts (m.in. DOM-adapt-konstrukcja, KOMENTARZE, IMP, KLUCZE-ng-klucze, TR-dyn-tlumaczenie, STRUKT-nawiasy-puste, WRAP-lamanie-literalow, DTO-typ-kontrakt, DTO-dane-odczyt, IMP) mają treść „REGUŁA KLASYFIKATORA (bez zmiany względem r1) … Liczby w tabeli K3 obrony”. Odsyłają do raportu obrony, nie do manifestu. Manifest ma być samodzielny: treść reguły przenieść do uzasadnienia.

7. [nit; odpowiedź 4] Podział 139 plików: zmierzone 108 z `t(` i 31 z tx/i18nT/tryT (suma 139, bez src/i18n/core.ts). Odpowiedź podaje 109 i 30. Poprawić w raporcie 22.

8. [informacja, nie zarzut tematu] 36 plików z t() nie ma żadnego pinu (lista: fc-r4-measure/k1b.out), m.in. src/ui/cityPanel/k02-*, k03-*, k04-*. Pokrywa je tylko harness --pin-dir, poza npm run check. To dług dla zadania D5-33 I18N-PIN-RESZTA.

9. [informacja, K7] Klasyfikacja a/b/c i lista dla poz. 12 nie zostały zweryfikowane przez FC (raport poza zakresem). Liczby miejsc użycia: 29 wpisów w allow.json, wszystkie obecne w źródle newGameFlow.ts (23 jako literały, 6 jako \u-escape w GEN_STATUS, linie 2334–2340).

10. [informacja] Zmiana importu w newGameFlow.ts (linie 53–54: `import { t } from '../i18n'; // i18n-overlay` + `import { tryT } from '../i18n';`) jest neutralna dla zachowania. Forma jest wymagana przez T_IMPORT. Akceptowalna jako „znacznik nakładki”.

## NASTĘPNY KROK

Runda 5/5 (ostatnia). Operator, ten sam ID: wybrać wariant w ustaleniu 1 (a domyślnie; b wymaga DECYZJI właściciela), dopisać liczby port−web do manifestu i raportu, zamknąć nity 3–4 i 6–7, a w miarę możliwości 2. Następnie Evaluator i Final Control r5. Po kolejnym FAIL: LIMIT-5-EXCEEDED z decyzją właściciela.

RUNDY: 4/5 (FAIL; następna runda 5/5)
DEPLOY/PUSH: NIE WYKONANO

## SPRZĄTANIE

Worktree FC (fc-I18N-MANIFEST-2-20261223-r4) i worktree bazowy (fc-r4-base-5e86f9b, tylko do pomiaru przed) usunięte. Nic nie zostało zacommitowane ani wypchnięte. Skrypty pomiarowe w /tmp/claude-0/s/978716030049/scratchpad/fc-r4-measure/ (k1b.mjs, k3.mjs, k3b.mjs, pd.mjs) wskazują ścieżkę usuniętego worktree FC; do ponownego uruchomienia najpierw `git worktree add --detach <ścieżka> f5c8b715ee0d09d63e91c74ab8ab681c44d7ed92` i `npm ci` w src-tauri/frontend-v2.
