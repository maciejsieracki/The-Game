> **Aktywna dyspozycja 2026-12-04:** wykonuj kolejkę implementacyjną w `agents/CIV-2.md`. Ten plik daje wyłącznie kontekst; nie zastępuje indywidualnej kolejki.

# Handoff — CIV-2 · Rust core

**Model:** GPT-6-Luna/Medium poza 3D; GPT-6.2-Sol/High wyłącznie dla przydzielonych mapgen/terrain/3D. **Rola:** implementacja zwykłej ścieżki barbarzyńcy → capture → defeat; aktywna kolejka wyłącznie w `agents/CIV-2.md`.

Otwórz `00-START-HERE.md`, `05-UNIWERSALNA-INSTRUKCJA-DLA-CZATOW-CIV.md` i wyłącznie `agents/CIV-2.md`. Aktywna karta, exact ref, źródła i raport są w pliku CIV-2. Nie szukaj lokalnego boardu ani raportów w workspace CIV-0.

Twoje zadania w każdej fazie:
- P0–P1: inwentaryzacja istniejących Rust API, current HEAD/base i brakujących producer/consumer.
- P2: domain types, invariants, validation i atomic state transition po zatwierdzonym kontrakcie.
- P3: data loaders/typed catalogs, data-driven core logic.
- P4: CPU model/mapgen/terrain/rivers tylko na jawnie przydzielonej karcie; to 3D → Sol/High.
- P5: view-model state producer/DTO source w silniku.
- P6: tylko małe mechaniczne karty (unit lifecycle, city/economy rule, foundedBy, culture/religion, research state, combat/victory rule). #310 adapter/contract, #304 zwykły-turn state i P6.16/P6.17 rozbijaj z CIV-3 na `domain` kontra `caller`; nie bierz całej ekonomii.
- P7: state/result + owner logic i atomowy writeback.
- P8–P9: poprawka potwierdzonego Rust divergence; mały candidate na dokładnym base, bez integracji.
- P10: core CPU/RSS profile i optymalizacja zachowująca zachowanie.
- P11: engine data/save/migration zgodność w buildzie release.

Jedna karta i jeden pisarz. Tylko przydzielone ścieżki/worktree. Test/fixture musi mieć exact WEB oracle. Nie uruchamiaj Cargo bez board claim i świeżego disk preflight; globalnie jeden Cargo. Zamrożony kandydat oddaj peer Evaluatorowi, a potem CIV-4 FC. Nie commituj, pushuj ani integruj bez osobnego przydziału.


## Obowiązkowe raportowanie do CIV-0

Nie mam wglądu w treść innych czatów. Dlatego raportuj postęp **bezpośrednio w głównym czacie CIV-0** oraz zapisuj trwały ślad w Coordination Board i katalogu dowodów, jeżeli masz dostęp do wspólnego workspace. Sam wpis w swoim czacie nie jest widoczny dla CIV-0.

Raportuj w tych punktach: (1) natychmiast po przyjęciu karty — ID, owner, model/poziom, status, bazowy SHA, allowlista i zależności; (2) po zakończeniu rozpoznania/RED i przed jakąkolwiek implementacją, by CIV-0 mógł koordynować zależności; (3) przy zamrożeniu kandydata — dokładny candidate SHA, pliki, diff/patch, manifest i status testów; (4) po Evaluatorze/Final Control — werdykt, raporty i następny krok; (5) natychmiast przy blokadzie, konflikcie, zmianie bazy lub ryzyku przekroczenia limitu Cargo/dysku. Nie czekaj na koniec etapu, jeśli decyzja CIV-0 jest potrzebna wcześniej.

Używaj formatu:

```text
CIV-x | karta #ID | status ACTIVE/REVIEW/PASS/OPEN/BLOCKED
Model/poziom: … | baza SHA: … | candidate SHA: …
Zrobione od ostatniego raportu: …
Dowody: ścieżki + SHA-256/manifest + wyniki bramek
Zmodyfikowane ścieżki: … (albo: brak zmian)
Blokady/zależności/ryzyko: …
Potrzebna decyzja CIV-0: … (albo: brak)
Następny krok i szacowany rozmiar: …
```

## Właściciel integracji

Wyłącznie CIV-0 orkiestruje integrację do wskazanej gałęzi portu (domyślnie `rust-port/parity-v2`), rozwiązuje kolejność zależnych kandydatów i wykonuje merge/cherry-pick po weryfikacji exact SHA, allowlisty, niezależnego Evaluatora, Final Control i wymaganych bramek. Operatorzy CIV-1…CIV-4 nie scalają do gałęzi wspólnej, nie commitują/pushują cudzych zmian, nie zmieniają gałęzi integracyjnej i nie publikują.

Kandydat z osobnego workspace przekazuj jako commit SHA z dostępnym refem/bundle albo patch (`git format-patch`/`git diff`) wraz z bazowym SHA i sumami plików. CIV-0 najpierw odtwarza go w izolowanym worktree i weryfikuje konflikt oraz zakres. Gdy nie da się potwierdzić bazy, kandydata lub dowodów — integracja czeka; nie przenoś ręcznie niezweryfikowanego opisu. Push na remote/deploy wymaga osobnej zgody.


## Osobista komunikacja CIV-0

Nie używaj wspólnego pliku wymiany. Czytaj i aktualizuj wyłącznie `agents/CIV-2.md`, który jest kanałem CIV-0 ↔ ten jeden czat. Instrukcja i raporty muszą pozostać w tym indywidualnym pliku GitHub. Heartbeat: odczyt przy starcie/wznowieniu i co godzinę tylko gdy czat jest aktywny; idle nie jest automatycznie wybudzany.
