STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: Gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi, a siedem zmian działu ma niezależną ocenę.
ZMIANY/COMMIT: ocenia commit 6cee989bbcccff52b53060f7cc4f1ad22eb19e16 (gałąź claude-wip/d5-resztki-46, baza 099b82819). Evaluator nic nie zmienia ani nie commituje. Zakres diffu względem bazy: 22 pliki kodu/danych + katalog runu, wszystkie w allowliście dispatchu (locales/{pl,en}/{ui-cards,ui-diplomacy,ui-notices,ui-panels2,ui-shared,newgame}.ftl; src/ui/{cityAttackChoice,empireOverlayHud}.ts; src/ui/cityPanel/k05b-jednostki.ts; tools/: pin-manifest.json, repin-ui3-manifest.json, i18n-web-divergence.json, i18n-nazwy-z-kodu.exceptions.json, verify-repin-ui3-copies.test.mjs, i18n-plural.test.mjs, i18n-plural-call.test.mjs, i18n-ticket-number.test.mjs, dom-harness/plural-variants.test.mjs, dom-harness/i18n-resztki-46.test.mjs (nowy); katalog runu). gra/: 0 zmian. git diff --check: czysty. Jedyna poprawka do wykonania: wpis ng-sum-easy w tools/i18n-web-divergence.json:1526 (patrz ustalenie 1).
TESTY (Evaluator, świeży worktree eval-N-RESZTKI-PO-46-20261225-r2 na 6cee989bb, npm ci w src-tauri/frontend-v2):
- node --test tools/dom-harness/i18n-resztki-46.test.mjs: 16/16 pass.
- Mutacje (przywrócenie pliku z bazy, potem cmp: przywrócone bajtowo):
  - M1 ui-cards.ftl z bazy (T1 „Era Bronze”): 2 fail.
  - M2a empireOverlayHud.ts z bazy (T2): 1 fail.
  - M2b k05b-jednostki.ts z bazy (T2 „${n} hex”): 1 fail.
  - M3 cityAttackChoice.ts z bazy (T3): 1 fail.
  - M4 ui-diplomacy.ftl EN z bazy (T5 dae-na-stole): 1 fail.
  Wniosek: R5 spełnione, test czerwieni się po przywróceniu każdego z T1–T3 (i T5).
- Verifiery pinów: verify-pin-copies pin=edb8fb56 plików=423 niezgodnych=0; verify-repin-ui2-copies niezgodnych=0; verify-repin-ui3-copies overlayDomPorts plików=18 web_sprawdzone=18, niezgodnych=0; verify-repin-r4-exclusions plików=33 wyłączeń=2296 niezgodnych=0; verify-port-completeness bez_wpisu=0. Każdy exit 0.
- src/i18n/i18n.test.mjs: 7 pass, 0 fail.
- npm run typecheck (tsc --noEmit): exit 0.
- npm run harness:i18n: WYNIK PASS.
- Testy zmienionych plików (i18n-plural, i18n-plural-call, plural-variants, verify-repin-ui3-copies, i18n-ticket-number): 65 pass, 0 fail.
- Pełny zestaw node z bramki frontend-v2-testy-node (82 pliki *.test.mjs w src i tools): 771 testów, 770 pass, 0 fail, 1 skipped, exit 0.
- KOD-EN (tools/i18n/check-new-code-en.mjs --mode error --base 099b82819 --push): 0 trafień, 5 ostrzeżeń nieblokujących (słowo „jednostk” w nazwach kluczy i w teście).
- Nie uruchomiono (poza zakresem Evaluatora, opisane w raporcie Operatora): cargo i18n-testy (crate civ-i18n osadza tylko locales/*/common.ftl i menu.ftl, więc zmienione klucze nie wchodzą do kompilacji; nie zmieniano tego), Playwright i pozostałe joby CI.
- Mój próg „dwa razy patrzeć”: ręcznie sprawdzono składanie tekstów w kodzie (zob. niżej), a nie tylko wartości kluczy.

WERYFIKACJA KRYTERIÓW DISPATCHU (sam, na kodzie z 6cee989bb):
- T1 (techTreeView.ts:615, :157; ui-cards.ftl): „Era: Bronze” / „Era: Stone” / „Era: Iron” (ttvw-epoka = „Era:”, precedens spr-epoka-2 = „Era:”); standalone „ends Stone Age”, „advances to Bronze Age”. PL bez zmian: „Epoka Brązu” zgodne z gra/src/ui/techTreeView.ts:599 @07d2fbd72. OK.
- T2 (k05b-jednostki.ts:131, :132, :134; empireOverlayHud.ts:98): wszystkie 4 wywołania przez hex-liczba z countNum; brak „${n} hex” i „borderRadius + ' hex'” w kodzie. EN 1 hex / 2 hexes / 5 hexes / 22 hexes; PL 1 heks / 2 heksy / 5 heksów / 22 heksy (Fluent pl: one/few/many/other, liczby całkowite). OK.
- T3 (cityAttackChoice.ts:183): jeden klucz cac-garrison-units-count z selektorem; EN „Garrison: 1 unit / 5 units”; PL „Garnizon: 5 oddz.” zgodnie z web gra/src/ui/cityAttackChoice.ts:180 @07d2fbd72 („Garnizon: ” + N + „ oddz.”). Wyjątek i18n-nazwy-z-kodu usunięty, bo zbędny (grep: brak referencji do cac-garrison-count i cac-garrison-units). OK.
- T4: PL „Łatwy” (zgodne z web, patrz ustalenie 1) i „Nie udało się odświeżyć drzewka. Zamknij i otwórz ponownie.” (web sciencePicker.ts:1452 pokazuje „Nie udalo sie odswiezyc…”, czyli rozbieżność tylko w diakrytykach, wpis w divergence uzasadniony). OK.
- T5 (siedem tekstów, każdy na złożonym wyniku):
  1. tdne-awans-do-epoki → „Advance to era: Bronze” (techDiscoveryNotice.ts:535, 893). ZOSTAJE: OK.
  2. tdne-kamien-milowy-awans-do → „Milestone — advance to era: Bronze” (techDiscoveryNotice.ts:554, 901). ZOSTAJE: OK.
  3. shhd-awans-do-epoki → „Advance to era: Bronze — locked” (scienceHubHud.ts:364). ZOSTAJE: OK.
  4. shhd-technologie-epoki → „Technologies of the era, Stone: all discovered” / „… Stone: missing 3 — A, B, C” (scienceHubHud.ts:371, 375; ui-panels2.ftl:227). ZMIENIONE (przecinek zamiast dwukropka). Podwójny dwukropek usunięty, akceptuję. Uwaga nit niżej.
  5. dae-na-stole-przyjmij-w → „on the table — Accept at the PW panel” (diplomacyAudience.ts:68, statusNote na ekranie audiencji). AKCEPTUJĘ: termin PW jest wyjaśniony w grze (dabe-exchange-tooltip „Exchange points (PW)”, en/ui-diplomacy.ftl:457) i używany w dabe-pw = „PW”; zgodne z sąsiednim dae-ta-umowa-juz-lezy („use Accept at the PW panel”). Oryginał z bazy „use Accept at the PW panel” był poprawny po angielsku; wariant bez „use” jest krótszy i poprawny jako etykieta statusu.
  6. smpl-milicja-przy-szturmie → „Militia if stormed: 3” (siegeMapPanel.ts:280). ZOSTAJE: OK.
  7. bpan-breach-hint → „Storming through the breach ignores the wall bonus.” ZOSTAJE: OK.
- R4 (nazwa epoki w EN): forma etykiety „Era: X” (techTreeView:615, sciencePicker:1101) i forma samodzielna „X Age” (ttvw-kamien, ttvw-braz, ttvw-awans-*, spr-epoka-*). Miejsca dokleiania nazwy zweryfikowane grepem: techTreeView:157, :615; techDiscoveryNotice:102 (EPOCH_LABEL), :535, :554, :893, :901; scienceHubHud:364, :371, :375; sciencePicker:1101. Spójne z listą Operatora. OK.
- Allowlista: zgodna (patrz ZMIANY/COMMIT).

USTALENIA:
1. [wada w zakresie T4, rekord fałszywy] tools/i18n-web-divergence.json:1526 (wpis ng-sum-easy, kind „diakrytyki”, webValue „Latwy”, reason „web (…ui-params.json:88) pokazuje „Latwy” bez ogonka”). To nieprawda: web przy pinie 07d2fbd72 ma „Łatwy” w gra/data/ui-params.json:88 i w gra/src/ui/newGameFlow.ts (indexOf('Łatwy') przy 727–733). Latwy był rozbieżnością portu względem webu z bazy; po poprawce port = web, więc wpis nie opisuje odstępstwa. Oczekiwana poprawka: usunąć wpis z linii 1526 (przecinek w sąsiedniej linii 1525 poprawić po usunięciu; zachować poprawny JSON). Nie zmienia to liczników plural ani testów K4 (rodzaj „diakrytyki” nie jest liczony w testach liczbowych). Po poprawce uruchomić: node --test tools/i18n-ticket-number.test.mjs (K4) i node --test tools/i18n-plural.test.mjs; sprawdzić JSON.parse pliku. Korekta w raporcie Operatora: runda 1 (10-operator-r1.md, T4 i NOTATKA 5) i runda 2 powtarzają błędne „web ma bez diakrytyków”; w 14-operator-r2 nie ma zmiany, ale rekord w JSON pozostaje fałszywy do poprawki.

UWAGI BEZ WPŁYWU NA WERDYKT (nie są ustaleniami do naprawy w tym temacie):
- a) shhd-technologie-epoki „Technologies of the era, Stone: …” — przecinek przed nazwą epoki, a potem dwukropek, czyta się niezręcznie. Zaakceptowane (jedna dwukropka, zgodnie z R3). Ewentualnie w przyszłości: „Technologies of the Stone Age: …” wymaga zmiany kodu w scienceHubHud.ts:371/375.
- b) Poza zakresem tematu (pre-existing, ten sam typ co T2, NIE w allowliście dispatchu): nieodmienione „hex” w src/ui/unitInfoCard.ts:299, src/ui/entityCards/unitAdapter.ts:186, :187, :197, :199, src/ui/empireDetailPanel.ts:4235 („+N hex”). Sugerowany osobny temat (nie blokuje tej rundy).
- c) PL: klucz dae-na-stole-przyjmij-w („Przyjmij w PN”, web diplomacy-audience-actions.ts:101) i dae-ta-umowa-juz-lezy („panelu PW”) w tym samym pliku PL używają różnych skrótów dla tego samego panelu. Zgodne z webem dla pierwszego; rozjazd do decyzji działu słownikowego, nie do tej rundy.
- d) Trailer commitu: dispatch podaje „Co-Authored-By: Claude <noreply@anthropic.com>”, Operator użył atrybucji sesji (Claude Haiku 5.5). Do rozstrzygnięcia przy integracji (Operator to zaznaczył).
- e) Harness:l1a (poza bramką, z pinem edb8fb56) nie był przedmiotem tej oceny.

BLOKADY: brak twardych blokad. Ustalenie 1 jest jedyną poprawką do wykonania przed Final Control.
RUNDY: 2/5.
NASTĘPNY KROK: runda 3 Operatora: usunąć wpis ng-sum-easy z tools/i18n-web-divergence.json (ustalenie 1), zaktualizować JSON i rekord; potem Evaluator rundy 3 na nowym commicie. Ewentualnie decyzja działu w sprawie uwagi c).
DEPLOY/PUSH: NIE WYKONANO.
