> **Dla agentów CIV:** ten dokument jest historycznym snapshotem planu i części statusów, w tym opisuje lokalny checkout CIV-0. Nie próbuj pobierać lokalnych ścieżek/raportów. Aktywny exact ref i pliki do czytania są wyłącznie w Twoim `agents/CIV-x.md`; jego instrukcja ma pierwszeństwo.

# Plan portu The Game Web → Rust/Tauri — aktualizacja stanu 2026-12-04

## Zakres i podstawa oceny

To jest aktualizacja planu P0–P11 z `dyspozycje/rust-port/PLAN-PORT-RUST-TAURI-20261020.md`, ostatniej znalezionej rewizji z 2026-11-07 w commitcie `c84019a453e14a01c7a2fb77bb7a915732727b59` (blob planu `bc616ecec724130c7e95ddf0b4dc140e724879f7`, SHA-256 kopii `2b0f65e60949627d39b6a5e6750eb02940311df1a24859603bc07071f658cab5`). Źródłowy plan z 20 października i update z 7 listopada są w historii Git; w aktualnym checkoutcie `rust-port/parity-v2` te pliki nie występują. `REJESTR-RUST.md` i `KOLEJKA-RUST.md` nie zostały odnalezione w bieżącym repo. Wcześniejszy audyt z 2026-11-11 też stwierdza, że `REJESTR-RUST.md` nie istnieje w repo. Z tego powodu poniższy stan łączy plan historyczny z raportami AutoBot, testami, pinami i bieżącą kolejką — nie przypisuje statusów do nieobecnego rejestru.

Stan kodu na początek przeglądu: lokalny branch `rust-port/parity-v2`, HEAD `25add5e590751e3647cd6db050c3b33069ba15db`; zdalny `origin/rust-port/parity-v2` wskazuje `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70`. Lokalny checkout ma zachowane niezintegrowane zmiany i dowody; pełne testy tego dirty tree nie zostały wykonane. Współczesny web pin używany przez aktualne wektory to 07d2. Lokalne operacje AutoBot pozostają nieopublikowane.

Statusy: **ZAMKNIĘTA** = kryterium planu uzyskane dla zarejestrowanego zakresu; **CZĘŚCIOWA** = istnieje kod/testy lub podbramki, ale brak pełnej ścieżki produkcyjnej/parytetu; **OTWARTA** = brak pełnej bramki; **WZNOWIONA** = historyczny rezultat istnieje, lecz wymaga aktualizacji do bieżącego weba/HEAD.

## P0 — kalibracja i pinning — ZAMKNIĘTA, z odświeżeniem dla każdego nowego zakresu

- P0.1–P0.2: ustalono repo i piny web/Rust, manifesty i regułę rozpoczynania zakresu od świeżego odczytu. Obecna sesja ma jawnie zapisane local HEAD, zdalny branch i web pin 07d2.
- P0.3: istniał wcześniejszy przegląd istniejącego silnika i testów. W obecnym dirty tree nie wykonano pełnej budowy/testów, bo wolne miejsce jest poniżej bezpiecznych progów.
- P0.4–P0.6: Rust traktowany jako baza do adaptacji; gałąź `rust-port/parity-v2` jest docelową gałęzią; proces AutoBot zachowuje osobne kandydaty i audytowalne dowody.
- Utrzymanie: pin i status HEAD trzeba ponownie sprawdzić przed każdą bramką. Lokalny commit nie oznacza integracji ani publikacji.

## P1 — audyt weba i reference pack — HISTORYCZNIE ZAMKNIĘTA, WZNOWIONA DLA DRYFTU

- P1.1–P1.14: katalog źródeł, danych, widoków, komend i podsystemów został wykonany w pierwotnym audycie.
- P1.15–P1.18: powstały referencje i macierz web → Rust → scenariusz. Update z 7 listopada opisywał 30 plików danych, 300 plików `gra/src` sklasyfikowanych REUSE/ADAPT/REPLACE/UNKNOWN i 41-wierszową syntezę P1.
- P1 pozostaje historycznie zaliczona jako reference pack, ale nie jest świeżym dowodem pełnego parytetu: web zmienił się po wielu Rust pinach. Obecne REPIN/regression sweep dla handlu, korupcji, brązu, UI i mapgen jest nadal potrzebny.
- Bieżące zadania obejmują aktualny pin 07d2 i konkretne odtworzenia WEB; stare fixture’y są oznaczane jako historyczne, gdy nie reprezentują aktualnego źródła.

## P2 — kontrakt domeny i adapter Tauri — ZAMKNIĘTA DLA PIERWSZEGO KONTRAKTU, CZĘŚCIOWA DLA AKTUALNEJ ŚCIEŻKI

- P2.1–P2.4: istnieją modele domenowe, `GameState`, encje, seedy/RNG i niezmienniki dla wielu podsystemów.
- P2.5–P2.6: istnieją komendy i eventy Rust/Tauri, ale nie wszystkie gameplayowe producenci i konsumenci są osiągalni w zwykłej turze.
- P2.7: istnieje wersjonowany Rust save i migracje; zgodność end-to-end z Web save v3 i mapSnapshot nie jest domknięta.
- P2.8–P2.13: adapter i macierze testów istnieją w częściach; bieżące #310 D1–D6 pozostaje bez zatwierdzonego kontraktu, a #304 czeka na kontekst/producent/atomowy writeback.
- Status: podstawowy kontrakt był wcześniej zamknięty, ale nie kwalifikuje to niepodłączonych nowych systemów do PASS.

## P3 — fundament, dane i assety — ZAMKNIĘTA Z UWAGAMI; AKTUALNE ZMIANY DANYCH CZEKAJĄ NA GATE

- P3.1–P3.4: toolchain, konfiguracja, diagnostyka i baza projektu zostały ustanowione.
- P3.5–P3.7: port danych i loader/walidator wykonano w pierwszym cyklu; źródłowy update z 7 listopada oznaczał 30 plików danych i CI zielone.
- P3.8–P3.12: assety i fixtures/testy istnieją, ale formalna bramka P3 miała historycznie FAIL pomiarowy zamknięty decyzją administracyjną P3-13R. Oznaczam to „zamknięte z uwagami”, a nie bezwarunkowym pełnym PASS.
- W dirty tree są obecnie zmiany katalogów danych. Nie uznaję ich za zweryfikowane na bieżącym HEAD, dopóki nie przejdą dokładnych testów.

## P4 — model świata i renderer — CZĘŚCIOWA

- P4.1–P4.5 CPU/model: geometria heksów, teren, część mapgen, rzek, granic, widoczności oraz modeli obiektów istnieje. Duża część wcześniejszych modułów CPU uzyskała testy i FC.
- P4.6–P4.10: renderer mapy, viewport i interakcje istnieją w kodzie, ale zwykła ścieżka sesji Tauri nie pokazuje jeszcze kanonicznej wygenerowanej mapy i rzek.
- P4.11: assety są częściowo podłączone. P4 L3 dla UnitRenderer/LOD/merge/puli i wejście Uint16/32 do wgpu pozostają otwarte.
- P4.12–P4.14: część fixture map i kontroli istnieje. Brak końcowej, niezależnej weryfikacji całego normalnego native GTK/GPU first-frame.
- Bieżący M18: istnieją izolowane testowe slice’y kolejnych faz mapgen. Pierwsze dziesięć grid trace i pięć pierwszych dry tributary zostały odtworzone dokładnie na WEB oraz statycznie sprawdzone przez FC; nie zostały zintegrowane ani wszystkie skompilowane. Nie są dowodem ukończenia pełnego generatora.
- P4 GPU/native: wymaga realnego środowiska/uruchomienia i pixel/scene controls; pozostaje otwarte.

## P5 — frontend/UI 1:1 — CZĘŚCIOWA, PIN UI WYMAGA REPIN

- P5.1–P5.12: shell, onboarding, ekrany, panele, HUD, style i sporo kontrolek zostały wykonane w poprzednich etapach. UI-3 A–E uzyskał historyczny PASS względem pinu 9b019a7d8.
- P5.13: częściowo podłączone do Rust/Tauri, ale DTO i hooki controller v2 dla części systemów gameplayu nadal nie mają producenta lub zwykłej ścieżki.
- P5.14–P5.15: porównania ekranów i ewaluacje istnieją dla wcześniejszych pinów; obecne zmiany weba (po 9b019a7d8) wymagają REPIN-UI-4.
- K09C/K09D oraz część hooków czeka na DTO/producenta z P6. UI nie jest jeszcze pełną ścieżką gry 1:1 na bieżącym WEB.

## P6 — gameplay core — CZĘŚCIOWA, NAJWIĘKSZY OTWARTY OBSZAR

P6 ma najwięcej zależności. Wiele helperów i modułów ma testy, lecz te same systemy często nie są w zwykłym `AdvanceTurn` lub zwykłym produkcyjnym wywołaniu. Status oznacza parytet funkcjonalny, nie samą obecność pliku Rust.

| Podfaza | Status na 2026-12-04 |
|---|---|
| P6.1 stan początkowy, seed, inicjalizacja | **CZĘŚCIOWA/ZASADNICZO ZROBIONA**: podstawowy start istnieje; hot-seat i aktualne REPIN nazw/seedów wymagają oddzielnych dowodów. |
| P6.2 walidacja komend/transakcyjność | **CZĘŚCIOWA**: istnieje szeroki kontrakt komend, ale brak pełnej transakcyjności i wszystkich zwykłych callerów. |
| P6.3 teren/przechodniość/koszty ruchu | **ZASADNICZO ZROBIONA dla podstawy**; pełny generator oraz nowe mapgen i renderer są nadal otwarte. |
| P6.4–P6.5 jednostki/lifecycle/move/HP/manpower/upgrade | **CZĘŚCIOWA**: wiele modułów i wektorów jest zintegrowanych, ale lifecycle i część aktualnego REPIN/produkcyjnego wywołania pozostają otwarte. |
| P6.6–P6.8 miasta/ekonomia/produkcja/worked tiles | **CZĘŚCIOWA**: szeroka logika miasta i economy ticks jest w Rust; #304 nie ma kompletnego zwykłego-turn context builder/consumer i atomowego writeback. W #310 D1–D6 brak autorytatywnego kontraktu. REPIN aktualnych receptur/limitu/źródeł także otwarty. |
| P6.8I auto-ulepszenia | **CZĘŚCIOWA**: pass historyczny dla pinu 4bbef081d, ale web zmieniał reguły wielokrotnie; current-pin regression i exact tests są nadal potrzebne. |
| P6.9–P6.10 tury gracza/świata | **CZĘŚCIOWA**: istnieją turn-economy i AI-turn moduły, lecz nie wszystkie zdarzenia, marsze, queue/order i ordinary-turn integration są zgodne/osiągalne. |
| P6.11–P6.12 AI, armie, wymuszone wojny | **CZĘŚCIOWA/OTWARTA**: podstawowe AI i kampanie istnieją; forced-war waves, koncentracja armii, home defense, target selection, limit stosu i aktualne zwykłe ścieżki wymagają dalszego portu. W7 pokoju AI–AI ma adapter, ale ordinary-turn producer/consumer/atomic settlement nie jest domknięty. |
| P6.13 walka/oblężenie/łup | **CZĘŚCIOWA**: combat i battle renderer istnieją; pełne głodzenie/kapitulacja/wypad/wejście do miasta/limity/łup/transfer wymagają domknięcia na bieżącym WEB. |
| P6.14 dyplomacja | **CZĘŚCIOWA**: część wojna/pokój/truce istnieje; wielowojny, wymuszone wojny, relacje, oferty, negocjacje i zwykłe AI decyzje są niepełne. |
| P6.15 handel | **CZĘŚCIOWA**: route/trade helpery istnieją; aktualne contact-only, 10-tur zerwanie i port-aware premia oraz ordinary-turn producer są otwarte. |
| P6.16 kultura/religia | **CZĘŚCIOWA**: komponenty istnieją; pełny current-pin ordinary city tick wymaga snapshotu wonder/territory/queue/work-pool i #304. Dotychczasowy replay manualnie przeniesiony nie jest pełnym oracle. |
| P6.17 cuda/technologie | **CZĘŚCIOWA**: placement/territory istnieją; transfer cudu i trwały research owner/queue/science tick w normalnej turze są otwarte. |
| P6.18 państwa-miasta/barbarzyńcy | **CZĘŚCIOWA**: barbarian helpers istnieją, lecz część city-state kodu była martwa produkcyjnie; aktualna aneksja/zdobycze i zwykły producent AI/barbarian ataku wymagają pracy. |
| P6.19 zwycięstwo/porażka | **CZĘŚCIOWA**: część predicates i victory wiring jest w ordinary turn, lecz osiągalny scenariusz porażki po utracie ostatniego miasta nie ma normalnego attack producer; pełna macierz zwycięstw/klęsk otwarta. |
| P6.20–P6.22 save/load/replay | **CZĘŚCIOWA**: Rust SaveSnapshot v2 i ReplayLog mają wersjonowanie/testy, ale nie wykazano zgodności Web v3; mapSnapshot nie jest kanonicznie przechowywany/przywracany i zwykły load/save gubi pełną mapę. |
| P6.23 testy regresyjne | **W TOKU**: dużo testów wektorowych, ale nie wszystkie na exact bieżącym dirty HEAD; pełne Cargo gate wstrzymane limitem dysku. |
| P6.24 niezależny evaluator gameplayu | **W TOKU**: niezależne evaluatory i FC dla bounded tasków; brak końcowego niezależnego audytu całej gry. |
| Mapgen M00–M18 | **CZĘŚCIOWA**: historyczne M00–M14 w dużej części wykonane; current mapgen M17/M18 obejmuje niezintegrowane testowe candidate slices. W bieżącej M18 pierwszych grid calls/tributary istnieją exact fixtures i static FC dla ograniczonych slices; pełne phases, placement, Cargo na scalonym HEAD i scene path nie są zakończone. |

## P7 — integracja Rust ↔ Tauri ↔ frontend — OTWARTA, ZALĄŻKI ISTNIEJĄ

- P7.1–P7.2: Tauri commands/events i wrapper istnieją, część adapterów jest zintegrowana (W9/#422 i W7 bilateral valuation na lokalnym branchu), ale pełny re-run exact dirty HEAD, wszystkie komendy i wszystkie DTO nie są zamknięte.
- P7.3–P7.5: część loading/UI/bridge istnieje; #403 first-frame, selektywny runtime artifact selection, normalna sesja mapy i brak syntetycznego `GetRenderMap` pozostają otwarte.
- P7.6–P7.7: save/load Rust istnieje, ale pełne Web mapSnapshot round-trip i restart z tą samą mapą nie.
- P7.8–P7.10: brak pełnej normalnej ścieżki E2E start→setup→map→akcja→turn→save z niezależnym evaluator/FC na bieżącym HEAD.

## P8 — pełny parity pass — OTWARTA

- P8.1: istnieją konkretne web pins i dokładne testy dla wielu wycinków (korupcja, brąz, M18); brak wspólnego, aktualnego seed/config matrix na całym projekcie.
- P8.2–P8.12: nie wykazano end-to-end porównania wszystkich cywilizacji, rozmiarów, map, ruchu, miast, ekonomii, AI, walki, save/load, zwycięstw i błędów.
- P8.13–P8.15: liczne porównania stanu przed/po i screenshot/scene checks są lokalne dla tematów; nie ma kompletnej macierzy findings→fix→test→evidence→readback.
- P8.16: końcowy evaluator pełnego parytetu nie został uruchomiony.

## P9 — kontrola funkcjonalna i integracja — OTWARTA

- Poszczególne kandydaty przechodzą Evaluator/Final Control; część zmian jest lokalnie zintegrowana.
- Brak jednego końcowego Operator→Evaluator→Obrona→Final Control na pełnym scalonym/parity branch exact HEAD. Obecne W9/#422 11/11 i W7 exact merged-SHA gates wymagają aktualnej powtórki po zwolnieniu przestrzeni. Brak publikacji/deploy; wymaga osobnej zgody.

## P10 — wydajność — NIEROZPOCZĘTA

- Stary web baseline z P1 nie zastępuje pomiaru bieżącej aplikacji Rust/Tauri.
- Brak porównawczego benchmarku startu/mapy/kliku/ruchu, CPU/RSS dla rosnącej liczby miast ani długiej sesji na finalnej ścieżce P7.
- P10 rusza dopiero po P9; nie liczy się jako zaliczone na podstawie samych optymalizacji.

## P11 — packaging i dostarczenie — NIEROZPOCZĘTA, WYMAGA OSOBNEJ ZGODY

- Brak zamkniętej macierzy platform, release build, weryfikacji assetów w paczce, clean install/launch i finalnych receipts.
- Build #410 z wcześniejszego kandydata jest dowodem narzędziowym dla tego kandydata, nie finalnym packagingiem produktu.
- Merge/push/deploy/dostarczenie wymaga odrębnej jawnej zgody właściciela.

## Ocena procentowa całości

Oryginalny plan nie definiował mierzalnego wspólnego procentu. Żeby podać jedną liczbę bez udawania dokładności, używam midpointów szacunków czasu z wersji 2026-11-07 pod model Operator Haiku: 0.5, 4.5, 2.5, 4.5, 7, 7, 14, 4.5, 7, 1.5, 4, 1.5 tygodnia dla P0–P11 (łącznie 58.5 tygodnia). To są wagi pracy, a nie czas już spędzony. Postęp oceniony: P0 100%, P1 90%, P2 85%, P3 90%, P4 65%, P5 70%, P6 40%, P7 10%, P8 5%, P9–P11 0%.

Wynik: **45.4%, zaokrąglając około 45% projektu**. To estymata ważona planowanym wysiłkiem, nie licznik plików ani testów. Nie oznacza, że produkt jest w połowie gotowy do wydania: P6 jest największą fazą, a pełne P7–P11 i end-to-end parity nadal są otwarte. Przy założeniach planu największa niepewność leży w P6 (zwykła tura, AI/wojny, oblężenie, ekonomia, mapgen) i w integracji P7/P8.

## Następna kolejność

1. Zachować priorytet nocnej kolejki: W9 B, #422, DYSTANS-PĘTLA, W7, #310; przy blokadach przestrzeni robić read-only/static zakresy i pojedynczy slot 3D.
2. Zamknąć i zintegrować M18 wyłącznie po osobnych dokładnych Cargo/FC gates; najpierw dostępne minimum 3.5 GiB na focused tests, około 8 GiB na pełniejsze gates.
3. Rozwiązać D1–D6 #310 u właściciela, potem #304 ordinary-turn context; nie wymyślać contract.
4. Domknąć W7 zwykłą turę i settlement; adapter test-only sam nie oznacza integracji gameplayu.
5. Odtworzyć `LoadGame → DesktopSession/RenderClient → GetRenderFrame → SaveGame` na kanonicznej mapie; odblokować native #403/RIVER-SCENE i rzeczywisty placement startu.
6. Kontynuować REPIN aktualnego WEB dla P6.8–P6.19; dla każdego findingu zapisać pin, wektor, test, evaluator, FC.
7. Po P6/P7 wykonać pełną macierz P8, końcowy P9, potem P10. P11 dopiero po osobnej zgodzie.

## Granice pewności

- Statusy są oparte o historię planu, raporty w `dyspozycje/rust-port`, bieżący Autobot goal/backlog i lokalny branch. Brak bieżącego `REJESTR-RUST.md`/`KOLEJKA-RUST.md` oznacza, że część dawnych numerów i statusów sesyjnych nie może być niezależnie odtworzona.
- Static PASS i exact WEB replay nie są Cargo PASS; Cargo PASS na kandydacie nie jest automatycznie PASS na scalonym HEAD.
- Lokalny HEAD i zdalny branch rozchodzą się; nie uznaję dirty/unpublished pracy za dostarczoną.
