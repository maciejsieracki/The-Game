# 10-operator-r1 — R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu.
RUNDA: 1/5

## ZMIANY/COMMIT

- Kod, testy, workflow: `9bd6d4adbf7ac35409331d488e6aaf76a0d112f0` (gałąź `claude-wip/d5-kod-en-regula`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-regula`).
- Allowlista (`tools/i18n/**`, `.github/workflows/code-language.yml`, `runs/`): spełniona. Stage przez `git add` trzech plików, bez `git add -A`. `gra/` nietknięte.
- Plik raportu: commit `runs:` następujący po `9bd6d4adb`; SHA końcowego commita tematu podany w polu `commit` wyniku.
- Nowe pliki:
  - `tools/i18n/check-new-code-en.mjs` (364 linie, bez zależności, Node 18+ i git).
  - `tools/i18n/check-new-code-en.test.mjs` (337 linii, 29 testów w R1 operatora; po Obronie R1: 433 linie, 37 testów).
  - `.github/workflows/code-language.yml` (nowy, push i pull_request).
- Istniejące workflow nie zmienione (cztery pliki `frontend-v2.yml`, `rust-engine.yml`, `rust-renderer.yml`, `tauri-windows.yml`).

## Realizacja kryteriów K1–K8

- **K1.** Skrypt porównuje dodane linie od `merge-base(base, head)` do `head`. Zgłasza `plik:linia` i fragment dla polskich znaków diakrytycznych w kodzie, komentarzach i literałach. Nazwy i komunikaty po angielsku.
- **K2.** Zakres: rozszerzenia `.rs .ts .tsx .mjs .js .sh .yml` w `rust-port/`, `src-tauri/`, `tools/`, `.github/`. Wszystkie wyłączenia w jednej tablicy `EXCLUSIONS`, każde z powodem:
  - ścieżki: `gra/`, `dyspozycje/`, `docs/`; `locales/`; `fixtures`/`vectors`; pliki `pin-*` i katalogi `pinned/`;
  - wiersz z komentarzem `web:`;
  - wyjątek w linii `i18n-allow: <powód>` (marker bez powodu nie zwalnia);
  - dane (`.json` itp.) wykluczone rozszerzeniem spoza listy.
- **K3.** Tryb `warn` (domyślny, kod 0, adnotacje `::warning`) i `error` (kod 1, `::error`). Zła baza, brak obiektu, płytka historia lub brak merge-base dają kod 2 z czytelnym komunikatem.
- **K4.** Zachowania zdefiniowane i przetestowane:
  - base same zera: wymaga `--fallback-base`, bez niego kod 2; z nim lintowany jest merge-base z fallbackiem;
  - rename bez zmiany treści: 0 trafień;
  - rename ze zmienioną linią: trafienie tylko dla zmienionej linii, pod nową ścieżką;
  - linia przeniesiona między plikami (ten sam tekst usunięty w tym samym diffie): nie jest nowa;
  - merge: linia już na `main` nie jest zgłaszana ponownie po merge;
  - płytki klon (`--depth 1`): brakujący base daje kod 2; rozłączna historia daje „no merge base” (kod 2), nigdy sukces.
- **K5.** `node --test tools/i18n/check-new-code-en.test.mjs`: 29/29 PASS w R1 operatora; po Obronie R1: 37/37 PASS. Testy obejmują trafienie, każde wyłączenie, oba tryby i przypadki K4. Fixture'y polskie zapisane jako `\u` escape, więc plik testu nie zawiera literałów z ogonkami.
- **K6.** `code-language.yml`: `on` push i pull_request z filtrami ścieżek; `permissions: contents: read`; własna grupa `concurrency` z `cancel-in-progress`; `timeout-minutes: 5`; `fetch-depth: 0`; najpierw uruchamia test K5, potem lint w trybie `warn`. Lint dostaje `BASE_SHA` z `pull_request.base.sha || before` i fallback `origin/<default_branch>`.
- **K7.** Pomiar poniżej.
- **K8.** Nie wdrożono. Opisane jako kandydaci poniżej.

## TESTY

### PRZED (pomiar wyjściowy)

- Brak `tools/i18n/` (0 plików).
- Cztery pliki workflow w repo przed zmianą (wymienione wyżej), zero nowych.
- W zakresie rozszerzeń (`rust-port/`, `src-tauri/`, `tools/`, `.github/`): 2185 śledzonych plików, z czego 1244 zawiera polskie znaki. To istniejący kod, którego lint nie ma blokować.
- Cargo i npm: nie dotyczy (zgodnie z dispatch). `CARGO_TARGET_DIR` nie utworzony, `.target` nie istnieje.

### PO

- `node --test tools/i18n/check-new-code-en.test.mjs`: 29 pass, 0 fail w R1 operatora; po Obronie R1: 37 pass, 0 fail (przed commitem naprawiono błąd fixture: `# Uruchomienie` nie zawierało ogonka; to błąd testu, nie skryptu).
- Mutacje (6 szt., każda z kopii pliku, przywrócenie `cmp` identyczne):
  - M1 tryb `error` zwraca 0: 1 fail;
  - M2 wyłączona reguła `web:`: 1 fail;
  - M3 wyłączone wykrywanie linii przeniesionych: 1 fail;
  - M4 pominięte sprawdzenie zerowej bazy: 1 fail;
  - M5 `.sh` usunięte z zakresu: 1 fail (test „scope”);
  - M6 marker `i18n-allow` bez powodu akceptowany: 1 fail (test „without a reason”).
- actionlint 1.7.12 (z integracją shellcheck): 0 błędów dla `code-language.yml`, 0 błędów dla wszystkich pięciu workflow.
- `git diff --check` (staged): czysto.
- Samosprawdzenie na commicie `9bd6d4adb` względem bazy `2257fd294`: 0 trafień, 751 linii w zakresie w 3 plikach, tryb `error`, kod 0.
- Zerowa baza z fallbackiem `2257fd294`: działa, kod 0. Zły base (`deadbeefdeadbeef`): kod 2 z komunikatem „not a commit in this clone”.
- Czas (warunki wspólne: równoległe tematy na 4 rdzeniach, bez porównania z wersją sprzed zmiany, bo lint nie istniał):
  - lint na jednym commicie: real 0,05 s, user 0,033 s, sys 0,021 s;
  - test suite: real 2,6 s, user 1,8 s, sys 0,9 s.

### K7 — pomiar na prawdziwej historii wip

Źródło: `origin/rust-port-wip/civ3-claude-20261220` (tip `b8c8bdfc7`), commity bez merge, dotykające `rust-port/`, `src-tauri/`, `tools/`, `.github/`. Dla każdego commita `base = commit^`, `head = commit`.

- **Ostatnie 20 commitów zmieniających kod** (pozycje 1–20 z 52 commitów zmieniających kod, wszystkie z rodzicem; korekta Obrony R1, było „z 22 przeskanowanych”): 3 trafienia, wszystkie w commicie `85128744a` (pozycja 2), 4415 dodanych linii w zakresie (korekta Obrony R1, było 5082) (`src-tauri/frontend-v2/src/main.mapView.test.mjs:173-175`). Razem 5082 dodanych linii w zakresie.
- **Cała historia wip w zakresie** (korekta Obrony R1: 260 commitów bez merge w gałęzi, 52 zmieniające kod w ścieżkach zakresu, z tego 47 z rodzicem zmierzonych tym samym skryptem; 5 commitów bez rodzica pominiętych przez metodę „base = commit^”; było 51 / 42): 13 trafień, 14 226 dodanych linii w zakresie (było 14 070). Trafienia w `c9e8d9484` (pozycja 49 z 52) leżą poza oknem 20 commitów.
- **Próba 20 trafień nie jest osiągalna**: w całej historii są 13 trafień, więc przejrzano wszystkie 13 ręcznie.

Ręczny przegląd 13 trafień:

- **3 prawdziwe trafienia** (`85128744a`, `main.mapView.test.mjs:173-175`): selektory testu `byText('Zapisz grę')` / `byText('Wczytaj grę')` to polskie etykiety przycisków UI, czyli literały UI poza `t()`.
- **10 fałszywych alarmów** w sensie reguły „kod po angielsku” (`c9e8d9484`):
  - 2 klucze danych: `'Bonus szarży'` jako klucz wyszukiwania w `k05b-jednostki.ts:127` i `unitAdapter.ts:196`. To polski klucz danych używany też w `gra/`; zmiana zepsuje mapowanie, co zakazuje reguła „nie zmieniać wartości-kluczy w danych”;
  - 8 polskich danych testowych i asercji w `i18nValues.test.mjs` (linie 67, 69, 161, 205, 211, 221, 231, 232): celowe fixture'y i oczekiwane wyjścia PL testu tłumaczeń.

Odsetek fałszywych alarmów: **10/13 = 77%** (cała historia); **0/3** w oknie 20 commitów.

Pięć przykładów:

1. `85128744a` `main.mapView.test.mjs:173` — prawdziwe (etykieta przycisku).
2. `c9e8d9484` `k05b-jednostki.ts:127` — fałszywe (klucz danych).
3. `c9e8d9484` `unitAdapter.ts:196` — fałszywe (klucz danych).
4. `c9e8d9484` `i18nValues.test.mjs:67` — fałszywe (fixture danych).
5. `c9e8d9484` `i18nValues.test.mjs:231` — fałszywe (asercja PL).

Reguła przeciw samooszukiwaniu: zero trafień nie wystąpiło, więc nie była potrzebna ręczna kontrola czystości. Wyłączeń nie rozszerzano.

## K8 — kandydaci do decyzji właściciela (nie wdrożono)

- **Tryb `error` teraz nie jest gotowy.** Na pełnej historii wip zablokowałby 13/13 trafień, w tym 10 fałszywych. Przed przejściem na `error` potrzebny jest mechanizm wyjątków dla danych i fixture'ów.
- **Opcje do decyzji** (każda to zmiana progu lub wyłączeń, więc decyzja właściciela; nie wdrażane):
  - (a) marker `i18n-allow` w 10 miejscach (lub na poziomie bloku testu);
  - (b) wyłączenie całego `i18nValues.test.mjs` jako pliku fixture'ów: to poszerzenie wyłączeń, które reguła zabrania robić tylko po to, żeby zmniejszyć liczbę trafień, więc wymaga świadomej decyzji;
  - (c) lista dozwolonych kluczy danych (`Bonus szarży` i podobne), zanim lint przejdzie na `error`.
- **Słownik polskich rdzeni (identyfikatory bez ogonków)**: NIE zmierzony. K7 obejmuje wyłącznie ogonki. Przed decyzją trzeba zmierzyć słownik na tych samych 51 commitach, a wynik będzie zawierał te same klucze danych co wyżej.

## BLOKADY

- Brak blokad po stronie tematu.
- Uwaga: workflow nie został uruchomiony na GitHub Actions (agenci nie pushują i nie uruchamiają CI). Zweryfikowany został lokalnie: actionlint, test i samosprawdzenie skryptu.

## NOTATKI DLA EWALUATORA

1. **Atrybucja commitów.** Dispatch wymaga trailera `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano wymaganą przez system atrybucję `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz linię `Claude-Session`. To odstępstwo jest celowe; decyzję należy potwierdzić.
2. Pliki testowe tworzą tymczasowe repozytoria w `mkdtemp` i ich nie usuwają (drobny niedostatek, bez wpływu na wynik).
3. Commit kodu `9bd6d4adb` nie zawiera pliku raportu. Raport jest w commicie `runs:` po nim (SHA w polu `commit`).

## RUNDY

1/5

## NASTĘPNY KROK

Evaluator (haiku/high) weryfikuje K1–K8, mutacje i pomiar K7. Decyzja K8 (wybór opcji a/b/c i słownik) jest po stronie właściciela. Po Final Control integracja przez orkiestratora.

## DEPLOY/PUSH: NIE WYKONANO
