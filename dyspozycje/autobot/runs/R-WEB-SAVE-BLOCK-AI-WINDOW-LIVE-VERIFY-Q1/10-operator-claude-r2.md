STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-SAVE-BLOCK-AI-WINDOW-LIVE-VERIFY-Q1
GOAL: rozstrzygnąć na żywo, czy FALA 955 (blokada zapisu w oknie ataku AI) jest poprawna i nie blokuje zwykłego zapisu. Runda 2 domyka luki 1–4 z dispatchu rundy 2: (1) zapis poza oknem (ręczny i autozapis EOT), (2) ziarno 777 w trybie domyślnym na wszystkich kanałach, (3) tryb domyślny: czy zapis bywa zablokowany bez widocznego okna/sceny (≥6 kolejnych tur z bitwami), (4) Menu→Zapisz po bitwie potwierdzony stanem slotu (nie toastem).
ZMIANY/COMMIT: baza 30a703a291cb6d8f1a220e43176a3a5c089630aa (kandydat rundy 1, origin/main dc4149b70 + obrona r1). Zmiany: NOWY harness gra/tools/save-block-live-verify-q2.cjs oraz wyniki JSON w runs/R-WEB-SAVE-BLOCK-AI-WINDOW-LIVE-VERIFY-Q1/wyniki/q2-*.json. gra/src i gra/data NIE zmienione (zero zmian w grze). SHA commita: patrz linia DEPLOY/SHA w sekcji końcowej.
METODA: realny bundle (vite build do /tmp/q2-save-block/dist, 23 s, exit 0), Chromium /usr/bin/google-chrome headless, ?civTest=1. Ustawienia maksymalne (jak w rundzie 1): Trudny (przyjęty jako maksimum poziomu trudności), koszty budynków i jednostek Wysoki, wzrost ludności Wysoki, civTypesCount=14, mapa Wysoka, rzeki Dużo, battleAlwaysManual=true (tryb ręczny) lub false (tryb domyślny). Zapis weryfikowany STANEM SLOTU: klucze thegame.savemeta.* w IndexedDB (kv) i localStorage przed i po każdym kanale; toast tylko pomocniczo. Klikanie prawdziwe: KONTYNUUJ na podsumowaniu bitwy, MENU, Zapisz grę, pole nazwy, przycisk Zapisz w dialogu. Bez Escape. Scenografia wojny (hak __civTest.setWar + addUnit, jak w rundzie 1); w trybie z garnizonem gracza: dodatkowe jednostki gracza przy stolicy przed każdą turą.

TESTY (surowe wyniki z plików JSON, liczby z przebiegów):
Przebieg A: q2-S4242-manual.json (ziarno 4242, tryb ręczny, bez wojny, tury 1–9): granice tur 2–9 z pełnymi kanałami; 0 okien ataku.
Przebieg B: q2-S777-default.json (ziarno 777, tryb domyślny, wojna od tury 3, garnizon gracza, 6 jednostek na heks, tury 3–11): 1 bitwa (tura 3, podsumowanie otwarte, flaga aw=true), granice tur 4–11.
Przebieg C: q2-S4242-default.json (ziarno 4242, tryb domyślny, ta sama scenografia): 1 bitwa (tura 3), granice tur 4–11.
Wszystkie przebiegi: finishedAt ustawione, error=none.

TABELA (ziarno × tryb × scenariusz × kanał zapisu): oczekiwane vs zmierzone STANEM SLOTU

| ziarno | tryb | scenariusz | kanał | oczekiwane | zmierzone (stan slotu) | źródło |
|---|---|---|---|---|---|---|
| 4242 | ręczny | poza oknem, tury 2–9 (granica, bez bitwy) | Ctrl+S | zapis | ZAPIS: slot autosave zmieniony 8/8 (tura N) | q2-S4242-manual.json boundary-channels |
| 4242 | ręczny | poza oknem, tury 2–9 | Menu→Zapisz grę (dialog nazwy, Zapisz) | zapis | ZAPIS: nowy slot z etykietą 8/8 (zamknięcie dialogu 2–6 s) | j.w. |
| 4242 | ręczny | autozapis EOT, tury 1–8 | automatyczny | slot autosave-N | ZAPIS: autosave-N zmieniony 8/8 (po jednym na turę) | records.turn.eotAutosave |
| 4242 | ręczny | okno ataku | Ctrl+S / Menu / przycisk | odrzucony | NIE ZMIERZONO w tej rundzie (brak ataku AI w 9 turach bez wojny); odrzucony w rundzie 1 (3/3, slot bez zmian nie był mierzony) | runda 1 |
| 777 | domyślny | bitwa, tura 3: podsumowanie otwarte, flaga aw=true, brak okna | Ctrl+S | odrzucony (scena/podsumowanie) | ODRZUCONY: notka „Zapis niedostępny w trakcie bitwy”, slot bez zmian | q2-S777-default.json window-channels |
| 777 | domyślny | j.w. | Menu→Zapisz grę | odrzucony | ODRZUCONY: dialog nie otwarty (brak dialogu), slot bez zmian (notka wygasła przed odczytem, dowód = stan slotu) | j.w. |
| 777 | domyślny | granica tury 4 po bitwie (KONTYNUUJ kliknięty, flaga=false) | Ctrl+S / Menu | zapis | ZAPIS: slot autosave i nowy slot z etykietą (kanał 4 po bitwie, punkt 4) | boundary T4 |
| 777 | domyślny | granice tur 5–11, bez bitwy | Ctrl+S / Menu / EOT | zapis | ZAPIS: 7/7 na każdym kanale, autosave-N 8/8 | boundary + eot |
| 4242 | domyślny | bitwa, tura 3 | Ctrl+S / Menu | odrzucony | ODRZUCONY: notka „Zapis niedostępny w trakcie bitwy”, slot bez zmian | q2-S4242-default.json |
| 4242 | domyślny | granica tury 4 po bitwie | Ctrl+S / Menu | zapis | ZAPIS: slot autosave i nowy slot | boundary T4 |
| 4242 | domyślny | granice tur 5–11 | Ctrl+S / Menu / EOT | zapis | ZAPIS: 7/7 na każdym kanale, autosave-N 8/8 | boundary + eot |
| 4242 i 777 | domyślny | flaga aw=true bez okna ani sceny ani podsumowania (kryterium punktu 3) | sonda Ctrl+S przy 3 próbkach z rzędu | ZAPIS BLOKOWANY BEZ WIDOCZNEGO POWODU = błąd | liczba próbek bez powodu: 0 (0 w 3 przebiegach, 24 tury); sonda: 0 uruchomień | records.turn.bareSamples, probes |

Rozstrzygnięcie punktu 4 (Menu→Zapisz po bitwie, stan slotu): działa, tura 4 po KONTYNUUJ, w obu seedach (4242 i 777), slot z etykietą „Q2 … boundary …” pojawia się w stanie slotów.

Uwaga o pomiarze flagi: próbkowanie flagi co ok. 110 ms + czas evaluate (ok. 150 ms na próbkę); flaga trwała w bitwie ok. 1,6 s (aw=true razem z podsumowaniem, potem aw=false przy otwartym podsumowaniu, bez sceny). Krótsze chwilowe stany mogły nie zostać złapane.

Punkt (3) tryb domyślny, ≥6 kolejnych tur z bitwami: NIE ZMIERZONO. W obu seedach bitwa wystąpiła tylko w turze 3; od tury 4 do 11 AI nie atakuje, mimo że stan dyplomatyczny to wojna i liczba jednostek AI przy stolicy rośnie (aiNearCapital, jednostki AI w promieniu 2 od stolicy gracza: 777 — 72 w turze 3, 324 w turze 10; 4242 — 72 w turze 3, 180 w turze 10; liczniki w records.turn.diplo). Próby podniesienia liczby bitew (PERHEX=6, WAR_REPLACE=1 przed każdą turą, PGARRISON=1 dla garnizonu gracza) nie wywołały kolejnej bitwy. Przyczyna nieustalona (możliwy artefakt scenografii, patrz UWAGI). Dlatego kryterium punktu 3 jest spełnione tylko częściowo: 0 zablokowanych zapisów bez powodu w 24 turach obserwacji, ale tylko 2 tury z bitwą.

Punkt (iii) zgodność po wczytaniu zapisu z bitwy (6 tur): NIE re-mierzony w rundzie 2 (luki 1–4 tego nie obejmują). Wynik rundy 1 (8/8 tur zgodnych, trzy warianty) pozostaje aktualny, ale nie był powtarzany na nowym harnessie.

WERDYKT FALI 955 (na zmierzonych punktach): BRAK BŁĘDU. Blokada zachowuje się zgodnie z zamiarem: odrzuca zapis, gdy otwarte jest podsumowanie bitwy lub okno ataku AI (notka „bitwy”, slot bez zmian), i przepuszcza zapis poza bitwą (Ctrl+S, Menu, autozapis EOT, 100% z 24 granic tur bez bitwy lub po KONTYNUUJ). Nie znaleziono zapisu zablokowanego bez widocznego powodu. Werdykt jest NIEPEŁNY dla trybu domyślnego (patrz punkt 3), więc status BLOCK.

BLOKADY:
1. Punkt 3 (≥6 kolejnych tur z bitwami w trybie domyślnym): NIE ZMIERZONO. Scenografia daje bitwę tylko w turze 3; ponowne wystawienie jednostek nie wywołuje kolejnych ataków AI (uzasadnienie w TESTY).
2. Okno ataku AI na ziarnie 4242 w trybie ręcznym tej rundy NIE mierzone (brak ataku AI w przebiegu A); okno na 777 w trybie ręcznym NIE mierzone w tej rundzie (odrzucony w rundzie 1 w innym przebiegu).
3. Punkt (iii) po wczytaniu: nie powtarzany (rund 1 bez zmian).

RUNDY: 2/5 (Operator, Haiku). Runda 1: BLOCK (FAIL Evaluatora, zarzuty przyjęte w obronie r1).
NASTĘPNY KROK: runda 3 (jeśli orchestrator wymaga punktu 3): ustalić, dlaczego AI nie atakuje po turze 3 w scenariuszu z wojną (np. czy jednostki bez rozkazu są garnizonem; sprawdzenie stanu AI po bitwie: rozkazy, cele, decyzja o ataku). Alternatywnie zaakceptować NIE ZMIERZONO dla ≥6 tur bitew i zamknąć werdykt FALI 955 jako OK na zmierzonych punktach.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
(a) AI w scenariuszu z wojną nie atakuje od tury 4, mimo wojny i garnizonu gracza, a jego jednostki przy stolicy gracza rosną (aiNearCapital 72 → 324 na 777, 72 → 180 na 4242 do tury 10). Może to być artefakt hacka setWar/addUnit (jednostki bez rozkazu, według notatki AICAMP6 traktowane jak garnizon miasta), ale nie jest to rozstrzygnięte tutaj. Kandydat do osobnego tematu diagnostycznego, bez zmian w tej rundzie.
(b) Dialog Zapisz grę otwiera się dopiero po odczycie nagłówków wszystkich zapisów (saveLoadDialog.ts, showSaveGameDialog -> summarizeSaveSlots). W przebiegach próbnych czas otwarcia rósł z liczbą zapisów (ok. 0,7 s na początku gry, do ok. 4 s pod koniec 8 tur); liczby z przebiegów próbnych, nie z plików JSON. Nie blokuje zapisu, obserwacja wydajności.
(c) Escape w oknie przedbitewnym (pytanie z rundy 1) nie był dotykany w tej rundzie.
(d) Dispatch wymienia plik gra/tools/autosave-retry-ai-window-live.cjs. Nie ma go w bazie 30a703a29 (wg obrony r1 jest tylko w refs/keep/AUTOSAVERETRY-r2-fc, b1c46eb82). Nie użyto go; ta runda używa nowego harnessu save-block-live-verify-q2.cjs, który nie był porównywany z tamtym plikiem.

Szczegóły: wyniki surowe w runs/R-WEB-SAVE-BLOCK-AI-WINDOW-LIVE-VERIFY-Q1/wyniki/q2-S4242-manual.json, q2-S777-default.json, q2-S4242-default.json; harness gra/tools/save-block-live-verify-q2.cjs (uruchomienie: node save-block-live-verify-q2.cjs <seed> <manual|default> <tury> <out.json>, zmienne WAR=1, WAR_REPLACE=1, PERHEX, PGARRISON, SAVESTATE_DIST).

---
Historia: runda 1 (poniżej, bez zmian).

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-SAVE-BLOCK-AI-WINDOW-LIVE-VERIFY-Q1
GOAL: zmierzyć na żywo (i) Ctrl+S i Menu→Zapisz w oknie ataku AI, (ii) zapis poza oknem i tryb domyślny, (iii) zgodność 6 tur po wczytaniu zapisu z bitwy względem kontroli; rozstrzygnąć, czy FALA 955 jest poprawna. Zakres: bez zmian w grze (brak regresji w kodzie zapisu).
ZMIANY-COMMIT: baza dc4149b70 (origin/main, detached). Zmiana: nowy harness gra/tools/save-block-live-verify-q1.cjs (kopia savestate-live-r3.cjs z pomiarem kanałów Ctrl+S / Menu→Zapisz grę / przycisku w oknie, sterowaniem zmiennymi środowiskowymi NOCH, NOPOST, NORT, ESCPROBE, BATTLE_MANUAL). Gra (gra/src, gra/data) NIE zmieniona. Commit: patrz sekcja DEPLOY-PUSH / SHA w raporcie końcowym operatora.
Dispatch-owy harness gra/tools/autosave-retry-ai-window-live.cjs NIE istnieje w refs/keep/AUTOSAVERETRY-r2-fc (b1c46eb82) ani w refs/heads/autosaveretry-wip/Q1 (011d323): użyto savestate-live-r3.cjs (war) jako bazy. Ustawienia: Trudny, koszty Wysoki, civTypesCount=14, ziarno 4242, tryb war, battleAlwaysManual=true (maksimum zgodne z dispatchem; battleAlwaysManual=false zmierzone NIE).

TESTY (surowe wyniki z przebiegów, build vite z dc4149b70 do scratchpad, Chromium /usr/bin/google-chrome, headless):
A. q1-war-4242-save (tylko przycisk okna, tura 3): clickedSaveBtn=true, toast=[] (brak "Zapisano"), roundTrip.saved=false. Przy oknie tura 4 (pierwsza próba): AWAIT preBattleOpen=true.
B. q1-v-4242-manual (kanały, tura 3 okno): ctrlS = ["Zapis niedostępny w trakcie ataku — zapisz po rozstrzygnięciu bitwy"] (x2 wpisy); menuOpened=true; menuSave = ta sama notka; roundTrip.saved=false.
   Po zakończeniu bitwy (tura 4, "post-battle"): menuOpened=true, ctrlS=[] i menuSave=[] (komunikat sukcesu NIE wychwycony przez harness — NIE_ZMIERZONO toast), roundTrip.saved=true.
C. q1-v-4242-winonly (NOPOST, tylko kanały w oknie): okno tura 3: ctrlS i menuSave = notka blokady, rt.saved=false. Okno tura 4: ctrlS i menuSave = notka blokady, ALE rt.saved=true (patrz ESCPROBE).
D. ESCPROBE (sonda klawisza Escape w oknie przedbitewnym, bez zapisu): tura 3: a0(awaiting)=true, pb0=true, po Escape a1=true, pb1=true (Escape bez efektu). Tura 5: a0=true, pb0=true, po Escape a1=false, pb1=false. Tura 6: jak tura 5 (a1=false, pb1=false). Czyli jedno naciśnięcie Escape w części okien ZAMYKA okno przedbitewne i zeruje awaiting.
E. Porównanie stanu po pierwszej turze z bitwą (fingerprint jednostek/miast/skarbu, tura 4), kontrola ctrl2 (bez kanałów i bez zapisu) vs warianty:
   - kontrola ctrl2: 65 jednostek;
   - q1-war-4242-save (tylko przycisk): 67;
   - q1-v-4242-winonly (kanały w oknie + roundTrip w oknie, bez post-battle): 67;
   - q1-v-4242-inter (NORT+NOPOST, sama interakcja z klawiszami/menu): 66;
   - q1-v-4242-manual (kanały + roundTrip po bitwie): 67.
   Rozjazd występuje już przy samej interakcji, bez skutecznego zapisu i bez wczytania.

WERDYKT PER PUNKT (oczekiwane vs zmierzone):
| ziarno | tryb | scenariusz | kanał | oczekiwane | zmierzone |
|---|---|---|---|---|---|
| 4242 | battleAlwaysManual=true | okno, tura 3 | Ctrl+S | odrzucony | odrzucony, notka OK |
| 4242 | manual | okno, tura 3 | Menu→Zapisz grę | odrzucony | odrzucony, notka OK |
| 4242 | manual | okno, tura 3 | przycisk Zapisz w oknie | odrzucony | odrzucony (saved=false, brak toastu) |
| 4242 | manual | okno, tura 4 | Ctrl+S / Menu | odrzucony | notka OK; po dwóch Escape rt.saved=true (sprzeczne, patrz D) |
| 4242 | manual | poza oknem (po bitwie, tura 4) | Menu/Ctrl+S | działa | roundTrip działa (saved=true); toast Ctrl+S/Menu NIE_ZMIERZONO |
| 4242 | manual | tura bez okna | ręczny / autozapis EOT | działa | NIE_ZMIERZONO |
| 777 | manual | wszystkie | wszystkie | — | NIE_ZMIERZONO (nie uruchomiono) |
| 4242 | domyślny (battleAlwaysManual=false) | — | wszystkie | zapis w każdej turze | NIE_ZMIERZONO (nie uruchomiono) |
| (iii) | po wczytaniu zapisu z bitwy, 6 tur | — | — | zgodne z kontrolą | NIE_ZMIERZONO w czystej formie: rozjazd od tury 4 (65 vs 66–67 jednostek) pojawia się już bez zapisu |

HIPOTEZA DO SPRAWDZENIA (nie rozstrzygnięta): pojedyncze Escape zamyka okno przedbitewne i zeruje awaiting (punkt D). Pomiary z Escape w kanałach mogą więc zmieniać wynik bitwy. Harness używał Escape do zamknięcia menu, więc rozjazd (E) i rozbieżność rt.saved w turze 4 (C) mogą być artefaktem harnessu, a nie błędem zapisu. Czy Escape w oknie ataku powinien zamykać okno (i rozstrzygać bitwę) to pytanie o zachowanie gry; NIE rozstrzygam go tutaj.

BLOKADY: (1) brak czystej kontroli (iii) bez klawisza Escape; (2) brak pomiarów 777 i trybu domyślnego w tej rundzie (czas i limit sesji); (3) komunikat sukcesu Ctrl+S poza oknem nie wychwycony; (4) dispatch wskazuje nieistniejący harness autosave-retry-ai-window-live.cjs.
RUNDY: 1/5 (Operator, Haiku)
NASTĘPNY KROK: runda 2 Operatora: (a) zamykanie menu kliknięciem zamiast Escape (lub Escape tylko po zmierzeniu awaiting); (b) kontrola ctrl z identycznymi kliknięciami bez zapisu; (c) ziarno 777; (d) tryb domyślny battleAlwaysManual=false (BATTLE_MANUAL=false), czy aiTurnAwaitingBattle bywa ustawione bez okna; (e) toast sukcesu poza oknem (szukać "Zapisano · tura" po zapisie). Osobno decyzja orkiestratora: czy Escape w oknie przedbitewnym ma rozstrzygać bitwę (pytanie o grę, ABC).
UWAGI-DLA-ORKIESTRATORA: (a) Escape zamyka okno przedbitewne (punkt D) — możliwy temat gry, do decyzji właściciela; (b) relayed request o Q51/Q52 i temacie BATTLEFLAG nie wykonywano; (c) zapis raportu i harnessu w tej rundzie nie zmienia gry.
DEPLOY-PUSH: NIE WYKONANO
