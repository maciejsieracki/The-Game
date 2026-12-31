STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-IGNOROWANE-TESTY-20261231
GOAL: Kod i komunikaty tools/ignorowane-testy.mjs oraz jego testu po angielsku, zachowanie bez zmian (K1–K4 z dispatchu).
ZMIANY/COMMIT: Bez zmian przez Final Control (nie commitowano). Badany stan: 01aecafd31be148f3c5d93b181c0147b571edd27 (gałąź claude-wip/d5-ignor-en). Baza 1fc832d0012104d3c1f5f29bda601d53b2ac6eb7 jest przodkiem stanu (merge-base = baza). Zakres diffu względem bazy: tools/ignorowane-testy.mjs (+389/-387), tools/ignorowane-testy.test.mjs (+327/-327), katalog runu. Nic poza allowlistą; gra/ nietknięte; tauri-gpu3d.yml nietknięty.

TESTY (kryteria K1–K4 z dispatchu i dopisków rund, zmierzone ponownie na 01aecafd31):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: liczba ostrzeżeń KOD-EN przed (--base 38e8e9e9) i po (cel 0) | `node tools/i18n/check-new-code-en.mjs --mode warn --base 38e8e9e9 --head <stan> --json`. Przed (stan 1fc832d0): warnings=22, hits=0. Po (01aecafd31): warnings=0, hits=0, addedLines=716. Ta sama metoda z bazą ba114828 (przed D5 w tych plikach): przed 22, po 0. | spełnione (0 po zmianie) |
| K1 uwaga | Dispatch podaje dla poz. 110 liczbę 42; tą metodą odtworzono 22. Różnica wynika z metody liczenia (nie znam metody poz. 110). Cel 0 osiągnięty w obu metodach. | informacja |
| K2: zmienione tylko identyfikatory, komentarze, komunikaty, nazwy testów; klucze JSON zostają | Porównanie szkieletów kodu (usunięte komentarze i stringi, identyfikatory zamaskowane): mjs linie kodu 589=589, puste 39=39; test linie kodu 477=477, puste 58=58. Różnice szkieletu tylko w: nazwach właściwości obiektu (`powod`→`reason` w wewnętrznych obiektach, nie w JSON), literałach regex na komunikaty wyjścia Rust-owe (dopasowanie do nowych komunikatów testów). Klucze JSON z listy (`powod`, `dzial`, `plik`, `funkcja`, `pelnaNazwa`, ... linie 81 i 173 mjs) zostają po polsku, plik ignorowane-testy-lista.json nie jest w diffie. Literały wyjścia cargo (`running 1 test`, `test result: ok. 1 passed; 0 failed;`, `SKIPPED`, `compiler-artifact`) — policzone w przed/po, bez zmian w logice; `judgeResult` przed/po identyczna logika (tekst `${stdout}\n${stderr}`, te same warunki). `obj.reason === 'compiler-artifact'` (linia 277) to pole z JSON cargo, nie zmiana. | spełnione |
| K2 uwaga | Eksportowane nazwy stałych/funkcji zmienione (np. LIMIT_BUDOWY_SEKUND→BUILD_LIMIT_SECONDS, WORKFLOW_PLIK→WORKFLOW_FILE, straznik→guard, main bez zmian). Jedyny importer to ignorowane-testy.test.mjs (linia 45), zaktualizowany w tym samym commicie; workflow wywołuje tylko CLI, nie eksporty. | spełnione |
| K3: te same testy, ta sama liczba | `test(` w test.mjs: przed 52, po 52. `node --test tools/ignorowane-testy.test.mjs`: przed 52/52 pass, po 52/52 pass. | spełnione |
| K3: strażnik działa jak przed | `node tools/ignorowane-testy.mjs --straznik`: przed rc=0 "OK: 17 ... z powodem", po rc=0 "OK: 17 #[ignore] in the source, 17 list entries, all with a reason". Ta sama liczba, ten sam kod wyjścia; tylko treść komunikatu zmieniona na angielską. | spełnione |
| K3: tryb --grupy działa jak przed | `node tools/ignorowane-testy.mjs --grupy`: przed i po ten sam JSON (5 grup), rc=0 oba. | spełnione |
| K3: nieznana grupa | `--uruchom --grupa nieistnieje`: przed rc=0 i po rc=0, ten sam komunikat "no such group (available: ...)". Zachowanie identyczne z przed zmianą (patrz uwaga poniżej). | spełnione (identyczne) |
| K3: workflow wywołujący narzędzie nietknięty | `git diff --name-only 1fc832d0 01aecafd` nie zawiera .github/workflows/tauri-gpu3d.yml; wywołania `--straznik`, `--uruchom --grupa` nadal poprawne. | spełnione |
| K4: node --test tools/*.test.mjs tools/i18n/*.test.mjs | `node --test tools/*.test.mjs tools/i18n/*.test.mjs` na stanie po: tests 767, pass 767, fail 0. | spełnione |
| K4: actionlint | `actionlint` (repo-wide, w worktree) rc=0. | spełnione |
| K4: KOD-EN --base 1fc832d0 | `check-new-code-en.mjs --mode warn --base 1fc832d0 --head HEAD --json`: hits 0, warnings 0, addedLines 716, warnings=[] . | spełnione |
| K4: git diff --check | `git diff --check 1fc832d0 01aecafd` bez wyjścia, rc=0. | spełnione |
| Allowlista | `git diff --name-only 1fc832d0 01aecafd`: 2 pliki narzędzia + katalog runu 00..20. | spełnione |
| Reguła przeciw samooszukiwaniu (test musi czerwienieć na błąd, który sprawdzał) | Mutacja w tymczasowym worktree: wyłączono sprawdzenie braku powodu (mjs linia 213, `z.reason === null || ...` → `false`). Strażnik nadal rc=0 (w źródle nie ma wpisu bez powodu), ale `node --test tools/ignorowane-testy.test.mjs`: pass 51, fail 1, czyli test łapie usunięcie sprawdzenia. Plik przywrócony, git diff czysty. | spełnione (dla zmierzonej mutacji) |

Pozostałe pomiary: `git diff --check` czysty; liczba linii kodu i pustych w obu plikach identyczna przed/po; komentarze mjs +2 (nowe komentarze o zachowaniu wartości).

Uwaga o wykonanym przeze mnie kroku: przy zbadaniu runnera uruchomiłem `--uruchom --grupa ... --dry-run` (flaga nie istnieje, runner uruchomił realne testy cargo w mojej izolowanej kopii). Skutek uboczny: katalog rust-port/renderer/target/ w tymczasowym worktree, usunięty razem z worktree. Dodatkowo, przez pomyłkę w identyfikacji procesów, wysłałem sygnał (kill) do PID 4895 — procesu `cargo test --locked --features gpu3d` z cwd należącego do innej sesji (wt-chunks, civ_desktop_lib). To nie był proces tego tematu i nie powinienem był go zabijać. Proces zakończył się. Właściciel powinien wiedzieć, że przebieg testów w wt-chunks mógł zostać przerwany. Drugi proces cargo (PID 18920, cwd op-chunks) nie został ruszony.

BLOKADY: brak blokad w zakresie tematu. Nie uruchamiano natywnej aplikacji Tauri. Brak commitów, pushów, merge, PR, zmian w gra/.

ZARZUTY (numer = numer zarzutu):
1. ODDAL. Zarzut stwierdza brak ustaleń do naprawy w zakresie tematu. Zweryfikowane: KOD-EN 0 ostrzeżeń, testy 767/767, actionlint, K1–K4 spełnione. Nie znaleziono wady.
2. DO DECYZJI CZŁOWIEKA. Teza prawdziwa: tools/ignorowane-testy-lista.json ma wartości opis/powod po polsku (np. "Lista testow #[ignore] gpu3d..."). Plik jest poza allowlistą i nie jest w diffie. Kryterium K2 dotyczy identyfikatorów, komentarzy, komunikatów i nazw testów w dwóch plikach; klucze JSON zostają. Zmiana wartości danych to osobny temat (wymaga decyzji właściciela, bo wartości są czytane przez strażnika i workflow jako opis, nie jako klucz).
3. DO DECYZJI CZŁOWIEKA. Teza prawdziwa: flagi CLI (--straznik, --uruchom, --grupa, --grupy) i nazwy klucza matrix/zadania (grupa, ignorowane) w .github/workflows/tauri-gpu3d.yml są po polsku. Plik workflow nie jest w allowlist i K3 wymaga go nietkniętego albo dopasowanego. Zmiana flag zmienia interfejs CLI i wymaga równoległej zmiany workflow oraz rozszerzenia allowlisty. Decyzja właściciela, nie poprawka w tym temacie.
4. DO DECYZJI CZŁOWIEKA (liczba poprawiona). Teza o ok. 1950 zmienionych liniach jest nieprawdziwa: git diff --numstat daje 389+/387- (mjs) i 327+/327- (test), razem 716 dodanych i 714 usuniętych linii (1430 zmienionych). Przegląd ludzki diffu uznaję za zasadny (zmiana nazw w dużym zakresie), ale nie wskazuje wady. Zachowanie potwierdzone testami, mutacją, porównaniem szkieletów i porównaniem wyjść strażnika/--grupy.

Obserwacja spoza zakresu (bez wpływu na werdykt, zachowanie identyczne przed i po): `--uruchom --grupa <nieznana>` kończy się kodem 0, mimo że nagłówek pliku (linia 50) mówi, że pusty przebieg nigdy nie jest zielony. Warto to sprawdzić w osobnym temacie.

RUNDY: 3/10
NASTĘPNY KROK: Brak poprawek w tym temacie. Decyzje człowieka: zarzuty 2 i 3 (wartości JSON i flagi CLI po polsku, osobne tematy), zarzut 4 (przegląd diffu). Po akceptacji właściciela: integracja orkiestratora (poza tym raportem, bez deployu i pushu).
DEPLOY/PUSH: NIE WYKONANO
