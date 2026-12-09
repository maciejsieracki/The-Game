STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-DOC-AUDIT-OLD-OPEN-STAMPS-TRIAGE-Q1
GOAL: triaż starych pozycji STATUS: OTWARTE (sierpień–wrzesień 2026) w PYTANIA-OTWARTE.md z werdyktem Z/G/P/O/N i dowodem.
ZMIANY/COMMIT: TRIAGE.md (nowy), 10-operator-claude.md (ten plik), jeden dopisek „TRIAŻ 2026-12-09” na końcu PYTANIA-OTWARTE.md. gra/ bez zmian. Baza: origin/main 7b6d0abd0d0e105ce507f4edff687d90a8fcfdc2. SHA commita: patrz pole sha w wyniku.
TESTY: NIE DOTYCZY (zadanie analityczne, bez builda i bez testów gry). Dowody: `git log origin/main` (11522 commitów, zapisany w scratchpad/mainlog.txt), grep po identyfikatorach tematów, odczyt kodu battleScene.ts:3632-3637 i :11178-11186.
BLOKADY: brak techniczny. Zakres ograniczony: nie każda z ~50 pozycji została odtworzona w przeglądarce ani prześledzona w kodzie — werdykty Z dla części opierają się na commitach i rejestrze, nie na pomiarze (NIE ZMIERZONO). Pozycje G/N wymagają reprodukcji przed dispatchem naprawy.
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator nakłada stemple wg TRIAGE.md; kandydaci G (P-MILET-ATENY-PRACOWNICY-NA-CUDZYM-HEKSIE, P-UMOWA-SUROWCOW-TECH-CHIP-NADAL-WYBIERALNY-PO-DODANIU, P-OKOLICA-DUBLOWANIE-HEKSA-MIEDZY-MIASTAMI, P-PERF-SCENE-STYLEDOVERLAYS-WYCIEK) do reprodukcji jako tematy R-WEB-*; pytania P do turnieju/właściciela wg zasad ABC (bez ponawiania pytania o P-CUDA bez zmiany stanu).
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Wpisy Z oparte na commitach: P-DYPLO-BILANS-GATE (e253e64a6 po nawrocie 08-29), P-PERF-SPOWALNIANIE (ff6dda1c3), P-BITWA-ATAK-DYSTANSOWY (189b2b0fe, 4dcb2f4f9), P-KONIEC-TURY-ZDARZENIA (a7de65b0e, bez osobnego werdyktu Evaluatora), P-NEWGAME-KREATOR-TOOLTIP (ab8c180de, bez werdyktu zamknięcia).
- Dwie pozycje Z ustalone przez odczyt kodu: P-BITWA-PODSUMOWANIE-NIGDY-NIE-WIDOCZNE (warunek `_battleStatsOpen`) i P-BITWA-SCENA-REJESTRACJA-PRZED-WYJATKIEM (rejestracja po konstrukcji). Obie wymagają potwierdzenia w przeglądarce.
- Pozycja P-TOOLTIP-CIV-UNIT-PANEL i pozostałe z 08-11..08-12 zamknięte commitami na main.
- Zgłoszenie kontrolne: `grep -nE 'STATUS:[[:space:]]*\*{0,2}OTWARTE'` daje 73 trafienia w PYTANIA-OTWARTE.md (nie 87 jak w dispatchu); część to nagłówki i cytaty.
- Nie założono żadnych nowych tematów ani sesji (zakaz z dispatchu).
