STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101
GOAL: Poz. 243: plan spłaty długu językowego D5. Na podstawie trybu raportowego strażnika języka podzielić trafienia należące do D5 na katalogi i partie do tłumaczenia, z priorytetem. Tylko raport, bez zmian w kodzie.
ZMIANY/COMMIT: allowlista = katalog runu `dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101/`. Nowe pliki: `10-operator-r1.md` (ten raport) i `d5-partie.sh` (skrypt odtwarzający liczby z sekcji 2). Zmian poza katalogiem runu: brak. Gałąź `claude-wip/d5-jdlp`, baza dispatchu `ac5363bd7b`, commit dispatchu `e0e207eeca`. SHA commita tego etapu: w polu `commit` wyniku. `gra/` nietknięte. `git add` konkretnych plików, bez `git add -A`.
TESTY: patrz sekcja 6 (pomiar PRZED i PO, sumy, odtwarzalność).
BLOKADY: brak blokad technicznych. Uwagi nieblokujące: sekcja 7.
RUNDY: 1/10
NASTĘPNY KROK: orkiestrator: zatwierdzić kolejność partii (sekcja 4) i wskazać, które partie wchodzą do kolejnej rundy. Pierwsza partia do wykonania: B11+B12+B13 (CI i narzędzia, małe, z ostrzeżeniami z sekcji 5). Partie z rodzajem „zależne od zachowania” (sekcja 5) wymagają osobnej decyzji co do tłumaczenia.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Polecenie i przypisanie do D5

Polecenie raportu (z katalogu worktree, na `e0e207eeca`):

    node tools/i18n/check-new-code-en.mjs --report

Wynik: kod 0, nic nie blokuje. Sekcja `== D5 CI-NARZEDZIA-I18N` liczy trafienia (`trafienie`) i ostrzeżenia (`ostrzezenie`). Trafienia są liczone do planu, ostrzeżenia nie (nie blokują, sekcja 7).

Przypisanie trafienia do działu (`DEPARTMENT_RULES`, pierwsza pasująca reguła wygrywa, w `tools/i18n/check-new-code-en.mjs`):
- D1: `rust-port/renderer/**`, `tools/web_compare/**`;
- D2: `src-tauri/src/gpu3d/**`;
- D4: `rust-port/engine/src/mapgen/**` i testy z „mapgen” w nazwie;
- D3: heurystyka po nazwie (`dto`, `render`, `bridge` w `rust-port/engine/src`, plik `src-tauri/src/render_payload.rs`);
- D5: `rust-port/engine/tests/**` (reguła jawna), a poza tym reguła domyślna: wszystko, czego nie złapała reguła wyższa, w tym `src-tauri/frontend-v2/**`, `tools/**`, `.github/**`, `rust-port/view-model/**`, `rust-port/client/**`;
- D6: `rust-port/engine/src/**` poza D3 i D4.

Sumy raportu (trafienia; dopuszczone linie nie wchodzą do liczb):

| Dział | Trafienia | Ostrzeżenia |
|---|---:|---:|
| D1 RENDERER | 142 | 511 |
| D2 OKNO | 8 | 91 |
| D3 SILNIK-DTO | 93 | 112 |
| D4 MAPGEN | 11 | 3 |
| D5 CI-NARZEDZIA-I18N | 21897 | 6996 |
| D6 ROZGRYWKA | 7431 | 2779 |
| Razem | 29582 | 10492 |

Suma trafień D5 = 21897. Jest ona równa sumie partii w sekcji 4 (sprawdzone skryptem, sekcja 6).

## 2. Pomiar PRZED

- Polecenie: `node tools/i18n/check-new-code-en.mjs --report` na `e0e207eeca`.
- Czas: real 16,4 s, user 7,2 s, sys 9,7 s (obciążenie wspólnego dysku i czterech rdzeni przez inne tematy).
- Razem: 2509 plików, 974 781 linii w zakresie; trafienia 29582, ostrzeżenia 10492, dopuszczone 200 (lista 7, inline 193), cytowane 110, web 16.

## 3. Jak liczone są partie

Liczba = trafienia D5 z raportu (`trafienie`), pogrupowane po pliku. Partie są rozłączne (każdy plik w dokładnie jednej partii, reguły w kolejności z `batch_of` w skrypcie). Trafień nie liczono z ostrzeżeń ani z linii dopuszczonych.

Skrypt `d5-partie.sh` (w katalogu runu) uruchamia raport jeszcze raz i wypisuje te same sumy i tabelę rodzaj × partia.

## 4. Partie do tłumaczenia (priorytet od pierwszej)

Kolumny: partia, katalog i pliki, trafienia, pliki, rodzaj (główny), priorytet z uzasadnieniem.

| Prio | Partia | Katalog | Trafienia | Pliki | Główny rodzaj | Uzasadnienie |
|---|---|---|---:|---:|---|---|
| 1 | B11 | `tools/**` (skrypty CI, testy narzędzi) | 137 | 12 | komentarz 87, nazwa testu 23, literał 14 | mały, własność D5, strażnik języka sam z niego korzysta; najpierw |
| 1 | B12 | `.github/**` (workflow) | 69 | 13 | komentarz 66 | mały; ryzyko w `name:` (nazwy jobów mogą być wymaganymi kontrolami), sekcja 5 |
| 1 | B13 | reszta: `rust-port/client/**`, `rust-port/spike-gpu-embed/**`, `rust-port/i18n/tests`, `src-tauri/src/*_tests.rs`, `src-tauri/src/settings.rs`, `src-tauri/frontend/main.js` (starsze UI), `rust-port/view-model/examples` | 113 | 10 | literał 59, komentarz 32, kod 15 | mały; `main.js` (67) to starsze UI, sprawdzić, czy wchodzi w zakres działu |
| 2 | B10 | `rust-port/view-model/**` | 253 | 13 | komentarz 245 | głównie komentarze; przypisanie do D5 jest domyślne (sekcja 7), potwierdzić |
| 3 | B09 | `src-tauri/frontend-v2/src/**` poza `ui/` (controller, viewmodel, testy `main*.test.mjs`) | 1415 | 79 | komentarz 1041, literał 172, komunikat 90, nazwa testu 71, kod 41 | i18n frontu, rdzeń; zawiera testy z nazwami do sprawdzenia przed zmianą |
| 4 | B06 | `src-tauri/frontend-v2/src/ui/cityPanel/**`, `ui/entityCards/**` | 2012 | 78 | komentarz 1867, kod 78 | głównie komentarze; „kod” (klasy CSS, regexy) zależny od zachowania |
| 4 | B07 | `ui/empireDetail*`, `ui/diplo*` | 1990 | 12 | komentarz 1907, kod 68 | głównie komentarze; duża liczba w 3 plikach (`empireDetailPanel.ts` 851, `diplomacyTradeBasket.ts` 345, `diplomacyAudience.ts` 290) |
| 4 | B08 | `src-tauri/frontend-v2/src/ui/**` pozostałe | 3375 | 128 | komentarz 3045, kod 170 | najwięcej plików; dzielić po tematach (HUD, nauka, bitwa, notyfikacje) |
| 5 | B05 | `src-tauri/frontend-v2/tools/**` bez `dom-harness` | 1027 | 35 | literał 443, komentarz 382, nazwa testu 107 | narzędzia i testy narzędzi; literały to oczekiwane teksty, sekcja 5 |
| 5 | B04 | `src-tauri/frontend-v2/tools/dom-harness/**` | 5334 | 187 | komentarz 2989, literał 1609, komunikat 695 | harnessy; największa partia, dzielić po rodzinie (`run-repin-*`, `run-k*`, `verify-*`/`mutate-*`, `i18n-panels*`, reszta); tokeny maszynowe, sekcja 5 |
| 6 | B01 | `rust-port/engine/tests/p6_k5loop*` | 1367 | 30 | komentarz 1116, literał 215 | testy silnika; literały to asercje, sekcja 5 |
| 6 | B02 | `rust-port/engine/tests/p4_*` | 948 | 39 | komentarz 776, literał 149 | j.w. |
| 6 | B03 | `rust-port/engine/tests/**` pozostałe | 3857 | 591 | komentarz 3115, literał 705 | najwięcej plików; dzielić: `p6_*` bez k5loop (3316 trafień) po drugim członie nazwy, reszta (`r3d`, `data`, `view`, `assets`, `derived`) osobno |

Zasada wielkości partii: na jedną partię około 400 trafień lub mniej, jeden temat (jeden katalog lub jedna rodzina plików). Przy 21897 trafieniach wychodzi około 55 partii. Partie 1–3 są małe i tanie; partie 4–6 są pracochłonne, ale mechaniczne tylko dla komentarzy.

Kolejność: najpierw partie 1 (niskie ryzyko, szybki spadek licznika strażnika), potem 2 i 3, na końcu partie z tekstem testów i harnessów (5–6), bo tam najłatwiej zepsuć zachowanie.

## 5. Tekst zależny od zachowania (nie tłumaczyć mechanicznie)

Z rozkładu rodzajów (sekcja 6): komentarze i nazwy są tłumaczalne wprost. Poniższe wymagają osobnej decyzji dla każdego trafienia:

1. `literał w kodzie` (3557 trafień, w tym 1069 w `rust-port/engine/tests/**`): napisy w asercjach i w danych testów. Część to oczekiwane teksty gry lub UI (zgodne z webem), więc zmiana musi zachować wartość oczekiwaną. Przykłady: `src-tauri/frontend-v2/src/controller/cityPick.test.mjs:252` (regex `/Miasto\s*Rzym\s*Ludność 1$/` na tekście renderu), `src-tauri/frontend-v2/tools/dom-harness/png-diff-map.test.mjs:110` (regex na komunikat z kodu, `nieobsługiwany`). Już dopuszczone w `tools/i18n/kod-en-dopuszczenia.tsv` (22 linie): tłumaczyć nie trzeba.

2. `kod` (422 trafienia): identyfikatory, klasy CSS, regexy i znaki folding. Przykłady: `src-tauri/frontend-v2/src/ui/leaderPortraits.ts:81` (`.replace(/[Łł]/g, 'l')`, to jest normalizacja zachowania, nie tekst; nie tłumaczyć), `src-tauri/frontend-v2/src/ui/cityPanel/k08d-religia.ts:179` (`/szczęście/i` na etykiecie gry), `.github/workflows/actionlint.yml:1` (`name:`, może być nazwą wymaganego kontrolera, sprawdzić przed zmianą).

3. `komunikat dla ludzi` (1012 trafień), część to tokeny maszynowe: `ASERCJA_V2_NIESPEŁNIONA` występuje w wielu plikach (`src-tauri/frontend-v2/tools/dom-harness/run-cycles.mjs`, `run-cityux.mjs`, `run-newgame.mjs`, `run-level2.mjs`, `run-hud-empire.mjs`, `run-repin-ui2e-cycles.mjs`), a `BLOK-ZAKRES` jest w `verify-k07b-copies.mjs:46`. Zmiana tych tokenów wymaga zmiany wszystkich miejsc naraz. Prefiks `::error::` w `.github/workflows/actionlint.yml:60` jest składnią GitHub i musi zostać.

4. `nazwa testu` (238 trafień): nazwy testów mogą być filtrami (`cargo test <nazwa>::`, generator `tests/suites/generate.py`, `--test-name-pattern`). Przed przemianowaniem sprawdzić wywołania w `tools/`, `.github/` i `generate.py`. Przykłady: `src-tauri/frontend-v2/src/controller/saveLoad.test.mjs:91`, `tools/cargo-lock-wersje.test.mjs:116`.

5. Wszystko w partiach B04 i B01–B03 z `literał w kodzie` i `komunikat` wymaga przeglądu per plik, nie tłumaczenia hurtowego.

Wniosek dla planu: w każdej partii najpierw wydzielić pozycje z pkt 1–4 (osobny podpunkt), resztę (komentarze) tłumaczyć mechanicznie z przeglądem.

## 6. Pomiar PO i odtwarzalność

- Ten etap nie zmienia kodu. Pomiar PO: ponowne `node tools/i18n/check-new-code-en.mjs --report` po commicie (na nowym HEAD), wynik porównany z PRZED w sekcji 2.
- Skrypt: `bash dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101/d5-partie.sh` z korzenia worktree. Wynik: trafienia D5 = 21897; partie B01 1367, B02 948, B03 3857, B04 5334, B05 1027, B06 2012, B07 1990, B08 3375, B09 1415, B10 253, B11 137, B12 69, B13 113; suma 21897. Rodzaje: kod 422, komentarz 16668, komunikat 1012, literał 3557, nazwa testu 238; suma 21897.
- Bramka języka na zakresie zmian: zakres gate to `rust-port/`, `src-tauri/`, `tools/`, `.github/` z rozszerzeniami `.rs .ts .tsx .mjs .js .sh .yml`. Pliki `.md` i `.sh` w katalogu `dyspozycje/` są poza zakresem, więc zmiany tego etapu dają 0 trafień (wynik po commicie w sekcji PO).
- Cargo: nie uruchamiano (brak zmian w kodzie Rust), worktree target nie powstał, nic do usunięcia.
- Node: bez `npm ci`, skrypt nie wymaga node_modules frontendu.

## 7. Uwagi (nieblokujące)

1. Przypisanie domyślne: `rust-port/view-model/**` (253 trafienia) nie jest nazwane w `DZIALY.md`. Reguła raportu przypisuje je do D5 jako regułę domyślną. Orkiestrator powinien potwierdzić, czy to D5 (czy D3), zanim partia B10 trafi do planu. Do ustalenia, nie zmienia sumy 21897.
2. Ostrzeżenia D5 (6996) nie są w planie. Są to linie z wzorcami, które strażnik zgłasza bez blokady (`kod` 1849, `literał` 3367, `komentarz` 599, `komunikat` 848, `nazwa testu` 333). Plan dla nich: po wykonaniu partii trafień sprawdzić, czy ostrzeżenia znikają same; ich osobna lista nie była potrzebna do K1–K2.
3. Liczby dopuszczonych linii D5 nie są rozbite w raporcie (raport podaje 200 dla całości). Partie zawierają tylko linie niedopuszczone.
4. Dział D5 obejmuje tylko „reszta” z `DZIALY.md` (tools, .github, locales, i18n frontu, harnessy). Trafienia w `src-tauri/frontend-v2/src/ui/**` (wiele to kod widoku) są w D5 z reguły domyślnej, choć `DZIALY.md` mówi o D2 tylko dla wywołań 3D. Nie zmienia to sumy, ale przed tłumaczeniem B06–B08 orkiestrator może chcieć potwierdzić, że nie koliduje to z pracą D2 na tych samych plikach (ryzyko konfliktu scaleń).
5. Brak decyzji właściciela nie jest potrzebny do tego raportu. Pytania z sekcji 5 (czy tłumaczyć oczekiwane teksty testów) są pytaniem o zachowanie, a web daje odpowiedź dla tekstów gry (pin `07d2fbd72`); ta odpowiedź zostanie udzielona przy wykonaniu partii, nie tutaj.

## 8. Granice

- Nie zmieniano `gra/` ani żadnego pliku spoza katalogu runu.
- Brak push, merge, PR, deployu, rerunów CI.
- Worktree tematu nie usunięto.
