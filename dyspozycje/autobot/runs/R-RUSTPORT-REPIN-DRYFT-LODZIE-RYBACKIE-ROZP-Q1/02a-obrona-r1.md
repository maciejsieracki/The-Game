# Obrona r1 — REPIN łodzi rybackich

**Status:** przyjęte oba zarzuty Evaluatora; poprawione obliczenie red i dopisane pełne identyfikatory źródeł. **Plik Operatora 01 pozostaje bez zmian.** Odczyt obrony dotyczy raportu `fishing-evaluator/02-evaluator-r1.md` i Rust bazy `98136c80b643fb256f6fa012386961586722b147`.

## Zarzut 1 — seria red miała błędne wartości i mieszała osie

Zarzut **przyjęty**. W raporcie 01, plan red, seria `+2/+4/+5` była błędna. Kod Rust dodaje +1 do każdego dodatniego z pól żywność/praca/handel w erach 2 i 3 (`improvements.rs:837-846`), a katalog ma bazę `2/3/3` (`terrain-improvements.json:234-241`). Poprawne wyniki to:

| Rust baza `98136…`, era właściciela | Żywność | Praca | Handel |
|---|---:|---:|---:|
| 1 | 2 | 3 | 3 |
| 2 | 3 | 4 | 4 |
| 3 | 4 | 5 | 5 |

Porównanie po osiach: **wiersze = era, kolumny = składnik plonu**. Dwa Web tryby pokazano osobno; current default a063 nie jest tym samym co jego tryb growth/legacy.

| Web a063 domyślny: `eraRebalansAktywny=true`, flat=true | Żywność | Praca | Handel |
|---|---:|---:|---:|
| Era 1 | 6 | 6 | 6 |
| Era 2 | 6 | 6 | 6 |
| Era 3 | 6 | 6 | 6 |

| Web a063: legacy / wzrost nowej gry włączony | Żywność | Praca | Handel |
|---|---:|---:|---:|
| Era 1 | 6 | 6 | 6 |
| Era 2 | 7 | 7 | 7 |
| Era 3 | 8 | 8 | 8 |

| Rust bieżący, bez flagi trybu Web | Żywność | Praca | Handel |
|---|---:|---:|---:|
| Era 1 | 2 | 3 | 3 |
| Era 2 | 3 | 4 | 4 |
| Era 3 | 4 | 5 | 5 |

Wobec domyślnego Web różnica Rust − Web wynosi odpowiednio dla er 1/2/3: `(-4,-3,-3)`, `(-3,-2,-2)`, `(-2,-1,-1)`. Wobec Web legacy/growth różnica jest w każdej erze `(-4,-3,-3)`. To są delty **kanałami w obrębie epoki**, a nie jedna sekwencja rozpisana po epokach.

### Poprawiona, odtwarzalna definicja testu red

1. Na kaflu bez bazowego plonu ustawić jedną poprawną warstwę `lodzie_rybackie`; podać owner-era jawnie 1, 2, 3. Wektor kafla oczekuje w Rust bieżącym powyższej trzywierszowej macierzy. Ten przypadek czerwieni się wobec Web zarówno w epoce 1, jak i w każdym kanale; nie trzeba mieszać kontekstu flagi, żeby ujawnić brak zgodności.
2. Web a063 oracle w ustawieniu domyślnym to trzy rzędy `6/6/6`; drugi, oddzielny scenariusz ustawia flagę rebalansu OFF albo `wzrostSurowcowZEpoka=true` i oczekuje `6/6/6`, `7/7/7`, `8/8/8`. Oba ustawienia są testowane osobno, nie łączone w jednej etykiecie.
3. Drugi poziom testu dodaje tę samą łódź do kafla worked i porównuje wynik `cityYieldPerTurn` / pełnego turn ticka. Wektor helpera `tile_yield_full` nie zastępuje testu pętli miasta.

Odtworzenie wartości statycznych i źródeł (bez Cargo, bez checkoutu):

```sh
git -C the-game show 98136c80b643fb256f6fa012386961586722b147:rust-port/engine/data/terrain-improvements.json | sed -n '234,241p'
git -C the-game show 98136c80b643fb256f6fa012386961586722b147:rust-port/engine/src/domain/improvements.rs | sed -n '837,847p'
node fishing-operator/web-fish-probe.mjs
```

Sonda Web odczytuje dokładne funkcje z pinów 07d2/a063 i osobno emituje default oraz override flag OFF. Rustowa seria powyżej wynika bezpośrednio z JSON `2/3/3` i wzoru `base + (era - 1)` dla er 2/3; Rust nie został wykonany, bo Cargo jest poza zakresem.

## Zarzut 2 — pełne SHA źródeł wektorów

Zarzut **przyjęty**. Poniżej rozdzielam pełne SHA źródeł oracle od tego, że pliki wektorów są przechowywane w Rust bazie `98136…`.

| Zestaw | Wektor / test | Pełny Web source pin zweryfikowany przez `rev-parse` | Dodatkowa weryfikacja |
|---|---|---|---|
| D2 improvements | `p6_repin_d2_imp_vectors/imp-main.json`, test `p6_repin_d2_imp.rs` | `91dc998a5f1b51ad29e0f4785edfd45655445c53` | Test i fixture podają skrót `91dc998a`; `git rev-parse 91dc998a^{commit}` daje pełny SHA; obiekt jest commit. |
| Q4 city economy | `p6_adv_q4_vectors/q4.json`, `q4c.json`, test `p6_adv_q4_pipeline.rs` | `4bbef081dc3ee4f29d24a42479cb280a5876354e` | Test header i generator `gen-p6-adv-q4-vectors.mjs` wskazują `4bbef081d`; generator rozwiązuje go przez `git rev-parse`; pełny SHA jest commitem i GitHub `fetch_file` udostępnia `gra/src/game/economy.ts` pod tym refem. |

**Uwaga z kontroli metadanych:** pliki `q4.json` i `q4c.json` z Rust bazy `98136…` mają własne pole JSON `pin = "f873221eeb497dc8351716f4dd882fd5506731af"`. Ten 40-znakowy ciąg nie rozwiązuje się lokalnie ani przez GitHub `fetch_file` (API zwróciło 404 `No commit found`). Natomiast źródło generatora i nagłówek testu zgodnie wskazują `4bbef081d`, który rozwiązuje się do powyższego pełnego commitu. Nie przedstawiam `f873…` jako zweryfikowanego commitu; przy następnej regeneracji q4/q4c należy naprawić to pole do rzeczywistego pinu źródła i zachować dowód odtworzenia.

Powtarzalna weryfikacja pinu/artefaktów w istniejącym checkoutie:

```sh
git -C the-game rev-parse 91dc998a^{commit} 4bbef081d^{commit}
git -C the-game cat-file -t 91dc998a5f1b51ad29e0f4785edfd45655445c53
git -C the-game cat-file -t 4bbef081dc3ee4f29d24a42479cb280a5876354e
git -C the-game show 98136c80b643fb256f6fa012386961586722b147:rust-port/engine/tests/p6_repin_d2_imp.rs | sed -n '1,12p'
git -C the-game show 98136c80b643fb256f6fa012386961586722b147:dyspozycje/autobot/runs/R-RUSTPORT-P6-ADVANCE-CITY-ECONOMY-Q4-Q1/gen-p6-adv-q4-vectors.mjs | sed -n '1,28p'
git -C the-game show 98136c80b643fb256f6fa012386961586722b147:rust-port/engine/tests/p6_adv_q4_vectors/q4.json | head -c 100
```

Do odczytu poza checkoutem, pełny Q4 source blob również można pobrać z connectora GitHub: repo `maciejsieracki/The-Game`, path `gra/src/game/economy.ts`, ref `4bbef081dc3ee4f29d24a42479cb280a5876354e`. Próba ref `f873221eeb497dc8351716f4dd882fd5506731af` zwraca 404.

## Granice i status terminalny

Raport pierwotny `fishing-operator/01-operator-r1.md` nie został edytowany. Utworzono wyłącznie ten plik w katalogu `fishing-operator`; nie zmieniono repo, branch, indeksu, danych ani worktree. Bez Cargo i bez build/dev. Ocena Evaluatora dotycząca obu konkretnych zarzutów: **NAPRAWIONO W OBRONIE**. Dodatkowe rozbieżne pole `pin` w q4/q4c zostało zgłoszone jako wymagające korekty przy przyszłej regeneracji, poza tym read-only zakresem.
