# Awarie okna 3D: web, port przed i po

Web = pin `07d2fbd72`. „Przed” = baza `69c8a0421f`. Ustawienie = pole `mapView` w `settings.json`.
Web nie ma widoku 2D ani takiego ustawienia, więc w kolumnie web nie ma czego porównać dla przejścia na 2D i zapisu.

Co web zachowuje po utracie karty: three r169 (`WebGLRenderer.js:661-675`, `:1142`) zaznacza utratę kontekstu, pomija każde `render`, a po powrocie wgrywa bufory z pamięci programu. `main.ts:15995-16010` przebudowuje tylko ulepszenia (jedyne siatki bez kopii w pamięci) i celowo nie rusza stanu gry. Kamera, zaznaczenie i bitwa to zwykłe obiekty, więc zostają. `battleScene.ts` nie ma własnej obsługi, działa ta sama z three.

| # | Droga awarii | Web | Port przed | Port po | Stan |
|---|---|---|---|---|---|
| 1 | Brak karty na starcie (Linux, przed utworzeniem okna) | wyjątek z `new THREE.WebGLRenderer` (`scene.ts:1625`), gra nie rusza | 2D, ustawienie bez zmian | jak przed | ZROBIONE (bez zmian) |
| 2 | Brak urządzenia albo błąd powierzchni w wątku rysującym (Windows/macOS: start; Linux: pierwsze pokazanie okna) | jak 1 | puste okno 3D na zawsze, gra nadal zgłasza 3D jako dostępne, ustawienie bez zmian | do 6 prób, potem 2D na tę sesję, ustawienie bez zmian | ZROBIONE |
| 3 | Powierzchnia nie powstaje mimo 12 prób (Linux, ukryte okno) | BRAK ŹRÓDŁA | 2D i zapis `2d`: następny start też w 2D | 2D na tę sesję, ustawienie bez zmian | ZROBIONE (D2-86) |
| 4 | Powierzchnia `Outdated` | nie dotyczy (robi to przeglądarka) | ponowna konfiguracja, klatka pominięta | jak przed | ZROBIONE (bez zmian) |
| 5 | Powierzchnia `Lost` | nie dotyczy | ponowna konfiguracja w kółko, bez końca | ponowna konfiguracja; po 3 z rzędu, albo gdy konfiguracja zgłosi błąd, nowa powierzchnia i urządzenie (wiersz 7). W dzienniku jeden wiersz, po powrocie obrazu albo po rezygnacji | ZROBIONE |
| 6 | Powierzchnia `Timeout`, `Occluded` | nie dotyczy | klatka pominięta, okno próbuje dalej | jak przed | ZROBIONE (bez zmian) |
| 7 | Utrata urządzenia w trakcie gry, mapa | po odzyskaniu kontekstu mapa wraca, gra trwa (`main.ts:15995-16010`) | okno stoi na ostatnim obrazie do końca programu, bez komunikatu i bez 2D; wątek kręci się bez końca (proba-baza: 617 pominiętych klatek, 0 pokazanych w 10 s) | nowe urządzenie i powierzchnia, ten sam obraz, kamera, zaznaczenie i najechanie; silnik nie dostaje komend | ZROBIONE |
| 8 | Utrata urządzenia w trakcie bitwy | bitwa liczy się dalej bez obrazu (pętla `battleScene.ts:9245-9293`; zegar najwyżej 100 ms na klatkę, `:9500-9515`), potem obraz wraca | pierwsza klatka bitwy po utracie to panika wątku (`Queue::write_buffer`: `Buffer … is invalid`): okno stoi, szturm zostaje otwarty w silniku | bitwa stoi do powrotu obrazu i rusza z tego samego miejsca | RÓŻNICA: web nie zatrzymuje bitwy. Dispatch wymaga bitwy takiej samej jak przed awarią i bez komend do silnika (kryterium 2) oraz nie dalej niż w web (kryterium 3) |
| 9 | Ruch jednostki trwający w chwili awarii | animacja liczy się dalej (`main.ts:44060-44070`) | jak wiersz 7 | animacja stoi i rusza z tego samego miejsca | RÓŻNICA: ten sam zegar co w wierszu 8 |
| 10 | Brak pamięci albo inny błąd wgpu | brak pamięci kończy się utratą kontekstu: wiersz 7 | panika wątku: okno stoi, bitwa zostaje otwarta w silniku, brak 2D | jak wiersz 7; gdy błąd wraca, próby się kończą i jest 2D | ZROBIONE |
| 11 | Panika wątku rysującego | wyjątek w jednej klatce nie kończy pętli | okno stoi, gra nadal zgłasza 3D jako dostępne | 2D na tę sesję, ustawienie bez zmian, otwarty szturm zamknięty w silniku | ZROBIONE (2D: BRAK ŹRÓDŁA) |
| 12 | Próby odtworzenia wyczerpane | BRAK ŹRÓDŁA: o powrocie decyduje przeglądarka, limitu w kodzie gry nie ma | nie było prób | okno 3D znika, `main` dostaje `map-view://changed` = `2d` i chowa przełącznik, ustawienie bez zmian, następny start próbuje 3D | ZROBIONE |
| 13 | Jak 12, w trakcie szturmu | BRAK ŹRÓDŁA | szturm zostawał otwarty w silniku i blokował komendy mapy | szturm przerwany (`AbortSiegeBattle`, stan gry jak przed szturmem); zakończony dostaje wynik (`FinishSiegeBattle`); ta sama zasada co `SiegeLead::give_up`. `main` dostaje zmianę stanu, ekran końca i panele znikają | ZROBIONE |
| 14 | Gracz zamyka okno 3D | nie dotyczy | 2D i zapis `2d` | jak przed | ZROBIONE (bez zmian) |
| 15 | Gracz zamyka grę w trakcie prób | nie dotyczy | nie było prób | próby się kończą; program czeka najwyżej ok. 2 s na jedną trwającą próbę | ZROBIONE |

Próby: przerwy 0; 0,25; 0,5; 1; 2; 4 s, razem poniżej 8 s. Czeka wątek rysujący; wątek główny tylko tworzy powierzchnię, jak przy starcie. Licznik zaczyna się od nowa dopiero, gdy nowe urządzenie przepracuje minutę, więc karta psująca się co klatkę też kończy w 2D.

NIE_ZMIERZONO: prawdziwy reset sterownika, uśpienie komputera, Windows i macOS, cała aplikacja Tauri.
