# Obrona Operatora (runda 3/5) — R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1

STATUS: BLOCK
DOMAIN: GAME (pomiar na żywo; zero zmian w gra/)
TEMAT: R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1
GOAL: zmierzyć na żywo Z1 (×0 przy Soli/Koniu/Żelazie z AKTYWNYM dostępem), Z2 (nazwy terenów), Z3 (zasłona hot-seat po wczytaniu z menu), Z4 (trwałość otwartej oferty z ruda_zelaza).
ZMIANY/COMMIT: baza 886a4736a (origin/main). Allowlista: runs/R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1/** — dodano pomiary/live-z1b.cjs, pomiary/z1b-result.json, pomiary/z1b-0-koszyk.png, pomiary/z1b-3-koszyk.png, pomiary/z1b-console.log i ten raport. Zero zmian w gra/.

## Odpowiedzi na zarzuty Evaluatora (r2)

1. Z1 kontrola pozytywna nie wykonana — PRZYJMUJĘ, częściowo wykonana w tej rundzie. Zbudowany bundle (vite build do /home/user/vb-zero-out, poza repo, po pomiarze usunięty) i uruchomiony live Chromium. Kontrola pozytywna NIE osiągnięta (patrz tabela Z1b). Hak `__ledgerTestDebug.scenarioSeed(0)` stawia Warzelnię soli na heksie 48,29 w odległości 2 od miasta city0, ale ten heks nie jest złożem soli. Etykiety Sól/Koń/Żelazo w „Dobrach handlowych” wynikają z aktywnego dostępu do złoża (gra/src/game/resource-access.ts: warunek na `hex.zloze`, widoczność złoża i epokę), więc bez złoża „Sól ×0" nie powstaje. To hipoteza z kodu, nie zmierzona przyczyna; zmierzony fakt to brak „Sól ×0" przy zapasie 0.
2. Z3 nie zmierzona — PRZYJMUJĘ. Nie wykonano w tej rundzie (kolejność Z1→Z3→Z4→Z2 nie przeszła poza Z1).
3. Z4 nie zmierzona — PRZYJMUJĘ. Nie wykonano.
4. Z2 nie zmierzona — PRZYJMUJĘ. Nie wykonano; dispatch dopuszczał render kodem UI z oznaczeniem „bez żywej mapy”, nie podjęto tej próby.
5. Kolejność i commit po kroku — PRZYJMUJĘ. Commit tej rundy zawiera pomiar Z1b (skrypt, JSON, 2 PNG, log konsoli) i raport; Z3/Z4/Z2 pozostają otwarte.
6. Opcja (ii) (fixture zapisu z warzelnią soli) nie przetestowana — PRZYJMUJĘ. Nie podjęto; wariant opisany w propozycji r4.
7. Tabela bez zmierzonych wartości — PRZYJMUJĘ. Tabela poniżej zawiera wartości z `pomiary/z1b-result.json`.

## Pomiar Z1b (live, Chromium, bundle z 886a4736a, ?playtest=mapa&civTest=1)

Skrypt: `pomiary/live-z1b.cjs` (kopia live-z1.cjs + krok `__ledgerTestDebug.scenarioSeed(0)`). Partner handlowy w oknie: owner 1 („Grecy”); gracz: owner 0. Wynik: `pomiary/z1b-result.json`; zero błędów konsoli (`consoleErrors: []`).

| # | Oczekiwane | Zmierzone (z JSON) | PNG | Werdykt |
|---|---|---|---|---|
| Z1a (zapas 0, aktywny dostęp Soli) | „Sól ×0" w „CO DODAJESZ — Surowiec" | Chipy surowców przy zapasie 0: Glina3k, Drewno3k, Kamień500, Złoto60, Ruda mied…80. BRAK Sól/Koń/Żelazo. Aktywny dostęp NIE uzyskany (seed na heksie bez złoża). | z1b-0-koszyk.png | NIE ZMIERZONO (kontrola pozytywna nieosiągnięta) |
| Z1b (zapas 3) | „Sól ×3", „Koń ×3", „Żelazo ×3" | Chipy: Sól3, Koń3, Żelazo3 (pozycje z pętli zapasu > 0, nie z aktywności). Trafienia „×3" w treści okna: 5. | z1b-3-koszyk.png | ZGODNE, ale NIE dowodzi aktywnego dostępu |
| Z1c (brak duplikatu) | 1 wpis na zasób | Sól3, Koń3, Żelazo3 — po jednym chipie każdy | — | ZGODNE (w tym przebiegu) |
| Z2 | „Płytkie morze" / „Polarny" w tooltipie | nie mierzono | — | NIE ZMIERZONO |
| Z3 | zasłona po wczytaniu z menu, zmiana fotela | nie mierzono | — | NIE ZMIERZONO |
| Z4 | otwarta oferta ruda_zelaza przez zapis→wczytanie | nie mierzono | — | NIE ZMIERZONO |

Uwaga: przy zapasie 0 wystąpienie „×0" w treści okna (1 trafienie) nie jest przypisane do Soli/Konia/Żelaza; nie traktować jako dowodu Z1a.

## BLOKADY

- Z1a (kontrola pozytywna): brak heksu złoża soli w zasięgu miasta gracza; hak `scenarioSeed` nie wybiera heksu złoża. Potrzebne jedno z: (a) hak testowy (tylko ?civTest=1) wybierający heks z `zloze==='sol'` w zasięgu miasta — zmiana w gra/, wymaga zgody zakresu; (b) fixture zapisu z warzelnią soli na złożu (opcja ii) — w runs/ jako JSON, bez zmiany gra/; wymaga sprawdzenia formatu zapisu.
- Z2, Z3, Z4: NIE ZMIERZONO. Każdy wymaga osobnego przebiegu (Z3: zapis hot-seat z menu jako fixture; Z4: stan koszyka z ruda_zelaza przed zapisem; Z2: pozycja jednostki na heksie płytkiego morza/polarnym w ?playtest=mapa).

## Propozycja dla orkiestratora (r4)

- Temat A (Z1a): wybrać wariant (a) lub (b) z BLOKADY. Wariant (b) nie wymaga zmiany gra/ i jest zalecany.
- Temat B (Z3 + Z4): po Z1a, osobne skrypty na bazie HOTSEAT-VEIL (live-l1 / L2 / L3 z LIVERENDER-r2).
- Temat C (Z2): tooltip nazw terenów na heksie płytkiego morza.
- Poziom ustawień: maksimum (zasada 2026-11-26). Dla Z3: najwyższy poziom trudności AI i 2+ fotele.

RUNDY: 3/5 (Operator, Haiku 5.5). Zużyte: r1 (FAIL FC), r2 (BLOCK), r3 (ta runda, BLOCK z pomiarem Z1b).
NASTĘPNY KROK: decyzja orkiestratora o wariancie dla Z1a (a/b); po niej Z3/Z4 i Z2 w osobnych tematach.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: brak zadań poza zakresem; nie zakładano tematów ani sesji. Kandydat błędu gry NIE zgłoszony: brak kontroli pozytywnej, więc nie ma wniosku o błędzie (filtr maxQty>0 w ofertach nie był oceniany).
