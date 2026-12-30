# FINAL CONTROL, runda 3/5: R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224 (dział D2, pozycja D2-67; wyzwalacz: pomiar D5 poz. 64)
GOAL: Przycisk „Miasta” na pasku mapy otwiera i zamyka listę miast gracza jak w web, a wybór miasta otwiera jego panel.
ZMIANY/COMMIT: Ocenione stan 04613184f80dc3666c36c543b07fcd6c73d114dc (gałąź claude-wip/d2-lista-miast). Final Control nie commitował, nie pushował i nie zmieniał kodu. Mutacje były cofane przez kopię pliku, `cmp` potwierdzony.
- Zakres własny tematu (b433567d7e..HEAD): 19 plików, wszystkie na allowliście, 0 poza nią. Obejmuje cameraFocusPanels.ts, cityListMount.ts (nowy plik), main.ts (tylko podłączenie, same dodania), main.cameraFocus/cityList/diploList test.mjs, i18n-panels.exceptions.json, i18n-panels.mjs, i18n-panels-entry.ts, tools/i18n/kod-en-dopuszczenia.tsv, runs/**.
- Zakres względem bazy 582e412: 174 pliki. 155 z nich przyszło ze scalenia wip b85dac39c6, które dispatch rundy 2 wymagał. Nie są to zmiany tematu.
- gra/: 0 zmian względem bazy. ui/cityListHud.ts: bez zmian w tym temacie.
- Próbne scalenia (git merge-tree, bez konfliktów): z claude-wip/d2-mapa-ui (drzewo 67d4e327630d0ff0a42a18531eff5db1d622cf0d), z origin/rust-port-wip/claude-d2-mysz-przewijanie-fc (drzewo 17688e75c4bfb705d3ef57db46f81714f9ae9546). Gałęzi claude-wip/d2-mysz-przewijanie z dispatchu nie ma lokalnie; użyto referencji zdalnej.

TESTY:
- node --test src/main.cityList.test.mjs: 15/15 ok.
- Pełny zestaw node --test (81 plików *.test.mjs z src i tools): 763 testy, 762 pass, 0 fail, 1 skip (`measurement: one refresh on the largest map`, SKIP on demand). Powtórzony po przywróceniu drzewa.
- npx tsc --noEmit: rc 0. npm run check: rc 0. npm run harness:i18n: PASS. npm run typecheck:harness: rc 0. npm run harness:i18n:mutate: rc 0 (wszystkie mutanty czerwone zgodnie z oczekiwaniem).
- git diff --check (vs baza i vs wip): rc 0.
- node tools/i18n/check-new-code-en.mjs --base 582e412 --head HEAD: rc 0, 0 trafień, 3 ostrzeżenia nieblokujące (N4).
- Porównanie Chromium: ponowne uruchomienie zrzut-chromium-miasta.mjs (google-chrome, web z git archive 07d2fbd72) daje wynik identyczny z porownanie-miasta-wynik.txt.
- node tools/bramki-przed-push.mjs --base 582e412 (pod flock cargo.lock, tymczasowy CARGO_TARGET_DIR usunięty): rc 2 (niepełny). Zielone: bramki-testy, git-diff-check, i18n-kod-en, i18n-kod-en-testy, cargo-locked, msrv-spojnosc, cargo-lock-wersje, rust-lint-coverage, bridge-contract-engine, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy. Nie sprawdzono: actionlint i apt-install-test (brak narzędzi). Uzupełnione ręcznie tymi samymi poleceniami: shellcheck 0.9.0 rc 0; `bash .github/scripts/apt-install.test.sh` pass; actionlint 1.7.7 `-no-color` rc 0. Długie bramki tylko CI (engine-clippy, engine-testy, client-clippy, bridge-contract-cjs, src-tauri-clippy, msrv, tauri-*) nie były uruchamiane. Dotyczą zmian Rust z wip, nie tematu.

BLOKADY: Brak blokad technicznych. Nie zmierzono (poza zakresem, dispatch): natywna aplikacja Tauri (NIE_ZMIERZONO). Bramki Rust tematu nie dotyczą (dispatch), zielone wg skryptu.

RUNDY: 3/5. Dopisek rundy 3 nie występuje w commicie d7a6617 (kończy się na dopisku rundy 2). Kryteria zmierzono z dispatchu, dopisku rundy 2 i zarzutów rundy 3.

## Tabela kryteriów końca (K1), pomiar na 04613184f8

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1.1 (kryt. 1) tabela: każde otwarcie, zamknięcie, odświeżenie i pole: web -> port -> status | `git ls-files` potwierdza tabelę w commicie. Ręcznie sprawdzono ok. 40 odnośników web (`git show 07d2fbd72`, awk) i odnośniki portu. 11/11 pól CityListEntry z pinu (gra/src/ui/cityListHud.ts:22-51) ma wiersz w sekcji B. | spełnione (nity N3, N7) |
| K1.2 (kryt. 2) klik Miasta otwiera, drugi klik zamyka, podświetlenie, zaznaczenie jednostki i inne listy | `node --test src/main.cityList.test.mjs`: 15/15 ok. Testy 2 i 4 asertują klasę `on` medalionu. Testy 9, 13, 15 dotyczą innych list i zaznaczenia. | spełnione |
| K1.3 (kryt. 3) tylko miasta gracza, wartości silnika, pole bez źródła nieobecne | Test 3 ok. cityListMount.ts:60-61 filtr po viewerId. cityListMount.ts:71 productionName warunkowo. Pola B6-B8 i B16 nie są ustawiane. Mutacja filtra właściciela (`.filter(() => true)`) czerwieni testy 3, 7, 11, 12. Garnizon liczony z flag `in_garnizon` DTO (rust-port/view-model/src/units.rs:34), jawnie w tabeli C. | spełnione |
| K1.4 (kryt. 4) klik miasta zamyka listę armii, otwiera panel przez cityPanelHost | Test 5 ok. main.ts:314-317 i cityListMount.ts:155-158. Mutacja wywołania hideLists w openCity (main.ts:315): 15/15 ok, równoważna (U1). | spełnione z wyjątkiem U1 |
| K1.5 (kryt. 5) odświeżenie po turze i zmianie stanu, język, nowa gra, wczytanie, ekran błędu | Testy 6, 7, 8, 10, 11, 12 ok. Mutacje usunięcia wywołań w main.ts: :420 czerwieni test 10, :468 test 12, :526 test 7, :646 test 6, :671 test 8, :745 test 11. Każda mutacja czerwieni dokładnie jeden test. | spełnione |
| K1.6 (kryt. 6) test przez prawdziwy main.ts; co najmniej 2 miasta gracza i 1 obce; czerwienieje po usunięciu onOpenCities i filtra właściciela | Test 3: Rzym i Ostia (gracz), Ateny (obce). Mutacja `onOpenCities: () => {}` (cameraFocusPanels.ts:474): 14 czerwonych. Mutacja filtra: 4 czerwone. | spełnione (wyjątek U1) |
| K1.7 (kryt. 7) porównanie w Chromium, dwa rozmiary, te same dane, wynik i zrzuty w runie | Ponowne uruchomienie: 44/44 elementów, pudełka równe przy 1280x800 i 1920x1080, wiersze równe, drugi klik zamyka, page errors: []. Wynik identyczny z zapisanym. Cztery zrzuty PNG w runie. | spełnione z zastrzeżeniem: web to pinowe cityListHud i mapToolbarHud z wpisami zbudowanymi w skrypcie, pinowy main.ts nie jest uruchamiany. Pola B6-B8 i B16 nieporównane (brak danych), zgodnie z tabelą E. |
| K1.8 (kryt. 8) wyjątki i18n usunięte wg komunikatu harnessu; brak usuniętych lub osłabionych testów; bramki zielone | Usunięto 75 linii wyjątków city-list (klasa N). Guard K2 czerwieni dopiero po zamontowaniu, a lista jest teraz zamontowana. harness:i18n PASS. Zmiany w main.cameraFocus.test.mjs (2 na 3 medaliony, dodane `cities`) i main.diploList.test.mjs (dodane `cities`) są rozszerzeniem oczekiwań o nowy przycisk. Nie usunięto żadnej asercji poza zamienionymi. Bramki: patrz sekcja TESTY. | spełnione |
| R2-1 (dopisek r2, pkt 1) skrypt porównania w runie, dwa rozmiary, bez polskich komentarzy | zrzut-chromium-miasta.mjs w katalogu runu. Brak polskich znaków w skrypcie. | spełnione |
| R2-2 (dopisek r2, pkt 2) testy wczytania, ekranu błędu, odświeżenia po turze i zamknięcia listy armii przy wyborze miasta; każdy czerwienieje po usunięciu swojego wywołania | Wczytanie (test 7), ekran błędu (test 8), odświeżenie po turze (test 6): czerwienieją. Zamknięcie listy armii (main.ts:315): mutacja przeżywa. | niespełnione dla jednego wywołania (main.ts:315), zaakceptowany wyjątek U1 |
| R2-3 (dopisek r2, pkt 3) tabela w commicie; braki DTO jako kandydaci dla D3; filtr garnizonu | `git ls-files` potwierdza tabelę. Sekcja D: 5 kandydatów DTO. Sekcja C: flagi `in_garnizon` z DTO. | spełnione |
| R2-4 (dopisek r2, pkt 4) stopka commita | 6938c5ff6f, 12b65021cb, 2e7b6eee3d: `Co-Authored-By: Claude <noreply@anthropic.com>` oraz Claude-Session. 04613184f8: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`, czyli z nazwą modelu. | niespełnione dla 04613184f8: DO DECYZJI CZŁOWIEKA (N1) |

Kryteriów niemierzalnych nie ma poza natywną aplikacją Tauri (NIE_ZMIERZONO, dispatch zakazuje uruchamiania).

## Werdykty per zarzut

1. NAPRAW. Wiersz A2 wskazuje `main.ts:26651`. Pin 07d2fbd72: 26650 to `onOpenCities: () => {`, 26651 to `clearPlayerUnitSelection();`. Nit N2: komentarz w kodzie portu cameraFocusPanels.ts:400 nadal cytuje `:26650`.
2. NAPRAW. Wiersz A8 wskazuje `main.ts:26533-26539`. Pin: 26530 to `d1bHudActive = true;`, 26533 to `onSelectCity: (cityId) => {`, 26539 to `},`.
3. NAPRAW. Wiersz A12 wskazuje `main.ts:7233-7269`. Pin: 7233 to `function selectPlayerUnit`, 7269 to `}`, 7271 to komentarz następnej funkcji.
4. NAPRAW. Test 15 (main.cityList.test.mjs:365). Mutacja `hideLists()` w cameraFocusPanels.ts:506 daje tylko `not ok 15`. Test 13 (mutacja w :436) daje tylko `not ok 13`. Korekta A12 zgodna z tabelą. Osiągalność zweryfikowana: `selectUnitIf` ma jedno wywołanie (cityPick.ts:103). Okno wyboru (cityUnitPick.ts:45, z-index 680) przykrywa pasek (mapToolbarHud.ts:64, z-index 310). N nie jest bramkowany (main.ts:348, tylko siegeEnd). cityPick.ts:102 czeka na turnEnd. toggleCityList (cameraFocusPanels.ts:396-415) nie sprawdza isTurnEnding. Web: selectPlayerUnit (7233-7269) nie wywołuje hideCityListHud, a ensureDiplomacyUiClosed (main.ts:22543-22554) zamyka tylko UI dyplomacji.
5. NAPRAW. A10: test 14 (main.cityList.test.mjs:355). Mutacja `deps.cityList.close()` w hideLists (cameraFocusPanels.ts:312) daje tylko `not ok 14`. A11: status zmieniony na „ZROBIONE, bez testu”. Potwierdzone: jedyne `setHidden(true)` w porcie to cityPanelMount.ts:294, po `hideLists()` w :292.

## Ustalenia poza zarzutami

U1 (main.ts:315, `focusPanels.hideLists()` w openCity). Usunięcie wywołania daje 15/15 zielone. Równoważność potwierdzona:
- cityListMount.ts:156 (`hud?.hide()`) zamyka listę przed openCity.
- cityPanelMount.ts:292 wywołuje hideLists przy otwarciu panelu.
- Jedyne armies.show() to cameraFocusPanels.ts:363, w toggleArmyList, które zamyka listę miast (:355). Lista armii nie może być otwarta razem z listą miast.
- toggleDiploList zamyka listę miast (:380).
Wymogu rundy 2 (czerwony test dla tego wywołania) nie da się spełnić w osiągalnym stanie. Wyjątek zaakceptowany, ODDAL dla tego wymogu. Wywołanie zostaje jako parytet z web (main.ts:26536).

Nieblokujące uwagi:
- N1 (DO DECYZJI CZŁOWIEKA): stopka 04613184f8 zawiera `Claude Haiku 5.5`, a dispatch rundy 2 wymaga stopki bez nazwy modelu. Konflikt z regułą atrybucji sesji. Nie zmienia kodu.
- N2: komentarz cameraFocusPanels.ts:400 cytuje `:26650`, poprawnie `:26651`.
- N3: wiersz A9 (✕, Esc, klik poza listą) ma test 4, który pokrywa tylko drugi klik. Pozostałe ścieżki dzielą kod z pinem (ui/cityListHud.ts), ale nie są testowane w main.ts. Wiersz powinien to zaznaczać.
- N4: trzy ostrzeżenia KOD-EN (main.cityList.test.mjs:201 i :342, main.diploList.test.mjs:197): polskie słowo „Miast” w literałach. Dopisać `i18n-allow` lub wpis w tools/i18n/kod-en-dopuszczenia.tsv.
- N5: dopisek rundy 3 nie jest w commicie d7a6617 (patrz RUNDY).
- N6: nieskomitowane pliki raportów rund 2 i 3 w worktree d2-67 (14-, 15-, 16-, 18-, 19-, 20-). runs/** jest dozwolone, ale nie są w commicie.
- N7: w sekcji B6 skrót `city_capture_apply.rs:958` oznacza rust-port/engine/src/domain/city_capture_apply.rs:958.
- N8: scalony wip b433567d7e jest przodkiem origin/rust-port-wip/civ3-claude-20261220 (9914d5fb4c). Lokalna gałąź wip (017eafde09) jest za nim. Nie blokuje.

## Stan i zakończenie

Worktree przeglądu (fc--MIAST-PRZYCISK-20261224-r3) usunięty. Symlink node_modules, katalog cargo target i pliki tymczasowe usunięte. Worktree d2-67 nietknięty (04613184f8).

NASTĘPNY KROK: integracja orkiestratora (bez deployu). Przed integracją decyzja człowieka w sprawie N1. N2 i N4 można poprawić przy integracji, nie wymagają rundy 4.

DEPLOY/PUSH: NIE WYKONANO
