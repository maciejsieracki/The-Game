# EVALUATOR r1: R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223 (poz. 28 z poz. 31)
GOAL: Port rysuje gwiazdki weterana i dowódcy, odznaki Koszar i Kuźni, ikonę właściciela na plakietce i obwódkę generała tak jak web.

Wszystkie sześć kryteriów jest spełnionych i nie znalazłem wady do naprawy. Zastrzeżenia dotyczą tego, czego dowody nie obejmują. Gracz nadal nie zobaczy znaków w oknie, dopóki poz. 27 i dział D3 ich nie podepną.

## ZMIANY/COMMIT

Oceniony commit: `50e01b62d943a0d8d8e1204fde1d2c2c52f17c31`, baza diffu `9e859e47` (dispatch). 23 pliki, wszystkie z allowlisty; nic w `src/view/`, `src/improvements/`, `src-tauri`, `engine` ani `gra/`. Nowe sceny są na końcu list. Progi `compare.mjs` bez zmian. Kodu nie zmieniałem.

## KRYTERIA

| Nr | Ocena | Dowód własny |
|---|---|---|
| 1. Pięć znaków z partii `gpu`, test liczbowy czerwienieje | spełnione | Liczby w `tests/token_signs_web.rs` porównałem z kodem pinu (`unitVeteranBadges.ts`, `unitUpgradeBadges.ts`, `unitStatPlate.ts`, `generalHexRing.ts`, `units.ts`). 17 własnych mutacji, 17 czerwonych |
| 2. Warunki brzegowe | spełnione | Test obejmuje poziomy 0-3, 64 kombinacje rządka odznak, właściciela własnego i obcego, stos, generała z sąsiadami i wzgórzem, pięć odległości kamery, ukrycie żetonu i marsz |
| 3. Sceny z ROI w medium i high | spełnione | 3 nowe sceny PASS w obu jakościach, wszystkie trzy na liście high w CI |
| 4. Negatywy | spełnione | 30 z 30 przebiegów rc=1; w każdym czerwienieje ROI usuniętego lub błędnego znaku |
| 5. Stare sceny bez zmian | spełnione | 68 z 68 klatek (34 sceny, medium i high) identycznych bajtowo z klatkami bazy, którą zbudowałem osobno |
| 6. Lista podpięć i braków DTO | spełnione | Potwierdzone w `src-tauri/src/gpu3d/scene.rs:1045-1054` i `engine/src/domain/render_frame.rs:319`, `:331-333`, `:533`, `:619` |

Trzy pliki SVG są bajtowo równe plikom pinu. Klatki web i Rust trzech nowych scen w medium obejrzałem obok siebie: znaki i ich kolejność nakładania się zgadzają.

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo fmt --check`, clippy `-D warnings` bez cech i z `gpu` | rc=0 |
| `cargo test --all-targets` | rc=0; 825 zaliczonych, 0 błędów, 2 pominięte |
| to samo z `gpu`, seryjnie | rc=0; 952 zaliczone, 0 błędów, 4 pominięte, brak `SKIPPED` z braku adaptera |
| `run.sh all` medium | rc=0, 37 z 37 |
| high, lista z CI | rc=0, 34 z 34; referencja llvmpipe, 4 próbki |
| `check-reference.sh`, actionlint, `git diff --check` | rc=0 |

Pełny zestaw uruchomiłem na ocenianym commicie, więc obejmuje też dopisek, którego Operator pełnym przebiegiem nie sprawdził.

Najsłabszy ROI nowych scen, SSIM (próg 0,90):

| Scena | medium | high |
|---|---|---|
| `token_signs` | stars:302, 0,9682 | stars:301, 0,9614 |
| `general_ring` | general:311#7, 0,9682 | commander:311, 0,9204 |
| `general_ring_far` | owner:313, 0,9679 | commander:311, 0,9431 |

Negatywy, ROI danego znaku czerwone / wszystkie, medium i high:

| Negatyw | `token_signs` | `general_ring` | `general_ring_far` |
|---|---|---|---|
| brak gwiazdek | 4/4, 4/4 | brak ROI | brak ROI |
| brak gwiazdy dowódcy | 1/1, 1/1 | 2/2, 2/2 | 2/2, 1/2 |
| brak Koszar | 4/4, 4/4 | brak znaku | brak znaku |
| brak Kuźni | 4/4, 4/4 | brak znaku | brak znaku |
| brak medalionu | 6/6, 6/6 | 4/4, 4/4 | 4/4, 4/4 |
| brak pasa | 4/8, 4/8 | 34/36, 34/36 | 36/36, 36/36 |
| złe poziomy: pas | 8/8, 8/8 | 35/36, 35/36 | 29/36, 31/36 |
| złe poziomy: pozostałe znaki z ROI | wszystkie | wszystkie | wszystkie |

Te liczby zgadzają się z raportem Operatora.

## UWAGI (bez poprawki w tym temacie)

1. W `general_ring_far` w high brak gwiazdy dowódcy jednostki 311 przechodzi (SSIM 0,909). Scena i tak jest czerwona przez jednostkę 314, a regułę pilnuje test liczbowy. Raport Operatora mówi to wprost.
2. Żadna scena nie ma mgły wojny; zniknięcie znaków razem z żetonem sprawdza tylko test liczbowy. To też jest w raporcie.
3. W `general_ring_far` przy lewej krawędzi kadru web rysuje bryłę wzgórza, a port płaski heks. Widzę to samo co Operator. Diff nie zmienia rysowania terenu, ale przyczyny nie badałem; warto założyć osobne zgłoszenie.
4. Przy podpinaniu w oknie warto zmierzyć koszt: `unit_sign_batches` w każdym wywołaniu buduje drzewa znaków od nowa i kopiuje bufor 128×128 RGBA (64 KB) na każdą odznakę i medalion. Wydajność nie jest kryterium tego tematu.
5. Nie sprawdzałem: budowania na MSRV 1.87, przebiegu CI na GitHubie, fizycznej karty graficznej i natywnego okna.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

Własny worktree, `.target` i pliki robocze usunięte.
