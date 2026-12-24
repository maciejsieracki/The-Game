# DISPATCH R-CLAUDE-R3D-D2-NOWA-GRA-BLAD-EKRAN-20261224 (dział D2 OKNO, pozycja D2-62)
TEMAT: R-CLAUDE-R3D-D2-NOWA-GRA-BLAD-EKRAN-20261224 · RUNDA: 1/5 · DATA: 2026-12-24 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Decyzja właściciela z 2026-12-24, wariant A: po nieudanym utworzeniu nowej gry gracz widzi zrozumiały komunikat i przycisk powrotu do kreatora; kreator pamięta ustawienia gracza. Dziś (src-tauri/frontend-v2/src/main.ts, onStart w startButton, catch) całe okno zmienia się w stronę „Tworzenie gry nie zostało potwierdzone przez silnik” z treścią błędu i bez żadnego wyjścia.

## KONTEKST
- main.ts: startButton, onStart (create_session, render_session, sprawdzenia attempt i generacji), startLock (inert), cityPick, cityAttack, siegeEnd, focusPanels.
- ui/newGameFlow.ts: showNewGameFlow, hideNewGameFlow, resetSettingsFromParams, zapis ustawień w localStorage, kroki kreatora.
- Klucze create-unconfirmed-title i create-unconfirmed-text są w locales/ i w teście i18n-nazwy-z-kodu-tekst.test.mjs (D5).
- Podobny błąd otwarcia kreatora naprawił D5-48 (KREATOR-PO-BLEDZIE).
- Web nie ma tego przypadku, bo generuje świat na miejscu (pin 07d2fbd72): układ ekranu i teksty nie mają wzoru 1:1. Styl (kolory, przyciski, krój) weź z kreatora i okien web.

## NAJPIERW
Stan PRZED: testy frontu. Sprawdź w pinie, co kreator web pamięta po ponownym otwarciu i co po hideNewGameFlow. Wypisz wszystkie miejsca, w których onStart może rzucić błąd, i co wtedy wie gracz oraz w jakim stanie jest silnik (sesja powstała, nie powstała, nie wiadomo).

## GOAL
Gdy nowa gra się nie utworzy, gracz dowiaduje się o tym zwykłym językiem i jednym kliknięciem wraca do kreatora ze swoimi ustawieniami, z którego może spróbować ponownie.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-bledy.md: każdy błąd z onStart (odmowa silnika, brak id sesji, brak generacji, błąd render_session, błąd dekodowania, nieaktualna odpowiedź, zerwany transport) → stan silnika → co widzi gracz → co robi przycisk.
2. Ekran błędu: tytuł, jedno lub dwa zdania zwykłym językiem i przycisk „Wróć do kreatora”. Bez słów „silnik”, „sesja”, „generacja”, „DTO” i bez surowej treści błędu na pierwszym planie; treść techniczna trafia do konsoli i opcjonalnie do zwijanego „szczegóły” dla zgłoszeń.
3. Powrót otwiera kreator z wszystkimi wyborami gracza sprzed próby (cywilizacja, epoka, mapa, rywale, opcje zaawansowane, hot-seat, jeśli jest) na ostatnim kroku; lista w teście obejmuje każde pole NewGameParams. Ponowna próba wysyła te same parametry, a po zmianie zmienione. Przycisk „Utwórz” znów działa i nie wysyła rozkazu dwa razy.
4. Nieznany wynik (sesja mogła powstać): ponowna próba nie zostawia dwóch gier i nie pokazuje starej. Spóźniona odpowiedź pierwszej próby niczego nie zmienia ani na ekranie błędu, ani w kreatorze, ani w nowej grze.
5. Gra trwająca przed otwarciem kreatora: opisz, co dziś się z nią dzieje, gdy tworzenie się nie uda; port nie może udawać, że poprzednia gra nadal trwa, jeśli silnik ją zastąpił, ani jej odebrać, jeśli jej nie zastąpił. Okna gry (wybór, atak, ekran końca bitwy, panel miasta, listy) nie zostają na ekranie błędu.
6. Klawiatura i dostępność: fokus trafia na przycisk, Enter i Escape wracają do kreatora, tekst jest ogłaszany (role="alert"); blokada tła (startLock) nie zostaje włączona.
7. Teksty PL i EN przez Fluent; nieużywane klucze usunięte, test D5 zaktualizowany do nowych tekstów bez osłabiania; zmiana języka na ekranie błędu działa.
8. Testy na prawdziwym main.ts dla każdego wiersza tabeli z kryterium 1, z kliknięciem przycisku i udaną drugą próbą; czerwienieją po cofnięciu poprawki. Zrzuty z Chromium PL i EN (1280x800 i 400x700), obejrzane. Bramki zielone; testy wcześniejszych tematów nie usunięte ani nie osłabione.

## ALLOWLISTA
src-tauri/frontend-v2/src/main.ts, jeden nowy plik w src-tauri/frontend-v2/src/controller/ lub src/ui/ dla ekranu błędu, src-tauri/frontend-v2/src/ui/newGameFlow.ts (tylko otwarcie z podanymi ustawieniami i krokiem; układ i style bez zmian), locales/pl/ i locales/en/ (pliki z kluczami create-unconfirmed-* i nowe klucze), src-tauri/frontend-v2/src/**/*.test.mjs, src-tauri/frontend-v2/src/*.fixture.mjs, src-tauri/frontend-v2/tools/*.test.mjs i tools/*.json (tylko wpisy tych tekstów i newGameFlow.ts, których wymagają bramki), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-NOWA-GRA-BLAD-EKRAN-20261224/**.
NIE: src-tauri/src/, rust-port/, .github/, gra/, pozostałe ui/**. Potrzebna zmiana poza listą: BLOCK z opisem.

## IZOLACJA
Worktree i gałąź claude-wip/d2-nowa-gra-blad, baza 4e64394f6fc27bf1575ef697b556e310cd7770ba (wip). Zakres liczony względem niej. Równolegle D2-57 (main.ts, panele): wypisz próbne scalenie (git merge-tree) z claude-wip/d2-lista-dyplomacji oraz z -fc D2-55 (rust-port-wip/claude-d2-panel-miasta-fc, commit 97f4de1fb, jest w lokalnym repo), jeśli nie ma go w bazie.

## BRAMKI
Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run check, npm run harness:i18n, npm run harness:newgame (Chromium: PLAYWRIGHT_DIR według opisu w tools/dom-harness; jeśli środowisko nie pozwala, NIESPRAWDZONE z powodem). git diff --check. Bramki Rust niepotrzebne.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Kreator otwarty ponownie z wartościami domyślnymi, które akurat są takie same jak w teście, nie dowodzi pamiętania: w teście każde pole ma wartość inną niż domyślna.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO).

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-NOWA-GRA-BLAD-EKRAN-20261224/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).
NIE wykonuj git fetch origin bez nazwy gałęzi (pobiera ok. 2 GB).
Każde cargo test uruchamiaj z limitem czasu WEWNĄTRZ blokady: `flock <lock> timeout -k 10 900 cargo test …`; limit nałożony na sam flock zostawia osierocony test, który trzyma blokadę innym tematom.
Gdy temat zmienia src-tauri/src/lib.rs, bramką jest też: rust-port/engine, cargo test --test bridge_contract (test czyta treść lib.rs).
Nowa reguła wip (D5-24): po dodaniu, usunięciu lub zmianie nazwy pliku w rust-port/engine/tests/*.rs uruchom w rust-port/engine python3 tests/suites/generate.py i zatwierdź wynik; konfliktów w tests/suites/* nie rozwiązuj ręcznie.
Uwaga z wip (D1-15+39): nowe literały MeshBatch w rust-port/renderer wymagają pola sort_point.
Zasada z wip (D5-50): bramka przed zakończeniem rundy, z katalogu głównego worktree: node tools/bramki-przed-push.mjs (kod 1 = czerwone, 2 = niesprawdzone; wynik wpisz do raportu), o ile plik jest w bazie. Nowy krok lub ścieżka CI → wpis w tools/bramki-przed-push.map.json; nowy tools/dom-harness/run-*.mjs → do CI albo tools/dom-harness-ci-exceptions.json z powodem.
STAŁA DYSPOZYCJA WŁAŚCICIELA (2026-12-24): zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72, git show / git grep gra/src). Jeśli web rozstrzyga sprawę, zrób dokładnie jak w webie i zapisz to w raporcie z odnośnikiem plik:linia; świadomych różnic „bo lepiej” nie wprowadzaj. DECISION_REQUIRED tylko wtedy, gdy widzisz konflikt lub nierozwiązany problem, web sprawy nie pokazuje albo dotyczy ona rzeczy spoza gry (limit rund, uprawnienia, środowisko). Dotyczy też Final Control („DO DECYZJI CZŁOWIEKA”).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-nowa-gra-blad-fc → integracja orkiestratora.

## DOPISEK, RUNDA 2/5 (2026-12-24)
Runda 1: Final Control PASS na 310080a20d. Powód rundy 2: npm run harness:i18n:mutate (krok frontend-v2.yml) kończy się kodem 2: „M24: BŁĄD MUTACJI — podmiana trafia 0 razy w src/main.ts”, bo ten temat przeniósł zdjęcie blokady startLock do closeWizard. Na czystym wip 35f34c28a bramka ma kod 0.
Gałąź ma już scalony wip 35f34c28a (commit ab1ef6de6f7b2f5feff588f4eeee5497a31f80cb). Runda od Obrony, potem Final Control.
ALLOWLISTA dodatkowo: src-tauri/frontend-v2/tools/dom-harness/mutate-i18n-panels.mjs (tylko miejsce podmiany mutacji, których tekst źródłowy zmienił ten temat; opis i cel mutacji bez zmian).
Dodatkowe kryteria:
9. M24 znów usuwa zdjęcie blokady przy anulowaniu kreatora i czerwieni ten sam test co przedtem („the start screen is inert while the wizard is open; cancelling releases it”). Liczba mutacji nie spada. npm run harness:i18n:mutate: kod 0.
10. Wszystkie kroki frontend-v2.yml, które da się uruchomić w kontenerze, zielone na tej gałęzi; lista z wynikiem albo powodem braku.
