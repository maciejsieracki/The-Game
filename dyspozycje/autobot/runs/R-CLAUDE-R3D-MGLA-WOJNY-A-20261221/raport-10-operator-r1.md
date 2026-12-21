STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MGLA-WOJNY-A-20261221
GOAL: mgła wojny (3 stany) i woda/wybrzeże na mapie sesji w 3D jak web (pin 07d2fbd72), źródło mgły = RLE z render_session.
ZMIANY/COMMIT: 2303531122678 (230353112267830c6bfb930105256a8014d0bc59) na claude-wip/r3d-mgla-a, baza 8b65aa9f4.
  - NOWY rust-port/renderer/src/gpu/fog_of_war.rs: FogOfWar (fogBrightnessForHex, fogDim.ts:17-26), apply_fog_of_war (TerrainScene::set_fog = setFog scene.ts:3526-3637; fog off = ALL_KEYS), fog_of_war_batches (applyTerrainFog scene.ts:3283-3305/3373-3386 dla gór/wzgórz i warstw brzegu: bri<=0 → ZERO_MATRIX, inaczej kolor instancji = materiał×bri; tło oceanu i ramka usuwane gdy !showOceanBackdrop), fog_hidden_clear_color (FOG_HIDDEN_COLOR 0x0b0d12 jako scene.background), drawn_instances.
  - session_map/mod.rs: session_fog_sets (decode_fog RLE → FogSets::from_dto).
  - gpu/session_map.rs: render_session_map_fogged; gpu.rs: deklaracje/re-eksporty.
  - tests/gpu_fog_of_war.rs (2 testy), zrzuty runs/<ID>/fog_{przed,po,odkryte}_168x120.png.
TESTY (llvmpipe, Vulkan):
  PRZED (render_session_map, mgła zdekodowana, nienałożona): nieodkryte heksy jako FOG_HIDDEN 0/6048 próbek; odkryte średnia jasność 346.6.
  PO: widoczne identyczne z klatką bez mgły 6032/6032; odkryte średnia jasność 146.3 (×0.422, materiał×0.175 przed światłem); nieodkryte = FOG_HIDDEN 6048/6048; instancje heksów nieodkrytych narysowane: 0 (pryzmy, góry, wzgórza); hexes=20160 visible=6720 explored=13440 unknown=6720 batches=21 drawn=18848/27910; brak tła oceanu przy nieodkrytych; wszystko odkryte → tło oceanu wraca, 0 pikseli FOG_HIDDEN; mgła wyłączona == wszystko widoczne (bajt w bajt); determinizm (2 klatki identyczne).
  cargo test --features gpu: 98 binarek, 832 passed, 0 failed. cargo test (bez gpu): 99 wyników, 772 passed, 0 failed.
  cargo clippy --all-targets (z gpu i bez) -D warnings: OK. cargo fmt --check: OK. git diff --check: OK.
BLOKADY: brak.
UWAGI:
  - Woda/wybrzeże: w pinie brak animacji wody (brak uniformu czasu w render/); woda = pryzmy Morze/PlytkieMorze/Wybrzeze, warstwy brzegu i tło głębokiego oceanu — już budowane przez terrain z kolorami pinu; ten temat dodaje tylko ich mgłę i regułę showOceanBackdrop. Nowych shaderów nie trzeba.
  - scene.fog=null przy ukrytym tle (mgła atmosferyczna, effects) nie dotyczy przebiegu mapy sesji (bez mgły sceny) — do wpięcia przy złożeniu klatki okna.
  - Obiekty na heksach (jednostki/miasta/dekor lasu) — mgła ich jest w istniejących modułach (apply_fog_visibility, decor); na mapie sesji ich jeszcze nie ma (część B / później). Tu ukrywane: pryzmy, bryły gór/wzgórz, brzeg.
  - Wariant jakości styledDecor/LOD (widoczność warstw wg zoomu) nieodwzorowany — warstwy zawsze rysowane.
  - CARGO_TARGET_DIR jest wspólny (civ3-target), więc nie usunięty w całości; usunięto tylko katalog zrzutów testu. df: 8,6 GB wolne.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
