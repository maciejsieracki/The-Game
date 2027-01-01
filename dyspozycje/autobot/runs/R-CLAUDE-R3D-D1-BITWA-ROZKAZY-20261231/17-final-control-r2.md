# Final Control, runda 2/10: R-CLAUDE-R3D-D1-BITWA-ROZKAZY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-ROZKAZY-20261231
GOAL: Strzałki rozkazów mają w porcie ten sam kształt, kolor i kolejność rysowania co w webie (pin 07d2fbd72) i pilnuje tego stała kontrola.
ZMIANY/COMMIT: stan 066347e1f1d69599962cdcaac53929b3ed89d2ff (claude-wip/d1-bitwa-rozkazy). Final Control nie zmieniał kodu i nie commitował. Merge-base z bazą a26134d5affa = a26134d5affa; z origin/rust-port-wip/civ3-claude-20261220 = 88f2424bc3. Zakres tematu (diff HEAD względem automatycznego scalenia wip 88f2424bc3 i wież afa576ab67) mieści się w allowliście: rust-renderer.yml, renderer/src (battle/orders.rs tylko komentarz, gpu/battle.rs), renderer/tests, tools/web_compare, katalog runu. list_cache.rs i compare.mjs (progi) bez zmian.
BLOKADY: brak
RUNDY: 2/10
NASTĘPNY KROK: integracja przez orkiestratora. Próbne scalenie z aktualnym wip 0c53b96a53 (git merge-tree) przeszło bez konfliktów; bramek na wyniku tego scalenia nie uruchamiałem.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

Brak zarzutów i odpowiedzi, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca (pomiar na 066347e1f1)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a. Sceny z każdym rodzajem strzałki, ROI na każdą; run.sh medium i high rc 0, progi bez zmian | `WEB_COMPARE_SCENES=all run.sh`: medium rc 0, 124 sceny, 124 RESULT PASS; `WEB_COMPARE_QUALITY=high` rc 0, 124 RESULT PASS. Sceny battle_orders (ruch, atak, atak-marszem, te same zakolejkowane, krótka), battle_orders_preview (podgląd ruchu), battle_orders_target (podgląd ataku). 29 ROI strzałek PASS w obu jakościach; 18 strzałek, każda ma co najmniej ROI trzonu. Progi MAE 8 / BAD 12 / SSIM 0.9 | spełnione |
| K1b. Każdy ROI czerwienieje po usunięciu strzałki | Usuwałem po jednej wszystkie 18 strzałek (`WEB_COMPARE_DROP_LABEL`). high: compare.mjs klatki Rust bez strzałki względem klatki web, 18/18 ROI tej strzałki FAIL, najniższe MAE 8.44 (order@11 w target). medium: 13 przez run.sh i preview@13 z target przez run.sh, ROI FAIL; 4 pozostałe z target bezpośrednim compare.mjs (MAE 8.71 do 20.14), FAIL | spełnione (uwaga 1) |
| K2. Test danych: geometria, kolor, kolejność zgodne z webem | `cargo test --features gpu`: order_arrow_shapes_and_colours_match_web i draw::order_arrow_draw_order_matches_web ok. Fikstura odtworzona z kodu web pinu (gen_orders.ts, three 0.169.0): sha256 645cba81... identyczne, `sha256sum -c MANIFEST.sha256` 3x OK. Mutacje portu (szerokość trzonu 0.34 na 0.35; grot 0.24 na 0.25; atak-marszem w kolorze ruchu): każda daje rc 101 | spełnione |
| K3. Negatywy czerwone: brak strzałki, zły kolor, zła kolejność | brak: jak K1b; zły kolor (`order-color`): ROI strzałek FAIL w 3 scenach, medium i high; zła kolejność (`order-reversed`): preview ROI order@11 i preview@11 FAIL (medium i high), target FAIL (medium na kontroli kolejności strony, high na ROI, MAE 10.05); battle_orders nie ma podglądu, więc PASS jest tam oczekiwany. Z `WEB_COMPARE_BATTLE_DATA=1`: kolor FAIL (objects), kolejność w preview FAIL (order arrows, 4 różnice), usunięcie FAIL (draw order) | spełnione |
| K4. Różnice naprawione w rendererze z pomiarem przed i po | Przed (źródła bazy gpu/battle.rs, testy HEAD): test kolejności FAIL (move-preview); preview: 4 różnice w arrowDraw, ROI order@11 i preview@11 MAE 14.67 FAIL; target: 2 złe pary kolejności, te same ROI MAE 9.78 FAIL. Po: wszystko PASS, te ROI MAE 0.00 i 0.27 (medium). Kształt i kolor były zgodne już przed (test kształtu ok na źródłach bazy) | spełnione |
| K5. Dotychczasowe sceny medium i high: klatki identyczne bajtowo z bazą | Baza = pełne drzewo automatycznego scalenia wip 88f2424bc3 i wież afa576ab67 (2236f8a958), osobny worktree; `cmp` rust.png z klatkami HEAD: medium 121/121 identyczne, high 121/121 identyczne | spełnione |

Kryteria niemierzalne: brak.

## Dodatkowe wymagania dispatchu

- NAJPIERW (własna weryfikacja): web `_makeOrderArrow` :11374; ruch i atak-marszem :11527-11531; atak :11533-11537; zakolejkowane :11526 (styl podglądu 0.38); podgląd ruchu :11619-11647; podgląd ataku :11594-11617; wywołanie z kursora :12137-12138. Port: make_order_arrow (units.rs:1232), refresh_queued_order_visuals (:1406), update_order_preview (:1522). Okno gry ich nie wywołuje (grep src-tauri/src bez trafień; tryb ręczny nieprzeniesiony, `ManualModeNotPorted`), co README mówi wprost.
- Reguła przeciw samooszukiwaniu: obejrzałem klatki web i Rust trzech scen (medium), strzałki się zgadzają; wynik ROI po usunięciu w K1b.
- Kod: kolejność węzłów = kolejność tworzenia (Scene::push tylko dopisuje), więc order_by_creation (gpu/battle.rs:174) odpowiada `a.id - b.id` three.js; dotyczy wyłącznie gałęzi orderLines.

## TESTY (bramki)

| bramka | wynik |
|---|---|
| renderer cargo fmt --check | rc 0 |
| renderer cargo test (bez cech, --test-threads=1) | 878 passed, 0 failed, 2 ignored |
| renderer cargo test --features gpu (--test-threads=1) | 1033 passed, 0 failed, 3 ignored |
| cargo +1.100.1 clippy --all-targets -D warnings (bez cech, gpu) | rc 0, rc 0; bez allow chunks_exact_to_as_chunks |
| run.sh all medium / high | rc 0 / rc 0, po 124 sceny |
| src-tauri clippy gpu3d / test --features gpu3d --lib | rc 0 / 476 passed, 0 failed, 14 ignored |
| rust-port/client cargo test | 299 passed, 0 failed |
| cargo +1.88 check --locked --all-targets (renderer gpu, src-tauri gpu3d) | rc 0, rc 0 |
| actionlint 1.7.12 (z shellcheck 0.12.0), shellcheck-sledzone, shellcheck run.sh | rc 0 |
| check-web-compare-high.mjs | rc 0 (124 w SCENES, 124 w kroku high) |
| bramki-przed-push.mjs --plan i bramki szybkie | czerwonych brak; actionlint i shellcheck-sledzone "NIE SPRAWDZONO" z braku shellcheck w PATH, uruchomione osobno (wiersz wyżej) |
| check-new-code-en (base 88f2424bc3) | 0 trafień, 4 ostrzeżenia (fragment "BITW" z ID tematu) |
| git diff --check 88f2424bc3..HEAD | rc 0 |

## Uwagi (nie wymagają poprawki przed integracją)

1. rust-port/renderer/tools/web_compare/README.md:3048 mówi, że `WEB_COMPARE_DROP_LABEL` daje FAIL obu ROI każdej strzałki. W battle_orders_target dla order@11, order@12, preview@11 i preview@12 `run.sh` kończy się wcześniej, na kontroli kolejności rysowania strony ("web render failed"), i ROI nie są liczone. Negatyw jest czerwony, a ROI faktycznie czerwienieją (zmierzone bezpośrednim compare.mjs), więc nieprecyzyjny jest tylko opis tego, na czym run.sh pada.
2. Zapas progu jest mały dla order@11 pod preview@11 w battle_orders_target: MAE po usunięciu 8.44 (high) i 8.71 (medium) przy progu 8. Renderowanie llvmpipe jest tu powtarzalne; zmiana kamery lub jasności terenu w tej scenie może wymagać ponownego pomiaru negatywu.
3. Dwie niebieskie strzałki leżące dokładnie na sobie i groty pod więcej niż jedną warstwą nie mają pokrycia ROI (opisane w teście i README); pierwsze pokrywa test danych, drugie mają ROI trzonu.

Worktree Final Control i katalogi target usunięte.
