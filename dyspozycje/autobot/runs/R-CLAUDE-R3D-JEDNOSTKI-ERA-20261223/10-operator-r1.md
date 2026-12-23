STATUS: PASS
DOMAIN: GAME (3D, renderer)
TEMAT: R-CLAUDE-R3D-JEDNOSTKI-ERA-20261223
GOAL: modele jednostek na mapie 3D zależą od typu, ery i cywilizacji jak w webie (pin 07d2fbd72); web_compare ma sceny units-era z ROI na każdą jednostkę.

KROK 1 — web (git show 07d2fbd72):
- gra/src/render/units.ts:6139,6157 — żeton mapy = buildUnitModel(cat, _resolveOwnerColor(ownerId), typeId).
- units.ts:1094-1126 — buildUnitModel: gałąź super (biała lista SUPER_Z_MODELEM_NAZWANYM :1083-1084 → buildNamedUnit, inaczej buildSuperUnit(cultureFromName) :4815), potem buildNamedUnit(normName) :1500, potem buildCategoryModel + nakładka kultury.
- units.ts:1101-1106 — wprost: model „by NAME (stable identity), NOT by epoch/category”. Era NIE jest wejściem; era modelu = Epoka wiersza units.json.
- units.ts:1016-1036 — cultureFromName (kultura z nazwy), :1043-1054 cultureHouseColor; units.ts:239-252 OWNER_COLORS/ownerColor (właściciel tylko barwi).
KROK 2 — Rust: map_units/token.rs:196 → model_for_or_category(type_id, category); unit_core/routing.rs UNIT_MODEL_TABLE (77 wierszy) = legacy_route (port 1:1 units.ts:994-1126,1492-1764,4807-4825); kolor z owner. Reguła już była 1:1 z webem — brakujących wariantów brak (12/12 jednostek scen i 77/77 wierszy zgodne z legacy_route, każdy typ w erze ma własny model).
KROK 3 — DTO: UnitViewDto niesie type_id, category, owner_id = komplet wejść webu. Kandydat D3-12 JEDNOSTKI-ERA-DTO: NIEPOTRZEBNY (web nie używa ery przy doborze modelu).

ZMIANY/COMMIT (allowlista rust-port/renderer/**, dyspozycje/autobot/runs/<ID>/**):
- tests/unit_era_variant.rs (nowy, K1): tabela 12 jednostek (Epoka, Jednostka, categoryOf, builder, kultura) z plik:linia webu, zgodność z rekordami fixture unit_core (Epoka/categoryOf z pinu), legacy_route i build_model; 77 wierszy: model = legacy_route, 3 ery, jeden model na typ w erze, linia wojownika zmienia model z erą; cultureFromName dla jednostek scen.
- tests/gpu_web_compare.rs: UnitSpec (typeId, category), sceny units_era (Kamień) / units_era_b (Brąz) / units_era_c (Żelazo) dopisane NA KOŃCU SCENES, unit_scene_items; scena units bez zmian.
- tools/web_compare/run.sh: ROI_SCENES + 3 sceny (na końcu). README.md: sekcja „Unit era scenes” na końcu.
- dyspozycje/.../web_compare/{medium,high}/<scena>/ — PNG, metrics.json, scene.json.
- entry.ts bez zmian (już przekazuje typeId/category do UnitRenderer.sync).
SHA: w strukturze zwrotnej (commit w worktree op-je-wt, gałąź claude-wip/r3d-jednostki).

TESTY:
- PRZED: sceny units_era* nie istniały (run.sh --list-scenes: 21 scen); test K1 nie istniał.
- PO:
  - cargo test --test unit_era_variant: 3/3 ok.
  - cargo test (bez gpu): 119 binarek, 814 passed, 0 failed.
  - cargo test --features gpu: 119 binarek, 925 passed, 0 failed.
  - cargo fmt --check OK; clippy --all-targets -D warnings OK (z i bez --features gpu); git diff --check OK.
  - web_compare medium (WEB_COMPARE_SCENES=all): 24/24 PASS (21 dotychczasowych bez regresji + 3 nowe).
  - web_compare high: 23/24 PASS, FAIL tylko animals (znane, jak przed tematem).
  - units_era medium MASKED 0.14/0.15/0.9926, najgorszy ROI unit@15,7 SSIM 0.9637; high 0.77/0.05/0.9804, ROI min SSIM 0.9610.
  - units_era_b medium 0.14/0.15/0.9927, ROI min 0.9697; high 0.76/0.04/0.9806, ROI min 0.9641.
  - units_era_c medium 0.14/0.15/0.9928, ROI min 0.9714; high 0.76/0.04/0.9806, ROI min 0.9616.
  - Negatyw (WEB_COMPARE_DROP_OBJECT=1, medium): units_era unit@10,8 SSIM 0.6785 FAIL rc=1; units_era_b 0.6761 FAIL rc=1; units_era_c 0.6681 FAIL rc=1.
BLOKADY: brak.
UWAGI: jednostki przy zoomie 0.3 mają ~15 px — ROI wykrywa brak jednostki, nie gwarantuje wykrycia podmiany wariantu o podobnej sylwetce; wariant przypina test K1.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
