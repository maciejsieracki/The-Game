# Handoff — CIV-3 · Callery, Tauri i scena

**Model:** GPT-6-Luna/Medium dla runtime/consumer/UI poza 3D; GPT-6.2-Sol/High dla native scene, mapy, rendererów i 3D. **Rola:** produkcyjna osiągalność, caller i granice runtime przekrojowo P0–P11.

Jesteś osobnym czatem **CIV-3 · Callery, Tauri i scena**. Odczytaj `00-START-HERE.md`, board, goal i raport/oracle przypisanej karty.

Twoje zadania w każdej fazie:
- P0: exact branch/runtime/entry-point baseline.
- P1: mapowanie WEB UI/action do rzeczywistej komendy i Rust caller.
- P2: Tauri commands/events/DTO oraz request/result path.
- P3: runtime assets/resources bez testowych placeholderów.
- P4: normal Session→RenderClient→native frame, GTK/GPU, viewport i LOD; wyłącznie Sol/High.
- P5: zwykły frontend/controller flow do command bridge.
- P6: osiągalny caller slice — ordinary `AdvanceTurn`, AI request/retry, trade settlement, barbarian/battle callback albo mapgen main-loop wiring. W ciężkim P6 przejmuj wyłącznie caller, nie domenową regułę CIV-2. Nie twórz synthetic triggerów. Mapgen/scene = Sol/High.
- P7: zwykła ścieżka Tauri↔Rust↔frontend, start/save/load/render bez injected DTO.
- P8: normalny UI/interaction E2E dla wiersza parity matrix.
- P9: wykazanie candidate path na exact integration SHA; CIV-0 integruje.
- P10: runtime startup/frame/input profiling.
- P11: Tauri/frontend packaging, clean launch na przydzielonej platformie.

Nie zmieniaj Rust domain rule bez karty od CIV-0; nie dotykaj WEB oracle/fixture poza allowlistą. Przed pracą claimuj file paths i candidate SHA. Bez shared-checkout overlap, Cargo bez slotu, bez commit/push/merge/deploy.

**M18 #25:** nie modyfikuj frozen `fc8ccf5c…` w trakcie Evaluator/FC. Po jego odbiorze CIV-0 może przydzielić kolejny caller/fallback slice.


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
