# #422 / #417B · Obrona Operatora r1/5

```text
STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-RUSTPORT-P4-422-K5EXEC-H4-MANUAL-MODE-WIRING-Q1
```

Odpowiedź na ocenę `9ae3120dbd3eb68846ed32b1e1205e46c8bd510b`. Zmieniony kod Węzła 2 to `7c2172e60aeb0c2a48299077ca5821623a1623c1`, drzewo `4c7eb280443746d019eadf5b333c5badbd7a4a32`, `src-tauri` `de35527937147feb297821eb5006ccc6305b4f13`, `src-tauri/frontend` `1dd8719fd5ea58f3b81302e57927d2089a028f17`. Tożsamość z ocenianym engine potwierdza drzewo `db24ce17698c3dfc34ae5e30103999401b4f32ae`.

## Z1. Natywne okno Tauri

**Podtrzymany, INFRA.** Ostatni pomiar `socket(AF_UNIX)` zwrócił `EPERM`, a Xvfb zgłosił brak możliwości utworzenia gniazd nasłuchu. SHA-256 logu Xvfb `ce636de271bccc05b94b5e10f648b209cd78a584e03ebc49090f12c25b40eed3`. Pomyślny `cargo check` wcześniejszego `src-tauri` z tymczasowo rozstrzygniętym lockiem pozostaje odrębnym pomiarem kompilacji, SHA-256 `657bce7d81e241236149f653b529a2a87f65be317ef10ac20da16f533ce80111`. Sondy poniżej zastępują wywołanie Tauri transportem stdio do rzeczywistego `EngineBridge<CivEngineAdapter>`. Bramkę okna może zamknąć pomiar na uprawnionym runnerze GUI z rzeczywistym przyjęciem komendy przez skonfigurowane Tauri. W tej fazie nie użyto Cargo.

## Z2. Domyślne rozstawienie wielojednostkowe

**Zasadny.** `place_units_on_field` kończy się przed działaniem grup pinu. Potwierdzony łańcuch to `_initDeployUI` → `_autoGroupDeployByKind` → `_groupSelected` → `_setGroupDoctrine(gid, 'steady')` → `_applyGroupFormation` → `_applyFormationToUnits`. Aktor `a3` zaczyna na `(10,78)` po `_placeUnits`, po czym grupa przenosi go na `(14,78)`. `_endDeployPhase` zachowuje tę pozycję. Zamiana samego autogrupowania na no-op w sondzie pozostawia `(10,78)` i wygasza bezpieczny marsz w badanym wejściu. Pełny pin dochodzi do zwycięstwa atakującego w turze 48 z wyłomem i 63 rzutami. Dowody oceny mają SHA-256 `a6f10f8461c9e4fc13283383290679fc43e96d4936e7d374074822dd3a00d9c5` (pin), `49f8efe4c62bb85669695d22e36d70c2d8a3c26fed6d8e04a5497263b6ee4410` (no-op) i `c12f6af06faa87a99b4babd148a478762f627dea4c8379cf81b94426e78d1927` (Rust). [Rejestr 35.19 i D-ST-3](../../../rust-port/p6/P6-SIEGE-TAKTYKA.md)

Wąski dodatek r2 obejmuje domyślną inicjalizację rozstawienia z dowódcą. Ma przenieść wpływ domyślnych grup na pozycje, zajętość i dane formacji czytane przez sesję. Punkt startu to istniejące `place_units_on_field`, po którym trzeba odtworzyć podział pinu na role i wynik domyślnego ustawienia `steady`. Do pomiaru mają trafić deklaratywne wejście, oczekiwane pozycje oraz metadane formacji przed rozkazem, ślad pierwszego marszu i `done`, a następnie pełny wynik z HP, turą, wyłomem i liczbą rzutów. Kontrola przyczynowa ma odtworzyć czerwony wynik po pominięciu domyślnego grupowania. Osobne regresje to dotychczasowe wejście jednego oddziału na rolę, AUTO oraz Save/Load. Interaktywna edycja rozstawienia pozostaje poza tym dodatkiem. W tej Obronie zachowano źródła engine.

## Z3. Producent świata i generała

**Zasadna zależność świata gry.** `CreateSession` dał 0 obcych miast, 0 oblężeń, 0 generałów i ukrytą kontrolkę. Rustowy zapis legacy z `playable` po pominięciu `is_general` w projekcji i `stores.generals` wystartował w AUTO. Zapis pozbawiony `playable` został odrzucony jako `engine_rejected`. Ekran pokazał błąd wczytania. Zapis z kanonicznym znacznikiem otworzył tryb ręczny i realną kolejkę. Bramkę generała zachowano zgodnie z pinem. Kompletna ścieżka ze zwykłej gry zależy od producenta obcego miasta i generała albo od zatwierdzonego scenariusza startowego z tymi danymi. Ta zależność jest odrębna od korekty wejścia w UI i od domyślnego ustawienia grup w sesji.

## Z4. Dostępność sąsiadującego szturmu

**Naprawiony w Węźle 2.** Konfiguracja Tauri wskazuje `src-tauri/frontend`. W istniejącej liście celów pozostał warunek aktywnego oblężenia. Druga ścieżka wybiera sąsiadujące miasto innego właściciela, przy dodatnim ruchu, wojnie i budynku muru odczytanych z obecnego DTO. Dokładna sąsiedniość osiowa `|dq| + |dr| + |dq + dr| = 2` odpowiada `hex_distance` silnika. `SelectUnit` ustala właściciela wybranej jednostki. `StartSiegeStorm` nadal autorytatywnie sprawdza prawo szturmu i stan gry. Nazwa pola to „Cel szturmu”.

| Próba przez skonfigurowany DOM i rzeczywisty most | Wynik |
| --- | --- |
| Przed poprawką, ważny zapis bez `citySiege` | Sonda EXIT 1 na ukrytym wejściu, SHA-256 `e9c08d252ccc2f0e363b49a95f723cf8f2a8975695f7c3cb6265622e2a57e246`. |
| Istniejące oblężenie i samo sąsiedztwo | Kliknięcie rozpoczęło szturm. Rozkaz `submit` → `execute_queued` → `StepSiegeBattle` dał po cztery akcje ruchu oddziału 7004, `acted` i `refreshCount=1`. Ruch z `(11,77)` do `(13,77)` dla oblężenia i do `(11,73)` dla samej adiacencji. Obie próby bez odrzucenia. |
| Ważny skos osiowy `(5,2)` względem miasta `(4,3)` | Widoczna kontrolka i ręczny start zaakceptowany. |
| Zastane oblężenie przy zerowym ruchu | Widoczna kontrolka i ręczny start zaakceptowany. |
| Daleki heks i niesąsiedni skos `(5,4)` | Kontrolka ukryta, wymuszony start `not_adjacent`. |
| Sąsiedztwo przy zerowym ruchu, pokój, miasto bez muru i własne miasto | Kontrolka ukryta. Wymuszone wejścia odrzucone odpowiednio jako `anchor_cannot_attack`, `not_at_war`, `CityWithoutWall` i `not_enemy_city`. |
| Legacy z pominiętym generałem i legacy bez ciała `playable` | Odpowiednio zaakceptowane AUTO oraz odrzucenie zapisu jak w Z3. |

Sonda jsdom `/workspace/scratch/62ccd77a6698/422-defence/dom-bridge.cjs` ma SHA-256 `b11dfb5e1562b4bc651d90440f1c434f519568b887d45a829a4e4e7c892a21cd`. Używa gotowego binarnego procesu mostu z oceny. Każdy z 12 scenariuszy po poprawce zakończył proces kodem 0. Kontrola `node --check src-tauri/frontend/main.js` i `git diff --check` także kodem 0. Zmiana mieści się w dwóch plikach skonfigurowanego frontendu. SHA-256 macierzy `dom-matrix.log` to `716f7178fb59016be70d6647f7a8f386e8f6a5459c4b04dee82da417b6d06f34`, a binarki mostu `21ad51c4c3e24dd3768e43548b36c5398e56ff817af015b4cb3acce605f33b63`.

Odczyt gotowych binarek tego samego drzewa engine dał 10/10 dla kontraktu mostu, 1/1 dla ręcznego szturmu przez most i 31/31 dla Save/Load. SHA-256 `engine-readback.log` to `6c1b9b98f1163f0127b703fdd4dd226b0e1811436780aa77eb31f75ea07b9c4f`.

Następny etap to niezależny Final Control z odnotowanym brakiem dowodu natywnego i pozostającymi zależnościami Z2 oraz Z3.
