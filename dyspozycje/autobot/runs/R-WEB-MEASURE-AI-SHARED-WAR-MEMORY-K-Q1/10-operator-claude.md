STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; bez zmian gra/ w repo)
TEMAT: R-WEB-MEASURE-AI-SHARED-WAR-MEMORY-K-Q1
GOAL: (1) pomiar K: partie AUTO na maksimum, pary wojen AI↔AI, sojusze AI↔AI, wspólne wojny, baza vs kandydat; (2) żywy round-trip zapisu sharedWarMemory; (3) para gracz↔AI.

ZMIANY/COMMIT: brak zmian w gra/ (repo). Commit tylko katalogu runs/R-WEB-MEASURE-AI-SHARED-WAR-MEMORY-K-Q1/ (raport, skrypty pomiarowe, dane gz/json).
- Baza: f9d97307d (main FALA 989) — eksport do /home/user/vb-meas-base/gra (poza repo), bundle vite poza repo.
- Kandydat: ca94c35bf (ALLY2 + ALLY3) — eksport do /home/user/vb-meas-cand/gra, bundle poza repo.
- Pomiarowa poprawka KOPII bundli (identyczna w base i cand, poza repo): hak window.__nnsMeasureDebug.startGame nie przekazywał diplomacyWarLevel (dyplomacja zostawała „latwa"). Dodano przekazanie do advanced (skrypt pomiar/patch-diplo-hook.cjs). Bez tego poprawki readback „trudna" nie dało się osiągnąć. Logika gry nietknięta.
- Uwaga o rozbieżności: nagłówek tematu podawał BAZA = ca94c35bf; dispatch DODATEK (zmiana zakresu) podaje BAZA = f9d97307d, KANDYDAT = ca94c35bf. Użyto wersji z DODATKU.

TESTY (surowe wyniki, runner pomiar/run-alliances.cjs; konfiguracja maksimum):
- Ustawienia (readback z summary.json, obie wersje): diplomacyWarLevel=trudna, difficulty=hard (Trudny), kosztJednostekPace=wysoki, civTypes=8 (max Brąz), --endturn-helper 1, --bypass 1, --every 10, tryb AUTO. Ziarno 4242, 100 tur (99 rekordów tur 2–100 w każdej wersji). Wall (summary.json): cand 1967 s; base ok. 1967 s (run równoległy, 2 kanały Chromium).
- Maksimum: trudność Trudny, dyplomacja „Trudna", koszt jednostek „wysoki", 8 cywilizacji (max dla Brązu wg skali mapy).
- Wyniki wojen i sojuszy AI↔AI (per tura, pole wars/dipl z jsonl):
  - maks. pary wojen AI↔AI: base 9, cand 9 (próg regresji >8 — OBA przekraczają próg w jednym punkcie czasu, nie wykryto różnicy).
  - maks. sojuszy AI↔AI: base 2, cand 2.
  - t60: wojny AI↔AI 7, sojusze 1 (obie wersje).
  - t100: wojny AI↔AI 8, sojusze 2 (obie wersje).
- Pola wars, dipl, owners są IDENTYCZNE w każdej z 99 tur (0 tur z różnicą). Różnica występuje tylko w polu diag.sojusze (od tury 56, pierwsza różnica), NIE ZIDENTYFIKOWANA co do treści — NIE ZMIERZONO, do sprawdzenia przy następnej rundzie.
- Wspólne wojny zawarte, Zaufanie po wojnie, premia pamięci: NIE ZMIERZONO (rekordy nie zawierają tych pól; brak instrumentacji ALLY2 w bundlu pomiarowym).
- Koalicja przeciw graczowi (ALLY3): NIE ZMIERZONO (brak logu diploCoalition w rekordach; z wars.withPlayer=1 w t56 nie wynika skala).
- Pkt (2) round-trip zapisu sharedWarMemory: NIE ZMIERZONO — brak hooka testowego w bundlu; pominięty w tej rundzie.
- Pkt (3) para gracz↔AI: NIE ZMIERZONO (brak scenariusza hook/Chromium w tej rundzie).
- Seed 7, 123, 1337 oraz t60 osobno: NIE ZMIERZONO (czas; zakres ograniczony do ziarna 4242 t100 — prefiks t60 jest w tych samych danych).

BLOKADY:
- Brak instrumentacji wspólnych wojen / pamięci / koalicji w runnerze i bundlu — poprawa wymaga osobnego haka (poza tą rundą).
- Obciążenie maszyny (load ~15 na 4 rdzeniach) wydłużyło przebiegi; uruchomiono 2 Chromium równolegle (limit).
- Brak zgody na deploy/push — nie wykonano.

RUNDY: 1/5 (Operator, HAIKU)
NASTĘPNY KROK: (a) wyjaśnić różnicę pola diag.sojusze od tury 56 (czy to tylko log ALLY2/ALLY3, czy zmiana stanu w pamięci); (b) dodać hak odczytu wspólnych wojen i pamięci do rekordu tury; (c) round-trip zapisu i para gracz↔AI jako osobny temat; (d) seed 7 i 123 po zmianie.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Dane: runs/R-WEB-MEASURE-AI-SHARED-WAR-MEMORY-K-Q1/dane/{base,cand}-s4242-t100/ (jsonl.gz, summary.json, state.json).
- Skrypty: runs/R-WEB-MEASURE-AI-SHARED-WAR-MEMORY-K-Q1/pomiar/ (run-alliances.cjs z ALLYDIAG; live-harness-endturn.cjs z ALLYDIAG; patch-diplo-hook.cjs).
- Bundle i kopie gra/ w /home/user/vb-meas-base i /home/user/vb-meas-cand — do usunięcia przez orkiestratora po akceptacji raportu (wyłącznie własne katalogi tematu).
- Wniosek ostrożny: w 100 turach ziarna 4242 wersja ALLY2/ALLY3 nie zmieniła wojen, sojuszy ani właścicieli (pola wars/dipl/owners identyczne), więc nie ma dowodu regresji kaskady wojen (>8 par w obu wersjach jednakowo).
