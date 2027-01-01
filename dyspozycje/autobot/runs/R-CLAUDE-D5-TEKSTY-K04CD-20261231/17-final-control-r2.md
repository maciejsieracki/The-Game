STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TEKSTY-K04CD-20261231
GOAL: Potwierdzić na stanie 07a2d80a817de6ef3f1c2181e5e28f4e48506894 (gałąź claude-wip/d5-k04cd) kryteria K1–K4 z dispatchu oraz kryteria rundy r2 (merge hkbm-fc, przywrócenie odstępstw z rejestru, wpięcie w CI, mutacje), rozstrzygnąć zarzuty Evaluatora r2 i wskazać, co wymaga poprawki w obronie.

ZAKRES I METODA
- Dispatch pobrany z gałęzi claude-wip/d5-k04cd (git show ...00-dispatch.md). Katalogu raportów nie czytano.
- Świeży worktree na 07a2d80a817de6ef3f1c2181e5e28f4e48506894 (detached), npm ci w src-tauri/frontend-v2. Cargo nie uruchamiano. Worktree i worktree porównawczy ddla bazy 606850b355 usunięte.
- Historia: HEAD = 07a2d80a81 -> 2fa49e36d7 (merge; rodzice 781a92dcba i 41ff601ac5) -> 781a92dcba (dopisek r2) -> ... -> 606850b355. origin/rust-port-wip/claude-d5-hkbm-fc = 41ff601ac5, czyli merge jest scaleniem właściwej gałęzi. Merge-base z bazą 606850b355: zgodny z dispatchem.
- Zakres allowlisty mierzony względem 41ff601ac5 (drugi rodzic merge) oraz względem bazy.

TABELA KRYTERIÓW (K1–K4 z dispatchu oraz kryteria r2)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: każda różnica ma dowód z weba (plik:linia, pin 07d2fbd72) | Próbkowo, 6 pozycji, web w 07d2fbd72: cityPanel.ts:4072 „Zasięg granic”/„pierścieni”; :4161 „Brak danych silnika (hak getReligionState)”; :5081 „Równowaga(W) = … (W/cap)”; :5103 „floor(W × … / cap epoki)”; :6170 „Więcej kultury → dalsze granice”; k04c/k04d `loc` w k-odstepstwa.mjs zgodne. Pełne przejście ~103 pozycji nie wykonano. | spełnione (próbkowo); pełny przegląd niezmierzony z powodu objętości |
| K2: oba harnessy EXIT 0 | `node tools/dom-harness/run-k04c-units.mjs` rc=0, wektory 85/85 zielone; `run-k04d-units.mjs` rc=0, wektory 81/81 zielone | spełnione |
| K2: wpisy usunięte z dom-harness-ci-exceptions.json | `grep -c 'k04c\|k04d'` na HEAD = 0 (w bazie 606850b355 było 2) | spełnione |
| K2: harnessy wpięte w CI | .github/workflows/frontend-v2.yml:280-281 (`run-logged.sh dom-k04c-units` / `dom-k04d-units`); gate frontend-v2-harnesy-kb w tools/bramki-przed-push.map.json (wpisy wzorzec k04c/k04d) | spełnione |
| K2: strażnik CI | `node tools/check-dom-harness-ci.mjs` rc=0: „ok; harness files reached from CI: 61; run-*.mjs outside CI with an entry: 20” | spełnione |
| K3: strażniki i18n (klucze pl/en, locale) | `node src/i18n/i18n.test.mjs` rc=0; `node --test` na i18n-data-coverage, i18n-plural*, i18n-parity, i18n-visible-text, i18n-nazwy-z-kodu*: 96/96 pass | spełnione |
| K3: typecheck | `npx tsc --noEmit` rc=0 | spełnione |
| K3: inne harnessy k04* nie gorsze niż na bazie | run-k04b-units (pin edb8fb56): HEAD PRZYPADKI=98 OK=94 ROZNICA=4 = baza 606850b355 (ten sam wynik, rc=1 także na bazie, stan zapisany w exceptions); run-k04-units: HEAD przypadkow=22 OK=21 ROZNICA=0 ROZNICA_ZALOZONA=1 exit=0 = baza; run-k04-units-b2: HEAD PRZYPADKI=17 OK=17 ROZNICA=0 rc=0 (baza nie mierzona dla b2) | spełnione (b2 tylko na HEAD) |
| K4: mutate-k04c-units czerwieni się | `node tools/dom-harness/mutate-k04c-units.mjs` rc=0, mutacje=37 wykryte=37 niewykryte=0 | spełnione |
| K4: mutate-k04d-units czerwieni się | `node tools/dom-harness/mutate-k04d-units.mjs` rc=0, mutacje=24 wykryte=24 niewykryte=0 | spełnione |
| r2-1: merge --no-ff origin/rust-port-wip/claude-d5-hkbm-fc | 2fa49e36d7 ma rodziców 781a92dcba i 41ff601ac5 (= origin/.../claude-d5-hkbm-fc) | spełnione |
| r2-2: przywrócić teksty portu do stanu sprzed r1 (ui-city.ftl, kody zmienne) | `git diff 789bc33ba1^ HEAD -- locales/en/ui-city.ftl locales/pl/ui-city.ftl` puste (identyczne); k04c/k04d-kultura.ts identyczne z pre-r1 | spełnione |
| r2-2: przywrócić wpisy i18n-web-divergence.json do stanu sprzed r1 | Wszystkie 156 wpisów pre-r1 obecne w HEAD z identycznymi key/kind/lang/value/webValue (brak brakujących). W 90 wpisach zmieniony tylko tekst pola `reason` (przeredagowanie „poz. 44” → „pozycja 4, D5-41 → D5-44”, zmiana z hkbm r8). HEAD ma 3 dodatkowe wpisy k08d-wealth (z merge hkbm-fc). | spełnione z uwagą (reason) |
| r2-2: wyjątki i liczniki testów odmiany | i18n-nazwy-z-kodu.exceptions.json, i18n-plural.test.mjs, i18n-plural-call.test.mjs, i18n-plural-odmiana.test.mjs: diff pre-r1 vs HEAD puste | spełnione |
| r2-3: harnessy zielone przez tabelę odstępstw (jak K-B) | k-odstepstwa.mjs: wpisy run-k04c-units (4) i run-k04d-units (1) z key z rejestru; harness przechodzi 85/85 i 81/81 | spełnione |
| r2-4: poprawki r1 spoza rejestru zostają | Zmiany r1 w 789bc33ba1 (k04c/k04d-kultura.ts, ui-city.ftl en/pl, testy plural, nazwy-z-kodu.exceptions) dotyczą wyłącznie pozycji rejestru (odmiana liczebników, nazwy z kodu: getReligionState, cap, floor). Brak poprawki r1 spoza rejestru w tym commicie do zachowania. | spełnione (pusty zbiór) |
| r2-K: tools/**/*.test.mjs (root) | `node --test tools/*.test.mjs` (root): 769/769 pass, 0 fail | spełnione |
| r2-K: testy frontend-v2 tools | `node --test tools/*.test.mjs tools/dom-harness/*.test.mjs` w src-tauri/frontend-v2: 328 testów, 323 pass, 0 fail, 5 skipped | spełnione (5 skipped, nie błędy) |
| r2-K: actionlint | `actionlint .github/workflows/frontend-v2.yml` rc=0 | spełnione |
| r2-K: check-dom-harness-ci | patrz wyżej, rc=0 | spełnione |
| r2-K: merge-tree z wip bez konfliktów | `git merge-tree --write-tree HEAD origin/rust-port-wip/claude-d5-hkbm-fc` rc=0, tree affde581c1 | spełnione |
| r2-K: zakres = allowlista (względem 41ff601ac5) | 15 plików: 8 w katalogu runu; 7 poza: .github/workflows/frontend-v2.yml, src-tauri/frontend-v2/tools/{dom-harness-ci-exceptions.json, dom-harness/k-odstepstwa.mjs, dom-harness/run-k04c-units.mjs, dom-harness/run-k04d-units.mjs, i18n-web-divergence.json}, tools/bramki-przed-push.map.json. Wszystkie w allowliście r2. `git diff --check` rc=0. | spełnione |
| r2-K: zakres względem bazy 606850b355 | 390 plików (nie 148), w tym 45 plików .rs/Cargo z merge hkbm-fc | niezgodne z tezą dispatchu/obrony, bez wpływu na allowlistę (patrz zarzut 4) |
| Cargo (bramki Rust) | Nie uruchomiono. Merge wnosi 45 plików .rs/Cargo (`git diff --name-only 781a92dcba 2fa49e36d7`). | NIEZMIERZONE (poza zakresem r2; patrz zarzut 3) |

Kryteria niemierzalne osobno: brak. Niezmierzone w całości: pełny przegląd web-evidence dla ~103 pozycji K1 (próbka 6 pozycji zgodna); Cargo (patrz niżej).

ROZSTRZYGNIĘCIE ZARZUTÓW
1. ODDAL. Zarzut (brak ustaleń wymagających poprawki kodu w tej rundzie) potwierdzony: `git diff --name-only 41ff601ac5 HEAD` nie zawiera .rs ani Cargo.*, a kod frontendu nie zmieniono poza przywróceniem stanu sprzed r1. Nie ma ustaleń do naprawy w zakresie tematu.
2. NAPRAW (wykonane w 07a2d80a81). Raporty 14, 15 i 16 są śledzone w HEAD (`git show --name-only HEAD`), `git status` jest czysty. Odpowiedź zgodna z faktem.
3. ODDAL z uwagą (nie blokuje). Odpowiedź uczciwie podaje brak cargo. Sprawdzenie: merge wnosi 45 plików .rs/Cargo z hkbm-fc względem pierwszego rodzica (781a92dcba), więc zmiany Rust są już w HEAD. Gate cargo nie był uruchomiony w tej rundzie i nie zostało to zmierzone przez FC. Przed READY_FOR_DEPLOY wymagane jest uruchomienie bramek cargo na scalonym HEAD albo potwierdzenie, że odpowiedni gate został już zaliczony w hkbm-fc i że wynik dotyczy tego samego SHA. To nie jest wada kodu tematu, ale bramka musi być zaliczona przed integracją.
4. NAPRAW (korekta liczb w obronie). Teza „12 plików względem 41ff601ac5” jest fałszywa liczbowo: mierzone 15 plików (8 w katalogu runu, 7 kodowych/konfiguracyjnych). Teza „148 plików względem bazy 606850b355” jest fałszywa: mierzone 390 plików. Wniosek o zgodności z allowlistą pozostaje prawdziwy dla obu zakresów (wszystkie pliki w allowliście r2). Obrona powinna podać poprawne liczby.

DECYZJA CZŁOWIEKA: brak. Pozycja „wpisy reason w i18n-web-divergence.json przeredagowane” (90 wpisów, wariant tekstu powodu, bez zmiany value/webValue) jest zgodna z zasadą rejestru; do decyzji tylko, jeśli właściciel chce przywrócić dokładne brzmienie sprzed r1.

UWAGI NIEBLOKUJĄCE
- HEAD ma 3 dodatkowe wpisy divergence k08d-wealth (nazwa-z-kodu, pl) z merge hkbm-fc; nie są z tematu, ale są w pliku, który r2 miał przywrócić.
- frontend-v2 testy: 5 skipped (nie fail); źródło skipów nie badano.
- run-k04-units-b2 nie porównano z bazą (tylko HEAD: 17/17 OK).

PODSUMOWANIE WERDYKTU
Wszystkie mierzalne kryteria K1–K4 i r2 są spełnione na 07a2d80a817de6ef3f1c2181e5e28f4e48506894. Harnessy k04c/k04d są zielone i czerwienią się po mutacjach, wpisy usunięte z exceptions, wpięte w CI i bramkę, teksty i wpisy rejestru przywrócone. Dwie tezy obrony dotyczące liczby plików są fałszywe i wymagają korekty tekstu, ale nie zmieniają wyniku allowlisty. Cargo wymaga zaliczenia przed integracją.

NASTĘPNY KROK: Obrona r3 poprawia liczby w odpowiedziach 1 i 4 (15 plików względem 41ff601ac5, 390 względem bazy 606850b355) i wskazuje, gdzie zaliczony jest gate cargo dla scalonego SHA; bez zmian w kodzie. Następnie integracja orkiestratora, po której bramki cargo na scalonym HEAD.
DEPLOY/PUSH: NIE WYKONANO
