# 12-obrona-r1 — R-CLAUDE-D5-CI-WINDOWS-GPU3D-KOMPILACJA-TESTOW-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WINDOWS-GPU3D-KOMPILACJA-TESTOW-20261225
GOAL: Kontrola Windows (tauri-windows-check.yml) kompiluje także kod testów src-tauri dla cech domyślnych i gpu3d; testów nie uruchamiamy i nie wyłączamy. W tej rundzie: strażnik tools/tauri-windows-check.test.mjs ma odrzucać wymagany krok wyłączony przez if: albo continue-on-error (zarzut 1 Evaluatora).
ZMIANY/COMMIT: `2f98576ae0546d7c39bbd9a83dffb32da0f3dfc3` na gałęzi `claude-wip/d5-windows-testy` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-windows-testy`), rodzic `cf91395c93f6a2b5351f8c560958e1698c6c64c5`. Allowlista: zmieniony tylko `tools/tauri-windows-check.test.mjs` (+108/-9). Workflow, mapa bramek, kod główny, Cargo.toml i Cargo.lock bez zmian. Raport tej rundy nie jest w commicie (zawiera SHA), tak jak raport Operatora.
TESTY:
- Przed poprawką (odtworzenie zarzutu, na cf91395): `if: false` na kroku gpu3d → problemy `[]`; `continue-on-error: true` na tym samym kroku → problemy `[]`. Guard 5/5 zielony, czyli luka potwierdzona.
- Po poprawce: `node --test tools/tauri-windows-check.test.mjs` → 16/16 pass, 0 fail. Obejmuje: 5 dotychczasowych testów; po 2 testy mutacji (`if: false`, `continue-on-error: true`) dla każdego z 4 wymaganych kroków (8 testów, każdy oczekuje czerwieni z nazwą kroku w komunikacie); po 1 teście na klucze `if: false` i `continue-on-error: true` na poziomie zadania `check`; 1 test, że `continue-on-error: false` na wymaganym kroku pozostaje zielony.
- Probe po poprawce (jednorazowy odczyt, usunięty): `if: false` na gpu3d → `step "cargo check --locked --all-targets --features gpu3d" is disabled: if: false`; `continue-on-error: true` → `... is disabled: continue-on-error: true`.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → 375/375 pass (poprzednio 364; różnica = 11 nowych testów).
- `node --test tools/bramki-przed-push.test.mjs` → 63/63 pass.
- KOD-EN: `node tools/i18n/check-new-code-en.mjs --mode error --base f5337bf88d3c351f3cd22cc577733320babde293` → rc 0, 0 hit, 0 warning, 217 linii dodanych w 2 plikach, 3 własne commity.
- `git diff --check` (wykonany przed commitem na zmianach roboczych) → czysto; po commicie `git status`: tylko dwa niezcommitowane raporty runu 10-/11-.
- Nie uruchamiano cargo ani rustc: zmiana dotyczy wyłącznie kodu testów JS. Nie powstał CARGO_TARGET_DIR, nic do usunięcia. Nie uruchamiano actionlint, bo workflow nie zmieniono.
- Windows nie jest tym zweryfikowany: nowa zmiana to strażnik po stronie Linuksa. Stan Windows nadal rozstrzyga CI po wypchnięciu przez dział.

BLOKADY:
- Brak blokad technicznych.
- Ograniczenie strażnika (nie zarzut Evaluatora, notatka): strażnik czyta YAML regexem, nie parserem YAML. Nie wykryje wyłączenia zapisanego w nietypowej składni (np. klucz w cudzysłowie `"if":`, styl flow `{...}`) ani wyłączenia przez zmianę na poziomie workflow lub `strategy`. Dla obecnego pliku workflow wszystkie wymagane kroki są w stylu blokowym, więc to nie zmienia wyniku dzisiaj.

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ — zarzut trafny i naprawiony. Dowód:
   - `tools/tauri-windows-check.test.mjs`, funkcja `stepRuns`: czyta `if:` i `continue-on-error:` z bloku kroku oraz `job-level` klucze z nagłówka zadania (przed `steps:`).
   - `findProblems`: dla każdego wymaganego polecenia, jeśli żadne wystąpienie nie jest czyste (`stepBlockers`), zgłasza `step "<polecenie>" is disabled: <klucz>`. Blokery: dowolny `if:`, `continue-on-error` inny niż `false` (także na poziomie zadania).
   - Testy mutacji: `if: false` i `continue-on-error: true` dla każdego z czterech wymaganych kroków (`REQUIRED_RUNS`) oraz na poziomie zadania; wszystkie czerwone w `node --test` (16/16 zielone jako testy strażnika). Wynik probe pokazany w sekcji TESTY.
   - Zarzut zmierzony niezależnie: przed poprawką 5/5 zielone przy `if: false`, po poprawce czerwone.

Zarzutów poza numerem 1 nie zgłoszono w tym przebiegu.

RUNDY: 1/5 (runda obrony, zarzut 1 zamknięty; decyzja o przejściu dalej należy do Final Control)
NASTĘPNY KROK: Final Control (runda 1) na commicie `2f98576ae0546d7c39bbd9a83dffb32da0f3dfc3`, z naciskiem na to, czy strażnik nie daje fałszywego zielonego dla kształtów YAML poza obecnym plikiem (notatka w BLOKADY). Po READY_FOR_DEPLOY osobna autoryzacja na push; dział odpala przebieg CI na windows-latest.
DEPLOY/PUSH: NIE WYKONANO
