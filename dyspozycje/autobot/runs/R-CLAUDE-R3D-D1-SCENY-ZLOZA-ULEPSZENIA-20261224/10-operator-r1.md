STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-ZLOZA-ULEPSZENIA-20261224
GOAL: Każdy model złoża i ulepszenia, który gracz może zobaczyć na mapie, ma dowód obrazowy zgodności z webem, a brak dowolnego z nich czerwieni bramkę.

## Wynik

- Cztery nowe sceny: `map_flat`, `map_flattened`, `map_hills`, `map_mountains`. Razem 62 obiekty; każda warstwa ulepszenia ma własny ROI, a złoże po jednym ROI na bryłkę.
- Brak każdego z 62 obiektów osobno czerwieni jego ROI w medium i w high. Poprawne sceny przechodzą, progi bez zmian.
- Modele portu zgadzają się z webem. Nie znalazłem różnicy modelu, położenia ani koloru, więc `src/` jest bez zmian.
- Znaleziony błąd był w samym porównaniu: farma sceny `hills` stała w obu klatkach wewnątrz bryły wzgórza, którą gra ukrywa. Naprawione po obu stronach sceny.
- Jedna różnica portu zostaje: znacznik trwającej wycinki (`wyrab`) w ogóle nie jest rysowany. Naprawa wymaga pola w view-model, czyli pliku spoza allowlisty.

## NAJPIERW (a): tabela złóż i ulepszeń

Policzona z kodu weba (pin 07d2fbd72): `main.ts:3199-3264` (złoża), `main.ts:17043-17102` (ulepszenia), `styleResources.ts` (style roblox), `robloxImprovements.ts` BUILDERS, `gen-helpers.ts` (reguły złóż), `improvement-build.ts:1062-1264` (gdzie wolno budować), `terrain-improvements.json`.

Kolumna „przed" mówi, czy brak samego obiektu czerwienił scenę na bazie. Wartości z oznaczeniem (pomiar) zmierzyłem w tej rundzie; (README) pochodzą z tabel wcześniejszych tematów.

| klucz | wariant osiągalny w grze | przed | teraz |
|---|---|---|---|
| ZlozeKonia | równina | `resources`: tak (pomiar) | + `map_flat` |
| zloze konie pod lasem | las, stary zapis | brak sceny | `map_flat` |
| ZlozeGliny | ląd przy rzece, każda wysokość | `resources`: nie (0,9018 / 0,9195, pomiar); `small_objects`: tak (README); wzgórze i góra: brak sceny | `map_flat`, `map_hills`, `map_mountains` |
| ZlozeRudy | stary zapis | `resources`: medium tak, high nie (0,9386, pomiar); `small_objects`: tak (README) | + `map_flat` |
| ZlozeOwiec | stary zapis, rysowane warstwą `owce` | `animals`: nie, 0 px (pomiar); `small_objects`: tak (README) | bez zmian |
| ZlozeBydla | stary zapis, warstwa `bydlo` | `animals` tak (pomiar); `herd_oasis` krowa i świnia (README) | bez zmian |
| ZlozeLamy | wzgórze, góra (tylko Inkowie) | `animals` tylko na płaskim (pomiar) | `map_hills`, `map_mountains` |
| zloze miedz | wzgórze, epoka 2 | `metals`: high nie (0,9006, pomiar); tylko na płaskim | `map_hills` |
| zloze zelazo | góra, epoka 3 | brak: w `metals` ukryte epoką | `map_hills`, `map_mountains` |
| zloze zloto, cyna | wzgórze, góra | `metals` tylko na płaskim | `map_hills`, `map_mountains` |
| zloze sol | ląd przy wybrzeżu | brak sceny | `map_flat` |
| farma | płaskie | `improvements`: tak (pomiar) | + `map_flat` |
| farma na wzgórzu | stary zapis (nowej postawić nie wolno, `improvement-build.ts:394-397`) | `hills`: nie (pomiar) | `hills`, `map_flattened` |
| irygacja, farma z irygacją | płaskie | brak sceny | `map_flat` |
| bydlo, pastwisko (stary klucz) | płaskie | bydlo jako złoże; pastwisko: brak sceny | `map_flat` |
| owce | tylko wzgórze | `hills`: nie (pomiar) | `map_hills` |
| lama | wzgórze, góra | brak sceny | `map_hills`, `map_mountains` |
| kopalnia_miedzi | wzgórze, góra | `hills` tak (pomiar) | `map_hills`, `map_mountains` |
| kopalnia_zelaza, _zlota, _cyny | wzgórze, góra | brak sceny | `map_hills`, `map_mountains` |
| kamieniolom | wzgórze, góra | `hills` tak (pomiar) | `map_hills`, `map_mountains` |
| stadnina | płaskie | brak sceny | `map_flat` |
| glinianka, warzelnia_soli | płaskie, wzgórze, góra; warzelnia też płytka woda | brak sceny | `map_flat`, `map_flattened` |
| fort, posterunek | płaskie, wzgórze, góra | brak sceny | `map_flat`, `map_flattened` |
| tartak, oboz_lowiecki | las na płaskim i na wzgórzu | brak sceny | `map_flat`, `map_hills` |
| wyrab | las | brak sceny | `map_flat` |
| lodzie_rybackie | płytka i głęboka woda | brak sceny | `map_flattened` |
| droga | płaskie, wzgórze, góra | `improvements`, `roads` | + `map_flat`, `map_flattened` |
| droga_brukowana | sieć dróg | `roads` (README) | bez zmian |
| tarasy | tylko wzgórze | `terraces` (README) | bez zmian |

Bez ROI, z powodem z kodu weba:
- wegiel: `deposit-era.ts:21` zawsze zwraca „niewidoczny".
- pole_irygowane: tworzy je tylko `buildImprovementStack` (`improvements.ts:559`), którego `main.ts` importuje (`:885`) i nigdzie nie woła.
- kopalnia (stary klucz): nie ma modelu, zapis jest migrowany (`terrain-improvements.ts:40-50`).
- Kolor właściciela: `main.ts:3173` podaje zawsze `0xffd54a`, więc wariantów koloru nie ma. Dotyczy to też flagi fortu i posterunku.

Każdy klucz ma jeden stały sektor (`improvements.ts:432-458`). Heksy wielowarstwowe (droga + farma + bydlo + fort; tartak + obóz; farma + irygacja) sprawdzają kilka sektorów naraz.

Warianty, których sceny osobno nie pokazują: ulepszenia na pustyni (ten sam model i ta sama ścieżka co na płaskim) oraz farma lub bydło na lesie ze starego zapisu (`main.ts:16888-16893`).

## NAJPIERW (b): owce i farma w `hills`

| obiekt | px zmienione po usunięciu, medium / high | SSIM ROI bez obiektu, medium / high | co zasłania |
|---|---|---|---|
| farma 12,12 (przed) | 54 / 184 | 0,9366 / 0,9400 | bryła własnego wzgórza |
| owce 14,12 | 6 / 15 | 0,9749 / 0,9656 | chmura leżąca nad heksem |

Farma: gra na wzgórzu z farmą woła `hideDecorAtHex` (`main.ts:16943-16945`), a port robi to samo (`view/decor_hide.rs`). Strona `entry.ts` wołała to jednak tylko dla tarasów, a test po stronie Rust ją naśladował. Obie klatki miały więc ten sam błąd i bramka była zielona.

## ZMIANY/COMMIT

Commit `2fd3147c237d7f73bcd132e07fa6881e4a1e7057` (gałąź `claude-wip/d1-sceny-zloza-ulepszenia`), 7 plików, wszystkie z allowlisty:

- `rust-port/renderer/tests/gpu_web_compare/catalog.rs` (nowy): cztery sceny, ROI, negatywy, test danych kopalń.
- `rust-port/renderer/tests/gpu_web_compare.rs`: wpięcie scen na końcu `SCENES`; ukrywanie dekoru z zestawu portu; tłumienie ikony złoża pod jego ulepszeniem.
- `rust-port/renderer/tests/gpu_web_compare/models.rs`: tylko widoczność funkcji pomocniczych.
- `rust-port/renderer/tools/web_compare/entry.ts`: pełne `syncImprovementDecorForHex` na funkcjach pinu.
- `rust-port/renderer/tools/web_compare/run.sh`, `README.md`, `.github/workflows/rust-renderer.yml`: listy i opis, sceny dopisane na końcu.

Nowy negatyw: `WEB_COMPARE_SWAP_LABEL=<etykieta>=<klucz>` rysuje inny model w miejscu wskazanego obiektu.

## Kryteria końca

1. Spełnione: każdy wiersz tabeli ma ROI w medium i high albo powód z plik:linia.
2. Spełnione dla nowych scen: 62 z 62 negatywów czerwone w obu jakościach. Pełna tabela marginesów jest w README, sekcja „Deposits and improvements". Najwęższe:

| obiekt | poprawna scena, SSIM medium / high | brak obiektu, SSIM medium / high | margines do 0,90 |
|---|---|---|---|
| wyrab@13,8 (kilka desek między drzewami) | 0,9801 / 0,9830 | 0,8776 / 0,8806 | 0,0224 / 0,0194 |
| zloze_cyna@15,7 (góra) | 0,9953 / 0,9850 | 0,8567 / 0,8528 | 0,0433 / 0,0472 |
| lama@17,6 (góra) | 0,9948 / 0,9676 | 0,8552 / 0,8535 | 0,0448 / 0,0465 |

   Najniższy ROI poprawnej sceny: 0,9209 w medium (oboz_lowiecki@16,8) i 0,9149 w high (zloze_zelazo@15,7).
3. Spełnione:
   - Farma: `hills` bez niej ma teraz 0,6765 / 0,6623 (czerwone); także `map_flattened` farma@14,7 0,4925 / 0,4913.
   - Owce: `map_hills` owce@15,8 0,5651 / 0,6035 (czerwone). W samej scenie `hills` owce nadal nie czerwienią, bo leżą pod chmurą; łapie je nowa scena.
4. Spełnione: 68 z 72 zamian czerwonych w obu jakościach (kopalnie, cztery metale, owce / lama / bydło, złoża lamy i konia, fort / posterunek). Cztery zielone to kopalnia miedzi zamieniona z kopalnią żelaza. Web buduje obie tym samym `buildKopalnia` (`robloxImprovements.ts:400`, `:418`), więc obraz nie może ich odróżnić. Test danych `mine_keys_keep_their_layer_and_only_copper_and_iron_share_a_model` pilnuje warstwy każdego klucza kopalni i tego, że wspólny model ma tylko ta para.
5. Brak różnic modeli do naprawy w rendererze. Poprawka sceny `hills`, przed i po: medium MAE 0,16 i SSIM 0,9929 -> MAE 0,16 i SSIM 0,9930; high MAE 0,69 i SSIM 0,9880 -> MAE 0,67 i SSIM 0,9883.
6. Cztery nowe sceny. Trzy sceny po 15-20 obiektów próbowałem najpierw: przy tej odległości kamery część poprawnych ROI w high spadała poniżej progu. Z 57 dotychczasowych scen zmieniła się tylko `hills` (web i port, obie jakości); w pozostałych 56 klatki weba i portu są identyczne bajtowo. `scene.json` jest identyczny we wszystkich 57.

Przyrost czasu, zmierzony lokalnie na obciążonej maszynie: 18-27 s w medium i 25-26 s w high na cztery sceny, wobec około 510-720 s na cały zestaw 57 scen w jednej jakości. Czasu na GitHubie nie zmierzyłem.

Klatki obu stron obejrzałem dla czterech nowych scen i dla `hills`: bez widocznych różnic. Ustawienie heksów na górach dobrałem tak, by obiekt było widać. Na części kształtów góry kopalnia lub złoże stoi za własnym szczytem i nie widać ani piksela, w webie tak samo.

## TESTY

| bramka | wynik |
|---|---|
| fmt --check (1.100.1) | OK |
| clippy bez cech i z gpu, -D warnings (1.100.1) | OK / OK |
| cargo test bez cech | 853 passed, 0 failed, 2 ignored |
| cargo test z gpu, --test-threads=1 | 996 passed, 0 failed, 3 ignored, 0 pominięć „no GPU adapter" |
| cargo +1.88 check z gpu | OK |
| run.sh all medium / high (61 scen) | OK / OK |
| negatywy braku, zamian | 62/62 i 68/72 w każdej jakości |
| actionlint, git diff --check | OK / OK |
| i18n-kod-en | 0 trafień, 2 ostrzeżenia (`Nakladka::Brak`) |
| cargo-locked, msrv-spojnosc, rust-lint-coverage, ścieżki CI frontendu (11 testów) | OK |

Zastrzeżenia do pomiarów:
- Po pełnych przebiegach (cargo test, run.sh all) zmieniłem jeszcze kod negatywu zamiany w `catalog.rs`. Na wersji końcowej powtórzyłem fmt, clippy z gpu, test `gpu_web_compare`, check na 1.88, cztery nowe sceny i wszystkie negatywy. Pełnego cargo test i 57 starych scen już nie powtarzałem.
- Pierwszy pomiar zamian złóż był nieważny: filtr odrzucał podmienione złoże i zamiana wychodziła jak brak obiektu. Poprawiłem to i zmierzyłem od nowa; podane liczby są po poprawce. Zamiana, która nic nie rysuje, kończy teraz test błędem.
- Nie uruchomiłem bramek src-tauri i `rust-port/client` (`src/` bez zmian) ani pozostałych bramek frontendu, które plan wypisuje z powodu zmiany pliku yml.

## BLOKADY

Brak blokujących. Do decyzji orkiestratora, poza allowlistą:

1. Znacznik wycinki. Web rysuje `wyrab` przez wszystkie tury wycinki (`spawnClearingMesh`, `main.ts:16958-16973`). DTO klatki nie ma na to pola, więc port nie rysuje nic. Potrzebny osobny temat: pole w view-model i silniku, potem rysowanie. Sam model jest zgodny z webem (ROI wyrab@13,8).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
