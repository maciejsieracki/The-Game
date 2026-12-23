STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-ACTIONLINT-WSZYSTKIE-20261223
GOAL: Każda zmiana w .github/ jest w CI sprawdzana actionlintem, więc niepoprawny workflow jest czerwony od razu.
ZMIANY/COMMIT: stan oceniany 66d2b90d246133a226f20b605318f08848e6cd27 (gałąź claude-wip/d5-actionlint). Merge-base z wip (rust-port-wip/civ3-claude-20261220, FETCH_HEAD a512edfad) = 855d6436d = BAZA z dispatchu. Zakres względem bazy: 4 pliki, wszystkie w allowlist: .github/workflows/actionlint.yml (A, +76), runs/R-CLAUDE-D5-ACTIONLINT-WSZYSTKIE-20261223/00-dispatch.md, 10-operator-r1.md, 14-operator-r2.md (runs/ jest w allowlist). Poza zakresem nic nie zmieniono: rust-engine.yml, tauri-windows.yml, rust-renderer.yml, frontend-v2.yml i .github/actionlint.yaml są identyczne z bazą; gra/ nietknięte. git diff --check dla zakresu: czysto. Zmian nie wprowadzałem, niczego nie commitowałem ani nie pushowałem. Worktree FC (fc-NLINT-WSZYSTKIE-20261223-r2) usunięty, pliki pomocnicze w scratchpad usunięte, cargo nie uruchamiano.
TESTY: (1) Pinned actionlint: sha256 oficjalnego tar.gz v1.7.12 (linux_amd64) = 8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8, zgodny z ACTIONLINT_SHA256 w pliku. (2) K3: actionlint 1.7.12 -no-color w świeżym worktree 66d2b90d: exit 0, brak jakichkolwiek ostrzeżeń (shellcheck 0.9.0 z /usr/bin w PATH). Ten sam wynik dla stanu wip FETCH_HEAD (informacyjnie, .github/workflows/rust-renderer.yml zmieniony w wip od bazy). (3) K4 (test anty-samooszukiwania), wszystko na kopiach w scratchpad: a) rust-renderer.yml sprzed naprawy d7116a5c7 (d7116a5c7^), uruchomiony z nazwą ścieżki .github/workflows/ w repo testowym, bez argumentów: exit 1, dwa błędy context "runner" is not allowed here (linie 101:29 i 102:37). b) ta sama wersja z literówką run-on zamiast runs-on w kluczu joba: exit 1, "unexpected key run-on" plus "runs-on section is missing" dla każdego joba. c) ta sama wersja z needs: [nieistniejacy-job]: exit 1, job-needs "does not exist". d) HEAD rust-renderer.yml bez zmian: exit 0; HEAD z ponownie wprowadzonym runner.temp w env joba: exit 1. (4) K2 zasięg: plik future.yml z needs: [brak] dodany do .github/workflows, bez argumentów: wykryty, exit 1. (5) Test integracji shellcheck: blok run z błędem składni (brak fi) przy shellcheck w PATH: 4 błędy SC1046/SC1047/SC1072/SC1073, exit 1. Ten sam plik bez shellcheck w PATH: exit 0 bez komunikatu, czyli błąd jest niewidoczny. Potwierdza to sens kroku "Shellcheck z runnera (wymagany)". (6) Dispatch K1 (pozostałe elementy) sprawdzone grepem na pliku, patrz tabela.
BLOKADY: K6 (przebieg actionlint na gałęzi zielony po pushu) nie jest mierzalne przed pushem; push i rerun CI są poza zakresem FC.
RUNDY: 2/5. Zarzutów (Zarzuty do rozstrzygnięcia) brak, odpowiedzi brak, więc żadnego orzeczenia NAPRAW/ODDAL/DO DECYZJI CZŁOWIEKA nie wydaję. Dispatch w 00-dispatch.md nie zawiera dopisków rund (jest tylko nagłówek RUNDA: 1/5), więc zestaw kryteriów = K1-K6 z tego pliku. Katalogu raportów (poza 00-dispatch.md) nie czytałem zgodnie z dispatchem, więc tez r1/r2 operatora nie były weryfikowane.

Tabela kryteriów końca (stan 66d2b90d):
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
| K1 push + pull_request z paths .github/** | grep -n w actionlint.yml: linie 13-19, paths: - ".github/**" przy push i pull_request | spełnione |
| K1 workflow_dispatch | linia 20 | spełnione |
| K1 permissions contents: read | linie 22-23 | spełnione |
| K1 własna concurrency | linie 25-27, group z github.workflow i github.ref, cancel-in-progress: true | spełnione |
| K1 limit 5 min | linia 33, timeout-minutes: 5 | spełnione |
| K1 actionlint w przypiętej wersji z weryfikacją SHA-256, bez skryptu z gałęzi main | linie 38-39 (1.7.12, SHA); krok 59-68 pobiera release URL i sha256sum -c; sha256 oficjalnego pliku zgadza się z wartością w pliku (patrz TESTY 1) | spełnione |
| K2 sprawdza wszystkie pliki w .github/workflows, także przyszłe | actionlint bez argumentów: wykrył nowy future.yml (TESTY 4) | spełnione |
| K2 wersja shellcheck z runnera opisana | komentarz linie 46-49 opisuje źródło (obraz ubuntu-latest) i wymaga obecności; krok 50-57 loguje shellcheck --version; brak obecności = exit 1 | spełnione (opis i log). Zastrzeżenie: wersji nie przypięto, patrz uwaga 2 |
| K3 wynik dla obecnych plików: 0 błędów | actionlint -no-color, exit 0, zero wyjścia (TESTY 2) | spełnione |
| K3 istniejące ostrzeżenia naprawione lub uzasadniony wyjątek | brak ostrzeżeń do naprawy; rust-renderer.yml i frontend-v2.yml nietknięte (diff względem bazy pusty) | spełnione (nic do zrobienia) |
| K4 wersja sprzed naprawy d7116a5c7 czerwieni to samo polecenie | TESTY 3a: exit 1, context runner not allowed | spełnione |
| K4 + literówka w kluczu | TESTY 3b: exit 1 | spełnione |
| K4 + nieistniejący needs | TESTY 3c: exit 1 | spełnione |
| K5 ograniczenie opisane | komentarz linie 7-9 (niepoprawny inny workflow nie blokuje, błąd w actionlint.yml blokuje). Zachowania GitHub nie mierzono lokalnie | spełnione jako opis |
| K6 przebieg na gałęzi zielony po pushu | nie mierzalne przed pushem (patrz BLOKADY) | niemierzalne lokalnie |
| Reguła anty-samooszukiwania: brak globalnego wyłączania reguł | brak flag -ignore ani pliku konfiguracyjnego actionlint.yaml; działania potwierdzone testem wykrywania (TESTY 3, 5) | spełnione |
| git diff --check, zakres = allowlista | git diff --check 855d6436..66d2b90d: czysto | spełnione |

ZAPISANE WNIOSKI (sprawdzone tezy z pliku):
- Tezy o błędach wykrywanych przez actionlint (runner w env joba, literówka, needs) są prawdziwe na kopiach z tego repo.
- Komentarz linia 34-36 (kontekst runner w env joba odrzucał rust-renderer.yml) zgadza się z opisem commitu d7116a5c7 i z wynikiem actionlint.
- Teza komentarza, że brak shellcheck wyciszałby sprawdzanie run:, jest prawdziwa (TESTY 5). Krok wymagający shellcheck jest uzasadniony.
- Teza K5 (GitHub odrzuca tylko plik z błędną składnią) nie jest mierzalna lokalnie; traktuję ją jako opis ograniczenia, nie jako dowód.

USTALENIA DO NAPRAWY PRZED INTEGRACJĄ: brak. Uwagi poniżej nie wymagają poprawki przed integracją.

UWAGI (nie blokują):
1. K6 pozostaje do sprawdzenia po pushu i zielonym przebiegu actionlint na gałęzi (poza zakresem FC).
2. Wersja shellcheck na ubuntu-latest nie jest przypięta; krok ją tylko loguje. Lokalnie zmierzono shellcheck 0.9.0, a wersja runnera nie była sprawdzona. Różnica może wpłynąć na wynik lintu, więc to dobry kandydat do notatki w integracji, nie błąd.
3. Gałąź ma bazę 855d6436, a wip ma 44 nowsze commity (FETCH_HEAD a512edfad), w tym zmianę .github/workflows/rust-renderer.yml. Przed integracją trzeba sprawdzić merge/rebase. Lint stanu wip (informacyjnie) wypada z exit 0, ale to nie zastępuje sprawdzenia integracji.
4. Krok pobierania używa curl bez --retry. Przejściowy błąd sieci zakończy job na czerwono. To kosmetyka, nie wada poprawności.
5. Wyniki K4 zmierzono na kopiach w scratchpad, nie w repo, zgodnie z zasadą mutacji przez kopię.

DEPLOY/PUSH: NIE WYKONANO

NASTĘPNY KROK: Orkiestrator po Final Control przeprowadza integrację (merge/rebase z wip z uwzględnieniem uwagi 3). Po pushu i zielonym przebiegu actionlint na gałęzi domykam K6 (poza zakresem tej rundy).
