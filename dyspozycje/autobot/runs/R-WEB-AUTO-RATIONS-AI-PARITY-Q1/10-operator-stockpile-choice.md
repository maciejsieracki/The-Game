# Operator — Auto-Żywienie „Korzystaj z zapasów”

**Werdykt** PASS-WITH-NOTES — gotowe do niezależnego Evaluatora na izolowanej gałęzi. Baza a063997827f7bed2082529a408fa369f571c8442 (FALA 949). Zatwierdzony zakres 0d827eba4186e34b2248a1323a565a5a4f710b39. Commit kodu 7e7916f347d84320608042f0b82b1ead83f15f49 wraz z domknięciem fixture Chromium w commicie raportu.

- Kontrolka w Spichlerzu zapisuje wybór osobno dla każdego gracza. Brak pola w zapisie i nowa rozgrywka dają stan wyłączony. Wczytanie resetuje poprzednią sesję i przyjmuje wyłącznie identyfikatory ludzkich foteli z zapisu.
- Podnoszenie i obniżanie racji oraz prognoza końca tury używają tego samego kryterium magazynu po włączeniu. Uwzględniają żywność armii. Końcowy limit produkcyjny nie nadpisuje decyzji automatu w trybie magazynowym. Podgląd bezpiecznego poziomu dla automatycznego miasta uwzględnia magazyn w tym samym trybie.
- Flaga nie zmienia kryterium AI ani limitu dla ręcznie karmionego miasta. Skorygowano kwalifikację miast drugiego ludzkiego fotela: filtr „tylko automatyczne” rzeczywiście pomija jego ręczne miasta. W trybie magazynowym rachunek podglądu nie zakłada dostępności żywności z obniżenia racji ręcznie karmionych sąsiadów.

## Testy

- TypeScript `tsc --noEmit` i `git diff --check` PASS.
- `auto-wyzywienie-flow-balance-test.cjs` 22/22. Produkcyjne funkcje uwzględniły koszt wojska 2 + deficyt miasta 4, obniżyły racje po wyczerpaniu rezerwy i pozostawiły ręczne miasto na poziomie 2.
- `auto-wyzywienie-live-recalc-test.cjs` 65/65. Uruchomione ciało podglądu z `main.ts`; tryb z zapasem dał limit 3 zamiast 2 i rozdzielił właścicieli.
- `autowyzywienie-stan-przycisku-test.cjs` 91/91 w Chromium. Przełączanie, ponowny render, wybór drugiego fotela, niezależność pierwszego i regresja przycisków. Uruchomienie `TMPDIR=/dev/shm/ration-browser-temp PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium node tools/autowyzywienie-stan-przycisku-test.cjs`.
- Regresje: `auto-wyzywienie-kosztarmii-kryterium` 18/18, `autowyzywienie-rowny-wzrost` 60/60, `auto-wyzywienie-bilans-clamp` 22/22, `default-food-ration` 26/26, `pr141-saveload-mp-f05-g11-behavior` PASS (ograniczona weryfikacja formatu zapisu).

Test Chromium renderuje produkcyjny panel z kontrolowanym stanem. Nie wykonano pełnej rozgrywki z nową kontrolką i zapisem przez menu. Final Control może sprawdzić w produkcyjnej turze zużycie magazynu, przewidywane i faktyczne racje, przełączenie fotela oraz ponowne wczytanie. Bez push, integracji i publikacji.
