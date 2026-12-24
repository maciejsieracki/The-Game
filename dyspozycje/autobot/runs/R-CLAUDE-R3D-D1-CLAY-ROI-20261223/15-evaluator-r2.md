STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CLAY-ROI-20261223
GOAL: Wiadomo z liczbami, dlaczego brak samego złoża gliny nie jest wykrywany, i bramka go wykrywa bez zmiany progów.

# Evaluator, runda 2 (kontrolna po scaleniu)

Kryteria rundy 2 są spełnione, wad w zakresie tematu nie znalazłem. Pomiary zrobiłem sam, w świeżym worktree na dc292837. Obrona nie jest potrzebna.

## Zakres

- **Runda 2 (306cc9b8 → dc292837):** 4 pliki, wszystkie z allowlisty: dispatch, `gpu_web_compare.rs` (formatowanie i komentarz), `README.md`, `run.sh` (komentarz). Diff przeczytany w całości; kod sceny bez zmian.
- **Scalenie wobec strony wip (c4d1b09d → dc292837), poza `dyspozycje/`:** różnią się tylko 4 pliki tematu: `rust-renderer.yml`, `gpu_web_compare.rs`, `README.md`, `run.sh`. `compare.mjs` (progi), `entry.ts` i `src/` są takie same jak w wip.
- `small_objects` stoi na końcu wszystkich trzech list. Nazwa `union_box` jest rozdzielona (`batches_box`).

## R2-1: small_objects i DROP_INDEX, spełnione

Komplet przechodzi z `checkDrawOrder` (`webOnly` 0, `wrong` 0). Najgorsze ROI SSIM: 0,9932 medium (`miedz@9,10#3`) i 0,9781 high (`owce@10,10#0`), czyli margines 0,0932 i 0,0781.

Każdy obiekt pominięty osobno daje rc 1. Czerwone są wszystkie jego ROI i żadne cudze:

| obiekt (indeks) | ROI | medium | high |
|---|---|---|---|
| glina (0) | 4 | 0,5173–0,6976 | 0,5565–0,7385 |
| miedź (1) | 4 | 0,4716–0,7296 | 0,5308–0,7444 |
| owce (2) | 1 | 0,2652 | 0,2778 |
| ruda (3) | 1 | 0,6037 | 0,5910 |

**Niedopisanie `DROP_INDEX` do `CHANGED_OBJECTS_ENV` jest uzasadnione.** W 36 przebiegach `small_objects`, `resources`, `metals`, `animals` i `hills` `webOnly` i `wrong` wynoszą 0, a `scene.json` nie ma `webOnlyAllowed`. FAIL pochodzi więc z ROI. `improvements` i `villages` sprawdziłem tylko z indeksem 0 i tylko pod kątem rc (1 w obu jakościach). W `small_objects` kontrola kolejności ma jeden obiekt weba i zero nakładających się par, więc przechodzi, ale sama niewiele tu sprawdza.

## R2-2: opisy, spełnione

- „43” zgadza się w README (wszystkie wystąpienia), w komentarzach i nazwie kroku yml oraz z `run.sh --list-scenes`. Lista high z yml ma dokładnie te same sceny.
- Oba nowe wiersze tabel README są równe moim metrykom.
- **Odległość 0.6:** `SMALL_ZOOM` zmieniony tymczasowo w moim worktree. `miedz@9,10#3` w medium ma SSIM 0,8542 i 10 różnych pikseli: 7 układa się w ukośną linię na krawędzi dwóch heksów trawy, 3 leżą na obrysie miedzi. Zdanie w README jest prawdziwe.
- Wyjątek `DROP_COAST` w nagłówku `run.sh` jest prawdziwy: `webOnly` 0 dla 5 warstw w `coast` i `shore`, w obu jakościach.

## R2-3: bez regresji, spełnione

- `run.sh` all medium i high: rc 0, po 43 sceny, `webOnly` i `wrong` równe 0 w każdej.
- 34 sceny z wierszem w tabelach README mają w obu jakościach takie same metryki (cała klatka, po masce, najgorsze ROI). Pozostałe 9 scen przechodzi; ich wartości z osobnymi sekcjami README nie porównywałem.
- Najniższe ROI: 0,9028 medium i 0,9309 high, oba w `borders`, spoza tematu.
- Negatywy starych scen zachowują się zgodnie z README. Niewykryte pojedynczo pozostają: `resources` glina (obie jakości) i ruda (high), `metals` miedź (high), `animals` owce, `hills` indeksy 2 i 3. W `metals` indeks 3 to celowo ukryte żelazo.

## Kryteria rundy 1

Pozostają spełnione. Kod sceny się nie zmienił, a wartości `small_objects` są identyczne z rundą 1. Test `models_are_bit_identical_to_web` jest zielony. Tabeli przyczyny (udział pikseli, okna SSIM) nie mierzyłem ponownie; zmierzyłem ją jako Evaluator w rundzie 1.

## Uwagi (bez poprawki)

1. Znane granice z rundy 1 pozostają opisane w README: margines w medium zależy od kamery, dwie luźne grudki gliny nie mają ROI, a owce i farma w `hills` nie są wykrywane.
2. Zmiany workflow nie były uruchamiane na GitHubie.

ZMIANY/COMMIT: oceniany dc2928372601c3e94ebf5e00ac759d4280e44aea; Evaluator nie zmieniał kodu i nie commitował.

TESTY:

| bramka | wynik |
|---|---|
| `cargo fmt --all -- --check` | rc 0 |
| clippy `-D warnings`, bez cech i z `gpu` | rc 0, rc 0 |
| `cargo test --locked --all-targets` | rc 0; 834 passed, 0 failed, 2 ignored |
| jw. z `--features gpu`, szeregowo | 957 passed, 0 failed, 3 ignored; 0 SKIPPED |
| `run.sh` all, medium (43 sceny) | rc 0 |
| `run.sh` high, lista z yml (43 sceny) | rc 0 |
| `check-reference.sh` | rc 0 |
| `small_objects`, `DROP_INDEX` 0–3, medium i high | 8 z 8 rc 1 |
| `DROP_INDEX` w starych scenach (32 przebiegi) | zgodne z README |
| `DROP_COAST`, 5 warstw, `coast` i `shore`, medium i high | FAIL poza `waterLagoon` i `waterTongue` w `coast`, zgodnie z raportem Operatora |
| actionlint, `git diff --check` | rc 0, rc 0 |

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control, runda 2
DEPLOY/PUSH: NIE WYKONANO

Worktree Evaluatora, `.target` i pliki robocze usunięte.
