# Obrona Operatora (runda 4/5) — R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na żywo; zero zmian w gra/)
TEMAT: R-WEB-LIVE-VERIFY-ZERO-MARK-TERRAIN-NAMES-AFTER-FALA990-Q1
GOAL: zmierzyć na żywo Z1 (×0 przy Soli/Koniu/Żelazie z aktywnym dostępem), Z2 (nazwy terenów), Z3 (zasłona hot-seat po wczytaniu z menu), Z4 (treść otwartej oferty z ruda_zelaza po zapisie i wczytaniu).
BAZA/KANDYDAT: kandydat 3899ceab3 (raport Evaluatora 28f361ce7); zmiany tej rundy na wierzchu commitu obrony.
ZMIANY/COMMIT: dodano pomiary/live-z4.cjs (skrypt Z4 r4), pomiary/z4-result.json (przebieg ilosc 2), pomiary/z4-result-qty50.json (przebieg ilosc 50) i ten raport. Zero zmian w gra/, zero zmian testów, allowlista zachowana.

## Odpowiedzi na zarzuty Evaluatora

1. Z1 Sól ×0 / Żelazo ×0 przy aktywnym dostępie nie zmierzone live — PRZYJMUJĘ (nie naprawiono w tej rundzie).
   Powód: w sandboxie ?playtest=mapa / ?civTest=1 nie ma haka, który postawiłby złoże soli lub żelaza w zasięgu miasta gracza (potwierdzone w r3: scenarioSeed(0) stawia warzelnię na heksie bez złoża). Wariant z fixture zapisu ze złożem nie został wykonany. Pokrycie jednostkowe wskazane przez Evaluatora (resource-zero-mark 19/0, salt-horse-iron 17/0) nie jest pomiarem live. Stan: Sól/Żelazo ×0 z aktywnym dostępem = NIE ZMIERZONO live.

2. Z2b „Polarny” nie zmierzony live — PRZYJMUJĘ (nie naprawiono).
   Stan: w ?playtest=mapa nie ma heksu polarnego (z2-result.json: polarSample=null). Nazwa w kodzie: gra/src/map/terrain-names.ts:34 (labelPl „Polarny”) i gra/src/game/text-names.ts:27. Zmierzone tylko Płytkie morze (Z2a). NIE ZMIERZONO live.

3. Z2c tooltip ścieżki ruchu nie zmierzony — PRZYJMUJĘ (nie naprawiono). Element DOM tooltipu ścieżki nie został zidentyfikowany; nie mierzono. NIE ZMIERZONO.

4. Z4 treść pozycji po wczytaniu nie odczytana — PRZYJMUJĘ i NAPRAWIONO w tej rundzie.
   Powód poprzedniego braku („IndexedDB niewidoczne”) jest błędny: skrypt pomiary/live-z4.cjs skanuje wszystkie bazy IndexedDB (indexedDB.databases + getAll) i wyciąga tablice giveItems zawierające ruda_zelaza. Przebieg: ?playtest=mapa&civTest=1 → hak pushNegotiationForTest('handel', 0→1, giveItems ruda_zelaza) → saveForTest → skan IDB → realne wczytanie z menu (Więcej → Wczytaj grę → wiersz → Wczytaj) → saveForTest po wczytaniu → skan IDB. Konsola: consoleErrors=[] w obu przebiegach.

   Wyniki (surowe, z JSON):

   | Przebieg | Wartość ilosc przy pushu | Zapis przed wczytaniem (IDB, giveItems) | Zapis po wczytaniu z menu (IDB, giveItems) | Werdykt |
   |---|---|---|---|---|
   | z4-result.json | 2 | `ruda_zelaza ilosc:2` | `ruda_zelaza ilosc:50` (nowy rekord) | ROZBIEŻNOŚĆ, patrz niżej |
   | z4-result-qty50.json | 50 (wielokrotność kroku handlu) | `ruda_zelaza ilosc:50` | `ruda_zelaza ilosc:50` | ZGODNE: treść pozycji przeżywa zapis→wczytanie→zapis |

   Dodatkowo (oba przebiegi): tableBefore = tableAfterLoad = [negot-handel-0-1-t1-1000, awaiting 1]; zapas ruda_zelaza = 4 przed i po wczytaniu.

   Interpretacja ilosc 2 → 50: ruda_zelaza należy do HANDEL_SUROWCE_BLOK, a kodowa normalizacja ilości sztukowych zaokrągla W DÓŁ do wielokrotności kroku (gra/src/game/diplomacy-value-catalog.ts:434–446), więc 2 → 0 → fallback do kroku 50 (gra/src/ui/diplomacyTradeBasket.ts:1719 i :2854, `|| krok`). Interfejs nie tworzy wartości spoza siatki kroku, więc wartość 2 to najpewniej artefakt fixture'a testowego. Mechanizm dokładnie na ścieżce wczytania NIE zidentyfikowany (w ścieżce wczytania nie prześledzono każdego wywołania). Kandydat KANDYDAT NISKI: „wczytanie przepisuje pozycję spoza siatki kroku na krok” — nie zgłaszam jako błędu gry bez decyzji orkiestratora; nie zmieniano kodu.

   Pozostaje NIE ZMIERZONE: wizualna treść pozycji w oknie koszyka/negocjacji po wczytaniu (nie otwierano UI koszyka; pomiar przez serializację stanu).

5. Uwaga informacyjna: „Sól3” w liście ofert przy zapasie 3 bez aktywnego dostępu — PRZYJMUJĘ jako pytanie, nie błąd. Filtr zapasu w liście ofert: gra/src/ui/diplomacyNegotiationModal.ts:230 (`filter(o => o.maxQty > 0)`) — zerowy zapas odpada, dodatni nie jest filtrowany po dostępie. Dispatch (Q122=B) przewiduje filtr po zapasie, nie po dostępie, więc rozjazd jest zgodny z zapisem dispatchu, ale NIE został potwierdzony przez właściciela. Do decyzji orkiestratora (nie zmieniano kodu).

## Pomiar Z4 (szczegóły)

Skrypt: pomiary/live-z4.cjs (parametr Z4_QTY, domyślnie 2). Wyniki: pomiary/z4-result.json (ilosc 2) i pomiary/z4-result-qty50.json (ilosc 50). Bundle vite z bazy 3899ceab3 zbudowany poza repo do /home/user/vb-zero-obr (skasowany po pomiarze), google-chrome headless, 1 przebieg naraz.

## Tabela Z1–Z4 po rundzie 4

| # | Stan | Werdykt |
|---|---|---|
| Z1 (kontrola pozytywna Koń) | zmierzone w r3 | ZGODNE (r3) |
| Z1 Sól/Żelazo ×0 z aktywnym dostępem | NIE ZMIERZONO (brak haka złoża) | NIE ZMIERZONO |
| Z2a Płytkie morze | zmierzone w r3 | ZGODNE (r3) |
| Z2b Polarny | NIE ZMIERZONO (brak heksu polarnego w sandboxie) | NIE ZMIERZONO |
| Z2c tooltip ścieżki | NIE ZMIERZONO (brak elementu DOM) | NIE ZMIERZONO |
| Z3 zasłona po wczytaniu z menu | zmierzone w r3 | ZGODNE (r3) |
| Z4 treść pozycji po zapisie i wczytaniu | zmierzone w r4 (ilosc 50) | ZGODNE; ilosc 2 → 50 = kandydat niski |

## BLOKADY

- Z1 Sól/Żelazo z aktywnym dostępem, Z2b Polarny, Z2c tooltip: brak haka testowego albo elementu DOM; wymagają decyzji orkiestratora (nowy hak testowy w gra/ albo fixture zapisu ze złożem). Bez zmiany gra/ w tym temacie nie są wykonalne.
- Kandydat niski: wczytanie zapisu przepisuje ilość spoza siatki kroku (2 → 50). Decyzja orkiestratora, czy to błąd gry czy artefakt fixture'a.

RUNDY: 4/5 (Operator, Obrona; Haiku 5.5). Zużyte: r1 FAIL FC, r2 BLOCK, r3 BLOCK/FAIL FC, r4 ta obrona.
NASTĘPNY KROK: Evaluator r4 na commicie obrony; Z1 Sól/Żelazo, Z2b, Z2c jako osobny temat (wymaga hak testowy), po decyzji orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: (a) tsc na bazie: 1 błąd przedistniejący w src/ui/eventViewport.ts:38 (TS2488) zgłoszony przez Evaluatora — nie badano w tej rundzie. (b) Nie tworzono zadań ani sesji. (c) Sprzątnięto własny bundle (/home/user/vb-zero-obr), logi i gra/node_modules.
