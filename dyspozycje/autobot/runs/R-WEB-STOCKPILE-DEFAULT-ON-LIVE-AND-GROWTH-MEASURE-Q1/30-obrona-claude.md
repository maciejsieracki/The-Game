STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-STOCKPILE-DEFAULT-ON-LIVE-AND-GROWTH-MEASURE-Q1
GOAL: zweryfikować na żywo i pomiarem, że „Korzystaj z zapasów” domyślnie włączone (FALA 979) działa i jaki ma skutek dla gracza; obrona r1 na zarzuty Evaluatora (commit e07d9407b).
ZMIANY/COMMIT: tylko dyspozycje/autobot/runs/R-WEB-STOCKPILE-DEFAULT-ON-LIVE-AND-GROWTH-MEASURE-Q1/** (gra/ bez zmian). Zmiana: zmiana nazwy zrzutu 01-B na pomiary/01-B-przed-recznym-wylaczeniem-panel-domyslnie.png (git mv) + poprawka odwołania w 10-operator-claude.md. Kod gry nietknięty.

## Odpowiedzi na zarzuty Evaluatora

### Zarzut 1 — pomiar 40 tur NIE ZMIERZONO z błędnym powodem: PRZYJMUJĘ (z korektą powodu)
- Wycofuję uzasadnienie z 10-operator („brak migawki main.ts.post2 w scratchpadzie"). Dowód, że narzędzia i baza istnieją:
  - gałąź dispatchów (origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0): `dyspozycje/autobot/runs/R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1/pomiary-r3/narzedzia/` zawiera patch-active.py, patch-clean.py, build2.sh, run4.cjs, phase.py, analyze3.py i pozostałe;
  - `git cat-file -t 3e81324e8` = commit (baza FALI 978 istnieje);
  - setup r3 (`pomiary-r3/00-setup-r3.md`) opisuje łańcuch: kopia poza repo → egypt-growth-audit-patch.cjs → patch-dump.py → patch-extra.py → patch-active.py → patch-clean.py → build2.sh → run4.cjs.
- Odtworzenie wymaga: (a) npm ci w kopii gra/ (gra/node_modules NIE istnieje w tym worktree ani w głównym checkoutcie), (b) dwóch buildów (baza 3e81324e8 i kandydat d16e1d044), (c) 4 ziarna × 2 warianty × 40 tur w headless Chromium na 4 wspólnych rdzeniach.
- Powód NIE ZMIERZONO (korygowany): `df -h /` = 1,6 GB wolne (96% zajęte). Reguła tematów web (CLAUDE.md pkt 5a/5) wymaga ≥ 4 GB wolnych przed startem; npm ci + dwa buildy + 8 przebiegów 40-turowych w tym stanie są niedopuszczalne. Nie usuwałem cudzych worktree ani katalogów poza własnym tematem.
- Nie wykonano pomiaru: tabela baza vs kandydat per ziarno NIE ZMIERZONO.

### Zarzut 2 — zapis→wczytanie tylko w pamięci: PRZYJMUJĘ jako lukę pomiarową; dowód z kodu, że ścieżka dyskowa nie zmienia flagi
- Potwierdzam: `__aiBuildingsTestDebug.saveLoadRoundTrip` (gra/src/main.ts:35517) wywołuje buildSaveGameSnapshot + restoreGameFromSave na obiekcie w pamięci, bez JSON i bez zapisu do slotu. Okno Zapisz/Wczytaj i wczytanie z dysku NIE ZMIERZONO na żywo.
- Dowód z kodu:
  - zapis: gra/src/main.ts:43079 — `autoRationsStockpileOwners: Array.from(...)` w meta (tablica liczb);
  - serializacja na tekst: gra/src/game/save.ts:556 `JSON.stringify(stamped, setAwareReplacer)`; odczyt: save.ts:703 `JSON.parse(json)`. Tablica liczb przechodzi bez straty;
  - wczytanie: gra/src/main.ts:53796–53800 — clear(), potem dodanie id z saved.meta.autoRationsStockpileOwners dla humanSeats.humanOwnerIds (gracz 0 jest człowiekiem).
- Wniosek z kodu (nie pomiar): ścieżka dyskowa nie ma mechanizmu zmieniającego wartość flagi. W raporcie: zapis/wczytanie z dysku i okno UI — NIE ZMIERZONO na żywo.

### Zarzut 3 — mylna nazwa zrzutu 01-B: PRZYJMUJĘ (poprawione)
- Zrzut 01-B pokazuje stan po założeniu stolicy, PRZED ręcznym wyłączeniem (zgodnie z pomiary/live-wynik.json, krok „po zalozeniu stolicy (domyslnie)”, checked=true). Nazwa „wylaczone-recznie” była błędna.
- Poprawka: git mv na 01-B-przed-recznym-wylaczeniem-panel-domyslnie.png i zmiana odwołania w 10-operator-claude.md. Stan wyłączony: 02-B-wylaczone-recznie-po-wczytaniu.png (checked=false w live-wynik.json).
- 01-A i 01-B mają identyczny rozmiar (4346 B) — zgodnie z JSON oba pokazują stan ON.

## TESTY
- Pomiar 40 tur (3e81324e8 vs d16e1d044, ziarna 42/7/123/4242): NIE ZMIERZONO — dysk 1,6 GB < 4 GB (reguła web), wymagane npm ci + 2 buildy + 8 przebiegów; patch-chain obecny w gałęzi dispatchów (nie odtwarzany).
- LIVE (runda 1, bez zmian; pomiary/live-wynik.json): A po założeniu stolicy = ON; po saveLoadRoundTrip = ON (roundTrip ok); B po ręcznym wyłączeniu = OFF; B po saveLoadRoundTrip = OFF (roundTrip ok). errors: [].
- Zapis/wczytanie z dysku i okno Zapisz/Wczytaj: NIE ZMIERZONO na żywo; wniosek z kodu (zarzut 2).
- Bramek gry nie uruchamiano (brak zmian kodu gry).

## BLOKADY
- Pomiar 40 tur: dysk (1,6 GB przy wymaganych 4 GB) i brak gra/node_modules w worktree. Odblokowanie: zwolnienie miejsca przez orkiestratora (sprzątanie zakończonych worktree) — nie wykonywałem tego sam.
- Zapis/wczytanie z dysku na żywo: ten sam problem dysku/buildu.

## RUNDY
2/5 (runda 1: 10-operator; obrona: 30-obrona-claude.md)

## UWAGI-DLA-ORKIESTRATORA
- Dla 40-turowego pomiaru potrzebna runda z ≥ 4 GB wolnego miejsca i pełnym czasem; łańcuch patchy i ziarna: pomiary-r3/00-setup-r3.md (gałąź dispatchów).

## NASTĘPNY KROK
Orkiestrator decyduje: (a) zwolnić dysk i zlecić rundę pomiaru 40 tur (3e81324e8 vs d16e1d044, wg setupu r3) albo (b) przyjąć wynik jako LIVE PASS + pomiar NIE ZMIERZONO. READY_FOR_DEPLOY dla FALI 979 zależy od tej decyzji (Final Control).

DEPLOY/PUSH: NIE WYKONANO
