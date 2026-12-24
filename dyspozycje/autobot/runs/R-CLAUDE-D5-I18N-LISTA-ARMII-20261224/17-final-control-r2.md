> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LISTA-ARMII-20261224
GOAL: W wersji angielskiej gracz widzi angielskie nazwy jednostek tam, gdzie gra dziś je pokazuje; wersja polska się nie zmienia.
ZMIANY/COMMIT: badany stan ae6a21e2964c5bb1fb4e5faac42509e7ff601b49 (claude-wip/d5-lista-armii). Merge-base z bazą ccc7fe6bc = ccc7fe6bc. Zakres: 27 plików, poza runs/ wszystkie w allowliście (locales/en/data.ftl; ui/engineTextKeys, armyListHud, hexInfoPanel, cityAttackChoice; controller/cameraFocusPanels, hexInfoPresenter; main.ts; testy obok; tools/**). Brak zmian w gra/, Rust, workflow. git diff --check rc=0. FC nie zmienił kodu w branchu (mutacje cofnięte przez kopię pliku; git status czysty), nie commitował, nie pushował. Worktree FC usunięty.
TESTY (pomiary na ae6a21e29, worktree świeży, npm ci w src-tauri/frontend-v2):
- node tools/i18n-dto-text-fields.mjs: rc=0, "of which out of inventory: 22"; node --test i18n-dto-text-fields.test.mjs: pass 4 fail 0.
- node --test (73 pliki *.test.mjs w src i tools): tests 627, pass 626, fail 0, skipped 1, rc=0.
- npm run check: rc=0 (verify-repin-ui3-copies wyłączeń=295 niezgodnych=0; verify-repin-r4-exclusions niezgodnych=0; verify-port-completeness bez_wpisu=0).
- npm run test:i18n rc=0; npm run typecheck rc=0; npm run typecheck:harness rc=0.
- harness:i18n: WYNIK PASS, rc=0. harness:newgame: rc=0, nieoczekiwane=0. harness:mapa-duza: rc=0, clickMismatches=0.
- harness:repin-ui3d (web git archive 9b019a7d8): rc=0, różnic=0. harness:repin-ui3c (web = overlay 86d510c66 + UI-3 z 9b019a7d8): rc=0, różnic=0. harness:repin-ui2c (web = pin 9b019a7d8, jak w nagłówku harnessu): rc=0, różnic=0.
- tools/i18n/check-new-code-en.mjs --base ccc7fe6bc: rc=0 (tryb domyślny warn); --mode warn rc=0; --mode error rc=1, 27 trafień.
- Mutacja A5 (usunięcie klucza data-unit-wojownik z en/data.ftl): unit-type-names.test.mjs fail 2, rc=1; plik przywrócony.
- Mutacja A6 (okno ataku: unitTypeDisplay zastąpione surowym typeId): unit-names.test.mjs fail 1, rc=1; plik przywrócony. Bez mutacji unit-names.test.mjs pass 4/4.
BLOKADY:
- harness:repin-ui2c na origin/main (0168941e3) nie buduje się: build.mjs nie ma loadera dla .webp, a origin/main ma 25 plików .webp; plik gra/src/audio/utwory/zelazo nie istnieje w żadnym drzewie git. Problem poza tematem (build.mjs nie zmieniany w tym temacie). Pomiar wykonany na pinie 9b019a7d8, zgodnie z nagłówkiem harnessu.
- Nie wykonano osobnego przebiegu bazy ccc7fe6bc dla bramek repin: "bez różnic względem bazy" zmierzono jako różnic=0 względem każdego pinu harnessu.
- Korekty tekstu raportów (14-operator-r2, 16-obrona-r2) nie zostały sprawdzone: katalog raportów poza zakresem FC. Ocena dotyczy wyłącznie faktów kodu.
- A4 (jakość tłumaczeń historycznych i tabela PL→EN) i A9 (CI po pushu) nie są mierzalne w FC.
RUNDY: 2/5 (ostatni werdykt: runda 1 FAIL/zarzuty; decyzja wymagana w pkt 3-6 poniżej)

KRYTERIA KOŃCA (K1), pomiar na ae6a21e29:
| kryterium | pomiar | wynik |
| A1 helper w engineTextKeys.ts (wzór civNameDisplay), klucze data-unit-* dla każdej wartości, nieznana wartość = tekst silnika | units.json: 75 typeId; en/data.ftl: 75 kluczy data-unit-*; brakujących 0, nadmiarowych 0, duplikatów typeId 0, kolizji slugów 0; helper unitTypeKey/unitTypeDisplay w engineTextKeys.ts; fallback dataText; test K4 pass | spełnione |
| A2 użyte we wszystkich miejscach: lista armii, panel pola, okno ataku, ×N, lista typów w stosie, sortowanie wg nazwy w języku | armyEntries (cameraFocusPanels.ts:123-156): name, ×N, metaLine przez typeName, sort localeCompare(getLanguage()); unit-names.test.mjs 4/4 (Archer ×2, meta "Archer, Warrior"); grep typeId w src: poza wpiętymi miejscami tylko siegeMapPanel.ts:272, postBattleSummary.ts:189/252, armyStackLabel.ts, unitReplacePicker.ts; import closure z main.ts (91 plików) nie zawiera tych czterech plików | spełnione dla osiągalnego kodu; ⓘ w grze nieosiągalny (zarzut 3) |
| A3 PL znak w znak; typeId dla silnika i kluczy ikon nadal typeId | unit-names.test.mjs "PL: ..." i "A3: ..." pass; brak zmian w locales/pl; kod wysyłający typeId nietknięty | spełnione |
| A4 tłumaczenia: brytyjska pisownia, jedna nazwa na typ, zgodność z data-civ-unit-*/uic-* | unit-type-names.test.mjs: "A4: EN names are distinct" i "agree with existing EN names" pass; duplikatów EN 0; pełna jakość historyczna i tabela PL→EN do oceny działu | częściowo: część automatyczna spełniona, jakość niemierzalna |
| A5 test zupełności: nowy typ w units.json bez klucza czerwieni | unit-type-names.test.mjs:24 pass; mutacja usunięcia klucza: fail 2, rc=1 | spełnione |
| A6 testy EN/PL/nieznany typ dla listy, panelu, okna; przełączenie języka odświeża napisy; mutacja czerwieni | unit-names.test.mjs 4/4; mutacja okna ataku: fail 1, rc=1. Odświeżenie w produkcji: okno ataku nie ma registerRedraw (zarzut 5), test odświeża scenę ręcznie | spełnione dla sceny testowej; częściowo dla ścieżki produkcyjnej okna ataku |
| A7 F3: opis liczby wpisów | JSON _opis "22", wpisy 22, mjs:41-44 "Seven fields ... 22 entries", brak "21 entries"/"six more" w tools/ | spełnione |
| A7 F4: martwe startNotice/startBlockedReason | startNotice ustawiany w main.ts:585; startBlockedReason bez producenta w src (jedyne ustawienie tools/dom-harness/run-newgame-rust-path.mjs:214); udokumentowane jako harness-only w JSON | spełnione jako udokumentowany wyjątek (zarzut 4) |
| A7 F5: nazwa testu "language switch" | rivalsPanel.test.mjs:100 przemianowany na opis faktycznego zachowania; unit-names.test.mjs:116 wykonuje realne EN→PL→EN przez setLanguage | spełnione |
| A8 node --test | 627 testów, 626 pass, 0 fail, 1 skipped, rc=0 | spełnione |
| A8 npm run check | rc=0 | spełnione |
| A8 test:i18n | rc=0 | spełnione |
| A8 typecheck, typecheck:harness | rc=0, rc=0 | spełnione |
| A8 harness:i18n | WYNIK PASS, rc=0 | spełnione |
| A8 harness:newgame | rc=0, nieoczekiwane=0 | spełnione |
| A8 harness:mapa-duza | rc=0, clickMismatches=0 | spełnione |
| A8 repin-ui2c/ui3c/ui3d bez różnic | ui3d różnic=0 rc=0; ui3c różnic=0 rc=0; ui2c różnic=0 rc=0 na pinie 9b019a7d8; ui2c na origin/main nie buduje się (pre-existing) | spełnione (z zastrzeżeniem) |
| A8 tools/i18n/check-new-code-en.mjs --base BAZA | tryb domyślny rc=0; error rc=1 27 trafień | spełnione w trybie domyślnym (zarzut 6) |
| A8 git diff --check | rc=0 | spełnione |
| A9 przebieg CI po pushu | nie mierzone w FC (poza zakresem; push nie wykonany) | niemierzalne |

ZARZUTY (rozstrzygnięcie per numer):
1. NAPRAW. Potwierdzone i naprawione: tools/i18n-dto-text-fields.spoza-inwentarza.json `_opis` = 22, wpisy = 22 (siedem pól tematu: ArmyListEntry.name/metaLine/unitTypeName, FrameUnit.typeId, OwnerLabel.label, NewGameFlowConfig.startNotice/startBlockedReason); tools/i18n-dto-text-fields.mjs:41-44 podaje siedem pól i 22 wpisy; narzędzie wypisuje "of which out of inventory: 22"; test 4/4.
2. NAPRAW (część kodowa). Potwierdzone: tools/i18n/check-new-code-en.mjs:708 `mode: env.LANG_LINT_MODE || 'warn'`; domyślne wywołanie rc=0, rc=1 tylko z --mode error, 27 trafień. Zgodność opisu w 14-operator-r2.md nie została sprawdzona (katalog raportów poza zakresem FC). Orkiestrator potwierdza korektę.
3. DO DECYZJI CZŁOWIEKA. Potwierdzone: src/controller/cameraFocusPanels.ts:374-378 nie przekazuje onOpenUnitCard; src/ui/armyListHud.ts:197 i :227 renderują ⓘ tylko z tym callbackiem; jedyni dostawcy to sceny harnessu (tools/dom-harness/unit-names-entry.ts:44, run-level1a.mjs:705). W grze przycisk ⓘ nie występuje, więc poprawka aria-label (armyListHud.ts:232) działa tylko w harnessie. Wpięcie karty jednostki to decyzja produktowa. Opis ⓘ jako działającego w grze w raportach wymaga korekty (orkiestrator potwierdza).
4. DO DECYZJI CZŁOWIEKA. Potwierdzone: startBlockedReason (src/ui/newGameFlow.ts:557, :2469-2479) nie ma producenta w src; jedyne ustawienie to tools/dom-harness/run-newgame-rust-path.mjs:214; startNotice jest żywy (src/main.ts:585). Dokumentacja harness-only w JSON jest zgodna z faktami, więc wyjątek jest udokumentowany. Usunięcie lub wpięcie wymaga zmiany newGameFlow.ts (poza allowlistą) i decyzji produktowej: osobny temat.
5. DO DECYZJI CZŁOWIEKA. Potwierdzone: brak registerRedraw w src/ui/cityAttackChoice.ts i src/controller/cityAttack.ts (wywołanie :173); refreshTranslatedViews (src/main.ts:201-209) nie obejmuje okna. Okno budowane jest przy każdym otwarciu, więc po ponownym otwarciu napisy są poprawne. Nieweryfikowane: czy zmiana języka w panelu ustawień (main.ts:390) jest osiągalna przy otwartym oknie ataku. Ocena: notatka; rekomendowany osobny temat (registerRedraw w controller/cityAttack.ts, poza allowlistą).
6. DO DECYZJI CZŁOWIEKA. Potwierdzone: tryb error rc=1, 27 trafień, w tym literały PL w nowych testach (unit-names.test.mjs:88,96; unit-type-names.test.mjs:39-76; verify-repin-ui3-copies.test.mjs:103,180) i hexInfoPanel.test.mjs:65,69. Korekta tezy odpowiedzi: dwa trafienia w hexInfoPanel.test.mjs nie są sprzed tematu w sensie linii. Literały istniały w bazie (ccc7fe6bc:61 i :65), ale linie zostały zmienione przez temat (dopisanie tryT), więc są w diffie tematu. Wyjątek dla literałów danych albo pozostawienie warn w CI: decyzja działu.
7. ODDAL (notatka). Potwierdzone: armyListHud.ts onlyPortCount 20→24 (= długość onlyPort 24); cityAttackChoice.ts 2→6 (= 6); suma wyłączeń overlay 287→295 (+8); verify-repin-ui3-copies.mjs: wyłączeń=295 niezgodnych=0; test:103 pin 287 zastąpiony \d+, M5 (:170-180) czyta n z manifestu; test 25/25 pass. Osłabienie bramki port−web jest realne (+8 wyłączeń), ale bramka niezgodnych=0 i M5 pozostają aktywne, a uzasadnienie zgadza się z diffem (nowe linie portu: unitTypeName, aria-label, metaLine). Nie blokuje integracji.

NASTĘPNY KROK: orkiestrator (1) potwierdza korekty tekstów raportów (zarzuty 2, 3, 6); (2) podejmuje decyzje: tryb CI i wyjątek literałów (6), wpięcie ⓘ (3), martwy producent startBlockedReason (4), osobny temat registerRedraw okna ataku (5); (3) dział wykonuje A4 (tabela PL→EN) i A9 (CI po pushu). Po decyzjach integracja przez orkiestratora; READY_FOR_DEPLOY wystawia orkiestrator po Final Control i integracji.
DEPLOY/PUSH: NIE WYKONANO
