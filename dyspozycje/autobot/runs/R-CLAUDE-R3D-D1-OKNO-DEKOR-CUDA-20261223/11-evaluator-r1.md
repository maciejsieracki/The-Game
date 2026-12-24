STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223
GOAL: Okno map3d rysuje lasy, dżungle, wydmy, oazy i cuda z DTO sesji jak web.

ZMIANY/COMMIT: oceniany 83dae2ad99a08764ca6a6fa3929f33207f628d49, baza 251fc25487c4e7ac9ef9c0d5de6b80831484e2d9. Kodu nie zmieniałem. Diff przeczytany w całości: 8 plików, wszystkie z allowlisty.

## Werdykt
Nie znalazłem wady w zakresie tematu, obrona nie jest potrzebna. Notatki poniżej nie wymagają zmian w tym commicie.

## Kryteria końca (pomiar we własnym worktree)
1. SPEŁNIONE. Usunięcie podpięcia w scene.rs czerwieni testy: las 7, pustynia 4, cuda 6. Operator podał 6, 3 i 4; liczby różnią się, wniosek ten sam. Test pikseli powtórzony, wartości identyczne jak u Operatora: las 1354, cud 613, dżungla 2987, wydma 450, oaza 679. Klatki dżungli i cudu obejrzałem: drzewa, wydmy i piramida stoją na heksach.
2. SPEŁNIONE. Porównane z pinem: `applyLasFog`, `overlayHidden`, `hideDecorAtHex`, `syncForestForUnits`, `styledDecor` (poziomy 0-1 tak, 2-4 nie), `WonderRenderer.applyFogVisibility`. Mutacje: brak bramki zoomu 2 czerwone, brak ukrywania pod miastem i cudem 3, bufor cudów bez odświeżania 3. Zakres jednostek jest liczony od długości listy i sprawdzony testem.
3. SPEŁNIONE. Test idzie przez zmianę stanu silnika, `refresh()` i `object_batches`. Wycinka i cud mają w webie to samo `hideDecorAtHex`.
4. SPEŁNIONE. Test braku przebudowy zielony i czerwienieje przy odpięciu. Koszt niżej.
5. SPEŁNIONE. 54 z 54 klatek Rust (27 scen, medium i high) identyczne bajtowo między bazą 251fc254 a 83dae2ad, porównane przez sha256.
6. SPEŁNIONE. Lista Operatora zgodna z miejscami `scene.add` w main.ts i scene.ts. Mikrodekor łąk i równin słusznie pominięty: w pinie `DEKOR_ENABLED = false`.

Sprawdzone dodatkowo: bufory partii nie przeżywają podmiany sceny. Zmiana jakości mapy tworzy nowy `SessionScene`, a nowa generacja sesji ładuje go od nowa. Położenie kępy zależy tylko od heksa i ziarna, więc ponowne rozmieszczenie nie przesuwa istniejących drzew.

Koszt na mapie 168x120 (release, mediana z 7, 1332 kępy, 1131 partii):

| Krok | Evaluator | Operator |
|---|---|---|
| Dekor: pierwsza synchronizacja | 18,2 ms | 17,5 ms |
| Dekor: klatka bez zmian | 0,065 ms | 0,06 ms |
| Dekor: zmiana jednego heksa | 0,52 ms | 0,44 ms |
| Lista: pierwsze złożenie | 18,4 ms | 18,6 ms |
| Lista: bez zmian | 17,1 ms | 14,8 ms |
| Lista: bez zmian, bez lasu i pustyni | 16,6 ms | 13,7 ms |
| Lista: po zmianie jednego heksa | 17,4 ms | 14,6 ms |
| `MapScene::apply` bez zmian | 7,0 ms | 6,4 ms |

## TESTY
| Bramka | Wynik |
|---|---|
| Okno, cargo test --features gpu3d --lib bez filtra | 138 passed, 0 failed, 2 ignored |
| Okno, clippy z gpu3d (bez -D warnings) i fmt --check | rc=0 |
| Renderer cargo test bez cech | 821 passed, 0 failed, 2 ignored |
| Renderer cargo test z gpu | 937 passed, 0 failed, 4 ignored |
| Renderer clippy -D warnings (oba), fmt --check | rc=0 |
| run.sh all medium | rc=0 |
| run.sh all high | rc=1, wyłącznie `animals` (animal@10,8, SSIM 0,8597) |
| git diff --check | czysto |

Czerwone `animals` w high nie pochodzi z tego tematu: klatka Rust tej sceny jest identyczna z bazą.
Nie uruchamiałem: rust-port/client cargo test (poza bramkami dispatchu).

## Notatki
1. Wydmy i oazy są sprawdzone tylko na DTO zmienionym w teście. Silnik nie zna pustyni (render_frame.rs:379), więc w prawdziwej grze ich nie będzie do czasu osobnego tematu silnika. Operator podał to jawnie.
2. Las pod farmą i bydłem jest teraz w oknie widoczny, a web go chowa. Dispatch wyłącza to z zakresu (D3-HIDE-DECOR-ULEPSZENIA); popieram przyspieszenie D3.
3. Wycinka i budowa cudu są pokazane przez wczytanie zmienionego zapisu, nie przez komendę gry.
4. Złożenie listy zajmuje kilkanaście ms głównie z powodów sprzed tematu (D1-26); las i pustynia dodają w moim pomiarze ok. 0,6 ms.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
