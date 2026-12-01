# Okno eliminacji wychodzi poza ekran

Baza intake: b6e86da1de42c81195bbaddede6d403653ea1f42. Właściciel: do przypisania koordynatorowi wojska i zapisów. Gałąź robocza: codex/elimination-spectacle-viewport-scroll. Status: gotowe do przyjęcia po sprawdzeniu slotu. Role Operator / Evaluator / Final Control: gpt-6-luna high. Raport i natychmiastowy meldunek koordynatorowi po każdym etapie.

Dowód zgłoszenia: po zdobyciu Miletu (Grecja, miasto-państwo, tura 32) modal „Upadek państwa — Eliminacja!” z długą sekcją statystyk i bilansem zdobyczy wychodzi poniżej ekranu, nie daje się przewinąć do końca i zasłania dostęp do akcji. Pierwsze miejsce do sprawdzenia: gra/src/ui/eliminationSpectacle.ts oraz style kontenera i punkt wejścia po zdobyciu miasta.

Oczekiwane: wysokość okna ograniczona rozmiarem widoku z marginesem, bez powiększania przez długą zawartość. Wewnętrzny obszar treści przewija się pionowo do ostatniej pozycji, a akcje i zamknięcie pozostają dostępne. Zakres kodu: modal, jego style i ukierunkowany test. Zachować dane i mechanizm otwierania. Test: rzeczywisty modal z długim bilansem przy niskiej wysokości, kółko myszy, widoczna stopka i zamknięcie, ponowne otwarcie i standardowe okno z krótką treścią. Sprawdzić również zmianę rozmiaru okna.
