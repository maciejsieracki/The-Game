# 24-obrona-r4 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
BAZA: ec58a4a1b80ea47a8c3521196a1a247fe25e056e (ocena Evaluatora r4: 23-evaluator-r4.md, werdykt FAIL, ustalenia 1–2 do naprawy, zarzut 3 poza zakresem)
GAŁĄŹ / WORKTREE: claude-wip/d5-en-przeglad-2, /tmp/claude-0/s/978716030049/scratchpad/wt-en-przeglad-2 (nie usuwany)
PIN WEBU DO SENSU: 07d2fbd72 (P2); 9b019a7d8 tylko dla repin

## ZMIANY/COMMIT

SHA commita podaje pole `commit` wyniku (commit nie może zawierać własnego SHA). Pliki dodane przez `git add` konkretnych ścieżek (bez -A):

- `locales/en/*.ftl`: 15 plików (data, session, ui-cards, ui-cards2, ui-city, ui-city2, ui-city3, ui-diplomacy, ui-empire, ui-hud, ui-misc3, ui-notices, ui-panels, ui-panels2, ui-shared). Zmienione 96 kluczy: 75 z terminem „hex” (ustalenie 1), 21 z „Science pts” (ustalenie 2). Klucze, zmienne i selektory bez zmian.
- `src-tauri/frontend-v2/tools/i18n-plural-odmiana.test.mjs`: 6 oczekiwanych tekstów EN (linia 97: „Science pts/turn”; linie 169, 176, 180, 187, 225: „hex”).
- `src-tauri/frontend-v2/tools/i18n-nazwy-z-kodu-tekst.test.mjs`: 3 oczekiwane teksty EN (linie 42, 44, 114: „hex”).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224/20-przeglad-r1.tsv`: 96 wierszy (EN, EN_przed, EN_po, ocena, propozycja, uwaga); 9 pól w każdym wierszu; 5060 wierszy danych.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224/24-obrona-r4.md` (ten raport).

Nie dodane (nieśledzone pozostałości poprzednich ról): 13-final-control-r1.md, 15-evaluator-r2.md, 17-final-control-r2.md, 19-evaluator-r3.md, 23-evaluator-r4.md.
Zmiany w kodzie źródłowym `src/`, Rust, workflow, `gra/`, WERSJE.md, .github: 0.
Trailery: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS` (aktualne zasady atrybucji sesji, jak w 18-operator-r3 i 20-obrona-r3). Dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`; różni się tylko nazwą współautora.

## §1. Odpowiedzi na zarzuty Evaluatora (1–3)

**1. PRZYJMUJĘ — jedno pojęcie mapy ma w EN nazwę „hex” (PL: „heks”); „tile” usunięte z wartości locales/en.**
- Dowód po zmianie: w wartościach `locales/en` (bez komentarzy i nazw kluczy `tile-*`) `grep -w tile|tiles` = 0 trafień; `hex|hexes` = 119 linii. Ta sama nazwa w tym samym pliku: `session.ftl:86 hex-title = Hex q={ $q }, r={ $r }` i `session.ftl:87 hex-off-map = Hex outside the map.`. Zdanie z zarzutu ma już jedną nazwę: `ui-city3.ftl:62 k08c-praca-praca-to-surowiec-z = Labour 🔨 is a resource from surrounding hexes (👤 on hexes).`
- Zmieniono 75 kluczy z „tile” na „hex” (70 z zmianą w linii wartości, 5 z zmianą w linii kontynuacji wielolinijkowej wartości). Klucze, zmienne i selektory bez zmian (P4, patrz §5).
- Wybór terminu, jawnie: kryterium częstości w `locales/en` wskazywało „tile” (w ec58a4a1b: 73 wartości z „tile”, 54 z „hex”). Wybrano „hex”, z dwóch powodów:
  (a) dispatch wymienia „heks” jako termin gry; w PL „heks” ma 43 wiersze kluczy, „kafel” występuje tylko w `session.ftl:92 hex-title` i w odmianie `session.ftl:38–41`;
  (b) „tile” wymagałoby zmian poza allowlistą. Test `tools/i18n-visible-text.test.mjs` klasyfikuje słowo występujące w `locales/pl`, a nie w `locales/en`, jako polski tekst. Po usunięciu „hex” z EN test pierwszej próby „tile” dał 7 trafień w plikach TS poza allowlistą (`src/ui/cityPanel/k05b-jednostki.ts:130–134`, `src/ui/empireOverlayHud.ts:98`, `src/ui/entityCards/unitAdapter.ts:186–199`, `src/ui/unitInfoCard.ts:299–300`, `src/ui/empireDetailPanel.ts:4235`, `src/ui/hud.ts` i `src/ui/sidePanelHud.ts` jako literał `'hex'`). Ta próba została odrzucona i cofnięta. Wybór „hex” nie wymaga zmiany żadnego pliku poza `locales/en` i oczekiwanymi tekstami testów.
  Wprost: częstość przemawia za „tile”; rozstrzyga spójność z PL i brak zmian poza allowlistą.
- Oczekiwane teksty w testach zaktualizowane (tylko linie z tekstem EN): `i18n-plural-odmiana.test.mjs` 169, 176, 180, 187, 225; `i18n-nazwy-z-kodu-tekst.test.mjs` 42, 44, 114.
- Glosariusz §2: „Heks” i „Kafel” to jeden wiersz „hex”; wiersz UWAGA usunięty.

**2. PRZYJMUJĘ — „SP” usunięte z locales/en; czytelny „Science pts” przywrócony w 21 kluczach, parzyście z „Culture pts”.**
- Dowód: `grep -rnw SP locales/en` = 0 trafień (ec58a4a1b: 22 linie). `Science pts` w wartościach EN = 21 wierszy. Zmienione klucze (plik:linia):
  - `ui-city2.ftl:431 k07a-fundament-pkt-nauki-ture = Science pts/turn` (baza 772bb221: „Science pts/turn”);
  - `ui-hud.ftl:31 hd-duza-liczba-stock-pkt = Large number: { $stock } Science pts (accumulated towards the current technology)`;
  - `ui-hud.ftl:32 hd-brutto-rate-netto-rate2 = GROSS { $rate } → NET { $rate2 } Science pts/turn (no Science drains today)`;
  - `ui-shared.ftl:8 nk-cost-suffix = {""} Science pts`;
  - `ui-cards.ftl:77 spr-pn`, `:143 ttvw-kosztcelu-pn`, `:84 spr-koszt-nauki-activeowner-pn`, `:126 ttvw-pn`, `:140 ttvw-przy-rate-pn-ture`, `:145 ttvw-baza-koszt-pn`, `:149`, `:162 ttvw-pula-pn-zostaje-w`;
  - `ui-diplomacy.ftl:320 dae-na-stole-przyjmij-w = on the table — Accept in Science pts`;
  - `ui-empire.ftl:145, 146, 149 edpl-pn-2, 151, 156, 202, 216`;
  - `ui-misc3.ftl:11 shhd-pn-t = Science pts/t`, `:12 shhd-pn = Science pts`.
- Parzystość w tym samym panelu: `ui-hud.ftl:73 hd-duza-liczba-stock-pkt-2 = Large number: { $stock } Culture pts (empire stock)`.
- Wybór „Science pts”, a nie „Science points”: zgodny z bazą 772bb221 (4 klucze z „Science pts”) i z „Culture pts”. Pełna forma „Science points” jest tylko w glosariuszu jako rozwinięcie skrótu; w UI nie występuje, więc nie ma dwóch nazw jednego pojęcia. Web (pin 07d2fbd72) pisze to pojęcie pełnie jako „Punkty nauki” (`gra/src/main.ts:1829`).
- Decyzja „DO DECYZJI CZŁOWIEKA” z r3 (20-obrona-r3 §1 pkt 4) wycofana: web i dispatch rozstrzygają sprawę, więc nie jest to pytanie do właściciela.
- Tsv: wiersze PN/SP zmienione na „Science pts” mają ocenę „dobrze” z uwagą r4; liczba wierszy „skrót PL w EN” spadła z 10 do 0.

**3. DO DECYZJI CZŁOWIEKA — zarzut trafny jako fakt, ale naprawa wykracza poza allowlistę tego tematu; nie naprawiam w tej rundzie.**
- Fakty potwierdzone: `locales/pl/newgame.ftl:213 ng-sum-easy = Latwy` (brak „ł”; web: „Łatwy”, `gra/data/ui-params.json:88` @07d2fbd72); `locales/pl/newgame.ftl:150 ng-city-limit-hint` zawiera fragment „/ EN: base limit for founded cities …” (kopia defektu weba `gra/src/ui/newGameFlow.ts:1808` @07d2fbd72). Oba pre-existing w bazie 772bb221.
- Dlaczego nie naprawiono: dispatch dopuszcza `locales/pl/**` tylko dla P3, a te klucze nie są P3. Naprawa wymaga rozszerzenia allowlisty albo osobnego tematu PL; to decyzja o zakresie, której wytwór nie rozstrzyga. Ten sam status co r3 zarzut 8. Zgodnie z ustaleniem Evaluatora nie wlicza się do FAIL tego tematu.
- Stan w tsv bez zmian: `ng-sum-easy` = „OTWARTE (PL, poza P3)”; `ng-city-limit-hint` = „OTWARTE (defekt weba, poza P3)”.
- Rekomendacja: osobny temat „PL newgame: ng-sum-easy, ng-city-limit-hint”, albo rozszerzenie allowlisty o te dwa klucze (2 linie PL).

## §2. Słowniczek terminów gry (P5), stan po rundzie 4

Liczba pozycji: 41 wierszy tabeli + 10 jednoznacznych rzeczowników pod tabelą = 51 (r3: 42 + 10 = 52; scalenie Heks/Kafel). Przekracza orientacyjne „ok. 40” o 11: lista obejmuje terminy wymienione w dispatchu (Praca, Porządek, Skarbiec, Zamożność, Relacja, cud, tura, heks, mur, oblężenie, szturm) oraz pojęcia zmienione w tym temacie.

| PL | EN (wybrany) | odrzucone warianty (liczba wartości EN) | uwagi |
|---|---|---|---|
| Epoka | Era | „epoch” 16; „Age” w znaczeniu epoki 16 (r3) | klucze ng-epoch-* bez zmian; „Stone/Bronze/Iron Age” zostają jako nazwy epok |
| Koszt nauki / Koszt badania | Science cost | „Research cost” 7 (r2–r3) | ttvw-koszt-nauki, tar-koszt-nauki, spr-koszt-nauki-activeowner-pn, k05a, k05b, 2× game-speed |
| Badania | Research | — | |
| Nauka (zasób) | Science | „Research” w znaczeniu Nauki 6 (od bazy) | |
| PN (Punkty Nauki) | Science pts | „PN” 11 wartości (772bb221); „SP” 22 wartości (ec58a4a1b, usunięte w r4); „Science points” tylko jako rozwinięcie w glosariuszu | UI wyłącznie „Science pts”, parzyście z „Culture pts”; zarzut 2 |
| PW (punkty wymiany) | PW | — | dabe-exchange-tooltip definiuje |
| Praca | Labour | „Work” 1 (od bazy) | „work” jako czasownik zostaje |
| Porządek | Order | — | |
| Skarbiec | Treasury | — | |
| Zamożność | Wealth | — | macierz PL „Bogactwo” z webu zostaje |
| Relacja | Relations | — | |
| Cud | Wonder | — | „Wonder of the era” |
| Tura | turn | — | skrót „/t” w 6 wierszach (lista 30, grupa C) |
| Heks / Kafel | hex | „tile” 80 linii wartości w 772bb221 → 0 w locales/en po r4 (zmiana w 75 kluczach); PL „kafel” 1 wiersz (hex-title) plus odmiana session.ftl:38–41 | zarzut 1; PL zostaje poza allowlistą (P3) |
| Mur | wall | — | |
| Oblężenie | siege | — | OBLEGAJ → BESIEGE w tekście akcji |
| Szturm | Storm | „Assault” 4 (od bazy) | |
| Pieniądz | Money | — | |
| Miasto-państwo | city-state | „City state” jako nazwa stanu miasta: 6 wierszy sztywnych (lista 30, grupa A) | odrzucone jako nazwa stanu miasta („City status”) |
| Wiara | faith | — | |
| Religia | Religion | — | |
| Kultura | Culture | — | „Culture pts” (parzystość z „Science pts”) |
| Szczęście / Zadowolenie | Happiness | „contentment” 0 zmian | przymiotnik w zdaniach |
| Garnizon | Garrison | — | cac-garrison-units: „unit(s)” (r3 §1 pkt 5) |
| Tartak | Sawmill | „Lumber mill” 2 (od bazy) | |
| Waluta | Currency | — | |
| Handel | Trade | — | „from trade” (edpl-handel-handel, parytet, r3 §1 pkt 6) |
| Traktat | Treaty | — | |
| Sojusz | Alliance | — | |
| Wasal | Vassal | — | |
| Rozejm | Truce | — | |
| Wiarygodność | Credibility | — | |
| Zaufanie | Trust | — | |
| Respekt | Respect | — | |
| Audiencja | Audience | — | |
| Rekruci | Recruits | — | |
| Pula | pool | — | |
| Moc | Power | — | |
| Wyżywienie | Food supply | — | |
| Racje | Rations | — | |
| Koszt wyżywienia / koszt racji | Ration cost (+ „Ration cost at level”) | „Food cost” 0 zmian (5 linii „food cost” dla innego pojęcia: koszt żywności armii/mieszkańca); „Food cost at level” 1 (r3) | zarzut 2 z r3; PL „koszt racji” w treści panelu |

Jednoznaczne rzeczowniki bez odrzuconych wariantów (10 pozycji w linii pod tabelą, bez zmian w tej rundzie): Cywilizacja → civilisation; Armia → Army; Dyplomacja → Diplomacy; Spichlerz → Granary; Kamieniołom → Quarry; Targowisko → Market; Mennica → Mint; Świątynia → Temple; Akwedukt → Aqueduct; Koszary → Barracks.

## §3. Stan kryteriów P1–P7 po rundzie 4

- P1: tsv 5060 wierszy danych = klucze locales/pl (4698) i locales/en/data.ftl (362); 0 braków, 0 duplikatów; 9 pól w każdym wierszu.
- P2: ustalenia 1–2 naprawione (§1). Lista 30 „sztywnych” bez zmian. Tsv: „zły termin” 45 (było 50), „skrót PL w EN” 0 (było 10).
- P3: bez zmian w tej rundzie (`edpl-handel-handel` selektor, `edpl-budynki-licznik`, aria-label mapy przez `t('session-map-aria')`). `locales/pl` poza P3 nietknięte (zarzut 3).
- P4: dla 96 zmienionych kluczy zbiór `{…}` i liczba selektorów `->` są identyczne z ec58a4a1b (skrypt: 0 różnic).
- P5: słowniczek §2, 51 pozycji (ponad orientacyjne „ok. 40”, wyjaśnione w §2).
- P6: wszystkie bramki zielone (§5); oczekiwane teksty w testach zaktualizowane tam, gdzie cytują zmienione wartości EN.
- P7: CI po pushu NIE WYKONANO (nie push).

## §4. Zmiany w 20-przeglad-r1.tsv (96 wierszy)

- 75 wierszy „hex” (ocena „dobrze”, uwaga r4 zarzut 1) i 21 wierszy „Science pts” (ocena „dobrze”, uwaga r4 zarzut 2). EN_przed = wartość z 772bb221, gdy wiersz już ją miał lub gdy była, EN i EN_po = wartość bieżąca.
- Rozkład ocen: dobrze 4961 (było 4946); zły termin 45 (było 50); skrót PL w EN 0 (było 10); sztywne, ale poprawne 37; błąd sensu 5; DO DECYZJI CZŁOWIEKA 5 (wiersze `data-matrix-*`, bez zmian); błąd terminu 2; błąd odmiany 2; OTWARTE 3 (bez zmian). Suma 5060.
- Tsv zapisuje pierwszą linię wartości; w 5 kluczach wielolinijkowych zmiana jest w linii kontynuacji (opisane w uwadze wiersza).

## §5. Testy (stan po zmianach; ostatnia zmiana locales/testów przed bramkami)

- `npm run test:i18n` (frontend-v2): RC 0, 7/7.
- `node --test` po 80 plikach `*.test.mjs` w `src/` i `tools/`: 735 testów, 734 pass, 0 fail, 1 skipped (RC 0). Przed poprawką oczekiwanych tekstów w tej rundzie: 3 fail (K4, K5, wszystkie z „tile”), po poprawce 0.
- `npm run typecheck` RC 0; `npm run typecheck:harness` RC 0; `npm run check` RC 0.
- `npm run harness:i18n` RC 0 (WYNIK: PASS); `npm run harness:i18n:mutate` RC 0; `npm run harness:newgame` RC 0.
- Repin z web-archiwum (`git archive 9b019a7d8 gra/src gra/data`): `run-repin-ui2c` RC 0 (752 wektory, różnic=0); `run-repin-ui3b` RC 0 (173 scen, różnic=0); `run-repin-ui3c` RC 0 (696 przypadków, różnic=0); `run-repin-ui3d` RC 0 (różnic=0).
- `cargo test --locked` w `rust-port/i18n`: 6 passed, 0 failed, RC 0 (CARGO_TARGET_DIR prywatny, usunięty po bramce; `include_str!` z `locales/en` zostaje objęte testem).
- `tools/i18n/check-new-code-en.mjs --mode error --base 772bb221`: 0 trafień, 0 ostrzeżeń, RC 0.
- `git diff --check` (ec58a4a1b → worktree): RC 0.
- Aplikacja natywna Tauri nie była uruchamiana (zgodnie z dispatchem).

## BLOKADY

- Brak blokad technicznych.
- DO DECYZJI CZŁOWIEKA: zarzut 3 (allowlista `locales/pl`, `ng-sum-easy`, `ng-city-limit-hint`).
- Uwaga poza zakresem, nie zmieniano: literały `${n} hex` w plikach TS (zakres ruchu jednostki, `unitAdapter.ts`, `k05b-jednostki.ts`, `unitInfoCard.ts`) są widocznym tekstem EN bez `t()` i bez odmiany liczby („1 hex”, „2 hex”). Istniały już w 772bb221; zmiana wymaga allowlisty plików TS. Propozycja: osobny temat.
- CI po pushu: NIE WYKONANO (P7).

## RUNDY

4/5 (Obrona r4). Kolejna bramka: Evaluator na nowym SHA.

## NASTĘPNY KROK

Evaluator (nowy numer rundy) na nowym commicie: sprawdzić ustalenia 1–2 (§2 glosariusz; 21 kluczy „Science pts”, 0 „SP”; 0 „tile” w wartościach `locales/en`), wylosować 100 kluczy z 4961 „dobrze” i zweryfikować 96 wierszy tsv. Zarzut 3 do decyzji właściciela (allowlista PL). Potem Final Control.

DEPLOY/PUSH: NIE WYKONANO
