# Final Control, runda 2: R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224
GOAL: zmierzone porównanie b) osobnego przezroczystego okna HTML nad oknem 3D i c) paneli rysowanych przez wgpu oraz jedna rekomendacja.

Stan oceniany: `d8fe5814e67da88d311d2013e5ef7429fb67fdff`, świeży worktree. Wszystkie 10 kryteriów spełnione. Uwagi nie wymagają poprawki przed integracją.

## Orzeczenie per zarzut

1. **NAPRAW: wykonane w `aa861a2b0a`, bez dalszej pracy.** Zarzut był słuszny: na scaleniu wip `290eb9f81f` z `b8a851e09b` (przed poprawką) bramka daje 12 pass / 1 fail i dwa wiersze BRAK, po jednym na każdy manifest. Na scaleniu z `d8fe5814e6` daje 13 pass / 0 fail, `brak=0`. Tezy odpowiedzi potwierdzone: obie zmiany nazw mają podobieństwo 100%, `powtorz.sh:9` odtwarza nazwy, w `tools/` nie ma zmian.

## Kryteria końca

Merge-base z wip: `b241c8c39830068819a72ed6a8617c6b5db6b9e8` (zgodny z dispatchem). Próba uruchomiona od zera: `NUMER=83 proba/powtorz.sh <katalog> <cargo.lock>`.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. b) widoczność | `powtorz.sh`: tauri 2.11.5, tao 0.35.3, wry 0.55.1, wgpu 30.0.1. Piksel (650,200) całego ekranu przy zmianie koloru 3D: bez kompozytora sama alfa zawsze `000000`; z kształtem okna `cc0000`/`009900`/`0000cc`; z kompozytorem te same trzy kolory. Panel widoczny w każdym wariancie. Obejrzany zrzut `b4` | spełnione |
| 2. b) klik | Ten sam przebieg: obszar wejścia i kształt: przycisk → `panels`, obok → `map3d`; `set_ignore_cursor_events(true)`: wszystko → `map3d`. Źródła dla Windows sprawdzone `sed`: tao `linux/event_loop.rs:452-462`, `windows/window_state.rs:285-286`, tauri-runtime-wry `undecorated_resizing.rs:437` | spełnione |
| 3. b) synchronizacja | Ten sam przebieg: skok okna mediana 1,5 ms (z kompozytorem 4,0); przesuwanie: rozjazd maks. 4 i 12 px; zmiana rozmiaru: maks. 18 i 10 px; zasłonięcie `00aa00`; fokus zostaje w `map3d`; DPI 2: oba okna 1800x1200. Minimalizacja bez menedżera okien nie działa, raport oznacza jej skutek jako N i ma listę przypadków niezmierzonych | spełnione |
| 4. c) lista i koszt | `git show 07d2fbd72:` i `sed`: wybrane odwołania do web (m.in. `display:'none'` dziennika starć, BS:2952) oraz 20 odwołań do renderera, `plate_pick.rs` i `present.rs` trafiają we wskazany kod. 17 nowych elementów, szacunek 8 tematów. `panel-wgpu`: llvmpipe, raster 0,76 / 0,76 / 0,95 / 5,75 ms | spełnione |
| 5. porównanie | Odczyt `tabela-porownanie.md`: wszystkie 8 wymaganych kryteriów, jedna rekomendacja b), uzasadnienie i warunki zmiany na c) | spełnione |
| 6. oznaczenia | Odczyt raportu Operatora i obu tabel: znaczniki Z / K / N, szacunki osobno. Raport mówi wprost: „Ta próba nie potwierdza zachowania pulpitu gracza” | spełnione |
| 7. zakres | `git diff --name-only b241c8c398 d8fe5814e6`: 33 pliki, poza katalogiem runu 0. `git diff --check`: kod 0. Największy zrzut 50 160 B. Brak plików wynikowych | spełnione |
| 8. brak `Cargo.toml` | `find <katalog runu> -name Cargo.toml`: brak wyników. Są `okno-Cargo.toml` i `panel-wgpu-Cargo.toml`; `git diff -M b8a851e09b aa861a2b0a`: similarity 100%. Obie budowy z odtworzonych nazw zakończone `Finished`. Zmian w `tools/`: 0 | spełnione |
| 9. ten sam skrót | `powtorz.sh` od zera: `731b97ff088d92cebac2fa60b2d3c080`. Dodatkowo `diff` 86 wierszy wchodzących do skrótu z `b-przebieg-3-powtorz.txt`: bez różnic | spełnione |
| 10. bramka na scaleniu z wip | `node --test tools/rust-lint-coverage.test.mjs` na scaleniu z `290eb9f81f` (najnowszy lokalnie znany wip): 13 pass / 0 fail | spełnione |

Kryteriów niemożliwych do zmierzenia: brak. Przypadki, których to środowisko nie obejmuje (Windows, prawdziwy menedżer okien, Wayland, karta gracza), raport Operatora podaje jako N, zgodnie z kryteriami 3 i 6.

## Uwagi (bez poprawki)

1. Klatka z 4 gotowymi panelami trwała u mnie 4,05 ms, a raport podaje 2,4-2,9 ms z trzech przebiegów. Narzut względem pustej klatki to więc 2,7 ms zamiast 1,0-1,6 ms. Pomiar pochodzi z llvmpipe na wspólnej maszynie. Podanego zakresu nie należy traktować jako górnej granicy. Rekomendacja na nim nie stoi.
2. Zrzuty `b1`, `b5` i `c` są identyczne co do piksela; `b2`, `b3` i `b4` różnią się o 993-7026 pikseli. Prawdopodobna przyczyna to ruchomy trójkąt w obrazie 3D. Pomiary kolorów w tych wariantach są identyczne.
3. Kodu wyjścia `powtorz.sh` nie odczytałem, bo uruchomiłem go odłączonego od powłoki. Skrypt ma `set -e` i doszedł do ostatniego polecenia (skrót).

ZMIANY/COMMIT: brak zmian w kodzie i brak commita; dodany tylko ten raport.
TESTY: `powtorz.sh` od zera: skrót zgodny. `node --test tools/rust-lint-coverage.test.mjs` na scaleniu z wip: przed 12/1, po 13/0. `node tools/bramki-przed-push.mjs --base 290eb9f81f` na scaleniu: jedyna wybrana bramka (`git-diff-check`) zielona; narzędzie zaznacza, że 9 plików nie ma bramki kodowej. Bramki gpu3d i frontu pominięte zgodnie z dispatchem. Aplikacji gry nie uruchamiano; działała tylko próba pod Xvfb, której wymaga dispatch.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
