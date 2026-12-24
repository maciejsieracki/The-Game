# 20-obrona-r3 — R-CLAUDE-D5-I18N-PIN-RESZTA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PIN-RESZTA-20261223
GOAL: każdy plik portu będący adaptacją pliku z weba ma bramkę: różnice wobec przypiętego weba są policzone i uzasadnione, a nowa różnica bez wpisu czerwieni `npm run check`.
ZMIANY/COMMIT: baza rundy: 114bf86f3 (HEAD przed obroną). Zmienione pliki (allowlista: tools/verify-repin-*.mjs i ich testy):
- `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.mjs` (M): nowa funkcja `importBlockCounts` (l. 321, liczność linii w blokach `import { … } from`), nowa `importCountBlad` (l. 350-370, liczność gołych „Nazwa,” w klasie IMP- po obu listach wpisów portDomUI3B: onlyPort + odziedziczone, dla „+” port minus web, dla „−” web minus port), wywołanie w pętli pliku (l. 470-471, przed `pmwL`). Presence-check `trescBlad` (l. 329-348) bez zmian.
- `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs` (M): nowy test M24 (l. 507-530) — linia ciała zdublowana jako import po obu stronach.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/20-obrona-r3.md` (A): ten raport.
Nie zmieniono: src/, locales/, gra/, workflow, package.json, tools/*.json, pozostałe runs/ (untracked 11-, 13-, 15-, 17-, 19- nie są dodawane do commita). Cargo: nie dotyczy (brak zmian w Rust), nie utworzono CARGO_TARGET_DIR.

## ODPOWIEDZI NA ZARZUTY EVALUATORA R3 (19-evaluator-r3.md)

### Zarzut 1 [nit, latentne] — PRZYJMUJĘ
- Fakt: `verify-repin-ui3-copies.mjs` sprawdzał gołe „Nazwa,” w klasie IMP- wyłącznie przez obecność w bloku importu (`importBlockLines(t).has(key)`), bez liczności. Reguła r4 była już liczbowa.
- Poprawka: dodano liczność w ui3 (wzór z r4 `importBlockCounts`): dla każdej linii ze znakiem wpisy w klasie IMP- (onlyPort + odziedziczone łącznie) muszą mieścić się w nadmiarze wystąpień w blokach importu: „+” → `bp(t) − bw(t)`, „−” → `bw(t) − bp(t)` (dolne ograniczenie 0). Kod: `tools/verify-repin-ui3-copies.mjs` l. 321 (`importBlockCounts`), l. 350-370 (`importCountBlad`), l. 470-471 (wywołanie przed `pmwL`). Komunikat: `KLASA-TREŚĆ <plik> (portDomUI3B): specyfikator „X” (+) wpisany N raz(y) w klasie IMP-, a nadmiarowych wystąpień w blokach import { … } jest M`.
- Test negatywny: `tools/verify-repin-ui3-copies.test.mjs` M24 (l. 507-530). Kopia drzewa, w `newGameFlow.ts` wpis `+` klasy PORT-kod-lokalny zamieniony na `  aiCivSelectionCap,` w klasie IMP-dto-zamiast-game. Linia stoi raz w bloku importu portu i raz w bloku importu weba (pin 9b019a7d8, zmierzone: `bp=1, bw=1`), więc kontrola obecności przepuszcza wpis (asercja: brak „nie jest linią importu”), a liczność go odrzuca: `specyfikator „aiCivSelectionCap,” (+) wpisany 1 raz(y) … jest 0`.
- Dowód wykonania:
  - M24 na poprawionym kodzie: pass 1/1.
  - Mutacja (wywołanie `importCountBlad` wyłączone, plik przywrócony z kopii i `cmp` zgodny): M24 fail 1/1, czyli test rzeczywiście zależy od liczności.
  - Po przywróceniu M24 pass 1/1.
  - Pełny `node --test tools/verify-repin-ui3-copies.test.mjs`: 25/25 pass (48 s realnego czasu, 34.6 s CPU user).
  - Realny drzewo: `node tools/verify-repin-ui3-copies.mjs` rc 0 (`pin=9b019a7d8 kopii=12 … niezgodnych=0`; `portDomUI3B plików=5 web_sprawdzone=5 delta_sprawdzone=5`). Wszystkie 21 wpisów „+” z gołym specyfikatorem IMP- przechodzą też licznością, zgodnie z oceną Evaluatora.
  - `npm run check` rc 0 (log: `…/scratchpad/check-r3.log`): verify-port-completeness `src=268 z_odpowiednikiem_w_webie=123 bez_wpisu=0 wyjątków=1`, verify-repin-r4-exclusions `wyłączeń=2204 niezgodnych=0`.
  - `git diff --check`: rc 0.
- Uwaga o zakresie: gdy weba nie ma (`--no-git` bez `--web-dir`), liczność nie jest liczona (`continue` przed `importCountBlad`). Tak samo jak DELTA w tym trybie (NIE_ZMIERZONO). Presence-check dla „−” nadal zgłasza brak źródła, więc tryb bez weba nie przechodzi po cichu dla linii „−”. Dla „+” w tym trybie tylko obecność w porcie; liczność wymaga weba.

### Zarzut 2 [pre_existing, poza zakresem tej rundy, nie blokuje] — PRZYJMUJĘ (jawne odnotowanie; próby nie wykonano)
- Fakt zweryfikowany w `tools/repin-r4-exclusions.json` (pole `reason.uzasadnienia`, klasy `reason.klasy`): dla 7 klas bazowych nie ma deklaracji „PRÓBA 20” (sprawdzone: `'PRÓBA' in uzasadnienie` = False, także w całym rekordzie pliku):
  - `src/ui/diplomacyAudience.ts`: komentarze=45, importy=45 (pin 86d510c6, sekcja `repin-ui2-manifest.json:overlayPd`);
  - `src/ui/empireDetailPanel.ts`: komentarze=46 (pin 9b019a7d8, sekcja `repin-ui3-manifest.json:portDomUI3C.files`);
  - `src/ui/hexContextTooltip.ts`: komentarze=106, importy=50, wyrazenie_logiki_web=76, wywolanie_logiki_web=63 (ta sama sekcja).
- Klasy nowych wpisów tej partii (`diplomacyAcceptanceBalance.ts`, `diplomacyTradeBasket.ts`, `unitMiniPreview.ts`) mają „PRÓBA 20” (zgodnie z regułą dispatchu), więc luka dotyczy wyłącznie klas bazowych z wcześniejszych tematów.
- Decyzja w tej rundzie: NIE wykonuję próby 20 dla tych 7 klas. Powody: około 140 linii do ręcznego sprawdzenia z kodem weba, a wcześniejsze próby w repo nie mają odtwarzalnego seeda (obrona nie ma tu innego sposobu obejścia). Zgodnie z dopuszczoną w ocenie alternatywą odnotowuję lukę jawnie: w tym raporcie (sekcja BLOKADY) oraz tu. Te 7 klas NIE należy traktować jako sprawdzone próbą. Wykonanie prób jest osobnym tematem do decyzji orkiestratora (zakres: 4 pliki wymienione wyżej).

## TESTY (dokładnie)
- `node tools/verify-repin-ui3-copies.mjs` (realne drzewo): rc 0.
- `node --test --test-name-pattern='M24' tools/verify-repin-ui3-copies.test.mjs`: 1/1 pass. Z mutacją wyłączającą liczność: 0/1 (fail). Po przywróceniu: 1/1 pass.
- `node --test tools/verify-repin-ui3-copies.test.mjs`: 25/25 pass.
- `npm run check`: rc 0 (wszystkie kroki łańcucha, w tym verify-port-completeness i verify-repin-r4-exclusions).
- `git diff --check`: rc 0.
- Nie uruchomiono (świadomie): harnessy Playwright, `npm run test:i18n`, typecheck, cargo. Powód: zmiana dotyczy wyłącznie skryptu weryfikacyjnego w `tools/` i jego testu, nie src/ ani kodu uruchomieniowego. Bramki z ev r3 dla kodu src/ (rc 0) pozostają aktualne, bo src/ się nie zmienił.
- Czas i CPU: test ui3 48 s realnego / 34.6 s CPU user (przy równoległym obciążeniu rdzeni).
- K6 (CI na gałęzi): NIE WYKONANO.

## BLOKADY
- K6 (CI na gałęzi): wymaga pusha przez dział. NIE WYKONANO.
- Próba 20 dla 7 klas bazowych (zarzut 2): NIEWYKONANA, jawnie odnotowana powyżej. Do decyzji orkiestratora, czy osobny temat.
- Decyzja działu (ustalenie 6 rundy 2, z ev r3): podpięcie `npm run check` (w tym verify-port-completeness) do CI. Żaden plik w `.github/workflows` nie uruchamia `npm run check` ani verify-* z tools/. DO DECYZJI CZŁOWIEKA.
- Ustalenie 7 rundy 2 (`collectCovered` liczy wzmiankę w dowolnym `tools/*.json` jako pokrycie): odnotowane, bez zmiany kodu, poza zakresem tej rundy.
- Rozbieżność trailera: dispatch żąda dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`; nagłówek atrybucji sesji żąda `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto wariantu z nagłówka atrybucji (jak w rundach 1 i 2); linia `Claude-Session` jest identyczna. Do potwierdzenia przez orkiestratora.
- Pozostałe otwarte pozycje K4 (282 wiersze KANDYDAT-K4) z `14-operator-r2.md` / `k4-kandydaci.txt`: bez zmian w tej rundzie.

RUNDY: 3/5. Poprzedni werdykt Evaluatora r3: PASS-WITH-NOTES (zarzuty 1 i 2). Ta runda: zarzut 1 naprawiony z testem, zarzut 2 odnotowany jawnie.

NASTĘPNY KROK: Evaluator rundy 3 (ten sam ID) sprawdza poprawkę liczności i test M24 oraz odnotowanie luki prób; następnie Final Control rundy 3 z tym samym ID. Integracja wyłącznie przez orkiestratora po Final Control. Dział: K6 i decyzja o podpięciu `npm run check` do CI; orkiestrator: decyzja o osobnym temacie prób dla 7 klas.

DEPLOY/PUSH: NIE WYKONANO
