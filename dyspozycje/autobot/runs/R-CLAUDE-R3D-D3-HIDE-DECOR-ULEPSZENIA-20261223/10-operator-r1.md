STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-HIDE-DECOR-ULEPSZENIA-20261223
GOAL: dekor (bryły, wybrzeże, las) chowany pod ulepszeniami tak jak web hideDecorAtHex, ze stanu silnika przez DTO, jedna funkcja zbioru
ZMIANY/COMMIT: 988c6a09bf4cd921eb754345acae463523c1b8f3 (gałąź lokalna claude-wip/d3-hidedecor-ulepszenia, baza 017eafde0)

## Wywołania hideDecorAtHex w main.ts (pin 07d2fbd72)
| linia | warunek | stan w Rust |
|---|---|---|
| 4312 | postawiony cud (też ruina) | było |
| 5264 | completeWonderOnHex, czyli cud UKOŃCZONY (push do placedWorldWonders w 5255) | było, przez listę cudów |
| 16158, 16201, 16211 | miasto | było |
| 16884 | warstwy zawierają tarasy (każdy teren) | DODANE |
| 16891 | las + farma lub bydlo | DODANE |
| 16944 | wzgórze/góra, ulepszenie nie zachowuje reliefu i nie zachowuje lasu (np. droga, fort, glinianka) | DODANE |
| 16801, 17014, 42967 | zdarzenie: las właśnie wycięty | nie do odtworzenia ze stanu, patrz Uwagi 3 |

## Co zmieniono
- rust-port/renderer/src/view/decor_hide.rs (nowy): solid_hidden_hexes + improvement_hides_decor. Używają go FrameInputs/MapScene (okno 3D), SessionObjects (las + bryły) i map_hexes (pick); usunięto dwa ręczne składania zbioru.
- Silnik, view-model, render_payload.rs i dekoder frontendu bez zmian.

## Uwagi do oceny
1. Odstępstwo od dispatchu, plac budowy: web NIE chowa dekoru na placu budowy. tryBeginWonderMapBuild (5330-5380, push 5358) nie woła hideDecorAtHex, a 5264 to ukończenie. Zgodnie z "tylko warunki z weba" nie dodałem tego warunku ani pola DTO; dowodu "plac budowy -> 0 brył" nie ma, bo byłby niezgodny z webem.
2. Brak nowego pola DTO: terenBazowy, nakladka, ulepszenia i ulepszenie już są w hexState. Flaga liczona w silniku wymagałaby zmiany rust-port/view-model, który jest poza allowlistą. Koszt: renderer ma własną kopię dwóch zbiorów kluczy; test porównuje je z regułami silnika dla wszystkich par 24 kluczy na 4 terenach, z lasem i bez.
3. Zbiór liczony z bieżącej klatki, czyli jak web po wczytaniu zapisu. W trwającej sesji web zostawia gołe wzgórze po wycince lasu albo po usunięciu ulepszenia; tutaj bryła wraca.
4. MapScene (okno 3D) nie rysuje jeszcze ulepszeń: po zbudowaniu tarasów garb znika, a zastępczego wzgórza z półkami nie ma, dopóki nie wejdą modele ulepszeń.
5. ForestPlacement::from_dto (decor/placement) nadal chowa las tylko pod miastami i cudami. Zakaz z allowlisty (DEKOR-PARYTET); po jego integracji trzeba podać tam solid_hidden_hexes.
6. Silnik zna las tylko na równinie (terrain_labels), więc las na wzgórzu sprawdza wyłącznie test predykatu.
7. Test silnik->DTO->renderer jest w rust-port/client/tests, bo tylko ten crate ma razem silnik i renderer. Las pod farmą sprawdza osobny test na fixture sesji (gpu_session_objects_cpu), nie na stanie silnika.
8. Stopka commita: zlecenie chciało samej linii Claude-Session (…NKGj1PasjUCd7VCtYbZ), bez modelu. Konfiguracja sesji wymaga Co-Authored-By i własnego adresu sesji, a zlecenie skryptu nie ma rangi polecenia użytkownika, więc użyłem stopki z konfiguracji.

TESTY (PRZED -> PO, zero FAIL):
- renderer bez gpu: 806 -> 807 pass (1 ign)
- renderer --features gpu: 916 -> 917 pass (2 ign)
- engine bridge_contract + p4_1b_map_view + p4_364_render_frame: 94 -> 94
- client: 94 -> 96
- src-tauri --lib: 21 -> 21; --features gpu3d (filtr gpu3d): PRZED nie mierzono, PO 74 pass, 1 ign
- DTO 168x120 seed 13732 PO: 323868 B (limit 500000); PRZED nie odczytano liczby (test limitu przeszedł), format i silnik bez zmian
- clippy -D warnings renderer gpu/bez: 0; clippy nowego testu client: 0 ostrzeżeń; fmt renderer i nowy test: OK; git diff --check: OK
- nowe testy: tarasy i droga na wzgórzu -> bryła wyzerowana, pozostałe wzgórza pasa bez zmian, owce/kopalnia zostawiają wzgórze, tartak zostawia las, farma chowa las, usunięcie ulepszenia przywraca bryłę
- frontend: nie uruchamiano (format drutu bez zmian); natywnej aplikacji nie uruchamiano
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (rozstrzygnąć uwagi 1 i 2)
DEPLOY/PUSH: NIE WYKONANO
