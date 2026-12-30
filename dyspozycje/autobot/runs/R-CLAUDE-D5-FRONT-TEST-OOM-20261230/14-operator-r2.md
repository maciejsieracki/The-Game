# 14-operator-r2 — R-CLAUDE-D5-FRONT-TEST-OOM-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FRONT-TEST-OOM-20261230
GOAL: Pełny przebieg testów frontendu kończy się na tej maszynie bez braku pamięci przy domyślnym limicie Node, a plik src/main.newgame-error.test.mjs zużywa rozsądną ilość pamięci. Przyczyna usunięta, limit nie podniesiony, plik nie podzielony, liczba testów i asercje bez zmian.

ZMIANY/COMMIT: runda 2 to poprawka wyłącznie komentarzy w src-tauri/frontend-v2/src/viewRefresh.fixture.mjs oraz ten raport. Baza zmian: 42f2d25f95 (gałąź claude-wip/d5-front-oom, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-front-oom). Pełny SHA nowego commita jest w polu commit wyniku i w `git log claude-wip/d5-front-oom`. Kod wykonywalny, plik src/main.newgame-error.test.mjs, kod aplikacji, gra/, WERSJE.md i parity-v2 nietknięte.

## Poprawki z ustaleń Final Control (runda 1)

### Ustalenie 1 — wartości pamięci z nazwą metryki i moment pomiaru

Wszystkie liczby pamięci w tym temacie, z metryką i momentem:

| Wariant | Metryka | Wartość | Skąd |
|---|---|---|---|
| przed (16de03b37d), bez limitu (limit 8 GB z sesji) | żywy stos po major GC (heapUsed po GC), pomiar FC | 1687 MB | ustalenie FC, nie mierzone w rundzie 2 |
| przed, bez limitu (8 GB) | szczyt RSS drzewa procesów (proces testu 5124 MB, esbuild 134 MB) | 5308 MB (ok. 5,2 GB) | pomiar operatora r1 (10-operator-r1.md, tabela M1/M3) |
| przed, domyślny limit Node (ok. 2 GB) | szczyt RSS drzewa procesów przy FATAL OOM | 2308 MB | pomiar operatora r1 |
| przed, domyślny limit Node | sterta zachowana po GC, próbkowana co 1 s, na moment OOM | ok. 2,2 GB | pomiar operatora r1 (10-operator-r1.md, „Sterta zachowana po GC”) |
| po (64ed13214d), domyślny limit Node | szczyt RSS drzewa procesów, plik osobno | 1636–1670 MB | pomiar operatora r1 (ponowny pomiar 1636 MB) i FC (1670 MB) |
| po, limit 8 GB | szczyt RSS drzewa procesów | 2309 MB (proces testu 2104 MB, esbuild 156 MB) | pomiar operatora r1 |
| po | żywy stos po major GC, pomiar FC | 564 MB | ustalenie FC |
| po | sterta zachowana po GC, próbka co 1 s, maksimum na końcu pliku | 549 MB | pomiar operatora r1 |

Korekty względem 10-operator-r1.md:
- „RSS 5,2 GB bez limitu” to szczyt drzewa przy limicie 8 GB (5308 MB). Nie jest to „bez limitu” w sensie braku limitu sterty Node.
- „żywy stos 1687 MB” (przed) i „żywy stos 564 MB” (po) to wartości z pomiaru FC po major GC. Operator nie mierzył tej metryki w tym samym momencie; jego 549 MB (po) i ok. 2,2 GB (przed, przy OOM) to sterta zachowana po GC w próbkowaniu co 1 s. Obu metryk nie wolno zestawiać ze sobą bez podania momentu.
- Zakres „RSS 1,5–2,1 GB” (po) z ustaleń FC: operator zmierzył 1636–1670 MB przy domyślnym limicie i 2309 MB przy limicie 8 GB. Górna granica 2,1 GB odpowiada samemu procesowi testu przy limicie 8 GB (2104 MB), a nie drzewu procesów. Podaję to w tabeli wyżej, bez zaokrąglania.
- Wartość „2,2 GB” jako RSS: usunięta z opisu RSS. Wartość 2 183 536 KB z ustaleń FC nie jest wynikiem żadnego pomiaru w tej rundzie i nie jest tu używana. Dla RSS przy OOM obowiązuje 2308 MB (szczyt drzewa, domyślny limit).

Numery linii (baza 16de03b37d, plik src-tauri/frontend-v2/src/viewRefresh.fixture.mjs):
- `await bundle(...)` w :156, `await import(pathToFileURL(join(out, 'main.js')).href)` w :160, `cleanup` w :186.
- W 42f2d25f95 (stan po poprawkach operatora r1 i obrony): `await import(...)` w :174, `cleanup` w :200. Przesunięcie +14 linii wynika z dodanego pomocnika releaseEarlierImages i jego komentarza, wszystkie wstawione przed :160.
- Raport 10-operator-r1.md w M2 podaje „import linia 160” dla bazy: zgodne. Obrona r1 poprawiła to z :158 na :160.

### Ustalenie 2 — komentarz w viewRefresh.fixture.mjs (linie 28–33)

- Usunięto niezmierzoną liczbę „about 80 MB of heap”. Zdanie opisuje mechanizm (parse5 buduje wartość atrybutu znak po znaku, więc obraz trzymany w zachowanym oknie zostawia duże drzewo węzłów), bez liczby.
- „about 2.7 MB” zmieniono na „about 2.7–2.9 MB of base64”, z podaniem obu plików: hero-intro.png 2.72 MB, hero-menu.png 2.90 MB.
- Sprawdzenie rozmiarów (stat na src-tauri/frontend-v2/src/ui/assets/hero/): hero-intro.png 2 039 500 B, base64 2 719 336 znaków; hero-menu.png 2 175 174 B, base64 2 900 232 znaków. Stąd 2,72 MB i 2,90 MB.

### Ustalenie 3 — zarzut 4 (DO DECYZJI CZŁOWIEKA)

Bez poprawki w tym temacie, zgodnie z ustaleniem. Do rozstrzygnięcia przez właściciela: czy sterta rzędu 550 MB żywego stosu na przebieg pliku oraz retencja ok. 15 MB na test (po poprawce; reszta nieobjaśniona) to „rozsądna ilość pamięci” z GOAL. Dane do decyzji: przed poprawką ok. 2,2 GB przy OOM i rost ok. 100 MB na test; po poprawce maksimum 549 MB (operator) lub 564 MB (FC), limit domyślny ok. 2 GB, szczyt drzewa 1636–1670 MB. Ten raport nie rozstrzyga tego pytania i nie zmienia kodu z jego powodu.

## Zmiany w tej rundzie

- src-tauri/frontend-v2/src/viewRefresh.fixture.mjs: tylko komentarz w bloku nad earlierWindows (linie 28–33 po zmianie). Diff: 2 linie komentarza zmienione na 3 linie w tym samym bloku; nic poza komentarzem.
- dyspozycje/autobot/runs/R-CLAUDE-D5-FRONT-TEST-OOM-20261230/14-operator-r2.md (ten raport).

Pliki w worktree nieśledzone i nieprzeznaczone do commita: dyspozycje/autobot/runs/R-CLAUDE-D5-FRONT-TEST-OOM-20261230/11-evaluator-r1.md (raport Evaluatora z rundy 1, nieśledzony od poprzedniej rundy; nie jest częścią tej poprawki).

## TESTY

- Komentarz zmieniony, kod wykonywalny nie. Pełny node --test i pomiar szczytu nie były powtarzane w tej rundzie; wyniki rundy 1 (plik docelowy 21/21 przy obu limitach; lista CI 818 testów, 813 zielonych, 0 nieudanych, 5 pominiętych celowo; mutacje 4/4 wykryte) dotyczą kodu identycznego poza komentarzem.
- node --check src-tauri/frontend-v2/src/viewRefresh.fixture.mjs: OK.
- git diff --check (w worktree): OK.
- KOD-EN: `node tools/i18n/check-new-code-en.mjs --base 16de03b37dcaca03f83ebff04b1b4b1968194cd5` z korzenia worktree, uruchomiony po commicie: 0 trafień, 0 ostrzeżeń, 15 dodanych linii w zakresie w 1 pliku, tryb error, rc=0.
- Cargo: nie użyto, CARGO_TARGET_DIR nie utworzono, nic do usunięcia. Natywnej aplikacji nie uruchamiano.

## BLOKADY

Brak blokad technicznych. Otwarte do decyzji właściciela: zarzut 4 (ustalenie 3). Zgłoszone wcześniej, poza zakresem tego tematu: uwaga do src/ui/newGameError.ts (keydown nie zdejmowany w finish, analiza kodu, nie mierzone).

Uwaga o trailerach commitu: dispatch wskazuje `Co-Authored-By: Claude <noreply@anthropic.com>`, a atrybucja sesji dla commitów tej sesji wskazuje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. W tej rundzie użyto atrybucji sesji (Haiku 5.5) z linią Claude-Session, tak jak w commicie 64ed13214d. Zmiana na wariant z dispatchu to edycja jednej linii w wiadomości commita; decyzja orkiestratora.

Raporty 10-operator-r1.md i 12-obrona-r1.md zostają historyczne bez zmian. W punktach wymienionych w tym raporcie obowiązuje 14-operator-r2.md.

RUNDY: 2/5
NASTĘPNY KROK: Evaluator, potem Final Control z tym samym ID R-CLAUDE-D5-FRONT-TEST-OOM-20261230 na claude-wip/d5-front-oom, po nowym commicie. Zarzut 4 do decyzji właściciela. Integracja i READY_FOR_DEPLOY dopiero po Final Control.
DEPLOY/PUSH: NIE WYKONANO
