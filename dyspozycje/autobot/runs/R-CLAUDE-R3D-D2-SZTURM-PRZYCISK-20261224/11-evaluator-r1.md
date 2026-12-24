# Raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-SZTURM-PRZYCISK-20261224
GOAL: Gracz, który ma zaznaczoną jednostkę przy obcym mieście z murem, klika to miasto w oknie 3D, dostaje w main ten sam wybór co w web i przyciskiem szturmu zaczyna bitwę, którą okno 3D odtwarza do końca.

Cel jest spełniony w kodzie i testach, wady do naprawy przed Final Control nie znalazłem. Aplikacji natywnej nie uruchamiałem, więc fokus i przełączanie okien w Tauri pozostają NIE_ZMIERZONO.

## ZMIANY/COMMIT

Oceniany commit `bdb535533e`, baza `8c94da3f27`. Przeczytałem cały diff kodu i testów. Wszystkie 23 pliki są na allowliście; `ui/**`, `lib.rs`, `siege_lead.rs`, `rust-port/` i `gra/` bez zmian. Zmiana w `runtime.rs` to 4 linie dodane i 1 usunięta. Niczego nie poprawiałem ani nie commitowałem.

## Kryteria

| # | Wynik | Co sprawdziłem |
|---|---|---|
| 1 | PRAWDA | tabela porównana z `launchSiegeStormFromMap`, `resolveEnemyCityClick`, `mapSiegeDetect.ts`, klikiem miasta w pinie i z `prepare_storm_with_eras` |
| 2 | PRAWDA | `Board::attacker` odpowiada `resolveEnemyCityClick`; bez wojny i bez muru nic się nie dzieje; test porównuje cały stan gry przed kliknięciem i po nim |
| 3 | PRAWDA, z RÓŻNICĄ | dispatch na to pozwala: silnik nie podaje danych okna przed bitwą, brakujące pola są wypisane, front niczego nie wylicza |
| 4 | PRAWDA | `get_map_view` przed komendą; brak okna 3D, widok 2D i błąd odczytu nie wysyłają rozkazu |
| 5 | PRAWDA | jedna komenda przy podwójnym kliku, Enterze i klawiszu 2 naraz; stara sesja nic nie wysyła; odmowy porównane z prawdziwym silnikiem |
| 6 | PRAWDA w kodzie | jedno `focus_map3d` po przyjęciu, jeden odczyt stanu po bitwie; natywnie NIE_ZMIERZONO |
| 7 | PRAWDA | „Oblegaj” nieaktywne z powodem, klawisz 1 nic nie robi, panel oblężenia się nie otwiera; D6-35 wskazane |
| 8 | PRAWDA | Escape, klik obok i nacisk mapy jak w web; żaden test nie usunięty, zmieniony test D2-47 sprawdza więcej niż przedtem |
| 9 | PRAWDA | dwie połówki łączy wspólny `testdata/city-attack.json`, ta sama komenda trafia do prawdziwego silnika i bitwa dobiega końca |

## TESTY

Własny świeży worktree na ocenianym commicie, usunięty po pracy razem z `.target`.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 226 zielonych, 0 czerwonych, 5 pominiętych |
| clippy z `gpu3d` i bez, `--all-targets -D warnings` | czyste |
| `cargo fmt --check`, `git diff --check` | czyste |
| `node --test` (wszystkie `*.test.mjs`) | 541 zielonych, 0 czerwonych, 1 pominięty |
| `tsc --noEmit`, `npm run check` | czyste |

- **Mutacje Rust:** 5 z 5 wykrytych (wojna, mur, własna jednostka, wysłanie zdarzenia, mgła).
- **Mutacje frontu:** 9 z 10 wykrytych. Niewykryta jest opisana w uwadze 1.
- **Czerwony test w bazie:** potwierdzony. `a_storm_closes_the_choice_city_or_unit` w wersji z bazy pęka, w wersji z commita przechodzi.
- **Chromium:** skrypt Operatora uruchomiony ponownie, zrzuty obejrzane. Okno ma to samo położenie i rozmiar co w web. Różnice dotyczą tylko wyłączonego „Oblegaj” i wiersza klawiszy. Podwójny klik wysłał jedną komendę, błędów strony brak.
- **Próbne scalenie:** z `9d02621536` (armia-lista) konflikt tylko w dwóch dokumentach tamtego tematu, z `8ef5db82ac` (wyciek-resize) bez konfliktu. Scalonego kodu nie kompilowałem.

## Uwagi (nie wymagają Obrony)

1. `cityAttack.ts`, funkcja `storm`: warunek `deps.sessionGeneration() !== attack.sessionGeneration` można usunąć i testy pozostają zielone. Przed starą sesją chroni sąsiednie porównanie z odczytem silnika, które jest pokryte testem. To zapas, nie błąd.
2. Ta sama funkcja: gdy okno 3D zniknie tuż po starcie i zawiedzie także `abort_siege_battle`, błąd jest pomijany, a gracz widzi tylko komunikat o oknie 3D. Wymaga dwóch awarii naraz.
3. Wojny gracz sam nie wypowie: silnik odrzuca `declare_war` (`rust-port/engine/src/bridge.rs:1908`, potwierdzone). Szturm jest więc osiągalny tylko, gdy wojna już trwa. To osobny temat, poza allowlistą.
4. Teksty w `src/i18n/{pl,en}/city-attack.ftl` leżą poza wspólnym `locales/`, bo tak wymusiła allowlista. Przenieść przy integracji.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
