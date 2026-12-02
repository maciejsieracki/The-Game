# #422 r3 · Powtórzenie testów silnika

Kandydat `b3d66a0a17a58647e28598b0a103e989e1fbdae0`, drzewo engine `f6b160c45314b8e612959ad2deff597e0529570c`. Pełna lista 563 binarek została odczytana z poprzedniego logu Cargo. Kod produkcyjny silnika ma tę samą tożsamość jak w pełnej bramce Operatora r2. Binarka zmienionego zestawu `p6_k5loop_wiring_b-ff902804074de996` obejmowała 17 testów z Obrony.

Ponowne wykonanie gotowych binarek w odpowiadającym drzewie silnika dało 563 zestawy, **4442 zaliczone, 0 błędów, 1 historycznie pominięty**. Proces i wszystkie binarki zakończyły się kodem 0. SHA-256 `422-r3-gate/prebuilt-all-targets.log` to `0edba9aeae6ceb21a1188f20779bfb7b30a537d81fb560ee69036519503abd56`.

Przed ponowieniem z gotowych binarek rekompilacja zatrzymała się w linkerze przy pełnym wolumenie. Usunięto wyłącznie powstały w tej próbie katalog artefaktów w target. Wynik powyżej to wykonanie testów z dostępnych binarek. Natywne okno Tauri pozostaje oddzielną bramką Z1.
