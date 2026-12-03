STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-SAVE-BLOCK-AI-WINDOW-LIVE-VERIFY-Q1
GOAL: zmierzyć na żywo (i) Ctrl+S, Menu→Zapisz i przycisk Zapisz w oknie ataku AI, (ii) zapis poza oknem i tryb domyślny, (iii) zgodność 6+ tur po wczytaniu zapisu z bitwy względem kontroli; rozstrzygnąć, czy FALA 955 jest poprawna. Zakres: bez zmian w grze.
ZMIANY-COMMIT: baza kandydat 8ccc86cb4 (origin/main dc4149b70). Zmiana wyłącznie w harnessie: gra/tools/save-block-live-verify-q1.cjs (usunięty Escape, pomiar po bitwie zamyka podsumowanie przyciskiem KONTYNUUJ, round-trip poza oknem, przycisk Zapisz w oknie, buildingCostPace=wysoki). gra/src i gra/data NIE zmienione. Wyniki (JSON, bez logów): runs/R-WEB-SAVE-BLOCK-AI-WINDOW-LIVE-VERIFY-Q1/wyniki/. SHA: patrz sekcja DEPLOY/SHA na końcu (czubek commita obrony).
TESTY (surowe liczby z przebiegów, build vite z dc4149b70 do /tmp/q1-live/dist, Chromium /usr/bin/google-chrome, headless; wszystkie przebiegi: war, ziarno, Trudny, koszty budynków Wysoki = buildingCostPace 'wysoki' (max, mapowanie x4), koszty jednostek Wysoki, wzrost Wysoki, civTypesCount=14, rzeki Dużo; „maksimum” = wartości najwyższe z newGameFlow.ts; „rzeki Dużo” = najwyższy wariant).

ODPOWIEDZI NA ZARZUTY EVALUATORA (d987340b3):
1. PRZYJMUJĘ. Tabela poniżej, pomiary dla 3 wariantów (ziarno 4242 manual, ziarno 777 manual, ziarno 4242 domyślny). Brak pomiarów: ziarno 777 domyślny, tura bez okna, autozapis EOT (NIE_ZMIERZONO).
2. PRZYJMUJĘ (wycofuję swoje twierdzenie). Dowód: `git ls-tree -r --name-only b1c46eb82 -- gra/tools` zawiera gra/tools/autosave-retry-ai-window-live.cjs. Nie użyłem tego harnessu: zbudowałem zmieniony savestate-live-r3.cjs, a nie uruchomiłem autosave-retry-ai-window-live.cjs. To jest NIE_ZMIERZONO w sensie uruchomienia dispatchowego harnessu.
3. PRZYJMUJĘ. Escape usunięty z całego harnessu: z endTurnOnce (zamykanie blokad) i z measureChannels (zamykanie menu). Zamykanie menu = ponowny klik w przycisk MENU. Sonda ESCPROBE usunięta. Dowód: `grep -n Escape gra/tools/save-block-live-verify-q1.cjs` zwraca tylko komentarz.
4. PRZYJMUJĘ i rozstrzygam. Sprzeczność „notka blokady + roundTrip.saved=true w oknie tury 4” wynikała z round-tripu w oknie, nie z zapisu. Dowód: pomiar z round-tripem w oknie (pierwszy przebieg, bez Escape) kończył okno: snapAfter.turn 3→4, awaiting=false. Ten sam przebieg z usuniętym round-tripem w oknie (s4242-ctrl, s4242-ctrl2 — identyczne) zostawia okno: snapAfter.awaiting=true. Round-trip (zapis+wczytanie) przy otwartym oknie wczytuje stan, więc kasuje okno. Sam zapis był odrzucony (notka). To jest zachowanie zgodne z komentarzem w main.ts („wczytanie wznowienia tury AI gubi bitwę”), nie błąd zapisu. Odrzucenie round-tripu w oknie w harnessie jest więc poprawne.
5. PRZYJMUJĘ. buildingCostPace zmienione z 'niski' na 'wysoki' (MAX_PARAMS, linia 42). Parametry przebiegu w JSON: params.buildingCostPace = "wysoki". Mapowanie newGameFlow.ts:1959 (wysoki = 2 = x4, najwyższy).
6. PRZYJMUJĘ. Kontrola z identycznymi interakcjami: tryb NORT=1 (bez round-tripów) vs zapis (round-trip po bitwie, tura 4). Porównanie tur 4–11 (jednostki, miasta, skarb wszystkich właścicieli): 4242 manual = identyczne (8/8 punktów), 777 manual = identyczne (8/8), 4242 domyślny = identyczne (8/8). Dodatkowo kontrola powtórzona (s4242-ctrl vs s4242-ctrl2): identyczna, więc przebieg jest deterministyczny. Rozjazd 65 vs 66–67 z poprzedniej rundy był artefaktem klawisza Escape i round-tripu w oknie.
7. PRZYJMUJĘ częściowo. Komunikat sukcesu poza oknem jest teraz wychwytywany: „Szybki zapis (tura N)”: bezpośrednio po Ctrl+S wychwycony w 2 z 7 przebiegów po bitwie (s4242-ctrl, s777-save); w pozostałych 5 toast widać dopiero w kroku Menu (1,2 s później). Menu→Zapisz: komunikat „Gra zapisana” nie został wychwycony w żadnym przebiegu, a toast „Szybki zapis” w kroku Menu to prawdopodobnie toast z Ctrl+S. Kanał Menu poza oknem: NIE_ZMIERZONO czysto. Round-trip poza oknem (saved=true) mierzony we wszystkich trzech wariantach.

TABELA (ziarno × tryb × scenariusz × kanał): oczekiwane vs zmierzone
| ziarno | tryb | scenariusz | kanał | oczekiwane | zmierzone | źródło |
|---|---|---|---|---|---|---|
| 4242 | manual (bAM=true) | okno ataku AI, tura 3 | Ctrl+S | odrzucony | ODRZUCONY, notka „Zapis niedostępny w trakcie ataku — zapisz po rozstrzygnięciu bitwy” (2 wpisy) | s4242-ctrl.json window-turn3 |
| 4242 | manual | okno, tura 3 | Menu→Zapisz grę | odrzucony | ODRZUCONY, menu otwarte, notka ataku (2 wpisy) | s4242-ctrl.json |
| 4242 | manual | okno, tura 3 | przycisk Zapisz w oknie | odrzucony | ODRZUCONY, klik pb-btn, notka ataku, brak toastu sukcesu | s4242-ctrl.json (pbSave=true) |
| 4242 | manual | okno, tura 3 | round-trip | odrzucony (saved=false) | NIE_ZMIERZONO czysto: round-trip w oknie wczytuje stan i kasuje okno (pkt 4); w harnessie pominięty | — |
| 4242 | manual | okno, tura 4 (2. atak) | Ctrl+S / Menu / przycisk | odrzucony | ODRZUCONY, notka ataku + klik przycisku bez toastu (przebieg m4242-control.json, starszy harness z round-tripem w oknie) | m4242-control.json window-turn4 |
| 4242 | manual | po bitwie, tura 4, bez okna | Ctrl+S | działa | DZIAŁA, „Szybki zapis (tura 4)” | s4242-ctrl.json post |
| 4242 | manual | po bitwie, tura 4 | Menu→Zapisz | działa | NIE_ZMIERZONO czysto (toast z Ctrl+S jeszcze widoczny) | s4242-ctrl.json post |
| 4242 | manual | po bitwie, tura 4 | round-trip (save+load) | saved=true, tura zgodna | DZIAŁA, saved=true, wczytanie OK; tury 4–11 zgodne z kontrolą (pkt 6) | s4242-save.json post |
| 4242 | manual | tura bez okna / autozapis EOT | ręczny, autozapis | działa | NIE_ZMIERZONO (nie zbadano tury bez okna; autozapis EOT nie mierzony) | — |
| 777 | manual | okno, tura 3 | Ctrl+S, Menu, przycisk | odrzucony | ODRZUCONY, notka ataku, klik przycisku bez toastu | s777-ctrl.json window-turn3 |
| 777 | manual | po bitwie, tura 4 | Ctrl+S | działa | DZIAŁA w s777-save (toast „Szybki zapis (tura 4)” w kroku Ctrl+S); w s777-ctrl toast nie wychwycony w kroku Ctrl+S, pojawił się w kroku Menu | s777-save.json, s777-ctrl.json |
| 777 | manual | po bitwie | round-trip | saved=true | DZIAŁA, saved=true; tury 4–11 zgodne z kontrolą (8/8) | s777-save.json |
| 777 | manual | tura bez okna / autozapis EOT | — | — | NIE_ZMIERZONO | — |
| 4242 | domyślny (bAM=false) | tura 3: flaga awaiting bez okna przedbitewnego | Ctrl+S, Menu, przycisk | zapis niedostępny w trakcie bitwy (scena) | Flaga awaiting=true przy preBattleOpen=false (okna nie było). Ctrl+S/Menu: notka „Zapis niedostępny w trakcie bitwy” (scena bitwy, nie notka ataku). Przycisku okna nie ma | d4242-ctrl.json window-turn3 |
| 4242 | domyślny | po bitwie, tura 4 | Ctrl+S | działa | DZIAŁA: w d4242-ctrl toast nie pojawił się w kroku Ctrl+S, a „Szybki zapis (tura 4)” pojawił się w kroku Menu (patrz pkt 7 i uwagi) | d4242-ctrl.json post |
| 4242 | domyślny | po bitwie | round-trip | saved=true, zgodność tur 4–11 | DZIAŁA, saved=true; tury 4–11 zgodne z kontrolą (8/8) | d4242-save.json |
| 777 | domyślny | wszystkie | wszystkie | — | NIE_ZMIERZONO (nie uruchomiono) | — |

Maksimum dla ziarna 4242/777 i trybu domyślnego: Trudny, koszty budynków Wysoki (wysoki), jednostek Wysoki, wzrost Wysoki, civTypesCount 14, rzeki Dużo, mapa Wysoka. Poziom „maksymalny” trudności przyjęto jak w dispatchu (Trudny); nie zweryfikowano, czy istnieje wyższy poziom trudności (w newGameFlow.ts najwyższa wartość to „hard”).

(iii) ZGODNOŚĆ PO WCZYTANIU (zapis po bitwie w turze 4, wczytanie, tury 4–11 vs kontrola bez zapisu/wczytania): 3 z 3 wariantów zgodne (jednostki, miasta, skarb każdego właściciela), 8/8 punktów w każdym. Kontrola deterministyczna (dwa identyczne przebiegi zgodne).

WERDYKT (per punkt):
- (i) okno ataku: Ctrl+S i przycisk Zapisz w oknie ODRZUCONE z notką (zmierzone). Menu→Zapisz w oknie: ODRZUCONE z notką (zmierzone).
- (ii) poza oknem: zapis po bitwie DZIAŁA (Ctrl+S, round-trip saved=true). Tura bez okna i autozapis EOT: NIE_ZMIERZONO.
- tryb domyślny: flaga awaiting ustawiana bez okna przedbitewnego (zmierzone, ziarno 4242); zapis w tej turze blokowany przez scenę bitwy (zmierzone). Ziarno 777 domyślny: NIE_ZMIERZONO.
- (iii) zgodność po wczytaniu: ZGODNE (zmierzone 3 warianty, 8/8 tur).
- Rozstrzygnięcie FALI 955: w zmierzonych punktach blokada działa zgodnie z zamiarem (ataku w oknie: odrzucone; po bitwie: działa; wczytanie po bitwie zgodne z kontrolą). Brak dowodu błędu w zmierzonych punktach. Nie rozstrzygnięte: tura bez okna, autozapis EOT, ziarno 777 domyślny, Menu→Zapisz po bitwie (toast) — dlatego STATUS BLOCK, nie PASS.

BLOKADY:
1. NIE_ZMIERZONO: tura bez okna (ręczny zapis i autozapis EOT); ziarno 777 w trybie domyślnym; round-trip w oknie (czysto); Menu→Zapisz po bitwie (toast nieodróżnialny od Ctrl+S).
2. Toast Ctrl+S po bitwie wychwycony w kroku Ctrl+S tylko w 2 z 7 przebiegów (w pozostałych pojawia się w kroku Menu): pomiar toastu wymaga odczytu zdarzenia z konsoli albo dłuższego okna czasowego.
3. Harness autosave-retry-ai-window-live.cjs (istnieje w b1c46eb82) nie został uruchomiony.

UWAGI-DLA-ORKIESTRATORA:
(a) Round-trip (saveRoundTrip) w otwartym oknie ataku AI wczytuje stan i wznawia turę AI: okno się zamyka, tura przechodzi. Zgodne z komentarzem w main.ts (wznowienie gubi bitwę), ale warto to mieć w pamięci przy każdym pomiarze.
(b) Podsumowanie bitwy zamykane przyciskiem „KONTYNUUJ” (wielkie litery w CSS). Harness klika go jako prawdziwy klik.
(c) Zapis z klawiatury (Ctrl+S) i z menu daje ten sam toast „Szybki zapis”, więc toasty kanałów nie są rozróżnialne po treści.
(d) Escape w oknie przedbitewnym (punkt D poprzedniej rundy) zamykał okno i zerował awaiting. Harness nie używa już Escape, więc to zachowanie nie zostało ponownie zbadane. Jeśli ma rozstrzygać bitwę, to pytanie o grę (ABC).
(e) Dispatch: wykonanie kanałów w oknie wymagało jednego odczytu z pb-btn; nie mierzono, czy przycisk Zapisz w oknie jest widoczny w trybie domyślnym (w trybie domyślnym okna nie było, awaiting bez okna).

RUNDY: 2/5 (Operator, obrona Haiku; runda 1 = BLOCK, ocena Evaluatora FAIL)
NASTĘPNY KROK: runda 3 — (1) pomiar tury bez okna (ręczny zapis + autozapis EOT) w ziarnie 4242 manual; (2) ziarno 777 domyślny; (3) toast Menu→Zapisz po bitwie z odstępem czasowym przed Menu. Po tym werdykt OK/błąd dla FALI 955.
DEPLOY/PUSH: NIE WYKONANO
