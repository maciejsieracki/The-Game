# C22/MIG15/TASK03/G30/OP/HOST-TWO-OFFERS-PREPARATION/01 — BLOCK

- UTC wyniku: `2026-12-28 19:42:49 UTC`.
- Sesja Codex wykonawcy: `01a2bdf8-29e9-7f53-aef7-c95ee6e0cb4e`. Bieżąca tura nie została jeszcze opublikowana w dostępnym `host-nativeG30.json` (snapshot 19:42:36 UTC); tura tej pracy: UNKNOWN. Produktowa sesja/tura: UNKNOWN, brak runtime.
- Pin lokalnego źródła: F1020 commit `0168941e3d084207402bd8fc4c21457764b3f703`; host ma użyć już otwartego builda `6d5853d1`, ale jego identyczność bajtów nie została potwierdzona w tej sesji.
- Statyczny dowód: `proposeToHuman` dopisuje każdą dopuszczoną propozycję do inboxu i tworzy ID z typem oraz długością kolejki. `humanPeaceRejectReason` blokuje tylko `zaproponuj_pokoj`; pakt i audiencja nie podlegają temu blokowi. Publiczny HUD wyświetla ofertę odbiorcy jako `li.civ-ihd-item[data-id]`. Źródło nie wskazuje zakazu współistnienia tych dwóch typów; hostowy przebieg musi to jeszcze potwierdzić.
- Host runner przygotowuje pakt oraz prośbę o audiencję przez normalny composer, wpisuje run tag do widocznych powodów/motywu, zamyka inbox przez zwykły przycisk, klika zwykłe zakończenie tury, weryfikuje ekran przekazania A→B i klika „Kontynuuj”. Na fotelu B odczytuje dokładnie po jednym tagowanym wierszu obu typów i dwa różne ID. Nie odpowiada na oferty.
- Runtime: **BLOCK**. Brak podłączonego hostowego Chrome/strony gry; host nie dostarczył jeszcze realnych etykiet foteli ani uruchomienia. Nie uruchomiono Chrome, produktu ani WSL. Nie powtarzano 7830/UNKNOWN i nie dotykano 7787 WIP.
- Testy: `node --test scratch/G30-TASK03-OP-HOST-TWO-OFFERS-PREPARATION/prepare.test.cjs` PASS 3/3; `node --check scratch/G30-TASK03-OP-HOST-TWO-OFFERS-PREPARATION/prepare.cjs` PASS. Helpery odrzucają podmianę pierwszego wiersza przez drugi, brak pierwszego, duplikat ID i brak tagu. Testy są lokalne, nie runtime produktu.
- Komenda hosta: `node scratch/G30-TASK03-OP-HOST-TWO-OFFERS-PREPARATION/prepare.cjs` (PowerShell env assignments i instrukcje w README).
- Ograniczenia: publiczne UI i jeden przebieg przekazania; brak odpowiedzi, wygaśnięcia, akceptacji, zapisu/odczytu. Pozytywny wynik wymaga żywej skrzynki odbiorcy z dwoma niezależnymi ID; ten artefakt sam nie potwierdza jeszcze, że build rzeczywiście utworzył obie.

## Artefakty wejściowe

| Plik | bajty | SHA-256 |
|---|---:|---|
| `prepare.cjs` | 9588 | `44770CC24797E71E6E845B8CE95F6A04FD012F065C416A52713B836CE7D81426` |
| `prepare.test.cjs` | 1752 | `07FB40785823784267855F32B78F640C8268BE71B3A59CCECBD7F5FAC3132980` |
| `README.md` | 2134 | `9781F28FCC3005F8B8E012B8B79AC6271D9BD674FB71EEA29492DCCFD7E3FF9A` |
