STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-EKRAN-DPR-20261231
GOAL: Przy skalowaniu ekranu 1,25, 1,5 i 2 obraz portu ma te same rozmiary linii, etykiet i ikon co web i pilnuje tego stała kontrola.
ZMIANY/COMMIT: oceniany stan a0bfabcc5959798f55521d54e6ff4a914fd7e7aa; Final Control nie zmieniał kodu i nie commitował (tylko ten raport).
RUNDY: 4/10
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenie per zarzut

### 1. NAPRAW (zarzut zasadny; naprawa już wykonana w a0bfabcc59, dalsza runda niepotrzebna)

Sprawdzone samodzielnie:
- Stare zdanie "at pixel ratio 1 (every other scene)" było w 4c4c42d421 (entry.ts:861-862) i było fałszywe. `zoom.rs:70` ma `DPR = 2.0`, `zoom.rs:475` zapisuje `dpr`. Zmierzone ratio klatek `zoom_*`: 2; 1,7; 1,7; 1,3; 1,3; 1; 1; 0,75.
- Sonda `gl.lineWidth` i wywołań rysowania linii (kopia render-web.mjs poza repo): 8 scen `zoom_*` w medium i high ma 0 wywołań lineWidth i 0 rysowań linii. `labels_max` w medium i high ma ratio 0,75, 4 rysowania linii i widths [0.75].
- Medium, wszystkie pozostałe sceny poza `hidpi_*`: szerokość różna od 1 pada tylko w `labels_max`. `labels_max_icons` (też 0,75) nie rysuje linii. `siege` po klatce porównywanej zmienia canvas na 480x300 w swoim sprawdzeniu zoomu, sama klatka ma 640x400 i prosi o 1.
- Nowe brzmienie (entry.ts:861-863) zgadza się z tymi pomiarami. `holdLineWidth()` jest włączane tylko przy `sc.hidpi` (entry.ts, `askedLineWidth`).
- "Paczka identyczna bajtowo": bundle.js z entry.ts z 4c4c42d421 i z a0bfabcc59 ma ten sam sha256 b7d6a791e13da7deac61c90ff91eaca8add8838fca33dc4aa729b2680ac78e90.

Odpowiedź obrony jest prawdziwa w każdym sprawdzonym punkcie.

## Zakres
- merge-base z bazą dispatchu 311ac2a5ce = 311ac2a5ce; merge-base ze scalonym wip 8a8d6d0ba = 8a8d6d0ba.
- `git diff 8a8d6d0ba a0bfabcc59`: 17 plików, wszystkie w allowliście (renderer/tests, tools/web_compare, rust-renderer.yml, katalog raportów). Brak list_cache.rs, gra/, engine, view-model, client, src-tauri i renderer/src.
- Nowe sceny dopisane na końcu list (SCENES, ROI_SCENES, krok high). compare.mjs bez zmian, więc progi bez zmian. `git diff --check`: rc 0.

## Kryteria końca (stan a0bfabcc59)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Sceny porównane z webem przy 1,25 / 1,5 / 2, medium i high, rc 0, progi bez zmian, ROI na linię, etykietę i ikonę | `WEB_COMPARE_SCENES=all run.sh` medium rc 0 (729 s), high rc 0 (1361 s), w tym 3 sceny hidpi. Klatki web.png i rust.png: 800x500, 960x600, 1280x800. Po 17 ROI (badge, plate, stack, starving, gold, worker, yield, name, medal, 4 x line). SSIM klatki medium 0,9929 / 0,9906 / 0,9936, najgorsze ROI 0,9336 / 0,9634 / 0,9082; high 0,9901 / 0,9912 / 0,9916, najgorsze 0,9337 / 0,9329 / 0,9372. Próg ssimMin 0,9. Obejrzane web.png i rust.png hidpi_double (medium): te same rozmiary plakietek, etykiet, ikon i obrysów. | spełnione |
| 2. Test danych: cel renderowania i płótna etykiet zgodne z webem dla każdej skali, także z limitem pixelRatioMax | Log `checkHidpi` w 3 scenach, medium i high: "90 buffer sizes and 18 badge tables equal" (skale 1 do 3, low/medium/high, poziomy 0 do 4). Mutacje kopii scene.json: wiersz dpr 3 high L0 ustawiony bez limitu (1920x1200) daje "web 1280x800 rust 1920x1200", rc 1; płótno plakietki +1 px daje "web 696x192 rust 697x192", rc 1. | spełnione |
| 3. Negatywy czerwone: skala zignorowana po stronie portu | `WEB_COMPARE_HIDPI=canvas\|frame\|no-lines`, medium i high: run.sh rc 1 we wszystkich 6. Ręczne compare.mjs względem dobrej klatki web, rc 1 w 18/18: canvas oblewa `name@7`, `name@12` (medium: MAE 13,8 do 21,2 przy progu 8; SSIM obu jakości 0,866 do 0,969); frame oblewa od 14 do 16 ROI; no-lines oblewa 4 ROI linii (0,07 do 0,78). | spełnione |
| 4. Różnice naprawione w rendererze (pomiar przed i po); różnice w oknie src-tauri opisane z dokładnym miejscem | renderer/src bez zmian względem 8a8d6d0ba, sceny hidpi przechodzą: w rendererze nie ma różnicy do naprawy (przed = po). Opis okna w README "Display scale": sprawdzone scene.rs:415, :656, :1651, gpu3d/mod.rs:944, stat_chips.rs:137, keys.rs:181, runtime.rs:285-306 oraz web cityMapStatChip.ts:149-152, :183-185 i scene.ts:1616-1620; wskazują na to, co opisuje README. Rozmiary 174x48 / 164x48 przy skali 1 potwierdza negatyw canvas. | spełnione |
| 5. Dotychczasowe sceny przy skali 1: klatki identyczne bajtowo z bazą; czas CI podany | `run.sh all` medium i high na 8a8d6d0ba i na a0bfabcc59, porównanie `cmp`: 104 sceny x 2 jakości, rust.png 0 różnic, web.png 0 różnic, scene.json 0 różnic. README podaje czas CI: ok. 27 s medium i 35 s high; mój pomiar 3 scen na obciążonej maszynie: 32 s i 42 s. | spełnione |

### Czego nie dało się zmierzyć
- Rzeczywiste okno src-tauri przy skali innej niż 1: natywnego uruchomienia zakazuje dispatch. Opis w README wynika z kodu i sam to mówi (także przykład 1283 px).
- Czas na runnerze CI: bez pushu. Jest tylko pomiar lokalny.

## TESTY
- cargo +1.100.1 fmt --check: rc 0.
- cargo +1.100.1 clippy --all-targets -D warnings, bez cech i z gpu: rc 0, rc 0.
- cargo +1.88 check --locked --all-targets --features gpu (renderer): rc 0.
- cargo test --features gpu --test gpu_web_compare -- --test-threads=1: 3/3.
- actionlint rust-renderer.yml: rc 0. node tools/check-web-compare-high.mjs: 107/107, rc 0. rust-testy-po-lint: 0 naruszeń.
- node tools/bramki-przed-push.mjs (szybkie): jedna czerwona, `clean-test-binaries-testy` (77 ok, 8 FAIL). Ten sam wynik na bazie 8a8d6d0ba, tools/ bez zmian: usterka środowiska lub stanu zastanego, nie tego tematu.
- Nie uruchamiałem pełnego cargo test renderera ani testów client i src-tauri (renderer/src bez zmian).

## Uwagi (nie wymagają poprawki przed integracją)
1. `clean-test-binaries-testy` czerwona lokalnie także na bazie; bramka włącza się tu tylko przez zmianę rust-renderer.yml.
2. Zdalny wip stoi na 60824fe834 (dalej niż scalone 8a8d6d0ba); nie pobierałem go i nie sprawdzałem scalenia. To etap integracji.
3. Sceny hidpi obejmują mapę świata. Web bitwy ustawia `setPixelRatio(window.devicePixelRatio)` bez limitu (battleScene.ts:3414, manualBattle.ts:569). Dispatch wskazuje miejsca w gra/src/render, więc to poza zakresem tematu; zapis dla orkiestratora.

BLOKADY: brak
NASTĘPNY KROK: integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
