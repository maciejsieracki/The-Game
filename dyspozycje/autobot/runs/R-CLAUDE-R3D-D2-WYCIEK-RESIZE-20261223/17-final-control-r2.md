# FINAL CONTROL r2: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223
GOAL: bezpośredni pomiar dowodzi, że zmiana rozmiaru okna, skali DPI i zoomu nie powoduje wycieku zasobów GPU w oknie mapy ani bitwy; znaleziony wyciek jest naprawiony.

ZMIANY/COMMIT: ea0006de4fc985c587e382dfe2deaf5521fb5b28. merge-base z bazą = a4176dd05f (baza z dispatchu). Zmienione pliki: resize_leak_tests.rs (nowy), mod.rs (deklaracja modułu pod cfg(test)), runtime.rs (+67, tylko pomocnik `test_render_window` pod cfg(test)) oraz katalog runu. Zakres = allowlista. Kod produkcyjny bez zmian.

## Zarzut

1. **ODDAL na stanie ea0006de4f** (zarzut był słuszny, wada jest usunięta; nic więcej nie trzeba naprawiać).
   - Linia 426 ma `"Malenki"`. Taka etykieta jest w webie: 07d2fbd72 gra/src/map/generator.ts:790, rozmiar 76 x 52.
   - Linie 434-439 porównują dokładne wymiary: (168, 120) i (76, 52).
   - Po przywróceniu „Maleńki” test jest czerwony: left (108, 74), right (76, 52), resize_leak_tests.rs:439.
   - Liczniki bitwy na 0983901dca (108x74) i na ea0006de4f (76x52) są identyczne: suma md5 linii `leak: battle` w obu przebiegach to b30f0cdb6a73af479fb220a89fb7425a.
   - Czas od startu procesu do pierwszej linii licznika (start gry i urządzenia GPU): 1,13 / 1,12 / 1,13 s, na starym stanie 2,39 / 2,37 / 2,36 s. Odpowiedź podaje 0,93-0,97 s; mój pomiar obejmuje też start procesu i GPU. Komentarz „1 s” jest zgodny z pomiarem.
   - adaptacja-d2-5.patch nakłada się na scaleniu z wip 139bf4e098 (nowszym niż 42372d0058 z odpowiedzi). Bramki na tym scaleniu są zielone.

## Kryteria końca (K1)

Polecenia: `cargo test --features gpu3d --lib [filtr]` w src-tauri, REQUIRE_GPU=1, llvmpipe. Liczniki obiektów w kolejności [bufory, tekstury, widoki, bind group, pipeline, shadery, samplery].

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Co najmniej 20 zmian rozmiaru na prawdziwej scenie, liczniki po każdej, niedostępne wypisane z powodem | filtr `map_window`: 20 zmian rozmiaru na każdej drodze klatki, sesja po założeniu miasta z wybraną jednostką. Przykład 320x180: [1681, 5, 0, 22, 9, 1, 2], bufory 5 242 680 B, tekstury 9 853 184 B. Liczniki HAL wypisane jako UNAVAILABLE (cecha `counters` wyłączona); zamiast nich raport wgpu-core i alokatora. Droga równoważna: `test_render_window` porównany z `World::render` (runtime.rs:453), te same kroki rysowania | spełnione |
| 2. Rozmiary wracają cyklicznie, cykle 2, 3 i 4 równe | 5 rozmiarów x 4 cykle; asercja równości bez tolerancji zielona, w logu wartości cykli 2-4 identyczne. Odejmowane jest tylko wyrównanie alokatora, ze źródłem w komentarzu (gpu-allocator 0.28.0, free_list_allocator/mod.rs:210-211) | spełnione |
| 3. To samo dla bitwy oraz dla DPI i zoomu | mapa: 5 stanów DPI 1-3 i zoom 0,1-0,95, 4 cykle, obie drogi, równe. Bitwa: 20 zmian rozmiaru, DPI i zoomu, cykle 2-4 równe (28,64 s). Bitwa nad narysowaną mapą, `battle_over_a -- --ignored`, obie drogi: zielona, 165,97 s | spełnione |
| 4. Obie drogi klatki; Presenter z prawdziwą powierzchnią opisany | GpuCopy i Readback z Blitterem, asercje na liczbę kopii i blitów zielone. Prawdziwy swap chain: NIE_ZMIERZONO (niżej) | spełnione |
| 5. Test wykrywa wyciek bufora i osobno tekstury | filtr `one_kept`: bufor: bufory 1687 -> 1692, +1280 B; tekstura: tekstury 10 -> 15, +962 304 B; dodatkowo widok: 6 -> 11. Każdy przypadek zgłoszony jako błąd | spełnione |
| 6. Wyciek naprawiony albo jawnie stwierdzony brak, z liczbami | wycieku nie ma: tabela niżej; `git diff` nie zmienia kodu produkcyjnego | spełnione |
| 7. Test najwyżej ok. 30 s, bramki zielone | mapa 24,68 s (z jednym obcym, krótkim testem w filtrze), bitwa 28,64 s, wykrywanie 17,92 s; bramki niżej | spełnione dla każdego testu osobno |
| Dispatch, izolacja: próbne scalenia i test na scaleniu z D2-5 | `git merge-tree` z claude-d2-gpu-skalowanie-fc, claude-d2-klik-lewy-fc (D2-34), wip 42372d0058 i wip ee5e0c7d05: kod 0, bez konfliktów. Pełny --lib na scaleniu z wip 139bf4e098 (zawiera D2-5) z łatką: zielony | spełnione |

Brak wycieku, liczby dla tego samego stanu:

| Scena, stan | cykl 2 | cykl 3 | cykl 4 |
|---|---|---|---|
| mapa GpuCopy 320x180, bajty tekstur | 9 853 184 | 9 853 184 | 9 853 184 |
| mapa GpuCopy 400x225, bajty tekstur | 11 197 184 | 11 197 184 | 11 197 184 |
| mapa GpuCopy DPI 3, zoom 0,75, bajty tekstur | 8 427 008 | 8 427 008 | 8 427 008 |
| mapa Readback 320x180, bajty tekstur | 9 853 184 | 9 853 184 | 9 853 184 |
| bitwa 400x225, DPI 1,5, bajty tekstur | 768 000 | 768 000 | 768 000 |

Bajty buforów w cyklach 2-4: mapa 5 242 680 (te cztery stany), bitwa 524 520.

Bez pomiaru: Presenter z prawdziwą powierzchnią. W kontenerze nie ma okna, a dispatch zakazuje uruchamiania aplikacji. Nie wiadomo więc nic o zasobach samego swap chaina (surface.configure, obrazy sterownika). Dispatch dopuszcza to jako NIE_ZMIERZONO.

TESTY:
- Gałąź tematu: --lib 148 zielonych, 0 czerwonych, 2 pominięte (#[ignore]), 98,95 s; żadnego SKIPPED; clippy --all-targets -D warnings kod 0; cargo fmt --check kod 0; git diff --check czyste.
- Scalenie z wip 139bf4e098 i łatką: --lib 189 zielonych, 0 czerwonych, 4 pominięte; testy wycieku zielone; clippy kod 0; fmt kod 0.
- Mutacja „Maleńki”: czerwona, cofnięta przez kopię pliku.

BLOKADY: brak.

UWAGI (nie wymagają kolejnej rundy):
1. Integracja musi zawierać adaptacja-d2-5.patch, bo wip ma już D2-5, a test na gałęzi używa starego API okna. W trakcie kontroli wip przesunął się na ee5e0c7d05. Tam sprawdziłem tylko scalenie (bez konfliktów) i to, że łatka się nakłada (`git apply --check`, kod 0). Po integracji trzeba uruchomić --lib i clippy.
2. Limit ok. 30 s jest spełniony dla każdego testu osobno; trzy testy po kolei w jednym wątku trwają 53,60 s.

RUNDY: 2/5
NASTĘPNY KROK: integracja orkiestratora (scalenie z wip, łatka adaptacja-d2-5.patch, ponowne bramki).
DEPLOY/PUSH: NIE WYKONANO
