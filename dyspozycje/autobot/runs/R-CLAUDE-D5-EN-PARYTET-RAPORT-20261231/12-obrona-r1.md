# 12-obrona-r1 — R-CLAUDE-D5-EN-PARYTET-RAPORT-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-EN-PARYTET-RAPORT-20261231
GOAL: Poz. 177: potwierdzić, że 362 klucze tylko-en w data.ftl mają opisany wyjątek i że test go pilnuje (K1), mutacja nowego klucza tylko-en poza wyjątkiem i nowego klucza tylko-pl czerwieni test (K2), testy tools/*.test.mjs i i18n zielone (K3).
ZMIANY/COMMIT: Obrona R1 zmienia wyłącznie raport operatora (allowlista runu, bez kodu i bez `gra/`). Zarzut 1 naprawiony w `dyspozycje/autobot/runs/R-CLAUDE-D5-EN-PARYTET-RAPORT-20261231/10-operator-r1.md`, linia 7: „Commit: SHA w sekcji końcowej raportu” zastąpiono SHA `0a3f31ed0705a4b77ecdd9a240553b203e8e5de9` (commit operatora, HEAD worktree przed obroną). Dodano ten plik `12-obrona-r1.md`. SHA commita obrony zwrócono w polu `commit` odpowiedzi strukturalnej (raport nie może zawierać własnego SHA). Kod testów (`src-tauri/frontend-v2/tools/i18n-parity.test.mjs`) bez zmian. Brak zmian w locales/, gra/, src/ ani Rust.

ODPOWIEDZI NA ZARZUTY EWALUATORA:

1. PRZYJMUJĘ — Brak sekcji końcowej z SHA: w `10-operator-r1.md` nie było takiej sekcji (plik kończy się linią DEPLOY/PUSH). Poprawka: linia 7 `ZMIANY/COMMIT` zawiera teraz „Commit: 0a3f31ed0705a4b77ecdd9a240553b203e8e5de9”. Dowód: `git show --stat 0a3f31ed` potwierdza, że to commit „D5 EN-parytet: strażnik wyjątku data.ftl pod mutacjami (poz. 177)”, a `grep -n 'SHA\|Commit' 10-operator-r1.md` przed poprawką zwracał tylko linię 7 z odesłaniem bez SHA. Wpływ na testy: brak (zmiana tylko tekstu raportu).

2. DO DECYZJI CZŁOWIEKA — Zarzut jest trafny co do faktu, a nie wady kodu: wyjątek jest na poziomie pliku, nie listy kluczy. Dowód: `src-tauri/frontend-v2/tools/i18n-parity.test.mjs:29` `const DATA_FILE = 'data.ftl';`, `:133` `for (const [id, e] of en) if (!pl.has(id) && e.file !== DATA_FILE) violations.push(...)`. Każdy klucz tylko-en w `en/data.ftl` przechodzi, niezależnie od nazwy, więc przeniesienie klucza tylko-en z `en/common.ftl` do `en/data.ftl` nie czerwieni testu. Operator to opisał w raporcie (sekcja ZMIANY/TESTY, pkt 2 „Uwaga”). Test spełnia K1 tak, jak je sformułowano w dispatchu („zasady wyjątku z plik:linia; test, który go pilnuje”). Czy wyjątek ma być zawężony do listy 362 nazw (np. przypięcie w `i18n-parity.exceptions.json`), rozstrzyga intencja zakresowa właściciela, której wytwór nie rozstrzyga. Nie wprowadzam zmiany w tej rundzie, bo wykracza poza allowlistę tematu i wymaga decyzji zakresowej. Pozostaje do decyzji człowieka.

TESTY (po obronie, na worktree `wt-enpar`):
- `cd src-tauri/frontend-v2 && node --test tools/i18n-parity.test.mjs` → tests 13, pass 13, fail 0, exit 0 (duration_ms 2186.8). Zgodne z raportem operatora (13/13).
- `git diff --check` → czysty.
- `git status --short` przed commitem: tylko `10-operator-r1.md` (zmodyfikowany) i `12-obrona-r1.md` (nowy).
- Cargo: nie uruchamiano, zmiana wyłącznie w tekście raportu i w testach JS; brak katalogu `.target`, nic do usunięcia.
- Tauri: nie uruchamiano.
- Bramki K1–K3 nie były powtarzane w pełni (K3 `tools/i18n*.test.mjs` i dom-harness zostały zmierzone przez operatora: 123/123); w obronie nie zmieniano kodu, więc wynik nie może się zmienić.

BLOKADY: brak blokad technicznych. Otwarta kwestia zakresowa: zarzut 2 (wyjątek na poziomie pliku), do decyzji właściciela.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (ponowna weryfikacja poprawki linii 7 raportu i rozstrzygnięcie zarzutu 2 jako decyzji zakresowej), potem Final Control. Integracja wyłącznie przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
