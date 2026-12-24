# Raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-SZTURM-PRZYCISK-20261224
GOAL: Gracz, który ma zaznaczoną jednostkę przy obcym mieście z murem, klika to miasto w oknie 3D, dostaje w main ten sam wybór co w web i przyciskiem szturmu zaczyna bitwę, którą okno 3D odtwarza do końca.

Gracz może zacząć szturm z mapy 3D: klika wrogie miasto z murem, w main widzi okno „Atak na miasto” i przyciskiem Szturm albo klawiszem 2 zaczyna bitwę. Sprawdziły to testy; aplikacji natywnej nie uruchamiałem.

**Najważniejsze ograniczenie:** wybór otwiera się tylko w czasie wojny, a gracz nie ma dziś jak jej wypowiedzieć. Silnik odrzuca komendę `declare_war` (`rust-port/engine/src/bridge.rs:1908`), a port nie ma okna wypowiedzenia wojny. Szturm działa więc tylko wtedy, gdy wojna już trwa. To osobny temat.

## ZMIANY/COMMIT

Commity kodu: `6fdc7c98f92bb4d4dfdd9009b261a8693c587150` i `a980091caf6f7db0af35dd58954be73a69c1f589` (sam test). Raport jest w następnym commicie. Baza `8c94da3f27`.

- **Klik w Rust** (`map_click.rs`, nowy `city_attack.rs`, 5 linii w `runtime.rs`): okno 3D rozpoznaje atak tak jak web i wysyła do main zdarzenie `map3d://city-attack` z danymi z silnika. Klik nie wysyła rozkazu i nie zmienia stanu.
- **Okno w main** (nowy `controller/cityAttack.ts`, 13 linii w `main.ts`): pokazuje przeniesione `ui/cityAttackChoice.ts` i wysyła `start_siege_storm`. Potem oddaje fokus oknu 3D.
- **Komunikaty** (nowy `controller/hintToast.ts`): dymek jak w web, z powodem odmowy.
- `ui/**`, `rust-port/`, `gra/`, `siege_lead.rs` i `lib.rs` bez zmian.

Każda droga i odmowa z odnośnikami: `tabela-szturm.md`.

## Kryteria

| # | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | `tabela-szturm.md` |
| 2 | PRAWDA | test Rust `the_choice_opens_when_the_web_opens_it`: 16 układów (wojna, mur, sąsiedztwo, ruch, zwiadowca, brak zaznaczenia, oblężenie własne i cudze); mgła w `click_on_a_foreign_city_marches_next_to_it` |
| 3 | PRAWDA, z zapisaną RÓŻNICĄ | okna przed bitwą nie da się pokazać uczciwie, szturm rusza z okna wyboru; lista brakujących pól na końcu tabeli |
| 4 | PRAWDA | bez okna 3D, w widoku 2D i przy błędzie odczytu komenda nie idzie, a gracz widzi powód |
| 5 | PRAWDA | podwójny klik, Enter, klawisz 2 i ponowny klik miasta naraz dają jedną komendę; zmiana sesji i tury; 8 prawdziwych odmów silnika |
| 6 | PRAWDA w kodzie, fokus natywnie NIE_ZMIERZONO | jedno `focus_map3d` po przyjęciu szturmu, jedno odświeżenie main po bitwie |
| 7 | PRAWDA | „Oblegaj” nieaktywne z powodem na ekranie, klawisz 1 nic nie robi; panel z „Odstąp” i machinami się nie otwiera (źródło: D6-35) |
| 8 | PRAWDA | Escape z obu okien, klik obok i nacisk mapy zostawiają lub zamykają okno jak w web; testy D2-43 i D2-46 niezmienione i zielone, w D2-47 zmieniony jeden test, opis niżej |
| 9 | PRAWDA, z uwagą 1 | testy, zrzuty obejrzane, 32 mutacje, bramki |

## Różnice wobec web

- **Brak okna przed bitwą.** Silnik nie podaje szans, składów armii ani warunków obrony. Nie ma też rozstrzygnięcia „Auto”.
- **Własne trwające oblężenie** otwiera to samo okno wyboru zamiast panelu oblężenia, bo most nie podaje danych tego panelu. Oblężenie prowadzone przez kogoś innego nadal nic nie otwiera.
- **Miasto bez obrońców przy gotowych machinach:** web je zajmuje, silnik odmawia. Gracz dostaje komunikat, że tego jeszcze nie ma.
- **Garnizon** jest pokazany bez liczby oddziałów, bo stan silnika jej nie zna.
- **Koniec tury** nie zamyka okna, tak jak w web. Rozkaz czeka na koniec tury i silnik sprawdza go na nowym stanie.
- **Okno „miasto czy jednostka”** zamyka wybór ataku. W web klawisz 2 trafiłby do obu okien i zacząłby szturm.

## TESTY

| Bramka | Przed | Po |
|---|---|---|
| `cargo test --features gpu3d --lib` | 222 zielone, **1 czerwony**, 5 pominiętych | 226 zielonych, 5 pominiętych |
| `node --test` (wszystkie pliki `*.test.mjs`) | 522 zielone, 1 pominięty | 541 zielonych, 1 pominięty |
| `tsc --noEmit`, `npm run check` | nie mierzyłem | czyste |
| clippy z `gpu3d` i bez, `-D warnings` | nie mierzyłem | czyste |
| `cargo fmt --check`, `git diff --check` | nie mierzyłem | czyste |

- **Czerwony test w bazie:** `a_storm_closes_the_choice_city_or_unit` pękał po lokalnym scaleniu D2-8 z D2-47, bo nacisk mapy wysyła od D2-47 dodatkowe zdarzenie. Wziąłem dokładnie tę samą poprawkę, która jest już na `claude-wip/d2-armia-lista`. Test sprawdza teraz więcej niż przedtem.
- **Mutacje:** 19 we froncie i 13 w Rust, każda wykryta. Jedna z frontu (usunięte czekanie na koniec tury) zawiesza test zamiast go zaczerwienić.
- **Wygląd:** Chromium, prawdziwy `main.ts` obok modułu web z pinu, 1280x800 i 400x700. Położenie i rozmiar elementów są te same poza wyłączonym „Oblegaj”: brak znacznika „1”, inny opis i krótszy wiersz klawiszy. Zrzuty `okno-web-1280.png`, `okno-port-1280.png`, `okno-port-400.png`, `odmowa-port.png`.
- **Próbne scalenie** (`git merge-tree`):
  - `claude-wip/d2-armia-lista` (`9d02621536`): kod bez konfliktu; konflikt mają dwa dokumenty tamtego tematu, `00-dispatch.md` i `tabela-lista.md`, których nie zmieniałem;
  - `claude-wip/d2-wyciek-resize`: bez konfliktu. Gałąź zniknęła w trakcie pracy, więc sprawdziłem jej ostatni znany commit `8ef5db82ac`.

  Scalonego kodu nie kompilowałem.

## Uwagi

1. Test całej drogi składa się z dwóch połówek: Rust (klik, zdarzenie, komenda, bitwa do końca, powrót mapy) i Node (zdarzenie, prawdziwy `main.ts`, komenda). Łączy je plik `testdata/city-attack.json`. Wysyłania zdarzenia i przełączania okien w Tauri nie obejmuje żaden test.
2. Nowe teksty leżą w `src/i18n/{pl,en}/city-attack.ftl`, bo tylko ten katalog był na allowliście, a wspólne tłumaczenia projektu są w `locales/`. Czyta je mały plik `cityAttackText.ts`. Warto je przenieść do `locales/` przy integracji; opis jest w tym pliku. Do tego czasu nie obejmuje ich ogólny test zgodności języków, tylko mój.
3. Miasto bez muru silnik zgłasza ogólnym kodem `adapter`, więc front rozpoznaje je po opisie `CityWithoutWall`. Własny kod odmowy byłby pewniejszy.

BLOKADY: brak dla tego tematu. BRAK ŹRÓDŁA w silniku: dane okna przed bitwą, rozstrzygnięcie automatyczne, zajęcie miasta bez bitwy, oblężenie i machiny (D6-35), wypowiedzenie wojny przez gracza.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
