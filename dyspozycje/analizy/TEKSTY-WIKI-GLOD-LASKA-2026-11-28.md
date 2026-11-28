# Teksty wiki/tooltip vs. zasady po FALACH 935–941 — przegląd (R-WEB-WIKI-FOOD-GRACE-TEXT-Q1, tag WIKITXT)

## Stan wiążący
- Baza: `origin/main` = `1b08a616c` (FALA 941). Zmiana tylko tekstowa: wiki źródłowe (`docs/`) + wygenerowany `gra/src/data/wikiBundle.json`. Logika, liczby i balans NIETKNIĘTE.
- Poprawiono 6 plików źródłowych wiki (12 linii treści) — patrz „Zmiany”.
- Bramki: tsc 0; logic 213/213; tech-tree 20/20; research 33/33; unit-replace 21/21 (+ warianty 51/36/40/25/32 OK); combat 6/6; ai-test 297/0.
- Gate-testy tekstów zielone: `civpedia-oslabienie-docs-guard` 7/0, `polish-language-audit-q1-guard` 7623/0, `glod-wojska-karencja` 40/0, `gold-deficit` 55/0, `pr141-matrix-only-data-wiki` (15 civ + 9 stron), `ids-leak-audit` 1725/0, `terminology-trade-vs-tax` 799/0, `card-resource-purpose` 103/0, `ui-text-leftovers` OK, `civpedia-historia-infra` 18/0, `diplo-wiki-weariness` PASS.
- Dwa testy czerwone, NIEZWIĄZANE z tą zmianą (pliki `mury.md`, `jezdziec-chinski.md`, `katapulta.md` nie są dotknięte; porównują historię z `buildings.json`/`units.json`): `civpedia-budynki-historia-test` 150/1, `civpedia-jednostki-j1-test` 148/14. Do potwierdzenia w osobnym temacie (nie wdrażano poprawek poza zakresem).
- NIE ZMIERZONO: pomiar live w przeglądarce (Chromium) tekstów tooltipów i samouczka — w tej rundzie nie wykonano (zmiana dotyczy wiki; bez zmian w UI). Liczby 6/8/10% i karencja 3 tury wzięte z `gra/data/econ-params.json` (`glod_wojska_hp_frac`, `glod_wojska_karencja_tur`), nie z pomiaru.

## Inwentarz (plik:linia | tekst | zgodne z grą?)

Zasady dotknięte FALAMI 935–941: okno łaski 15 tur (barbarzyńcy i utrzymanie gracza), brak blokady końca tury przez żywność (Q44A), głód wojska z karencją 3 tury, zapis niedostępny przed pierwszym miastem (939).

| # | plik:linia | obecny tekst (skrót) | zgodne? | cytat reguły |
|---|---|---|---|---|
| 1 | `docs/encyklopedia/pojecia/spichlerz.md:35` | „Skarbiec i spichlerz państwa … nie mogą zakończyć tury poniżej zera” | NIE → POPRAWIONE | `gra/src/game/no-negative-stocks.ts:483-489` (`ignorujZywnosc` zdejmuje braki spichlerza dla gracza); `gra/src/main.ts:43705` (`ignorujZywnosc: true`); komentarz R-WEB-STARVATION-IMPL-Q44A |
| 2 | `spichlerz.md:37` (punkt „Gracz”) | blokada „Zakończ turę” z dźwigniami racji dla żywności | NIE → POPRAWIONE | jw.: dla gracza blokuje tylko skarbiec |
| 3 | `spichlerz.md:31` | „Wojsko przy zapasach <0: −8% max HP/t” bez karencji | NIE → POPRAWIONE | `econ-params.json` `glod_wojska_karencja_tur` = 3; `empire-food.ts:316` (`turyUjemnychZapasowPo >= glodWojskaKarencjaTur`) |
| 4 | `docs/PORADNIK-GRACZA/08-ekonomia-imperium.md:141` (§50.3) | „Wojsko traci −8% maks. zdrowia na turę” | NIE (brak karencji) → POPRAWIONE | jw.; stawka zależy od poziomu: Łatwy 6%, Normalny 8%, Trudny 10% (`glod_wojska_hp_frac`) |
| 5 | `08:166` (przykład liczbowy) | „z 100 HP zostaje 92 po 1 turze głodu” | NIE → POPRAWIONE | jw. (pierwsza atrycja dopiero w 3. turze) |
| 6 | `08:174` (typowe błędy) | „głód −8% HP/t” bez karencji | NIE → POPRAWIONE | jw. |
| 7 | `06-miasto-spoleczenstwo.md:583, 670` | „głód −8% HP/t” bez karencji (×2) | NIE → POPRAWIONE | jw. |
| 8 | `03-pasek-zasobow.md:344, 385` | „głód −8% maks. zdrowia na turę” bez karencji (×2) | NIE → POPRAWIONE | jw. |
| 9 | `docs/encyklopedia/pojecia/oslabienie-glod-deficyt.md:42` | „po 3 turach z rzędu … −8% (Normalny)” | ZGODNE — bez zmian | `glod_wojska_karencja_tur`, `glod_wojska_hp_frac` |
| 10 | `gra/src/ui/newGameFlow.ts:805-814` (opisy trudności) | „Barbarzyńcy nie przejmują miast” (Łatwy); „więcej barbarzyńców (mogą przejąć puste miasto)” (Trudny) | ZGODNE — bez zmian | `gra/src/game/barbarians.ts:348-357` (easy/normal: brak capture; hard: capture dozwolony) |
| 11 | `gra/src/main.ts:44465` („Głód wojska za N tur — brak żywności na armię!”) | ostrzeżenie o karencji | ZGODNE — bez zmian | `empire-food` karencja |
| 12 | `gra/src/ui/empireDetailPanel.ts:257`, `cityPanel.ts:5777/5884` („poziom zostanie obniżony na koniec tury”) | auto-korekta racji do limitu Spichlerza | ZGODNE — bez zmian | `main.ts` auto-korekta na koniec tury (Bug #2) |
| 13 | `gra/src/game/no-negative-stocks.ts:106` (komunikat bramki) | „Nie można zakończyć tury: Skarbiec: … Zwiększ podatki, zmniejsz racje albo rozwiąż jednostkę.” | CZĘŚCIOWO — NIE ZMIENIONO (UWAGA) | dla skarbca dźwignie to podatek i rozwiązanie jednostki; „racje” nie są dźwignią skarbca (patrz `levers`, l. 494-499). Zmiana wymaga warunku w logice (zależnie od `brakuje`), więc zgłoszone |
| 14 | `docs/PORADNIK-GRACZA/14-ai-zagrozenia.md` §90 (Barbarzyńcy) | brak wzmianki o oknie łaski | BRAK TREŚCI (nie sprzeczność) — NIE ZMIENIONO | `ai-params.json` `barbarzyncy_okno_laski_tury` = 15 (tury 1..15 bez tury barbarzyńców) |
| 15 | `docs/PORADNIK-GRACZA/17-zaawansowane.md` (zapis) / `01-pierwsze-kroki.md:37` | „zapis z dolnej belki mapy” bez wzmianki o blokadzie | BRAK TREŚCI — NIE ZMIENIONO | `main.ts:43088` „Zapis niedostępny przed założeniem pierwszego miasta” |
| 16 | `docs/PORADNIK-GRACZA/08-ekonomia-imperium.md` / `03-pasek` (utrzymanie jednostek) | brak wzmianki o utrzymaniu 0 dla gracza w t1–15 | BRAK TREŚCI — NIE ZMIENIONO | `utrzymanie_gracza_okno_laski_tury` = 15 (`ai-params.json`) |
| 17 | komentarze w `no-negative-stocks.ts:3, 11` i `main.ts` (nagłówki dev) | „spichlerz … nie mogą zakończyć tury” | NIE (komentarz, nie tekst gry) — NIE ZMIENIONO | zakres: tylko literały |
| 18 | `docs/PORADNIK-GRACZA/14-ai-zagrozenia.md` §90, `00-jak-czytac.md` (barbarzyńcy jako ruch tury) | ogólne | ZGODNE — bez zmian | brak sprzeczności |

## Zmiany (commit tego tematu)
- `docs/encyklopedia/pojecia/spichlerz.md` — l. 31 (głód po 3. turze, stawki Łatwy/Normalny/Trudny), nagłówek „Skarbiec nie poniżej zera po turze (od tury 1)”, akapit wstępny (tylko skarbiec blokuje, żywność nie — Q44A), punkt „Gracz” (blokada wyłącznie od prognozy skarbca).
- `docs/PORADNIK-GRACZA/08-ekonomia-imperium.md` — §50.3 (karencja 3 tury, stawki), przykład liczbowy (92 HP po 3. turze), „Typowe błędy”.
- `docs/PORADNIK-GRACZA/06-miasto-spoleczenstwo.md` — „Typowe błędy” ×2 (karencja).
- `docs/PORADNIK-GRACZA/03-pasek-zasobow.md` — §21.3 (karencja), „Typowe błędy” (karencja).
- `gra/src/data/wikiBundle.json` — wygenerowany przez `node gra/tools/bundle-wiki-for-game.cjs`; diff = 1 linia (zmieniony tekst spichlerza).
- Testy: żaden istniejący test nie wymagał zmiany; żadnego testu nie osłabiano. Dodano `gra/tools/civpedia-glod-karencja-tekst-guard-test.cjs` (strażnik nowych sformułowań: karencja 3 tury, blokada końca tury wyłącznie przez skarbiec, brak starych fraz). Na bazie `1b08a616c` daje RED 7/8 (mutacja potwierdzona), na kandydacie GREEN 8/0.

## Nie zmienione — do decyzji orkiestratora (UWAGI)
1. Pozycja 13 (komunikat „zmniejsz racje” w bramce skarbca) — wymaga warunku w `no-negative-stocks.ts`; zgłoszone, nie wdrażano.
2. Pozycje 14–16 — luki w wiki (okno łaski 15 tur dla barbarzyńców i utrzymania gracza, blokada zapisu przed pierwszym miastem). To uzupełnienie treści, nie sprzeczność; wymaga decyzji, czy wiki ma je opisywać.
3. Dwa czerwone testy historii jednostek/budynków (`civpedia-budynki-historia-test`, `civpedia-jednostki-j1-test`) — nieobjęte tą zmianą.
