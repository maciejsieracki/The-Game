# New game wizard (R-CLAUDE-I18N-TEKSTY-UI-A-20261222): src/ui/newGameFlow.ts. Polish text verbatim
# from web pin 07d2fbd72 (gra/src/ui/newGameFlow.ts, spelling included); lines marked "port" exist only
# in the Rust-backed port.

# Header, steps, navigation.
ng-title = Kreator Nowej Gry
ng-heading-new-game = NOWA GRA
ng-intro-sub = Gra cywilizacyjna 4X • { $stage } v{ $version } • Kamień, Brąz &amp; Żelazo
ng-intro-start = Rozpocznij konfigurację →
ng-menu-back = Menu główne
ng-step-intro = Intro
ng-step-epoch = Epoka
ng-step-civ = Cywilizacja
ng-step-settings = Ustawienia
ng-step-start = Start
ng-step-counter = Krok { $step } z 5
ng-back = Wstecz
ng-next = Dalej
ng-start-game = Rozpocznij grę
ng-head-epoch = Epoka Startowa
ng-head-civ = Wybór Cywilizacji
ng-head-seat2 = Fotel 2 — Drugi Gracz
ng-head-settings = Ustawienia Rozgrywki
ng-info-aria = Informacja: { $text }
# port
ng-loading = Wczytywanie danych gry…
# port
ng-load-error = Nie udało się odczytać danych startowych z silnika: { $message }
# port
ng-retry = Ponów odczyt danych
# port
ng-return = Wróć

# Epoch step.
ng-epoch-kamien = Epoka Kamienia
ng-epoch-kamien-flavor = Pierwsze osady, kamienne narzedzia. Fundamenty imperium.
ng-epoch-braz = Epoka Brazu
ng-epoch-braz-flavor = Metalurgia i pierwsze armie. Rydwany, mury, wczesna dyplomacja.
ng-epoch-zelazo = Epoka Zelaza
ng-epoch-zelazo-flavor = Hartowane ostrza, potezne legiony, szlaki handlowe. Start: cale Kamien + caly Braz juz zbadane.
ng-epoch-civ-count = { $count } cyw.
ng-epoch-no-civs = Brak cywilizacji
ng-epoch-tech-kamien = Brak wczesniejszych epok — badasz technologie Kamienia od zera.
ng-epoch-tech-braz = Masz juz <strong>wszystkie technologie epoki Kamienia</strong>. Epoke Braz badasz od zera.
ng-epoch-tech-zelazo = Masz juz <strong>wszystkie technologie Kamienia i Brazu</strong>. Epoke Zelaza badasz od zera.
ng-epoch-navhint = Wybrana epoka — kliknij „Dalej", aby wybrać cywilizację dostępną w tej epoce.

# Civilization step.
ng-civ-available-count = { $epoch } — dostępnych cywilizacji: { $count }
ng-civ-none = Brak cywilizacji dostępnych w tej epoce (zasada wejścia w epokę i kaskada).
ng-civ-pick-hint = Wybierz cywilizację z siatki,<br>aby zobaczyć jej parametry i jednostkę specjalną.
ng-civ-label = Cywilizacja
ng-civ-params = Parametry cywilizacji
ng-civ-style = Styl: { $value }
ng-civ-religion = Religia: { $value }
ng-civ-type = Typ: { $value }
ng-civ-special-unit = Jednostka specjalna
ng-civ-show-params = Pokaż parametry cywilizacji
ng-civ-hide-params = Ukryj parametry cywilizacji
ng-cluster-title = Start w klastrze typu
ng-cluster-capital = Stolica: { $name }
ng-cluster-rivals = Rywale ({ $count }): { $names }
ng-cluster-foreign = Obce typy na mapie: { $count }

# Civilization matrix (parameter names/values come from Rust data).
ng-polarity-beneficial = wyższa wartość = korzystniej
ng-polarity-harmful = niższa wartość = korzystniej
ng-polarity-neutral = profil/opis — bez badge przewagi
ng-matrix-cell-aria = { $param }: { $label }, { $status }, siła { $intensity }
ng-matrix-label-aria = Etykieta: { $label }
ng-matrix-value = Wartość: { $value }
ng-matrix-baseline = Mediana Normal: { $value }
ng-matrix-intensity = Siła: { $value } / 10
ng-matrix-status-aria = Status konsumenta: { $status }
ng-matrix-explanation = { $reason } W panelu pokazano wyłącznie tożsamość Normal.
ng-matrix-profile-aria = Parametry cywilizacji Normal: { $name }
ng-matrix-title = Parametry cywilizacji — Normal
ng-matrix-note = { $count } { $countNum ->
    [one] wskaźnik
    [few] wskaźniki
    [many] wskaźników
   *[other] wskaźnika
  } · mediana wszystkich 15 cywilizacji · aktywne domyślnie: { $active }
ng-matrix-search = Szukaj parametru, domeny lub statusu…
ng-matrix-search-aria = Szukaj w parametrach cywilizacji
ng-matrix-filter-aria = Filtruj parametry cywilizacji
ng-matrix-filter-all = Wszystkie
ng-matrix-filter-active = Aktywne
ng-matrix-filter-display = Tylko UI
ng-matrix-filter-inactive = Nieaktywne
ng-matrix-filter-positive = Pozytywne
ng-matrix-filter-negative = Negatywne
ng-matrix-filter-neutral = Neutralne
ng-matrix-more = Pozostałe informacje ({ $count })
ng-matrix-legend = Badge opisuje kierunek względem mediany Normal. Status informuje, czy istnieje konsument; etykieta nie zapisuje się w sejwie i nie tworzy premii.
ng-matrix-visible = Widoczne: { $visible } / { $total }. Badge opisuje kierunek względem mediany Normal; status oddziela opis od aktywnego efektu.

# Hot-seat second seat.
ng-seat2-hint = Fotel 2 (hot-seat) — wybierz cywilizację drugiego gracza. Cywilizacja fotela 1 jest niedostępna.
ng-seat1-civ-blocked = Cywilizacja fotela 1 — niedostępna dla fotela 2.
ng-seat2-no-other = Brak innej cywilizacji dostępnej w tej epoce dla fotela 2.
ng-seat2-pick = Wybierz cywilizację fotela 2 z siatki.
ng-seat2-civ = Cywilizacja fotela 2
ng-seat2-distance = Odległość heksu startowego fotela 2
ng-distance-blisko = Blisko
ng-distance-daleko = Daleko
ng-distance-losowo = Losowo

# Difficulty tooltips.
ng-difficulty-desc-easy = Gracz płaci ×1 (AI/miasta-państwa ×2 za budynki/jednostki/badania), rośnie normalnie (AI ×2 wolniej). AI bez bonusu produkcji/nauki/walki, mniej agresywna. Barbarzyńcy nie przejmują miast. Trudność miast-państw ma osobne ustawienie w Zaawansowane.
ng-difficulty-desc-normal = Symetryczne koszty i tempo wzrostu — gracz i AI na tych samych mnożnikach (×1). AI: +10% produkcji, +1 nauki/turę, bez bonusu walki. Umiarkowana agresja i częstość barbarzyńców. Trudność miast-państw ma osobne ustawienie w Zaawansowane.
ng-difficulty-desc-hard = Gracz płaci ×2 za budynki/jednostki/badania i rośnie ×2 wolniej (AI rośnie ×2 szybciej). AI: +25% produkcji, +2 nauki/turę, +5% do walki. Dodatkowo: AI agresywniejsza dyplomatycznie i militarnie, ostrzejsze progi dyplomacji, więcej barbarzyńców (mogą przejąć puste miasto) i częstsze najazdy morskie. Trudność miast-państw ma osobne ustawienie w Zaawansowane.

# Settings step: rows outside ui-params.
ng-land-share = Udział lądu na mapie
ng-land-share-hint = Reszta to morze. Domyślnie: Pangea 60%, Kontynenty 30%, Wyspy 50%. Typ Ziemia = szablon kontynentów (~21%, bez suwaka).
ng-land-share-opt = { $land }% lądu / { $sea }% morze
ng-victory = Warunki zwycięstwa
ng-victory-hint = Moc = tech + rakieta · Dominacja = >50% Power w ostatniej epoce.
ng-victory-power = Tylko moc
ng-victory-domination = Tylko dominacja
ng-victory-both = Moc + dominacja
ng-cs-difficulty = Trudność miast-państw
ng-cs-difficulty-hint = Zaufanie startowe, próg sojuszu sióstr i posiłki obronne miast-państw — niezależnie od głównej trudności gry. Domyślnie: Normalny. Wyłączone = pełne wyłączenie generacji miast-państw, mapa ma tylko cywilizacje.
ng-level-easy = Łatwy
ng-level-normal = Normalny
ng-level-hard = Trudny
ng-level-off = Wyłączone
ng-level-none = Brak
ng-barbarians = Barbarzyńcy
ng-barbarians-hint = Gęstość frakcji barbarzyńskich na mapie — niezależnie od głównej trudności gry. Łatwy = zawsze jacyś, nigdy zero. Brak = pełne wyłączenie.
# port
ng-unsupported-deals = Wymagaj rozpatrzenia ofert przed końcem tury
# port
ng-unsupported-epoch-war = Wojna epoki z udziałem gracza
# port
ng-unsupported-auto-build = Automatyzacja budowy
# port
ng-unsupported-note = Niedostępne w tej wersji: { $label }. To ustawienie nie zostanie zastosowane do tej gry. Zapisana wartość pozostaje bez zmian.

# Advanced options.
ng-adv-title = Zaawansowane opcje
ng-adv-sub = Parametry rzadko zmieniane — poza główną siatką kroku 4.
ng-adv-apply = Zastosuj
ng-movement = Zasięg ruchu
ng-movement-hint = Mnożnik punktów ruchu WSZYSTKICH jednostek na mapie świata — bitwa bez zmian. Bazowy = Krótki (×1).
ng-movement-short = Krótki
ng-movement-long = Długi
ng-city-limit = Limit miast zakładanych (baza)
ng-city-limit-hint = Bazowa liczba samodzielnie zakładanych miast — rzeczywisty limit per epoka = baza + (epoka−1)×5. Miasta zdobyte nie zużywają limitu. Domyślnie = 10. / EN: base limit for founded cities — actual limit per era = base + (era−1)×5. Captured cities do not use the limit.
ng-city-limit-opt = { $count } { $countNum ->
    [one] miasto
    [few] miasta
    [many] miast
   *[other] miasta
  }
ng-battles = Bitwy
ng-battles-hint = Bitwa automatyczna — wynik bez wchodzenia na pole bitwy. Bitwa ręczna i automatyczna — przed każdą bitwą wybierasz, czy wejść na pole bitwy, czy rozstrzygnąć ją automatycznie.
ng-battle-auto = Bitwa automatyczna
ng-battle-manual = Bitwa ręczna i automatyczna
ng-deals-hint = Dopóki wisi oferta handlowa od AI, nie zakończysz tury — przyjmij, zmodyfikuj lub odrzuć. Wyłączone: oferty AI nie blokują końca tury.
ng-growth = Wzrost ludności
ng-growth-hint = Mnożnik progu 🍞 na +1 mieszkańca — bazowy = Wysoki (×1).
ng-growth-high = Wysoki
ng-growth-slow = Wolny
ng-building-cost = Koszty budynków
ng-building-cost-hint = Mnożnik Pracy przy budowie — bazowe koszty z panelu = Niski (×1).
ng-unit-cost = Koszty jednostek
ng-unit-cost-hint = Mnożnik złota rekrutacji — bazowe koszty z panelu = Niski (×1).
ng-cost-low = Niski
ng-cost-high = Wysoki
ng-map-quality-hint = Jakość renderu mapy 3D — niska / średnia / wysoka (GPU).
ng-resources-hint = Gęstość wszystkich złóż (ruda, bydło, glina…). Reguły terenu bez zmian.
ng-rivers-hint = Fair play: min. 1 rzeka / komórkę siatki (Mało 10×10 · Normalnie 5×5 · Dużo 5×5). Wyższy tier = gęstsza siatka + ewentualnie dłuższe trasy.
ng-desert-hint = Udział pustynnych hexów.
ng-forest-hint = Fair play: min. 1 las / komórkę siatki (Mało 15 · Normalnie 10 · Dużo 5). Wyższy tier = gęstsza siatka + bonus lasu z szumu (więcej, równomiernie).
ng-relief-hint = Fair play: min. 2 góry / komórkę żelaza + 2 wzgórza / komórkę miedzi (Mało 35/21 · Normalnie 25/15 · Dużo 20/12). Wyższy tier = gęstsza siatka + bonus ukształtowania.

# Opponent civilizations.
ng-ai-title = Cywilizacje przeciwnika (opcjonalnie)
ng-ai-empty = Brak dostępnych cywilizacji przeciwnika w tej epoce.
ng-ai-random = Nic nie zaznaczono — silnik dobierze przeciwników losowo (jak dotychczas).
ng-ai-count = Wybrano { $selected } z { $cap } możliwych przy obecnym ustawieniu „Liczba cywilizacji”.
ng-ai-cap = Limit „Liczba cywilizacji” ({ $cap }) osiągnięty — zwiększ suwak albo odznacz inną cywilizację.

# Settings step footer.
ng-preview-title = Twój start (podgląd)
# port
ng-hotseat-unavailable = Hot-seat niedostępny w tej wersji gry
ng-hotseat-add = Dodaj drugiego gracza (hot-seat)
ng-settings-note = Miasta-państwa = miasta w Twoim klastrze (Sparta, Kapua…). Liczba cywilizacji = ile frakcji / obcych klastrów na mapie. Gęstość świata — w zaawansowanych.

# Summary step.
# port
ng-summary-title = Podsumowanie nowej gry
ng-sum-civ = Cywilizacja
ng-sum-not-selected = (nie wybrano)
ng-sum-epoch = Epoka startowa
ng-sum-difficulty = Trudnosc
ng-sum-map-size = Rozmiar mapy
ng-sum-world = Typ swiata
ng-sum-city-states = Miasta-panstwa
ng-sum-city-states-value = { $count } w klastrze
ng-sum-civ-count = Liczba cywilizacji
ng-sum-civ-count-value = { $count } na mapie
ng-sum-speed = Predkosc
ng-sum-resources = Surowce
ng-sum-land-sea = Ląd / morze
ng-sum-earth = szablon kontynentów (bez suwaka)
ng-sum-densities = Rzeki / pustynie / las / góry
ng-sum-quality = Jakosc grafiki
ng-sum-barbarians = Barbarzyncy
ng-sum-easy = Latwy
ng-sum-victory = Zwyciestwo
ng-sum-building-cost = Koszty budynkow
ng-sum-growth = Wzrost ludnosci
ng-sum-movement = Zasieg ruchu
ng-sum-cs-difficulty = Trudnosc miast-panstw
ng-sum-cost-low = Niski (x1)
ng-sum-cost-normal = Normalny (x2)
ng-sum-cost-high = Wysoki (x4)
ng-sum-growth-high = Wysoki (x1 prog)
ng-sum-growth-normal = Normalny (x2 prog)
ng-sum-growth-slow = Wolny (x4 prog)
ng-sum-movement-short = Krótki (x1)
ng-sum-movement-normal = Normalny (x3)
ng-sum-movement-long = Długi (x6)
ng-sum-as-main = { $difficulty } (jak glowna)
# port
ng-sum-no-preview = Podgląd startu niedostępny w tej wersji gry.
# port
ng-start-blocked = Start zablokowany
# port
ng-create-session = Utwórz grę
# D2-33 GEN-STATUS-EKRAN: ekran generowania jak w webie (renderGenStep, gra/src/ui/newGameFlow.ts:2198-2318)
ng-gen-title = Generowanie świata…
ng-gen-status = 🗺 Generowanie heksów mapy…
