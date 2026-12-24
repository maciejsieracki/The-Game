# 15 Evaluator r2 — R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224
GOAL: Każda ze 186 linii weba ma ustalony status z dowodem, a brakujące funkcje są opisane tak, żeby właściwy dział mógł je przejąć bez ponownego szukania.
ZMIANY/COMMIT: Oceniany commit 1030ec94a83714eb0e27ca022f988f1be85dc591 (claude-wip/d5-linie-web). Diff względem bazy 9a2e8b73: 5 plików, wszystkie w `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/` (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, 14-operator-r2.md, tabela-186.tsv). Allowlista zachowana. Brak zmian w kodzie, `gra/`, locales, rejestrze. `git diff --check` względem bazy: rc=0. Niniejszy raport zapisany w worktree tematu bez commita.
TESTY: Niezależne sprawdzenie w świeżym worktree `eval-N-LINIE-WEB-186-20261224-r2` (detached 1030ec94a, usunięty po ocenie). Skrypty poza repo.
- Liczby (L1): 186 wierszy, `nr` 1..186 ciągłe, każdy wiersz 8 pól. Statusy wiersze: BRAK 2, NIEUSTALONE 150, PRZENIESIONE 4, ZBĘDNE 30 (suma 186). Duplikaty (kolumna `duplikat_z`): 10, każdy z identyczną treścią, pinem i statusem jak oryginał. Unikalne trójki (plik, linia, pin): 176; statusy unikalne: BRAK 2, NIEUSTALONE 145, PRZENIESIONE 4, ZBĘDNE 25. Zgodne z 14 §2.
- Treść: 186/186 wierszy `tresc` równa `git show <pin>:gra/<plik>`, linia `linia_web`, po strip (pin 9b019a7d8 dla 149 wierszy, 07d2fbd72 dla 37). Zero niezgodności.
- Pokrycie grup (L2): 13 grup (G-A…G-M) z tabeli §4, łącznie 186 numerów, bez braków i zdublowań. Zgodne z tabelą plików per grupa.
- L3, PRZENIESIONE: 37, 51, 68 potwierdzone odczytem `src-tauri/frontend-v2/src/ui/diplomacyTradeBasket.ts` :235-240, :1063-1067, :1971-1975 względem `gra/src/ui/diplomacyTradeBasket.ts` :238-243, :1084-1088, :1984-1988. 176: `src-tauri/frontend-v2/src/ui/civBrandDisplay.ts:33` = `gra/src/ui/civBrandDisplay.ts:33`; `civs.json` identyczny w obu miejscach (git blob 48a78c80, 15 wpisów `cywilizacje`).
- L3, losowa próba: `random.seed(20261224)`, `random.sample(range(1,187),15)` daje ten sam zbiór co 14 §3 {1, 8, 22, 30, 44, 53, 60, 71, 81, 101, 127, 133, 144, 155, 175}. Ponownie sprawdzone: 30 (`rust-port/engine/src/domain/diplomacy_basket.rs:69-70`, NIE_ZMIERZONO dla `miasto`, zgodne), 44 (`defaultZlozeOptions` w `gra/src` tylko definicja, zgodne), 53 (`gra/…diplomacyTradeBasket.ts:1125` `?? 100`, zgodne), 71 (`s.trust.cap` w port :2055, `max_zaufanie_na_ture` w `rust-port/engine/data/diplomacy.json:216`, zgodne), 144 i 155 (grep `hubEntries`/`effective_cost` w rust-port i src-tauri/src: 0, zgodne), 175 (`cityUxFrame.ts:279` bez `map`, zgodne).
- Osiągalność (L2): własny graf importów (statyczne i `import()`) od `src-tauri/frontend-v2/src/main.ts`: 90 modułów. Z 20 plików wymienionych w tabeli osiągalny tylko `ui/icons/brandAssets.ts` (przez `ui/newGameFlow.ts`). Zgodne z 14 §4.
- units.json (wiersz 186): 75 jednostek w obu plikach, 27 różnic pola `Tech` między `gra/data/units.json` @07d2fbd72 a `rust-port/engine/data/units.json`. Zgodne z dowodem.
- L4 (origin): `origin/rust-port-wip/civ3-claude-20261220` po fetch = b241c8c39. Baza 9a2e8b73 jest jego przodkiem, origin jest 32 commity przed bazą (nie 31). Pliki cytowane w tabeli zmienione na origin: tylko `rust-port/engine/src/bridge.rs` (patrz finding 1).
- Nie uruchamiano cargo ani npm. Katalog `.target` nie powstał.
BLOKADY: Brak blokad wykonawczych. Defekty kryteriów i dowodów opisane w findings 1-9.
RUNDY: 2/5
NASTĘPNY KROK: Poprawki 1-9 przez Operatora (lub Obronę r2, ten sam temat i gałąź), potem Evaluator r3 na nowym commicie.
DEPLOY/PUSH: NIE WYKONANO

## Findings

1. [L4, ważne] `14-operator-r2.md:116,120` — L4 jest oznaczone jako „częściowo spełnione”, a L4 w dispatchu jest kryterium binarnym. Liczba „31 commitów przed bazą” jest błędna (origin = 32 commity przed bazą). Sprawdzenie na poziomie ścieżek wykazuje: wśród cytowanych plików zmienił się tylko `rust-port/engine/src/bridge.rs`; żaden cytowany plik `src-tauri/frontend-v2/src/ui/*` nie zmienił się; zakresy `NewGameCatalogDto` (bridge.rs:382-404) i `NewGameCatalogConstantsDto` (bridge.rs:557-577) nie są w żadnym hunku. Oczekiwana poprawka: w §5 podać SHA origin użyty w rundzie, poprawną liczbę commitów (32), listę cytowanych plików z wynikiem zmienione/niezmienione i zamknąć L4 wprost (albo ponownie odczytać wiersze 105, 107, 110, 111, 160, 162, 176, 178, 183, 185 względem origin).

2. [L1 / GOAL, ważne] `tabela-186.tsv:50` (wiersz 49), `:51` (wiersz 50), `:138` (wiersz 137) — dowód zostawia otwarte pytanie, które rozstrzyga jeden odczyt. Wiersz 137: „wartość w katalogu nie sprawdzona”. Tymczasem `NewGameCatalogConstantsDto` (`rust-port/engine/src/bridge.rs:557-563`) ma 5 pól i nie ma `research_queue_max`; `main.ts:158-160` dokleja tylko `fogExploredBrightness`. Zatem `src-tauri/frontend-v2/src/ui/scienceHubHud.ts:98` (`staticCatalog().constants.researchQueueMax`) jest z konstrukcji `undefined`. Wiersze 49/50: `src-tauri/frontend-v2/src/ui/diplomacyTradeBasket.ts:464` (`constants.handelSurowceKeys`) — pola brak w tym samym DTO, producent w Rust nie istnieje (grep: 0 w rust-port i src-tauri/src). Scenariusz: orkiestrator widzi NIEUSTALONE i zleca pracę D2/D3 dla pytania rozstrzyganego jednym odczytem struktury. Oczekiwana poprawka: do dowodu tych trzech wierszy dopisać wynik odczytu struktury (bridge.rs:557-563) i nieosiągalność modułów z main.ts; ustalić status zgodnie z regułami (NIEUSTALONE z konkretną brakującą wartością albo BRAK, z uzasadnieniem).

3. [L2, ważne] `14-operator-r2.md:96` (nagłówek tabeli grup §4) — L2 wymaga w każdej grupie „danych potrzebnych z silnika”. Tabela ma kolumny: grupa, wiersze, statusy, co widzi gracz/czego brak, osiągalność, pliki, dział/rozmiar. Pola „dane z silnika” brak jako osobnej informacji (fragmenty są tylko w niektórych komórkach). Oczekiwana poprawka: dodać kolumnę „Dane z silnika (Rust, plik:linia)” dla G-A…G-M albo osobny punkt przy każdej grupie.

4. [L5, uwaga strukturalna] `14-operator-r2.md:28` (§2 „Liczby (L1, L5)”) — L5 wymaga krótkiego podsumowania dla orkiestratora: liczba w każdym statusie i lista grup BRAK od najważniejszej dla gracza. Dane są rozproszone po §2 i §4; brak osobnego bloku. Oczekiwana poprawka: dodać na początku raportu blok L5: statusy (wiersze i unikalne), jedyna grupa BRAK G-A (wiersze 30, 36, D3), oraz zdanie, że 4 PRZENIESIONE leżą w modułach nieosiągalnych z main.ts.

5. [bramka, weryfikowalność, nit] `14-operator-r2.md:43-46` — polecenie `python3 verify.py` jest w katalogu roboczym poza repo, więc nie da się go powtórzyć z commita. Liczby zweryfikowałem niezależnie (zgodne), ale bramka „sprawdzona poleceniem podanym w raporcie” nie jest odtwarzalna. Oczekiwana poprawka: dołączyć skrypt do `runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/` (dozwolone allowlistą) albo wkleić jego treść do raportu.

6. [dowód, nit] `tabela-186.tsv:186` (wiersz 185, `power-labels.ts:19-21`) — dowód mówi „W produkcji wartość undefined … rzuca TypeError”. Moduł `power-labels.ts` nie jest w grafie importów od `main.ts`; importują go tylko hud.ts, powerOverlayHud.ts, empireDetailPanel.ts, portLevel0.ts, które też są nieosiągalne. Oczekiwana poprawka: zastąpić „W produkcji” sformułowaniem „kod nieosiągalny z main.ts; przy wywołaniu TypeError (`NewGameCatalogDto`, bridge.rs:382-404, nie ma pola `labels`)” i dopisać wynik grafu.

7. [etykieta statusu, nit] `tabela-186.tsv:99` (wiersz 98, status NIEUSTALONE) — dowód zawiera słowo „BRAK (wiersz 89)”, zbieżne z nazwą statusu BRAK. Oczekiwana poprawka: przeformułować, np. „nieustalone: brak źródła turnsOpts (wiersz 89)”.

8. [przypis w raporcie, nit] `14-operator-r2.md:130` (§7 pkt 3) — raport twierdzi, że zadanie wymagało dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`. W `00-dispatch.md` nie ma takiego wymogu (dozwolona jest linia `Claude-Session`). Oczekiwana poprawka: podać faktyczne źródło wymogu albo usunąć zdanie.

9. [etykieta hasha, nit] `tabela-186.tsv` wiersz 176 (dowód) — podany „hash 48a78c80…” to git blob id (`git hash-object`), a nie sha256 pliku (sha256 zaczyna się od eea384b7…). Oczekiwana poprawka: nazwać to „git blob 48a78c80”.

## Uwagi (nie są defektami)
- Cztery PRZENIESIONE (37, 51, 68, 176) spełniają literalną definicję L1 („ta sama logika w porcie lub w Rust, z plikiem i linią”). Moduły są jednak nieosiągalne z main.ts (diplomacyTradeBasket.ts, civBrandDisplay.ts). Decyzja, czy to zostaje PRZENIESIONE, należy do FC (14 §7 pkt 1). W L5 należy to podać wprost.
- 145 unikalnych wierszy NIEUSTALONE (82%) jest dozwolone przez L1, ale obniża wartość raportu. Finding 2 wskazuje, które rozstrzygnięcia są tanie.
- Niezgodność liczby plików (dispatch: 17, tabela: 16) jest opisana uczciwie w §6. Nie zgłaszam jej jako defektu.
- Pliki `11-evaluator-r1.md` i `13-final-control-r1.md` są nieśledzone w worktree tematu. Nie są częścią oceny ani commita.
