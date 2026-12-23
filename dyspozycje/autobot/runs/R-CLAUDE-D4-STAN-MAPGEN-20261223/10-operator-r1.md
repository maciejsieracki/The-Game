STATUS: PASS-WITH-NOTES
DOMAIN: GAME (tylko odczyt)
TEMAT: R-CLAUDE-D4-STAN-MAPGEN-20261223
GOAL: Istnieje aktualny na bazie 5aa0efdb94417e67f092d17a29505f7cdf74b92e dokument STAN-MAPGEN.md, z którego wynika, które funkcje generatora webu są wiernie przeniesione, które faktycznie wykonuje sesja, i jaka jest pełna lista luk z liniami web i port, przypisana do pozycji D4 2-20.
ZMIANY/COMMIT: 98574d0174be9ede86d427c398687cadb1079c59 (claude-wip/d4-stan-mapgen); jeden nowy plik: dyspozycje/autobot/runs/R-CLAUDE-D4-STAN-MAPGEN-20261223/STAN-MAPGEN.md. Kod bez zmian.

STAN PRZED: ostatnia tabela (ROZPOZNANIE.md, baza 21f0926e0) podawała, że sesja nie używa wiernych funkcji, a M07E2, M08-B i M18 nie istnieją.
POMIAR PO:
- 682 wiersze funkcji: 646 z niezależnego licznika `function` w 11 plikach pinu, 2 pominięte przez ten licznik (yieldMain, self.onmessage), 34 z zależności generateMap.
- Nowa sesja: PlayableGame::new -> ... -> mapgen::generate::generate (łańcuch z liniami w sekcji 2).
- Pozycje D4 2-20: 5 domkniętych (2, 3, 4, 5, 12), 4 częściowe (6, 10, 11, 13), 10 otwartych.

GŁÓWNE USTALENIE: mapa nowej gry różni się od webu już przy ustawieniach domyślnych. Sesja pomija worldDensity, gdy wszystko jest "Normalnie" (playable_map_gen.rs:126), a web przekazuje je zawsze (main.ts:44957). Mnożnik rzadkości złóż wynosi wtedy 1 zamiast 1,35. Standardowy/Kontynenty/seed 42: 1758 złóż zamiast 2242, 16 heksów z innym terenem, inne położenie wiosek. Po dodaniu samego worldDensity różnice na 9 zmierzonych mapach spadają do zera. Test E2E (p6_m18_b) tego nie wykrywa, bo jego wektory powstały bez genOpts.

TESTY:
- guard przed pracą: HEAD 63445bb58, status pusty: OK
- git diff --check 5aa0efdb9..HEAD: OK; diff wobec bazy: tylko katalog tematu (00-dispatch.md był wcześniej, STAN-MAPGEN.md)
- git merge-base --is-ancestor dla SHA integracji podanych w dokumencie: wszystkie są przodkami bazy
- 139 odnośników plik:linia w części opisowej: pliki istnieją i linie mieszczą się w nich (skrypt; treści pod liniami nie sprawdza)
- web z pinu uruchomiony w node: 9 przypadków M18-B z pokryciem V8 oraz 14 konfiguracji genOpts po 3 warianty
- cargo: nie uruchamiano (zakaz w dispatchu)

NIE_ZMIERZONO:
- różnica z głównego ustalenia bezpośrednio w Rust; pomiar to web uruchomiony z opcjami, które buduje port, przy zgodności generatorów z p6_m18_b
- zielony stan testów Rust na bazie (pochodzi z raportów FC)
- wydajność web kontra Rust na jednej maszynie; nazwy miast klastrów wobec pinu

UWAGI:
- Kolumna "sesja" dla Rust pochodzi z przybliżonego grafu wywołań po nazwach; rozbieżności "web na ścieżce, port nieosiągalny" przejrzano ręcznie.
- "W" oznacza, że plik testu z wektorami wymienia funkcję, a treść webu nie zmieniła się od pinu wektorów; nie jest to ocena pokrycia gałęzi.

KANDYDACI (szczegóły w sekcji 7 dokumentu): "Trudność miast-państw: Wyłączone" nie zeruje miast-państw w sesji; nieaktualne komentarze; zbiór nazw miast w build_cluster_spawn_plan; benchmark mierzy stary rdzeń; pusty coast.rs; mylące pole pin w wektorach M09-M12.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
