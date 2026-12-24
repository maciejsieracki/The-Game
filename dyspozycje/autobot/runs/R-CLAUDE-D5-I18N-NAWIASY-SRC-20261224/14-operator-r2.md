# 14-operator-r2 — R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224
GOAL: całe zdanie z interpunkcją jest w jednym kluczu; w PL gracz widzi ten sam tekst co przed zmianą; w EN pełne angielskie zdania; strażnik nawiasów czerwieni się na bazie; manifesty i ledgery zgodne (N1–N7 z 00-dispatch).
PUNKT STARTOWY: 2aae1398776b7b1dec0653a6156d1f98fe90dd51 (gałąź claude-wip/d5-nawiasy-src, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-nawiasy-src).
COMMIT: ostatni commit na gałęzi claude-wip/d5-nawiasy-src (ten raport jest jego częścią); poprzedzony merge b3404b48c (origin/rust-port-wip/civ3-claude-20261220 @ 5989725d4, bez konfliktów). Nie pushowano, nie mergowano do wip, bez PR.

## 0. Wynik

- `npm run check` = 0 (wszystkie weryfikatory: pin-copies, ui2, ui3, r4, port-completeness, no-logic-imports).
- Wszystkie *.test.mjs zielone: node --test 78 plików, 722 testy, pass 721, fail 0, skipped 1 (`measurement … SKIP on demand`, z pliku bez zmian).
- repin-ui2c / repin-ui3b / repin-ui3c / repin-ui3d: różnic=0 (web = git archive 9b019a7d8 gra/src gra/data, katalog poza repo).
- harness:i18n PASS; harness:i18n:mutate: 32 mutanty, wszystkie CZERWONE zgodnie z oczekiwaniem; typecheck, typecheck:harness, test:i18n, harness:newgame: rc 0.
- git diff --check: czysto.
- Finalny przebieg bramek (check, typecheck, typecheck:harness, test:i18n, node --test, repin-ui2c/3b/3c/3d, harness:newgame, harness:i18n) wykonany na końcowym kodzie tej rundy; harness:i18n:mutate uruchomiono przed ostatnimi commitami zawierającymi wyłącznie komentarze i dane weryfikatorów (32/32 czerwone, oczekiwane).
- Dwa punkty dopisku wymagały odstępstwa od sformułowania dispatchu (sekcja 3): dispatch zakładał, że jedno wywołanie t() zapisane w dwóch liniach da w porcie dwie linie po odwróceniu nakładki. Tak nie jest (dowód w sekcji 3.1). Zachowano wymóg 1:1 i niezmienione weryfikatory logiki, ale dane podstawień w weryfikatorach zostały rozszerzone.

## 1. Punkt startowy i merge

- Pobrano origin/rust-port-wip/civ3-claude-20261220 (66 commitów, 99 plików); dopisek pkt 5 wykonany jako `git merge --no-ff origin/rust-port-wip/civ3-claude-20261220` w worktree tematu. Scalenie czysto, bez konfliktów w locales/ i manifeście (merge base 305c800a7 = baza tematu). Commit merge: b3404b48c.
- Na scalonym drzewie najpierw zmierzono stan: verify-pin-copies 2 niezgodne, ui2 3, ui3 14, r4 18 (wcześniej: 2/4/14/18 z r1, zmiany wip nie wpłynęły na te weryfikatory).

## 2. Realizacja dopisku (punkty 1–7)

1. Kopie pinu (powerOverlayHud.ts, cityCaptureNotice.ts, armyMergePanel.ts) — PRZENIESIONE, nie wykreślone. Wpisy usunięte z `tools/pin-manifest.json` (2) i `tools/repin-ui3-manifest.json` `files` (armyMergePanel); dodane do `repin-ui3-manifest.json` `overlayDomPorts.files` z `sha256`/`bytes` = bajty po odwróceniu nakładki, `webSha256`/`webBytes` = `git show 9b019a7d8:gra/src/...`, `onlyPort` = wielozbiór port−web (linia po linii, ze znakiem), `reason.klasy = {tekst_i18n: n}` i uzasadnienie klasy (≥40 znaków). Sekcja overlayDomPorts porównuje cały plik przez sha (SHA) i port−web (DIFF), więc reszta pliku nadal jest pilnowana z pinem.
   - Mutacja (dowód): w każdym z trzech plików zmieniono jedną niezwiązaną linię (dopisek `/*mut*/`); `node tools/verify-repin-ui3-copies.mjs` → rc 1 (SHA z nazwą pliku), pliki przywrócone z kopii, po przywróceniu rc 0.
   - Wykreślenie z `files` nie jest „cichym” wyjęciem z kontroli: plik nadal jest w sekcji, która go sprawdza.
2. K-bloki k06b / k07a / k07b — zmieniono strukturę portu, a nie weryfikator logiki. Szczegóły i dowód dla premisy w sekcji 3.1. Wynik: `verify-repin-ui2-copies` niezgodnych=0 (K-bloki 37 plików, 323 zakresy, 21 bramek treści; w tym k06b, k07a, k07b, k08e-magazyn/karty-a/karty-b/topbar).
3. Manifesty ui3 i r4 — uzupełnione: sha/bytes portów (portDomUI3C: buildModeHud, empireDetailPanel, hexContextTooltip; armyStackHud portDomUI3B; overlayDomPorts: postBattleSummary, saveLoadDialog, unitCardStatus); listy wyłączeń i klasy wyliczone z wyjścia weryfikatorów i każda nowa linia sklasyfikowana (sekcja 5). Liczby w testach zaktualizowane do stanu faktycznego (sekcja 4.2).
4. Stałe PW_EXCHANGE_TOOLTIP i RELATION_DEAL_TOOLTIP — odstępstwo od N3 zostaje, bez zmiany nakładki i bez zmiany tekstu. Przy obu stałych dodano komentarz po angielsku (NOT DRAWN): widoczna podpowiedź idzie przez klucze dabe-exchange-tooltip / dabe-relation-tooltip (PL i EN w locales/), a stałe są kotwicą porównania dla harnessu (run.mjs:372-373) i nakładki. Komentarze są w ledgerze r4 (klasa komentarze, 10 linii netto).
5. Scalenie wip — wykonane przed pomiarem końcowym (sekcja 1).
6. Wynik końcowy — patrz sekcja 0 (check 0, *.test.mjs zielone, repin ui2c/3b/3c/3d różnic=0, harness:i18n i harness:i18n:mutate zielone).
7. Tabela PL → EN zmienionych kluczy — na końcu raportu (sekcja 7), pełna: 47 zmienionych, 1 nowy (hctp-yield-detail), 30 usuniętych, EN i PL po zmianie. Od r1 do r2 nie zmieniono żadnej wartości klucza w locales/ (zmiany locales z wip dotyczą innych kluczy, ui-diplomacy.ftl).

## 3. Odstępstwa i ustalenia

### 3.1. Jedno t() w dwóch liniach nie daje dwóch linii po odwróceniu nakładki (dowód)

Dispatch zakładał: „jedno wywołanie t() zapisane w dwóch liniach, żeby wystarczyły zwykłe podstawienia 1:1”. Sprawdzono to na wejściu `tools/i18n-overlay.mjs` (reverseI18n) z wieloliniowym wywołaniem:

```
promote.title =
    `${t('k06b-kolejki-ustaw-jako-aktualnie-budowane', { nazwa: String(front.nazwa) })} ` +
    `${t('k06b-kolejki-zebrana-praca-nazwa-postep', {
      nazwa: String(front.nazwa), postep: ..., koszt: String(front.koszt) })}`;
```
Wynik odwrócenia: jedna linia `` `(zebrana Praca „…": …elementu)` `` — reverseCalls podmienia całe wywołanie (od `${` do `}`) jednym łańcuchem, więc znak nowej linii ze źródła znika. Pin ma w tym miejscu dwie linie literałów (`… wróci na front, ` + / `gdy ten element … elementu)`;`), a klucz musi zostać jeden (N1). Nie da się więc uzyskać dwóch linii portu z jednego klucza bez rozbicia zdania na dwa klucze (sprzeczne z N1) albo bez literału PL w kodzie (sprzeczne z celem zadania). Weryfikatory K-bloków są 1:1 linia→linia (per linia, nie multi-line jak k08e-subs K08E-Z18), więc przy zachowaniu „Weryfikatora nie zmieniaj” pozostaje podstawienie struktury portu.

Zastosowano najbliższe rozwiązanie spełniające 1:1 bez zmiany logiki weryfikatora i bez rozbijania klucza:
- k06b (`src/ui/cityPanel/k06b-kolejki.ts`, promote.title): tablica dwóch części `[ ustaw…, zebrana… ].join('')` — 4 linie pinu ↔ 4 linie portu. Dane podstawień: 4 wpisy LINE_SUBS w `tools/dom-harness/verify-k06b-copies.mjs` (blok 8555-8687).
- k07a (`src/ui/cityPanel/k07a-fundament.ts`, wplyw-do-puli): spacja jako osobna linia `? ' ' +` i `t(…)` w następnej linii — 2 linie pinu ↔ 2 linie portu. Dane: 2 wpisy LINE_SUBS w `tools/dom-harness/k07a-subs.mjs` (blok 10755-10921).
- k07b (`src/ui/cityPanel/k07b-p1.ts:507`, za-malo-zlota): pin ma konkatenację `'Za malo zlota (' + skarb + '/' + koszt + ')'`, port po odwróceniu ma szablon. Verifier k07b nie ma LINE_SUBS, tylko reguły nazw (K07B_RENAMES); dodano regułę K07B-Z5 (regex na linii pinu) w `tools/dom-harness/verify-k07b-copies.mjs`. Treść PL identyczna (N2).
- Wszystkie trzy zmiany są tekstowo równoważne poprzedniemu kodowi (zweryfikowane przez odwrócenie nakładki i przez N2, sekcja 4.3).
- Rekomendacja na przyszłość (decyzja Final Control, nie r2): dać verify-k06b/k07a/k07b obsługę wieloliniowego `from` tak jak k08e-subs (K08E-Z18), wtedy te trzy podstawienia wrócą do naturalnej postaci kodu. To jest zmiana weryfikatora, której r2 świadomie nie wykonał.

### 3.2. Zmiany danych weryfikatorów (nie logiki)

- `tools/dom-harness/verify-k06b-copies.mjs`: +4 wpisy LINE_SUBS (K06B, blok 8555-8687).
- `tools/dom-harness/k07a-subs.mjs`: +2 wpisy LINE_SUBS (blok 10755-10921).
- `tools/dom-harness/verify-k07b-copies.mjs`: +1 reguła w K07B_RENAMES (K07B-Z5).
- Logika żadnego weryfikatora nie została zmieniona. Każdy nowy wpis ma pole `why` (po angielsku) i komentarz z powodem.
- Literały PL przepisane z pinu (pola from/to) są oznaczone markerem `// i18n-allow: …` w tej samej linii (mechanizm check-new-code-en: 6 linii = k06b 4, k07a 2); w testach ui3 dwa regexy dopasowujące polskie komunikaty weryfikatora mają ten sam marker.

### 3.3. Atrybucja commita

Commit tematu i ten raport są podpisane atrybucją systemową (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`), a nie wariantem `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Ta sama decyzja co w r1 (10-operator-r1 pkt 6.5). Merge commit b3404b48c ma automatyczną wiadomość bez trailerów.

### 3.4. Poza dopiskiem (bez zmian, zgodnie z N2 i dispatchem)

- „Za malo zlota” (bez polskich znaków) zostaje jak w webie: pin 07d2fbd72, gra/src/ui/cityPanel.ts:8996 ma to samo brzmienie. Nie poprawiano.
- Podobnie `urc-no-gold`/`urp-no-money` i „Za mało Pieniądza” (PL zapis bez zmian).
- Cargo nie był uruchamiany: zmiany r2 nie dotykają Rust, a bramki dispatchu dla r2 są frontendowe.
- Aplikacja Tauri nie była uruchamiana (zgodnie z dispatchem).

## 4. Bramki i pomiary

### 4.1. Stan przed r2 (scalony HEAD przed zmianami) vs po r2

| Bramka | Przed r2 (po merge) | Po r2 |
|---|---|---|
| npm run check | 1 (pin 2, ui2 3, ui3 14, r4 18) | 0 |
| verify-pin-copies | niezgodnych=2 | niezgodnych=0 (plików 424) |
| verify-repin-ui2-copies | niezgodnych=3 | niezgodnych=0 |
| verify-repin-ui3-copies | niezgodnych=14 | niezgodnych=0 (kopii=11, overlayDomPorts plików=17, wyłączeń=312) |
| verify-repin-r4-exclusions | niezgodnych=18 | niezgodnych=0 (plików=33, wyłączeń=2296) |
| verify-port-completeness | 0 | 0 (bez wpisu=0) |
| node --test | 8 fail (r1) | 0 fail (721 pass, 1 skip on demand; 722 testy) |
| typecheck / typecheck:harness | 0 / 0 | 0 / 0 |
| test:i18n | 0 (7/7) | 0 |
| harness:i18n / :mutate | PASS / 32 czerwone | PASS / 32 czerwone (oczekiwane) |
| harness:newgame | 0 | 0 |
| repin-ui2c | różnic=0 | różnic=0 (752 wektory) |
| repin-ui3b | różnic=0 | różnic=0 (PIX 9, asercje 55/55) |
| repin-ui3c | różnic=0 | różnic=0 (PIX 0, asercje 14/14) |
| repin-ui3d | różnic=0 | różnic=0 (PIX 0, asercje 40/40) |
| git diff --check | czysto | czysto |
| check-new-code-en (commit vs baza) | 0 (r1) | patrz 4.4 |

### 4.2. Zmiany liczb w testach (z uzasadnieniem)

- `tools/verify-repin-ui3-copies.test.mjs`: „kopia bez zmian przechodzi bramkę” — `overlayDomPorts plików=14` → `17` (przeniesione trzy pliki: powerOverlayHud, cityCaptureNotice, armyMergePanel).
- `tools/verify-repin-ui3-copies.test.mjs` M13 — `port−web 6 linii, zapisano 5 (onlyPort 0 + odziedziczone 5)` → `port−web 8 linii, zapisano 7 (onlyPort 2 + odziedziczone 5)`: armyStackHud dostał dwa wyjątki onlyPort (ahd-base). Czerwień z nazwą pliku i liczbami pozostaje (nowa linia `const zbedne = 1;` nadal czerwieni).
- `tools/verify-repin-r4-exclusions.test.mjs` — `wyłączeń` 2215 → 2296 (+81: 72 linii klasy tekst_i18n, 10 linii komentarzy w diplomacyAcceptanceBalance, −1 martwa linia kod_portu_lokalny w diplomacyAudience).
- Test i18n-overlay „every converted source reverses to text without t() calls” — wyjaśniony przez usunięcie `t(` z komentarza w diplomacyAcceptanceBalance.ts (komentarz w porcie nie może zawierać wywołania t(); zamiast tego „translation key …”).

### 4.3. Dowód N2 (PL przed = po, komponowanie tekstu)

Programy porównawcze z `scratchpad/nawiasy` (FluentBundle useIsolating:false, bundle bazowy z git archive 305c800a7 kontra bundle z worktree): specs-a 19 przypadków, specs-b1 14, specs-c 29 → razem 62 przypadki, diffs=0. Uruchomione ponownie po zmianach r2.

### 4.4. check-new-code-en

Uruchomiono `node tools/i18n/check-new-code-en.mjs --base 305c800a754a2b439a1fb58925d47876b01a94d8 --head HEAD --mode error` po commicie (wynik poniżej, sekcja 8).

## 5. Ledgery — zmiany i klasyfikacja

- `repin-r4-exclusions.json`: 2215 → 2296. Nowe linie: 72 × `tekst_i18n` (składanie tekstu: t() z argumentami, łańcuchy literałów w 9 plikach, w tym buildModeHud 7, empireDetailPanel 30, hexContextTooltip 6, diplomacyTradeBasket 18, diplomacyAcceptanceBalance 4, diplomacyNegotiationModal 2, diplomacyPanel 2, diplomacyAudience 1, preBattle 2), 10 × `komentarze` (komentarze NOT DRAWN przy obu stałych, diplomacyAcceptanceBalance), 1 martwa linia `kod_portu_lokalny` usunięta (diplomacyAudience). Każda nowa linia została przejrzana ręcznie (wszystkie to zmiany składania tekstu; `let modsTxt = ''` w hexContextTooltip to deklaracja składanego tekstu, też w klasie tekst_i18n). Sekcje `portDomUI3C` (buildModeHud, empireDetailPanel, hexContextTooltip) i `ui3d`/`pin-manifest` mają zaktualizowane sha/bytes zgodnie z portem.
- `repin-ui3-manifest.json`:
  - `files`: usunięto armyMergePanel (12 → 11).
  - `overlayDomPorts.files`: +3 (powerOverlayHud 2 wyłączenia, cityCaptureNotice 2, armyMergePanel 4; klasa tekst_i18n); postBattleSummary 11 → 13, saveLoadDialog 82 → 84, unitCardStatus 31 → 36 (nowe linie: tekst_i18n, uzasadnienie klasy dopisane do istniejącego).
  - `portDomUI3B` armyStackHud: sha/bytes zaktualizowane; onlyPort 0 → 2 (`+` linia `(baza ${…})` i `−` linia konkatenacji), klasa `TEKST-i18n-baza-zakres`, wylaczeniaRazem 5 → 7.
  - `portDomUI3C`: sha/bytes buildModeHud, empireDetailPanel, hexContextTooltip.
- `pin-manifest.json`: usunięto powerOverlayHud i cityCaptureNotice (426 → 424).

## 6. Dowody mutacyjne

- Trzy przeniesione pliki (sekcja 2, pkt 1): mutacja jednej niezwiązanej linii → `verify-repin-ui3-copies` rc 1 (SHA z nazwą pliku), przywrócenie z kopii, rc 0.
- Mutacje K-bloków, manifestów i harnessów: patrz zestawy z r1 (`scratchpad/nawiasy/mutacje`) i harness:i18n:mutate (32 czerwone, oczekiwane).

## 7. Tabela PL → EN zmienionych kluczy (pełna)

Status: ZMIENIONY (47), NOWY (1), USUNIĘTY (30). Dla USUNIĘTYCH wartości „—”. Zestawienie wygenerowane z `git show` locales/ (baza 305c800a7 kontra 2aae1398776) — wartości po zmianie; to samo w obu językach.


Kolumna „Osiągalne z main.ts” (dopisek Obrony r2, zarzut 2): graf importów wartości od `src/main.ts` (TypeScript AST; `import type` i importy tylko typów pominięte, `import()` z literałem śledzone; ta sama reguła co w `tools/i18n-dto-text-fields.mjs`; ścieżki w kolumnie względem `src/`). Wynik: 38 tak, 10 nie. Pozycje „nie” nie ładują się przy starcie aplikacji: ich moduły importują tylko barrele harnessu portLevel*.ts / portCycles.ts albo nie mają importu. Skrypt pomocniczy poza repo: `scratchpad/reach/reach.cjs`.
| Klucz | Status | PL (po zmianie) | EN (po zmianie) | Osiągalne z main.ts (graf importów wartości) |
|---|---|---|---|---|
| `ahd-base` | ZMIENIONY | (baza { $n }) | (base { $n }) | tak — ui/armyStackHud.ts |
| `amg-arriving-head` | ZMIENIONY | Przybywa ({ $n }) | Arriving ({ $n }) | nie — ui/armyMergePanel.ts (import tylko z portLevel1a.ts i typów z nieosiągalnych modułów) |
| `amg-on-tile-head` | ZMIENIONY | Na polu ({ $n }) | On the tile ({ $n }) | nie — ui/armyMergePanel.ts (import tylko z portLevel1a.ts i typów z nieosiągalnych modułów) |
| `bmhd-indywidualne-to-nie-jest` | USUNIĘTY | — | — | — (usunięty) |
| `bmhd-miedzy-budynki-a-pule` | USUNIĘTY | — | — | — (usunięty) |
| `bmhd-niezalezny-zakres-tego-pola` | USUNIĘTY | — | — | — (usunięty) |
| `bmhd-p-praca-ulepszenia-reczny` | ZMIENIONY | (własny, niezależny zakres tego pola, także w trybie „Indywidualne"). To NIE jest podział Pracy między budynki a pulę imperium. | (its own, independent range for this field, also in “Individual” mode). This is NOT the Labour split between buildings and the empire pool. | tak — ui/buildModeHud.ts |
| `bmhd-zakres-0-max-ulepszenia` | ZMIENIONY | Zakres 0–{ $MAX_ULEPSZENIA_P }% (własny, niezależny zakres tego pola — NIE respektuje capu { $MAX_PROCENT_PULI }% podziału Pracy między budynki a pulę imperium, który ustawia się w panelu imperium i w panelu miasta). | Range 0–{ $MAX_ULEPSZENIA_P }% (its own, independent range for this field — it does NOT follow the { $MAX_PROCENT_PULI }% cap of the Labour split between buildings and the empire pool, which is set in the empire panel and in the city panel). | tak — ui/buildModeHud.ts |
| `ccn-show-all-resources` | ZMIENIONY | Pokaż wszystkie surowce ({ $n }) | Show all resources ({ $n }) | nie — ui/cityCaptureNotice.ts (import tylko z portLevel2.ts) |
| `dabe-baza` | ZMIENIONY | (baza { $basePw }{ $modHint }) | (base { $basePw }{ $modHint }) | tak — ui/diplomacyAcceptanceBalance.ts |
| `dabe-ponizej-progu-fair-min` | ZMIENIONY | Poniżej progu fair min ({ $fairMin } PW) — ryzyko odrzucenia | Below the fair minimum ({ $fairMin } PW) — risk of refusal | tak — ui/diplomacyAcceptanceBalance.ts |
| `dabe-pw-ryzyko-odrzucenia` | USUNIĘTY | — | — | — (usunięty) |
| `dae-decyzja-dla-calego-pakietu` | ZMIENIONY | Decyzja dla całego pakietu ({ $n }) | Decision for the whole package ({ $n }) | tak — ui/diplomacyAudience.ts |
| `dnml-ilosc-max` | ZMIENIONY | (ilość, max { $n } szt.) | (quantity, max { $n } pcs) | tak — ui/diplomacyNegotiationModal.ts |
| `dnml-szt` | USUNIĘTY | — | — | — (usunięty) |
| `dpl-agresor` | ZMIENIONY | Agresor ({ $n }) | Aggressor ({ $n }) | tak — ui/diplomacyPanel.ts |
| `dtbt-1-pw` | ZMIENIONY | (1 PW = { $hint }) | (1 PW = { $hint }) | tak — ui/diplomacyTradeBasket.ts |
| `dtbt-dost` | ZMIENIONY | (dost. { $n } szt.) | (avail. { $n } pcs) | tak — ui/diplomacyTradeBasket.ts |
| `dtbt-fair-min-rel` | ZMIENIONY | Fair min (Rel { $rel }): | Fair min (Rel { $rel }): | tak — ui/diplomacyTradeBasket.ts |
| `dtbt-krok` | ZMIENIONY | (krok { $n } szt.) | (step { $n } pcs) | tak — ui/diplomacyTradeBasket.ts |
| `dtbt-limit` | ZMIENIONY | (limit { $max }/turę, już +{ $gained }) | (limit { $max }/turn, already +{ $gained }) | tak — ui/diplomacyTradeBasket.ts |
| `dtbt-obecnie` | ZMIENIONY | (obecnie: { $rel }) | (currently: { $rel }) | tak — ui/diplomacyTradeBasket.ts |
| `dtbt-szt` | USUNIĘTY | — | — | — (usunięty) |
| `dtbt-ture-juz` | USUNIĘTY | — | — | — (usunięty) |
| `edpl-bez-klamrowania-do-zapasu` | USUNIĘTY | — | — | — (usunięty) |
| `edpl-bez-zuzycia` | USUNIĘTY | — | — | — (usunięty) |
| `edpl-cywilizacja-to-zuzycie-calego` | ZMIENIONY | CYWILIZACJA to zużycie całego imperium (silnik liczy je od sumy obywateli, nie miasto po mieście). Rozbicie per surowiec: zakładka Surowce → karta → „Zobacz szczegóły zużycia". | CIVILIZATION row is the consumption of the whole empire (the engine computes it from the sum of citizens, not city by city). Per-resource breakdown: Resources tab → card → "See consumption details". | tak — ui/empireDetailPanel.ts |
| `edpl-doliczone-addytywnie-do-podatk` | ZMIENIONY | doliczone addytywnie do Podatku tego miasta (nie wprost do skarbca — przechodzi jeszcze przez korupcję i podział suwakami Nauka/Skarb/Zamożność). | added to this city's Tax (not directly to the treasury — it still goes through corruption and the Science/Treasury/Wealth sliders). | tak — ui/empireDetailPanel.ts |
| `edpl-dom-starszyzny-dwor-zarzadcy` | USUNIĘTY | — | — | — (usunięty) |
| `edpl-dyplomatycznych-liczba-calego` | USUNIĘTY | — | — | — (usunięty) |
| `edpl-koszt-0-100` | USUNIĘTY | — | — | — (usunięty) |
| `edpl-koszt-celu-nieznany-dane` | ZMIENIONY | Koszt celu nieznany (dane techu niedopasowane) · bank | Target cost unknown (tech data mismatched) · bank | tak — ui/empireDetailPanel.ts |
| `edpl-miescie-rozbicie-per-surowiec` | USUNIĘTY | — | — | — (usunięty) |
| `edpl-niedopasowane-bank` | USUNIĘTY | — | — | — (usunięty) |
| `edpl-nizej-obywatele` | USUNIĘTY | — | — | — (usunięty) |
| `edpl-pasek-ukonczenie-pozycji-na` | ZMIENIONY | Pasek = UKOŃCZENIE pozycji na froncie (zgromadzony postęp ÷ jej koszt, 0-100%) — | Bar = COMPLETION of the item at the front (accumulated progress ÷ its cost, 0-100%) — | tak — ui/empireDetailPanel.ts |
| `edpl-patrz-budynki` | ZMIENIONY | (patrz „Budynki" w rozbiciu źródeł niżej) i cap populacji miasta. | (see “Buildings” in the source breakdown below) and the city's population cap. | tak — ui/empireDetailPanel.ts |
| `edpl-pelne-bez-klamrowania-do` | ZMIENIONY | (pełne, bez klamrowania do zapasu) — przy niedoborze magazynu suma może przewyższać to, co realnie zeszło z magazynu. Obywatele pokazują | (full, not clamped to the stock) — with a storage shortage the total may exceed what actually left the storage. Citizens show | tak — ui/empireDetailPanel.ts |
| `edpl-prawo-udzial-prawa-w` | ZMIENIONY | PRAWO = udział Prawa w Porządku tego miasta (garnizon, Pałac, Dom Starszyzny/Dwór Zarządcy/Pretorium/Trybunał/Sąd — ta sama liczba co panel miasta). | LAW = the share of Law in this city's Order (garrison, Palace, Elders' House/Steward's Court/Praetorium/Tribunal/Court — the same number as the city panel). | tak — ui/empireDetailPanel.ts |
| `edpl-procent-dotyczy-wylacznie-pozy` | ZMIENIONY | Procent dotyczy WYŁĄCZNIE pozycji na froncie kolejki (postęp Pracy zgromadzony na tym budynku/jednostce). „W kolejce" | The percentage applies ONLY to the item at the front of the queue (Labour progress accumulated on that building/unit). “In queue” | tak — ui/empireDetailPanel.ts |
| `edpl-produkcja-wlasna-ture-teren` | ZMIENIONY | Produkcja WŁASNA / turę (teren + konwertery, bez umów dyplomatycznych) — liczba całego imperium: silnik nie rozbija produkcji surowców na | OWN production / turn (terrain + converters, without diplomatic agreements) — a figure for the whole empire: the engine does not split resource production by | tak — ui/empireDetailPanel.ts |
| `edpl-przez-korupcje-i-podzial` | USUNIĘTY | — | — | — (usunięty) |
| `edpl-rozbicia-powyzej-rateperturn-t` | ZMIENIONY | rozbicia powyżej („{ $ratePerTurn }/turę” widoczne na karcie to produkcja ± dyplomacja, BEZ zużycia). | the breakdown above (“{ $ratePerTurn }/turn” shown on the card is production ± diplomacy, WITHOUT consumption). | tak — ui/empireDetailPanel.ts |
| `edpl-surowce-zapotrzebowanie-surowc` | ZMIENIONY | SUROWCE = zapotrzebowanie surowcowe budynków wybudowanych W TYM mieście / turę (pełne, bez klamrowania do zapasu magazynu — patrz „Zobacz szczegóły zużycia" niżej) — obywatele | RESOURCES = resource demand of buildings built IN THIS city / turn (full, not clamped to the storage stock — see “See consumption details” below) — citizens | tak — ui/empireDetailPanel.ts |
| `edpl-w-rozbiciu-zrodel-nizej` | USUNIĘTY | — | — | — (usunięty) |
| `edpl-zapasu-przy-niedoborze-magazyn` | USUNIĘTY | — | — | — (usunięty) |
| `edpl-zgromadzony-na-tym-budynku` | USUNIĘTY | — | — | — (usunięty) |
| `hctp-przy` | USUNIĘTY | — | — | — (usunięty) |
| `hctp-yield-detail` | NOWY | ({ $icon } { $label }: { $base }{ $mods } · przy 👤) | ({ $icon } { $label }: { $base }{ $mods } · near 👤) | tak — ui/hexContextTooltip.ts |
| `k04c-porzadek-lub-rozwijaj-administracje-lok` | ZMIENIONY | lub rozwijaj administrację lokalną (Dom Starszyzny → Dwór Zarządcy → Pretorium; Pałac w stolicy), Trybunał albo Sąd. | or develop local administration (Elders' House → Steward's Court → Praetorium; Palace in the capital), Tribunal or Court. | nie — ui/cityPanel/k04c-porzadek.ts (brak importów) |
| `k04c-porzadek-palac-w-stolicy-trybunal` | USUNIĘTY | — | — | — (usunięty) |
| `k06b-kolejki-gdy-ten-element-ponownie` | USUNIĘTY | — | — | — (usunięty) |
| `k06b-kolejki-zebrana-praca-nazwa-postep` | ZMIENIONY | (zebrana Praca „{ $nazwa }": { $postep }/{ $koszt } — zostanie zachowana i wróci na front, gdy ten element ponownie stanie się aktualnie budowanym — czy to przez kolejną zamianę, czy przez naturalne dokończenie poprzedzającego elementu) | (accumulated Labour "{ $nazwa }": { $postep }/{ $koszt } — it is kept and returns to the front when this item becomes the one being built again — either by another swap or by naturally finishing the preceding item) | tak — ui/cityPanel/k06b-kolejki.ts |
| `k07a-fundament-utrzymanie-ulepszen-surowcowyc` | USUNIĘTY | — | — | — (usunięty) |
| `k07a-fundament-wplyw-do-puli` | ZMIENIONY | (wpływ do puli { $wplyw } − utrzymanie ulepszeń surowcowych { $pracaUpkeep } pkt Pracy/turę) | (contribution to pool { $wplyw } − resource improvement upkeep { $pracaUpkeep } Labour pts/turn) | tak — ui/cityPanel/k07a-fundament.ts |
| `k07b-p1-za-malo-zlota` | ZMIENIONY | Za malo zlota ({ $skarb }/{ $koszt }) | Not enough gold ({ $skarb }/{ $koszt }) | tak — ui/cityPanel/k07b-p1.ts |
| `k08d-handel-docelowo-dystans-miasta-cap` | USUNIĘTY | — | — | — (usunięty) |
| `k08d-handel-odejmij-korupcje-dzis-staly` | ZMIENIONY | Odejmij korupcję (dziś: stały { $HANDEL_KORUPCJA_ }% brutto; docelowo: dystans, miasta, limit) → handel netto. | Subtract corruption (today: a fixed { $HANDEL_KORUPCJA_ }% of gross; eventually: distance, cities, limit) → net trade. | tak — ui/cityPanel/k08d-handel.ts |
| `k08e-karty-a-regen-max-parametr-balansu` | ZMIENIONY | Regen = % max (parametr balansu, patrz "Odnowa" wyżej) × modyfikator regeneracji z macierzy cywilizacji. | Regen = % of max (balance parameter, see "Replenishment" above) × the regeneration modifier from the civilization matrix. | tak — ui/cityPanel/k08e-karty-a.ts |
| `k08e-karty-a-wyzej-modyfikator-regeneracji` | USUNIĘTY | — | — | — (usunięty) |
| `k08e-karty-b-lub-rozwijaj-administracje-lok` | ZMIENIONY | lub rozwijaj administrację lokalną (Dom Starszyzny → Dwór Zarządcy → Pretorium; Pałac w stolicy), Trybunał albo Sąd. | or develop local administration (Elders' House → Steward's Court → Praetorium; Palace in the capital), Tribunal or Court. | tak — ui/cityPanel/k08e-karty-b.ts |
| `k08e-karty-b-palac-w-stolicy-trybunal` | USUNIĘTY | — | — | — (usunięty) |
| `kcs-docelowo-dystans-miasta-cap` | USUNIĘTY | — | — | — (usunięty) |
| `kcs-odejmij-korupcje-dzis-staly` | ZMIENIONY | Odejmij korupcję (dziś: stały { $HANDEL_KORUPCJA_ }% brutto; docelowo: dystans, miasta, limit) → handel netto. | Subtract corruption (today: a fixed { $HANDEL_KORUPCJA_ }% of gross; eventually: distance, cities, limit) → net trade. | nie — ui/cityPanel/k03-cards.ts (import tylko z nieosiągalnych k04c-kultura, k04c-wyzywienie, k04d-zycie) |
| `kcs-regen-max-parametr-balansu` | ZMIENIONY | Regen = % max (parametr balansu, patrz "Odnowa" wyżej) × modyfikator regeneracji z macierzy cywilizacji. | Regen = % of max (balance parameter, see "Replenishment" above) × the regeneration modifier from the civilization matrix. | nie — ui/cityPanel/k03-cards.ts (import tylko z nieosiągalnych k04c-kultura, k04c-wyzywienie, k04d-zycie) |
| `kcs-wyzej-modyfikator-regeneracji` | USUNIĘTY | — | — | — (usunięty) |
| `pbe-zaleglych-zadan` | ZMIENIONY | ({ $n } zaległych żądań) | ({ $n } pending requests) | nie — ui/preBattle.ts (import tylko z portCycles.ts) |
| `pbsy-sklad` | ZMIENIONY | Skład ({ $n }) | Composition ({ $n }) | nie — ui/postBattleSummary.ts (import tylko z portLevel1a.ts) |
| `pow-your-power` | ZMIENIONY | % (Twoja moc { $mine } vs { $theirs }) | % (your power { $mine } vs { $theirs }) | tak — ui/powerOverlayHud.ts |
| `sld-existing` | ZMIENIONY | Istniejące sejwy ({ $count }): { $names } | Existing saves ({ $count }): { $names } | nie — ui/saveLoadDialog.ts (import tylko z portLevel0.ts) |
| `tile-improvement-none-label` | ZMIENIONY | Ulepszenie: { $none } | Improvement: { $none } | tak — ui/hexTileYieldSection.ts |
| `tile-improvements-built` | ZMIENIONY | Ulepszenia postawione: | Built improvements: | tak — ui/hexTileYieldSection.ts |
| `ucss-mnoznik` | USUNIĘTY | — | — | — (usunięty) |
| `ucss-parametr` | ZMIENIONY | (parametr { $param }, ułamek maks. HP) | (parameter { $param }, fraction of max HP) | tak — ui/unitCardStatus.ts |
| `ucss-ubytekproc-wartosci-bojowej-be` | ZMIENIONY | = −{ $ubytekProc }% wartości bojowej (bez Pancerza; parametr { $param }, mnożnik) | = −{ $ubytekProc }% combat value (without Armour; parameter { $param }, multiplier) | tak — ui/unitCardStatus.ts |
| `ucss-ulamek-maxhp` | USUNIĘTY | — | — | — (usunięty) |
| `urc-no-gold` | ZMIENIONY | Za mało złota ({ $skarb }/{ $koszt }) | Not enough gold ({ $skarb }/{ $koszt }) | tak — ui/unitRecruitCard.ts |
| `urp-no-money` | ZMIENIONY | Za mało Pieniądza ({ $skarb }/{ $surcharge }) | Not enough Money ({ $skarb }/{ $surcharge }) | nie — ui/unitReplacePicker.ts (import tylko z portLevel2.ts) |

## 8. check-new-code-en

- Zakres tematu (commity po scaleniu, `b3404b48c..HEAD`): `node tools/i18n/check-new-code-en.mjs --base b3404b48c --head HEAD --mode error` → rc 0, `new-code-en: 0 hit(s)`, `allowed 6` (markery `// i18n-allow:` z powodem: LINE_SUBS k06b 4, k07a 2). Komentarze i uzasadnienia dopisane w r2 są po angielsku (commity b806a7b40, po 98fb50938).
- Zakres pełny (`305c800a7..HEAD`, łącznie z liniami scalenia wip): trafienia w plikach wip (`src-tauri/frontend-v2/src/main.diploList.test.mjs`, `src/controller/diploList*.ts`, `src/diploList.fixture.mjs`, `src/main.cityPanel.test.mjs`, `rust-port/engine/**`, `rust-port/engine/src/domain/improvement_build.rs`) nie są przedmiotem tematu NAWIASY-SRC i nie były zmieniane w r2; zgłaszam je działowi do osobnej decyzji. Trafienia z r1 w `tools/dom-harness/k08e-subs.mjs` (komentarz z polskim literałem i wiersz LINE_SUBS K08E-Z18) naprawiono w tym commicie (komentarz ASCII, marker `// i18n-allow:`).

## 9. Ryzyka i następny krok

- Trzy K-bloki (k06b, k07a, k07b) mają strukturę portu wymuszoną przez 1:1 weryfikatory. Zalecana poprawka (zmiana weryfikatorów na multi-line `from` jak k08e) jest decyzją Final Control; r2 jej nie wykonał.
- DOM nie był porównywany dla każdego z 47 zmienionych kluczy osobno; pokrycie: repin-ui2c/ui3b/ui3c/ui3d, harness:i18n, harness:newgame.
- N7 (CI po pushu): NIE WYKONANO (brak pushu, zgodnie z zakazem). Nie jest to powód DECISION_REQUIRED.

RUNDY: 2/5 (Operator r2; Operator r1, Evaluator r1, Obrona r1 wcześniej)
NASTĘPNY KROK: Evaluator r2 w tej samej gałęzi i z tym samym ID — ponowny pomiar `npm run check`, node --test, repin ui2c/3b/3c/3d oraz ocena odstępstw z sekcji 3 (K-bloki: struktura portu; tooltipy: N3).
DEPLOY/PUSH: NIE WYKONANO
