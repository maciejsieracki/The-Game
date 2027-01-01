# 21 — Final Control, runda 3 — R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224: harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles: na pinie 07d2fbd72 ustalić, czy różnice to port czy harness; luki portu spisać z właścicielem (D3/D6).
STAN BADANY: 9138af4a744d7a58114e4b1e0a7edf404e224292 (gałąź claude-wip/d5-hcz), baza 2eb058a2ce4a555fb11b36bd77206b93ed2634a3 (merge-base zgodny), 27 commitów zakresu r3 w 9138af; worktree świeży, usunięty po pomiarach.

## 1. Zakres zmian (allowlista)

- `git diff --name-only 2eb058a2..9138af4a` — wszystkie ścieżki w `src-tauri/frontend-v2/tools/**`, `tools/**`, `.github/**` lub w katalogu runu `dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101/`. Poza allowlistą: 0.
- `git diff --name-only ... | grep -E '^(gra/|src-tauri/src|src-tauri/frontend-v2/src/)'` — 0 ścieżek. `gra/` i port (`src/**`) nietknięte.
- `.github/**` w zakresie: brak zmian (wpięcie CI nie było zgłoszone).

## 2. Weryfikacja zarzutów i odpowiedzi

### Zarzut 1 — obejście H6 w run-repin-ui2b.mjs (NAPRAW, fałszywa teza w odpowiedzi)

Potwierdzone:
- Web 07d2fbd72 czyta `moneyCost` jako pełny koszt: `gra/src/ui/unitReplacePicker.ts:22-23` (komentarz „PEŁNY koszt"), `:181-182` (`opts.skarb >= o.moneyCost`), `:211` (tekst `${o.moneyCost} 💰`). Zarzut trafny przed poprawką.
- Web 86d510c czyta dopłatę: `git show 86d510c66:gra/src/ui/unitReplacePicker.ts:162` — `opts.skarb >= o.surcharge && !o.blockedReason`. Port: `src-tauri/frontend-v2/src/ui/unitReplacePicker.ts:169`.
- Po zmianie fixture (`run-repin-ui2b.mjs:216`) web dostaje `moneyCost = surcharge + sc.stara`. Pomiar ponowny (`--web-dir` z `git archive 07d2fbd72 gra/src gra/data`): `asercji_pokrycia=55/55`, `różnic=1014`, `PIX_różnych=8`, `webVectorsSha256=26cd55bb...` — zgodne z `logi-r4/ui2b-07d2fbd72.out`. Picker 164 -> 172 różnic wg logu r4 (rozbieżność port/web jest teraz mierzona, nie maskowana).
- Log `logi-r4/ui2b-86d510c.out`: 703 różnic, picker 0 różnic, 55/55 — zgodne z odpowiedzią (rerun na 86d510c nie wykonany w tej rundzie; wynik z logu).

Fałszywe:
- Odpowiedź i komentarz w kodzie twierdzą, że `STARA_KOSZT = 30` pochodzi „ze sceny" / „from scene data" (`run-repin-ui2b.mjs:145` — komentarz „from scene data"; `:212` — „Scene data: the replaced unit costs sc.stara"). Nie pochodzi: `STARA_KOSZT` to stała wpisana w harnessie (`:146`), scena jest syntetyczna (`OPTS` w `:148-154`, `Hoplita`/`Legion` nie są jednostkami z danych).
- Dane gry istnieją i nie dają 30: `git show 07d2fbd72:gra/data/units.json` — wpis `"Jednostka": "Wojownik"` ma `"Pieniądz (koszt)": 5`. Dispatch wymagał „pełny koszt rekrutacji z danych sceny lub danych gry" albo usunięcia obejścia; wartość 30 nie jest ani jednym, ani drugim.
- Założenie „surcharge = nowy koszt − stary koszt" nie jest potwierdzone w webie na 07d2fbd72 (`git grep surcharge 07d2fbd72 -- gra/src` = 0 trafień); pole `surcharge` pojawia się w webie dopiero na 86d510c:23.
- Skutek: wartość 30 jest wymyślona, a progi dostępności po stronie web (skarb 0 i 5 vs surcharge 0/5) zależą od niej. Różnice są mierzone, ale kalibracja fixture nie ma podstawy w danych.

Wymagana poprawka (kolejna runda):
1. Pobrać koszt starej jednostki z `gra/data/units.json` na pinie 07d2fbd72 (Wojownik = 5) albo jawnie oznaczyć stałą jako syntetyczną; usunąć słowa „ze sceny"/„from scene data" z `:145` i `:211-215`.
2. Dopisać w komentarzu, że zależność surcharge = nowy − stary jest założeniem fixture, nie danymi webu.
3. Ponownie zmierzyć ui2b na 07d2fbd72 i 86d510c; podać nowe liczby i sha; picker na 86d510c nadal 0 różnic.

### Zarzut 2 — stała etykieta contentHash (NAPRAW, nit; poprawka częściowa)

- Poprawione w czterech plikach: `run-level1a.mjs:117`, `run-c4.mjs:132`, `run-cycles.mjs:167`, `run-hud-empire.mjs:170` — `harness-pin-${pinLabelOf({ pinDir: PIN_DIR })}`.
- Etykieta nie wpływa na wynik: `git grep contentHash 07d2fbd72 -- gra/src` = 0 trafień; `contentHash` występuje w porcie tylko jako deklaracja typu (`src-tauri/frontend-v2/src/viewmodel/types.ts:214`) i w mocku (`src/controller/mockCatalog.ts:15`). Ponowny pomiar level1a na katalogu o innej nazwie (`fc-pin-07d2fbd72`): `diffs=153`, identyczny z odpowiedzią.
- Pozostało z tą samą wadą, nieujęte w odpowiedzi:
  - `run-level2.mjs:147` — nadal `contentHash: 'harness-pin-edb8fb56'`, a harness działa na 07d2fbd72 (`logi-r4/level2-07d2fbd72.out`).
  - `run-repin-ui2d.mjs:340` — `contentHash: 'harness-main-86d510c66'`; ui2d działa też na 07d2fbd72 (357 różnic).
  - `run-repin-ui2e-cycles.mjs:172` — `contentHash: 'harness-web-ui2e'` (etykieta ogólna, do oceny).
Poprawka: wyprowadzić etykietę z PIN_DIR w level2 i ui2d (zgodnie z pozostałymi), bez zmiany asercji.

### Zarzut 3 — approved niewidoczne w wynikach (NAPRAW, nit; pozostałość w ui2e-cycles)

- Potwierdzone w kodzie i w wyniku ponownego pomiaru (linie podsumowania zawierają `approved=`):
  - level1a: `approved=297` (`diffs=153`, cases 3618) — zmierzone ponownie.
  - c4: `approved=0` (`diffs=1005`, cases 1670) — zmierzone ponownie.
  - level2: `approved=52` (`diffs=682`, cases 1798) — zmierzone ponownie.
  - cycles: `approved=4` (`diffs=1408`, cases 6448) — zmierzone ponownie.
  - hud-empire: `approved=0` (`diffs=825`, cases 925) — zmierzone ponownie.
- `run-repin-ui2e-cycles.mjs:234` nadal tylko liczy `r.approvedText`, bez wypisania w podsumowaniu ani w JSON. Odpowiedź oddaje to do decyzji FC; FC tego nie rozstrzyga — to ta sama dwuliniowa poprawka co w pozostałych harnessach. Wymagane: dopisać `approved=<n>` do linii podsumowania ui2e-cycles i do JSON.

### Zarzut 4 — tabela K1 w 18-operator-r3.md (NAPRAW, dokumentacja)

- Zgodnie z instrukcją FC katalogu raportów nie czytał, więc tabeli nie oceniał.
- Liczby cytowane w odpowiedzi sprawdzone z logami i ponownym pomiarem:
  - level1a 07d2fbd72 153/3618 (zmierzone ponownie), level1a edb8fb56 210/3618 (`logi-r3/level1a-edb8fb56.out`);
  - c4 07d2fbd72 1005/1670 (zmierzone ponownie);
  - level2 07d2fbd72 682/1798 (zmierzone ponownie);
  - cycles 07d2fbd72 1408/6448 (zmierzone ponownie);
  - hud-empire 07d2fbd72 825/925 (zmierzone ponownie);
  - ui2b 07d2fbd72 1014 (zmierzone ponownie), 86d510c 703 (`logi-r4/ui2b-86d510c.out`);
  - ui2d 07d2fbd72 357/797 i 86d510c 326/797 (`logi-r3/ui2d-*.out`, nie powtórzone);
  - ui2e-cycles 07d2fbd72 1412/9335 i 86d510c 78/9335 (`logi-r3/ui2e-cycles-*.out`, nie powtórzone).
- Wymagane: orkiestrator porównuje tabelę K1 w raporcie operatora z powyższymi wartościami (rozbieżności, np. edb8fb56 c4/level2, nie mogą zostać w tabeli bez oznaczenia).

## 3. Pomiary kryteriów końca (na 9138af4a744d7a58114e4b1e0a7edf404e224292)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K3: node --test harnessów | `cd src-tauri/frontend-v2 && npm ci` (własny worktree), potem `node --test tools/dom-harness/*.test.mjs` → `# tests 119 # pass 119 # fail 0` | spełnione |
| K3: strażnik CI harnessów | `node tools/check-dom-harness-ci.mjs` → `check-dom-harness-ci: ok; harness files reached from CI: 67` exit 0 | spełnione |
| K3: bramka języka (0 trafień) | `node tools/i18n/check-new-code-en.mjs --base 2eb058a2... --head HEAD` → `0 hit(s)`, 131 linii w 10 plikach, exit 0 | spełnione |
| K3: git diff --check | `git diff --check 2eb058a2..HEAD -- src-tauri tools .github` → 0 linii; cały zakres: 60 linii „trailing whitespace" w plikach logów `dyspozycje/.../logi-r3|r4/*.out` (przechwycony HTML) | spełnione w kodzie; literalnie niespełnione w całym zakresie (nit, patrz niżej) |
| K2: zakres = allowlista, gra/ i port nietknięte | patrz sekcja 1 | spełnione |
| K2: asercje nie osłabione | przegląd diffu kodu: dodanie fixture, zmiana komentarzy, dopisanie `approved=`, etykiety; nie audytowano każdej linii pod kątem usuniętej asercji | spełnione w przeglądzie, bez pełnego audytu |
| K1: stan na pinie i na 07d2fbd72, komenda i liczby | ponowne pomiary na 9138af4a (sekcja 4): level1a, ui2b 07d2, c4, level2, hud-empire, cycles | spełnione dla 6 z 9 harnessów; ui2d, ui2e-cycles i ui2b 86d510c tylko z logów |
| K1: werdykt PORT/HARNESS/odstępstwo per przyczyna z dowodem plik:linia i właścicielem | nie do oceny przez FC — wymagałoby czytania katalogu raportów (poza zakresem FC); w odpowiedziach r3 brak klasyfikacji poza P5 (picker) | niespełnione lub nie do potwierdzenia (wymienione osobno) |

Kryteria niemierzalne przez FC (osobno): K1 klasyfikacja przyczyn (werdykty, właściciele, odstępstwa z `tools/i18n-web-divergence.json`) — zakres wyłączony instrukcją; FC nie potwierdza.

## 4. Ponowne pomiary na 9138af4a (ta runda)

Pin 07d2fbd72 rozpakowany z `git archive 07d2fbd72 gra/src gra/data` do katalogu tymczasowego (usunięty).

| Harness | Komenda | Wynik |
|---|---|---|
| level1a | `node tools/dom-harness/run-level1a.mjs --pin-dir <pin>` | modules=17 cases=3618 diffs=153 approved=297 |
| c4 | `run-c4.mjs --pin-dir <pin>` | cases=1670 diffs=1005 approved=0 |
| level2 | `run-level2.mjs --pin-dir <pin>` | cases=1798 diffs=682 approved=52 |
| cycles | `run-cycles.mjs --pin-dir <pin>` | cases=6448 diffs=1408 approved=4 |
| hud-empire | `run-hud-empire.mjs --pin-dir <pin>` | cases=925 diffs=825 approved=0 |
| ui2b 07d2 | `run-repin-ui2b.mjs --web-dir <pin>` | różnic=1014 PIX=8 COVER 55/55 sha=26cd55bb... |

Wszystkie liczby zgodne z logami r3/r4 i z odpowiedzią.

## 5. Ustalenia do naprawy (kolejna runda, ta sama gałąź i ID)

1. (ważne, FAIL) `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2b.mjs:145-146, :211-216` — stała 30 to wartość wymyślona, opisana jako „ze sceny"; dane gry dają Wojownik = 5 (`gra/data/units.json` na 07d2fbd72). Poprawka: koszt z danych gry albo jawne oznaczenie syntetyczne; usunąć fałszywe „scene data"; ponowny pomiar ui2b na 07d2 i 86d510c.
2. (nit) `run-level2.mjs:147` i `run-repin-ui2d.mjs:340` — stała etykieta contentHash na pinie 07d2; wyprowadzić z PIN_DIR.
3. (nit) `run-repin-ui2e-cycles.mjs:234` — `approvedText` bez wypisania; dopisać `approved=<n>` do podsumowania i do JSON.
4. (nit) Zakres `git diff --check`: w logach `dyspozycje/.../logi-r3|r4` 60 linii trailing whitespace (przechwycony HTML); albo wyłączyć pliki logów z reguły, albo opisać w K3 zakres „tylko kod".
5. (dokumentacja) Tabela K1 w `18-operator-r3.md` do sprawdzenia przez orkiestratora względem sekcji 2 zarzutu 4.

## 6. Orzeczenie per zarzut

| Nr | Werdykt | Uzasadnienie |
|---|---|---|
| 1 | NAPRAW | Obejście działa mechanicznie (web pełny koszt, port surcharge, pomiar 1014), ale wartość 30 jest wymyślona i błędnie opisana jako dana sceny; dane gry dają 5. |
| 2 | NAPRAW | Poprawka w czterech harnessach potwierdzona (etykieta nie zmienia wyniku); level2 i ui2d pozostały. |
| 3 | NAPRAW | Wypisanie approved w pięciu harnessach potwierdzone; ui2e-cycles pozostał. |
| 4 | NAPRAW | Liczby w odpowiedzi zgodne z logami; tabela nie oceniona przez FC (zakres). |

DEPLOY/PUSH: NIE WYKONANO
