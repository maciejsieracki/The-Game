# Raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-NAKLADKI-20261224
GOAL: Okno map3d rysuje szlaki handlowe, zasięg kultury i religii, okolicę miasta z plonami i pola robotników z tych samych danych i w tej samej kolejności co web.

Wszystkie sześć kryteriów spełnione, brak wad do naprawy. **Gracz nakładek nadal nie zobaczy**: sesja nie dostarcza danych żadnej z pięciu. Rysowanie jest udowodnione na DTO uzupełnionym w teście, i Operator mówi to wprost.

## ZMIANY/COMMIT

Oceniany commit `8e1f10ec31dbf85f4e73a5d9ee24a7ef65759fa8` względem `df53fe5a`: 12 plików, przeczytany cały diff. Kodu nie zmieniałem, nic nie commitowałem.

Zakres zgodny z allowlistą, z jednym zastrzeżeniem: `rust-port/renderer/src/gpu.rs` nie pasuje dosłownie do wzorca `src/gpu/**`. To plik główny tego modułu, zmiana to 7 linii (deklaracja i eksport), bez których nowy plik nie wejdzie do budowy. Nie uznaję tego za wyjście poza zakres.

## TESTY

Własny świeży worktree, własne przebiegi.

| bramka | wynik |
|---|---|
| fmt --check (renderer, src-tauri) | rc 0 |
| clippy -D warnings: bez cech, gpu, src-tauri gpu3d | rc 0 |
| cargo test renderer bez cech | 840 zdanych, 0 błędów, 2 pominięte |
| cargo test renderer gpu, szeregowo | 966 zdanych, 0 błędów, 3 pominięte, 0 linii SKIPPED |
| cargo test src-tauri gpu3d --lib | 205 zdanych, 0 błędów, 5 pominiętych, 0 linii SKIPPED |
| run.sh all, medium i high | rc 0, 44 z 44 scen w obu |
| check-reference.sh, actionlint, git diff --check | rc 0 |

Pierwsze wywołanie check-reference.sh dało rc 1 z mojej winy (brak drugiego argumentu); z poprawnymi argumentami rc 0.

### Kryteria

1. **Wspólny eksport: spełnione.** Okno (`MapOverlayCache`) i sceny nakładek wołają `map_overlay_batches` i `map_overlay_sprites`.
2. **Lista okna i kolejność: spełnione na DTO.** Kolejność zgodna z `renderOrder` webu w pinie. Odpięcie każdej z pięciu nakładek z osobna daje czerwone testy okna.
3. **Odświeżanie: spełnione.** Klucze pamięci obejmują wszystko, co czytają budowniczowie grup; teren jest stały w sesji, a klient zeruje pamięć przy nowej sesji (`client/src/lib.rs:486`). Pomiar niżej.
4. **Scena `trade_routes`: spełnione.** 14 ROI, 13 nakładających się par, 0 w złej kolejności, progi bez zmian, wpis na liście high i w README jest.
5. **Dotychczasowe klatki: spełnione.** Zbudowałem bazę `df53fe5a` osobno: 43 z 43 `rust.png` identyczne bajtowo w medium i w high. Klatek `web.png` z bazą nie porównywałem; zmiana w `entry.ts` działa tylko, gdy scena ma `tradeRoutes`.
6. **Lista braków: spełnione.** Sprawdzone wskazania plik:linia w engine, kliencie, src-tauri i frontend-v2 się zgadzają. `set_map_ui` nie ma wywołania w src-tauri.

### Scena trade_routes

| przebieg | medium | high |
|---|---|---|
| pełny: MAE / SSIM klatki, najgorsze ROI | 0,23 / 0,9906, 0,9363, PASS | 0,66 / 0,9878, 0,9467, PASS |
| bez szlaku lądowego | FAIL, 7 z 7 ROI | FAIL, 7 z 7 ROI |
| bez szlaku morskiego | FAIL, 6 z 7 ROI | FAIL, 6 z 7 ROI |

W każdym negatywie cała klatka przechodzi, a wadę łapią ROI. Trzy starsze sceny nakładek bez pierwszego obiektu też kończą się FAIL: 7, 15 i 1 ROI w medium; 7, 14 i 1 w high. Obejrzałem klatkę high obu stron i dwie klatki okna z listy: nakładki są na miejscu.

### Mutacje

13 własnych mutacji, każda czerwona: odpięcie w oknie kultury, religii, szlaków i okolicy; brak ikon i plonów w etykietach okna; brak robotników; brak plonów; pamięć nigdy nieodświeżana; pamięć zawsze odświeżana; mgła poza kluczem; wyłączona pamięć grup; pomijanie `THREE.Line`; szlak z `renderOrder` 13.

### Czas listy okna, 168x120, release, mediana z 21 (ms)

Zmierzyłem tylko stan po zmianie, na obciążonej maszynie. Wartości „przed” pochodzą z raportu Operatora i ich nie powtarzałem.

| przypadek | ta sama klatka | lista obiektów | etykiety na klatkę |
|---|---|---|---|
| bez nakładek | 15,9 | 19,7 | 0,08 |
| nakładki świata | 17,2 | 20,5 | 1,94 |
| panel miasta | 17,4 | 20,8 | 0,39 |

Rząd wielkości zgodny z raportem Operatora.

## Uwagi (bez naprawy w tym temacie)

- ROI `route_morze#1` nie wykrywa braku szlaku morskiego (SSIM 0,9276 / 0,9279). Pozostałe 6 wykrywa, a luka jest opisana w README.
- 400 ikon robotników kosztuje ok. 1,9 ms na klatkę, bo ich tekstury są kopiowane przy każdej klatce. Dziś koszt nie występuje, bo sesja nie wysyła pól robotników. Pasuje do poz. 26 (OKNO-LISTA-PARTII-KOPIA).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
