# Auto-Żywienie — bramki zintegrowanego kandydata

Operator Chromium: jawnie gpt-6-luna/high. Oceniany commit 2063cf0ae1e87626c52077f11bb9206df8cdee61, baza FALA 950 na main 0cdf93d0. GitHub potwierdził oba refy.

- TypeScript, 213 asercji bez Chromium, 91 asercji Chromium (304 łącznie), 66 asercji wojny T60, ograniczona próba serializacji, diff check i build Vite PASS.
- Pierwszy Chromium start nie osiągnął przeglądarki przez ENOSPC w /tmp. Powtórka z TMPDIR w shm zaliczyła 91/91.
- Produkcyjny bundle został uruchomiony w pełnej grze. Osiągnięto T1 i panel Spichlerza; odczyt ustawienia true → true nie potwierdza skutecznego przełączenia. Rozłączenie Cloud przerwało potwierdzanie końca tury i menu zapisu/wczytania. Wcześniejsza próba 51eb2718 potwierdza zapis/wczytanie na starej bazie.
- Status INFRA/BLOCK dla pełnej bramki bieżącej bazy. Przed powtórką sprawdzić, czy przerwany bieg pozostawił log, i czy Chromium jest wolne. Brak kwalifikacji do publikacji na tym etapie.
