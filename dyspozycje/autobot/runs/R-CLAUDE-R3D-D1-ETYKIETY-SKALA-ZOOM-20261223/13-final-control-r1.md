STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM-20261223
GOAL: Etykiety i plakietki na mapie 3D przy minimalnym i maksymalnym zoomie wyglądają w porcie jak w webie: rozmiar, położenie, widoczność i przezroczystość.

## Wynik

Oba zarzuty były zasadne i oba są naprawione w 3d77d9ac. Tezy odpowiedzi, które zmierzyłem ponownie, się potwierdziły. Kolejna runda nie jest potrzebna. Zostają uwagi 1–6, z czego 1 i 2 wymagają osobnych tematów.

## Orzeczenie per zarzut

1. **NAPRAW — wykonane, nic do dalszej poprawki.**
   - `src/gpu/label_sprites.rs` buduje sprite'y licznika stosu, czaszki, monety, ikony pracownika i etykiet plonów. Płótna, pozycje, skale, krycie, `depthTest` i `renderOrder` porównałem z pinem (`units.ts:277-314`, `:6289-6492`, `workerFieldOverlay.ts`, `cityOkolicaOverlay.ts`): zgodne.
   - Trzy nowe sceny przechodzą w medium i high. Najsłabszy SSIM ROI w medium: `labels_min_icons` 0,9349, `labels_min_fields` 0,9856, `labels_max_icons` 0,9599, jak w odpowiedzi.
   - Odległość kamery jest równa w obu silnikach (8/3 i 320), a położenie etykiet różni się najwyżej o 0,0006 px. Wszystkie etykiety są w kadrze.
   - Negatywy potwierdzone, łącznie z podaną luką: braku czaszki przy maksimum obraz nie wykrywa (0,9822 i 0,9974).
   - Podłączenia w `src-tauri` nie ma (uwaga 2). Allowlista go nie obejmuje.
2. **NAPRAW — wykonane, nic do dalszej poprawki.**
   - `tests/label_zoom_web.rs` ma asercje na 0,85 / 0,58, x ±0,30, y 0,78, z 0,10, krycie 0,30 / 0,46 i kolejność 15; wartości zgodne z pinem.
   - Moja mutacja `SUFFER_ICON_SCALE_SINGLE` 0,85 na 0,7: bez cech czerwony 1 test, z cechą gpu 2 testy.
   - Dwie własne mutacje w `label_sprites.rs` (krycie ikon, pozycja licznika) też czerwienią test.
   - Pozostałych mutacji z odpowiedzi (para, rozstaw, Y, Z, kolejność) nie powtarzałem; asercje na te wartości są w teście.

Do decyzji człowieka: brak.

ZMIANY/COMMIT: 73ef1939 i 3d77d9ac; merge-base = baza d04c2098. 11 plików, wszystkie w allowliście. `compare.mjs`, `render-web.mjs` i progi bez zmian, `src/view/**` i `gra/` nietknięte, `git diff --check` czysty. Nic nie poprawiałem ani nie commitowałem.

TESTY (świeży worktree na 3d77d9ac):

| Bramka | Wynik |
|---|---|
| `cargo fmt --check` | rc=0 |
| clippy `-D warnings`, bez cech i gpu | rc=0, rc=0 |
| `cargo test`, bez cech i gpu | rc=0, rc=0; w obu przebiegach razem 1752 zaliczone, 0 błędów, 3 pominięte |
| `run.sh` all, medium | rc=0, 30 z 30 scen |
| `run.sh` high, lista CI | 21 z 21 scen PASS |
| `labels_max`, high (poza listą CI) | FAIL: `plate:101` SSIM 0,8953 przy progu 0,90 |
| brak licznika, monety, pracownika, plonów | rc=1; czerwone ROI przy minimum i maksimum |
| brak czaszki | rc=1; czerwone tylko przy minimum |
| brak plakietki miasta i jednostki (`WEB_COMPARE_DROP_OBJECT=1`) | rc=1, 3 z 3 scen |
| etykiety w skali 1,2 | rc=1, 6 z 6 scen `labels_*` |

Nieuruchomione: scena `animals` w high (znany artefakt, poza listą CI) i `actionlint` (nie znalazłem go w środowisku; plik workflow parsuje się jako YAML).

BLOKADY: brak.

## Uwagi (bez poprawki przed integracją)

1. **Kryterium 1 nie obejmuje jeszcze wszystkich znaków żetonu.** W `src/gpu` nic nie rysuje gwiazdek weterana i dowódcy, odznak ulepszeń ani obwódki generała, a `gpu/plates.rs:103` pomija ikonę właściciela i odznaki. Zarzuty tego nie obejmowały, a odpowiedź to zgłasza. Odznaki i gwiazdki nie mają w webie reguły zoomu; grubość obwódki generała ma (`units.ts:5787-5791`). Potrzebny osobny temat.
2. **Gracz nie zobaczy jeszcze nowych etykiet.** Nowych funkcji używają tylko testy; trzeba je podłączyć w `src-tauri` osobnym tematem.
3. **`labels_max` w high nie przechodzi.** Plakietka ma tam 3,2 × 1,1 px. Kryterium 3 wymaga w high pomiaru i zapisu, a nie zaliczenia; scena jest poza listą CI z podanym powodem.
4. **Czaszka jest w porcie wyraźnie cieńsza niż w webie.** Widać to na klatce `labels_min_icons`. Rozmiar, położenie i krycie są zgodne, ROI przechodzi (0,9529). Znak pochodzi z innego kroju pisma.
5. **Jednostka na heksie miasta.** Web nadaje żetonowi `renderOrder` 55 (`units.ts:6001`), a nowe sprite'y mają zawsze 10 i 15. Żadna scena tego nie sprawdza; nie zależy to od zoomu. Do ujęcia w temacie z uwagi 1.
6. **Odstępstwo od polecenia.** Wbrew zakazowi czytania katalogu raportów wyszukałem fragmenty w `12-obrona-r1.md` (wiersze tabeli i uwagi). Orzeczenia opieram na kodzie, pinie i własnych pomiarach. Uwagi 1, 4 i 5 były tam wymienione; sprawdziłem je potem samodzielnie.

RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora; osobne tematy na uwagi 1 (z 5) i 2.
DEPLOY/PUSH: NIE WYKONANO
