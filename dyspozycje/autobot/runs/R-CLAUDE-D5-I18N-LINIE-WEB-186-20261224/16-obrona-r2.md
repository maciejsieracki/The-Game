# 16 Obrona r2 — R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224
GOAL: Każda ze 186 linii weba ma ustalony status z dowodem, a brakujące funkcje są opisane tak, żeby właściwy dział mógł je przejąć bez ponownego szukania.
ZMIANY/COMMIT: Allowlista zachowana (`runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/`). Zmienione: `tabela-186.tsv` (dowody wierszy 49, 50, 137, 91, 92, 94, 97, 101–104 w etykiecie „BRAK”, 98, 176, 185; statusy i liczby bez zmian), `14-operator-r2.md` (blok L5 na początku, tabela „Dane z silnika per grupa”, §3 hash → git blob, §4 G-B, §5 L4 na origin `384b68d22`, §7 pkt 3). Nowe: `verify-r2.py` (skrypt bramki, biblioteka standardowa), `16-obrona-r2.md`. Commit w worktree `claude-wip/d5-linie-web` (SHA: pole `commit` wyniku). Brak zmian w kodzie, locales, rejestrze i `gra/`. Nieśledzone `11-evaluator-r1.md`, `13-final-control-r1.md`, `15-evaluator-r2.md` nie są w commicie.
TESTY:
- `python3 dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/verify-r2.py --origin 384b68d22` → `WYNIK: OK`. Wynik pełny jest w `14-operator-r2.md` §2 (sprawdzono, że wklejony blok jest identyczny z bieżącym uruchomieniem).
- Liczby po Obronie (bez zmian statusów): wiersze 186 = PRZENIESIONE 4, NIEUSTALONE 150, ZBĘDNE 30, BRAK 2; unikalne 176 = PRZENIESIONE 4, NIEUSTALONE 145, ZBĘDNE 25, BRAK 2.
- Treść 186/186 zgodna z `git show <pin>:gra/<plik>`; pokrycie grup 1..186 bez braków i zdublowań.
- `git diff --check -- tabela-186.tsv 14-operator-r2.md`: rc=0.
- Graf importów od `src-tauri/frontend-v2/src/main.ts`: 90 modułów; z 16 plików tabeli osiągalny tylko `ui/icons/brandAssets.ts`. Ten sam wynik na snapshocie origin `384b68d22`.
- Nie uruchamiano cargo ani npm (zmian w kodzie nie ma; `.target` nie został utworzony).
BLOKADY: brak blokad wykonawczych. Dwie sprawy do decyzji orkiestratora, nie blokują tabeli:
(a) 12 wierszy katalogu (49, 50, 137, 105, 107, 110, 111, 160, 162, 178, 183, 185) zostaje NIEUSTALONE z brakującą wartością. Zmiana na BRAK wymaga decyzji działu „nie dostarczać wartości w DTO”.
(b) Linia Co-Authored-By w commicie: patrz odpowiedź 8.
RUNDY: 2/5 (Obrona r2; ten sam temat i gałąź).
NASTĘPNY KROK: Evaluator r3 na nowym commicie (sprawdzenie odpowiedzi 1–9 i `verify-r2.py`), potem Final Control r2.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora r2

**1. PRZYJMUJĘ — L4 zamknięte binarnie.** Poprawka: `14-operator-r2.md` §5 przepisane.
- SHA origin użyty w rundzie: `384b68d22` (po `git fetch`). Liczba commitów po bazie `9a2e8b73`: 34 (`git rev-list --count 9a2e8b73..384b68d22`). Ocena Evaluatora widziała `b241c8c39` (32 commity). Zapis „31” był błędny.
- Cytowane pliki zmienione na origin: tylko `rust-port/engine/src/bridge.rs` (`verify-r2.py --origin 384b68d22`: `zmienione pliki, ktorych nazwa wystepuje w tabeli: ['rust-port/engine/src/bridge.rs']`). Pliki `main.ts`, `civBrandDisplay.ts`, `scienceHubHud.ts`, `power-labels.ts`, `civs.json` są niezmienione.
- Zakresy: `NewGameCatalogDto` i `NewGameCatalogConstantsDto` nie są w hunkach w sensie zmiany treści. Blok `pub struct NewGameCatalogDto` (23 linie) i `pub struct NewGameCatalogConstantsDto` (7 linii) są identyczne na bazie i na origin (`True`/`True`). Jedyna wstawka przed nimi dodaje 5 linii po linii 161, więc przesuwają się do 387-409 i 562-568. Hunków w `bridge.rs` jest 22, wszystkie to wstawki albo zmiana importu.
- Ponowny odczyt wierszy 105, 107, 110, 111, 160, 162, 176, 178, 183, 185 względem origin: statusy bez zmian (szczegóły w 14 §5).

**2. PRZYJMUJĘ — dowód wierszy 49, 50, 137 domknięty odczytem.** Poprawki w `tabela-186.tsv` (nr 49, 50, 137).
- Odczyt: `NewGameCatalogConstantsDto` (`rust-port/engine/src/bridge.rs:557-563`, baza) ma 5 pól: `new_game_default_player_civ_id`, `new_game_default_start_epoch_id`, `new_game_default_render_quality`, `max_typy_cywilizacji_menu`, `land_fraction_percent_opts`. Brak `handelSurowceKeys` i `researchQueueMax`.
- `main.ts:158-161` dokleja do katalogu tylko `fogExploredBrightness`. Producent kluczy w DTO w `rust-port` i `src-tauri/src`: 0 trafień.
- Nieosiągalność z `main.ts` (graf, `verify-r2.py`): `ui/diplomacyTradeBasket.ts` i `ui/scienceHubHud.ts` nie są w grafie.
- Status: NIEUSTALONE z konkretną brakującą wartością, dopuszczone w pkt 2 Evaluatora. Wiersze 49 i 50: brakuje `constants.handelSurowceKeys` (równość zbioru z web nieustalona). Wiersz 137: brakuje `constants.researchQueueMax`; wartość 4 istnieje w Rust (`rust-port/engine/data/derived/player-state-params.json:20`, `rust-port/engine/src/domain/player.rs:370`) i nie trafia do DTO.
- Nie przechodzi do BRAK, bo wybór „dodać pole do DTO” albo „przepisać moduł” jest decyzją działu, nie ustaleniem faktu. Zapisane w L5 (14 §0).

**3. PRZYJMUJĘ — kolumna danych z silnika dodana.** Poprawka: `14-operator-r2.md` §4, nowa tabela „Dane z silnika per grupa (Rust, plik:linia; stan bazy 9a2e8b73)”, wiersze G-A…G-M, z kolumną „Co brakuje w DTO / producent”.
- Przy weryfikacji znaleziono błąd faktu, którego zarzut nie wskazywał: G-B wymieniał `balance_to_fair` i `quick_deal`. Te nazwy nie występują w `rust-port` (grep: 0 trafień). Zdanie w G-B poprawiono; `sum_basket_pn` (`diplomacy.rs:2086`) i `fair_give_pn` (`diplomacy.rs:1252`) są potwierdzone.

**4. PRZYJMUJĘ — blok L5 dodany na początku raportu** (`14-operator-r2.md` §0): statusy wierszy i unikalnych linii; jedyna grupa BRAK to G-A (wiersze 30, 36); 4 PRZENIESIONE (37, 51, 68, 176) w modułach nieosiągalnych z `main.ts`; 12 wierszy NIEUSTALONE z brakującą wartością katalogu.

**5. PRZYJMUJĘ — skrypt dołączony do repo.** Poprawka: `runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/verify-r2.py`. Poprzedni `verify.py` był poza repo i nie został znaleziony w scratchpadzie, więc napisano skrypt od nowa. Daje te same liczby i `WYNIK: OK`. Obejmuje treść, sumy, pokrycie grup, graf importów i (opcjonalnie) L4 na origin. Wynik wklejono do 14 §2.

**6. PRZYJMUJĘ — wiersz 185 przeformułowany** (`tabela-186.tsv`, nr 185). Zapis brzmi teraz: „kod nieosiągalny z main.ts; gdyby moduł został załadowany, `staticCatalog().labels` = undefined i `.powerHudLabelPl` rzuciłby TypeError zamiast fallbacku”. Graf (`verify-r2.py`, dodatkowe sprawdzenie): `ui/power-labels.ts` i jego importerzy `ui/hud.ts`, `ui/portLevel0.ts`, `ui/powerOverlayHud.ts`, `ui/empireDetailPanel.ts` są poza grafem od `main.ts`.

**7. PRZYJMUJĘ — etykieta „BRAK (wiersz …)” zmieniona** w dowodach, żeby nie myliła się ze statusem BRAK. Wiersz 98 (nr 98): „nieustalone: brak źródła turnsOpts (proposalPnTurnsMultiplier, wiersz 89)”. Ta sama konstrukcja wystąpiła jeszcze w wierszach 91, 92, 94, 97, 101, 102, 103, 104 („wywołanie wyjściowe BRAK (wiersze 89-90, 100)”); zmieniono na „wywołanie wyjściowe nieobecne (wiersze 89-90, 100)”. Grep `BRAK (wiersz` w tabeli: 0 trafień.

**8. PRZYJMUJĘ — zdanie w 14 §7 pkt 3 poprawione.** Źródło sprawdzone: `00-dispatch.md` wymaga wyłącznie linii `Claude-Session` („Linia Claude-Session w commicie jest dozwolona”, sekcja BRAMKI, linia 33). Nie zawiera `Co-Authored-By`. Literalna linia `Co-Authored-By: Claude <noreply@anthropic.com>` pochodziła z tekstu zadania orkiestracji, nie z dispatchu.
- Ten commit ma trailery: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`. Wybrano atrybucję sesji, bo instrukcja atrybucji systemowej ma pierwszeństwo przed treścią zadania. To odchylenie od tekstu zadania jest zaznaczone w BLOKADACH jako sprawa do decyzji orkiestratora. Jeśli ma być literalna linia `Claude <noreply@anthropic.com>`, wystarczy poprawić commit przed integracją.

**9. PRZYJMUJĘ — etykieta hasha poprawiona.** Zapis „hash 48a78c80…” nie występuje w wierszu 176 tabeli, tylko w `14-operator-r2.md` §3. Tam jest teraz „git blob 48a78c80”. Potwierdzono `git rev-parse`: blob `48a78c80fe68…` dla `gra/data/civs.json` @07d2fbd72 i dla `rust-port/engine/data/civs.json`. SHA-256 pliku zaczyna się od `eea384b7…`, więc to nie jest sha256. W wierszu 176 tabeli dopisano „git blob 48a78c80” jako dowód identyczności.

## Poprawki spoza zarzutów (wykryte przy weryfikacji)

- G-B: `balance_to_fair`, `quick_deal` — 0 trafień w `rust-port` (sekcja 3 powyżej).
- 14 §5: liczba hunków `bridge.rs` poprawiona z 19 na 22 (`git diff -U0 9a2e8b73 384b68d22 -- rust-port/engine/src/bridge.rs | grep -c '^@@'`).

## Kontrola bramek

- `verify-r2.py --origin 384b68d22`: `WYNIK: OK`.
- `git diff --check`: rc=0.
- Allowlista: tylko `runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/`. Commit dodaje konkretne pliki (`git add <plik>`), bez `git add -A`.
- Worktree tematu nie został usunięty.
