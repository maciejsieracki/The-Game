# 12 Obrona r1 — R-CLAUDE-D5-KOD-EN-BLOKADA-20261224

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-BLOKADA-20261224
GOAL: nowa linia kodu lub komentarza po polsku czerwieni CI, a działy nie dostają fałszywych blokad (linie wniesione scaleniem i linie z gałęzi kandydata nie są liczone autorowi scalenia).
ZMIANY/COMMIT: baza `a2cc6d72f651cbffd6cf0e473e08c06b98f19e84`, gałąź `claude-wip/d5-kod-en-blokada`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-blokada`. Commit kodu obrony: `72e7be58f` (poprawka zarzutu 1 i 2, testy). Ostatni commit gałęzi: commit tego raportu (SHA w polu `commit` wyniku). Zmienione pliki (allowlista): `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`, `tools/bramki-przed-push.map.json`, `tools/bramki-przed-push.test.mjs`, `runs/R-CLAUDE-D5-KOD-EN-BLOKADA-20261224/12-obrona-r1.md`. Nie zmieniono `gra/`, `DZIALY.md`, kodu działów, `WERSJE.md`, workflow `code-language.yml`. Plik `11-evaluator-r1.md` pozostaje nieśledzony (nie jest częścią tej obrony).

TESTY (wykonane w worktree tematu po poprawkach):
- `node --test tools/i18n/check-new-code-en.test.mjs`: 69/69 zielone (było 66; dodane: „B5 English words with a Polish stem are not hits”, „B5 Polish stems next to the English exclusions still hit”, „B7 local run: the current branch is the own branch…”).
- `node --test tools/bramki-przed-push.test.mjs`: 45/45 zielone (było 44; dodany „B7: the local i18n gate has the same mode, fallback and work-branch candidates as the CI lint step”).
- Mutacje (kopia pliku, przywrócona): bez domyślnej gałęzi własnej test B7 czerwieni (0/1); bez `--base-candidate` w mapie test parzystości czerwieni (0/1).
- `node --test tools/cargo-locked-check.test.mjs`: 18/18; `node tools/cargo-locked-check.mjs`: naruszeń=0.
- `actionlint -no-color .github/workflows/code-language.yml`: OK (workflow niezmieniony).
- `git diff --check`: czysto.
- Samokontrola kontrolą w trybie blokującym na zakresie `a2cc6d72..72e7be58f` z flagami CI: 0 trafień, 112 linii dodanych w 3 plikach, 3 dopuszczone znacznikiem z powodem.
- Cargo: nie uruchamiano (zmiany nie dotykają Rust); `CARGO_TARGET_DIR` nie powstał.
- Pliki tymczasowe (`/tmp/claude-0/s/978716030049/scratchpad/kod-en/`, `…/b7/`) poza worktree.

BLOKADY: brak blokad technicznych. Jedna decyzja merytoryczna (zarzut 2, część bazy), patrz niżej.

## Zarzut 1 — PRZYJMUJĘ

Dowód przyczyny (plik:linia, `tools/i18n/check-new-code-en.mjs` przed poprawką, linia 124): podciągi `brak`, `bitw`, `armi` dopasowywały angielskie słowa. Próba na wzorcach: `// Brake power is computed per army…` → `Brak`; `export const brakePowerArmy = (armies) => armies * 2;` → `brak`; `export const bitwiseMask = 0xff;` → `bitw`; `TextureFilter.LinearMipmapLinear` → `arMi` (granica `linear|Mip`); `ArmIkKit` → `armi` (ArmIK). Zarzut Ewaluatora był trafny także w części, której nie wymienił: `ArmIK` (`armik`, `sjarmik`, `kzarmik` i pochodne) i `linearMipmapLinear` przez granicę słowa. Sugerowane `armi(?!es|mip)` nie wystarcza: w `LinearMipmapLinear` po `armi` idzie `pmap`, nie `mip`. Użyte wykluczenia:

- `bitw(?!ise)`, `brak(?!e|ing)`, `armi(?!es|k)`, `(?<!line)armi` (linia 126 w `check-new-code-en.mjs`, cytat: `…|bitw(?!ise)|brak(?!e|ing)|…|kolejn|(?<!line)armi(?!es|k)|zasieg|miast)/i`).

Poprawka komentarza z pomiarem B5: usunięte zdanie „0 of 160 sampled matches were not Polish” (błędne); w komentarzu podano liczby z pomiaru poniżej.

Pomiar (drzewo `a2cc6d72`, zakres kontroli: pliki śledzone w `rust-port/`, `src-tauri/`, `tools/`, `.github/` o rozszerzeniach `.rs .ts .tsx .mjs .js .sh .yml`, bez `EXCLUSIONS.paths`: 2206 plików, 851 406 linii; metoda: linia liczy się raz, gdy regułą znaleziono dopasowanie; skrypt w `/tmp/claude-0/s/978716030049/scratchpad/kod-en/measure-b5.mjs`):

- przed poprawką: 22 837 linii trafionych (1568 różnych tokenów);
- po poprawce: 22 317 linii trafionych (1481 różnych tokenów);
- usunięte: 520 linii, 87 różnych tokenów, 536 wystąpień. Wszystkie 87 tokenów jest angielskich, np. `brake`, `brake_phase`, `brake_power_army`, `diplomacy_tick_war_brake`, `armies`, `enemy_armies`, `getarmies`, `openarmies`, `armik`, `armikkit`, `sjarmik`, `linearmipmaplinear`, `bitwise`, `split_into_war_armies`, `brakets` (z `brakeTs`).
- Próbka trafień: 120 linii co 185. trafienie z listy wersji pośredniej (22 319 trafień, sprzed ostatniej zmiany lookbehind, która usuwa tylko dopasowania w `linearMipmap…`; próbka: `/tmp/claude-0/s/978716030049/scratchpad/kod-en/sample-new.json`), ocenione ręcznie: 120 z 120 to polskie słowa lub identyfikatory po polsku (np. `rust-port/engine/src/domain/turn_economy_empirefood.rs:306` `let koszt_armii`, `rust-port/engine/tests/p6_m07a_walk.rs:36` „brak przypadkow”, `src-tauri/frontend-v2/src/ui/hoverDetailDock.ts:3` „brak mountu”). Przy 0 błędach w 120 górna granica (95 %) to ok. 2,5 %, poniżej progu 1 na 20 z B5.

Przykłady linii fałszywych (przed → po):
- `// Brake power is computed per army, see the linear interpolation below.` → przed: trafienie `Brak`; po: brak trafienia.
- `export const brakePowerArmy = (armies) => armies * 2;` → przed: `brak`; po: brak trafienia.
- `export const bitwiseMask = 0xff;` → przed: `bitw`; po: brak trafienia.
- `const filter = TextureFilter.LinearMipmapLinear;` → przed: `arMi`; po: brak trafienia.
- `const kit = ArmIkKit;` → przed: `armi`; po: brak trafienia.

Przykłady linii prawdziwych (nadal trafienia):
- `// brak wpisu w tabeli` (`brak`);
- `// Obsluga armii` (`armi`);
- `// bitwy` (`bitw`);
- `let koszt_armii = military_food(owner_id);` (`rust-port/engine/src/domain/turn_economy_empirefood.rs:306`, `armi`).

Testy: `B5 English words with a Polish stem are not hits` (pięć angielskich linii, `json.hits` puste); `B5 Polish stems next to the English exclusions still hit` (`bitwy`, `armii`, `brakuje` → słowa `bitw`, `armi`, `brak`). Polskie formy w ciele testu mają znacznik `i18n-allow` z powodem (dane testowe).

Uwaga o liczbach Ewaluatora (491 z 17 440): nie odtworzyłem tych liczb. Ta sama liczba plików (2206) daje u mnie 22 837 trafionych linii i 520 usuniętych; nie ustaliłem, czy 17 440 to inna jednostka (np. inny zakres lub zliczanie dopasowań bez linii). Podaję liczby wyżej z opisaną metodą.

Uwaga o raporcie Operatora: zdanie „160/160 polskie, 0 pomyłek” w `10-operator-r1.md` pozostaje w tym pliku bez zmian (raport Operatora nie należy do allowlisty obrony). Trzeba je poprawić w rundzie Operatora r2 na liczby z tej tabeli.

## Zarzut 2 — PRZYJMUJĘ (flagi i gałąź własna); CZĘŚĆ BAZY — DO DECYZJI CZŁOWIEKA

Wykonane:
- `tools/bramki-przed-push.map.json` (polecenie `i18n-kod-en`): `["node","tools/i18n/check-new-code-en.mjs","--mode","error","--base","{BAZA}","--fallback-base","origin/main","--base-candidate","refs/remotes/origin/rust-port-wip/civ3-*"]` — tryb, fallback i kandydat jak w CI (`.github/workflows/code-language.yml:68-73`).
- `tools/i18n/check-new-code-en.mjs`: gdy nie podano `--own-branch` ani `LANG_LINT_OWN_BRANCH`, gałąź własna to bieżąca gałąź (`currentBranchOf`, `runCli`); CI podaje ją z GitHub, więc semantyka jest ta sama. Mapa nie może przekazać nazwy gałęzi, bo `bramki-przed-push.mjs` nie należy do allowlisty; dlatego ustawienie domyślne jest w checkerze.
- Test parzystości `B7: the local i18n gate has the same mode, fallback and work-branch candidates as the CI lint step` (`tools/bramki-przed-push.test.mjs`): parsuje krok CI i polecenie z mapy i porównuje `--mode`, `--base-candidate`, `--fallback-base` (CI: `origin/$DEFAULT_BRANCH`, mapa: `origin/main`), sprawdza, że CI podaje `--own-branch "$OWN_BRANCH"`, a mapa nie, i że rozbieżność bazy jest opisana z powodem.
- Test `B7 local run: the current branch is the own branch when no --own-branch is given` (`tools/i18n/check-new-code-en.test.mjs`); mutacja potwierdziła, że czerwieni bez domyślnej gałęzi.
- Opis rozbieżności w mapie (`rozbieznosci` dla `code-language.yml`) przepisany: flagi są zgodne, różnica dotyczy bazy.

Pomiar (repozytorium tymczasowe `/tmp/claude-0/s/978716030049/scratchpad/b7/repo`: M0 na main, wip `rust-port-wip/civ3-claude-20261220` z polską linią W1, main z polską linią P-main; `origin/*` ustawione przez `update-ref`). Wynik kontroli (exit kod):

| gałąź | przed zmianą, lokalnie (stara mapa) | po zmianie, lokalnie (polecenie z mapy) | CI-równoważne (zerowa baza, fallback main, kandydaci wip, own = gałąź) |
|---|---|---|---|
| dev1: od wip (W1 polska, D1 angielska) | 0 | 0 | 0 |
| dev2: od main (P-main polska w main, D2 angielska) | 1 | 1 | 0 |
| dev3: własny polski commit od M0 | 1 | 1 | 1 |
| dev4: własny polski commit na wip | 1 | 1 | 1 |

Wnioski:
- Scenariusz z zarzutu („commit wip odcięty do dev, lokalnie exit 1”) nie odtwarza się przy poleceniu z mapy: mapa używa `--base` = merge-base HEAD z `origin/rust-port-wip/civ3-claude-20261220` (`bramki-przed-push.mjs`, `resolveBase`), nie merge-base z main. Ewaluator podał bazę z main, która nie jest bazą mapy. Ustalenie „wynik lokalny ≠ CI” jest prawdziwe, ale dla innej gałęzi (dev2).
- Po zmianie flag zostaje rozbieżność dev2: lokalna baza to merge-base z wip, więc polska linia w main, na której stoi gałąź, jest liczona jako własna. CI nowej gałęzi bierze fallback (main) i nie liczy jej. Usunięcie rozbieżności wymaga innej reguły bazy lokalnej: (a) zerowa baza z kandydatami i fallbackiem, jak w CI dla nowej gałęzi, co obejmuje też już wypchnięte commity istniejących gałęzi i zmienia zakres kontroli przed pushem; albo (b) baza z upstreamu gałęzi (`@{upstream}`), co wymaga zmiany `bramki-przed-push.mjs` (poza allowlistą). Obie zmieniają zakres bramki, więc wybór należy do orkiestratora.
- Dlatego B7 jest spełnione dla flag i gałęzi własnej, a nie spełnione dla bazy.

Raport Operatora oznacza B7 jako spełnione (`10-operator-r1.md`); ta obrona nie zmienia tego pliku. Do poprawy w r2 (Operator): B7 → „częściowo, baza do decyzji”.

## Pozostałe kryteria (stan po obronie)

- B1–B3, B6, B8: bez zmian wobec Ewaluatora (testy zielone).
- B4: tabela „NAJPIERW” (20 scaleń na wip i 10 gałęzi -fc) NIE została powtórzona w tej rundzie. Poprawka tylko zawęża dopasowania (lookahead/lookbehind), więc nie dodaje trafień; dla tych zakresów zero fałszywych blokad nadal wymaga pomiaru Operatora/Ewaluatora na nowym kodzie.
- B5: zob. zarzut 1. Próbka 120/120 polskich; wykluczenia obejmują ustalone angielskie tokeny.
- B7: zob. zarzut 2 — częściowo, baza do decyzji.
- B9: NIE WYKONANO (CI po pushu, poza zakresem agentów).

## Decyzja wymagana (DECISION_REQUIRED)

Orkiestrator wybiera regułę bazy lokalnej bramki i18n-kod-en:
1. zerowa baza z kandydatami i fallbackiem (jak CI dla nowej gałęzi; zmienia zakres kontroli przed pushem, także dla już wypchniętych commitów);
2. upstream gałęzi (`@{upstream}`; wymaga zmiany `tools/bramki-przed-push.mjs`, poza allowlistą tego tematu);
3. zostawić merge-base z wip i przyjąć rozbieżność dev2 opisaną w mapie.

## RUNDY: 1/5 (obrona r1); ostatni werdykt Ewaluatora: FAIL (ustalenia 1–2)

NASTĘPNY KROK: decyzja orkiestratora o regule bazy (zarzut 2, część bazy). Potem Operator r2 poprawia `10-operator-r1.md` (zdanie o B5 i status B7) i wykonuje wybraną regułę; Evaluator r2 i Final Control.

DEPLOY/PUSH: NIE WYKONANO

Uwaga do atrybucji commitów: trailer `Co-Authored-By` ustawiono na `Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z aktualną instrukcją atrybucji sesji, a nie na `Claude <noreply@anthropic.com>` z dispatchu (dispatch nie ma tu pierwszeństwa nad instrukcją sesji).
