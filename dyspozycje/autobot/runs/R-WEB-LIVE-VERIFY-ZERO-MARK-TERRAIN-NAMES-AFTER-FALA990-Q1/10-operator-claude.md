# Operator (runda 3/5, Sonnet) — R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na żywo; zero zmian w gra/)
TEMAT: R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1
GOAL: zmierzyć na żywo Z1 (×0, kontrola pozytywna), Z2 (nazwy terenów), Z3 (zasłona hot-seat po wczytaniu z menu głównego), Z4 (trwałość otwartej oferty).
ZMIERZONO NA: bundle vite z bazy 886a4736a zbudowany poza repo (/home/user/vb-zero-out, skasowany po pomiarze), Chromium (google-chrome, headless, 1 naraz), ?playtest=mapa&civTest=1. Zmian w gra/ brak. Poziom ustawień: dla tego pomiaru nie ma suwaków/trudności do ustawienia (mapa sandboxu); testy Z3 na hot-seat z 2 ludźmi = maksimum liczby foteli dostępne hakiem testowym.
ZMIANY/COMMIT: tylko pliki w runs/<ID>/pomiary/ (live-z1a.cjs, live-z2.cjs, live-z3.cjs, wyniki JSON, 3 PNG) i ten raport. Commity: bd356e430 (Z1a), 2f87611dc (Z3/Z4), końcowy (Z2 + raport) — SHA czubka w polu sha.

## Tabela Z1–Z4

| # | Oczekiwane | Zmierzone (surowe wyjście: pomiary/*-result.json) | PNG | Werdykt |
|---|---|---|---|---|
| Z1a (zapas 0, AKTYWNY dostęp) | „×0” w liście dóbr audiencji i karcie umowy | Aktywny dostęp zbudowany bez zmian kodu: realny `applyBuildRequest('stadnina')` na heksie ze złożem konia (hak forceHorseDeposit), warstwa `stadnina` postawiona (layersAfterTurns=["stadnina"]). Zapas konia 0 → w oknie audiencji i w koszyku textContent zawiera „Koń ×0” (1 trafienie, items=["Koń ×0"]); po otwarciu koszyka też 1 trafienie. Sól ×0 / Żelazo ×0: 0 trafień (brak aktywnego dostępu do Soli/Żelaza w tym stanie — zgodnie z regułą aktywnego dostępu, kontrola negatywna) | z1a-0-audiencja.png | ZGODNE (Koń); Sól/Żelazo NIE ZMIERZONO z aktywnym dostępem (powód: brak haka na złoże soli/kopalnię żelaza; ścieżka stadniny wystarczyła do kontroli pozytywnej reguły) |
| Z1b (zapas 3) | „×3” | po setStock 3: „Koń ×3” 1 trafienie, „Koń ×0” 0 trafień | — | ZGODNE |
| Z1c (brak duplikatu) | 1 wpis na zasób | items = ["Koń ×0"] i ["Koń ×3"] — po jednym wpisie | — | ZGODNE |
| Z1d (lista OFERT) | pozycja z zapasem 0 nieoferowana (filtr maxQty>0, zamierzone) | chips koszyka przy zapasie 0: [] ; przy 3: ["Koń3","Sól3"] | — | ZGODNE z założeniem (nie zgłaszane). Uwaga: „Sól3” w ofertach pojawia się przy zapasie 3 bez aktywnego dostępu (pętla po zapasie>0) — tak samo jak ustalono w r2 z kodu |
| Z2a | „Płytkie morze” (nie „Wybrzeże”) w karcie terenu | double-click na heksach mapy: karta pola (.cp-hero-names) = „Płytkie morze” (28 trafień), pozostałe: Łąka 15, Równina 15, Wzgórza 9, Pustynia 8, Góry 4; „Wybrzeże”/„Śnieg”: 0 | z2-plytkie-morze.png | ZGODNE |
| Z2b | „Polarny” (nie „Śnieg”) | NIE ZMIERZONO: w sandboxie ?playtest=mapa (okno ekranu) nie ma heksa polarnego (brak „Polarny” w zebranych kartach); zero „Śnieg” | — | NIE ZMIERZONO (brak heksa polarnego w sandboxie; nazwa „Polarny” potwierdzona tylko w kodzie: map/terrain-names.ts, game/text-names.ts) |
| Z2c | nazwa w tooltipie ścieżki ruchu | NIE ZMIERZONO: przy zaznaczonej jednostce najechanie myszą nie wygenerowało żadnego elementu DOM z nazwą terenu (selektory .cp-hero-names/tooltip); tooltip ścieżki nie został zidentyfikowany w DOM | — | NIE ZMIERZONO (nie znaleziono elementu DOM tooltipu ścieżki) |
| Z3a | wczytanie z MENU GŁÓWNEGO (Więcej → Wczytaj grę → wiersz → Wczytaj): hot-seat → zasłona | hs: hotSeatHandoffOpen=true, „Kliknij aby kontynuować” w DOM; po kliknięciu zasłona znika | z3-hs-po-wczytaniu.png | ZGODNE |
| Z3b | gra jednoosobowa bez zasłony | single: hotSeatHandoffOpen=false, DOM bez „Kliknij…”, activeHumanOwnerId=0 | — | ZGODNE |
| Z3c | zmiana aktywnego fotela w zapisie | zapis po realnym końcu tury fotela 0 (seat_after=7), wczytanie z menu: activeHumanOwnerId=7, zasłona otwarta, po kliknięciu zamknięta | — | ZGODNE |
| Z4 | otwarta oferta z ruda_zelaza przez zapis→wczytanie | pushNegotiationForTest('handel', 0→1, giveItems ruda_zelaza×2) przed zapisem; po wczytaniu z menu tableSummary identyczna (id negot-handel-0-1-t1-1000, awaiting 1), zapas ruda_zelaza 4 zachowany, resave OK. Zawartość pozycji (ruda_zelaza w giveItems) po wczytaniu NIE odczytana: zapisy są w IndexedDB, skan localStorage ich nie widzi (scanStore: 0 trafień ruda_zelaza) | — | CZĘŚCIOWO: oferta (wpis) i zapas przeżywają; treść pozycji NIE ZMIERZONO |

## Ustalenia
- Kontrola pozytywna Z1 wykonana: reguła „×0 tylko przy aktywnym dostępie” działa na żywo (Koń). Brak kandydata błędu gry.
- Z3: zasłona hot-seat po wczytaniu z menu głównego działa dla zapisów hot-seat i zmienionego fotela; jednoosobowa bez zasłony. Brak kandydata błędu.
- Wiersze listy zapisów w dialogu mają etykietę zapisu (nie ID slotu), kolejność od najnowszego — wybór po indeksie (zgodnie z live-z3.cjs).

## BLOKADY
Brak blokady procesu. NIE ZMIERZONO: Z1 Sól/Żelazo z aktywnym dostępem (brak haka), Z2b Polarny i Z2c tooltip ścieżki (brak heksa/elementu), Z4 zawartość pozycji po wczytaniu (IndexedDB).

TESTY: bez zmian kodu gry; pomiary live jak wyżej (Z1a/Z2/Z3 każdy 1 przebieg końcowy bez błędów konsoli, consoleErrors=[]; wcześniejsze przebiegi Z3 z błędną selekcją wiersza odrzucone i poprawione w skrypcie).
RUNDY: 3/5 (Operator Sonnet po 2 nieudanych Haiku)
NASTĘPNY KROK: Evaluator; ewentualnie osobny drobny pomiar Z2b/Z2c (heks polarny przez nową grę z mapą standardową) i Z4 treść pozycji.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: brak zadań poza zakresem; żadnych sesji/zadań nie tworzono. Sprzątnięto własne: /home/user/vb-zero-out. node_modules w worktree (gra/) nieśledzone.
