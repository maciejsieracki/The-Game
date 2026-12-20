# R-CLAUDE-HARNESS-1194-ROZPOZNANIE-20261220 — rozpoznanie „1194 różnic” w `harness:newgame`

STATUS: PASS
DOMAIN: PROCESS
TEMAT: R-CLAUDE-HARNESS-1194-ROZPOZNANIE-20261220
GOAL: ustalić źródło stałej liczby 1194 i sklasyfikować różnice (a/b/c/d)
RUNDY: 1/5

## Wniosek (jedno zdanie)

**1194 to nie liczba różnic, tylko liczba PRZYPADKÓW harnessu; wszystkie 1194 różnią się, bo harness `run-newgame.mjs` porównuje
`newGameFlow.ts` z v2 z WEBEM `edb8fb56`, a port został od tego czasu przepięty na web `86d510c66` (commit `886fd50b0`, REPIN UI-2-F).**
Dawniej ten sam harness dawał „1194/0” (przypadki/różnice; commit `61179ee98`). Po REPIN-ie wynik „1194 różnic” jest
artefaktem nieaktualnego pinu, nie rzeczywistym zbiorem braków.

## Pomiar PRZED (bez zmian w kodzie)

Metoda: `git archive edb8fb56 gra/src gra/data` → `--pin-dir`; `node tools/dom-harness/run-newgame.mjs --pin-dir <dir>` (jsdom, czas ≈ 4 min).
Wynik: `przypadków=1194 różnic=1194 jsdomErrors=0 consoleErrors=0`, exit 1. Pierwsza różnica każdego przypadku: CSS
`.civ-newgame{…overflow:auto` (pin) vs `overflow:hidden` (v2) — `newGameFlow.ts:919`.

Kontrola pinu docelowego: ten sam harness z pinem `86d510c66` → `przypadków=2234 różnic=1361` (przypadków więcej, bo nowy web ma
więcej elementów klikalnych; różnice dalej, bo harness nie zna wymiany kroku 5 na „Utwórz sesję w Rust” i zachowań porównań
macierzy — patrz niżej). Harness przepięcia `run-repin-ui2f.mjs` (Chromium 1243; domyślna ścieżka `chromium-1194` nie istnieje
w środowisku — trzeba `--chromium`): 35 scenariuszy, **99 różnic** w 23 scenariuszach, 0 pageerror.

## Klasyfikacja 1194 różnic (harness vs pin `edb8fb56`)

Metoda: zrzut par (kanoniczny DOM pin / v2) dla wszystkich 1194 przypadków, diff na poziomie tokenów (`difflib`), hunk → kategoria
po słowach kluczowych; liczby = liczba przypadków zawierających ≥1 hunk danej kategorii (przypadki mogą mieć kilka kategorii,
więc nie sumują się arytmetycznie; zestawienie rozłączne poniżej).

| Kat. | Opis | Przypadki (≥1 hunk) | Przykład |
|---|---|---|---|
| (c) artefakt/nieaktualny pin | CSS web edb8fb56 → 86d510c66 (10 hunków obecnych w KAŻDYM przypadku: `.civ-newgame` overflow, `.content`, `.nav`, `.civ-layout`, media 900px, `.adv-close`…) | **1194** | `newGameFlow.ts:919` overflow:auto→hidden |
| (c) artefakt | układ/DOM po repinie: stepbar, `civ-profile-collapsed`, `id=civ-profile-detail-panel`, `<details>` zamiast `<article>` w macierzy, nowe etykiety „Parametry cywilizacji” | 403 (INNE) + 315 (MACIERZ) | `dane/brak/s2:klik#10` |
| (c) artefakt | nowe domyślne ustawienia/etykiety webu (np. „Normalny (x2)” vs „Niski (x1)”, „Bitwa ręczna i automatyczna”) | 858 | `dane/brak/s3:klik#6` |
| (c)/(b) log prefs | klucz/wersja prefs (`civ-new-game-prefs-v1` v4 vs v3) w logu localStorage | 581 | `dane/brak/s2:klik#6` |
| (b) oczekiwane, port | krok 5: pin = animacja `gen-visual`, v2 = „Podsumowanie nowej sesji Rust” + przycisk „Utwórz sesję w Rust”; `summaryRows` w logu | 758 | `dane/brak/s4:klik#0` |
| (a) prawdziwe braki portu | NIE WYKRYTO w tym harnessie (zasłonięte przez (c)) | 0 zmierzone | — |

Liczby przypadków w tabeli kategorii nakładają się (jeden przypadek ma zwykle kilka kategorii), więc nie sumują się do 1194; sumują się dopiero w zestawieniu rozłącznym poniżej.

Zestawienie rozłączne (zbiory kategorii na przypadek): tylko CSS = 137; CSS+prefs = 25; CSS+Rust-krok+etykiety = 238; CSS+prefs+Rust-krok+etykiety = 373;
reszta = 421 przypadków (kombinacje z macierzą/INNE/prefs/Rust-krok), rozkład wg `cls2.out`: 132+91+46+32+32+31+16+12+9+7+7+2+1+1+1+1 = 421.
Kontrola: 137+25+238+373+421 = 1194. Pełna lista kombinacji (z zestawami kategorii): `scratchpad/harness-1194-rz/cls2.out`.

(a) nie da się rozstrzygnąć na tym harnessie — każda prawdziwa regresja byłaby niewidoczna wśród 1194 „różnic”. To główny
koszt problemu: harness stracił zdolność wykrywania regresji (zawsze czerwony).

## Różnice względem pinu docelowego — `run-repin-ui2f.mjs` (99 różnic, 23/35 scenariuszy)

Przykłady: (b) ustawienia NOT_IMPLEMENTED w v2 mają `disabled` + notatkę `v2-…` (k4-ustawienia, `arr disabled`), szerokość `.content`
1082 vs 952 px; (d) domyślne `city_states_count`/`civ_types_count` = 0 w porcie vs 1/2 w webie (k3-inna-cyw: log prefs) — do weryfikacji,
czy to świadoma decyzja (domyślnie Rust) czy dryf; 17 różnic „LOG różny” (prefs), reszta DOM/PIX. Szczegóły: `scratchpad/harness-1194-rz/repin-ui2f.txt`.

## Pomiar PO

Brak zmian w kodzie (rozpoznanie) — pomiar PO = pomiar PRZED. Kod/skrypty nie zmienione; plik tymczasowy `zz-tmp-dump.mjs`
użyty do zrzutu par został usunięty z drzewa.

## Propozycja tematów (SONNET)

- **A — R-CLAUDE-HARNESS-NEWGAME-REPIN-A (SONNET, kod harnessu, nie renderer):** zastąpić `harness:newgame` aliasem na
  `run-repin-ui2f.mjs` (lub oznaczyć `run-newgame.mjs` jako wycofany + komunikat użycia z pinem `86d510c66`), `mutate-newgame.mjs`
  podobnie; dodać `--chromium`/zmienną środowiskową z auto-wykrywaniem `/opt/pw-browsers/chromium-*` (domyślna ścieżka 1194 nie istnieje).
- **B — R-CLAUDE-HARNESS-NEWGAME-BASELINE-B (SONNET):** baza oczekiwanych różnic (plik JSON: scenariusz + sygnatura hunku + powód,
  np. krok 5 Rust, NOT_IMPLEMENTED disabled), harness kończy exit 0 przy różnicach ⊆ baza i exit 1 przy nowych; rozstrzygnięcie 2
  punktów (d) (domyślne `city_states_count`/`civ_types_count`) wg webu (zasada 11 — web najpierw; decyzje techniczne zapisać w REJESTR-RUST).
- Rekomendacja: baza oczekiwanych różnic — TAK, bo bez niej każdy harness z portem po repinie będzie permanentnie czerwony
  (a rzeczywiste braki (a) niewidoczne).

## Dowody

Wszystkie pliki w `/tmp/claude-0/s/652261097068/scratchpad/harness-1194-rz/`: `run1.txt`, `run1.json`, `dump-pin1.jsonl`,
`dump-pin2.jsonl`, `cls.py`, `cls2.py`, `cls2.out`, `repin-ui2f.txt`.
