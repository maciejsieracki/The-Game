# 11-evaluator-r1 — R-CLAUDE-D5-I18N-PIN-RESZTA-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PIN-RESZTA-20261223
GOAL: każdy plik portu będący adaptacją pliku z weba ma bramkę: różnice wobec przypiętego weba są policzone i uzasadnione, a nowa różnica bez wpisu czerwieni `npm run check`.
OCENIANY COMMIT: d3a6c34c9ccae36cd2eac69260de3b37762f1f3e (claude-wip/d5-pin-reszta), baza a472ae7f6. Pomiary w świeżym worktree `eval-I18N-PIN-RESZTA-20261223-r1` (detach na d3a6c34c9), usunięty po raporcie.

ZMIANY/COMMIT: zakres diffu = allowlista, bez wyjątków:
- `src-tauri/frontend-v2/package.json` (tylko skrypt `check`, dopisany `verify-port-completeness.mjs`)
- `tools/repin-r4-exclusions.json` (ledger: 33 pliki = 12 DECYZJA-4 + 21 D5-33; 2204 wpisy)
- `tools/repin-ui3-manifest.json` (tylko teksty notatek N1/N2; liczby onlyPortCount bez zmian)
- `tools/verify-repin-r4-exclusions.mjs` + `.test.mjs`; `tools/verify-repin-ui3-copies.mjs` + `.test.mjs` (N3)
- nowe `tools/verify-port-completeness.mjs` + `.test.mjs` (K3)
- `runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/` (00-dispatch, 10-operator-r1, k4-kandydaci.txt)
Brak zmian w `src/`, `locales/`, `gra/`, workflow. Pinning zgodny z dispatchem.

TESTY:
- `npm ci` w worktree: OK.
- `npm run check`: RC=0. Wynik: verify-pin-copies niezgodnych=0; verify-repin-ui3-copies niezgodnych=0 (kopii=12, bloków=3, deps=8); verify-repin-r4-exclusions: plików=33 wyłączeń=2204 web_sprawdzone=33 niezgodnych=0; verify-port-completeness: src=268 z_odpowiednikiem_w_webie=123 bez_wpisu=0 wyjątków=1.
- `node --test` na `verify-port-completeness.test.mjs`, `verify-repin-r4-exclusions.test.mjs`, `verify-repin-ui3-copies.test.mjs`: 68/68 pass (w tym 21 mutacji K2 i M19 dla N3).
- Bramki z `frontend-v2.yml` bez przeglądarki: `npm run test:i18n` RC=0; `node --test` (grupa i18n + cameraFocus) RC=0; `npm run harness:i18n` RC=0; `npm run typecheck:harness` RC=0; `npm run harness:i18n:mutate` RC=0; `npm run typecheck` RC=0.
- NIE URUCHOMIONO: `harness:mapa-duza` i `harness:newgame` (Playwright/Chromium). Diff nie dotyka `src/`, więc nie zmienia ich wejścia; do potwierdzenia na CI.
- `git diff --check a472ae7f6..d3a6c34c9`: RC=2. Czerwone: 27 wierszy `trailing whitespace` w `k4-kandydaci.txt`. Bramka niezaliczona.
- Baza (K3 czerwony na BAZIE): w worktree a472ae7f6 z nowym strażnikiem: `bez_wpisu=21`, RC=1, 21 nazwanych plików. Potwierdzone.

Wyniki kryteriów:
- K1 (spełnione formalnie, patrz ustalenia 2 i 5): 21 plików w ledgerze z pinem, sha weba i portu, sekcja `brak-wpisu-manifestu`; suma klas = onlyPortCount dla 21/21 (sumy 1256 = 996 z dispatchu + 260 wykrytych). Weryfikator z git zgodny 33/33.
- K2 (spełnione testami): 21 testów mutacji zielonych (czerwień z nazwą pliku). Mutacji nie powtarzałem ręcznie.
- K3 (spełnione): strażnik czerwony na bazie (21 nazwanych), zielony na drzewie, jedyny wyjątek `src/main.ts` z powodem w kodzie.
- K4 (częściowo, patrz ustalenie 3): lista istnieje w `k4-kandydaci.txt`, format zgodny z dispatchem. Sprawdziłem 498 wierszy względem linii weba przy pinie: 497 zgodnych treścią, 1 różni się (`sciencePicker.ts:1078`, przyczyny nie zbadałem). Klasyfikacja UDOKUMENTOWANE/KANDYDAT-K4 ma błąd dla `unitMiniPreview.ts` (ustalenie 3).
- K5: N1 — liczba 620 netto dla newGameFlow potwierdzona (630 wpisów − 2×5 sparowanych +/− = 620). Liczby 849 nie odtworzyłem (moja prosta metoda: 856 surowo, 627 po odwróceniu nakładki), patrz ustalenie 7. N2 — 630 wpisów = 620 netto potwierdzone. N3 — test M19 zielony, zmiana kodu w `verify-repin-ui3-copies.mjs` działa. N4 — nie weryfikowałem (odpowiedź FC poza zakresem tej rundy).
- K6: NIE WYKONANO (zgodnie z dispatchem; po stronie działu).

Ustalenia potwierdzone w tej rundzie (wada w zakresie tematu, `defenseNeeded=true`):

1. `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/k4-kandydaci.txt:27` do `:441` (27 wierszy): `git diff --check` czerwony. Wiersze z pustą treścią kończą się spacją po ` | ` (np. `… | UDOKUMENTOWANE | `). Poprawka: usunąć końcowe spacje (albo zapisać pustą treść jako jawny znacznik), potem `git diff --check` musi dać RC=0.

2. Klasy powyżej 40 linii bez próby 20 linii (reguła przeciw samooszukiwaniu z dispatchu). Ledger `tools/repin-r4-exclusions.json`, wpisy `files[]`:
   - `src/ui/diplomacyTradeBasket.ts` `kod_webu_bez_portu` = 104: uzasadnienie wprost przyznaje „Pojedyncze linie nie zweryfikowane w tym przebiegu: kandydaci K4”. To niezgodne z regułą.
   - `src/ui/unitMiniPreview.ts` `kod_webu_bez_portu` = 96: brak próby.
   - `src/ui/diplomacyTradeBasket.ts` `importy` = 50 i `kod_portu_lokalny` = 93: brak próby.
   - `src/ui/diplomacyAcceptanceBalance.ts` `komentarze` = 137, `typy` = 43, `kod_portu_lokalny` = 45: brak próby.
   Jedyna udokumentowana próba to `diplomacyAcceptanceBalance.ts` `kod_webu_bez_portu` = 216. Sprawdziłem ją: `balancePanelDataFromRows`, `pickPrimaryNegotiationRow`, `treatyPwForRole` występują w porcie wyłącznie w komentarzach (usunięte), więc to twierdzenie jest prawdziwe.
   Poprawka: dla każdej z 7 klas wykonać i zapisać próbę 20 linii z kodem weba (uzasadnienie musi podać wynik). Klasy, których nie da się zweryfikować (w tym DTB `kod_webu_bez_portu`), przenieść do KANDYDAT-K4, a nie zostawiać jako UDOKUMENTOWANE.

3. Sprzeczna klasyfikacja K4 dla `src/ui/unitMiniPreview.ts`. Wiersze 96 linii web są w `k4-kandydaci.txt` jako UDOKUMENTOWANE, a uzasadnienie w ledgerze mówi: „Różnica widoczna dla gracza; zgłoszona jako kandydat K4 do właściwego działu”. Nagłówek portu (`src/ui/unitMiniPreview.ts:1-14`) opisuje, że przy `null` od dostawcy kontener dostaje pusty placeholder 80×80 zamiast modelu 3D z weba (atrapa MOCK). To zmiana zachowania widocznego dla gracza, nie tylko adaptacja, więc zgodnie z K4 ma być kandydatem.
   Poprawka: przeklasyfikować 96 wierszy na KANDYDAT-K4 w `k4-kandydaci.txt`. Nagłówek: UDOKUMENTOWANE 312 → 216, KANDYDAT-K4 186 → 282, łącznie 498 bez zmian. Uzasadnienie w ledgerze i wiersz w K4 mają mówić to samo.

4. (nit) Gate ledgera nie sprawdza treści klas. `tools/verify-repin-r4-exclusions.mjs` (checkEntry, blok KLASY, ok. l.148–175) liczy klasy i długości uzasadnień, ale nie sprawdza, czy linia `komentarze` jest komentarzem, a `importy` importem. Weryfikator ui3 ma to (`TRESC_KLASY`). Moje ręczne sprawdzenie: znak `+`/`−` zgodny z klasą `kod_portu_lokalny` (+) i `kod_webu_bez_portu` (−) we wszystkich 21 plikach; treść komentarzy i importów zgodna (jedna linia `export … from` w `importy`, to akceptowalne). Poprawka: dodać kontrolę treści klas na wzór ui3, albo odnotować lukę w notatce.

5. (nit) Uzasadnienia szablonowe. Teksty `komentarze`, `importy`, `typy` i `kod_portu_lokalny` są identyczne w 21 plikach. Tekst `kod_portu_lokalny` twierdzi „bo web czerpie je z modułów logiki zakazanych w src/”, a tego nie sprawdzono dla każdego pliku. Poprawka: dla klas z ustalenia 2 dopisać konkretny mechanizm pliku; przy pozostałych zostawić szablon, ale z odniesieniem do pliku.

6. (nit) Testy strażnika zaliczają się bez git. `tools/verify-port-completeness.test.mjs`: trzy testy zawierają `if (missing.length > 0) return;`, więc przy braku obiektów pinów przechodzą bez sprawdzenia. CLI przy tym samym braku zwraca 1, czyli zachowanie jest niespójne. Ponadto żaden workflow nie uruchamia `npm run check` (grep po `.github/workflows`), więc bramka działa tylko lokalnie. To wzorzec istniejący przed tym tematem. W CI (`actions/checkout@v4`, depth 1, dociągany tylko pin 86d510c6) strażnik wymaga czterech pinów i zwróciłby 1, gdyby został podpięty. Poprawka: testy mają failować albo być jawnie `skip` przy braku git; odnotować w BLOKADACH, że bramka nie jest na CI.

7. (nit) Notatka N1 w `tools/repin-ui3-manifest.json` (`portDomUI3BNote` i `newGameFlow.note`) podaje „849 → 620 linii netto” bez wskazania metody. 620 odtworzyłem z wpisów manifestu. 849 nie odtworzyłem moją prostą metodą (`portMinusWeb`: 856 surowo, 627 po odwróceniu nakładki). Poprawka: dopisać do notatki komendę pomiaru albo usunąć liczbę 849.

BLOKADY:
- Playwright/Chromium (`harness:mapa-duza`, `harness:newgame`) nie uruchomione w tej rundzie.
- K6 (CI po pushu) NIE WYKONANO, po stronie działu.
- Bramka `npm run check` nie jest uruchamiana przez żaden workflow CI (wzorzec istniejący przed tematem).

RUNDY: 1/5. Ostatni werdykt: FAIL (bramka `git diff --check`; ustalenia 2–3 dotyczące reguły i klasyfikacji K4).

NASTĘPNY KROK: Operator r2 z tym samym ID i gałęzią: naprawić ustalenia 1, 2 i 3 (ustalenia 4–7 jako nit, opcjonalnie). Następnie Evaluator r2 i Final Control. Bez zmian w `src/`, `locales/`, `gra/`.

DEPLOY/PUSH: NIE WYKONANO
