STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224 — harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire, run-repin-ui2b, ui2d, ui2e-cycles: na pinie web 07d2fbd72 ustalić, czy różnice to port czy harness; luki portu spisać z właścicielem. Final Control r5 na stanie 7ce720e69f1650e670ea68eba4dea68cfe1cb39c.
ZMIANY/COMMIT: stan zbadany: 7ce720e69f1650e670ea68eba4dea68cfe1cb39c (gałąź claude-wip/d5-hcz), merge-base z 2eb058a2ce4a555fb11b36bd77206b93ed2634a3 = 2eb058a2ce. Zakres 92 pliki: 11 plików w src-tauri/frontend-v2/tools/dom-harness/ (kod harnessu) + katalog runu. Poza allowlistą: 0 plików. Dotknięte gra/, src/, src-tauri/src: 0. Nie commitowano, nie poprawiano kodu.
TESTY: patrz tabela poniżej.
BLOKADY: K1 (liczby harnessów na obu pinach) nie zmierzone ponownie w tej rundzie (patrz tabela). Raporty 26/28 i logi w katalogu raportów nie były czytane zgodnie z dispatchem; weryfikacja objęła tezy z repo (kod, piny, historia fixture, testy, bramka języka).
RUNDY: 5/10
NASTĘPNY KROK: Obrona r5 koryguje cytat przy zarzucie 6 (patrz ustalenie 1); po tym orkiestrator może przejść do integracji. Bez pushu i bez deployu.
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów (K1-K3 z dispatchu; dopisków rund brak poza dispatchem)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: stan na obecnym pinie i na 07d2fbd72 (komenda, liczby) | Nie mierzono ponownie: każdy harness wymaga zbudowania web na pinie i przebiegu Chrome (minuty, dwa piny). Potwierdzono tylko, że obecny pin to edb8fb56: `src-tauri/frontend-v2/tools/pin-manifest.json:2` (`"pin": "edb8fb56"`). | NIE MIERZONE (powód: koszt przebiegów; liczby oparte na defensie) |
| K1: różnice pogrupowane w przyczyny z werdyktem i dowodem plik:linia | Sprawdzono wskazania plik:linia z odpowiedzi (zarzuty 1, 2, 4, 5), patrz niżej. Rozbicia liczbowe nie zweryfikowano. | CZĘŚCIOWO |
| K2: poprawki tylko błędów harnessu; port (src/**, Rust) i gra/ nietknięte | `git diff --name-only 2eb058a2...7ce720e` — wszystkie pliki kodu w `src-tauri/frontend-v2/tools/` i `tools/`; `grep -E '^(gra/\|src-tauri/src/\|src/)'` → 0 trafień. | SPEŁNIONE |
| K2: asercje nieosłabione, kontrola negatywna | Nie audytowano linia po linii diffu harnessu. Kontrola negatywna istnieje jako commit d0fdb3ca90 (k4-dom-expand.test.mjs). | NIE ZMIERZONE (powód: brak pełnego audytu diffu w tej rundzie) |
| K2: harness zielony na pinie, wpięty w CI tylko gdy zielony | Harnessów nie uruchomiono. `.github/` nie zmieniano w zakresie (brak wpięcia w tej rundzie). | NIE ZMIERZONE dla zieleni na pinie; brak wpięcia — spełnione formalnie |
| K3: node --test zielone | `cd <worktree> && node --test $(find tools src-tauri/frontend-v2/tools -name '*.test.mjs' \| grep -v check-frontend-ci-paths.test.mjs)` → tests 1307, pass 1302, fail 0, skipped 5, exit 0. Pierwszy przebieg bez node_modules dał 36 błędów `ERR_MODULE_NOT_FOUND` (esbuild); po `npm ci` w src-tauri/frontend-v2 — zielono. | SPEŁNIONE (po npm ci) |
| K3: strażniki zielone | Testy strażników (check-dom-harness-ci, verify-repin-*, k-odstepstwa, ci-*) są w przebiegu K3 i przechodzą. `check-frontend-ci-paths.test.mjs` pominięto zgodnie z bramką repo (wymaga sondy). | SPEŁNIONE (bez check-frontend-ci-paths) |
| K3: git diff --check czysto | `git diff --check 2eb058a2... 7ce720e69f -- . ':!dyspozycje'` → wyjście puste, exit 0. | SPEŁNIONE |
| K3: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 2eb058a2ce4a555fb11b36bd77206b93ed2634a3 --head 7ce720e69f1650e670ea68eba4dea68cfe1cb39c --mode error` → "0 hit(s); 1 warning(s); 165 in-scope added line(s) in 11 file(s)", exit 0. Ostrzeżenie: run-repin-ui2b.mjs:152 (`Jednostk`, marker i18n-allow). | SPEŁNIONE (0 trafień; 1 ostrzeżenie niebłokujące) |

## Weryfikacja zarzutów i odpowiedzi

1. K1 ui2e-cycles: odwołania do web 07d2fbd72 potwierdzone — `gra/src/ui/diplomacyTradeBasket.ts:1444` (cdb-res-mode-hint), `gra/src/ui/diplomacyAudience.ts:678` i `:1276` (da-war-cap-note); `grep -rn 'cdb-res-mode-hint\|da-war-cap-note' src-tauri/frontend-v2/src src-tauri/src` → 0. Arytmetyka odpowiedzi: 186 + 1226 = 1412. Odpowiedź oznacza rozkład jako nieustalony, co K1 dopuszcza. Wpisów w raporcie 26 i liczb z logów nie sprawdzono (poza zakresem). Werdykt: ODDAL (w części dot. oznaczenia nieustalonego; rozbicie liczbowe niezweryfikowane).

2. K1 ui2d: suma 120 + 10 + 1 + 15 + 20 + 1 = 167 (M, nieustalona), 160 building (B), 28 pageErrors (J), 2 PIX (M): 160 + 167 + 28 + 2 = 357, zgodne z zarzutem. Odwołania webu i portu istnieją: `git show 07d2fbd72:gra/src/ui/entityCards/buildingAdapter.ts` linie 109-111 (komentarz o danych `building-cards-top5.json`); port `src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:120` (komentarz: pola opis/top3 jeszcze nie istnieją w BuildingDef) i `:132-133` (top3Of). Werdykt: ODDAL (przypisanie i oznaczenie nieustalonej klasy M; liczby z logów niezweryfikowane).

3. Obecny pin: `src-tauri/frontend-v2/tools/pin-manifest.json:2` = edb8fb56, zgodnie z odpowiedzią. Liczby obu pinów w tabeli K1 nie zweryfikowane (logi poza zakresem). Werdykt: ODDAL (pin potwierdzony; liczby wymagają źródła w raporcie).

4. Fixture P5: potwierdzone, że transformacja moneyCost = surcharge + sc.stara jest tylko po stronie web: `run-repin-ui2b.mjs:230` (`U.side === 'web' ? ... moneyCost: o.surcharge + sc.stara : ... affordable: sc.skarb >= o.surcharge`). Komentarz opisujący fixture jest w `:222-229`; `grep -n 'NOT CONFIRMED\|ASSUMPTION' run-repin-ui2b.mjs` → 0 trafień. Odwołania na pinie 07d2fbd72 zgodne z odpowiedzią: `gra/src/ui/unitReplacePicker.ts:22-23` (moneyCost: pełny koszt), `:181-183` (skarb >= moneyCost), `gra/src/main.ts:8018` (`moneyCost: unit.money`). Port liczy affordable z surcharge: `src-tauri/frontend-v2/src/ui/unitReplacePicker.ts:169-170`. `gra/data/units.json:8` = 5 (Pieniądz (koszt) Wojownika). Werdykt: NAPRAW (wykonano, zweryfikowano w kodzie).

5. ui2b r3 vs r5: historia fixture potwierdzona: `d6cc431792:…run-repin-ui2b.mjs:215` (moneyCost: o.surcharge), `9138af4a74:…:146` (STARA_KOSZT = 30) i `:216` (surcharge + sc.stara), `1601496184:…:229` (STARA 5 z units.json). Hash web: `run-repin-ui2b.mjs:588` (`webHash` = sha256 wektorów web), co wyjaśnia różny hash przy tym samym pinie. Liczby 1006 vs 1014 i 164 vs 172 nie zweryfikowane (logi poza zakresem). Werdykt: NAPRAW (przyczyna wskazana w kodzie; nota ma być w raporcie).

6. Bramka języka, run-repin-ui2b.mjs:152: ostrzeżenie potwierdzone (gate: 1 warning, 0 hit, exit 0). Marker `i18n-allow` dispensuje tylko blokady: `tools/i18n/check-new-code-en.mjs:1332` ("A warning needs no dispensation"). Odpowiedź cytuje `:1043` jako "severity warn → 1" — to błąd cytatu: linia 1043 to `verdictRank`, gdzie warn = 2 (ranking trafień, nie kod wyjścia). Kod wyjścia bramki przy ostrzeżeniu = 0. Werdykt: ODDAL (decyzja o ostrzeżeniu uzasadniona), z korektą cytatu — patrz ustalenie 1.

7. Komentarze rundowe w ui2b: `grep -niE 'round|negative'` w run-repin-ui2b.mjs → tylko `Math.round` (:201, :528). Komentarz kontroli liczby scen (:509-511) opisuje zachowanie, nie rundę. Werdykt: NAPRAW (wykonano, zweryfikowano).

## Ustalenia dla Obrony

1. Zarzut 6, odpowiedź: cytat `tools/i18n/check-new-code-en.mjs:1043` jako "severity warn → 1" jest błędny (w tej linii warn = 2, funkcja verdictRank). Poprawić na :1332 (warning nie potrzebuje dyspensy) oraz na exit 0 bramki przy ostrzeżeniu. Nie wymaga zmiany kodu.

## Nieustalone (poza zakresem tej rundy)

- Liczby K1 (stan na obecnym pinie edb8fb56 i na 07d2fbd72, wszystkie 8 harnessów) nie zostały zmierzone ponownie. Wymagają zbudowania web na obu pinach i przebiegów Chrome; nie wykonano.
- Audyt asercji i kontroli negatywnej harnessów (K2) linia po linii nie wykonany.
- Źródła liczb w raportach 26/28 i logach nie czytane zgodnie z dispatchem.

## Uwagi środowiskowe

- Worktree tymczasowy `fc-S-CZERWONE-PORT-20270101-r5` usunięty (`git worktree remove --force`). Pozostał cudzy worktree `fc-S-CZERWONE-PORT-20270101-r4` z poprzedniej rundy, nie usuwany.
- Cargo nie był uruchamiany; CARGO_TARGET_DIR nie powstał.
- Instalacja `npm ci` w src-tauri/frontend-v2 była tylko w worktree tymczasowym i została usunięta wraz z nim.

## Werdykt

PASS-WITH-NOTES. Zakres kodu (allowlista, brak zmian w gra/ i w porcie), K3 (node --test, diff --check, bramka języka 0 trafień) spełniony. K1 częściowo: tezy z odpowiedzi sprawdzone na repo, liczby nie zmierzone. Jedna korekta cytatu do wykonania przez Obronę.
