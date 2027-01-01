# Tabela: podpowiedź gwiazdek weterana (web pin 07d2fbd72 -> port)

Stan po rundzie 6 (po Obronie). "Przed" = baza tematu (95b4b156), "po" = gałąź claude-wip/d2-weteran.

| Element | Web plik:linia | Port przed | Port po | Status |
|---|---|---|---|---|
| Kiedy: mousemove, tylko mapa świata i nie przed bitwą | gra/src/main.ts:32242-32260 | brak | `runtime.rs` `World::hover_veteran` (bitwa, wybór "miasto czy jednostka", panel miasta = brak) | ZROBIONE |
| Dla kogo: gwiazdki własnych i obcych jednostek, pierwsze trafienie w znaczek | gra/src/render/units.ts:5952-5980 | brak | `plate_pick::veteran_stars_unit_at` na znaczkach widocznych tokenów (`World::hover_signs`) | ZROBIONE |
| Jednostka we mgle (brak tokenu) | units.ts:5968 (`visible`) | brak | brak batcha, brak podpowiedzi (test) | ZROBIONE |
| Gwiazdki ukryte przez LOD (`visible=false`) pozostają celem: raycaster ich nie pomija | gra/src/render/smallPartLod.ts:11 (nagłówek), units.ts:5952-5980; three 0.169.0 `Raycaster.js` `intersect` nie czyta `visible` | brak | `veteran_tip_at` bierze znaczki widocznych tokenów bez odcięcia LOD (`SignList`, cutoff `None`); rysowana lista nadal je odcina (test). Dopisek rundy 3 ("nic przy odciętych przez LOD") był sprzeczny z webem; zastosowano web wg stałej dyspozycji | ZROBIONE |
| Treść: poziom i premia | gra/src/game/veteran.ts:189-205 | brak | `hint.rs` `VeteranTip` + `ui-cards2.ftl` `veteran-stars-tooltip` (porównanie z funkcją z pinu w teście node) | ZROBIONE |
| Wygląd: z-index 325, max-width 280 px, tło, czcionka, `textContent`, bez myszy | gra/src/main.ts:2141-2156 | brak | `battlePanels/veteranTip.ts` (atrybut style równy webowemu w teście) | ZROBIONE |
| Położenie: kursor +14/+14 px | gra/src/main.ts:2161-2163 | brak | `veteranTip.ts` | ZROBIONE |
| Ukrycie przy zejściu z gwiazdek i przy mouseleave | gra/src/main.ts:32248-32258, :32345 | brak | `hover_veteran` (`MouseMove`, `CursorLeft`) | ZROBIONE |
| Bitwa przykrywa podpowiedź | nakładka bitwy nad mapą | brak | `Overlay::panels` czyści, `hover_veteran` blokuje, `tick_frame` zapomina; panel miasta tak samo (test pętli okna) | ZROBIONE |
| Natywne okno, X11/Windows, prawdziwy webview | - | - | - | NIE_ZMIERZONO |

Uwaga: poziom liczony z liczby gwiazdek (`min(3, wins)`), co daje te same poziomy co `veteranLevel` z liczby wygranych (1-2 = Doświadczony, 3 = Weteran). Rekrut (0 wygranych) nie ma tekstu, jak w webie (`veteran.ts:195`).
