# FINAL CONTROL, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-WZGORZE-TABLICZKA-20261224
GOAL: Wzgórza z tarasami oraz tabliczki jednostek wyglądają w porcie tak jak w webie, a sceny web_compare podają obu stronom ten sam stan mapy.
ZMIANY/COMMIT: oceniony stan 72f3e9e305ed2e59aae3c77728ca2d42bf34a8ae (9bf0d472d i 72f3e9e30 na dispatchu a0ee4fa90). Final Control nie zmienił kodu i nie commitował.

## Zakres

- merge-base z bazą e1329013798c85df64eb68a497e4b64b97022da2 = ta baza; względem a0ee4fa90 zmieniono 9 plików, wszystkie z allowlisty: rust-renderer.yml, src/gpu/plates.rs, src/units/overlay/mod.rs, tests/gpu_sprites.rs, tests/gpu_web_compare.rs, tests/gpu_web_compare/models.rs, tools/web_compare/{README.md,entry.ts,run.sh}.
- gra/, src-tauri, engine, view-model, client: 0 zmienionych plików. compare.mjs (progi): 0 zmian.
- Commit obrony 72f3e9e30 zmienia tylko komentarz (1 plik, +3/-2).

## Orzeczenia do zarzutów

1. NAPRAW, wykonane. src/units/overlay/mod.rs:208-210 brzmi: „black diffuse, the whole colour through `emissive` (and `emissiveMap`), plus the specular light of the scene, see `gpu/plates.rs`”. Zgodne z kodem (plates.rs:155-157) i z webem (unitStatPlate.ts:379-393). Nic więcej do zrobienia.
2. ODDAL w tym temacie. Zarzut jest trafny: src/gpu.rs:30 nadal ma „as tilted unlit meshes like the web”. Plik jest poza allowlistą, to sam komentarz bez wpływu na działanie, a zarzut sam wskazuje poprawkę przy innym temacie. Do przeniesienia przez orkiestratora: usunąć słowo „unlit” w linii 30.

## K1: kryteria końca zmierzone na 72f3e9e30

Dispatch nie ma dopisków rund; kryteriów jest sześć.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1a. Przyczyna poz. 37 i 46 plik:linia | `git show` pinu: scene.ts:2469-2470 pomija garb, gdy `improvementKeysForHex(hex)` ma `tarasy`; main.ts:16883-16886 chowa go po budowie; main.ts:17085-17090 rysuje tarasy z własnym garbem. Port robi to samo (terrain/mod.rs `Wzgorza if !h.terraces`, view/decor_hide.rs). `git grep terasy` w gra/src pinu: 0 trafień, czyli pole z map.json było webowi nieznane. Błąd był w wejściu testu, wspólny dla obu pozycji | spełnione |
| 1b. Tarasy docierają do weba, trójkąty równe | Stara map.json (z a0ee4fa90) podana nowej stronie: terrain 22 822 wobec 22 498, general_ring_far 22 822 wobec 22 498, large 1 056 826 wobec 999 342 (błąd sceny). Nowe wejście: 22 498 = 22 498, 22 498 = 22 498, 999 342 = 999 342; równość we wszystkich 56 scenach, `checkTerrain` pilnuje jej w każdej | spełnione |
| 2a. ROI wzgórza z tarasami i bez nich | `run.sh`, scena `terraces` (na końcu list): 5 z 5 ROI PASS w medium (SSIM 0.9941-0.9960) i w high (0.9797-0.9889). Obejrzane klatki web i Rust zgodne | spełnione |
| 2b. Negatywy z FAIL z ROI | Garb pod tarasami 15,9 i 16,8: FAIL (SSIM 0.67-0.70) w obu jakościach. Brak tarasów 15,9, 17,9, 16,8: FAIL (0.48-0.52). Brak gołego wzgórza 16,9 i 15,8: FAIL. Wyjątek: garb pod 17,9 przechodzi, bo większy garb W0 zasłania go całkowicie także w webie; ten przypadek łapie licznik trójkątów, a README go opisuje | spełnione |
| 3a. Materiał i światło jak w webie, barwy | Każda część tabliczki ma `Shading::EmissiveMap` (czarny dielektryk F0 0.04, roughness 1). Mediany w high, web / PRZED (klatka bez światła) / PO: tło ramki mocy 18,26,15 / 6,15,4 / 18,26,15; pusty pasek 18,23,20 / 7,12,10 / 18,23,20; cała plate@13,11 22,28,23 / 11,17,16 / 22,28,23. Największa różnica mediany w ROI po zmianie: 1 poziom | spełnione |
| 3b. ROI obejmuje tło ramki, test liczbowy czerwienieje | ROI `power@` (ramka i tło bez cyfry) MAE 0.01-0.29. `WEB_COMPARE_UNLIT_PLATES=1`: FAIL na 3 ROI w medium i 4 w high. Mutacja plates.rs na `Unlit` (przez kopię pliku): `every_part_carries_the_light_of_the_scene` i `hp_bar_colour_and_length_on_gpu` czerwone | spełnione |
| 4. Klatki zmienione PRZED i PO, reszta bajtowo | Pełne przebiegi medium i high na a0ee4fa90 i na 72f3e9e30, porównanie MD5 web.png i rust.png: 25 z 54 scen zmienionych, 29 identycznych w każdej jakości. Tabela niżej. Pogorszenia mają przyczynę. Progi bez zmian | spełnione |
| 5. Okno, bitwa, koszt | src-tauri `--features gpu3d --lib`: 261 zdanych, 0 niezdanych, 7 pominiętych. Testy bitwy w komplecie gpu zielone. Koszt, 60 tabliczek (420 partii), lavapipe, 25 powtórzeń na przemian: Unlit min 2875 / mediana 3283 ms, EmissiveMap 2905 / 3209 ms (różnica 1% na minimum, mediana niższa, w granicach szumu) | spełnione |
| 6. README, yml, liczby scen | `--list-scenes` = 56 = lista high w yml (diff pusty); komentarze yml i README mówią 56. Wszystkie 68 wierszy głównych tabel README odtworzone co do ostatniej cyfry (w borders_multi pionowa kreska w etykiecie ROI jest w tabeli zapisana jako `>`) | spełnione |

Kryteria niezmierzone: brak. Zastrzeżenie do 5: koszt zmierzono na rasteryzatorze programowym, nie na fizycznym GPU; okna natywnego nie uruchamiano (zakaz w dispatchu).

### Zmienione klatki (MAE / SSIM z maską)

| Scena | Strona | medium PRZED | medium PO | high PRZED | high PO |
|---|---|---|---|---|---|
| terrain, clouds | web | 0.2809 / 0.99422 | 0.2095 / 0.99547 | 0.7799 / 0.98625 | 0.7116 / 0.98756 |
| clouds_medium | web | 0.2809 / 0.99422 | 0.2095 / 0.99547 | 0.1370 / 0.99801 | 0.0650 / 0.99927 |
| clouds_low | web | 0.2056 / 0.99538 | 0.1341 / 0.99662 | 0.1234 / 0.99780 | 0.0515 / 0.99906 |
| fog | web | 0.2561 / 0.99539 | 0.1844 / 0.99664 | 0.6380 / 0.98979 | 0.5694 / 0.99110 |
| fog_edge | web | 0.2995 / 0.99170 | 0.0687 / 0.99609 | 0.5402 / 0.98863 | 0.3127 / 0.99287 |
| city_okolica | web | 0.2905 / 0.98985 | 0.2067 / 0.99145 | 0.7477 / 0.98472 | 0.6643 / 0.98622 |
| large | web | 0.7959 / 0.98151 | 0.4204 / 0.99143 | 2.2445 / 0.96336 | 1.9270 / 0.97396 |
| trade_routes | web | 0.2306 / 0.99064 | 0.1159 / 0.99283 | 0.6435 / 0.98795 | 0.5276 / 0.99000 |
| worker_fields | web | 0.1448 / 0.99083 | 0.1272 / 0.99128 | 0.5601 / 0.98756 | 0.5420 / 0.98800 |
| general_ring_far | obie | 0.2002 / 0.99257 | 0.1509 / 0.99345 | 0.7184 / 0.98706 | 0.6690 / 0.98791 |
| herd_oasis | obie | 0.1245 / 0.98965 | 0.1245 / 0.98965 | 0.4385 / 0.98489 | 0.4392 / 0.98488 |
| general_ring | Rust | 0.2021 / 0.99180 | 0.1928 / 0.99192 | 0.7307 / 0.98651 | 0.7213 / 0.98665 |
| galley | Rust | 0.1440 / 0.99348 | 0.1310 / 0.99347 | 0.4475 / 0.99257 | 0.4284 / 0.99268 |
| labels_max | Rust | 0.0095 / 0.99970 | 0.0095 / 0.99970 | 0.0176 / 0.99975 | 0.0176 / 0.99975 |
| labels_min_icons | Rust | 1.3233 / 0.97934 | 1.1348 / 0.97959 | 1.3885 / 0.97962 | 1.1753 / 0.97985 |
| labels_min_unit | Rust | 0.3114 / 0.99450 | 0.0806 / 0.99474 | 0.4036 / 0.99622 | 0.1415 / 0.99644 |
| siege | Rust | 0.2873 / 0.98852 | 0.2735 / 0.98854 | 0.5013 / 0.99057 | 0.4873 / 0.99058 |
| token_signs | Rust | 0.3899 / 0.99235 | 0.3139 / 0.99252 | 0.7761 / 0.98848 | 0.7024 / 0.98860 |
| unit_march | Rust | 0.1506 / 0.99046 | 0.1411 / 0.99058 | 0.6779 / 0.98699 | 0.6687 / 0.98712 |
| unit_moved | Rust | 0.2560 / 0.99289 | 0.2475 / 0.99298 | 0.5810 / 0.98856 | 0.5732 / 0.98865 |
| units | Rust | 0.1379 / 0.99267 | 0.1324 / 0.99271 | 0.6294 / 0.98711 | 0.6235 / 0.98717 |
| units_era | Rust | 0.1382 / 0.99259 | 0.1326 / 0.99263 | 0.6277 / 0.98715 | 0.6218 / 0.98720 |
| units_era_b | Rust | 0.1376 / 0.99267 | 0.1324 / 0.99270 | 0.6226 / 0.98730 | 0.6178 / 0.98736 |
| units_era_c | Rust | 0.1366 / 0.99284 | 0.1310 / 0.99288 | 0.6240 / 0.98736 | 0.6182 / 0.98742 |
| terraces (nowa) | obie | brak | 0.0546 / 0.99700 | brak | 0.3965 / 0.99165 |
| unit_plates (nowa) | obie | brak | 0.2758 / 0.98938 | brak | 0.5167 / 0.98995 |

Pogorszenia całej klatki: herd_oasis w high (MAE +0.0007; tarasy przy górnej krawędzi są teraz rysowane po obu stronach, według README), galley w medium (SSIM -0.00001 przy niższym MAE) i labels_max w medium (poniżej 0.0001, tabliczki mają tam kilka pikseli szerokości).

ROI, które straciły (zmiana MAE; zmiana SSIM), wszystkie nadal PASS:

- medium: galley unit@8,14 (-0.046; -0.0002), unit@10,14 (-0.053; -0.00003), hull@8,14 (-0.192; -0.0011), hull@10,14 (-0.128; -0.0005); general_ring_far commander:311 (-0.358; -0.0001), commander:314 (-0.383; -0.0009); labels_max plate:104 (+0.025; -0.0006); labels_min_icons stack:101 (-0.0001; -0.00001); token_signs general:305#15 (-0.043; -0.00002).
- high: general_ring_far commander:311 (-0.346; -0.00006), commander:314 (-0.355; -0.0002), general:311#13 i #14 (ok. -0.07; -0.00005); labels_max plate:104 (+0.005; -0.0017); units unit@15,7 (-0.078; -0.0003).

Jedyny ROI z wyższym MAE to plate:104 w labels_max. README podaje tę stratę.

## TESTY

- fmt --check, clippy -D warnings bez cech i z gpu: rc 0.
- cargo test bez cech: 847 zdanych, 0 niezdanych, 2 pominięte. Z gpu (--test-threads=1): 989 / 0 / 3, bez komunikatów SKIPPED o braku adaptera.
- run.sh all medium i all high: rc 0, po 56 z 56 scen PASS, webOnly 0 we wszystkich scenach obu jakości.
- 18 negatywów: 16 z rc 1, 2 z rc 0 (garb pod 17,9 w obu jakościach, przypadek opisany w kryterium 2b).
- check-reference.sh: rc 0. cargo +1.88 check: rc 0.
- rust-port/client cargo test: rc 0. src-tauri gpu3d: clippy --all-targets rc 0, test --lib 261 / 0 / 7.
- bramki-przed-push.mjs: rc 0, szybkie bramki zielone, w tym actionlint; długie oznaczone przez skrypt jako nieuruchomione. bridge-contract-cjs i clippy klienta nie były uruchamiane w tej kontroli (nie ma ich w bramkach dispatchu). git diff --check: rc 0.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora. Uwaga bez wpływu na integrację: „unlit” w rust-port/renderer/src/gpu.rs:30 do usunięcia w temacie, którego allowlista obejmuje ten plik.
DEPLOY/PUSH: NIE WYKONANO
