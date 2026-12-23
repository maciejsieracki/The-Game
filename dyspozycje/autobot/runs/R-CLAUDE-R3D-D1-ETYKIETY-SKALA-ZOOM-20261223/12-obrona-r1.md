STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM-20261223
GOAL: Etykiety i plakietki na mapie 3D przy minimalnym i maksymalnym zoomie wyglądają w porcie jak w webie: rozmiar, położenie, widoczność i przezroczystość.

# Raport Obrony, runda 1

## Wynik

- Oba zarzuty przyjęte i naprawione. Renderer rysuje teraz licznik stosu, ikony głodu i deficytu złota, ikonę pracownika i etykiety plonów.
- Trzy nowe sceny (dwie przy minimum, jedna przy maksimum zoomu) przechodzą w medium i high przy niezmienionych progach.
- **Przy tej pracy znalazłem kolejne znaki nad żetonem, których port nie rysuje:** gwiazdki weterana, gwiazdka dowódcy, odznaki Koszar i Kuźni, ikona właściciela na plakietce i obwódka generała. Zarzuty ich nie obejmowały i ich nie dodałem. Orkiestrator musi zdecydować: ten temat czy osobny (uwaga 1).
- Okno gry nadal nie pokazuje nowych etykiet, bo podłączenie leży w `src-tauri`, poza allowlistą (uwaga 2).

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Nowy moduł `src/gpu/label_sprites.rs` buduje sprite'y z istniejącego stanu: `unit_label_sprites` (:176), `worker_icon_sprites` (:239), `yield_label_sprites` (:268). Tabela poprawiona niżej, wyniki scen i negatywów też. Jeden negatyw nie jest wykrywany obrazem: brak czaszki przy maksimum.
2. PRZYJMUJĘ. Asercje w `tests/label_zoom_web.rs:400`, wiersz 6d w tabeli. Zmiana 0,85 na 0,7 czerwieni teraz dwa testy.

## Poprawiona tabela reguł (zastępuje wiersz 6 z `10-operator-r1.md`)

Zoom nie zmienia skali, krycia ani widoczności żadnej z tych etykiet. Ścieżki weba: `gra/src/render/`; portu: `rust-port/renderer/src/`.

| # | Etykieta | Web | Wartości weba | Port | Stan |
|---|---|---|---|---|---|
| 6a | Bunt, oblężenie | `cities.ts:821-828`, `siegeMarker.ts:118-127` | 0,9; 1,35 | `cities/revolt/sprite.rs`, `models/misc/siege.rs` | zgodne (testy liczbowe) |
| 6b | Numer tury trasy | `units.ts:6705-6708` | 0,55 × 0,22, kolejność 12 | `gpu/sprites.rs` `route_label_sprites` | zgodne (testy liczbowe) |
| 6c | Licznik stosu ×N | `units.ts:6289-6303`, `:6470-6492` | 0,38; pozycja (0,28; 0,55; 0,15); kolejność 10 | `gpu/label_sprites.rs` | **brakowało rysowania, naprawione** |
| 6d | Ikony głodu i deficytu złota | `units.ts:277-314`, `:6340-6467` | 0,85 jedna, 0,58 para; x ±0,30; y 0,78; z 0,10; krycie 0,30 / 0,46; kolejność 15 | `gpu/label_sprites.rs`, `map_units/consts.rs` | **brakowało rysowania, naprawione** |
| 6e | Ikona pracownika | `workerFieldOverlay.ts:111-156` | 0,72; krycie 0,9; y +0,18; kolejność 18 | `gpu/label_sprites.rs` | **brakowało rysowania, naprawione** |
| 6f | Etykiety plonów | `cityOkolicaOverlay.ts:183-237` | szerokość 1,404; kolejność 20 | `gpu/label_sprites.rs` | **brakowało rysowania, naprawione** |
| 6g | Gwiazdki weterana, gwiazdka dowódcy | `unitVeteranBadges.ts` | nie sprawdzałem | stan w `TokenOverlays`, brak rysowania | **brak w porcie**, uwaga 1 |
| 6h | Odznaki Koszar i Kuźni | `unitUpgradeBadges.ts` | nie sprawdzałem | jak wyżej | **brak w porcie**, uwaga 1 |
| 6i | Ikona właściciela na plakietce jednostki | `unitStatPlate.ts`, `unitOwnerEmblem.ts` | nie sprawdzałem | `gpu/plates.rs:103` pomija teksturę | **brak w porcie**, uwaga 1 |
| 6j | Obwódka generała (nie etykieta, ale jej grubość zależy od zoomu) | `generalHexRing.ts`, `units.ts:5787-5791` | nie sprawdzałem | stan w `map_units/general_ring.rs`, brak rysowania | **brak w porcie**, uwaga 1 |

## Sceny (progi bez zmian: MAE 8, BAD 12 %, SSIM 0,90)

| Scena | Odległość web / Rust | Etykiety | Medium: najsłabszy SSIM ROI | High: najsłabszy SSIM ROI |
|---|---|---|---|---|
| `labels_min_icons` | 2,6667 / 2,6667 | plakietka, ×3, czaszka i moneta (para) | 0,9349 PASS | 0,9344 PASS |
| `labels_min_fields` | 2,6667 / 2,6667 | ikona pracownika, etykieta plonów | 0,9856 PASS | 0,9856 PASS |
| `labels_max_icons` | 320 / 320 | 2 liczniki, 2 czaszki, 2 monety, 3 pracowników, 2 etykiety plonów | 0,9599 PASS, 11 z 11 | 0,9610 PASS, 11 z 11 |

- Położenie i rozmiar etykiet różnią się od weba o mniej niż 0,001 px (dopuszczalne 0,02 px). Wszystkie są w kadrze; etykieta plonów przy minimum jest widoczna w 72 % szerokości.
- Etykiety powstają po stronie weba z kodu pinu: `UnitRenderer.sync` z danymi stosów, `syncWorkerFieldOverlay`, `buildCityOkolicaOverlayGroup`.
- `labels_max_icons` ma dwa odstępstwa. Oba wprowadziłem po pomiarach:
  - **Okno 8K zamiast 4K.** Przy 4K licznik stosu ma 2 px i brak żadnej z nowych etykiet nie przekraczał progów, więc scena niczego by nie dowodziła.
  - **Bez brył żetonów i plakietek, po obu stronach.** Przy 8K z nimi scena w medium nie przechodziła: 5 z 15 ROI poniżej progu, najgorszy 0,6421. Bez samych plakietek nie przechodził jeden ROI (`stack:101`, 0,8331). Różnice, które tam obejrzałem, to pojedyncze piksele brył i pierścieni leżących w tym samym ROI. Bryły i plakietki przy maksimum mierzy `labels_max`.

### Negatyw: brak etykiety (medium, `WEB_COMPARE_DROP_LABEL=<rodzaj>`)

| Rodzaj | Minimum | Maksimum |
|---|---|---|
| licznik stosu | 0,6351 FAIL | 0,8649 i 0,8594 FAIL |
| czaszka głodu | BAD 12,54 % FAIL | 0,9822 i 0,9974 **niewykryte** |
| moneta | 0,8338 FAIL | para 0,8988 FAIL; pojedyncza 0,9716 niewykryta |
| pracownik | 0,8330 FAIL | 1 z 3 FAIL (0,8492) |
| plony | 0,8077 FAIL | 0,8184 i 0,8651 FAIL |

- Czaszka przy maksimum to kontur o kryciu 0,30 i wielkości 6–9 px. Jej braku pilnują tam lista i położenie etykiet sprawdzane w teście sceny i w `entry.ts` oraz test liczbowy.
- Skala 0,8 i 1,25: przy minimum czerwieni każdy ROI, przy maksimum czerwieni scenę, ale nie każdy ROI.

## ZMIANY/COMMIT

Commit `3d77d9ac27eba527ca6ba9b0f815a6416709b80b`, gałąź lokalna `claude-wip/d1-etykiety-skala-zoom`, 8 plików, wszystkie w allowliście:

- `rust-port/renderer/src/gpu/label_sprites.rs` (nowy), `src/gpu.rs`
- `rust-port/renderer/tests/label_zoom_web.rs`, `tests/gpu_web_compare.rs`
- `rust-port/renderer/tools/web_compare/{entry.ts,run.sh,README.md}`
- `.github/workflows/rust-renderer.yml`: lista high (18 → 21 scen), nazwa kroku i komentarz

`WEB_COMPARE_DROP_OBJECT=1` w scenach `labels_*` pomija teraz pierwszą etykietę każdego rodzaju; w trzech poprzednich scenach działa jak dotąd.

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo test --locked --all-targets` | rc=0, 819 zaliczonych, 0 błędów, 1 pominięty |
| to samo z `--features gpu` | rc=0, 933 zaliczone, 0 błędów, 2 pominięte (przed: 931) |
| clippy `-D warnings` bez cech i z `gpu` | rc=0, rc=0 |
| `cargo fmt --check`, `git diff --check`, actionlint | czyste |
| `run.sh all` medium | rc=0, 30 scen |
| `run.sh all` high | rc=1: `animals` i `labels_max`, te same co przed zmianą |
| 27 dotychczasowych scen, medium i high | metryki klatki i ROI identyczne z logami rundy Operatora |

- Mutacje: 14 z 15 czerwieni `label_zoom_web`. Obejmują skalę 0,85 i 0,58, rozstaw, pozycje Y i Z, krycia, kolejność, pozycję licznika, pominięcie czaszki, krycie i test głębi sprite'a, mgłę ikon pracownika i kąt belki monety.
- Nie czerwieni testu usunięcie filtra widoczności żetonu w `unit_label_sprites`: stan ukrytego żetonu już wcześniej nie ma tych etykiet, więc filtr jest nadmiarowy.

## UWAGI

1. **Do decyzji orkiestratora: pozycje 6g–6j tabeli.** Stwierdzone przeszukaniem `rust-port/renderer/src/gpu` i `src-tauri/src`: stan istnieje, nikt go nie rysuje. Dopóki ich nie ma, kryterium 1 („każda reguła zgodna albo naprawiona”) nie jest spełnione dla odznak żetonu. Odznaki Koszar i Kuźni oraz ikona właściciela wymagają też obrazów. Proponuję osobny temat.
2. **Podłączenie w `src-tauri`** (osobny temat, razem z uwagą 1 Operatora):
   - `label_batches` w `src-tauri/src/gpu3d/scene.rs` powinno dodać `unit_label_sprites`, `worker_icon_sprites` i `yield_label_sprites`;
   - bufory tekstur (`UnitLabelTextures` i mapa ikon pracownika) trzeba trzymać między klatkami.
3. **Kształt czaszki różni się od weba.** W porcie jest cieńsza. Żaden font ze stosu weba nie ma tu tego znaku i Chrome bierze font systemowy, a port ma na stałe DejaVu Sans Bold (reguła Z-29-2). Cyfry ×N różnią się podobnie. ROI przechodzą; na Windows web użyje jeszcze innego kroju.
4. **Jednostka na heksie miasta.** Web nadaje grupie żetonu kolejność 55 (`units.ts:6001`), co w three.js przenosi cały żeton nad inne etykiety. Port tego nie uwzględnia, także dla istniejących plakietek. To wniosek z czytania kodu, bez sceny; nie zależy od zoomu.
5. Nie kompilowałem `src-tauri`. Zmiany w API renderera są wyłącznie dodane.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator r2; decyzja orkiestratora w sprawie uwagi 1
DEPLOY/PUSH: NIE WYKONANO
