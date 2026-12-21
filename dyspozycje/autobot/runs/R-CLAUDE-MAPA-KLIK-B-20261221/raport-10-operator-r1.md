STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-MAPA-KLIK-B-20261221
GOAL: panel informacji o wybranym kafelku z DTO frontu + wybór stolicy na zaznaczonym heksie (parytet z webem, pin 07d2fbd72)
ZMIANY/COMMIT: 13d707356a05b41575403dc76d7c4df7c641b869 (claude-wip/mapa-klik-b); pliki: frontend-v2/src/ui/hexInfoPanel.ts (nowy), src/ui/hexInfoPanel.test.mjs (nowy, 8 testów), src/ui/foundFirstCityPanel.ts, src/main.ts
WEB (odczyt): main.ts:6788-6835 buildHexContextPanelMessage (teren, plon, złoże, ulepszenia, miasto/nazwa/ludność/właściciel, jednostka); main.ts:16445-16530 handleFoundCityMapClick/tryFoundPlayerCityAt (web zakłada pierwsze miasto na heksie KLIKNIĘTYM; canFoundPlayerCityAt 12923: canFoundCity + validateFirstPlayerCityPlacement + isInStartReveal). Wniosek: przycisk używa zaznaczonego heksa jako position (x=q, y=r; potwierdzone engine: q=position.x); bez zaznaczenia komenda bez position (pole startowe). Legalność rozstrzyga silnik; błąd -> komunikat, bez render_session.
PANEL (pola z DTO): widoczność (fog 0/1/2), teren, rzeka (krawędzie), nakładka, złoże, ulepszenie, wioska, droga, terytorium (frame.territory + owners.displayName), miasto (nazwa ze state.cities po position, ludność), jednostki (typeId, właściciel, HP). Nieodkryty kafel nie ujawnia zawartości.
BRAKI ENGINE (nie zmyślone): plony kafla i Moc pola (HexTooltipViewDto nie dostępny przez most frontowy), koszt/gating założenia miasta po stronie UI (walidacja tylko po odrzuceniu silnika), CityViewDto bez nazwy (nazwa tylko ze state.cities), display_name właściciela opcjonalne (fallback „gracz o id N”), brak mapowania etykiet dla nakładek/ulepszeń/złóż (surowe klucze).
TESTY PRZED: tsc 0; 15 plików .mjs zielone; npm run check rc=0; harness:mapa-duza rc=0.
TESTY PO: tsc --noEmit 0; 16 plików .mjs, 0 fail (nowe 8 testów: panel z atrapy DTO, nieodkryty/poza mapą, found z position (jedno send, potem render_session), bez zaznaczenia bez position, błąd silnika bez render_session, integracja attachHexSelection, wpięcie w main.ts); npm run check rc=0; harness:mapa-duza rc=0 (klik 1.66 ms/klik, 0 niezgodności); git diff --check rc=0.
BLOKADY: brak (nie uruchamiano natywnej aplikacji Tauri; brak weryfikacji w realnej przeglądarce panelu — tylko jsdom)
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
