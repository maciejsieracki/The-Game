STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-LOAD-CAMERA-Q1
GOAL: po wczytaniu zapisu kamera nie skacze na dystans ~316; widok jak po zalozeniu stolicy (22)
ZMIANY/COMMIT: kandydat 6f543acea0123a780a2a5a25e0de59742657b16f (baza 2b019d3e3). Allowlista OK: gra/src/main.ts (+14), gra/tools/load-camera-test.cjs, dokument analizy, 10-operator-claude.md. Brak zmian gra/data, formatu zapisu, osłabionych testów. Zmiana logiki poza kamerą: brak (blok if (regeneratedMapForLoad) tylko focusAt).
TESTY (własny bieg, npm ci --ignore-scripts w worktree): tsc 0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; ai-test 297/0; save-load-ai-cs-absorption-state 27/0; save-load-ai-state-fields 29/0; load-camera-test PASS (T0-T5 OK, mutacje M1,M2,M3,M4,M5b,M6 wszystkie czerwone).
ANALIZA KODU: camCtrl (main.ts 2434) i loadGameFromSlot są w boot(); regenerateWorldForLoad (51116) tworzy new CameraController z dist=|camera-target| (camera.ts 122), scene.ts 3107 camDist -> zgodne z diagnozą. focusAt ustawia dist 22 po restoreGameFromSave, tylko gdy mapa przebudowana; ścieżka bez przebudowy nietknięta; stary zapis bez zmian formatu.
BLOKADY: brak
RUNDY: ewaluacja 1
NASTĘPNY KROK: Final Control; zarzuty niżej do uwzględnienia
DEPLOY-PUSH: NIE WYKONANO
ZARZUTY (nieblokujące):
1. Test live (Chromium, sonda przed/po, zrzut) NIE ZMIERZONO - poprawka nie potwierdzona w przeglądarce; test dowodowy jest wyłącznie tekstowy (sprawdza obecność/kolejność kodu, nie zachowanie). Dopuszczalne wg dispatchu (pkt d), ale diagnoza 316 jest wywnioskowana z kodu + starych danych SAVEMAT r4, nie odtworzona.
2. Widok sprzed zapisu nie jest przywracany (zapis nie ma kamery); zawsze dystans 22 na pierwszym mieście gracza (cities.find ownerId===ME()), niekoniecznie stolicy. Zgodne z wariantem zastępczym dispatchu.
3. Dokument: wiersz save-load-roundtrip-state-drift-test "warstwa dynamiczna - patrz log w raporcie operatora" nie podaje wyniku (NIE ZMIERZONO powinno być jawne).
