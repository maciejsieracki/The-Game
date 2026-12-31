# 15 — Evaluator r2 — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231
GOAL: Poz. 141 — komunikaty i błędy silnika widoczne dla gracza → klucze Fluent (Q76). Runda 2: weryfikacja korekt Final Control (pkt 1–8 z 14-operator-r2.md) i kryteriów K1–K3 z dispatchu.
RUNDA: 2/10
OCENIANY COMMIT: 8e15eae8f836880a9f0a669dedf2d5200c75e602 (gałąź claude-wip/d5-teksty)

## ZMIANY / COMMIT (weryfikacja allowlisty)

- `git diff --stat e8a3b6a290 8e15eae8f8`: 4 pliki, wszystkie w katalogu runu `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231/` (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, 14-operator-r2.md). Zakres = allowlista (katalog runu). Brak zmian w `rust-port/**`, `src-tauri/**`, `locales/**`, `gra/`.
- 11-evaluator-r1.md nie jest w commicie (nieśledzony; zgodnie z raportem Operatora).
- Zmiany kodu: brak, więc K2 i bramki K3 (cargo check/clippy/fmt, node tests, check-new-code-en) nie dotyczą. Nie uruchamiano cargo; nie tworzono CARGO_TARGET_DIR.

## TESTY (własny pomiar w świeżym worktree `eval-2-TEKSTY-SILNIK-20261231-r2`, HEAD = 8e15eae8f8)

Potwierdzone liczby i miejsca:
- Kanał 1: 13 przypisań `state.status =` w `rust-port/engine/src` poza testami (playable_movement.rs:516, 656, 689, 711, 749, 753, 893; playable/first_city.rs:149; playable.rs:2184, 2418, 2438, 3049, 3243) — zgodne. Plus literał `status: "Brak aktywnej sesji."` w playable.rs:1781 — zgodne.
- Serializacja: `PlayableState` (playable.rs:1131-1149) ma `#[serde(rename_all = "camelCase")]` i `pub status: String` bez `skip` — zgodne. `gpu3d/state_event.rs:125` otwiera `#[cfg(test)] mod tests` — zgodne z korektą r2 pkt 4 (linia 167 jest w teście). Odczyt Rust `gpu3d/map_click.rs:290` → `Hint::of_march_stop` — zgodne.
- Kanał 2: `general_quick_follow.rs:137, 146, 150` wywołania `effects.notify` — zgodne. Jedyna implementacja `GeneralQuickFollowEffects` to `MockEffects` w `rust-port/engine/tests/p6_repin_wojna_2_generals.rs:372` — zgodne. Wniosek o braku produkcyjnego wywołania potwierdzony.
- Kanał 3/4: `ProposalEvaluation::(reject|accept)` = 66, `reason: Some(` = 39 — liczby zgodne.
- Stałe: `FIRST_CITY_START_REVEAL_DENIED` w `domain/player.rs:91` i `domain/start_reveal.rs:36` (duplikat) — zgodne. `KEY_PROG_WZROSTU` (economy_city_params.rs:48, wartość „próg_wzrostu_wspolczynnik”) i `ZDROWIE_AI_PARAM_KEY` (diplomacy_war_peace_profile.rs:55, wartość „dyplomacja_zdrowie_armii_pokój”) to klucze danych, nie tekst dla gracza — korekta „wycofane” jest merytorycznie poprawna.
- Polskie znaki: `rg -l` po `rust-port/engine/src --type rust` = 183 — zgodne.
- Dowód konsumenta `BridgeError.message` (bridge.rs ~1047-1049) — zgodne z opisem.
- Kanał 5b: lista w 12-obrona-r1.md (sekcja KANAŁ 5b, ok. 33 linie kandydatów [TEKST]/[DANE]/[DEV]/[ID]) jest niekompletna, co sam Operator przyznaje (14-operator-r2.md pkt 1).

## USTALENIA

1. [K1 niespełnione — kanał 5 i 5b] Dispatch K1 wymaga pełnej listy pozostałych tekstów silnika widocznych dla gracza (plik:linia) oraz tego, co przeniesiono. Operator sam stwierdza, że lista literałów błędów/hintów/message jest niekompletna (14-operator-r2.md:24, BLOKADY 2), a widoczność per literał nie jest ustalona dla większości kandydatów [TEKST] z 12-obrona-r1.md (sekcja KANAŁ 5b, m.in. domain/siege_sortie.rs:136-221, domain/improvement_build.rs:1216-1800, domain/trade.rs:1572-1586, domain/diplomacy_locks.rs:260-323, domain/city_capture_apply.rs:2308-2339, domain/pathfinding.rs:2460, domain/negotiation_prune.rs:139, domain/siege_capture_events.rs:176,238). Dispatch nie dopuszcza „Gdy nic nie zostało" przy niedomkniętej liście, a tu coś zostało. Oczekiwana poprawka w rundzie 3 (ta sama gałąź, bez zmian kodu): (a) dla każdego kandydata [TEKST] ustalić widoczność (konsument w bridge/viewmodel/UI, plik:linia dowodu) albo jawnie oznaczyć „nieustalone" z powodem; (b) wykaz kompletny metodą z KANAŁ 5b, z uwzględnieniem literałów wieloliniowych (słowo kluczowe w innej linii niż literał); (c) jeśli nie da się domknąć bez parsera AST, wpisać to do BLOKADY jako K1 niedomknięte, a nie jako „częściowo wykonano" w sekcji ZMIANY.
2. [Sprzeczność w raporcie obrony] 12-obrona-r1.md:12 deklaruje „PRZYJMUJĘ — K1 uzupełnione. Kompletne listy plik:linia po kanałach", podczas gdy 14-operator-r2.md:24 i 12-obrona-r1.md:258 mówią, że lista kanału 5b i wykaz kanału 5 są niekompletne. Oczekiwana poprawka: usunąć słowo „Kompletne" w 12-obrona-r1.md:12 albo zmienić na zgodne z pkt 1 i sekcją 5b.
3. [Nieaktualny kanał 4 w raporcie Operatora r1] 10-operator-r1.md nadal podaje kanał 4 jako „39 miejsc: diplomacy.rs 14, okolica/manual.rs 12 ..." i przykłady bez klasyfikacji. Korekta obrony (12-obrona-r1.md:16, :210): tylko 9 miejsc niesie polski tekst (diplomacy.rs 2354, 2370, 2383, 2409, 2446, 2454, 2468; diplomacy_war_peace_profile.rs 643, 661), a okolica/manual.rs to identyfikatory. Oczekiwana poprawka: adnotacja w 10-operator-r1.md albo w 14-operator-r2.md (pkt listy korekt), że kanał 4 jest skorygowany w 12-obrona-r1.md.
4. [Nieweryfikowalna liczba 98] 12-obrona-r1.md:258 podaje „98" jako wynik filtra, ale wypisana lista 5b to ok. 33 linie [TEKST]/[DANE]/[DEV]/[ID]. Oczekiwana poprawka: jednoznacznie napisać, że 98 to surowe trafienia filtra przed klasyfikacją, i podać liczbę klasyfikowanych kandydatów [TEKST] osobno (nit).

## POTWIERDZONE (bez zastrzeżeń)

- Allowlista: tylko katalog runu; brak zmian kodu; K2 i K3 nie dotyczą.
- Kanał 1 jako tekst dla gracza: do frontu nie dociera jako tekst (TS nie czyta `state.status` jako komunikatu; jedyny odczyt Rust to dopasowanie prefiksu w gpu3d/hint.rs). Wniosek Operatora uzasadniony.
- Kanał 2: martwy kod produkcyjny (brak implementacji produkcyjnej), wniosek uzasadniony.
- Pkt 7 (podział 141a–d, allowlista gpu3d) jest zgodny z dispatchem: „Zmiany w src silnika tylko gdy konieczne i małe; inaczej raport". Operator nie zgłosił DECISION_REQUIRED bez podstawy; nie jest to pytanie „jak w webie".

## RUNDY

2/10 (limit nie wyczerpany). Werdykt FAIL wraca do Operatora z tym samym ID; Obrona do pkt 1–4.

## NASTĘPNY KROK

Runda 3: Operator domyka K1 (pkt 1–2 powyżej), koryguje sprzeczność w 12-obrona-r1.md:12 oraz kanał 4 w raporcie r1 (pkt 3), wyjaśnia 98 (pkt 4). Bez zmian kodu, chyba że K1 wymaga klasyfikacji widoczności przez czytanie, nie zmiany. Potem Evaluator r3 i Final Control.

## DEPLOY/PUSH: NIE WYKONANO

Brak push, merge, PR, zmian w `gra/`, `WERSJE.md`, deployu i commitu. Ten raport zapisany jako plik nieśledzony w worktree tematu (`/tmp/claude-0/s/978716030049/scratchpad/wt-teksty/dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231/15-evaluator-r2.md`). Worktree oceny `eval-2-TEKSTY-SILNIK-20261231-r2` usunięty po weryfikacji.
