STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-P3-DANE-PIN-20261231
GOAL: Każdy plik danych JSON pinu 07d2fbd72 ma w porcie odpowiednik zgodny treścią albo udokumentowany, sprawdzony powód, dlaczego go nie potrzeba.
ZMIANY/COMMIT: oceniany cb2ef0053e (gałąź claude-wip/d6-p3-dane). Evaluator nie zmieniał kodu i nie commitował; ten raport jest niezacommitowany.

## Zakres i allowlista
Diff samego tematu (od wip scalonego w gałąź, 725f892ea7^2..cb2ef0053e): 62 pliki, wyłącznie rust-port/engine/** i katalog runu. Allowlista zachowana. locales bez zmian netto. Diff a1175ba4c..HEAD (1093 pliki) zawiera scalone prace wip, nie są częścią oceny. git diff --check czysto.

## Ustalenia do naprawy

1. storage-caps.json nie został zregenerowany, choć jest to jawne kryterium (dopisek D6 po r4 pkt a i dopisek przy poz. 67).
   - Pomiar: gen-round4.mjs (runs/R-RUSTPORT-P3-19-FLATTEN-MULTIPLIERS-Q1) na `git archive 07d2fbd72 gra/data`. Z 9 porównanych tabel 8 jest równych (bez meta), storage-caps.json jest różny.
   - rust-port/engine/data/derived/storage-caps.json ma surowce_bonus_na_magazyn_epoki = 500 (x mnożnik ery) i meta pin_web edb8fb56. Pin nie ma już klucza magazyn_bonus_surowce_na_budynek (generator daje null). Ma magazyn_bonus_surowce_proc_na_budynek = 0.2, czyli 10000 / 20000 / 40000 (tak liczy silnik, turn_economy.rs ok. linii 1384-1394).
   - Raporty r5 i r6 o tym nie wspominają. Runtime tabeli nie czyta (tylko test derived_values.rs:709), więc zachowanie gry się nie zmienia.
   - Poprawka: generator liczący jak pin (kopia w allowliście, np. przy testach silnika; PIN na sztywno), regeneracja storage-caps.json, asercja wartości w teście.

2. Nowe linie tematu po polsku: bramka CI code-language.yml będzie czerwona.
   - Polecenie: `node tools/i18n/check-new-code-en.mjs --mode error --base $(git merge-base origin/rust-port-wip/civ3-claude-20261220 HEAD) --head HEAD`. Wynik: exit 1, 32 hit(s), 108 ostrzeżeń. Reguła jest w gałęzi (25752064e jest przodkiem HEAD).
   - Linie z błędem (pod rust-port/engine/):
     src/domain/turn_economy_resources.rs: 49 50 54 57 165 166 167 195 392 393 402 403 421 422 810;
     tests/p6_turn_econ_res_pipeline.rs: 98 99 134 536 597 603 649;
     tests/p3_dane_pin.rs: 1 4 6 51;
     src/domain/playable.rs: 1269 1270;
     tests/p6_adv_city_econ_pipeline.rs: 29 334;
     src/domain/siege_battle_apply.rs: 1780;
     src/domain/turn_economy_inputs_trade.rs: 67.
   - Poprawka: przetłumaczyć na angielski bez zmiany działania (albo i18n-allow z powodem dla danych gry), potem checker z exit 0.

## Kryteria (pomiar własny, świeży worktree detached, usunięty po pracy)

| Kryterium | Wynik |
|---|---|
| Tabela 41 plików (`git show 07d2fbd72:gra/data/X` i cmp) | 26 zgodnych bajtowo, 3 różne (resources, society-params, tech), 12 brak. Zgodne z raportem r6. |
| 3 różne = tylko pola id; 5 tabel derived = wartości pinu | gen_manifest.py --check exit 0 |
| Strażnik p3_dane_pin czerwienieje | mutacja tech.json, combat-params.json, derived/war-allin-params.json: FAIL za każdym razem; pliki przywrócone |
| cargo fmt --check (engine, client, src-tauri) | OK |
| suites/generate.py --check | OK |
| engine `cargo test --locked --no-fail-fast` | 5954 passed, 0 failed, 10 ignored (pełny przebieg na cb2ef0053e; operator nie powtórzył go po 0db8d1ccfc) |
| client | 293 passed, 0 failed |
| src-tauri (lavapipe) | 437 passed, 0 failed, 14 ignored |
| frontend-v2 node --test (pliki *.test.mjs z git) | 975 testów, 967 pass, 1 fail, 7 skipped. Fail to perf-report-pl-en „PL: header, pl-PL date and build stamp”; temat nie zmienia frontendu, przyczynę (data 1.01) przyjmuję za raportem, nie uruchamiałem na bazie |
| cargo clippy | NIE ZMIERZONO |
| Wektory q4, q6, empirefood, imp | pole pin = 07d2fbd72; generatorów nie uruchamiałem ponownie |

## Weryfikacja zmian logiki względem weba
- Korupcja: lista 6 budynków zgodna z economy.ts:1237.
- Bonus morski tylko z Portem: zgodne z trade-routes.ts computeSeaTradeBonusIncomeByCity / cityHasPort.
- Brąz: podgląd i advance zgodne z turn-economy.ts (dwie ścieżki) i converters.ts (wiersze epok, zbiór foundry = 3).
- Milicja: parametry z danych; odczyt odnowy idzie przez siege_inputs_from_playable; warunek „cała Milicja polegla” zgodny dla bitwy z listą ocalałych. Dodatkowa próba: militia_regen_at_turn przeżywa round-trip serde PlayableState (tymczasowa asercja, cofnięta).
- combat-params, ui-params, terrain-improvements, ai-params: bajtowo = pin.

## Uwagi (bez obowiązku naprawy w tej rundzie)
- ui-params ma teraz auto_build_enabled w katalogu, więc kreator frontend-v2 (newGameFlow.ts:2220) zacznie pokazywać wiersz „Automatyzacja budowy” jako wyłączony, z notą o braku obsługi. Wcześniej wiersz był pomijany. Raport r6 nie opisuje tej widocznej zmiany; warto ją dopisać i zgłosić D2/D5 (poz. 65 wymaga uzgodnienia widoku). Nie sprawdzałem w przeglądarce.
- Poz. 65 „wartości z kreatora dochodzą do silnika” pozostaje niespełnione. Operator opisał to jawnie; w playable nie znalazłem konsumenta auto-budowy ani wymuszonych wojen epoki. Pozycja do rejestru.
- Integracja: bieżący origin/rust-port-wip/civ3-claude-20261220 jest 320 commitów przed gałęzią; merge-tree pokazuje konflikt w rust-port/engine/src/domain/siege_battle_apply.rs.

BLOKADY: brak.
RUNDY: 6/10.
NASTĘPNY KROK: Obrona/Operator: ustalenia 1 i 2, potem ponownie checker języka, testy engine i Final Control.
DEPLOY/PUSH: NIE WYKONANO
