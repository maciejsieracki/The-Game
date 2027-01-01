# Znaki żetonu: web (pin 07d2fbd72) a okno map3d

Ścieżki web względem `gra/src/`. „Przed” = baza `c2de6edf82`, „po” = ta runda. Wartości przed i po z listy rysowanej przez okno i ze zrzutów offscreen (`zrzuty/`, obrazy obok siebie: web, okno przed, okno po).

| Znak | Web plik:linia | Port przed | Port po | Wynik |
| --- | --- | --- | --- | --- |
| Gwiazdki weterana: 1-3, bryła 5-ramienna z ciemną obwódką (x1,30), złoto `0xffd24a` / obwódka `0x241703`, promień 0,072, rozstaw 0,158, y = 1,27, pochylenie 52° | `render/unitVeteranBadges.ts:139-141`, `:227-268`; stałe `render/unitUpgradeBadges.ts:156-180`; wołane `render/units.ts:6221`, `:6224` | brak (0 partii) | 2 partie na gwiazdkę (gwiazda + obwódka) | ZROBIONE |
| Gwiazda dowódcy: x1,6, nad rządkiem (y = 1,27 + 0,25) | `render/unitVeteranBadges.ts:275-301`; wołane `render/units.ts:6209-6210` | brak | 2 partie | ZROBIONE |
| Odznaka Koszar (lewa, poziom 1-3, `renderOrder` 13, bez testu głębi) | `render/unitUpgradeBadges.ts:194`, `:369`, `:379-429`; wołane `render/units.ts:6215-6217`, `:6223` | brak | 1 partia | ZROBIONE |
| Odznaka Kuźni (prawa, jak wyżej) | jak wyżej | brak | 1 partia | ZROBIONE |
| Medalion właściciela na tabliczce (bok 0,80, `renderOrder` 14) | `render/unitStatPlate.ts:154`, `:286`, `:803-810`; wołane `render/units.ts:6226-6237` | brak (tabliczka bez medalionu) | 1 partia | ZROBIONE |
| Obwódka 7 heksów generała (`renderOrder` 13, kolor właściciela, y = najwyższy teren 7 heksów) | `render/units.ts:6915-6932`; `render/generalHexRing.ts:152` | brak | 1 partia na widocznego generała | ZROBIONE |
| Poszerzenie obwódki przy oddaleniu (min. 4 px) | `render/units.ts:5787-5791`; `render/generalHexRing.ts:24-26`, `:204`; pętla `main.ts:44293` | brak | `apply_general_ring_lod` w każdej klatce (`set_zoom_lod`) | ZROBIONE |
| LOD gwiazdek i gwiazdy dowódcy (poniżej 3 px ukryte; odznaki i medalion zostają) | `render/smallPartLod.ts:80-113`; `render/units.ts:5778-5779`; pętla `main.ts:44291` | brak | `small_part_cutoff` kamery; odcięcie w każdej klatce | ZROBIONE |
| Widoczność: tak samo dla własnych i obcych; ukryty żeton (mgła, nie-reprezentant stosu) nie ma żadnego znaku, obwódka gaśnie z żetonem | `render/units.ts:6260-6262`, `:6277` | brak | jak web (test `window_list_draws_every_token_sign_and_none_of_a_hidden_unit`) | ZROBIONE |
| Znaki idą za jednostką w marszu i znikają z nią; obwódka przesuwa się w x/z | `render/units.ts:6498-6509` (dzieci żetonu + pozycja obwódki) | brak | ogon listy odświeżany w `tick_move` | ZROBIONE |
| Przyciemnienie żetonu w oknie odroczenia: znaków nie dotyczy (tylko materiały modelu) | `render/units.ts:6060-6085` | n/d | jak web | ZROBIONE |
| Paski ruchu i HP, ramka i cyfry mocy | `render/unitStatPlate.ts` | rysowane | rysowane (bez zmian) | ZROBIONE (wcześniej) |

## Poza zakresem tego tematu (nie z `token_signs`)

| Znak | Web plik:linia | Okno | Wynik |
| --- | --- | --- | --- |
| Znaczek stosu ×N | `render/units.ts:6283-6304`, `:6490` | nierysowany (funkcja `unit_label_sprites` rendererera niewołana przez okno) | BRAK (rejestr: poz. 79, blok D1-27) |
| Czaszka głodu wojska i moneta deficytu złota | `render/units.ts:6323-6336`, `:6407`, `:6465` | jak wyżej | BRAK |
| LOD drobnych części modeli jednostek i miast | `render/smallPartLod.ts` | okno rysuje pełne modele z daleka | RÓŻNICA (D1-27) |

## Zrzuty: różnice zmierzone (udział pikseli ROI różniących się o ponad 16 od web)

ROI z `scene.json` porównania web; „renderer” to klatka testu rendererera `gpu_web_compare` (poziom odniesienia). Okno i renderer przy tej samej kamerze (`WebInitialCamera`), mapie i jednostkach.

| Scena | ROI | okno przed | okno po | renderer |
| --- | --- | --- | --- | --- |
| token_signs (z bliska) | odznaki Koszar (4) | 54,7% | 0,1% | 0,1% |
| token_signs | odznaki Kuźni (4) | 41,3% | 0,2% | 0,2% |
| token_signs | gwiazdki (4) | 24,2% | 0,5% | 0,5% |
| token_signs | gwiazda dowódcy (1) | 35,1% | 0,6% | 0,6% |
| token_signs | medaliony (6) | 57,4% | 0,8% | 0,8% |
| token_signs | krawędzie obwódki (8) | 47,4% | 0,6% | 0,6% |
| general_ring | dowódca / medalion / obwódka (36) | 19,8 / 43,5 / 21,8% | 0,5 / 1,0 / 0,4% | 0,5 / 0,9 / 0,4% |
| general_ring_far (z daleka) | dowódca / medalion / obwódka (36) | 15,0 / 34,1 / 25,5% | 3,7 / 2,6 / 0,5% | 3,7 / 1,8 / 0,5% |

Różnica spoza znaków, identyczna przed i po (więc nie z tej zmiany): głęboka woda w oknie ma jaśniejszy kolor niż w web (`general_ring*`, ok. 9-20% klatki; `token_signs` ok. 1%). Przyczyny nie badałem (teren to dział D1); klatka rendererera z tą samą mapą zgadza się z web. Po odjęciu tej wody okno różni się od web o 0,39-0,63% klatki.
