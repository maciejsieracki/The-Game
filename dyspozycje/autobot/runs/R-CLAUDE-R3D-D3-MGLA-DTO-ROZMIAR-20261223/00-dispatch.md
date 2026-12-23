# DISPATCH R-CLAUDE-R3D-D3-MGLA-DTO-ROZMIAR-20261223 (dział D3 SILNIK-DTO, pozycja 6)
RUNDA: 1/5. DATA: 2026-12-23. DOMAIN: GAME. ŚCIEŻKA: A (Workflow, skrypt z wip po d1ec17fb2). MODEL: OPUS/low na wszystkich etapach.
WYZWALACZ: przydział orkiestratora (ZADANIA-DZIALOW.md, D3 poz. 6); zwolnił się slot po D3-2. Poz. 4 czeka, bo dzieli bridge_contract z trwającą poz. 3.
BAZA: ec43520e93003ff2aecd465824c36a3872081a97 (wip).

## KONTEKST
- Mgła w kompaktowym render_session (src-tauri/src/render_payload.rs, format 2): CompactFrame.fog = RLE płaskie [kod, długość, ...] (encode_frame/rle) oraz reveal: Option<FogRevealDto> (revealAllLand, riverRevealKeys).
- Jedyny limit rozmiaru to cała odpowiedź: test compact_render_session_standard_168x120_is_small_and_lossless w src-tauri/src/lib.rs:567-594 (<= 500 000 B). Ostatni pomiar: 323 868 B. Ten test mierzy jeden stan sesji; ile bajtów zajmuje sama mgła i jak rośnie przy postrzępionym odkryciu mapy, nie jest zmierzone.
- Web pin 07d2fbd72: setFog/refreshFog w main.ts (ok. 12804-13506) i render/scene.ts (ok. 3432-3654).

## NAJPIERW
Stan PRZED (testy z BRAMKI) i pomiar bajtów samej mgły (fog + reveal) oraz jej udziału w całości przy 168x120.

## GOAL
Rozmiar danych mgły w render_session przy 168x120 jest zmierzony na realistycznych i najgorszych stanach i pilnowany testem z limitem.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela bajtów mgły (fog, reveal, udział w całości) dla co najmniej: start gry; sesja po wielu ruchach zwiadu komendami silnika; mgła wyłączona; revealAllLand; najgorszy syntetyczny układ RLE (szachownica stanów), jawnie oznaczony jako syntetyczny.
2. Test z osobnym limitem dla mgły, uzasadnionym pomiarem (zapas podany liczbowo), oraz bezstratność encode -> decode dla każdego stanu z tabeli.
3. Istniejący limit 500 000 B całości bez zmian; sprawdź, czy najgorszy układ mgły go nie przekracza, i podaj wynik.
4. Test czerwienieje po mutacji (np. wyłączenie RLE).
5. Format drutu bez zmian. Gdyby pomiar wykazał realne przekroczenie, opisz wariant kodowania i jego koszt w raporcie jako DECISION_REQUIRED; nie zmieniaj formatu samodzielnie.

## ALLOWLISTA
src-tauri/src/render_payload.rs i src-tauri/src/lib.rs (wyłącznie testy i stałe limitu testowego); nowe testy w src-tauri lub rust-port/client/tests; dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-MGLA-DTO-ROZMIAR-20261223/.
NIE: src-tauri/src/gpu3d/** (D2), rust-port/renderer/src/** (D1), rust-port/engine/src/** i bridge_contract (trwająca poz. 3), rust-port/client/tests/bunt_oblezenie_silnik.rs (poz. 5), frontend, mapgen (D4), gra/.

## BRAMKI
src-tauri: cargo test --lib; client jeśli dotknięty; clippy zmienionych testów, fmt, git diff --check. Znany dług: incompatible_msrv w engine/src/bridge.rs:34 może blokować clippy src-tauri (osobna poz. 16); zapisz to, nie naprawiaj.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz limitu dobranego "pod wynik" bez podania pomiaru i zapasu. Zakaz przedstawiania układu syntetycznego jako stanu z gry.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu.
