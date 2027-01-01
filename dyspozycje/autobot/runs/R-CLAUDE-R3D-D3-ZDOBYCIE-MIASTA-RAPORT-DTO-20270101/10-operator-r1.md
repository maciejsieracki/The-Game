STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101 (D3-74)
GOAL: Raport zdobycia miasta (miasto przejęte, łup, strata, upadek państwa) z heksem do kamery dociera z silnika przez most, jak w webie (pin 07d2fbd72: gra/src/main.ts ok. 12760, gra/src/ui/cityCaptureNotice.ts ok. 59). Tylko dane, bez UI. Reguł zdobycia nie zmieniono.

ZMIANY/COMMIT: commit na gałęzi claude-wip/d3-zdobycie w worktree tematu (SHA w polu summary orkiestratora; patrz `git log -1`). Allowlista dotknięta:
- rust-port/engine/src/domain/city_capture_report_dto.rs (NOWY): DTO `CityCaptureReportDto` (kind, cityId, cityName, hex{q,r}, eliminatedCivLabel, rows, victimRows), `capture_report_kind`, `build_city_capture_report_dto`, testy jednostkowe w tym pliku (9 testów, w tym 4 scenariusze przez `apply_capture_without_battle`).
- rust-port/engine/src/domain/mod.rs: `pub mod city_capture_report_dto;`.
- rust-port/engine/src/domain/city_capture_apply.rs: pole `CityCaptureResultDto.report: Option<CityCaptureReportDto>` (pomijane gdy None), wypełniane w `apply_capture_to_map` (zdobycie po szturmie i bez bitwy) i w ścieżce kapitulacji (`SiegeCapitulation`), po `apply_record_city_capture_event`.
- rust-port/engine/tests/p6_zdobycie_miasta_b.rs: literał `dummy_out()` dostał `report: None` (wymagane przez nowe pole; bez tego clippy --tests nie przechodzi).
- src-tauri/frontend-v2/src/controller/bridgeTypes.ts: typy `CaptureReportRowDto`, `CityCaptureReportDto`.
- src-tauri/frontend-v2/src/controller/cityCaptureReport.ts (NOWY): dekoder `decodeCityCaptureReport(capture)` -> widok (rows/victimRows/hex/kind); `null` przy niezgodnym kształcie.
- src-tauri/frontend-v2/src/controller/cityCaptureReport.test.mjs (NOWY): 4 testy node:test.
- src-tauri/frontend-v2/src/controller/cityAttack.ts: ścieżka „zdobycie bez bitwy" pokazywała modal z `rows: []`; teraz przekazuje wiersze z dekodera.
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101/10-operator-r1.md (ten raport).
Poza allowlistą: nic. gra/ nietknięte, brak zmian WERSJE.md, playbook.json, render_frame.rs, render_payload.rs. Brak tools/i18n/kod-en-dopuszczenia.tsv (nowych kluczy i18n nie dodano).

TABELA K1 (pole powiadomienia -> reguła weba -> zapis Rust -> jest/brak):
| Pole | Reguła weba | Rust (silnik) | Stan |
|---|---|---|---|
| Rodzaj: zwykle / stolica / eliminacja | main.ts ok. 1718 `CityCaptureReportKind`; notice `eliminatedCivLabel` | `capture_report_kind` (eliminacja > stolica > zwykle), `CityCaptureReportDto.kind` | jest (dodane) |
| Nazwa miasta | notice ok. 233 `cityName` | `city_name` z `PlayableCity.name` | jest (dodane) |
| Heks do kamery („Wejdź do miasta") | main.ts ok. 12760 (`showCityCaptureNoticeDeferred`) | `hex{q,r}` z `city.position` | jest (dodane); konsument kamery poza tematem (D2) |
| Nagłówek ELIMINACJA! / Miasto zdobyte | notice ok. 233 | brak pola tekstu; rodzaj jest | częściowo: tekst po stronie UI |
| eliminatedCivLabel | notice opts | `eliminated_civ_label` z `plunder` | jest (dodane) |
| Ludność +N | main.ts ok. 1781-1800 | `build_city_capture_report_rows` (grupa przejete) | jest |
| Budynki +N | j.w. | j.w. | jest |
| Surowce magazynu (przejete, collapsible) | main.ts ok. 1805-1815, `EMPIRE_STOCK_RESOURCE_KEYS` | wiersze `city_stock` są; flaga `collapsible` NIE istnieje w `CaptureRow` | ZAMKNIĘTE w rundzie 2 (stan aktualny, patrz `14-operator-r2.md`, tabela K1 i `17-final-control-r2.md`): `CaptureReportRowDto.collapsible` w DTO (tylko gdy `true`), test `collapsible_flag_reaches_captor_and_victim_rows_by_position` |
| Złoto ze skarbca / Punkty nauki / Technologie / Moc | main.ts ok. 1826-1833 | wiersze łupu zwykłego (zerowe pomijane) i stolicy z `plunder.rows` | jest |
| Żywność ze spichlerza (eliminacja, limit pojemności) | main.ts ok. 1836-1848 | ścieżka eliminacji przez `plunder.rows` | jest po ścieżce; pozycji nie weryfikowano osobno |
| Łup: brak / przepadł (barbarzyńca) | main.ts ok. 1838-1840 | `build_city_capture_report_rows` | jest |
| Pula pracy (eliminacja przejęta / stolica przepadła) | main.ts ok. 1843-1870 | `plunder.rows` | jest po ścieżce |
| Utrata ludności (wiersz straty) | main.ts ok. 36222-36258 | `capture_pop_loss_report_row` | jest |
| Wiersze dla OFIARY (mirror) | main.ts ok. 1917 `mirrorCaptureReportRowsForVictim` | `victim_rows` (`mirror_capture_report_rows_for_victim`) | jest (dodane) |
| Karta WYDARZENIA (tylko łup) | main.ts ok. 1897 `captureReportShortLine` | `capture_report_short_line` w `siege_capture_events` | jest (silnik; dekoder TS nie używa) |
| Spectacle ekranu eliminacji (`eliminationSpectacleByLabel`) | main.ts ok. 12760 | brak (granica jawna w `siege_capture_events.rs`) | BRAK -> dług D6/UI |
| Teksty wierszy | CaptureReportRow.label/value po polsku w webie | polskie stringi w silniku, NIE klucze i18n | BRAK kluczy i18n (dispatch: „teksty jako klucze") -> dług |
| Brak zdobycia | warunek bramki | `report: None` (pole pomijane) | jest |

BRAKI DLA D6 (nazwane, nie ruszane; flaga `collapsible` zamknięta w rundzie 2, patrz tabela K1): (1) `eliminationSpectacleByLabel` w silniku; (2) klucze i18n zamiast polskich tekstów silnika; (3) rozstrzygnięcie wojny AI-AI przy zdobyciu (D-ZMA-7, już w kodzie jako błąd) — bez zmian.

KROKI:
1. Tabela K1: powyżej.
2. Dane w odpowiedzi mostu: `CityCaptureResultDto.report` trafia do `SiegeNoBattleCaptureDto.capture` i `SiegeBattleResultDto.capture` przez istniejący serde (camelCase). Dekoder TS: `decodeCityCaptureReport`; `cityAttack.ts` używa go w zdobyciu bez bitwy. Brak zmian w `bridge.rs` i w `tests/bridge_contract.cjs` (test kontraktu JSON dla nowego pola nie dopisany — LUKA K2, patrz niżej).
3. Testy: zwykle (hex 4,5, rows „Ludność +N", victim_rows), ostatnie miasto (kind eliminacja, eliminated_owner_id = ofiara), zdobycie przez AI miasta gracza (zyski w rows -> straty „−N" w victim_rows, tone loss), brak zdobycia (Err, brak raportu, właściciel bez zmian).
   Mutacja: w `capture_report_kind` usunięto pierwszeństwo eliminacji -> test `kind_eliminacja_last_city_wins_over_capital` CZERWONY (8 pass / 1 fail); plik przywrócony z kopii, 9/9 zielone.

TESTY (dokładne wyniki):
- cargo +1.100.1 test -p civ-engine --lib: 290 passed, 0 failed.
- cargo +1.100.1 test -p civ-engine --test bridge_contract --test suite_g07: OK (exit 0).
- cargo +1.100.1 clippy -p civ-engine --lib --tests -- -D warnings: OK.
- cargo +1.100.1 fmt --check: OK (po rustfmt na dotkniętych plikach).
- cargo +1.88.0 check --locked -p civ-engine: OK (MSRV).
- frontend: npm ci (własny worktree) OK; tsc --noEmit: OK; npm run check: OK; node --test cityCaptureReport.test.mjs: 4/4; cityAttack.test.mjs: 21/21.
- git diff --check 0654e2fa14: OK.
- tools/bramki-przed-push.mjs --base 0654e2fa14 --cel-cargo (szybkie bramki): ZIELONE: git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-grupy-testy, engine-inputs-clippy. CZERWONA: frontend-v2-testy-node (1 test z 1012).
- Czerwony test: `src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72` (`PL: header, pl-PL date and build stamp`) wymaga `Data: \d{2}\.\d{2}\.\d{4}`, a pl-PL formatuje dzień 1. miesiąca bez zera wiodącego: `Data: 1.01.2027`. Dzisiejsza data UTC to 2027-01-01. Plik NIE leży w allowlistcie i nie dotykamy go. Zależność od daty, nie od tego tematu.
- Nie uruchomiono (długie, wg planu bramek; poza K4 wprost): engine-clippy/engine-testy pełne, gpu3d, bridge-contract-cjs, client, src-tauri-clippy; tylko CI. Uruchomiono ich części (clippy lib+tests, --lib, bridge_contract, suite_g07).
- Natywna aplikacja Tauri nie była uruchamiana (zgodnie z dispatchem).

BLOKADY:
- Bramka frontend-v2-testy-node czerwona przez test poza allowlistą (data-zależny, patrz wyżej). Do decyzji właściciela: (a) ponowne uruchomienie bramki w innym dniu miesiąca albo (b) rozszerzenie allowlisty o ten test (poprawka regexu na `\d{1,2}`).
- LUKA K2: brak wpisu w `tests/bridge_contract.cjs` dla pola `report` (test kontraktu JSON). Dane przechodzą przez serde i są sprawdzone testem jednostkowym `dto_json_is_camel_case_and_omits_absent_optionals` oraz testem dekodera TS, ale nie przez kontrakt mostu.
- Luki dla D6 wymienione w sekcji KROKI/BRAKI.
- Commit trailer: wg dispatchu bez nazwy modelu.

RUNDY: 1/10 (runda 1 wykonana w całości; otwarte: K2 bridge_contract i decyzja o bramce czerwonej)
NASTĘPNY KROK: decyzja właściciela w sprawie czerwonego testu daty (a/b); potem runda 2 tematu: wpis `report` do tests/bridge_contract.cjs (K2) i ponowna pełna bramka. Następnie Evaluator/Final Control. Nie integrować, nie pushować.
DEPLOY/PUSH: NIE WYKONANO
