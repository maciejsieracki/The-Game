# 20-obrona-r3 — R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224, runda 3/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224
GOAL: Gracz nie widzi w polskiej ani angielskiej wersji żadnej nazwy funkcji, pola, pliku ani stałej z kodu; zdania są zrozumiałe i mówią to samo co dotąd.
BAZA RUNDY: c7839ebf0 (gałąź claude-wip/d5-nazwy-z-kodu, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-nazwy-z-kodu)
ZARZUTY: 19-evaluator-r3.md, ustalenia 1, 2a–2d, 3 (STATUS FAIL, bez blokad technicznych)
COMMIT: pełny SHA w polu `commit` wyniku (commit tej rundy na c7839ebf0)

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — EN `err-field-power-fields` przepisany zwykłymi słowami, pisownia brytyjska: „Field power: unit no. { $where } must have exactly three parts: attack, defence and total.” Dowód: locales/en/ui-errors.ftl:4. Wiersz 132 w 10b-k1-tabela-przed-po-r1.md (PO EN) zgodny z locale. Klucz pokryty testem K5 w tools/i18n-nazwy-z-kodu-tekst.test.mjs (PASS, 480/480). Nie zostawiono decyzji działu.
2a. PRZYJMUJĘ — `boot-rust-unavailable-text`: locales/pl/session.ftl:8 „Uruchom aplikację desktopową. Tryb testowy nie zastępuje zwykłego startu.”; locales/en/session.ftl:6 „Run the desktop application. Test mode does not replace a normal start.”. Wyświetla src/main.ts:125 (bez zmian w src). Test K5 PASS. Port-only (web nie ma tego tekstu), więc bez wpisu rejestru.
2b. PRZYJMUJĘ — `mlo-unknown-error`: locales/pl/ui-panels.ftl:91 „nieznany błąd (brak wartości błędu)”; locales/en/ui-panels.ftl:91 „unknown error (no error value)”. Wyświetla src/ui/mapLoadingOverlay.ts:140 (bez zmian). Web ma tekst z null/undefined, więc dodano wpis rejestru nazwa-z-kodu (tools/i18n-web-divergence.json, klucz mlo-unknown-error).
2c. PRZYJMUJĘ — `k06b-garnizon-brak-hooka-silnika`: locales/pl/ui-city2.ftl:229 „(silnik jeszcze tego nie obsługuje)”; locales/en/ui-city2.ftl:227 „(the engine does not support this yet)”. `k09a-tabs-podzial-pracy-niedostepny-brak`: locales/pl/ui-city3.ftl:641 „Podział pracy niedostępny (silnik jeszcze tego nie obsługuje).”; locales/en/ui-city3.ftl:629 „Labour split unavailable (the engine does not support this yet).”. Wyświetlają src/ui/cityPanel/k06b-garnizon.ts:133 i src/ui/cityPanel/k09a-tabs.ts:101 (bez zmian w src). Web zawiera tekst „brak hooka silnika”, więc oba klucze mają wpisy rejestru nazwa-z-kodu w tools/i18n-web-divergence.json (webValue = tekst webu, value = nowy tekst, reason z odesłaniem do decyzji właściciela).
2d. PRZYJMUJĘ — tools/i18n-nazwy-z-kodu-lib.mjs:13: `word: /\b(Rust|serde|DTO|CreateSession|NOT_IMPLEMENTED|Tauri|MOCK|null|undefined|hook\w*)\b/`. Odstępstwo od podanej listy: `hook\w*` zamiast samego `hook`, bo w PL jest „hooka”, a `\bhook\b` tego nie łapie (dowód: tools/i18n-nazwy-z-kodu.test.mjs, asercja `codeNamesIn('(brak hooka silnika)')` → ['word'], PASS). Nowe asercje: tools/i18n-nazwy-z-kodu.test.mjs:66–69 (Tauri, MOCK, null/undefined, hooka). K2 na HEAD: 0 naruszeń, brak wyjątków dla tych słów (PASS).
3. PRZYJMUJĘ — komunikaty `message` błędów kontrolerów są po angielsku, zgodnie z regułą dispatchu „Nowy kod i komentarze po angielsku”: src/controller/fieldPower.ts:43, 48, 54, 64, 67, 71, 76, 83, 87, 91, 119; src/controller/saveLoad.ts:63, 91, 104, 108, 113; src/controller/foundFirstCity.ts:53, 54, 57 (powody niedostępności), 107, 111, 116. Usunięto jednostekBiernik (funkcja tylko dla PL). Konsekwencja: kontrakt w src/controller/localizedError.test.mjs („message = tekst PL klucza”) przestawiony na „message = tekst EN klucza”; message zgodny z tekstem EN klucza (PASS). Zmieniono też testy, które sprawdzały stare PL komunikaty (fieldPower.test.mjs, saveLoad.test.mjs, foundFirstCity.test.mjs, localizedError.test.mjs). Gracz nadal widzi tekst z locales (LocalizedError.textKey), nie `message`. Patrz uwaga (a) w sekcji DECYZJE.

## ZMIANY/COMMIT

Commit tej rundy (pełny SHA w polu `commit`), tylko konkretne pliki (bez git add -A). Plik 19-evaluator-r3.md (niezacommitowany, pochodzi od Evaluatora) nie jest w commicie.

- locales/pl/session.ftl, locales/en/session.ftl: boot-rust-unavailable-text (2a).
- locales/pl/ui-panels.ftl, locales/en/ui-panels.ftl: mlo-unknown-error (2b).
- locales/pl/ui-city2.ftl, locales/en/ui-city2.ftl: k06b-garnizon-brak-hooka-silnika (2c).
- locales/pl/ui-city3.ftl, locales/en/ui-city3.ftl: k09a-tabs-podzial-pracy-niedostepny-brak (2c).
- locales/en/ui-errors.ftl: err-field-power-fields (1). Nagłówki komentarzy w locales/pl/ui-errors.ftl opisują teraz message jako tekst angielski (log).
- tools/i18n-nazwy-z-kodu-lib.mjs: PATTERNS.word rozszerzony (2d).
- tools/i18n-nazwy-z-kodu.test.mjs: asercje dla nowych wzorców (2d).
- tools/i18n-nazwy-z-kodu-tekst.test.mjs: K5 +4 teksty (err-field-power-fields, boot-rust-unavailable-text, mlo-unknown-error, k09a-tabs-podzial-pracy-niedostepny-brak); łącznie 33 wpisy.
- tools/i18n-web-divergence.json: +3 wpisy nazwa-z-kodu (pl): mlo-unknown-error, k06b-garnizon-brak-hooka-silnika, k09a-tabs-podzial-pracy-niedostepny-brak (łącznie 90 wpisów tego rodzaju). Bramki kopii (verify-k06b, verify-k09a, verify-repin-ui3) przechodzą przez te wpisy, bo i18n-overlay.mjs (pinnedBytes) rozwija webValue. Żaden skrypt bramki ani manifest nie został zmieniony.
- src/controller/fieldPower.ts, saveLoad.ts, foundFirstCity.ts, localizedError.ts: message i powody po angielsku, komentarze JSDoc po angielsku (3).
- src/controller/fieldPower.test.mjs, saveLoad.test.mjs, foundFirstCity.test.mjs, localizedError.test.mjs: asercje dostosowane do angielskich komunikatów (3).
- dyspozycje/.../10b-k1-tabela-przed-po-r1.md: wiersz 132 (PO EN err-field-power-fields) i opis w nagłówku (1). Cztery klucze z 2a–2c (boot-rust-unavailable-text, mlo-unknown-error, k06b-garnizon-brak-hooka-silnika, k09a-tabs-podzial-pracy-niedostepny-brak) nie są na liście 10b-k4, więc nie mają wierszy K1.
- dyspozycje/.../20-obrona-r3.md: ten raport.

Brak zmian w gra/, Rust, .github/, WERSJE.md, manifestach repin i w skryptach bramek.

Trailer commitu: wg dispatchu, „Co-Authored-By: Claude <noreply@anthropic.com>” i linia Claude-Session.

## TESTY

Wszystkie wyniki na worktree po zmianach, Node v22.24.0, npm ci już był.

- `node --test` wszystkich 58 plików `*.test.mjs` z src/ i tools/: 480/480 PASS, RC 0 (logi w /tmp/claude-0/s/978716030049/scratchpad/r3/logs/node-test-all4.log).
- `npm run check` (cały łańcuch: pin-copies, repin-ui2/ui3 copies, r4 exclusions, port completeness): RC 0.
- `npm run typecheck`: RC 0. `npm run typecheck:harness`: RC 0.
- `npm run harness:i18n`: RC 0. `npm run harness:i18n:mutate`: RC 0.
- `git diff --check`: czysto.
- K2 (tools/i18n-nazwy-z-kodu.test.mjs): PASS na HEAD, 0 naruszeń.
- K5 (tools/i18n-nazwy-z-kodu-tekst.test.mjs): PASS, 33 ręcznie wpisane wpisy (w tym 4 nowe) przez @fluent/bundle.
- K4, harnessy Chromium (przeglądarka z /opt/pw-browsers; webarchive 9b019a7d8 i 86d510c66 przez git archive):
  - harness:newgame: oczekiwane=141 known_bug=6 nieoczekiwane=0 nieaktualne=0, RC 0 (jak na bazie).
  - harness:repin-ui3c: różnic=0, PIX_różnych=0, asercji 14/14, RC 0.
  - harness:repin-ui3d: różnic=0, PIX_różnych=0, asercji 40/40, RC 0.
  - harness:repin-ui3b: różnic=37, PIX_różnych=6, asercji 55/55, RC 1 (liczby jak na bazie e7d23da i HEAD).
  - harness:repin-ui2c: różnic=557, RC 1 (jak na HEAD).
  - harness:mapa-duza: RC 0 (uruchomiony po zmianach locales, przed dopisaniem wpisów rejestru; te nie dotykają mapy).
- Nie wykonano: K6 (zrzuty przed/po; wg dopisku B1 nie blokuje), K7 (CI po pushu, poza zakresem agentów), cargo (brak zmian w Rust), natywna aplikacja Tauri (zakaz z dispatchu), npm run build w gra/ (zakaz).

## BLOKADY

Brak blokad technicznych. Wszystkie bramki zielone.

## DECYZJE / UWAGI DLA DZIAŁU (nie blokują tej rundy)

(a) Komunikaty `message` kontrolerów są po angielsku (zarzut 3). To odwraca konwencję z R-CLAUDE-I18N-TEKSTY-UI-B („message = tekst PL”, dawniej pilnowana w localizedError.test.mjs). Zmiana wynika z reguły dispatchu „Nowy kod i komentarze po angielsku”. Jeśli dział woli PL w logach, trzeba cofnąć te komunikaty i asercje w czterech plikach testów.
(b) Trailer commitu: użyto wariantu z dispatchu (Co-Authored-By: Claude <noreply@anthropic.com>), zgodnie z rozstrzygnięciem działu.
(c) Trzy nowe klucze nazwa-z-kodu (2b, 2c) są spoza listy 10b-k4. Rejestr ma teraz 90 wpisów nazwa-z-kodu, a K1 nie ma dla nich wierszy.
(d) Pisownia „defence” w EN jest brytyjska, jak wymaga dispatch. Nazwy pól attack/defence/total zostają jako zwykłe słowa (odpowiadają PL „atak, obrona, suma”).

## RUNDY

3/5 (zużyte: 3; pozostałe: rundy 4 i 5). Po rundzie 5 bez PASS: LIMIT-5-EXCEEDED.

## NASTĘPNY KROK

Evaluator rundy 3 (ponowna ocena na commicie z polu `commit`), potem Final Control. Integracja i READY_FOR_DEPLOY dopiero po PASS i decyzjach działu z sekcji DECYZJE.

DEPLOY/PUSH: NIE WYKONANO
