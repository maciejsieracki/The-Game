# FINAL CONTROL, runda 2: R-CLAUDE-R3D-D1-JEDNOSTKI-KOLOR-20261224

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-JEDNOSTKI-KOLOR-20261224
GOAL: jednostki na mapie mają w oknie kolor właściciela i obwódkę relacji z DTO sesji, tak jak w webie, także po zmianie relacji i właściciela.

ZMIANY/COMMIT: oceniony stan ccc4a4bd1d1a4d5216f0e7dcd6c94a118a227b00, bez moich zmian w kodzie i bez commitów.
- merge-base z wip 2138cebab = 2138cebab, z bazą rundy fed09bbb9 = fed09bbb9, z bieżącym origin/wip = 663d15540.
- Zakres względem 663d15540: 16 plików, wszystkie na allowliście po rozszerzeniu z rundy 2. Runda 2 (od fed09bbb9): 00-dispatch.md, client/src/lib.rs (tylko komentarz), client/tests/engine_bridge_renderer.rs, web_compare/README.md. `ZADANIA-DZIALOW.md` widoczne w różnicy do 2138cebab pochodzi z wip (1edc369db, 663d15540), nie z tematu.
- gra/, engine, view-model, compare.mjs (progi): bez zmian w temacie.

## Zarzuty
Brak zarzutów, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca (pomiar własny na ccc4a4bd1, świeży worktree)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. MapScene przekazuje kolor, relację i emblemat z owners[]; test na ścieżce okna czerwienieje po odpięciu każdego z trzech | `cargo test --features gpu3d --lib window_unit` w src-tauri: 2 testy zielone (6 państw z sesji, kolory z civs.json, asercja różnicy od koloru zapasowego). Trzy mutacje `UnitOwners::apply`: bez relacji 2 testy czerwone, bez koloru 2 czerwone, bez emblematu 1 czerwony (`window_units_have_the_colour_ring_and_emblem_of_their_owner` w każdej). To samo w `view_unit_owners`: czerwone w każdej z trzech | spełnione |
| 2. Relacje, test tabelaryczny | `ring_stance_follows_the_web_table`: gracz, sojusz, pokój, wojna, brak kontaktu, państwo-miasto (także w wojnie), barbarzyńcy; porównane z `unitRingStanceForPlayer` (main.ts:10337-10342 pinu): ta sama kolejność warunków i wartości; test zielony | spełnione |
| 3a. Zmiana relacji lub właściciela zmienia żeton jak w webie; klatka bez zmian niczego nie przebudowuje | `changes_between_frames_follow_the_web_rebuild_rule` i `window_unit_ring_follows_a_change_of_relation` zielone: równa klatka +0 budów, wojna +1, sojusz +1, zmiana właściciela +1, sam kolor +0 (tylko tabliczka). Zgodne z kluczami przebudowy w units.ts:6120-6151. Test okna porównuje też piksele klatki (wymaga > 200 zmienionych), bez pominięć GPU | spełnione |
| 3b. Koszt klatki 168x120 nie rośnie | `cargo test --release --features gpu3d --lib window_unit_owner_cost -- --ignored`, 640 jednostek, mediana z 41. Ten sam test wstawiony do bazy 2138cebab: klatka 27,7 ms, lista 378,8 ms. Stan końcowy: 25,1 / 337,3 ms i 22,2 / 289,5 ms. Maszyna obciążona innymi tematami, więc różnica na korzyść to szum; wzrostu nie widać | spełnione |
| 4. Scena owner_colors na końcu list, wejście przez MapScene i DTO, ROI na żeton i pierścień, PASS medium i high, checkDrawOrder, lista high CI i README | Kod sceny: `FrameInputs::from_dto` i `MapScene::apply`, bez setterów. 35 ROI (model, frame, emblem, 2 x ring na 7 właścicieli). medium 0,25 / 0,15 / 0,9932, high 0,43 / 0,05 / 0,9929, wszystkie ROI PASS. Kolejność: 69 obiektów web, 144 pary, wrong 0, webOnly 0. Wpis ostatni w SCENES, na liście high w yml (49 scen) i w README; progi 8 / 12 / 0,9 bez zmian. Klatki obejrzane obok siebie: zgodne | spełnione |
| 5. Negatywy w obu jakościach z marginesami | `run.sh` z `WEB_COMPARE_WRONG_COLOR=1`: rc=1, FAIL 23 ROI medium i 25 high, w tym wszystkie 14 ROI pierścieni (najgorszy SSIM 0,2298 / 0,2687). `WRONG_RELATION=1`: rc=1, 9 i 8 ROI, w tym co najmniej jeden pierścień każdego z 5 zmienionych właścicieli (0,7796 / 0,7727). `WRONG_SIGNS=1`: rc=1, 6 emblematów. `DROP_OBJECT=1`: rc=1, 3 ROI. Tabela marginesów w README zgodna z pomiarem w sprawdzonych wartościach | spełnione |
| 6 i R2-2. 48 klatek identycznych bajtowo z wip 2138cebab | `run.sh` all na bazie i na stanie końcowym, `cmp rust.png`: medium 48 z 48, high 48 z 48; brak zmienionych klatek | spełnione |
| R2-1. Test klienta czerwienieje przy scenie budowanej na nowo, sprawdza kolor i obwódkę z DTO, komplet zielony | Mutacja `get_or_insert_with` na `insert` w client/src/lib.rs: `scene_is_built_once_per_session_and_keeps_caller_state` FAILED („state changed": reguły false zamiast true). Test asertuje `RingStance::Own` i 0x8b1a1a oraz różnicę od wartości zapasowych. `cargo test --locked` klienta: 293 zielone, 0 czerwonych | spełnione |
| R2-2. all medium i all high rc=0 (49 scen), komplet bramek | medium rc=0 (49 PASS), high rc=0 (49 PASS, llvmpipe); wrong i webOnly 0 we wszystkich 98 przebiegach. Pozostałe bramki niżej | spełnione |
| R2-3. bramki-przed-push bez czerwonych, niesprawdzone z powodem | `node tools/bramki-przed-push.mjs`: rc=0, zielone git-diff-check, i18n-kod-en, actionlint, cargo-locked, msrv-spojnosc, rust-lint-coverage; czerwone: brak; nie sprawdzono: brak. Długie i tylko CI: lista niżej | spełnione |
| R2-4. Przyczyna marginesu ring@0#right i ocena ROI | Własne porównanie pikseli web.png i rust.png: w ROI 25 x 25 dokładnie 11 pikseli różni się o ponad 8, wszystkie (118,165,62) wobec (53,115,28), czyli krawędź jasnego i ciemnego pola; żaden nie leży na pierścieniu. SSIM 0,9063. README opisuje przyczynę, wypróbowane węższe ROI i powód pozostawienia. Liczb dla wypróbowanych wariantów (0,97 i 0,4200) nie odtwarzałem, bo ich kodu nie ma w repo | spełnione |

Kryteria niemierzalne: brak. Niezmierzone cząstkowo: tylko wyniki odrzuconych wariantów ROI w R2-4 (powód w tabeli).

TESTY:
- renderer: fmt, clippy i clippy z gpu rc=0; cargo test bez cech i z gpu (--test-threads=1) rc=0, razem 1838 zielonych, 0 czerwonych, 0 pominięć GPU.
- check-reference.sh rc=0 (pierwsze moje wywołanie bez wymaganych argumentów dało rc=1; powtórzone poprawnie).
- src-tauri --features gpu3d: clippy --all-targets rc=0, fmt rc=0, test --lib 263 zielone, 8 ignorowanych, 0 czerwonych.
- client: test, clippy, fmt rc=0.
- Rust 1.88 (`cargo +1.88 check --locked --all-targets`): renderer z gpu, client, src-tauri z gpu3d rc=0.
- actionlint rc=0, `git diff --check` czysty.
- Nieuruchomione: bridge-contract-cjs (długa, ok. 20 min; w src-tauri zmieniły się tylko testy scene.rs), tauri-windows i tauri-windows-check (wymagają runnera Windows), e2e Tauri (zakaz uruchamiania aplikacji).

BLOKADY: brak.

Informacje dla integracji (nie są wadą tego stanu):
1. Wip poszedł dalej. `git merge-tree` z origin/rust-port-wip/civ3-claude-20261220 pokazuje konflikty w rust-renderer.yml, gpu_web_compare.rs, web_compare/README.md i run.sh (listy scen i liczby). Po scaleniu trzeba powtórzyć run.sh all w obu jakościach i poprawić liczbę scen.
2. Poza zakresem: silnik oznacza własne miejsce gracza (id 1) jako państwo-miasto, bo reguła przepuszcza tylko ownerId <= 0. Żeton wiernie pokazuje DTO; komentarz jest w teście scene.rs. Warto osobnego zgłoszenia do właściciela DTO.
3. Medalionu właściciela okno jeszcze nie rysuje (poz. 27, wyłączone w dispatchu); jego stan jest sprawdzony w teście okna, obraz w scenie owner_colors.

RUNDY: 2/5
NASTĘPNY KROK: integracja przez orkiestratora (rozwiązanie konfliktów z bieżącym wip i ponowne bramki).
DEPLOY/PUSH: NIE WYKONANO
