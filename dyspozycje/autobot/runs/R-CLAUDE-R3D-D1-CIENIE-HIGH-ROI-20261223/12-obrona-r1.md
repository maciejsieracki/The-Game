# OBRONA r1: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223

```text
STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223
GOAL: cienie miast i jednostek w high porównane z webem na poziomie ROI, ciemne pasy na cudach z dowiedzioną przyczyną i usunięte, wąski margines borders z dowiedzioną przyczyną
ZMIANY/COMMIT: 05bd22760be544f5000c4c829bec442d5db787c9 (4 pliki, wszystkie z allowlisty)
TESTY: uruchomione bramki rc=0; actionlint i negatywy DROP_OBJECT niepowtórzone, powód niżej
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator r2
DEPLOY/PUSH: NIE WYKONANO
```

## Odpowiedź na zarzut

**1. PRZYJMUJĘ.** Obóz oblężenia miał tę samą wadę co cuda. Poprawiona, flagi idą teraz per siatka.

- **Web (pin):** `siegeCampModels.ts` ustawia `castShadow` w ośmiu miejscach (`:22, 26, 47, 53, 58, 80, 93, 112`), `receiveShadow` ani razu. `siegeMarker.ts` nie scala obozu i nie ustawia flag.
- **Kod:** `gpu/siege_cache.rs:71-74` dopisuje do etykiet partii flagi węzła (`tag_node_shadow`), a `gpu/effects.rs:539-544` ma wiersz `node_row("siege:", true, false, …)`.
- **Test:** `siege_batches_keep_the_flags_of_each_web_mesh` (`tests/gpu_shadow_flags.rs:342`), cztery warianty obozu: domyślny, taran, wieża, taran z wieżą.

Obóz domyślny (z taranem), 28 siatek:

| wariant | rzuca | przyjmuje |
|---|---|---|
| web i port po poprawce | 13 | 0 |
| cofnięte `tag_node_shadow` | 26, test FAILED | 0 |
| cofnięty wiersz tabeli | 26, test FAILED | 26 |

Cofnięcie wiersza czerwieni też `flag_table_matches_web_pin`.

**README** (`tools/web_compare/README.md:878`) mówi teraz, że audyt 16 scen nie obejmował oblężenia i że żadna scena web_compare go nie rysuje.

## Przegląd prefiksów spoza tabeli

Partia rzuca lub przyjmuje cień tylko wtedy, gdy jest oświetlona, nieprzezroczysta i z trójkątów. Żaden z pozostałych prefiksów tego nie spełnia:

| prefiks | powód braku cienia |
|---|---|
| `plate:` | materiał nieoświetlony |
| `highlight`, `selection`, `route` | nieoświetlone, przezroczyste |
| `territory` | nieoświetlone, przezroczyste |
| `badge:`, `stack:`, `starving:`, `gold:`, `worker:`, `yield:`, `route-turn`, `revolt:`, sprite oblężenia | sprite'y, nieoświetlone |
| `sky:cloud` | oświetlone, ale przezroczyste; web nie ustawia im flag |

- **Metoda:** przejrzałem wszystkie miejsca w `src/gpu` i `src-tauri/src/gpu3d`, które tworzą partie.
- **Kontrola w działaniu:** tymczasowa sonda wypisywała każdą etykietę spoza tabeli, o którą pytał przebieg cieni w testach renderera i okna. Z prefiksów gry trafiły się `plate`, `sky` i `territory`, wszystkie przezroczyste. Reszta to sztuczne płaszczyzny testowe (`ground`, `block`, `plate`). Pozostałe prefiksy z tabeli potwierdza tylko przegląd kodu.
- **`deposit:` (wiersz w tabeli), sprawdzony dodatkowo:** web scala złoże dopiero od 7 siatek (`main.ts:3177-3180`), więc mniejsze złoże miałoby tę samą wadę. Zmierzone 16 modeli ma od 12 do 38 siatek, więc wszystkie są scalane i wiersz jest poprawny.

Tabela prefiksów jest też w README.

## TESTY

| bramka | wynik |
|---|---|
| run.sh all, medium | rc=0, 35 scen |
| run.sh high, lista z rust-renderer.yml | rc=0, 31 scen |
| check-reference.sh | rc=0 |
| cargo test bez cech | rc=0, 829 passed, 0 failed, 2 ignored |
| cargo test, cecha gpu, 1 wątek | rc=0, 952 passed, 0 failed, 4 ignored, bez SKIPPED (o jeden więcej niż w 10-operator: nowy test) |
| clippy -D warnings, bez cech i z gpu | rc=0, rc=0 |
| cargo fmt --check, git diff --check | rc=0 |
| src-tauri: cargo test --features gpu3d --lib | rc=0, 149 passed, 0 failed, 1 ignored |

**Nie powtarzałem:**

- actionlint: nie ma go w PATH, a workflow w tej poprawce się nie zmienił;
- negatywów DROP_OBJECT i cieni: poprawka dotyczy wyłącznie partii `siege:`, których żadna scena web_compare nie rysuje.

## Uwagi

- **Oblężenie sprawdzone flagami, nie klatką.** Zgodność obrazu obozu z webem w high nie jest zmierzona, bo nie ma sceny oblężenia, a kryterium 1 zabrania dodawać nową w tym temacie.
- `.target`, katalog roboczy web_compare i klatki usunięte. Logi zostały w `/tmp/claude-0/s/218333677448/scratchpad/tmp-cienie`.
