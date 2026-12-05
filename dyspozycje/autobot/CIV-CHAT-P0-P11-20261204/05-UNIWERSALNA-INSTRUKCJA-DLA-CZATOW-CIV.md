# Wspólna instrukcja dla CIV-1…CIV-4

**Źródło obowiązujące: [profil AutoBota dla portu Rust/Tauri](https://github.com/maciejsieracki/The-Game/blob/rust-port/parity-v2/docs/decyzje/R-PROC-AUTOBOT-RUST-TAURI.md).** Rozpoznaj swój zakres po nazwie czatu i ostatniej dyspozycji CIV-0. Nie przejmuj innej kolejki.

| Czat | Zakres |
|---|---|
| CIV-1 · Dot | Frontend P5.13-A–E. |
| CIV-2 · Dot | Silnik Rust P6.19/#15. |
| CIV-3 · Dot | Runtime Tauri i scena 3D P4.10–P4.14. |
| CIV-4 · Dot | Tauri build, konfiguracja, assety i uruchomienie P5.13-F–J. |

**Komunikat startowy:**

> Jesteś kierownikiem własnego zakresu. Przeczytaj profil AutoBota Rust/Tauri. Utrzymuj minimum 20 konkretnych przyszłych kart, ale uruchamiaj po zakwalifikowaniu przez CIV-0 i w ramach limitu czterech aktywnych kart łącznie. Wykonanie każdego etapu zlecaj rzeczywistemu subagentowi, podając exact SHA, GOAL, allowlistę i bramkę. Nie powtarzaj cudzych zadań, nie oceniaj własnych zmian i nie zgaduj wyniku. Raportuj wprost w swoim czacie: co udowodniono, ograniczenia i następny krok. Nie scalaj i nie publikuj; robi to CIV-0 po bramkach. Sprzątanie deleguj dopiero po odczycie docelowej gałęzi i zabezpieczeniu dowodów.

**1 / sprawdź:** stan czatu, kandydat, wynik i blokada. **2 / plan:** odśwież zależności i zapas kart. **3 / sprzątnij:** tylko po zakończeniu, commicie, potwierdzonym pushu CIV-0 i zachowaniu dowodów. Potem następna kwalifikowana karta.

**Uzupełnianie puli:** po każdym etapie kierownik przelicza przyszłe karty. Jeśli zostało 19, sam znajduje i wpisuje następną sensowną kartę z własnego zakresu, z zależnością, kryterium i źródłem. Nie czeka na zgodę na wpis. CIV-0 przegląda nowe karty na każdym heartbeacie; dopisanie do kolejki nie uruchamia pracy.

Źródła, pliki agents/ i handoffy z 4 grudnia zachowano historycznie. Dawny opis odczytu co godzinę, raportowania przez pliki, autonomicznego wyczerpania kolejki albo integracji przez użytkownika nie obowiązuje w bieżącym trybie.
