STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231
GOAL: Przy języku EN liczby, daty i sortowanie nazw w interfejsie frontend-v2 stosują angielskie ustawienia regionalne; przy PL zachowanie bez zmian.
ZMIANY/COMMIT: commit fb607ac1f7 (gałąź claude-wip/d5-i18n-format, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-i18n-format; baza dispatchu 5ee88d8276375edcd247918c80e75b96c36d6f67; poprzedni HEAD be82cd5546). Nie pushowano, nie mergowano, bez PR, gra/ nietknięta (web tylko przez git show). Allowlista (wszystkie pliki w src-tauri/frontend-v2):
  - src/i18n/locale.ts: localeForLanguage (pl -> pl-PL, inne -> en-GB), currentLocale() czytający bieżący język przy każdym wywołaniu, setLocaleLanguageSource (czysty moduł, bez Vite).
  - src/i18n/index.ts: podpięcie źródła języka (setLocaleLanguageSource(() => i18n.language)); re-eksport currentLocale.
  - src/ui/endScreen1E.ts (zmiana z r1): formatEndLoss -> currentLocale().
  - src/ui/saveLoadDialog.ts:137 toLocaleString(currentLocale(), dateStyle) (wcześniej 'pl-PL').
  - src/ui/diploListHud.ts:67 localeCompare(b.name, currentLocale()) (wcześniej 'pl').
  - src/ui/cityPanel/k06a-fundament.ts:310 localeCompare(b.name, currentLocale()) (wcześniej 'pl').
  - src/ui/cityPanel/k07b-p2.ts:462 localeCompare(b.nazwa, currentLocale()) (wcześniej 'pl').
  - src/ui/newGameFlow.ts:1380 i 1523 toLocaleLowerCase(currentLocale()) (wcześniej 'pl-PL').
  - tools/i18n-overlay.mjs: nowa, wąska reguła odwracania (patrz niżej).
  - tools/i18n/locale-format.test.mjs: testy K1, K2, K3 (w tym strażnik nakładki).
  Katalog runu: 10-operator-r1.md (z r1, nadal nieśledzony), 14-operator-r2.md (ten raport).

WYKONANIE DOPISKU (wariant A, rozszerzenie tools/i18n-overlay.mjs):
  - Dodano jedną parę reguł, tylko dla plików z importem `import { currentLocale } from '../i18n'; // i18n-overlay` (lub '../i18n/locale'); linia importu jest usuwana. Wywołania `x.toLocaleString(currentLocale(), …)` i `x.toLocaleLowerCase(currentLocale())` odwracane są do 'pl-PL', a `x.localeCompare(y, currentLocale())` do 'pl'. Inne formy zostają i psują bramkę bajtową.
  - Oczekiwań, manifestów pinów (pin-manifest.json, repin-*-manifest.json, repin-r4-exclusions.json) i progów NIE zmieniano; nie dodano żadnej nowej linii bazowej.

K1 — spis (stan po r2):
  - endScreen1E.ts:107 — ZROBIONE (r1).
  - saveLoadDialog.ts:137 — ZROBIONE (pin repin-ui3: sha po odwróceniu zgodne, niezgodnych=0).
  - diploListHud.ts:67 — ZROBIONE (pin repin-ui2/r4; zgodne).
  - cityPanel/k06a-fundament.ts:310 — ZROBIONE (kblocks repin-ui2g; zgodne).
  - cityPanel/k07b-p2.ts:462 — ZROBIONE (kblocks repin-ui2g; zgodne).
  - newGameFlow.ts:1380 i 1523 — ZROBIONE (pin repin-ui2f/ui3; zgodne).
  - scienceHubSnapshotLogic.ts:139 — NIEZROBIONE, świadomie (patrz BLOKADY 1).
  - perfReport.ts:84 — NIEZROBIONE, świadomie (patrz BLOKADY 2).
  - controller/cameraFocusPanels.ts, cityPanel/k04-stock.ts, tools/** — bez zmiany (zgodnie z r1).
  Wynik: 6 z 8 miejsc z listy K1 przeniesionych; 2 pozostają z powodu opisanego niżej.

K2 — pomocnik i odświeżanie: ZROBIONE dla pomocnika. currentLocale() czyta język przy każdym wywołaniu (źródło = i18n.language, to samo co t()). Test (locale-format.test.mjs, „currentLocale reads the language on each call”) przełącza język PL -> EN -> PL i sprawdza wynik przy kolejnych wywołaniach (także sortowanie). Odświeżenie widoku w przeglądarce NIE sprawdzono (zakaz natywnej aplikacji Tauri w tym temacie); widoki liczą locale przy renderze, więc następny render daje nowy wynik — to wynik analizy kodu, nie pomiaru.

K3 — test i mutacja: ZROBIONE. Testy: mapowanie PL/EN/nieznany; sortowanie (PL: Ł po L; EN: jak L); data z godziną (PL 31.12.2026 vs EN 31/12/2026, zgodne z Intl); separator liczb; K2 (zmiana języka); K1 (sześć plików używa currentLocale(), bez literału 'pl'/'pl-PL'); strażnik nakładki (odwrócenie daje dokładnie literały pinu; inna zmiana w tym samym pliku zostaje w odwróconym tekście; wywołanie spoza dokładnej formy nie jest odwracane).
  Mutacja 1: w diploListHud.ts przywrócono localeCompare(b.name, 'pl') -> test K1 czerwony (not ok 6), przywrócono plik z kopii, 7/7 zielone.
  Mutacja 2 (strażnik bajtowy): dodano linię `const zmianaTest = 1;` do saveLoadDialog.ts -> verify-repin-ui3-copies niezgodnych=2 (czerwień), przywrócono z kopii (cmp zgodne), niezgodnych=0.
  Uwaga: mutacja powrotu do literału 'pl' NIE czerwieni bramek pinów (odwrócony tekst = tekst pinu, czyli zachowanie PL jest prawidłowe). Czerwieni ją test K1/K3.

K4 — bramki (po r2, katalog frontend-v2, worktree):
  - npm run check: exit 0 (real 15.7 s, user 19.9 s). PRZED (baza r1): exit 0 (real 15.8 s, user 19.1 s). Czasy w tych samych warunkach (równoległe tematy na 4 rdzeniach).
  - npm run typecheck: exit 0.
  - node --test tools/*.test.mjs tools/i18n/*.test.mjs: PRZED (r1) 211 testów, 206 pass, 0 fail, 5 skipped; PO (r2) 214 testów, 209 pass, 0 fail, 5 skipped (3 nowe). Czasu tej serii nie mierzono osobno (r1: real 56.3 s, user 1m48 s).
  - Bramka EN: node tools/i18n/check-new-code-en.mjs --mode error --base 5ee88d8276375edcd247918c80e75b96c36d6f67: 0 trafień, 69 linii w zakresie, 4 pliki, mode=error, exit 0.
  - git diff --check 5ee88d8276..HEAD: czysto (exit 0).
  - Dowód zielonych pinów: verify-pin-copies niezgodnych=0 (423 pliki); verify-repin-ui2-copies niezgodnych=0; verify-repin-ui3-copies niezgodnych=0 (kopii=11, wyłączeń=316); verify-repin-r4-exclusions niezgodnych=0 (plików=33, wyłączeń=2304); verify-port-completeness bez_wpisu=0.
  - Cargo: nie uruchamiano, nie utworzono CARGO_TARGET_DIR (brak .target do usunięcia).
  - Harnessy DOM/Playwright (tools/dom-harness/*) nie uruchamiano; ich zgodność PL wynika z bramek bajtowych powyżej, nie z uruchomienia.

BLOKADY:
  1. scienceHubSnapshotLogic.ts:139 (pin edb8fb56, pin-manifest). Nakładka wymaga znacznika `// i18n-overlay` w pliku. Znacznik włącza skan widocznego tekstu polskiego (tools/i18n-visible-text.test.mjs, „converted files keep no visible Polish literal outside the allow list”), który wykrywa tam nazwy epok „Brąz”, „Kamień”, „Żelazo” (dane pinu, nie tekst UI do tłumaczenia). Test czerwieni się; bez zmiany allow.json nie da się tego przejść. Wycofano zmianę w tym pliku (git checkout). Decyzja właściciela: (a) dopisać te trzy literały do allow.json z uzasadnieniem (zmiana listy wyjątków), albo (b) zostawić sortowanie w tym pliku jako PL i opisać w osobnym temacie. Nie zrobiono bez tej decyzji.
  2. perfReport.ts:84 (zmiana tylko daty, pin repin-r4). Ten sam mechanizm: plik ma polskie etykiety raportu (poz. 132, osobny temat), więc znacznik włącza skan widocznego tekstu. Wycofano zmianę (git checkout). Decyzja: ta sama co w pkt 1 albo przeniesienie razem z pozycją 132.
  3. Rozbieżność numeracji: 00-dispatch.md ma „RUNDA: 1/5”, a dispatch w zleceniu i dopisek mówią „Runda 2/10” (limit 10 wg decyzji właściciela). Przyjęto 2/10; orkiestrator do potwierdzenia, czy licznik w 00-dispatch.md ma być zaktualizowany (nie zmieniano, to plik tematu).
  4. Odświeżenie widoku po zmianie języka w przeglądarce: niesprawdzone (brak uruchomienia UI).

RUNDY: 2/10 (limit 10 wg decyzji właściciela w sesji D5; r1 zwróciła DECISION_REQUIRED, właściciel rozstrzygnął wariant A w dopisku). Zużyte: 2; ostatni werdykt r1: DECISION_REQUIRED (zrealizowany w r2); decyzja wymagana: pkt 1 i 2 BLOKAD.
NASTĘPNY KROK: Evaluator (zgodnie z obiegiem Operator → Evaluator → Final Control → integracja) sprawdza fb607ac1f7 względem K1–K4 i rozstrzyga pkt 1–2 BLOKAD; po decyzji właściciela ewentualna runda 3 na scienceHubSnapshotLogic.ts i perfReport.ts.
DEPLOY/PUSH: NIE WYKONANO
