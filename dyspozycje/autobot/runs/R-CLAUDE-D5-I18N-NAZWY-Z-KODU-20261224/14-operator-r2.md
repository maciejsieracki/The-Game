# 14-operator-r2 — R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224
GOAL: gracz nie widzi w polskiej ani angielskiej wersji żadnej nazwy funkcji, pola, pliku ani stałej z kodu; zdania są zrozumiałe i mówią to samo co dotąd (wariant B).
RUNDA: 2/5 (baza runda 1: 538d1a2e6; wejście rundy 2: 578b47ff2)
BAZA: e7d23dacae672655e25ebf5355700eb9c9a2d12c
WORKTREE: /tmp/claude-0/s/978716030049/scratchpad/wt-nazwy-z-kodu (gałąź claude-wip/d5-nazwy-z-kodu)

## ZMIANY/COMMIT

Commit rundy 2: na gałęzi claude-wip/d5-nazwy-z-kodu, po 578b47ff2 (SHA końcowego commita w polu `commit` zwrotki). Tylko pliki allowlisty (lista niżej). gra/, Rust, workflow, parity-v2: bez zmian. Nie pushowano.

Allowlista rundy 2 (B3: rozszerzona o pliki rundy 1 i `$where`):
- locales/{pl,en}/*.ftl (16 plików z tekstami T1–T9, T10)
- src-tauri/frontend-v2/src: controller/fieldPower.ts (T10), controller/fieldPower.test.mjs, controller/localizedError.test.mjs (niezmiennik „message = tekst PL” z wyjątkiem kluczy z ścieżką w logu), main.language.test.mjs (teksty sesji/nowej gry)
- src-tauri/frontend-v2/tools: i18n-web-divergence.json (value zsynchronizowane z locales: 15 wpisów), i18n-nazwy-z-kodu-lib.mjs (wzorzec `assign` dla `+=`, `−=`, `×=`), i18n-nazwy-z-kodu.test.mjs, i18n-nazwy-z-kodu-tekst.test.mjs (K5: 30 kluczy), dom-harness/{expected-newgame-diffs.json, k08d-subs.mjs, k08e-subs.mjs, k4-dom-expand.mjs, run-repin-ui2f.mjs, run-repin-ui3b.mjs}, repin-ui3-manifest.json (newGameFlow: sha/bytes i 5 linii onlyPort), native-harness/run-newgame.mjs
- poza repo: zrzuty PNG i skrypty w scratchpadzie (nie są w commicie)

Zrealizowane punkty (dopisek działu, runda 2):
- T1 create-unconfirmed-text: „Nie wiadomo, czy gra powstała. Nie próbowano ponownie. { $message }” (EN: „It is not known whether the game was created. It was not retried. { $message }”); create-unconfirmed-title bez kropki (PL, EN).
- T2 ng-loading „Wczytywanie danych gry…”; ng-create-session „Utwórz grę”; start-catalog-read „Dane startowe wczytane.”; start-opening-wizard „Otwieranie kreatora nowej gry…”; ng-unsupported-note „Niedostępne w tej wersji: { $label }. …”; ng-hotseat-unavailable „… w tej wersji gry”; ng-sum-no-preview „… w tej wersji gry.”; session-title „Gra utworzona”. „Silnik” zostaje w błędach i stanie połączenia.
- T3 session-render-info „Odebrano mapę { $width } × { $height } i pierwszą ramkę tury { $turn } (sesja { $generation }).”; error-stale-render „Otrzymano mapę lub ramkę z innej sesji.” (EN odpowiednio).
- T4 w czterech rodzinach (k04c-zamoznosc-*, k08d-wealth-*, PL i EN): „Utrzymanie = procent równowagi × pieniądz miasta”, „Procent równowagi = …”, „Koszt utrzymania = procent równowagi × …”; etykieta „Równowaga W” → „Procent równowagi” (EN: „Equilibrium rate”). Zmiana etykiety poza wzorami jest decyzją tej rundy (nazwa wielkości ma być jedna).
- T5 EN kcs-/k08d-…-stratakorupcji: „gross trade”.
- T6 sld-idb-warning (PL i EN) bez sprzeczności: „Główna pamięć zapisów w przeglądarce jest niedostępna w tej karcie — …”.
- T7 kcs-potencjal-szare-zloze-widoczne (PL i EN): „…wymagają zapasu w magazynie państwa; stamtąd pochodzi też koszt budowy.”
- T8 zapisy z kodu: „Skarbiec += Σ …” → „Skarbiec rośnie o: Σ …” (k04d/k05b, PL i EN); „postęp += część na budynki” → „postęp rośnie o część na budynki”. Dodatkowo, bo strażnik K2 łapie `+=`, `−=`, `×=`: „nauka += …” → „nauka rośnie o: …” (k04d, k08e); „Pula += wpływ z …” → „Pula rośnie o wpływ z …” (k04c, k08d); „cap: W+1, pula −= próg, pula ×= zachowanie…” → „limit: W+1, pula maleje o próg, pula mnoży się przez zachowanie…”. Po zmianach w locales nie ma żadnego `+=`, `−=`, `×=`.
- T9 k04c-kultura-religia-laczy-sie-z: „Religia łączy się z Porządkiem: …” (bez %); edpl-grupy-wg-building-group: „Grupy budynków w kolejności:{" "}” (EN „Building groups, in order:”), znacznik `<div class="civ-emp-foot">` i `{" "}` zachowane; err-field-power-missing: „(starsza wersja silnika?)” (PL i EN, także message w fieldPower.ts); „Handel brutto = Σ …” wielką literą (kcs-, k08d-; EN „Gross trade = Σ …”).
- T10 err-field-power-*: ścieżka techniczna (`units[0].power`) zostaje tylko w `message` (log). Argument `where` jest teraz numerem jednostki w żądaniu (od 1), a słowa („jednostka nr”, „siła jednostki nr”) są w PL i EN w locales (argument jest neutralny językowo; tekst EN nie może nieść polskich słów). Testy: fieldPower.test.mjs (T10), localizedError.test.mjs (LOG_PATH_KEYS), K5 (err-field-power-finite).

Odstępstwo od T10 (do oceny): nazwy pól („atak/obrona/suma”) nie występują w tekście `err-field-power-finite`. Nazwa pola wymagałaby nowej zmiennej Fluent (zakaz z rozstrzygnięć: zestaw zmiennych bez zmian poza argumentem liczby). Tekst brzmi „Siła pola: siła jednostki nr N musi być skończoną liczbą, dostałem X.”; nazwa pola zostaje w logu (`message`: `units[i].power.<pole>`).

K2 (strażnik): i18n-nazwy-z-kodu-lib.mjs ma wzorzec `assign: /[+\-−×*]=/`; test dodany („Skarbiec += …” → assign; „pula −= …” → assign). Wyjątki bez zmian (5 wpisów z uzasadnieniem), wyjątek bez trafienia nadal czerwieni.

K3: tools/i18n-web-divergence.json — 15 wartości `value` zsynchronizowanych z locales (test divergenceViolations = 0). SHA weba bez zmian; rodzaje wpisów bez osłabienia.

K4/B2:
- harness:newgame: baza expected-newgame-diffs.json odświeżona zgodnie z README (--raw --dump-diffs, przegląd rekordów): 41 wpisów wymienionych na nowe id (ta sama scenariusz/rodzaj/część; kategoria z wpisu, który zastąpiono, a gdy tekst był inny — NAZWY_Z_KODU_WARIANT_B z notatką „wcześniej kategoria …”). Wynik: oczekiwane=141, known_bug=6, nieoczekiwane=0, nieaktualne=0, EXIT 0.
- repin-ui2c: EXIT 0, różnic=0.
- repin-ui3c: EXIT 0, różnic=0 (było 4: stopka `edpl-grupy-wg-building-group`). Przyczyna: wpisy odstępstw mają `{" "}` w zapisie Fluent, a w DOM to spacja. Naprawa w k4-dom-expand.mjs (zamiana `{" "}` na spację przed dopasowaniem), bez zmian w bazie.
- repin-ui3b: różnic=37 = baza (ng 31 + PIX 6, bez zmian). Było 40: +3 PNG siege@360x640 (etykieta fazy „ekran przed bitwą” z wpisu smpl-prebattle-bitwa-z-murem, web „preBattle”). Dodana jawna lista PIX_TEXT_DIVERGENCE w run-repin-ui3b.mjs (wzór PIX_PLURAL_TEXT z ui2c); wpis, którego PNG jest równy, liczy się jako różnica (test nieaktualnego wpisu). EXIT 1 jak na bazie (ng- i PIX-ng są w bazie od wcześniej).
- repin-ui3d: EXIT 0, różnic=0.
- Kopie tekstowe (verify-k08d/k08e): dodane jawne podstawienia LINE_SUBS_K08D (wealth: „Procent równowagi”, „Pula rośnie o…”, „limit: W+1…”) i LINE_SUBS_K08E (karty-b: „nauka rośnie o…”), każde trafia w zakres pinu dokładnie raz (SUBS = 1).
- verify-repin-ui3-copies: manifest newGameFlow.ts (portDomUI3B): sha256 06337d43…/137476 B (było ce60ab3c…/137526), 5 linii onlyPort zaktualizowanych do nowych tekstów (bez zmian liczb i klas).

K6 (B1, dowód wizualny) — CZĘŚCIOWO:
- Wykonano w Chromium (prawdziwe moduły portu, run-repin-ui2f, --src = e7d23daca dla „przed”, bieżący src dla „po”), 1280x720 i 360x640:
  - ekran startowy k1-intro: PNG identyczne przed/po (sha256 0cf680d6… 1280x720, 1832718f… 360x640) — ten ekran nie zawiera zmienionych tekstów;
  - ustawienia k4-ustawienia (zawiera ng-unsupported-note): 1280x720 zmieniony — widać „Niedostępne w tej wersji: Wojna epoki z udziałem gracza. To ustawienie nie…” wewnątrz karty; tekst nie wychodzi poza kartę w poziomie, dolna część jest ucięta przez przewijany kontener przy wysokości 720 px (zwykłe przewijanie); 360x640 identyczne przed/po (sha256 33ea7818…) — na tym zrzucie widoczne jest nakładanie panelu „Cywilizacje przeciwnika” na siatkę ustawień; to stan sprzed tej rundy, nie skutek zmian tekstu.
- NIE WYKONANO: panel handlu miasta (k08d-handel) i panel porządku (k08e) — żaden istniejący harness nie montuje tych paneli w Chromium, a nowy montaż nie został napisany w tej rundzie. Zgodnie z dopiskiem („Brakujące zrzuty nie są blokadą (B1)”) nie blokuje to rundy, ale K6 nie jest spełnione w całości (2 z 3 ekranów).

K7 (przebieg CI po pushu przez dział): NIE WYKONANO (poza zakresem operatora).

Pozostałe pliki i decyzje:
- Trailery commitu: zastosowano wiersze z atrybucji systemowej (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>, Claude-Session). Zlecenie podawało `Co-Authored-By: Claude <noreply@anthropic.com>`; do rozstrzygnięcia przez dział, jeśli zlecenie ma pierwszeństwo.
- T10 — lista zmiennych Fluent mogących nieść nazwę z kodu (dla gracza). Zestaw PL zawiera 327 różnych nazw zmiennych; sprawdzone w kodzie i uznane za bezpieczne: `where` (teraz numer jednostki), `value`, `got`, `expected`, `asked`, `askedNum`, `id` w err-field-power-* (liczby lub surowe wartości silnika); `diploIn`, `diploOut` (liczby). Pozostałych kluczy err-found-city-* i err-load-* nie sprawdzano pod kątem wartości argumentów w tej rundzie. Do przeglądu przez Evaluatora (nie sprawdzone wartości przy wywołaniu, tylko nazwa zmiennej): `bandName` (k04c-porzadek-co-znaczy-bandname), `relName` (k07a-fundament-wierni-relname-*), `who` (ttr-actor), `eraName` (k06b-kolejki-podglad-epoki-eraname-badania), `buildingNames`, `improvementNames`, `names` (ng-cluster-rivals), `resourceUnlocked`, `civKey`, `message` (create-unconfirmed-text, błędy silnika — celowo zachowane wg dispatchu), `status`, `reason`, `stage`, `step`, `difficulty`, `resource`.

## TESTY (PRZED → PO, rejestr wyników tej rundy)

| Bramka | Wynik rundy 2 |
|---|---|
| node --test (wszystkie src/** i tools/** *.test.mjs) | EXIT 0, 475/475 (runda 1: 474) |
| npm run check | EXIT 0 (verify-pin-copies, repin-ui2/ui3, repin-r4-exclusions, port-completeness) |
| npm run test:i18n | EXIT 0 |
| npm run typecheck | EXIT 0 |
| npm run typecheck:harness | EXIT 0 |
| npm run harness:i18n | EXIT 0 |
| npm run harness:i18n:mutate | EXIT 0 |
| npm run harness:mapa-duza (Chromium) | EXIT 0 (0 błędów konsoli) |
| npm run harness:newgame (Chromium) | EXIT 0: oczekiwane=141, known_bug=6, nieoczekiwane=0, nieaktualne=0 |
| repin-ui2c / ui3c / ui3d | EXIT 0 (różnic 0 / 0 / 0) |
| repin-ui3b | różnic=37 = baza (EXIT 1 jak na bazie: ng 31 + PIX 6) |
| git diff --check | EXIT 0 |
| K7 (CI po pushu) | NIE WYKONANO |

Czasy harnessów: współbieżnie działają inne tematy; nie porównywano czasów.

## BLOKADY

1. K6 w całości: brak zrzutów panelu handlu miasta i panelu porządku przed/po (2 z 3 ekranów wykonane). Nie jest blokadą wg dopisku działu (B1); do dopełnienia w osobnym kroku.
2. T10: nazwa pola w `err-field-power-finite` usunięta z tekstu (patrz wyżej) — decyzja do potwierdzenia przez Evaluatora (alternatywa: nowa zmienna Fluent, wymaga zgody na zmianę zestawu zmiennych).
3. Pre-existing: repin-ui3b kończy się EXIT 1 już na bazie (ng/PIX-ng); w tej rundzie liczba jest taka sama (37).
4. K7 poza zakresem operatora.

## RUNDY

2/5. Poprzedni werdykt: BLOCK (runda 1, K6 i K4 niekompletne). W tej rundzie: wszystkie bramki zielone poza ui3b EXIT 1 jak na bazie; K6 częściowy (patrz BLOKADY 1).

## NASTĘPNY KROK

Evaluator (runda 2): przegląd tabeli przed/po i decyzji T10 (nazwa pola w `finite`), dokończenie K6 (panel handlu i porządku) w osobnym kroku, potem Final Control. Bez pushu i merge.

DEPLOY/PUSH: NIE WYKONANO
