# RAPORT EVALUATORA r1 — R-CLAUDE-R3D-D1-SCENY-JAKOSC-NISKA-20261230

STATUS: PASS-WITH-NOTES

DOMAIN: GAME

TEMAT: R-CLAUDE-R3D-D1-SCENY-JAKOSC-NISKA-20261230 (D1 RENDERER, poz. 58)

GOAL: reprezentatywne sceny mapy w jakości low wyglądają w porcie jak w webie i pilnuje tego stała kontrola.

Werdykt: brak wady w zakresie tematu, Obrona niepotrzebna. Kryteria 1-5 zmierzone samodzielnie. Uwagi niżej są poza zakresem albo poza allowlistą.

## ZMIANY/COMMIT

Oceniany `2882bd3678216e3861cb6a2d48e68cf60d36f77a`, diff względem bazy `91c8e5ac4`, przeczytany w całości: `.github/workflows/rust-renderer.yml`, `00-dispatch.md`, `tests/gpu_web_compare.rs`, `tools/web_compare/{README.md,entry.ts,run.sh}`. Wszystko w allowliście. `rust-port/renderer/src/**`, `compare.mjs` (progi), `gra/`, engine, view-model i client bez zmian. Evaluator nie commitował.

## TESTY (własny worktree, commit 2882bd367)

| pomiar | wynik |
|---|---|
| Kryterium 1: polecenie kroku CI low, 16 scen | rc 0, wszystkie w progach, 73 s przy zbudowanej binarce |
| `all` w low | rc 0, 71/71 (66 klatek `quality=Low`, 1 `Medium`, reszta to `battle_*`) |
| `all` w medium / high | rc 0, 71/71 / rc 0, 71/71 |
| Kryterium 5: wyjścia Rust, testy i narzędzia z bazy wobec HEAD | medium 219 plików, high 235 plików; różni się tylko `clouds_low/scene.json` (nowy blok `lowQuality`); wszystkie PNG identyczne bajtowo |
| `cargo +1.100.1 fmt --check`, clippy `-D warnings` bez cech i `gpu` | rc 0 |
| `cargo test --locked --all-targets -- --test-threads=1` | 858 passed, 0 failed, 2 ignored |
| to samo `--features gpu` | 1003 passed, 0 failed, 3 ignored, 0 linii SKIPPED |
| `cargo +1.88 check --all-targets --features gpu` | rc 0 |
| `actionlint` na workflow | rc 0 |
| `check-web-compare-high.mjs` | rc 0 (71/71) |
| `node --test` narzędzi | 118 pass, 0 fail |
| `rust-testy-po-lint.mjs` | 0 naruszeń |
| `bramki-przed-push.mjs` (szybkie) | brak czerwonych; wynik NIEPEŁNY (długie i tylko-CI nieuruchomione, rc 2) |
| `check-new-code-en.mjs --base 91c8e5ac4`, `git diff --check` | 0 trafień / czysto |

Bramek `src-tauri` i `client` nie uruchamiałem (`src` bez zmian).

### Kryterium 2: low po obu stronach

- Log strony we wszystkich scenach z listy CI: preset `robloxLite true, antialias false, pixelRatioMax 1, shadows false`, 0 świateł z cieniem, 14 chmur, wybrzeże lite 148 / pełne 0 (`large` 3945, `rivers` 194).
- Tabela (a) sprawdzona w pinie: `mapRenderStyle.ts:114-160`, `newGameMapDefaults.ts:175-179`, `scene.ts:1608, 1625-1681, 2532-2537, 2754, 3074-3075`, `robloxCity.ts:278`. `_improvementDetailQuality` jest tylko zapisywane. Las, góry i wzgórza idą w roblox ścieżką instancji, która nie czyta `lite`. Nie znalazłem pominiętej różnicy low.
- Obejrzane klatki (Rust medium / web low / Rust low) dla terrain, shore, coast, rivers, cities, units: low po obu stronach wygląda tak samo, medium ma więcej chmur i paski wody.
- Twierdzenie (b.2) powtórzone: web low wobec Rust medium pada na terrain, fog, clouds, coast, shore, a przechodzi na rivers, cities, units i obiektach. Liczby zgodne z raportem Operatora.

### Kryterium 3: negatywy

- `WEB_COMPARE_LOW=medium` (8 scen), `full-coast` (4), `full-clouds` (4), `shadows` (2), `msaa` (2): każdy rc 1, każda scena czerwona na `checkLowQuality`.
- `WEB_COMPARE_WRONG_CLOUDS=1` i `WEB_COMPARE_DROP_OBJECT=1` (coast, cities, units) w low: nadal czerwone.
- Mutacje `src` (cofnięte kopią pliku): low bez lite, `pixel_ratio_max 2.0` w low, 15 chmur zamiast 14: test danych FAIL oraz (przy teście danych oznaczonym `#[ignore]` tylko na czas pomiaru) strona web FAIL. Pełna wysokość pasków w lite (`coast_geometry`): test danych FAIL; sama strona web przechodzi, bo liczy instancje względem geometrii portu. Łapią to test danych i testy jednostkowe `terrain/coast.rs`, więc to nie luka.

### CI

Job `web-compare` trwa dziś około 13-18 min przy limicie 45 (trzy ostatnie zielone przebiegi), nowy krok dodaje około 2 min. Artefakty low obejmuje istniejący glob `target/web_compare/*/*`. Merge z bieżącym `origin/rust-port-wip/civ3-claude-20261220` bez konfliktów (`git merge-tree`). Sam workflow na CI nie był uruchamiany.

## Uwagi (nie dla Obrony)

1. Narzędzia poza allowlistą nie znają low: `tools/web-compare-podsumowanie.mjs` (`QUALITIES`; Operator to zgłosił) oraz `tools/web-compare-lokalnie.mjs:45-46` (`KNOWN_QUALITIES = ['medium','high']`, więc `WEB_COMPARE_JAKOSCI=low` jest odrzucane; tego raport Operatora nie wymienia). Propozycja: osobny temat.
2. Scena `units`: tabliczka jednostki przy (447,290) ma w webie złoty rozdzielacz (213,176,92), a w porcie ciemny piksel (24,34,27). Tak samo w medium i low, w high obie strony są równe (119,105,60). To różnica sprzed tego commita, niezależna od jakości low, a jej naprawa zmieniłaby klatki medium (wbrew kryterium 5). Progi jej nie łapią. Propozycja: osobny temat.

BLOKADY: brak.

RUNDY: 1/10.

NASTĘPNY KROK: Final Control.

DEPLOY/PUSH: NIE WYKONANO.
