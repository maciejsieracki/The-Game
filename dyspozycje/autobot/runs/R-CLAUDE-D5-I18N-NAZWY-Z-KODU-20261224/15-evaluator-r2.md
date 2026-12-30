# 15-evaluator-r2 — R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224
GOAL: gracz nie widzi w polskiej ani angielskiej wersji żadnej nazwy funkcji, pola, pliku ani stałej z kodu; zdania są zrozumiałe i mówią to samo co dotąd (wariant B).
RUNDA: 2/5
OCENIANY COMMIT: 16e13e6a93d78376f1a6e6c993f69cc013604613 (gałąź claude-wip/d5-nazwy-z-kodu), baza e7d23dacae672655e25ebf5355700eb9c9a2d12c

## ZMIANY/COMMIT

- Diff względem bazy: 55 plików. Poza `dyspozycje/` wszystkie mieszczą się w allowliście (locales, src/controller, src/rendering, src/main.language.test.mjs, src/ui/viewErrors.test.mjs, tools/ wg rozszerzenia B3).
- Wyjątki od allowlisty: (a) `tools/i18n-nazwy-z-kodu.exceptions.json` i `tools/i18n-nazwy-z-kodu-lib.mjs` są nowe i wymagane przez K2, ale nie są wymienione w allowliście rundy 2; (b) `tools/dom-harness/run-newgame-rust-path.mjs` nie jest wymieniony w B3 (patrz finding 1).
- Brak zmian w `gra/`, Rust (`src-tauri/src`), workflow, parity-v2. `git diff --check` dla zakresu bazy..HEAD: czysto.
- Świeży worktree `/tmp/claude-0/s/978716030049/scratchpad/eval-8N-NAZWY-Z-KODU-20261224-r2` (detached na 16e13e6a9), `npm ci` w `src-tauri/frontend-v2`. Worktree usunięty po ocenie.

## TESTY (zmierzone przeze mnie w świeżym worktree)

- `node --test` wszystkich 57 plików `*.test.mjs` (src/ i tools/): 475/475, EXIT 0. Zgodne z raportem operatora.
- `npm run check`: EXIT 0 (verify-pin-copies, repin-ui2/ui3, repin-r4-exclusions, port-completeness: wyłączeń 2211, niezgodnych 0).
- `npm run test:i18n`: EXIT 0. `npm run typecheck`: EXIT 0. `npm run typecheck:harness`: EXIT 0.
- `npm run harness:i18n`: WYNIK PASS. `npm run harness:i18n:mutate`: EXIT 0 (wszystkie mutacje czerwone).
- `npm run harness:newgame` (Chromium /usr/bin/google-chrome): oczekiwane=141, known_bug=6, nieoczekiwane=0, nieaktualne=0, EXIT 0.
- Repin (web = `git archive 9b019a7d8 gra/src gra/data`): repin-ui2c różnic=0; repin-ui3c różnic=0; repin-ui3d różnic=0.
- repin-ui3b: różnic=37, EXIT 1. Ten sam wynik na bazie e7d23dacae (`--src` z `git archive` bazy): różnic=37, EXIT 1. Brak regresji względem bazy.
- K2 (strażnik): `nazwyViolations` na locales bazy = 282 naruszeń (czerwono na bazie); na HEAD = 0. Wyjątki: 5 wpisów, każdy z uzasadnieniem ≥ 30 znaków. Test „wyjątek bez trafienia czerwieni” obecny.
- K5: `tools/i18n-nazwy-z-kodu-tekst.test.mjs` sprawdza 29 kluczy przez `@fluent/bundle` (PL i EN), PASS.
- K3: `tools/i18n-web-divergence.json`: baza 60 wpisów (plural 52, bez rodzaju 8); HEAD 147 wpisów (plural 52, nazwa-z-kodu 87, bez rodzaju 8). Zmienione: 2 wpisy plural (ten sam key, nowy value, rodzaj zachowany). Istniejące rodzaje nie osłabione. Test `divergenceViolations` dla rodzaju nazwa-z-kodu wymaga „decyzja właściciela” w reason oraz nazwy z kodu w webValue. Piny weba (86d510c66, 9b019a7d8, dde5e903, edb8fb56, 07d2fbd7) bez zmian.
- Spot-check tekstów T1–T9 w locales HEAD (PL i EN): zgodne z dopiskiem działu (T1 create-unconfirmed-text/-title; T2 ng-loading, ng-create-session, start-catalog-read, start-opening-wizard, ng-unsupported-note, ng-hotseat-unavailable, ng-sum-no-preview, session-title; T3 session-render-info, error-stale-render; T4 „Procent równowagi” / „Equilibrium rate” w czterech rodzinach; T5 „gross trade”; T6 sld-idb-warning; T7 kcs-potencjal-szare-zloze-widoczne; T8 „rośnie o:” / „maleje o” / „limit:”, brak `+=`, `−=`, `×=` w locales; T9 k04c-kultura-religia-laczy-sie-z, edpl-grupy-wg-building-group, err-field-power-missing, „Handel brutto = Σ”).
- Słowa Rust/serde/DTO/CreateSession/NOT_IMPLEMENTED: w wartościach locales brak (występują tylko w komentarzach `.ftl`).
- Niezmierzone przeze mnie: K6 (dowód wizualny, patrz finding 7); K7 poza zakresem zgodnie z dispatchem.

## POZYCJE DO ROZSTRZYGNIĘCIA

1. [defekt, w zakresie] `src-tauri/frontend-v2/tools/dom-harness/run-newgame-rust-path.mjs:185`, `:232`, `:234` — oczekiwania nadal z tekstów rundy 1: `'Wczytywanie katalogu silnika…'` (locales: ng-loading = „Wczytywanie danych gry…”), `/Start zablokowany|Utwórz grę w silniku/` (ng-create-session = „Utwórz grę”), `'Podgląd startu niedostępny w bieżącej wersji silnika.'` (ng-sum-no-preview = „Podgląd startu niedostępny w tej wersji gry.”). Poprawka: ustawić te trzy oczekiwania na wartości z locales HEAD. Harness nie jest w `package.json` ani w `.github/workflows/frontend-v2.yml`, więc CI tego nie łapie; wymaga poprawki przy następnym uruchomieniu.

2. [defekt dowodu K1] `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224/10b-k1-tabela-przed-po-r1.md` jest tabelą z rundy 1 i nie odpowiada rundzie 2:
   (a) wartości nieaktualne, np. wiersz `ng-create-session` podaje „Utwórz grę w silniku” (HEAD: „Utwórz grę”); analogicznie inne klucze zmienione przez T1–T10;
   (b) brak 9 kluczy zmienionych w rundzie 2: create-unconfirmed-text, k04c-zamoznosc-cap-w-1-pula, k04c-zamoznosc-pula-wplyw-z-daninalblgen, k04c-zamoznosc-rownowaga-w, k04d-gospodarka-nauka-plony-budynki-handlu, k08d-wealth-cap-w-1-pula, k08d-wealth-pula-wplyw-z-daninalblgen, k08d-wealth-rownowaga-w, k08e-karty-b-nauka-plony-budynki-handlu;
   (c) brak kolumn wymaganych w dispatchu w punkcie „NAJPIERW”: plik:linia, miejsce wywołania w src/, nakładka weba, oznaczenie klucza nieużywanego w src/;
   (d) brak wpisów wyłączeń z powodem dla 9 kluczy z listy 10b-k4 niezmienionych w HEAD (ihdhd-np-chce-handlowac, ihdhd-np-koniec-konfliktu, k04c-kultura-kazda-cywilizacja-ma-religie, k04c-porzadek-sz-i-prawo-sa, k06b-garnizon-profil-focus-wagi-score, k08e-karty-b-sz-i-prawo-sa, k08e-magazyn-auto-wyl-bez-auto, kus-wyl-to-miasto-dziedziczy, spr-postep-prog-hint). Powody są w `runs/R-CLAUDE-D5-I18N-TEKSTY-TECHNICZNE-20261223/10b-k4-tabela-r1.md`, ale nie w raporcie rundy 2;
   (e) brak wykazu plików przeczytanych w całości i we fragmentach (reguła przeciw samooszukiwaniu).
   Poprawka: wygenerować tabelę z locales HEAD dla wszystkich 152 zmienionych kluczy PL i EN, dodać wiersze wyłączeń z powodem, dodać kolumny z punktu NAJPIERW, dopisać wykaz odczytu plików.

3. [defekt T10, niepełny] Dispatch (T10) wymaga wypisania WSZYSTKICH zmiennych Fluent mogących nieść nazwę z kodu i sprawdzenia wartości przekazywanych przy wywołaniu. Raport operatora zostawia niesprawdzone: klucze err-found-city-*, err-load-*, oraz zmienne bandName, relName, eraName, buildingNames, improvementNames, names, resourceUnlocked, civKey, status, reason, stage, step, difficulty, resource. Konkretne miejsca:
   - `src-tauri/frontend-v2/src/main.ts:242`: `error-missing-civ` z `{ civKey: input.civKey }`; tekst: „Brak wpisu cywilizacji w katalogu silnika: { $civKey }”;
   - `src-tauri/frontend-v2/src/main.ts:240`: `error-missing-epochs` z `{ civId: missingEpochs.id }`;
   - `src-tauri/frontend-v2/src/main.ts:374`: `session-civ-id` z `state.params.civId`; tekst: „Identyfikator cywilizacji (odpowiedź silnika): { $value }”.
   Wartości to identyfikatory danych silnika (format pokazuje pole `ikonaId: "grecy"` w `gra/data/civs.json`), czyli wewnętrzne identyfikatory widoczne dla gracza.
   Poprawka: sprawdzić wartości przy każdym wywołaniu każdego klucza z listy i wpisać wynik do raportu; dla zmiennych niosących nazwę z kodu zmienić tekst albo przedstawić właścicielowi pytanie, czy identyfikator danych należy do „stałych z kodu”.

4. [decyzja właściciela, nie defekt] T10 odstępstwo: `err-field-power-finite` (`locales/pl/ui-errors.ftl:6`, EN analogicznie; `src-tauri/frontend-v2/src/controller/fieldPower.ts:59`) nie zawiera nazwy pola (atak/obrona/suma), mimo dispatchu („jednostka nr N z nazwą pola słowami”). Uzasadnienie operatora (zestaw zmiennych bez zmian) jest poprawne, ale dispatch zawiera w tym punkcie sprzeczne wymagania. Właściciel wybiera: zaakceptować wariant bez nazwy pola albo dopuścić zmianę zestawu zmiennych. Dodatkowo: „Siła pola: siła jednostki nr N” (`ui-errors.ftl:5-7`) powtarza „siła”, do poprawy brzmienia.

5. [nit, rozstrzygnięcie działu] Trailer commitu 16e13e6a9: dispatch wymaga wyłącznie „Co-Authored-By: Claude <noreply@anthropic.com>”. Commit ma „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>” oraz „Claude-Session”. Operator opisał konflikt z dyrektywą atrybucji sesji. Rozstrzygnięcie dla działu / Final Control. Wg dispatchu nie blokuje.

6. [nit, allowlista] Uzupełnić raport rundy 2 o `tools/i18n-nazwy-z-kodu.exceptions.json`, `tools/i18n-nazwy-z-kodu-lib.mjs` i `tools/dom-harness/run-newgame-rust-path.mjs`.

7. [K6 otwarte, uwaga] Zrzuty: ekran startowy (bez zmienionego tekstu, identyczne przed/po) i ustawienia 1280x720 (tekst mieści się poziomo w karcie, dolna część ucięta przez przewijany kontener). Panel handlu miasta i panel porządku nie wykonane. Dopisek działu (B1) uznaje brak zrzutów za nie-blokadę, ale kryterium K6 („co najmniej 3 ekrany”) pozostaje otwarte. Zrzut 360x640 jest identyczny przed/po, więc zmieniony `ng-unsupported-note` nie jest na nim widoczny i nie dowodzi, że tekst mieści się przy 360x640. Nie mierzyłem K6 ponownie.

8. [uwaga] K4 newgame: 147 wpisów (baza 145); 9 ID usuniętych, 10 dodanych; 29 wpisów NOT_IMPLEMENTED_DISABLED przeniesionych do NAZWY_Z_KODU_WARIANT_B z notatką „wcześniej kategoria”. Przeniesienia są uzasadnione zmianą tekstu portu i opisane; przy kolejnej aktualizacji warto potwierdzić, że zmiana dotyczy wyłącznie tekstu.

9. [nit] `tools/i18n-visible-text.allow.json` dodaje literały identyfikatorów (np. `act: 'handel'` / `'surowce'` w `src/ui/hud.ts:1419` i `:1448`, klucze yield w `hexContextTooltip.ts`). Nie są tekstem widocznym, więc wpis jest zasadny; plik JSON nie ma miejsca na uzasadnienie.

## BLOKADY

- Blokują zamknięcie rundy: finding 1, 2, 3 (defekty w zakresie tematu).
- Decyzje właściciela / działu, bez blokady technicznej: finding 4 (T10 bez nazwy pola), finding 5 (trailer).
- Otwarte kryterium: K6 (finding 7). Dopisek działu wyklucza je jako blokadę, ale kryterium nie jest spełnione w całości.
- K7 poza zakresem (zgodnie z dispatchem).

## RUNDY

2/5. Poprzedni werdykt operatora rundy 1: BLOCK (K6 i K4 niekompletne wg raportu operatora rundy 2).

## NASTĘPNY KROK

Operator, runda 3, ta sama gałąź i ID: poprawić findings 1, 2, 3 (plik:linia jak wyżej), zaktualizować allowlistę wg findings 6, dopisać wyniki sprawdzeń T10 dla wszystkich zmiennych z listy; dla findings 4, 5 i K6 przedstawić właścicielowi/działowi pytania. Następnie ponowna ocena Evaluatorem.

DEPLOY/PUSH: NIE WYKONANO
