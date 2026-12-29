# C22/MIG15/TASK03/G30/OP/PUBLIC-OFFER-EXPIRY-PROBE/01

## Cel

Odczytaj konkretną ofertę przez widoczne karty `.da-negot[data-negot-id]`, jej widoczną etykietę terminu `.da-meta` i bieżącą turę `.et-turn-lbl`. Sprawdź tę samą ofertę na T-1, T oraz T+1 oraz osobny ID kontrolny, aby zniknięcie celu nie zostało przypisane innej karcie. To osobny zakres od publicznego obserwatora wojny.

Kotwice pochodzą z `The-Game/gra/src/ui/diplomacyAudience.ts`: renderowana karta nosi `data-negot-id`; `pendingNegotiationMetaHtml` emituje „wygasa w tej turze” albo „wygasa za N tur”. Etykieta `Tura N` i `[data-end]` są w `The-Game/gra/src/ui/bottomBarHud.ts`. Źródłowy commit produktu: F1020 `0168941e3d084207402bd8fc4c21457764b3f703`.

## Host-run

Host otwiera już istniejący produkt w swoim Chrome i zwykłymi kontrolkami wybiera audiencję z dwiema realnymi ofertami widocznymi w DOM: jedną przeznaczoną do obserwacji wygaśnięcia i drugą kontrolną, która będzie nadal widoczna po granicy. Ustawia `C22_CDP_ENDPOINT`, `C22_OFFER_ID` oraz `C22_REPLACEMENT_OFFER_ID` na dokładne widoczne ID. Opcjonalnie `C22_GAME_URL` wskazuje URL karty. Uruchomienie: `node scratch/G30-TASK03-OP-OFFER-EXPIRY-PROBE/probe.cjs`.

Skrypt oblicza T z bieżącej widocznej tury i countdownu, używa wyłącznie zwykłego `[data-end]`, śledzi to samo ID na T-1/T/T+1 i potwierdza, że odrębne ID kontrolne nadal istnieje. Nie uruchamia Chrome ani produktu i nie działa przez WSL Chrome.

Testy lokalne serializacji callbacków bez domknięć i parsowania: `node --test scratch/G30-TASK03-OP-OFFER-EXPIRY-PROBE/probe.test.cjs`. Są to testy helperów syntetycznych, nie runtime gry.
