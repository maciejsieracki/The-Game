# 10-operator-r1 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
BAZA: 772bb221774de88dd4a098aa1a9beb4f0e0cc8ba (gałąź poz. 26 / D5 en-gb)
GAŁĄŹ / WORKTREE: claude-wip/d5-en-przeglad-2, /tmp/claude-0/s/978716030049/scratchpad/wt-en-przeglad-2 (nie usuwany)
ZMIANY/COMMIT:
- `e91dc1b0a` — kod i locales: poprawki terminów i odmiany, odmiana „budynków”, aria mapy przez `ariaLabel`, aktualizacja oczekiwanych tekstów w testach, wpisy allow-list, ledger r4 i manifest ui3 (sha/bytes portu empireDetailPanel.ts).
- `a710efe7f` — wyjątki `tools/i18n/kod-en-dopuszczenia.tsv` (dwa dokładne wiersze z polskim literałem klucza valueLabel) i komentarz w teście r4 po angielsku.
- commit tego raportu i tsv `20-przeglad-r1.tsv` (SHA w odpowiedzi do orkiestratora).
- Allowlista: locales/en/*, locales/pl/ui-empire.ftl + ui-values.ftl (tylko P3 i dodanie kluczy liczebnika), src/ui/empireDetailPanel.ts (jedna linia + brak nowych importów), src/ui/i18nValues.ts (3 klucze KEYS), src/rendering/visibleMapSvg.ts (+ test), testy i manifesty z uzasadnieniem. Rust, workflow i gra/ nietknięte.

## 1. Zakres i wynik kryteriów

- P1 (tsv każdy klucz, liczby na plik): NIE SPEŁNIONE w tej rundzie. Ręcznie przejrzane (z oceną w tsv lub bez zmian po odczycie): 1100 z 5060 kluczy EN:
  battle-end 27, battle-panels 21, city-attack 9, common 69, menu 3, newgame 186, session 106, ui-b4 50, ui-cards 168, ui-errors 22, ui-hud 168, ui-misc3 88, ui-notices 73, ui-panels3 66, ui-shared 3, ui-values 41.
  NIE przejrzane ręcznie (3960): ui-city 654, ui-city3 576, ui-city2 564, ui-empire 524, ui-diplomacy 462, ui-cards2 315, ui-panels 242, ui-panels2 233, ui-city-panel 28, data.ftl 362 (EN bez PL — PL to dane, zgodnie z komentarzem w data.ftl).
  Tsv `20-przeglad-r1.tsv` zawiera wiersze tylko dla kluczy zmienionych i oznaczonych jako otwarte; nie ma wierszy „dobrze” dla nieprzeczytanych kluczy (zgodnie z regułą przeciw samooszukiwaniu).
- P2 (błędy sensu, urwane zdania, złe terminy): CZĘŚCIOWO. Naprawione: patrz sekcja 2. Przegląd automatyczny całego zbioru EN (5060 wartości): znaki PL w EN 0; niedomknięte nawiasy/cudzysłowy 0; polskie słowa w EN 0 (1 fałszywy alarm — zmienna `$budynkiNum`); wiszące spójniki na końcu — przeczytane, to fragmenty łączone z placeholderami, bez błędu; liczebnik bez selektora — 4 klucze, 3 naprawione (sekcja 2), 1 otwarte (`cac-garrison-units`, sekcja 5).
- P3 (przykłady z wyzwalacza): WYKONANE z jednym odstępstwem.
  - „1 budynki” (empireDetailPanel.ts:1191, edpl-budynki): PL/EN odmiana po liczbie przez valueLabel (`budynek` / `budynki` / `budynków`, wzorem miastoCountWord), klucz `edpl-budynki` usunięty z PL i EN. Konsekwencja: web (pin 9b019a7d8) pokazuje „budynki” dla każdej liczby, więc harness ui3c widzi 4 różnice (sekcja 4).
  - „+N handel” (edpl-handel-handel): EN „+{ $handel } from trade”. PL ZOSTAJE „+{ $handel } handel” — zgodne z pinem web (07d2fbd72, empireDetailPanel.ts:1152). Zmiana PL wymagałaby przeliczenia ledgera r4 i manifestu; odstępstwo opisane, do decyzji w rundzie 2.
  - aria-label mapy (visibleMapSvg.ts:23): twardy polski tekst usunięty; renderer przyjmuje `ariaLabel` od wywołującego, main.ts ustawia go przez `t('session-map-aria')` (jak dotąd). Test visibleMapSvg zaktualizowany do pola ariaLabel.
- P4 (zmienne, znaczniki, liczba form bez zmian): SPEŁNIONE dla zmienionych kluczy (zmienne bez zmian; `ng-epoch-civ-count`, `k06b-garnizon-*` — wyłącznie tekst stały zmieniony; nowe klucze `val-building-*` mają tę samą liczbę form w PL i EN). Testy parytetu (`test:i18n` 7/7, `i18n-parity`) zielone.
- P5 (słowniczek ~40 pojęć): CZĘŚCIOWO — patrz sekcja 3.
- P6 (strażnik pisowni z poz. 26, testy i18n zielone, oczekiwane teksty zaktualizowane): SPEŁNIONE — szczegóły w sekcji 4.
- P7 (CI po pushu przez dział): NIE WYKONANO (nie jest powodem DECISION_REQUIRED).

## 2. Zmiany (sens, terminy, odmiana)

| plik | klucz | przed (EN) | po (EN) | powód |
|---|---|---|---|---|
| battle-panels | bpan-storm-points | Assault points | Storm points | termin szturm = Storm (12 trafień wobec 4 Assault) |
| battle-panels | bpan-breach-hint | An assault through the breach… | A storm through the breach… | jw. |
| ui-cards2 | smpl-milicja-przy-szturmie / smpl-szturm | Militia during assault / Assault | Militia during storm / Storm | jw. |
| ui-city2 | k06b-garnizon-garnizon-count-jedn-w(-2) | „{ $count } units in the city” | „units in the city: { $count }” | „1 units”; zmienne bez zmian |
| ui-city2 | k06b-garnizon-klik-ppm-przypisuje-pracownika | assigns a worker on a hex | assigns a worker to a hex | sens |
| newgame | ng-epoch-civ-count | { $count } civs | { $count } civ(s) | „1 civs”; PL „cyw.” bez zmian |
| ui-panels | pow-col-work | Work | Labour | PL „Praca” = Labour (111 trafień) |
| ui-cards | ttvw-brak-przychodu-nauki, ttvw-w-trakcie-pierscien-postepu | Research income / Research chip | Science income / Science chip | PL „Nauki”, „chip Nauki” |
| ui-empire | edpl-bank-nauki-imperium | imperial research bank | imperial science bank | PL „bank nauki imperium” |
| ui-cards | hctp-zywnosc-praca-podatek-ekonomia | Lumber mill | Sawmill | Tartak = Sawmill (common.ftl) |
| ui-cards, ui-empire, ui-misc3, ui-diplomacy | 9 kluczy PN | PN / PN/turn / Accept in PN | SP / SP/turn / Accept in SP | PN = Punkty Nauki; EN już używał „SP” (edpl-pn, shhd-pn-t) |
| ui-cards, ui-hud, ui-panels2 | spr-epoka-2, ttvw-epoka, hd-epoka, tdne-epoka | Age / Age: | Era / Era: | Epoka: „Era” 20 trafień wobec „Age” 12; nazwy Stone/Bronze/Iron Age zostają |
| ui-empire | edpl-handel-handel | +{ $handel } trade | +{ $handel } from trade | PL bez zmian (pin) |

## 3. Słowniczek (P5, wybrane EN; liczby = trafienia w wartościach EN przed zmianą)

Praca → Labour (111); Porządek → Order (40); Skarbiec → Treasury (66); Zamożność → Wealth (47+35); Relacja → Relations (31); Cud → Wonder (8); Tura → turn (275+48); Heks → hex (53); Kafel → tile (73); Mur → wall (21); Oblężenie → siege (26), OBLEGAJ → BESIEGE; Szturm → Storm (12; odrzucone: Assault 4); Pieniądz → Money (36; „Money pts”); PN (Punkty Nauki) → SP; PW (punkty wymiany) → PW (zdefiniowane w dabe-exchange-tooltip, bez zmian); Nauka (zasób) → Science (108); Badania → Research (60, „koszt nauki” = Research cost); Wpływ do puli → inflow (11); Wpływy → income (51); Utrzymanie → upkeep (70); Szczęście → Happiness (75); Zadowoleni → content (4); Wiara → faith (19); Religia → Religion (64); Kultura → Culture (94); Armia → Army (69); Pula → pool (169); Podatek → Tax; Spichlerz → Granary; Spichlerz Królewski → Royal Granary; Kamieniołom → Quarry; Tartak → Sawmill; Epoka → Era (odrzucone: Age 12, nazwy epok zostają); Miasto-państwo → city-state; Cywilizacja → civilisation (EN-GB).
Odrzucone warianty z liczbą zmian: Assault → Storm (4), Lumber mill → Sawmill (1), Work → Labour (1), Research (dla zasobu Nauka) → Science (7), Age → Era (4 klucze), PN → SP (11 wystąpień, 8 kluczy), trade (dla +N handel) → from trade (1).

## 4. Bramki i pomiary (PRZED / PO)

PRZED (baza 772bb221): 5060 kluczy EN, 4698 PL; trzy przykłady z wyzwalacza potwierdzone; EN z PN: 11; Age/Era: 12/20; Storm/Assault: 4 Assault / 8 Storm; „1 civs”, „1 units”, „1 budynki” obecne.
PO (e91dc1b0a + a710efe7f): PN w EN: 0; Age w etykietach epok: 0 (4 zmienione); Assault w EN: 0; „civs”/„units” bez selektora: 1 (cac-garrison-units, otwarte); znaki PL w EN: 0.

| bramka | wynik |
|---|---|
| npm ci (src-tauri/frontend-v2) | RC 0 |
| npm run typecheck | RC 0 |
| npm run typecheck:harness | RC 0 |
| npm run check | RC 0 (po ostatnim commicie) |
| npm run test:i18n | 7/7 pass |
| npm run harness:i18n | WYNIK: PASS |
| npm run harness:i18n:mutate | RC 0; M31, M32 CZERWONE (oczekiwane) |
| npm run harness:newgame | RC 0; oczekiwane=139 known_bug=6 nieoczekiwane=0 nieaktualne=0 |
| node --test wszystkich 80 plików *.test.mjs (src, tools) | 80/80 RC 0 (przebieg 5 min 51 s; ostatni przebieg po commicie e91dc1b0a; a710efe7f zmienia tylko listę wyjątków i komentarz) |
| repin ui2c (web git archive 9b019a7d8 gra/src gra/data, poza repo) | RC 0; różnic 0; 752 wektory |
| repin ui3b | RC 0; różnic 0; BAZA-ODSTEPSTW 39/39, nieoczekiwanych 0 |
| repin ui3d | RC 0; różnic 0; 282 kroki |
| repin ui3c | RC 1; różnic 4 (grupa emp: web „12 budynki”, port „12 budynków”, 4 wiersze — zamierzona zmiana P3, patrz sekcja 5) |
| verify-repin-r4-exclusions / verify-repin-ui3-copies | niezgodnych 0 (ledger r4: onlyPort 181→183, wyłączeń 2296→2298; sha/bytes portu zaktualizowane w obu manifestach z uzasadnieniem) |
| cargo +1.100.1 test --locked (rust-port/i18n) | NIE WYKONANO — toolchain 1.100.1 niezainstalowany (dostępne 1.87, 1.88, 1.94, 1.95, stable); Rust nie zmieniany |
| git diff --check | RC 0 |
| tools/i18n/check-new-code-en.mjs --mode error --base 772bb221 | 0 trafień, 2 dopuszczone wpisami kod-en-dopuszczenia.tsv z powodem |
| CI po pushu (P7) | NIE WYKONANO |

Uwagi do czasów: bramki odpalane równolegle z innymi tematami na 4 rdzeniach; porównywalny jest czas user (sweep: user 4 min 12 s).

## 5. Odstępstwa, ryzyka, blokady

- ui3c czerwony (4 różnice, grupa emp): zamierzona zmiana P3. Harness ui3c nie ma bazy odstępstw (ui3b ma `expected-repin-ui3b-diffs.json`). Do rozstrzygnięcia w rundzie 2: dopisać bazę dla ui3c z uzasadnieniem albo cofnąć odmianę budynków. Nie zmieniałem harnessu bez decyzji.
- PL „+N handel” zostaje (pin web). Zmiana PL wymaga przeliczenia ledgera r4 (linia empireDetailPanel.ts) i zgody na odstępstwo od weba.
- `cac-garrison-units` (ui-notices, „{""} units”): tekst składany w src/ui/cityAttackChoice.ts:183 (`t('cac-garrison-count') + String(garnizon) + t('cac-garrison-units')`) — „1 units” wymaga zmiany wywołania (poza zakresem samych locales); OTWARTE.
- PL-only błędy poza zakresem P3 (nie zmieniane): ui-cards `spr-nie-udalo-sie-odswiezyc` („Nie udalo sie odswiezyc…”, brak znaków), newgame `ng-epoch-zelazo-flavor` („potezne”). OTWARTE, decyzja właściciela (PL zmienia się tylko dla P3).
- Ledger r4 i manifest ui3: sha/bytes portu empireDetailPanel.ts i jedna para wpisów onlyPort (+ nowa linia wywołania, − linia web) — zmiana wymuszona przez jedną zmienioną linię; wpis z uzasadnieniem w reason.uzasadnienia.tekst_i18n.
- Atrybucja commitów: użyto trailera z nagłówka atrybucji sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` + `Claude-Session`), a nie dosłownego `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu — rozbieżność do rozstrzygnięcia przez orkiestratora.
- Brak Rust, workflow, gra/, WERSJE.md; brak push, merge, PR.

## 6. Wnioski dla rundy 2 (ten sam TEMAT, ten sam worktree)

1. Dokończyć P1: wiersz tsv z oceną dla każdego z 3960 nieprzejrzanych kluczy (kolejność: ui-city, ui-city2, ui-city3, ui-empire, ui-diplomacy, ui-panels, ui-panels2, ui-cards2, ui-city-panel, data.ftl), z liczbami na plik.
2. Rozstrzygnąć: baza odstępstw ui3c (4 różnice „budynki”); PL „+N handel”; `cac-garrison-units` (zmiana wywołania w cityAttackChoice.ts).
3. Po P1: dopisać słowniczek do ok. 40 pojęć (sekcja 3 to 30 z 40) i ponownie zmierzyć PRZED/PO.
4. CI po pushu prowadzi dział — NIE WYKONANO.

RUNDY: 1/5 (ostatni werdykt: brak — pierwsza runda; FAIL z powodu niedokończonego P1 i czerwonego ui3c)
NASTĘPNY KROK: Operator runda 2 (ten sam ID, ta sama gałąź i worktree) → Evaluator → Final Control; przed tym decyzja właściciela w sprawie ui3c i PL „+N handel”.
DEPLOY/PUSH: NIE WYKONANO
