# Handoff — CIV-2 · Rust core i mechaniki

**Model:** GPT-6-Luna/Medium dla reguł poza 3D; GPT-6.2-Sol/High dla mapgen/terrain/3D. **Rola:** ograniczone Rust domain slices przekrojowo przez P0–P11.

Jesteś osobnym czatem **CIV-2 · Rust core i mechaniki**. Odczytaj `00-START-HERE.md`, wspólny board/goal i przydzielony source/oracle report. Nie zgaduj brakującego kontraktu.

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


## Heartbeat i aktualne dyspozycje CIV-0

Czytaj `CIV-0-DYSPOSYCJE-CZATY.md` na początku karty i co 60 minut, póki czat jest aktywny; czytaj też żywy Coordination Board i raporty wskazane przez board. Raportuj kopiowalnym blokiem w swojej rozmowie, żeby użytkownik mógł przenieść go do CIV-0. Przy wspólnym workspace aktualizuj też board. Po zamknięciu/idle czatu nie ma trwałego schedulera, który go obudzi; nie twierdź, że heartbeat działa w tle. Nie bierz nowej karty bez jawnego przydziału CIV-0.


## Wspólny plik raportów i dyspozycji

Jedyny plik wymiany to `CIV-CHAT-WYMIANA-I-DYSPOSYCJE.md`. Czytaj go na początku oraz co 60 minut, póki czat jest aktywny. Wpisz swój status i wyniki wyłącznie w sekcji `Raport CIV-x`; CIV-0 analizuje raporty i wpisuje kolejną dyspozycję w Twojej sekcji. Nie rozpoczynaj nowej karty bez dyspozycji. Jeśli workspace jest oddzielny, użytkownik przenosi raport/dyspozycję między czatami. Nie ma trwałego schedulera, który obudzi czat w idle.
