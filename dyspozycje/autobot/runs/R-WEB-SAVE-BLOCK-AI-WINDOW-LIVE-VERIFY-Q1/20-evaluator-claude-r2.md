STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE-BLOCK-AI-WINDOW-LIVE-VERIFY-Q1
GOAL: niezalezna ocena kandydata cc5021b93 (runda 2 Operatora; baza 30a703a29) - zapis poza oknem, tryb domyslny, ziarno 777, blokada bez widocznego powodu.
ZMIANY-COMMIT: kandydat cc5021b93 vs baza 30a703a29 (potomek: tak). git diff --name-only: 10-operator-claude.md, wyniki/q2-S4242-{default,manual}.json, wyniki/q2-S777-default.json, gra/tools/save-block-live-verify-q2.cjs. Allowlista zachowana (gra/tools/save-block-live-verify-*.cjs i runs/**); gra/src, gra/data NIE zmienione; zero osłabionych testów (brak zmienionych testów).
TESTY (własne, surowe):
- npm ci --ignore-scripts OK; vite build do /tmp/evalq2/dist 20,7 s OK; tsc --noEmit exit 0.
- Bramki logic/tech-tree/research/combat itd.: pominięte - gra/src niezmieniona (zgodnie z dispatchem tylko przy zmianie kodu).
- Mutacja: nie dotyczy (brak zmiany kodu gry i brak nowego testu dowodowego; harness pomiarowy). Czułość pomiaru stanu slotu potwierdzona wewnątrz przebiegów: w oknie saved=false (diff pusty), poza oknem saved=true (diff niepusty).
- Własny przebieg 1: ziarno 777, domyślny, WAR=1 WAR_REPLACE=1 PERHEX=6 PGARRISON=1, 6 tur: bitwa tylko w t3 (okno: Ctrl+S i Menu odrzucone), granice t4-t9: Ctrl+S i Menu zapis 6/6, autozapis EOT po jednym na turę (autosave-3..8), bare=0 probes=0.
- Własny przebieg 2: ziarno 4242, RĘCZNY, WAR=1, 5 tur: PRAWDZIWE okno ataku (pb=true, aw=true) w t3: Ctrl+S, Menu->Zapisz i przycisk Zapisz w oknie - wszystkie odrzucone, diff slotów pusty, notka "Zapis niedostępny w trakcie ataku..."; granice t4-t8 zapis 5/5 (Ctrl+S i Menu), autozapis EOT po jednym na turę.
- Surowe JSON operatora (3 pliki) zgodne z tabelą w raporcie 10: boundary saved=true we wszystkich granicach bez bitwy/po KONTYNUUJ, bareSamples=0 w każdej turze, errors=[].
WERDYKT CZĄSTKOWY: brak błędu FALI 955 na zmierzonych punktach; potwierdzone niezależnie.
BLOKADY: brak (infrastruktura OK).
RUNDY: ocena rundy 2/5.
NASTĘPNY KROK: Final Control rozstrzyga, czy luka nr 1 poniżej wystarcza do kolejnej rundy.
DEPLOY-PUSH: NIE WYKONANO

ZARZUTY:
1. (luka dispatchu pkt 3) Brak >=6 kolejnych tur z bitwami w trybie domyślnym: w obu ziarnach bitwa tylko w t3 (tury 4-11 bez ataku AI; w moim przebiegu tak samo). Operator sam zgłosił NIE ZMIERZONO. Dowód: wyniki/q2-S*-default.json, records.turn seenAwait=false od t4. Skutek: "blokada bez widocznego powodu" potwierdzona tylko na 2 turach z bitwą (+24 tury bez), nie na 6 kolejnych.
2. Raport 10 nie zawiera pomiaru prawdziwego okna ataku (pb=true) w tej rundzie: w zapisanych JSON "window" w trybie domyślnym to tylko otwarte podsumowanie (pb=false, aw=true->false), a przebieg ręczny 4242 nie miał wojny (0 okien). Moje przebiegi (WAR=1 w trybie ręcznym) to zmierzyły i OK, ale nie ma tego w committed wynikach.
3. Menu->Zapisz w oknie/podsumowaniu (domyślny): dialogInput="brak-dialogu", hints=[] - odrzucenie wnioskowane ze stanu slotu, bez potwierdzonego komunikatu; przy czasie czekania 6 s nie da się odróżnić blokady od powolnego otwarcia dialogu (czas otwarcia rośnie z liczbą slotów). Stan slotu bez zmian - werdykt nie zagrożony.
4. (iii) zgodność 6 tur po wczytaniu zapisu po bitwie nie re-mierzona w rundzie 2 (wynik rundy 1 pozostaje, na innym harnessie).
5. Drobna nieścisłość: raport podaje czas flagi aw ok. 1,6 s; transitions w JSON dają ok. 2,2 s (777) i ok. 1,1 s (4242).
6. Procesowo: dispatch wskazuje nieistniejący gra/tools/autosave-retry-ai-window-live.cjs (operator zgłosił, użył własnego harnessu) - bez wpływu na wynik.
UWAGI-DLA-ORKIESTRATORA: AI po t3 nie atakuje mimo wojny i rosnącej liczby jednostek przy stolicy (zgodne z AICAMP6: jednostki bez rozkazu = garnizon) - pkt 1 prawdopodobnie nieosiągalny tą scenografią; rozważyć przyjęcie NIE ZMIERZONO. W konsoli 777 widoczne "[EndTurn] Clearing stale AI battle resume flags" w t4 (zamierzone czyszczenie).
