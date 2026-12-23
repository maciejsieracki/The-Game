# DISPATCH R-CLAUDE-R3D-D2-ZRZUT-EKRANU-20261223 (dział D2 OKNO, pozycja D2-19)
TEMAT: R-CLAUDE-R3D-D2-ZRZUT-EKRANU-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Przydział orkiestratora (ZADANIA-DZIALOW.md D2 poz. 19); zwolnione miejsce po D2-22. Wybrana przed wcześniejszymi pozycjami, bo nie wymaga zajętych plików runtime.rs, scene.rs i move_anim.rs.

## KONTEKST
Wstępny grep webu (toDataURL, toBlob, preserveDrawingBuffer, screenshot, captureStream w gra/src) znalazł tylko komentarze w battle/battleScene.ts i preserveDrawingBuffer w ui/unitMiniPreview.ts:36. To poszlaka, nie dowód.

## NAJPIERW
Web, pin 07d2fbd72 (tylko git show): czy GRACZ może zrobić zrzut mapy lub okna gry: skrót klawiszowy, przycisk, menu, pobranie pliku, schowek, miniatura zapisu gry, udostępnianie. Sprawdź także gra/index.html, haki testowe (window.*) i odczyt pikseli (readPixels, drawImage z płótna gry).

## GOAL
Okno 3D ma zrzut ekranu dokładnie wtedy i tak, jak ma go web dla gracza; jeśli web go nie ma, wynikiem jest raport „nie dotyczy” bez kodu.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-zrzut.md: każda sprawdzona droga → jest/nie ma → plik:linia albo wzorzec i zakres przeszukania; osobno funkcje dla gracza i narzędzia testowe.
2. Web nie ma zrzutu dla gracza: STATUS z wynikiem „nie dotyczy”, zero zmian w kodzie.
3. Web ma zrzut: opis dokładnego zachowania i lista plików portu potrzebnych do zmiany; implementacja tylko w allowliście, w innym razie BLOCK z listą zajętych plików.
4. git diff --check czysty.

## ALLOWLISTA
dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-ZRZUT-EKRANU-20261223/** oraz, tylko w przypadku 3, nowe pliki w src-tauri/src/gpu3d/ i src-tauri/frontend-v2/public/map3d/input.js.
NIE: runtime.rs, scene.rs, move_anim.rs, camera.rs, renderer, engine, gra/.

## IZOLACJA
Worktree i gałąź claude-wip/d2-zrzut-ekranu, baza eaad84575d2e5e34cff92cbacf8accbe9ab067b6 (wip).

## BRAMKI
Bez zmian w kodzie: git diff --check i kontrola zakresu diffu; cargo i testy frontu nie są potrzebne. Ze zmianami w kodzie: gpu3d --lib bez filtra, clippy, fmt, testy frontu, tsc.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Brak trafień jednego wzorca nie dowodzi braku funkcji: podaj wszystkie użyte wzorce i sprawdź pełną listę skrótów klawiszowych oraz menu gry.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania. Dodanie funkcji, której web nie ma, wymaga decyzji właściciela: nie proponuj kodu.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-zrzut-ekranu-fc → integracja orkiestratora.
