# C22/MIG15/TASK03/G30/OP/HOST-REJECT-SESSION-DRIVER/01

## Sterownik sesji hosta

Łączy publiczny odczyt stanu konkretnej pary z odmową dokładnego wiersza inboxu. Czyta stan pary z widocznego `.civ-diplo-list-hud.open .dl-item`: dopasowuje dokładną nazwę drugiego fotela, czyta etykietę tieru i `dl-war`. Następnie zwykłym przyciskiem toolbara przechodzi do skrzynki hot-seat, wymaga dwóch różnych ID ofert, sprawdza widoczną nazwę nadawcy, odbiorcę z nagłówka i pojedynczy lokalny przycisk `.ihd-reject` w targetowym wierszu. Po odmowie sprawdza usunięcie tylko targetu i pozostanie drugiego ID, następnie znowu odczytuje publiczny stan tej samej pary przez toolbar.

Źródłowe kotwice na przypiętej kopii produktu: F1020 commit `0168941e3d084207402bd8fc4c21457764b3f703`. `interHumanDiplomacyHud.ts` renderuje `li[data-id]` i lokalny reject, a listener wiąże go z `cfg.onReject(id)`. `main.ts` wywołuje `respondToHumanProposal(id, 'reject')`, odświeża HUD i zapewnia `otherLabel`. `diploListHud.ts` wyświetla cywilizację i publiczny tier w `.dl-item`; `dl-war` oznacza widoczny stan wojny. To sterownik UI, nie test logiki silnika.

Negatywy sprawdzają zamianę ID drugiego wiersza, zniknięcie obu wierszy, niejednoznaczny partner albo brak widocznego stanu pary. Każdy zatrzymuje przebieg / daje FAIL. Nie kwalifikuje ani nie dotyka WIP 7787.

## Uruchomienie hosta

Host otwiera już istniejącą stronę builda `6d5853d1` w swoim Chrome, ustawia widoczne etykiety i ID z realnej skrzynki, następnie uruchamia z katalogu repo:

```powershell
$env:C22_CDP_ENDPOINT = '<host-owned CDP endpoint>'
$env:C22_OFFER_ID = '<exact visible target offer data-id>'
$env:C22_SECOND_OFFER_ID = '<different visible offer data-id>'
$env:C22_EXPECTED_SENDER = '<visible sender label>'
$env:C22_EXPECTED_OTHER_SEAT = '<visible other-seat name>'
node scratch/G30-TASK03-OP-HOST-REJECT-SESSION-DRIVER/session-driver.cjs
```

Skrypt otwiera/odczytuje dyplomację przez zwykły toolbar, potem skrzynkę hot-seat przez zwykły toolbar. Nie uruchamia Chrome, nie używa WSL ani prywatnych endpointów. Zamienny URL strony można ustawić przez `C22_GAME_URL`.

Testy lokalne helperów: `node --test scratch/G30-TASK03-OP-HOST-REJECT-SESSION-DRIVER/session-driver.test.cjs`. Nie zastępują hostowego Chrome/runtime.
