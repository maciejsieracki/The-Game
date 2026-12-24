STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CLAY-ROI-20261223
GOAL: Wiadomo z liczbami, dlaczego brak samego złoża gliny nie jest wykrywany, i bramka go wykrywa bez zmiany progów.

# Operator, runda 2 (kontrolna po scaleniu)

Po scaleniu `small_objects` działa razem z `checkDrawOrder` i wykrywa brak każdego z czterech obiektów osobno, w medium i high. Wszystkie 43 sceny przechodzą w obu jakościach. Kod sceny, renderer i progi są bez zmian; poprawiłem tylko README, nagłówek `run.sh` i jeden komentarz testu.

## R2-1. small_objects i DROP_INDEX: spełnione

Komplet: rc 0 w obu jakościach, najgorsze ROI SSIM 0,9932 medium (miedz@9,10#3) i 0,9781 high (owce@10,10#0). Wartości takie same jak w rundzie 1.

SSIM przy braku obiektu (próg 0,90). Za każdym razem rc 1, czerwone są wszystkie ROI usuniętego obiektu i żadne inne:

| obiekt (indeks) | ROI | medium | high |
|---|---|---|---|
| glina (0) | 4 | 0,5173–0,6976 | 0,5565–0,7385 |
| miedź (1) | 4 | 0,4716–0,7296 | 0,5308–0,7444 |
| owce (2) | 1 | 0,2652 | 0,2778 |
| ruda (3) | 1 | 0,6037 | 0,5910 |

**`WEB_COMPARE_DROP_INDEX` nie wymaga `webOnlyAllowed`, więc nie dopisałem go do `CHANGED_OBJECTS_ENV`.** Obiekty mapy są nieprzezroczyste i nie wchodzą do `drawOrder`. Pomiar: 50 przebiegów (każdy indeks siedmiu scen z obiektami mapy, medium i high), w każdym `webOnly` = 0 i `wrong` = 0. Kontrola kolejności działa tam w pełni, a FAIL pochodzi z ROI. Uzasadnienie jest w komentarzu testu, README i `run.sh`.

## R2-2. Opisy: spełnione

- **README:** trzy miejsca z „42 scenes” mają teraz 43. Dodałem wiersze `small_objects` w tabelach medium i high.
- **Odległość 0.6:** zmierzyłem ponownie (tymczasowa zmiana `SMALL_ZOOM`, cofnięta z kopii). ROI miedz@9,10#3 w medium ma SSIM 0,8542 i 10 różnych pikseli: 7 na krawędzi heksów, 3 na obrysie miedzi. Zdanie poprawione zgodnie z uwagą Final Control.
- **`run.sh`:** nagłówek mówił, że wszystkie wymienione wyżej negatywy ustawiają `webOnlyAllowed`. Nie dotyczy to `WEB_COMPARE_DROP_INDEX` ani `WEB_COMPARE_DROP_COAST` (dla obu `webOnly` = 0); dopisałem ten wyjątek.
- **`rust-renderer.yml`:** już zgodny (43 sceny). Lista high ma te same sceny co `run.sh --list-scenes`.

## R2-3. Bez regresji: spełnione

`run.sh` all medium i high: rc 0, po 43 sceny, `webOnly` = 0 i `wrong` = 0 w każdej. Metryki 34 scen mających wiersz w tabelach README (cała klatka, po masce i najgorsze ROI) są w obu jakościach równe zapisanym. Najniższe ROI: 0,9028 medium i 0,9309 high, oba w `borders`, bez zmian.

Scalenie: różnica wobec strony wip w kodzie i workflow obejmuje tylko pliki tego tematu, a `small_objects` jest na końcu list.

## Uwagi

1. W starych scenach brak niektórych pojedynczych obiektów nadal przechodzi, zgodnie z README: `resources` glina (obie jakości) i ruda (high), `metals` miedź (high), `animals` owce, `hills` owce i farma (obie jakości). Glinę, miedź, owce z `animals` i rudę wykrywa `small_objects`. Owce i farma w `hills` pozostają niewykrywane; to poza kryteriami tematu.
2. `metals` z indeksem 3 (żelazo) też przechodzi: złoże jest w tej scenie celowo ukryte.
3. Zmiany workflow nie były uruchamiane na GitHubie.

ZMIANY/COMMIT: dc2928372601c3e94ebf5e00ac759d4280e44aea (gałąź lokalna claude-wip/d1-clay-roi, na 47c0f110). Pliki, wszystkie z allowlisty: `rust-port/renderer/tests/gpu_web_compare.rs` (komentarz), `rust-port/renderer/tools/web_compare/README.md`, `rust-port/renderer/tools/web_compare/run.sh` (komentarz). Raport nie jest zacommitowany.

TESTY (na treści commita, poza przebiegami `DROP_INDEX`: wykonane przed poprawką komentarzy, ten sam kod):

| bramka | wynik |
|---|---|
| `cargo fmt --all -- --check` | rc 0 |
| clippy `-D warnings`, bez cech i z `gpu` | rc 0, rc 0 |
| `cargo test --locked --all-targets` | rc 0; 834 passed, 0 failed, 2 ignored |
| jw. z `--features gpu`, szeregowo | rc 0; 957 passed, 0 failed, 3 ignored; 0 SKIPPED |
| `run.sh` all, medium (43 sceny) | rc 0 |
| `run.sh` high, lista z yml (43 sceny) | rc 0 |
| `check-reference.sh` | rc 0 |
| `small_objects`, `DROP_INDEX` 0–3, medium i high | 8 z 8 rc 1 |
| `small_objects`, `DROP_OBJECT=1`, medium i high | rc 1, 4 ROI gliny |
| `DROP_INDEX` w sześciu pozostałych scenach obiektów mapy (42 przebiegi) | wyniki zgodne z README |
| `DROP_COAST`, 5 warstw, `coast` i `shore`, medium i high | zgodne z tabelą README: FAIL poza `waterLagoon` i `waterTongue` w `coast` |
| actionlint, `git diff --check` | rc 0, rc 0 |

Negatywów scen spoza obiektów mapy i wybrzeża nie powtarzałem: ta runda nie zmienia kodu.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator, runda 2
DEPLOY/PUSH: NIE WYKONANO

`.target` i katalog roboczy bundla usunięte; logi zostały w `/tmp/claude-0/s/218333677448/scratchpad/tmp-clay/logs`.
