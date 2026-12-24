# DISPATCH R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223 (dział D3 SILNIK-DTO, pozycja 25)
RUNDA: 1/5. DATA: 2026-12-23. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: HAIKU/high na wszystkich etapach (nie-3D).
WYZWALACZ: przydział orkiestratora (ZADANIA-DZIALOW.md, D3 poz. 25, z tabeli montażu D2-21 wiersz 22); zwolnił się slot po D3-4.
BAZA: e8aefbbc07286b963c82e5f733b2193b66e0a208 (wip).

## KONTEKST (wstępny odczyt, do potwierdzenia)
- Web pin 07d2fbd72: gra/src/game/unit-card-stats.ts (`unitCardCombatDisplay`, `effectiveMaxHp`, `roundCardStat`), gra/src/main.ts:33134 (`unitCardCombatFor`: z których pól definicji), wywołania :6939, :14484, :25702, :25727.
- Pułapka z weba: weaponDamage i piercing skaluje WYŁĄCZNIE premia weterana; atak, obrona, HP, szarża i pocisk pełna premia (budynki + weteran); pancerz osobna premia pancerza.
- Front ma gotowe typy: src-tauri/frontend-v2/src/viewmodel/types.ts:1262 (`UnitCardCombatDisplayDto`), :1291 (`UnitCardBadgesDto`) i strukturę je zawierającą ok. :1320. W Rust typu karty nie ma.
- Silnik ma cegiełki: domain/combat.rs:708-793 (premie budynków), domain/unit_health.rs:158 i :182 (HP, weteran), domain/unit_power.rs:154 (`field_power`).
- Wzór komendy na żądanie: `GetFieldPower` i `GetTileYield` w engine/src/bridge.rs (addytywne, bez StateChanged, CONTRACT_VERSION bez zmian).

## NAJPIERW
Stan PRZED (testy z BRAMKI) i tabela: każde pole karty w webie -> źródło (linia) -> pole typu frontu -> skąd ma je silnik albo „silnik nie ma”. Zasięg i ruch: ustal z weba, czy i skąd bierze je karta. Szukaj w docs kontraktu P5-0 §6.8, jeśli jest w repo.

## GOAL
Front dostaje z silnika, dla wskazanej jednostki, treść karty jednostki (atak, obrona, HP, pancerz, obrażenia, przebicie, szarża, pocisk, zasięg, odznaki) o wartościach bazowych i efektywnych identycznych z webem.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela pól z liniami jest w raporcie; pola, których stan silnika nie niesie, są wymienione jako kandydaci D6, a nie zastąpione cichą wartością.
2. `UnitCardDto` w view-model i jedna komenda odczytu w moście (wzór GetFieldPower): stan bez zmian, brak StateChanged, nieznane id odrzucone; zmiana kontraktu tylko addytywna.
3. Kształt JSON zgodny z istniejącymi typami frontu (nazwy pól co do znaku); różnice opisane, typ frontu uzupełniony tylko o to, czego brakuje.
4. Wartości zgodne z webem: wektory wygenerowane przez uruchomienie kodu weba z pinu (git show do scratch), co najmniej: jednostka bez premii, z premią budynków, weteran, budynki+weteran, premia pancerza, jednostka strzelająca, zaokrąglenie do 0,1. Te same premie co w walce silnika: bez drugiej kopii wzoru premii.
5. Test przez most: karta jednostki z prawdziwej sesji; jednostka obcego gracza i jednostka niewidoczna we mgle: zachowanie jak w webie (ustal z kodu weba; jeśli web nie rozstrzyga, opisz i zgłoś, nie ujawniaj danych niewidocznych).
6. Mutacje czerwienią testy: pełna premia na weaponDamage/piercing, zamiana premii pancerza z parametrami, brak zaokrąglenia.
7. Dekoder/typ komendy we froncie (controller/bridgeTypes.ts) z testem. HUD-u NIE podłączasz (D2).

## ALLOWLISTA
rust-port/view-model/src/units.rs, nowy moduł view-model/src/unit_card.rs i jego rejestracja w lib.rs; rust-port/engine/src/domain/unit_card.rs (nowy) i rejestracja w mod.rs; rust-port/engine/src/bridge.rs (tylko nowa komenda i jej odpowiedź); src-tauri/frontend-v2/src/controller/bridgeTypes.ts i viewmodel/types.ts (tylko karta jednostki) z testami; testy w rust-port/engine/tests i rust-port/view-model/tests; miejsca, w których kompilator wymaga gałęzi dla nowej komendy (wymień je w raporcie); dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223/.
NIE: engine/src/domain/{render_frame,map_view,siege_*,playable*}.rs, view-model/src/map.rs, src-tauri/src/render_payload.rs i fikstury render-session-*, rust-port/renderer/** (trwają D3-1, D3-3, D3-8); src-tauri/src/gpu3d/**; HUD (ui/**); gra/. Potrzebna zmiana poza listą: opisz w raporcie, nie zmieniaj.

## BRAMKI
engine: nowe testy + bridge_contract + p6_5a_display + p6_heal_maxhp_wire; view-model; client i src-tauri --lib (nowy wariant komendy musi się kompilować); front: testy bridgeTypes/viewmodel, tsc, npm run check; clippy -D warnings dla dotkniętych crate'ów (znany dług: incompatible_msrv w engine/src/bridge.rs:34, poz. 16), fmt, git diff --check. Wynik podaj obok stanu PRZED.
PLIKI POMOCNICZE: tylko nazwy `karta-*` w scratchDir (równolegle pracują inne tematy); mutacje cofaj z kopii pliku, nie przez git checkout.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz ręcznie wpisanych wartości oczekiwanych: wektory pochodzą z uruchomionego kodu weba. Zakaz twierdzenia, że „front już to ma”, bez linii w kodzie. Zakaz uznania testu bez pokazania, że czerwienieje po mutacji.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu; bez uruchamiania natywnej aplikacji.

---

# RUNDA 2/5 (dopisek działu D3, 2026-12-23): rozstrzygnięcie pytań D1-D5 z rundy 1
WYZWALACZ: Operator r1 zwrócił DECISION_REQUIRED. Pytania D1 i D2 rozstrzyga już sam dispatch („identycznie z webem”, kryterium 5), więc nie wymagają decyzji właściciela.
STAN WYJŚCIOWY: kod rundy 1 na gałęzi roboczej (4ef2ead66), jeszcze bez Evaluatora.
1. D1 zasięg: zostaje PARYTET z webem (`rng` = 0, main.ts:6940, :25748, :25902). Komentarz przy stałej ma mówić, że web czyta nieistniejący klucz i że zmiana wymaga decyzji właściciela. Bez pola z „poprawnym” zasięgiem.
2. D2 obce jednostki: kryterium 5 mówi „jak w webie”. Odczytaj w pinie wszystkie wywołania `buildUnitContextTooltipForUnit` i warunki, pod którymi web pokazuje kartę cudzej jednostki (readOnly, widoczność heksu). Zrób to samo: karta cudzej jednostki tylko, gdy patrzący widzi ją teraz według ISTNIEJĄCEJ reguły mgły silnika (bez drugiej kopii); niewidoczna i nieznana dają takie samo odrzucenie, żeby odpowiedź nie zdradzała istnienia jednostki. Jeśli reguły mgły nie da się wywołać bez zmiany plików spoza allowlisty, nie kopiuj jej: zostaw odrzucenie i opisz dokładnie, czego brakuje.
3. „Swój” gracz to aktywny fotel ludzki (web `isMe`/`ME()`), a nie stałe id 1. Sprawdź kod r1 i pokryj testem drugiego fotela; wzór: seat w GetRenderLayers/GetRenderFrame.
4. D3 (`pancerzBonusProc` poza stanem silnika): poza tematem, kandydat D6. Jawny wpis `gaps` zostaje; front ma go dekodować.
5. D4 (Falanga w units.json inna niż w pinie): poza tematem, zgłoszone osobno. Nie zmieniaj danych.
6. D5 (status, nazwa, właściciel, kategoria, moc, etykieta premii): GOAL wymienia tylko staty, zasięg i odznaki, więc brak tych pól nie jest wadą. Raport ma je wymienić z podziałem: co stan silnika już niesie, a czego nie.
7. ALLOWLISTA uzupełniona o src-tauri/frontend-v2/src/controller/unitCard.ts z testem, controller/commands.ts (tylko pole `unitCard`), rust-port/view-model/src/validate.rs (tylko `validate_unit_card`). Pozostałe zakazy bez zmian.
8. Generator wektorów weba umieść w repo obok testu (rust-port/engine/tests/, nazwa `unit_card_*`), żeby wynik dało się odtworzyć z pinu.
Bramki jak w części pierwszej; przed Final Control `git merge-tree` ze świeżym wip (wynik w raporcie).
