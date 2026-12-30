STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: Gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi, a siedem zmian działu ma niezależną ocenę.
ZMIANY/COMMIT: d190dcf1121099d3c903fa93ce4d05714bac2229 (skrót d190dcf11) na gałęzi claude-wip/d5-resztki-46, baza 099b82819; poprzedni commit 71e0e70d0 (teksty, testy, ledgery), commit d190dcf11 (komentarze i nazwy testów po angielsku wymagane przez bramkę KOD-EN; wcześniejszy 2318379c0 poprawiony amendem). Razem 19 plików: locales/{pl,en}/{ui-cards,ui-notices,ui-shared,ui-panels2,ui-diplomacy,newgame}.ftl; src-tauri/frontend-v2/src/ui/cityAttackChoice.ts, src-tauri/frontend-v2/src/ui/cityPanel/k05b-jednostki.ts; src-tauri/frontend-v2/tools/: i18n-web-divergence.json, repin-ui3-manifest.json, i18n-nazwy-z-kodu.exceptions.json, i18n-ticket-number.test.mjs, i18n-plural.test.mjs, i18n-plural-call.test.mjs, dom-harness/plural-variants.test.mjs, dom-harness/i18n-resztki-46.test.mjs (nowy). Nie zmieniano gra/, nie zmieniano empireOverlayHud.ts (patrz BLOKADY).

## 1. Pomiar PRZED i PO (R1)

Tabela: miejsce w kodzie, tekst PRZED i PO, PL i EN, wartości 1, 2, 5, 22 tam, gdzie liczba. Składanie zrobione prawdziwym i18n core na locales bazowych (git archive 099b82819) i na locales z commita. Teksty zostały złożone w tej samej kolejności kluczy, co kod.

| Język | Miejsce (kod) | n | PRZED | PO | Zmiana |
|---|---|---|---|---|---|
| PL | T1 strefa epoki (techTreeView.ts:615) | - | Epoka Brązu / Epoka Kamienia | bez zmian | nie |
| PL | T1 awans (techTreeView.ts:151) | - | awans do Brązu | bez zmian | nie |
| PL | T1 kończy (techTreeView.ts:157) | - | ★ kończy Brąz | bez zmian | nie |
| PL | T2 ruch mapa (k05b-jednostki.ts:131) | 1 | Ruch (mapa): 1 hex | Ruch (mapa): 1 heks | tak |
| PL | T2 ruch mapa | 2 | Ruch (mapa): 2 hex | Ruch (mapa): 2 heksy | tak |
| PL | T2 ruch mapa | 5 | Ruch (mapa): 5 hex | Ruch (mapa): 5 heksów | tak |
| PL | T2 ruch mapa | 22 | Ruch (mapa): 22 hex | Ruch (mapa): 22 heksy | tak |
| PL | T3 garnizon (cityAttackChoice.ts:183) | 1, 2, 5, 22 | Garnizon: N oddz. | Garnizon: N oddz. | nie (wynik bez zmian, klucz przebudowany) |
| PL | T4 poziom trudności (newgame) | - | Latwy | Łatwy | tak |
| PL | T4 odświeżenie drzewka (ui-cards) | - | Nie udalo sie odswiezyc drzewka. Zamknij i otworz ponownie. | Nie udało się odświeżyć drzewka. Zamknij i otwórz ponownie. | tak |
| PL | T5 awans do epoki (techDiscoveryNotice.ts:535) | - | Awans do epoki Brąz | bez zmian | nie |
| PL | T5 kamień milowy (techDiscoveryNotice.ts:554) | - | Kamień milowy — awans do epoki Brąz | bez zmian | nie |
| PL | T5 shhd awans (scienceHubHud.ts:364) | - | Awans do epoki Brąz — zablokowany | bez zmian | nie |
| PL | T5 shhd technologie, brak (scienceHubHud.ts:375) | - | Technologie epoki Kamień: brakuje 3 — A, B, C | bez zmian | nie |
| PL | T5 shhd technologie, komplet (scienceHubHud.ts:371) | - | Technologie epoki Kamień: wszystkie odkryte | bez zmian | nie |
| PL | T5 dae na stole (diplomacyAudience.ts:68) | - | na stole — Przyjmij w PN | bez zmian | nie |
| PL | T5 milicja (siegeMapPanel.ts:280) | - | Milicja przy szturmie: <b>3</b> | bez zmian | nie |
| PL | T5 wyłom (siegeHud1E.ts:158) | - | Szturm przez wyłom omija bonus muru. | bez zmian | nie |
| EN | T1 strefa epoki (techTreeView.ts:615) | - | Era Bronze / Era Stone | Era: Bronze / Era: Stone | tak |
| EN | T1 awans (techTreeView.ts:151) | - | advances to Bronze | advances to Bronze Age | tak |
| EN | T1 kończy (techTreeView.ts:157) | - | ★ ends Bronze | ★ ends Bronze Age | tak |
| EN | T2 ruch mapa (k05b-jednostki.ts:131) | 1 | Movement (map): 1 hex | Movement (map): 1 hex | nie |
| EN | T2 ruch mapa | 2 | Movement (map): 2 hex | Movement (map): 2 hexes | tak |
| EN | T2 ruch mapa | 5 | Movement (map): 5 hex | Movement (map): 5 hexes | tak |
| EN | T2 ruch mapa | 22 | Movement (map): 22 hex | Movement (map): 22 hexes | tak |
| EN | T3 garnizon (cityAttackChoice.ts:183) | 1 | Garrison: 1 unit(s) | Garrison: 1 unit | tak |
| EN | T3 garnizon | 2 | Garrison: 2 unit(s) | Garrison: 2 units | tak |
| EN | T3 garnizon | 5 | Garrison: 5 unit(s) | Garrison: 5 units | tak |
| EN | T3 garnizon | 22 | Garrison: 22 unit(s) | Garrison: 22 units | tak |
| EN | T4 poziom trudności | - | Easy | Easy | nie |
| EN | T4 odświeżenie drzewka | - | Could not refresh the tree. Close it and open it again. | bez zmian | nie |
| EN | T5 awans do epoki | - | Advance to era: Bronze | bez zmian | nie |
| EN | T5 kamień milowy | - | Milestone — advance to era: Bronze | bez zmian | nie |
| EN | T5 shhd awans | - | Advance to era: Bronze — locked | bez zmian | nie |
| EN | T5 shhd technologie, brak | - | Technologies of the era: Stone: missing 3 — A, B, C | Technologies of the era, Stone: missing 3 — A, B, C | tak |
| EN | T5 shhd technologie, komplet | - | Technologies of the era: Stone: all discovered | Technologies of the era, Stone: all discovered | tak |
| EN | T5 dae na stole | - | on the table — use Accept at the PW panel | on the table — Accept in PN | tak |
| EN | T5 milicja | - | Militia if stormed: <b>3</b> | bez zmian | nie |
| EN | T5 wyłom | - | Storming through the breach ignores the wall bonus. | bez zmian | nie |

Uwaga: EN T2 n=1 daje „1 hex” w obu wersjach, to zamierzone (jednostka liczby pojedynczej).

## 2. Realizacja kryteriów

R1: tabela wyżej (PRZED i PO, PL i EN, n = 1, 2, 5, 22). Pin weba dla każdego miejsca: PL „Epoka Brązu” gra/src/ui/techTreeView.ts:599 (bez zmiany); „Latwy” gra/data/ui-params.json:88 (pin 07d2fbd72); komunikat odświeżenia gra/src/ui/sciencePicker.ts:1452; „Przyjmij w PN” gra/src/game/diplomacy-audience-actions.ts:101; garnizon gra/src/ui/cityAttackChoice.ts:180 („Garnizon: N oddz.”); hex w widoku jednostki gra/src/battle/manualBattle.ts:898 i w pasku „Ruch w bitwie (heksy)”.

R2:
- T1 (EN): etykieta „Era: X” (ttvw-epoka = „Era:”), nazwa samodzielna „X Age” (ttvw-braz, ttvw-kamien, ttvw-awans-do-brazu, ttvw-awans-do-zelaza). PL bez zmian. Lista miejsc, w których kod dokleja nazwę epoki (R4): techTreeView.ts:615 (etykieta, „Era: X”), techTreeView.ts:157 (kończy + nazwa samodzielna), techDiscoveryNotice.ts:535, :554, :893, :901 (awans do epoki + nazwa z EPOCH_LABEL, forma „Advance to era: Bronze”), scienceHubHud.ts:364 (awans + nazwa), :371 i :375 (technologie epoki + nazwa). Kod tych miejsc nie został zmieniony, zmieniono tylko klucze.
- T2: hex z odmianą w kluczu hex-liczba (ui-shared.ftl, PL heks/heksy/heksów/heksa, EN hex/hexes), wywołania w k05b-jednostki.ts (3 miejsca). PL „heks” zgodny z terminem webu („Ruch w bitwie (heksy)”). empireOverlayHud.ts:98 NIE zrobione, patrz BLOKADY.
- T3: klucz cac-garrison-units-count z selektorem liczby (EN unit/units; PL „oddz.” bez odmiany, cztery kategorie CLDR dla zgodności z testem parzystości). Usunięte klucze sklejane cac-garrison-count i cac-garrison-units oraz wyjątek i18n-nazwy-z-kodu („unit(s)”), który stał się zbędny.
- T4: „Łatwy” i komunikat odświeżenia z polskimi znakami. Web ma tu bez diakrytyków; odstępstwo zamierzone (poprawa polskich znaków, R2), zapisane jako wpisy rodzaju „diakrytyki” w i18n-web-divergence.json z odesłaniem do decyzji właściciela, a test K4 sprawdza, że różnica to tylko diakrytyki.
- T5: patrz sekcja 3.

R3 (siedem tekstów EN, każdy oceniony po złożeniu):
1. tdne-awans-do-epoki „Advance to era:” + „Bronze” = „Advance to era: Bronze”: ZOSTAJE (termin „era”, forma etykiety R4).
2. tdne-kamien-milowy-awans-do „Milestone — advance to era:” + „Bronze”: ZOSTAJE.
3. shhd-awans-do-epoki „Advance to era:” + „Bronze” + „— locked”: ZOSTAJE.
4. shhd-technologie-epoki „Technologies of the era:” dawało „…era: Stone: all discovered” (podwójny dwukropek, bo tail „: all discovered” jest w osobnym kluczu, poza zakresem T5). ZMIENIONE na „Technologies of the era,” = „Technologies of the era, Stone: all discovered” i „…, Stone: missing 3 — A, B, C”.
5. dae-na-stole-przyjmij-w „use Accept at the PW panel”: web nazywa panel „PN” (diplomacy-audience-actions.ts:101: „na stole — Przyjmij w PN”), PL klucz to samo. ZMIENIONE na „on the table — Accept in PN” (zgodne z PL i z webem).
6. smpl-milicja-przy-szturmie „Militia if stormed:”: ZOSTAJE (termin „Storm”, glosariusz r5: Assault 0, Storm 17).
7. bpan-breach-hint „Storming through the breach ignores the wall bonus.”: ZOSTAJE (pełne zdanie, termin Storm).

R4: patrz R2 (T1).

R5: plik tools/dom-harness/i18n-resztki-46.test.mjs (14 testów: T1–T5 na prawdziwych locales i na tekście modułów). Mutacje przez kopię plików (bez git checkout), każda przywraca błąd z BAZY i pokazuje czerwień:
- M1 T1 (ui-cards.ftl z bazy): 2 niezgodności
- M2 T2 (k05b-jednostki.ts i empireOverlayHud.ts z bazy): 1
- M3 T3 (cityAttackChoice.ts i ui-notices.ftl z bazy): 2
- M4 T4 (newgame.ftl i ui-cards.ftl PL z bazy): 1
- M5 T5 (ui-panels2.ftl i ui-diplomacy.ftl z bazy): 2
Po mutacjach pliki przywrócone i porównane bajtowo (cmp): bez różnic.

R6 bramki: `node tools/bramki-przed-push.mjs --base 099b82819a9565c69edb308763b65a0bf3064ea7 --pelne` na d190dcf11: EXIT 0.
- git-diff-check: ZIELONA
- i18n-kod-en: ZIELONA (0 błędów; ostrzeżenia nie blokują: „jednostk” w k05b-jednostki.ts:130–134 i testach, to nazwy kluczy pisane bez diakrytyków)
- frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate): ZIELONA, 118 s
- frontend-v2-newgame-rust-path: ZIELONA
- frontend-ci-sciezki-testy: ZIELONA
- frontend-v2-testy-node (769 testów z plików *.test.mjs w src i tools): ZIELONA, 768 pass, 0 fail, 1 skipped, 146 s real / 243 s user
- bridge-contract-cjs: ZIELONA, 766 s real / 933 s user
- i18n-testy (cargo rust-port/i18n, prywatny CARGO_TARGET_DIR): ZIELONA
- Tylko CI (NIE URUCHOMIONO, wg bramki): frontend-v2.yml (Playwright), tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml
Ręcznie dodatkowo: `npm run check` EXIT 0 (w tym verify-pin-copies 0 niezgodnych, verify-repin-ui2/ui3 0, verify-repin-r4-exclusions 0, verify-port-completeness bez_wpisu 0); `git diff --check` czysty; `npm run test:i18n` 7/7; `tsc --noEmit` EXIT 0.
Usunięcie prywatnego .target: wykonane (katalog nie istniał po bramkach, a bramka sama czyści tymczasowy CARGO_TARGET_DIR).

Pomiar czasu (PRZED na bazie, PO na d190dcf11), te same warunki, pojedynczo:
- npm run test:i18n: PRZED real 0.346 s, user 0.358 s, 7/7; PO real 0.333 s, user 0.393 s, 7/7.
- tsc --noEmit: PRZED real 3.121 s, user 5.954 s, EXIT 0; PO real 3.615 s, user 6.147 s, EXIT 0.
- npm run check: nie mierzono przed zmianą (nie uruchomiono na bazie); PO EXIT 0.
- node --test (zestaw z bramki): nie mierzono przed zmianą; PO 768 pass, 0 fail.

## 3. Blokady i otwarte sprawy

BLOKADA 1 (T2, empireOverlayHud.ts:98, tabela miast „N hex”): NIE ZROBIONE. Plik jest przypięty do webu w tools/pin-manifest.json (pin edb8fb56, sha256 = bajty po odwróceniu nakładki i18n). Konkatenacja `c.borderRadius + ' hex</td></tr>'` nie daje się zapisać jako wywołanie t() rozwijające się do bajtów webu (nakładka obsługuje tylko szablony backtick), więc zmiana łamie bramkę pin. Edycja samego manifestu zniosłaby gwarancję „kopia weba”, więc tego nie zrobiłem. Zmiana w tym miejscu wymaga przeniesienia pliku do ledgera repin-ui3 (overlayDomPorts, jak cityAttackChoice.ts, z klasą i uzasadnieniem), a to zmienia pin pliku. Plik wróci do stanu bazowego (zrobione i zweryfikowane: diff pusty).
  Decyzja właściciela (DECISION_REQUIRED): (A) przenieść empireOverlayHud.ts do ledgera repin-ui3 w osobnym temacie, po czym „N hex” zmieni się na jednostkę z odmianą; (B) zostawić „N hex” w tabeli miast do osobnego tematu repin i zamknąć T2 jako częściowe. Odpowiedź o drogę (A) lub (B) jest potrzebna przed Evaluatorem. Nie jest to pytanie o to, co pokazuje web: web pokazuje „N hex” i to nie jest tu rozstrzygające.

NOTATKA 2: EN dae-ta-umowa-juz-lezy („…use Accept at the PW panel or Reject to withdraw”) nadal mówi „PW panel”, a PL dae-ta-umowa-juz-lezy mówi „panelu PW” (ui-diplomacy.ftl:402). Ten klucz nie jest w zestawie T1–T5, więc go nie zmieniłem. Web używa „PN” w dae-na-stole, ale nie w tym kluczu; do osobnej decyzji słownikowej.

NOTATKA 3: w /home/user/The-Game (inny commit, 5aa0efdb9) dae-na-stole-przyjmij-w już ma wartość „on the table — Accept in PN”. Tam nie pracowałem. Przy integracji możliwy konflikt w tym jednym kluczu; ta sama treść, więc konflikt powinien być trywialny.

NOTATKA 4: w tools/i18n-nazwy-z-kodu.exceptions.json usunięto wpis en:cac-garrison-units (klucz już nie istnieje). Przy okazji JSON z tym plikiem miał zdublowany wpis en:k07b-p1-pierscien-e; po przepisaniu pozostał jeden, treść bez zmian.

NOTATKA 5: w i18n-web-divergence.json dopisano 2 wpisy rodzaju plural (hex-liczba, cac-garrison-units-count) i 2 wpisy rodzaju diakrytyki (ng-sum-easy, spr-nie-udalo-sie-odswiezyc). Liczniki w testach: plural 54 → 56 (i18n-plural.test.mjs, plural-variants.test.mjs), K2 57 → 59 (i18n-plural-call.test.mjs). W repin-ui3-manifest.json: cityAttackChoice.ts, sha256/bytes po zmianie, onlyPortCount 6 → 8, nowa klasa odmiana_liczby_klucz (2 linie), z uzasadnieniem.

NOTATKA 6 (podpis commita): trailer Co-Authored-By ustawiony zgodnie z atrybucją sesji (Claude Haiku 5.5), a nie literalnym „Claude <noreply@anthropic.com>" z dispatchu. Wybór do potwierdzenia przez orkiestratora.

## 4. Stan i kolejny krok

STATUS: DECISION_REQUIRED. Pozostałe kryteria (R1, R2 bez empireOverlayHud, R3, R4, R5, R6) spełnione i zielone w bramkach lokalnych. Commit zawiera tylko zmiany tego tematu; gra/ nietknięta.
RUNDY: 1/5.
NASTĘPNY KROK: decyzja właściciela o drodze (A) albo (B) dla empireOverlayHud.ts (BLOKADA 1); po decyzji Evaluator rundy 1 na d190dcf11.
DEPLOY/PUSH: NIE WYKONANO.
