# 10 — Operator r1 — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231
GOAL: Poz. 141 — komunikaty i błędy silnika widoczne dla gracza → klucze Fluent (Q76). Najpierw ustalić, co zrobiono w poz. 43 (R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224), i zmierzyć, co zostało (plik:linia).
RUNDA: 1/10

## ZMIANY / COMMIT

Baza: `e8a3b6a290`, gałąź `claude-wip/d5-teksty`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-teksty`.

Zmian w kodzie nie wprowadzono. Jedyny zapis tej rundy to ten raport w katalogu runu (`dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261231/10-operator-r1.md`), commitowany przez `git add` konkretnego pliku. Powód braku zmian w src: zakres poz. 141 jest zbyt duży na „małą” zmianę dozwoloną dispatchem (zob. sekcja „Pomiar PO" i propozycja podziału).

Kontekst poprzedniej rundy (poz. 43, D5-43): temat zamknięty 2026-12-24/31 w 5 rundach (FAIL w rundzie 5, wyczerpany limit). Otwarte zostały: F1 (`armyListHud` pokazuje surowe polskie identyfikatory typów jednostek w EN) oraz F2 (niezmierzone wykluczenie 96 pól poza zakresem). Dla pola klucza w UI istnieje mechanizm klucza PL-zależnego w `src-tauri/frontend-v2/src/ui/engineTextKeys.ts` (wartości w `tools/i18n-engine-values.json`); obejmuje on pola DTO macierzy cywilizacji (`statusReasonPl`, `statusLabelPl`, `paramLabel`), menu i nazwy cywilizacji/jednostek. Zdania składane ze zmiennymi (`{parametr}`) zostały w poprzedniej rundzie jawnie odłożone jako K3 dla D3/D6.

## TESTY

Brak zmian w `rust-port/engine/**` i w `src-tauri/frontend-v2/**`, więc bramki (cargo check/clippy/fmt, node tests, check-new-code-en) nie były uruchamiane w tej rundzie; nie zużyto też prywatnego `CARGO_TARGET_DIR` (nic do usunięcia). Sprawdzono `git status` (czysty przed zapisem raportu).

## POMIAR PRZED (kanały tekstu silnika widocznego dla gracza)

Wszystkie liczby: `rg` po `rust-port/engine/src` z pominięciem linii testowych; numery linii z tego samego stanu bazy `e8a3b6a290`.

Kanał 1 — linia statusu gry (`state.status`, `PlayableState.status`, `playable.rs:1149`): **13 przypisań** `state.status =` z polskim tekstem (korekta r2: było „11"; lista plik:linia):
- `domain/playable_movement.rs:516, 656, 689, 711, 749, 753, 893` (ruch, marsz, cel ataku; `:656` to stała `MARCH_NO_MOVEMENT_HINT`)
- `domain/playable.rs:2184, 2418, 2438, 3049, 3243` (np. `Wybrano jednostkę {}. Kliknij sąsiedni heks.`, `Tura {} rozpoczęta.`, `Dodano gracza testowego.`)
- `domain/playable/first_city.rs:149` (`Miasto {city_name} założone!`); stałe `REASON_SEA` / `REASON_MOUNTAINS` (`first_city.rs:48-49`) są zwracane jako błąd, nie jako `state.status`
- plus literał pola `playable.rs:1781` (`status: "Brak aktywnej sesji."`)
- Widoczność (r2): `PlayableState` ma `#[serde(rename_all = "camelCase")]` bez `skip` na `status` (`playable.rs:1131-1149`), więc pole jest serializowane do DTO; frontend-v2 nie czyta `state.status` jako tekstu; jedyny odczyt w Rust to `gpu3d/map_click.rs:290` → `Hint::of_march_stop` (dopasowanie prefiksu, zwraca klucz `mh-march-*`). Szczegóły w `12-obrona-r1.md`, zarzut 2.
- Nie zweryfikowano w tej rundzie, czy pole `status` trafia do frontu w ramce renderu; stąd status „do potwierdzenia” w pozycji 1 kolejki.

Kanał 2 — powiadomienia (`effects.notify`): 3 wywołania w `domain/general_quick_follow.rs:137, 146, 150` (`Brak dostępnego {genitive} do dołączenia.`, `Nie można wyznaczyć trasy do {genitive}.`).

Kanał 3 — uzasadnienia dyplomacji (`ProposalEvaluation::reject/accept`, pole `reason: String`, `diplomacy.rs:3032`): 66 wywołań, wszystkie w `domain/diplomacy.rs` (np. `Brak chęci do handlu`, `Brak wskazanego wroga`, `Trybut {} ¤/turę`, `Brakuje {} PW do uczciwej oferty pokoju`). Nie zweryfikowano w tej rundzie, które z 66 dochodzą do frontu (zakres odpowiedzi mostu dla dyplomacji).

Kanał 4 — pole `reason: Some(...)` (DTO / wyniki reguł): 39 miejsc: `diplomacy.rs` 14, `okolica/manual.rs` 12, `state.rs` 4, `recruitment.rs` 4, `pathfinding.rs` 3, `diplomacy_war_peace_profile.rs` 2. Przykłady: `diplomacy.rs:2354, 2409, 2446` (`Brak identyfikatora technologii`, `Brak wymaganych prerekwizytów/epoki: {id}`, `Brak klucza surowca`).
**Korekta (r2, zarzut 3 Evaluatora r2):** powyższe „39 miejsc: diplomacy.rs 14, okolica/manual.rs 12" NIE jest klasyfikacją tekstu. Z 39 miejsc 9 niesie polski tekst w miejscu `reason: Some(` (wąska metryka): `diplomacy.rs` 2354, 2370, 2383, 2409, 2446, 2454, 2468 oraz `diplomacy_war_peace_profile.rs` 643, 661 (miejsca `reason:`; literał tekstowy w liniach 644 i 662). **Korekta r3 (zarzut 3 Final Control r2):** liczba „9" NIE oznacza, że w `diplomacy.rs` jest tylko 9 polskich tekstów. `diplomacy.rs` ma 63 linie z polskim literałem w cudzysłowie (bez modułu `cfg(test)`); reszta jest w kanale 3 i kandydatach 5b (`18-k1-kandydaci-r3.tsv`). `okolica/manual.rs` (12) to identyfikatory snake_case, `state.rs` (4) to szablony z danych, pozostałe to enumy lub zmienne. Aktualna klasyfikacja: `12-obrona-r1.md`, sekcja „KANAŁ 4".

Kanał 5 — stałe i opisy błędów z polskim tekstem: `turn_economy.rs:1822` (`UNIT_RECRUIT_STOCK_ONLY_HINT`), `unit_replace_wiring.rs:23` (`UNKNOWN_NEW_TYPE_DETAIL`), `playable.rs:1781` (`Brak aktywnej sesji.`), `playable.rs:1971` (`Nie można założyć pierwszego miasta: {reason}`), `playable.rs:4242` (`Wymaga technologii`), `playable.rs:4599, 5873` (`Wojna z progu zaufania`), `mapgen/deposits.rs:175` (`Brak reguły złoża: {}`), `production_units.rs:152, 208, 211, 216, 2092`, `siege_capture_events.rs:229-300`, `siege_tactics_atk_b.rs:136`, `society_breakdown/breakdown.rs:125-141`, `trade.rs:1572`.

Kanał 6 — pola DTO z sufiksem `_pl` (tekst do wyświetlenia): `domain/civ_matrix.rs:922-925` (`status_label_pl`, `status_reason_pl`, `explanation_pl`, `difficulty_behavior_pl`) i `:955` (`blocked_reason_pl`). Te pola są już obsługiwane po stronie UI przez `engineTextKeys.ts` (klucz z PL) i z tego względu są poza „nowym” zakresem; `data/civilizations.rs:1340` (`nazwa_pl`) to dane, nie tekst pokazywany wprost.

Razem (kanały 1–5, bez kanału 6): około 130 miejsc z polskim tekstem w logice silnika, plus stałe i formaty w 183 plikach `.rs` zawierających polskie znaki (korekta r2: zmierzone `rg -l` po `rust-port/engine/src`, wcześniej „~186") (z tego większość to klucze serde i nazwy danych, nie komunikaty).

## POMIAR PO

Bez zmian kodu: stan po rundzie 1 jest identyczny z przed-stanem (0 miejsc przeniesionych do kluczy Fluent).

## K1 / K2 / K3

- K1 (lista pozostałych tekstów silnika widocznych dla gracza, plik:linia): **częściowo**. Podano kanały 1–6 z numerami linii dla kanałów 1, 2, 4 (wyliczenie) i 5 (przykłady), ale NIE podano pełnej listy 66 wywołań z kanału 3 ani pełnego wykazu z kanału 5; nie ustalono, które pola faktycznie dochodzą do frontu (dla kanałów 1, 3, 4).
- K2 (tekst PL bez zmian znak w znak, EN dodany): nie dotyczy (brak zmian).
- K3 (testy, check, clippy/fmt, check-new-code-en): nie dotyczy (brak zmian kodu); nie uruchamiano.

## BLOKADY

1. Zakres: poz. 141 obejmuje co najmniej ok. 130 miejsc w 5 kanałach, zmiana wymaga zmiany kontraktu mostu (kod + argumenty zamiast tekstu, zgodnie z opcją A z `R-CLAUDE-I18N-ROZPOZNANIE-20261221/raport-10-operator-r1.md:201`). To nie jest „małe” w rozumieniu dispatchu.
2. Nieustalone: czy `state.status` (kanał 1) i uzasadnienia dyplomacji (kanał 3) docierają do frontu w obecnym kontrakcie; bez tego nie wiadomo, które miejsca gracz faktycznie widzi.
3. F1 i F2 z poprzedniego tematu D5-43 nadal otwarte (lista identyfikatorów `armyListHud`, uzasadnienie wykluczeń); poz. 141 nie zamyka ich automatycznie.

Nie ma decyzji „spoza gry” ani rozstrzygnięcia z web wymagającego DECISION_REQUIRED w tej rundzie.

## RUNDY

1/10 (nie wyczerpano limitu).

## NASTĘPNY KROK

Operator r2 (ten sam ID, ta sama gałąź): (a) domknąć K1 — pełna lista plik:linia dla kanałów 1 i 3 z dowodem, czy pole dochodzi do frontu (ścieżka: bridge → viewmodel → UI, grep po nazwach pól i `status`); (b) zaproponować podział poz. 141 na pod-tematy według kanałów (np. kanał 3 dyplomacja, kanał 1 linia statusu, kanał 4 reason DTO, kanał 5 stałe), każdy z osobną allowlistą; (c) dopiero potem zmiany, jeden kanał na rundę. Propozycja podziału wymaga zgody orkiestratora (zmiana zakresu tematu).

## DEPLOY/PUSH: NIE WYKONANO

Brak push, merge, PR, zmian w `gra/`, `WERSJE.md` i deployu. Commit tylko w worktree tematu (gałąź `claude-wip/d5-teksty`).
