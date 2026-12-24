# FINAL CONTROL, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223
GOAL: Port rysuje gwiazdki weterana i dowódcy, odznaki Koszar i Kuźni, ikonę właściciela na plakietce i obwódkę generała tak jak web.

Werdykt: pięć znaków jest rysowanych i zgodnych z webem w medium i high. Kryteria 1-5 spełnione w moim pomiarze. Kryterium 6 (treść raportu Operatora) nie zostało zmierzone, bo zlecenie zabrania mi czytać katalog raportów. Poprawka kodu nie jest potrzebna.

## ZMIANY/COMMIT

- Stan: 50e01b62d943a0d8d8e1204fde1d2c2c52f17c31, jeden commit na dispatchu 9e859e4706ac9c7440c7a1e6146bbeb82721dc5d (merge-base = dispatch, jego rodzic = baza f58b4707).
- 23 pliki, wszystkie w allowliście; brak zmian w `src/view/**`, `src/improvements/**`, `gra/`, `src-tauri`, engine. `compare.mjs` (progi) bez zmian.
- Trzy ikony SVG są identyczne bajtowo z plikami pinu 07d2fbd72.
- Final Control nic nie zmienił w kodzie i nie commitował.

## Zarzuty

Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0 / 0 / 0).

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Każdy z pięciu znaków rysowany przez partie `renderer/src/gpu` ze stanu `MapUnitRenderer`; test liczbowy czerwienieje po mutacji | Przegląd `gpu/token_signs.rs` (`unit_sign_batches`, `general_ring_batches` czytają `units.tokens()` i `general_rings()`) oraz porównanie wartości testu z kodem pinu. `cargo test --features gpu --test token_signs_web`: kontrola rc=0, potem 16 mutacji, każda rc=101 z padającym testem właściwego znaku (lista niżej) | spełnione |
| 2. Warunki brzegowe jak w webie | Ten sam plik testów: poziom 0 bez znaku, 1-3 gwiazdki, wszystkie 64 kombinacje gwiazdek i poziomów odznak, własny i obcy właściciel, miasto-państwo, barbarzyńcy, brak resolvera; generał z sąsiadami; szerokość obwódki dla 5 odległości; ukrycie we mgle i w stosie; cięcie małych gwiazdek. Porównane z `units.ts:6204-6262`, `:6915-6932`, `generalHexRing.ts`, `unitVeteranBadges.ts`, `unitUpgradeBadges.ts`, `unitStatPlate.ts`. Obrazowo: ukryty generał 315 nie ma znaków po żadnej stronie (`checkSigns`) | spełnione |
| 3. Sceny z ROI na znak, PASS w medium i high przy niezmienionych progach, na liście high CI | `run.sh` z `WEB_COMPARE_SCENES=all`, medium: rc=0, 37 scen; high z listą z `rust-renderer.yml`: rc=0, 34 sceny, 34 razy `msaa samples=4`. `token_signs`, `general_ring`, `general_ring_far` są na końcu listy. Liczby niżej | spełnione |
| 4. Negatywy: brak każdego znaku osobno i zły poziom czerwienią ROI, z marginesami; granice obrazu nazwane | 16 przebiegów (8 na jakość), każdy rc=1. Tabela niżej. Granice są nazwane w README narzędzia, a to, czego obraz nie łapie, pilnuje `token_signs_web.rs`. Czy mówi to też raport Operatora: patrz kryterium 6 | spełnione w części mierzalnej w repo |
| 5. Dotychczasowe sceny bez zmian | Klatki Rust bazy 9e859e47 i stanu końcowego, SHA-256 plików `rust.png`: medium 34 z 34 identyczne, high 31 z 31 identyczne. Żadna stara scena się nie zmieniła. `fog_edge`, `clouds_low` i `clouds_medium` nie są na liście high, więc w high ich nie porównano | spełnione |
| 6. Raport wymienia podpięcia w oknie i braki DTO; tego nie zmieniać | Druga część: `git diff --name-only` bez `src-tauri` i DTO, spełniona. Treści raportu nie sprawdzałem | część o raporcie niezmierzona |

### Kryterium niezmierzone

Kryterium 6 dotyczy treści raportu Operatora, a zlecenie Final Control mówi „katalogu raportów nie czytasz”. Orkiestrator powinien przed integracją porównać raport z listą, którą ustaliłem niezależnie z kodu:

- Okno: `src-tauri/src/gpu3d/scene.rs` (`unit_object_batches`) woła `unit_batches`, `unit_overlay_batches` i `unit_plate_batches`. Nie woła `unit_sign_batches` ani `general_ring_batches`. W `src-tauri/src` nie ma też `set_owner_emblem_resolver` ani `apply_general_ring_lod`. Do czasu podpięcia gracz nie zobaczy tych znaków w aplikacji.
- Dane: `rust-port/engine/src/domain/render_frame.rs` (`unit_view`) zawsze wpisuje `is_general: false`, a według komentarza w tym miejscu stan nie ma `pancerzBonusProc`. Pola DTO istnieją, ale generał i odznaka Kuźni nie dostaną z sesji prawdziwych wartości. Dane medalionu są w `OwnerViewDto` (`civ_icon_id`, `era`, `is_city_state`, `is_barbarian`, `ring_hex`); dla barbarzyńców adapter musi podać `civ_id = None`.

## TESTY

- `cargo fmt --all -- --check`: rc=0.
- `cargo clippy --locked --all-targets -- -D warnings`: rc=0; z `--features gpu`: rc=0.
- `cargo test --locked --all-targets`: rc=0, 825 zdanych, 0 niezdanych, 2 zignorowane.
- `cargo test --locked --all-targets --features gpu --no-fail-fast -- --test-threads=1`: rc=0, 952 zdane, 0 niezdanych, 4 zignorowane, brak `SKIPPED`.
- `check-reference.sh`: rc=0. `actionlint`: rc=0. `git diff --check`: rc=0.

Nowe sceny (maskowane MAE / BAD% / SSIM, najgorsze ROI według SSIM, próg 0.90):

| Scena | Jakość | Klatka | ROI | Najgorsze ROI |
|---|---|---|---|---|
| token_signs | medium | 0.39 / 0.15 / 0.9924 | 28 | stars:302 0.9682 |
| token_signs | high | 0.78 / 0.10 / 0.9885 | 28 | stars:301 0.9614 |
| general_ring | medium | 0.20 / 0.21 / 0.9918 | 42 | general:311#7 0.9682 |
| general_ring | high | 0.75 / 0.09 / 0.9863 | 42 | commander:311 0.9204 |
| general_ring_far | medium | 0.20 / 0.23 / 0.9926 | 42 | owner:313 0.9679 |
| general_ring_far | high | 0.73 / 0.10 / 0.9870 | 42 | commander:311 0.9431 |

Klatki web i Rust scen `token_signs` i `general_ring` (medium) obejrzałem: te same znaki, w tych samych miejscach i kolorach.

Negatywy (ROI danego znaku poniżej progów / wszystkie, najwyższy SSIM wśród niezdanych; medium | high):

| Negatyw | token_signs | general_ring | general_ring_far |
|---|---|---|---|
| bez gwiazdek weterana | 4/4, 0.470 \| 4/4, 0.477 | brak ROI | brak ROI |
| bez gwiazdy dowódcy | 1/1, 0.598 \| 1/1, 0.605 | 2/2, 0.723 \| 2/2, 0.656 | 2/2, 0.825 \| 1/2, 0.826 |
| bez odznaki Koszar | 4/4, 0.677 \| 4/4, 0.671 | nie dotyczy | nie dotyczy |
| bez odznaki Kuźni | 4/4, 0.427 \| 4/4, 0.422 | nie dotyczy | nie dotyczy |
| bez medalionu | 6/6, 0.546 \| 6/6, 0.612 | 4/4, 0.481 \| 4/4, 0.590 | 4/4, 0.646 \| 4/4, 0.633 |
| bez obwódki | 4/8 \| 4/8 | 34/36 \| 34/36 | 36/36 \| 36/36 |
| złe gwiazdki | 4/4, 0.372 \| 4/4, 0.379 | brak ROI | brak ROI |
| złe Koszary | 4/4, 0.509 \| 4/4, 0.496 | nie dotyczy | nie dotyczy |
| złe Kuźnie | 4/4, 0.300 \| 4/4, 0.283 | nie dotyczy | nie dotyczy |
| zły medalion | 6/6, 0.622 \| 6/6, 0.699 | 4/4, 0.597 \| 4/4, 0.626 | 4/4, 0.674 \| 4/4, 0.674 |
| zła obwódka | 8/8 \| 8/8 | 35/36 \| 35/36 | 29/36 \| 31/36 |

Pominięcie pierwszego znaku każdego rodzaju (`WEB_COMPARE_DROP_OBJECT=1`) też daje rc=1 w obu jakościach. Złe poziomy, medaliony i obwódka są w jednym wspólnym przebiegu na jakość; tabela rozdziela je po ROI. Pojedyncze ROI krawędzi obwódki bywają powyżej 0.90 SSIM i padają na innym progu, dlatego podaję dla nich tylko liczbę.

Mutacje testu liczbowego (16 z 16 czerwone): kolor i rozstaw gwiazdek; skala i wysokość gwiazdy dowódcy; kolor i odstęp odznak; zamiana Koszar z Kuźnią; odstęp i `renderOrder` medalionu; minimalna szerokość, krycie i wysokość obwódki; rysowanie ukrytych żetonów; brak cięcia małych części; brak rysowania gwiazdek; brak rysowania obwódki.

Porządek: mutacje cofnięte przez kopię pliku. `.target` usuwałem po każdym z trzech bloków (cargo; obrazy, negatywy i baza; mutacje), nie po każdym pojedynczym poleceniu. Worktree Final Control i pliki robocze usunięte.

## Uwagi (bez poprawki przed integracją)

1. Kryterium 6: orkiestrator porównuje raport Operatora z listą powyżej.
2. W `general_ring_far` high brak gwiazdy dowódcy 311 nie jest wykrywany przez jej ROI. Scena i tak pada na drugiej gwieździe, a obecność znaku pilnuje test liczbowy. README mówi to wprost.
3. Najmniejszy zapas w nowych scenach: commander:311 w `general_ring` high, SSIM 0.9204 przy progu 0.90.
4. Tło, paski i ramka tabliczki są nadal rysowane bez słabego odblasku, który web ma na tym samym materiale. README to zapisuje; tabliczka nie należy do pięciu znaków tematu.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator sprawdza kryterium 6 na raporcie Operatora, potem integracja; podpięcie w oknie i dane z sesji w poz. 27 i dziale D3.
DEPLOY/PUSH: NIE WYKONANO
