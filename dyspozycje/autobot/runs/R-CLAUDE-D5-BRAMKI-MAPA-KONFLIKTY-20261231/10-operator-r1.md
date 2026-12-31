# 10-operator-r1 — R-CLAUDE-D5-BRAMKI-MAPA-KONFLIKTY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D5-BRAMKI-MAPA-KONFLIKTY-20261231
GOAL: Zmierzyć skalę konfliktów pliku `tools/bramki-przed-push.map.json` w historii merge'y (K1), zasymulować 2 warianty formatu na tych samych zmierzonych konfliktach (K2), podać koszt i rekomendację (K3). Zero zmian poza katalogiem runu.
ZMIANY/COMMIT: allowlista = katalog runu. Nowe pliki: `mapa_konflikty_pomiar.py` (skrypt pomiaru, uruchamialny ponownie), `mapa-konflikty-wyniki.json` (wyniki surowe, konflikty z kluczami i gałęziami), `10-operator-r1.md` (ten raport). Baza: 7305ff1d43958e6db37b170a8ca1bd18bc63b31d (zgodna z dispatchem). Commit w worktree `claude-wip/d5-mapa`; SHA końcowego commita w polu `commit` odpowiedzi strukturalnej. Nie zmieniono `gra/`, `tools/`, mapy ani niczego poza katalogiem runu. Brak push, merge, PR.
TESTY:
- Pomiar PRZED: stan repo przed zmianami = baza 7305ff1d43 (worktree HEAD 206adddcfe, tylko dispatch). Historia: 2457 merge'ów (`rev-list --all --merges`), w tym 2451 z dwoma rodzicami i 6 ośmiornic (pominięte, patrz BLOKADY).
- Skrypt uruchomiony jednokrotnie: `python3 -I dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-MAPA-KONFLIKTY-20261231/mapa_konflikty_pomiar.py`, ok. 20 s, bez błędów.
- K1 (merge-tree na parach rodziców, tylko kandydaci = plik zmieniony po obu stronach względem merge-base):
  - merge'y z plikiem w historii (`git log --all --merges -- <plik>`): 34; commitów pliku w `--all`: 90
  - kandydaci (obie strony zmieniły plik): 41; z konfliktem w pliku: 4; bez konfliktu w pliku: 37
  - konflikt w 4 z 2451 merge'ów (0,16%), w 4 z 41 kandydatów (9,8%)
  - gałęzie (name-rev): wszystkie 4 to gałęzie `-fc` z prefiksem D5; 3 są na wip (`rust-port-wip/civ3-claude-20261220`), 1 poza wip
  - pełna lista konfliktów (merge, rodzice, baza, klucze w hunkach) w `mapa-konflikty-wyniki.json`
- K1 — konflikty (skrót; klucze JSON w regionie konfliktu):
  1. `ec1b6dbb11` (D5 ignorowane-3d, gałąź -fc, nie na wip): 1 hunk; klucze: lokalne, powod, rozbieznosci, tylkoCI, wzorzec
  2. `4f636063b6` (claude-d5-testy-po-clippy-fc, wip): 1 hunk; klucze: powod, sciezki, tylkoCI, wyjatki
  3. `403b14af5a` (claude-d5-piny-lista-fc, wip): 1 hunk; klucz: lokalne
  4. `0e5c01ce76` (claude-d5-bramki-frontend-fc, wip): 1 hunk; klucz: lokalne
  - Łącznie 4 hunki. Częstość kluczy w hunkach: lokalne 3, powod 2, tylkoCI 2, rozbieznosci 1, wzorzec 1, sciezki 1, wyjatki 1.
- K2 (te same 4 konflikty; V0 liczone `git merge-file`, zgodność z merge-tree 4/4):
  - V0 bazowy (obecny format): 4 merge'y z konfliktem, 4 hunki
  - V1 posortowane klucze słowników, jeden wpis/element listy = jedna linia (kolejność elementów list zachowana): 4 merge'y z konfliktem, 7 hunków
  - V2 "plik per wpis" (tożsamość: klucz bramki / opis reguły / tekst pozaCrate; konflikt tylko gdy obie strony zmieniły ten sam wpis inaczej niż baza): 4 merge'y z konfliktem, 6 konfliktów wpisów
  - Interpretacja (poprawiona w R1 po zarzucie Evaluatora): z 4 konfliktów 2 to edycja jednego wpisu po obu stronach (`4f636063b6`: `workflowy/rust-engine.yml`; `ec1b6dbb11`: `workflowy/tauri-gpu3d.yml`). Pozostałe 2 (`403b14af5a`, `0e5c01ce76`) to współedycja powiązanej pary wpisów: `reguly[frontend-v2.yml: kazda sciezka z paths workflow ...]` oraz `workflowy/frontend-v2.yml`, czyli reguła i plik workflow, które muszą być zgodne. Razem V2 daje 6 konfliktów wpisów = 2 + 2 + 1 + 1. Dowód: pole `v2_wpisy_konfliktowe` każdego konfliktu w `mapa-konflikty-wyniki.json` (generowane przez skrypt, nie ręcznie), V2 zachowuje wszystkie 4 merge'y z konfliktem. Żaden wariant formatu nie zmniejsza liczby konfliktujących merge'ów. Liczby hunków (4/7) i wpisów (6) są w różnych jednostkach i nie są bezpośrednio porównywalne; miarą rozstrzygającą jest liczba merge'ów z konfliktem (4 → 4 → 4).
- K4: `git diff --check --cached` dla trzech nowych plików: czysto. Składnia skryptu sprawdzona (`ast.parse`).
- Cargo: nie uruchamiano (brak zmian kodu). npm ci: nie uruchamiano. Katalog CARGO_TARGET_DIR nie powstał. Aplikacja Tauri nie była uruchamiana.

K3 — koszt i rekomendacja:
- Zmiana formatu (V1 lub V2) wymagałaby przepisania `tools/bramki-przed-push.map.json` (ok. 40 KB), dostosowania `tools/bramki-przed-push.mjs` (czyta mapę) i testu `tools/bramki-przed-push.test.mjs`, a V2 dodatkowo własnego sterownika scalania (merge driver w `.gitattributes`) wymagającego testu. Koszt: średni, z testami.
- Zysk zmierzony na historii: 0 merge'ów mniej z konfliktem (4 → 4).
- Uzupełnienie R1: w dwóch merge'ach (`403b14af5a`, `0e5c01ce76`) konflikt obejmuje dwa zależne wpisy (reguła `frontend-v2.yml` + plik `workflowy/frontend-v2.yml`). Format per wpis (V2) nie rozdziela ich, bo zmiany są ze sobą powiązane; zostają dwa konflikty w jednym merge'u. Wniosek „nie wdrażać” pozostaje bez zmian (4 → 4).
- REKOMENDACJA: nie wdrażać żadnego z dwóch wariantów na podstawie tego pomiaru. Premisa "konflikty przy prawie każdym scaleniu paczek" NIE została potwierdzona: 4 z 2451 merge'ów. Stan obecny zostawić, a pozycję D5 poz. 109 zamknąć jako "zmierzone: rzadkie, konflikty to edycje tego samego wpisu, format nie pomaga". Gdyby konflikty wróciły w większej liczbie, ponowić pomiar (skrypt jest powtarzalny) przed decyzją o formacie.

BLOKADY:
- Pomiar obejmuje wyłącznie merge commity (`rev-list --all --merges`). Scalenia rebase/squash/cherry-pick nie są widoczne; mogą zawyżać lub zaniżać liczbę realnych konfliktów.
- 6 ośmiornic (merge z więcej niż 2 rodzicami) pominięto; `merge-tree` działa na parach.
- Konflikty w K1 to rekonstrukcja `merge-tree` dla par rodziców, nie zapis tego, co faktycznie zrobiono przy ręcznym rozwiązaniu (np. commit `ec1b6dbb11` ma w komunikacie "rozwiązana mapa bramek").
- Próba 4 konfliktów jest mała; wnioski są ostrożne (PASS-WITH-NOTES).
- Renames pliku nie są śledzone (ścieżka stała).
- Dla merge-base przyjęto pierwszą bazę (`merge-base --all`), gdy są ich wiele. Dla 4 konfliktów zgodność V0 z merge-tree: 4/4.
- Brak blokad technicznych.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator uruchamia `python3 -I dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-MAPA-KONFLIKTY-20261231/mapa_konflikty_pomiar.py` z worktree tematu i porównuje liczby z tego raportu (4 merge'y z konfliktem; V0 4, V1 4 z 7 hunkami, V2 4 z 6 wpisami). Potem Final Control. Orkiestrator decyduje o zamknięciu pozycji D5 poz. 109; Operator nie integruje.
DEPLOY/PUSH: NIE WYKONANO
