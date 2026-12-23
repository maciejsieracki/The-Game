# Raport zbiorczy parytetu wizualnego renderera z webem — R-CLAUDE-R3D-WEB-COMPARE-RAPORT-20261223

Baza pomiaru: `dd3ee7977600c289f8a3b5f95c753f5dd2148c94` (gałąź rust-port-wip/civ3-claude-20261220 + dispatch). Pin webu: `07d2fbd72`.
Środowisko: Mesa 25.2.8 (llvmpipe/lavapipe, LLVM 20.1.2), Chromium z `/usr/bin/google-chrome`, klatka 640 × 400.
Narzędzie: `rust-port/renderer/tools/web_compare/run.sh`, `WEB_COMPARE_SCENES=all`; referencja medium = SwiftShader (0 próbek), high = llvmpipe MSAA 4× (D1-21, `reference.mjs`).
Progi (`compare.mjs`): MAE ≤ 8, BAD% ≤ 12, SSIM ≥ 0,90 — dla całej klatki (maska chmur) i każdego ROI.

Wyniki przebiegów:
- medium: 27/27 scen PASS (exit 0);
- high: 25 scen zmierzonych, 25 PASS (24 sceny kroku CI high + `fog_edge`, którego CI nie uruchamia w high); `clouds_low` w high kończy run.sh błędem referencji (`WebGL samples = 0, expected 4`) — scena ma stały preset Low bez MSAA, więc w high jest poza zakresem z założenia (CI `rust-renderer.yml:227` też ją pomija); `clouds_medium` w high nie została uruchomiona (run.sh przerwał po `clouds_low`, `set -e`) — N/D z tego samego powodu;
- negatywy (`WEB_COMPARE_DROP_OBJECT=1`, medium, 23 sceny z ROI): 23/23 scen FAIL zgodnie z oczekiwaniem (usunięty obiekt wykryty).

Kolumna „margines” = odległość najgorszej wartości (klatka lub dowolny ROI) od progu; dodatnia = zapas.

## K1. Tabela scen × jakość

| scena | jakość | MAE | BAD% | SSIM | ROI (pass/razem) | najgorszy ROI SSIM (etykieta) | max ROI MAE | max ROI BAD% | margines SSIM | margines MAE | margines BAD% | wynik |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| terrain | medium | 0.28 | 0.18 | 0.9942 | 0/0 | – | 0.00 | 0.00 | +0.0942 | +7.72 | +11.82 | PASS |
| terrain | high | 0.78 | 0.11 | 0.9862 | 0/0 | – | 0.00 | 0.00 | +0.0862 | +7.22 | +11.89 | PASS |
| rivers | medium | 0.20 | 0.08 | 0.9952 | 0/0 | – | 0.00 | 0.00 | +0.0952 | +7.80 | +11.92 | PASS |
| rivers | high | 0.63 | 0.01 | 0.9879 | 0/0 | – | 0.00 | 0.00 | +0.0879 | +7.37 | +11.99 | PASS |
| fog | medium | 0.26 | 0.14 | 0.9954 | 0/0 | – | 0.00 | 0.00 | +0.0954 | +7.74 | +11.86 | PASS |
| fog | high | 0.64 | 0.11 | 0.9898 | 0/0 | – | 0.00 | 0.00 | +0.0898 | +7.36 | +11.89 | PASS |
| cities | medium | 0.17 | 0.17 | 0.9913 | 3/3 | 0.9910 (city@12,5) | 0.81 | 0.27 | +0.0910 | +7.19 | +11.73 | PASS |
| cities | high | 0.65 | 0.03 | 0.9880 | 3/3 | 0.9821 (city@10,8) | 1.80 | 0.20 | +0.0821 | +6.20 | +11.80 | PASS |
| units | medium | 0.14 | 0.15 | 0.9927 | 4/4 | 0.9673 (unit@15,7) | 0.81 | 0.81 | +0.0673 | +7.19 | +11.19 | PASS |
| units | high | 0.63 | 0.02 | 0.9871 | 4/4 | 0.9692 (unit@12,5) | 1.60 | 0.28 | +0.0692 | +6.40 | +11.72 | PASS |
| large | medium | 0.80 | 0.97 | 0.9815 | 0/0 | – | 0.00 | 0.00 | +0.0815 | +7.20 | +11.03 | PASS |
| large | high | 2.24 | 0.62 | 0.9634 | 0/0 | – | 0.00 | 0.00 | +0.0634 | +5.76 | +11.38 | PASS |
| improvements | medium | 0.10 | 0.12 | 0.9937 | 4/4 | 0.9829 (improvement@10,8) | 0.31 | 0.41 | +0.0829 | +7.69 | +11.59 | PASS |
| improvements | high | 0.58 | 0.02 | 0.9878 | 4/4 | 0.9513 (improvement@10,8) | 1.68 | 0.21 | +0.0513 | +6.32 | +11.79 | PASS |
| resources | medium | 0.12 | 0.16 | 0.9913 | 3/3 | 0.9928 (resource@10,8) | 0.11 | 0.13 | +0.0913 | +7.88 | +11.84 | PASS |
| resources | high | 0.57 | 0.02 | 0.9881 | 3/3 | 0.9677 (resource@12,5) | 0.89 | 0.00 | +0.0677 | +7.11 | +11.98 | PASS |
| villages | medium | 0.13 | 0.16 | 0.9912 | 3/3 | 0.9870 (village@12,5) | 0.24 | 0.37 | +0.0870 | +7.76 | +11.63 | PASS |
| villages | high | 0.60 | 0.02 | 0.9877 | 3/3 | 0.9714 (village@13,10) | 1.94 | 0.00 | +0.0714 | +6.06 | +11.98 | PASS |
| coast | medium | 0.11 | 0.13 | 0.9933 | 3/3 | 0.9922 (coast@8,8) | 0.13 | 0.18 | +0.0922 | +7.87 | +11.82 | PASS |
| coast | high | 0.65 | 0.02 | 0.9884 | 3/3 | 0.9803 (coast@15,8) | 1.18 | 0.00 | +0.0803 | +6.82 | +11.98 | PASS |
| clouds | medium | 0.28 | 0.18 | 0.9942 | 87/87 | 0.9786 (cloud@2#0) | 0.66 | 0.14 | +0.0786 | +7.34 | +11.82 | PASS |
| clouds | high | 0.78 | 0.11 | 0.9862 | 87/87 | 0.9800 (cloud@174#0) | 1.19 | 0.03 | +0.0800 | +6.81 | +11.89 | PASS |
| selection | medium | 0.12 | 0.12 | 0.9928 | 3/3 | 0.9908 (route) | 0.43 | 0.22 | +0.0908 | +7.57 | +11.78 | PASS |
| selection | high | 0.62 | 0.03 | 0.9881 | 3/3 | 0.9821 (route) | 1.43 | 0.02 | +0.0821 | +6.57 | +11.97 | PASS |
| borders | medium | 0.11 | 0.10 | 0.9937 | 36/36 | 0.9028 (border0@11,8>11,9) | 0.97 | 0.88 | +0.0028 | +7.03 | +11.12 | PASS |
| borders | high | 0.59 | 0.03 | 0.9880 | 36/36 | 0.9309 (border1@13,5>13,6) | 2.28 | 0.35 | +0.0309 | +5.72 | +11.65 | PASS |
| metals | medium | 0.10 | 0.12 | 0.9937 | 4/4 | 0.9871 (metal@12,5) | 0.11 | 0.13 | +0.0871 | +7.89 | +11.87 | PASS |
| metals | high | 0.58 | 0.02 | 0.9878 | 4/4 | 0.9796 (metal@12,5) | 0.80 | 0.00 | +0.0796 | +7.20 | +11.98 | PASS |
| animals | medium | 0.12 | 0.16 | 0.9913 | 3/3 | 0.9992 (animal@10,8) | 0.17 | 0.00 | +0.0913 | +7.83 | +11.84 | PASS |
| animals | high | 0.57 | 0.02 | 0.9882 | 3/3 | 0.9522 (animal@10,8) | 1.15 | 0.25 | +0.0522 | +6.85 | +11.75 | PASS |
| camps | medium | 0.09 | 0.10 | 0.9934 | 2/2 | 0.9949 (camp@12,5) | 0.15 | 0.17 | +0.0934 | +7.85 | +11.83 | PASS |
| camps | high | 0.59 | 0.02 | 0.9880 | 2/2 | 0.9729 (camp@10,8) | 1.99 | 0.10 | +0.0729 | +6.01 | +11.90 | PASS |
| hills | medium | 0.16 | 0.12 | 0.9929 | 4/4 | 0.9720 (hill@15,8) | 0.52 | 0.45 | +0.0720 | +7.48 | +11.55 | PASS |
| hills | high | 0.69 | 0.02 | 0.9880 | 4/4 | 0.9664 (hill@17,8) | 1.93 | 0.20 | +0.0664 | +6.07 | +11.80 | PASS |
| wonders | medium | 0.11 | 0.15 | 0.9913 | 5/5 | 0.9841 (wonder@10,10) | 0.26 | 0.51 | +0.0841 | +7.74 | +11.49 | PASS |
| wonders | high | 0.53 | 0.02 | 0.9889 | 5/5 | 0.9491 (wonder@10,10) | 3.14 | 0.08 | +0.0491 | +4.86 | +11.92 | PASS |
| wonders_b | medium | 0.12 | 0.16 | 0.9913 | 5/5 | 0.9759 (wonder@10,10) | 0.38 | 0.85 | +0.0759 | +7.62 | +11.15 | PASS |
| wonders_b | high | 0.49 | 0.02 | 0.9896 | 5/5 | 0.9808 (wonder@10,10) | 2.01 | 0.06 | +0.0808 | +5.99 | +11.94 | PASS |
| wonders_c | medium | 0.12 | 0.15 | 0.9910 | 5/5 | 0.9775 (wonder@12,10) | 0.41 | 0.23 | +0.0775 | +7.59 | +11.77 | PASS |
| wonders_c | high | 0.46 | 0.02 | 0.9897 | 5/5 | 0.9572 (wonder@15,7) | 2.57 | 0.00 | +0.0572 | +5.43 | +11.98 | PASS |
| wonders_d | medium | 0.11 | 0.15 | 0.9912 | 5/5 | 0.9684 (wonder@12,5) | 0.20 | 0.22 | +0.0684 | +7.80 | +11.78 | PASS |
| wonders_d | high | 0.47 | 0.02 | 0.9894 | 5/5 | 0.9494 (wonder@10,10) | 1.67 | 0.04 | +0.0494 | +6.33 | +11.96 | PASS |
| units_era | medium | 0.14 | 0.15 | 0.9926 | 4/4 | 0.9637 (unit@15,7) | 0.89 | 0.75 | +0.0637 | +7.11 | +11.25 | PASS |
| units_era | high | 0.63 | 0.03 | 0.9871 | 4/4 | 0.9690 (unit@12,5) | 1.63 | 0.30 | +0.0690 | +6.37 | +11.70 | PASS |
| units_era_b | medium | 0.14 | 0.15 | 0.9927 | 4/4 | 0.9697 (unit@15,7) | 0.82 | 0.77 | +0.0697 | +7.18 | +11.23 | PASS |
| units_era_b | high | 0.63 | 0.03 | 0.9873 | 4/4 | 0.9719 (unit@15,7) | 1.52 | 0.28 | +0.0719 | +6.48 | +11.72 | PASS |
| units_era_c | medium | 0.14 | 0.15 | 0.9928 | 4/4 | 0.9714 (unit@15,7) | 0.80 | 0.75 | +0.0714 | +7.20 | +11.25 | PASS |
| units_era_c | high | 0.63 | 0.02 | 0.9873 | 4/4 | 0.9702 (unit@15,7) | 1.54 | 0.28 | +0.0702 | +6.46 | +11.72 | PASS |
| fog_edge | medium | 0.30 | 0.44 | 0.9917 | 3/3 | 0.9753 (edge_visible_explored) | 0.35 | 0.39 | +0.0753 | +7.65 | +11.56 | PASS |
| fog_edge | high | 0.55 | 0.39 | 0.9886 | 3/3 | 0.9932 (edge_visible_explored) | 0.49 | 0.22 | +0.0886 | +7.45 | +11.61 | PASS |
| clouds_low | medium | 0.21 | 0.20 | 0.9954 | 34/34 | 0.9783 (cloud@2#0) | 0.54 | 0.19 | +0.0783 | +7.46 | +11.80 | PASS |
| clouds_low | high | – | – | – | – | – | – | – | – | – | – | N/D (stały preset sceny, poza zakresem high; CI też pomija) |
| clouds_medium | medium | 0.28 | 0.18 | 0.9942 | 87/87 | 0.9786 (cloud@2#0) | 0.66 | 0.14 | +0.0786 | +7.34 | +11.82 | PASS |
| clouds_medium | high | – | – | – | – | – | – | – | – | – | – | N/D (stały preset sceny, poza zakresem high; CI też pomija) |

Najmniejsze marginesy (do obserwacji):
1. `borders` medium: ROI border0@11,8>11,9 SSIM 0,9028 — zapas **+0,0028** do progu 0,90 (jedyny zapas < 0,03). W high ta sama scena: 0,9309 (border1@13,5>13,6).
2. `wonders` high: ROI wonder@10,10 SSIM 0,9491, max ROI MAE 3,14 (największe MAE ROI w raporcie).
3. `wonders_d` high 0,9494, `improvements` high 0,9513, `animals` high 0,9522 (małe obiekty po MSAA).
4. Cała klatka: najsłabsza `large` high (MAE 2,24, SSIM 0,9634) — wciąż daleko od progów.

## Negatywy (medium, `WEB_COMPARE_DROP_OBJECT=1`)

| scena | ROI pass/razem | ramka | najgorszy ROI SSIM (etykieta) | max ROI MAE |
|---|---|---|---|---|
| cities | 1/3 | PASS | 0.4767 (city@10,8) | 22.59 |
| units | 1/4 | PASS | 0.6785 (unit@10,8) | 4.91 |
| improvements | 1/4 | PASS | 0.7141 (improvement@10,8) | 5.88 |
| resources | 1/3 | PASS | 0.7651 (resource@10,8) | 3.14 |
| villages | 1/3 | PASS | 0.4971 (village@10,8) | 11.23 |
| coast | 1/3 | PASS | 0.8091 (coast@15,8) | 9.28 |
| clouds | 2/87 | PASS | 0.7489 (cloud@0#0) | 10.96 |
| selection | 1/3 | PASS | 0.6496 (selection) | 9.00 |
| borders | 24/36 | PASS | 0.2345 (border1@13,4>14,4) | 35.69 |
| metals | 1/4 | PASS | 0.8234 (metal@10,8) | 2.38 |
| animals | 1/3 | PASS | 0.3812 (animal@10,8) | 2.18 |
| camps | 1/2 | PASS | 0.4452 (camp@10,8) | 10.05 |
| hills | 1/4 | PASS | 0.7316 (hill@15,8) | 4.89 |
| wonders | 1/5 | PASS | 0.5849 (wonder@10,8) | 17.32 |
| wonders_b | 1/5 | PASS | 0.4178 (wonder@10,8) | 18.70 |
| wonders_c | 1/5 | PASS | 0.6348 (wonder@10,8) | 13.03 |
| wonders_d | 1/5 | PASS | 0.6444 (wonder@10,8) | 11.62 |
| units_era | 1/4 | PASS | 0.6785 (unit@10,8) | 4.91 |
| units_era_b | 1/4 | PASS | 0.6761 (unit@10,8) | 4.97 |
| units_era_c | 1/4 | PASS | 0.6681 (unit@10,8) | 5.26 |
| fog_edge | 2/3 | FAIL | 0.7749 (edge_explored_unknown) | 44.09 |
| clouds_low | 2/34 | PASS | 0.7494 (cloud@0#0) | 11.00 |
| clouds_medium | 2/87 | PASS | 0.7489 (cloud@0#0) | 10.96 |

Każda scena z ROI wykrywa brak obiektu (ROI FAIL ≥ 1). Uwaga: przy usunięciu jednego obiektu ramka całościowa pozostaje PASS we wszystkich scenach poza `fog_edge` — bez ROI pojedynczy brakujący obiekt nie byłby wykryty; sceny bez ROI (`terrain`, `rivers`, `fog`, `large`) nie mają negatywu obiektowego.

## K2. Luki: elementy webu bez sceny web_compare (pin 07d2fbd72)

Metoda: przegląd `gra/src/render/**` (git show przy pinie) vs lista scen `tests/gpu_web_compare.rs` (`const SCENES`) i moduły `rust-port/renderer/src/**`. Wszystkie poniższe elementy mają już odpowiednik w kodzie Rust (kolumna „Rust”), ale **żadna scena web_compare ich nie rysuje**, więc parytet wizualny jest NIE_ZMIERZONY. Elementów bez implementacji w porcie w tym przeglądzie nie znaleziono.

| # | priorytet | element webu (plik:linia przy pinie) | Rust | proponowana scena |
|---|---|---|---|---|
| 1 | P1 | znacznik oblężenia `SiegeMarkerRenderer` — `gra/src/render/siegeMarker.ts:71`; obóz oblężniczy `buildSiegeCampGroup` — `siegeCampModels.ts:124` | `src/models/misc/siege.rs` | `siege`: miasto oblegane + obóz, ROI na marker i obóz |
| 2 | P1 | strefy kultury/religii `CULTURE_RANGE_STYLE` / `RELIGION_RANGE_STYLE` — `rangeOverlay.ts:439`, `:447` | `src/overlays.rs`, granice (`borders` tylko granice terytorium `rangeOverlay.ts:810-857`) | `culture_range` / `religion_range`: ROI per pas heksa |
| 3 | P1 | okolica miasta (zasięg, centrum, pola obrabiane) `buildCityOkolicaOverlayGroup` — `cityOkolicaOverlay.ts:252` (style `:19`, `:29`, `:38`) | `src/cities/overlay/okolica.rs` | `city_okolica`: miasto z 3 polami obrabianymi |
| 4 | P1 | pola robotnika `buildWorkerFieldOverlayGroup` — `workerFieldOverlay.ts:130` (kolory `:22`) | `src/cities/overlay/okolica.rs` (worker_field) | `worker_fields`: 2 właścicieli |
| 5 | P2 | szlaki handlowe `buildTradeRoutesOverlayGroup` — `tradeRoutesOverlay.ts:77` | `src/models/misc/trade.rs` | `trade_routes`: 2 miasta + szlak, ROI na wstęgę |
| 6 | P2 | odznaki weterana / gwiazda dowódcy — `unitVeteranBadges.ts:139`, `:213`; odznaki ścieżki ulepszeń — `unitUpgradeBadges.ts:115` (scena `units` ma `veteran_stars: 0`) | `src/units/overlay/veteran_badges.rs` | `units_badges`: jednostki z 1–3 gwiazdkami i odznaką ścieżki |
| 7 | P2 | pierścień generała `GENERAL_RING_*` — `generalHexRing.ts:19-28` | `src/map_units/general_ring.rs` | `general`: generał + sąsiednie jednostki |
| 8 | P2 | podświetlenie budowy ulepszenia / heksy do kopalni — `buildHighlight.ts:7`, `rangeOverlay.ts:475-477` (`MINE_ELIGIBLE_TINT_*`) | `src/overlays.rs` (build_highlight) | `build_highlight` |
| 9 | P2 | galera (jednostka morska) `buildGalera` — `galera-model.ts:63` | `src/models/unit_core/galera.rs` | `naval`: galera na wodzie przy brzegu |
| 10 | P3 | trzoda świń `buildTrzoda` — `swinia-trzoda.ts:171` (scena `animals` ma tylko bydło/owce/lamę) | `src/models/improvements/zwierzeta.rs` | dopisać świnie do `animals` (`animals_b`) |
| 11 | P3 | oaza `buildOaza` — `oaza-pustynia.ts:201` i dekor pustyni (`:241-247`) | `src/decor/placement/desert.rs` | `desert`: heksy pustyni z oazą |
| 12 | P3 | emblemat właściciela jednostki (obrazek SVG) — `unitOwnerEmblem.ts:145` | `src/units/overlay/emblem.rs` | sprawdzić, czy `units` go rysuje; jeśli nie — `units_emblem` |
| 13 | P3 | drogi jako gwiazda 6 ramion `buildDrogaGwiazda` — `droga-6-ramion.ts:153` (`improvements` ma pojedynczą drogę; brak sieci/łączeń) | `src/improvements` | `roads`: sieć dróg z rozgałęzieniami |
| 14 | P3 | wcześniej zgłoszone w planie D1: mgła odkryta (dim) na wielu krawędziach, granice ≥ 3 państw, jednostki w ruchu (D1-5 SCENY-4), miasto na wzgórzu (D1-4) | różne | wg D1-4 / D1-5 |

Priorytety: P1 = widoczne stale podczas gry / duże pola nakładek; P2 = widoczne często, mały obiekt; P3 = rzadkie lub dekoracyjne.

## Ograniczenia pomiaru

- Rust rysuje na lavapipe, web na llvmpipe/SwiftShader — błąd wspólny dla Mesa jest niewidoczny; zgodność nie dowodzi zgodności na fizycznym GPU (README narzędzia, „What this does not prove”).
- Inwentarz luk zrobiony przez nazwy plików, eksporty i grep; brak sceny ≠ brak rozbieżności i odwrotnie — kolumna „Rust” wskazuje plik, nie jakość odwzorowania.
- Dane surowe (PNG, metrics.json) pozostały poza repo w katalogu roboczym Operatora; do raportu wpisano tylko wartości.
