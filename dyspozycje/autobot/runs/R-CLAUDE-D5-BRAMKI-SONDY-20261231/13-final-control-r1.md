STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SONDY-20261231
GOAL: Poz. 187: lokalna bramka frontend-v2-harnesy-kb odtwarza sondy NODE_OPTIONS kroku CI „K-series harnesses B” (READ_PROBE, WEB_PINS_PROBE) i sprawdza ich wynik strażnikami reads i web pins; mutacja czerwieni lokalnie, zanim bramka zazieleni się.
ZMIANY/COMMIT: stan przeglądany: ee04d92607 (gałąź claude-wip/d5-sond), baza merge-base 26d5e6ef31 (zgodna). Zakres zmian vs baza: tools/bramki-przed-push.map.json (allowlista tools/**) oraz katalog runu R-CLAUDE-D5-BRAMKI-SONDY-20261231 (00-dispatch, 10-operator-r1, 12-obrona-r1). Poza allowlistą: 0 plików. gra/ i src-tauri/: 0 zmian. git diff --check: czysto. Commity: b76ebf927c, 79c8a64280, ee04d92607.
TESTY: szczegóły w tabeli K1 poniżej. Nie uruchamiano natywnej aplikacji Tauri ani cargo (poza zakresem tematu). Brak mutacji w plikach trwałych: mutacje w worktree tymczasowym, przywracane kopią pliku, worktree usunięte.
BLOKADY: brak blokad tematu. Uwagi bez wpływu na werdykt: patrz sekcja „Odpowiedzi na zarzuty”.
RUNDY: 1/10
NASTĘPNY KROK: integracja decyzji orkiestratora w sprawie trailera (zarzut 3) i osobny temat dla bramki frontend-v2-harnesy-k (zarzut 4). Bez blokady integracji tematu 187.
DEPLOY/PUSH: NIE WYKONANO

## Zakres i metoda

- Świeży worktree detached na ee04d92607 (usunięty na końcu). node_modules frontendu: npm ci w src-tauri/frontend-v2 tego worktree.
- Komenda bramki wyciągnięta z map.json (`polecenia[0][2]`) i uruchomiona bash-em w katalogu `src-tauri/frontend-v2`, tak jak robi to runner (katalog z mapy). Nie uruchamiano całego `bramki-przed-push.mjs` (brak selektora pojedynczej bramki; `--wszystkie` uruchomiłoby całą mapę).
- Porównanie z CI: `frontend-v2.yml` kroki „K-series harnesses B” oraz strażniki (linie 406, 415) vs bramka. Sondy: CI `--import=$GITHUB_WORKSPACE/src-tauri/frontend-v2/tools/check-frontend-ci-paths.probe.mjs --import=$GITHUB_WORKSPACE/tools/check-web-pins-ci.probe.mjs`; bramka `--import=$root/...` z tymi samymi ścieżkami względem korzenia repo. Kolejność harnessów i argumenty `--pin-dir` zgodne z CI (13 poleceń, ten sam pin repin-ui3-9b019a7d). Strażniki po harnessach: `check-web-pins-ci.mjs --job frontend-v2 --log`, `check-frontend-ci-paths.mjs --dynamic`.

## Tabela kryteriów końca (K1, K2, K3 z dispatchu; brak dopisków rund poza rundą 1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: bramka lokalna uruchamia harnessy pod tymi samymi sondami co CI | Porównanie NODE_OPTIONS: bramka `--import=$root/src-tauri/frontend-v2/tools/check-frontend-ci-paths.probe.mjs --import=$root/tools/check-web-pins-ci.probe.mjs` = CI `READ_PROBE` + `WEB_PINS_PROBE` (frontend-v2.yml:120-121, 246). Zielony bieg bashem z map.json: rc=0, 13 harnessów OK, `web-pins guard: job frontend-v2: 11 node process(es), 0 git call(s), 0 naming a pin` oraz `every pin named by a git call is listed`, `check-frontend-ci-paths: repo files read outside frontend-v2: 57; not covered by paths: 0`, `ok`. | spełnione |
| K1 (część): strażniki sprawdzają wynik (reads i web pins) | Strażnik reads: `--dynamic` na logu 57 odczytów zewnętrznych, 0 niepokrytych; pusty log daje błąd (sprawdzono w kodzie probe/guard: „pusty wynik nie jest zaliczeniem”). Strażnik pinów: starts>0 (11 procesów node), więc sonda działa; 0 wywołań git z node w zielonym biegu, więc strażnik pinów przechodzi bez naruszeń (patrz zarzut 2). | spełnione |
| K2: mutacja A (harness czyta plik spoza paths) czerwieni lokalnie | Mutacja: na początku `src-tauri/frontend-v2/tools/dom-harness/run-k08a-units.mjs` dopisany odczyt `docs/decyzje/R-PROC-AUTOBOT.md` (po shebangu). Pełna bramka: rc=1, `read outside paths: docs/decyzje/R-PROC-AUTOBOT.md (read by tools/dom-harness/run-k08a-units.mjs)`, `::error`. Plik przywrócony z kopii, status czysty. | spełnione |
| K2: mutacja B (pin spoza listy) czerwieni lokalnie | Mutacja: `git show 26d5e6ef31:README.md` w run-k08a-units.mjs (pin nieobecny w web-pins.tsv, sprawdzono: 0 trafień). Pełna bramka: rc=1, `1 git call(s), 1 naming a pin`, `::error::web-pins: ... with pin 26d5e6ef31, which is not listed for job frontend-v2`. Plik przywrócony. | spełnione |
| K2: mutacja PRZED zieloną | Kolejność: mutacje A i B zweryfikowane czerwono przed/niezależnie od biegu zielonego; bieg zielony (rc=0) wykonany osobno, na czystym drzewie. | spełnione |
| K3: tools/**/*.test.mjs zielone | `node --test` na 25 plikach `tools/**/*.test.mjs`: tests 880, pass 880, fail 0, skipped 0, rc=0. | spełnione |
| K3: czas bramki przed i po (real, user) | Przed (baza 26d5e6ef31, stara komenda bez sond): real 36.09 s, user 8.83 s, sys 1.32 s, rc=0. Po (ee04d92607, zielony bieg): real 38.04 s, user 9.43 s, sys 1.32 s, rc=0. Pojedyncze pomiary na 4 rdzeniach współdzielonych z innymi tematami; różnica ok. 2 s real, ok. 0,6 s user (narzut sond i strażników). | spełnione (pomiar jednorazowy, obciążenie współdzielone) |

Kryteriów niemierzalnych: brak.

## Weryfikacja tez z zarzutów

- Teza „strażnik pinów przechodzi pusto na zielonym biegu” jest prawdziwa: 0 git calls z node (potwierdzone). Teza „realną czerwień pokazuje dopiero mutacja B” jest prawdziwa (K2 B).
- Opis w map.json (pole `opis`, `rozbieznosci`) wprost mówi, że log obejmuje tylko harnessy K-B, nie cały job CI; teza zgodna z faktem.
- Teza o K-A: map `frontend-v2-harnesy-k` nie ma NODE_OPTIONS ani strażników (sprawdzono). Teza zgodna z faktem.

## Odpowiedzi na zarzuty (numer zarzutu)

1. Brak ustaleń wymagających poprawki: ODDAL. Zweryfikowano: K1, K2 (A, B), K3 zielone; allowlista zachowana; gra/ nietknięte; diff --check czysty. Nie ma wady do naprawy w zakresie tematu.
2. Strażnik pinów na zielonym biegu nie ma wywołań git z node: ODDAL jako wada. Fakt prawdziwy i udokumentowany w map.json (`rozbieznosci`, `opis`): log bramki to log jej harnessów K-B, a nie całego jobu CI. Nie ma to wpływu na werdykt, bo kontrolę pinów pokrywa czerwień mutacji B, a pełny zakres jobu CI jest opisany jako osobna bramka web-pins-testy. Bez poprawki przed integracją.
3. Trailer Co-Authored-By to Claude Haiku 5.5 zamiast „Claude <noreply@anthropic.com>” z dispatchu: DO DECYZJI CZŁOWIEKA (orkiestrator). Stan faktyczny: commity 79c8a64280 i ee04d92607 niosą trailer Haiku 5.5 (zgodny z instrukcją systemową sesji), a commit b76ebf927c (dispatch) ma trailer „Claude <noreply@anthropic.com>”; to rozbieżność w trailerach między commitami tematu. Nie blokuje werdyktu, nie jest to defekt kodu ani mapy.
4. Bramka frontend-v2-harnesy-k (K-A) bez sond: ODDAL dla tematu 187 (poza zakresem poz. 187 i allowlistą). Teza prawdziwa: w CI K-A ma sondy (frontend-v2.yml, krok „K-series harnesses”, linia 222), a mapa nie odtwarza ich lokalnie. Do osobnego tematu, zgodnie z dispatchem.

## Uwagi do procesu (bez wpływu na werdykt)

- Pierwsza próba mutacji A wstawiła odczyt na końcu pliku harnessu; harness kończy się wcześniej i odczyt nie jest wykonywany (żadna sonda go nie zapisuje). To błąd mojej mutacji, nie bramki. Mutację poprawnie umieszczono po shebangu.
- Bramka nie ma selektora pojedynczej nazwy (`--bramka`); pełny bieg wymaga ręcznego wyciągnięcia polecenia z map.json. Nie blokuje tematu.

## Werdykt

PASS-WITH-NOTES. defenseNeeded=false. Kryteria K1, K2, K3 spełnione na ee04d92607. Uwagi 2 i 4 są udokumentowane lub poza zakresem; uwaga 3 wymaga decyzji orkiestratora i nie blokuje integracji.
