STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-NAPISY-OBLEZENIA-20261231
GOAL: Okno map3d pokazuje nad obleganym miastem to samo co web (pin 07d2fbd72).

ZMIANY/COMMIT: 59610b0651bc20d9c46b36a7f82e54162d21ac4b (kod, tabela, zrzuty; ten raport w kolejnym commicie), gałąź claude-wip/d2-napisy-oblezenia, baza 1f6c8607ac.
- `src-tauri/src/gpu3d/siege_labels.rs` (nowy): napis jako quad w pikselach celu nad całą mapą (bez testu głębi, `group_order` najwyższy), tekstura z istniejącego `civ_renderer::labels`, położenie z `siege_label_position` i `anchored_rect`; dane z `frame.sieges` i `frame.cities`; partie są współdzielone, gdy kamera stoi.
- `scene.rs`: `SessionScene::siege_label_batches`; `runtime.rs`: lista nakładek klatki przeniesiona do `frame_billboards` (ta sama kolejność, napisy na końcu).
- `mod.rs`: zapisany język ustawień trafia do napisu (przy otwarciu okna i przy `set_language_setting`).
- `rust-port/renderer/src/labels`: `layout_r5_titled(title, city)`; `layout_r5` woła je z dotychczasowym tytułem. To drobna parametryzacja, nie samo udostępnienie funkcji (allowlista mówi „udostępnienie”, więc zaznaczam).
- `locales/pl|en/common.ftl`: `siege-label-title` („OBŁĘŻENIE” / „UNDER SIEGE”).
- `src-tauri/src/gpu3d/siege_label_tests.rs` (nowy, 4 testy).
- W `runs/<ID>/`: `tabela.md`, `porownanie-web-port.png`, `przed-po.png`, `web-mgla.png`.

WZORZEC WEB: main.ts:17565-17592 (element i style), :17594-17628 (położenie co klatkę), :44270-44273 (wywołanie), ui/worldOverlayLayer.ts:8 (z-index 250). Teksty w webie są literałami, bez kluczy tłumaczeń. Pełne zestawienie element po elemencie: `tabela.md`.

KRYTERIA KOŃCA:
1. tabela.md: PRAWDA.
2. Zrzuty port (offscreen) i web (Chromium), z bliska i z daleka, różnice wypisane: PRAWDA. Mapy pod spodem są różne (sesja domyślna portu, preset `playtest=mapa` weba); stan i nazwa miasta te same.
3. Pojawia się i znika ze stanem, test przez listę okna czerwienieje po cofnięciu: PRAWDA. Część „nie zdradza miast ukrytych we mgle (jak web)”: FAŁSZ w dosłownym brzmieniu, patrz uwaga 1.
4. Testy nie usunięte ani nie osłabione: PRAWDA. Bramki uruchomione: zielone (lista niżej).

UWAGI:
1. Mgła: przesłanka kryterium 3 jest sprzeczna z webem. `refreshSiegeHtmlLabels` (main.ts:17567-17568) bierze każde miasto z `oblegane`, bez testu mgły. Zmierzone w Chromium: napis „Daleko” z licznikiem nad nieodkrytym heksem (`web-mgla.png`). Zrobiłem jak web (stała dyspozycja właściciela 2026-12-24) i przypiąłem to testem `window_list_has_the_label_of_a_besieged_city_under_the_fog_as_the_web`. Jeśli ma być ukrywany, to jeden warunek `city.fog_visible` w `siege_labels.rs` i odwrócenie tego testu; byłaby to świadoma różnica od weba.
2. Licznik poddania, jego podpowiedź i odświeżanie: BRAK, czeka na D3-64. Silnik nie ma prognozy (w kolejce D3 poz. 64), a `SiegeViewDto` nie ma pola. Ramka jest przez to o 14.9 px niższa niż w webie; dolna krawędź i szerokość są zgodne (106.16 px dla „Testpolis”). Po D3-64 trzeba dodać trzecią linię do układu R5 (kolor #ffd9a0).
3. Ostrość: RÓŻNICA. Napis rysuje się w celu renderu, więc przy `pixelRatio` mniejszym niż DPI (oddalenie: 0.75 przy DPI 1 i 2) jest rozciągany razem z mapą i mniej ostry niż element HTML. Rozmiar w px CSS jest stały. Usunięcie różnicy wymaga osobnego przebiegu w `present.rs`. Wynika z kodu; na oknie natywnym NIE_ZMIERZONO.
4. Język: web pokazuje tylko PL. Port daje EN wyłącznie przy zapisanym wyborze `en`; bez wyboru pokazuje PL, choć interfejs HTML idzie wtedy za językiem systemu, którego strona natywna nie zna.
5. Natywne okno i Windows: NIE_ZMIERZONO.
6. Scalenia próbne (`git merge-tree`) bez konfliktu: D2-15 (245eac8372), D2-42 (06c5691cf9), D2-17 (fc1c3a68be), klawisze zapisu (1bc51b718c), podpowiedzi (d050e5928c), blokada okien (01c2b0bdea), dźwięki bitwy (c72a4907b5), LOD brył (747b807dd0), origin/civ3 (cff160a02d). D2-33 `claude-wip/d2-gen-ekran` (1b3f2f2985) konfliktuje w dwóch plikach `expected-*-diffs.json`, tak samo wobec samej bazy, więc nie od tego tematu. `siege_tests.rs` nietknięty (D6).

TESTY:
- PRZED (ten sam kod testów, bez wywołania napisu w `frame_billboards`): 3 z 4 nowych czerwone (lista: 0 zamiast 1; obraz: „near: no label”); czwarty sprawdza tylko tytuł i płótno, więc zostaje zielony. Zrzut bez napisu: `przed-po.png`.
- PO, src-tauri `cargo test --features gpu3d --lib`: 403 passed, 0 failed, 14 ignored (w tym 4 nowe).
- `cargo clippy --all-targets -- -D warnings` z cechą gpu3d i bez: czyste; `cargo fmt --check` (src-tauri, renderer): czysto; `git diff --check`: czysto.
- renderer: `--test labels_layout --test labels_anchors`, `--lib labels`, clippy z `gpu`: zielone. Pełnego `cargo test` renderera NIE URUCHOMIONO.
- `rust-port/i18n` `cargo test`: zielony.
- frontend-v2: `tsc`, `node --test` (888: 882 pass, 6 skip, 0 fail), `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: zielone.
- `node tools/i18n/check-new-code-en.mjs --base 1f6c8607ac --head HEAD`: 0 trafień (na 59610b06).
- `node tools/bramki-przed-push.mjs --base 1f6c8607ac`: kod 0, szybkie bramki zielone; długich i „tylko CI” narzędzie NIE URUCHOMIŁO (część z nich osobno wyżej). `bridge_contract` niepotrzebny (lib.rs bez zmian).

JAK ZROBIONO ZRZUTY WEBA: `git archive 07d2fbd72 gra` do katalogu logów, `npm ci`, `vite build` tam (nie w repo), Chromium headless 1280x800 DPR 1. W kopii roboczej dodany wyłącznie hak testowy do ustawienia kamery (dist 12 i 40) i drugiego oblężonego miasta pod mgłą. Port: `CIV_GPU3D_SIEGE_LABEL_DIR=<kat> cargo test --features gpu3d --lib siege_label`.

BLOKADY: brak. Część licznika czeka na D3-64.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
