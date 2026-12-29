# C22/MIG15/TASK03/G30/OP/HOTSEAT-INBOX-REJECT-ROW/01

## Zakres

Próba korzysta z publicznej skrzynki hot-seat `.civ-ihd-overlay` i konkretnego wiersza `.civ-ihd-item[data-id]`. Źródłowy wiersz renderuje identyfikator, etykietę nadawcy, szczegóły i lokalny `.ihd-reject`; listener w `interHumanDiplomacyHud.ts` bierze ID z tego samego `<li>` i wywołuje `cfg.onReject(id)`. Główny wiring w `main.ts` wywołuje `respondToHumanProposal(id, 'reject')`, ponownie otwiera HUD z aktualną skrzynką. Nie używa zbiorczego odrzucenia panelu dyplomacji AI.

Przed odmową probe wymaga: dwóch różnych ID widocznych wierszy; dokładnego targetu z oczekiwanym nadawcą i jednym lokalnym przyciskiem; oczekiwanej etykiety drugiego fotela; jawnego, widocznego wskaźnika stanu wojny/pokoju. Po odmowie sprawdza usunięcie tylko targetu, pozostanie drugiej oferty oraz niezmienny jawny marker wojny. Brak lub niejednoznaczność czegokolwiek blokuje próbę przed kliknięciem.

## Uruchomienie przez hosta

Host otwiera już istniejący build 6d5853d1 w swoim Chrome i zwykłymi kontrolkami wybiera fotel oraz skrzynkę. Ustawia `C22_CDP_ENDPOINT`, `C22_OFFER_ID`, `C22_OTHER_OFFER_ID`, `C22_EXPECTED_FROM_LABEL`, `C22_EXPECTED_OTHER_LABEL`, `C22_WAR_STATE_SELECTOR` i `C22_EXPECTED_WAR_STATE=WOJNA|POKÓJ`; opcjonalnie `C22_GAME_URL`. Następnie: `node scratch/G30-TASK03-OP-HOTSEAT-INBOX-REJECT-ROW/probe.cjs`. Runner nie startuje Chrome ani produktu i nie korzysta z WSL Chrome.

`C22_WAR_STATE_SELECTOR` musi wskazywać widoczny tekst `WOJNA` albo `POKÓJ` z publicznego UI. Jeśli takiego wskaźnika nie ma, wynik jest BLOCK; nie wyciągamy stanu wojny z ukrytego obiektu ani domyślnych wartości.

Test helperów: `node --test scratch/G30-TASK03-OP-HOTSEAT-INBOX-REJECT-ROW/probe.test.cjs`. Testy obejmują serializację callbacków bez domknięć, błędnego nadawcę/adresata i negatywną zamianę ID. Nie są runtime produktu.
