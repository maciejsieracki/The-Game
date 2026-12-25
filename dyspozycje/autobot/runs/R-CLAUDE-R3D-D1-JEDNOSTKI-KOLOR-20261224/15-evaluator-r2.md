# Raport Evaluatora, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-JEDNOSTKI-KOLOR-20261224
GOAL: Jednostki na mapie mają w oknie kolor właściciela i obwódkę relacji z DTO sesji, tak jak w webie, także po zmianie relacji i właściciela.

Kryteria obu rund są spełnione i nie mam ustaleń do naprawy. Przed integracją trzeba rozwiązać konflikty z aktualnym wip (uwaga 1).

## ZMIANY/COMMIT

Oceniany `ccc4a4bd1d1a4d5216f0e7dcd6c94a118a227b00`. Przeczytałem cały diff kodu względem wip `2138cebab`. Wszystkie pliki kodu są z allowlisty, łącznie z dwoma plikami klienta dopisanymi w rundzie 2. Poza nią jest tylko `ZADANIA-DZIALOW.md`, który przyszedł ze scaleniem wip. Progi `compare.mjs` i istniejące wpisy list są bez zmian. Nie zmieniałem kodu gałęzi i nie commitowałem; mutacje robiłem we własnym worktree, już usuniętym.

## Kryteria rundy 1

1. **Prawdziwa ścieżka okna: spełnione.** Funkcje ustawia tylko `UnitOwners::apply` z `MapScene::apply`. Po odpięciu obwódki, koloru albo emblematu osobno czerwienieją i `view_unit_owners`, i testy okna w `scene.rs` (6 z 6 przebiegów FAIL).
2. **Relacje: spełnione.** `unit_ring_stance` ma tę samą kolejność warunków co web (`main.ts:10337-10342`), a tabela w teście obejmuje wszystkie siedem przypadków z dispatchu.
3. **Zmiana między klatkami: spełnione.** Klucze przebudowy żetonu są takie jak w webie. Test okna potwierdza jedną przebudowę po zmianie relacji i zero w klatce bez zmian. Zmiana właściciela jest sprawdzona na `MapScene`, nie na żywej sesji. Koszt na 168x120 z 640 jednostkami jest w granicach szumu (tabela niżej).
4. **Scena `owner_colors`: spełnione.** Wejście idzie przez DTO i `MapScene`, bez setterów w teście. PASS w obu jakościach, 35 ROI, `wrong` 0, `webOnly` 0. Obejrzałem klatki medium webu i portu: kolory, obwódki i medaliony się zgadzają.
5. **Negatywy: spełnione.** Każdy uruchomiony osobno, rc 1 w obu jakościach.
6. **Dotychczasowe klatki: spełnione.** 48 z 48 w medium i 48 z 48 w high identycznych bajtowo z klatkami, które sam zbudowałem z `2138cebab`.

| `owner_colors`, ROI w FAIL | medium | high |
|---|---|---|
| kolor zapasowy | 24, w tym 14 z 14 obwódek | 25, w tym 14 z 14 obwódek |
| zła relacja | 8 z 10 obwódek zmienionych właścicieli i `frame@4` | 7 z 10 i `frame@4` |
| medalion następnego właściciela | 6 z 6 medalionów graczy i `model@2` | 6 z 6 i `model@2` |
| brak pierwszej jednostki | model, ramka i medalion | model, ramka i medalion |

Koszt, trzy naprzemienne pary na obciążonej maszynie (kompilacja dev, mediany z 41 klatek):

| | bez funkcji właścicieli | z nimi |
|---|---|---|
| ta sama klatka | 94,1-109,7 ms | 79,3-114,1 ms |
| lista rysowania | 1128-1299 ms | 928-1319 ms |

Wariant „bez" wyłącza samo ustawienie funkcji. Tabela właścicieli nadal się w nim buduje, więc jej kosztu ten pomiar nie wydziela.

## Kryteria rundy 2

- **R2-1: spełnione.** Klient 293/0. Test sprawdza obwódkę `Own` i kolor `0x8b1a1a`. Scena budowana od nowa przy każdej klatce daje FAIL (`engine_bridge_renderer.rs:759`).
- **R2-2: spełnione.** `run.sh all`: 49 z 49 w medium i w high, rc 0. Klatki jak w kryterium 6.
- **R2-3: spełnione.** `bramki-przed-push --base 2138cebab`: 5 zielonych, 0 czerwonych, rc 2 z powodu braku actionlint na ścieżce. Actionlint 1.7.12 uruchomiony osobno: rc 0.
- **R2-4: spełnione.** W `ring@0#right` (medium) dokładnie 11 z 625 pikseli różni się o więcej niż 8 poziomów. Wszystkie mają web (118, 165, 62) i port (53, 115, 28), czyli barwy sąsiednich pól, nie obwódki. README to opisuje. Wariantów ROI odrzuconych przez Operatora nie powtarzałem.

## TESTY

| Bramka | Wynik |
|---|---|
| renderer `cargo test` bez cech | 850 / 0 (2 ignorowane) |
| renderer z `gpu`, `--test-threads=1` | 988 / 0 (3 ignorowane), bez pominięć GPU |
| renderer clippy (oba), fmt | rc 0 |
| `run.sh all` medium i high | rc 0 i rc 0 |
| `check-reference.sh` | rc 0 |
| src-tauri z `gpu3d`: clippy `--all-targets`, fmt | rc 0 |
| src-tauri `test --lib` z `gpu3d` | 263 / 0 (8 ignorowanych) |
| client `cargo test`, clippy, fmt | 293 / 0, rc 0 |
| Rust 1.88 `check --all-targets`: renderer, client, src-tauri | rc 0 |
| actionlint (`rust-renderer.yml`), `git diff --check` | rc 0 |

Pierwszy przebieg negatywów odrzuciłem: błąd mojego skryptu kumulował zmienne negatywów. Wyniki wyżej pochodzą z powtórki.

Nieuruchomione: `bridge-contract-cjs`, e2e Tauri i budowy Windows. Zostają dla CI.

## Uwagi (nie wymagają Obrony)

1. **Konflikty z wip `4d0876a95`** w czterech plikach: `rust-renderer.yml`, `gpu_web_compare.rs`, `README.md` i `run.sh` w web_compare. Trzeba zachować wpisy obu stron, poprawić liczbę scen i powtórzyć `run.sh all` w obu jakościach.
2. **Najsłabszy negatyw relacji to brak kontaktu, nie wróg.** Raport rundy 1 podaje wroga (SSIM 0.8354 / 0.8360). U właściciela 5 w high odpada tylko `ring@5#left`, i to wyłącznie przez BAD% 13.76 przy progu 12, przy SSIM 0.9815. README ma poprawne liczby, a cały negatyw i tak daje FAIL.
3. **Cienki margines `ring@0#right`** (0.9063 przy progu 0.90) zostaje ryzykiem przy innej wersji Mesa lub SwiftShader.
4. **Jednostka bez właściciela w `owners[]` zatrzymuje całą klatkę błędem**, tak jak dziś miasto. Według komentarzy w silniku stan sesji nie ma dziś jednostek barbarzyńców. Gdy D3 zacznie je wysyłać, musi razem z nimi wysłać wpis właściciela.
5. Medalion w oknie nadal nie jest rysowany (poz. 27), więc emblemat jest w oknie sprawdzony w stanie żetonu, a obraz w web_compare. Zgodne z dispatchem.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control; przed integracją scalenie z aktualnym wip (uwaga 1).
DEPLOY/PUSH: NIE WYKONANO
