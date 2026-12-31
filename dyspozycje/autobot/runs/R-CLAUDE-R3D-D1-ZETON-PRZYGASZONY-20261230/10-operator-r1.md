STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ZETON-PRZYGASZONY-20261230
GOAL: Jednostka czekająca na odsłonięcie wygląda w porcie jak w webie (żeton 0,45, tabliczka czytelna) i pilnuje tego stała kontrola.
RUNDY: 1/10

## Wynik w skrócie

- Renderer portu **miał już** przygaszanie (`MapToken::apply_deferred_dim`, `rust-port/renderer/src/map_units/token.rs`; próg `DEFERRED_TOKEN_OPACITY = 0.45`, `map_units/consts.rs:133`). Założenie dispatchu, że go nie widać w kodzie, nie potwierdziło się. Brakowało sceny, ROI i testów przenoszenia stanu. `rust-port/renderer/src` bez zmian.
- Obraz portu dla żetonu przygaszonego zgadza się z webem (medium i high, progi bez zmian).
- **Luka poza allowlistą:** w działającej grze żeton nigdy nie będzie przygaszony, bo silnik ustawia `dimmed: false` na stałe (szczegóły w (b)).

## (a) Kiedy web przygasza i co (pin 07d2fbd72)

Kiedy:
- jednostka gracza (`city.ownerId === 0`) ukończona przy `endTurnInProgress` trafia do `deferredPlayerUnitRevealIds` (`main.ts:4518-4520`, `main.ts:39869-39871`);
- zbiór idzie jako 3. argument `unitRenderer.sync` (`main.ts:14553`);
- zdejmuje go `flushDeferredPlayerUnitReveals()` (`main.ts:15009-15012`), wołane po fazie AI (`main.ts:43776`); `main.ts:13988` czyści zbiór przy resecie stanu;
- sam renderer nie patrzy na właściciela: przygasza każde ID ze zbioru (`units.ts:6115-6177`).

| element | web | plik:linia | port |
|---|---|---|---|
| figurka (materiały `userData.mats`) | `min(baza, 0.45)`, `transparent` | `units.ts:474`, `6060-6086` | jest: `apply_deferred_dim` |
| łódź zaokrętowanej | przygaszona (materiały w `mats`) | `units.ts:5708-5758` | jest: `attach_embark_boat` śledzi materiały (`models/unit_core/category.rs`) |
| pierścień właściciela 0,42 | bez zmian (poniżej progu) | `units.ts:460-466`, `6008-6043` | jest |
| pierścień wojny 0,38 | bez zmian | jak wyżej | jest |
| tabliczka (z medalionem) | pełna | `unitStatPlate.ts:61`, `:768` (poza `mats`) | jest |
| odznaki Koszar i Kuźni, gwiazdki, gwiazda wodza | pełne | `unitUpgradeBadges.ts:66`, `unitVeteranBadges.ts:86` | jest |
| znaczek ×N, czaszka głodu, moneta deficytu (sprite'y) | pełne | `units.ts:467-470` | jest: poza `token_materials()` |
| obwódka wodza | pełna (poza `mats`) | `units.ts:6060-6086` (dotyka tylko `tokenMaterials`) | jest (test `token_signs_web.rs`) |
| cień figurki | brak cienia w webie | `units.ts` nie ustawia `castShadow` / `receiveShadow`; `gpu/effects.rs`, wiersz `unit:` | zgodne, nie ma czego przygaszać |
| scalanie statyczne części | przygaszony żeton zostaje nierozscalony | `units.ts:6114-6119` | port nie scala; kontrola kolejności rysowania przechodzi |

## (b) Czy stan odroczenia dociera do renderera

- DTO ma pole: `UnitViewDto::dimmed` (`rust-port/view-model/src/units.rs:44-45`). Renderer i droga okna (`MapScene::apply`) je czytają. Pole DTO poza allowlistą nie jest potrzebne.
- **Brakuje źródła:** `rust-port/engine/src/domain/render_frame.rs:659` ustawia `dimmed: false` (luka zadeklarowana w tym samym pliku, `:322-327`, powód „stan nie ma generałów ani dimmedUnitIds”).
- Do zrobienia w temacie silnika: stan trzyma zbiór ID jednostek gracza ukończonych w trakcie końca tury (dodanie jak `main.ts:4520` i `:39871`, zdjęcie jak `:15009`), a `render_frame.rs:659` ustawia `dimmed` według zbioru.
- Nie sprawdzałem, czy koniec tury w porcie w ogóle oddaje klatki między produkcją a końcem fazy AI. To trzeba sprawdzić w tamtym temacie, bo od tego zależy, czy przygaszenie będzie widać.

## ZMIANY/COMMIT

Commity `11786d34786a7bce4352bf8140906b99576d6a0b` i `fff6a40776b5897e46bf25afaf1976e59942da75` (HEAD), gałąź `claude-wip/d1-zeton-przygaszony`.

- `rust-port/renderer/tests/gpu_web_compare.rs`: scena `deferred_token` (na końcu listy) i jej funkcje (na końcu pliku). Cztery jednostki: pełna obok przygaszonej, przygaszona w wojnie, przygaszona zaokrętowana; wszystkie z odznakami i gwiazdkami. Strona Rust idzie przez `MapScene::apply`. Asercja na partiach: zmieniają się tylko materiały przygaszonych figurek i pierścieni, z progiem 0,45.
- `rust-port/renderer/tools/web_compare/entry.ts`: `UnitRenderer.sync` dostaje `sc.dimmed` (w pozostałych scenach `undefined`).
- `tools/web_compare/run.sh` (ROI_SCENES) i `.github/workflows/rust-renderer.yml` (krok high, 75 scen): wpisy na końcu list. `README.md`: nowa sekcja i liczba scen.
- `tests/map_units_tokens.rs`: dwa testy stanu materiału.
- `tests/gpu_units.rs`: test, że cache partii okna (`UnitBatchCache`) nadąża za przygaszeniem i jego zdjęciem.

## TESTY

### Pomiar PRZED (baza b5cfc5787)
`run.sh all`: medium rc 0 i high rc 0, po 74 sceny. Sceny `deferred_token` nie było.

### Pomiar PO
- `run.sh all`: medium rc 0 i high rc 0, po 75 scen, progi bez zmian.
- Kryterium 4: dla wszystkich 74 dotychczasowych scen w medium i high `rust.png`, `web.png`, `rust_lit.png` i `rust_dark.png` (tam, gdzie są) są identyczne bajtowo z bazą (`cmp`, 0 różnic).

Scena `deferred_token` (MAE / SSIM kadru po maskowaniu): medium 0,11 / 0,9956, high 0,34 / 0,9930.

| ROI, SSIM | medium: poprawnie | medium: NO_DIM | medium: DIM_PLATE | high: poprawnie | high: NO_DIM | high: DIM_PLATE |
|---|---|---|---|---|---|---|
| model@601 (pełny) | 0,9844 | 0,9844 | 0,9844 | 0,9789 | 0,9789 | 0,9789 |
| model@602 | 0,9947 | **0,8330** | 0,9759 | 0,9851 | **0,8323** | 0,9676 |
| model@603 | 0,9972 | **0,8269** | 0,9972 | 0,9888 | **0,8435** | 0,9888 |
| model@604 | 0,9926 | **0,8285** | 0,9897 | 0,9906 | **0,8374** | 0,9881 |
| plate@601 (pełny) | 0,9862 | 0,9862 | 0,9862 | 0,9885 | 0,9885 | 0,9885 |
| plate@602 | 0,9866 | 0,9829 | **0,7377** | 0,9854 | 0,9824 | **0,7345** |
| plate@603 | 0,9870 | 0,9831 | **0,6589** | 0,9809 | 0,9783 | **0,6545** |
| plate@604 | 0,9830 | 0,9776 | **0,6338** | 0,9853 | 0,9800 | **0,6355** |
| rc | 0 | 1 | 1 | 0 | 1 | 1 |

- Reguła przeciw samooszukiwaniu: we wszystkich negatywach **cały kadr przechodzi**, czerwone są tylko ROI. Bez ROI scena niczego by nie pilnowała.
- `WEB_COMPARE_DROP_OBJECT=1` (medium): rc 1, `model@601` 0,4082 i `plate@601` 0,2457.
- Klatki obejrzane (web, Rust, NO_DIM, DIM_PLATE obok siebie): web i Rust wyglądają tak samo, przygaszone figurki i łódź są półprzezroczyste, tabliczki pełne; w NO_DIM figurki są pełne, w DIM_PLATE tabliczki wyblakłe. Plik: `/tmp/claude-0/s/218333677448/scratchpad/tmp-zeton/grid.png`.

### Testy stanu (kryterium 2) i mutacje
Mutacje przywracane z kopii pliku.

| mutacja w źródle | czerwone testy |
|---|---|
| usunięta straż idempotencji (kumulacja) | 2 z 3 testów `deferred_*` |
| mnożnik zamiast progu | 2 z 3 |
| przygaszenie przechodzi na inne żetony | `…does_not_accumulate_or_leak_to_other_tokens` |
| przebudowany żeton nieprzygaszany | 3 z 3 |
| cache okna ignoruje zmianę drzewa (`list_cache.rs`, tylko na czas próby) | `unit_batch_cache_follows_the_deferred_dim` |

### Bramki
- `cargo test` bez cech: 858 passed, 0 failed, 2 ignored.
- `cargo test --features gpu` (`--test-threads=1`, `REQUIRE_GPU=1`): 1005 passed, 0 failed, 3 ignored. Po dodaniu testu cache osobno `gpu_units` 7/7 i `map_units_tokens` 19/19.
- clippy 1.100.1 `-D warnings` (oba warianty) rc 0; `fmt --check` rc 0.
- `cargo +1.88 check --locked --all-targets` (oba warianty) rc 0.
- `actionlint rust-renderer.yml` rc 0 (binarka ze scratchpadu, bez shellcheck).
- `check-web-compare-high.mjs` rc 0 (75/75).
- `bramki-przed-push.mjs` (szybkie, na commicie `11786d347`): 15 zielonych, 0 czerwonych, WYNIK „NIEPEŁNY”, bo skrypt nie znalazł `actionlint` w PATH (uruchomiony ręcznie, wyżej). Długie bramki zostają dla CI.
- `i18n-kod-en` na całym zakresie od bazy po drugim commicie: 0 trafień. `git diff --check` czysty.
- Bramki `src-tauri --features gpu3d` i `rust-port/client`: nie uruchamiane, bo `src` się nie zmienił.

## Uwagi

1. **ROI pierścieni usunięte przed commitem.** Pierwsza wersja sceny miała ROI na krawędziach pierścieni; dwa z nich były czerwone (`ring@601#left` 0,8911, po przesunięciu jednostek `ring@602#left` 0,8495). Wycinki pokazują, że pierścień jest identyczny, a różnica to 1-pikselowa linia na brzegu heksu i rzeki pod oknem ROI. Pierścienie nie są przygaszane (poniżej progu); ich opacity sprawdza asercja na partiach i test stanu, a w obrazie obejmuje je tylko metryka kadru. Progów nie zmieniałem.
2. Układ jednostek w scenie dobrałem po próbach (teren otwarty, żeton w kadrze).
3. Do pomiaru PRZED użyłem tymczasowego, odłączonego worktree na bazie (`tmp-zeton/base`), bo liczył równolegle z edycją. Po pomiarze usunięty. `npm ci` w `src-tauri/frontend-v2` na bramki; `node_modules` i `.target` usunięte.
4. Klatki i logi: `/tmp/claude-0/s/218333677448/scratchpad/tmp-zeton/` (`run/`, `log/`, `tgt-base/web_compare`, `tgt-after/web_compare`).

BLOKADY: brak dla zakresu rendererowego. Poza allowlistą: źródło `dimmed` w silniku (punkt (b)).
NASTĘPNY KROK: Evaluator (runda 1). Orkiestrator: temat silnika na `dimmedUnitIds` w `render_frame.rs`.
DEPLOY/PUSH: NIE WYKONANO
