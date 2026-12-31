# Start screen and session view (R-CLAUDE-I18N-TEKSTY-UI-A-20261222). Port-only texts of frontend-v2
# (Rust session wrapper), moved verbatim from src/main.ts and src/ui/*Panel.ts; web pin 07d2fbd72 texts
# are marked where they exist. Numbers are passed as strings (no locale number formatting).

# src/main.ts: boot and start screen.
boot-connecting = Łączenie z silnikiem gry…
boot-rust-unavailable-title = Silnik gry niedostępny
boot-rust-unavailable-text = Uruchom aplikację desktopową. Tryb testowy nie zastępuje zwykłego startu.
boot-rust-connect-failed = Nie udało się połączyć z silnikiem gry
start-title = Civ The Game — nowa gra
start-catalog-read = Dane startowe wczytane.
start-new-game = Nowa gra
start-opening-wizard = Otwieranie kreatora nowej gry…
start-wizard-closed = Kreator zamknięty. Brak nowej sesji.
start-sending = Tworzenie nowej gry…
start-wizard-open-failed = Nie udało się otworzyć kreatora: { $message }
start-notice = Liczba rywali jest nieedytowalna: silnik używa wartości domyślnej 6, a ta opcja jeszcze nie działa. Liczba miast-państw pozostaje osobnym parametrem. Ustawienia „Wymagaj rozpatrzenia ofert przed końcem tury”, „Wojna epoki z udziałem gracza” i „Automatyzacja budowy” są w tym kreatorze nieaktywne i nie zostaną zastosowane do gry. Podgląd i hot-seat nie są dostępne.
error-missing-epochs = Katalog silnika nie zawiera epok startu cywilizacji: { $civId }
error-missing-civ = Brak wpisu cywilizacji w katalogu silnika: { $civKey }
error-no-session-id = Silnik zwrócił odpowiedź bez identyfikatora sesji; wynik zmiany jest niejednoznaczny. Nie ponawiamy tworzenia gry.
error-no-generation = Silnik nie zwrócił numeru generacji sesji dla tej zmiany. Nie ponawiamy tworzenia gry.
error-stale-render = Otrzymano mapę lub ramkę z innej sesji.
new-game-failed-title = Nie udało się utworzyć gry
new-game-failed-text = Nowa gra nie została uruchomiona, ale Twoje ustawienia są zachowane. Wróć do kreatora i spróbuj ponownie.
new-game-failed-busy = Poprzednia próba utworzenia gry jeszcze trwa. Odczekaj chwilę, wróć do kreatora i spróbuj ponownie: Twoje ustawienia są zachowane.
new-game-failed-return = Wróć do kreatora
new-game-failed-details = Szczegóły dla zgłoszenia błędu

# src/main.ts: session view.
session-title = Gra utworzona
session-id = Identyfikator sesji: { $id }
session-civ-id = Identyfikator cywilizacji (odpowiedź silnika): { $value }
session-civ-id-missing = brak identyfikatora cywilizacji w odpowiedzi silnika
session-civ-name = Cywilizacja (odpowiedź silnika): { $value }
session-civ-name-missing = brak nazwy cywilizacji w odpowiedzi silnika
session-turn = Tura: { $turn }
session-map-summary = Silnik zwrócił mapę { $width } × { $height } ({ $count } { $countNum ->
    [one] kafel
    [few] kafle
    [many] kafli
   *[other] kafli
  }).
session-map-count-missing = brak liczby
session-map-missing = Odpowiedź nie zawierała rozmiaru mapy.
session-unsupported-missing = Brak listy nieobsługiwanych funkcji w odpowiedzi silnika.
session-notice-founded = Miasto założone.
session-notice-loaded = Gra wczytana.
session-unplaced-civs = Cywilizacje, które nie zmieściły się na mapie: { $count }.
session-render-info = Odebrano mapę { $width } × { $height } i pierwszą ramkę tury { $turn } (sesja { $generation }).
session-map-preview = Mapa poniżej jest zbudowana z danych podglądu mapy. To podgląd SVG, nie obraz natywnej sceny 3D.
session-map-error = Nie można narysować mapy: { $message }
session-map-aria = Mapa { $width } × { $height }, generacja sesji { $generation }
session-click-hex = Kliknij mapę, aby wybrać heks.
session-render-data = Dane mapy i pierwszej ramki podglądu
session-unsupported-title = Ustawienia, których silnik jeszcze nie obsługuje

# src/ui/foundFirstCityPanel.ts ("Załóż miasto" = web pin).
found-city-own = Miasto gracza: { $name }{ $where }.
found-city-unnamed = bez nazwy
found-city-none = Nie masz jeszcze miasta. Pole startowe: ({ $x }, { $y }){ $capital }.
found-city-capital = , stolica „{ $name }”
found-city-target-hex = Cel: zaznaczony heks ({ $q }, { $r }).
found-city-target-start = Cel: pole startowe ({ $x }, { $y }); kliknij mapę, aby wybrać inny heks.
found-city-button = Załóż miasto
found-city-founding = Zakładanie miasta…
found-city-failed = Nie udało się założyć miasta: { $message }

# src/ui/rivalsPanel.ts.
rivals-title = Rywale AI ({ $ai }) i miasta-państwa ({ $cityStates })
rivals-player-fallback = Gracz { $id }
rivals-city-state-fallback = Miasto-państwo { $id }
rivals-cities = miasta: { $names }
rivals-no-cities = jeszcze bez miast
rivals-kind-ai = rywal AI
rivals-kind-city-state = miasto-państwo

# src/ui/saveLoadPanel.ts ("Brak zapisu" = web pin gamePauseMenu.ts).
save-game = Zapisz grę
load-game = Wczytaj grę
save-none = Brak zapisu
save-saving = Zapisywanie…
save-saved = Gra zapisana ({ $count } { $countNum ->
    [one] znak
    [few] znaki
    [many] znaków
   *[other] znaka
  }).
save-failed = Nie udało się zapisać: { $message }
load-loading = Wczytywanie…
load-failed = Nie udało się wczytać: { $message }

# src/controller/saveKeys.ts and saveLabel.ts: Ctrl+S and Ctrl+L. Web pin 07d2fbd72: main.ts:37515-37523,
# :26198, :46028, :46160, :46185; game/save-label.ts.
quicksave-done = Szybki zapis (tura { $turn })
quicksave-failed = Zapis nieudany: { $message }
quickload-done = Wczytano: «{ $label }» (tura { $turn })
quickload-missing = Nie można wczytać tego zapisu.
quickload-failed = Błąd wczytywania zapisu.
savelabel-quick = Szybki zapis
savelabel-year = rok { $year } p.n.e.
savelabel-turn = tura { $turn }
savelabel-game = Gra

# src/ui/hexInfoPanel.ts (terrain names = web pin map/terrain-names.ts).
hex-title = Kafel q={ $q }, r={ $r }
hex-off-map = Heks poza mapą.
hex-visibility = Widoczność
hex-fog-unseen = Nieodkryty
hex-fog-explored = Odkryty (poza zasięgiem wzroku)
hex-fog-visible = Widoczny
hex-fog-missing = brak danych mgły w odpowiedzi silnika
hex-terrain = Teren
hex-data-missing = brak danych
terrain-laka = Łąka
terrain-rownina = Równina
terrain-wzgorza = Wzgórza
terrain-gory = Góry
terrain-plytkie_morze = Płytkie morze
terrain-morze = Morze
terrain-pustynia = Pustynia
terrain-polarny = Polarny
hex-river = Rzeka
hex-river-edges = tak (krawędzie: { $edges })
hex-none = brak
hex-overlay = Nakładka
hex-deposit = Złoże
hex-improvement = Ulepszenie
hex-village = Wioska
hex-yes = tak
hex-road = Droga
hex-territory = Terytorium
hex-nobody = niczyje
hex-owner = { $name } (id { $id })
hex-owner-unnamed = gracz o id { $id }
hex-city = Miasto
hex-city-fallback = miasto #{ $id }
hex-city-population = , ludność { $population }
hex-units = Jednostki
hex-field-power = Moc pola
hex-field-power-unit = Moc pola: { $unit }
hex-field-power-value = Atak { $attack } · Obrona { $defense } · Razem { $total }
hex-field-power-failed = nie udało się pobrać: { $message }
army-list-stack = armia
army-list-moves-used = Ruch wykorzystany w tej turze
