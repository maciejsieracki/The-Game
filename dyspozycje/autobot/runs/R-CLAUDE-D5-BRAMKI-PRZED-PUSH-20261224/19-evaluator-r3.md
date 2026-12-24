# 19-evaluator-r3 — R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224
GOAL: Sprawdzić commit 52b5d753c (runda 3) w świeżym worktree: ustalenia 1-4 Final Control r2, kryteria K1-K9 z dispatchu, zakres diffu względem bazy 73626cdcf (allowlista) oraz pomiar K7 na trzech zakresach historii wip. Evaluator nie zmieniał kodu i nie commitował.

ZMIANY/COMMIT:
- Oceniany commit: 52b5d753c. Diff względem bazy 73626cdcf: 10 plików, wszystkie w allowliście:
  tools/bramki-przed-push.mjs, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs,
  jeden krok `node --test tools/bramki-przed-push.test.mjs` w .github/workflows/code-language.yml (+5 linii),
  raporty w runs/R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224/.
- Poza allowlistą: nic (brak zmian w gra/, DZIALY.md, rejestrze, pozostałych bramkach).
- `git diff --check 73626cdcf 52b5d753c`: czysto. Znaki spoza ASCII w nowych plikach narzędzia: 0.
- Ten raport jest niezacommitowanym plikiem w worktree tematu (jak 11/13/15).

TESTY:
- Świeży worktree na 52b5d753c: `node --test tools/bramki-przed-push.test.mjs`: 43 pass, 0 fail.
- Mutacja 1 (hasGap = false w summarize): 1 fail (test podsumowania). Plik przywrócony, cmp OK.
- Mutacja 2 (usunięcie reguły bridge-contract-engine z mapy): 1 fail (test K3). Mapa przywrócona, cmp OK.
- Realny przebieg `node tools/bramki-przed-push.mjs` (domyślna baza, 10 plików): bramki-testy, git-diff-check, i18n-kod-en, actionlint, cargo-locked, rust-lint-coverage ZIELONE; exit 0; WYNIK: wszystkie wybrane bramki zielone (2,7 s).
- Sonda luki (nowy niezacommitowany plik rust-port/spike-gpu-embed/src/evalprobe.rs, usunięty po teście): "bez bramki kodowej: 1 (patrz plan)", "uwagi mapy: 1 (patrz plan)", WYNIK "uruchomione bramki zielone, ale czesc zmian nie ma bramki kodowej ...", exit 0. Ustalenie 1 potwierdzone.
- Ustalenie 2 (nagłówek 5 zdań): liczba zdań zgodna, treść wymaga poprawki (patrz ustalenie 2 niżej).
- Ustalenie 3 (13 ścieżek): mapa linie 402-414 = 13 wpisów w wyjatki.sciezki tauri-windows-check.yml. Zgodne.
- Ustalenie 4 (tabela K7): plany i wyniki zgodne z moim pomiarem (poniżej). Ustalenie 4 potwierdzone.

Pomiar K7 we własnych worktrees (4 rdzenie, obciążenie 1 min 1,3-3,7; cache cargo zimny, katalog tymczasowy skryptu):

| Zakres (head / baza) | Plan (mój, `--plan`) względem raportu | Mój przebieg | exit |
|---|---|---|---|
| R1: 7369a34ba / 6f5b3c098 | zgodny: bridge-contract-engine (powód src-tauri/src/lib.rs), długie bridge-contract-cjs i src-tauri-clippy, 4 pozycje tylko-CI | git-diff-check Z 0,5 s; i18n-kod-en Z 0,1 s; bridge-contract-engine CZERWONA 217,3 s real / 474,9 user; frontend-v2-typecheck NIE SPRAWDZONO (brak node_modules) | 1 |
| R2: d4df7c63b / e03524244 | zgodny: tylko git-diff-check (1 plik: dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md) | nie uruchamiano ponownie (jedna bramka git diff --check, wynik z raportu) | 0 |
| R3: 4ef41dfb5 / 992fa0757 | zgodny: bridge-contract-engine, engine-inputs-clippy (przez zależność od rust-port/engine, K4), i18n; długie i tylko-CI jak w raporcie | git-diff-check Z; i18n-kod-en Z; bridge-contract-engine ZIELONA 221,3 s real / 459,6 user; engine-inputs-clippy ZIELONA 48,1 s; frontend-v2-typecheck NIE SPRAWDZONO | 2 |

Szczegóły czerwieni R1: `tauri_shell_wires_the_same_command_and_event_contract`, 56 passed, 1 failed, tests/bridge_contract.rs:1623.

Obserwacja spoza zakresu (stan bazy, nie wada tego commita): ten sam test jest czerwony na bazie tematu 73626cdcf (własny przebieg, 56 passed, 1 failed, ta sama linia 1623). Wejścia testu są identyczne na 7369a34ba i na bazie: `git diff 7369a34ba 73626cdcf -- src-tauri/src/lib.rs rust-port/engine/tests/bridge_contract.rs` jest puste, a test czyta src-tauri/src/lib.rs przez include_str! (tests/bridge_contract.rs:19). Czerwień zaczyna się od scalenia D2-8 (7369a34ba). Dispatch wskazuje jako wyzwalacz d4df7c63b, ale jego diff względem e03524244 to jeden plik dokumentacji i bramka jest tam zielona.

Kryteria K1-K9 (dispatch):
- K1: spełnione w literze. `--base`, `--plan`, domyślna baza przez merge-base z origin/rust-port-wip/civ3-claude-20261220 (baza 73626cdcf). Pliki niezacommitowane i nowe są wliczane (sonda). Zastrzeżenie: ustalenie 1.
- K2: mapa obejmuje 11/11 workflow i 8/8 manifestów Cargo.toml (sprawdzone). Testy K2 przechodzą. Literalna wersja K2: patrz DECYZJA.
- K3: spełnione: plan wybiera bridge-contract-engine dla src-tauri/src/lib.rs, test K3 czerwieni się bez reguły, a realny przebieg na R1 jest czerwony.
- K4: spełnione: R3 wybiera client-clippy, src-tauri-clippy i engine-inputs-clippy przez graf path= z Cargo.toml.
- K5: spełnione: długie bramki NIE URUCHOMIONO, --pelne jako opcja, podsumowanie nie pisze "wszystko zielone" przy pominiętych.
- K6: spełnione: exit 127 rozróżniony, brak narzędzia lub wejścia to NIE SPRAWDZONO (potwierdzone w R3, exit 2).
- K7: plany i wyniki zgodne z raportami. Czas bridge-contract-engine: 217-221 s real u mnie, 193,7-335,2 s w raportach. Premisa dispatchu "poniżej minuty" jest nieprawdziwa.
- K8: krok w code-language.yml bez nowych zależności npm. Nagłówek 5 zdań (ustalenie 2).
- K9: nie dotyczy agentów.

FINDINGS (do naprawy w Operatorze, ten sam ID):
1. tools/bramki-przed-push.mjs:346 (funkcja changedFiles): `git diff --name-only -z baseSha` wykrywa przeniesienia (domyślne wykrywanie renames w git 2.43) i zwraca tylko nową ścieżkę. Sonda w repo testowym: przeniesienie crateA/src/mv.rs -> crateB/src/mv.rs daje na liście tylko crateB/src/mv.rs; z `--no-renames` są obie ścieżki. Skutek: gates crate źródłowego i jego zależnych (K4) nie są wybierane, a wynik może być zielony bez ich sprawdzenia (np. przeniesienie testu z rust-port/engine/tests do innego crate). Poprawka: dodać `'--no-renames'` do argumentów git diff w linii 346 i test z tymczasowym repo (przeniesienie między crate'ami musi dać oba crate'y w planie). Ważność: important.
2. tools/bramki-przed-push.mjs:5-7 (nagłówek): zdanie mówi, że bramki są wybierane "by the workflow map". planGates nie czyta map.workflowy; czyta go tylko planCiOnly, dla sekcji Tylko CI. Poprawka: zamienić "and by the workflow map" na "and lists the CI-only parts from the workflow map" (zachować 5 zdań). Ważność: nit.
3. dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-PRZED-PUSH-20261224/18-operator-r3.md:35: liczba "(0 z 75 ścieżek ma bramkę)" jest błędna. Zmierzone na mapie: 75 z 75 ścieżek wybiera jakąkolwiek bramkę (reguły ogólne, git-diff-check, .github/**); 50 wybiera lokalną bramkę własnego workflow; 16 to wyjątki (tauri-windows-check.yml 13, bridge-contract.yml 1, frontend-v2.yml 1, rust-engine.yml 1); 9 ścieżek (tauri-gpu3d.yml 7, tauri-windows.yml 2) należy do workflow tylko-CI z powodem. Poprawka: zastąpić zdanie tymi liczbami przed decyzją właściciela (także w kopiach w 16-obrona-r2.md, jeśli tam się pojawią). Ważność: nit, ale liczba służy do decyzji.

DECYZJA (nie wada kodu, nie wchodzi do listy napraw): literalne K2 mówi, że test czerwieni się, gdy ścieżka z paths workflow nie wywołuje żadnej bramki. Test przyjmuje 16 wyjątków ścieżkowych z powodem (map:308-312, 334-337, 364-367, 401-416). Obrona rekomenduje zaakceptowanie wyjątków i doprecyzowanie K2 w dispatchu. Decyzja należy do Final Control albo właściciela. Dziewięć ścieżek tylko-CI jest objętych dozwolonym w K2 wpisem "tylko CI" na poziomie workflow.

BLOKADY:
- Stan bazy (obserwacja powyżej): bridge-contract-engine jest czerwony na bazie tematu, więc ta bramka nie może być zielona na tej gałęzi, dopóki test nie zostanie naprawiony. Do właściciela, poza tym tematem.
- Mój skutek uboczny (zgłaszam jawnie): uruchomiłem `git worktree prune` w /home/user/The-Game. Usunął wpis administracyjny nieistniejącego worktree eval-N-TEKSTY-SILNIK-20261224-r5 (detached, commit 9a45b3246; katalog już nie istniał). Nie usuwałem żadnych katalogów. Commit 9a45b3246 pozostaje w repo. Nie powtarzać prune bez sprawdzenia.
- Sprzątanie: moje worktrees (eval-AMKI-PRZED-PUSH-20261224-r3, eval-k7-r1/r2/r3, eval-k7-base) usunięte. Katalog cargo z przebiegu bazy usunięty przez skrypt uruchomieniowy. Logi zostały w scratchpad.
- Nie pushowano, nie mergowano, nie tworzono PR, nie uruchamiano natywnej aplikacji Tauri.

RUNDY: 3/5. Poprzedni werdykt: Final Control r2 (ustalenia 1-4 oraz zarzut 4 do decyzji). Ta runda: ustalenia 1-4 potwierdzone; nowe FAIL na ustaleniach 1-3 (jedno naprawialne bez zmiany progu).
NASTĘPNY KROK: Operator r4 (ten sam ID): naprawić ustalenia 1-3 i dodać test; potem Evaluator r4 na nowym commicie w świeżym worktree. Równolegle właściciel: decyzja w sprawie K2 (wyjątki) oraz informacja o czerwonym bridge_contract na bazie.
DEPLOY/PUSH: NIE WYKONANO
