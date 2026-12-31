STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-CI-MAP-FLAT-ODCZYT-20261231
GOAL: Wiadomo, od którego commita map_flat przekracza próg i dlaczego; raport dla D1. Runda 2: naprawa zarzutów Evaluatora r2 (15-evaluator-r2.md, pkt 1–6): domknięcie liczby czerwonych przebiegów, stanu wip, jawne „nie ustalono commita” z powodem, mapowanie ustaleń na miejsca naprawy oraz rozdzielenie liczb zakresu plików. Nie ustalono commita przekraczającego próg; mechanizm nieustalony (zob. BLOKADY).

ZMIANY/COMMIT: allowlista = katalog runu. Zmienione pliki: `14-operator-r2.md`, `WNIOSEK.md`, `10-operator-r1.md`, `16-obrona-r2.md`. Zero zmian kodu, progów, `gra/` i workflow. SHA commita obrony: w polu commit odpowiedzi orkiestratora (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-map-flat`, gałąź `claude-wip/d5-map-flat`). Nieśledzony `11-evaluator-r1.md` nie jest dziełem tej rundy i nie jest dodawany do commita.

TESTY:
- Źródła: `git` (fetch gałęzi wip, ancestry, `git diff --numstat`) oraz `gh run list` / `gh run view` (workflow `rust-renderer.yml`). Cargo i build nie były uruchamiane.
- K1, przebiegi kluczowe (wszystkie z jobem „Web vs Rust screenshot comparison”):

  | run | sha | gałąź | wynik joba | utworzony (UTC) | liczba scen w logu | map_flat w logu |
  |---|---|---|---|---|---|---|
  | 52791791103 | e1ca975238 | rust-port-wip/civ3-claude-20261220 | success | 2026-12-30 16:28 | 122 (lista kończy się na `battle_field_near`) | brak sceny (nie wykonywana) |
  | 52797676411 | 76a9f610dd | rust-port-wip/claude-d1-scena-zloza-ulepszenia-fc | failure | 2026-12-30 17:01 | 132 | FAIL: ROI `zloze_sol@16,7#1` [367,185 20x22] SSIM=0.8906 < 0.9 |
  | 52810260896 | fa4c965b59 | rust-port-wip/civ3-claude-20261220 | failure | 2026-12-30 18:11 | 132 | ten sam wynik: ROI `zloze_sol@16,7#1` SSIM=0.8906 → FAIL |

- Pkt 4 (liczba czerwonych, migawka 2026-12-31 ok. 02:25 UTC): potomkowie `2fd3147c23` w 200 ostatnich przebiegach: 25 (23 `failure`, 2 `queued`). Wszystkie 23 `failure` mają w logu `map_flat` FAIL. Lista 23 przebiegów: `/tmp/claude-0/s/978716030049/scratchpad/map.tsv` (23 wiersze, każdy `failure`, `mapflatFAIL=1`). Wcześniejsze liczby (21 i 22) to migawki z innych chwil; liczba zmienia się w czasie.
- Pkt 5 (stan wip, migawka ok. 02:30 UTC): `git ls-remote origin rust-port-wip/civ3-claude-20261220` = c6cee003da36426900a072b608937fc9563c57f2 (po `git fetch` w worktree tą samą wartość). `fa4c965b59` i `2fd3147c23` są przodkami c6cee003da (`git merge-base --is-ancestor`); `git rev-list --count fa4c965b59..c6cee003da` = 246. Wcześniejsze wartości: 6910d8b446 (R1), 7305ff1d43 (pomiar Evaluatora r2). `gh run list --branch rust-port-wip/civ3-claude-20261220`: ostatni przebieg 62a2ddbdfd (52863553585, failure, 23:38Z), wcześniej fa4c965b59 (52810260896, failure), najnowszy success e1ca975238 (52791791103, 16:28Z). W 200 ostatnich przebiegach brak headSha c6cee003da, 7305ff1d43 i 6910d8b446.
- K2, zakres: `e1ca975238..fa4c965b59` = 23 commity nie-merge oraz 6 merge (29 w `git log`). `76a9f610dd` jest przodkiem `fa4c965b59` przez merge `92b272394a` („Integracja D1-43+44+45 sceny zloz, ulepszen i wzgorz (76a9f610d)”). `92b272394a` nie ma przebiegu CI (0 trafień w liście runów).
- K2, pliki zakresu `e1ca975238..76a9f610dd` (`git diff --numstat`): 13 plików, +1191/−44 łącznie. Z tego 7 plików związanych ze sceną: 6 plików renderera +765/−35 (gpu_web_compare.rs +65/−14, catalog.rs +472/−0, models.rs +8/−8, tools/web_compare/README.md +195/−9, entry.ts +20/−3, run.sh +5/−1) oraz workflow rust-renderer.yml +7/−3; razem 7 plików +772/−38. Pozostałe 6 plików to dokumenty runu D1 w `dyspozycje/` i `ZADANIA-DZIALOW.md`.
- Lokalnego odtworzenia (`tools/web_compare`, `WEB_COMPARE_SCENES=map_flat`) nie wykonano w tej rundzie.

BLOKADY:
- Nie ustalono commita przekraczającego próg. Powód: lokalne odtworzenie na 2b52f8e7e5 i 2fd3147c23 nie zostało wykonane w tej rundzie, bo wymaga buildu bundla web (`build-web.sh`), `cargo test` z feature gpu oraz Chrome z lavapipe, a budżet tematu i dysk wspólny (limit, zob. 10-operator-r1.md, BLOKADY pkt 1) tego nie pozwalają. Nie jest to blokada techniczna sceny.
- Mechanizm („dlaczego”) nieustalony. Hipoteza w WNIOSEK.md jest oznaczona NIEPOTWIERDZONA.
- Pośrednie commity zakresu (bac198b6bf, a9a02cdab5, df08a153c3, 8ba21a0e18, cbc194b783, 92b272394a) nie mają przebiegu CI; ich wynik dla map_flat jest nieznany.
- Lista przebiegów obejmuje 200 ostatnich; pierwszy czerwony z map_flat (52797676411) jest najwcześniejszym zweryfikowanym, a nie dowiedzionym pierwszym.
- Zasada z dispatchu: zbieżność w czasie nie jest dowodem przyczyny. Z tego raportu nie wynika, który commit w zakresie obniżył SSIM ROI `zloze_sol@16,7#1` poniżej 0.9.

MAPOWANIE ZARZUTÓW EVALUATORA r2 (15-evaluator-r2.md) NA MIEJSCA NAPRAWY:
1. Liczba czerwonych przebiegów (WNIOSEK.md, bullet „Commit wprowadzający scenę”): 21 → 23 z datą migawki; pkt 4 niniejszego raportu.
2. Stan wip (WNIOSEK.md, nowy bullet „Stan wip civ3 (K3…)”): c6cee003da, przodkowie, ostatnie przebiegi, brak przebiegów na 6910d8b446/7305ff1d43/c6cee003da; pkt 5 niniejszego raportu.
3. Brak commita z powodem (14-operator-r2.md, BLOKADY, pierwszy bullet): zastąpiono „brak blokad technicznych” jawnym „nie ustalono commita” z powodem budżetowym i dyskowym.
4. Traceability: niniejsza sekcja mapuje wszystkie ustalenia. Odniesienie „Final Control 1–6” usunięto: w katalogu runu nie ma pliku z listą 6 ustaleń Final Control rundy 1 (`11-evaluator-r1.md` ma 4 ustalenia, a ten plik jest nieśledzony). Przeczytano w tej rundzie `10-operator-r1.md`, `12-obrona-r1.md` i `WNIOSEK.md`, a ich zmiany są zweryfikowane w pkt K1–K3 powyżej.
5. Liczby zakresu plików (10-operator-r1.md, K2, bullet „13 zmienionych plików”): rozdzielono 6 plików renderera +765/−35 od workflow +7/−3; razem +772/−38.
6. Nota o migawkach przebiegów (pkt 4 powyżej): liczby oznaczone jako migawki z daty; weryfikacja ponowiona w tej rundzie.

RUNDY: 2/10. Poprzednia runda: 1/10. Ta runda naprawia pkt 1–5 zarzutów r2 oraz odnotowuje pkt 6. Nie wykonano zmian kodu.

NASTĘPNY KROK: Evaluator r3 weryfikuje WNIOSEK.md, 10-operator-r1.md, 14-operator-r2.md i 16-obrona-r2.md; potem Final Control. Decyzja o WNIOSEK.md dla D1 należy do właściciela. Brak integracji i brak przejścia do READY_FOR_DEPLOY w tej rundzie.

DEPLOY/PUSH: NIE WYKONANO
