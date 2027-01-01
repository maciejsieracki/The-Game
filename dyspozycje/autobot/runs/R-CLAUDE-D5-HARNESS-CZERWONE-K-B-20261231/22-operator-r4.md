# 22-operator-r4 — R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145 — harnessy K-series czerwone na liście wyjątków dom-harness (k06b, k07b, k08c, k08d, k08e, k09a) wpięte w CI po EXIT 0 z jawną tabelą odstępstw, mutacje czerwieni, ze wskazaniem plik:linia.
ZMIANY/COMMIT: Worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-hkb`, gałąź `claude-wip/d5-hkb`, baza HEAD r3 `c7bac978d3`. Commit r4: patrz pole `commit` w StructuredOutput (nowy commit, bez przepisywania historii). Zmienione pliki (allowlista):
- `src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs` — dodano 8 wpisów tabeli dla `run-k08c-praca-pin` (klucze rejestru: `k08c-praca-dobudynkow-round-praca-budynki`, `k08c-praca-dopuli-praca-dobudynkow-nigdy`, `k08c-praca-algorytm-splitpraca-production`, `k08c-praca-dobudynkow-idzie-do-kolejki`, `k08c-praca-dopuli-trafia-do-zapasu`, `k08c-praca-kolejka-pusta-cala-praca`, `k08c-praca-kolejka-zajeta-postep-dobudynk`; loc = `locales/pl/ui-city3.ftl:74-89`). Wszystkie to literały bez zmiennych: `sprawdzTabele()` = [] (klucz rejestru webValue === pin, value === port).
- `src-tauri/frontend-v2/tools/dom-harness/run-k08c-praca-pin.mjs` — podpięcie `applyOdstepstwa` do pinu (tylko wpisy tabeli), kontrola `ods.noDead` (martwe wpisy = FAIL). Oczekiwania i porównania bez zmian.
- `src-tauri/frontend-v2/tools/dom-harness/mutate-k08c-literals.mjs` — naprawa wyboru literału: pomijane są nazwy znaczników HTML (`'div'` w `el('div', …)`). Dotąd mutacja `'div~'` rzucała wyjątek w `el()` → EXIT 2 → NIE_ZMIERZONO (7 mutantów praca). Definicja mutacji dla treści bez zmian.
- `src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json` — usunięto wpis `run-k08c-praca-pin.mjs` (wpięty w CI); uaktualniono `reason` dla k07b, k08d-handel, k08d-wealth, k08e (stan faktyczny, patrz niżej).
- `.github/workflows/frontend-v2.yml` — krok „K-series harnesses B”: dopisany `run-k08c-praca-pin.mjs --pin-dir "$pin_dir"` po `run-k09a-pin` (actionlint EXIT 0).
- Katalog runu: ten plik. Pliki `19-evaluator-r3.md` i `20-obrona-r3.md` zostają nieśledzone (artefakty r3, nie dodane do commita tej rundy).
- Brak zmian w `src/`, `locales/`, `gra/`. Brak zmian w `src-tauri/frontend-v2/src/`.
TESTY:
- PIN: `9b019a7d8` (`git archive gra/src gra/data` → `/tmp/claude-0/s/978716030049/scratchpad/hkb/pin-9b`). Cargo nie używany (brak `.target` do usunięcia). Tauri nie uruchamiano. Brak push/merge/PR.
- Harnessy wpięte w CI (K-series B) i stan po r4:
  - `run-k06b-units` EXIT 0 (wpięty od r3, tabela 3 wpisy).
  - `run-k09a-pin` EXIT 0 (73/73, wpięty od r3, tabela 1 wpis).
  - `run-k08c-praca-pin` EXIT 0 (26/26; PRZED: 20/25 EXIT 1). Wpięty w r4.
- Harnessy nadal czerwone, poza CI (EXIT 1, na liście wyjątków):
  - `run-k07b-units` EXIT 1: 1 z 353 (`src/ui/cityPanel/k07b-p1.ts`, renderSpoleczenstwo [bunt]: pin „Grozi bunt · N tur”, port odmiana). Rejestr `k07b-p1-grozi-bunt-revoltgraceremai-tu` ma webValue będący szablonem `{ $revoltGraceRemai }`.
  - `run-k08d-handel-pin` EXIT 1: 30/36. Różnice (`src/ui/cityPanel/k08d-handel.ts:53`): nazwy z kodu (`handelBrutto`, `handelNetto`, `strataKorupcji`, `cityYieldPerTurn`, `adjustHandelSplit`, `HANDEL_PCT_STEP`, `floor(…)`) oraz odmiana (`Trasy handlowe z budynkiem`). Część wpisów rejestru to szablony z `{ $zmienna }` (`k08d-handel-floor-*`, `k08d-handel-trasy-handlowe-z-budynkiem`, `k08d-handel-premiatrashandlo-*`).
  - `run-k08d-wealth-pin` EXIT 1: 45/53. Szablony `k08d-wealth-*` (`{ $cap }`, `{ $utrzymanieBaza }`, `rownowaga(W)`).
  - `run-k08e-pin` EXIT 1: 41/54. Szablony `k08e-karty-a-osobrazem-osob` (`≈ { $osobRazem } osób`) i `k08e-karty-b-borderradius-pierscieni-wokol` (`+{ $borderRadius } pierścieni wokół miasta`), `k08e-karty-b-*`, `k08e-magazyn-*`.
- Przyczyna wspólna czerwonych (4 harnessy): `tools/dom-harness/k-odstepstwa.mjs` dopasowuje wyłącznie teksty literalne (`sprawdzTabele`: `webValue === pin`). Rozbieżności w szablonach z `{ $zmienna }` i w odmianie liczebnika nie mają jak trafić do tabeli. Wpisy takie wymagają rozszerzenia kontraktu tabeli o dopasowanie szablonu (decyzja, patrz BLOKADY).
- Ustalenie FC r3 pkt 1 „brak wpisu w rejestrze dla +undefined” jest nieprecyzyjne: rejestr ma wpis `k08e-karty-b-borderradius-pierscieni-wokol` (webValue = szablon `+{ $borderRadius } pierścieni wokół miasta`). „undefined” pochodzi z danych atrapy scenariusza (`borderRadius` = undefined), a port odmienia wtedy jako „pierścienia”.
- Podejrzenie defektu portu (do decyzji, NIE naprawione w tej rundzie): k08e `ludnosc.full` / `magazyn.view` — pin „≈ 24 osób”, port „≈ 24 osoby”. Rejestr `k08e-karty-a-osobrazem-osob` ma `[many] osób` dla liczebnika; port daje „osoby” dla wartości 24, więc przekazany selektor liczebnika nie odpowiada wartości wyświetlanej. Wymaga sprawdzenia `k08e-karty-a.ts`/`k08e-magazyn.ts` (przekazywany `osobRazemNum`).
- Mutacje `mutate-k08c-literals.mjs --batch praca` (57 mutantów, po naprawie wyboru literału): ZABITE 55, PRZEŻYŁO 2, NIE_ZMIERZONO 0, EXIT 1. Dwa przeżywające są równoważne:
  - `k08c-praca.ts:46` — `summary.style.cssText = 'font-size:0.88em;margin-bottom:0.35em;~'`: znak `~` po ostatniej deklaracji jest odrzucany przez parser CSS, `cssText` bez zmian.
  - `k08c-praca.ts:129` — mutacja trafia w komentarz (`// … „Podział pracy\"`), nie w kod.
- Mutacje `mutate-k08c-literals.mjs --batch owned` (40 mutantów): ZABITE 19, PRZEŻYŁO 21, NIE_ZMIERZONO 0. Uzasadnienie per linia (żadna z tych linii nie jest wykonywana albo nie wchodzi do porównywanego `innerHTML` w scenariuszach `owned.empty`, `owned.compact`, `purchase.w4`; wszystkie scenariusze mają `getBuiltBuildingIds = []`, `data.units = []`, `isMeCity(0) = true`):
  - `k08b-owned.ts:34` — `mount.classList.add('bld-owned-compact-mount')`: klasa na samym kontenerze, harness porównuje `innerHTML` → nieobserwowalne (luka pomiaru, do domknięcia asercją `classList`).
  - `k08b-owned.ts:37` — literał w komentarzu (`closest('.civ-ux-right')`) → równoważny.
  - `k08b-owned.ts:39` — `detailSide` używane tylko w `appendOwnedBuildingRow` dla zbudowanych budynków; scenariusze mają `built = []` → gałąź nieosiągnięta.
  - `k08b-owned.ts:52` — gałąź `compact && built>0 && totalUpkeep>0` → nieosiągnięta.
  - `k08b-owned.ts:64` — `summary` przy `!compact && built>0` → nieosiągnięta.
  - `k08b-owned.ts:69`, `:71` — `createScrollList` (`scrollFill`/`visibleRows`) — opcje nie podane w scenariuszach, a przy `built=[]` funkcja kończy się wcześniej (`return` w linii 60) → nieosiągnięta.
  - `k08b-owned.ts:78`, `:80` — pętla grup przy `built>0` → nieosiągnięta.
  - `k08b-owned.ts:85` — pusta grupa przy `!compact && built>0` → nieosiągnięta.
  - `k08b-owned.ts:94`, `:95` — gałąź `else` (`built` lub `data` nieobecne) → w scenariuszach `built=[]`, `data≠null` → nieosiągnięta.
  - `k08b-purchase.ts:40`, `:41` — `if (!data)` w callbacku karty szczegółów rekrutacji; karta budowana leniwie (po kliknięciu), harness jej nie wywołuje, a `data≠null` → nieosiągnięta.
  - `k08b-purchase.ts:51` — `if (!data)` przy `data≠null` → nieosiągnięta.
  - `k08b-purchase.ts:53` — gałąź `!isMeCity` → w harnessie `isMeCity(0)=true` → nieosiągnięta.
  - `k08b-purchase.ts:76` — `cls: units.length > 0 ? 'green'` → `units=[]`, gałąź nieosiągnięta.
  - `k08b-purchase.ts:82` — `cls: rqLen > 0 ? 'blue'` → `rqLen=0`, gałąź nieosiągnięta.
  - `k08b-purchase.ts:67`, `:73`, `:79` — ikony `cityPanelChipIcon('res-treasury'|'cp-recruit'|'tb-army', 14)` w `appendTabIndicators` (gałąź `w4`). Próba na prawdziwym pliku (`res-treasury~`, po przywróceniu bajt w bajt): harness EXIT 0, czyli wskaźniki nie wchodzą do porównywanego wyjścia scenariusza `purchase.w4` (626 znaków). Przyczyna w ścieżce `appendTabIndicators` nieustalona w tej rundzie → luka obserwacyjna, do domknięcia scenariuszem z obserwacją wskaźników.
  - Wniosek: żaden z 21 nie jest „bez uzasadnienia”. 2 równoważne/nieobserwowalne (`:34` luka pomiaru, `:37` komentarz), 10 nieosiągniętych w `owned`, 6 nieosiągniętych w `purchase`, 3 luki obserwacyjne (`:67`, `:73`, `:79`). Kryterium „domknąć albo nazwać” spełnione przez nazwanie; domknięcie scenariuszami NIE wykonane.
- Mutacje tekstu (ftl, przywracane bajt w bajt, `restored=True` we wszystkich):
  - `run-k06b-units`: `k06b-garnizon-prawpct-do-100-cap` (tabela) EXIT 1; `k06b-garnizon-brak-hooka-silnika` (tabela) EXIT 1; `k06b-garnizon-auto-przydzial-pol-assignworke` (tabela) EXIT 1; `k06b-garnizon-garnizon-pusty-kliknij-aby` (spoza tabeli) EXIT 1.
  - `run-k09a-pin`: `k09a-tabs-podzial-pracy-niedostepny-brak` (tabela) EXIT 1; `k09a-tabs-brak-danych-spoleczenstwa` (spoza tabeli) EXIT 1.
  - `run-k07a-units` (pin): `k07a-fundament-gracz`, `k07a-fundament-ai` — EXIT 1 (2/2).
  - `run-k06a-wiring`: `k06a-fundament-porzadek` — EXIT 0 (PRZEŻYŁA; próbka jednego klucza, nie domknięte).
  - Mutacje strukturalne `mutate-k06b-units.mjs --pin-dir`: 8/8 ZABITE, EXIT 0.
- Gates (po wszystkich zmianach, na worktree):
  - `node --test tools/*.test.mjs`: 220 testów, pass 215, fail 0, skipped 5.
  - `npm run check`: EXIT 0. `npm run test:i18n`: EXIT 0. `npx tsc --noEmit`: EXIT 0.
  - `actionlint .github/workflows/frontend-v2.yml`: EXIT 0.
  - `node tools/check-dom-harness-ci.mjs`: ok (wpięte w CI 49; poza CI z wpisem 30).
  - `git diff --check`: EXIT 0.
- Nie wykonano w tej rundzie: mutacje tekstu k06a-wiring (tylko próbka 1 klucza, przeżyła), k07a-units tylko 2 klucze; brak mutacji dla wpisów handel/wealth/k08e (harnessy nadal czerwone).

BLOKADY:
1. Cel poz. 145 NIE osiągnięty: 4 z 7 harnessów (k07b-units, k08d-handel-pin, k08d-wealth-pin, k08e-pin) nadal czerwone i poza CI. Blokada techniczna: `k-odstepstwa.mjs` nie obsługuje szablonów Fluent z `{ $zmienna }` ani odmiany liczebnika (kontrakt `sprawdzTabele`: webValue === pin). Wpisy literalne dla tych harnessów nie wystarczają — większość rozbieżności to szablony.
2. Potencjalny defekt portu k08e: odmiana „osoby” dla 24 zamiast „osób” (pin „≈ 24 osób”) — wymaga sprawdzenia `k08e-karty-a.ts`/`k08e-magazyn.ts`, nie wpis tabeli.
3. Owned: 21 przeżyłych uzasadnionych per linia, ale 9 z nich (`:34`, `:67`, `:73`, `:79` oraz 10 nieosiągniętych gałęzi) wymaga dopisania scenariuszy (classList, wskaźniki w `purchase.w4`, gałęzie `built>0`, `!data`, `!isMeCity`, `units>0`, `rqLen>0`). Nie wykonane.
4. Mutacje k06a-wiring i k07a-units: niepełne (1 klucz / 2 klucze).
5. Decyzja do właściciela (nie DECISION_REQUIRED z webem — web nie rozstrzyga kontraktu tooling): czy rozszerzyć `k-odstepstwa.mjs` o dopasowanie szablonów Fluent (`{ $zmienna }` + warianty liczebnika) do wyrenderowanego tekstu, czy zostawić 4 harnessy czerwone z opisem. Bez tej decyzji nie da się domknąć poz. 145 dla k07b/k08d/k08e.
6. Trailery commitu: system zastępuje dispatchową wersję linii `Co-Authored-By: Claude <noreply@anthropic.com>` wpisem `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz linią `Claude-Session` (zgodnie z atrybucją sesji). Do potwierdzenia.

RUNDY: 4/10 (limit 10 nieosiągnięty; pozostało 6)
NASTĘPNY KROK: Runda 5: (a) decyzja właściciela z BLOKADY 5 (szablony w tabeli); (b) po decyzji: wpisy szablonowe dla k07b, k08d-handel, k08d-wealth, k08e z weryfikacją `webValue`; (c) zbadać `osoby` vs `osób` w k08e (defekt portu lub zmiana zakresu); (d) owned: scenariusze dla luk z BLOKADY 3; (e) mutacje k06a-wiring i k07a-units pełne; (f) po EXIT 0 wpiąć i usunąć wpisy z exceptions. Orkiestrator integruje; READY_FOR_DEPLOY nie wystawiony.
DEPLOY/PUSH: NIE WYKONANO
