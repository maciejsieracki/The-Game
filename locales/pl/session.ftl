# Start screen and session view (R-CLAUDE-I18N-TEKSTY-UI-A-20261222). Port-only texts of frontend-v2
# (Rust session wrapper), moved verbatim from src/main.ts and src/ui/*Panel.ts; web pin 07d2fbd72 texts
# are marked where they exist. Numbers are passed as strings (no locale number formatting).

# src/main.ts: boot and start screen.
boot-connecting = Łączenie z silnikiem Rust…
boot-rust-unavailable-title = Silnik Rust niedostępny
boot-rust-unavailable-text = Uruchom aplikację Tauri. Tryb MOCK nie zastępuje zwykłego startu.
boot-rust-connect-failed = Nie udało się połączyć z Rust
start-title = Civ The Game — sesja Rust
start-catalog-read = Katalog startowy odczytany z Rust.
start-new-game = Nowa gra
start-opening-wizard = Otwieranie kreatora z katalogiem Rust…
start-wizard-closed = Kreator zamknięty. Brak nowej sesji.
start-sending = Wysyłanie jednego CreateSession do Rust…
start-wizard-open-failed = Nie udało się otworzyć kreatora: { $message }
start-notice = Pole rivals jest nieedytowalne: serde użyje wartości domyślnej Rust 6 i oznacza je NOT_IMPLEMENTED. Liczba miast-państw pozostaje osobnym parametrem. Ustawienia „Wymagaj rozpatrzenia ofert przed końcem tury”, „Wojna epoki z udziałem gracza” i „Automatyzacja budowy” nie należą do CreateSession; w tym kreatorze są nieaktywne i nie zostaną zastosowane do sesji. Podgląd i hot-seat nie są dostępne.
error-missing-epochs = Katalog Rust nie zawiera epok startu cywilizacji: { $civId }
error-missing-civ = Brak wpisu cywilizacji w katalogu Rust: { $civKey }
error-no-session-id = Rust zwrócił odpowiedź bez sessionId; wynik mutacji jest niejednoznaczny. Nie ponawiamy CreateSession.
error-no-generation = Rust nie zwrócił tokenu sessionGeneration z tej mutacji. Nie ponawiamy CreateSession.
error-stale-render = RenderClient zwrócił mapę/ramkę z innej lub nieoznaczonej generacji sesji.
create-unconfirmed-title = CreateSession nie potwierdził wyniku
create-unconfirmed-text = Wynik może być niejednoznaczny. Nie ponowiono mutacji. { $message }

# src/main.ts: session view.
session-title = Sesja utworzona przez Rust
session-id = sessionId: { $id }
session-civ-id = Cywilizacja ID (odpowiedź Rust): { $value }
session-civ-id-missing = brak pola civId w odpowiedzi Rust
session-civ-name = Cywilizacja (odpowiedź Rust): { $value }
session-civ-name-missing = brak pola civName w odpowiedzi Rust
session-turn = Tura: { $turn }
session-map-summary = Rust zwrócił mapę { $width } × { $height } ({ $count } { $countNum ->
    [one] kafel
    [few] kafle
    [many] kafli
   *[other] kafli
  }).
session-map-count-missing = brak liczby
session-map-missing = Odpowiedź nie zawierała rozmiaru mapy.
session-unsupported-missing = Brak listy unsupportedFeatures w odpowiedzi Rust.
session-notice-founded = Miasto założone.
session-notice-loaded = Gra wczytana.
session-render-info = RenderClient odebrał mapę { $width } × { $height } i pierwszą ramkę tury { $turn } dla sessionGeneration { $generation }.
session-map-preview = Mapa poniżej jest zbudowana z DTO tej odpowiedzi RenderClient. To podgląd SVG, nie obraz natywnej sceny 3D.
session-map-error = Nie można narysować mapy: { $message }
session-map-aria = Mapa { $width } × { $height }, sessionGeneration { $generation }
session-click-hex = Kliknij mapę, aby wybrać heks.
session-render-data = Dane mapy i pierwszej ramki RenderClient
session-unsupported-title = Ustawienia oznaczone przez Rust jako niewykonywane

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

# src/ui/hexInfoPanel.ts (terrain names = web pin map/terrain-names.ts).
hex-title = Kafel q={ $q }, r={ $r }
hex-off-map = Heks poza mapą.
hex-visibility = Widoczność
hex-fog-unseen = Nieodkryty
hex-fog-explored = Odkryty (poza zasięgiem wzroku)
hex-fog-visible = Widoczny
hex-fog-missing = brak danych mgły w DTO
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
