# R-CLAUDE-D6-BITWA-OKNO-20261231 (38-B) — Operator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-BITWA-OKNO-20261231
GOAL: Po marszu z atakiem gracz widzi okno bitwy jak w webie (pin 07d2fbd72), może ją rozstrzygnąć albo anulować, a gra nie utyka; w widoku 2D i 3D.

## ZMIANY/COMMIT

Kod końcowy: `447070ee4e` (nad nim tylko commit tego raportu).

- `54de07189b`, `f4b27e3f4e`: scalenie najświeższego `origin/rust-port-wip/civ3-claude-20261220` (drugie do `9934519fc6`). Bez konfliktów; `generate.py` nic nie zmienił.
- `d1406b3498`, `43d3cb2fcf`, `447070ee4e`: okno i testy.

Pliki (allowlista: `src-tauri/frontend-v2/src/**`, `src-tauri/src/**`, katalog runu; bez `gra/`, bez zmian silnika):

- `frontend-v2/src/controller/fieldBattle.ts` (nowy): stan `fieldBattle` otwiera przeniesione `ui/preBattle.ts`. Auto wysyła `resolve_field_battle`, Wycofaj i Esc `cancel_field_battle`, potem widok jest czytany ponownie. Po Auto pokazuje się `ui/postBattleSummary.ts`, jak w webie.
- `frontend-v2/src/main.ts`: wpięcie `sync` w `presentSession` i `refreshSession`, blokada N, spacji i wyborów pod oknem.
- `frontend-v2/src/controller/saveKeys.ts`: `quickSave` zwraca, czy zapis się udał (przycisk Zapisz w oknie).
- `src/gpu3d/field_battle.rs` (nowy) i po kilka linii w `map_click.rs`, `mod.rs`, `city_pick.rs`: mapa 3D nie otwiera paneli pod oknem; wiadomość `fieldBattleShown` wysuwa okno `main` na wierzch.
- `frontend-v2/src/controller/fixtures/field-battle.json`: dane testu, porównywane testem Rust z odpowiedziami prawdziwego silnika.

## Kryteria

- **K1:** spełnione, z lukami z listy niżej. Szanse, teren, heks i składy pochodzą z `FieldBattleWindowDto`; karty jednostek z `get_unit_card` i `get_field_power`; cywilizacja, epoka i władca ze stanu i klatki.
- **K2:** spełnione. Po każdej z odpowiedzi kolejne komendy są przyjmowane (test Rust na silniku, test node na `main.ts`). Przycisk BITWA jest nieaktywny, z podpowiedzią, że ręcznego dowodzenia nie ma.
- **K3:** spełnione dla nowego widoku i odświeżenia, w 2D i 3D. Zapis gry nie zawiera otwartej bitwy (decyzja części A, tak samo w webie), więc po wczytaniu pliku okna nie ma.
- **K4:** spełnione. `map_click` zielony, lista komend mostu bez zmian.
- **K5:** uruchomione bramki zielone; nieuruchomione wymienione niżej.

## TESTY

Na `447070ee4e`:

- `cargo test --features gpu3d` (src-tauri, `VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json`): 429 zielonych, 0 czerwonych, 14 ignorowanych.
- `cargo clippy --features gpu3d --all-targets -- -D warnings`: czysto.
- `tools/bramki-przed-push.mjs`: 10 z 10 szybkich bramek zielonych, w tym `bridge_contract` silnika, typecheck i `npm run check`.
- Testy node frontu (`src/**`) z `testdata-gen`: 650, z tego 643 zielone, 0 czerwonych, 7 pominiętych. Przebieg po drugim scaleniu; późniejsza zmiana dotyczyła tylko testu Rust.
- `fieldBattle.test.mjs`: 14 z 14.
- Mutacja: po wyłączeniu blokady mapy w `field_battle.rs` test `the_map_waits_for_the_answer_and_works_after_it` czerwienieje.

Czerwone po drodze:

- Pierwszy przebieg gpu3d bez wskazanego sterownika Vulkan: 42 czerwone, w logu błąd shadera GLSL przy tworzeniu potoku. Ten sam kod z lavapipe: 0 czerwonych.
- `i18n-kod-en` (polskie teksty w moim teście) i `testdata-gen-testy` (plik danych poza rejestrem): poprawione.
- Pierwsza wersja testu blokady mapy nie wykrywała mutacji: przepisana. Silnik trzyma w bitwie zaznaczoną jednostkę, więc test zdejmuje zaznaczenie sztucznie.

Nie uruchomiono:

- Długie bramki: pełne testy i clippy silnika, testy i clippy `client`, `tests/bridge_contract.cjs` w całości.
- Natywna aplikacja i podgląd w przeglądarce. Wygląd okna nie był oglądany; testy działają w jsdom.

## Jawne luki i odstępstwa od webu

1. Bitwa ręczna: brak w silniku. Dlatego Enter = Auto (web: Bitwa), a uwaga o wodzu jest pominięta.
2. Warunki obrony (`cityDefenseBreakdownFor`) i premie cywilizacji: silnik ich nie podaje, okno ich nie pokazuje.
3. Ustawienie „bitwa automatyczna": stan nie ma `battleModeSettingVersion`, bez którego web je ignoruje, więc okno pyta zawsze.
4. Teren to etykieta, którą silnik liczy szanse (Równina, Wzgórza, Las, Morze); jest uboższa niż teren mapy.
5. Jednostka niewidoczna dla gracza nie ma karty, ale liczy się w składzie.
6. Łup (D6-55) i nazwa rangi weterana: brak; pokazywane są same gwiazdki.
7. `locales/` jest poza allowlistą, więc użyto istniejących kluczy. Różnice: „zwycięstwo X" zamiast „X wygrywa", „Wynik auto-walki" zamiast „Wynik bitwy", „teren · miasto" zamiast „teren przy mieście". Wynik `none` (brak sił bojowych) zamyka okno bez komunikatu.
8. Pod ekranem wyniku okno 3D przyjmuje kliknięcia (web je blokuje); bitwa jest już wtedy rozstrzygnięta.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
