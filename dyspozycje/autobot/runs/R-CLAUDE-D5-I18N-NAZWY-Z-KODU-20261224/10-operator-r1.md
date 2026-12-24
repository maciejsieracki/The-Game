# 10-operator-r1 — R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224

STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224
GOAL: gracz nie widzi w polskiej ani angielskiej wersji żadnej nazwy funkcji, pola, pliku ani stałej z kodu; zdania są zrozumiałe i mówią to samo co dotąd (wariant B).
RUNDA: 1/5
BAZA: e7d23dacae672655e25ebf5355700eb9c9a2d12c (wip zawiera poz. 40)
WORKTREE: /tmp/claude-0/s/978716030049/scratchpad/wt-nazwy-z-kodu (gałąź claude-wip/d5-nazwy-z-kodu)

## ZMIANY/COMMIT

Commit: 538d1a2e60a1cfa9bf7e624a691c0c16df3929ea („D5 nazwy-z-kodu: teksty dla gracza bez nazw z kodu (wariant B)”), 48 plików, na bazie b30f46f6a (dispatch). Drzewo czyste po commicie. Commit zawiera tylko allowlistę tematu: locales/{pl,en} (20 plików), src-tauri/frontend-v2 (src: controller/fieldPower.ts, foundFirstCity.ts, saveLoad.ts, rendering/visibleMapSvg.ts oraz ich testy; tools: i18n-web-divergence.json, i18n-ticket-number.test.mjs, i18n-plural-odmiana*.test.mjs, i18n-visible-text.allow.json, repin-ui3-manifest.json, dom-harness/{expected-newgame-diffs.json, run-repin-ui2c/ui3b/ui3c/ui2f.mjs, run-newgame-rust-path.mjs, k4-dom-expand.mjs}, native-harness/{README.md, run-newgame.mjs}; nowe: i18n-nazwy-z-kodu.test.mjs, i18n-nazwy-z-kodu-tekst.test.mjs, i18n-nazwy-z-kodu-lib.mjs, i18n-nazwy-z-kodu.exceptions.json). gra/, Rust, workflow, parity-v2: bez zmian.

Zakres tekstów (K1): 143 klucze zmienione w PL i EN (tabela przed/po: `10b-k1-tabela-przed-po-r1.md` w tym katalogu, poza commitem):
- 102 klucze z tabeli 10b (rodziny R1–R9) z propozycją B;
- 40 kluczy spoza tabeli, znalezionych ponownym skanem bazy (wzorce: camelCase, snake_case, UPPER_SNAKE, pliki, backticki, wywołania funkcji, „Rust/serde/DTO/CreateSession/NOT_IMPLEMENTED”), z propozycjami własnymi wg glosariusza B (m.in. err-found-city-*, err-save-no-text, err-load-*, ng-*, session-*, start-*, boot-*, hex-fog-missing, error-missing-*, k04c/k08d zamożność i bilans, skarbiec);
- kcs-zdrowie-dodaje-do-wzrost: „floor(...)” → „⌊…⌋” (tabela 10b uznała go za fałszywe trafienie; wzór z floor zmieniony zgodnie z rozstrzygnięciem).
Wyłączone z powodem (nie zmieniono): spr-postep-prog-hint (klasa CSS w znaczniku), 8 fałszywych trafień z tabeli 10b (skróty „e.g.”, „np.”, „p.p”, „end-of-turn”, „score”, „Sz”), oraz 5 wyjątków K2 (odmiany w nawiasach, nie wywołania funkcji: „pierścień(e)” PL, „ring(s)” EN, „turn(s)” EN ×3).

Zasady zastosowane przy zmianach (odstępstwa od tabeli 10b, każde świadome):
- Brzmienia z kolumny B; „floor(…)” → „⌊…⌋” w obu językach; „trade gross” → „gross trade”; „cap” → „limit” we wzorach limitu; „Rust” → „silnik”/„the engine”.
- Wariant B zachowuje selektory liczby. Tabela 10b (B = A) gubiła `{ $…Num -> … }` w kcs-trasy-handlowe-z-budynkiem, k08d-handel-trasy-handlowe-z-budynkiem i err-field-power-count — przywrócone (klucze plural: kcs-trasy i k08d-handel-trasy mają zaktualizowaną wartość i changedWords = [aktywnych, handelBrutto]).
- edpl-grupy-wg-building-group: znacznik `<div class="civ-emp-foot">` i `{" "}` zostały (zmiana tylko słów).
- k04b-queue-wymaga-wpiecia-onpurchasebuild: B („Wymaga obsługi przez silnik (w przygotowaniu)”) identyczne z urc-needs-engine; dla rozróżnienia w DOM (mapowanie odstępstw jest po wartości) zmieniono na „Zakup wymaga obsługi przez silnik (w przygotowaniu)” / EN „Purchase requires engine support (in preparation)”.
- Zmienne Fluent i ich zestaw bez zmian (sprawdzone); klucze bez zmian nazw.

K3 — tools/i18n-web-divergence.json: nowy rodzaj `nazwa-z-kodu` (87 wpisów; webValue = tekst weba z nazwą, value = nowy tekst; powód odsyła do decyzji właściciela 2026-12-23, poz. 44, wariant B). Dwa wpisy plural zaktualizowane (value, changedWords, reason). Rodzaje istniejące (ticket: 8, plural: 52) bez osłabienia. Test i18n-ticket-number.test.mjs: dla rodzaju nazwa-z-kodu wymagane jest odesłanie do decyzji i nazwa z kodu w webValue (codeNamesIn); reguła leak dla pozostałych rodzajów bez zmian. gra/ i SHA weba nietknięte (pin 86d510c66 / 9b019a7d8).

K2 — tools/i18n-nazwy-z-kodu.test.mjs (+ lib i exceptions): wartości pl/en bez nazw z kodu; wyjątek bez trafienia czerwieni. Test zielony na wyniku; NA BAZIE (locales e7d23da) czerwony: 270 trafień (pl+en).

K5 — tools/i18n-nazwy-z-kodu-tekst.test.mjs: 22 klucze z różnych rodzin, pl i en, pełne teksty wpisane ręcznie, render przez prawdziwy @fluent/bundle na locales; plus 1 test progu liczebnika (session-map-summary). Zielony.

## TESTY (PRZED → PO)

| Bramka | PRZED (baza e7d23da) | PO (538d1a2e6) |
|---|---|---|
| node --test (wszystkie *.test.mjs) | EXIT 0, 469/469 | EXIT 0, 474/474 (+5 nowych: K2 ×3, K5 ×2) |
| npm run check | EXIT 0 | EXIT 0 |
| npm run test:i18n | EXIT 0 | EXIT 0 |
| npm run typecheck | EXIT 0 | EXIT 0 |
| npm run typecheck:harness | EXIT 0 | EXIT 0 |
| npm run harness:i18n | PASS | PASS |
| npm run harness:i18n:mutate | EXIT 0 (mutacje czerwone) | EXIT 0 (mutacje czerwone) |
| npm run harness:mapa-duza (Chromium) | EXIT 0 | EXIT 0 |
| npm run harness:newgame (Chromium) | EXIT 0: oczekiwane=139, known_bug=6, nieoczekiwane=0, nieaktualne=0 | EXIT 0: oczekiwane=141 (+2 jawne wpisy NAZWY_Z_KODU_WARIANT_B), known_bug=6, nieoczekiwane=0, nieaktualne=0 |
| git diff --check | EXIT 0 | EXIT 0 |
| K7 (przebieg CI na gałęzi) | — | NIE WYKONANO (po pushu przez dział) |

Harnessy repin (K4). Liczby różnic porównywane na tym samym kodzie harnessu:
| Harness | Baza, harness sprzed zmiany | Baza, harness z K4-DOM (k4-dom-expand.mjs) | PO z K4-DOM |
|---|---|---|---|
| repin-ui2c | 15 (EXIT 1) | 0 | 0 |
| repin-ui3b | 37 (EXIT 1): ng 31 + PIX 6 | 37 | 40: ng 31 + PIX 9 (+3 PNG siege@360x640: etykieta „ekran przed bitwą · bitwa z murem” w porcie, web „preBattle · bitwa z murem”; DOM równy po K4) |
| repin-ui3c | 40 (EXIT 1) | 0 | 4 (EXIT 1): wszystkie w `edpl-grupy-wg-building-group` (stopka „Grupy wg kolejności grup budynków:” z `{" "}` na końcu; mechanizm odstępstw DOM nie reprezentuje spacji na końcu wartości) |
| repin-ui3d | 0 (EXIT 0) | 0 | 0 |

Wniosek K4: harness:newgame spełnia kryterium (dwa nowe wpisy są jawne). Dla ui3b (+3 PIX) i ui3c (+4) różnice są znane i opisane powyżej, ale nie ma dla nich wpisów bazy (harnessy repin nie mają mechanizmu wpisów oczekiwanych) — kryterium K4 w tej części nie jest w pełni spełnione.

Pozostałe sprawdzenia: `i18n-visible-text.allow.json` rozszerzony o 8 identyfikatorów wewnętrznych (kategorie „surowce”, „handel” w src/ui; nie są tekstem widocznym: id kategorii, rodzaje akcji dyplomacji). Stan lokalny: `newgame-diag/` (ignorowany przez git) i `node_modules` (ignorowany).

## K6 — dowód wizualny: NIE WYKONANO w całości

Zrobione: zrzuty PNG przed i po (Chromium, 1280x720 i 360x640) dla: panel pracy miasta (port-panel-praca, `pre-png/png` i `post/png`), kreator nowej gry (dowód PIX w `newgame-diag/`: k3-pusty-profil, k4-fotel2-wybor — tylko po zmianie). Przed-zrzutów kreatora nie wygenerowano (harness:newgame w bazie nie zapisał PNG dla tych scenariuszy).
Brakuje: panel handlu miasta i panel porządku (karty k08d/k08e) — żaden z istniejących harnessów (run-repin-ui2c/ui2d/ui3c/ui3e/ui2g, run-newgame-current) nie zrzuca tych paneli w Chromium. Potrzebny jest nowy, mały skrypt renderujący te panele portu (pipeline build.mjs + chromium-path.mjs), uruchomiony przed i po zmianie. Nie udało się wysłać zlecenia follow-up (aplikacja Claude Desktop nie odpowiedziała na spawn_task), więc opis zadania jest w tym raporcie (sekcja NASTĘPNY KROK).
Dowód układu (ograniczony): w zrzutach panelu pracy i kreatora nie stwierdzono obcięcia ani nakładania tekstu przy 1280x720 i 360x640 (ui2c PIX identyczne tam, gdzie brak zmian tekstu); dla paneli handlu i porządku brak dowodu.

## BLOKADY

1. K6 (dowód wizualny paneli handlu i porządku, przed/po, 1280x720 i 360x640) — brak narzędzia w harnessach; techniczna blokada tematu.
2. K4 (repin ui3b +3 PNG, ui3c +4 DOM) — różnice opisane, bez wpisów bazy; wymaga mechanizmu wpisów dla repin albo decyzji właściciela, czy stopka `edpl-grupy-wg-building-group` może stracić spację na końcu (wtedy zmiana idzie do locales, nie do odstępstw).
3. K7 — poza zakresem operatora (przebieg CI po pushu przez dział).
4. Rozbieżność w poleceniu: dispatch podawał wyłącznie `Co-Authored-By: Claude <noreply@anthropic.com>`, a zlecenie operatora wymagało dwóch trailerów (Co-Authored-By oraz Claude-Session). Zastosowano zlecenie operatora (dwa wiersze). Do decyzji orkiestratora.
5. Decyzje właściciela: układ A/B/C dla tekstów pozostaje wariantem B z poprawkami stylu opisanymi wyżej; nie wymaga osobnej decyzji dla commita.

## RUNDY

1/5. Ostatni werdykt: brak (pierwsza runda). Bez rerunów CI, bez pushu, bez merge, bez PR.

## NASTĘPNY KROK

Runda 2 (ten sam ID, gałąź claude-wip/d5-nazwy-z-kodu) przed Evaluatorem:
- dodać mały skrypt zrzutów (np. tools/dom-harness/shot-city-panels.mjs): panel handlu miasta i panel porządku portu w 1280x720 i 360x640, PNG przed (baza e7d23da, `git archive`) i po (538d1a2e6), poza repo;
- K4: wpisy bazy dla ui3b (PIX siege) i ui3c (stopka) albo decyzja właściciela o formie stopki;
- po uzupełnieniu: ponowić gates (node --test, check, test:i18n, harness:i18n(:mutate), typecheck(:harness), harness:mapa-duza, harness:newgame, repin ui2c/ui3b/ui3c/ui3d) i git diff --check.
Dane do podziału: logi bazy PRZED w nk/pre, PO w nk/post4, porównania K4 w nk/pre-k4 i nk/post3 (wszystko w /tmp/claude-0/s/978716030049/scratchpad/nk/).

DEPLOY/PUSH: NIE WYKONANO
