STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-WYLOM-20261231
GOAL: Stan po wyłomie muru i po rozbiciu bramy (mur, palisada) wygląda w porcie jak w webie i pilnuje tego stała kontrola.
ZMIANY/COMMIT: oceniony a2a4544e820d53648eed915c61866f3678076d69 (claude-wip/d1-bitwa-wylom). Evaluator nie poprawiał kodu i nie commitował. Jedyny nowy plik to ten raport.
TESTY: wszystkie kryteria i bramki zmierzone samodzielnie, szczegóły niżej. Zielone.
BLOKADY: brak.
RUNDY: 3/10.
NASTĘPNY KROK: Final Control. Obrona niepotrzebna.
DEPLOY/PUSH: NIE WYKONANO

# Evaluator, runda 3

Pomiary w świeżym worktree na a2a4544e (usuniętym po pomiarach). Web z pinu 07d2fbd72 przez `build-web.sh` poza repo.

## Zakres diffu

- Diff względem bazy z dispatchu (ea830e908) ma 851 plików, bo zawiera scalenia wip. Własny wkład mierzę od merge-base z wip (1481635c9c): 34 pliki.
- W tych 34 plikach: `rust-renderer.yml`, `rust-port/renderer/tests/**`, `tools/web_compare/**`, katalog runu tematu oraz 13 plików raportów dwóch innych tematów (uwaga 1).
- `rust-port/renderer/src`, `gra/`, engine, view-model, client i `list_cache.rs`: zero różnic.
- Progi bez zmian. `compare.mjs` dodaje tylko opcję `cloudMask: false` per ROI (temat terenów).
- Zmiany rundy 3: scalenie 96355643a7, `aafcbaf60f` (cztery `chunks_exact(3)` na `as_chunks::<3>()` w `terrain_kinds.rs`), raport. Zmiana lintowa nie zmienia zachowania (przegląd kodu; sceny terenu przechodzą). Bajtowego porównania przed i po `aafcbaf60f` nie powtarzałem.
- Komentarze i nazwy w dodanym kodzie po angielsku; `i18n-kod-en` zielona.

## Kryteria końca

| Kryterium | Pomiar | Wynik |
|---|---|---|
| 1. Sceny po wyłomie i rozbitej bramie z ROI, `run.sh` medium i high rc 0, progi bez zmian | 3 sceny `battle_breach_*`: medium rc 0, high rc 0. ROI wyłomu: mur 10 (`gap@`, `tower@`, `rubble@`), brama 1 (`gate-gone`), palisada 11; wszystkie przechodzą. SSIM klatki 0.9843-0.9854 (medium), 0.9894-0.9907 (high); najgorszy ROI wyłomu 0.9755 (`gap@82`). Liczby zgodne z README i workflow | spełnione |
| 2. Test danych gruzu i ukrytych elementów | Porównanie strony (kafle przed i po, widoczne obiekty: geometria, kolor, cienie, macierz) przechodzi. Mutacje `dynamics.rs`: inne ziarno, segment nieukryty, brama nieukryta, brak gruzu, inny kolor, inny obrót; `battle3d_dynamics` i `repin3d_a3` czerwone w 12/12 przebiegach. Plik przywrócony, `git status` czysty | spełnione |
| 3. Negatywy czerwone | `no-rubble`, `rubble-seed`, `wall-kept`, `tower-kept`, `gate-kept`, medium i high: 20/20 rc 1, `frame=PASS roi=FAIL reference=PASS`. Z `WEB_COMPARE_BATTLE_DATA=1` (7 przebiegów, medium): 7/7 rc 1, różnice `objects` 28-1936 | spełnione |
| 4. Różnice naprawione w rendererze z pomiarem przed i po | Różnic nie ma, `src` bez zmian; pomiar przed i po bezprzedmiotowy | spełnione |
| 5. Dotychczasowe sceny bajtowo identyczne z bazą | Klatki `rust.png` 104 scen wip w medium i high, 1481635c9c wobec a2a4544e: 208/208 SAME, 0 DIFF | spełnione |
| Reguła przeciw samooszukiwaniu | Obejrzałem montaże high (web przed, web po, Rust przed, Rust po) dla 3 scen: segmenty, wieżyczki i brama znikają, gruz się pojawia, po obu stronach tak samo. Próba kontrolna: bundle weba bez wywołań `_breach*` daje `breach does not show` w 3/3 scenach (10, 1 i 11 ROI) | spełnione |

Bazą dla kryterium 5 jest merge-base z wip, nie ea830e908, bo wip zmienił od tamtej pory `renderer/src` niezależnie od tematu.

## Bramki

| Bramka | Wynik |
|---|---|
| `cargo +1.100.1 fmt --check` | rc 0 |
| `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`, bez cech i z `gpu` | rc 0, rc 0 |
| `cargo +1.88 check --locked --all-targets`, bez cech i z `gpu` | rc 0, rc 0 |
| `cargo test --locked -- --test-threads=1` | 874 zaliczone, 0 czerwonych, 2 pominięte |
| `cargo test --locked --features gpu -- --test-threads=1` | 1028 zaliczonych, 0 czerwonych, 3 pominięte, 0 linii `SKIPPED` |
| `run.sh all` medium i high | rc 0, rc 0; 112/112 scen w obu |
| `node tools/check-web-compare-high.mjs` | rc 0 (112 / 112 / 0 wyjątków) |
| `actionlint` 1.7.12 na `rust-renderer.yml` | rc 0 |
| `node tools/bramki-przed-push.mjs` (szybkie, po `npm ci` w frontend-v2) | 21 zielonych, 0 czerwonych, 0 niesprawdzonych |
| `git diff --check` | rc 0 |

Nie uruchamiałem testów `src-tauri` i `client` (gałąź nie zmienia `src` względem wip) ani długich bramek `--pelne`.

## Porównanie z raportami

Liczby Operatora (runda 3) i Final Control (runda 2) potwierdzają się. `run.sh all`, którego Operator w rundzie 3 nie uruchomił, przeszedł u mnie w obu jakościach. Licznik w README (uwaga Final Control z rundy 2) jest poprawiony na 112.

## Uwagi (żadna nie wymaga Obrony)

1. Gałąź niesie dwa tematy, których nie ma na wip: D1-TERENY-KOMPLET-20261231 (ostatni FC: PASS-WITH-NOTES) i D1-BITWA-POCISKI-20261231 (FC: PASS), przez `e521681e6`. Integracja tej gałęzi wciągnie je razem z ich raportami. Orkiestrator powinien traktować ją jako stos.
2. `origin/rust-port-wip/civ3-claude-20261220` jest już na f8f416132c. `git merge-tree` scala bez konfliktów; od merge-base wip nie zmienił `rust-port/renderer` ani `rust-renderer.yml`.
3. CI nie biegło na a2a4544e (commit niewypchnięty). Ostatni przebieg stosu (4da8eedaa): workflow renderera zielony, `web-compare` trwał około 34 minut przy limicie 45. Czerwony był tam tylko workflow narzędzi (`clean-test-binaries`), naprawiony później na wip.
4. `rust-port/renderer/tests/gpu_web_compare/battle.rs:914-917`: `breach_rois` pomija pustą część bez błędu. Taką regresję łapie porównanie danych strony.
5. ROI `rubble@74` na murze sam nie czerwienieje przy `no-rubble`. Scena jest czerwona przez `rubble@81`, `@73` i `@82`.
6. Informacyjnie dla właściciela: web otwiera dziurę w rzędzie lustrzanym względem gruzu (`battleScene.ts:4095`); port odwzorowuje to zgodnie z regułą "web rozstrzyga".

## Sprzątanie

Usunąłem swoje worktree (ocena i baza), `wt-wylom/.target` i katalog roboczy.
