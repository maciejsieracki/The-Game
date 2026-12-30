# UI texts moved by tools/i18n-codemod.mjs (R-CLAUDE-I18N-TEKSTY-UI-B-20261222); web text verbatim.

# src/ui/armyStackPrompt.ts
ast-your-army = twoją armię
ast-army-here = Na tym polu stoi już armia
ast-what-to-do = {"."} Co zrobić z {""}
ast-title = Zajęty heks
ast-keep = Nie łącz
ast-merge = Połącz armie

# src/ui/turnTransitionOverlay.ts
ttr-turn = Przejście · tura { $n }
ttr-actor-player = Teraz gra: Gracz
ttr-actor = Teraz gra: { $who }
ttr-preparing = Przygotowanie…
ttr-player = Gracz

# src/ui/mapToolbarHud.ts
mtb-cities = Miasto — lista i produkcja
mtb-science = Badania
mtb-inter-human = Dyplomacja między fotelami
mtb-diplomacy = Dyplomacja
mtb-army = Wojsko
mtb-build = Budowa ulepszeń

# src/ui/powerOverlayHud.ts
pow-subtitle = Siła imperium — punkty obiektywne · ranking · Respekt %
pow-your-position = Twoja pozycja: {""}
pow-of = {"."} z {""}
pow-civs = {""} cywilizacji (uwzględnia nieodkryte)
pow-respect = Respekt wobec {""}
pow-your-power = % (Twoja moc { $mine } vs { $theirs })
pow-col-civ = Cyw.
pow-col-power = Moc
pow-col-cities = Miast
pow-col-work = Praca
pow-col-queue-empty = Kol.∅
pow-col-queue-active = Kol.▶
pow-close = Zamknij

# src/ui/diplomacyPendingHud.ts
dph-next = Następne
dph-accept = Akceptuj
dph-reject = Odrzuć

# src/ui/diplomacyProposalBanner.ts
dpb-accepted = Przyjęto
dpb-rejected = Odrzucono

# src/ui/improvementBuildConfirm.ts
imp-removed = Zniknie: {""}
imp-title = Zastąpić ulepszenie?
imp-build-before = Postawić {""}
imp-build-after = {""} na tym polu?
imp-cancel = Anuluj
imp-replace = Zastąp

# src/ui/armySplitPanel.ts
asl-title = Rozdziel armię
asl-hex = Heks {""}
asl-pick-units = Wybierz jednostki do odłączenia
asl-units-aria = Jednostki do odłączenia
asl-target = Docelowy heks
asl-keep-one = Na heksie Źródłowym musi zostać co najmniej 1 jednostka.
asl-city-note = {""} W mieście możesz odłączyć jednostkę bez wychodzenia poza miasto.
asl-cancel = Anuluj
asl-split = Rozdziel
asl-select-one = Zaznacz co najmniej 1 jednostkę do odłączenia.
asl-selected = Zaznaczono {""}
asl-of = {""} z {""}
asl-stays = {""} · zostaje na heksie: {""}

# src/ui/armyMergePanel.ts
amg-moves = {""} ruch
amg-title = Połączenie armii
amg-hex = Heks {""}
amg-separate = Zostaw osobno
amg-merge = Połącz armie
amg-on-tile-count = Na polu: {""}
amg-joining-count = {""} · Dołącza: {""}
amg-total = {""} · Razem: {""}
amg-on-tile-head = Na polu ({ $n })
amg-on-tile-aria = Jednostki na polu: {""}
amg-joins = dołącza
amg-arriving-head = Przybywa ({ $n })
amg-arriving-aria = Jednostki dołączające: {""}
amg-more = ▼ jeszcze {""}
amg-scroll-more = Przewiń w dół: jeszcze {""}

# src/ui/mapLoadingOverlay.ts
mlo-unknown-error = nieznany błąd (brak wartości błędu)
mlo-no-message = Error (brak message)
mlo-rejected = odrzucone: { $s }
mlo-load-title = Wczytywanie zapisu
mlo-loading = Wczytywanie…
mlo-create-title = Tworzenie świata
mlo-preparing = Przygotowanie…
mlo-elapsed-zero = Upłynęło: 0:00
mlo-elapsed = Upłynęło: { $time }
mlo-retry = Spróbuj ponownie
mlo-save-label = «{ $label }»

# src/ui/saveLoadDialog.ts
sld-units-short = {""} j. / {""}
sld-cities-short = {""} miast
sld-disk = {""} (dysk)
sld-save-title = Zapisz grę
sld-save-hint-1 = Podaj nazwę sejwu. Każda nowa nazwa tworzy {""}
sld-save-hint-2 = osobny
sld-save-hint-3 = {""} zapis — inne gry się nie nadpisują. {""}
sld-save-hint-4 = Ta sama nazwa co istniejący sejw = nadpisanie wyłącznie tego slotu (potwierdzenie).
sld-name-label = Nazwa zapisu
sld-existing = Istniejące sejwy ({ $count }): { $names }
sld-cancel = Anuluj
sld-save = Zapisz
sld-overwrite-1 = Nadpisać istniejący zapis «{ $label }»?
sld-overwrite-2 = Inne sejwy pozostaną bez zmian.
sld-load-title = Wczytaj grę
sld-load-hint = Wybierz sejw z listy. Usuń niepotrzebne przyciskiem ✕.
sld-idb-warning = ⚠ Główna pamięć zapisów w przeglądarce jest niedostępna w tej karcie — lista może pokazywać PRZESTARZAŁE zapisy (awaryjny odczyt ze starszej pamięci).
sld-empty = Brak zapisów na tym urządzeniu.
sld-empty-hint = Zapisz grę w menu pauzy (Ctrl+S = szybki zapis).
sld-last-played = ostatnio grane
sld-turn = Tura {""}
sld-delete = Usuń zapis
sld-load = Wczytaj

# src/ui/unitReplacePicker.ts
urp-title = Zastąp — {""}
urp-hint = Dopłata = koszt nowej − koszt starej · zużywa ruch tej tury
urp-cancel = Anuluj
urp-empty = Brak dostępnych zamienników tego typu.
urp-stats = Atak { $atk } · Obrona { $def } · HP { $hp }
urp-free = bez dopłaty
urp-no-money = Za mało Pieniądza ({ $skarb }/{ $surcharge })

# src/ui/victoryScreen.ts
vsc-title-domination = ZWYCIĘSTWO — dominacja (tura { $turn })
vsc-title-science = ZWYCIĘSTWO NAUKOWE (tura { $turn })
vsc-title-defeat = PRZEGRANA (tura { $turn })
vsc-share = Twój Power: { $share }% świata (próg { $pct }%). {""}
vsc-sub-domination = Dominacja w ostatniej epoce — nie musisz eliminować wszystkich nacji.
vsc-sub-science = Wszystkie technologie w zakresie gry zbadane. Rakieta z robotami wyruszyła na najbliższą planetę.
vsc-sub-defeat = Twoje panowanie dobiegło końca. Utraciłeś wszystkie miasta.
vsc-cond-domination = Warunek: dominacja (Power)
vsc-cond-science = Warunek: zwycięstwo naukowe
vsc-cond-defeat = Warunek: utrata imperium
vsc-kind-domination = Zwycięstwo przez Dominację
vsc-kind-science = Zwycięstwo naukowe
vsc-kind-defeat = Twoje imperium upadło
vsc-game-over = Koniec gry
vsc-head-victory = ZWYCIĘSTWO
vsc-head-science = ZWYCIĘSTWO NAUKOWE
vsc-head-defeat = KLĘSKA
vsc-head-game-over = KONIEC GRY
vsc-flavor-civ-domination = { $civ } panuje nad znanym światem
vsc-flavor-domination = Dominacja w ostatniej epoce osiągnięta.
vsc-flavor-civ-science = { $civ } wyrusza ku gwiazdom
vsc-flavor-science = Wszystkie technologie opanowane — rakieta w drodze.
vsc-flavor-civ-defeat = { $civ } — koniec epoki
vsc-flavor-defeat = Twoje panowanie dobiegło końca.
vsc-turns-survived = Tur przetrwanych
vsc-last-era = Ostatnia epoka
vsc-civ = Cywilizacja
vsc-turns = Tur
vsc-era = Epoka
vsc-world-power = Power świata
vsc-technologies = Technologie
vsc-retry = Spróbuj ponownie
vsc-new-game = Nowa gra
vsc-footer-win = The Game · Koniec gry · 1E
vsc-footer-lose = The Game · Koniec gry — porażka · 1E

# src/ui/empireRecruitPanel.ts
erp-no-city = Brak miasta zdolnego do rekrutacji
erp-cities = {""} ¤ · miasta: {""}
erp-queued = w kolejkach: {""}
erp-less = Zmniejsz liczbę {""}
erp-count = Liczba {""}
erp-more = Zwiększ liczbę {""}
erp-go = Rekrutuj
erp-title = Rekrutacja — cała cywilizacja
erp-close = Zamknij
erp-hint-1 = Zamówienie rozkłada się równomiernie na miasta, które mogą produkować dany typ. {""}
erp-hint-2 = Liczniki są niezależne i nie zerują się po „Rekrutuj”.
erp-empty = Brak dostępnych jednostek wojskowych.

# src/ui/unitRecruitCard.ts
urc-manpower = Rekruci: dostępne { $a } / potrzebne { $r }
urc-short = {""} — brakuje { $n }
urc-missing = brak { $n }
urc-recruit-cost = Koszt rekrutów
urc-upkeep = Utrzymanie surowcowe na turę
urc-quantity-hint = Wybór liczby nie rezerwuje zasobów przed potwierdzeniem
urc-quantity = Ilość
urc-less-aria = Zmniejsz liczbę rekrutowanych jednostek
urc-less = Zmniejsz liczbę jednostek
urc-count-aria = Liczba rekrutowanych jednostek
urc-more-aria = Zwiększ liczbę rekrutowanych jednostek
urc-more = Zwiększ liczbę jednostek
urc-needs-engine = Wymaga obsługi przez silnik (w przygotowaniu)
urc-no-gold = Za mało złota ({ $skarb }/{ $koszt })
urc-buy-many = Rekrutuj { $q } { $qNum ->
    [one] jednostkę
    [few] jednostki
    [many] jednostek
   *[other] jednostki
  } za { $cost } ze skarbca
urc-buy = Rekrutuj za { $cost } ze skarbca
urc-recruit = Rekrutuj

# src/ui/armyStackHud.ts
ahd-prev = Poprzednia jednostka (dowolna, niezależnie od ruchu) — Spacja: następna AKTYWNA jednostka
ahd-next = Następna jednostka (dowolna, niezależnie od ruchu) — Spacja: następna AKTYWNA jednostka
ahd-army = Armia · {""}
ahd-on-hex = {""} na heksie
ahd-list = Lista
ahd-split = Rozdziel
ahd-split-title = Rozdziel stos na sąsiedni heks
ahd-split-need = Potrzeba co najmniej 2 jednostek
ahd-merge = Połącz
ahd-merge-title = Połącz stosy armii
ahd-merge-none = Brak drugiego stosu do połączenia
ahd-deselect = Odznacz
ahd-card-moves = {""} ruch
ahd-atk-def = Atak / obrona
ahd-armor = Pancerz
ahd-move = Ruch
ahd-range = Zasięg
ahd-hp = Punkty życia
ahd-base = (baza { $n })

# src/ui/unitPanelHud.ts
uph-close = Zamknij panel
uph-attack = Atak
uph-defense = Obrona
uph-move = Ruch
uph-range = Zasięg

# src/ui/gamePauseMenu.ts
gpm-title = Menu gry
gpm-sub = Gra jest wstrzymana. Wybierz akcję lub wróć do rozgrywki.
gpm-music-toggle = Muzyka WŁ/WYŁ
gpm-music-volume = Głośność muzyki
gpm-music = Muzyka
gpm-nature-toggle = Odgłosy natury WŁ/WYŁ
gpm-nature-volume = Głośność odgłosów natury
gpm-nature = Odgłosy natury
gpm-units-toggle = Odgłosy jednostek WŁ/WYŁ
gpm-units-volume = Głośność odgłosów jednostek
gpm-units = Odgłosy jednostek
gpm-autobuild-toggle = Automatyzacja budowy WŁ/WYŁ
gpm-autobuild = Automatyzacja budowy
gpm-autobuild-hint = Auto-budowa budynków i auto-ulepszenia terenu gracza. Domyślnie wyłączona.
gpm-autosave-aria = Autozapis co ile tur
gpm-autosave = Autozapis co N tur
gpm-autosave-hint = Rotacja: 10 ostatnich autozapisów wstecz (autosave-1…10).
gpm-resume = Wróć do gry
gpm-save = Zapisz grę
gpm-no-save = Brak zapisu
gpm-load = Wczytaj grę
gpm-new = Rozpocznij nową grę
gpm-main = Przejdź do menu głównego

# src/ui/mainMenu.ts
mm-soon = WKRÓTCE
mm-thanks = Dziękujemy za grę. Postęp jest zapisany.
mm-close-1 = Przeglądarka nie pozwala stronie zamknąć karty, którą otworzyłeś samodzielnie — {""}
mm-close-2 = zamknij ją klawiszem {""}
mm-close-3 = {""} albo krzyżykiem karty.
mm-back-to-menu = Wróć do menu
mm-more = Więcej {""}
mm-emblem-tag = Cywilizacja
mm-version = Wersja {""}
mm-settings = Ustawienia
mm-back = {""} Wstecz do menu
mm-start = {""} Rozpocznij grę
mm-continue = Kontynuuj
mm-no-saves = brak zapisów
mm-campaign-soon = Kampania — wkrótce
mm-campaign = Kampania
mm-multiplayer-soon = Multiplayer — wkrótce
mm-quit = Wyjdź
mm-load = Wczytaj grę
mm-about = O grze
mm-perf = {""} Test wydajności
# D2-33 GEN-STATUS-EKRAN: etykiety faz generacji mapy z postępem silnika (web MAP_GEN_PHASE_LABELS, gra/src/map/mapGenProgress.ts:12-23)
mg-phase-prep = Przygotowanie siatki
mg-phase-terrain = Klimat i teren bazowy
mg-phase-land-sea = Ląd i ocean
mg-phase-relief = Relief (góry i wzgórza)
mg-phase-coast = Płytkie morze
mg-phase-rivers-main = Rzeki — główne
mg-phase-rivers-fill = Rzeki — uzupełnianie
mg-phase-forest = Las i roślinność
mg-phase-deposits = Złoża mineralne
mg-phase-starts = Pozycje startowe
mg-phase-done = Gotowe
