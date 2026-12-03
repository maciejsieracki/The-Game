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
