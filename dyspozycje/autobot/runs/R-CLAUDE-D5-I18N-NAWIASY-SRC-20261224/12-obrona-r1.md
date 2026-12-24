# 12-obrona-r1 — R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224
GOAL: całe zdanie z interpunkcją jest w jednym kluczu; w PL gracz widzi ten sam tekst co przed zmianą; w EN pełne angielskie zdania; strażnik nawiasów czerwieni się na bazie; manifesty i ledgery zgodne (N1–N7 z 00-dispatch).
BAZA ZARZUTÓW: 95584ec1dbdeae53f5e4075746cbef0d1f16f04c (11-evaluator-r1, FAIL). Obrona r1 dokłada poprawki na tej samej gałęzi claude-wip/d5-nawiasy-src (ten sam temat, ta sama worktree).

## 0. Podsumowanie

- Zarzuty 6 i 7 (tooling i testy K4): naprawione, z dowodem (sekcja 2).
- Zarzut 2 (K-bloki): częściowo. K08E naprawiony przez podstawienie LINE_SUBS; k06b, k07a, k07b nadal czerwone (mechanizm LINE_SUBS jest 1:1 linia→linia, a te bloki mają scalone dwie linie pinu w jedną linię portu).
- Zarzut 1 (kopie pinu edb8fb56) i zarzut 5 (stałe PW_EXCHANGE_TOOLTIP / RELATION_DEAL_TOOLTIP): DO DECYZJI CZŁOWIEKA. Obie decyzje wymagają zgody właściciela na osłabienie strażnika albo na zmianę nakładki poza allowlistą. Obrona nie podejmuje ich sama.
- Zarzut 3 (manifesty repin-ui3 i repin-r4) i zarzut 4 (8 czerwonych testów node): NIE NAPRAWIONO w tej rundzie. Liczby są takie same jak u Evaluatora. Zamknięcie zależy od 1 i 3.
- `npm run check` nadal rc 1 (pierwszy błąd: verify-pin-copies). Obrona nie zmieniała manifestów pinu ani ledgerów.

## 1. Odpowiedzi na zarzuty (numer = numer zarzutu Evaluatora)

1. DO DECYZJI CZŁOWIEKA. Dowód: `node tools/verify-pin-copies.mjs` → `RÓŻNY src/ui/powerOverlayHud.ts` i `RÓŻNY src/ui/cityCaptureNotice.ts` (niezgodnych=2). Nakładka odwraca się bez wyjątku (brak błędu „NAKŁADKA”), ale odwrócony tekst nie jest bajtowo tym z pinu, bo kształt wywołania się zmienił: `powerOverlayHud.ts:195` ma `t('pow-your-power', { mine, theirs })` w miejscu `ex.playerPower + ' vs ' + ex.theirPower + ')'`, a `cityCaptureNotice.ts:196` ma `t('ccn-show-all-resources', { n })`. Opcje dla właściciela: (A) wpisy w `tools/pin-manifest.json` dla obu plików z klasą i uzasadnieniem (rekomendacja Operatora r1, pkt 7.1; osłabia strażnika dla dwóch plików); (B) przywrócenie dawnej kompozycji, co cofa N1 dla dwóch kluczy i wymaga wyjątku w strażniku nawiasów (N4). Obrona nie zmieniła manifestu.
2. PRZYJMUJĘ — CZĘŚCIOWO. Naprawione: K08E. Dodano podstawienie `K08E-Z18` w `tools/dom-harness/k08e-subs.mjs` (przed wpisem D5 nazwy-z-kodu, ok. linia 200–205). Pin `cityPanel.ts:3626-3627` (dwie linie `'lub rozwijaj … Pretorium; ' +` i `'Pałac w stolicy), Trybunał albo Sąd.<br><br>' +`) jest mapowany na jedną linię portu, która po rozwinięciu nakładki ma ten sam tekst. Dowód: `node tools/verify-repin-ui2-copies.mjs` → niezgodnych=3 (było 4), wpis `KBLOK CONTENT k08e` zniknął z wyjścia; `node tools/dom-harness/verify-k08e-copies.mjs --pin-dir <web-9b> --batch karty-b|karty-a|magazyn` → `verify-k08e-copies: OK` (×3). Otwarte (nie naprawiono w r1): `k06b-kolejki.ts:249-250` (blok od pin linii 103), `k07a-fundament.ts:455` (blok od linii 82), `k07b-p1.ts:507` (blok, linia 108). Powód: `tools/dom-harness/verify-k07a-copies.mjs:103-110` porównuje blok linia po linii (`expected.length` = długość bloku pinu), a w tych trzech miejscach dwie linie pinu są w porcie jedną linią. Podstawienie 2→1 wymaga zmiany mechanizmu weryfikatora albo przebudowy bloku. Przebudowa z podziałem klucza na dwa byłaby sprzeczna z N1. Do r2.
3. PRZYJMUJĘ — NIE NAPRAWIONO w r1. Stan zmierzony: `verify-repin-ui3-copies` niezgodnych=14 (bez zmian); `verify-repin-r4-exclusions` niezgodnych=18 z 33 plików (bez zmian). Nie zmieniono `tools/repin-ui3-manifest.json` ani `tools/repin-r4-exclusions.json`. Wpisy wymagają klasy i uzasadnienia dla każdej linii, a `onlyPortKlasa`/IMP- muszą się zgadzać z listami (verify-repin-ui3-copies.mjs:407–478). Część (`armyMergePanel.ts`, kopia bajtowa pinu 9b019a7d8, sha/GIT) należy do tej samej decyzji co pkt 1.
4. PRZYJMUJĘ — NIE NAPRAWIONO w r1; zależy od pkt 1 i 3. Stan zmierzony: `node --test` → tests 704, pass 695, fail 8 (ta sama liczba co u Evaluatora). Potwierdzone w logu nazwy: 626, 640, 641, 645, 647, 670 (pozostałe dwie z listy: 680, 693).
5. DO DECYZJI CZŁOWIEKA. Dowód: stałe `PW_EXCHANGE_TOOLTIP` (`src/ui/diplomacyAcceptanceBalance.ts:26`) i `RELATION_DEAL_TOOLTIP` (`:33`) nie są rysowane w grze. Render idzie przez `tx('dabe-exchange-tooltip')` (`:117`) i `tx('dabe-relation-tooltip')` (`:90`), a klucze mają PL i EN z pełnym zdaniem (`locales/en/ui-diplomacy.ftl:456-457`, `locales/pl/ui-diplomacy.ftl:458-459`). Stałe są jednak elementem mechanizmu: marker `/*=NAZWA*/` przy wywołaniu tx (`:90`, `:117`) i porównanie `cmpVal(…'PW_EXCHANGE_TOOLTIP'…)` w `tools/dom-harness/run.mjs:372-373`. Zamiana literału na klucz wymaga zmiany nakładki `tools/i18n-overlay.mjs` (komunikat „constant … does not hold the PL text”), a ta jest poza allowlistą wg Evaluatora. Decyzja właściciela: (a) zgoda na zmianę nakładki i wtedy klucz w stałej, albo (b) jawne odstępstwo od N3 zapisane w ledgerze z tym uzasadnieniem. Obrona nie zmieniła tych stałych.
6. PRZYJMUJĘ — NAPRAWIONO. `tools/i18n-ticket-number.test.mjs:221-234`: fixture to teraz zdanie wyrenderowane (zmienne Fluent wypełnione: `7`, `40`), osadzone w tekście `<p>Przed: … Po.</p>`. Asercje sprawdzają częściowe dopasowanie fragmentu (`/^<p>Przed: Zakres 0–7% \(P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1/`), oraz negatyw dla innego tekstu. Dowód: `node --test tools/i18n-ticket-number.test.mjs` → pass 8, fail 0.
7. PRZYJMUJĘ (nit) — NAPRAWIONO komentarzem z dowodem: `tools/dom-harness/k4-dom-expand.mjs:21-25`. Zmierzone: z 98 deklarowanych par pl innych niż plural tylko 2 mają `"` w `value` (`bmhd-p-praca-ulepszenia-reczny`, `edpl-grupy-wg-building-group`); QUOTED_FORMS dodaje te same pary w postaci `&quot;`, bez nowej pary. Globalna zamiana `"`→`&quot;` była w pomiarze Operatora r1 (sekcja 4.2) przyczyną 4 różnic w grupie emp, dlatego zostawiono postać surową. Dowód bramki: `repin-ui3c` → `różnice=0`, `PIX_różnych=0`, `asercje=14/14`, `błędów_strony=0`.

## 2. Bramki po poprawkach (uruchomienia z tej rundy)

| Bramka | Wynik |
|---|---|
| typecheck | rc 0 |
| test:i18n | rc 0 (pass 7, fail 0) |
| i18n-cudzyslowy.test.mjs | pass 8, fail 0 |
| tools/i18n-ticket-number.test.mjs | pass 8, fail 0 (było: zarzut 6) |
| node --test (wszystkie) | tests 704, pass 695, fail 8 (bez zmian względem bazy r1) |
| verify-pin-copies | niezgodnych=2 (bez zmian; pkt 1) |
| verify-repin-ui2-copies | niezgodnych=3 (było 4; K08E zamknięty; pkt 2) |
| verify-repin-ui3-copies | niezgodnych=14 (bez zmian; pkt 3) |
| verify-repin-r4-exclusions | niezgodnych=18 z 33 (bez zmian; pkt 3) |
| verify-k08e-copies (karty-b, karty-a, magazyn) | OK, OK, OK |
| repin-ui3c (web 9b019a7d8, `--web-dir`) | różnic=0, PIX 0, asercje 14/14 |
| repin-ui2c (web 9b019a7d8, `--web-dir`) | różnic=0, wektorów 752 |
| git diff --check | czysto |
| npm run check | rc 1 (pierwszy błąd: verify-pin-copies, `&&`-łańcuch) |

Nie uruchamiano: repin-ui3b, repin-ui3d, harness:i18n, harness:newgame, cargo (zmiany tej rundy nie dotykają tych ścieżek; w r2 uruchomić przed Evaluatorem). Aplikacja Tauri nie była uruchamiana. Worktree: brak cargo target do usunięcia.

## 3. Zmienione pliki (allowlista: tools/** w frontend-v2 i runs/<ID>/)

- `src-tauri/frontend-v2/tools/i18n-ticket-number.test.mjs` — zarzut 6.
- `src-tauri/frontend-v2/tools/dom-harness/k4-dom-expand.mjs` — komentarz z dowodem, zarzut 7 (bez zmiany kodu).
- `src-tauri/frontend-v2/tools/dom-harness/k08e-subs.mjs` — podstawienie K08E-Z18, zarzut 2.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224/12-obrona-r1.md` — ten raport.

Nie zmieniano: gra/, Rust, workflow, tools/ w katalogu głównym repo, WERSJE.md, src/ui/cityAttack*, manifestów pinu i ledgerów (`pin-manifest.json`, `repin-ui3-manifest.json`, `repin-r4-exclusions.json`, `repin-ui2g-kblocks-manifest.json`), `i18n-overlay.mjs`, `run.mjs`, locales.
Plik `11-evaluator-r1.md` pozostaje niezacommitowany (artefakt Evaluatora).

## 4. Atrybucja commita

Trailery: w commicie użyto atrybucji systemowej (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session`), a nie wariantu `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Ta sama decyzja co w pkt 6.5 raportu Operatora r1.

## 5. Ryzyka i stan do r2

- Zamknięcie tematu wymaga decyzji właściciela w pkt 1 (A albo B) i pkt 5 (a albo b). Bez nich `verify-pin-copies` zostaje czerwony.
- Do r2 po stronie technicznej: K-bloki k06b/k07a/k07b (pkt 2), manifesty ui3 i r4 z klasami i uzasadnieniem (pkt 3), a następnie 8 testów node (pkt 4).
- Ta runda nie zmieniła stanu produkcyjnego ani nie pushowała.

RUNDY: 1/5 (Obrona r1; Operator r1 i Evaluator r1 wcześniej)
NASTĘPNY KROK: decyzja właściciela w pkt 1 (kopie pinu: A/B) i pkt 5 (stałe tooltipów: a/b); potem Operator r2 z listą z pkt 2 i 3; Evaluator r2 z ponownym pomiarem check i node --test.
DEPLOY/PUSH: NIE WYKONANO
