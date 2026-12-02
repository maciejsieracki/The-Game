# W9 A r3/5 — niezależna ewaluacja

Data: 2026-12-02  
Dispatch: `94f5b6d4a19f87b83dc9bc93502835af774282d6`  
Kandydat: `eb038e48ca78d9882454f73165bdce1ac6c2f2ea`  
Baza: `dc287e5411a1547a474e63bb9e00416fd304275d`

## Zakres i odtworzenie

Zmiany produkcyjne/testowe względem bazy są ograniczone do dwóch dozwolonych plików:

- `rust-port/engine/src/domain/siege_battle_apply.rs` — blob `b832cd36113f004689717e2bb379412b046ff134`.
- `rust-port/engine/tests/p6_k5loop_wiring_b.rs` — blob `dd5d287dab72e997b7cdcad63d3a234885092465`.

Worktree pozostaje na wskazanym detached SHA, tracked tree jest czyste. Zgodnie z instrukcją nie uruchamiałem Cargo ani nie zmieniałem repozytorium. Niezależnie uruchomiłem gotową binarkę `p6_k5loop_wiring_b-190592a811cccaa1` z `rust-port/engine`; celowany test przeszedł 1/1, exit 0. Log: `logs/01-independent-targeted.log`, SHA-256 `05052931fca54585134c7e4221f7fd7c73cdaf07af1a8edaa1f6bfc999d938c7`.

## Dowody sprawdzone

- Pin `07d2fbd72f758705f8e1d59cc4968027ffbafe75`: `Taran` ma dokładną kategorię `Oblężnicza` i jest machiną; `Wojownik` ma `Wręcz` i nią nie jest. Reguła pinu bada `some(isSiegeUnit)` na rosterze. Zgodny log SHA-256 `2000d82127558ac87fe02cd9ae00005792eb5e7b5543d3fdd870cb45556a8b97`.
- Kwalifikacja używa katalogowej wartości `Rola (linia)` i dokładnego predykatu `is_siege_unit`, a jednostki pobiera przez produkcyjny selektor rosteru w promieniu jednego heksa z dozwolonymi właścicielami strony atakującej. Mutacja filtra kategorii powoduje porażkę testu. Log SHA-256 `f711d0fd7a0a650ef8e3d0247519045e1f4877b51348bf7d5e9461a882ee1c8e`.
- Historyczny red readback na rzeczywistym moście zwracał `NoDefendersWallIntact` dla Taran-a w składzie ataku zamiast oczekiwanego `NoDefendersCaptureRequested`. SHA-256 `a7a0d19969d9dde14152338c9643d15e09a04a02eb12f45da5dd43a5a3193960`.
- Test mostu obejmuje gotową machinę, brak machiny, machinę poza rosterem, machinę obcego właściciela, start z Taranem w rosterze oraz dwie odmowy/retry. Ścieżka ze zwykłymi obrońcami pozostaje za wcześniejszym, niezmienionym wywołaniem `collect_siege_rosters`.
- Raport operatora i pełne logi potwierdzają `fmt` exit 0 (SHA `ae83a3ae13d7b3bd00ee127bc7bdb3a9fa0a2ca71b3490011b0c284069ed243f`), test celowany exit 0 (SHA `13e49e933a920684190a973434435e688188670ec844682a63d3d1e06bb59f58`), pełny retry testów exit 0 z podsumowaniem 4,440 passed / 0 failed / 1 ignored (SHA `b0dbd093d8f093a1a2d99b92eaa3eb65edb7a42782aceef4191d8366a0e4277b`) i Clippy exit 0 (SHA `3c8d8fd1b477553cf10e71ed31dbc6a2f50f39833be5411bd5becc7286eb4d24`). Pierwsze nieudane pełne przejście było skutkiem brakujących ścieżek sparse checkout; operator odtworzył dokładne bloby i wykonał wymagany pełny retry.

## Zarzuty

1. **Brak dowodu atomowości sesji i licznika startów przy odmowie/retry.** Nowy test sprawdza po dwóch odmowach `b.adapter().state() == st`, co obejmuje stan mapy i gotowe machiny, ale `siege_battle` oraz `siege_battles_started` są poza `PlayableState`. Zatem spełnienie wymogu dispatchu o braku aktywnej sesji i braku zwiększenia licznika nie jest asercją testu; obecny układ kodu sugeruje poprawne zachowanie, lecz ten warunek nie jest wykazany na ścieżce mostu. **Minimalna poprawka:** po odmowie asercja, że `StepSiegeBattle` daje `NoActiveBattle`; zapisać rezultat `SaveGame` przed pierwszą próbą i po obu odmowach/retry oraz porównać tekst save, który serializuje licznik `siege_battles_started`. Zachować istniejące porównanie stanu.

## Wynik

Nie kwalifikuję kandydata w tej rundzie do końca kryteriów dispatchu do czasu uzupełnienia asercji z zarzutu 1. Nie stwierdziłem błędu klasyfikacji ani selekcji rosteru.
