# Start — cztery osobne czaty do portu Rust/Tauri

## Możliwość otwarcia czatów

Orkiestrator nie ma narzędzia tworzenia osobnych, widocznych czatów Codex. Dostępne wewnętrzne podagenty nie spełniają tego wymagania. Użytkownik otwiera cztery nowe czaty, każdy podłącza przez wklejenie odpowiadającego pliku CIV-1…CIV-4. Obecny czat pozostaje CIV-0, orkiestratorem.

## Nazwy i modele

1. **CIV-1 · WEB, kontrakty i oracle** — Luna/Medium; Sol/High dla oracle 3D.
2. **CIV-2 · Rust core i mechaniki** — Luna/Medium; Sol/High dla kodu 3D/mapgen.
3. **CIV-3 · Callery, Tauri i scena** — Luna/Medium; Sol/High dla sceny/mapy/renderu.
4. **CIV-4 · Walidacja i bramki** — Luna/High dla review poza 3D; Sol/High dla 3D.

## Kolejność uruchomienia

Otwórz CIV-1, CIV-2, CIV-3, CIV-4 i wklej ich pliki startowe z tego katalogu. Daj czatom dostęp do tego samego repo/branch oraz do aktualnych `COORDINATION-BOARD.md`, `GOAL-NOC-RUST-20261202.md` i planu P0–P11. Jeśli każdy chat ma oddzielny workspace, dołącz aktualne pliki i przenoś do CIV-0 report/patch/candidate SHA; nie zakładaj automatycznej synchronizacji.

CIV-0 wpisuje ownera, kartę, estimate S/M/L, bazę, allowlistę, zależności, evaluator i FC. Nie rozpoczynaj karty bez claimu w board. Operacja jest jedną kartą na raz per owner, globalnie maksymalnie 4 aktywne karty, 1 karta 3D i 1 Cargo.

W każdej fazie P0–P11 wszyscy czterej mają odrębny slice. Pełny plan, fazową macierz i podział backlogu 1–32 znajdziesz w [PLAN-P0-P11-CHAT-DISTRIBUTION-20261204.md](../PLAN-P0-P11-CHAT-DISTRIBUTION-20261204.md). Dla danego zadania operator jest tylko jeden; evaluator jest innym chatem niż autor; Final Control wykonuje CIV-4 (albo CIV-0, gdy CIV-4 jest autorem narzędzia/testu).

Po każdym zamrożeniu: operator dostarcza report/patch/fixture/manifest; CIV-0 wskazuje nieautora jako evaluator; po PASS CIV-4 robi independent Final Control; CIV-0 aktualizuje status. Nie ma push/merge/publication bez osobnej zgody.


## Obowiązkowe raportowanie do CIV-0

Nie mam wglądu w treść innych czatów. Dlatego po każdym ważnym etapie wypisz w swojej rozmowie kopiowalny raport dla CIV-0, który użytkownik przeniesie do głównego czatu. Jeśli masz dostęp do wspólnego workspace, zapisz też status i linki do dowodów na żywym Coordination Board. Sam wpis w swoim czacie nie jest widoczny dla CIV-0.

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
