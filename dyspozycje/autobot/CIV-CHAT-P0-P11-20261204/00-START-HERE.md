# CIV-0…CIV-4 — pakiet koordynacyjny P0–P11

Stan dokumentów: 2026-12-04. CIV-0 to główny czat orkiestratora; CIV-1…CIV-4 to cztery osobne czaty uruchamiane przez użytkownika. Nie ma narzędzia, którym CIV-0 otworzy te widoczne czaty.

## Pliki wspólne

- `CIV-CHAT-WYMIANA-I-DYSPOSYCJE.md` — wspólny raport wszystkich czatów i dyspozycje CIV-0; czytaj przy starcie i co godzinę w aktywnej pracy.

1. `01-PLAN-P0-P11-DISTRIBUTION.md` — podział odpowiedzialności w każdej fazie, model współpracy i początkowe przydziały.
2. `02-COORDINATION-BOARD-SNAPSHOT.md` — snapshot stanu kart z chwili przygotowania pakietu. Przed każdą pracą sprawdź żywą tablicę w bieżącym workspace/CIV-0; snapshot nie jest źródłem nowszego statusu.
3. `03-GOAL-NOC-RUST-SNAPSHOT.md` — snapshot goal/backlog. Zawsze sprawdź bieżący goal przed claimem.
4. `04-PLAN-PORT-P0-P11-STATUS.md` — szczegółowy plan portu ze statusami P0–P11.
5. `05-UNIWERSALNA-INSTRUKCJA-DLA-CZATOW-CIV.md` — wklej jako pierwszą, wspólną instrukcję w każdym nowym czacie.
6. `handoffs/01…04-*.md` — wklej po niej indywidualny zakres CIV-1…CIV-4.

## Zasady pracy

- Każdy czat ma jedną nazwę CIV-1…CIV-4 i wykonuje wyłącznie swój przydzielony slice. CIV-0 ustala kartę, ownera, bazowy SHA, allowlistę, zależności, Evaluatora i Final Control w żywym boardzie.
- Przed rozpoczęciem odczytaj instrukcję swojego czatu, żywą `COORDINATION-BOARD.md`, aktualny goal, plan P0–P11 i źródłowe raporty karty. Nie zakładaj, że snapshot z pakietu jest aktualny.
- Jeden operator na kartę; evaluator nie może być autorem; Final Control następuje po PASS Evaluatora. Nie edytuj wspólnych ścieżek równolegle. Pracuj w osobnym worktree/kandydacie z allowlistą.
- Model dla 3D/mapgen/scene: GPT-6.2-Sol/High. Zakres poza 3D: operator/preflight/test-authoring GPT-6-Luna/Medium; evaluator i Final Control GPT-6-Luna/High. Dobierz model do konkretnej karty.
- Maksymalnie jedna aktywna karta 3D i jeden proces Cargo. Cargo tylko po claimie oraz świeżym preflight miejsca i slotu.
- Statusy, raporty i dokładne SHA przedstawiaj jako kopiowalny blok do przekazania CIV-0; przy dostępie do wspólnego workspace rejestruj je też na boardzie. Nie publikuj, pushuj ani integruj bez osobnego przydziału/zgody.

## Jak otworzyć

Otwórz cztery osobne czaty. W każdym najpierw wklej `05-UNIWERSALNA-INSTRUKCJA-DLA-CZATOW-CIV.md`, a następnie osobny handoff: `handoffs/01-CIV-1-WEB-ORACLE.md`, `handoffs/02-CIV-2-RUST-CORE.md`, `handoffs/03-CIV-3-CALLERY-TAURI-3D.md` oraz `handoffs/04-CIV-4-WALIDACJA.md`. Jeśli czaty nie współdzielą tego repo/workspace, dołącz im odpowiednie pliki i przenoś ich raporty/kandydat SHA przez CIV-0. Nie zakładaj automatycznej komunikacji między czatami.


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


## Granica integracji

Integrację na gałąź portu prowadzi wyłącznie CIV-0 po odbiorze kandydata, Evaluatora, Final Control oraz właściwych bramek. Czaty CIV-1…CIV-4 nie scalają, nie pushują i nie publikują. Do przejęcia pracy z oddzielnego workspace potrzebny jest commit/ref lub patch/bundle z dokładnym SHA bazy, SHA kandydata, allowlistą i manifestem. Push/deploy wymaga osobnej zgody.


## Heartbeat i aktualne dyspozycje CIV-0

Czytaj `CIV-0-DYSPOSYCJE-CZATY.md` na początku karty i co 60 minut, póki czat jest aktywny; czytaj też żywy Coordination Board i raporty wskazane przez board. Raportuj kopiowalnym blokiem w swojej rozmowie, żeby użytkownik mógł przenieść go do CIV-0. Przy wspólnym workspace aktualizuj też board. Po zamknięciu/idle czatu nie ma trwałego schedulera, który go obudzi; nie twierdź, że heartbeat działa w tle. Nie bierz nowej karty bez jawnego przydziału CIV-0.


## Wspólny plik raportów i dyspozycji

Jedyny plik wymiany to `CIV-CHAT-WYMIANA-I-DYSPOSYCJE.md`. Czytaj go na początku oraz co 60 minut, póki czat jest aktywny. Wpisz swój status i wyniki wyłącznie w sekcji `Raport CIV-x`; CIV-0 analizuje raporty i wpisuje kolejną dyspozycję w Twojej sekcji. Nie rozpoczynaj nowej karty bez dyspozycji. Jeśli workspace jest oddzielny, użytkownik przenosi raport/dyspozycję między czatami. Nie ma trwałego schedulera, który obudzi czat w idle.
