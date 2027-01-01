# 12-obrona-r1 — R-CLAUDE-D5-TESTY-DATA-STREFA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-DATA-STREFA-20261231
GOAL: Poz. 198: testy zależne od daty, strefy czasowej i locale (jak perf-report-pl-en, czerwony w dniach 1-9 miesiąca).
BAZA OBRONY: 796f584535 (gałąź claude-wip/d5-tdat); ocena Evaluatora: 11-evaluator-r1.md.

## ZMIANY/COMMIT

- Zmieniono wyłącznie katalog runu: `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-DATA-STREFA-20261231/10-operator-r1.md` (korekta liczb, odwołanie do 0c0a988037, wycofanie 1197) oraz nowy plik `12-obrona-r1.md`.
- Testy i kod: BEZ ZMIAN (zgodnie z dispatchem). `gra/` nietknięte.
- Commit: patrz pole `commit` (git add konkretnych plików, bez git add -A; plik `11-evaluator-r1.md` jest nieśledzony i nie został dodany do commita).

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ — inwentarz był błędny. Zweryfikowane w worktree: `find` po `tools` i `src-tauri/frontend-v2/{src,tools}` (bez node_modules) daje 135 plików `*.test.mjs` i 1 plik `*.test.sh` (`tools/clean-test-binaries.test.sh`), razem 136. Poprawiono w `10-operator-r1.md`: sekcja POMIAR PRZED (inwentarz 136, przebieg przed poprawką objął 133 mjs, plik .sh nie był w nim), sekcja POMIAR PO (136/136 zielone; pomiar Evaluatora: 136/136 w normalnych warunkach i w kombinacjach A-C). Dopisano wynik `clean-test-binaries.test.sh`, sprawdzony przeze mnie: normalnie `exit 0`, `== wynik: 85 ok, 0 FAIL, 0 SKIP`; kombinacje A (2027-01-01 00:00Z, Pacific/Kiritimati, pl_PL.UTF-8), B (2026-12-31 23:59Z, America/Adak, en_US.UTF-8), C (2026-12-28 00:00Z, UTC, C): każda `exit 0`. Macierz „1197 = 133×9” wycofano (nie została ponownie zmierzona; koszt ok. 45 min na wspólnych 4 rdzeniach). Zamiast niej podano zmierzone: 136 plików x 3 kombinacje (pomiar Evaluatora, 0 czerwonych) oraz 5 plików x 36 kombinacji (180 przebiegów, operator, 0 czerwonych). Liczby 133 z przebiegu przed poprawką nie porównuję z 136 — nie ustalono przyczyny różnicy względem bazy.
2. PRZYJMUJĘ — dopisano w sekcji ZMIANY/COMMIT `10-operator-r1.md`: „Poz. 198 zamykana jako POMIAR i RAPORT z odwołaniem do `0c0a988037` (hkbm). Ten temat nie wnosi własnej naprawy testu; gałąź nie zawiera commita z poprawką testu.” Dowód: `git merge-base --is-ancestor 0c0a988037 HEAD` → ancestor (tak). Poprawka w teście: `src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72` zawiera `Data: \d{1,2}\.\d{1,2}\.\d{4}`. Rekomendacja dla Final Control: zamknąć poz. 198 jako pomiar z odwołaniem do 0c0a988037, bez przypisywania naprawy temu tematowi.
3. PRZYJMUJĘ jako notatkę (nie jako wadę commita) — brak pl_PL.UTF-8 i en_US.UTF-8 w sandboxie pozostaje wymienione w sekcji BLOKADY `10-operator-r1.md`. Sprawdzenie w tej rundzie: `locale -a` nie zawiera pl_PL ani en_US (zob. BLOKADY). Wymiar locale jest częściowo pokryty, a nie w pełni zweryfikowany; do domknięcia potrzebny `locale-gen` na hoście CI.

## TESTY

- Inwentarz: `find tools src-tauri/frontend-v2/src src-tauri/frontend-v2/tools -name '*.test.mjs'` → 135; `'*.test.sh'` → 1.
- `tools/clean-test-binaries.test.sh`: normalnie exit 0 (85 ok, 0 FAIL, 0 SKIP); kombinacje A, B, C: exit 0 każda (`TZ`, `LANG`, `LC_ALL` ustawione; preload `FAKE_NOW_MS` w `NODE_OPTIONS` jako dodatek). Uwaga: skrypt nie zależy od daty ani locale, więc zielony wynik świadczy o braku wrażliwości, nie o pokryciu locale.
- Cargo: nie uruchamiano (brak zmian w Rust; brak CARGO_TARGET_DIR do usunięcia). Natywna aplikacja Tauri: nie uruchamiano.

## BLOKADY

- Brak pl_PL.UTF-8 i en_US.UTF-8 w sandboxie (sprawdzone w tej rundzie). Wymiar locale częściowy.
- Fałszywa data to preload `Date`, nie `faketime`; nie obejmuje `performance.now()` ani `setTimeout`.
- Brak push, merge, PR, deployu.

## RUNDY

1/10. Zarzuty 1-3 rozstrzygnięte; zarzut 1 wymagał korekty raportu (naprawa w tej rundzie). Brak zarzutu DO DECYZJI CZŁOWIEKA.

## NASTĘPNY KROK

Evaluator: ponowna ocena `10-operator-r1.md` (korekta liczb) i `12-obrona-r1.md`. Następnie Final Control. Integracja i push tylko po osobnej decyzji właściciela.

DEPLOY/PUSH: NIE WYKONANO
