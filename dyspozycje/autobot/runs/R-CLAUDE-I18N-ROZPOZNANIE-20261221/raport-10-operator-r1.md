STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-I18N-ROZPOZNANIE-20261221
GOAL: inwentarz polskiego w kodzie Rust/TS/JSON, ryzyka zmiany nazw, teksty dla gracza, infrastruktura Fluent, plan tematów A/B (rozpoznanie tylko do odczytu)
ZMIANY/COMMIT: brak zmian w repo (rozpoznanie). Worktree /tmp/claude-0/s/652261097068/op-i18n-wt, HEAD = 4f7975c41270ec770e80a0f3e31065cc16855f1f, `git status --short` = 0 linii przed i po. Skrypty pomiarowe (poza repo): /tmp/claude-0/s/652261097068/scratchpad/i18n-rozp/w/{scan2.py,scan_ts.py,serde_scan.py,pl.py}; wyniki: before-*.json.
TESTY: nie dotyczy (brak zmian kodu). Pomiar PRZED = pomiar PO: `scan2.py` uruchomiony drugi raz daje bajtowo identyczny before-crates.json == after-crates.json (cmp: IDENT).
BLOKADY: brak. Zastrzeżenie metody w sekcji 0.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator weryfikuje liczby (próbki), orkiestrator wkleja sekcję „PROJEKT PLAN-I18N.md” do dyspozycje/rust-port/PLAN-I18N.md i zadaje pytania ABC z sekcji 7.
DEPLOY/PUSH: NIE WYKONANO

---------------------------------------------------------------------
## 0. Metoda i zastrzeżenia (czytać przed liczbami)

- Rust: regex po `fn|struct|enum|trait|mod|type|const|static|let [mut]` + pola `nazwa: Typ`; komentarze = linie z `//`; literały = `"..."` (bez raw-stringów wieloliniowych). Uwaga: nie liczę wariantów enum ani parametrów funkcji, więc „deklaracje” to zaniżona podstawa — odsetki są orientacyjne.
- „Identyfikator PL” = którykolwiek człon snake/camelCase należy do słownika ~600 polskich rdzeni (ASCII, bo w kodzie Rust nie ma ani jednego identyfikatora z ogonkami: 0 trafień `fn|struct|let ... [ąćęłńóśźż]`). Słownik zbudowany z ręcznego przeglądu ~2600 najczęstszych słów w identyfikatorach. To DOLNA GRANICA (polskie słowa spoza słownika nie są liczone). Fałszywych trafień nie wyklucza się całkowicie (np. „baza”).
- „Komentarz PL” = linia komentarza z ogonkiem albo z polskim słowem funkcyjnym (jest/nie/się/dla/przy/oraz/gdy/lub/tylko/bez/przez/są/czy…). Komentarze po polsku pisane bez ogonków i bez tych słów NIE są wykryte (dolna granica).
- Literał „tekst” = ma ogonek lub spację + polski rdzeń; literał „klucz” = [A-Za-z0-9_.-:/] z polskim rdzeniem (np. "praca", "zywnosc"). Rozróżnienie tekst/klucz jest heurystyczne.
- NIE_ZMIERZONO: liczba referencji (użyć, nie deklaracji) do polskich nazw; liczba plików wektorów z polskimi kluczami wewnątrz (policzono tylko pliki i rozmiar); czas pełnego `cargo test` engine po masowej zmianie nazw.

## 1. Polski w kodzie: inwentarz

### 1.1 Rust, per crate (pomiar PRZED = PO)

| crate / katalog | linie .rs | identyfikatory PL / deklaracje | komentarze PL / wszystkie | literały „tekst” PL | literały „klucz” PL |
|---|---|---|---|---|---|
| rust-port/engine (łącznie) | 399 878 (933 plików) | 10 756 / 105 480 (10,2%) | 12 553 / 34 050 | 7 067 | 7 626 |
| - engine/src/domain | 136 581 (240 pl.) | 3 850 | 6 848 | 868 | 1 316 |
| - engine/src/data | 9 510 (9 pl.) | 2 430 | 202 | 89 | 745 |
| - engine/src/bridge.rs | 2 109 | 19 | 1 | 6 | 4 |
| - engine/tests (604 pl. .rs) | ~211 000 | 3 959 (374 plików z PL) | 4 603 | 5 834 | 5 137 |
| rust-port/view-model | 8 603 | 81 / 2 005 (4,0%) | 31 / 1 477 | 28 | 68 |
| rust-port/renderer | 151 744 (321 pl.) | 784 / 35 394 (2,2%) | 89 / 16 864 | 141 | 524 |
| rust-port/client | 7 118 | 27 / 1 322 (2,0%) | 5 / 1 224 | 11 | 8 |
| rust-port/spike-gpu-embed | 3 876 | 1 / 1 046 | 5 / 393 | 89 | 3 |
| src-tauri/src (3 pl. .rs) | 1 171 | 18 / 295 (6,1%) | 0 / 127 | 1 | 28 |

Wniosek: polski identyfikatorów siedzi w engine (≈ 95% całości), przy czym połowa w `data/*.rs` (deserializacja tabel z weba, nazwy pól = klucze JSON) i w testach. Renderer ma polskie głównie nazwy modeli/materiałów (`braz`, `kamien`, `zelazo`, `drewno` w models/cities/*, models/improvements/p3b.rs). Nazwy plików modułów w engine/src prawie w całości już angielskie: tylko 4 polskie (`okolica.rs`, `zapis_loader.rs`, `turn_economy_inputs_podzial.rs`, `ai_zakup_jednostki.rs`); w tests/ 81 plików z polskim członem w nazwie.

Stan modułów engine/src (328 plików) wg liczby polskich identyfikatorów: 0 PL = 137 plików (34 566 linii, już „EN”); 1–10 = 103 (39 193); 11–50 = 59 (52 319); 51–150 = 20 (37 241); >150 = 9 (19 064).

### 1.2 Top 30 plików wg identyfikatorów PL (id_PL | komentarze PL | literały tekst | linie | plik)

1161 | 128 | 18 | 4987 | rust-port/engine/src/data/derived.rs
391 | 4 | 20 | 1377 | rust-port/engine/src/data/civilizations.rs
334 | 2 | 8 | 911 | rust-port/engine/src/data/economy_society.rs
253 | 63 | 7 | 988 | rust-port/engine/src/domain/economy_yield.rs
246 | 19 | 0 | 1022 | rust-port/engine/src/domain/turn_economy_loop.rs
238 | 65 | 10 | 3846 | rust-port/engine/src/domain/state.rs
237 | 27 | 5 | 3075 | rust-port/engine/src/domain/city_growth.rs
195 | 3 | 3 | 637 | rust-port/engine/src/data/economy_society_part2.rs
152 | 44 | 3 | 2221 | rust-port/engine/src/domain/turn_economy.rs
149 | 15 | 9 | 420 | rust-port/engine/src/data/buildings_tech.rs
114 | 110 | 27 | 3758 | rust-port/engine/src/domain/production_units.rs
111 | 21 | 3 | 784 | rust-port/engine/tests/p6_repin_d2_imp.rs
105 | 11 | 3 | 593 | rust-port/engine/tests/p6_repin_d2_full.rs
99 | 9 | 4 | 411 | rust-port/engine/src/data/terrain_map.rs
99 | 8 | 27 | 523 | rust-port/engine/src/data/units_combat.rs
98 | 16 | 3 | 806 | rust-port/engine/src/domain/diplomacy_war_peace_profile.rs
96 | 26 | 47 | 460 | rust-port/engine/tests/p6_w6s_locks.rs
92 | 40 | 3 | 2844 | rust-port/engine/src/domain/recruitment.rs
88 | 15 | 1 | 759 | rust-port/engine/src/domain/order_effects_culture.rs
78 | 28 | 11 | 490 | rust-port/engine/src/domain/victory.rs
78 | 1489 | 147 | 11785 | rust-port/engine/src/domain/siege_tactics_loop.rs
73 | 0 | 0 | 1066 | rust-port/renderer/src/models/improvements/p3b.rs
69 | 138 | 36 | 2614 | rust-port/engine/src/domain/city_capture_apply.rs
69 | 58 | 0 | 1898 | rust-port/engine/src/domain/building_costs.rs
69 | 12 | 8 | 415 | rust-port/engine/tests/p6_repin_d2_tail.rs
67 | 32 | 7 | 1811 | rust-port/engine/src/domain/improvement_build.rs
65 | 0 | 0 | 1049 | rust-port/renderer/src/models/cities/kamien.rs
64 | 0 | 0 | 1338 | rust-port/renderer/src/models/cities/braz.rs
63 | 26 | 2 | 1297 | rust-port/engine/src/domain/improvements.rs
63 | 9 | 28 | 841 | rust-port/engine/tests/p6_8b2_p2_vectors.rs

Najwięcej komentarzy PL: siege_tactics_loop.rs (1 489), p6_k5loop_wiring_a_pin.rs (252), siege_battle_apply.rs (226), playable.rs (213), city_capture_apply.rs (138), siege_battle_session.rs (132), derived.rs (128), production_units.rs (110), mapgen/landsea.rs (93), render_frame.rs (89).
Najwięcej literałów tekstowych PL: tests/p4_1j_planned_march_pin_vectors.rs (454), tests/p4_1i1b_battle_instant.rs (195), siege_tactics_loop.rs (147), tests/p6_k5loop_wiring_a_pin.rs (122), diplomacy.rs (92), tests/data_compliance.rs (86), playable.rs (72).

Najczęstsze polskie identyfikatory (liczba deklaracji): jednostka 125, epoka 115, praca 106, zywnosc 97, nazwa 86, nakladka 82, zloze 79, ulepszenie 72, opis 66, ulepszenia 66, handel 63, teren 62, kultura 59, wartosc 54, nauka 52, surowce 48, pieniadz 44, koszt 43, pancerz 42, rekrutacja 41, obrona 38, kolejka 38. Unikalnych polskich identyfikatorów: 5 033.

### 1.3 Frontend TS (src-tauri/frontend-v2/src; ~76 490 linii, 211 plików w ui/, 44 w controller/, 74 342 linii wszystkich .ts/.js/.html/.css)

| katalog | linie | id PL / id | komentarze PL / wszystkie | literały tekst PL | literały klucz PL |
|---|---|---|---|---|---|
| src/ui (211 plików) | 66 813 | 1 636 / 17 434 | 6 855 / 11 891 | 4 261 | 1 557 |
| src/controller (44) | 6 525 | 108 / 2 111 | 530 / 977 | 144 | 107 |
| src/viewmodel | 2 016 | 210 / 1 126 | 204 / 521 | 21 | 72 |
| src/rendering | 745 | 14 / 258 | 36 / 56 | 12 | 20 |
| src/main.ts | 391 | 1 / 144 | 17 / 25 | 32 | 0 |
| RAZEM | 76 490 | 1 969 / 21 073 (9,3%) | 7 642 / 13 470 | 4 470 | 1 756 |

Teksty widoczne dla gracza w froncie (bez testów, bez komentarzy): 3 708 literałów z polską treścią, 2 877 unikalnych, 958 z interpolacją `${}`. Najcięższe pliki (literały tekst): ui/empireDetailPanel.ts 543, ui/newGameFlow.ts 182, ui/diplomacyTradeBasket.ts 155, ui/cityPanel/k03-cards.ts 112, ui/diplomacyAudience.ts 111, ui/hud.ts 108, ui/cityPanel/k08e-karty-b.ts 93, ui/cityPanel/k04d-gospodarka.ts 76, ui/hexContextTooltip.ts 75, ui/techDiscoveryNotice.ts 75, ui/cityPanel/k08e-magazyn.ts 75, ui/cityPanel/k07b-p1.ts 74, ui/techTreeView.ts 73, ui/diplomacyAcceptanceBalance.ts 70, ui/cityPanel/k06b-garnizon.ts 68, … (pełna lista 30: w ts-files.json).

### 1.4 Rozróżnienie: identyfikatory vs teksty UI vs klucze danych

1. Identyfikatory kodu (fn/struct/pola/zmienne): wyłącznie ASCII-owe polskie (`zywnosc`, `nakladka`, `zloze`) — bezpieczne do zmiany kompilatorem, o ile nie przechodzą przez serde (p. 2).
2. Klucze danych (serde/JSON): 
   - 2 326 pól struktur `Serialize/Deserialize` w engine/view-model/src-tauri ma polską nazwę; 971 z nich ma jawny `#[serde(rename=...)]`, 1 355 NIE MA (nazwa Rust = klucz JSON). Z tych 1 355: 1 029 w `data/derived.rs`, 351 w `data/civilizations.rs`, 302 w `economy_society.rs`, 182 w `economy_society_part2.rs`, 136 w `buildings_tech.rs`, 93 `units_combat.rs`, 92 `terrain_map.rs`, 54 `diplomacy_war_peace_profile.rs` (to są loadery tabel z weba; klucze JSON są polskie z założenia — parytet z webem).
   - 1 649 jawnych `rename = "..."` w engine/view-model/src-tauri; ~1 078 z nich ma polski cel (np. "jednostka" ×35, "zrodlo" ×18, "punkty" ×16, "opis" ×14), 552 inne (camelCase webu: "plannedMarches", "exploredByHuman").
   - 147 `rename_all = "camelCase"` (zmiana nazwy pola Rust zmienia klucz), 40 `snake_case`, 14 `lowercase`.
3. Dane (rust-port/engine/data/*.json, 30 plików + derived/ 69 plików): klucze polskie ASCII (`zywnosc`, `epokaWejscia`), polskie z ogonkami i spacjami (`"Pieniądz (koszt)"`, `"Zdarzenie / Działanie"`, `"Żywność"`, `"Typ atakujący"`) oraz wartości-identyfikatory (patrz 2.2).
4. Teksty UI: patrz sekcja 3.

## 2. Ryzyka zmiany nazw

### 2.1 serde / sejw / most / wektory / hashe
- Sejw (`save_load.rs`, `SaveSnapshot` v2): klucze mieszane — część jawnie `rename` (np. "gracze", "plannedMarches", "autoMarch", "citySiege", "exploredByHuman", "activeHumanOwnerId"), część `rename_all=camelCase` od nazw pól Rust. Zmiana nazwy pola bez `rename` = niezgodność sejwów (`SAVE_VERSION` wspomniane w version.rs jako przyszłe; migracje w `save_migrations.rs`, `zapis_loader`). Parytet z webem: web zapisuje te same klucze (ECHO Q46 „klucze top-level sejwu jak web”).
- Kontrakt TS↔Rust: DTO w view-model (83 wystąpienia serde-rename, 8 plików z derive) + `src-tauri/src/lib.rs` (`BridgeRequest/Response`, camelCase) + `render_payload.rs` (`deny_unknown_fields`! → każda zmiana klucza po jednej stronie = błąd deserializacji). Po stronie TS: controller/bridgeTypes.ts, commands.ts, viewmodel/*.ts (210 polskich identyfikatorów, m.in. `praca` w overlays.rs:118).
- Wektory testowe: 482 pliki JSON w engine/tests (659 MB), 269 katalogów `*_vectors*`; 73 różne 64-znakowe skróty SHA-256 w testach engine; 22 pliki testowe renderera i 1 view-model z hashami/golden. Polskie klucze wewnątrz wektorów NIE_ZMIERZONO co do liczby, ale: wektory `"typ":"grecy"` (6 183×), `"rzymianie"` (5 949×), `"chinczycy"`, `"inkowie"`, `"praca"` (4 805×), `"zasob"` — wartości-identyfikatory. Rename pola z `rename` = wektory bez zmian; rename bez `rename` = wektory do przeliczenia (zakaz: wektory pochodzą z weba, regenerowanie niszczy dowód parytetu).
- Zasada bezpieczeństwa: każda zmiana nazwy pola serde-owego MUSI dodawać `#[serde(rename = "<stara nazwa>")]` (lub `alias` dla odczytu), a test „round-trip bajtowy” (serializacja przed/po identyczna) jest bramką.

### 2.2 Polskie nazwy jako identyfikatory gry (największe ryzyko)
- units.json (75 jednostek): kluczem jest `Jednostka` = polska nazwa wyświetlana ("Wojownik", "Łucznik"…); techs.json (32 technologii): `Technologia` = "Obróbka drewna"; civs.json (15): `Cywilizacja` = "Grecy". W engine/src 13, w tests/renderer 198 literałów-nazw użytych jako klucze. Sejw przechowuje te nazwy. Budynki mają osobny `id` (slug: "stolarnia") i `nazwa` — wzorzec do powielenia.
- Wniosek: NIE zmieniać wartości-kluczy w danych/sejwie. Warstwa wyświetlania mapuje klucz→Fluent: `unit-<slug>`, gdzie slug = istniejąca normalizacja `stripDiacritics` (dane `civ-bonus-diacritics.json`, `nfd-strip-table.json`, `era-diakrytyki.json` już w repo).
- Porównania/sortowanie: web używa `localeCompare('pl')` i `toLocaleString('pl-PL')` (np. battleScene.ts:14555, endScreen1E.ts:100); port ma 9 miejsc w froncie (`localeCompare(…,'pl')`, `toLocaleLowerCase('pl-PL')`, `toLocaleString('pl-PL')`) oraz dane `locale-compare-ascii.json` dla kolejności deterministycznej silnika. Kolejność deterministyczna silnika MUSI pozostać niezależna od języka UI (inaczej zmiana języka zmienia wyniki gry).

### 2.3 Inne ryzyka
- 176 plików testowych włącza moduły silnika przez `#[path = "..."]` (223 wystąpienia) — zmiana nazwy PLIKU modułu wymaga poprawy ścieżek w testach (zmiana nazw identyfikatorów wewnątrz plików: nie).
- Pliki frontu są kopiami weba pinowanymi bajtowo: `tools/pin-manifest.json` (pin edb8fb56, 426 plików, sha256), `repin-ui2-manifest` (4), `repin-ui2g-kblocks-manifest` (37), `repin-ui3-manifest` (12), `verify-pin-copies.mjs` i pochodne w `npm run check`. Wyciągnięcie tekstów do `t()` w plikach z manifestu = natychmiastowy FAIL weryfikatorów, o ile manifest nie dostanie nowej warstwy (p. 5, ryzyko R1).
- Parytet 1:1 z webem (zasada 9/11 CLAUDE.md): „EN = szkic + akceptacja” — teksty PL muszą pozostać dosłownie z weba; test regresji: render PL po zmianie == render PL przed.
- Renderer: tekst w 3D (raster/text/mod.rs, etykiety) — kroje muszą obejmować alfabet łaciński rozszerzony (PL zostaje), EN nie dodaje glifów; przyszłe języki spoza łaciny = osobny temat (poza zakresem).
- Kolizje z trwającymi tematami: p. 5.3.

## 3. Teksty dla gracza

### 3.1 Gdzie powstają
| źródło | co | skala |
|---|---|---|
| frontend ui/ (kopie weba) | etykiety, tooltipy, panele, komunikaty, `pluralPl` | 3 708 literałów, 2 877 unikalnych, 958 z `${}`; 3 lokalne implementacje odmiany (techDiscoveryNotice.ts:137, sidePanelHud.ts:532, cityPanel/k01a-fundament.ts:218 `pluralTur`) + wpisane ręcznie warunki mod-10/mod-100 (siegeMapPanel.ts:281) |
| frontend controller/main.ts | komunikaty błędów mostu, mock | 144 + 32 literały |
| engine/src | komunikaty `reason: Some("Technologia już zbadana")` (diplomacy.rs:2383), tabele nazw technologii jako klucze (diplomacy.rs:1909–1939), błędy, etykiety DTO | ≈ 1 070 literałów tekst (domain 969 + data 89 + bridge 6) — wiele to klucze-nazwy, nie komunikaty; realnych komunikatów szac. 150–300 (NIE_ZMIERZONO dokładnie) |
| engine/data/*.json | nazwy i opisy: units (1 175 napisów, 127 kB), buildings (500, 81 kB), terrain-improvements (141, 37 kB), tech (173, 34 kB), econ/society-params (405, 53 kB), wonders (193, 28 kB), ai-params (211, 13 kB), diplomacy (244, 12 kB), civs (233, 5 kB) | 3 724 napisów, 417 kB; derived/*.json: 1 687 napisów, 108 kB — to głównie `meta/uwaga/zrodlo_web` (notatki deweloperskie), NIE tłumaczyć |
| renderer | etykiety 3D, tekst rasterowy | 141 literałów tekst (większość = klucze/etykiety debug; NIE_ZMIERZONO ile widocznych) |
| spike-gpu-embed | UI prototypu | 89 literałów (prototyp; poza zakresem lub na końcu) |
| testy | polskie oczekiwane teksty | engine/tests 5 834 literałów — NIE tłumaczyć (asercje parytetu), tylko zachować; zmieniać dopiero, gdy tekst staje się kluczem |

Kto składa tekst: dziś front składa większość (szablony z `${}`) z DTO liczbowych; silnik zwraca nazwy z danych (polskie klucze) i pojedyncze `reason` jako gotowy tekst. Docelowo: silnik zwraca kody/klucze + argumenty, front tłumaczy (jedno miejsce → brak zależności silnika od języka i brak wpływu na determinizm).

### 3.2 Szacunek liczby kluczy Fluent
- UI frontu: ≈ 2 600–2 900 komunikatów (2 877 unikalnych literałów; część to dwuczłonowe sklejki do połączenia, część już wspólna po deduplikacji; z odmianą liczebników przez selektory CLDR zmniejszy się liczba wariantów „tur/tury/turę”).
- Komunikaty/błędy silnika i mostu: ≈ 150–300 kluczy.
- Nazwy z danych: jednostki 75, budynki 43 + ~130 nazw poziomów, technologie 32, cywilizacje 15 + religie, cuda (19 + 15 państw + parkowane), ulepszenia terenu ≈ 70, surowce, tereny, epoki, ustroje, poziomy trudności ≈ 450–550 kluczy nazw.
- Długie opisy z danych (Historia/tekst/opis/tytuł): ≈ 1 800–2 200 napisów po 100–300 znaków (z 3 724 napisów większość to opisy) — to jest największy koszt TŁUMACZENIA (≈ 250–300 kB tekstu), nie kodu; kategoria „treść historyczna”, proponować osobny plik `content-*.ftl` i dopuścić fallback do PL do czasu akceptacji EN.
- Razem: ≈ 6 500–7 000 kluczy (z tego ≈ 3 000 „krótkich”, ≈ 2 000 długich opisów, reszta nazwy/komunikaty). Dokładność ±25%.

### 3.3 Kategorie
1. UI (etykiety, przyciski, tooltipy, panele) — front.
2. Nazwy z danych (jednostki, budynki, technologie, cywilizacje, cuda, surowce, tereny, epoki, ustroje, religie).
3. Opisy/treść historyczna z danych (długie).
4. Komunikaty błędów i odmowy z silnika/mostu (`reason`, błędy kontraktu).
5. Liczebniki i odmiana: PL ma 4 formy (one/few/many/other), EN 2; format liczb i dat (`toLocaleString('pl-PL')`), sortowanie nazw (`localeCompare`) → parametr języka, nie na sztywno.
6. Nazwy własne historyczne (pule nazw miast `city-names-pools.json`, 30 kB, pole `nazwa_pl`): zostają w danych jako nazwy własne; ewentualna lokalizacja = opcja późniejsza.

## 4. Infrastruktura

### 4.1 Wersje (sprawdzone na crates.io / npm 2026-12-21)
| pakiet | wersja | uwaga |
|---|---|---|
| fluent (Rust) | 0.17.0 (2025-05-23) | meta-crate |
| fluent-bundle | 0.16.0 (2025-05-22) | rdzeń; zalecany bezpośrednio |
| fluent-langneg | 0.14.2 (2025-10-24) | negocjacja języka (Rust) |
| unic-langid | 0.9.6 | identyfikatory języków |
| fluent-templates | 0.15.1 (2026-08-05) | statyczne ładowanie, więcej zależności (nie rekomendowany) |
| sys-locale | 0.3.2 (2024-11-01) | język systemu po stronie Rust (opcjonalny) |
| @fluent/bundle (npm) | 0.19.1 | TS |
| @fluent/langneg (npm) | 0.7.0 | TS |
| @fluent/syntax (npm) | 0.19.0 | tylko narzędzia (lint .ftl) |
Engine ma dziś tylko 4 zależności (serde, serde_json, tracing, civ-view-model) — nowa zależność tylko w osobnym crate, nie w rdzeniu.

### 4.2 Rekomendowana architektura
1. Rdzeń silnika pozostaje bez i18n i bez zależności od języka (determinizm). Silnik zwraca stabilne kody/klucze + argumenty.
2. Nowy crate `rust-port/i18n` (`civ-i18n`): `fluent-bundle 0.16` + `unic-langid 0.9` + `fluent-langneg 0.14`; zasoby wbudowane `include_str!("../locales/pl/*.ftl")` (bez zależności od systemu plików i od zasobów Tauri — odporne na instalator MSI/NSIS); `t(lang, key, args)`; fallback EN→PL-klucz→„⟦key⟧” z ostrzeżeniem w logu. Używany tylko w `src-tauri`/ewentualnie w logach/komunikatach błędów mostu.
3. Front: `@fluent/bundle 0.19.1` + `@fluent/langneg 0.7.0`, pliki `.ftl` ładowane przez Vite (`import pl from './locales/pl/ui.ftl?raw'`), helper `t(key,args)` + `onLanguageChange` do odświeżenia widoków (paneli jest ≈ 200: wymaga przerysowania, nie ma frameworka reaktywnego — rejestr „rerender hooks” albo przeładowanie okna po zmianie języka; do rozstrzygnięcia w INFRA-B).
4. Jedno źródło prawdy plików `.ftl`: `locales/<lang>/*.ftl` w korzeniu repo, kopiowane/linkowane do crate i frontu skryptem (analogicznie do `rust-port/assets`), żeby uniknąć rozjazdu.
5. Wybór języka: start = język systemu (`navigator.languages` w WebView; opcjonalnie `sys-locale` w Rust), `langneg` do {pl, en}, fallback EN; ekran startowy + Ustawienia; zapis w ustawieniach aplikacji (dziś ustawienia/stan w `localStorage`: perfReport, newGameFlow, saveLoadDialog, hud, main.ts, preBattle, buildStampToggle, sceneTimingReport; docelowo plik w katalogu konfiguracji Tauri przez komendę), NIE w sejwie gry (język nie może wpływać na odtwarzalność/wektory).
6. Ładowanie w Tauri: zasoby wbudowane w bundle frontu (frontendDist `frontend-v2/dist`, tauri.conf.json; brak `bundle.resources` — nie dodawać) → brak nowych ścieżek w instalatorze (MSI/NSIS).
7. Testy brakujących kluczy: (a) Rust: test, że zbiór kluczy `pl/*.ftl` == `en/*.ftl` (z wyjątkiem allowlisty „EN do akceptacji”) i że każdy klucz parsuje się bez błędów `FluentResource::try_new`; (b) Node: skrypt `tools/check-ftl.mjs` (@fluent/syntax): parytet kluczy, zmienne `$x` zgodne między językami, brak nieużywanych kluczy, statyczne wywołania `t('klucz')` ⊂ zbiór kluczy; (c) harness DOM: ten sam scenariusz „nowa gra” w PL i EN z asercją „brak tekstów ⟦klucz⟧”; (d) test PL-regresji: render PL po wyciągnięciu tekstów == snapshot przed.

## 5. PROJEKT PLAN-I18N.md (do wklejenia przez orkiestratora w dyspozycje/rust-port/PLAN-I18N.md)

```markdown
# PLAN-I18N — kod po angielsku i lokalizacja (Fluent), 2026-12-21

Źródło: R-CLAUDE-I18N-ROZPOZNANIE-20261221 (raport operatora, pomiary w nim). ECHO E właściciela z 2026-12-21.

## Zasady
1. Nowy kod: identyfikatory, komentarze, komunikaty logów i nazwy plików po angielsku. Nazwy z weba zachowujemy TYLKO jako `// web: <polska nazwa> (<plik:linia pinu>)` w komentarzu.
2. Teksty dla gracza tylko przez klucze Fluent (`locales/<lang>/*.ftl`); PL = dosłownie z weba; EN = szkic + akceptacja właściciela (`en` z flagą `# TODO-EN-REVIEW` do akceptacji).
3. Stare moduły na EN etapami, moduł po module, bajt w bajt (zachowanie, sejw, wektory, hashe niezmienione); każda zmiana nazwy pola serde dodaje `#[serde(rename = "<stare>")]`.
4. Język NIE wpływa na silnik ani na sejw. Sortowanie deterministyczne silnika zostaje niezależne od języka.
5. Klucze tożsamości w danych/sejwie (nazwy PL jednostek, technologii, cywilizacji) NIE są zmieniane; tłumaczone jest tylko wyświetlanie przez klucz `unit-<slug>`, `tech-<slug>`, `civ-<slug>` (slug = `stripDiacritics`).
6. Lint CI (KOD-EN-REGULA): na dodanych liniach w diff względem bazy PR odrzuca (a) ogonki w kodzie/komentarzach/literałach poza `locales/`, `tests/**/vectors`, `data/` i allowlistą, (b) identyfikatory zawierające polskie rdzenie ze słownika `tools/i18n/pl-stems.txt`, (c) nowe literały UI w TS poza `t()`; początkowo ostrzeżenie, po KOD-EN-REGULA-B twardy błąd.

## Kolejność tematów (A/B; jedna część naraz, B po integracji A)
| # | Temat | Część A | Część B | Zależności / kolizje |
|---|---|---|---|---|
| 1 | I18N-SLOWNIK | słownik PL↔EN dla ~450 nazw (jednostki, budynki, technologie, cywilizacje, cuda, surowce, tereny, epoki, ustroje, UI-rdzeń) + zasady stylu (tabela do akceptacji) | akceptacja właściciela (ABC) i zamrożenie słownika | brak; blokuje 6–8 |
| 2 | KOD-EN-REGULA | tools/i18n/pl-stems.txt, skrypt lint (tryb ostrzeżeń, diff-based), reguła w README/dispatchach | podpięcie do CI (rust-engine/frontend-v2) w trybie twardym dla nowych linii | brak kolizji; robić jako pierwszy kod |
| 3 | I18N-INFRA | A: crate `civ-i18n` (fluent-bundle 0.16, unic-langid, langneg, include_str!), `locales/pl+en`, testy parytetu kluczy | B: front `@fluent/bundle 0.19.1`, helper `t()`, odświeżanie widoków, `tools/check-ftl.mjs`, `npm run check` | niezależne od mapgen/AI (nowe pliki) |
| 4 | I18N-WYBOR-JEZYKA | A: model ustawień (plik w katalogu konfiguracji Tauri; komendy get/set), język systemu, fallback EN | B: ekran startowy + sekcja Ustawień, przerysowanie, test harness | po 3; front newGameFlow/mainMenu (kolizja z USTAW-*) |
| 5 | I18N-TEKSTY-UI | podział na paczki wg katalogów ui/ (cityPanel, diplomacy, hud/empire, newGame/menu, reszta) — codemod `tools/i18n-codemod.mjs` + nowa warstwa manifestu (p. R1) | kolejne paczki; liczebniki → selektory | po 1,3; kolizje z równoległymi zmianami tych samych plików frontu |
| 6 | I18N-TEKSTY-SILNIK | A: `reason`/błędy mostu → kod + argumenty (addytywne pole, CONTRACT_VERSION bez zmian), front tłumaczy | B: nazwy z danych → klucze `unit-/tech-/civ-/building-…`, treści długie do `content-*.ftl` | po 1,3,5; dotyka diplomacy.rs, bridge.rs, view-model (kolizja z TILE-YIELD-DTO, PM-DISPLAYNAME) |
| 7 | KOD-EN-MODULY | kolejne paczki wg p. „Kolejność przemianowania” | … | patrz niżej |
| 8 | I18N-TEST-PL-EN | harness newgame w PL i EN, brak ⟦kluczy⟧, snapshot PL == przed | CI | po 4,5,6 |

## Kolejność przemianowania (KOD-EN-MODULY), od najmniej ryzykownych
1. renderer/models (braz→bronze, kamien→stone, zelazo→iron, drewno→wood, p3b.rs; 784 id, prawie bez serde): paczki po katalogach.
2. view-model (81 id) + src-tauri (18) + client (27) — razem z TS `viewmodel/*` po obu stronach kontraktu (jeden temat, atomowo).
3. engine/src/domain w kolejności od modułów o najmniejszej liczbie polskich identyfikatorów (tier 1–10, 103 pliki, ≈ 400 id), potem tier 11–50 (59 pl.), na końcu tier >50 (29 pl., ≈ 2 800 id) w paczkach ≤ 10 plików.
4. engine/src/data/*.rs (2 430 id): mechanicznie, z `#[serde(rename)]` na każdym polu (kontrola: serializacja bajtowo identyczna).
5. engine/tests (3 959 id w 374 plikach): na końcu, razem z modułem, który testują; nazwy plików testów z polskim członem (81) przemianować dopiero na końcu.
6. Pliki modułów z polską nazwą (okolica.rs, zapis_loader.rs, turn_economy_inputs_podzial.rs, ai_zakup_jednostki.rs): ostatnie (176 testów ma `#[path]`).
Wstrzymanie (kolizje, aż do integracji): mapgen/* (53 pl., 226 id; tematy MAPGEN-M07C…E2, M08, M13, M18), ai_*/turn_*/playable.rs/bridge.rs (TURA-AI-A/B, SESJA-AI, USTAW-*), city_view/DTO (TILE-YIELD-DTO, PM-DISPLAYNAME).

## Bramki każdej paczki przemianowania
`cargo fmt --check`, `cargo clippy -D warnings`, `cargo test` (cały pakiet crate), porównanie hashy wektorów (bez zmian w plikach `*vectors*`/`fixtures`), `git diff` = tylko tokeny identyfikatorów (skrypt `tools/i18n/rename-check.mjs`: po zastosowaniu mapy rename do starego pliku wynik == nowy plik), brak zmian w `gra/`, test round-trip serde.

## Ryzyka
R1 Pinowane kopie weba (pin-manifest 426 plików): wyciągnięcie tekstów łamie `verify-pin-copies`. Rozwiązanie: codemod deterministyczny `pin → port` + manifest drugiej warstwy (sha256 pin, sha256 po codemodzie); weryfikator sprawdza, że codemod(pin) == plik.
R2 Nazwy-klucze (jednostki/technologie/cywilizacje po polsku) — nie zmieniać kluczy, tylko wyświetlanie.
R3 Wektory/hashe — zakaz regeneracji; rename tylko z `serde(rename)`.
R4 Dwa źródła `.ftl` (crate vs front) — jedno źródło + skrypt kopiujący + test parytetu.
R5 Odświeżanie ~200 paneli po zmianie języka — wariant minimalny: zmiana języka = przeładowanie widoku/aplikacji.
R6 Treści długie (≈ 2 000 opisów) — EN może długo być szkicem; fallback PL jawnie oznaczony.
R7 Równoległe tematy dotykają tych samych plików — przemianowanie tylko po integracji kolidujących tematów; reguła „nowy kod EN” działa od razu.
```

## 6. Dodatkowe dowody pomocnicze

- Skala „nowego kodu”: w ostatnich 120 commitach (rust-port + src-tauri, 100 plików, +23 077/−201 linii) w engine/src, view-model/src, src-tauri/src dodano 7 299 linii, z czego 11 z ogonkami (6 komentarzy, 3 literały, 2 kod); z 1 025 nowych deklaracji 7 (0,7%) ma polski rdzeń (`zloze`, `nakladka`, `ruch`) — czyli praktyka „nowy kod EN” już działa; lint głównie domknie słownik terminów z weba (zloze, nakladka, ruch, praca, …) i pilnuje komentarzy.
- Pliki wzorcowe wyników: /tmp/claude-0/s/652261097068/scratchpad/i18n-rozp/w/{before-crates.json,before-files.json,before-plids.json,ts-files.json}.

## 7. Pytania do właściciela (ABC; dla orkiestratora)

1. Pinowane kopie weba (frontend-v2/src/ui, 426 plików z manifestem bajtowym): zgoda na „drugą warstwę manifestu” (codemod deterministyczny + sha po codemodzie) zamiast bajtowej identyczności z pinem — (A) tak, codemod (zalecane: zachowuje dowód parytetu); (B) wyłączyć pliki z weryfikacji (tańsze, traci dowód); (C) trzymać kopie nietknięte i tłumaczyć w warstwie wyświetlania (nie wykonalne dla tekstów w literałach).
2. Klucze tożsamości (nazwy PL jednostek/technologii/cywilizacji w danych i sejwie): (A) zostają, tłumaczymy wyświetlanie przez slug (zalecane, zero ryzyka dla sejwów/wektorów); (B) wprowadzić nowe `id` slug w danych i migrację sejwu (duży koszt, osobny temat).
3. Zapis języka: (A) plik ustawień aplikacji w katalogu konfiguracji Tauri (zalecane); (B) `localStorage` (prostsze, zostaje jak dziś, ryzyko czyszczenia danych WebView).
4. Treści długie z danych (≈ 2 000 opisów): (A) EN po akceptacji partiami, do tego czasu fallback PL (zalecane); (B) blokować wydanie EN do pełnego tłumaczenia.
