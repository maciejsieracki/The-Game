# UI texts moved to Fluent by the i18n codemod (R-CLAUDE-I18N-TEKSTY-UI-B-20261222); web text verbatim.

# src/ui/buildModeHud.ts
bmhd-wlacz-automatyzacje-budowy-w = Włącz automatyzację budowy w Ustawieniach
bmhd-zywnosc = Żywność
bmhd-surowce = Surowce
bmhd-infra = Infra
bmhd-zrown = Zrówn.
bmhd-zywnosc-farma-hodowla-irygacja = Żywność — farma, hodowla, irygacja
bmhd-surowce-tartak-kamieniolom-kop = Surowce — tartak, kamieniołom, kopalnie
bmhd-infrastruktura-drogi-fort = Infrastruktura — drogi, fort
bmhd-zrownowazone-zywnosc-przy-nied = Zrównoważone — żywność; przy niedoborze tylko brakujący surowiec; drogi na końcu
bmhd-reczny-buduj-ulepszenia-na = Ręczny — buduj ulepszenia na mapie (🔨)
bmhd-reczny = Ręczny
bmhd-tryb-budowy-wybierz-ulepszenie = TRYB BUDOWY — wybierz ulepszenie, kliknij hex (ESC = wyjście)
bmhd-wyjdz = Wyjdź
bmhd-zaloz-miasto-kliknij-podswietl = ZAŁÓŻ MIASTO — kliknij podświetlony hex (ESC = wyjście)
bmhd-cud-swiata-kliknij-hex = CUD ŚWIATA — kliknij hex w terytorium (ESC = wyjście)
bmhd-zaloz-pierwsze-miasto-wybierz = ZAŁÓŻ PIERWSZE MIASTO — wybierz «Załóż miasto» w panelu
bmhd-tryb-budowy-wybierz-ulepszenie-2 = TRYB BUDOWY — wybierz ulepszenie lub cud, kliknij hex (ESC = wyjście)
bmhd-miasto = Miasto
bmhd-zaloz-nowe-miasto = Załóż nowe miasto
bmhd-zaloz-miasto = Załóż miasto
bmhd-cuda-swiata = Cuda świata
bmhd-juz-w-budowie-na = Już w budowie na mapie
bmhd-wyscig = wyścig
bmhd-epoka = epoka
bmhd-podglad-karty-cudu = Podgląd karty cudu
bmhd-podglad-karty = Podgląd karty:
bmhd-automatyzacja-ulepszen-terenu = Automatyzacja ulepszeń terenu
bmhd-z-puli-imperium-na = Z puli imperium na pracę automatyczną:
bmhd-ile-ze-skumulowanej-puli = Ile ze skumulowanej puli Pracy imperium może w jednej turze wydać automat ulepszeń terenu;
bmhd-reszta-puli-zostaje-na = reszta puli zostaje na prace ręczne (ulepszenia stawiane 🔨, cuda na mapie, zakładanie miast).
bmhd-zakres-0-max-ulepszenia = Zakres 0–{ $MAX_ULEPSZENIA_P }% (własny,
bmhd-niezalezny-zakres-tego-pola = niezależny zakres tego pola — NIE respektuje capu { $MAX_PROCENT_PULI }% podziału Pracy
bmhd-miedzy-budynki-a-pule = między budynki a pulę imperium, który ustawia się w panelu imperium i w panelu miasta).
bmhd-to-nie-jest-ten = To NIE jest ten podział — to tempo wydawania samego automatu.
bmhd-tryb-reczny-cala-pula = Tryb ręczny — cała pula zostaje na pracę ręczną. Suwak zadziała po włączeniu automatyzacji (profil powyżej).
bmhd-budzet-niewydany = Budżet niewydany:
bmhd-zywnosc-powstaje-tylko-na = żywność powstaje tylko na polach z obywatelami ({ $waitingHexes } { $waitingHexesNum ->
    [one] pole czeka
    [few] pola czekają
    [many] pól czeka
   *[other] pola czeka
  } na obywatela).
bmhd-pracy = % Pracy
bmhd-efekt-w-miescie = Efekt w mieście:
bmhd-wlasne = (własne)
bmhd-panstwo = (państwo)
bmhd-wlasne-ustawienia-tego-miasta = Własne ustawienia tego miasta
bmhd-ustawienia-miasta-lokalny-spli = Ustawienia miasta — lokalny split
bmhd-lokalny-suwak-dotyczy-tylko = Lokalny suwak dotyczy tylko wybranego miasta i nie zmienia globalnego podziału całej puli Pracy imperium.
bmhd-z-puli-imperium-na-2 = Z puli imperium na automat tego miasta:
bmhd-lokalny-limit-tego-miasta = Lokalny limit tego miasta na wydatek automatu ulepszeń terenu ze skumulowanej puli Pracy
bmhd-imperium-reszta-zostaje-na = imperium; reszta zostaje na prace ręczne. Zakres 0–{ $MAX_ULEPSZENIA_P }%
bmhd-p-praca-ulepszenia-reczny = (własny, niezależny zakres tego pola, także w trybie
bmhd-indywidualne-to-nie-jest = „Indywidualne"). To NIE jest podział Pracy między budynki a pulę imperium.
bmhd-reczny-w-tym-miescie = Ręczny w tym mieście — suwak zadziała po wybraniu profilu automatu powyżej.
bmhd-ulepszenia-terenu = Ulepszenia terenu
bmhd-technologia = Technologia: «{ $techLabel }»
bmhd-zablokowane = Zablokowane
bmhd-za-malo-pracy-potrzeba = Za mało Pracy: potrzeba { $kosztPraca } P, masz { $pracaPool } P
bmhd-podglad-karty-ulepszenia = Podgląd karty ulepszenia

# src/ui/techDiscoveryNotice.ts
tdne-kamien = Kamień
tdne-braz = Brąz
tdne-zelazo = Żelazo
tdne-mozesz-teraz = Możesz teraz
tdne-sprawdz-dostep-do-surowca = Sprawdź dostęp do surowca: { $resourceUnlocked }.
tdne-najpierw-spelnij = Najpierw spełnij
tdne-lub = lub
tdne-zbuduj-buildingnames-jesli-spe = Zbuduj { $buildingNames }, jeśli spełniasz ich wymagania.
tdne-przygotuj-improvementnames-na = Przygotuj { $improvementNames } na odpowiednim złożu.
tdne-wybierz-dalszy-kierunek-badan = Wybierz dalszy kierunek badań, jeśli pozostałe wymagania są spełnione.
tdne-nie-oznacza = Nie oznacza
tdne-odkrycie-nie-buduje-automatycz = Odkrycie nie buduje automatycznie budynków ani ulepszeń i nie dodaje zapasu surowców.
tdne-co-mozesz-teraz-zrobic = Co możesz teraz zrobić
tdne-epoka = Epoka
tdne-kamienia = Kamienia
tdne-budynki = Budynki
tdne-pokaz-pozostale = Pokaż pozostałe
tdne-jednostke = jednostkę
tdne-jednostki = jednostki
tdne-jednostek = jednostek
tdne-jednostki-2 = Jednostki
tdne-ulepszenia-terenu = Ulepszenia terenu
tdne-mozesz-badac = Możesz badać
tdne-wymaga-tez = Wymaga też:
tdne-kolejne-technologie = Kolejne technologie
tdne-utrzymanie = utrzymanie
tdne-zlota-na-ture = złota na turę
tdne-dostep-do-surowca = Dostęp do surowca
tdne-zmiany-ekonomiczne = Zmiany ekonomiczne
tdne-wymagania = Wymagania
tdne-spelnione = spełnione
tdne-ta-technologia-nie-odblokowuje = Ta technologia nie odblokowuje bezpośrednio nowych elementów.
tdne-podglad-technologii = Podgląd technologii
tdne-awans-do-epoki = Awans do epoki
tdne-ukonczono-badania = Ukończono badania
tdne-informacja = Informacja
tdne-ukonczona = Ukończona
tdne-poziom = Poziom
tdne-kamien-milowy-awans-do = Kamień milowy — awans do epoki
tdne-klikniecie-otwiera-karte-podgl = Kliknięcie otwiera kartę podglądu — wybór badania jest osobną akcją.
tdne-rozpocznij-badanie = Rozpocznij badanie
tdne-otworz-drzewo = Otwórz drzewo
tdne-zamknij-karte-technologii = Zamknij kartę technologii
tdne-zamknij-esc = Zamknij (Esc)
tdne-zamknij-karte = Zamknij kartę:
tdne-odkryta-technologia = Odkryta technologia
tdne-klikniecie-otwiera-karte-podgl-2 = Kliknięcie otwiera kartę podglądu. Wybór badania jest osobną akcją.

# src/ui/preBattle.ts
pbe-szarza = Szarża +
pbe-zasieg-2-atk = Zasięg 2 · Atk
pbe-obrona = Obrona
pbe-atak = Atak
pbe-atakujacy = Atakujący
pbe-obronca = Obrońca
pbe-ty = Ty
pbe-wrog = Wróg
pbe-przewaga-atakujacego = Przewaga atakującego
pbe-przewaga-obroncy = Przewaga obrońcy
pbe-szanse-umiarkowane = Szanse umiarkowane
pbe-twoje-wojska = Twoje wojska
pbe-wiecej = więcej…
pbe-oddzialow = oddziałów
pbe-szansa-zwyciestwa = Szansa zwycięstwa
pbe-szansa-obrony = Szansa obrony
pbe-wrog-2 = % wróg
pbe-teren = Teren:
pbe-tura = Tura
pbe-rozstawienie-bitwy = ROZSTAWIENIE BITWY
pbe-wrog-atakuje = WRÓG ATAKUJE
pbe-atakujesz = Atakujesz:
pbe-broni-sie = Broni się:
pbe-bitwa = BITWA
pbe-wycofaj = Wycofaj
pbe-zapisz = Zapisz
pbe-wycofaj-uniknij-walki-jednostk = Wycofaj — uniknij walki (jednostka cofa się na sąsiedni heks)
pbe-wycofanie-niedostepne-ta-jedno = Wycofanie niedostępne — ta jednostka wycofała się już w tej turze, rozstrzygnij bitwę
pbe-wycofanie-niedostepne-to-wrog = Wycofanie niedostępne — to wróg wybrał bitwę (obrońca nie może uciec)
pbe-dostepny-przed-bitwa = dostępny przed bitwą
pbe-bez-wodza-lub-generala = Bez Wodza lub Generała możesz wejść na pole bitwy, ale walka rozegra się automatycznie bez indywidualnego sterowania.
pbe-zapisano-tura = Zapisano · tura
pbe-zapis-nieudany-brak-localstora = Zapis nieudany (brak pamięci przeglądarki?)

# src/ui/diplomacyNegotiationModal.ts
dnml-brak = brak —
dnml-ilosc-max = (ilość, max
dnml-doloz-do-umowy-opcjonalnie = Dołóż do umowy (opcjonalnie — słodzik)
dnml-zwieksza-szanse-akceptacji-wli = Zwiększa szansę akceptacji — wliczane RAZEM z traktatem.
dnml-pieniadze = Pieniądze (¤)
dnml-surowiec = Surowiec
dnml-ilosc-sztuki = Ilość (sztuki)
dnml-czas-paktu = Czas paktu
dnml-bezterminowy = Bezterminowy
dnml-recznie-10-20-lub = Ręcznie (10–20 lub 0 = bezterminowy)
dnml-zlamanie-30-relacja-20 = Złamanie: −30 Relacja, −20 Zaufanie
dnml-typ-sojuszu = Typ sojuszu
dnml-sojusz-wojskowy-wojna-sojuszni = Sojusz wojskowy (wojna sojusznika = twoja)
dnml-sojusz-obronny-atak-na = Sojusz obronny (atak na sojusznika)
dnml-prawo-wojskowe-oplata = Prawo wojskowe (+ opłata)
dnml-oplata-cywilne = Opłata cywilne:
dnml-wojskowe = ¤ · wojskowe:
dnml-jednorazowo = ¤ (jednorazowo)
dnml-zamknij-to-okno-i = { $label } — zamknij to okno i użyj przycisku „{ $label }"
dnml-na-stole-bez-koszyka = na stole (bez koszyka).
dnml-umowa-wymiany-pw-zamknij = Umowa wymiany PW — zamknij to okno i wybierz „Umowa wymiany"
dnml-dar-pw-otwiera-sie = Dar PW otwiera się w koszyku — zamknij to okno i wybierz „Przekaż dar"
dnml-brak-technologii-do-sprzedazy = Brak technologii do sprzedaży (SILNIK dostarcza listę).
dnml-technologia = Technologia
dnml-cena = Cena ¤
dnml-brak-znanych-wrogow-tej = Brak znanych wrogów tej cywilizacji.
dnml-cel-wojny = Cel wojny
dnml-lapowka = Łapówka ¤
dnml-tryb = Tryb
dnml-zadaj-trybutu = Żądaj trybutu
dnml-zaproponuj-trybut-uniknij-wojn = Zaproponuj trybut (uniknij wojny)
dnml-kwota-ture = Kwota ¤/turę
dnml-czas-tur-0-bezterminowy = Czas (tur, 0 = bezterminowy)
dnml-reparacje-preset-v1-1 = Reparacje ¤ (preset v1.1)
dnml-odmowa-casus-belli = Odmowa = casus belli
dnml-trybut-wasala-ture = Trybut wasala ¤/turę
dnml-wasal-zachowuje-terytorium-pla = Wasal zachowuje terytorium · płaci trybut co turę
dnml-brak-formularza-dla-tej = Brak formularza dla tej akcji.
dnml-anuluj = Anuluj
dnml-zaproponuj = Zaproponuj
dnml-zamknij-okno-i-uzyj = zamknij okno i użyj przycisku na stole negocjacji.
dnml-ta-akcja-wymaga-koszyka = Ta akcja wymaga koszyka wymiany — zamknij okno i wybierz ją ponownie z listy umów.
dnml-uzupelnij-wymagane-pola-formul = Uzupełnij wymagane pola formularza.
dnml-uzyj-koszyka-wymiany-zamiast = Użyj koszyka wymiany zamiast tego formularza

# src/ui/diplomacyDealDisplay.ts
dddy-na-ture = na turę
dddy-lacznie-turns-przez-turns2 = łącznie { $turns } ¤ przez { $turns2 } { $turns2Num ->
    [one] turę
    [few] tury
    [many] tur
   *[other] tury
  }
dddy-lacznie-turns-label-przez = łącznie { $turns } { $label } przez { $turns2 } { $turns2Num ->
    [one] turę
    [few] tury
    [many] tur
   *[other] tury
  }
dddy-dostep = dostęp:
dddy-nieaktualne = (nieaktualne)
dddy-dostep-do-zloza = dostęp do złoża:
dddy-pracy = Pracy
dddy-zywnosci = Żywności
dddy-oferujemy = Oferujemy
dddy-oferuja = Oferują
dddy-baza-traktatu-przed-korekta = Baza traktatu przed korektą Relacji
dddy-baza-basepw = (baza { $basePw })
dddy-punkty-wymiany-po-korekcie = Punkty wymiany po korekcie Relacji
dddy-chcemy-w-zamian = Chcemy w zamian
dddy-w-zamian-prosza = W zamian proszą
dddy-wymiana-co-ture-przez = Wymiana co turę przez { $turns } { $turnsNum ->
    [one] turę
    [few] tury
    [many] tur
   *[other] tury
  }
dddy-wymiana-co-ture = Wymiana co turę

# src/ui/scienceHubHud.ts
shhd-wybierz-technologie-z-listy = Wybierz technologię z listy poniżej
shhd-brak-aktywnego-celu-badan = Brak aktywnego celu badań
shhd-tur = tur
shhd-1-tury = 1 tury
shhd-pula = Pula
shhd-eta = ETA
shhd-kliknij-aby-otworzyc-karte = Kliknij, aby otworzyć kartę technologii
shhd-awans-do-epoki = Awans do epoki
shhd-technologie-epoki = Technologie epoki
shhd-wszystkie-odkryte = : wszystkie odkryte
shhd-brakuje = : brakuje
shhd-brak-wymogu-cudu-w = Brak wymogu cudu w tej epoce
shhd-w-budowie = w budowie
shhd-jeszcze-nie-zakolejkowany = jeszcze nie zakolejkowany
shhd-cud-epoki = Cud epoki:
shhd-wystarczy-zbudowac-jeden-z = Wystarczy zbudować JEDEN z powyższych cudów.
shhd-plan-badan = Plan badań
shhd-pusty-kliknij-technologie-na = Pusty — kliknij technologię na liście lub w drzewku, by dodać do planu.
shhd-bada-sie = BADA SIĘ
shhd-tu-upusc = TU UPUŚĆ
shhd-usun-z-planu = Usuń z planu
shhd-usun = Usuń
shhd-z-planu-badan = z planu badań
shhd-wolne-miejsce = wolne miejsce
shhd-badania = Badania
shhd-zamknij-esc = Zamknij (Esc)
shhd-zamknij-hub-badan = Zamknij hub badań
shhd-drzewo-technologii = Drzewo technologii
shhd-mozesz-wybrac = Możesz wybrać
shhd-brak-dostepnych-technologii-w = Brak dostępnych technologii w tej epoce — zbadaj wymagane tech lub otwórz drzewko.
shhd-wkrotce-zablokowane = Wkrótce · zablokowane
shhd-klik-odblokowanej-technologii = Klik odblokowanej technologii = dodaj do planu badań. Przycisk „Karta"
shhd-podglad-karty-technologii-esc = = podgląd karty technologii. Esc zamyka kartę/hub.
shhd-odblok = Odblok.:
shhd-pozycja = Pozycja
shhd-w-planie-badan = w planie badań
shhd-plan = + PLAN
shhd-karta = Karta
shhd-otworz-karte-technologii = Otwórz kartę technologii
shhd-otworz-karte = Otwórz kartę:
