# 11-evaluator-r1 — R-CLAUDE-D5-BRAMKI-SONDY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SONDY-20261231 (poz. 187, runda 1/10)
GOAL: Lokalna bramka frontend-v2-harnesy-kb ma odtwarzać sondy NODE_OPTIONS kroku CI „K-series harnesses B” (READ_PROBE, WEB_PINS_PROBE) i sprawdzać ich wynik, tak aby zielony bieg lokalny dowodził zachowania pod sondami.

ZMIANY/COMMIT: oceniany commit 79c8a64280 (gałąź claude-wip/d5-sond, baza 26d5e6ef31).
- Diff względem bazy (bez plików dispatchu i raportu Operatora w katalogu runu): wyłącznie tools/bramki-przed-push.map.json. Mieści się w allowlist (tools/**). Nic poza tools/ i katalogiem runu; gra/ nietknięte (git diff --stat dla gra/ i src-tauri/ pusty); git diff --check czysty.
- JSON poprawny (parsowanie python3 -I). Zmienione tylko: opis i polecenie bramki frontend-v2-harnesy-kb, opis frontend-v2-testy-node (zdanie o sondzie pinów), powody rozbieżności (11 harnessów K-B, straznik pinów, straznik --dynamic). Wzorce rozbieżności zachowane, więc testy K2 dalej dopasowują tekst.
- Polecenie bramki: 11 wywołań node w tej samej kolejności i z tymi samymi argumentami co krok CI „K-series harnesses B” (frontend-v2.yml, linie 242–268), eksport CI_PATHS_PROBE_LOG / CI_WEB_PINS_PROBE_LOG, NODE_OPTIONS z obu sond, kasowanie NODE_OPTIONS przed strażnikami, strażniki po harnessach. Kod wyjścia: najpierw błąd harnessu, potem strażnik. Zgodne z krokiem CI.
- Uwaga do zakresu (nie defekt): w CI strażniki dostają log całego joba; lokalnie log tylko 11 harnessów K-B. Opisane w powodach rozbieżności i w BLOKADACH Operatora.

TESTY (wykonane przeze mnie w świeżym worktree eval-D5-BRAMKI-SONDY-20261231-r1 na 79c8a64280, usuniętym po ocenie; npm ci w src-tauri/frontend-v2, bez cargo):
1. Bramka zielona bez mutacji: polecenie bramki z tools/bramki-przed-push.map.json, katalog src-tauri/frontend-v2: rc 0. Harnessy: k08a/k08c/k08d/k08e/k09a/k09b/k01b (WYNIK ZIELONE X,E,F,P,N,J), k02-styles (różnic 0), k05a-units (różnic 0). Strażnik pinów: „every pin named by a git call is listed”. Strażnik --dynamic: 57 plików repo poza frontend-v2, 0 niepokrytych, „ok”. Czas: real 28,70 s, user 9,77 s, sys 1,41 s.
2. Czas starej bramki (map z 26d5e6ef31, te same warunki, pojedynczy bieg): real 28,82 s, user 9,18 s, sys 1,33 s, rc 0. Różnica CPU około +0,6 s user; wall w granicach szumu. Pomiary pojedyncze, przy obciążeniu innymi tematami.
3. Mutacja A (poprawiona przeze mnie): odczyt tools/bramki-przed-push.map.json w src-tauri/frontend-v2/tools/dom-harness/run-k05a-units.mjs, wstawiony PO linii shebang. Wynik: rc 1, strażnik --dynamic: „read outside paths: tools/bramki-przed-push.map.json (read by tools/dom-harness/run-k05a-units.mjs)”. Plik przywrócony z kopii (cmp OK).
   Uwaga: moja pierwsza próba wstawiła import PRZED shebang, co dało SyntaxError i czerwień z niewłaściwego powodu. Nie została zaliczona; powtórzona poprawnie.
4. Mutacja B (poprawiona przeze mnie): spawnSync('git', ['show','abcdef1:x']) w run-k08a-units.mjs po linii shebang. Wynik: rc 1, strażnik pinów: „web-pins: tools/dom-harness/run-k08a-units.mjs runs git show abcdef1:x with pin abcdef1, which is not listed for job frontend-v2”. Plik przywrócony z kopii (cmp OK). Pierwsza próba miała ten sam błąd shebang (SyntaxError) i nie została zaliczona.
5. K3: node --test na 25 plikach tools/**/*.test.mjs: 880 z 880 zielonych, 0 błędów, rc 0 (real 39,6 s, user 34,8 s; obciążenie różne od Operatora, 56,8 s real u Operatora).
6. Kontrola zgodności z CI: kolejność, argumenty, pin (git archive 9b019a7d...; obiekt obecny lokalnie), rozbieżności w mapie dla kroków K-B — zgodne z frontend-v2.yml.

BLOKADY:
- Zakres strażników (opisany przez Operatora, nie defekt tematu): log bramki obejmuje tylko 11 harnessów K-B, a nie cały job CI. Lokalny strażnik pinów nie widzi żadnego wywołania git z node (0 git calls w zwykłym biegu), więc w zielonym biegu jego przejście jest puste; realną czerwień pinów pokazuje dopiero mutacja B.
- Bramka frontend-v2-harnesy-k (K-A, pin edb8fb56) nadal nie ma sond; poza zakresem poz. 187, do osobnego tematu.
- Sondy w CI nie zostały potwierdzone w GitHub Actions (brak pusha, zgodnie z zakazem).
- Gałąź claude-wip/d5-sond zawiera trailer Co-Authored-By: Claude Haiku 5.5 oraz Claude-Session zgodny z instrukcją systemową sesji. Dispatch prosił o „Claude <noreply@anthropic.com>”; Operator zaznaczył to do decyzji orkiestratora. Nie blokuje.

RUNDY: 1/10 (brak powrotów; ta runda bez FAIL)

NASTĘPNY KROK: Final Control (runda 1) na 79c8a64280: zweryfikować allowlistę i werdykt niniejszego raportu; decyzję o trailerze commita pozostawić orkiestratorowi. Integracja i READY_FOR_DEPLOY wyłącznie po Final Control przez orkiestratora.

DEPLOY/PUSH: NIE WYKONANO
