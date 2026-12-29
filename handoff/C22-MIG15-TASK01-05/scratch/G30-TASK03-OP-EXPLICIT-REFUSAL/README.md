# C22/MIG15/TASK03/G30/OP/PUBLIC-EXPLICIT-REFUSAL/01

## Zakres i źródłowy BLOCK

Runner odczytuje dokładne ID oferty, jawny stan dyplomatyczny i przycisk odmowy z publicznego DOM. Odmówiłby tylko wtedy, gdy aktywny przycisk `reject` sam niesie `data-negot-id` identyczne z targetem. Następnie wymaga zniknięcia targetu, pozostania drugiej oferty oraz niezmienionego widocznego stanu wojny/pokoju. Nie akceptuje niczego, nie dotyka cesji i nie testuje wygaśnięcia.

Publiczny kod przypiętego F1020 (`0168941e3d084207402bd8fc4c21457764b3f703`) ujawnia lukę dla tego dokładnego testu: `negotiationActionBarHtml` renderuje `data-negot-act="reject-package"` bez `data-negot-id` i obok „Przyjmij”; listener wywołuje `onRejectNegotiationPackage` bez ID. ID ofert widoczne na kartach nie są przekazywane do tego przycisku. Dlatego probe celowo blokuje się przed kliknięciem, jeżeli UI oferuje wyłącznie odmowę całego pakietu. Package-wide odmowa nie dowodzi odmowy wskazanej jednej oferty z zachowaniem drugiej.

## Host-run

Host otwiera już istniejący produkt w swoim Chrome i przez zwykłe kontrolki otwiera audiencję z dwiema ofertami. Ustawia `C22_CDP_ENDPOINT`, `C22_OFFER_ID`, `C22_OTHER_OFFER_ID`; opcjonalnie `C22_GAME_URL`. Uruchamia `node scratch/G30-TASK03-OP-EXPLICIT-REFUSAL/probe.cjs`. Probe nie uruchamia Chrome/produktu ani nie używa WSL. Przy bieżącym UI oczekiwanym i bezpiecznym wynikiem jest jawny BLOCK bez kliknięcia.

`node --test scratch/G30-TASK03-OP-EXPLICIT-REFUSAL/probe.test.cjs` testuje callbacki bez domknięć, jednoznaczne powiązanie ID, negatyw zamiany ID oraz obserwację publicznego statusu i dwóch ofert. To nie jest runtime produktu.
