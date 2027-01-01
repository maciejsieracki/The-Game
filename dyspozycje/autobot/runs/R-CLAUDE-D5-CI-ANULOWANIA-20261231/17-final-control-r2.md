STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ANULOWANIA-20261231
GOAL: Poz. 163. Ustalić przyczynę anulowań przebiegów na rust-port-wip/civ3-claude-20261220 po scaleniu ci-cancel i zapewnić, że każdy push na wip (albo ostatni z serii) dostaje pełny przebieg. Final Control rundy 2: rozstrzygnięcie zarzutów 1-3 i pomiar kryteriów K1-K3 na stanie e3c049e31182647a7de7f202091c5ff3bad1ad3b.
ZMIANY/COMMIT: brak (Final Control nie commituje i nie zmienia kodu). Ocenione: gałąź claude-wip/d5-anul, HEAD e3c049e311 (potwierdzone: git rev-parse). Zakres względem bazy f36de2b143 (merge-base zgodny): 19 plików, wszystkie w allowliście (.github/workflows/** 13 plików, tools/ci-cancel-wip.test.mjs, katalog runu). gra/ nietknięte. Worktree tymczasowy (detached e3c049e311) usunięty; brak .target cargo.

TESTY (pomiar na e3c049e311):
  - actionlint .github/workflows/*.yml: rc 0.
  - git diff --check f36de2b143 HEAD: rc 0.
  - node --test tools/ci-cancel-wip.test.mjs: 8/8 pass.
  - wszystkie tools/**/*.test.mjs (25 plików, osobno): 0 fail.
  - mutacja: group w tools-testy.yml przepisana na per-ref (`group: tools-testy-${{ github.workflow }}-${{ github.ref }}`) → 3 testy czerwone (6, 7, 8); plik przywrócony (cmp zgodny, git status czysty); po przywróceniu 0 fail.
  - Spot-check GitHub API (odczyt): joby 0 dla przebiegów 52982856648, 53040183215, 53040743858, 53024056486.
  - Powiązania czasowe z przyczyny potwierdzone API: 443661c2e7 anul. 15:02:22Z vs f6bfc4d996 utw. 15:02:21Z; 546483fb5d anul. 19:18:25Z vs 9b951a538d utw. 19:18:24Z.

TABELA KRYTERIÓW (K1-K3 z dispatchu; dispatch nie ma dopisków rund poza RUNDA 1/10):
kryterium | pomiar (polecenie i wynik) | wynik
K1: tabela anulowanych przebiegów na wip po scaleniu ci-cancel z przyczyną | gh api runs?branch=rust-port-wip/civ3-claude-20261220&status=cancelled, filtr created_at >= 14:35:00Z: 41 przebiegów; porównanie run id z tabelą 10-operator-r1.md (wiersze 1-40): wszystkie 40 wierszy w API, zero wierszy tylko w tabeli; jedyny przebieg poza tabelą: 8250fa29df (53040743858, tools-testy, utw. 21:24:57Z, anul. 21:30:27Z), czyli po jawnym odcięciu 21:24:58Z; każdy wiersz ma kolumnę przyczyny i przebieg zastępujący | spełnione (dla jawnego odcięcia 21:24:58Z)
K2: poprawka tak, by każdy push na wip albo ostatni z serii dostawał pełny przebieg; test pilnuje; mutacja czerwieni | grep 'group:' we wszystkich 13 plikach z regułą wip: group zawiera github.sha na gałęzi wip; cancel-in-progress na wip = false we wszystkich 13 (code-language.yml bez zmian, grupa per run_id, nie kolidує); test 'the branch-rule workflows key the group by github.sha' (>= 13 plików) zielony; mutacja per-ref: 3 testy czerwone (opis wyżej) | spełnione co do kodu i testu; skutek na żywym CI niezweryfikowany (push zabroniony) - patrz ograniczenia
K3: actionlint, tools/*.test.mjs, git diff --check | actionlint rc 0; 25/25 plików tools zielonych; diff --check rc 0 | spełnione
Opis ograniczeń GitHub (wymóg dispatchu) | obecny w raporcie Operatora (BLOKADY/ograniczenia 1-3) i zgodny z GitHub: jedna pending run na grupę, nowy pending anuluje poprzedni | spełnione
Kryteria niemierzalne: skutek poprawki na żywym CI wip (czy nowe pushe dostają pełny przebieg) - wymaga pusha, który jest zakazany w tym temacie; zmierzone tylko statycznie (konfiguracja + test + mutacja).

ROZSTRZYGNIĘCIE ZARZUTÓW:
1. NAPRAW/ODDAL: ODDAL. Zarzut tezy "tabela ma 38, brakuje 061a4675fc i cd9c4b052c" dotyczy stanu sprzed poprawki. W e3c049e311 tabela ma 40 wierszy (w tym 39: 061a4675fc, 40: cd9c4b052c), wszystkie 40 run id istnieje w API, suma „Razem: 40 (tools-testy.yml 31, rust-engine 2, rust-lint 2, rust-renderer 2, msrv 1, frontend-v2 1, tauri-gpu3d 1)" jest zgodna z wierszami, a odcięcie 21:24:58Z jest podane. Uwaga (nie blokuje): po tym odcięciu doszedł przebieg 8250fa29df (anulowany 21:30:27Z); tabela jest migawką z jawnym odcięciem, więc nie jest błędna.
2. NAPRAW/ODDAL: ODDAL. Zarzut „brak kolumny przyczyna w nagłówku tabeli (10-operator-r1.md:20)" jest fałszywy: nagłówek w e3c049e311 ma kolumnę „przyczyna (przebieg zastępujący w tej samej grupie)” i każdy wiersz podaje przebieg zastępujący z czasem UTC (np. klaster 15:25:58 ↔ 9934519fc6 utw. 15:25:57Z; 19:28:29 ↔ 59ea481d0b utw. 19:28:28Z; 21:24:58 ↔ 8250fa29df utw. 21:24:57Z).
3. NAPRAW/ODDAL: ODDAL (jako defekt kodu). Teza o SHA 42b99f42b8a6e4c4b1e2d3f0a4f1e2b0c9d8e7f6 jest prawdziwa: obiekt nie istnieje w repo (git cat-file -t: could not get object info). Teza o „faktycznym HEAD” 42b99f42b84e717dee536ba3b2df83d55d111c6b jest fałszywa: HEAD gałęzi claude-wip/d5-anul to e3c049e31182647a7de7f202091c5ff3bad1ad3b (zgodny z zadaniem); 42b99f42b84 to commit „raport Operatora rundy 2”. Poprawny stan końcowy rundy: e3c049e311. Korekta wpisu w dispatchu należy do orkiestratora, nie do zmian w kodzie.

PRZYCZYNA (zweryfikowana): per-ref concurrency group na wip + cancel-in-progress false = GitHub trzyma jeden pending na grupę i nowy pending anuluje poprzedni bez startu jobów (0 jobów w próbce). Poprawka K2 (group z github.sha tylko na wip) usuwa kolizję; koszt: więcej równoległych przebiegów na wip (decyzja o planie runnerów, nie o progu CI).

DEFEKTY KODU: brak do naprawy przed integracją.

BLOKADY: brak. Ograniczenia: (1) poprawka K2 nie jest jeszcze na origin wip, więc anulowania nadal trwają dla pushy przed integracją (ostatni: 8250fa29df); (2) brak weryfikacji live po pushu (push zakazany); (3) poprawka nie cofa już zakolejkowanych przebiegów; (4) koszt równoległości.

RUNDY: 2/10 (ostatni werdykt: PASS-WITH-NOTES, defenseNeeded=false)

NASTĘPNY KROK: integracja przez orkiestratora po tym Final Control (Operator/Evaluator/FC nie integrują); push na wip tylko po osobnej autoryzacji właściciela; po pushu sprawdzić, że każdy nowy SHA na wip ma przebieg.

DEPLOY/PUSH: NIE WYKONANO
