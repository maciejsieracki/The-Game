# FAKTY — R-WEB-AUTO-IMPROVE-NO-ADMIN-UNSPENT-LABOR-Q49 (pula Pracy gracza, której automat ulepszeń nie wydaje bez administratora)

Źródła (jedyne): raport R-WEB-AI-DEVELOPMENT-GROWTH-WORK-IRRIGATION-AUDIT-Q1 (30-obrona-claude.md, 50-final-control-claude.md, dane tura po turze) na gałęzi dispatchów; pomiar w żywej grze (Chromium, 30 tur, seedy 4242 i 1337, maksymalne ustawienia wzrostu i żywności: racje 6, pula Pracy na ulepszenia 100%, poziom Trudny).

## Obserwacja właściciela (kontekst)
Właściciel widzi miasta AI na poziomie 9–10, gdy miasta gracza mają 1–3, i podejrzewa przewagę AI w rozwoju (ludność, Praca, ulepszenia, irygacja). Przewagi AI jako rozjazdu mechaniki w pomiarze NIE odtworzono. Pomiar pokazał jednak jedną różnicę dotyczącą Pracy gracza.

## Co zmierzono
- Gracz z jednym miastem i bez zatrudnionego administratora gromadzi pulę Pracy bez wydatku: seed 4242 — 39 w T10, 196 w T30; seed 1337 — 72 w T10, 354 w T30. W promieniu 2 pól od miasta gracza nie powstało żadne ulepszenie (T1, T16, T30).
- Automat ulepszeń gracza działa w kodzie tylko z zatrudnionym administratorem; w pomiarze nie zatrudniono żadnego. Tryb „auto” gracza dał wyniki identyczne jak domyślny.
- AI wydaje swoją pulę na ulepszenia (farmy na mapie potwierdzają to pośrednio); wydatki AI nie są zmierzone księgą przepływów.
- Irygacja: zero po obu stronach w całym pomiarze. Technologia „Gospodarka wodna” jest w zestawie startowym epoki Brązu u gracza od tury 1.
- Porównanie nie jest 1:1: gracz miał 1 bierne miasto, AI 9–15 miast.

## Czego nie zmierzono
- Czy zwykły gracz w pełnej grze zatrudnia administratora i kiedy.
- Wpływ niewydawanej puli Pracy na wzrost ludności i rozwój miast gracza.
- Pełne saldo Pracy tura po turze, technologie AI, miasta-państwa, wygląd w grze.

## Trzy możliwe kierunki (różnią się SKUTKIEM dla gracza)
**A — zostawić automat tylko z administratorem i dodać podpowiedź w interfejsie:** gdy pula Pracy rośnie przez kilka tur bez wydatku, a administratora brak, gracz widzi krótką podpowiedź, że ulepszenia wymagają administratora lub ręcznej budowy.
**B — automat ulepszeń gracza działa także bez administratora (jak u AI):** pula Pracy jest wydawana automatycznie na ulepszenia od pierwszych tur; administrator zmienia tylko sposób zarządzania.
**C — zostawić bez zmian i bez podpowiedzi.**
